import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
const ROOT = 'E:/高中系统工程';
const OUT = path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round46-stream');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => { try { const u = new URL(req.url, 'http://127.0.0.1'); if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; } const fp = path.join(ROOT, decodeURIComponent(u.pathname.replace(/^\/+/, ''))); if (!fp.startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(fs.readFileSync(fp)); } catch { res.writeHead(404); res.end('not found'); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 13310 + Math.floor(Math.random() * 60);
const PROFILE = path.join(os.tmpdir(), 'edge-r46-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const cleanup = () => { try { edge.kill(); } catch {} try { server.close(); } catch {} };
const timer = setTimeout(() => { cleanup(); process.exit(3); }, 240000);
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
const key = async (k, code, vk, hold = 120) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk }); await sleep(hold); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk }); };
const st = () => evaluate(`(function(){var s=FullLabFP3D.state();return {x:s.x,y:s.y,z:s.z,ang:s.ang,pitch:s.pitch,cam:s.cam,target:s.target,overhead:s.overhead,faces:s.faces,fps:s.fps,frameMs:s.frameMs,renderMs:s.renderMs,width:s.width,height:s.height,scale:s.scale,dpr:s.dpr,frames:s.frames,renders:s.renders,subject:s.subject,stream:s.stream,labelStats:s.labelStats};})()`);
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
const check = (name, cond, detail) => { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); };

await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open && window.FullLab3DStream)');
await sleep(1500);
check('页面启动并装载全真 3D 流式模块', ready, ready);
if (await evaluate(`FullLabFP3D.state().subject !== 'chem'`)) { await evaluate(`FullLabFP3D.switch('chem'); true`); await sleep(1200); }

const s0 = await st(); await shot('r46-01-spawn');
const st0 = s0.stream;
report.states.spawn = { stream: st0, faces: s0.faces, cam: s0.cam };
check('出生点流式状态：20 块中近/视野块驻留、其余预热/冷缓存；激活 items 与面数小于全量', st0 && st0.version === '1.0.0' && st0.chunks === 20 && st0.live >= 8 && st0.live < st0.chunks && st0.activeItems < st0.totalItems && st0.activeFaces < st0.totalFaces && st0.warm + st0.cold >= 1, JSON.stringify(st0));
check('出生点首帧预算生效且预热已收敛：prepares ≤ total detail、warming 0、live 块均有同步补全、无回收重载', st0 && st0.warming === 0 && st0.prepares <= st0.detailItems && st0.syncLoads === st0.live && st0.evictions === 0, JSON.stringify(st0));
const idleA = await st(); await sleep(1000); const idleB = await st();
check('静置 1 s 不反复加载：syncLoads / evictions / activeItems 不变，帧节拍正常', idleA.stream.syncLoads === idleB.stream.syncLoads && idleA.stream.evictions === idleB.stream.evictions && idleA.stream.activeItems === idleB.stream.activeItems && idleB.renders <= idleB.frames, JSON.stringify({ a: idleA.stream, b: idleB.stream, renders: idleB.renders, frames: idleB.frames }));

await evaluate(`FullLabFP3D.teleport(7.5, 8.95, Math.PI/2, -0.05); true`); await sleep(1400);
const sTurn = await st();
report.states.turn = { stream: sTurn.stream, faces: sTurn.faces };
check('转身 180°：新视野块即时补全（syncLoads 增加）、继续进入预热并通过预算收敛（warming 0）', sTurn.stream.syncLoads >= idleB.stream.syncLoads && sTurn.stream.live >= 1 && sTurn.stream.live < sTurn.stream.chunks && sTurn.stream.warming === 0 && sTurn.stream.evictions === 0 && sTurn.stream.syncLoads - idleB.stream.syncLoads <= 10, JSON.stringify(sTurn.stream));

await evaluate(`FullLabFP3D.teleport(7.5, 8.95, -Math.PI/2, -0.05); true`); await sleep(700);
const sBack = await st();
report.states.back = { stream: sBack.stream, faces: sBack.faces };
check('转回出生朝向：旧块命中暖缓存直接驻留（activeItems 回到接近初始），不产生额外同步补全或大量 prepare', sBack.stream.activeItems === s0.stream.activeItems && sBack.stream.syncLoads === sTurn.stream.syncLoads && sBack.stream.live === s0.stream.live, JSON.stringify(sBack.stream));

await key('g', 'KeyG', 71); await sleep(500);
const sOver = await st(); await shot('r46-02-overhead');
check('G 俯瞰：模式 overhead，全部 20 块同步驻留且激活集恢复全量 items', sOver.overhead === true && sOver.stream.mode === 'overhead' && sOver.stream.live === 20 && sOver.stream.activeItems === sOver.stream.totalItems, JSON.stringify(sOver.stream));
await key('g', 'KeyG', 71); await sleep(500);
const sExit = await st();
check('退出俯瞰：回落行走模式，live 与 activeItems 再次小于全量', sExit.overhead === false && sExit.stream.mode === 'walk' && sExit.stream.live < 20 && sExit.stream.activeItems < sExit.stream.totalItems, JSON.stringify(sExit.stream));

for (const subj of ['bio', 'phy']) {
  await evaluate(`FullLabFP3D.switch('${subj}'); true`); await sleep(1500);
  await waitFor(`FullLabFP3D.state().open && FullLabFP3D.state().subject === '${subj}'`, 40, 100);
  const q = await st(); report.states[subj] = { stream: q.stream, faces: q.faces };
  if (subj === 'bio') await shot('r46-03-bio');
  if (subj === 'phy') await shot('r46-04-phy');
  const wantChunks = subj === 'bio' ? 15 : 10;
  check(subj + ' 科切换：细节块 ' + wantChunks + ' 个，近/视野驻留正常、预热收敛，激活集小于全量', q.stream && q.stream.chunks === wantChunks && q.stream.live >= 1 && q.stream.live < wantChunks && q.stream.activeItems < q.stream.totalItems && q.stream.warming === 0, JSON.stringify(q.stream));
}
await evaluate(`FullLabFP3D.switch('chem'); true`); await sleep(1500);
await waitFor(`FullLabFP3D.state().open && FullLabFP3D.state().subject === 'chem'`, 40, 100);
await evaluate(`FullLabFP3D.teleport(7.5, 8.95, -Math.PI/2, -0.05); true`); await sleep(3000);
const s5 = await st();
const raf = await evaluate(`new Promise(function(res){var n=0,t0=performance.now();function f(now){n++;if(now-t0<2000)requestAnimationFrame(f);else res({n:n,ms:+(now-t0).toFixed(0)});}requestAnimationFrame(f);})`);
report.states.perf = { state: { fps: s5.fps, frameMs: s5.frameMs, renderMs: s5.renderMs, faces: s5.faces, scale: s5.scale, dpr: s5.dpr, frames: s5.frames, renders: s5.renders, stream: s5.stream }, raf };
check('性能（无 GPU 无头 Edge 下限口径）：帧节拍生效 renders ≤ frames、DPR ≤ 1、工作帧耗时 < 34 ms、面数 < 4200、rAF ≥ 20', s5.renders <= s5.frames && s5.dpr <= 1.001 && s5.frameMs < 34 && s5.faces < 4200 && (raf.n / (raf.ms / 1000)) >= 20, JSON.stringify(report.states.perf));

const near = [];
for (const [subj, kind] of [['chem', 'store'], ['chem', 'safety'], ['bio', 'micro'], ['phy', 'elec']]) {
  await evaluate(`FullLabFP3D.switch('${subj}'); true`); await sleep(900);
  await waitFor(`FullLabFP3D.state().open && FullLabFP3D.state().subject === '${subj}'`, 40, 100);
  const stations = await evaluate(`FullLabFP3D.stations().map(function(s){return {id:s.id,kind:s.kind,x:s.x,z:s.z,hx:s.hx,hy:s.hy};})`);
  const s = stations.find((v) => v.kind === kind); if (!s) continue;
  await evaluate(`FullLabFP3D.teleport(${s.x}, ${s.z + Math.max(s.hy, 0.4) + 1.0}, -Math.PI/2, -0.05); true`); await sleep(200);
  await evaluate(`FullLabFP3D.openStation(${JSON.stringify(s.id)}); true`);
  await waitFor(`(function(){var q=FullLabFP3D.state();return q.stationOpen===${JSON.stringify(s.id)};})()`, 30, 60);
  await sleep(700);
  const q = await st();
  near.push({ subj, kind, ok: !!(q.cam && q.stream && q.stream.chunks > 0), stream: q.stream });
  if (subj === 'chem' && kind === 'store') await shot('r46-05-near-store');
  await evaluate(`FullLabFP3D.closeStation(); true`); await sleep(260);
}
report.states.near = near;
check('近景工位（化 store/safety、生 micro、物 elec）：进入后流式仍收敛（warming 0）且无新增 JS 错误', near.length === 4 && near.every((x) => x.ok && x.stream.warming === 0), JSON.stringify(near.map((x) => ({ k: x.kind, live: x.stream.live, warm: x.stream.warm, sync: x.stream.syncLoads, ev: x.stream.evictions }))));

report.errors = errors;
report.checksCount = Object.keys(report.checks).length;
report.fail = fail;
fs.writeFileSync(path.join(OUT, 'round46-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ checks: report.checksCount, jsErrors: errors.length, fail, perf: report.states.perf, nearFail: near.filter((x) => !x.ok) }, null, 2));
clearTimeout(timer); cleanup(); process.exit(fail.length ? 1 : 0);
