/* smoke-fp-bench.mjs — 全真实验室第一人称 · 实验台 3D 近景沉浸层 真实 Edge 冒烟
 * 用法：node smoke-fp-bench.mjs <zones/lab 目录> <输出目录>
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
const PAGE = '全真实验室.html';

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
const PROFILE = path.join(os.tmpdir(), 'edge-fp-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* not up */ } }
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
for (let i = 0; i < 80; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(800);

const report = { page: PAGE, checks: {}, steps: {}, errors: {} };
report.checks.libsLoaded = await evaluate(`!!(window.FullLabFP && window.FullLabFPBench && window.Lab3DCore && window.Lab3DMechanics && window.Lab3DSliceLink && window.FullLabFPStations)`);
report.checks.fpOpenBtn = await evaluate(`!!document.getElementById('flFpOpen')`);

await evaluate(`document.getElementById('flFpOpen').click(); 1`);
await sleep(500);
report.checks.fpOpened = await evaluate(`window.FullLabFP.state().open`);
await evaluate(`window.FullLabFP.switch('phy'); 1`);
await sleep(500);
await evaluate(`window.FullLabFP.openStation('mech'); 1`);
await sleep(600);

report.steps.mech = await evaluate(`(function(){
  var B = window.FullLabFPBench, S = B.state();
  return { benchOpen: document.getElementById('fpBench').classList.contains('open'), benchOpenApi: S.open, panelOpen: document.getElementById('fpPanel').classList.contains('open'),
    tabs: document.querySelectorAll('#fpBenchTabs button').length, device: S.device, drawn: S.drawn, nonBlank: B.nonBlank(),
    title: document.getElementById('fpBenchTitle').textContent, readout: B.readout(), note: document.getElementById('fpBenchNote').textContent, link: document.getElementById('fpBenchLink').textContent };
})()`);
const shot1 = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'fp-bench-incline.png'), Buffer.from(shot1.data, 'base64'));

report.steps.projectile = await evaluate(`(function(){
  var B = window.FullLabFPBench;
  var ok = B.setDevice('projectile'); B.setParam('v0', 2.0);
  var S = B.state();
  return { switched: ok, device: S.device, drawn: S.drawn, v0: S.params.v0, readout: B.readout(), link: document.getElementById('fpBenchLink').textContent };
})()`);
await sleep(200);
const shot2 = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'fp-bench-projectile.png'), Buffer.from(shot2.data, 'base64'));

report.steps.linkSeeded = await evaluate(`(function(){
  localStorage.setItem('wb-lab-slice-wl-projectile-v1', JSON.stringify({ schema:'lab/saved-session/v2', storageKey:'wb-lab-slice-wl-projectile-v1', session:{ state:{ h:0.8, v0:1.5 }, observations:[{},{}], closure:{ verdict:{ code:'same-time', pass:true } } } }));
  window.FullLabFPBench.setDevice('spring'); window.FullLabFPBench.setDevice('projectile');
  return document.getElementById('fpBenchLink').textContent;
})()`);

report.steps.nonMapped = await evaluate(`(function(){
  window.FullLabFP.openStation('elec');
  return { benchOpen: window.FullLabFPBench.isOpen(), panelOpen: document.getElementById('fpPanel').classList.contains('open'), benchDomOpen: document.getElementById('fpBench').classList.contains('open') };
})()`);
report.steps.backToMech = await evaluate(`(function(){ window.FullLabFP.openStation('mech'); return { benchOpen: window.FullLabFPBench.isOpen(), tabs: document.querySelectorAll('#fpBenchTabs button').length }; })()`);
await sleep(200);
report.steps.closeBenchOnly = await evaluate(`(function(){ document.getElementById('fpBenchClose').click(); return { benchOpen: window.FullLabFPBench.isOpen(), panelOpen: document.getElementById('fpPanel').classList.contains('open') }; })()`);
report.steps.closePanel = await evaluate(`(function(){ document.getElementById('fpPanelClose').click(); return { panelOpen: document.getElementById('fpPanel').classList.contains('open'), benchOpen: window.FullLabFPBench.isOpen() }; })()`);

report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
fs.writeFileSync(path.join(OUT, 'edge-smoke-fp-bench.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);