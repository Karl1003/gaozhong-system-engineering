import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
const ROOT = 'E:/高中系统工程';
const OUT = path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round45-space-perf');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => { try { const u = new URL(req.url, 'http://127.0.0.1'); if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; } const fp = path.join(ROOT, decodeURIComponent(u.pathname.replace(/^\/+/, ''))); if (!fp.startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(fs.readFileSync(fp)); } catch { res.writeHead(404); res.end('not found'); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 13210 + Math.floor(Math.random() * 60);
const PROFILE = path.join(os.tmpdir(), 'edge-r45-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const cleanup = () => { try { edge.kill(); } catch {} try { server.close(); } catch {} };
const timer = setTimeout(() => { cleanup(); process.exit(3); }, 280000);
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) { cleanup(); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errors = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description || '').join(' ')); };
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 100, gap = 200) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(gap); } return false; };
const key = async (k, code, vk) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk }); await sleep(260); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk }); };
const drag = async (x1, y1, x2, y2, steps = 8) => { await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x1, y: y1, button: 'left', clickCount: 1 }); for (let i = 1; i <= steps; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x1 + (x2 - x1) * i / steps, y: y1 + (y2 - y1) * i / steps, button: 'left', buttons: 1 }); await sleep(16); } await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x2, y: y2, button: 'left', clickCount: 1 }); };
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
const check = (name, cond, detail) => { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); };
const st = () => evaluate(`(function(){var s=FullLabFP3D.state();return {x:s.x,y:s.y,z:s.z,ang:s.ang,pitch:s.pitch,cam:s.cam,nearTo:s.nearTo,stationOpen:s.stationOpen,target:s.target,overhead:s.overhead,nearView:s.nearView,labelStats:s.labelStats,obstacles:s.obstacles,fps:s.fps,frameMs:s.frameMs,renderMs:s.renderMs,faces:s.faces,width:s.width,height:s.height,scale:s.scale,dpr:s.dpr,frames:s.frames,renders:s.renders,subject:s.subject};})()`);

await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(1200);
check('页面启动并进入全真实验室', ready, ready);
if (await evaluate(`FullLabFP3D.state().subject !== 'chem'`)) { await evaluate(`FullLabFP3D.switch('chem'); true`); await sleep(1200); }

const s0 = await st();
await shot('r45-01-spawn');
report.states.spawn = { cam: s0.cam, obstacles: s0.obstacles, labelStats: s0.labelStats, dpr: s0.dpr, faces: s0.faces };
check('出生点：相机在走道内、HUD 障碍已登记、标签零压叠零越界零压障碍', s0.cam && s0.cam.x > 6.5 && s0.cam.x < 8.5 && s0.cam.z > 8 && s0.cam.z < 9.6 && s0.obstacles >= 3 && s0.labelStats && s0.labelStats.overlaps === 0 && s0.labelStats.safeHits === 0 && s0.labelStats.obstacleHits === 0, JSON.stringify({ cam: s0.cam, obstacles: s0.obstacles, ls: s0.labelStats }));

await evaluate(`FullLabFP3D.teleport(7.5, 8.95, -Math.PI/2, -0.05); true`); await sleep(200);
const yawBefore = (await st()).ang;
await key('r', 'KeyR', 82); await key('f', 'KeyF', 70);
await drag(560, 380, 620, 300);
await sleep(300);
const s1 = await st();
report.states.walkLook = { yawBefore, ang: s1.ang, pitch: s1.pitch };
check('行走视角：R/F 与纵向拖动均不改俯仰（固定平视 -0.05），横向拖动仍可转动视角', Math.abs(s1.pitch + 0.05) < 0.02 && Math.abs(s1.ang - yawBefore) > 0.05, JSON.stringify({ yawBefore, ang: s1.ang, pitch: s1.pitch }));

await evaluate(`FullLabFP3D.teleport(1.55, 6.55, -Math.PI/2, -0.02); true`); await sleep(520);
const s2 = await st(); await shot('r45-02-store-level');
const ls2 = s2.labelStats;
check('试剂库正视：标签只留近站读数，不压 HUD/操作条——被障碍挡住的标签已走剔除/避让，已绘标签零压叠', ls2 && ls2.overlaps === 0 && ls2.drawn >= 2 && ls2.drawn + ls2.droppedSafe + ls2.droppedOverlap === ls2.total && (ls2.obstacleHits === 0 || ls2.droppedSafe > 0 || ls2.shifted > 0) && (ls2.safeHits === 0 || ls2.droppedSafe > 0 || ls2.shifted > 0), JSON.stringify({ stats: ls2, cam: s2.cam }));

await evaluate(`FullLabFP3D.teleport(9.76, 8.9, Math.PI/2, -0.2); true`); await sleep(520);
const s3 = await st(); await shot('r45-03-bins-far');
check('南墙危废桶（1.6 m 侧前视角）：桶位于墙前且标签避让 0 压叠', s3.labelStats && s3.labelStats.overlaps === 0 && s3.labelStats.safeHits === 0 && s3.labelStats.obstacleHits === 0, JSON.stringify(s3.labelStats));

await evaluate(`FullLabFP3D.teleport(9.76, 9.3, Math.PI/2, -0.35); true`); await sleep(520);
const s4 = await st(); await shot('r45-04-bins-lookdown');
check('南墙危废桶俯视近景：标签避让底部操作条（obstacleHits=0, overlaps=0）', s4.labelStats && s4.labelStats.obstacleHits === 0 && s4.labelStats.overlaps === 0, JSON.stringify(s4.labelStats));

const nearReport = [];
let nearPass = 0, nearTotal = 0;
for (const subj of ['chem', 'bio', 'phy']) {
  await evaluate(`FullLabFP3D.switch('${subj}'); true`); await sleep(900);
  await waitFor(`FullLabFP3D.state().open && FullLabFP3D.state().subject === '${subj}'`, 40, 100);
  const stations = await evaluate(`FullLabFP3D.stations().map(function(s){return {id:s.id,kind:s.kind,name:s.name,x:s.x,z:s.z,hx:s.hx,hy:s.hy};})`);
  for (const s of stations) {
    nearTotal++;
    await evaluate(`FullLabFP3D.teleport(${s.x}, ${s.z + Math.max(s.hy, 0.4) + 1.0}, -Math.PI/2, -0.05); true`); await sleep(160);
    await evaluate(`FullLabFP3D.openStation(${JSON.stringify(s.id)}); true`);
    await waitFor(`(function(){var q=FullLabFP3D.state();return q.stationOpen===${JSON.stringify(s.id)} && q.nearView && q.nearTo;})()`, 30, 60);
    await sleep(760);
    const q = await st();
    const c = q.cam, nt = q.nearTo;
    const outside = c && (Math.abs(c.x - s.x) > s.hx - 0.015 || Math.abs(c.z - s.z) > s.hy - 0.015);
    const inRoom = c && c.x > 0.65 && c.x < 14.35 && c.z > 0.65 && c.z < 10.35;
    const finite = nt && Number.isFinite(nt.x) && Number.isFinite(nt.z) && Number.isFinite(nt.y) && nt.d > 0.6;
    const qs = q.labelStats;
    const labelOk = qs && qs.overlaps === 0 && qs.drawn + qs.droppedSafe + qs.droppedOverlap === qs.total && (qs.droppedSafe > 0 || (qs.safeHits === 0 && qs.obstacleHits === 0));
    const ok = !!(outside && inRoom && finite && labelOk);
    if (ok) nearPass++;
    nearReport.push({ subject: subj, id: s.id, ok, cam: c, nearTo: nt, outside, inRoom, labelStats: q.labelStats });
    if (subj === 'chem' && ['store', 'safety'].includes(s.kind)) await shot('r45-05-near-' + s.kind);
    await evaluate(`FullLabFP3D.closeStation(); true`);
    await waitFor(`FullLabFP3D.state().stationOpen === null && !FullLabFP3D.state().nearView`, 40, 80);
    await sleep(160);
  }
}
report.states.near = nearReport;
check('19 站近景相机：全部在房间内、在工位碰撞盒外、有受限 d，且近景标签零压叠/零越界/零压 HUD', nearPass === nearTotal && nearTotal === 19, nearPass + '/' + nearTotal + ' ' + JSON.stringify(nearReport.filter(x => !x.ok).map(x => ({ id: x.id, cam: x.cam, nt: x.nearTo, ls: x.labelStats }))));
await evaluate(`FullLabFP3D.switch('chem'); true`); await sleep(900);
await waitFor(`FullLabFP3D.state().open && FullLabFP3D.state().subject === 'chem'`, 40, 100);

await evaluate(`FullLabFP3D.teleport(7.5, 8.95, -Math.PI/2, -0.05); true`); await sleep(3200);
const s5 = await st();
const raf = await evaluate(`new Promise(function(res){var n=0,t0=performance.now();function f(now){n++;if(now-t0<2000)requestAnimationFrame(f);else res({n:n,ms:+(now-t0).toFixed(0)});}requestAnimationFrame(f);})`);
report.states.perf = { state: { fps: s5.fps, frameMs: s5.frameMs, renderMs: s5.renderMs, faces: s5.faces, width: s5.width, height: s5.height, scale: s5.scale, dpr: s5.dpr, frames: s5.frames, renders: s5.renders }, raf };
check('性能（无 GPU 无头 Edge，下限口径）：帧节拍生效（renders ≤ frames）、DPR ≤ 1、工作帧耗时 < 34 ms、出生点面数 < 4200、rAF ≥ 20', s5.renders <= s5.frames && s5.dpr <= 1.001 && s5.frameMs < 34 && s5.faces < 4200 && (raf.n / (raf.ms / 1000)) >= 20, JSON.stringify(report.states.perf));

report.errors = errors;
report.checksCount = Object.keys(report.checks).length;
report.fail = fail;
fs.writeFileSync(path.join(OUT, 'round45-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ checks: report.checksCount, jsErrors: errors.length, fail, perf: report.states.perf, nearFail: nearReport.filter(x => !x.ok) }, null, 2));
clearTimeout(timer); cleanup(); process.exit(fail.length ? 1 : 0);
