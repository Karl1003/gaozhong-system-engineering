/* perf-fulllab-3d-960x540.mjs — 补测 960×540 视口下 3D 内核帧率（真实 Edge headless）
 * 用法：node perf-fulllab-3d-960x540.mjs <工程根> <输出 json>
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
const ROOT = path.resolve(process.argv[2] || 'E:/高中系统工程');
const OUT = path.resolve(process.argv[3] || path.join(ROOT, '项目空间/00-总装/实验室扩容/20261230-全真内核外援/验收/result/perf-960x540.json'));
const PAGE = '/项目空间/00-总装/实验室扩容/20261230-全真内核外援/交付/demo-fulllab-3d.html';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png' };
const server = http.createServer((req, res) => { try { const u = new URL(req.url, 'http://127.0.0.1'); if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; } const fp = path.join(ROOT, decodeURIComponent(u.pathname.replace(/^\/+/, ''))); if (!fp.startsWith(ROOT)) { res.writeHead(403); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' }); res.end(fs.readFileSync(fp)); } catch { res.writeHead(404); res.end('not found'); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const PORT = 9500 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-perf-960-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = l.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errs = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push(m.params.args.map((a) => a.value || a.description || '').join(' ')); };
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, (m) => (m.error ? rej(new Error(method + ' ' + JSON.stringify(m.error))) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 960, height: 540, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://127.0.0.1:' + server.address().port + PAGE + '?auto=1&sub=phy' });
for (let i = 0; i < 60; i++) { await sleep(200); const ok = await evaluate('!!(window.FullLabFP3D && document.getElementById("f3dOverlay") && (function(){try{return FullLabFP3D.state().open;}catch(e){return false;}})())'); if (ok) break; }
await sleep(800);
await evaluate(`FullLabFP3D.teleport(7.5,8.95,-1.5708,0); 1`);
await sleep(1000);
const raf = await evaluate(`new Promise(function(res){ var d=[],last=performance.now(); function f(now){ d.push(now-last); last=now; if(d.length<150) requestAnimationFrame(f); else { var s=d.slice(10).sort(function(a,b){return a-b}); var avg=s.reduce(function(a,b){return a+b},0)/s.length; res({ samples:s.length, avgMs:+avg.toFixed(2), p50Ms:+s[Math.floor(s.length/2)].toFixed(2), p95Ms:+s[Math.floor(s.length*0.95)].toFixed(2), fpsFromAvg:+(1000/avg).toFixed(1) }); } } requestAnimationFrame(f); })`);
const kernel = await evaluate(`(function(){ var s=FullLabFP3D.state(); return { fps:s.fps, frameMs:s.frameMs, renderMs:s.renderMs, faces:s.faces, width:s.width, height:s.height, scale:s.scale }; })()`);
const bench = await evaluate('FullLabFP3D.bench(60)');
const report = { viewport: '960x540', raf, kernel, bench, errors: errs, pass30fps: raf.fpsFromAvg >= 30 && kernel.fps >= 30 };
fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1200);