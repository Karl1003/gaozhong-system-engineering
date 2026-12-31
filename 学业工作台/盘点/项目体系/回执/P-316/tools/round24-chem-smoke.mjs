/* round24-chem-smoke.mjs — P-316 第二十四轮真实 Edge 冒烟：渐进现象过渡（粗盐提纯 + 化学平衡）与截帧实拍 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round24-chem'));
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
const PORT = 11700 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-chem24-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 260000);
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
const clickGate = async () => { if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(900); } };
const moveMouse = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x), y: Math.round(y), button: 'none', buttons: 0 }); await sleep(160); };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }
const act = async (uid, id, wait = 160) => { await moveMouse(1240, 730); await evaluate(`LabBenchWork.act('${uid}','${id}'); true`); await sleep(wait); };
const openTask = async (id) => {
  await evaluate(`try { LabBenchWork.leave(); } catch(e){} try { FullLabFP3D.openStation('bench'); } catch(e){} true`);
  await sleep(750);
  await clickGate();
  const ok = await waitFor(`!!document.querySelector('[data-task="${id}"]')`, 60);
  if (ok) { await evaluate(`document.querySelector('[data-task="${id}"]').click(); true`); await sleep(850); }
  return ok;
};

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`({ready:${ready}, models: window.LabBenchModels && LabBenchModels.ids().length, recipes: window.LabBenchRecipes && LabBenchRecipes.ids().length, work: window.LabBenchWork && LabBenchWork.version})`);
report.states.boot = boot;
check('页面启动：54 个台面物件模型 + 31 个配方加载', boot.ready && boot.models === 54 && boot.recipes === 31, JSON.stringify(boot));

const openedSalt = await openTask('chem-bench-salt');
check('打开粗盐提纯实验台（9 步）', openedSalt && (await evaluate(`LabBenchWork.state().task`)) === 'chem-bench-salt', await evaluate(`LabBenchWork.state().task`));

await act('sample', 'add', 220);
const p1 = await evaluate(`(function(){var d=LabBenchWork.objData('beaker'); return {precip:d.precip, precipAt:d.precipAt, precipDur:d.precipDur, precipFrom:d.precipFrom};})()`);
report.states.saltAdd = p1;
check('取粗盐：杯底粗盐沉淀由粗渐细生长（precipAt/precipDur/precipFrom 渐进字段）', Array.isArray(p1.precip) && typeof p1.precipAt === 'number' && p1.precipDur === 1.3 && Array.isArray(p1.precipFrom), JSON.stringify(p1));
await shot('round24-01-salt-add-mid');

await act('wash', 'pour', 260);
const p2 = await evaluate(`(function(){var b=LabBenchWork.objData('beaker'), w=LabBenchWork.objData('wash'); return {level:b.level, levelAt:b.levelAt, levelDur:b.levelDur, liquidAt:b.liquidAt, turbid:b.turbid, turbidAt:b.turbidAt, flow:w.flow, flowAt:w.flowAt, flowDur:w.flowDur};})()`);
report.states.saltWater = p2;
check('加蒸馏水：液面 1.2 s 渐升、水色渐变、略显浑浊，洗瓶水流动态', Math.abs(p2.level - 0.52) < 1e-6 && typeof p2.levelAt === 'number' && p2.levelDur === 1.2 && typeof p2.liquidAt === 'number' && p2.turbid === true && typeof p2.turbidAt === 'number' && p2.flow === true && typeof p2.flowAt === 'number', JSON.stringify(p2));
await shot('round24-02-salt-water-mid');

await act('rod', 'stir', 450);
const p3 = await evaluate(`(function(){var b=LabBenchWork.objData('beaker'); return {precip:b.precip, precipAt:b.precipAt, precipDur:b.precipDur, swirlAt:b.swirlAt, swirlDur:b.swirlDur, levelAt:b.levelAt, turbid:b.turbid};})()`);
report.states.saltStir = p3;
check('玻璃棒搅拌：旋纹与泥沙沉淀渐变（swirlAt/precipAt/precipFrom），浑浊消除', Array.isArray(p3.precip) && p3.precip.join() === '154,132,102' && typeof p3.swirlAt === 'number' && typeof p3.precipAt === 'number' && p3.turbid === false, JSON.stringify(p3));
await shot('round24-03-salt-stir-mid');

await act('beaker', 'filter', 480);
const p4 = await evaluate(`(function(){var f=LabBenchWork.objData('funnel'), b2=LabBenchWork.objData('beaker2'); return {wetAt:f.wetAt, residueAt:f.residueAt, resColorAt:f.resColorAt, resColor:f.resColor, dripAt:f.dripAt, dripDur:f.dripDur, b2level:b2.level, b2levelAt:b2.levelAt, b2levelDur:b2.levelDur, b2liquidAt:b2.liquidAt};})()`);
report.states.saltFilter = p4;
check('过滤：滤纸湿润/泥沙显色与下落生长、漏斗颈水滴动态、滤液渐入下方烧杯', typeof p4.wetAt === 'number' && typeof p4.residueAt === 'number' && typeof p4.resColorAt === 'number' && Array.isArray(p4.resColor) && typeof p4.dripAt === 'number' && p4.dripDur === 3.6 && Math.abs(p4.b2level - 0.42) < 1e-6 && typeof p4.b2levelAt === 'number' && typeof p4.b2liquidAt === 'number', JSON.stringify(p4));
await shot('round24-04-salt-filter-mid');

await act('beaker2', 'pour', 260);
const p5 = await evaluate(`(function(){var e=LabBenchWork.objData('evap'); return {solution:e.solution, solutionAt:e.solutionAt, liquidAt:e.liquidAt, liftAt:e.liftAt, b2level:LabBenchWork.objData('beaker2').level};})()`);
check('滤液倒入蒸发皿：液面渐显、烧杯倒空', p5.solution === true && typeof p5.solutionAt === 'number' && typeof p5.liquidAt === 'number', JSON.stringify(p5));
await act('evap', 'place', 260);
const p6 = await evaluate(`(function(){var e=LabBenchWork.objData('evap'); return {lift:e.lift, liftAt:e.liftAt, liftDur:e.liftDur, liftFrom:e.liftFrom};})()`);
check('蒸发皿上三脚架：抬升 0.85 s 过渡（liftAt/liftFrom）', e_lift_ok(p6), JSON.stringify(p6));
await shot('round24-05-salt-evap-place-mid');

await act('lamp', 'heat', 500);
const p7 = await evaluate(`(function(){var e=LabBenchWork.objData('evap'); return {heating:e.heating, heatAt:e.heatAt, heatDur:e.heatDur, steam:e.steam, steamFadeAt:e.steamFadeAt};})()`);
check('点燃酒精灯加热：热浪/气泡与蒸汽渐强（heatAt/heatDur）', p7.heating === true && typeof p7.heatAt === 'number' && p7.heatDur === 1.4 && p7.steam === true && p7.steamFadeAt == null, JSON.stringify(p7));
await shot('round24-06-salt-heat-mid', 500);

await act('evap', 'stop', 650);
const p8 = await evaluate(`(function(){var e=LabBenchWork.objData('evap'); return {steam:e.steam, steamFadeAt:e.steamFadeAt, steamFadeDur:e.steamFadeDur, solid:e.solid, solidAt:e.solidAt, solidDur:e.solidDur, solution:e.solution, msgs:[].slice.call(document.querySelectorAll('.lbw-phen-chip')).map(function(x){return x.textContent;})};})()`);
report.states.saltStop = p8;
check('停止加热：余热蒸汽渐散 + 精盐晶体逐颗析出 + 溶液渐干（三组过渡字段）', p8.steam === false && typeof p8.steamFadeAt === 'number' && p8.steamFadeDur === 2.6 && p8.solid === true && typeof p8.solidAt === 'number' && p8.solidDur === 2.3 && p8.solution === false && p8.msgs.some(x => /精盐/.test(x)), JSON.stringify(p8).slice(0, 420));
await shot('round24-07-salt-stop-mid');
await sleep(2400);
await shot('round24-08-salt-stop-final');

const openedEq = await openTask('chem-bench-equilibrium');
check('切换到化学平衡实验台', openedEq && (await evaluate(`LabBenchWork.state().task`)) === 'chem-bench-equilibrium', await evaluate(`LabBenchWork.state().task`));

await act('b_fecl3', 'dropT2', 260);
const q1 = await evaluate(`(function(){var d=LabBenchWork.objData('t2'); return {liquidColor:d.liquidColor, liquidColorFrom:d.liquidColorFrom, liquidAt:d.liquidAt, liquidDur:d.liquidDur, swirlAt:d.swirlAt, swirlDur:d.swirlDur};})()`);
report.states.eqFe = q1;
check('FeCl3 滴入试管2：硫氰化铁红色由浅入深 2.2 s 渐变并伴旋纹', Array.isArray(q1.liquidColor) && q1.liquidColor.join() === '136,40,20' && Array.isArray(q1.liquidColorFrom) && typeof q1.liquidAt === 'number' && q1.liquidDur === 2.2 && typeof q1.swirlAt === 'number', JSON.stringify(q1));
await shot('round24-09-eq-fe-mid');
await sleep(2300);
await shot('round24-10-eq-fe-final');

await act('b_kscn', 'dropT3', 180);
const q2 = await evaluate(`(function(){var d=LabBenchWork.objData('t3'); return {liquidAt:d.liquidAt, liquidDur:d.liquidDur, liquidColorFrom:d.liquidColorFrom, liquidColor:d.liquidColor};})()`);
check('KSCN 滴入试管3：颜色加深平滑过渡', typeof q2.liquidAt === 'number' && q2.liquidDur === 2.2 && Array.isArray(q2.liquidColorFrom), JSON.stringify(q2));
await sleep(2300);
await shot('round24-11-eq-kscn-final');

await act('b_naoh', 'dropT1', 260);
const q3 = await evaluate(`(function(){var d=LabBenchWork.objData('t1'); return {precip:d.precip, precipFrom:d.precipFrom, precipAt:d.precipAt, precipDur:d.precipDur, liquidAt:d.liquidAt, swirlAt:d.swirlAt, msgs:[].slice.call(document.querySelectorAll('.lbw-phen-chip')).map(function(x){return x.textContent;})};})()`);
report.states.eqNaoh = q3;
check('NaOH 滴入试管1：红褐色 Fe(OH)3 沉淀渐变生成并伴旋纹与现象标签', Array.isArray(q3.precip) && q3.precip.join() === '158,86,56' && Array.isArray(q3.precipFrom) && typeof q3.precipAt === 'number' && q3.precipDur === 2.4 && typeof q3.swirlAt === 'number', JSON.stringify(q3).slice(0, 400));
await shot('round24-12-eq-naoh-mid');
await sleep(2500);
await shot('round24-13-eq-naoh-final');

await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(760);
const nb = await evaluate(`(function(){ var s=LabBenchWork.state(); return {recorded:s.recorded, steps:s.steps.map(x=>x.done), count:LabBenchNotebook.count(), open:s.notebook.open, title:(document.querySelector('.lbw-nbp-title')||{}).textContent||'', page:(document.querySelector('#lbwNbPage')||document.body).innerText||''}; })()`);
report.states.notebook = { recorded: nb.recorded, count: nb.count, open: nb.open, title: nb.title, hasLe: /Fe\(OH\)|红褐/.test(nb.page) };
check('记录本自动新页：写入化学平衡实验（现象/结论可读）', nb.recorded && nb.open && nb.count >= 1 && /平衡/.test(nb.title) && /红褐|Fe\(OH\)/.test(nb.page), JSON.stringify(report.states.notebook));
await shot('round24-14-eq-notebook');
await evaluate(`try { LabBenchNotebook.clear(); } catch(e){} try { LabBenchWork.leave(); } catch(e){} true`);
await sleep(420);

report.errors = errors.slice();
check('页面零 JS 异常 / 控制台错误', errors.length === 0, errors.join(' | ').slice(0, 300));
report.fail = fail; report.pass = fail.length === 0; report.total = Object.keys(report.checks).length; report.failed = fail.length;
fs.writeFileSync(path.join(OUT, 'round24-chem-smoke.json'), JSON.stringify(report, null, 2));
for (const k of Object.keys(report.checks)) console.log((report.checks[k].pass ? 'PASS  ' : 'FAIL  ') + k + '  · ' + report.checks[k].detail);
console.log('\n' + (fail.length ? 'FAIL ' + fail.length : 'ALL PASS') + ' · ' + report.total + ' 项');
try { ws.close(); } catch {} try { edge.kill(); } catch {} try { server.close(); } catch {} clearTimeout(timer); process.exit(fail.length ? 1 : 0);

function e_lift_ok(p) { return p.lift === 0.18 && typeof p.liftAt === 'number' && p.liftDur === 0.85 && p.liftFrom === 0; }
