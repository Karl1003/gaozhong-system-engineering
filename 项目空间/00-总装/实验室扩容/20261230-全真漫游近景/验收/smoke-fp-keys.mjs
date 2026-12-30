/* smoke-fp-keys.mjs — 全真实验室第一人称快捷键改造 真实 Edge 冒烟
 * 用法：node smoke-fp-keys.mjs <zones/lab 目录> <输出目录>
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
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png' };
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
const PROFILE = path.join(os.tmpdir(), 'edge-fpk-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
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
await sleep(700);
const st = () => evaluate('window.FullLabFP.state()');
const hold = async (code, ms, key) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: key || code, windowsVirtualKeyCode: code.startsWith('Key') ? code.charCodeAt(3) : code.startsWith('Digit') ? 48 + Number(code.slice(5)) : 0, nativeVirtualKeyCode: code.startsWith('Key') ? code.charCodeAt(3) : 0 });
  await sleep(ms);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: key || code });
  await sleep(120);
};
const report = { page: PAGE, steps: {}, errors: {} };
await evaluate(`document.getElementById('flFpOpen').click(); 1`);
await sleep(500);
report.steps.opened = (await st()).open;
const s0 = await st();
await hold('KeyE', 650, 'e');
const sE = await st();
report.steps.E_turnRight = { before: +s0.ang.toFixed(3), after: +sE.ang.toFixed(3), delta: +(sE.ang - s0.ang).toFixed(3), pass: sE.ang > s0.ang + 0.2 };
await hold('KeyQ', 650, 'q');
const sQ = await st();
report.steps.Q_turnLeft = { before: +sE.ang.toFixed(3), after: +sQ.ang.toFixed(3), delta: +(sQ.ang - sE.ang).toFixed(3), pass: sQ.ang < sE.ang - 0.2 };
const sP0 = await st();
await hold('KeyR', 500, 'r');
const sR = await st();
report.steps.R_lookUp = { before: +sP0.pitch.toFixed(3), after: +sR.pitch.toFixed(3), pass: sR.pitch > sP0.pitch + 0.05 };
await hold('KeyF', 500, 'f');
const sF = await st();
report.steps.F_lookDown = { before: +sR.pitch.toFixed(3), after: +sF.pitch.toFixed(3), pass: sF.pitch < sR.pitch - 0.05 };
await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'Space', key: ' ', windowsVirtualKeyCode: 32 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'Space', key: ' ' });
await sleep(250);
report.steps.Space_interact = await evaluate(`({ toast: document.getElementById('fpToast').textContent, prompt: document.getElementById('fpPrompt').innerHTML })`);
await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyH', key: 'h', windowsVirtualKeyCode: 72 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyH', key: 'h' });
await sleep(150);
const sH1 = await st();
await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyM', key: 'm', windowsVirtualKeyCode: 77 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyM', key: 'm' });
await sleep(150);
const sM = await st();
report.steps.H_help = { helpOpen: sH1.helpOpen, pass: sH1.helpOpen === true };
report.steps.M_map = { mapHidden: sM.mapHidden, pass: sM.mapHidden === true, cssHidden: await evaluate(`getComputedStyle(document.querySelector('.fp-map')).display === 'none'`) };
await evaluate(`document.getElementById('fpHelpBox').hidden = true; document.getElementById('fpHelp').click(); 1`);
await sleep(200);
const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'fp-help-keys.png'), Buffer.from(shot.data, 'base64'));
await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'Digit2', key: '2', windowsVirtualKeyCode: 50 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'Digit2', key: '2' });
await sleep(500);
const sD2 = await st();
report.steps.Digit2_switchBio = { subject: sD2.subject, open: sD2.open, pass: sD2.subject === 'bio' && sD2.open === true };
const ppeBefore = await evaluate(`JSON.stringify((window.FullLab.state().rooms.science||window.FullLab.state().rooms.bio||{}).ppe||{})`);
await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyC', key: 'c', windowsVirtualKeyCode: 67 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyC', key: 'c' });
await sleep(300);
const ppeAfter = await evaluate(`JSON.stringify((window.FullLab.state().rooms.bio||{}).ppe||{})`);
report.steps.C_autoPpe = { before: ppeBefore, after: ppeAfter, toast: await evaluate(`document.getElementById('fpToast').textContent`) };
await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'Digit3', key: '3', windowsVirtualKeyCode: 51 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'Digit3', key: '3' });
await sleep(500);
report.steps.Digit3_switchPhy = { subject: (await st()).subject };
report.steps.promptIdle = await evaluate(`document.getElementById('fpPrompt').textContent`);
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
fs.writeFileSync(path.join(OUT, 'edge-smoke-fp-keys.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);