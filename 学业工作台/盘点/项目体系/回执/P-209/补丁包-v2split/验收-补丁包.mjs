import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import net from 'node:net';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { PATCH_DIR, WORKSPACE, BASELINE, SANDBOX, MODULES, sha256File, verifyBaselineUntouched, copySandbox, applyPatch } from './补丁.mjs';
import { loadExamPack } from './源码/应试/数据.mjs';
import { gradeOne, gradeAll } from './源码/应试/判分.mjs';
import { createExamStore, EXAM_STORAGE_KEY } from './源码/应试/存储.mjs';

const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const EVIDENCE_DIR = path.join(PATCH_DIR, '证据');
const STORAGE_KEY = EXAM_STORAGE_KEY;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assertions = [];
let failed = 0;
function assert(name, cond, detail = '') {
  const ok = !!cond;
  const detailText = typeof detail === 'string' ? detail : JSON.stringify(detail);
  assertions.push({ name, ok, detail: detailText });
  if (!ok) { failed++; console.error('FAIL ' + name + (detailText ? ' :: ' + detailText : '')); }
}
function memStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    dump: () => Object.fromEntries(m.entries())
  };
}

class CDP {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.nextId = 1; this.pending = new Map(); this.events = []; }
  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.onopen = () => resolve();
      ws.onerror = (ev) => reject(new Error('WebSocket 连接失败：' + (ev.message || 'error')));
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id) {
          const p = this.pending.get(msg.id); if (!p) return;
          this.pending.delete(msg.id);
          if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else p.resolve(msg.result);
        } else if (this.onEvent) this.onEvent(msg);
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
    srv.listen(0, '127.0.0.1', () => { const port = srv.address().port; srv.close(() => resolve(port)); });
  });
}
async function launchEdge() {
  if (!fs.existsSync(EDGE)) throw new Error('找不到 Edge：' + EDGE);
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v2split-patch-cdp-'));
  const port = await freePort();
  const proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + port, '--user-data-dir=' + userDir, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  proc.stderr.on('data', (c) => { errBuf += c.toString(); });
  const t0 = Date.now();
  let wsUrl = null;
  while (Date.now() - t0 < 20000) {
    try {
      const res = await fetch('http://127.0.0.1:' + port + '/json/version');
      if (res.ok) { const info = await res.json(); if (info.webSocketDebuggerUrl) { wsUrl = info.webSocketDebuggerUrl; break; } }
    } catch (e) {}
    await sleep(150);
  }
  if (!wsUrl) throw new Error('等待 DevTools 端口超时：' + errBuf.slice(-500));
  return { proc, userDir, wsUrl };
}

function runBuild(envExtra = {}) {
  try {
    const stdout = execFileSync(process.execPath, ['build-preview-v2.mjs'], { cwd: SANDBOX, encoding: 'utf8', env: { ...process.env, ...envExtra }, stdio: ['ignore', 'pipe', 'pipe'] });
    const m = stdout.match(/checks (\{.*\})\n/);
    const checks = m ? JSON.parse(m[1]) : null;
    const report = JSON.parse(fs.readFileSync(path.join(SANDBOX, 'report.json'), 'utf8'));
    const html = fs.readFileSync(path.join(SANDBOX, 'index.html'), 'utf8');
    return { exit: 0, stdout, checks, report, html };
  } catch (err) {
    return { exit: err.status || 1, stdout: err.stdout ? String(err.stdout) : '', stderr: err.stderr ? String(err.stderr) : String(err.message), checks: null, report: null, html: '' };
  }
}

async function main() {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  const startedAt = new Date().toISOString();

  // 1. 基线只读与模块单测
  const beforeHashes = verifyBaselineUntouched();
  assert('基线 4 个接入文件哈希与 P-200 审查快照一致', Object.values(beforeHashes).every((x) => x.ok), beforeHashes);
  const baselineIndexBefore = sha256File(path.join(BASELINE, 'index.html'));
  const baselineReportBefore = sha256File(path.join(BASELINE, 'report.json'));

  const pack = loadExamPack(WORKSPACE);
  assert('M1 读取真实 v8 数据：19 题 / 150 分 / 客观 73 / 主观 77', pack.ok && pack.questionCount === 19 && pack.totalScore === 150 && pack.objectiveScore === 73 && pack.subjectiveScore === 77);
  assert('M1 题型分布 8 单选 + 3 多选 + 3 填空 + 5 解答', pack.questions.filter((q) => q.scoringMode === 'single-exact').length === 8 && pack.questions.filter((q) => q.scoringMode === 'multi-partial-v1').length === 3 && pack.questions.filter((q) => q.scoringMode === 'fill-normalized').length === 3 && pack.questions.filter((q) => q.scoringMode === 'self-eval').length === 5);
  assert('M1 sourceHtmlSha256 19/19 与 v8 审计一致', pack.questions.every((q) => q.sourceHtmlSha256 === 'a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b') && pack.sourceHashes.sourceHtmlSha256 === 'a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b');
  assert('M1 缺目录时拒绝加载而非编造', loadExamPack(path.join(os.tmpdir(), 'p209-no-such-workspace-xyz')).ok === false);
  assert('M1 读取 v7 数学方法卡 19/19，题号一一对应且 SHA 固定', pack.methodCardCount === 19 && pack.methodSha256 === '8b4a3b04f7becf41c2b1b951b7e8ee712a55adf035d0c65f94a388cf936623e3' && pack.methodCards && pack.questions.every((q) => !!pack.methodCards[q.id]) && Object.keys(pack.methodCards).length === 19 && pack.methodCards['GK2026-SX-01'].firstLook.length >= 3 && pack.methodCards['GK2026-SX-01'].toolChoices.length === 4 && pack.methodCards['GK2026-SX-01'].toolChoices.filter((x) => x.correct).length === 1);

  const gEmpty = gradeAll(pack, {});
  assert('M2 空卷：客观 0/73，14 道客观题全进回炉，主观不计自动分', gEmpty.autoScore === 0 && gEmpty.objectiveMax === 73 && gEmpty.reviewIds.length === 14 && gEmpty.subjectiveMax === 77);
  const fullAns = {};
  for (const q of pack.questions) {
    if (q.scoringMode === 'single-exact') fullAns[q.id] = q.answer;
    if (q.scoringMode === 'multi-partial-v1') fullAns[q.id] = q.answer;
    if (q.scoringMode === 'fill-normalized') fullAns[q.id] = q.acceptedAnswers[0];
  }
  const gFull = gradeAll(pack, fullAns);
  assert('M2 全对：客观 73/73、全对 14/14、无回炉题', gFull.autoScore === 73 && gFull.objectiveMax === 73 && gFull.correctCount === 14 && gFull.reviewIds.length === 0);
  const g9 = gradeOne(pack.questions[8], 'AC');
  assert('M2 多选部分得分：Q9 选 AC 得 4/6（非全对）', g9.score === 4 && g9.partial === true && g9.correct === false && g9.verdict === 'partial');
  const g9bad = gradeOne(pack.questions[8], 'AB');
  assert('M2 多选错选：Q9 选 AB 得 0/6', g9bad.score === 0 && g9bad.correct === false && g9bad.verdict === 'wrong');
  const g12 = gradeOne(pack.questions[11], '\\frac{\\sqrt{66}}{6}');
  assert('M2 填空归一化：Q12 变体匹配得 5/5', g12.score === 5 && g12.correct === true);
  const g15 = gradeOne(pack.questions[14], '略');
  assert('M2 主观题只标自评，不给自动分', g15.auto === false && g15.score === 0 && g15.verdict === 'self-eval' && g15.max === 13);
  const mixedAns = {};
  for (let i = 0; i < 8; i++) mixedAns[pack.questions[i].id] = i === 0 ? (pack.questions[0].answer === 'A' ? 'B' : 'A') : pack.questions[i].answer;
  mixedAns['GK2026-SX-09'] = 'AC';
  mixedAns['GK2026-SX-10'] = 'BC';
  mixedAns['GK2026-SX-11'] = '';
  mixedAns['GK2026-SX-12'] = '\\frac{\\sqrt{66}}{6}';
  mixedAns['GK2026-SX-13'] = '';
  mixedAns['GK2026-SX-14'] = '';
  const gMixed = gradeAll(pack, mixedAns);
  assert('M2 混合卷：客观 50/73、全对 9/14、回炉 5 题（1 错 + 1 部分 + 3 未答）', gMixed.autoScore === 50 && gMixed.correctCount === 9 && gMixed.wrongIds.length === 1 && gMixed.partialIds.length === 1 && gMixed.blankIds.length === 3 && gMixed.reviewIds.length === 5, { auto: gMixed.autoScore, correct: gMixed.correctCount, wrong: gMixed.wrongIds, partial: gMixed.partialIds, blank: gMixed.blankIds });

  const mem = memStorage();
  const store = createExamStore(mem);
  assert('M3 空存储返回 v1 默认态', store.load().version === 1 && store.load().submitted === false && store.load().review.status === 'idle' && store.load().timer.startedAt === null && store.load().timer.autoSubmitted === false);
  store.save({ version: 1, answers: { a: 'B' }, submitted: true, selfEval: { q: [true, false] }, review: { status: 'due', attempts: 0, wrongIds: ['x'] }, timer: { startedAt: 1767000000000, autoSubmitted: true } });
  const loaded = store.load();
  assert('M3 保存/读取往返一致', loaded.answers.a === 'B' && loaded.submitted === true && loaded.selfEval.q[0] === true && loaded.review.wrongIds[0] === 'x' && loaded.timer.startedAt === 1767000000000 && loaded.timer.autoSubmitted === true);
  mem.setItem(STORAGE_KEY, 'not-json');
  assert('M3 坏 JSON 自动退回默认态', store.load().version === 1 && store.load().answers && Object.keys(store.load().answers).length === 0);
  mem.setItem(STORAGE_KEY, JSON.stringify({ version: 99, submitted: true }));
  assert('M3 旧版本存储不污染当前态', store.load().submitted === false);
  store.clear();
  assert('M3 clear 后为空态', mem.getItem(STORAGE_KEY) === null);

  // 2. 隔离沙箱应用补丁并构建
  copySandbox();
  const applied = applyPatch();
  assert('补丁只落隔离沙箱：4 新模块 + 4 接入文件 + Temml vendor 2 件 = 10', Object.keys(applied).length === 10 && fs.existsSync(path.join(SANDBOX, '源码/应试/界面.mjs')) && fs.existsSync(path.join(SANDBOX, 'vendor/temml.cjs')));
  const build1 = runBuild();
  assert('正常构建通过（exit 0）且检查全绿', build1.exit === 0 && build1.checks && Object.values(build1.checks).every(Boolean), build1.stderr || '');
  const checkKeys = build1.checks ? Object.keys(build1.checks) : [];
  assert('内部检查保留原 43 键并增补 5 项 = 48 项', checkKeys.length === 48 && ['examPatchCardTwice', 'examPatchData19', 'examPatchRoot', 'examPatchReport', 'examPatchRuntime'].every((k) => k in build1.checks));
  const rep1 = build1.report;
  assert('report.json 新增 examPatch 且字段完整', rep1 && rep1.version === 'v5.1' && rep1.schema === 'p209-exam-fusion/v5.1' && rep1.examPatch && rep1.examPatch.ok === true && rep1.examPatch.questionCount === 19 && rep1.examPatch.objectiveCount === 14 && rep1.examPatch.subjectiveCount === 5 && rep1.examPatch.objectiveScore === 73 && rep1.examPatch.subjectiveScore === 77 && rep1.examPatch.totalScore === 150 && rep1.examPatch.methodCardCount === 19 && rep1.examPatch.sourceHashes && rep1.examPatch.sourceHashes.questionsSha256 && rep1.examPatch.sourceHashes.sourceHtmlSha256 && rep1.examPatch.sourceHashes.methodSha256 === '8b4a3b04f7becf41c2b1b951b7e8ee712a55adf035d0c65f94a388cf936623e3', rep1 && rep1.examPatch);
  const html1 = build1.html;
  assert('总览与今日各注入 1 张同源应试卡（2 卡 / 5 区 tab 未增）', (html1.match(/class="p2-ovcard p2-exam-card"/g) || []).length === 2 && html1.includes('id="p2-ov-exam-slot"') && html1.includes('id="p2-today-exam-slot"') && (html1.match(/id="p2-ztab-/g) || []).length === 5);
  assert('公式预渲染仍离线自包含：无 http(s) / fetch / XHR，MathML 已静默嵌入', !/https?:\/\//.test(html1) && !/\bfetch\s*\(/.test(html1) && !/XMLHttpRequest/.test(html1) && html1.includes('v2split-patch-v1.3') && html1.includes('p2ex-math') && html1.includes('p2ex-method'));
  const sha1 = sha256File(path.join(SANDBOX, 'index.html'));
  const build2 = runBuild();
  const sha2 = sha256File(path.join(SANDBOX, 'index.html'));
  assert('构建确定性：连续两次构建 index.html 同哈希', build2.exit === 0 && sha1 === sha2, { sha1, sha2 });
  const baselineIndexAfter = sha256File(path.join(BASELINE, 'index.html'));
  const baselineReportAfter = sha256File(path.join(BASELINE, 'report.json'));
  assert('正式 v2-split 未被改动（index/report/4 源文件哈希不变）', baselineIndexBefore === baselineIndexAfter && baselineReportBefore === baselineReportAfter && Object.values(verifyBaselineUntouched()).every((x) => x.ok));

  // 3. 逐模块拿掉检验（4 次）
  const knockouts = [];
  const koMap = [['数据.mjs', 'data'], ['判分.mjs', 'grade'], ['存储.mjs', 'storage'], ['界面.mjs', 'interface']];
  for (const [name, key] of koMap) {
    const file = path.join(SANDBOX, '源码/应试', name);
    const bak = file + '.bak';
    fs.renameSync(file, bak);
    const b = runBuild({ P209_PATCH_ALLOW_DEGRADED: '1' });
    const okBuild = b.exit === 0 && b.checks && Object.values(b.checks).every(Boolean);
    const rep = b.report;
    const degraded = !!(rep && rep.examPatch && rep.examPatch.ok === false && rep.examPatch.modules && rep.examPatch.modules[key] === false);
    const structureIntact = b.html.includes('id="p2-zone-tabs"') && b.html.includes('id="p2-ov-exam-slot"') && b.html.includes('id="p2-today-exam-slot"') && (b.html.match(/id="p2-ztab-/g) || []).length === 5;
    const placeholderOk = name === '界面.mjs' ? !b.html.includes('data-exam-card="ready"') : b.html.includes('p2-exam-card--degraded');
    assert('拿掉 ' + name + '：构建仍通过（allow-degraded）', okBuild, b.stderr || '');
    assert('拿掉 ' + name + '：报告标记 ok=false 且 modules.' + key + '=false', degraded, rep && rep.examPatch);
    assert('拿掉 ' + name + '：主工作台五区与两处插槽不塌', structureIntact && placeholderOk);
    knockouts.push({ module: name, key, buildExit: b.exit, reportOk: rep && rep.examPatch ? rep.examPatch.ok : null, reason: rep && rep.examPatch ? rep.examPatch.reason : '', structureIntact, placeholderOk });
    fs.renameSync(bak, file);
  }
  const buildFinal = runBuild();
  const shaFinal = sha256File(path.join(SANDBOX, 'index.html'));
  assert('四轮拿掉检验后重建正常版：检查全绿、哈希与首次一致', buildFinal.exit === 0 && Object.values(buildFinal.checks).every(Boolean) && shaFinal === sha1);

  // 4. 浏览器运行态验收（Edge headless CDP）
  const { proc, userDir, wsUrl } = await launchEdge();
  const cdp = new CDP(wsUrl);
  await cdp.connect();
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => cdp.send(method, params, sessionId);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1360, height: 1000, deviceScaleFactor: 1, mobile: false });
  const pageErrors = [];
  const consoleErrors = [];
  cdp.onEvent = (ev) => {
    if (ev.method === 'Runtime.exceptionThrown') pageErrors.push(ev.params.exceptionDetails.text + ' ' + (ev.params.exceptionDetails.exception && ev.params.exceptionDetails.exception.description || ''));
    if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error') consoleErrors.push(ev.params.entry.text);
  };
  async function evalJS(expression) {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error('页面脚本异常：' + (res.exceptionDetails.exception && res.exceptionDetails.exception.description || res.exceptionDetails.text));
    return res.result.value;
  }
  async function waitFor(expression, timeoutMs = 15000, label = expression) {
    const t0 = Date.now(); let lastErr = '';
    while (Date.now() - t0 < timeoutMs) {
      try { if (await evalJS(expression)) return true; } catch (e) { lastErr = e.message; }
      await sleep(80);
    }
    throw new Error('等待超时：' + label + (lastErr ? '（' + lastErr + '）' : ''));
  }
  async function click(selector) {
    const ok = await evalJS('(() => { const el = document.querySelector(' + JSON.stringify(selector) + '); if (!el) return false; if (el.disabled) return "disabled"; el.click(); return true; })()');
    if (ok !== true) throw new Error('点击失败 ' + selector + '：' + ok);
    await sleep(60);
  }
  const shots = [];
  async function screenshot(name) {
    const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const file = path.join(EVIDENCE_DIR, name);
    fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
    shots.push({ file: '证据/' + name, bytes: fs.statSync(file).size });
  }
  async function reloadAndWait() {
    await send('Page.reload', { ignoreCache: true });
    await waitFor('document.readyState === "complete" && !!window.__p209ExamPatch', 15000, '刷新后补丁就绪');
    await sleep(250);
  }
  async function setInputs(map) {
    const ok = await evalJS(`(() => {
      const map = ${JSON.stringify(map)};
      Object.keys(map).forEach((id) => {
        const els = Array.from(document.querySelectorAll('#p2-exam-root [data-input-qid="' + id + '"]'));
        if (!els.length) return;
        const want = String(map[id] == null ? '' : map[id]).toUpperCase();
        els.forEach((el) => {
          if (el.type === 'radio' || el.type === 'checkbox') el.checked = want.indexOf(String(el.value).toUpperCase()) >= 0;
          else { const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, map[id] == null ? '' : String(map[id])); el.dispatchEvent(new Event('input', { bubbles: true })); }
        });
      });
      return true;
    })()`);
    if (!ok) throw new Error('设置输入失败');
    await sleep(50);
  }

  const INDEX_URL = pathToFileURL(path.join(SANDBOX, 'index.html')).href;
  await send('Page.navigate', { url: INDEX_URL });
  await waitFor('document.readyState === "complete" && !!window.__p209ExamPatch', 20000, '页面加载与补丁脚本就绪');
  await evalJS('localStorage.removeItem(' + JSON.stringify(STORAGE_KEY) + '); true');
  await sleep(200);
  await reloadAndWait();

  const initInfo = await evalJS(`(() => ({
    tabs: document.querySelectorAll('#p2-zone-tabs [role="tab"]').length,
    readyCards: document.querySelectorAll('[data-exam-card="ready"]').length,
    slots: document.querySelectorAll('#p2-ov-exam-slot, #p2-today-exam-slot').length,
    rootExists: !!document.getElementById('p2-exam-root'),
    rootHidden: document.getElementById('p2-exam-root').hidden,
    version: window.__p209ExamPatch.version,
    pack: window.__p209ExamPatch.pack(),
    state: window.__p209ExamPatch.state()
  }))()`);
  assert('运行态：五区 tab 仍为 5 个', initInfo.tabs === 5, initInfo.tabs);
  assert('运行态：总览与今日两处均渲染可用应试卡', initInfo.readyCards === 2 && initInfo.slots === 2);
  assert('运行态：M4 动态创建 #p2-exam-root 且初始隐藏', initInfo.rootExists === true && initInfo.rootHidden === true);
  assert('运行态：补丁 API 版本与 pack 摘要正确', initInfo.version === 'v2split-patch-v1.3' && initInfo.pack.questionCount === 19 && initInfo.pack.objectiveScore === 73 && initInfo.pack.subjectiveScore === 77 && initInfo.pack.totalScore === 150 && initInfo.pack.formulaCount === 757 && initInfo.pack.formulaMissing === 0 && initInfo.pack.methodCardCount === 19);
  assert('运行态：初始无本机存储记录', initInfo.state.submitted === false && initInfo.state.review.status === 'idle');

  const overviewVisible = await evalJS(`(() => { const card = document.querySelector('#p2-ov-exam-slot [data-exam-card="ready"]'); return !!card && card.getBoundingClientRect().width > 200 && card.getBoundingClientRect().height > 100; })()`);
  assert('运行态：总览应试卡实际可见（非隐藏占位）', overviewVisible);
  await evalJS('document.querySelector("#p2-ov-exam-slot").scrollIntoView({ block: "center" }); true');
  await sleep(200);
  await screenshot('01-overview-card.png');

  await click('#p2-ztab-today');
  await sleep(200);
  const todayVisible = await evalJS(`(() => { const zone = document.getElementById('p2-zone-today'); const card = document.querySelector('#p2-today-exam-slot [data-exam-card="ready"]'); if (!zone || !card || zone.hidden) return false; const r = card.getBoundingClientRect(); return r.width > 200 && r.height > 100; })()`);
  assert('运行态：切到今日作战可见今日应试卡', todayVisible);
  await evalJS('document.querySelector("#p2-today-exam-slot").scrollIntoView({ block: "center" }); true');
  await sleep(200);
  await screenshot('02-today-card.png');
  await click('#p2-ztab-overview');
  await sleep(150);

  await click('#p2-ov-exam-slot [data-exam-open]');
  await waitFor('!document.getElementById("p2-exam-root").hidden && document.querySelectorAll("#p2-exam-root .p2ex-q").length === 19', 8000, '整卷弹层打开');
  const examInfo = await evalJS(`(() => ({
    q: document.querySelectorAll('#p2-exam-root .p2ex-q').length,
    single: document.querySelectorAll('#p2-exam-root .p2ex-q[data-mode="single-exact"]').length,
    multi: document.querySelectorAll('#p2-exam-root .p2ex-q[data-mode="multi-partial-v1"]').length,
    fill: document.querySelectorAll('#p2-exam-root .p2ex-q[data-mode="fill-normalized"]').length,
    self: document.querySelectorAll('#p2-exam-root .p2ex-q[data-mode="self-eval"]').length,
    totalMath: document.querySelectorAll('#p2-exam-root math').length,
    stemMath: document.querySelectorAll('#p2-exam-root .p2ex-stem math').length,
    optMath: document.querySelectorAll('#p2-exam-root .p2ex-opts math').length,
    mathStemText: document.querySelector('#p2-exam-root .p2ex-q[data-qid="GK2026-SX-02"] .p2ex-stem') ? document.querySelector('#p2-exam-root .p2ex-q[data-qid="GK2026-SX-02"] .p2ex-stem').textContent : '',
    timerText: document.querySelector('#p2-exam-root #p2ex-timer') ? document.querySelector('#p2-exam-root #p2ex-timer').textContent : '',
    timer: window.__p209ExamPatch.timer(),
    answersShownBeforeSubmit: document.querySelectorAll('#p2-exam-root .p2ex-answer').length,
    title: document.querySelector('#p2-exam-root #p2ex-title').textContent
  }))()`);
  assert('一键进入 19 题整卷：8 单选 / 3 多选 / 3 填空 / 5 解答', examInfo.q === 19 && examInfo.single === 8 && examInfo.multi === 3 && examInfo.fill === 3 && examInfo.self === 5, examInfo);
  assert('作答页公式渲染为 MathML：题干/选项均有公式且 Q2 题干无残美元符', examInfo.totalMath >= 100 && examInfo.stemMath >= 20 && examInfo.optMath >= 20 && !examInfo.mathStemText.includes('$'), { totalMath: examInfo.totalMath, stemMath: examInfo.stemMath, optMath: examInfo.optMath, mathStemText: examInfo.mathStemText.slice(0, 80) });
  assert('首次打开即启动 120:00 倒计时并显示剩余时间', examInfo.timer.startedAt > 0 && examInfo.timer.remainingSeconds >= 7180 && examInfo.timer.remainingSeconds <= 7200 && /^剩余 (120:00|119:\d\d)$/.test(examInfo.timerText), { timerText: examInfo.timerText, timer: examInfo.timer });
  assert('作答前不泄露答案/解析', examInfo.answersShownBeforeSubmit === 0);
  await screenshot('03-exam-modal.png');

  await setInputs(mixedAns);
  await evalJS(`(() => { const ta = document.querySelector('#p2-exam-root textarea[data-input-qid="GK2026-SX-15"]'); if (ta) ta.value = '自评：第(1)问证线面平行，第(2)问建系求距离。'; return true; })()`);
  await click('#p2ex-submit');
  await waitFor('!!document.querySelector("#p2-exam-root #p2ex-result-summary")', 8000, '判分结果出现');
  const afterSubmit = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); const r = window.__p209ExamPatch.result(); return { auto: r.autoScore, max: r.objectiveMax, correct: r.correctCount, wrong: r.wrongIds.length, partial: r.partialIds.length, blank: r.blankIds.length, review: r.reviewIds.length, submitted: st.submitted, reviewStatus: st.review.status, reviewWrong: st.review.wrongIds.length, summary: document.querySelector('#p2ex-result-summary').textContent, answersShown: document.querySelectorAll('#p2-exam-root .p2ex-answer').length, solutionMath: document.querySelectorAll('#p2-exam-root .p2ex-answer math').length, methodCards: document.querySelectorAll('#p2-exam-root .p2ex-method').length, methodOpen: document.querySelectorAll('#p2-exam-root .p2ex-method[open]').length, methodFirst: document.querySelectorAll('#p2-exam-root .p2ex-method-first').length, methodTools: document.querySelectorAll('#p2-exam-root .p2ex-method-tools').length, methodThinking: document.querySelectorAll('#p2-exam-root .p2ex-method-thinking').length, methodPitfalls: document.querySelectorAll('#p2-exam-root .p2ex-method-pitfalls').length, rubricBoxes: document.querySelectorAll('#p2-exam-root .p2ex-rubric-box').length, selfScores: document.querySelectorAll('#p2-exam-root [data-selfscore]').length, autoSubmitted: st.timer.autoSubmitted, timerShown: !!document.querySelector('#p2-exam-root #p2ex-timer'), stored: !!localStorage.getItem(${JSON.stringify(STORAGE_KEY)}) }; })()`);
  assert('交卷判分：客观 50/73、全对 9/14、错 1 + 部分 1 + 未答 3、回炉 5 题', afterSubmit.auto === 50 && afterSubmit.max === 73 && afterSubmit.correct === 9 && afterSubmit.wrong === 1 && afterSubmit.partial === 1 && afterSubmit.blank === 3 && afterSubmit.review === 5, afterSubmit);
  assert('交卷后状态进入 due、本机存储落盘', afterSubmit.submitted === true && afterSubmit.reviewStatus === 'due' && afterSubmit.reviewWrong === 5 && afterSubmit.stored === true);
  assert('手动交卷：autoSubmitted 保持 false 且倒计时已停止并隐藏', afterSubmit.autoSubmitted === false && afterSubmit.timerShown === false);
  assert('结果页显示客观得分且 19 题解析/5 题自评细则齐全', afterSubmit.summary.includes('客观得分 50 / 73') && afterSubmit.answersShown === 19 && afterSubmit.rubricBoxes >= 10 && afterSubmit.selfScores === 5, { answersShown: afterSubmit.answersShown, rubricBoxes: afterSubmit.rubricBoxes, selfScores: afterSubmit.selfScores });
  assert('结果页解析与标准答案同样渲染 MathML（含折叠区）', afterSubmit.solutionMath >= 100, { solutionMath: afterSubmit.solutionMath });
  assert('结果页 19 题均挂五步方法卡，5 道未全对题默认展开方法卡', afterSubmit.methodCards === 19 && afterSubmit.methodOpen === 5 && afterSubmit.methodFirst === 19 && afterSubmit.methodTools === 19 && afterSubmit.methodThinking === 19 && afterSubmit.methodPitfalls === 19, { methodCards: afterSubmit.methodCards, methodOpen: afterSubmit.methodOpen });
  await screenshot('04-result.png');

  await evalJS(`(() => { const boxes = Array.from(document.querySelectorAll('#p2-exam-root [data-rubric-qid="GK2026-SX-15"]')); boxes.slice(0, 2).forEach((el) => el.click()); return true; })()`);
  await sleep(150);
  const selfEval = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); const note = document.querySelector('#p2-exam-root [data-selfscore="GK2026-SX-15"]'); const r = window.__p209ExamPatch.result(); return { ticks: (st.selfEval['GK2026-SX-15'] || []).filter(Boolean).length, note: note ? note.textContent : '', auto: r.autoScore }; })()`);
  assert('主观题自评：勾选 2 条更新参考分，不影响客观 50 分', selfEval.ticks === 2 && /自评参考分：8\.7 \/ 13/.test(selfEval.note) && selfEval.auto === 50, selfEval);

  await reloadAndWait();
  const afterReload = await evalJS(`(() => ({ cards: Array.from(document.querySelectorAll('[data-exam-status]')).map((el) => el.textContent), st: window.__p209ExamPatch.state() }))()`);
  assert('刷新恢复：仍为已判分/待回炉 5 题，自评勾选保留', afterReload.st.submitted === true && afterReload.st.review.status === 'due' && afterReload.st.review.wrongIds.length === 5 && afterReload.st.selfEval['GK2026-SX-15'].filter(Boolean).length === 2 && afterReload.cards.every((t) => t.includes('已判分') && t.includes('待回炉 5 题')), afterReload.cards);

  await click('#p2-ov-exam-slot [data-exam-open]');
  await waitFor('!!document.querySelector("#p2-exam-root #p2ex-result-summary")', 8000, '刷新后结果页恢复');
  await click('#p2ex-open-review');
  await waitFor('document.querySelectorAll("#p2-exam-root .p2ex-q").length === 5', 8000, '回炉 5 题打开');
  const reviewIds = mixedAns && [pack.questions[0].id, 'GK2026-SX-09', 'GK2026-SX-11', 'GK2026-SX-13', 'GK2026-SX-14'];
  const failReview = {};
  failReview[pack.questions[0].id] = pack.questions[0].answer === 'A' ? 'B' : 'A';
  failReview['GK2026-SX-09'] = 'ACD';
  failReview['GK2026-SX-11'] = 'BCD';
  failReview['GK2026-SX-13'] = pack.questions[12].acceptedAnswers[0];
  failReview['GK2026-SX-14'] = pack.questions[13].acceptedAnswers[0];
  await setInputs(failReview);
  await screenshot('05-review-modal.png');
  await click('#p2ex-review-submit');
  await waitFor('window.__p209ExamPatch.state().review.status === "failed"', 8000, '首轮回炉失败反馈');
  const failInfo = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); return { status: st.review.status, attempts: st.review.attempts, wrongIds: st.review.wrongIds, q: document.querySelectorAll('#p2-exam-root .p2ex-q').length, msg: document.querySelector('#p2-exam-root .p2ex-msg') ? document.querySelector('#p2-exam-root .p2ex-msg').textContent : '' }; })()`);
  assert('回炉首轮有错：状态 failed、剩 1 题重做、显示未通过反馈', failInfo.status === 'failed' && failInfo.attempts === 1 && failInfo.wrongIds.length === 1 && failInfo.wrongIds[0] === pack.questions[0].id && failInfo.q === 1 && failInfo.msg.includes('还有 1 题未全对'), failInfo);

  const passReview = {};
  passReview[pack.questions[0].id] = pack.questions[0].answer;
  await setInputs(passReview);
  await click('#p2ex-review-submit');
  await waitFor('window.__p209ExamPatch.state().review.status === "passed"', 8000, '回炉通过');
  const passInfo = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); const r = window.__p209ExamPatch.result(); return { status: st.review.status, attempts: st.review.attempts, nextDue: st.review.nextDue, passedAt: st.review.passedAt, wrongIds: st.review.wrongIds.length, auto: r.autoScore, cards: Array.from(document.querySelectorAll('[data-exam-status]')).map((el) => el.textContent), body: document.getElementById('p2ex-body').textContent }; })()`);
  assert('回炉订正通过：status=passed、下次 2027-01-02、次数 2、原客观分不变', passInfo.status === 'passed' && passInfo.attempts === 2 && passInfo.nextDue === '2027-01-02' && passInfo.wrongIds === 0 && passInfo.auto === 50, passInfo);
  assert('通过后结果页与两张卡同步显示已通过回炉/下次日期', passInfo.body.includes('回炉已通过') && passInfo.cards.every((t) => t.includes('已通过回炉') && t.includes('2027-01-02')), passInfo.cards);
  await screenshot('06-review-passed.png');

  await reloadAndWait();
  const finalInfo = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); return { status: st.review.status, nextDue: st.review.nextDue, attempts: st.review.attempts, cards: Array.from(document.querySelectorAll('[data-exam-status]')).map((el) => el.textContent) }; })()`);
  assert('二次刷新：回炉通过状态与下次日期仍保留', finalInfo.status === 'passed' && finalInfo.nextDue === '2027-01-02' && finalInfo.attempts === 2 && finalInfo.cards.every((t) => t.includes('已通过回炉') && t.includes('2027-01-02')), finalInfo);
  const passedRaw = await evalJS(`localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`);
  await evalJS(`(() => {
    const KEY = ${JSON.stringify(STORAGE_KEY)};
    const raw = JSON.parse(localStorage.getItem(KEY));
    raw.submitted = false;
    raw.answers = {};
    raw.selfEval = {};
    raw.review = { status: 'idle', attempts: 0, passedAt: null, nextDue: null, wrongIds: [] };
    raw.timer = { startedAt: Date.now() - 7200 * 1000 - 2000, autoSubmitted: false };
    localStorage.setItem(KEY, JSON.stringify(raw));
    return true;
  })()`);
  await reloadAndWait();
  await waitFor('window.__p209ExamPatch && window.__p209ExamPatch.state().submitted === true && window.__p209ExamPatch.state().timer.autoSubmitted === true', 8000, '超时自动交卷');
  const timeoutInfo = await evalJS(`(() => { const st = window.__p209ExamPatch.state(); const r = window.__p209ExamPatch.result(); return { submitted: st.submitted, auto: st.timer.autoSubmitted, review: st.review.status, wrong: st.review.wrongIds.length, autoScore: r.autoScore, remaining: window.__p209ExamPatch.timer().remainingSeconds, cards: Array.from(document.querySelectorAll('[data-exam-status]')).map((el) => el.textContent) }; })()`);
  assert('超过 120:00 自动交卷：空卷 submitted=true、autoSubmitted=true、14 题待回炉', timeoutInfo.submitted === true && timeoutInfo.auto === true && timeoutInfo.review === 'due' && timeoutInfo.wrong === 14 && timeoutInfo.autoScore === 0 && timeoutInfo.remaining === 0, timeoutInfo);
  await click('#p2-ov-exam-slot [data-exam-open]');
  await waitFor('!!document.querySelector("#p2-exam-root #p2ex-result-summary")', 8000, '自动交卷结果页');
  const timeoutBanner = await evalJS(`document.querySelector('#p2-exam-root .p2ex-msg') ? document.querySelector('#p2-exam-root .p2ex-msg').textContent : ''`);
  assert('自动交卷结果页显示「时间到已自动交卷」提示', timeoutBanner.includes('时间到已自动交卷'), timeoutBanner);
  await evalJS(`localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, ${JSON.stringify(passedRaw)}); true`);
  await reloadAndWait();
  const restoredInfo = await evalJS(`(() => ({ st: window.__p209ExamPatch.state(), cards: Array.from(document.querySelectorAll('[data-exam-status]')).map((el) => el.textContent) }))()`);
  assert('自动交卷测试后恢复已通过回炉状态，不破坏原有存储', restoredInfo.st.review.status === 'passed' && restoredInfo.st.review.nextDue === '2027-01-02' && restoredInfo.st.timer.autoSubmitted === false && restoredInfo.cards.every((t) => t.includes('已通过回炉')), { cards: restoredInfo.cards, status: restoredInfo.st.review.status, nextDue: restoredInfo.st.review.nextDue, submitted: restoredInfo.st.submitted, timer: restoredInfo.st.timer });
  assert('运行态：全程无页面异常', pageErrors.length === 0, pageErrors.slice(0, 3));
  assert('运行态：全程无控制台 error', consoleErrors.length === 0, consoleErrors.slice(0, 3));

  try { await cdp.send('Browser.close'); } catch (e) {}
  cdp.close();
  try { proc.kill(); } catch (e) {}
  if (process.platform === 'win32') {
    try { execFileSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) {}
  }
  try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}

  const baselineUntouchedFinal = Object.values(verifyBaselineUntouched()).every((x) => x.ok) && sha256File(path.join(BASELINE, 'index.html')) === baselineIndexBefore && sha256File(path.join(BASELINE, 'report.json')) === baselineReportBefore;
  assert('收尾：正式 v2-split 仍未被触碰', baselineUntouchedFinal);

  const passed = assertions.filter((a) => a.ok).length;
  const evidence = {
    schema: 'p209-v2split-patch-evidence/v1',
    generatedAt: new Date().toISOString(),
    startedAt,
    patchVersion: 'v2split-patch-v1.3',
    source: { pack: pack.source, questionsSha256: pack.questionsSha256, sourceHtmlSha256: pack.sourceHashes.sourceHtmlSha256 },
    sandbox: { path: '回执/P-209/补丁包-v2split/沙箱', indexSha256: shaFinal, bytes: fs.statSync(path.join(SANDBOX, 'index.html')).size, reportExamPatch: rep1.examPatch },
    build: { checks: buildFinal.checks, checkCount: Object.keys(buildFinal.checks).length, deterministic: sha1 === sha2 },
    knockouts,
    runtime: { steps: ['初始化', '总览卡', '今日卡', '整卷 19 题', '作答判分 50/73', '主观自评', '刷新恢复', '回炉首轮失败', '回炉订正通过', '二次刷新'], screenshots: shots, pageErrors, consoleErrors },
    assertions: { total: assertions.length, passed, failed, items: assertions },
    passed: failed === 0
  };
  fs.writeFileSync(path.join(EVIDENCE_DIR, 'runtime-evidence.json'), JSON.stringify(evidence, null, 2) + '\n', 'utf8');
  if (failed) {
    console.error('FAILED assertions=' + failed + ' / ' + assertions.length);
    process.exit(1);
  }
  console.log('P209_V2SPLIT_PATCH_PASS ' + passed + '/' + assertions.length);
  console.log('sandbox index sha256=' + shaFinal + ' bytes=' + fs.statSync(path.join(SANDBOX, 'index.html')).size);
}

main().catch((err) => {
  console.error('FATAL ' + (err && err.stack || err));
  process.exit(1);
});
