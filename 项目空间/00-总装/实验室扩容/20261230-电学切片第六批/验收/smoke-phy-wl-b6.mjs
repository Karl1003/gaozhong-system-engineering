/* smoke-phy-wl-b6.mjs — 电学切片第六批（WL-12 电容器 / WL-13 电阻率 / WL-14 多用电表 / WL-15 电动势与内阻）真实 Edge 冒烟
 * 用法：node smoke-phy-wl-b6.mjs <zones/lab 目录> <输出目录>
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
const PROFILE = path.join(os.tmpdir(), 'edge-wl-b6-' + Date.now());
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
report.checks.kernelLoaded = await evaluate(`!!(window.LabKernel && window.LabKernelPanel && window.LabSlices && window.LabSlices.wlCapacitor && window.LabSlices.wlResistivity && window.LabSlices.wlMultimeter && window.LabSlices.wlEmfInternal && window.WlElectroB6)`);
report.checks.tabExists = await evaluate(`!!document.querySelector('.subtab[data-phy="wl-b6"]')`);
report.checks.panelsMountedBeforeClick = await evaluate(`document.querySelectorAll('#wl-capacitor-host .lk-panel, #wl-resistivity-host .lk-panel, #wl-multimeter-host .lk-panel, #wl-emf-host .lk-panel').length`);
await evaluate(`document.querySelector('.subtab[data-phy="wl-b6"]').click(); 1`);
await sleep(400);
report.checks.tabActive = await evaluate(`document.querySelector('.subtab[data-phy="wl-b6"]').classList.contains('on')`);
report.checks.panelVisible = await evaluate(`document.getElementById('phy-wl-b6').style.display !== 'none'`);
report.checks.otherPanelsHidden = await evaluate(`document.getElementById('phy-wl-b5').style.display === 'none' && document.getElementById('phy-wl-b4').style.display === 'none' && document.getElementById('phy-wl-b3').style.display === 'none' && document.getElementById('phy-exam').style.display === 'none'`);
report.checks.panelsMounted = await evaluate(`document.querySelectorAll('#wl-capacitor-host .lk-panel, #wl-resistivity-host .lk-panel, #wl-multimeter-host .lk-panel, #wl-emf-host .lk-panel').length`);

report.steps.capacitor = await evaluate(`(function(){
  var W = window.WlElectroB6, k = W.kernel('capacitor');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'cap/set-area', payload:{ S:0.01 } }); });
  act(function(){ return k.predict({ metricId:'cap.C', value:44.27, rationale:'C=εrε0S/d' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.dispatch({ type:'cap/set-dielectric', payload:{ diel:'glass' } }); });
  act(function(){ return k.predict({ metricId:'cap.C', value:177.08, rationale:'玻璃 εr=4，C 变为 4 倍' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'S、d、U 不变，换玻璃（εr=4）后 C 从 44.27 pF 变为 177.08 pF，C∝εr。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-capacitor-host .lk-table tbody tr').length };
})()`);

report.steps.resistivity = await evaluate(`(function(){
  var W = window.WlElectroB6, k = W.kernel('resistivity');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'wire/set-length', payload:{ L:0.40 } }); });
  act(function(){ return k.predict({ metricId:'wire.R', value:3.50, rationale:'R=ρL/S=1.1e-6×0.4/1.2566e-7' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.predict({ metricId:'wire.rho', value:1.10, rationale:'ρ=RS/L' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'镍铬丝 L=0.40 m、d=0.40 mm：S=0.1257 mm²，R=3.501 Ω，ρ=RS/L=1.10 μΩ·m。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-resistivity-host .lk-table tbody tr').length };
})()`);

report.steps.multimeter = await evaluate(`(function(){
  var W = window.WlElectroB6, k = W.kernel('multimeter');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'meter/set-range', payload:{ range:'x10' } }); });
  act(function(){ return k.dispatch({ type:'meter/set-rx', payload:{ Rx:1500 } }); });
  act(function(){ return k.dispatch({ type:'meter/zero' }); });
  act(function(){ return k.predict({ metricId:'meter.f', value:0.5, rationale:'f=R内/(R内+Rx)=1500/3000' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.predict({ metricId:'meter.reading', value:1500, rationale:'表盘读数×倍率' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'×10 档调零后测 1500 Ω，指针偏转 f=0.5 落在中央区域，读数 1500 Ω 准确。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-multimeter-host .lk-table tbody tr').length };
})()`);

report.steps.emf = await evaluate(`(function(){
  var W = window.WlElectroB6, k = W.kernel('emf');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'emf/set-r', payload:{ r:1.0 } }); });
  act(function(){ return k.predict({ metricId:'circuit.I', value:0.50, rationale:'I=E/(R+r)=1.5/3' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.dispatch({ type:'emf/set-load', payload:{ R:10 } }); });
  act(function(){ return k.predict({ metricId:'circuit.U', value:1.364, rationale:'U=E−Ir=1.5−1.5/11' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'R=2 Ω 时 0.50 A/1.00 V，R=10 Ω 时 0.136 A/1.364 V；U-I 图截距 1.50 V、斜率绝对值 1.0 Ω。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-emf-host .lk-table tbody tr').length };
})()`);

report.checks.savedKeys = await evaluate(`Object.keys(localStorage).filter(function(k){ return k.indexOf('wb-lab-slice-wl-') === 0; }).sort()`);
const metrics = await send('Page.getLayoutMetrics');
const cs = metrics.cssContentSize || metrics.contentSize;
const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: Math.min(1280, Math.ceil(cs.width)), height: Math.ceil(cs.height), scale: 1 } });
fs.writeFileSync(path.join(OUT, 'wl-electro-b6.png'), Buffer.from(shot.data, 'base64'));
await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(PAGE) });
for (let i = 0; i < 60; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(600);
await evaluate(`document.querySelector('.subtab[data-phy="wl-b6"]').click(); 1`);
await sleep(300);
report.afterReload = await evaluate(`(function(){
  var W = window.WlElectroB6;
  var c = W.kernel('capacitor').session(), r = W.kernel('resistivity').session(), m = W.kernel('multimeter').session(), e = W.kernel('emf').session();
  return { capObs: c.observations.length, capClosure: c.closure && c.closure.verdict.code, capDiel: c.state.diel,
    resObs: r.observations.length, resClosure: r.closure && r.closure.verdict.code, resL: r.state.L,
    metObs: m.observations.length, metClosure: m.closure && m.closure.verdict.code, metZeroed: m.state.zeroed,
    emfObs: e.observations.length, emfClosure: e.closure && e.closure.verdict.code, emfR: e.state.R,
    capRows: document.querySelectorAll('#wl-capacitor-host .lk-table tbody tr').length,
    resRows: document.querySelectorAll('#wl-resistivity-host .lk-table tbody tr').length,
    metRows: document.querySelectorAll('#wl-multimeter-host .lk-table tbody tr').length,
    emfRows: document.querySelectorAll('#wl-emf-host .lk-table tbody tr').length };
})()`);
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
fs.writeFileSync(path.join(OUT, 'edge-smoke-wl-b6.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);
