import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const INDEX_URL = pathToFileURL(path.join(HERE, 'index.html')).href;
const STORAGE_KEY = 'p209-v8-full-exam-state-v1';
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
  close() {
    try { this.ws && this.ws.close(); } catch (e) {}
  }
}

async function launch() {
  if (!fs.existsSync(EDGE)) throw new Error('找不到 Edge：' + EDGE);
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v6-cdp-'));
  const proc = spawn(EDGE, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDir}`,
    'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('等待 DevTools 端口超时：' + errBuf.slice(-500))), 20000);
    proc.stderr.on('data', (chunk) => {
      errBuf += chunk.toString();
      const m = errBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.on('exit', (code) => {
      if (!/DevTools listening on/.test(errBuf)) {
        clearTimeout(timer);
        reject(new Error('Edge 提前退出 code=' + code + ' err=' + errBuf.slice(-500)));
      }
    });
  });
  return { proc, userDir, wsUrl };
}

async function main() {
  const startedAt = new Date().toISOString();
  const edgeVer = (() => {
    try {
      const out = execFileSync(EDGE, ['--version'], { encoding: 'utf8' });
      return out.trim();
    } catch (e) { return 'Microsoft Edge (version unknown)'; }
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
    if (res.exceptionDetails) {
      throw new Error('页面脚本异常：' + (res.exceptionDetails.exception?.description || res.exceptionDetails.text));
    }
    return res.result.value;
  }
  async function waitFor(expression, timeoutMs = 12000, label = expression) {
    const t0 = Date.now();
    let lastErr = '';
    while (Date.now() - t0 < timeoutMs) {
      try {
        if (await evalJS(expression)) return true;
      } catch (e) { lastErr = e.message; }
      await sleep(80);
    }
    throw new Error('等待超时：' + label + (lastErr ? '（最后错误：' + lastErr + '）' : ''));
  }
  async function click(selector, stepName) {
    const ok = await evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; if (el.disabled) return 'disabled'; el.click(); return true; })()`);
    if (ok !== true) throw new Error(`点击失败 ${stepName || selector}：${ok}`);
    await sleep(60);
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
    await sleep(250);

    const entry = {
      view: await evalJS('document.body.dataset.view'),
      daysLeft: await text('#days-left'),
      weakest: await text('#weakest-text'),
      first: await text('#today-first-text'),
      cta: await text('#cta-enter'),
      source: (await text('.source-box')).slice(0, 220)
    };
    dom.initialEntry = entry;
    addAssert('入口页显示倒计时 26 天', entry.daysLeft === '26', entry.daysLeft);
    addAssert('首次进入诚实显示尚未诊断', entry.weakest.includes('尚未诊断'), entry.weakest);
    addAssert('入口页显示今天先做题组', entry.first.includes('2026 湖北高考'), entry.first);
    addStep('open-entry', { view: entry.view, daysLeft: entry.daysLeft });

    await click('#cta-enter', '进入19题整卷');
    await waitFor(`document.body.dataset.view === 'exam' && document.querySelectorAll('#question-list .question').length === 19`, 8000, '进入作答视图');
    addStep('click-enter', { selector: '#cta-enter', viewAfter: 'exam', questionCards: 19 });
    dom.exam = {
      title: await text('#exam-title'),
      timerInitial: await text('#exam-timer'),
      questionCount: await evalJS(`document.querySelectorAll('#question-list .question').length`)
    };
    addAssert('作答视图渲染 19 道真实题', dom.exam.questionCount === 19, dom.exam.questionCount);
    addAssert('初始倒计时为 120:00', dom.exam.timerInitial === '120:00', dom.exam.timerInitial);
    await evalJS(`(async () => { if (window.MathJax && MathJax.startup && MathJax.startup.promise) await MathJax.startup.promise; return true; })()`);
    await sleep(300);
    const shotExam = await screenshot('exam.png');

    await click('#btn-start', '开始计时作答');
    await sleep(1200);
    const timerState = await text('#timer-state');
    const timerText = await text('#exam-timer');
    addAssert('计时器进入计时中', timerState === '计时中', timerState);
    addAssert('计时 1.2 秒后倒计时文本下降', timerText !== '120:00', timerText);
    addStep('start-timer', { selector: '#btn-start', timerState, timerText });

    const answers = {
      'GK2026-SX-01': 'B',
      'GK2026-SX-02': 'A',
      'GK2026-SX-03': 'A',
      'GK2026-SX-04': 'D',
      'GK2026-SX-05': 'D',
      'GK2026-SX-06': 'B',
      'GK2026-SX-07': 'B',
      'GK2026-SX-08': 'A'
    };
    for (const [qid, key] of Object.entries(answers)) {
      await click(`#view-exam input[type=radio][data-qid="${qid}"][value="${key}"]`, `单选 ${qid}=${key}`);
    }
    for (const key of ['A', 'C', 'D']) {
      await click(`#view-exam input[type=checkbox][data-qid="GK2026-SX-09"][value="${key}"]`, `多选 GK2026-SX-09=${key}`);
    }
    for (const key of ['B']) {
      await click(`#view-exam input[type=checkbox][data-qid="GK2026-SX-10"][value="${key}"]`, `多选 GK2026-SX-10=${key}`);
    }
    for (const key of ['B', 'C', 'D']) {
      await click(`#view-exam input[type=checkbox][data-qid="GK2026-SX-11"][value="${key}"]`, `多选 GK2026-SX-11=${key}`);
    }
    for (const [qid, val] of [['GK2026-SX-12', '√66/6'], ['GK2026-SX-13', '3π/2,1'], ['GK2026-SX-14', '∛12/2']]) {
      await evalJS(`(() => { const el = document.querySelector('#view-exam input.fill-input[data-qid="${qid}"]'); el.value = ${JSON.stringify(val)}; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    }
    const subjective = [
      ['GK2026-SX-15', 'full', '证明 DE∥BC₁ 得线面平行；建系设 2t，用线面角解得 t=1，距离 1。'],
      ['GK2026-SX-16', 'full', '(1) 余弦定理得 cos A=1/3；(2) 建系得 CE=3√5。'],
      ['GK2026-SX-17', 'partial', '第(1)问分布列；第(2)问写出 P(X>k)=(1-p)^k 并做条件概率证明。'],
      ['GK2026-SX-18', 'none', '只会第(1)问椭圆方程，第(2)问不会。'],
      ['GK2026-SX-19', 'full', '第(1)问 D(-1)=(0,3/2)；第(2)(3)问写出证明思路。']
    ];
    for (const [qid, rating, val] of subjective) {
      await evalJS(`(() => { const el = document.querySelector('#view-exam textarea[data-kind="subjective"][data-qid="${qid}"]'); el.value = ${JSON.stringify(val)}; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await click(`#view-exam input[type=radio][data-self-qid="${qid}"][value="${rating}"]`, `主观题自评 ${qid}=${rating}`);
    }
    const progress = await text('#answer-progress');
    addAssert('19 题全部作答', progress === '已作答 19 / 19', progress);

    await click('#btn-submit', '提交判分');
    await waitFor(`document.body.dataset.view === 'result'`, 8000, '进入判分结果');
    await sleep(120);
    dom.result = {
      view: await evalJS('document.body.dataset.view'),
      score: await text('#score-auto'),
      wrongCount: await text('#wrong-count'),
      subjective: await text('#subjective-self'),
      weakest: await text('#result-weakest'),
      next: await text('#result-next'),
      wrongItems: await evalJS(`Array.from(document.querySelectorAll('#wrong-list .wrong-item')).map(x => x.dataset.qid)`),
      partialPill: await evalJS(`(document.querySelector('#result-detail-list .detail-item[data-qid="GK2026-SX-10"] .status-pill') || {}).textContent || ''`),
      partialPillTrim: await evalJS(`((document.querySelector('#result-detail-list .detail-item[data-qid="GK2026-SX-10"] .status-pill') || {}).textContent || '').trim()`),
      detailCount: await evalJS(`document.querySelectorAll('#result-detail-list .detail-item').length`),
      rubricCounts: await evalJS(`Object.fromEntries(Array.from(document.querySelectorAll('#result-detail-list .detail-item')).filter(x => ['GK2026-SX-15','GK2026-SX-16','GK2026-SX-17','GK2026-SX-18','GK2026-SX-19'].includes(x.dataset.qid)).map(x => [x.dataset.qid, x.querySelectorAll('.solution-body li').length]))`)
    };
    addAssert('提交后进入判分结果视图', dom.result.view === 'result', dom.result.view);
    addAssert('客观题自动判分 65 / 73（第3题0分、第10题部分3分）', dom.result.score === '65 / 73', dom.result.score);
    addAssert('客观未全对计数为 2（错题 + 部分得分）', dom.result.wrongCount === '2', dom.result.wrongCount);
    addAssert('多选部分给分显示 部分正确 +3 / 6 分', dom.result.partialPillTrim.includes('部分正确') && dom.result.partialPillTrim.includes('+3 / 6'), dom.result.partialPillTrim);
    addAssert('主观题显示聚合自评（含部分会）且不自动判分', dom.result.subjective.includes('部分会') && dom.result.subjective.includes('完整') && dom.result.subjective.includes('不会'), dom.result.subjective);
    addAssert('诊断指向最弱知识点集合运算与三角函数求值', dom.result.weakest.includes('集合运算与三角函数求值'), dom.result.weakest);
    addAssert('错题归档列出 GK2026-SX-03 与部分得分 GK2026-SX-10', JSON.stringify(dom.result.wrongItems) === JSON.stringify(['GK2026-SX-03','GK2026-SX-10']), dom.result.wrongItems);
    addAssert('逐题判分列出 19 题', dom.result.detailCount === 19, dom.result.detailCount);
    addAssert('5 道主观题都有逐问自评细则（至少 2 条）', ['GK2026-SX-15','GK2026-SX-16','GK2026-SX-17','GK2026-SX-18','GK2026-SX-19'].every(id => dom.result.rubricCounts[id] >= 2), dom.result.rubricCounts);
    addStep('click-submit', { selector: '#btn-submit', viewAfter: 'result', score: dom.result.score, wrongCount: dom.result.wrongCount, subjective: dom.result.subjective });

    await evalJS(`(() => { const sel = document.querySelector('#wrong-list select.error-type[data-qid="GK2026-SX-03"]'); sel.value = '概念不清'; sel.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    const sErr = await state();
    addAssert('错因写入本地状态', sErr.errorTypes['GK2026-SX-03'] === '概念不清', sErr.errorTypes);
    await evalJS(`(() => { const sel = document.querySelector('#wrong-list select.error-type[data-qid="GK2026-SX-10"]'); sel.value = '漏选（部分得分）'; sel.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    const sErr2 = await state();
    addAssert('部分得分的漏选错因写入本地状态', sErr2.errorTypes['GK2026-SX-10'] === '漏选（部分得分）', sErr2.errorTypes);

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
    addAssert('回炉任务包含客观未全对 GK2026-SX-03 与 GK2026-SX-10', JSON.stringify(dom.reviewCreated.questionIds) === JSON.stringify(['GK2026-SX-03','GK2026-SX-10']), dom.reviewCreated.questionIds);
    addStep('click-make-review', { selector: '#btn-make-review', reviewTask: dom.reviewCreated });

    const shotResult = await screenshot('result.png');

    await send('Page.reload');
    await waitFor(`document.readyState === 'complete' && !!document.body && document.body.dataset.view === 'entry' && document.getElementById('days-left').textContent === '26'`, 15000, '刷新后入口页恢复');
    await sleep(300);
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
    addAssert('刷新后恢复最该补知识点', dom.reloadEntry.weakest.includes('集合运算与三角函数求值'), dom.reloadEntry.weakest);
    addAssert('刷新后恢复上次判分摘要 65/73', dom.reloadEntry.lastVisible && dom.reloadEntry.lastText.includes('65/73'), dom.reloadEntry.lastText);
    addAssert('刷新后恢复待回炉任务 2026-12-31 2 题', dom.reloadEntry.reviewSummary.includes('2026-12-31') && dom.reloadEntry.reviewSummary.includes('2 题'), dom.reloadEntry.reviewSummary);
    addAssert('刷新后显示开始回炉入口', dom.reloadEntry.startReviewVisible, dom.reloadEntry.startReviewVisible);
    addStep('reload-entry', { view: 'entry', weakest: dom.reloadEntry.weakest, reviewSummary: dom.reloadEntry.reviewSummary });
    const shotReload = await screenshot('entry-after-reload.png');

    await click('#btn-open-last', '查看上次判分');
    await waitFor(`document.body.dataset.view === 'result'`, 5000, '查看上次判分');
    addAssert('刷新后判分结果保持 65/73', (await text('#score-auto')) === '65 / 73', await text('#score-auto'));
    await click('#btn-start-review-result', '开始回炉');
    await waitFor(`document.body.dataset.view === 'review' && document.querySelectorAll('#review-question-list .question').length === 2`, 8000, '回炉视图');
    dom.review = {
      view: await evalJS('document.body.dataset.view'),
      title: await text('#review-title'),
      questionIds: await evalJS(`Array.from(document.querySelectorAll('#review-question-list .question')).map(x => x.dataset.qid)`)
    };
    addAssert('回炉视图显示 2 道未全对题', JSON.stringify(dom.review.questionIds) === JSON.stringify(['GK2026-SX-03','GK2026-SX-10']), dom.review.questionIds);
    await click('#view-review input[type=radio][data-qid="GK2026-SX-03"][value="C"]', '回炉 GK2026-SX-03 选 C');
    await click('#view-review input[type=checkbox][data-qid="GK2026-SX-10"][value="B"]', '回炉 GK2026-SX-10 选 B');
    await click('#view-review input[type=checkbox][data-qid="GK2026-SX-10"][value="C"]', '回炉 GK2026-SX-10 选 C');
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
    dom.entryAfterReview = {
      reviewTag: await text('#review-status-tag'),
      reviewSummary: await text('#review-summary'),
      weakest: await text('#weakest-text')
    };
    addAssert('入口显示回炉已通过', dom.entryAfterReview.reviewTag === '已通过', dom.entryAfterReview.reviewTag);
    addAssert('入口显示下次复习 2027-01-02', dom.entryAfterReview.reviewSummary.includes('2027-01-02'), dom.entryAfterReview.reviewSummary);
    const shotReview = await screenshot('entry-after-review-passed.png');

    const finalState = await state();
    const evidence = {
      schema: 'p209-v8-runtime-evidence/v1',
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
      screenshots: [shotExam, shotResult, shotReload, shotReview],
      pageErrors,
      consoleErrors
    };
    const evidencePath = path.join(SCREEN_DIR, 'runtime-evidence.json');
    fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n', 'utf8');

    addAssert('页面无未捕获异常', pageErrors.length === 0, pageErrors);
    addAssert('页面无 error 级控制台日志', consoleErrors.length === 0, consoleErrors);

    console.log('P209_V8_FULLPAPER_PASS');
    console.log(JSON.stringify({
      assertions: assertions.length,
      steps: steps.length,
      score: dom.result.score,
      wrongCount: dom.result.wrongCount,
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
    try {
      await sleep(300);
      fs.rmSync(userDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    } catch (e) {}
  }
}

main().catch((err) => {
  console.error('P209_V8_FULLPAPER_FAIL');
  console.error(err && err.stack ? err.stack : String(err));
  process.exit(1);
});
