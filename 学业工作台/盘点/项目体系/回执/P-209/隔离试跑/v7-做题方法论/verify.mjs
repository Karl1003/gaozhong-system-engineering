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
const PROGRESS_KEY = 'p209-v7-method-progress-v1';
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
        if (!msg.id) return;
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
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v7-cdp-'));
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
    await waitFor(`document.readyState === 'complete' && document.querySelectorAll('#cardList .cardBtn').length === 19`, 15000, 'v7 方法卡加载');
    await evalJS(`localStorage.removeItem(${JSON.stringify(PROGRESS_KEY)}); location.reload(); true`).catch(() => {});
    await waitFor(`document.readyState === 'complete' && document.querySelectorAll('#cardList .cardBtn').length === 19`, 15000, '清空进度后加载');
    await sleep(400);

    dom.initial = {
      title: await text('h1'),
      cardCount: await evalJS(`document.querySelectorAll('#cardList .cardBtn').length`),
      questionId: await evalJS(`document.getElementById('questionCard').dataset.questionId`),
      progressSegs: await evalJS(`document.querySelectorAll('#progressBar .seg').length`),
      thinkLocked: await evalJS(`document.getElementById('stepThink').classList.contains('locked')`),
      thinkDisabled: await evalJS(`document.getElementById('btnRevealThink').disabled`),
      lookHidden: await evalJS(`document.getElementById('lookList').classList.contains('hidden')`),
    };
    addAssert('页面标题为做题方法论教练', dom.initial.title.includes('做题方法论教练'), dom.initial.title);
    addAssert('侧栏显示 19 张题卡', dom.initial.cardCount === 19, dom.initial.cardCount);
    addAssert('初始显示第 1 题 GK2026-SX-01', dom.initial.questionId === 'GK2026-SX-01', dom.initial.questionId);
    addAssert('进度条显示 4 个环节', dom.initial.progressSegs === 4, dom.initial.progressSegs);
    addAssert('未选工具前思考步锁定且按钮禁用', dom.initial.thinkLocked && dom.initial.thinkDisabled, dom.initial);
    addAssert('初始判据列表收起', dom.initial.lookHidden, dom.initial.lookHidden);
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
    const shotWrong = await screenshot('v7-tool-wrong.png');

    await click('#toolGrid .toolBtn[data-correct="1"]', '选正确工具');
    const rightFb = await text('#toolFeedback');
    const thinkAfterRight = await evalJS(`({ locked: document.getElementById('stepThink').classList.contains('locked'), disabled: document.getElementById('btnRevealThink').disabled, progress: JSON.parse(localStorage.getItem(${JSON.stringify(PROGRESS_KEY)}) || '[]') })`);
    addAssert('选对工具显示 ✓ 及原因', rightFb.includes('✓') && rightFb.length > 10, rightFb);
    addAssert('选对工具解锁思考步', !thinkAfterRight.locked && !thinkAfterRight.disabled, thinkAfterRight);
    addAssert('选对工具后进度写入 localStorage', thinkAfterRight.progress.includes('M-SX-01'), thinkAfterRight.progress);
    addStep('pick-tool', { wrongFeedback: wrongFb, rightFeedback: rightFb });

    await click('#btnRevealThink', '展开思考链');
    const thinkCount = await evalJS(`document.querySelectorAll('#thinkList li').length`);
    addAssert('展开思考链显示至少 3 步', thinkCount >= 3, thinkCount);
    await click('#btnRevealAnswer', '展开作答规范');
    const answerText = await text('#answerBox');
    const answerVisible = await evalJS(`!document.getElementById('answerBox').classList.contains('hidden')`);
    addAssert('展开作答规范显示答案形态/检查点/易错点', answerVisible && answerText.includes('答案形态') && answerText.includes('检查点') && answerText.includes('易错点'), answerText.slice(0, 120));
    await evalJS(`(async () => { if (window.MathJax && MathJax.startup && MathJax.startup.promise) await MathJax.startup.promise; return true; })()`);
    await sleep(300);
    const shotPass = await screenshot('v7-method-pass.png');
    addStep('full-card', { lookCount, thinkCount, answerLength: answerText.length });

    // 切换 19 张卡，确认每题都绑定正确题目且四步状态归零
    const switchResults = [];
    for (let i = 0; i < 19; i++) {
      await click(`#cardList .cardBtn:nth-child(${i + 1})`, `切到第 ${i + 1} 题`);
      await sleep(80);
      const r = await evalJS(`({ idx: ${i}, qid: document.getElementById('questionCard').dataset.questionId, active: document.querySelectorAll('#cardList .cardBtn.active').length, tools: document.querySelectorAll('#toolGrid .toolBtn').length, lookHidden: document.getElementById('lookList').classList.contains('hidden'), thinkLocked: document.getElementById('stepThink').classList.contains('locked') })`);
      switchResults.push(r);
    }
    addAssert('19 张题卡均可切换并绑定正确题目', switchResults.every(r => r.active === 1 && r.tools === 4 && r.lookHidden && r.thinkLocked) && switchResults.map(r => r.qid).join(',') === 'GK2026-SX-01,GK2026-SX-02,GK2026-SX-03,GK2026-SX-04,GK2026-SX-05,GK2026-SX-06,GK2026-SX-07,GK2026-SX-08,GK2026-SX-09,GK2026-SX-10,GK2026-SX-11,GK2026-SX-12,GK2026-SX-13,GK2026-SX-14,GK2026-SX-15,GK2026-SX-16,GK2026-SX-17,GK2026-SX-18,GK2026-SX-19', switchResults);
    await evalJS(`(async () => { if (window.MathJax && MathJax.startup && MathJax.startup.promise) await MathJax.startup.promise; return true; })()`);
    await sleep(250);
    const shotLast = await screenshot('v7-last-card.png');
    addStep('switch-all-cards', { count: switchResults.length });

    // 刷新持久化：第 1 张卡完成标记保留
    await send('Page.reload');
    await waitFor(`document.readyState === 'complete' && document.querySelectorAll('#cardList .cardBtn').length === 19`, 12000, '刷新后加载');
    await sleep(250);
    const afterReload = await evalJS(`({ done: document.querySelectorAll('#cardList .cardBtn.done').length, stored: JSON.parse(localStorage.getItem(${JSON.stringify(PROGRESS_KEY)}) || '[]') })`);
    addAssert('刷新后完成标记保留 1 张', afterReload.done === 1 && afterReload.stored.includes('M-SX-01'), afterReload);

    addAssert('页面无异常', pageErrors.length === 0, pageErrors);
    addAssert('无 error 控制台日志', consoleErrors.length === 0, consoleErrors);

    const evidence = {
      schema: 'p209/v7-method-runtime-evidence/v0.1',
      startedAt, finishedAt: new Date().toISOString(), edgeVersion: edgeVer, url: INDEX_URL,
      totalAssertions: assertions.length, passed: assertions.filter(a => a.ok).length, failed: 0,
      pageErrors, consoleErrors, steps, assertions, dom, switchResults, afterReload,
      screenshots: [shotWrong, shotPass, shotLast],
      verdict: 'P209_V7_METHOD_RUNTIME_PASS',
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

main().catch(err => { console.error('P209_V7_METHOD_RUNTIME_FAIL', err && err.stack || err); process.exit(1); });
