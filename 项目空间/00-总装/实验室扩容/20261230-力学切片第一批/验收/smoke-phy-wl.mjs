/* smoke-phy-wl.mjs — 力学切片第一批真实 Edge 冒烟：物理演示.html 新 tab「纸带·匀变速（切片）」挂载 + 两个切片走完闭环 + 刷新恢复 + 0 控制台错误
 * 用法：node smoke-phy-wl.mjs <zones/lab 目录> <输出目录>
 * 依赖：Node ≥ 22（内置 WebSocket）、本机 msedge.exe；只连 127.0.0.1 回环静态服务。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PAGE = '物理演示.html';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const fp = path.join(LAB, decodeURIComponent(u.pathname.replace(/^\/+/, '')));
    if (!fp.startsWith(LAB)) { res.writeHead(403); res.end(); return; }
    const data = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;

const PORT = 9300 + Math.floor(Math.random() * 500);
const PROFILE = path.join(os.tmpdir(), 'edge-wl-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,1600', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) {
  await sleep(250);
  try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* not up */ }
}
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const events = { exceptions: [], consoleErrors: [], logErrors: [] };
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') events.exceptions.push(m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.consoleErrors.push(m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') events.logErrors.push((m.params.entry.url || '') + ' ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(PAGE) });
for (let i = 0; i < 60; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(600);

const report = { page: PAGE, checks: {}, steps: {} };
report.checks.kernelLoaded = await evaluate(`typeof window.LabKernel === 'object' && typeof window.LabKernelPanel === 'object' && !!(window.LabSlices && window.LabSlices.wlTapeSpeed && window.LabSlices.wlCartAcceleration && window.LabSlices.wlFreeFall) && typeof window.WlKinematicsSlice === 'object'`);
report.checks.tabExists = await evaluate(`!!document.querySelector('.subtab[data-phy="wl-kinematics"]')`);
report.checks.panelsMountedBeforeClick = await evaluate(`document.querySelectorAll('#wl-tape-host .lk-panel, #wl-cart-host .lk-panel, #wl-fall-host .lk-panel').length`);

await evaluate(`document.querySelector('.subtab[data-phy="wl-kinematics"]').click(); 1`);
await sleep(400);
report.checks.tabActive = await evaluate(`document.querySelector('.subtab[data-phy="wl-kinematics"]').classList.contains('on')`);
report.checks.panelVisible = await evaluate(`document.getElementById('phy-wl-kinematics').style.display !== 'none'`);
report.checks.otherPanelsHidden = await evaluate(`document.getElementById('phy-incline').style.display === 'none' && document.getElementById('phy-exam').style.display === 'none'`);
report.checks.panelsMounted = await evaluate(`document.querySelectorAll('#wl-tape-host .lk-panel, #wl-cart-host .lk-panel, #wl-fall-host .lk-panel').length`);

/* WL-01 闭环（经面板同款控件注入内核动作 + 刷新面板） */
report.steps.tape = await evaluate(`(function(){
  var W = window.WlKinematicsSlice, k = W.kernel('tape');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'tape/pull' }); });
  act(function(){ return k.dispatch({ type:'tape/set-segment', payload:{ from:2, to:6, point:4 } }); });
  act(function(){ return k.predict({ metricId:'tape.avgSpeed', value:0.14, rationale:'v=Δx/Δt' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.predict({ metricId:'tape.instSpeed', value:0.14, rationale:'中点瞬时速度' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'点 4 是段 2→6 的中间时刻，平均速度 0.140 与点 4 瞬时速度 0.140 相等。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-tape-host .lk-table tbody tr').length, closureText: document.querySelector('#wl-tape-host [data-lk="closure"]').textContent };
})()`);

/* WL-02 闭环 */
report.steps.cart = await evaluate(`(function(){
  var W = window.WlKinematicsSlice, k = W.kernel('cart');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'tape/pull' }); });
  act(function(){ return k.predict({ metricId:'cart.v1', value:0.15, rationale:'v1=(x10−x0)/(2×0.10)' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.predict({ metricId:'cart.accel', value:0.50, rationale:'Δv/Δt₀' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.dispatch({ type:'tape/set-count-interval', payload:{ n:2 } }); });
  act(function(){ return k.predict({ metricId:'cart.v1', value:0.12, rationale:'n=2 → T₀=0.04 s' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'n=5 与 n=2 两种计数间隔下 Δv/Δt₀ 都为 0.50 m/s²，v-t 图线为直线。', observationIds:['o1','o2','o3'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-cart-host .lk-table tbody tr').length };
})()`);

/* WL-03 闭环 */
report.steps.fall = await evaluate(`(function(){
  var W = window.WlKinematicsSlice, k = W.kernel('fall');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'fall/drop' }); });
  act(function(){ return k.predict({ metricId:'fall.g', value:9.8, rationale:'Δs=gT²' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.predict({ metricId:'fall.vk', value:1.256, rationale:'v₆=(x₇−x₅)/(2T)' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'连续相等时间内位移差 3.92 mm = gT²，T=0.02 s → g=9.80 m/s²。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-fall-host .lk-table tbody tr').length };
})()`);

report.checks.savedKeys = await evaluate(`Object.keys(localStorage).filter(function(k){ return k.indexOf('wb-lab-slice-wl-') === 0; }).sort()`);
const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'wl-kinematics.png'), Buffer.from(shot.data, 'base64'));

/* 刷新恢复 */
await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(PAGE) });
for (let i = 0; i < 60; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(600);
await evaluate(`document.querySelector('.subtab[data-phy="wl-kinematics"]').click(); 1`);
await sleep(300);
report.afterReload = await evaluate(`(function(){
  var W = window.WlKinematicsSlice;
  var t = W.kernel('tape').session(), c = W.kernel('cart').session(), f = W.kernel('fall').session();
  return { tapeObs: t.observations.length, tapeClosure: t.closure && t.closure.verdict.code, tapeCompleted: !!t.completedAt,
    cartObs: c.observations.length, cartClosure: c.closure && c.closure.verdict.code, cartStep: c.state.step,
    fallObs: f.observations.length, fallClosure: f.closure && f.closure.verdict.code,
    tapeRows: document.querySelectorAll('#wl-tape-host .lk-table tbody tr').length, cartRows: document.querySelectorAll('#wl-cart-host .lk-table tbody tr').length, fallRows: document.querySelectorAll('#wl-fall-host .lk-table tbody tr').length };
})()`);
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
fs.writeFileSync(path.join(OUT, 'edge-smoke-wl.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);