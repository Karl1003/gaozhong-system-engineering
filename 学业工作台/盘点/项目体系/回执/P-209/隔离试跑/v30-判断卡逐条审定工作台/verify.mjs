import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { build } from './build.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const EVIDENCE_DIR = path.join(HERE, 'evidence');
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const assertions = [];
let failed = 0;
function assert(name, cond, detail = '') {
  const ok = Boolean(cond);
  const detailText = typeof detail === 'string' ? detail : JSON.stringify(detail);
  assertions.push({ name, ok, detail: ok ? '' : detailText });
  if (!ok) { failed += 1; console.error('FAIL ' + name + (detailText ? ' :: ' + detailText : '')); }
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
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v30-audit-cdp-'));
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
  if (!wsUrl) throw new Error('等待 DevTools 端口超时：' + errBuf.slice(-500));
  return { proc, userDir, wsUrl };
}

const first = build();
const second = build();
const report = JSON.parse(fs.readFileSync(path.join(HERE, 'build-report.json'), 'utf8'));
const ledger = JSON.parse(fs.readFileSync(path.join(HERE, 'data/audit-ledger.json'), 'utf8'));
const html = fs.readFileSync(path.join(HERE, 'index.html'), 'utf8');
const ledgerRaw = fs.readFileSync(path.join(HERE, 'data/audit-ledger.json'), 'utf8');

assert('构建报告 ok=true 且 23 项构建检查全绿', report.ok === true && Object.values(report.checks).every(Boolean) && Object.keys(report.checks).length === 23, report.checks);
assert('规模：1234 张 = 题型30 + 考点825 + 复合51 + 真题164 + 模型164', report.total === 1234 && report.byLayer.type === 30 && report.byLayer.knowledge === 825 && report.byLayer.composite === 51 && report.byLayer.question === 164 && report.byLayer.model === 164, report.byLayer);
assert('分科：语文103 数学128 英语215 物理404 化学66 生物312 未分科6', report.bySubject['语文'] === 103 && report.bySubject['数学'] === 128 && report.bySubject['英语'] === 215 && report.bySubject['物理'] === 404 && report.bySubject['化学'] === 66 && report.bySubject['生物'] === 312 && report.bySubject['未分科'] === 6, report.bySubject);
assert('机器预审：7 张硬疑点均为物理复合卡缺 criterion/boundary', report.auto.flagged === 7 && report.auto.flagsByCode.logic_chain === 7 && report.auto.flaggedCards.length === 7 && report.auto.flaggedCards.every((c) => c.id.startsWith('CP-WL-') && c.flags[0].detail === 'criterion、boundary'), report.auto.flaggedCards);
assert('机器注记：check 语义 825 / 绝对化措辞 53 / keyStep 缺失 13', report.auto.notesByCode.check_semantics === 825 && report.auto.notesByCode.absolute_words === 53 && report.auto.notesByCode.key_step_missing === 13, report.auto.notesByCode);
assert('三次源数据 SHA 锁定', report.sourceHashes.judgment === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783' && report.sourceHashes.physics === '15769ed89f457fa0fa703597b0fcfc449e3b0671733beda49443061d05e919f2' && report.sourceHashes.models === '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9', report.sourceHashes);
assert('连续两次构建逐字节同哈希（确定性）', first.report.htmlSha256 === second.report.htmlSha256 && first.report.ledgerSha256 === second.report.ledgerSha256 && report.htmlSha256 === first.report.htmlSha256 && report.ledgerSha256 === first.report.ledgerSha256, { a: first.report.htmlSha256, b: second.report.htmlSha256 });
assert('磁盘产物与当前构建一致', sha256(Buffer.from(html, 'utf8')) === report.htmlSha256 && Buffer.byteLength(html, 'utf8') === report.htmlBytes && sha256(Buffer.from(ledgerRaw, 'utf8')) === report.ledgerSha256, { html: report.htmlBytes });
assert('离线单文件：无 http(s):// / fetch() / XMLHttpRequest / @import', !/https?:\/\//.test(html) && !/\bfetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html) && !/@import/.test(html));
assert('HTML 内联数据：payload 赋值与工作台 API', html.includes('window.__P209_REVIEW__') && html.includes('var DATA = {') && html.includes('p209/judgment-audit-workbench/v1') && html.includes('判断卡逐条审定工作台'));
assert('HTML 体积 > 7MB（1234 张全量内联）', report.htmlBytes > 7000000, report.htmlBytes);
assert('账本 schema/total 与报告一致且 7 条疑点落账', ledger.schema === 'p209/judgment-audit-ledger/v1' && ledger.total === 1234 && ledger.cards.length === 1234 && ledger.cards.filter((c) => c.audit.flags.length).length === 7, { total: ledger.total });
assert('1234 张三句判据与逻辑链结构全量入账', ledger.cards.every((c) => c.audit.totalRules >= 10 && c.audit.passCount >= 9) && ledger.cards.filter((c) => c.audit.ok).length === 1227);

const firstKey = ledger.cards[0].key;
const firstKnowledgeKey = ledger.cards.find((c) => c.layer === 'knowledge').key;
const secondKnowledgeKey = ledger.cards.filter((c) => c.layer === 'knowledge')[1].key;
const firstModelKey = ledger.cards.find((c) => c.layer === 'model').key;
const firstQuestionKey = ledger.cards.find((c) => c.layer === 'question').key;

const { proc, userDir, wsUrl } = await launchEdge();
const cdp = new CDP(wsUrl);
await cdp.connect();
const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
const send = (method, params) => cdp.send(method, params, sessionId);
await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1250, deviceScaleFactor: 1, mobile: false });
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
async function waitFor(expression, timeoutMs = 20000, label = expression) {
  const t0 = Date.now(); let lastErr = '';
  while (Date.now() - t0 < timeoutMs) {
    try { if (await evalJS(expression)) return true; } catch (e) { lastErr = e.message; }
    await sleep(100);
  }
  throw new Error('等待超时：' + label + (lastErr ? '（' + lastErr + '）' : ''));
}
async function click(selector) {
  const ok = await evalJS('(() => { const el = document.querySelector(' + JSON.stringify(selector) + '); if (!el) return false; el.click(); return true; })()');
  if (ok !== true) throw new Error('点击失败 ' + selector + '：' + ok);
  await sleep(180);
}
async function setInput(selector, value) {
  const v = await evalJS('(() => { const el = document.querySelector(' + JSON.stringify(selector) + '); if (!el) return null; const d = Object.getOwnPropertyDescriptor(el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, "value"); d.set.call(el, ' + JSON.stringify(value) + '); el.dispatchEvent(new Event("input", { bubbles: true })); return el.value; })()');
  if (v !== value) throw new Error('输入框设置失败 ' + selector);
  await sleep(220);
}
const shots = [];
async function screenshot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const file = path.join(EVIDENCE_DIR, name);
  fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
  shots.push({ file: 'evidence/' + name, bytes: fs.statSync(file).size });
}

const fileUrl = pathToFileURL(path.join(HERE, 'index.html')).href;
await send('Page.navigate', { url: fileUrl });
await waitFor('document.readyState === "complete" && !!window.__P209_REVIEW__ && window.__P209_REVIEW__.ready && document.querySelectorAll("#cardView .line").length === 3', 30000, 'v30 工作台就绪');
await sleep(300);

const init = await evalJS('(() => { const R = window.__P209_REVIEW__; return { title: document.title, total: R.total(), queue: R.queueLength(), current: R.current(), stats: R.stats(), h2: document.querySelector("#cardView h2").innerText, cid: document.querySelector("#cardView .cid").innerText, lines: document.querySelectorAll("#cardView .line").length, gates: document.querySelectorAll("#cardView [data-gate]").length, vbtns: document.querySelectorAll("#cardView #verdictButtons .vbtn").length, gateCount: document.querySelector("#gateCount").innerText, progress: document.querySelector("#reviewedText").innerText, pills: document.querySelector("#pills").innerText, queueInfo: document.querySelector("#queueInfo").innerText, hasAuditDetails: !!document.querySelector("#cardView details.sub"), hasSource: document.body.innerText.includes("看到什么") && document.body.innerText.includes("先想什么") && document.body.innerText.includes("依据什么") }; })()');
assert('首屏就绪：标题/总量 1234/队列 1234/首卡为排序第一张', init.title.includes('判断卡逐条审定工作台') && init.total === 1234 && init.queue === 1234 && init.current === firstKey && init.h2.length > 0, init);
assert('首卡渲染：三句判据 + 八闸 + 三结论按钮 + 看到/先想/依据', init.lines === 3 && init.gates === 8 && init.vbtns === 3 && init.gateCount === '已勾 0/8' && init.hasAuditDetails && init.hasSource, init);
assert('初始进度：已审 0/1234，pills 含机器疑点 7', init.progress === '已审 0 / 1,234' && init.pills.includes('待审 1234') && init.pills.includes('机器疑点 7') && init.stats.reviewed === 0 && init.stats.unreviewed === 1234, { progress: init.progress, pills: init.pills });
await screenshot('01-首卡总览.png');

await click('#subjectChips .chip[data-subject="物理"]');
await waitFor('window.__P209_REVIEW__.queueLength() === 404 && window.__P209_REVIEW__.currentCard().subject === "物理"', 5000, '物理筛选 404');
await click('#layerChips .chip[data-layer="composite"]');
await waitFor('window.__P209_REVIEW__.queueLength() === 7 && window.__P209_REVIEW__.current() === "composite:CP-WL-01"', 5000, '物理复合 7 张且首卡 CP-WL-01');
const flagView = await evalJS('(() => { const R = window.__P209_REVIEW__; const c = R.currentCard(); return { key: R.current(), queue: R.queueLength(), flags: c.audit.flags, alert: document.querySelector("#cardView .alert.flag") ? document.querySelector("#cardView .alert.flag").innerText : "", logic: document.querySelector("#cardView .logic-table") ? document.querySelector("#cardView .logic-table").innerText : "", queueInfo: document.querySelector("#queueInfo").innerText }; })()');
assert('物理复合筛选 7 张，CP-WL-01 标出机器疑点 criterion、boundary', flagView.queue === 7 && flagView.key === 'composite:CP-WL-01' && flagView.flags.length === 1 && flagView.alert.includes('criterion、boundary') && flagView.logic.includes('判据：缺') && flagView.logic.includes('边界：缺'), flagView);
await screenshot('02-机器疑点-物理复合.png');

await evalJS('window.__P209_REVIEW__.setFilter({ subject: "全部", layer: "全部", status: "全部", onlyFlagged: true, q: "" })');
await waitFor('window.__P209_REVIEW__.queueLength() === 7 && window.__P209_REVIEW__.currentCard().audit.flags.length === 1', 5000, '仅机器疑点 7 张');
assert('只看机器疑点：队列 7 张且当前卡有硬疑点', await evalJS('window.__P209_REVIEW__.queueLength() === 7 && window.__P209_REVIEW__.currentCard().audit.flags.length === 1'));
await evalJS('window.__P209_REVIEW__.setFilter({ onlyFlagged: false, q: "" })');
await waitFor('window.__P209_REVIEW__.queueLength() === 1234', 5000, '清除筛选回 1234');
await setInput('#search', '报道类应用文');
await waitFor('window.__P209_REVIEW__.queueLength() >= 1 && window.__P209_REVIEW__.currentCard().id === "P206-EXAM-0800"', 5000, '搜索命中报道类应用文');
assert('搜索：命中英语考点卡 P206-EXAM-0800 且队列收敛', await evalJS('window.__P209_REVIEW__.currentCard().id === "P206-EXAM-0800" && window.__P209_REVIEW__.queueLength() >= 1'));
await setInput('#search', '');
await waitFor('window.__P209_REVIEW__.queueLength() === 1234', 5000, '清空搜索回 1234');

await evalJS('window.__P209_REVIEW__.openByKey(' + JSON.stringify(firstKnowledgeKey) + ')');
await waitFor('window.__P209_REVIEW__.current() === ' + JSON.stringify(firstKnowledgeKey), 3000, '打开第一张考点卡');
const kView = await evalJS('(() => ({ key: window.__P209_REVIEW__.current(), logic: document.querySelector("#cardView .logic-table").innerText, note: document.querySelector("#cardView .alert.note") ? document.querySelector("#cardView .alert.note").textContent : "", gateCount: document.querySelector("#gateCount").innerText, subj: window.__P209_REVIEW__.currentCard().subject }))()');
assert('考点卡显示 logic.check 语义提醒与「易错/提醒」标签', kView.key === firstKnowledgeKey && kView.logic.includes('易错/提醒') && kView.note.includes('原库 logic.check 存的是易错点') && kView.gateCount === '已勾 0/8', kView);
await click('#cardView [data-gate="concept"]');
assert('单闸勾选：计数 1/8 且本机即时保存', await evalJS('document.querySelector("#gateCount").innerText === "已勾 1/8" && (() => { const s = JSON.parse(localStorage.getItem("p209-judgment-review-v30") || "{}"); const r = (s.rows || s)[' + JSON.stringify(firstKnowledgeKey) + ']; return !!(r && r.gates && r.gates.concept); })()'));
await click('#btnPassAll');
await waitFor('window.__P209_REVIEW__.stats().pass === 1 && window.__P209_REVIEW__.stats().reviewed === 1', 5000, '八闸全过并判通过');
const passView = await evalJS('(() => { const s = window.__P209_REVIEW__.stats(); return { stats: s, badge: document.querySelector("#verdictBadge").innerText, gates: document.querySelectorAll("#cardView [data-gate]:checked").length, gateCount: document.querySelector("#gateCount").innerText, saved: document.querySelector("#savedText").innerText, ls: (() => { const raw = JSON.parse(localStorage.getItem("p209-judgment-review-v30") || "{}"); const r = (raw.rows || raw)[' + JSON.stringify(firstKnowledgeKey) + ']; return r ? { verdict: r.verdict, gates: Object.values(r.gates || {}).filter(Boolean).length } : null; })() }; })()');
assert('八闸全过→判通过：状态/8 闸/保存时间/localStorage 同步', passView.stats.pass === 1 && passView.badge === '通过' && passView.gates === 8 && passView.gateCount === '已勾 8/8' && !passView.saved.includes('尚未保存') && passView.ls && passView.ls.verdict === '通过' && passView.ls.gates === 8, passView);
await screenshot('03-八闸全过通过.png');

await send('Page.reload', { ignoreCache: true });
await waitFor('document.readyState === "complete" && !!window.__P209_REVIEW__ && window.__P209_REVIEW__.ready', 30000, '刷新就绪');
await sleep(300);
const afterReload = await evalJS('window.__P209_REVIEW__.stats()');
assert('刷新后本机记录保留：已审 1 / 通过 1 / 待审 1233', afterReload.reviewed === 1 && afterReload.pass === 1 && afterReload.unreviewed === 1233, afterReload);
await evalJS('window.__P209_REVIEW__.openByKey(' + JSON.stringify(firstKnowledgeKey) + ')');
const reloadCard = await evalJS('(() => ({ badge: document.querySelector("#verdictBadge").innerText, checked: document.querySelectorAll("#cardView [data-gate]:checked").length }))()');
assert('刷新后重开该卡：通过徽章与 8 闸勾选恢复', reloadCard.badge === '通过' && reloadCard.checked === 8, reloadCard);

await evalJS('window.__P209_REVIEW__.openByKey(' + JSON.stringify(secondKnowledgeKey) + ')');
await click('#verdictButtons [data-verdict="需修改"]');
const reviseView = await evalJS('(() => { const s = window.__P209_REVIEW__.stats(); return { s, badge: document.querySelector("#verdictBadge").innerText, hint: document.querySelector("#noteHint").classList.contains("show"), warn: document.querySelector("#noteInput").classList.contains("warn") }; })()');
assert('需修改但无意见：提示出现、计 1 条缺意见', reviseView.badge === '需修改' && reviseView.s.revise === 1 && reviseView.s.missingNote === 1 && reviseView.hint && reviseView.warn, reviseView);
await evalJS('window.__P209_REVIEW__.setFilter({ status: "需补意见" })');
await waitFor('window.__P209_REVIEW__.queueLength() === 1', 5000, '需补意见队列 1');
assert('需补意见筛选：只出 1 张未写意见的需修改卡', await evalJS('window.__P209_REVIEW__.queueLength() === 1 && window.__P209_REVIEW__.current() === ' + JSON.stringify(secondKnowledgeKey)));
await evalJS('window.__P209_REVIEW__.setFilter({ status: "全部" })');
await evalJS('window.__P209_REVIEW__.openByKey(' + JSON.stringify(secondKnowledgeKey) + ')');
await setInput('#noteInput', '判定句依据过窄，应补“题干出现……结构”这一条件');
const noteView = await evalJS('(() => { const s = window.__P209_REVIEW__.stats(); const raw = JSON.parse(localStorage.getItem("p209-judgment-review-v30") || "{}"); const r = (raw.rows || raw)[' + JSON.stringify(secondKnowledgeKey) + ']; return { s, hint: document.querySelector("#noteHint").classList.contains("show"), warn: document.querySelector("#noteInput").classList.contains("warn"), note: r ? r.note : "" }; })()');
assert('填写意见后缺意见清零且落盘', noteView.s.missingNote === 0 && noteView.s.revise === 1 && !noteView.hint && !noteView.warn && noteView.note.includes('判定句依据过窄'), noteView);
await screenshot('04-需修改填写意见.png');

await evalJS('window.__P209_REVIEW__.openByKey(' + JSON.stringify(firstModelKey) + ')');
await click('#verdictButtons [data-verdict="退回"]');
assert('退回无意见计缺意见', await evalJS('window.__P209_REVIEW__.stats().reject === 1 && window.__P209_REVIEW__.stats().missingNote === 1'));
await evalJS('window.__P209_REVIEW__.setVerdict("退回", "模型卡与真题判定链不一致，退回重写")');
assert('退回意见补齐后缺意见清零', await evalJS('window.__P209_REVIEW__.stats().reject === 1 && window.__P209_REVIEW__.stats().missingNote === 0 && window.__P209_REVIEW__.exportPayload().rows.find((r) => r.key === ' + JSON.stringify(firstModelKey) + ').note.includes("退回重写")'));

await evalJS('window.__P209_REVIEW__.openByKey(' + JSON.stringify(firstQuestionKey) + ')');
await waitFor('document.querySelectorAll("#cardView .tool-list li").length === 4', 5000, '真题四工具显示');
const qView = await evalJS('(() => ({ key: window.__P209_REVIEW__.current(), tools: document.querySelectorAll("#cardView .tool-list li").length, ok: document.querySelectorAll("#cardView .tool-list li.ok").length, no: document.querySelectorAll("#cardView .tool-list li.no").length, links: document.querySelectorAll("#cardView .linkbtn[data-goto]").length, firstLink: document.querySelector("#cardView .linkbtn[data-goto]") ? document.querySelector("#cardView .linkbtn[data-goto]").dataset.goto : null }))()');
assert('真题卡渲染 4 工具（1 正 3 错）+ 可跳转层级关联', qView.key === firstQuestionKey && qView.tools === 4 && qView.ok === 1 && qView.no === 3 && qView.links >= 1 && qView.firstLink, qView);
await screenshot('05-真题四工具与关联.png');
await click('#cardView .linkbtn[data-goto="' + qView.firstLink + '"]');
assert('点击关联按钮可跳到题型/复合卡', await evalJS('window.__P209_REVIEW__.current() === ' + JSON.stringify(qView.firstLink) + ' && document.querySelector("#cardView .cid").innerText.includes(' + JSON.stringify(qView.firstLink) + ')'));

await evalJS('window.__P209_REVIEW__.openByKey(' + JSON.stringify(firstQuestionKey) + ')');
await evalJS('document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))');
await sleep(220);
assert('快捷键 → 翻到下一张', await evalJS('window.__P209_REVIEW__.current() !== ' + JSON.stringify(firstQuestionKey)));

const exportView = await evalJS('(() => { const R = window.__P209_REVIEW__; const p = R.exportPayload(); const md = R.renderMd(); const by = Object.fromEntries(p.rows.filter((r) => r.verdict).map((r) => [r.key, r])); return { schema: p.schema, total: p.total, rows: p.rows.length, reviewed: p.summary.reviewed, pass: p.summary.pass, revise: p.summary.revise, reject: p.summary.reject, missing: p.summary.missingNote, hasFirst: p.source.judgment.length === 64, gateRow: by[' + JSON.stringify(firstKnowledgeKey) + '] ? Object.values(by[' + JSON.stringify(firstKnowledgeKey) + '].gates).filter(Boolean).length : 0, reviseNote: by[' + JSON.stringify(secondKnowledgeKey) + '] ? by[' + JSON.stringify(secondKnowledgeKey) + '].note : "", mdFlag: md.includes("## 机器疑点（7）") && md.includes("CP-WL-01") && md.includes("## 需修改（1）") && md.includes("## 退回（1）") }; })()');
assert('导出 JSON：schema/1234 行/已审 3（通过1 需修改1 退回1）/无缺意见/八闸与意见齐全', exportView.schema === 'p209-judgment-review/v1' && exportView.total === 1234 && exportView.rows === 1234 && exportView.reviewed === 3 && exportView.pass === 1 && exportView.revise === 1 && exportView.reject === 1 && exportView.missing === 0 && exportView.hasFirst && exportView.gateRow === 8 && exportView.reviseNote.includes('判定句依据过窄'), exportView);
assert('导出 Markdown 简报：含机器疑点 7、需修改 1、退回 1 与 CP-WL-01', exportView.mdFlag);
const roundtrip = await evalJS('(() => { const R = window.__P209_REVIEW__; const p = R.exportPayload(); R.clearAll(); const zero = R.stats().reviewed; const n = R.importPayload(p); const s = R.stats(); return { zero, n, reviewed: s.reviewed, pass: s.pass, revise: s.revise, reject: s.reject, missing: s.missingNote }; })()');
assert('清空后导入回环：已审 3 / 通过1 需修改1 退回1 / 无缺意见恢复', roundtrip.zero === 0 && roundtrip.reviewed === 3 && roundtrip.pass === 1 && roundtrip.revise === 1 && roundtrip.reject === 1 && roundtrip.missing === 0 && roundtrip.n === 1234, roundtrip);

assert('运行态 0 页面异常 / 0 控制台 error', pageErrors.length === 0 && consoleErrors.length === 0, { pageErrors, consoleErrors });
const httpReqs = netRequests.filter((u) => /^https?:/i.test(u));
assert('运行态 0 远程请求（离线）', httpReqs.length === 0 && netRequests.every((u) => u.startsWith('file://') || u === 'about:blank'), { httpReqs, count: netRequests.length });
assert('证据截图 5 张落盘', shots.length === 5 && shots.every((s) => s.bytes > 20000), shots);

cdp.close();
try { proc.kill(); } catch (e) {}
await sleep(250);
try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
const verifyReport = {
  schema: 'p209/judgment-audit-workbench/verify-report/v1',
  checkedAt: '2026-12-31',
  passed: assertions.filter((a) => a.ok).length,
  total: assertions.length,
  failed,
  data: { total: report.total, htmlSha256: report.htmlSha256, ledgerSha256: report.ledgerSha256 },
  screenshots: shots,
  checks: assertions
};
fs.writeFileSync(path.join(HERE, 'verify-report.json'), JSON.stringify(verifyReport, null, 2) + '\n', 'utf8');
console.log('V30_JUDGMENT_AUDIT_VERIFY_' + (failed === 0 ? 'PASS ' : 'FAIL ') + verifyReport.passed + '/' + verifyReport.total + ' htmlSha256=' + report.htmlSha256);
if (failed) process.exit(1);
