import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const INDEX_URL = pathToFileURL(path.join(HERE, 'index.html')).href;
const STORAGE_KEY = 'p209-v15-en-exam-state-v1';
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

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

async function launch() {
  if (!fs.existsSync(EDGE)) throw new Error('找不到 Edge：' + EDGE);
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v15-cdp-'));
  const port = await freePort();
  const proc = spawn(EDGE, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDir}`, 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  proc.stderr.on('data', (chunk) => { errBuf += chunk.toString(); });
  const t0 = Date.now();
  let wsUrl = null;
  while (Date.now() - t0 < 20000) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) {
        const info = await res.json();
        if (info.webSocketDebuggerUrl) { wsUrl = info.webSocketDebuggerUrl; break; }
      }
    } catch (e) {}
    await sleep(150);
  }
  if (!wsUrl) throw new Error('等待 DevTools 端口超时：' + errBuf.slice(-500));
  return { proc, userDir, wsUrl, port };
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
    await sleep(30);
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
    await waitFor(`document.readyState === 'complete' && !!document.body && document.body.dataset.view === 'entry' && document.getElementById('days-left').textContent === '26'`, 20000, '入口页加载');
    await evalJS(`localStorage.removeItem(${JSON.stringify(STORAGE_KEY)}); location.reload(); true`).catch(() => {});
    await waitFor(`document.readyState === 'complete' && !!document.body && document.body.dataset.view === 'entry' && document.getElementById('days-left').textContent === '26'`, 20000, '清空状态后入口页加载');
    await sleep(250);

    const entry = {
      view: await evalJS('document.body.dataset.view'),
      daysLeft: await text('#days-left'),
      weakest: await text('#weakest-text'),
      first: await text('#today-first-text'),
      cta: await text('#cta-enter'),
      methodLink: await evalJS(`document.getElementById('method-link').getAttribute('href')`),
      source: (await text('.source-box')).slice(0, 700)
    };
    dom.initialEntry = entry;
    addAssert('入口页显示倒计时 26 天', entry.daysLeft === '26', entry.daysLeft);
    addAssert('首次进入诚实显示尚未诊断', entry.weakest.includes('尚未诊断'), entry.weakest);
    addAssert('入口页显示今天先做 2026 湖北高考英语整卷（67 题）', entry.first.includes('2026 湖北高考英语') && entry.first.includes('67 题'), entry.first);
    addAssert('入口页提供 v14 英语五步方法卡链接', entry.methodLink === '../v14-英语67题方法卡/index.html', entry.methodLink);
    addAssert('入口页显式声明听力无音频/听后复盘与写作自评口径', entry.source.includes('听后复盘') && entry.source.includes('写作'), entry.source);
    addStep('open-entry', { view: entry.view, daysLeft: entry.daysLeft });

    await click('#cta-enter', '进入67题整卷');
    await waitFor(`document.body.dataset.view === 'exam' && document.querySelectorAll('#question-list .question').length === 67`, 25000, '进入作答视图');
    await sleep(200);
    dom.exam = {
      title: await text('#exam-title'),
      timerInitial: await text('#exam-timer'),
      questionCount: await evalJS(`document.querySelectorAll('#question-list .question').length`),
      groupCount: await evalJS(`document.querySelectorAll('#question-list .material-group').length`),
      choiceControls: await evalJS(`document.querySelectorAll('#question-list input[type=radio]').length`),
      fillInputs: await evalJS(`document.querySelectorAll('#question-list input[data-kind="fill"]').length`),
      essayInputs: await evalJS(`document.querySelectorAll('#question-list textarea[data-kind="essay"]').length`),
      listeningTranscripts: await evalJS(`Array.from(document.querySelectorAll('#question-list .material-group[data-section="listening"] .passage-body')).filter(x => x.textContent.includes('录音原文') || x.textContent.trim().length > 20).length`),
      audioTags: await evalJS(`document.querySelectorAll('#question-list .fig-tag').length`),
      sevenFiveShared: await evalJS(`(() => { const el = document.querySelector('#question-list .material-group[data-group="seven-five"] .shared-options'); return el ? el.querySelectorAll('li').length : 0; })()`),
      readingMaterials: await evalJS(`document.querySelectorAll('#question-list .material-group[data-section="reading"]').length`),
      writingGroups: await evalJS(`document.querySelectorAll('#question-list .material-group[data-section="writing"]').length`),
      sourceNote: (await text('.source-box')).slice(0, 320)
    };
    addAssert('作答视图渲染 67 道真实题', dom.exam.questionCount === 67, dom.exam.questionCount);
    addAssert('按材料组渲染为 29 组（听力 20 + 阅读 4 + 七选五 1 + 完形 1 + 语法 1 + 写作 2）', dom.exam.groupCount === 29, dom.exam.groupCount);
    addAssert('初始倒计时为 120:00', dom.exam.timerInitial === '120:00', dom.exam.timerInitial);
    addAssert('55 道选择题共 215 个选项控件、10 个语法填空输入、2 个作文输入', dom.exam.choiceControls === 215 && dom.exam.fillInputs === 10 && dom.exam.essayInputs === 2, { choice: dom.exam.choiceControls, fill: dom.exam.fillInputs, essay: dom.exam.essayInputs });
    addAssert('20 道听力题均带录音原文与需音频标记', dom.exam.listeningTranscripts === 20 && dom.exam.audioTags === 20, { transcripts: dom.exam.listeningTranscripts, tags: dom.exam.audioTags });
    addAssert('七选五共享 A—G 七条选项', dom.exam.sevenFiveShared === 7, dom.exam.sevenFiveShared);
    addAssert('阅读材料按 4 组去重、写作 2 组独立', dom.exam.readingMaterials === 4 && dom.exam.writingGroups === 2, { reading: dom.exam.readingMaterials, writing: dom.exam.writingGroups });
    const shotExam = await screenshot('exam.png');

    await evalJS(`(() => { const el = document.querySelector('#question-list .material-group[data-group="seven-five"]'); el.scrollIntoView({ block: 'start' }); return true; })()`);
    await sleep(150);
    const shotSevenFive = await screenshot('exam-seven-five.png');
    await evalJS('window.scrollTo(0, 0); true');
    await sleep(100);

    await click('#btn-start', '开始计时作答');
    await sleep(1200);
    const timerState = await text('#timer-state');
    const timerText = await text('#exam-timer');
    addAssert('计时器进入计时中', timerState === '计时中', timerState);
    addAssert('计时 1.2 秒后倒计时文本下降', timerText !== '120:00', timerText);
    addStep('start-timer', { selector: '#btn-start', timerState, timerText });

    await click('#view-exam input[type=radio][data-qid="GK2026-YY-01"][value="A"]', '先答第1题错选 A');
    await evalJS(`(() => { const el = document.querySelector('#view-exam input[data-kind="fill"][data-qid="GK2026-YY-56"]'); el.value = 'to hold'; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    await evalJS(`(() => { const el = document.querySelector('#view-exam textarea[data-kind="essay"][data-qid="GK2026-YY-66"]'); el.value = 'Draft before reload: My college life essentials.'; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    await send('Page.reload');
    await waitFor(`document.readyState === 'complete' && !!document.body && document.body.dataset.view === 'exam' && document.querySelectorAll('#question-list .question').length === 67`, 20000, '刷新后恢复作答视图');
    await sleep(250);
    dom.reloadExam = {
      view: await evalJS('document.body.dataset.view'),
      timerState: await text('#timer-state'),
      timerText: await text('#exam-timer'),
      progress: await text('#answer-progress'),
      q1Checked: await evalJS(`!!document.querySelector('#view-exam input[type=radio][data-qid="GK2026-YY-01"][value="A"]:checked')`),
      q56Value: await evalJS(`document.querySelector('#view-exam input[data-kind="fill"][data-qid="GK2026-YY-56"]').value`),
      q66Value: await evalJS(`document.querySelector('#view-exam textarea[data-kind="essay"][data-qid="GK2026-YY-66"]').value`)
    };
    addAssert('刷新后仍停留在作答视图并恢复计时中', dom.reloadExam.view === 'exam' && dom.reloadExam.timerState === '计时中', dom.reloadExam);
    addAssert('刷新后倒计时继续（非重新从 120:00 开始）', dom.reloadExam.timerText !== '120:00', dom.reloadExam.timerText);
    addAssert('刷新后恢复已作答 3 题及原选项/填空/作文内容', dom.reloadExam.progress === '已作答 3 / 67' && dom.reloadExam.q1Checked && dom.reloadExam.q56Value === 'to hold' && dom.reloadExam.q66Value.includes('Draft before reload'), dom.reloadExam);
    addStep('reload-exam', { progress: dom.reloadExam.progress, timerState: dom.reloadExam.timerState, timerText: dom.reloadExam.timerText });

    const plan = await evalJS(`(() => {
      const data = window.__v15.data;
      const overrides = {
        'GK2026-YY-01': 'A',
        'GK2026-YY-21': 'A',
        'GK2026-YY-35': '',
        'GK2026-YY-40': 'A',
        'GK2026-YY-41': 'A',
        'GK2026-YY-56': 'to hold',
        'GK2026-YY-62': 'drawn',
        'GK2026-YY-63': 'which'
      };
      const out = { choice: [], fill: [], essay: [] };
      data.questions.forEach((q) => {
        if (q.kind === 'choice') {
          const key = Object.prototype.hasOwnProperty.call(overrides, q.id) ? overrides[q.id] : q.answer;
          if (key) out.choice.push({ id: q.id, key });
        } else if (q.kind === 'fill') {
          const val = Object.prototype.hasOwnProperty.call(overrides, q.id) ? overrides[q.id] : (q.acceptedAnswers && q.acceptedAnswers[0]) || q.answer;
          out.fill.push({ id: q.id, val });
        } else {
          const val = q.id === 'GK2026-YY-66'
            ? 'Ranking My College Life Essentials\\nFor me, sleep comes first because it keeps me healthy and focused in class. Study comes second since my goal is to build a solid foundation for the future. Socializing comes third, but it still helps me relax and learn from others.'
            : 'Daniel and Rachel suggested that Emily continue her journey by train. Realizing the wisdom in their advice, Emily agreed without hesitation. She thanked them for their kindness and promised to send a postcard when she arrived. On the train, she looked out of the window and thought about how a wrong turn had brought her such warm help.';
          out.essay.push({ id: q.id, val });
        }
      });
      return out;
    })()`);
    addAssert('判分计划覆盖 55 选择（第35题留空）与 10 填空（含大小写/多解样例）及 2 作文', plan.choice.length === 54 && plan.fill.length === 10 && plan.essay.length === 2, { choice: plan.choice.length, fill: plan.fill.length, essay: plan.essay.length });

    for (const item of plan.choice) {
      const chosen = await evalJS(`(() => { const el = document.querySelector('#view-exam input[type=radio][data-qid=${JSON.stringify(item.id)}][value=${JSON.stringify(item.key)}]'); if (!el) return false; el.click(); return true; })()`);
      if (!chosen) throw new Error('选项点击失败：' + JSON.stringify(item));
    }
    for (const item of plan.fill) {
      await evalJS(`(() => { const el = document.querySelector('#view-exam input[data-kind="fill"][data-qid=${JSON.stringify(item.id)}]'); el.value = ${JSON.stringify(item.val)}; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    }
    for (const item of plan.essay) {
      await evalJS(`(() => { const el = document.querySelector('#view-exam textarea[data-kind="essay"][data-qid=${JSON.stringify(item.id)}]'); el.value = ${JSON.stringify(item.val)}; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    }
    const progress = await text('#answer-progress');
    addAssert('第35题留空后已作答 66 / 67', progress === '已作答 66 / 67', progress);

    await click('#btn-submit', '提交判分');
    await waitFor(`document.body.dataset.view === 'result' && document.querySelectorAll('#result-detail-list .detail-item').length === 67`, 25000, '进入判分结果');
    await sleep(200);
    dom.result = {
      view: await evalJS('document.body.dataset.view'),
      score: await text('#score-auto'),
      wrongCount: await text('#wrong-count'),
      writingSelf: await text('#writing-self'),
      weakest: await text('#result-weakest'),
      next: await text('#result-next'),
      wrongItems: await evalJS(`Array.from(document.querySelectorAll('#wrong-list .wrong-item')).map(x => x.dataset.qid)`),
      detailCount: await evalJS(`document.querySelectorAll('#result-detail-list .detail-item').length`),
      methodBlocks: await evalJS(`document.querySelectorAll('#result-detail-list .method-details').length`),
      rubricCounts: await evalJS(`Object.fromEntries(Array.from(document.querySelectorAll('#result-detail-list .detail-item')).filter(x => ['GK2026-YY-66','GK2026-YY-67'].includes(x.dataset.qid)).map(x => [x.dataset.qid, x.querySelectorAll('.self-list li').length]))`),
      q62Status: await evalJS(`document.querySelector('#result-detail-list .detail-item[data-qid="GK2026-YY-62"] .status-pill').textContent.trim()`),
      q63Status: await evalJS(`document.querySelector('#result-detail-list .detail-item[data-qid="GK2026-YY-63"] .status-pill').textContent.trim()`),
      q56WrongText: await evalJS(`document.querySelector('#result-detail-list .detail-item[data-qid="GK2026-YY-56"]').textContent`),
      q1MethodHasTool: await evalJS(`(() => { const el = document.querySelector('#result-detail-list .detail-item[data-qid="GK2026-YY-01"] .method-details'); return el ? { text: el.textContent.includes('正解工具') && el.textContent.includes('干扰工具'), tools: el.querySelectorAll('.method-body li').length } : null; })()`),
      essaySavedLengths: await evalJS(`Object.fromEntries(['GK2026-YY-66','GK2026-YY-67'].map(id => [id, document.querySelector('#result-detail-list .detail-item[data-qid="' + id + '"] .your-answer').textContent.length]))`),
      reviewHint: await text('#review-action-hint')
    };
    addAssert('提交后进入判分结果视图', dom.result.view === 'result', dom.result.view);
    addAssert('自动判分 98.5 / 110（错 Q1/21/40/41/56，未答 Q35；Q62 大小写忽略、Q63 多解得对）', dom.result.score === '98.5 / 110', dom.result.score);
    addAssert('错题/未答计数为 6', dom.result.wrongCount === '6', dom.result.wrongCount);
    addAssert('作文初始显示未自评 2 篇（不自动判分）', dom.result.writingSelf === '未自评 2 篇', dom.result.writingSelf);
    addAssert('诊断最弱指向第21题应用文（体育场馆活动与周边配套信息获取）', dom.result.weakest.includes('体育场馆活动与周边配套信息获取'), dom.result.weakest);
    addAssert('今日先做指向重做第 21 题', dom.result.next.includes('第 21 题'), dom.result.next);
    addAssert('错题归档按序为 Q1/Q21/Q35/Q40/Q41/Q56', JSON.stringify(dom.result.wrongItems) === JSON.stringify(['GK2026-YY-01', 'GK2026-YY-21', 'GK2026-YY-35', 'GK2026-YY-40', 'GK2026-YY-41', 'GK2026-YY-56']), dom.result.wrongItems);
    addAssert('逐题判分列出 67 题且 67 题均带方法卡', dom.result.detailCount === 67 && dom.result.methodBlocks === 67, { detail: dom.result.detailCount, method: dom.result.methodBlocks });
    addAssert('Q62 drawn 判正确、Q63 which 判正确、Q56 to hold 判错', dom.result.q62Status.includes('正确') && dom.result.q63Status.includes('正确') && dom.result.q56WrongText.includes('标准答案：to be held'), { q62: dom.result.q62Status, q63: dom.result.q63Status });
    addAssert('写作自评条数为 Q66 4 条、Q67 4 条', dom.result.rubricCounts['GK2026-YY-66'] === 4 && dom.result.rubricCounts['GK2026-YY-67'] === 4, dom.result.rubricCounts);
    addAssert('第1题方法卡含正解工具/干扰工具四选一', dom.result.q1MethodHasTool && dom.result.q1MethodHasTool.text && dom.result.q1MethodHasTool.tools >= 8, dom.result.q1MethodHasTool);
    addAssert('作文作答原文保留到判分页', dom.result.essaySavedLengths['GK2026-YY-66'] > 100 && dom.result.essaySavedLengths['GK2026-YY-67'] > 100, dom.result.essaySavedLengths);
    addAssert('回炉提示列出 6 题与 2026-12-31', dom.result.reviewHint.includes('2026-12-31') && dom.result.reviewHint.includes('6 题'), dom.result.reviewHint);
    addStep('click-submit', { selector: '#btn-submit', viewAfter: 'result', score: dom.result.score, wrongCount: dom.result.wrongCount, writingSelf: dom.result.writingSelf });

    for (let i = 0; i < 4; i++) {
      await evalJS(`(() => { const el = document.querySelector('#result-detail-list input[type=checkbox][data-self-qid="GK2026-YY-66"][data-self-idx="${i}"]'); el.click(); return true; })()`);
    }
    for (let i = 0; i < 2; i++) {
      await evalJS(`(() => { const el = document.querySelector('#result-detail-list input[type=checkbox][data-self-qid="GK2026-YY-67"][data-self-idx="${i}"]'); el.click(); return true; })()`);
    }
    await sleep(80);
    dom.selfEval = {
      summary: await text('#writing-self'),
      pill66: await text('#self-pill-GK2026-YY-66'),
      pill67: await text('#self-pill-GK2026-YY-67'),
      result66: await text('#self-result-GK2026-YY-66'),
      result67: await text('#self-result-GK2026-YY-67'),
      state: (await state()).selfEval
    };
    addAssert('作文自评汇总为 完整 1 · 部分会 1', dom.selfEval.summary === '完整 1 · 部分会 1', dom.selfEval.summary);
    addAssert('Q66 勾选 4/4 显示完整，Q67 勾选 2/4 显示部分会', dom.selfEval.pill66.includes('完整') && dom.selfEval.result66.includes('4 / 4') && dom.selfEval.pill67.includes('部分会') && dom.selfEval.result67.includes('2 / 4'), dom.selfEval);
    addAssert('作文自评写入本地状态', dom.selfEval.state['GK2026-YY-66'].rating === 'full' && dom.selfEval.state['GK2026-YY-67'].rating === 'partial', dom.selfEval.state);
    addStep('self-eval', { summary: dom.selfEval.summary, r66: dom.selfEval.result66, r67: dom.selfEval.result67 });

    const reflect = {
      prep: '先看了 v14 方法卡，但没有在 120 分钟内完整写完作文。',
      errors: '第 21 题把“场馆开放时间”与“周边配套”混在一起，细节定位错；第 35 题没时间做。',
      next: '阅读先看题干关键词再回文定位；语法填空先判谓语/非谓语再拼写。'
    };
    for (const [id, val] of [['reflect-prep', reflect.prep], ['reflect-errors', reflect.errors], ['reflect-next', reflect.next]]) {
      await evalJS(`(() => { const el = document.getElementById(${JSON.stringify(id)}); el.value = ${JSON.stringify(val)}; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    }
    const sReflect = await state();
    dom.reflection = sReflect.reflection;
    addAssert('交卷后三问（Exam Wrapper）写入本地状态', sReflect.reflection.prep === reflect.prep && sReflect.reflection.errors === reflect.errors && sReflect.reflection.next === reflect.next, sReflect.reflection);
    addStep('exam-wrapper', { reflection: sReflect.reflection });

    await evalJS(`(() => { const d = document.querySelector('#result-detail-list .detail-item[data-qid="GK2026-YY-01"] .method-details'); d.open = true; d.scrollIntoView({ block: 'start' }); return true; })()`);
    await sleep(150);
    const shotMethod = await screenshot('method-q1.png');
    await evalJS('window.scrollTo(0, 0); true');
    await sleep(100);

    await evalJS(`(() => { const sel = document.querySelector('#wrong-list select.error-type[data-qid="GK2026-YY-01"]'); sel.value = '审题偏差'; sel.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    await evalJS(`(() => { const sel = document.querySelector('#wrong-list select.error-type[data-qid="GK2026-YY-21"]'); sel.value = '细节定位错'; sel.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    const sErr = await state();
    addAssert('错因写入本地状态（Q1 审题偏差、Q21 细节定位错）', sErr.errorTypes['GK2026-YY-01'] === '审题偏差' && sErr.errorTypes['GK2026-YY-21'] === '细节定位错', sErr.errorTypes);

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
    addAssert('回炉任务包含 6 道错题/未答', JSON.stringify(dom.reviewCreated.questionIds) === JSON.stringify(['GK2026-YY-01', 'GK2026-YY-21', 'GK2026-YY-35', 'GK2026-YY-40', 'GK2026-YY-41', 'GK2026-YY-56']), dom.reviewCreated.questionIds);
    addStep('click-make-review', { selector: '#btn-make-review', reviewTask: dom.reviewCreated });
    await evalJS('window.scrollTo(0, 0); true');
    await sleep(120);
    const shotResult = await screenshot('result.png');

    await send('Page.reload');
    await waitFor(`document.readyState === 'complete' && !!document.body && document.body.dataset.view === 'entry' && document.getElementById('days-left').textContent === '26'`, 20000, '刷新后入口页恢复');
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
    addAssert('刷新后恢复最该补知识点（体育场馆活动与周边配套信息获取）', dom.reloadEntry.weakest.includes('体育场馆活动与周边配套信息获取'), dom.reloadEntry.weakest);
    addAssert('刷新后恢复上次判分摘要 98.5/110、错题 6 题与作文自评', dom.reloadEntry.lastVisible && dom.reloadEntry.lastText.includes('98.5/110') && dom.reloadEntry.lastText.includes('错题/未答 6 题') && dom.reloadEntry.lastText.includes('完整 1 · 部分会 1'), dom.reloadEntry.lastText);
    addAssert('刷新后恢复待回炉任务 2026-12-31 6 题', dom.reloadEntry.reviewSummary.includes('2026-12-31') && dom.reloadEntry.reviewSummary.includes('6 题'), dom.reloadEntry.reviewSummary);
    addAssert('刷新后显示开始回炉入口', dom.reloadEntry.startReviewVisible === true, dom.reloadEntry.startReviewVisible);
    addStep('reload-entry', { view: 'entry', weakest: dom.reloadEntry.weakest, reviewSummary: dom.reloadEntry.reviewSummary });
    const shotReload = await screenshot('entry-after-reload.png');

    await click('#btn-open-last', '查看上次判分');
    await waitFor(`document.body.dataset.view === 'result' && document.querySelectorAll('#result-detail-list .detail-item').length === 67`, 8000, '查看上次判分');
    await sleep(150);
    addAssert('刷新后判分结果保持 98.5 / 110', (await text('#score-auto')) === '98.5 / 110', await text('#score-auto'));
    addAssert('刷新后作文自评汇总保持 完整 1 · 部分会 1', (await text('#writing-self')) === '完整 1 · 部分会 1', await text('#writing-self'));
    const checked66 = await evalJS(`document.querySelectorAll('#result-detail-list input[type=checkbox][data-self-qid="GK2026-YY-66"]:checked').length`);
    const checked67 = await evalJS(`document.querySelectorAll('#result-detail-list input[type=checkbox][data-self-qid="GK2026-YY-67"]:checked').length`);
    addAssert('刷新后 Q66 勾选 4 项、Q67 勾选 2 项保持', checked66 === 4 && checked67 === 2, { q66: checked66, q67: checked67 });
    const reflectAfter = await evalJS(`({ prep: document.getElementById('reflect-prep').value, errors: document.getElementById('reflect-errors').value, next: document.getElementById('reflect-next').value })`);
    addAssert('刷新后交卷后三问内容保持', reflectAfter.prep === reflect.prep && reflectAfter.errors === reflect.errors && reflectAfter.next === reflect.next, reflectAfter);
    const errAfter = await evalJS(`document.querySelector('#wrong-list select.error-type[data-qid="GK2026-YY-21"]').value`);
    addAssert('刷新后错因选择保持', errAfter === '细节定位错', errAfter);

    await click('#btn-start-review-result', '开始回炉');
    await waitFor(`document.body.dataset.view === 'review' && document.querySelectorAll('#review-question-list .question').length === 6`, 12000, '回炉视图');
    await sleep(150);
    dom.review = {
      view: await evalJS('document.body.dataset.view'),
      title: await text('#review-title'),
      questionIds: await evalJS(`Array.from(document.querySelectorAll('#review-question-list .question')).map(x => x.dataset.qid)`),
      progress: await text('#review-progress'),
      materialOpenCount: await evalJS(`document.querySelectorAll('#review-question-list .review-material[open]').length`),
      q21HasPassage: await evalJS(`(() => { const el = document.querySelector('#review-question-list .question[data-qid="GK2026-YY-21"] .passage-body'); return el ? el.textContent.length > 100 : false; })()`),
      q36HasShared: await evalJS(`false`)
    };
    addAssert('回炉视图按序显示 6 道错题', JSON.stringify(dom.review.questionIds) === JSON.stringify(['GK2026-YY-01', 'GK2026-YY-21', 'GK2026-YY-35', 'GK2026-YY-40', 'GK2026-YY-41', 'GK2026-YY-56']), dom.review.questionIds);
    addAssert('回炉视图初始进度 0 / 6 并展开 6 份材料', dom.review.progress === '回炉已作答 0 / 6' && dom.review.materialOpenCount === 6, { progress: dom.review.progress, materials: dom.review.materialOpenCount });
    addAssert('回炉第 21 题带完整阅读材料', dom.review.q21HasPassage === true, dom.review.q21HasPassage);

    const reviewAnswers = await evalJS(`(() => {
      const data = window.__v15.data;
      const ids = ['GK2026-YY-01', 'GK2026-YY-21', 'GK2026-YY-35', 'GK2026-YY-40', 'GK2026-YY-41', 'GK2026-YY-56'];
      return ids.map((id) => {
        const q = data.questions.find((x) => x.id === id);
        return { id, kind: q.kind, correct: q.kind === 'fill' ? q.acceptedAnswers[0] : q.answer, wrong: 'A' };
      });
    })()`);
    for (const item of reviewAnswers) {
      if (item.kind === 'fill') {
        await evalJS(`(() => { const el = document.querySelector('#view-review input[data-kind="fill"][data-qid=${JSON.stringify(item.id)}]'); el.value = 'wrong'; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      } else {
        const wrongKey = item.id === 'GK2026-YY-01' ? 'A' : (item.correct === 'A' ? 'B' : 'A');
        await click(`#view-review input[type=radio][data-qid="${item.id}"][value="${wrongKey}"]`, `回炉 ${item.id} 错选 ${wrongKey}`);
      }
    }
    addAssert('回炉 6 题全部填答后进度 6 / 6', (await text('#review-progress')) === '回炉已作答 6 / 6', await text('#review-progress'));
    await click('#btn-submit-review', '提交第1次回炉判分');
    await waitFor(`!document.getElementById('review-feedback').hidden`, 5000, '回炉失败反馈');
    const sFail = await state();
    dom.reviewFail = {
      status: sFail.reviewTask.status,
      nextDue: sFail.reviewTask.nextDue,
      attempts: sFail.reviewTask.reviewAttempts.length,
      feedback: (await text('#review-feedback')).slice(0, 260)
    };
    addAssert('回炉首轮有错题：状态 failed、下次仍为 2026-12-31', dom.reviewFail.status === 'failed' && dom.reviewFail.nextDue === '2026-12-31', dom.reviewFail);
    addAssert('回炉失败反馈明确显示未通过', dom.reviewFail.feedback.includes('回炉未通过'), dom.reviewFail.feedback);
    addStep('submit-review-fail', { selector: '#btn-submit-review', status: dom.reviewFail.status, nextDue: dom.reviewFail.nextDue });
    await evalJS('window.scrollTo(0, 0); true');
    await sleep(100);
    const shotRevFail = await screenshot('review-failed.png');

    for (const item of reviewAnswers) {
      if (item.kind === 'fill') {
        await evalJS(`(() => { const el = document.querySelector('#view-review input[data-kind="fill"][data-qid=${JSON.stringify(item.id)}]'); el.value = ${JSON.stringify(item.correct)}; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      } else {
        await click(`#view-review input[type=radio][data-qid="${item.id}"][value="${item.correct}"]`, `回炉订正 ${item.id}=${item.correct}`);
      }
    }
    await click('#btn-submit-review', '提交第2次回炉判分');
    await waitFor(`document.getElementById('review-feedback').textContent.includes('回炉通过')`, 5000, '回炉通过反馈');
    const sPass = await state();
    dom.reviewPass = {
      status: sPass.reviewTask.status,
      nextDue: sPass.reviewTask.nextDue,
      passedAt: sPass.reviewTask.passedAt,
      attempts: sPass.reviewTask.reviewAttempts.length,
      feedback: (await text('#review-feedback')).slice(0, 260)
    };
    addAssert('回炉订正全对后状态 passed、下次复习 2027-01-02', dom.reviewPass.status === 'passed' && dom.reviewPass.nextDue === '2027-01-02' && dom.reviewPass.passedAt === '2026-12-30', dom.reviewPass);
    addAssert('回炉通过留下 2 次尝试记录', dom.reviewPass.attempts === 2, dom.reviewPass.attempts);
    addStep('submit-review-pass', { selector: '#btn-submit-review', status: dom.reviewPass.status, nextDue: dom.reviewPass.nextDue });
    await evalJS('window.scrollTo(0, 0); true');
    await sleep(100);
    const shotRevPass = await screenshot('review-passed.png');

    await click('#btn-back-entry-review', '返回入口');
    await waitFor(`document.body.dataset.view === 'entry'`, 5000, '回炉后返回入口');
    await sleep(150);
    dom.entryAfterReview = {
      reviewTag: await text('#review-status-tag'),
      reviewSummary: await text('#review-summary'),
      weakest: await text('#weakest-text'),
      startReviewHidden: await evalJS(`document.getElementById('btn-start-review').hidden`)
    };
    addAssert('入口显示回炉已通过', dom.entryAfterReview.reviewTag === '已通过', dom.entryAfterReview.reviewTag);
    addAssert('入口显示下次复习 2027-01-02 且隐藏再次回炉按钮', dom.entryAfterReview.reviewSummary.includes('2027-01-02') && dom.entryAfterReview.startReviewHidden === true, dom.entryAfterReview);
    const shotReviewEntry = await screenshot('entry-after-review-passed.png');

    addAssert('页面无未捕获异常', pageErrors.length === 0, pageErrors);
    addAssert('页面无 error 级控制台日志', consoleErrors.length === 0, consoleErrors);

    const finalState = await state();
    const evidence = {
      schema: 'p209-v15-en-exam-runtime-evidence/v1',
      generatedAt: new Date().toISOString(),
      startedAt,
      browser: edgeVer + '（headless=new，CDP 驱动真实点击、刷新与回炉）',
      url: INDEX_URL,
      baseDate: '2026-12-30',
      examDate: '2027-01-25',
      storageKey: STORAGE_KEY,
      steps,
      assertions,
      dom,
      finalState,
      screenshots: [shotExam, shotSevenFive, shotMethod, shotResult, shotReload, shotRevFail, shotRevPass, shotReviewEntry],
      pageErrors,
      consoleErrors
    };
    const evidencePath = path.join(SCREEN_DIR, 'runtime-evidence.json');
    fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n', 'utf8');

    console.log('P209_V15_EN_EXAM_PASS');
    console.log(JSON.stringify({
      assertions: assertions.length,
      steps: steps.length,
      score: dom.result.score,
      wrongCount: dom.result.wrongCount,
      writingSelf: dom.selfEval.summary,
      reviewTaskCount: dom.reviewCreated.questionIds.length,
      reviewFail: dom.reviewFail.status,
      reviewPass: dom.reviewPass.status,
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
  console.error('P209_V15_EN_EXAM_FAIL');
  console.error(err && err.stack ? err.stack : String(err));
  process.exit(1);
});
