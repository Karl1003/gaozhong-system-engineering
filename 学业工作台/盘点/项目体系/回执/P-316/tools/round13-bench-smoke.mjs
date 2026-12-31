/* round13-bench-smoke.mjs — P-316 第十三轮真实 Edge 冒烟：台面操作模式（40 模型 / 21 配方 / 3D 直拖） */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round13-bench'));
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
const PORT = 10510 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-labbw-' + Date.now());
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
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 100) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };
const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...extra });
const clickAt = async (p) => { await mouse('mousePressed', p.x, p.y, { clickCount: 1, buttons: 1 }); await sleep(40); await mouse('mouseReleased', p.x, p.y, { clickCount: 1, buttons: 0 }); await sleep(450); };
const dragTo = async (from, to) => {
  await mouse('mouseMoved', from.x, from.y, { buttons: 0 }); await sleep(60);
  await mouse('mousePressed', from.x, from.y, { clickCount: 1, buttons: 1 }); await sleep(60);
  const n = 10; for (let i = 1; i <= n; i++) { await mouse('mouseMoved', from.x + (to.x - from.x) * i / n, from.y + (to.y - from.y) * i / n, { buttons: 1 }); await sleep(28); }
  await sleep(80); await mouse('mouseReleased', to.x, to.y, { clickCount: 1, buttons: 0 }); await sleep(520);
};
const key = async (code, k) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k, windowsVirtualKeyCode: code === 'Escape' ? 27 : 87 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: code === 'Escape' ? 27 : 87 }); await sleep(200); };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }
const PURE = BASE + '/学业工作台/应用/zones/lab/全真实验室.html';
await send('Page.navigate', { url: PURE });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
report.states.boot = await evaluate(`({ready:${ready}, work: !!window.LabBenchWork, models: LabBenchModels.ids().length, recipes: LabBenchRecipes.ids().length, version: window.LabBenchWork && LabBenchWork.version})`);
check('页面加载 40 个独立物件模型与 21 个台面配方', report.states.boot.work && report.states.boot.models === 40 && report.states.boot.recipes === 21, JSON.stringify(report.states.boot));

/* 1. 化学中央实验台：PPE 门禁 → 台面操作模式 */
await evaluate(`FullLabFP3D.openStation('bench'); true`);
await sleep(900);
let st = await evaluate(`LabBenchWork.state()`);
const gateOn = await evaluate(`!!document.querySelector('#lbwGate.on') && !LabBenchWork.state().mainOn`);
check('打开化学中央实验台进入台面操作模式；缺防护时先显示 PPE 门禁', st.open && st.station === 'bench' && gateOn && !(await evaluate(`!!document.querySelector('#fpPanel.open')`)), JSON.stringify({ open: st.open, gateOn, mainOn: st.mainOn }));
await shot('01-gate');
await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`);
await sleep(900);
st = await evaluate(`LabBenchWork.state()`);
check('一键穿戴 PPE 后进入台面；本工位 4 张实验卡', st.mainOn && st.tasks.length === 4 && st.task === 'chem-bench-mix', JSON.stringify({ mainOn: st.mainOn, tasks: st.tasks.map(t => t.id), task: st.task }));
await shot('02-chem-bench-initial');

/* 2. 真实鼠标拖动：NaOH 试剂瓶 → 烧杯；玻璃棒 → 烧杯 */
const pts = await evaluate(`({naoh: LabBenchWork.center('b_naoh'), beaker: LabBenchWork.center('beaker'), rod: LabBenchWork.center('rod')})`);
report.states.dragPts = pts;
check('台面物件可投影到屏幕坐标用于真实拖放', pts.naoh && pts.beaker && pts.naoh.x > 0 && pts.naoh.x < 1280 && pts.naoh.y > 0 && pts.naoh.y < 760, JSON.stringify(pts));
await dragTo(pts.naoh, pts.beaker);
let stAfterDrop = await evaluate(`LabBenchWork.state()`);
let mix1 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {steps:s.steps, objs:s.objects.map(o=>o.uid), reads:document.querySelector('#lbwReads').innerText}; })()`);
check('鼠标把 NaOH 试剂瓶拖到烧杯后完成倾倒（步骤 1 完成、烧杯有 1 种试剂）', mix1.steps[0].done && /氢氧化钠溶液/.test(mix1.reads), JSON.stringify(mix1));
await evaluate(`LabBenchWork.act('b_hcl','pour'); true`); await sleep(300);
const mix2 = await evaluate(`({st: LabBenchWork.state(), reads: document.querySelector('#lbwReads').innerText})`);
check('倒入 HCl 后发生中和反应并显示方程式/废液类别', /温度升高/.test(mix2.reads) && /褪为无色/.test(mix2.reads) && /碱性废液 \/ 酸性废液/.test(mix2.reads), mix2.reads.slice(0, 120));
const pts2 = await evaluate(`({rod: LabBenchWork.center('rod'), beaker: LabBenchWork.center('beaker')})`);
await dragTo(pts2.rod, pts2.beaker);
let mix3 = await evaluate(`LabBenchWork.state()`);
check('拖动玻璃棒到烧杯完成搅拌（步骤 3 完成）', mix3.steps[2].done && mix3.steps[0].done && mix3.steps[1].done, JSON.stringify(mix3.steps));
await shot('03-chem-bench-mixed');
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(600);
const mix4 = await evaluate(`({st: LabBenchWork.state(), last: LabBenchWork.state().lastReaction, done: FullLabFP3D.state().done})`);
check('记入记录本成功（状态 recorded、lastReaction、3D 完成标记）', mix4.st.recorded && mix4.last && /中和/.test(mix4.last.name) && mix4.done.indexOf('bench') >= 0, JSON.stringify({ recorded: mix4.st.recorded, last: mix4.last && mix4.last.name, done: mix4.done }));
await shot('04-chem-bench-recorded');

/* 3. W 键在台面模式被拦截（不移动 3D 第一人称） */
const posBefore = await evaluate(`(function(){ var s=FullLabFP3D.state(); return {x:s.x,y:s.y}; })()`);
await key('KeyW', 'w'); await sleep(400);
const posAfter = await evaluate(`(function(){ var s=FullLabFP3D.state(); return {x:s.x,y:s.y}; })()`);
check('台面操作模式拦截 WASD，3D 第一人称位置不变', Math.abs(posBefore.x - posAfter.x) < 1e-6 && Math.abs(posBefore.y - posAfter.y) < 1e-6, JSON.stringify({ before: posBefore, after: posAfter }));

/* 4. 切换实验卡：原电池（Zn–Cu 稀硫酸），用右栏动作按钮完成 */
await evaluate(`document.querySelector('[data-task="chem-bench-electro"]').click(); true`); await sleep(500);
await evaluate(`LabBenchWork.act('b_h2so4','pour'); true`); await sleep(200);
await evaluate(`LabBenchWork.act('el_zn','insert'); true`); await sleep(200);
await evaluate(`LabBenchWork.act('el_cu','insert'); true`); await sleep(200);
await evaluate(`LabBenchWork.act('galvo','connect'); true`); await sleep(500);
const el = await evaluate(`({st: LabBenchWork.state(), sel: document.querySelector('#lbwSelBody').innerText, res: document.querySelector('#lbwResult').innerText})`);
check('原电池实验：倒稀硫酸→插锌片/铜片→连电流计 得到指针偏转结论', el.st.result && el.st.result.ok && /原电池/.test(el.st.result.title) && el.st.steps.length === 4 && el.st.steps[2].done === true && el.st.steps[3].done === false, JSON.stringify(el.st.result && el.st.result.title));
await shot('05-chem-electro');
await evaluate(`LabBenchWork.act('galvo','record'); true`); await sleep(100);
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(500);
const el2 = await evaluate(`LabBenchWork.state()`);
check('原电池实验记录完成', el2.recorded && el2.tasks.filter(t => t.recorded).length === 2, JSON.stringify(el2.tasks));

/* 5. Esc 离开台面回到 3D 漫游 */
await key('Escape', 'Escape'); await sleep(600);
const afterEsc = await evaluate(`({bw: LabBenchWork.isOpen(), overlay: document.querySelector('#lbw').classList.contains('on'), panel: !!document.querySelector('#fpPanel.open'), st3: FullLabFP3D.state().stationOpen, open3: FullLabFP3D.state().open})`);
check('Esc 离开实验台：台面覆盖层关闭、旧面板未打开、3D 漫游继续', !afterEsc.bw && !afterEsc.overlay && !afterEsc.panel && !afterEsc.st3 && afterEsc.open3, JSON.stringify(afterEsc));

/* 6. 生物显微镜：拖装片→点光源→粗调×3→换高倍→细调，目镜视野出现并记录 */
await evaluate(`FullLabFP3D.switch('bio'); true`);
await waitFor('FullLabFP3D.state().subject === "bio" && FullLabFP3D.state().open');
await sleep(700);
await evaluate(`FullLabFP3D.openStation('micro'); true`); await sleep(600);
const bioGate = await evaluate(`!!document.querySelector('#lbwGate.on')`);
if (bioGate) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(800); }
let bst = await evaluate(`LabBenchWork.state()`);
check('生物显微镜站进入台面操作（1 任务 bio-micro）', bst.mainOn && bst.task === 'bio-micro' && bst.tasks.length === 1, JSON.stringify({ gate: bioGate, task: bst.task, tasks: bst.tasks.map(t => t.id) }));
const mpts = await evaluate(`({slide: LabBenchWork.center('mslide'), scope: LabBenchWork.center('micro'), cv: LabBenchWork.project('mslide')})`);
await dragTo(mpts.slide, mpts.scope);
let b1 = await evaluate(`({st: LabBenchWork.state(), inset: document.querySelector('#lbwInset').classList.contains('on')})`);
check('拖动装片到显微镜载物台完成装片', b1.st.steps[0].done && !b1.st.steps[1].done, JSON.stringify(b1.st.steps.slice(0, 2)));
await evaluate(`LabBenchWork.act('micro','light'); true`); await sleep(200);
await evaluate(`LabBenchWork.act('micro','coarseUp'); true`); await sleep(150);
await evaluate(`LabBenchWork.act('micro','coarseUp'); true`); await sleep(150);
await evaluate(`LabBenchWork.act('micro','coarseUp'); true`); await sleep(250);
let b2 = await evaluate(`({st: LabBenchWork.state(), inset: document.querySelector('#lbwInset').classList.contains('on'), reads: document.querySelector('#lbwReads').innerText})`);
check('对光并低倍粗调后出现目镜视野且低倍清晰', b2.inset && b2.st.steps[2].done && /低倍/.test(b2.reads), JSON.stringify({ inset: b2.inset, steps: b2.st.steps }));
await shot('06-bio-micro-low');
await evaluate(`LabBenchWork.act('micro','toHigh'); true`); await sleep(250);
await evaluate(`LabBenchWork.act('micro','fineUp'); true`); await sleep(300);
const b3 = await evaluate(`({st: LabBenchWork.state(), res: document.querySelector('#lbwResult').innerText})`);
check('换高倍并细调后得到洋葱表皮细胞观察结论', b3.st.result && b3.st.result.ok && /洋葱/.test(b3.st.result.exp), JSON.stringify(b3.st.result));
await shot('07-bio-micro-high');
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(400);
await key('Escape', 'Escape'); await sleep(500);

/* 7. 物理光学：双缝干涉，切换任务卡 + 调整波长/缝距/屏距 */
await evaluate(`FullLabFP3D.switch('phy'); true`);
await waitFor('FullLabFP3D.state().subject === "phy" && FullLabFP3D.state().open');
await sleep(700);
await evaluate(`FullLabFP3D.openStation('optics'); true`); await sleep(600);
if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(800); }
await sleep(300);
let pst = await evaluate(`LabBenchWork.state()`);
check('物理光学平台：3 张实验卡，默认双缝干涉', pst.mainOn && pst.tasks.length === 3 && pst.task === 'phy-optics-double', JSON.stringify({ tasks: pst.tasks.map(t => t.id), task: pst.task }));
await evaluate(`LabBenchWork.act('laser','toggle'); true`); await sleep(250);
await evaluate(`LabBenchWork.act('laser','lambda'); true`); await sleep(250);
await evaluate(`LabBenchWork.act('slit','d'); true`); await sleep(250);
await evaluate(`LabBenchWork.act('screen','L'); true`); await sleep(350);
const phy = await evaluate(`({st: LabBenchWork.state(), reads: document.querySelector('#lbwReads').innerText})`);
check('双缝干涉：调波长/缝距/屏距后给出 Δy = λL/d 结论', phy.st.result && phy.st.result.ok && /1\.773/.test(phy.st.result.sum) && /532/.test(phy.st.result.sum), JSON.stringify(phy.st.result && phy.st.result.sum));
await shot('08-phy-optics-double');
await evaluate(`LabBenchWork.act('screen','record'); true`); await sleep(100);
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(400);
await key('Escape', 'Escape'); await sleep(400);

/* 8. 390 宽移动端：生物准备室台面布局不溢出 */
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await evaluate(`FullLabFP3D.switch('bio'); true`);
await waitFor('FullLabFP3D.state().subject === "bio" && FullLabFP3D.state().open');
await sleep(700);
await evaluate(`FullLabFP3D.openStation('prep'); true`); await sleep(600);
if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(800); }
await sleep(300);
const mob = await evaluate(`(function(){ var o=document.querySelector('#lbw'), c=document.querySelector('#lbwCanvas').getBoundingClientRect(); return {sw:o.scrollWidth, cw:o.clientWidth, canvasW:Math.round(c.width), canvasH:Math.round(c.height), on:document.querySelector('#lbw').classList.contains('on'), task:LabBenchWork.state().task}; })()`);
check('390 宽移动端：台面操作模式可用且无横向溢出、画布自适应', mob.on && mob.sw <= mob.cw + 2 && mob.canvasW > 300 && mob.canvasH > 260, JSON.stringify(mob));
await shot('09-mobile-bio-prep');
await evaluate(`LabBenchWork.leave(); true`); await sleep(500);

const pngs = fs.readdirSync(OUT).filter(f => f.endsWith('.png'));
report.errors = errors.slice(); report.jsErrorCount = errors.length;
check('全程零 JS 错误 / 零未捕获异常', errors.length === 0, JSON.stringify(errors.slice(0, 6)));
check('实拍脚本记录 9 张过程截图', pngs.length >= 9, pngs.join(', '));
report.fail = fail; report.pass = fail.length === 0;
fs.writeFileSync(path.join(OUT, 'round13-bench-smoke.json'), JSON.stringify(report, null, 2));
console.log((report.pass ? 'PASS' : 'FAIL') + ' ' + (Object.keys(report.checks).length - fail.length) + '/' + Object.keys(report.checks).length + ' · jsError ' + errors.length + (fail.length ? '\nFAILED: ' + fail.join(' | ') : ''));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
process.exit(report.pass ? 0 : 1);
