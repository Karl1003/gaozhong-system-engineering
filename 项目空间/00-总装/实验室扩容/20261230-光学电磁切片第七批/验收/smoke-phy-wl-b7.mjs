/* smoke-phy-wl-b7.mjs — 光学与电磁切片第七批（WL-18 玻璃折射率 / WL-19 双缝干涉测波长 / WL-20 电磁感应 / WL-21 变压器）真实 Edge 冒烟
 * 用法：node smoke-phy-wl-b7.mjs <zones/lab 目录> <输出目录>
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
const PROFILE = path.join(os.tmpdir(), 'edge-wl-b7-' + Date.now());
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

const HOSTS = '#wl-refraction-host .lk-panel, #wl-doubleslit-host .lk-panel, #wl-induction-host .lk-panel, #wl-transformer-host .lk-panel';
const report = { page: PAGE, checks: {}, steps: {}, afterReload: {}, errors: {} };
report.checks.kernelLoaded = await evaluate(`!!(window.LabKernel && window.LabKernelPanel && window.LabSlices && window.LabSlices.wlOpticsRefraction && window.LabSlices.wlOpticsDoubleSlit && window.LabSlices.wlElectromagInduction && window.LabSlices.wlElectromagTransformer && window.WlOpticsB7)`);
report.checks.tabExists = await evaluate(`!!document.querySelector('.subtab[data-phy="wl-b7"]')`);
report.checks.panelsMountedBeforeClick = await evaluate(`document.querySelectorAll('${HOSTS}').length`);
await evaluate(`document.querySelector('.subtab[data-phy="wl-b7"]').click(); 1`);
await sleep(400);
report.checks.tabActive = await evaluate(`document.querySelector('.subtab[data-phy="wl-b7"]').classList.contains('on')`);
report.checks.panelVisible = await evaluate(`document.getElementById('phy-wl-b7').style.display !== 'none'`);
report.checks.otherPanelsHidden = await evaluate(`document.getElementById('phy-wl-b6').style.display === 'none' && document.getElementById('phy-wl-b5').style.display === 'none' && document.getElementById('phy-wl-b4').style.display === 'none' && document.getElementById('phy-exam').style.display === 'none'`);
report.checks.panelsMounted = await evaluate(`document.querySelectorAll('${HOSTS}').length`);

report.steps.refraction = await evaluate(`(function(){
  var W = window.WlOpticsB7, k = W.kernel('refraction');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'optic/set-angle', payload:{ i:30 } }); });
  act(function(){ return k.predict({ metricId:'optic.r', value:19.20, rationale:'n=sin i/sin r=1.52，i=30° → r=19.20°' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.dispatch({ type:'optic/set-angle', payload:{ i:60 } }); });
  act(function(){ return k.predict({ metricId:'optic.n', value:1.52, rationale:'sin60°/sin34.73°=1.52，同种玻璃 n 不随入射角变' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'同种 crown 玻璃，i=30° 得 r=19.20°，i=60° 得 r=34.73°，两次 n=sin i/sin r 均为 1.52，折射率与入射角无关。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-refraction-host .lk-table tbody tr').length };
})()`);

report.steps.doubleslit = await evaluate(`(function(){
  var W = window.WlOpticsB7, k = W.kernel('doubleslit');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'fringe/set-wavelength', payload:{ lam:550 } }); });
  act(function(){ return k.predict({ metricId:'fringe.dy', value:2.20, rationale:'Δy=λL/d=550e-9×0.80/0.20e-3=2.20 mm' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.dispatch({ type:'fringe/set-wavelength', payload:{ lam:650 } }); });
  act(function(){ return k.predict({ metricId:'fringe.dy', value:2.60, rationale:'d、L 不变，λ 从 550 到 650 nm，Δy 变为 650/550 倍 = 2.60 mm' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'d=0.20 mm、L=0.80 m 不变，绿光 550 nm 时 Δy=2.20 mm，红光 650 nm 时 Δy=2.60 mm，条纹间距与波长成正比。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-doubleslit-host .lk-table tbody tr').length };
})()`);

report.steps.induction = await evaluate(`(function(){
  var W = window.WlOpticsB7, k = W.kernel('induction');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'ind/set-pole', payload:{ pole:'N' } }); });
  act(function(){ return k.predict({ metricId:'ind.dir', value:1, rationale:'N 极插入，向下磁通增大，线圈感应磁场向上 → 逆时针（+1）' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.predict({ metricId:'ind.emf', value:160, rationale:'E=NΔΦ/Δt=200×8e-5/0.10=0.16 V=160 mV' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'条形磁铁 N 极快速插入（v=0.50 m/s，Δt=0.10 s），ΔΦ=8×10⁻⁵ Wb，E=160 mV，I=8 mA，电流逆时针（指针偏左，A 端流出）。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-induction-host .lk-table tbody tr').length };
})()`);

report.steps.transformer = await evaluate(`(function(){
  var W = window.WlOpticsB7, k = W.kernel('transformer');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'trans/set-n2', payload:{ n2:100 } }); });
  act(function(){ return k.predict({ metricId:'trans.U2', value:6, rationale:'U2=U1·n2/n1=12×100/200=6 V' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.dispatch({ type:'trans/set-n2', payload:{ n2:200 } }); });
  act(function(){ return k.predict({ metricId:'trans.U2', value:12, rationale:'n1、U1 不变，n2 加倍，U2 也加倍为 12 V' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'n1=200、U1=12 V、R=20 Ω 不变，n2 从 100 增到 200 时 U2 从 6 V 增到 12 V，U2∝n2，U1/U2=n1/n2。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-transformer-host .lk-table tbody tr').length };
})()`);

report.checks.savedKeys = await evaluate(`Object.keys(localStorage).filter(function(k){ return k.indexOf('wb-lab-slice-wl-') === 0; }).sort()`);
const metrics = await send('Page.getLayoutMetrics');
const cs = metrics.cssContentSize || metrics.contentSize;
const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: Math.min(1280, Math.ceil(cs.width)), height: Math.ceil(cs.height), scale: 1 } });
fs.writeFileSync(path.join(OUT, 'wl-optics-b7.png'), Buffer.from(shot.data, 'base64'));
await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(PAGE) });
for (let i = 0; i < 60; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(600);
await evaluate(`document.querySelector('.subtab[data-phy="wl-b7"]').click(); 1`);
await sleep(300);
report.afterReload = await evaluate(`(function(){
  var W = window.WlOpticsB7;
  var a = W.kernel('refraction').session(), b = W.kernel('doubleslit').session(), c = W.kernel('induction').session(), d = W.kernel('transformer').session();
  return { refObs: a.observations.length, refClosure: a.closure && a.closure.verdict.code, refI: a.state.i,
    dblObs: b.observations.length, dblClosure: b.closure && b.closure.verdict.code, dblLam: b.state.lam,
    indObs: c.observations.length, indClosure: c.closure && c.closure.verdict.code, indPole: c.state.pole, indMotion: c.state.motion,
    trfObs: d.observations.length, trfClosure: d.closure && d.closure.verdict.code, trfN2: d.state.n2,
    refRows: document.querySelectorAll('#wl-refraction-host .lk-table tbody tr').length,
    dblRows: document.querySelectorAll('#wl-doubleslit-host .lk-table tbody tr').length,
    indRows: document.querySelectorAll('#wl-induction-host .lk-table tbody tr').length,
    trfRows: document.querySelectorAll('#wl-transformer-host .lk-table tbody tr').length };
})()`);
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
fs.writeFileSync(path.join(OUT, 'edge-smoke-wl-b7.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);
