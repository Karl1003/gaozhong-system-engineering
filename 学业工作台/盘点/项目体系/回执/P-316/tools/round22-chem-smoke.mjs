/* round22-chem-smoke.mjs — P-316 第二十二轮真实 Edge 冒烟：化学专属旋转成型器皿、铁及其化合物 9 步配方全流程、记录本与性能实拍 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round22-chem'));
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
const PORT = 11500 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-chem22-' + Date.now());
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
const clickGate = async () => { if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(900); } };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, perf: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }
await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);

const boot = await evaluate(`({ready:${ready}, chem: !!window.FullLab3DChem, cv: window.FullLab3DChem && FullLab3DChem.version, kinds: window.FullLab3DChem && FullLab3DChem.kinds, world: window.FullLab3DWorld && FullLab3DWorld.version, env: window.LabBenchEnv && LabBenchEnv.version, models: window.LabBenchModels && LabBenchModels.ids().length, recipes: window.LabBenchRecipes && LabBenchRecipes.ids().length, iron: !!(window.LabBenchRecipes && LabBenchRecipes.get('chem-bench-iron')), steps: (window.LabBenchRecipes && LabBenchRecipes.get('chem-bench-iron') || {}).steps ? LabBenchRecipes.get('chem-bench-iron').steps.length : 0})`);
report.states.boot = boot;
check('化学器皿模块 v1.0.0（7 类）与 3D 世界 v1.7.0 随页加载，30 配方含铁及其化合物 9 步', boot.ready && boot.chem && boot.cv === '1.0.0' && boot.kinds.length === 7 && boot.world === '1.7.0' && boot.env === '1.1.0' && boot.models === 52 && boot.recipes === 30 && boot.iron && boot.steps === 9, JSON.stringify(boot));

const worlds = await evaluate(`(function(){ var out={}; ['chem','bio','phy'].forEach(function(s){ var w=FullLab3DWorld.build(s, FullLabFPData, FullLabData, FullLab3DNotes); var f=0, bad=0, ball=0, paper=0, scale=0, burette=0; w.items.forEach(function(it){ f+=it.mesh.faces.length; if(!it.pos.every(Number.isFinite)||!it.color) bad++; var c=it.color&&it.color.join(); if(c==='206,56,48'&&it.pos[2]>4.6&&it.pos[2]<5.6&&s==='chem') ball++; if(c==='238,238,230'&&s==='chem') paper++; if(c==='226,238,244'&&s==='chem') scale++; if(c==='186,192,200'&&it.pos[1]>0.8&&it.pos[1]<1.6&&s==='chem') burette++; }); out[s]={items:w.items.length, faces:f, bad:bad, picks:w.pickables.length, ball:ball, paper:paper, scale:scale}; }); return out; })()`);
report.states.worlds = worlds;
check('三科世界重建合法：化学面数在预算内（17000<chem<19000）、无 NaN，台面球棍红氧原子/漏斗滤纸/烧杯刻度色齐备', worlds.chem.bad === 0 && worlds.bio.bad === 0 && worlds.phy.bad === 0 && worlds.chem.faces < 19000 && worlds.chem.faces > 17000 && worlds.bio.faces < 16000 && worlds.bio.faces > 11000 && worlds.phy.faces < 10000 && worlds.chem.ball >= 1 && worlds.chem.paper >= 1 && worlds.chem.scale >= 1, JSON.stringify(worlds));

const go = async (x, z, ang, pitch, name, wait = 850) => { await evaluate(`FullLabFP3D.teleport(${x}, ${z}, ${ang}, ${pitch}); true`); await sleep(wait); await shot(name); };
await go(7.5, 6.0, -Math.PI / 2, -0.16, 'round22-01-bench-wide');
await go(7.5, 6.08, -Math.PI / 2, -0.44, 'round22-02-bench-close');
await go(3.4, 2.72, -Math.PI / 2, -0.52, 'round22-03-hood-close');
await go(11.5, 2.42, -Math.PI / 2, -0.28, 'round22-04-instrument-close');
const perfChem = await evaluate(`FullLabFP3D.teleport(7.5, 6.08, -Math.PI/2, -0.44); FullLabFP3D.bench(40)`);
report.perf.chemBench = perfChem;

await evaluate(`FullLabFP3D.openStation('bench'); true`); await sleep(950);
await clickGate();
await evaluate(`document.querySelector('[data-task="chem-bench-iron"]').click(); true`); await sleep(700);
await shot('round22-05-iron-start', 4200);
const start = await evaluate(`(function(){ var s=LabBenchWork.state(); return {steps:s.steps.map(x=>x.done), objs:s.objects.map(o=>o.uid), sfx:s.sfx}; })()`);
check('化学中央台打开铁实验：9 步全未完成、11 个物件（四孔架+4 试管+5 试剂瓶）就位', start.steps.length === 9 && start.steps.every(x => !x) && ['rack','t1','t2','t3','t4','b_fecl3','b_feso4','b_kscn','b_naoh','b_cl2'].every(u => start.objs.includes(u)), JSON.stringify(start).slice(0, 260));

const act = async (uid, id, wait = 240) => { await evaluate(`LabBenchWork.act('${uid}','${id}'); true`); await sleep(wait); };
await act('b_fecl3', 'to-t1'); await act('b_fecl3', 'to-t2');
await act('b_feso4', 'to-t3'); await act('b_feso4', 'to-t4');
await act('b_kscn', 'to-t1');
const red1 = await evaluate(`LabBenchWork.objData('t1').liquidColor`);
check('①号试管 FeCl₃ + KSCN → 血红色 [176,28,22]', Array.isArray(red1) && red1.join() === '176,28,22', JSON.stringify(red1));
await act('b_naoh', 'to-t2');
const brown2 = await evaluate(`LabBenchWork.objData('t2').precip`);
check('②号试管 FeCl₃ + NaOH → 红褐色沉淀 [148,72,44]', Array.isArray(brown2) && brown2.join() === '148,72,44', JSON.stringify(brown2));
await act('b_naoh', 'to-t3', 320);
await shot('round22-06-iron-white', 420);
const white3 = await evaluate(`LabBenchWork.objData('t3').precip`);
check('③号试管 FeSO₄ + NaOH → 白色絮状沉淀 [238,242,238]', Array.isArray(white3) && white3.join() === '238,242,238', JSON.stringify(white3));
await act('t3', 'observe', 340);
await shot('round22-07-iron-graygreen', 420);
const gray3 = await evaluate(`LabBenchWork.objData('t3').precip`);
check('③号试管振荡/放置 → 灰绿色 [176,188,162]', Array.isArray(gray3) && gray3.join() === '176,188,162', JSON.stringify(gray3));
await act('t3', 'observe', 340);
await shot('round22-08-iron-brown', 420);
const brown3 = await evaluate(`LabBenchWork.objData('t3').precip`);
check('③号试管再次振荡/放置 → 红褐色 [148,72,44]', Array.isArray(brown3) && brown3.join() === '148,72,44', JSON.stringify(brown3));
await act('b_kscn', 'to-t4', 300);
const noRed4 = await evaluate(`LabBenchWork.objData('t4').liquidColor`);
await act('b_cl2', 'to-t4', 360);
const red4 = await evaluate(`LabBenchWork.objData('t4').liquidColor`);
check('④号试管 FeSO₄ + KSCN 不变红（仍浅绿），滴氯水后变血红 [176,28,22]', Array.isArray(noRed4) && noRed4.join() === '164,204,170' && Array.isArray(red4) && red4.join() === '176,28,22', JSON.stringify({ noRed4, red4 }));
await shot('round22-09-iron-done', 520);
const preRec = await evaluate(`(function(){ var s=LabBenchWork.state(); return {steps:s.steps.map(x=>x.done), recorded:s.recorded, tags:[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent), chips:[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent), res:document.querySelector('#lbwResult').innerText}; })()`);
check('铁实验前 8 步完成：出现血红色/红褐色/氯水氧化/对照完成浮签，结论含 Fe(OH)₃ 与血红色', preRec.steps.slice(0, 8).every(Boolean) && preRec.chips.some(x => /血红色/.test(x)) && preRec.chips.some(x => /红褐色/.test(x)) && preRec.chips.some(x => /氯水/.test(x)) && preRec.chips.some(x => /对照完成/.test(x)) && /Fe\(OH\)_3|Fe\(OH\)₃|血红色/.test(preRec.res), JSON.stringify({ steps: preRec.steps, chips: preRec.chips }).slice(0, 420));

await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(760);
const nb = await evaluate(`(function(){ var s=LabBenchWork.state(); return {recorded:s.recorded, steps:s.steps.map(x=>x.done), count:LabBenchNotebook.count(), open:s.notebook.open, title:(document.querySelector('.lbw-nbp-title')||{}).textContent||'', page:(document.querySelector('#lbwNbPage')||document.body).innerText||'', ops:document.querySelectorAll('.lbw-nbp-ops li').length}; })()`);
report.states.notebook = { recorded: nb.recorded, count: nb.count, open: nb.open, title: nb.title, ops: nb.ops, hasFeOH3: /Fe\(OH\)_3|Fe\(OH\)₃/.test(nb.page), hasBlood: nb.page.includes('血红色') };
check('第 9 步记入记录本：自动翻到新页，标题含铁及其化合物，页内出现操作时间线、Fe(OH)₃ 与血红色', nb.recorded && nb.steps.every(Boolean) && nb.count === 1 && nb.open && /铁及其化合物/.test(nb.title) && nb.ops >= 8 && /Fe\(OH\)_3|Fe\(OH\)₃/.test(nb.page) && nb.page.includes('血红色'), JSON.stringify(report.states.notebook));
await shot('round22-10-iron-notebook', 420);
await evaluate(`try { LabBenchNotebook.clear(); } catch(e){} try { LabBenchWork.leave(); } catch(e){} true`);
await sleep(520);

report.errors = errors.slice();
check('页面零 JS 异常 / 控制台错误', errors.length === 0, errors.join(' | ').slice(0, 300));
report.fail = fail;
report.pass = fail.length === 0;
report.total = Object.keys(report.checks).length;
report.failed = fail.length;
fs.writeFileSync(path.join(OUT, 'round22-chem-smoke.json'), JSON.stringify(report, null, 2));
for (const k of Object.keys(report.checks)) console.log((report.checks[k].pass ? 'PASS  ' : 'FAIL  ') + k + '  · ' + report.checks[k].detail);
console.log('\n' + (fail.length ? 'FAIL ' + fail.length : 'ALL PASS') + ' · ' + report.total + ' 项');
console.log('perf chemBench:', JSON.stringify(perfChem));
try { ws.close(); } catch {} try { edge.kill(); } catch {} try { server.close(); } catch {} clearTimeout(timer); process.exit(fail.length ? 1 : 0);
