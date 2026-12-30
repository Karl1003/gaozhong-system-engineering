/* smoke-3d.mjs — 全真 3D 器材视窗真实 Edge 冒烟（P-316）
 * 用法：node smoke-3d.mjs <zones/lab 目录> <输出目录>
 * 检查：页面加载、6 器材按钮、canvas 非空绘制、逐一切换器材重绘、参数滑杆改读数、拖动旋转视角、截图、0 控制台错误。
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
const PROFILE = path.join(os.tmpdir(), 'edge-3d-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1360,820', 'about:blank'], { stdio: 'ignore' });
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
await send('Page.navigate', { url: BASE + '/' + PAGE });
for (let i = 0; i < 60; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(600);

const report = { page: '3d/全真3D实验台.html', checks: {}, devices: {}, errors: {} };
report.checks.coreLoaded = await evaluate(`typeof window.Lab3DCore === 'object' && typeof window.Lab3DMechanics === 'object' && typeof window.__lab3d === 'object'`);
report.checks.deviceButtons = await evaluate(`document.querySelectorAll('#devices button').length`);
report.checks.activeDevice = await evaluate(`document.querySelector('#devices button[aria-pressed="true"]')?.dataset.device || ''`);
report.checks.canvasSize = await evaluate(`(function(){var c=document.getElementById('lab3d');return c.width+'x'+c.height;})()`);
report.checks.nonBlank = await evaluate(`window.__lab3d.nonBlank()`);
report.checks.drawn = await evaluate(`window.__lab3d.result().drawn`);
report.checks.readoutRows = await evaluate(`document.querySelectorAll('#readout li').length`);
const shot0 = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'lab-3d-incline.png'), Buffer.from(shot0.data, 'base64'));

/* 逐一切换 6 个器材：每个都重绘、非空、读数 2 行 */
const ids = await evaluate(`Array.from(document.querySelectorAll('#devices button')).map(function(b){return b.dataset.device;})`);
for (const id of ids) {
  await evaluate(`document.querySelector('#devices button[data-device="${id}"]').click(); 1`);
  await sleep(150);
  report.devices[id] = await evaluate(`(function(){var s=window.__lab3d.state,r=window.__lab3d.result();return {device:s.device, drawn:r.drawn, nonBlank:window.__lab3d.nonBlank(), rows:document.querySelectorAll('#readout li').length, note:document.getElementById('note').textContent.slice(0,24)};})()`);
}

/* 弹簧：拖动滑杆改形变量 x → 读数实时变 F=kx（20 N/m，10 cm→2.00 N） */
await evaluate(`document.querySelector('#devices button[data-device="spring"]').click(); 1`);
await sleep(120);
report.checks.springDefaultReadout = await evaluate(`document.querySelector('#readout li b').textContent`);
await evaluate(`window.__lab3d.setParam('x', 10); 1`);
await sleep(120);
report.checks.springAfterX10 = await evaluate(`document.querySelector('#readout li b').textContent`);
const shot1 = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'lab-3d-spring.png'), Buffer.from(shot1.data, 'base64'));

/* 拖动旋转视角（CDP 鼠标事件 → pointerdown/move/up） */
report.checks.yawBefore = await evaluate(`window.__lab3d.state.cam.yaw`);
const cx = 900, cy = 420;
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: cx, y: cy, button: 'left', buttons: 1, clickCount: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: cx + 140, y: cy + 20, button: 'left', buttons: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: cx + 220, y: cy + 30, button: 'left', buttons: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: cx + 220, y: cy + 30, button: 'left', buttons: 0, clickCount: 1 });
await sleep(150);
report.checks.yawAfter = await evaluate(`window.__lab3d.state.cam.yaw`);

/* 回到全真实验室的入口链接（静态检查） */
report.checks.entryLinkInFullLab = fs.readFileSync(path.join(LAB, '全真实验室.html'), 'utf8').includes('3d/全真3D实验台.html');

report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
fs.writeFileSync(path.join(OUT, 'edge-smoke-3d.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);