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
const PROGRESS_KEY = 'p209-v14-yy-progress-v1';
const REVIEW_KEY = 'p209-v14-yy-review-v1';
const METRICS_KEY = 'p209-v14-yy-metrics-v1';
const EXPECTED_QIDS = Array.from({ length: 67 }, (_, i) => `GK2026-YY-${String(i + 1).padStart(2, '0')}`).join(',');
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
        if (!msg.id) { if (this.onEvent) this.onEvent(msg); return; }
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
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v14-yy-cdp-'));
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
  async function waitFor(expression, timeoutMs = 15000, label = expression) {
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
    await sleep(60);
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
    await waitFor(`document.readyState === 'complete' && document.querySelectorAll('#cardList .cardBtn').length === 67`, 15000, 'v14 英语方法卡加载');
    await evalJS(`localStorage.removeItem(${JSON.stringify(PROGRESS_KEY)}); localStorage.removeItem(${JSON.stringify(REVIEW_KEY)}); localStorage.removeItem(${JSON.stringify(METRICS_KEY)}); location.reload(); true`).catch(() => {});
    await waitFor(`document.readyState === 'complete' && document.querySelectorAll('#cardList .cardBtn').length === 67`, 15000, '清空进度后加载');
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
      passageChars: await evalJS(`(document.querySelector('#questionCard .passageText')?.textContent || '').trim().length`),
      passageSummary: await text('#questionCard .passageBox summary'),
      topChips: await text('#questionCard .qTop'),
      options: await evalJS(`document.querySelectorAll('#questionCard .qOptions li').length`),
      stem: await evalJS(`document.querySelector('#questionCard .qStem')?.textContent || ''`),
    };
    addAssert('页面标题为英语做题方法论教练', dom.initial.title.includes('英语做题方法论教练'), dom.initial.title);
    addAssert('侧栏显示 67 张题卡', dom.initial.cardCount === 67, dom.initial.cardCount);
    addAssert('初始显示第 1 题 GK2026-YY-01', dom.initial.questionId === 'GK2026-YY-01', dom.initial.questionId);
    addAssert('进度条显示 5 个环节', dom.initial.progressSegs === 5, dom.initial.progressSegs);
    addAssert('未选工具前思考步锁定且按钮禁用', dom.initial.thinkLocked && dom.initial.thinkDisabled, dom.initial);
    addAssert('未展开作答前回顾步锁定且按钮禁用', dom.initial.reviewLocked && dom.initial.reviewDisabled, dom.initial);
    addAssert('初始判据列表收起', dom.initial.lookHidden, dom.initial.lookHidden);
    addAssert('初始回炉队列为空', dom.initial.queueText.includes('暂无回炉题'), dom.initial.queueText);
    addAssert('第 1 题展示听力录音原文、3 个选项与需音频提示', dom.initial.passageChars > 100 && dom.initial.options === 3 && dom.initial.passageSummary.includes('录音原文') && dom.initial.topChips.includes('需音频') && dom.initial.stem.includes('Who is the man'), { passageChars: dom.initial.passageChars, options: dom.initial.options, summary: dom.initial.passageSummary, chips: dom.initial.topChips.slice(0, 200) });
    addStep('open', { questionId: dom.initial.questionId, cardCount: dom.initial.cardCount, passageChars: dom.initial.passageChars });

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
    const shotWrong = await screenshot('v14-yy-tool-wrong.png');

    await click('#toolGrid .toolBtn[data-correct="1"]', '选正确工具');
    const rightFb = await text('#toolFeedback');
    const thinkAfterRight = await evalJS(`({ locked: document.getElementById('stepThink').classList.contains('locked'), disabled: document.getElementById('btnRevealThink').disabled, progress: JSON.parse(localStorage.getItem(${JSON.stringify(PROGRESS_KEY)}) || '[]') })`);
    addAssert('选对工具显示 ✓ 及原因', rightFb.includes('✓') && rightFb.length > 10, rightFb);
    addAssert('选对工具解锁思考步', !thinkAfterRight.locked && !thinkAfterRight.disabled, thinkAfterRight);
    addAssert('选对工具后进度写入 localStorage', thinkAfterRight.progress.includes('M-YY-01'), thinkAfterRight.progress);
    const metricsAfterTools = await evalJS(`JSON.parse(localStorage.getItem(${JSON.stringify(METRICS_KEY)}) || '{}')['M-YY-01']`);
    addAssert('首点埋点记录首点选错、2 次尝试与 1 个错选工具', metricsAfterTools.firstToolCorrect === false && metricsAfterTools.attempts === 2 && metricsAfterTools.wrongTools.length === 1 && typeof metricsAfterTools.firstToolMs === 'number', metricsAfterTools);
    addStep('pick-tool', { wrongFeedback: wrongFb, rightFeedback: rightFb });

    await click('#btnRevealThink', '展开思考链');
    const thinkCount = await evalJS(`document.querySelectorAll('#thinkList li').length`);
    addAssert('展开思考链显示至少 3 步', thinkCount >= 3, thinkCount);
    await click('#btnRevealAnswer', '展开作答规范');
    const answerText = await text('#answerBox');
    const answerVisible = await evalJS(`!document.getElementById('answerBox').classList.contains('hidden')`);
    addAssert('展开作答规范显示答案形态/检查点/易错点', answerVisible && answerText.includes('答案形态') && answerText.includes('检查点') && answerText.includes('易错点'), answerText.slice(0, 120));
    await sleep(300);
    const shotPass = await screenshot('v14-yy-method-pass.png');
    addStep('full-card', { lookCount, thinkCount, answerLength: answerText.length });

    const revBefore = await evalJS(`({ locked: document.getElementById('stepReview').classList.contains('locked'), disabled: document.getElementById('btnRevealReview').disabled })`);
    addAssert('作答展开后回顾/校准步解锁', !revBefore.locked && !revBefore.disabled, revBefore);
    await click('#btnRevealReview', '展开回顾校准');
    const revPanel = await evalJS(`({ visible: !document.getElementById('reviewBox').classList.contains('hidden'), checkCount: document.querySelectorAll('#reviewCheckList li').length, optionCount: document.querySelectorAll('#reviewErrorType option').length, checkText: document.getElementById('reviewCheckList').textContent })`);
    addAssert('回顾/校准展示场内检查 4 条', revPanel.visible && revPanel.checkCount === 4 && revPanel.checkText.includes('检查点') && revPanel.checkText.includes('通用检查'), revPanel);
    addAssert('场后校准含英语 12 类错因（含无错与未作答）', revPanel.optionCount >= 12, revPanel.optionCount);
    await evalJS(`(() => { const sel = document.getElementById('reviewErrorType'); sel.value = '细节定位错'; sel.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('reviewThought').value = '只抓住 job 相关词就猜，没有回看女士安排办卡、参观、谈职责的接待流程'; document.getElementById('reviewRule').value = '听力身份题：抓称呼之外的流程线索，如办卡、参观、职责，判断是入职而非面试'; document.getElementById('reviewNext').value = '先圈出三处流程动作，再判断人物身份，不用单个词猜'; return true; })()`);
    await click('#btnSaveReview', '保存需回炉记录');
    const savedRelearn = await evalJS(`({ feedback: document.getElementById('reviewFeedback').textContent, stored: JSON.parse(localStorage.getItem(${JSON.stringify(REVIEW_KEY)}) || '{}'), queue: document.getElementById('reviewQueue').textContent, queueBtns: document.querySelectorAll('#reviewQueue .queueBtn').length, cardClass: document.querySelector('#cardList .cardBtn[data-card="M-YY-01"]').className })`);
    addAssert('保存需回炉记录并显示反馈', savedRelearn.feedback.includes('需回炉') && savedRelearn.stored['M-YY-01']?.status === 'relearn' && savedRelearn.stored['M-YY-01'].errorType === '细节定位错', savedRelearn.feedback);
    addAssert('回炉队列显示 1 题且题卡带回炉标记', savedRelearn.queue.includes('待回炉 1 题') && savedRelearn.queueBtns === 1 && savedRelearn.cardClass.includes('relearn'), { queue: savedRelearn.queue, cardClass: savedRelearn.cardClass });
    await evalJS(`document.getElementById('stepReview').scrollIntoView({ block: 'start' }); true`);
    await sleep(250);
    const shotReviewRelearn = await screenshot('v14-yy-review-relearn.png');

    await click('#btnRetest', '遮住重做复测');
    const afterRetest = await evalJS(`({ lookHidden: document.getElementById('lookList').classList.contains('hidden'), toolCorrect: document.querySelectorAll('#toolGrid .toolBtn.correct').length, thinkLocked: document.getElementById('stepThink').classList.contains('locked'), answerHidden: document.getElementById('answerBox').classList.contains('hidden'), reviewLocked: document.getElementById('stepReview').classList.contains('locked'), storedStatus: JSON.parse(localStorage.getItem(${JSON.stringify(REVIEW_KEY)}) || '{}')['M-YY-01']?.status })`);
    addAssert('复测遮住答案并锁定后续步骤，保留回炉记录', afterRetest.lookHidden && afterRetest.toolCorrect === 0 && afterRetest.thinkLocked && afterRetest.answerHidden && afterRetest.reviewLocked && afterRetest.storedStatus === 'relearn', afterRetest);
    await click('#btnRevealLook', '复测展开判据');
    await click('#toolGrid .toolBtn[data-correct="1"]', '复测选对工具');
    await click('#btnRevealThink', '复测展开思考');
    await click('#btnRevealAnswer', '复测展开作答');
    await click('#btnRevealReview', '复测展开回顾');
    await evalJS(`(() => { const sel = document.getElementById('reviewErrorType'); sel.value = '无错（回顾通过）'; document.getElementById('reviewThought').value = '复测先找办卡、参观、谈职责三处接待线索，再判断是新员工'; document.getElementById('reviewRule').value = '听力身份题看接待流程链，不靠单个词'; document.getElementById('reviewNext').value = '先圈三处流程动作再选身份'; return true; })()`);
    await click('#btnSaveReview', '保存回顾通过');
    const savedPass = await evalJS(`({ feedback: document.getElementById('reviewFeedback').textContent, stored: JSON.parse(localStorage.getItem(${JSON.stringify(REVIEW_KEY)}) || '{}'), queue: document.getElementById('reviewQueue').textContent, queueBtns: document.querySelectorAll('#reviewQueue .queueBtn').length, cardClass: document.querySelector('#cardList .cardBtn[data-card="M-YY-01"]').className })`);
    addAssert('复测保存为回顾通过', savedPass.feedback.includes('回顾通过') && savedPass.stored['M-YY-01'].status === 'passed', savedPass.feedback);
    addAssert('通过后移出回炉队列并带通过标记', savedPass.queue.includes('暂无回炉题') && savedPass.queueBtns === 0 && savedPass.cardClass.includes('mastered'), { queue: savedPass.queue, cardClass: savedPass.cardClass });
    await evalJS(`document.getElementById('stepReview').scrollIntoView({ block: 'start' }); true`);
    await sleep(250);
    const shotReviewPassed = await screenshot('v14-yy-review-passed.png');
    dom.review = { revPanel, savedRelearn, afterRetest, savedPass };
    addStep('review-calibration', { errorOptions: revPanel.optionCount, relearnQueue: savedRelearn.queue, passedQueue: savedPass.queue });

    const switchResults = [];
    for (let i = 0; i < 67; i++) {
      await click(`#cardList .cardBtn:nth-child(${i + 1})`, `切到第 ${i + 1} 题`);
      await sleep(45);
      const r = await evalJS(`(() => { const stemAll = document.querySelector('#questionCard .qStem')?.textContent || ''; return { idx: ${i}, qid: document.getElementById('questionCard').dataset.questionId, active: document.querySelectorAll('#cardList .cardBtn.active').length, tools: document.querySelectorAll('#toolGrid .toolBtn').length, correctIdx: Array.from(document.querySelectorAll('#toolGrid .toolBtn')).findIndex(b => b.dataset.correct === '1'), lookHidden: document.getElementById('lookList').classList.contains('hidden'), thinkLocked: document.getElementById('stepThink').classList.contains('locked'), reviewLocked: document.getElementById('stepReview').classList.contains('locked'), passageChars: (document.querySelector('#questionCard .passageText')?.textContent || '').trim().length, passageSummary: document.querySelector('#questionCard .passageBox summary')?.textContent || '', audioChip: (document.querySelector('#questionCard .qTop')?.textContent || '').includes('需音频'), flags: { seven: stemAll.includes('36. 从短文后 A—G'), cloze: stemAll.includes('41. 根据短文'), grammar: stemAll.includes('56. 在空白处'), essay: stemAll.includes('Ranking My College Life Essentials'), continuation: stemAll.includes('续写两段') } }; })()`);
      switchResults.push(r);
    }
    addAssert('67 张题卡均可切换并绑定正确题目', switchResults.every(r => r.active === 1 && r.tools === 4 && r.lookHidden && r.thinkLocked && r.reviewLocked) && switchResults.map(r => r.qid).join(',') === EXPECTED_QIDS, switchResults.map(r => r.qid));
    addAssert('前 65 题展示材料，66/67 作文无独立材料块', switchResults.slice(0, 65).every(r => r.passageChars > 30) && switchResults[65].passageChars === 0 && switchResults[66].passageChars === 0, switchResults.map(r => [r.qid, r.passageChars]));
    addAssert('20 张听力卡均标需音频与录音原文，后 45 张为阅读材料', switchResults.slice(0, 20).every(r => r.audioChip && r.passageSummary.includes('录音原文')) && switchResults.slice(20, 65).every(r => !r.audioChip && r.passageSummary.includes('阅读材料')), { audio: switchResults.slice(0, 20).filter(r => r.audioChip && r.passageSummary.includes('录音原文')).length, reading: switchResults.slice(20, 65).filter(r => !r.audioChip && r.passageSummary.includes('阅读材料')).length });
    addAssert('36/41/56 的共享材料题干有明确操作提示，66/67 作文题干完整', switchResults[35].flags.seven && switchResults[40].flags.cloze && switchResults[55].flags.grammar && switchResults[65].flags.essay && switchResults[66].flags.continuation, { q36: switchResults[35].flags, q41: switchResults[40].flags, q56: switchResults[55].flags, q66: switchResults[65].flags, q67: switchResults[66].flags });
    const posCounts = [0, 0, 0, 0];
    switchResults.forEach(r => { posCounts[r.correctIdx] += 1; });
    addAssert('正确工具位置按 17/17/17/16 打散，避免总在 A', posCounts.join(',') === '17,17,17,16', posCounts);
    await evalJS(`window.scrollTo(0, 0); true`);
    await sleep(200);
    const shotLast = await screenshot('v14-yy-last-card.png');
    addStep('switch-all-cards', { count: switchResults.length, posCounts });

    await click('#cardList .cardBtn:nth-child(1)', '回第 1 题检查听力原文');
    await evalJS(`window.scrollTo(0, 0); true`);
    await sleep(250);
    const q1View = await evalJS(`({ passageOpen: document.querySelector('#questionCard .passageBox')?.open === true, passageChars: (document.querySelector('#questionCard .passageText')?.textContent || '').trim().length, hasScript: document.querySelector('#questionCard .passageText')?.textContent.includes('Do I need a card to enter the building') === true, options: document.querySelectorAll('#questionCard .qOptions li').length, audioChip: document.querySelector('#questionCard .qTop')?.textContent.includes('需音频') === true })`);
    addAssert('第 1 题录音原文默认展开、含对话原文且 3 个选项可见', q1View.passageOpen && q1View.passageChars > 100 && q1View.hasScript && q1View.options === 3 && q1View.audioChip, q1View);
    const shotQ1 = await screenshot('v14-yy-listening-q1.png');

    await click('#cardList .cardBtn:nth-child(36)', '切到第 36 题七选五');
    await evalJS(`window.scrollTo(0, 0); true`);
    await sleep(200);
    const q36View = await evalJS(`({ hasOptions: (document.querySelector('#questionCard .passageText')?.textContent || '').includes('A. This capability allows for timely restoration'), stem: document.querySelector('#questionCard .qStem')?.textContent || '' })`);
    addAssert('第 36 题七选五显示 A—G 选项与空位提示', q36View.hasOptions && q36View.stem.includes('A—G'), q36View);
    const shotQ36 = await screenshot('v14-yy-seven-five-q36.png');

    await click('#cardList .cardBtn:nth-child(56)', '切到第 56 题语法填空');
    await evalJS(`window.scrollTo(0, 0); true`);
    await sleep(200);
    const q56View = await evalJS(`({ stem: document.querySelector('#questionCard .qStem')?.textContent || '', passageHasBlank: (document.querySelector('#questionCard .passageText')?.textContent || '').includes('___56___') })`);
    addAssert('第 56 题语法填空显示填空要求与原文空位', q56View.stem.includes('空白处') && q56View.passageHasBlank, q56View);
    const shotQ56 = await screenshot('v14-yy-grammar-q56.png');

    await click('#cardList .cardBtn:nth-child(66)', '切到第 66 题应用文');
    await evalJS(`window.scrollTo(0, 0); true`);
    await sleep(200);
    const q66View = await evalJS(`({ noPassage: !document.querySelector('#questionCard .passageBox'), stemHas: document.getElementById('questionCard').textContent.includes('Ranking My College Life Essentials') })`);
    addAssert('第 66 题应用文无独立材料块且标题要求可见', q66View.noPassage && q66View.stemHas, q66View);
    const shotQ66 = await screenshot('v14-yy-essay-q66.png');

    await evalJS(`window.scrollTo(0, 0); true`);
    await click('#cardList .cardBtn:nth-child(1)', '刷新前回到第 1 题');
    await send('Page.reload');
    await waitFor(`document.readyState === 'complete' && document.querySelectorAll('#cardList .cardBtn').length === 67`, 12000, '刷新后加载');
    await sleep(250);
    const afterReload = await evalJS(`({ done: document.querySelectorAll('#cardList .cardBtn.done').length, mastered: document.querySelectorAll('#cardList .cardBtn.mastered').length, stored: JSON.parse(localStorage.getItem(${JSON.stringify(PROGRESS_KEY)}) || '[]'), review: JSON.parse(localStorage.getItem(${JSON.stringify(REVIEW_KEY)}) || '{}'), metrics: JSON.parse(localStorage.getItem(${JSON.stringify(METRICS_KEY)}) || '{}'), summary: document.getElementById('metricsSummary').textContent, queue: document.getElementById('reviewQueue').textContent, globalState: Boolean(window.__v14State) })`);
    addAssert('刷新后完成标记保留 1 张', afterReload.done === 1 && afterReload.stored.includes('M-YY-01'), afterReload);
    addAssert('刷新后回顾通过记录保留且回炉队列为空', afterReload.mastered === 1 && afterReload.review['M-YY-01']?.status === 'passed' && afterReload.queue.includes('暂无回炉题'), { mastered: afterReload.mastered, review: afterReload.review['M-YY-01'], queue: afterReload.queue });
    addAssert('刷新后首点/计时记录保留且摘要正确', afterReload.metrics['M-YY-01']?.firstToolCorrect === false && afterReload.metrics['M-YY-01'].attempts === 3 && afterReload.summary.includes('首点选错 1 题'), { metric: afterReload.metrics['M-YY-01'], summary: afterReload.summary });
    addAssert('刷新后全局状态对象为 v14', afterReload.globalState === true, afterReload.globalState);

    addAssert('页面无异常', pageErrors.length === 0, pageErrors);
    addAssert('无 error 控制台日志', consoleErrors.length === 0, consoleErrors);

    const evidence = {
      schema: 'p209/v14-yy-runtime-evidence/v0.1',
      startedAt, finishedAt: new Date().toISOString(), edgeVersion: edgeVer, url: INDEX_URL,
      totalAssertions: assertions.length, passed: assertions.filter(a => a.ok).length, failed: 0,
      pageErrors, consoleErrors, steps, assertions, dom, switchResults, afterReload,
      screenshots: [shotWrong, shotPass, shotReviewRelearn, shotReviewPassed, shotLast, shotQ1, shotQ36, shotQ56, shotQ66],
      verdict: 'P209_V14_YY_METHOD_RUNTIME_PASS',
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

main().catch(err => { console.error('P209_V14_YY_METHOD_RUNTIME_FAIL', err && err.stack || err); process.exit(1); });
