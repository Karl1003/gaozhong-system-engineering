/* round14-bench-smoke.mjs — P-316 第十四轮真实 Edge 冒烟：分站环境 / 拖放提示 / 容量瓶配制 / 质壁分离 / 暗室光学 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round14-bench'));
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
const PORT = 10610 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-labbw14-' + Date.now());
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
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 100) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };
const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...extra });
const dragTo = async (from, to) => {
  await mouse('mouseMoved', from.x, from.y, { buttons: 0 }); await sleep(60);
  await mouse('mousePressed', from.x, from.y, { clickCount: 1, buttons: 1 }); await sleep(60);
  const n = 10; for (let i = 1; i <= n; i++) { await mouse('mouseMoved', from.x + (to.x - from.x) * i / n, from.y + (to.y - from.y) * i / n, { buttons: 1 }); await sleep(28); }
  await sleep(80); await mouse('mouseReleased', to.x, to.y, { clickCount: 1, buttons: 0 }); await sleep(520);
};
const key = async (code, k) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k, windowsVirtualKeyCode: code === 'Escape' ? 27 : 87 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: code === 'Escape' ? 27 : 87 }); await sleep(200); };
const clickGate = async () => { if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(900); } };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }
const PURE = BASE + '/学业工作台/应用/zones/lab/全真实验室.html';
await send('Page.navigate', { url: PURE });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
report.states.boot = await evaluate(`({ready:${ready}, work: !!window.LabBenchWork, models: LabBenchModels.ids().length, recipes: LabBenchRecipes.ids().length, env: window.LabBenchEnv ? LabBenchEnv.stations.length : 0, workVer: window.LabBenchWork && LabBenchWork.version})`);
check('页面加载 42 个物件模型 / 23 个配方 / 12 个分站环境', report.states.boot.work && report.states.boot.models === 42 && report.states.boot.recipes === 23 && report.states.boot.env === 12, JSON.stringify(report.states.boot));

/* 1. 化学中央实验台：门禁 → 台面，检查环境键与拖放提示 */
await evaluate(`FullLabFP3D.openStation('bench'); true`); await sleep(900);
await clickGate();
let st = await evaluate(`LabBenchWork.state()`);
check('化学中央实验台：进入台面且环境为 chem|bench（73 件环境物件）', st.mainOn && st.geom.envKey === 'chem|bench' && st.geom.envItems === 73 && st.tasks.length === 4, JSON.stringify(st.geom));
await shot('01-chem-bench-env');

/* 2. 拖动中：目标高亮 + 浮字提示“松手 · 倒入烧杯”，松手后提示消失并完成倾倒 */
const pts = await evaluate(`({naoh: LabBenchWork.center('b_naoh'), beaker: LabBenchWork.center('beaker')})`);
await mouse('mouseMoved', pts.naoh.x, pts.naoh.y, { buttons: 0 }); await sleep(60);
await mouse('mousePressed', pts.naoh.x, pts.naoh.y, { clickCount: 1, buttons: 1 }); await sleep(60);
for (let i = 1; i <= 10; i++) { await mouse('mouseMoved', pts.naoh.x + (pts.beaker.x - pts.naoh.x) * i / 10, pts.naoh.y + (pts.beaker.y - pts.naoh.y) * i / 10, { buttons: 1 }); await sleep(30); }
await sleep(160);
const hint = await evaluate(`(function(){ var h=document.querySelector('#lbwDropHint'); return {cls:h.className, txt:h.textContent, disp:getComputedStyle(h).display}; })()`);
check('拖动试剂瓶悬停在烧杯上方：目标提示浮字显示“松手 · 倒入烧杯”', /on/.test(hint.cls) && /tgt/.test(hint.cls) && /松手 · 倒入烧杯/.test(hint.txt) && hint.disp !== 'none', JSON.stringify(hint));
await shot('02-drag-hint');
await mouse('mouseReleased', pts.beaker.x, pts.beaker.y, { clickCount: 1, buttons: 0 }); await sleep(520);
const afterDrop = await evaluate(`(function(){ var h=document.querySelector('#lbwDropHint'); var s=LabBenchWork.state(); return {cls:h.className, disp:getComputedStyle(h).display, step0:s.steps[0].done, reads:document.querySelector('#lbwReads').innerText}; })()`);
check('松手后提示隐藏、NaOH 倒入烧杯完成第一步', !/on/.test(afterDrop.cls) && afterDrop.disp === 'none' && afterDrop.step0 && /氢氧化钠溶液/.test(afterDrop.reads), JSON.stringify(afterDrop).slice(0, 260));

/* 3. 通风柜工位：专属环境（后挡板/视窗/排风管/暖光），与中央台不同 */
await key('Escape', 'Escape'); await sleep(500);
await evaluate(`FullLabFP3D.openStation('hood'); true`); await sleep(900);
await clickGate();
const hood = await evaluate(`LabBenchWork.state()`);
check('通风柜工位：环境切换为 chem|hood（52 件、独立光照与暖色背景）', hood.mainOn && hood.task === 'chem-hood-mix' && hood.geom.envKey === 'chem|hood' && hood.geom.envItems === 52, JSON.stringify({ task: hood.task, geom: hood.geom }));
await shot('03-chem-hood-env');
await key('Escape', 'Escape'); await sleep(450);

/* 4. 仪器分析室：容量瓶配制 100 mL 1.00 mol/L NaCl（含真实拖动称量纸→烧杯） */
await evaluate(`FullLabFP3D.openStation('instrument'); true`); await sleep(900);
await clickGate();
let inst = await evaluate(`LabBenchWork.state()`);
check('仪器分析室：3 张实验卡（pH 计 / 天平 / 容量瓶配制），环境 chem|instrument', inst.mainOn && inst.tasks.length === 3 && inst.geom.envKey === 'chem|instrument' && inst.geom.bg === '#dde6ea', JSON.stringify({ tasks: inst.tasks.map(t => t.id), geom: inst.geom }));
await evaluate(`document.querySelector('[data-task="chem-instrument-volflask"]').click(); true`); await sleep(600);
for (const [u, a] of [['bal', 'level'], ['paper', 'put'], ['bal', 'tare'], ['nacl', 'take']]) { await evaluate(`LabBenchWork.act('${u}','${a}'); true`); await sleep(220); }
const vp = await evaluate(`({paper: LabBenchWork.center('paper'), beaker: LabBenchWork.center('beaker')})`);
await dragTo(vp.paper, vp.beaker);
let vs = await evaluate(`LabBenchWork.state()`);
check('容量瓶配制：称量后把称量纸拖到小烧杯，NaCl 转移完成', vs.steps[3].done && vs.steps[4].done && !vs.steps[5].done, JSON.stringify(vs.steps.slice(3, 6)));
for (const [u, a] of [['wash', 'addWater'], ['rod', 'stir'], ['beaker', 'pour'], ['wash', 'washFlask'], ['wash', 'washFlask']]) { await evaluate(`LabBenchWork.act('${u}','${a}'); true`); await sleep(260); }
await shot('04-volflask-near-line');
for (const [u, a] of [['dropper', 'drip'], ['flask', 'swirl']]) { await evaluate(`LabBenchWork.act('${u}','${a}'); true`); await sleep(280); }
const vres = await evaluate(`(function(){ var s=LabBenchWork.state(); return {st:s, res:document.querySelector('#lbwResult').innerText, sel:document.querySelector('#lbwReads').innerText}; })()`);
check('容量瓶配制：引流转入→洗涤 2–3 次→近刻度→滴管定容→摇匀，给出 100 mL 1.00 mol/L 结论', vres.st.result && vres.st.result.ok && /1\.00 mol\/L/.test(vres.st.result.sum) && /5\.85/.test(vres.st.result.sum) && vres.st.steps.slice(0, 12).every(x => x.done) && !vres.st.steps[12].done, JSON.stringify(vres.st.result && vres.st.result.title));
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(500);
await shot('05-volflask-recorded');
await key('Escape', 'Escape'); await sleep(450);

/* 5. 生物显微镜：第二张卡「质壁分离与复原」+ 显微镜暗室环境 */
await evaluate(`FullLabFP3D.switch('bio'); true`);
await waitFor('FullLabFP3D.state().subject === "bio" && FullLabFP3D.state().open'); await sleep(700);
await evaluate(`FullLabFP3D.openStation('micro'); true`); await sleep(700);
await clickGate();
const bst = await evaluate(`LabBenchWork.state()`);
check('生物显微镜站：2 张实验卡（洋葱表皮 / 质壁分离与复原），暗室温光环境 bio|micro', bst.mainOn && bst.tasks.length === 2 && bst.geom.envKey === 'bio|micro' && bst.geom.bg === '#cfd7d7', JSON.stringify({ tasks: bst.tasks.map(t => t.id), geom: bst.geom }));
await evaluate(`document.querySelector('[data-task="bio-micro-plasmolysis"]').click(); true`); await sleep(650);
const mpts = await evaluate(`({slide: LabBenchWork.center('mslide'), scope: LabBenchWork.center('micro')})`);
await dragTo(mpts.slide, mpts.scope);
for (const a of ['light', 'coarseUp', 'coarseUp', 'coarseUp', 'toHigh', 'fineUp', 'fineUp']) { await evaluate(`LabBenchWork.act('micro','${a}'); true`); await sleep(170); }
let pl1 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {st:s, sub:document.querySelector('#lbwInsetSub').innerText, inset:document.querySelector('#lbwInset').classList.contains('on')}; })()`);
check('质壁分离：装片→低倍找物像→高倍细调，目镜视野显示正常细胞', pl1.st.steps[3].done && pl1.inset && /正常细胞/.test(pl1.sub), JSON.stringify({ sub: pl1.sub, steps: pl1.st.steps.slice(0, 4) }));
await shot('06-plasmolysis-normal');
await evaluate(`LabBenchWork.act('sucrose','drop'); true`); await sleep(260);
await evaluate(`LabBenchWork.act('absorb','draw'); true`); await sleep(350);
const pl2 = await evaluate(`(function(){ var s=LabBenchWork.state(); var m=s.objects.find(o=>o.uid==='micro'); return {steps:s.steps, sub:document.querySelector('#lbwInsetSub').innerText, tag:(document.querySelector('#lbwLabels').innerText||'').slice(0,200)}; })()`);
check('质壁分离：滴加 0.3 g/mL 蔗糖溶液并引流后，视野标签变为“质壁分离”', pl2.steps[5].done && !pl2.steps[6].done && /质壁分离/.test(pl2.sub) && !/复原/.test(pl2.sub), JSON.stringify({ sub: pl2.sub, steps: pl2.steps.slice(4, 8) }));
await shot('07-plasmolysis-sucrose');
await evaluate(`LabBenchWork.act('water','drop'); true`); await sleep(260);
await evaluate(`LabBenchWork.act('absorb','draw'); true`); await sleep(350);
const pl3 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {st:s, sub:document.querySelector('#lbwInsetSub').innerText, res:document.querySelector('#lbwResult').innerText}; })()`);
check('质壁分离复原：滴加清水并引流后，结论说明原生质层相当于半透膜、伸缩性大于细胞壁', pl3.st.result && pl3.st.result.ok && /质壁分离复原/.test(pl3.res) && /半透膜/.test(pl3.st.result.sum) && /伸缩性/.test(pl3.st.result.sum) && /复原/.test(pl3.sub), JSON.stringify({ sub: pl3.sub, sum: pl3.st.result && pl3.st.result.sum }));
await shot('08-plasmolysis-restored');
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(450);
await shot('09-plasmolysis-recorded');
await key('Escape', 'Escape'); await sleep(450);

/* 6. 物理光学暗室：深色背景、暗场光照、打孔光学台面 */
await evaluate(`FullLabFP3D.switch('phy'); true`);
await waitFor('FullLabFP3D.state().subject === "phy" && FullLabFP3D.state().open'); await sleep(700);
await evaluate(`FullLabFP3D.openStation('optics'); true`); await sleep(700);
await clickGate();
let pst = await evaluate(`LabBenchWork.state()`);
check('物理光学平台：暗室环境 phy|optics（深色背景 #161b22、110 件环境物件）', pst.mainOn && pst.tasks.length === 3 && pst.geom.envKey === 'phy|optics' && pst.geom.bg === '#161b22' && pst.geom.envItems === 110, JSON.stringify({ tasks: pst.tasks.length, geom: pst.geom }));
for (const [u, a] of [['laser', 'toggle'], ['laser', 'lambda'], ['slit', 'd'], ['screen', 'L']]) { await evaluate(`LabBenchWork.act('${u}','${a}'); true`); await sleep(260); }
const phy = await evaluate(`({st: LabBenchWork.state(), reads: document.querySelector('#lbwReads').innerText})`);
check('暗室双缝干涉仍可完成：Δy = λL/d 结论 1.773 mm', phy.st.result && phy.st.result.ok && /1\.773/.test(phy.st.result.sum), JSON.stringify(phy.st.result && phy.st.result.sum));
await shot('10-phy-optics-dark');
await key('Escape', 'Escape'); await sleep(450);

/* 7. 加测：生物无菌区（超净工作台）与物理电学实验室（洞洞板 + 防静电台垫） */
await evaluate(`FullLabFP3D.switch('bio'); true`);
await waitFor('FullLabFP3D.state().subject === "bio" && FullLabFP3D.state().open'); await sleep(700);
await evaluate(`FullLabFP3D.openStation('culture'); true`); await sleep(700);
await clickGate();
const cul = await evaluate(`LabBenchWork.state()`);
check('生物无菌区：超净工作台环境 bio|culture（不锈钢台面/生物危害标识/洁净棚）', cul.mainOn && cul.geom.envKey === 'bio|culture' && cul.geom.bg === '#dfe8e4', JSON.stringify({ task: cul.task, geom: cul.geom }));
await shot('11-bio-culture-env');
await key('Escape', 'Escape'); await sleep(450);
await evaluate(`FullLabFP3D.switch('phy'); true`);
await waitFor('FullLabFP3D.state().subject === "phy" && FullLabFP3D.state().open'); await sleep(700);
await evaluate(`FullLabFP3D.openStation('elec'); true`); await sleep(700);
await clickGate();
const elab = await evaluate(`LabBenchWork.state()`);
check('物理电学实验室：防静电台垫 + 洞洞板工具墙环境 phy|elec', elab.mainOn && elab.geom.envKey === 'phy|elec' && elab.geom.bg === '#dde6ea', JSON.stringify({ task: elab.task, geom: elab.geom }));
await shot('12-phy-elec-env');
await evaluate(`LabBenchWork.leave(); true`); await sleep(450);

const pngs = fs.readdirSync(OUT).filter(f => f.endsWith('.png') && f !== 'round14-bench-smoke.json');
report.errors = errors.slice(); report.jsErrorCount = errors.length;
check('全程零 JS 错误 / 零未捕获异常', errors.length === 0, JSON.stringify(errors.slice(0, 6)));
check('实拍脚本记录 12 张过程截图', pngs.length >= 12, pngs.join(', '));
report.fail = fail; report.pass = fail.length === 0;
fs.writeFileSync(path.join(OUT, 'round14-bench-smoke.json'), JSON.stringify(report, null, 2));
console.log((report.pass ? 'PASS' : 'FAIL') + ' ' + (Object.keys(report.checks).length - fail.length) + '/' + Object.keys(report.checks).length + ' · jsError ' + errors.length + (fail.length ? '\nFAILED: ' + fail.join(' | ') : ''));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
process.exit(report.pass ? 0 : 1);
