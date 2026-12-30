/* smoke-fulllab-3d-page.mjs — 合入应用后：全真实验室.html「3D 内核漫游（新）」入口真实 Edge 冒烟
 * 用法：node smoke-fulllab-3d-page.mjs <zones/lab 目录> <输出目录>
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
const server = http.createServer((req, res) => { try { const u = new URL(req.url, 'http://127.0.0.1'); if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; } const fp = path.join(LAB, decodeURIComponent(u.pathname.replace(/^\/+/, ''))); if (!fp.startsWith(LAB)) { res.writeHead(403); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' }); res.end(fs.readFileSync(fp)); } catch { res.writeHead(404); res.end('not found'); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9400 + Math.floor(Math.random() * 500);
const PROFILE = path.join(os.tmpdir(), 'edge-fulllab-page-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const events = { exceptions: [], consoleErrors: [], logErrors: [] };
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') events.exceptions.push(m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || '')); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.consoleErrors.push(m.params.args.map((a) => a.value || a.description || '').join(' ')); if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') events.logErrors.push((m.params.entry.url || '') + ' ' + m.params.entry.text); };
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(PAGE) });
for (let i = 0; i < 80; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
await sleep(900);
const report = { page: PAGE, checks: {}, steps: {}, errors: {} };
report.checks.buttonExists = await evaluate(`!!document.getElementById('fl3dOpen')`);
report.checks.scriptsLoaded = await evaluate(`!!(window.FullLabFP3D && window.FullLab3DCore && window.FullLab3DPhysics && window.FullLab3DNotes && window.FullLab3DWorld)`);
report.steps.legacyFpOpen = await evaluate(`(function(){ try { var b=document.getElementById('flFpOpen'); b.click(); return !!(window.FullLabFP && FullLabFP.state && FullLabFP.state().open); } catch(e){ return 'err:'+e.message; } })()`);
await sleep(500);
await evaluate(`(function(){ try { if(window.FullLabFP && FullLabFP.state().open) FullLabFP.close(); } catch(e){} return 1; })()`);
await sleep(300);
await evaluate(`document.getElementById('fl3dOpen').click(); 1`);
await sleep(1500);
report.steps.afterClick = await evaluate(`(function(){ var s=FullLabFP3D.state(); return { open:s.open, subject:s.subject, stations:s.stations, overlay:!!document.getElementById('f3dOverlay'), canvas:!!document.getElementById('f3dCanvas') }; })()`);
report.steps.switchBio = await evaluate(`(function(){ FullLabFP3D.switch('bio'); return FullLabFP3D.state().stations; })()`);
await sleep(300);
report.steps.switchPhy = await evaluate(`(function(){ FullLabFP3D.switch('phy'); return FullLabFP3D.state().stations; })()`);
await sleep(500);
const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'fulllab-3d-in-app-phy.png'), Buffer.from(shot.data, 'base64'));
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
report.pass = report.checks.buttonExists && report.checks.scriptsLoaded && report.steps.afterClick.open && report.steps.afterClick.stations === 6 && report.steps.switchBio === 6 && report.steps.switchPhy === 7 && report.errors.exceptions.length === 0 && report.errors.consoleErrors.length === 0 && report.errors.logErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'edge-smoke-fulllab-3d-page.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);