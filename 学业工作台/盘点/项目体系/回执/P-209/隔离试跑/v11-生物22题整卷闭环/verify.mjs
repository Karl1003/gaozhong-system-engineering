import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const INDEX_URL = pathToFileURL(path.join(HERE, 'index.html')).href;
const STORAGE_KEY = 'p209-v11-bio-exam-state-v1';
const SCREEN_DIR = path.join(HERE, 'evidence');
fs.mkdirSync(SCREEN_DIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
  }
  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.onopen = () => resolve();
      ws.onerror = (ev) => reject(new Error('WebSocket 连接失败：' + (ev.message || 'error')));
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id) {
          const p = this.pending.get(msg.id);
          if (!p) return;
          this.pending.delete(msg.id);
          if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else p.resolve(msg.result);
        } else {
          this.events.push(msg);
          if (this.onEvent) this.onEvent(msg);
        }
      };
    });
  }
  send(method, params = {}, sessionId) {
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }
  close() { try { this.ws && this.ws.close(); } catch (e) {} }
}

async function launch() {
  if (!fs.existsSync(EDGE)) throw new Error('找不到 Edge：' + EDGE);
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v11-cdp-'));
  const proc = spawn(EDGE, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', `--user-data-dir=${userDir}`, 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('等待 DevTools 端口超时：' + errBuf.slice(-500))), 20000);
    proc.stderr.on('data', (chunk) => {
      errBuf += chunk.toString();
      const m = errBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    proc.on('exit', (code) => {
      if (!/DevTools listening on/.test(errBuf)) { clearTimeout(timer); reject(new Error('Edge 提前退出 code=' + code + ' err=' + errBuf.slice(-500))); }
    });
  });
  return { proc, userDir, wsUrl };
}

async function main() {
  const startedAt = new Date().toISOString();
  const edgeVer = (() => {
    try { return execFileSync(EDGE, ['--version'], { encoding: 'utf8' }).trim(); }
    catch (e) { return 'Microsoft Edge (version unknown)'; }
  })();

  const { proc, userDir, wsUrl } = await launch();
  const cdp = new CDP(wsUrl);
  await cdp.connect();
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => cdp.send(method, params, sessionId);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 980, deviceScaleFactor: 1, mobile: false });

  const pageErrors = [];
  const consoleErrors = [];
  cdp.onEvent = (ev) => {
    if (ev.method === 'Runtime.exceptionThrown') pageErrors.push(ev.params.exceptionDetails.text + ' ' + (ev.params.exceptionDetails.exception?.description || ''));
    if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error') consoleErrors.push(ev.params.entry.text);
  };

  async function evalJS(expression) {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error('页面脚本异常：' + (res.exceptionDetails.exception?.description || res.exceptionDetails.text));
    return res.result.value;
  }
  async function waitFor(expression, timeoutMs = 12000, label = expression) {
    const t0 = Date.now();
    let lastErr = '';
    while (Date.now() - t0 < timeoutMs) {
      try { if (await evalJS(expression)) return true; } catch (e) { lastErr = e.message; }
      await sleep(80);
    }
    throw new Error('等待超时：' + label + (lastErr ? '（最后错误：' + lastErr + '）' : ''));
  }
  async function click(selector, stepName) {
    const ok = await evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; if (el.disabled) return 'disabled'; el.click(); return true; })()`);
    if (ok !== true) throw new Error(`点击失败 ${stepName || selector}：${ok}`);
    await sleep(50);
  }
  async function text(selector) {
    return evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); return el ? el.textContent.trim() : null; })()`);
  }
  async function state() {
    return evalJS(`(() => { const raw = localStorage.getItem(${JSON.stringify(STORAGE_KEY)}); return raw ? JSON.parse(raw) : null; })()`);
  }
  async function screenshot(name) {
    const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const file = path.join(SCREEN_DIR, name);
    fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
    return { file: 'evidence/' + name, bytes: fs.statSync(file).size };
  }

  const assertions = [];
  const steps = [];
  const dom = {};
  const addAssert = (name, ok, observed) => {
    assertions.push({ name, ok: !!ok, observed });
    if (!ok) throw new Error('断言失败：' + name + ' observed=' + JSON.stringify(observed));
  };
  const addStep = (step, detail) => steps.push({ at: new Date().toISOString(), step, ...detail });

  try {
    await send('Page.navigate', { url: INDEX_URL });
    await waitFor(`document.readyState === 'complete' && !!document.body && document.body.dataset.view === 'entry' && document.getElementById('days-left').textContent === '26'`, 15000, '入口页加载');
    await evalJS(`localStorage.removeItem(${JSON.stringify(STORAGE_KEY)}); location.reload(); true`).catch(() => {});
    await waitFor(`document.readyState === 'complete' && !!document.body && document.body.dataset.view === 'entry' && document.getElementById('days-left').textContent === '26'`, 15000, '清空状态后入口页加载');
    await sleep(200);

    const entry = {
      view: await evalJS('document.body.dataset.view'),
      daysLeft: await text('#days-left'),
      weakest: await text('#weakest-text'),
      first: await text('#today-first-text'),
      cta: await text('#cta-enter'),
      methodLink: await evalJS(`document.getElementById('method-link').getAttribute('href')`),
      source: (await text('.source-box')).slice(0, 260)
    };
    dom.initialEntry = entry;
    addAssert('入口页显示倒计时 26 天', entry.daysLeft === '26', entry.daysLeft);
    addAssert('首次进入诚实显示尚未诊断', entry.weakest.includes('尚未诊断'), entry.weakest);
    addAssert('入口页显示今天先做 2026 湖北高考生物整卷', entry.first.includes('2026 湖北高考生物'), entry.first);
    addAssert('入口页提供 v10 五步方法卡链接', entry.methodLink === '../v10-生物22题方法卡/index.html', entry.methodLink);
    addStep('open-entry', { view: entry.view, daysLeft: entry.daysLeft });

    await click('#cta-enter', '进入22题整卷');
    await waitFor(`document.body.dataset.view === 'exam' && document.querySelectorAll('#question-list .question').length === 22`, 8000, '进入作答视图');
    await sleep(150);
    dom.exam = {
      title: await text('#exam-title'),
      timerInitial: await text('#exam-timer'),
      questionCount: await evalJS(`document.querySelectorAll('#question-list .question').length`),
      choiceCount: await evalJS(`document.querySelectorAll('#question-list .question input[type=radio]').length`),
      figureTags: await evalJS(`document.querySelectorAll('#question-list .fig-tag').length`),
      q7TableRows: await evalJS(`document.querySelectorAll('#question-list .question[data-qid="GK2026-SW-07"] table.qTable tr').length`),
      q22Sub5: await evalJS(`document.querySelector('#question-list .question[data-qid="GK2026-SW-22"] .q-stem').textContent.includes('(5)')`),
      q14StemHasMovedQuestion: await evalJS(`document.querySelector('#question-list .question[data-qid="GK2026-SW-14"] .q-stem').textContent.includes('下列叙述错误的是')`),
      q14OptionAClean: await evalJS(`(() => { const el = document.querySelector('#question-list .question[data-qid="GK2026-SW-14"] .option .opt-text'); return el ? el.textContent.trim() : ''; })()`)
    };
    addAssert('作答视图渲染 22 道真实题', dom.exam.questionCount === 22, dom.exam.questionCount);
    addAssert('初始倒计时为 75:00', dom.exam.timerInitial === '75:00', dom.exam.timerInitial);
    addAssert('18 道单选共 72 个选项控件', dom.exam.choiceCount === 72, dom.exam.choiceCount);
    addAssert('7 道图依赖题显示提示标签', dom.exam.figureTags === 7, dom.exam.figureTags);
    addAssert('第 7 题题干表格渲染为 HTML 表格（3 行）', dom.exam.q7TableRows === 3, dom.exam.q7TableRows);
    addAssert('第 22 题 (4)(5) 小问已移回题干', dom.exam.q22Sub5 === true, dom.exam.q22Sub5);
    addAssert('第 14 题设问已移回题干且 A 项干净', dom.exam.q14StemHasMovedQuestion === true && !dom.exam.q14OptionAClean.includes('下列叙述'), dom.exam.q14OptionAClean.slice(0, 40));
    await evalJS(`(() => { document.querySelector('#question-list .question[data-qid="GK2026-SW-07"]').scrollIntoView({ block: 'start' }); return true; })()`);
    await sleep(120);
    const shotQ7 = await screenshot('exam-q7-table.png');
    await evalJS('window.scrollTo(0, 0); true');
    await sleep(80);
    const shotExam = await screenshot('exam.png');

    await click('#btn-start', '开始计时作答');
    await sleep(1200);
    const timerState = await text('#timer-state');
    const timerText = await text('#exam-timer');
    addAssert('计时器进入计时中', timerState === '计时中', timerState);
    addAssert('计时 1.2 秒后倒计时文本下降', timerText !== '75:00', timerText);
    addStep('start-timer', { selector: '#btn-start', timerState, timerText });

    const answers = {
      'GK2026-SW-01': 'B',
      'GK2026-SW-02': 'C', 'GK2026-SW-03': 'A', 'GK2026-SW-04': 'A', 'GK2026-SW-05': 'D', 'GK2026-SW-06': 'B',
      'GK2026-SW-07': 'D', 'GK2026-SW-08': 'B', 'GK2026-SW-09': 'B', 'GK2026-SW-10': 'D', 'GK2026-SW-11': 'A', 'GK2026-SW-12': 'C',
      'GK2026-SW-13': 'D', 'GK2026-SW-14': 'C', 'GK2026-SW-15': 'D', 'GK2026-SW-16': 'C', 'GK2026-SW-17': 'C', 'GK2026-SW-18': 'B'
    };
    for (const [qid, key] of Object.entries(answers)) {
      await click(`#view-exam input[type=radio][data-qid="${qid}"][value="${key}"]`, `单选 ${qid}=${key}`);
    }
    const subjectiveAnswers = {
      'GK2026-SW-19': '(1) 聚乙二醇（PEG） (2) A、C、F (3) 2 (4) 中；每条染色体含两条染色单体 (5) 表观遗传',
      'GK2026-SW-20': '(1) 调节种群数量、促进协同进化、维持生态系统稳定 (2) 密度制约 (3) 发生改变 (4) 建立自然保护区',
      'GK2026-SW-21': '(1) 升高；Ubl 功能缺失不能降解 T，磷转运蛋白多 (2) 负相关；设计过表达/敲除/对照三组低温实验 (3) 基因通过控制酶合成控制代谢 (4) 扩大种植区域',
      'GK2026-SW-22': '(1) 蛋白质 (2) 心肌细胞特异性表达 (3) C (4) sgRNA6 (5) 基因突变；造血干细胞'
    };
    for (const [qid, val] of Object.entries(subjectiveAnswers)) {
      await evalJS(`(() => { const el = document.querySelector('#view-exam textarea[data-kind="subjective"][data-qid="${qid}"]'); el.value = ${JSON.stringify(val)}; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    }
    const progress = await text('#answer-progress');
    addAssert('22 题全部作答', progress === '已作答 22 / 22', progress);

    await click('#btn-submit', '提交判分');
    await waitFor(`document.body.dataset.view === 'result'`, 8000, '进入判分结果');
    await sleep(150);
    dom.result = {
      view: await evalJS('document.body.dataset.view'),
      score: await text('#score-auto'),
      wrongCount: await text('#wrong-count'),
      subjective: await text('#subjective-self'),
      weakest: await text('#result-weakest'),
      next: await text('#result-next'),
      wrongItems: await evalJS(`Array.from(document.querySelectorAll('#wrong-list .wrong-item')).map(x => x.dataset.qid)`),
      detailCount: await evalJS(`document.querySelectorAll('#result-detail-list .detail-item').length`),
      methodBlocks: await evalJS(`document.querySelectorAll('#result-detail-list .method-details').length`),
      rubricCounts: await evalJS(`Object.fromEntries(Array.from(document.querySelectorAll('#result-detail-list .detail-item')).filter(x => ['GK2026-SW-19','GK2026-SW-20','GK2026-SW-21','GK2026-SW-22'].includes(x.dataset.qid)).map(x => [x.dataset.qid, x.querySelectorAll('.self-list li').length]))`),
      subjectivePills: await evalJS(`Object.fromEntries(Array.from(document.querySelectorAll('#result-detail-list .detail-item')).filter(x => ['GK2026-SW-19','GK2026-SW-20','GK2026-SW-21','GK2026-SW-22'].includes(x.dataset.qid)).map(x => [x.dataset.qid, x.querySelector('.status-pill').textContent.trim()]))`),
      q1MethodHasTool: await evalJS(`(() => { const el = document.querySelector('#result-detail-list .detail-item[data-qid="GK2026-SW-01"] .method-details'); return el ? el.textContent.includes('分类判据法') && el.textContent.includes('正解工具') : false; })()`)
    };
    addAssert('提交后进入判分结果视图', dom.result.view === 'result', dom.result.view);
    addAssert('客观题自动判分 34 / 36（第1题故意错）', dom.result.score === '34 / 36', dom.result.score);
    addAssert('客观错题计数为 1', dom.result.wrongCount === '1', dom.result.wrongCount);
    addAssert('主观题初始显示未自评（不自动判分）', dom.result.subjective === '未自评', dom.result.subjective);
    addAssert('诊断指向最弱知识点生态工程与绿色低碳生产', dom.result.weakest.includes('生态工程与绿色低碳生产'), dom.result.weakest);
    addAssert('错题归档仅列出 GK2026-SW-01', JSON.stringify(dom.result.wrongItems) === JSON.stringify(['GK2026-SW-01']), dom.result.wrongItems);
    addAssert('逐题判分列出 22 题', dom.result.detailCount === 22, dom.result.detailCount);
    addAssert('22 题均带本题方法卡', dom.result.methodBlocks === 22, dom.result.methodBlocks);
    addAssert('第 1 题方法卡含正解工具分类判据法', dom.result.q1MethodHasTool === true, dom.result.q1MethodHasTool);
    addAssert('4 道主观题逐问自评条数为 5/4/4/5', dom.result.rubricCounts['GK2026-SW-19'] === 5 && dom.result.rubricCounts['GK2026-SW-20'] === 4 && dom.result.rubricCounts['GK2026-SW-21'] === 4 && dom.result.rubricCounts['GK2026-SW-22'] === 5, dom.result.rubricCounts);
    addStep('click-submit', { selector: '#btn-submit', viewAfter: 'result', score: dom.result.score, wrongCount: dom.result.wrongCount, subjective: dom.result.subjective });

    for (let i = 0; i < 4; i++) {
      await evalJS(`(() => { const el = document.querySelector('#result-detail-list input[type=checkbox][data-self-qid="GK2026-SW-19"][data-self-idx="${i}"]'); el.click(); return true; })()`);
    }
    for (let i = 0; i < 4; i++) {
      await evalJS(`(() => { const el = document.querySelector('#result-detail-list input[type=checkbox][data-self-qid="GK2026-SW-20"][data-self-idx="${i}"]'); el.click(); return true; })()`);
    }
    await evalJS(`(() => { const el = document.querySelector('#result-detail-list input[type=checkbox][data-self-qid="GK2026-SW-22"][data-self-idx="0"]'); el.click(); return true; })()`);
    await sleep(80);
    dom.selfEval = {
      summary: await text('#subjective-self'),
      pill19: await text('#self-pill-GK2026-SW-19'),
      result19: await text('#self-result-GK2026-SW-19'),
      result20: await text('#self-result-GK2026-SW-20'),
      result21: await text('#self-result-GK2026-SW-21'),
      state: (await state()).selfEval
    };
    addAssert('自评汇总为 完整1·部分会2·未评1', dom.selfEval.summary === '完整 1 · 部分会 2 · 未评 1', dom.selfEval.summary);
    addAssert('第 19 题勾选 4/5 问显示部分会', dom.selfEval.pill19.includes('部分会') && dom.selfEval.result19.includes('4 / 5'), { pill: dom.selfEval.pill19, result: dom.selfEval.result19 });
    addAssert('第 20 题勾选 4/4 问显示完整', dom.selfEval.result20.includes('完整') && dom.selfEval.result20.includes('4 / 4'), dom.selfEval.result20);
    addAssert('第 21 题未勾选显示未自评', dom.selfEval.result21.includes('未自评'), dom.selfEval.result21);
    addAssert('自评结果写入本地状态', dom.selfEval.state['GK2026-SW-19'].rating === 'partial' && dom.selfEval.state['GK2026-SW-20'].rating === 'full' && dom.selfEval.state['GK2026-SW-22'].rating === 'partial', dom.selfEval.state);
    addStep('self-eval', { summary: dom.selfEval.summary, r19: dom.selfEval.result19 });

    const reflect = {
      prep: '先看了 v10 方法卡，但没有限时练整卷。',
      errors: '第 1 题把“不相符”看成“相符”，属于审题偏差。',
      next: '做选非题先圈出“不相符”，做完先回看限定词。'
    };
    for (const [id, val] of [['reflect-prep', reflect.prep], ['reflect-errors', reflect.errors], ['reflect-next', reflect.next]]) {
      await evalJS(`(() => { const el = document.getElementById(${JSON.stringify(id)}); el.value = ${JSON.stringify(val)}; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    }
    const sReflect = await state();
    dom.reflection = sReflect.reflection;
    addAssert('交卷后三问（Exam Wrapper）写入本地状态', sReflect.reflection.prep === reflect.prep && sReflect.reflection.errors === reflect.errors && sReflect.reflection.next === reflect.next, sReflect.reflection);
    addStep('exam-wrapper', { reflection: sReflect.reflection });

    await evalJS(`(() => { const d = document.querySelector('#result-detail-list .detail-item[data-qid="GK2026-SW-01"] .method-details'); d.open = true; d.scrollIntoView({ block: 'start' }); return true; })()`);
    await sleep(120);
    const shotMethod = await screenshot('method-q1.png');

    await evalJS(`(() => { const sel = document.querySelector('#wrong-list select.error-type[data-qid="GK2026-SW-01"]'); sel.value = '审题偏差'; sel.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    const sErr = await state();
    addAssert('错因写入本地状态', sErr.errorTypes['GK2026-SW-01'] === '审题偏差', sErr.errorTypes);

    await click('#btn-make-review', '生成次日回炉任务');
    await waitFor(`!document.getElementById('review-created').hidden`, 5000, '回炉任务生成提示');
    const sGen = await state();
    dom.reviewCreated = {
      dueDate: sGen.reviewTask.dueDate,
      reasonCode: sGen.reviewTask.reasonCode,
      questionIds: sGen.reviewTask.questionIds,
      status: sGen.reviewTask.status,
      message: await text('#review-created')
    };
    addAssert('生成 2026-12-31 回炉任务', dom.reviewCreated.dueDate === '2026-12-31', dom.reviewCreated.dueDate);
    addAssert('回炉原因码为 R2_RELEARN', dom.reviewCreated.reasonCode === 'R2_RELEARN', dom.reviewCreated.reasonCode);
    addAssert('回炉任务包含客观错题 GK2026-SW-01', JSON.stringify(dom.reviewCreated.questionIds) === JSON.stringify(['GK2026-SW-01']), dom.reviewCreated.questionIds);
    addStep('click-make-review', { selector: '#btn-make-review', reviewTask: dom.reviewCreated });
    await evalJS('window.scrollTo(0, 0); true');
    await sleep(80);
    const shotResult = await screenshot('result.png');

    await send('Page.reload');
    await waitFor(`document.readyState === 'complete' && !!document.body && document.body.dataset.view === 'entry' && document.getElementById('days-left').textContent === '26'`, 15000, '刷新后入口页恢复');
    await sleep(250);
    dom.reloadEntry = {
      view: await evalJS('document.body.dataset.view'),
      weakest: await text('#weakest-text'),
      first: await text('#today-first-text'),
      lastVisible: await evalJS(`!document.getElementById('last-diagnosis').hidden`),
      lastText: await text('#last-diagnosis-text'),
      reviewTag: await text('#review-status-tag'),
      reviewSummary: await text('#review-summary'),
      startReviewVisible: await evalJS(`!document.getElementById('btn-start-review').hidden`)
    };
    addAssert('刷新后回到入口视图', dom.reloadEntry.view === 'entry', dom.reloadEntry.view);
    addAssert('刷新后恢复最该补知识点', dom.reloadEntry.weakest.includes('生态工程与绿色低碳生产'), dom.reloadEntry.weakest);
    addAssert('刷新后恢复上次判分摘要 34/36 与主观自评', dom.reloadEntry.lastVisible && dom.reloadEntry.lastText.includes('34/36') && dom.reloadEntry.lastText.includes('完整 1 · 部分会 2 · 未评 1'), dom.reloadEntry.lastText);
    addAssert('刷新后恢复待回炉任务 2026-12-31 1 题', dom.reloadEntry.reviewSummary.includes('2026-12-31') && dom.reloadEntry.reviewSummary.includes('1 题'), dom.reloadEntry.reviewSummary);
    addAssert('刷新后显示开始回炉入口', dom.reloadEntry.startReviewVisible === true, dom.reloadEntry.startReviewVisible);
    addStep('reload-entry', { view: 'entry', weakest: dom.reloadEntry.weakest, reviewSummary: dom.reloadEntry.reviewSummary });
    const shotReload = await screenshot('entry-after-reload.png');

    await click('#btn-open-last', '查看上次判分');
    await waitFor(`document.body.dataset.view === 'result'`, 5000, '查看上次判分');
    addAssert('刷新后判分结果保持 34/36', (await text('#score-auto')) === '34 / 36', await text('#score-auto'));
    addAssert('刷新后主观自评汇总保持', (await text('#subjective-self')) === '完整 1 · 部分会 2 · 未评 1', await text('#subjective-self'));
    const checked19 = await evalJS(`document.querySelectorAll('#result-detail-list input[type=checkbox][data-self-qid="GK2026-SW-19"]:checked').length`);
    addAssert('刷新后第 19 题自评勾选保持 4 项', checked19 === 4, checked19);
    const reflectAfter = await evalJS(`({ prep: document.getElementById('reflect-prep').value, errors: document.getElementById('reflect-errors').value, next: document.getElementById('reflect-next').value })`);
    addAssert('刷新后交卷后三问内容保持', reflectAfter.prep === reflect.prep && reflectAfter.errors === reflect.errors && reflectAfter.next === reflect.next, reflectAfter);

    await click('#btn-start-review-result', '开始回炉');
    await waitFor(`document.body.dataset.view === 'review' && document.querySelectorAll('#review-question-list .question').length === 1`, 8000, '回炉视图');
    dom.review = {
      view: await evalJS('document.body.dataset.view'),
      title: await text('#review-title'),
      questionIds: await evalJS(`Array.from(document.querySelectorAll('#review-question-list .question')).map(x => x.dataset.qid)`)
    };
    addAssert('回炉视图显示 1 道错题', JSON.stringify(dom.review.questionIds) === JSON.stringify(['GK2026-SW-01']), dom.review.questionIds);
    await click('#view-review input[type=radio][data-qid="GK2026-SW-01"][value="A"]', '回炉 GK2026-SW-01 选 A');
    await click('#btn-submit-review', '提交回炉判分');
    await waitFor(`!document.getElementById('review-feedback').hidden`, 5000, '回炉判分反馈');
    const sPass = await state();
    dom.reviewResult = {
      status: sPass.reviewTask.status,
      nextDue: sPass.reviewTask.nextDue,
      passedAt: sPass.reviewTask.passedAt,
      attempts: sPass.reviewTask.reviewAttempts.length,
      feedback: (await text('#review-feedback')).slice(0, 220)
    };
    addAssert('回炉答对后状态 passed', dom.reviewResult.status === 'passed', dom.reviewResult.status);
    addAssert('回炉通过后下次复习 2027-01-02', dom.reviewResult.nextDue === '2027-01-02', dom.reviewResult.nextDue);
    addAssert('回炉判分留下 1 次尝试', dom.reviewResult.attempts === 1, dom.reviewResult.attempts);
    addStep('submit-review', { selector: '#btn-submit-review', status: dom.reviewResult.status, nextDue: dom.reviewResult.nextDue });

    await click('#btn-back-entry-review', '返回入口');
    await waitFor(`document.body.dataset.view === 'entry'`, 5000, '回炉后返回入口');
    await sleep(150);
    dom.entryAfterReview = { reviewTag: await text('#review-status-tag'), reviewSummary: await text('#review-summary'), weakest: await text('#weakest-text') };
    addAssert('入口显示回炉已通过', dom.entryAfterReview.reviewTag === '已通过', dom.entryAfterReview.reviewTag);
    addAssert('入口显示下次复习 2027-01-02', dom.entryAfterReview.reviewSummary.includes('2027-01-02'), dom.entryAfterReview.reviewSummary);
    const shotReview = await screenshot('entry-after-review-passed.png');

    addAssert('页面无未捕获异常', pageErrors.length === 0, pageErrors);
    addAssert('页面无 error 级控制台日志', consoleErrors.length === 0, consoleErrors);

    const finalState = await state();
    const evidence = {
      schema: 'p209-v11-bio-exam-runtime-evidence/v1',
      generatedAt: new Date().toISOString(),
      startedAt,
      browser: edgeVer + '（headless=new，CDP 驱动真实点击与刷新）',
      url: INDEX_URL,
      baseDate: '2026-12-30',
      examDate: '2027-01-25',
      steps,
      assertions,
      dom,
      finalState,
      screenshots: [shotExam, shotQ7, shotMethod, shotResult, shotReload, shotReview],
      pageErrors,
      consoleErrors
    };
    const evidencePath = path.join(SCREEN_DIR, 'runtime-evidence.json');
    fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n', 'utf8');

    console.log('P209_V11_BIO_EXAM_PASS');
    console.log(JSON.stringify({
      assertions: assertions.length,
      steps: steps.length,
      score: dom.result.score,
      wrongCount: dom.result.wrongCount,
      subjectiveSummary: dom.selfEval.summary,
      reviewTask: dom.reviewCreated,
      reviewResult: dom.reviewResult,
      screenshots: evidence.screenshots,
      evidence: path.relative(process.cwd(), evidencePath)
    }, null, 2));
  } finally {
    try { await cdp.send('Browser.close'); } catch (e) {}
    cdp.close();
    await sleep(400);
    try { if (!proc.killed) proc.kill(); } catch (e) {}
    try { await sleep(300); fs.rmSync(userDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }); } catch (e) {}
  }
}

main().catch((err) => {
  console.error('P209_V11_BIO_EXAM_FAIL');
  console.error(err && err.stack ? err.stack : String(err));
  process.exit(1);
});
