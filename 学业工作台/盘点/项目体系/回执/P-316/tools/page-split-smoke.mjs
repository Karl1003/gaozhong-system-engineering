/* page-split-smoke.mjs — P-316 第十轮真实 Edge 冒烟：全真实验室纯 3D / 演示实验室 2.5D 分页
 * 用法：node page-split-smoke.mjs <输出目录>
 * 覆盖：全真页自动进入真 3D、无 2.5D 内核与 DOM、数据互通条与终端入口；演示页 2.5D 台面与第一人称、无 3D 内核；2.5D→全真 3D 跳转。
 * 输出：pure3d-open.png / pure3d-landing.png / demo25-firstperson.png / page-split-smoke.json
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/page-split'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const fp = path.join(ROOT, decodeURIComponent(u.pathname.replace(/^\/+/, '')));
    if (!fp.startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end(); return; }
    const body = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 10310 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-pagesplit-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 180000);
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console: ' + m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('log: ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 120) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }

const PURE = BASE + '/学业工作台/应用/zones/lab/全真实验室.html';
const DEMO = BASE + '/学业工作台/应用/zones/lab/演示实验室.html';

/* 1. 全真实验室：纯 3D，自动进入第一人称 */
await send('Page.navigate', { url: PURE });
const pureReady = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open) && !!document.querySelector("#f3dOverlay.open")');
await sleep(900);
await shot('pure3d-open');
const pureState = await evaluate(`(function(){
  var s = FullLabFP3D.state();
  var bar = document.querySelector('[data-ldb="fulllab-bar"]');
  var host = document.querySelector('[data-ldb="host-fulllab"]');
  return {
    title: document.title,
    open: s.open, subject: s.subject, stations: s.stations,
    hasFullLab: !!window.FullLab, hasFP25: !!window.FullLabFP, has3D: !!window.FullLabFP3D,
    hasFpOverlay: !!document.getElementById('fpOverlay'),
    has3DOverlay: !!document.querySelector('#f3dOverlay.open'),
    hasOldGrid: !!document.querySelector('.fl-grid'),
    pageTextWithout3D: document.querySelector('main') ? document.querySelector('main').innerText.replace(/\\s+/g, ' ').trim() : '',
    bodyHas25D: document.body.innerText.indexOf('2.5D') >= 0,
    hasLanding: !!document.querySelector('.fl3d-landing'),
    buttonBeforeTerminal: document.querySelector('#fl3dOpen') && document.querySelector('#flTerminalOpen') ? (document.querySelector('#fl3dOpen').compareDocumentPosition(document.querySelector('#flTerminalOpen')) & Node.DOCUMENT_POSITION_FOLLOWING) > 0 : false,
    hostMounted: !!(host && host.children.length > 0),
    barMounted: !!bar,
    barText: bar ? bar.innerText.replace(/\\s+/g, ' ').trim().slice(0, 160) : '',
    navDemoLink: !!document.querySelector('.tabs a[href="演示实验室.html"]')
  };
})()`);
report.states.pure = pureState;
check('全真实验室自动进入真 3D 第一人称', pureReady && pureState.open && pureState.subject === 'chem' && pureState.has3DOverlay && pureState.stations === 6, JSON.stringify({ open: pureState.open, subject: pureState.subject, stations: pureState.stations }));
check('全真页不加载 2.5D 内核 / 无 2.5D DOM / 页面正文无 2.5D', pureState.has3D && !pureState.hasFullLab && !pureState.hasFP25 && !pureState.hasFpOverlay && !pureState.hasOldGrid && !pureState.bodyHas25D, JSON.stringify({ hasFullLab: pureState.hasFullLab, hasFP25: pureState.hasFP25, hasFpOverlay: pureState.hasFpOverlay, hasOldGrid: pureState.hasOldGrid, bodyHas25D: pureState.bodyHas25D }));
check('全真页有落地卡片、3D 入口在终端之前、导航可去演示实验室', pureState.hasLanding && pureState.buttonBeforeTerminal && pureState.navDemoLink, JSON.stringify({ hasLanding: pureState.hasLanding, buttonBeforeTerminal: pureState.buttonBeforeTerminal, navDemoLink: pureState.navDemoLink }));
check('全真页数据互通桥自动挂载在落地卡片内', pureState.hostMounted && pureState.barMounted && /数据互通/.test(pureState.barText), pureState.barText);
await evaluate(`(function(){ FullLabFP3D.close(); return true; })()`);
await sleep(500);
await shot('pure3d-landing');
const landing = await evaluate(`(function(){ var h=document.querySelector('.fl3d-landing h1'); return { h1:h?h.textContent.trim():'', scrollW:document.documentElement.scrollWidth, clientW:document.documentElement.clientWidth }; })()`);
check('退出 3D 回到纯 3D 落地卡片、无横向溢出', /全真实验室/.test(landing.h1) && landing.scrollW <= landing.clientW + 1, JSON.stringify(landing));

/* 2. 演示实验室：2.5D 台面与 2.5D 第一人称，不加载 3D 内核 */
await send('Page.navigate', { url: DEMO });
const demoReady = await waitFor('document.readyState === "complete" && !!(window.FullLab && window.FullLabFP && window.FullLabData && !window.FullLabFP3D)');
await sleep(900);
const demoState = await evaluate(`(function(){
  var s = FullLab.state();
  return { title: document.title, subject: s.subject, subjectTitle: (document.getElementById('flTitle')||{}).textContent || '', hasFullLab: !!window.FullLab, hasFP25: !!window.FullLabFP, has3D: !!window.FullLabFP3D, hasOldGrid: !!document.querySelector('.fl-grid'), hasFpBtn: !!document.getElementById('flFpOpen'), bodyHas25D: document.body.innerText.indexOf('2.5D') >= 0, navDemoOn: !!document.querySelector('.tabs a[href="演示实验室.html"].on') };
})()`);
report.states.demo = demoState;
check('演示实验室加载 2.5D 自由台面与第一人称、无 3D 内核', demoReady && demoState.hasFullLab && demoState.hasFP25 && !demoState.has3D && demoState.hasOldGrid && demoState.hasFpBtn && demoState.bodyHas25D && /演示实验室/.test(demoState.subjectTitle), JSON.stringify(demoState));
await evaluate(`document.getElementById('flFpOpen').click(); true`);
const fpOpen = await waitFor('window.FullLabFP && FullLabFP.state().open === true && !!document.querySelector("#fpOverlay.open")');
await sleep(500);
await shot('demo25-firstperson');
const fpState = await evaluate(`(function(){ var s=FullLabFP.state(); var b=document.querySelector('#fpOverlay .fp-brand b'); return { open:s.open, subject:s.subject, brand:b?b.textContent.trim():'' }; })()`);
check('演示实验室 2.5D 第一人称可打开且标识明确', fpOpen && fpState.open && /演示实验室 · 2.5D 第一人称/.test(fpState.brand), JSON.stringify(fpState));

/* 3. 演示实验室 2.5D → 全真实验室 3D 跳转 */
await evaluate(`document.getElementById('fp3D').click(); true`);
const jumped = await waitFor('location.href.indexOf("%E5%85%A8%E7%9C%9F%E5%AE%9E%E9%AA%8C%E5%AE%A4.html") >= 0 && !!(window.FullLabFP3D && FullLabFP3D.state().open)', 150);
await sleep(700);
const afterJump = await evaluate(`(function(){ var s=FullLabFP3D.state(); return { href: decodeURIComponent(location.href), open:s.open, subject:s.subject, hasFpOverlay:!!document.getElementById('fpOverlay') }; })()`);
report.states.jump = afterJump;
check('2.5D 第一人称「去全真 3D」跳到全真实验室并自动进入 3D', jumped && afterJump.open && afterJump.subject === 'chem' && !afterJump.hasFpOverlay, JSON.stringify(afterJump));

report.errors = errors.slice(); report.jsErrorCount = errors.length;
check('全程零 JS 错误 / 零未捕获异常', errors.length === 0, JSON.stringify(errors));
report.fail = fail; report.pass = fail.length === 0;
fs.writeFileSync(path.join(OUT, 'page-split-smoke.json'), JSON.stringify(report, null, 2));
console.log((report.pass ? 'PASS' : 'FAIL') + ' ' + (Object.keys(report.checks).length - fail.length) + '/' + Object.keys(report.checks).length + ' · jsError ' + errors.length + (fail.length ? '\nFAILED: ' + fail.join(' | ') : ''));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
process.exit(report.pass ? 0 : 1);
