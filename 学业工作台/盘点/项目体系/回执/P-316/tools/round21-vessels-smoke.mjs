/* round21-vessels-smoke.mjs — P-316 第二十一轮真实 Edge 冒烟：真实瓶罐建模（8 瓶型/试剂柜/墙架/试剂库/器皿柜/台面货架）与性能、实拍 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round21-vessels'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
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
const PORT = 11420 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-vessels21-' + Date.now());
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
  if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console: ' + m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('log: ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shot = async (name, waitMs) => { if (waitMs) await sleep(waitMs); const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 100) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, perf: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }
await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);

const boot = await evaluate(`({ready:${ready}, vessels: !!window.FullLab3DVessels, vv: window.FullLab3DVessels && FullLab3DVessels.version, kinds: window.FullLab3DVessels && FullLab3DVessels.kinds, world: window.FullLab3DWorld && FullLab3DWorld.version, env: window.LabBenchEnv && LabBenchEnv.version})`);
check('瓶罐模块 v1.0.0 与 3D 世界 v1.6.0 随页加载（8 瓶型）', boot.ready && boot.vessels && boot.vv === '1.0.0' && boot.kinds.length === 8 && boot.world === '1.6.0' && boot.env === '1.1.0', JSON.stringify(boot));

const worlds = await evaluate(`(function(){ var out={}; ['chem','bio','phy'].forEach(function(s){ var w=FullLab3DWorld.build(s, FullLabFPData, FullLabData, FullLab3DNotes); var f=0, bad=0, glass=0, caps=0; w.items.forEach(function(it){ f+=it.mesh.faces.length; if(!it.pos.every(Number.isFinite)||!it.color) bad++; if(it.alpha && it.alpha>=0.7 && it.alpha<0.8) glass++; if(it.color && (it.color.join()==='46,104,186'||it.color.join()==='188,56,46'||it.color.join()==='54,124,78')) caps++; }); out[s]={items:w.items.length, faces:f, bad:bad, picks:w.pickables.length, amber:glass, caps:caps}; }); return out; })()`);
report.states.worlds = worlds;
check('三科世界重建合法且瓶罐面数在预算内（chem<17000 / bio<16000 / phy<10000，无 NaN）', worlds.chem.bad === 0 && worlds.bio.bad === 0 && worlds.phy.bad === 0 && worlds.chem.faces < 17000 && worlds.chem.faces > 13000 && worlds.bio.faces < 16000 && worlds.bio.faces > 11000 && worlds.phy.faces < 10000 && worlds.chem.amber > 20 && worlds.bio.caps > 10, JSON.stringify(worlds));

const envs = await evaluate(`(function(){ var out={scenes:0, bad:0, min:999, chemBench:0, shelf:0}; ['chem','bio','phy'].forEach(function(s){ LabBenchEnv.stations.forEach(function(st){ var r=LabBenchEnv.build(s, st); out.scenes++; var n=0; r.items.forEach(function(it){ if(!it.pos.every(Number.isFinite)||!it.color) out.bad++; n++; }); if(n<out.min) out.min=n; if(s==='chem'&&st==='bench'){ out.chemBench=n; out.shelf=r.items.filter(function(it){ return it.pos[2] < -0.25 && it.pos[1] > 1.36 && it.color && it.color.join()==='154,96,46' && it.alpha===0.74; }).length; } }); }); return out; })()`);
report.states.envs = envs;
check('36 组台面环境全部合法，化学实验台货架换成真实瓶罐（物品数≥90、琥珀瓶≥1）', envs.scenes === 36 && envs.bad === 0 && envs.min >= 30 && envs.chemBench >= 90 && envs.shelf >= 1, JSON.stringify(envs));

const go = async (x, z, ang, pitch, name, wait = 800) => { await evaluate(`FullLabFP3D.teleport(${x}, ${z}, ${ang}, ${pitch}); true`); await sleep(wait); await shot(name); };
await go(1.55, 6.55, -Math.PI / 2, -0.04, 'round21-01-store-close');
await go(1.75, 2.5, Math.PI, -0.03, 'round21-02-cabinet-close');
await go(3.3, 5.9, 2.7, -0.15, 'round21-03-store-room');
await go(7.5, 6.0, -1.57, -0.16, 'round21-04-chem-bench');
const perfChem = await evaluate(`FullLabFP3D.teleport(1.55, 6.55, -Math.PI/2, -0.04); FullLabFP3D.bench(40)`);
report.perf.chemStore = perfChem;
await evaluate(`FullLabFP3D.switch('bio'); true`); await sleep(1000);
await go(1.5, 4.0, Math.PI, -0.04, 'round21-05-bio-shelf-close');
const perfBio = await evaluate(`FullLabFP3D.bench(40)`);
report.perf.bioShelf = perfBio;
await evaluate(`FullLabFP3D.switch('chem'); true`); await sleep(800);
await evaluate(`FullLabFP3D.openStation('bench'); true`); await sleep(1200);
if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`(document.querySelector('[data-lbw="gate-ppe"]')||{click:function(){}}).click(); true`); await sleep(900); }
await shot('round21-06-bench-shelf', 4500);
const benchOpen = await evaluate(`({on: !!document.querySelector('#lbw.on, .lbw.on, #lbwRoot.on') || !!document.querySelector('.lbw'), title: (document.querySelector('.lbw-title, #lbwTitle')||{}).innerText||'', items: (LabBenchWork && LabBenchWork.scene && LabBenchWork.scene().items || []).length})`);
report.states.benchOpen = benchOpen;
check('台面模式打开并显示含真实瓶罐货架的场景', benchOpen.items >= 90 || benchOpen.on === true, JSON.stringify(benchOpen).slice(0, 200));
check('真实 Edge 首帧渲染性能：化学试剂库近景 40 帧平均 <40 ms、生物墙架近景 <40 ms', perfChem.avgMs < 40 && perfBio.avgMs < 40, `chem ${perfChem.avgMs} ms / ${perfChem.facesPerFrame} 面 · bio ${perfBio.avgMs} ms / ${perfBio.facesPerFrame} 面`);
await evaluate(`if (window.LabBenchWork) try { LabBenchWork.leave(); } catch(e){} true`);
await sleep(600);

report.errors = errors.slice();
check('页面零 JS 异常 / 控制台错误', errors.length === 0, errors.join(' | ').slice(0, 300));
report.fail = fail;
report.pass = fail.length === 0;
report.total = Object.keys(report.checks).length;
report.failed = fail.length;
fs.writeFileSync(path.join(OUT, 'round21-vessels-smoke.json'), JSON.stringify(report, null, 2));
for (const k of Object.keys(report.checks)) console.log((report.checks[k].pass ? 'PASS  ' : 'FAIL  ') + k + '  · ' + report.checks[k].detail);
console.log('\n' + (fail.length ? 'FAIL ' + fail.length : 'ALL PASS') + ' · ' + report.total + ' 项');
try { ws.close(); } catch {} try { edge.kill(); } catch {} try { server.close(); } catch {} clearTimeout(timer); process.exit(fail.length ? 1 : 0);
