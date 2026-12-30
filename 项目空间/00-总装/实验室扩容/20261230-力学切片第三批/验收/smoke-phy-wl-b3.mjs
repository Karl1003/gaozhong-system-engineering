/* smoke-phy-wl-b3.mjs — 力学切片第三批（WL-06 力的合成 / WL-07 牛顿第二定律 / WL-08 超重失重）真实 Edge 冒烟
 * 用法：node smoke-phy-wl-b3.mjs <zones/lab 目录> <输出目录>
 * 检查：物理演示.html 新 tab wl-b3 挂载、3 个面板、三切片闭环 verdict、刷新恢复、0 控制台错误。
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
const PROFILE = path.join(os.tmpdir(), 'edge-wl-b3-' + Date.now());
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

const report = { page: PAGE, checks: {}, steps: {}, afterReload: {}, errors: {} };
report.checks.kernelLoaded = await evaluate(`!!(window.LabKernel && window.LabKernelPanel && window.LabSlices && window.LabSlices.wlForceComposition && window.LabSlices.wlNewtonSecond && window.LabSlices.wlOverweight && window.WlMechanicsB3)`);
report.checks.tabExists = await evaluate(`!!document.querySelector('.subtab[data-phy="wl-b3"]')`);
report.checks.panelsMountedBeforeClick = await evaluate(`document.querySelectorAll('#wl-force-host .lk-panel, #wl-newton-host .lk-panel, #wl-overweight-host .lk-panel').length`);

await evaluate(`document.querySelector('.subtab[data-phy="wl-b3"]').click(); 1`);
await sleep(400);
report.checks.tabActive = await evaluate(`document.querySelector('.subtab[data-phy="wl-b3"]').classList.contains('on')`);
report.checks.panelVisible = await evaluate(`document.getElementById('phy-wl-b3').style.display !== 'none'`);
report.checks.otherPanelsHidden = await evaluate(`document.getElementById('phy-wl-kinematics').style.display === 'none' && document.getElementById('phy-wl-b2').style.display === 'none' && document.getElementById('phy-exam').style.display === 'none'`);
report.checks.panelsMounted = await evaluate(`document.querySelectorAll('#wl-force-host .lk-panel, #wl-newton-host .lk-panel, #wl-overweight-host .lk-panel').length`);

report.steps.force = await evaluate(`(function(){
  var W = window.WlMechanicsB3, k = W.kernel('force');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'force/set-theta', payload:{ theta:90 } }); });
  act(function(){ return k.predict({ metricId:'force.resultant', value:5.0, rationale:'勾股 3-4-5' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.predict({ metricId:'force.alpha', value:53.1, rationale:'tanα=4/3' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'两力垂直时用勾股定理得 5.00 N，比代数和 7.0 N 小：合力不是分力直接相加。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-force-host .lk-table tbody tr').length };
})()`);

report.steps.newton = await evaluate(`(function(){
  var W = window.WlMechanicsB3, k = W.kernel('newton');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'newton/set-force', payload:{ F:0.8 } }); });
  act(function(){ return k.predict({ metricId:'newton.accel', value:0.8, rationale:'a=F/m=0.8/1.0' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.dispatch({ type:'newton/set-mass', payload:{ m:0.5 } }); });
  act(function(){ return k.predict({ metricId:'newton.accel', value:1.6, rationale:'F 不变 m 减半 a 加倍' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'拉力 0.8 N 不变，质量 1.0→0.5 kg，加速度 0.80→1.60 m/s²：F 一定时 a 与 m 成反比。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-newton-host .lk-table tbody tr').length };
})()`);

report.steps.over = await evaluate(`(function(){
  var W = window.WlMechanicsB3, k = W.kernel('over');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'elevator/set-mode', payload:{ mode:'up-accel' } }); });
  act(function(){ return k.predict({ metricId:'elevator.apparentWeight', value:590, rationale:'N=m(g+a)=50×11.8' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.dispatch({ type:'elevator/set-mode', payload:{ mode:'down-accel' } }); });
  act(function(){ return k.predict({ metricId:'elevator.apparentWeight', value:390, rationale:'N=m(g−a)=50×7.8' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'向上加速 N=590 N 大于实重 490 N 是超重，向下加速 N=390 N 小于实重是失重：取决于加速度方向。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-overweight-host .lk-table tbody tr').length };
})()`);

report.checks.savedKeys = await evaluate(`Object.keys(localStorage).filter(function(k){ return k.indexOf('wb-lab-slice-wl-') === 0; }).sort()`);
const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'wl-mechanics-b3.png'), Buffer.from(shot.data, 'base64'));

await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(PAGE) });
for (let i = 0; i < 60; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(600);
await evaluate(`document.querySelector('.subtab[data-phy="wl-b3"]').click(); 1`);
await sleep(300);
report.afterReload = await evaluate(`(function(){
  var W = window.WlMechanicsB3;
  var f = W.kernel('force').session(), n = W.kernel('newton').session(), o = W.kernel('over').session();
  return { forceObs: f.observations.length, forceClosure: f.closure && f.closure.verdict.code, forceTheta: f.state.theta,
    newtonObs: n.observations.length, newtonClosure: n.closure && n.closure.verdict.code, newtonM: n.state.m,
    overObs: o.observations.length, overClosure: o.closure && o.closure.verdict.code, overMode: o.state.mode,
    forceRows: document.querySelectorAll('#wl-force-host .lk-table tbody tr').length,
    newtonRows: document.querySelectorAll('#wl-newton-host .lk-table tbody tr').length,
    overRows: document.querySelectorAll('#wl-overweight-host .lk-table tbody tr').length };
})()`);
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
fs.writeFileSync(path.join(OUT, 'edge-smoke-wl-b3.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);