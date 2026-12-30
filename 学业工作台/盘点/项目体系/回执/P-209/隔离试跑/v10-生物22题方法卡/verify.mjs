import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const INDEX_URL = pathToFileURL(path.join(HERE, 'index.html')).href;
const EVIDENCE_DIR = path.join(HERE, 'evidence');
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const PROGRESS_KEY = 'p209-v10-bio-progress-v1';
const REVIEW_KEY = 'p209-v10-bio-review-v1';
const METRICS_KEY = 'p209-v10-bio-metrics-v1';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

class CDP {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.ws = null; this.nextId = 1; this.pending = new Map(); }
  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.onopen = () => resolve();
      ws.onerror = (ev) => reject(new Error('WebSocket 连接失败：' + (ev.message || 'error')));
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (!msg.id) {
          if (this.onEvent) this.onEvent(msg);
          return;
        }
        const p = this.pending.get(msg.id);
        if (!p) return;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else p.resolve(msg.result);
      };
    });
  }
  send(method, params = {}, sessionId) {
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this.ws.send(JSON.stringify(payload)); });
  }
  close() { try { this.ws && this.ws.close(); } catch (e) {} }
}

async function launch() {
  if (!fs.existsSync(EDGE)) throw new Error('找不到 Edge：' + EDGE);
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v10-bio-cdp-'));
  const proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${userDir}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('等待 DevTools 端口超时：' + errBuf.slice(-500))), 20000);
    proc.stderr.on('data', chunk => {
      errBuf += chunk.toString();
      const m = errBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    proc.on('exit', code => { if (!/DevTools listening on/.test(errBuf)) { clearTimeout(timer); reject(new Error('Edge 提前退出 code=' + code)); } });
  });
  return { proc, userDir, wsUrl };
}

async function main() {
  const startedAt = new Date().toISOString();
  let edgeVer = 'Microsoft Edge (version unknown)';
  try { edgeVer = execFileSync(EDGE, ['--version'], { encoding: 'utf8' }).trim(); } catch (e) {}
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

  const pageErrors = [], consoleErrors = [];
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
    const t0 = Date.now(); let lastErr = '';
    while (Date.now() - t0 < timeoutMs) {
      try { if (await evalJS(expression)) return true; } catch (e) { lastErr = e.message; }
      await sleep(80);
    }
    throw new Error('等待超时：' + label + (lastErr ? '（最后错误：' + lastErr + '）' : ''));
  }
  async function click(selector, stepName) {
    const ok = await evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return 'not-found'; if (el.disabled) return 'disabled'; el.click(); return true; })()`);
    if (ok !== true) throw new Error(`点击失败 ${stepName || selector}：${ok}`);
    await sleep(80);
  }
  async function text(selector) { return evalJS(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); return el ? el.textContent.trim() : null; })()`); }
  async function screenshot(name) {
    const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const file = path.join(EVIDENCE_DIR, name);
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
    await waitFor(`document.readyState === 'complete' && document.querySelectorAll('#cardList .cardBtn').length === 22`, 15000, 'v10 生物方法卡加载');
    await evalJS(`localStorage.removeItem(${JSON.stringify(PROGRESS_KEY)}); localStorage.removeItem(${JSON.stringify(REVIEW_KEY)}); localStorage.removeItem(${JSON.stringify(METRICS_KEY)}); location.reload(); true`).catch(() => {});
    await waitFor(`document.readyState === 'complete' && document.querySelectorAll('#cardList .cardBtn').length === 22`, 15000, '清空进度后加载');
    await sleep(400);

    dom.initial = {
      title: await text('h1'),
      cardCount: await evalJS(`document.querySelectorAll('#cardList .cardBtn').length`),
      questionId: await evalJS(`document.getElementById('questionCard').dataset.questionId`),
      progressSegs: await evalJS(`document.querySelectorAll('#progressBar .seg').length`),
      thinkLocked: await evalJS(`document.getElementById('stepThink').classList.contains('locked')`),
      thinkDisabled: await evalJS(`document.getElementById('btnRevealThink').disabled`),
      lookHidden: await evalJS(`document.getElementById('lookList').classList.contains('hidden')`),
      reviewLocked: await evalJS(`document.getElementById('stepReview').classList.contains('locked')`),
      reviewDisabled: await evalJS(`document.getElementById('btnRevealReview').disabled`),
      queueText: await text('#reviewQueue'),
    };
    addAssert('页面标题为生物做题方法论教练', dom.initial.title.includes('生物做题方法论教练'), dom.initial.title);
    addAssert('侧栏显示 22 张题卡', dom.initial.cardCount === 22, dom.initial.cardCount);
    addAssert('初始显示第 1 题 GK2026-SW-01', dom.initial.questionId === 'GK2026-SW-01', dom.initial.questionId);
    addAssert('进度条显示 5 个环节', dom.initial.progressSegs === 5, dom.initial.progressSegs);
    addAssert('未选工具前思考步锁定且按钮禁用', dom.initial.thinkLocked && dom.initial.thinkDisabled, dom.initial);
    addAssert('未展开作答前回顾步锁定且按钮禁用', dom.initial.reviewLocked && dom.initial.reviewDisabled, dom.initial);
    addAssert('初始判据列表收起', dom.initial.lookHidden, dom.initial.lookHidden);
    addAssert('初始回炉队列为空', dom.initial.queueText.includes('暂无回炉题'), dom.initial.queueText);
    addStep('open', { questionId: dom.initial.questionId, cardCount: dom.initial.cardCount });

    await click('#btnRevealLook', '展开判据');
    const lookCount = await evalJS(`document.querySelectorAll('#lookList li').length`);
    addAssert('展开判据后显示至少 3 条判据', lookCount >= 3, lookCount);
    addStep('reveal-look', { selector: '#btnRevealLook', lookCount });

    await click('#toolGrid .toolBtn[data-correct="0"]', '选错误工具');
    const wrongFb = await text('#toolFeedback');
    const thinkAfterWrong = await evalJS(`({ locked: document.getElementById('stepThink').classList.contains('locked'), disabled: document.getElementById('btnRevealThink').disabled })`);
    addAssert('选错工具显示 ✗ 及原因', wrongFb.includes('✗') && wrongFb.length > 10, wrongFb);
    addAssert('选错工具不解除思考锁定', thinkAfterWrong.locked && thinkAfterWrong.disabled, thinkAfterWrong);
    await sleep(200);
    const shotWrong = await screenshot('v10-bio-tool-wrong.png');

    await click('#toolGrid .toolBtn[data-correct="1"]', '选正确工具');
    const rightFb = await text('#toolFeedback');
    const thinkAfterRight = await evalJS(`({ locked: document.getElementById('stepThink').classList.contains('locked'), disabled: document.getElementById('btnRevealThink').disabled, progress: JSON.parse(localStorage.getItem(${JSON.stringify(PROGRESS_KEY)}) || '[]') })`);
    addAssert('选对工具显示 ✓ 及原因', rightFb.includes('✓') && rightFb.length > 10, rightFb);
    addAssert('选对工具解锁思考步', !thinkAfterRight.locked && !thinkAfterRight.disabled, thinkAfterRight);
    addAssert('选对工具后进度写入 localStorage', thinkAfterRight.progress.includes('M-SW-01'), thinkAfterRight.progress);
    const metricsAfterTools = await evalJS(`JSON.parse(localStorage.getItem(${JSON.stringify(METRICS_KEY)}) || '{}')['M-SW-01']`);
    addAssert('首点埋点记录首点选错、2 次尝试与 1 个错选工具', metricsAfterTools.firstToolCorrect === false && metricsAfterTools.attempts === 2 && metricsAfterTools.wrongTools.length === 1 && typeof metricsAfterTools.firstToolMs === 'number', metricsAfterTools);
    addStep('pick-tool', { wrongFeedback: wrongFb, rightFeedback: rightFb });

    await click('#btnRevealThink', '展开思考链');
    const thinkCount = await evalJS(`document.querySelectorAll('#thinkList li').length`);
    addAssert('展开思考链显示至少 3 步', thinkCount >= 3, thinkCount);
    await click('#btnRevealAnswer', '展开作答规范');
    const answerText = await text('#answerBox');
    const answerVisible = await evalJS(`!document.getElementById('answerBox').classList.contains('hidden')`);
    addAssert('展开作答规范显示答案形态/检查点/易错点', answerVisible && answerText.includes('答案形态') && answerText.includes('检查点') && answerText.includes('易错点'), answerText.slice(0, 120));
    await evalJS(`(async () => { if (!(window.MathJax && MathJax.startup && MathJax.startup.promise)) return 'no-mathjax'; return await Promise.race([MathJax.startup.promise.then(() => 'ready').catch(e => 'error:' + (e && e.message)), new Promise(r => setTimeout(() => r('timeout'), 4000))]); })()`);
    await sleep(300);
    const shotPass = await screenshot('v10-bio-method-pass.png');
    addStep('full-card', { lookCount, thinkCount, answerLength: answerText.length });

    // 第五步：回顾 / 校准 → 需回炉 → 复测 → 回顾通过 → 移出队列
    const revBefore = await evalJS(`({ locked: document.getElementById('stepReview').classList.contains('locked'), disabled: document.getElementById('btnRevealReview').disabled })`);
    addAssert('作答展开后回顾/校准步解锁', !revBefore.locked && !revBefore.disabled, revBefore);
    await click('#btnRevealReview', '展开回顾校准');
    const revPanel = await evalJS(`({ visible: !document.getElementById('reviewBox').classList.contains('hidden'), checkCount: document.querySelectorAll('#reviewCheckList li').length, optionCount: document.querySelectorAll('#reviewErrorType option').length, checkText: document.getElementById('reviewCheckList').textContent })`);
    addAssert('回顾/校准展示场内检查 4 条', revPanel.visible && revPanel.checkCount === 4 && revPanel.checkText.includes('检查点') && revPanel.checkText.includes('通用检查'), revPanel);
    addAssert('场后校准含错因 8 类（含无错与工具选错）', revPanel.optionCount >= 8, revPanel.optionCount);
    await evalJS(`(() => { const sel = document.getElementById('reviewErrorType'); sel.value = '概念不清'; sel.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('reviewThought').value = '把“露天焚烧”当成一般处理方式，没先按绿色低碳要求逐项判污染与碳排放'; document.getElementById('reviewRule').value = '选非题先圈“不相符”，再按绿色低碳/资源化逐项分类'; document.getElementById('reviewNext').value = '先圈设问正反，再按绿色低碳判据逐项排除'; return true; })()`);
    await click('#btnSaveReview', '保存需回炉记录');
    const savedRelearn = await evalJS(`({ feedback: document.getElementById('reviewFeedback').textContent, stored: JSON.parse(localStorage.getItem(${JSON.stringify(REVIEW_KEY)}) || '{}'), queue: document.getElementById('reviewQueue').textContent, queueBtns: document.querySelectorAll('#reviewQueue .queueBtn').length, cardClass: document.querySelector('#cardList .cardBtn[data-card="M-SW-01"]').className })`);
    addAssert('保存需回炉记录并显示反馈', savedRelearn.feedback.includes('需回炉') && savedRelearn.stored['M-SW-01']?.status === 'relearn' && savedRelearn.stored['M-SW-01'].errorType === '概念不清', savedRelearn.feedback);
    addAssert('回炉队列显示 1 题且题卡带 ↻ 标记', savedRelearn.queue.includes('待回炉 1 题') && savedRelearn.queueBtns === 1 && savedRelearn.cardClass.includes('relearn'), { queue: savedRelearn.queue, cardClass: savedRelearn.cardClass });
    await evalJS(`document.getElementById('stepReview').scrollIntoView({ block: 'start' }); true`);
    await sleep(250);
    const shotReviewRelearn = await screenshot('v10-bio-review-relearn.png');

    await click('#btnRetest', '遮住重做复测');
    const afterRetest = await evalJS(`({ lookHidden: document.getElementById('lookList').classList.contains('hidden'), toolCorrect: document.querySelectorAll('#toolGrid .toolBtn.correct').length, thinkLocked: document.getElementById('stepThink').classList.contains('locked'), answerHidden: document.getElementById('answerBox').classList.contains('hidden'), reviewLocked: document.getElementById('stepReview').classList.contains('locked'), storedStatus: JSON.parse(localStorage.getItem(${JSON.stringify(REVIEW_KEY)}) || '{}')['M-SW-01']?.status })`);
    addAssert('复测遮住答案并锁定后续步骤，保留回炉记录', afterRetest.lookHidden && afterRetest.toolCorrect === 0 && afterRetest.thinkLocked && afterRetest.answerHidden && afterRetest.reviewLocked && afterRetest.storedStatus === 'relearn', afterRetest);
    await click('#btnRevealLook', '复测展开判据');
    await click('#toolGrid .toolBtn[data-correct="1"]', '复测选对工具');
    await click('#btnRevealThink', '复测展开思考');
    await click('#btnRevealAnswer', '复测展开作答');
    await click('#btnRevealReview', '复测展开回顾');
    await evalJS(`(() => { const sel = document.getElementById('reviewErrorType'); sel.value = '无错（回顾通过）'; document.getElementById('reviewThought').value = '复测时先圈“不相符”，再按绿色低碳判据排除'; document.getElementById('reviewRule').value = '选非题：先看设问正反，再按绿色低碳判据逐项排除'; document.getElementById('reviewNext').value = '先圈设问正反，再逐项判污染与碳排放'; return true; })()`);
    await click('#btnSaveReview', '保存回顾通过');
    const savedPass = await evalJS(`({ feedback: document.getElementById('reviewFeedback').textContent, stored: JSON.parse(localStorage.getItem(${JSON.stringify(REVIEW_KEY)}) || '{}'), queue: document.getElementById('reviewQueue').textContent, queueBtns: document.querySelectorAll('#reviewQueue .queueBtn').length, cardClass: document.querySelector('#cardList .cardBtn[data-card="M-SW-01"]').className })`);
    addAssert('复测保存为回顾通过', savedPass.feedback.includes('回顾通过') && savedPass.stored['M-SW-01'].status === 'passed', savedPass.feedback);
    addAssert('通过后移出回炉队列并带 ★ 标记', savedPass.queue.includes('暂无回炉题') && savedPass.queueBtns === 0 && savedPass.cardClass.includes('mastered'), { queue: savedPass.queue, cardClass: savedPass.cardClass });
    await evalJS(`document.getElementById('stepReview').scrollIntoView({ block: 'start' }); true`);
    await sleep(250);
    const shotReviewPassed = await screenshot('v10-bio-review-passed.png');
    dom.review = { revPanel, savedRelearn, afterRetest, savedPass };
    addStep('review-calibration', { errorOptions: revPanel.optionCount, relearnQueue: savedRelearn.queue, passedQueue: savedPass.queue });

    // 切换 22 张卡，确认每题都绑定正确题目且四步状态归零
    const switchResults = [];
    for (let i = 0; i < 22; i++) {
      await click(`#cardList .cardBtn:nth-child(${i + 1})`, `切到第 ${i + 1} 题`);
      await sleep(80);
      const r = await evalJS(`({ idx: ${i}, qid: document.getElementById('questionCard').dataset.questionId, active: document.querySelectorAll('#cardList .cardBtn.active').length, tools: document.querySelectorAll('#toolGrid .toolBtn').length, lookHidden: document.getElementById('lookList').classList.contains('hidden'), thinkLocked: document.getElementById('stepThink').classList.contains('locked'), reviewLocked: document.getElementById('stepReview').classList.contains('locked') })`);
      switchResults.push(r);
    }
    addAssert('22 张题卡均可切换并绑定正确题目', switchResults.every(r => r.active === 1 && r.tools === 4 && r.lookHidden && r.thinkLocked && r.reviewLocked) && switchResults.map(r => r.qid).join(',') === 'GK2026-SW-01,GK2026-SW-02,GK2026-SW-03,GK2026-SW-04,GK2026-SW-05,GK2026-SW-06,GK2026-SW-07,GK2026-SW-08,GK2026-SW-09,GK2026-SW-10,GK2026-SW-11,GK2026-SW-12,GK2026-SW-13,GK2026-SW-14,GK2026-SW-15,GK2026-SW-16,GK2026-SW-17,GK2026-SW-18,GK2026-SW-19,GK2026-SW-20,GK2026-SW-21,GK2026-SW-22', switchResults);
    await evalJS(`(async () => { if (!(window.MathJax && MathJax.startup && MathJax.startup.promise)) return 'no-mathjax'; return await Promise.race([MathJax.startup.promise.then(() => 'ready').catch(e => 'error:' + (e && e.message)), new Promise(r => setTimeout(() => r('timeout'), 4000))]); })()`);
    await sleep(250);
    const shotLast = await screenshot('v10-bio-last-card.png');
    addStep('switch-all-cards', { count: switchResults.length });

    // 生物版专项：第 7 题 Markdown 表格渲染、第 14 题题库错位修复、图依赖提示
    await click('#cardList .cardBtn:nth-child(7)', '切到第 7 题检查表格');
    await evalJS(`window.scrollTo(0, 0); true`);
    await sleep(250);
    const tableRender = await evalJS(`({ rows: document.querySelectorAll('#questionCard table.qTable tr').length, rawPipe: document.getElementById('questionCard').textContent.includes('|---') })`);
    const shotTable = await screenshot('v10-bio-table-q7.png');
    addAssert('第 7 题数据表渲染为 HTML 表格且无原始分隔行', tableRender.rows >= 3 && !tableRender.rawPipe, tableRender);

    await click('#cardList .cardBtn:nth-child(14)', '切到第 14 题检查错位修复');
    await sleep(250);
    const repaired14 = await evalJS(`({ stem: document.querySelector('#questionCard .qStem').textContent, optA: document.querySelector('#questionCard .qOptions li')?.textContent || '', figChip: document.querySelector('#questionCard .chip.warn')?.textContent || '' })`);
    const shotQ14 = await screenshot('v10-bio-figure-q14.png');
    addAssert('第 14 题题干错位已修复且显示图依赖提示', repaired14.stem.includes('A、B 区段的染色体') && repaired14.stem.includes('下列叙述错误的是') && !repaired14.optA.includes('下列叙述') && repaired14.figChip.includes('图依赖'), repaired14);

    await click('#cardList .cardBtn:nth-child(22)', '切到第 22 题检查图依赖提示');
    await sleep(250);
    const fig22 = await evalJS(`({ figChip: document.querySelector('#questionCard .chip.warn')?.textContent || '', hasSub: document.getElementById('questionCard').textContent.includes('sgRNA6') })`);
    const shotQ22 = await screenshot('v10-bio-figure-q22.png');
    addAssert('第 22 题显示图依赖提示且图表文字保留', fig22.figChip.includes('图依赖') && fig22.hasSub, fig22);

    // 刷新持久化：第 1 张卡完成标记保留
    await send('Page.reload');
    await waitFor(`document.readyState === 'complete' && document.querySelectorAll('#cardList .cardBtn').length === 22`, 12000, '刷新后加载');
    await sleep(250);
    const afterReload = await evalJS(`({ done: document.querySelectorAll('#cardList .cardBtn.done').length, mastered: document.querySelectorAll('#cardList .cardBtn.mastered').length, stored: JSON.parse(localStorage.getItem(${JSON.stringify(PROGRESS_KEY)}) || '[]'), review: JSON.parse(localStorage.getItem(${JSON.stringify(REVIEW_KEY)}) || '{}'), metrics: JSON.parse(localStorage.getItem(${JSON.stringify(METRICS_KEY)}) || '{}'), summary: document.getElementById('metricsSummary').textContent, queue: document.getElementById('reviewQueue').textContent })`);
    addAssert('刷新后完成标记保留 1 张', afterReload.done === 1 && afterReload.stored.includes('M-SW-01'), afterReload);
    addAssert('刷新后回顾通过记录保留且回炉队列为空', afterReload.mastered === 1 && afterReload.review['M-SW-01']?.status === 'passed' && afterReload.queue.includes('暂无回炉题'), { mastered: afterReload.mastered, review: afterReload.review['M-SW-01'], queue: afterReload.queue });
    addAssert('刷新后首点/计时记录保留且摘要正确', afterReload.metrics['M-SW-01']?.firstToolCorrect === false && afterReload.metrics['M-SW-01'].attempts === 3 && afterReload.summary.includes('首点选错 1 题'), { metric: afterReload.metrics['M-SW-01'], summary: afterReload.summary });

    addAssert('页面无异常', pageErrors.length === 0, pageErrors);
    addAssert('无 error 控制台日志', consoleErrors.length === 0, consoleErrors);

    const evidence = {
      schema: 'p209/v10-bio-runtime-evidence/v0.1',
      startedAt, finishedAt: new Date().toISOString(), edgeVersion: edgeVer, url: INDEX_URL,
      totalAssertions: assertions.length, passed: assertions.filter(a => a.ok).length, failed: 0,
      pageErrors, consoleErrors, steps, assertions, dom, switchResults, afterReload,
      screenshots: [shotWrong, shotPass, shotReviewRelearn, shotReviewPassed, shotLast, shotTable, shotQ14, shotQ22],
      verdict: 'P209_V10_BIO_METHOD_RUNTIME_PASS',
    };
    fs.writeFileSync(path.join(EVIDENCE_DIR, 'runtime-evidence.json'), JSON.stringify(evidence, null, 2) + '\n', 'utf8');
    console.log(JSON.stringify({ verdict: evidence.verdict, totalAssertions: evidence.totalAssertions, steps: steps.length, screenshots: evidence.screenshots.map(s => s.file), pageErrors, consoleErrors }, null, 2));
  } finally {
    cdp.close();
    try { proc.kill(); } catch (e) {}
    await sleep(300);
    try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
  }
}

main().catch(err => { console.error('P209_V10_BIO_METHOD_RUNTIME_FAIL', err && err.stack || err); process.exit(1); });
