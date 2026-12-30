/* smoke-phy-wl-b2.mjs — 力学切片第二批真实 Edge 冒烟：物理演示.html 新 tab「弹簧 · 摩擦力（切片）」挂载 + 两个切片走完闭环 + 刷新恢复 + 0 控制台错误
 * 用法：node smoke-phy-wl-b2.mjs <zones/lab 目录> <输出目录>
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
const PROFILE = path.join(os.tmpdir(), 'edge-wl-b2-' + Date.now());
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
report.checks.kernelLoaded = await evaluate(`typeof window.LabKernel === 'object' && typeof window.LabKernelPanel === 'object' && !!(window.LabSlices && window.LabSlices.wlSpringHooke && window.LabSlices.wlFriction) && typeof window.WlMechanicsB2 === 'object'`);
report.checks.tabExists = await evaluate(`!!document.querySelector('.subtab[data-phy="wl-b2"]')`);
report.checks.panelsMountedBeforeClick = await evaluate(`document.querySelectorAll('#wl-spring-host .lk-panel, #wl-friction-host .lk-panel').length`);

await evaluate(`document.querySelector('.subtab[data-phy="wl-b2"]').click(); 1`);
await sleep(400);
report.checks.tabActive = await evaluate(`document.querySelector('.subtab[data-phy="wl-b2"]').classList.contains('on')`);
report.checks.panelVisible = await evaluate(`document.getElementById('phy-wl-b2').style.display !== 'none'`);
report.checks.otherPanelsHidden = await evaluate(`document.getElementById('phy-incline').style.display === 'none' && document.getElementById('phy-exam').style.display === 'none' && document.getElementById('phy-wl-kinematics').style.display === 'none'`);
report.checks.panelsMounted = await evaluate(`document.querySelectorAll('#wl-spring-host .lk-panel, #wl-friction-host .lk-panel').length`);

/* WL-04 闭环（经面板同款控件注入内核动作 + 刷新面板） */
report.steps.spring = await evaluate(`(function(){
  var W = window.WlMechanicsB2, k = W.kernel('spring');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'spring/setup' }); });
  act(function(){ return k.dispatch({ type:'spring/set-weight', payload:{ n:2 } }); });
  act(function(){ return k.predict({ metricId:'spring.force', value:1.0, rationale:'F=n·m₀·g=2×0.5' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.predict({ metricId:'spring.extension', value:0.03, rationale:'n=3 时 x=F/k=1.5/50' }); });
  act(function(){ return k.dispatch({ type:'spring/set-weight', payload:{ n:3 } }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'弹性限度内 n=2、3 两组数据的 F/x 都是 50 N/m，F 与 x 成正比，符合胡克定律 F=kx。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-spring-host .lk-table tbody tr').length, closureText: document.querySelector('#wl-spring-host [data-lk="closure"]').textContent };
})()`);

/* WL-05 闭环 */
report.steps.friction = await evaluate(`(function(){
  var W = window.WlMechanicsB2, k = W.kernel('friction');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'friction/place' }); });
  act(function(){ return k.predict({ metricId:'friction.f', value:0.40, rationale:'f=μN=0.40×1.0' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.predict({ metricId:'friction.f', value:0.50, rationale:'玻璃 μ=0.25、N=2.0 N → f=0.50 N' }); });
  act(function(){ return k.dispatch({ type:'friction/set-surface', payload:{ surface:'glass' } }); });
  act(function(){ return k.dispatch({ type:'friction/set-normal', payload:{ n:4 } }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'木板 μ=0.40、n=2 时 f=0.40 N；玻璃 μ=0.25、n=4 时 N=2.0 N、f=0.50 N，都满足 f=μN。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-friction-host .lk-table tbody tr').length, closureText: document.querySelector('#wl-friction-host [data-lk="closure"]').textContent };
})()`);

report.checks.savedKeys = await evaluate(`Object.keys(localStorage).filter(function(k){ return k === 'wb-lab-slice-wl-spring-hooke-v1' || k === 'wb-lab-slice-wl-friction-v1'; }).sort()`);
const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'wl-mechanics-b2.png'), Buffer.from(shot.data, 'base64'));

/* 刷新恢复 */
await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(PAGE) });
for (let i = 0; i < 60; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(600);
await evaluate(`document.querySelector('.subtab[data-phy="wl-b2"]').click(); 1`);
await sleep(300);
report.afterReload = await evaluate(`(function(){
  var W = window.WlMechanicsB2;
  var s = W.kernel('spring').session(), f = W.kernel('friction').session();
  return { springObs: s.observations.length, springClosure: s.closure && s.closure.verdict.code, springCompleted: !!s.completedAt, springN: s.state.n,
    frictionObs: f.observations.length, frictionClosure: f.closure && f.closure.verdict.code, frictionCompleted: !!f.completedAt, frictionSurface: f.state.surface, frictionN: f.state.n,
    springRows: document.querySelectorAll('#wl-spring-host .lk-table tbody tr').length, frictionRows: document.querySelectorAll('#wl-friction-host .lk-table tbody tr').length };
})()`);
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
fs.writeFileSync(path.join(OUT, 'edge-smoke-wl-b2.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);