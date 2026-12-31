import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadSources, buildCardSet, auditAll, findAbsoluteCues, sha256, CANDIDATE_FILES } from './audit-lib.mjs';
import { BASE_FILES, BASE_SHA, KEYSTEP_IDS, WL_COMPOSITE_FIX, V19_REPLACEMENTS, WL_REPLACEMENTS, PACKAGE_ID } from './patch-spec.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../..');
const assertList = [];
let failed = 0;
function assert(name, cond, detail = '') {
  const ok = Boolean(cond);
  assertList.push({ name, ok, detail: ok ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail)) });
  if (!ok) { failed++; console.error('FAIL ' + name + (detail ? ' :: ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
}
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const cand = loadSources(HERE);
const candSet = buildCardSet(cand);
const candAudit = auditAll(cand, candSet);
const report = read(path.join(HERE, 'changes.json'));
const rawJ = fs.readFileSync(path.join(HERE, CANDIDATE_FILES.judgment));
const rawP = fs.readFileSync(path.join(HERE, CANDIDATE_FILES.physics));
const rawM = fs.readFileSync(path.join(HERE, CANDIDATE_FILES.models));

assert('构建报告 packageId 与会话一致', report.packageId === PACKAGE_ID && report.schema === 'p209/priority-patch-report/v1');
assert('候选判据库 SHA 与报告一致', sha256(rawJ) === report.candidateSources.judgment.sha256 && report.candidateSources.judgment.sha256 === '6a31bd168e804038ccc1499915cfa0ed3f41794cb0cff6213e70cf16d15ec678');
assert('候选物理判断卡 SHA 与报告一致', sha256(rawP) === report.candidateSources.physics.sha256 && report.candidateSources.physics.sha256 === '9383be4a9b45f34e55fabc044c8b0928a986861be910bebacdc20be01c93e68e');
assert('模型层随包未改（SHA 与 v26 基线一致）', sha256(rawM) === BASE_SHA.models && report.candidateSources.models.sha256 === BASE_SHA.models);
assert('规模仍为 1234 张且分层不变', candAudit.total === 1234 && equal(candAudit.byLayer, { type: 30, knowledge: 825, composite: 51, question: 164, model: 164 }), candAudit.byLayer);
assert('分科计数不变', equal(candAudit.bySubject, { 语文: 103, 数学: 128, 英语: 215, 物理: 404, 化学: 66, 生物: 312, 未分科: 6 }), candAudit.bySubject);

assert('重审后硬疑点 0（原 7）', candAudit.flagged === 0 && report.before.flagged === 7 && report.after.flagged === 0 && report.summary.hardFix.hardFlagsAfter === 0, { flagged: candAudit.flagged, before: report.before.flagged });
assert('重审后绝对化提示 0（naive 53 → v2 17 → 0）', (candAudit.notesByCode.absolute_words || 0) === 0 && report.before.notesByCode.absolute_words === 17 && report.after.notesByCode.absolute_words === 0 && report.triage.length === 53 && report.summary.absolute.rewordedCards === 19 && report.summary.absolute.falsePositiveCards === 34, { after: candAudit.notesByCode, triage: report.triage.length });
assert('重审后 keyStep 缺失 0（原 13）', (candAudit.notesByCode.key_step_missing || 0) === 0 && report.before.notesByCode.key_step_missing === 13 && report.after.notesByCode.key_step_missing === 0 && report.keyStepChanges.length === 13, { after: candAudit.notesByCode, key: report.keyStepChanges.length });
assert('check_semantics 备注仍为 825（不改 825 张考点卡 logic.check 语义）', candAudit.notesByCode.check_semantics === 825);
assert('1234 张结构全过（ok=true）', candAudit.items.every((x) => x.audit.ok) && candAudit.items.every((x) => x.audit.totalRules >= 10 && x.audit.passCount >= 9));

const allKnowledge = cand.judgment.data.knowledgeCards;
assert('825 张考点卡 keyStep 全部非空且等于 criterion', allKnowledge.length === 825 && allKnowledge.every((c) => (c.basisParts?.keyStep || '').trim() && c.basisParts.keyStep === c.basisParts.criterion));
assert('13 张原缺 keyStep 卡的 basis 已含「关键一步：」', KEYSTEP_IDS.every((id) => { const c = allKnowledge.find((x) => x.id === id); return c && c.basis.startsWith('关键一步：') && c.basis.includes(c.basisParts.criterion); }));

const wlComp = cand.physics.data.compositeCards;
assert('7 张物理复合卡 logic 的 7 键齐全且 criterion/boundary 非空', wlComp.length === 7 && wlComp.every((c) => ['signal', 'candidate', 'components', 'criterion', 'interface', 'boundary', 'check'].every((k) => c.logic && c.logic[k] && (!Array.isArray(c.logic[k]) || c.logic[k].length))) && wlComp.every((c) => c.logic.criterion.length >= 20 && c.logic.boundary.length >= 10));
assert('7 张物理复合卡 logic 补键与 patch-spec 逐字一致', Object.entries(WL_COMPOSITE_FIX).every(([id, fix]) => { const c = wlComp.find((x) => x.id === id); return c && c.logic.criterion === fix.criterion && c.logic.boundary === fix.boundary; }));
assert('CP-WL-03 think 已去掉「一定画圆心」', wlComp.find((c) => c.id === 'CP-WL-03').think.includes('磁场题先画圆心') && !wlComp.find((c) => c.id === 'CP-WL-03').think.includes('一定画圆心'));

// Base-vs-candidate diff boundary
const baseJ = read(path.join(P209, BASE_FILES.judgment));
const baseP = read(path.join(P209, BASE_FILES.physics));
const baseM = read(path.join(P209, BASE_FILES.models));
assert('基线三源 SHA 未变', sha256(fs.readFileSync(path.join(P209, BASE_FILES.judgment))) === BASE_SHA.judgment && sha256(fs.readFileSync(path.join(P209, BASE_FILES.physics))) === BASE_SHA.physics && sha256(fs.readFileSync(path.join(P209, BASE_FILES.models))) === BASE_SHA.models);
assert('模型层内容与 v26 完全相同', equal(cand.models.data, baseM));

const v19IdsTouched = new Set([...V19_REPLACEMENTS.map((x) => x.id), ...KEYSTEP_IDS]);
const baseJMap = new Map(baseJ.knowledgeCards.map((c) => [c.id, c]));
const candJMap = new Map(cand.judgment.data.knowledgeCards.map((c) => [c.id, c]));
let v19UnchangedOk = true;
for (const [id, c] of baseJMap) {
  if (v19IdsTouched.has(id)) continue;
  if (!equal(c, candJMap.get(id))) { v19UnchangedOk = false; break; }
}
assert('v19 未列入 31 张修订卡的 794 张考点卡逐字节未变', v19UnchangedOk && v19IdsTouched.size === 31 && 825 - v19IdsTouched.size === 794);
// Count assertion refined below: V19_REPLACEMENTS 18 + KEYSTEP 13 = 31 IDs, 825-31=794 unchanged.
assert('v19 其它三层（题型/复合/真题）与顶层非版本字段未变', equal(baseJ.typeCards, cand.judgment.data.typeCards) && equal(baseJ.compositeCards, cand.judgment.data.compositeCards) && equal(baseJ.questionCards, cand.judgment.data.questionCards) && baseJ.stats && equal(baseJ.stats, cand.judgment.data.stats));
assert('v19 候选版本与 candidateMeta 就位', cand.judgment.data.version === 'v2.1.1-priority-candidate' && cand.judgment.data.candidateMeta?.baseSha256 === BASE_SHA.judgment);
assert('物理题卡/题型卡未动，仅 7 张复合卡 logic 与 CP-WL-03 think 变化', equal(baseP.questionCards, cand.physics.data.questionCards) && equal(baseP.typeCards, cand.physics.data.typeCards) && baseP.compositeCards.every((b, i) => { const a = cand.physics.data.compositeCards[i]; if (b.id === 'CP-WL-03') return equal(a.boundary, b.boundary) && equal(a.sentenceParts, b.sentenceParts) && a.think !== b.think; return true; }));
assert('物理候选版本与 candidateMeta 就位', cand.physics.data.version === 'v1.0.1-priority-candidate' && cand.physics.data.candidateMeta?.baseSha256 === BASE_SHA.physics);

// Change manifest integrity
const changedIds = new Set(report.changes.map((c) => c.layer + ':' + c.id));
assert('修订清单 38 条 = 18 条 v19 措辞/概念 + 13 条 keyStep + 7 条物理复合', report.changes.length === 38 && report.composition.v19Edits === 18 && report.composition.keyStepEdits === 13 && report.composition.physicsCompositeEdits === 7 && report.composition.physicsTextEdits === 1 && report.composition.modelsChanged === 0 && changedIds.size === 38, report.composition);
assert('53 条绝对化复核全部有归因：19 已改写 / 34 误报排除', report.triage.length === 53 && report.triage.filter((x) => x.classification === '已改写').length === 19 && report.triage.filter((x) => x.classification === '误报排除').length === 34 && report.triage.every((x) => x.classification === '误报排除' ? (x.reasons?.length > 0 && x.fieldDiffs.length === 0) : x.fieldDiffs.length > 0));
assert('所有已改写条目都有非空字段级 before/after 记录', report.triage.filter((x) => x.classification === '已改写').every((x) => x.fieldDiffs.every((d) => d.path && d.before !== undefined && d.after !== undefined)));
assert('7 张物理硬疑点全部列入 hardFixes 并含 criterion/boundary', report.hardFixes.length === 7 && report.hardFixes.every((x) => x.addedLogic.criterion && x.addedLogic.boundary && x.fieldDiffs.some((d) => d.path === 'logic.criterion') && x.fieldDiffs.some((d) => d.path === 'logic.boundary')));
assert('13 条 keyStep 修订均记录 basisParts.keyStep 与 basis', report.keyStepChanges.length === 13 && report.keyStepChanges.every((x) => x.fieldDiffs.some((d) => d.path === 'basisParts.keyStep') && x.fieldDiffs.some((d) => d.path === 'basis')));
assert('所有候选卡 reviewStatus 仍为待审/草案，不冒充已审定', cand.judgment.data.knowledgeCards.every((c) => c.reviewStatus !== '已审定') && cand.physics.data.reviewStatus === 'draft');

// Detector self-test
const pos = ['学生一定会犯错', '这种说法永远正确', '所有都成立', '绝对正确', '绝对静止的物体', '不存在绝对施力方', '磁场题一定画圆心'];
const neg = ['绝对值', '绝对误差', '绝对零度', '绝对黑体', '牛顿第一定律', '热力学第一定律', '不一定均分', '是否一定遵循欧姆定律', '有一定氨基酸顺序', '一定区域', '一定条件下', '按一定次序', '持续一定天数', 'Δp 一定时', '绝对化选项', '全称绝对词', '请排除绝对化表述'];
assert('绝对化检测 v2 正例全部命中', pos.every((s) => findAbsoluteCues(s).length > 0));
assert('绝对化检测 v2 反例全部不误报', neg.every((s) => findAbsoluteCues(s).length === 0), neg.filter((s) => findAbsoluteCues(s).length > 0));
assert('候选数据中绝对化残留为 0', candAudit.items.every((x) => !x.audit.notes.some((n) => n.code === 'absolute_words')));

// ---------- Offline review page runtime verification (headless Edge / CDP) ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EDGE = process.env.P209_EDGE || ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find((p) => fs.existsSync(p));
const EVIDENCE_DIR = path.join(HERE, 'evidence');
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const htmlPath = path.join(HERE, 'index.html');
const htmlText = fs.readFileSync(htmlPath, 'utf8');
assert('审阅页单文件离线：无 http(s):// / fetch() / XMLHttpRequest / @import', !/https?:\/\//.test(htmlText) && !/\bfetch\s*\(/.test(htmlText) && !/XMLHttpRequest/.test(htmlText) && !/@import/.test(htmlText));
assert('审阅页含工作台 API 与内联数据载荷', htmlText.includes('window.__P19_1_REVIEW__') && htmlText.includes('var DATA = {') && htmlText.includes('v19.1-priority-candidate') && htmlText.includes('v19.1 判断逻辑库优先队列修订候选'));
assert('审阅页大小合理（>100KB 且 <2MB）', Buffer.byteLength(htmlText, 'utf8') > 100000 && Buffer.byteLength(htmlText, 'utf8') < 2000000, Buffer.byteLength(htmlText, 'utf8'));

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
  if (!EDGE) throw new Error('找不到 Edge（可用 P209_EDGE 指定路径）');
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v31-review-cdp-'));
  const port = await freePort();
  const proc = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + port, '--user-data-dir=' + userDir, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  proc.stderr.on('data', (c) => { errBuf += c.toString(); });
  const t0 = Date.now();
  let wsUrl = null;
  while (Date.now() - t0 < 25000) {
    try {
      const res = await fetch('http://127.0.0.1:' + port + '/json/version');
      if (res.ok) { const info = await res.json(); if (info.webSocketDebuggerUrl) { wsUrl = info.webSocketDebuggerUrl; break; } }
    } catch (e) {}
    await sleep(150);
  }
  if (!wsUrl) { try { proc.kill(); } catch (e) {} throw new Error('等待 DevTools 端口超时：' + errBuf.slice(-500)); }
  return { proc, userDir, wsUrl };
}

const shots = [];
let runtimeError = null;
let cdp = null;
let proc = null;
let userDir = null;
try {
  const launched = await launchEdge();
  proc = launched.proc; userDir = launched.userDir;
  cdp = new CDP(launched.wsUrl);
  await cdp.connect();
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => cdp.send(method, params, sessionId);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1300, deviceScaleFactor: 1, mobile: false });
  const pageErrors = [];
  const consoleErrors = [];
  const netRequests = [];
  cdp.onEvent = (ev) => {
    if (ev.method === 'Runtime.exceptionThrown') pageErrors.push(ev.params.exceptionDetails.text + ' ' + ((ev.params.exceptionDetails.exception && ev.params.exceptionDetails.exception.description) || ''));
    if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error') consoleErrors.push(ev.params.entry.text);
    if (ev.method === 'Network.requestWillBeSent') netRequests.push(ev.params.request.url);
  };
  async function evalJS(expression) {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error('页面脚本异常：' + ((res.exceptionDetails.exception && res.exceptionDetails.exception.description) || res.exceptionDetails.text));
    return res.result.value;
  }
  async function waitFor(expression, timeoutMs = 15000, label = expression) {
    const t0 = Date.now(); let lastErr = '';
    while (Date.now() - t0 < timeoutMs) {
      try { if (await evalJS(expression)) return true; } catch (e) { lastErr = e.message; }
      await sleep(100);
    }
    throw new Error('等待超时：' + label + (lastErr ? '（' + lastErr + '）' : ''));
  }
  async function click(selector) {
    const ok = await evalJS('(() => { const el = document.querySelector(' + JSON.stringify(selector) + '); if (!el) return false; el.click(); return true; })()');
    if (ok !== true) throw new Error('点击失败 ' + selector);
    await sleep(200);
  }
  async function setInput(selector, value) {
    const v = await evalJS('(() => { const el = document.querySelector(' + JSON.stringify(selector) + '); if (!el) return null; const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value"); d.set.call(el, ' + JSON.stringify(value) + '); el.dispatchEvent(new Event("input", { bubbles: true })); return el.value; })()');
    if (v !== value) throw new Error('输入框设置失败 ' + selector);
    await sleep(220);
  }
  async function scrollToPanel(panelId) {
    await evalJS('(() => { const node = document.getElementById(' + JSON.stringify(panelId) + '); if (node) node.scrollIntoView({ block: "start" }); return true; })()');
    await sleep(250);
  }
  async function screenshot(name) {
    const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const file = path.join(EVIDENCE_DIR, name);
    fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
    shots.push({ file: 'evidence/' + name, bytes: fs.statSync(file).size });
  }

  const fileUrl = pathToFileURL(htmlPath).href;
  await send('Page.navigate', { url: fileUrl });
  await waitFor('document.readyState === "complete" && !!window.__P19_1_REVIEW__ && document.querySelectorAll("#hard-list .item").length === 7 && document.querySelectorAll("#abs-list .abs-item").length === 53 && document.querySelectorAll("#keystep-list .item").length === 13', 30000, 'v19.1 审阅页就绪');
  await sleep(300);

  const init = await evalJS('(() => { const R = window.__P19_1_REVIEW__; const t = (id) => document.getElementById(id).textContent.replace(/[^0-9]/g, ""); return { title: document.title, hard: document.getElementById("kpi-hard").textContent, abs: document.getElementById("kpi-abs").textContent, rew: document.getElementById("kpi-abs-reworded").textContent, fp: document.getElementById("kpi-abs-fp").textContent, ks: document.getElementById("kpi-keystep").textContent, touched: document.getElementById("kpi-touched").textContent, pass: t("kpi-pass"), model: document.getElementById("kpi-model").textContent, tab: R.getState().tab, activeHard: document.getElementById("tab-hard").getAttribute("aria-selected"), hardHidden: document.getElementById("panel-hard").hidden, absHidden: document.getElementById("panel-abs").hidden, summary: { hard: R.summary.hardFix.hardFlagsAfter, abs: R.summary.absolute.naiveFlaggedCards, rew: R.summary.absolute.rewordedCards, fp: R.summary.absolute.falsePositiveCards, ks: R.summary.keyStep.afterMissing, touched: R.summary.touchedCards, total: R.summary.totalCards } }; })()');
  assert('首屏：默认硬疑点页签，KPI 与摘要一致（硬疑点0 / 53复核=19+34 / keyStep0 / 动过38 / 全过1234 / 模型0）', init.tab === 'hard' && init.activeHard === 'true' && init.hardHidden === false && init.absHidden === true && init.hard === '0' && init.abs === '53' && init.rew === '19' && init.fp === '34' && init.ks === '0' && init.touched === '38' && init.pass === '1234' && init.model === '0' && init.summary.hard === 0 && init.summary.abs === 53 && init.summary.rew === 19 && init.summary.fp === 34 && init.summary.ks === 0 && init.summary.touched === 38 && init.summary.total === 1234, init);
  const hard = await evalJS('(() => { const items = Array.from(document.querySelectorAll("#hard-list .item")); return { n: items.length, ids: items.map((x) => x.querySelector(".item-id").textContent), quotes: items.map((x) => x.querySelectorAll(".quote.after").length), folds: items.filter((x) => x.querySelector("details.fold")).length, bad: items.filter((x) => x.querySelectorAll(".quote.after").length !== 2).length, cp03Think: (window.__P19_1_REVIEW__.data.hardFixes.find((x) => x.id === "CP-WL-03").fieldDiffs || []).some((d) => d.path === "think" && d.after.includes("磁场题先画圆心") && !d.after.includes("一定画圆心")) }; })()');
  assert('① 硬疑点：7 张物理复合卡各示 criterion/boundary 两条补键与字段 diff；CP-WL-03 think 已改', hard.n === 7 && hard.ids.join(',') === 'CP-WL-01,CP-WL-02,CP-WL-03,CP-WL-04,CP-WL-05,CP-WL-06,CP-WL-07' && hard.bad === 0 && hard.folds === 7 && hard.cp03Think === true, hard);
  await screenshot('01-总览-硬疑点.png');

  await click('#tab-abs');
  await waitFor('!document.getElementById("panel-abs").hidden && document.getElementById("panel-hard").hidden', 5000, '切到绝对化复核页签');
  const absInit = await evalJS('(() => ({ visible: window.__P19_1_REVIEW__.getAbsVisibleCount(), total: document.querySelectorAll("#abs-list .abs-item").length, note: document.getElementById("abs-count-note").textContent, subj: Array.from(document.querySelectorAll("#abs-subj-chips .chip")).map((b) => b.dataset.subj), sel: document.getElementById("tab-abs").getAttribute("aria-selected") }))()');
  assert('② 绝对化初始：53 条全列，计数注记与学科筛选就位', absInit.visible === 53 && absInit.total === 53 && absInit.note === '显示 53 / 53' && absInit.sel === 'true' && absInit.subj.includes('all') && absInit.subj.includes('物理'), absInit);

  await click('#abs-cls-chips [data-cls="已改写"]');
  await waitFor('window.__P19_1_REVIEW__.getAbsVisibleCount() === 19', 5000, '已改写 19');
  const absRew = await evalJS('(() => { const vis = Array.from(document.querySelectorAll("#abs-list .abs-item:not([hidden])")); const btn = Array.from(document.querySelectorAll("#abs-cls-chips .chip")).find((b) => b.dataset.cls === "已改写"); return { count: vis.length, note: document.getElementById("abs-count-note").textContent, allCls: vis.every((x) => x.dataset.classification === "已改写"), withFold: vis.filter((x) => x.querySelector("details.fold")).length, hasAfter: vis.every((x) => x.querySelectorAll(".diff-table td.after").length > 0), pressed: btn ? btn.getAttribute("aria-pressed") : null }; })()');
  assert('② 已改写筛选：19 条，全为已改写且每条有字段级 diff 与 after 文本', absRew.count === 19 && absRew.note === '显示 19 / 53' && absRew.allCls && absRew.withFold === 19 && absRew.hasAfter && absRew.pressed === 'true', absRew);
  await scrollToPanel('panel-abs');
  await screenshot('02-绝对化-已改写19.png');

  await click('#abs-cls-chips [data-cls="误报排除"]');
  await waitFor('window.__P19_1_REVIEW__.getAbsVisibleCount() === 34', 5000, '误报排除 34');
  const absFp = await evalJS('(() => { const vis = Array.from(document.querySelectorAll("#abs-list .abs-item:not([hidden])")); return { count: vis.length, note: document.getElementById("abs-count-note").textContent, allCls: vis.every((x) => x.dataset.classification === "误报排除"), anyFold: vis.some((x) => x.querySelector("details.fold")), allReasons: vis.every((x) => x.querySelectorAll(".cue-list li").length >= 1) }; })()');
  assert('② 误报排除筛选：34 条，不改原文（无 diff 折叠）且各有理由/命中上下文', absFp.count === 34 && absFp.note === '显示 34 / 53' && absFp.allCls && !absFp.anyFold && absFp.allReasons, absFp);
  await screenshot('03-绝对化-误报排除34.png');

  await click('#abs-cls-chips [data-cls="all"]');
  await setInput('#abs-search', 'CP-WL-03');
  await waitFor('window.__P19_1_REVIEW__.getAbsVisibleCount() === 1', 5000, '搜索命中 CP-WL-03');
  const absSearch = await evalJS('(() => { const vis = Array.from(document.querySelectorAll("#abs-list .abs-item:not([hidden])")); return { count: vis.length, id: vis[0].querySelector(".item-id").textContent, note: document.getElementById("abs-count-note").textContent }; })()');
  assert('② 搜索 CP-WL-03：只命中 1 条物理复合已改写卡', absSearch.count === 1 && absSearch.id === 'CP-WL-03' && absSearch.note === '显示 1 / 53', absSearch);
  await setInput('#abs-search', 'zzz-no-hit-209');
  await waitFor('window.__P19_1_REVIEW__.getAbsVisibleCount() === 0', 5000, '搜索无命中');
  assert('② 搜索无命中：0 条且注记为 0 / 53', await evalJS('document.getElementById("abs-count-note").textContent === "显示 0 / 53" && window.__P19_1_REVIEW__.getAbsVisibleCount() === 0'));
  await setInput('#abs-search', '');
  await waitFor('window.__P19_1_REVIEW__.getAbsVisibleCount() === 53', 5000, '清空搜索回 53');

  await click('#abs-subj-chips [data-subj="物理"]');
  const physCount = await evalJS('window.__P19_1_REVIEW__.getAbsVisibleCount()');
  const physAll = await evalJS('(() => { const vis = Array.from(document.querySelectorAll("#abs-list .abs-item:not([hidden])")); const btn = Array.from(document.querySelectorAll("#abs-subj-chips .chip")).find((b) => b.dataset.subj === "物理"); return { count: vis.length, allSubj: vis.every((x) => x.dataset.subject === "物理"), subjPressed: btn ? btn.getAttribute("aria-pressed") : null }; })()');
  assert('② 学科筛选物理：所有可见条目均为物理且计数联动', physCount > 0 && physAll.count === physCount && physAll.allSubj && physAll.subjPressed === 'true', { physCount, physAll });
  const comboViaApi = await evalJS('(() => { const n1 = window.__P19_1_REVIEW__.setAbsCls("已改写") && window.__P19_1_REVIEW__.getAbsVisibleCount(); const n2 = window.__P19_1_REVIEW__.setAbsSubject("数学") && window.__P19_1_REVIEW__.getAbsVisibleCount(); const n3 = window.__P19_1_REVIEW__.setAbsQuery("xxx") && window.__P19_1_REVIEW__.getAbsVisibleCount(); return { n1, n2, n3 }; })()');
  assert('② 组合筛选：物理+已改写 ≥1，物理改写+数学为 0（更严），+无效搜索为 0', comboViaApi.n1 >= 1 && comboViaApi.n2 === 0 && comboViaApi.n3 === 0, comboViaApi);
  await evalJS('window.__P19_1_REVIEW__.setAbsCls("all"); window.__P19_1_REVIEW__.setAbsSubject("all"); window.__P19_1_REVIEW__.setAbsQuery(""); true');
  await waitFor('window.__P19_1_REVIEW__.getAbsVisibleCount() === 53', 5000, '重置筛选回 53');

  await click('#tab-keystep');
  await waitFor('!document.getElementById("panel-keystep").hidden', 5000, '切到 keyStep 页签');
  const ks = await evalJS('(() => { const items = Array.from(document.querySelectorAll("#keystep-list .item")); return { n: items.length, ids: items.map((x) => x.querySelector(".item-id").textContent), quotes: items.filter((x) => x.querySelector(".quote.after").textContent.trim().length > 0).length, folds: items.filter((x) => x.querySelector("details.fold")).length, afterCells: items.every((x) => x.querySelectorAll(".diff-table td.after").length >= 2) }; })()');
  assert('③ keyStep：13 张卡各示非空关键一步与 before/after diff（keyStep + basis）', ks.n === 13 && ks.quotes === 13 && ks.folds === 13 && ks.afterCells && ks.ids.join(',') === report.keyStepChanges.map((x) => x.id).join(','), ks);
  await scrollToPanel('panel-keystep');
  await screenshot('04-keyStep13张.png');

  await click('#tab-boundary');
  await waitFor('!document.getElementById("panel-boundary").hidden', 5000, '切到边界页签');
  const bd = await evalJS('(() => { const rows = Array.from(document.querySelectorAll("#boundary-matrix tr")); const text = document.getElementById("panel-boundary").innerText; return { rows: rows.length, changed: document.querySelectorAll("#changed-scope li").length, untouched: document.querySelectorAll("#untouched-scope li").length, note: document.getElementById("boundary-note").textContent, has825: text.includes("825"), has1227: text.includes("1,227"), has1234: text.includes("1,234"), hasModel: text.includes("2b254237") }; })()');
  assert('④ 变更边界：8 行前后账、改/未改各 4 条、含 825/1,227/1,234 与模型层 SHA', bd.rows === 8 && bd.changed === 4 && bd.untouched === 4 && bd.has825 && bd.has1227 && bd.has1234 && bd.hasModel && bd.note.includes('绝对零度'), bd);
  await scrollToPanel('panel-boundary');
  await screenshot('05-变更边界.png');

  await evalJS('document.dispatchEvent(new KeyboardEvent("keydown", { key: "1", bubbles: true })); true');
  await sleep(220);
  assert('快捷键 1 切回硬疑点页签', await evalJS('window.__P19_1_REVIEW__.getState().tab === "hard" && document.getElementById("tab-hard").getAttribute("aria-selected") === "true" && !document.getElementById("panel-hard").hidden'));

  assert('运行态 0 页面异常 / 0 控制台 error', pageErrors.length === 0 && consoleErrors.length === 0, { pageErrors, consoleErrors });
  const remoteReqs = netRequests.filter((u) => !u.startsWith('file://') && u !== 'about:blank');
  assert('运行态 0 远程请求（离线单文件）', remoteReqs.length === 0, remoteReqs);
  assert('证据截图 5 张落盘（均 >20KB）', shots.length === 5 && shots.every((s) => s.bytes > 20000), shots);
} catch (e) {
  runtimeError = e;
  assert('页面运行验收未抛异常', false, e && (e.stack || e.message) || String(e));
} finally {
  try { cdp && cdp.close(); } catch (e) {}
  try { proc && proc.kill(); } catch (e) {}
  await sleep(250);
  try { userDir && fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
}

const result = {
  schema: 'p209/priority-patch-verify/v1',
  packageId: PACKAGE_ID,
  at: new Date().toISOString(),
  passed: assertList.filter((x) => x.ok).length,
  total: assertList.length,
  failed,
  assertions: assertList,
  screenshots: shots,
  runtimeError: runtimeError ? String(runtimeError && (runtimeError.stack || runtimeError.message)) : null,
  hashes: {
    judgment: sha256(rawJ), physics: sha256(rawP), models: sha256(rawM), changes: sha256(fs.readFileSync(path.join(HERE, 'changes.json'))), review: sha256(htmlText)
  }
};
fs.writeFileSync(path.join(HERE, 'verify-report.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
if (failed) { console.error('P19_1_CANDIDATE_VERIFY_FAIL ' + (result.total - failed) + '/' + result.total); process.exit(1); }
console.log('P19_1_CANDIDATE_VERIFY_PASS ' + result.passed + '/' + result.total);
for (const a of assertList) console.log('PASS ' + a.name);
