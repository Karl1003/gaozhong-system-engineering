/* round12-lab-light-smoke.mjs — P-316 第十二轮真实 Edge 冒烟：真实环境光影 + 针对性空间设计
 * 用法：node round12-lab-light-smoke.mjs [输出目录]
 * 覆盖：13 张实拍（三科出生点/大厅/边台瓷砖墙裙/化学合成室溶剂推车/定量分析室干燥柜/生物显微室玻片柜/
 *       无菌区生物危害桶/物理光学暗室/电磁学器材柜/光学器件柜/出入口灭火器）、世界 v1.5.0、顶栏对比度、零 JS 错误
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round12-light'));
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
const PROFILE = path.join(os.tmpdir(), 'edge-lablight-' + Date.now());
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
const go = async (x, z, ang, pitch, name, wait = 650) => { await evaluate(`FullLabFP3D.teleport(${x}, ${z}, ${ang}, ${pitch}); true`); await sleep(wait); await shot(name); };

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
  var st = getComputedStyle(document.querySelector('.f3d-status'));
  return { ready: !!s.open, subject: s.subject, stations: s.stations, version: FullLab3DWorld.version, rooms: {chem: w.chem.rooms.length, bio: w.bio.rooms.length, phy: w.phy.rooms.length}, halls: [w.chem.hall, w.bio.hall, w.phy.hall], statusBg: st.backgroundColor };
})()`);
report.states.boot = boot;
check('全真实验室自动进入真 3D 第一人称（化学）', ready && boot.ready && boot.subject === 'chem' && boot.stations === 6, JSON.stringify({ ready, subject: boot.subject, stations: boot.stations }));
check('三科各 3 间功能实验室 + 3 个真实实验中心大厅名', boot.rooms.chem === 3 && boot.rooms.bio === 3 && boot.rooms.phy === 3 && boot.halls.every(h => /实验/.test(h)), JSON.stringify(boot.halls));
check('第十二轮世界 v1.5.0（真实环境光影 + 针对性空间设计）', boot.version === '1.5.0', 'version=' + boot.version);
check('亮色场景顶栏状态条有深色半透明底（保证对比度）', /rgba?\(\s*9\s*,\s*24\s*,\s*32/.test(boot.statusBg), boot.statusBg);

/* 化学：大厅 → 右墙边台（瓷砖墙裙+沥干架）→ 合成室溶剂推车 → 定量分析室干燥柜 → 出入口灭火器 */
await go(7.5, 6.2, -Math.PI / 2, -0.03, 'chem-hall-rooms');
await go(11.6, 9.3, 0, -0.06, 'chem-side-counter');
await go(1.9, 2.45, 0, -0.10, 'chem-synth-trolley');
await go(11.8, 2.5, -0.09, -0.10, 'chem-analysis-desiccator');
await go(11.35, 8.7, Math.PI / 2, -0.12, 'chem-exit-extinguisher');
/* 生物：大门 → 显微镜室（玻片柜）→ 无菌区门侧生物危害桶 */
await evaluate(`FullLabFP3D.switch('bio'); true`);
const bioOpen = await waitFor('FullLabFP3D.state().subject === "bio" && FullLabFP3D.state().open');
await sleep(1100); await shot('bio-spawn');
await go(7.5, 4.2, -Math.PI / 2, -0.04, 'bio-micro-room');
await go(11.2, 3.75, -2.50, -0.45, 'bio-culture-bin');
/* 物理：出生点 → 光学暗室 → 光学器件柜 → 电磁学器材柜 */
await evaluate(`FullLabFP3D.switch('phy'); true`);
const phyOpen = await waitFor('FullLabFP3D.state().subject === "phy" && FullLabFP3D.state().open');
await sleep(1100); await shot('phy-spawn');
await go(7.5, 3.4, -Math.PI / 2, -0.02, 'phy-optics-room');
await go(7.7, 2.6, -0.09, -0.14, 'phy-optics-cabinet');
await go(13.0, 3.0, -0.27, -0.12, 'phy-elec-cabinet');
const perf = await evaluate(`FullLabFP3D.bench(40)`);
report.states.perf = perf;
const pngs = fs.readdirSync(OUT).filter(f => f.endsWith('.png'));
check('三科切换后 3D 场景正常渲染（零 JS 错误、性能代理 40 帧平均耗时 <40ms）', bioOpen && phyOpen && perf && perf.frames === 40 && perf.avgMs < 40 && perf.facesPerFrame > 50, JSON.stringify(perf));
check('实拍脚本记录 13 张截图（三科出生点/大厅/边台/专件/灭火器）', pngs.length >= 13, pngs.join(', '));
report.errors = errors.slice(); report.jsErrorCount = errors.length;
check('全程零 JS 错误 / 零未捕获异常', errors.length === 0, JSON.stringify(errors));
report.fail = fail; report.pass = fail.length === 0;
fs.writeFileSync(path.join(OUT, 'round12-light-smoke.json'), JSON.stringify(report, null, 2));
console.log((report.pass ? 'PASS' : 'FAIL') + ' ' + (Object.keys(report.checks).length - fail.length) + '/' + Object.keys(report.checks).length + ' · jsError ' + errors.length + (fail.length ? '\nFAILED: ' + fail.join(' | ') : ''));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
process.exit(report.pass ? 0 : 1);
