/* smoke-phy-wl-b8.mjs — 热学与传感切片第八批（WL-22 传感器与自动控制 / WL-24 气体定律与 p–V 图）真实 Edge 冒烟
 * 用法：node smoke-phy-wl-b8.mjs <zones/lab 目录> <输出目录>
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
const PROFILE = path.join(os.tmpdir(), 'edge-wl-b8-' + Date.now());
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

const HOSTS = '#wl-sensor-host .lk-panel, #wl-gas-host .lk-panel';
const report = { page: PAGE, checks: {}, steps: {}, afterReload: {}, errors: {} };
report.checks.kernelLoaded = await evaluate(`!!(window.LabKernel && window.LabKernelPanel && window.LabSlices && window.LabSlices.wlSensorControl && window.LabSlices.wlGasLaw && window.WlThermalB8)`);
report.checks.tabExists = await evaluate(`!!document.querySelector('.subtab[data-phy="wl-b8"]')`);
report.checks.panelsMountedBeforeClick = await evaluate(`document.querySelectorAll('${HOSTS}').length`);
await evaluate(`document.querySelector('.subtab[data-phy="wl-b8"]').click(); 1`);
await sleep(400);
report.checks.tabActive = await evaluate(`document.querySelector('.subtab[data-phy="wl-b8"]').classList.contains('on')`);
report.checks.panelVisible = await evaluate(`document.getElementById('phy-wl-b8').style.display !== 'none'`);
report.checks.otherPanelsHidden = await evaluate(`document.getElementById('phy-wl-b7').style.display === 'none' && document.getElementById('phy-wl-b6').style.display === 'none' && document.getElementById('phy-wl-b5').style.display === 'none' && document.getElementById('phy-exam').style.display === 'none'`);
report.checks.panelsMounted = await evaluate(`document.querySelectorAll('${HOSTS}').length`);

report.steps.sensor = await evaluate(`(function(){
  var W = window.WlThermalB8, k = W.kernel('sensor');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'sensor/set-level', payload:{ level:40 } }); });
  act(function(){ return k.predict({ metricId:'sensor.u', value:2.91, rationale:'NTC 40°C R=5.30kΩ，U_p=6×5/(5.3+5)=2.91 V < 3.0 V' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.dispatch({ type:'sensor/set-level', payload:{ level:50 } }); });
  act(function(){ return k.predict({ metricId:'sensor.relay', value:1, rationale:'50°C R=3.59kΩ，U_p=6×5/(3.59+5)=3.49 V ≥ 3.0 V → 吸合' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'Rp=5k 不变，NTC 温度 40°C→50°C：R 从 5.30kΩ 降到 3.59kΩ，U_p 从 2.91V 升到 3.49V，跨过 3.0V 后继电器吸合、灯亮。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-sensor-host .lk-table tbody tr').length };
})()`);

report.steps.gas = await evaluate(`(function(){
  var W = window.WlThermalB8, k = W.kernel('gas');
  function act(fn){ var r = fn(); k.save(); W.refresh(); return r; }
  act(function(){ return k.dispatch({ type:'gas/set-volume', payload:{ V:6 } }); });
  act(function(){ return k.predict({ metricId:'gas.p', value:100, rationale:'20°C：p=C/V=600/6=100 kPa' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.dispatch({ type:'gas/set-volume', payload:{ V:3 } }); });
  act(function(){ return k.predict({ metricId:'gas.p', value:200, rationale:'V 减半到 3 mL：p=600/3=200 kPa，pV 不变' }); });
  act(function(){ return k.run(); });
  act(function(){ return k.observe(); });
  act(function(){ return k.explain({ text:'20°C 不变：V 从 6 mL 减到 3 mL，p 从 100 kPa 增到 200 kPa，两次 pV 乘积都是 600 kPa·mL，p 与 V 成反比。', observationIds:['o1','o2'] }); });
  var c = k.complete(); k.save(); W.refresh();
  return { verdict: c.closure.verdict.code, pass: c.closure.verdict.pass, observations: k.session().observations.length, rows: document.querySelectorAll('#wl-gas-host .lk-table tbody tr').length };
})()`);

report.checks.savedKeys = await evaluate(`Object.keys(localStorage).filter(function(k){ return k.indexOf('wb-lab-slice-wl-') === 0; }).sort()`);
const metrics = await send('Page.getLayoutMetrics');
const cs = metrics.cssContentSize || metrics.contentSize;
const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: Math.min(1280, Math.ceil(cs.width)), height: Math.ceil(cs.height), scale: 1 } });
fs.writeFileSync(path.join(OUT, 'wl-thermal-b8.png'), Buffer.from(shot.data, 'base64'));
await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(PAGE) });
for (let i = 0; i < 60; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(600);
await evaluate(`document.querySelector('.subtab[data-phy="wl-b8"]').click(); 1`);
await sleep(300);
report.afterReload = await evaluate(`(function(){
  var W = window.WlThermalB8;
  var a = W.kernel('sensor').session(), b = W.kernel('gas').session();
  return { sensorObs: a.observations.length, sensorClosure: a.closure && a.closure.verdict.code, sensorLevel: a.state.level, sensorRp: a.state.rp, sensorRelay: a.observations.map(function(o){ var m = o.metrics.filter(function(x){ return x.id === 'sensor.relay'; })[0]; return m && m.value; }),
    gasObs: b.observations.length, gasClosure: b.closure && b.closure.verdict.code, gasV: b.state.V, gasT: b.state.T, gasP: b.observations.map(function(o){ var m = o.metrics.filter(function(x){ return x.id === 'gas.p'; })[0]; return m && m.value; }),
    sensorRows: document.querySelectorAll('#wl-sensor-host .lk-table tbody tr').length,
    gasRows: document.querySelectorAll('#wl-gas-host .lk-table tbody tr').length };
})()`);
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
fs.writeFileSync(path.join(OUT, 'edge-smoke-wl-b8.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);
