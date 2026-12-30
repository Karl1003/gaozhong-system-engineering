/* app-snap.mjs — 全真实验室应用页 3D 实拍快照（前后对照用，只读应用）
 * 用法：node app-snap.mjs <输出目录> <文件前缀>
 * 输出：<prefix>-chem-fp.png / -bio-fp.png / -chem-note.png / -phy-elec.png + snap-<prefix>.json
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/app-snap'));
const PREFIX = process.argv[3] || 'snap';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const fp = path.join(ROOT, decodeURIComponent(u.pathname.replace(/^\/+/, '')));
    if (!fp.startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(fs.readFileSync(fp));
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9650 + Math.floor(Math.random() * 200);
const PROFILE = path.join(os.tmpdir(), 'edge-appsnap-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 120000);
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errors = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console: ' + m.params.args.map((a) => a.value || a.description || '').join(' ')); if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('log: ' + m.params.entry.text); };
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, PREFIX + '-' + name + '.png'), Buffer.from(s.data, 'base64')); };
const report = { prefix: PREFIX, time: new Date().toISOString(), shots: [], states: {}, notes: {}, errors: [] };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/' + encodeURIComponent('全真实验室.html') });
for (let i = 0; i < 80; i++) { await sleep(250); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(800);
report.states.loaded = await evaluate('!!(window.FullLabFP3D && document.getElementById("fl3dOpen"))');
await evaluate('document.getElementById("fl3dOpen").click()'); await sleep(1200);
const st = async () => { try { return await evaluate('FullLabFP3D.state()'); } catch (e) { return { error: String(e) }; } };
const brief = (s) => ({ subject: s.subject, open: s.open, faces: s.faces, fps: s.fps, renderMs: s.renderMs, labelStats: s.labelStats || null, stations: s.stations });
report.states.chem = brief(await st());
await shot('chem-fp');

await evaluate('(function(){ if (window.FullLabFP3D) FullLabFP3D.switch("bio"); })()'); await sleep(900);
report.states.bio = brief(await st());
await shot('bio-fp');

await evaluate('(function(){ if (window.FullLabFP3D) FullLabFP3D.switch("chem"); })()'); await sleep(500);
await evaluate('(function(){ try { FullLabFP3D.teleport(7.5, 7.0, -Math.PI/2, 0); FullLabFP3D.lookAt("bench"); FullLabFP3D.openStation("bench"); } catch(e) { return e.message; } })()'); await sleep(500);
await evaluate(`(function(){ try { window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyN',key:'n'})); document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyN',key:'n',bubbles:true})); } catch(e){} })()`); await sleep(500);
report.notes = await evaluate(`(function(){ var ov=document.getElementById('f3dOverlay'), h=document.getElementById('f3dNoteTitle'), note=document.getElementById('f3dNotes'); return { open: !!(note && note.classList.contains('open')), title: h && h.textContent, covers: ov ? ov.querySelectorAll('.f3d-covers li').length : 0, currBtn: !!document.getElementById('f3dCurr'), version: window.FullLabFP3D ? FullLabFP3D.version : null, curriculum: window.FullLab3DCurriculum ? FullLab3DCurriculum.summary() : null }; })()`);
await shot('chem-note');

await evaluate(`(function(){ try { if (FullLabFP3D.state().stationOpen) FullLabFP3D.closeStation(); if (FullLabFP3D.state().notesOpen) { var c=document.getElementById("f3dNoteClose"); if(c) c.click(); } } catch(e){} })()`); await sleep(250);
await evaluate('(function(){ FullLabFP3D.switch("phy"); })()'); await sleep(600);
await evaluate('(function(){ try { var s=FullLabFP3D.stations().filter(function(x){return x.id==="elec";})[0]; FullLabFP3D.teleport(s.x, s.z + Math.max(s.hy,1.2) + 0.9); FullLabFP3D.lookAt("elec"); FullLabFP3D.openStation("elec"); } catch(e) { return e.message; } })()'); await sleep(700);
report.states.phyElec = brief(await st());
await shot('phy-elec');

report.errors = errors; report.errorCount = errors.length;
fs.writeFileSync(path.join(OUT, 'snap-' + PREFIX + '.json'), JSON.stringify(report, null, 2));
clearTimeout(timer);
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
server.close();
console.log(JSON.stringify({ prefix: PREFIX, notes: report.notes, states: { chem: report.states.chem, bio: report.states.bio, phyElec: report.states.phyElec }, errors }, null, 2));
process.exit(0);
