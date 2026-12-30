/* smoke-3d-expand.mjs — 3D 器材视窗扩容冒烟：9 器材、平抛/向心力/机械能渲染、切片只读联动
 * 用法：node smoke-3d-expand.mjs <zones/lab 目录> <输出目录>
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
const PAGE = '3d/' + encodeURIComponent('全真3D实验台.html');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png' };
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
const PROFILE = path.join(os.tmpdir(), 'edge-3d-x-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* not up */ } }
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
await send('Page.navigate', { url: BASE + '/' + PAGE });
for (let i = 0; i < 60; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(500);

const report = { page: '3d/全真3D实验台.html', checks: {}, devices: {}, link: {}, errors: {} };
report.checks.coreLoaded = await evaluate(`!!(window.Lab3DCore && window.Lab3DMechanics && window.Lab3DSliceLink && window.__lab3d)`);
report.checks.deviceButtons = await evaluate(`document.querySelectorAll('#devices button').length`);
for (const id of ['projectile', 'centripetal', 'energy', 'spring']) {
  report.devices[id] = await evaluate(`(function(){
    window.__lab3d.setDevice('${id}');
    var r = window.__lab3d.result();
    var rows = Array.prototype.map.call(document.querySelectorAll('#readout li'), function(li){ return li.textContent; });
    return { drawn: r ? r.drawn : 0, nonBlank: window.__lab3d.nonBlank(), readout: rows };
  })()`);
  await sleep(150);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'lab-3d-' + id + '.png'), Buffer.from(shot.data, 'base64'));
}
report.link.before = await evaluate(`window.__lab3d.setDevice('projectile'); window.__lab3d.link();`);
report.link.rowsBefore = await evaluate(`window.__lab3d.linkRows()`);
report.link.seeded = await evaluate(`(function(){
  localStorage.setItem('wb-lab-slice-wl-projectile-v1', JSON.stringify({ schema:'lab/saved-session/v2', storageKey:'wb-lab-slice-wl-projectile-v1', session:{ state:{ h:0.8, v0:1.5 }, observations:[{},{},{}], closure:{ verdict:{ code:'same-time', pass:true } } } }));
  window.__lab3d.setDevice('projectile');
  return window.__lab3d.link();
})()`);
report.link.pendulum = await evaluate(`window.__lab3d.setDevice('pendulum'); window.__lab3d.link();`);
report.link.springDefault = await evaluate(`window.__lab3d.setDevice('spring'); window.__lab3d.link();`);
report.link.text = await evaluate(`Array.prototype.map.call(document.querySelectorAll('#sliceLink li'), function(li){ return li.textContent; })`);
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
fs.writeFileSync(path.join(OUT, 'edge-smoke-3d-expand.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);