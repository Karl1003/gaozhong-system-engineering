/* smoke-phy-wl-b5.mjs — 力学切片第五批（WL-16 验证动量守恒 / WL-17 用单摆测 g）真实 Edge 冒烟
 * 用法：node smoke-phy-wl-b5.mjs <zones/lab 目录> <输出目录>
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
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(fs.readFileSync(fp));
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9300 + Math.floor(Math.random() * 500);
const PROFILE = path.join(os.tmpdir(), 'edge-wl-b5-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,1600', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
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
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(PAGE) });
for (let i = 0; i < 60; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(600);

const report = { page: PAGE, checks: {}, steps: {}, afterReload: {}, errors: {} };
report.checks.kernelLoaded = await evaluate(`!!(window.LabKernel && window.LabKernelPanel && window.LabSlices && window.LabSlices.wlMomentumConservation && window.LabSlices.wlPendulumG && window.WlMechanicsB5)`);
report.checks.tabExists = await evaluate(`!!document.querySelector('.subtab[data-phy="wl-b5"]')`);
report.checks.panelsMountedBeforeClick = await evaluate(`document.querySelectorAll('#wl-momentum-host .lk-panel, #wl-pendulum-host .lk-panel').length`);
await evaluate(`document.querySelector('.subtab[data-phy="wl-b5"]').click(); 1`);
await sleep(400);
report.checks.tabActive = await evaluate(`document.querySelector('.subtab[data-phy="wl-b5"]').classList.contains('on')`);
report.checks.panelVisible = await evaluate(`document.getElementById('phy-wl-b5').style.display !== 'none'`);
report.checks.otherPanelsHidden = await evaluate(`document.getElementById('phy-wl-b4').style.display === 'none' && document.getElementById('phy-wl-kinematics').style.display === 'none' && document.getElementById('phy-exam').style.display === 'none'`);
report.checks.panelsMounted = await evaluate(`document.querySelectorAll('#wl-momentum-host .lk-panel, #wl-pendulum-host .lk-panel').length`);

report.steps.momentum = await evaluate(`(function(){
  var W = window.WlMechanicsB5, k = W.kernel('momentum');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'momentum/set-m1', payload:{ m1:0.30 } }); });
  act(function(){ return k.predict({ metricId:'momentum.before', value:0.18, rationale:'p前=m1v1=0.30×0.60' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.predict({ metricId:'momentum.after', value:0.18, rationale:'p后=p前=0.18' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'m1=0.30 kg、m2=0.20 kg、v1=0.60 m/s 粘合碰撞：p前=p后=0.180 kg·m/s，总动量守恒。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-momentum-host .lk-table tbody tr').length };
})()`);

report.steps.pendulum = await evaluate(`(function(){
  var W = window.WlMechanicsB5, k = W.kernel('pendulum');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'pendulum/set-length', payload:{ L:0.80 } }); });
  act(function(){ return k.dispatch({ type:'pendulum/set-count', payload:{ n:30 } }); });
  act(function(){ return k.predict({ metricId:'pendulum.T', value:1.795, rationale:'T=2π√(0.8/9.8)' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.predict({ metricId:'pendulum.g', value:9.8, rationale:'g=4π²L/T²=9.8' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'L=0.80 m、n=30 时 T=1.795 s，g=4π²L/T²=9.80 m/s²，测得重力加速度。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-pendulum-host .lk-table tbody tr').length };
})()`);

report.checks.savedKeys = await evaluate(`Object.keys(localStorage).filter(function(k){ return k.indexOf('wb-lab-slice-wl-') === 0; }).sort()`);
const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'wl-mechanics-b5.png'), Buffer.from(shot.data, 'base64'));
await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(PAGE) });
for (let i = 0; i < 60; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(600);
await evaluate(`document.querySelector('.subtab[data-phy="wl-b5"]').click(); 1`);
await sleep(300);
report.afterReload = await evaluate(`(function(){
  var W = window.WlMechanicsB5, m = W.kernel('momentum').session(), p = W.kernel('pendulum').session();
  return { momObs: m.observations.length, momClosure: m.closure && m.closure.verdict.code, momM1: m.state.m1,
    pendObs: p.observations.length, pendClosure: p.closure && p.closure.verdict.code, pendL: p.state.L,
    momRows: document.querySelectorAll('#wl-momentum-host .lk-table tbody tr').length,
    pendRows: document.querySelectorAll('#wl-pendulum-host .lk-table tbody tr').length };
})()`);
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
fs.writeFileSync(path.join(OUT, 'edge-smoke-wl-b5.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);