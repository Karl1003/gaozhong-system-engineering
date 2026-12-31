import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const EVIDENCE_DIR = path.join(HERE, 'evidence');
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
const HTML_FILE = path.join(HERE, 'index.html');
const DATA_FILE = path.join(HERE, 'data/题目模型卡-v1.json');
const REPORT = JSON.parse(fs.readFileSync(path.join(HERE, 'html-report.json'), 'utf8'));
const BUILD_REPORT = JSON.parse(fs.readFileSync(path.join(HERE, 'build-report.json'), 'utf8'));
const html = fs.readFileSync(HTML_FILE, 'utf8');
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assertions = [];
let failed = 0;
const assert = (name, cond, detail = '') => {
  const ok = !!cond;
  const detailText = typeof detail === 'string' ? detail : JSON.stringify(detail);
  assertions.push({ name, ok, detail: detailText });
  if (!ok) { failed++; console.error('FAIL ' + name + (detailText ? ' :: ' + detailText : '')); }
};

const htmlSha = sha256(fs.readFileSync(HTML_FILE));
assert('HTML SHA 与 html 报告一致', htmlSha === REPORT.sha256, htmlSha.slice(0, 12));
assert('HTML 体积与 html 报告一致', Buffer.byteLength(html, 'utf8') === REPORT.bytes, String(REPORT.bytes));
assert('HTML 数据 SHA 与构建报告一致', REPORT.dataSha256 === BUILD_REPORT.outputSha256, REPORT.dataSha256.slice(0, 12));
assert('离线约束：无 http(s)://、无 @import', !/https?:\/\//i.test(html) && !/@import/i.test(html));
assert('无 fetch / XMLHttpRequest', !/\bfetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html));
assert('单文件内联 DATA 与 window.__modelCards', html.includes('const DATA = ') && html.includes('window.__modelCards') && html.includes('"modelCards"'));
assert('34 张模型卡 id 全部在页内', data.modelCards.every((c) => html.includes(c.id)));
assert('三句话样式类与模型族选择器存在', html.includes('s-rec') && html.includes('s-jud') && html.includes('s-exc') && html.includes('id="family"'));
assert('数据规模 34 / 15 族 / 17 复合', data.stats.modelCards === 34 && data.stats.families === 15 && data.stats.compositeLinkedQuestions === 17);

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
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v22-model-cards-cdp-'));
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
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false });
const pageErrors = [];
const consoleErrors = [];
const netRequests = [];
cdp.onEvent = (ev) => {
  if (ev.method === 'Runtime.exceptionThrown') pageErrors.push(ev.params.exceptionDetails.text + ' ' + (ev.params.exceptionDetails.exception && ev.params.exceptionDetails.exception.description || ''));
  if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error') consoleErrors.push(ev.params.entry.text);
  if (ev.method === 'Network.requestWillBeSent') netRequests.push(ev.params.request.url);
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
async function setSearch(value) {
  const v = await evalJS('(() => { const el = document.querySelector("#search"); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(el, ' + JSON.stringify(value) + '); el.dispatchEvent(new Event("input", { bubbles: true })); return el.value; })()');
  if (v !== value) throw new Error('搜索框设置失败');
  await sleep(150);
}
async function clickSubject(subject) {
  const ok = await evalJS('(() => { const el = Array.from(document.querySelectorAll("[data-subject]")).find((x) => x.dataset.subject === ' + JSON.stringify(subject) + '); if (!el) return false; el.click(); return true; })()');
  if (!ok) throw new Error('找不到学科筛选：' + subject);
  await sleep(150);
}
async function setFamily(value) {
  const v = await evalJS('(() => { const el = document.querySelector("#family"); el.value = ' + JSON.stringify(value) + '; el.dispatchEvent(new Event("change", { bubbles: true })); return el.value; })()');
  if (v !== value) throw new Error('模型族设置失败');
  await sleep(150);
}
const shots = [];
async function screenshot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const file = path.join(EVIDENCE_DIR, name);
  fs.writeFileSync(file, Buffer.from(res.data, 'base64'));
  shots.push({ file: 'evidence/' + name, bytes: fs.statSync(file).size });
}

const fileUrl = pathToFileURL(HTML_FILE).href;
await send('Page.navigate', { url: fileUrl });
await waitFor('document.readyState === "complete" && !!window.__modelCards && document.querySelectorAll("#list .card").length === 34', 15000, 'v22 页面就绪');
await sleep(250);

const init = await evalJS('({title: document.title, stats: {m: document.querySelector("#stat-m").innerText, sub: document.querySelector("#stat-sub").innerText, f: document.querySelector("#stat-f").innerText, c: document.querySelector("#stat-c").innerText}, shown: document.querySelector("#shown").innerText, cards: document.querySelectorAll("#list .card").length, firstId: document.querySelector("#list .card").id, firstText: document.querySelector("#list .card").innerText.slice(0, 200)})');
assert('页面标题含题目模型卡层', init.title.includes('题目模型卡层'), init.title);
assert('默认渲染 34 张模型卡，首卡 MD-SX-01', init.cards === 34 && init.firstId === 'MD-SX-01' && init.shown === '34', init);
assert('统计卡显示 34 / 2 / 15 / 17', init.stats.m === '34' && init.stats.sub === '2' && init.stats.f === '15' && init.stats.c === '17', init.stats);
await screenshot('01-all.png');

await clickSubject('数学');
await waitFor('document.querySelectorAll("#list .card").length === 19', 5000, '数学 19 张');
const mathInfo = await evalJS('({n: document.querySelectorAll("#list .card").length, shown: document.querySelector("#shown").innerText, first: document.querySelector("#list .card").id, last: document.querySelectorAll("#list .card")[18].id, bad: Array.from(document.querySelectorAll("#list .card h2")).some((h) => !h.innerText.includes("数学"))})');
assert('筛选数学：19 张且 MD-SX-01..19 连续', mathInfo.n === 19 && mathInfo.shown === '19' && mathInfo.first === 'MD-SX-01' && mathInfo.last === 'MD-SX-19' && !mathInfo.bad, mathInfo);
await screenshot('02-math.png');

await clickSubject('物理');
await waitFor('document.querySelectorAll("#list .card").length === 15', 5000, '物理 15 张');
const physInfo = await evalJS('({n: document.querySelectorAll("#list .card").length, first: document.querySelector("#list .card").id, last: document.querySelectorAll("#list .card")[14].id, hasWL7: !!document.getElementById("MD-WL-07")})');
assert('筛选物理：15 张且含 MD-WL-07', physInfo.n === 15 && physInfo.first === 'MD-WL-01' && physInfo.last === 'MD-WL-15' && physInfo.hasWL7, physInfo);

await clickSubject('all');
await waitFor('document.querySelectorAll("#list .card").length === 34', 5000, '全部 34 张');
await setSearch('中位数');
await waitFor('document.querySelectorAll("#list .card").length === 1', 5000, '搜索中位数');
const s1 = await evalJS('({id: document.querySelector("#list .card").id, text: document.querySelector("#list .card").innerText})');
assert('搜索“中位数”命中 MD-SX-01', s1.id === 'MD-SX-01' && s1.text.includes('统计·中位数定义') && s1.text.includes('先想题目模型'), s1.id);
await screenshot('03-search-median.png');

await setSearch('');
await setFamily('FAM-SX-FUNC');
await waitFor('document.querySelectorAll("#list .card").length === 3', 5000, '函数与导数 3 张');
const famInfo = await evalJS('({n: document.querySelectorAll("#list .card").length, ids: Array.from(document.querySelectorAll("#list .card")).map((c) => c.id)})');
assert('模型族筛选函数与导数：3 张（MD-SX-04/06/19）', famInfo.n === 3 && famInfo.ids.join(',') === 'MD-SX-04,MD-SX-06,MD-SX-19', famInfo);

await setFamily('all');
await setSearch('电磁感应');
await waitFor('document.querySelectorAll("#list .card").length === 1', 5000, '搜索电磁感应');
const s2 = await evalJS('({id: document.querySelector("#list .card").id, text: document.querySelector("#list .card").innerText})');
assert('搜索“电磁感应”命中 MD-WL-07', s2.id === 'MD-WL-07' && s2.text.includes('电磁感应·动量定理') && s2.text.includes('动量定理'), s2.id);

await setSearch('');
const detail = await evalJS('(() => { const card = document.getElementById("MD-SX-01"); const d = card.querySelector("details"); const before = d.open; card.querySelector("summary").click(); return {before, after: d.open, hasSee: d.innerText.includes("看到什么"), hasSteps: d.innerText.includes("步骤"), hasPitfalls: d.innerText.includes("易错点"), hasSource: d.innerText.includes("来源")}; })()');
assert('卡片详情可展开且含看到/步骤/易错/来源', detail.before === false && detail.after === true && detail.hasSee && detail.hasSteps && detail.hasPitfalls && detail.hasSource, detail);

assert('页面零 pageerror', pageErrors.length === 0, pageErrors);
assert('控制台零 error', consoleErrors.length === 0, consoleErrors);
const remoteReqs = netRequests.filter((u) => /^https?:/i.test(u));
assert('运行态零远程请求（全离线 file://）', remoteReqs.length === 0, remoteReqs);

const evidence = {
  schema: 'p209/exam-model-card-layer/runtime-evidence/v1.0',
  checkedAt: new Date().toISOString(),
  html: { path: 'index.html', bytes: fs.statSync(HTML_FILE).size, sha256: htmlSha },
  data: { path: 'data/题目模型卡-v1.json', bytes: fs.statSync(DATA_FILE).size, sha256: sha256(fs.readFileSync(DATA_FILE)) },
  stats: data.stats,
  pageTitle: await evalJS('document.title'),
  netRequests: [...new Set(netRequests)],
  remoteReqCount: remoteReqs.length,
  pageErrors,
  consoleErrors,
  shots,
  assertions
};
fs.writeFileSync(path.join(EVIDENCE_DIR, 'runtime-evidence.json'), JSON.stringify(evidence, null, 2) + '\n', 'utf8');
const summary = { date: '2026-12-31', pass: assertions.length - failed, fail: failed, htmlSha256: htmlSha, results: assertions.map((a) => (a.ok ? 'PASS ' : 'FAIL ') + a.name + (a.detail ? ' :: ' + a.detail : '')) };
fs.writeFileSync(path.join(HERE, 'verify-html-report.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
console.log((failed === 0 ? 'MODEL_CARDS_HTML_VERIFY_PASS ' : 'MODEL_CARDS_HTML_VERIFY_FAIL ') + (assertions.length - failed) + '/' + assertions.length);
if (failed) for (const a of assertions.filter((x) => !x.ok)) console.error(' - ' + a.name + ' :: ' + a.detail.slice(0, 300));
cdp.close();
try { proc.kill(); } catch (e) {}
try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
process.exit(failed ? 1 : 0);
