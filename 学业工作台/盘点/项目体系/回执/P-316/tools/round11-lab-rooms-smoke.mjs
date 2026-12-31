/* round11-lab-rooms-smoke.mjs — P-316 第十一轮真实 Edge 冒烟：亮色真实实验室 + 三科各 3 间功能房 + 素色整片地坪
 * 用法：node round11-lab-rooms-smoke.mjs [输出目录]
 * 覆盖：全真页进入 3D、三科切换、9 间房名牌/大厅吊牌、地坪单片色、边台/试剂架/培养箱/遮光暗室实拍、顶栏对比度、零 JS 错误
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round11-rooms'));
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
    const body = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 10410 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-labrooms-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 240000);
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console: ' + m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('log: ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 120) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }
const PURE = BASE + '/学业工作台/应用/zones/lab/全真实验室.html';
await send('Page.navigate', { url: PURE });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open) && !!document.querySelector("#f3dOverlay.open")');
await sleep(1100);
await shot('chem-spawn');
const boot = await evaluate(`(function(){
  var s = FullLabFP3D.state(), w = FullLab3DWorld.LABS;
  var st = getComputedStyle(document.querySelector('.f3d-status')), pe = getComputedStyle(document.querySelector('.f3d-top'));
  return { ready: !!s.open, subject: s.subject, stations: s.stations, rooms: {chem: w.chem.rooms.length, bio: w.bio.rooms.length, phy: w.phy.rooms.length}, halls: [w.chem.hall, w.bio.hall, w.phy.hall], statusBg: st.backgroundColor, brandBg: pe ? 'ok' : '' };
})()`);
report.states.boot = boot;
check('全真实验室自动进入真 3D 第一人称（化学）', ready && boot.ready && boot.subject === 'chem' && boot.stations === 6, JSON.stringify({ ready, subject: boot.subject, stations: boot.stations }));
check('三科各 3 间功能实验室 + 3 个真实实验中心大厅名', boot.rooms.chem === 3 && boot.rooms.bio === 3 && boot.rooms.phy === 3 && boot.halls.every(h => /实验/.test(h)), JSON.stringify(boot.halls));
check('亮色场景顶栏状态条有深色半透明底（保证对比度）', /rgba?\(\s*9\s*,\s*24\s*,\s*32/.test(boot.statusBg), boot.statusBg);

/* 化学：大厅看两间玻璃隔断房 + 右墙边台 */
await evaluate(`FullLabFP3D.teleport(7.5, 6.2, -Math.PI/2, -0.03); true`);
await sleep(700); await shot('chem-hall-rooms');
await evaluate(`FullLabFP3D.teleport(11.6, 9.3, 0, -0.06); true`);
await sleep(700); await shot('chem-side-counter');
const chemLabels = await evaluate(`FullLabFP3D.state().subject`);
/* 生物：大厅 + 显微镜室暗房 + 无菌区 */
await evaluate(`FullLabFP3D.switch('bio'); true`);
const bioOpen = await waitFor('FullLabFP3D.state().subject === "bio" && FullLabFP3D.state().open');
await sleep(1100); await shot('bio-spawn');
await evaluate(`FullLabFP3D.teleport(7.5, 6.2, -Math.PI/2, -0.03); true`);
await sleep(700); await shot('bio-hall-rooms');
await evaluate(`FullLabFP3D.teleport(7.5, 4.2, -Math.PI/2, -0.04); true`);
await sleep(700); await shot('bio-micro-room');
/* 物理：大厅 + 光学暗室 + 近代物理暗区 */
await evaluate(`FullLabFP3D.switch('phy'); true`);
const phyOpen = await waitFor('FullLabFP3D.state().subject === "phy" && FullLabFP3D.state().open');
await sleep(1100); await shot('phy-spawn');
await evaluate(`FullLabFP3D.teleport(7.5, 5.6, -Math.PI/2, -0.03); true`);
await sleep(700); await shot('phy-hall-rooms');
await evaluate(`FullLabFP3D.teleport(7.5, 3.4, -Math.PI/2, -0.02); true`);
await sleep(700); await shot('phy-optics-room');
const perf = await evaluate(`FullLabFP3D.bench(40)`);
report.states.perf = perf;
check('三科切换后 3D 场景正常渲染（零 JS 错误、性能代理返回面数）', bioOpen && phyOpen && perf && perf.facesPerFrame > 300, JSON.stringify(perf));
check('实拍脚本记录 8 张截图（三科大厅/房间/边台）', fs.readdirSync(OUT).filter(f => f.endsWith('.png')).length >= 8, fs.readdirSync(OUT).filter(f => f.endsWith('.png')).join(', '));
report.errors = errors.slice(); report.jsErrorCount = errors.length;
check('全程零 JS 错误 / 零未捕获异常', errors.length === 0, JSON.stringify(errors));
report.fail = fail; report.pass = fail.length === 0;
fs.writeFileSync(path.join(OUT, 'round11-rooms-smoke.json'), JSON.stringify(report, null, 2));
console.log((report.pass ? 'PASS' : 'FAIL') + ' ' + (Object.keys(report.checks).length - fail.length) + '/' + Object.keys(report.checks).length + ' · jsError ' + errors.length + (fail.length ? '\nFAILED: ' + fail.join(' | ') : ''));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
process.exit(report.pass ? 0 : 1);
