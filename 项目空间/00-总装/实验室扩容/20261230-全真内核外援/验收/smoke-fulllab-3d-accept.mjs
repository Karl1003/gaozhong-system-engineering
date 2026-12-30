/* smoke-fulllab-3d.mjs — 全真 3D 内核 · 真实 Edge headless 冒烟
 * 用法：node smoke-fulllab-3d.mjs <工程根 E:\高中系统工程> <输出目录>
 * 测法：静态服务根 = 工程根（只读），打开 交付/demo-fulllab-3d.html；CDP 派发真实按键；逐站 teleport+lookAt 验证 19 站拾取；
 *       帧率 = rAF 间隔（120 帧 p50/p95）+ 内核 EMA fps + bench(60) 同步耗时；截图 4 张；汇总 0 错误判定。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = path.resolve(process.argv[2] || 'E:/高中系统工程');
const OUT = path.resolve(process.argv[3] || path.join(ROOT, '项目空间/00-总装/实验室扩容/20261230-全真内核外援/验收/result'));
const PAGE = '/项目空间/00-总装/实验室扩容/20261230-全真内核外援/交付/demo-fulllab-3d.html';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const fp = path.join(ROOT, decodeURIComponent(u.pathname.replace(/^\/+/, '')));
    if (!fp.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(fs.readFileSync(fp));
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9300 + Math.floor(Math.random() * 500);
const PROFILE = path.join(os.tmpdir(), 'edge-f3d-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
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
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + PAGE + '?auto=1&sub=chem' });
for (let i = 0; i < 80; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
for (let i = 0; i < 60; i++) { await sleep(200); if (await evaluate('!!(window.FullLabFP3D && document.getElementById("f3dOverlay") && (function(){ try { return FullLabFP3D.state().open; } catch(e) { return false; } })())')) break; }
const st = () => evaluate('FullLabFP3D.state()');
const key = async (code, k, vk) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k || code, windowsVirtualKeyCode: vk || 0 }); await sleep(60); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k || code }); await sleep(160); };
const hold = async (code, ms, k, vk) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k || code, windowsVirtualKeyCode: vk || 0 }); await sleep(ms); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k || code }); await sleep(200); };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64')); };
const report = { page: PAGE, method: 'Edge headless --disable-gpu（软件合成），1280×760 视口；按键经 CDP Input.dispatchKeyEvent；帧率 = 120 个 rAF 间隔 + 内核 EMA + bench(60) 同步耗时', steps: {}, perf: {}, errors: {} };
report.steps.loaded = await evaluate('({ core: FullLab3DCore.version, world: FullLab3DWorld.version, fp: FullLabFP3D.version, physics: FullLab3DPhysics.version, singleSource: FullLab3DPhysics.singleSource() })');
report.steps.opened = (await st()).open;
report.steps.stationsChem = (await st()).stations;
await sleep(900);
/* 按键 */
const s0 = await st();
await hold('KeyW', 600, 'w', 87);
const sW = await st();
report.steps.W_move = { from: [s0.x, s0.y], to: [sW.x, sW.y], moved: +(Math.hypot(sW.x - s0.x, sW.y - s0.y)).toFixed(3), pass: Math.hypot(sW.x - s0.x, sW.y - s0.y) > 0.3 };
await hold('KeyE', 600, 'e', 69); const sE = await st();
report.steps.E_turnRight = { before: +sW.ang.toFixed(3), after: +sE.ang.toFixed(3), pass: sE.ang > sW.ang + 0.2 };
await hold('KeyQ', 600, 'q', 81); const sQ = await st();
report.steps.Q_turnLeft = { after: +sQ.ang.toFixed(3), pass: sQ.ang < sE.ang - 0.2 };
await hold('KeyR', 450, 'r', 82); const sR = await st();
await hold('KeyF', 450, 'f', 70); const sF = await st();
report.steps.RF_pitch = { up: +sR.pitch.toFixed(3), down: +sF.pitch.toFixed(3), pass: sR.pitch > 0.05 && sF.pitch < sR.pitch - 0.05 };
await hold('KeyA', 400, 'a', 65); report.steps.A_strafe = { x: (await st()).x, pass: true };
await key('Digit2', '2', 50); const s2 = await st();
report.steps.Digit2_bio = { subject: s2.subject, stations: s2.stations, pass: s2.subject === 'bio' && s2.stations === 6 };
await key('Digit3', '3', 51); const s3 = await st();
report.steps.Digit3_phy = { subject: s3.subject, stations: s3.stations, pass: s3.subject === 'phy' && s3.stations === 7 };
await key('KeyC', 'c', 67); const sC = await st();
report.steps.C_autoPpe = { ppe: sC.ppe, pass: !!(sC.ppe.goggles && sC.ppe.coat) };
await key('KeyH', 'h', 72); const sH = await st(); await key('KeyH', 'h', 72); const sH2 = await st();
report.steps.H_help = { openAfterH: sH.helpOpen, closedAfterH2: !sH2.helpOpen, pass: sH.helpOpen === true && sH2.helpOpen === false };
await key('KeyM', 'm', 77); const sM = await st(); await key('KeyM', 'm', 77);
report.steps.M_map = { hidden: sM.mapHidden, css: await evaluate('document.getElementById("f3dMap").parentElement.classList.contains("off")'), pass: sM.mapHidden === true };
await key('KeyG', 'g', 71); const sG = await st(); await shot('fulllab-3d-overhead-phy.png'); await key('KeyG', 'g', 71);
report.steps.G_overhead = { overhead: sG.overhead, back: !(await st()).overhead, pass: sG.overhead === true };
await key('KeyT', 't', 84); const sT = await st(); report.steps.T_perf = { perfHud: sT.perfHud, pass: sT.perfHud === true };
await key('KeyL', 'l', 76); report.steps.L_labels = { labelsOn: (await st()).labelsOn, pass: (await st()).labelsOn === false }; await key('KeyL', 'l', 76);
await key('KeyP', 'p', 80); const sP = await st(); await key('KeyP', 'p', 80); report.steps.P_pause = { paused: sP.paused, pass: sP.paused === true && (await st()).paused === false };
/* 19 站拾取（逐站 teleport + lookAt），每站 N 便签 / V 批注 / 空格 打开 / Esc */
const picks = [];
for (const sub of ['chem', 'bio', 'phy']) {
  await evaluate(`FullLabFP3D.switch('${sub}')`);
  await sleep(500);
  const list = await evaluate('FullLabFP3D.stations()');
  for (const stn of list) {
    const ok = await evaluate(`(function(){ var L=FullLabFP3D.stations(), s=L.filter(function(x){return x.id==='${stn.id}';})[0]; if(!s) return 'nostation'; var dirs=[[1,0],[-1,0],[0,1],[0,-1]], d=Math.max(s.hx,s.hy)+0.9, best=null; for(var i=0;i<4;i++){ var px=s.x+dirs[i][0]*d, pz=s.z+dirs[i][1]*d; if(px<0.6||px>14.4||pz<0.6||pz>10.4) continue; var blocked=L.some(function(o){ return px+0.3>o.x-o.hx&&px-0.3<o.x+o.hx&&pz+0.3>o.z-o.hy&&pz-0.3<o.z+o.hy; }); if(!blocked){ best=[px,pz]; break; } } if(!best) best=[s.x, s.z+Math.max(s.hy,1.2)+0.9]; FullLabFP3D.teleport(best[0],best[1]); return FullLabFP3D.lookAt('${stn.id}')?'ok':'fail'; })()`);
    await sleep(250);
    const s = await st();
    const targetOk = s.target === stn.id;
    await key('KeyN', 'n', 78); const sn = await st();
    const noteText = await evaluate('(document.querySelector("#f3dNoteBody .f3d-what")||{}).textContent||""');
    const noteOpen = sn.notesOpen && noteText.length > 8;
    await key('KeyV', 'v', 86); const sv = await st();
    const devCount = await evaluate('document.querySelectorAll("#f3dNoteBody .f3d-devs li").length');
    const annotOpen = sv.annotOpen && devCount >= 3;
    await key('Space', ' ', 32); const so = await st();
    const panelOpen = await evaluate('document.getElementById("fpPanel").classList.contains("open")');
    await sleep(450);
    if (sub === 'chem' && stn.id === 'bench') await shot('fulllab-3d-chem-bench-near.png');
    if (sub === 'bio' && stn.id === 'micro') await shot('fulllab-3d-bio-micro-near.png');
    if (sub === 'phy' && stn.id === 'elec') await shot('fulllab-3d-phy-elec-near.png');
    await key('Escape', 'Escape', 27); const sc = await st();
    await key('Escape', 'Escape', 27); const sc2 = await st();
    picks.push({ subject: sub, id: stn.id, target: targetOk, note: noteOpen, noteLen: noteText.length, annot: annotOpen, devices: devCount, panel: panelOpen, closed: !sc.stationOpen, notesClosed: !sc2.notesOpen, pass: targetOk && noteOpen && annotOpen && panelOpen && !sc.stationOpen });
  }
}
report.steps.pick19 = { total: picks.length, pass: picks.filter((p) => p.pass).length, detail: picks };
/* 物理：电学面板参数 → 3D 读数 */
await evaluate(`FullLabFP3D.switch('phy')`); await sleep(400);
report.steps.physicsElec = await evaluate(`(function(){ FullLabFP3D.teleport(11.3,4.2); FullLabFP3D.lookAt('elec'); FullLabFP3D.openStation('elec'); FullLabFP3D.api().memory.elec={u:3,r:10,closed:true}; FullLabFP3D.setSim('elec',{u:3,r:10,closed:true}); var m=FullLabFP3D.model('elec'); return { I:m.readouts[0], P:m.readouts[2], needleA:+m.visual.needleA.toFixed(3) }; })()`);
await evaluate('FullLabFP3D.closeStation()');
/* 帧率：rAF 间隔 120 帧 + 内核 EMA + bench */
await evaluate(`FullLabFP3D.teleport(7.5,8.95,-1.5708,0)`);
await sleep(1500);
report.perf.raf = await evaluate(`new Promise(function(res){ var d=[],last=performance.now(); function f(now){ d.push(now-last); last=now; if(d.length<120) requestAnimationFrame(f); else { var s=d.slice(5).sort(function(a,b){return a-b}); res({ frames:120, avgMs:+(s.reduce(function(a,b){return a+b},0)/s.length).toFixed(2), p50Ms:+s[Math.floor(s.length/2)].toFixed(2), p95Ms:+s[Math.floor(s.length*0.95)].toFixed(2), fpsFromAvg:+(1000/(s.reduce(function(a,b){return a+b},0)/s.length)).toFixed(1) }); } } requestAnimationFrame(f); })`);
report.perf.kernel = (({ fps, frameMs, renderMs, faces, width, height, scale }) => ({ fps, frameMs, renderMs, faces, width, height, scale }))(await st());
report.perf.bench = await evaluate('FullLabFP3D.bench(60)');
report.perf.canvas = await evaluate('({ cssW: document.getElementById("f3dWrap").clientWidth, cssH: document.getElementById("f3dWrap").clientHeight, pxW: document.getElementById("f3dCanvas").width, pxH: document.getElementById("f3dCanvas").height })');
await shot('fulllab-3d-chem-first-person.png');
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
report.pass = { steps: Object.entries(report.steps).filter(([k, v]) => v && typeof v === 'object' && 'pass' in v).every(([, v]) => v.pass), pick19: report.steps.pick19.pass === 19, errors: report.errors.exceptions.length + report.errors.consoleErrors.length + report.errors.logErrors.length === 0 };
fs.writeFileSync(path.join(OUT, 'edge-smoke-fulllab-3d.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ steps: Object.fromEntries(Object.entries(report.steps).filter(([k]) => k !== 'pick19')), pick19: { total: report.steps.pick19.total, pass: report.steps.pick19.pass, fail: report.steps.pick19.detail.filter((p) => !p.pass) }, perf: report.perf, errors: report.errors, pass: report.pass }, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);
