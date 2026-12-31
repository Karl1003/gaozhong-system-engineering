/* round18-bench-smoke.mjs — P-316 第十八轮真实 Edge 冒烟：反应速率秒表、色素提取层析、记录本搜索/历史互跳/按筛选导出 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round18-bench'));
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
const PORT = 11010 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-labbw18-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 295000);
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
const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...extra });
const dragTo = async (from, to, hold) => {
  await mouse('mouseMoved', from.x, from.y, { buttons: 0 }); await sleep(60);
  await mouse('mousePressed', from.x, from.y, { clickCount: 1, buttons: 1 }); await sleep(60);
  const n = 10; for (let i = 1; i <= n; i++) { await mouse('mouseMoved', from.x + (to.x - from.x) * i / n, from.y + (to.y - from.y) * i / n, { buttons: 1 }); await sleep(28); }
  await sleep(140);
  if (hold) return;
  await mouse('mouseReleased', to.x, to.y, { clickCount: 1, buttons: 0 }); await sleep(560);
};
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
report.states.boot = await evaluate(`({ready:${ready}, work: !!window.LabBenchWork, nb: !!window.LabBenchNotebook, nbVer: window.LabBenchNotebook && LabBenchNotebook.version, nbv: window.LabBenchNotebookView && LabBenchNotebookView.version, models: LabBenchModels.ids().length, recipes: LabBenchRecipes.ids().length, has: ['stopwatch','mortar','chromatographyStrip'].every(x=>LabBenchModels.get(x))})`);
check('页面加载：52 个物件模型 / 29 个配方，含秒表、研钵、层析滤纸条；记录本数据 v1.1.0、视图 v1.2.0', report.states.boot.work && report.states.boot.nb && report.states.boot.nbVer === '1.1.0' && report.states.boot.nbv === '1.2.0' && report.states.boot.models === 52 && report.states.boot.recipes === 29 && report.states.boot.has, JSON.stringify(report.states.boot));
await evaluate(`LabBenchNotebook.clear(); true`);

/* 1. 化学中央实验台：反应速率 + 秒表 */
await evaluate(`FullLabFP3D.openStation('bench'); true`); await sleep(900);
await clickGate();
const bs = await evaluate(`LabBenchWork.state()`);
check('化学中央实验台：7 张实验卡含反应速率，环境 chem|bench', bs.mainOn && bs.tasks.length === 7 && bs.tasks.some(t => t.id === 'chem-bench-rate') && bs.geom.envKey === 'chem|bench', JSON.stringify(bs.tasks.map(t => t.id)));
await evaluate(`document.querySelector('[data-task="chem-bench-rate"]').click(); true`); await sleep(720);
const r0 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {task:s.task, objs:s.objects.map(o=>o.uid), hint:document.querySelector('#lbwStepText').textContent, dots:document.querySelectorAll('#lbwDots i').length, reads:document.querySelector('#lbwReads').innerText, chips:document.querySelectorAll('.lbw-phen-chip').length}; })()`);
check('反应速率实验初始：三孔试管架 3 支试管、60℃ 水浴、稀硫酸滴瓶、秒表就位，5 步首步“2 号试管入水浴”', r0.task === 'chem-bench-rate' && ['rack', 't1', 't2', 't3', 'bath', 'acid', 'watch'].every(u => r0.objs.includes(u)) && /2 号试管/.test(r0.hint) && r0.dots === 5 && r0.chips === 0, JSON.stringify(r0).slice(0, 360));
await shot('01-rate-start', 5300);

/* 2. 跳步拖酸到未预热的 2 号试管被拦截；真实拖入水浴、加酸三支 */
const p1 = await evaluate(`({t2:LabBenchWork.center('t2'), bath:LabBenchWork.center('bath'), acid:LabBenchWork.center('acid'), t1:LabBenchWork.center('t1')})`);
await dragTo(p1.acid, p1.t2);
const early = await evaluate(`(function(){ var s=LabBenchWork.state(); return {step1:s.steps[0].done, last:document.querySelector('#lbwLast').textContent, ops:s.ops}; })()`);
check('跳步拦截：未把 2 号试管放入 60℃ 水浴就加酸，提示先预热并记入操作记录', !early.step1 && /先把 2 号试管放入 60℃/.test(early.last) && early.ops >= 1, JSON.stringify(early).slice(0, 300));
const p2 = await evaluate(`({t2:LabBenchWork.center('t2'), bath:LabBenchWork.center('bath')})`);
await dragTo(p2.t2, p2.bath);
const pre = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), objs:s.objects.map(o=>o.uid), pulse:s.geom.pulse, tag:tags.filter(x=>/水浴|2号/.test(x)), last:document.querySelector('#lbwLast').textContent}; })()`);
check('拖 2 号试管入 60℃ 水浴：试管收入水浴锅、水浴锅脉冲、状态“60℃ · 2号预热”', pre.steps[0] && !pre.objs.includes('t2') && pre.pulse === 'bath' && pre.tag.some(x => /60℃ · 2号预热/.test(x)) && /达到 60℃/.test(pre.last), JSON.stringify(pre).slice(0, 340));
await shot('02-rate-preheat');
const p3 = await evaluate(`({acid:LabBenchWork.center('acid'), t1:LabBenchWork.center('t1'), bath:LabBenchWork.center('bath'), t3:LabBenchWork.center('t3')})`);
await dragTo(p3.acid, p3.t1);
const a1 = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent), chips=[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), pulse:s.geom.pulse, chips:chips, tag1:tags.find(x=>/1号试管/.test(x))||'', tagW:tags.find(x=>/秒表/.test(x))||'', reads:document.querySelector('#lbwReads').innerText}; })()`);
check('拖稀硫酸到 1 号试管（25℃）：浅黄色浑浊 8.0 s、秒表显示 8.0 s、1 号脉冲', a1.steps[1] && a1.pulse === 't1' && a1.chips.some(x => /8\.0 s/.test(x)) && /8\.0 s 浑浊/.test(a1.tag1) && /8\.0 s/.test(a1.tagW) && /8\.0 s/.test(a1.reads), JSON.stringify(a1).slice(0, 400));
const p4 = await evaluate(`({acid:LabBenchWork.center('acid'), bath:LabBenchWork.center('bath')})`);
await dragTo(p4.acid, p4.bath);
const a2 = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent), chips=[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), pulse:s.geom.pulse, chips:chips, tagW:tags.find(x=>/秒表/.test(x))||'', last:document.querySelector('#lbwLast').textContent}; })()`);
check('拖稀硫酸到水浴锅（2 号试管在浴中）：2.5 s 出现浑浊、秒表 2.5 s、水浴锅脉冲', a2.steps[2] && a2.pulse === 'bath' && a2.chips.some(x => /2\.5 s/.test(x)) && /2\.5 s/.test(a2.tagW) && /2\.5 s/.test(a2.last), JSON.stringify(a2).slice(0, 360));
const p5 = await evaluate(`({acid:LabBenchWork.center('acid'), t3:LabBenchWork.center('t3')})`);
await dragTo(p5.acid, p5.t3);
const a3 = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent), chips=[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), pulse:s.geom.pulse, chips:chips, tag3:tags.find(x=>/3号试管/.test(x))||'', tagW:tags.find(x=>/秒表/.test(x))||'', res:document.querySelector('#lbwResult').innerText, reads:document.querySelector('#lbwReads').innerText, ops:s.ops}; })()`);
check('拖稀硫酸到 3 号试管（0.05 mol/L）：16.0 s 浑浊、秒表 16.0 s，结论给出 2.5＜8.0＜16.0 与升温/增大浓度加快', a3.steps.slice(0, 4).every(Boolean) && a3.pulse === 't3' && a3.chips.length === 3 && /16\.0 s/.test(a3.tag3) && /16\.0 s/.test(a3.tagW) && /2\.5/.test(a3.res) && /16\.0 s/.test(a3.res) && /升高温度/.test(a3.res) && /增大反应物浓度/.test(a3.res) && a3.ops >= 4, JSON.stringify({ steps: a3.steps, chips: a3.chips, ops: a3.ops }).slice(0, 420));
await shot('03-rate-done', 5300);

/* 3. 记录本第 1 页：速率实验 */
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(680);
const nb1 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {open:s.notebook.open, count:LabBenchNotebook.count(), title:(document.querySelector('.lbw-nbp-title')||{}).textContent||'', pageText:document.querySelector('#lbwNbPage').innerText, opsItems:document.querySelectorAll('.lbw-nbp-ops li').length, badge:document.querySelector('#lbwNbCount').textContent, search:!!document.getElementById('lbwNbSearch')}; })()`);
check('反应速率记入记录本：翻开第 1 页，含操作时间线、8.0/2.5/16.0 s 读数与结论、搜索框存在', nb1.open && nb1.count === 1 && /化学反应速率/.test(nb1.title) && nb1.opsItems >= 4 && /8\.0 s/.test(nb1.pageText) && /16\.0 s/.test(nb1.pageText) && /升温/.test(nb1.pageText) && nb1.badge === '1' && nb1.search, JSON.stringify({ opsItems: nb1.opsItems, title: nb1.title, badge: nb1.badge }).slice(0, 280));
await shot('04-notebook-rate');
await evaluate(`document.querySelector('[data-nb="close"]').click(); true`); await sleep(280);
await evaluate(`LabBenchWork.leave(); true`); await sleep(480);

/* 4. 生物准备室：绿叶中色素的提取和分离 */
await evaluate(`FullLabFP3D.switch('bio'); true`);
await waitFor('FullLabFP3D.state().subject === "bio" && FullLabFP3D.state().open'); await sleep(700);
await evaluate(`FullLabFP3D.openStation('prep'); true`); await sleep(800);
await clickGate();
const bp = await evaluate(`LabBenchWork.state()`);
check('生物准备室：5 张实验卡含绿叶色素提取分离，环境 bio|prep', bp.mainOn && bp.tasks.length === 5 && bp.tasks.some(t => t.id === 'bio-prep-pigment') && bp.geom.envKey === 'bio|prep', JSON.stringify(bp.tasks.map(t => t.id)));
await evaluate(`document.querySelector('[data-task="bio-prep-pigment"]').click(); true`); await sleep(720);
const g0 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {task:s.task, objs:s.objects.map(o=>o.uid), hint:document.querySelector('#lbwStepText').textContent, dots:document.querySelectorAll('#lbwDots i').length, chips:document.querySelectorAll('.lbw-phen-chip').length}; })()`);
check('色素提取实验初始：研钵、乙醇/CaCO₃/SiO₂ 滴瓶、玻璃棒、层析液烧杯、滤纸条就位，8 步', g0.task === 'bio-prep-pigment' && ['mortar', 'ethanol', 'caco3', 'sio2', 'rod', 'beaker', 'strip'].every(u => g0.objs.includes(u)) && /无水乙醇/.test(g0.hint) && g0.dots === 8 && g0.chips === 0, JSON.stringify(g0).slice(0, 360));
await shot('05-pigment-start', 5300);

/* 5. 跳步拦截 + 配试剂研磨 + 玻璃棒蘸取画线 + 层析观察 */
const g1 = await evaluate(`({rod:LabBenchWork.center('rod'), strip:LabBenchWork.center('strip')})`);
await dragTo(g1.rod, g1.strip);
const gEarly = await evaluate(`(function(){ var s=LabBenchWork.state(); return {step5:s.steps[4].done, last:document.querySelector('#lbwLast').textContent}; })()`);
check('跳步拦截：未蘸取滤液就用玻璃棒画线，提示先蘸取滤液且不推进步骤', !gEarly.step5 && /还没蘸取色素提取液/.test(gEarly.last), JSON.stringify(gEarly).slice(0, 240));
const g2 = await evaluate(`({ethanol:LabBenchWork.center('ethanol'), caco3:LabBenchWork.center('caco3'), sio2:LabBenchWork.center('sio2'), mortar:LabBenchWork.center('mortar')})`);
await dragTo(g2.ethanol, g2.mortar);
const g3 = await evaluate(`({caco3:LabBenchWork.center('caco3'), sio2:LabBenchWork.center('sio2'), mortar:LabBenchWork.center('mortar')})`);
await dragTo(g3.caco3, g3.mortar);
const g4 = await evaluate(`({sio2:LabBenchWork.center('sio2'), mortar:LabBenchWork.center('mortar')})`);
await dragTo(g4.sio2, g4.mortar);
const gRe = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), tagM:tags.find(x=>/研钵/.test(x))||''}; })()`);
check('依次拖乙醇、CaCO₃、SiO₂ 到研钵：前三步完成，研钵标签“已加试剂·待研磨”', gRe.steps.slice(0, 3).every(Boolean) && /已加试剂 · 待研磨/.test(gRe.tagM), JSON.stringify(gRe).slice(0, 280));
await evaluate(`LabBenchWork.act('mortar','grind'); true`); await sleep(320);
const gGr = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent), chips=[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), pulse:s.geom.pulse, chips:chips, tagM:tags.find(x=>/研钵/.test(x))||''}; })()`);
check('点研钵“充分研磨”：深绿色提取液、现象浮签与研钵脉冲', gGr.steps[3] && gGr.pulse === 'mortar' && gGr.chips.some(x => /深绿色/.test(x)) && /深绿色提取液/.test(gGr.tagM), JSON.stringify(gGr).slice(0, 300));
const g5 = await evaluate(`({rod:LabBenchWork.center('rod'), mortar:LabBenchWork.center('mortar'), strip:LabBenchWork.center('strip')})`);
await dragTo(g5.rod, g5.mortar);
const gWet = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent); return {step5:s.steps[4].done, tagR:tags.find(x=>/玻璃棒/.test(x))||'', last:document.querySelector('#lbwLast').textContent}; })()`);
check('拖玻璃棒到研钵：蘸取深绿色滤液，标签“已蘸取深绿色滤液”，尚未画线', !gWet.step5 && /已蘸取深绿色滤液/.test(gWet.tagR) && /蘸取少量深绿色滤液/.test(gWet.last), JSON.stringify(gWet).slice(0, 260));
const g6 = await evaluate(`({rod:LabBenchWork.center('rod'), strip:LabBenchWork.center('strip')})`);
await dragTo(g6.rod, g6.strip);
const gLine = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent), chips=[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), pulse:s.geom.pulse, chips:chips, tagS:tags.find(x=>/层析滤纸条/.test(x))||''}; })()`);
check('拖玻璃棒到滤纸条：画 2–3 次深绿色滤液细线、滤纸条脉冲与现象浮签', gLine.steps[4] && gLine.pulse === 'strip' && gLine.chips.some(x => /滤液细线细而直/.test(x)) && /已画滤液细线/.test(gLine.tagS), JSON.stringify(gLine).slice(0, 320));
const g7 = await evaluate(`({strip:LabBenchWork.center('strip'), beaker:LabBenchWork.center('beaker')})`);
await dragTo(g7.strip, g7.beaker);
const gSoak = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent), chips=[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), pulse:s.geom.pulse, chips:chips, strip:s.objects.find(o=>o.uid==='strip'), beaker:s.objects.find(o=>o.uid==='beaker'), tagS:tags.find(x=>/层析滤纸条/.test(x))||''}; })()`);
check('拖滤纸条到层析液烧杯：滤纸条移至烧杯内、细线保持液面以上，出现“层析液沿滤纸条上升”浮签', gSoak.steps[5] && Math.abs(gSoak.strip.x - gSoak.beaker.x) < 0.03 && gSoak.chips.some(x => /层析液沿滤纸条上升/.test(x)) && /层析中/.test(gSoak.tagS), JSON.stringify({ step: gSoak.steps[5], strip: gSoak.strip, chips: gSoak.chips }).slice(0, 340));
await shot('06-pigment-soaked');
await evaluate(`LabBenchWork.act('strip','observe'); true`); await sleep(480);
const gDone = await evaluate(`(function(){ var s=LabBenchWork.state(), chips=[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), pulse:s.geom.pulse, chips:chips, tagS:tags.find(x=>/层析滤纸条/.test(x))||'', res:document.querySelector('#lbwResult').innerText, reads:document.querySelector('#lbwReads').innerText, ops:s.ops}; })()`);
check('点滤纸条“观察色素带”：出现 4 条色素带浮签，结论含胡萝卜素/叶绿素a（最宽）/叶绿素b 与溶解度原理解释', gDone.steps.slice(0, 7).every(Boolean) && gDone.pulse === 'strip' && gDone.chips.some(x => /4 条色素带/.test(x)) && /4 条色素带/.test(gDone.tagS) && /胡萝卜素/.test(gDone.res) && /叶绿素a/.test(gDone.res) && /叶绿素b/.test(gDone.res) && /溶解度大的/.test(gDone.res) && gDone.ops >= 8, JSON.stringify({ step: gDone.steps, chips: gDone.chips, ops: gDone.ops }).slice(0, 420));
await shot('07-pigment-bands', 5300);
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(680);
const nb2 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {open:s.notebook.open, count:LabBenchNotebook.count(), title:(document.querySelector('.lbw-nbp-title')||{}).textContent||'', opsItems:document.querySelectorAll('.lbw-nbp-ops li').length, pageText:document.querySelector('#lbwNbPage').innerText, badge:document.querySelector('#lbwNbCount').textContent}; })()`);
check('色素实验记入记录本：翻开第 2 页，含深绿色提取液、滤液细线、4 条色素带与操作时间线', nb2.open && nb2.count === 2 && /色素的提取和分离/.test(nb2.title) && nb2.opsItems >= 8 && /深绿色/.test(nb2.pageText) && /4 条/.test(nb2.pageText) && /叶绿素b/.test(nb2.pageText) && nb2.badge === '2', JSON.stringify({ opsItems: nb2.opsItems, title: nb2.title, badge: nb2.badge }).slice(0, 280));
const pig1Id = await evaluate(`LabBenchWork.state().notebook.page`);
await shot('08-notebook-pigment');

/* 6. 重做色素实验再记一次：同实验历次记录互跳 */
await evaluate(`document.querySelector('[data-nb="close"]').click(); true`); await sleep(260);
await evaluate(`LabBenchWork.redo(); true`); await sleep(480);
const redo0 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {steps:s.steps.map(x=>x.done), count:LabBenchNotebook.count(), recorded:s.recorded}; })()`);
check('点“重做实验”：台面复位、步骤清零、记录本已有 2 页保留', redo0.steps.every(x => !x) && redo0.count === 2 && !redo0.recorded, JSON.stringify(redo0).slice(0, 240));
const d = await evaluate(`({ethanol:LabBenchWork.center('ethanol'), caco3:LabBenchWork.center('caco3'), sio2:LabBenchWork.center('sio2'), mortar:LabBenchWork.center('mortar')})`);
await dragTo(d.ethanol, d.mortar);
const d2 = await evaluate(`({caco3:LabBenchWork.center('caco3'), sio2:LabBenchWork.center('sio2'), mortar:LabBenchWork.center('mortar')})`);
await dragTo(d2.caco3, d2.mortar);
const d3 = await evaluate(`({sio2:LabBenchWork.center('sio2'), mortar:LabBenchWork.center('mortar')})`);
await dragTo(d3.sio2, d3.mortar);
await evaluate(`LabBenchWork.act('mortar','grind'); true`); await sleep(200);
const d4 = await evaluate(`({rod:LabBenchWork.center('rod'), mortar:LabBenchWork.center('mortar'), strip:LabBenchWork.center('strip')})`);
await dragTo(d4.rod, d4.mortar);
const d5 = await evaluate(`({rod:LabBenchWork.center('rod'), strip:LabBenchWork.center('strip')})`);
await dragTo(d5.rod, d5.strip);
const d6 = await evaluate(`({strip:LabBenchWork.center('strip'), beaker:LabBenchWork.center('beaker')})`);
await dragTo(d6.strip, d6.beaker);
await evaluate(`LabBenchWork.act('strip','observe'); true`); await sleep(300);
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(680);
const nb3 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {open:s.notebook.open, count:LabBenchNotebook.count(), title:(document.querySelector('.lbw-nbp-title')||{}).textContent||'', page:s.notebook.page, hist:document.querySelectorAll('.lbw-nbp-hist button').length, histText:(document.querySelector('.lbw-nbp-hist')||{}).innerText||'', items:document.querySelectorAll('.lbw-nb-item').length}; })()`);
check('第二次色素实验记入记录本：第 3 页出现“同一实验·历次记录”并指向第 2 页', nb3.open && nb3.count === 3 && /色素的提取和分离/.test(nb3.title) && nb3.hist === 1 && /第 2 页/.test(nb3.histText) && nb3.items === 3, JSON.stringify({ hist: nb3.hist, histText: nb3.histText, count: nb3.count }).slice(0, 300));
await evaluate(`document.querySelector('.lbw-nbp-hist button').click(); true`); await sleep(260);
const histJump = await evaluate(`(function(){ var s=LabBenchWork.state(); return {page:s.notebook.page, no:(document.querySelector('.lbw-nbp-no')||{}).textContent||'', hist:document.querySelectorAll('.lbw-nbp-hist button').length, title:(document.querySelector('.lbw-nbp-title')||{}).textContent||''}; })()`);
check('点“同一实验·历次记录”跳到上一次色素实验页（第 2 页），标题仍为色素提取分离', histJump.page === pig1Id && /第 2 页/.test(histJump.no) && /色素的提取和分离/.test(histJump.title), JSON.stringify(histJump).slice(0, 240));

/* 7. 记录本搜索 / 按筛选导出 */
const s1 = await evaluate(`(function(){ var inp=document.getElementById('lbwNbSearch'); inp.value='叶绿素'; inp.dispatchEvent(new Event('input',{bubbles:true})); return {items:document.querySelectorAll('.lbw-nb-item').length, sub:document.getElementById('lbwNbSub').textContent}; })()`);
check('搜索“叶绿素”：命中的 2 页色素实验保留、标题与现象/结论可被搜索，副标题显示匹配 2 页', s1.items === 2 && /匹配 2 页/.test(s1.sub), JSON.stringify(s1));
const s2 = await evaluate(`(function(){ var inp=document.getElementById('lbwNbSearch'); inp.value='速率'; inp.dispatchEvent(new Event('input',{bubbles:true})); return {items:document.querySelectorAll('.lbw-nb-item').length, title:(document.querySelector('.lbw-nb-item b')||{}).textContent||'', sub:document.getElementById('lbwNbSub').textContent, mdDis:document.querySelector('[data-nb="export-md"]').disabled}; })()`);
check('搜索“速率”：只保留 1 页速率实验，副标题显示匹配 1 页，导出可用', s2.items === 1 && /化学反应速率/.test(s2.title) && /匹配 1 页/.test(s2.sub) && !s2.mdDis, JSON.stringify(s2).slice(0, 240));
const s2b = await evaluate(`(function(){ var inp=document.getElementById('lbwNbSearch'); inp.value='不存在的关键词xyz'; inp.dispatchEvent(new Event('input',{bubbles:true})); return {items:document.querySelectorAll('.lbw-nb-item').length, empty:(document.querySelector('.lbw-nb-empty-idx')||{}).textContent||'', sub:document.getElementById('lbwNbSub').textContent, mdDis:document.querySelector('[data-nb="export-md"]').disabled, csvDis:document.querySelector('[data-nb="export-csv"]').disabled}; })()`);
check('搜索无结果：显示“没有匹配…清空搜索”，匹配 0 页，两个导出按钮禁用', s2b.items === 0 && /没有匹配「不存在的关键词xyz」/.test(s2b.empty) && /匹配 0 页/.test(s2b.sub) && s2b.mdDis && s2b.csvDis, JSON.stringify(s2b).slice(0, 300));
const s3 = await evaluate(`(function(){ var inp=document.getElementById('lbwNbSearch'); inp.value=''; inp.dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('[data-nb-filter="chem"]').click(); return {items:document.querySelectorAll('.lbw-nb-item').length, title:(document.querySelector('.lbw-nb-item b')||{}).textContent||'', sub:document.getElementById('lbwNbSub').textContent, mdTitle:document.querySelector('[data-nb="export-md"]').title, csvTitle:document.querySelector('[data-nb="export-csv"]').title, mdDis:document.querySelector('[data-nb="export-md"]').disabled}; })()`);
check('清空搜索后切“化学”筛选：只剩 1 页速率实验，副标题“筛选 1 页”，导出按钮标题注明只导出当前筛选 1 页', s3.items === 1 && /化学反应速率/.test(s3.title) && /筛选 1 页/.test(s3.sub) && /仅导出当前筛选的 1 页/.test(s3.mdTitle) && /不是全部 3 页/.test(s3.mdTitle) && /仅导出当前筛选的 1 页/.test(s3.csvTitle) && !s3.mdDis, JSON.stringify(s3).slice(0, 340));
const exp = await evaluate(`(function(){ window.__dl=[]; window.__origDl=LabBenchNotebook.download; LabBenchNotebook.download=function(name,text,mime){ window.__dl.push({name:name,text:text,mime:mime}); return true; }; document.querySelector('[data-nb="export-md"]').click(); var r={dl:window.__dl.slice(), toast:document.querySelector('#lbwToast').textContent}; document.querySelector('[data-nb="export-csv"]').click(); r.dl=window.__dl.slice(); r.toast2=document.querySelector('#lbwToast').textContent; LabBenchNotebook.download=window.__origDl; return r; })()`);
check('按当前筛选导出：Markdown 与 CSV 文件名带“-筛选”，内容只含 1 页速率实验、不含色素实验，toast 报“当前筛选的 1 页”', exp.dl.length === 2 && /-筛选\.md$/.test(exp.dl[0].name) && /-筛选\.csv$/.test(exp.dl[1].name) && /化学反应速率/.test(exp.dl[0].text) && !/色素的提取和分离/.test(exp.dl[0].text) && /化学反应速率/.test(exp.dl[1].text) && !/色素的提取和分离/.test(exp.dl[1].text) && /当前筛选的 1 页/.test(exp.toast) && /当前筛选的 1 页/.test(exp.toast2), JSON.stringify({ names: exp.dl.map(x => x.name), toast: exp.toast, len: exp.dl.map(x => x.text.length) }).slice(0, 320));
await evaluate(`document.querySelector('[data-nb-filter="all"]').click(); document.querySelector('.lbw-nbp-hist button') ? null : null; true`); await sleep(220);
await evaluate(`(function(){ var items=document.querySelectorAll('.lbw-nb-item'); if(items.length>=3) items[0].click(); return true; })()`); await sleep(240);

/* 8. 移动端 390×844：记录本搜索、历史记录条与书页不溢出 */
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
await evaluate(`LabBenchWork.resize(); true`); await sleep(450);
const mob = await evaluate(`(function(){ var book=document.querySelector('.lbw-nb-book'), paper=document.querySelector('.lbw-nb-paper'), inp=document.getElementById('lbwNbSearch'), hist=document.querySelector('.lbw-nbp-hist'); var r=book.getBoundingClientRect(); return {vw:window.innerWidth, bookW:Math.round(r.width), left:Math.round(r.left), paperOverflow:paper.scrollWidth-paper.clientWidth, searchW:inp?Math.round(inp.getBoundingClientRect().width):0, searchVal:inp?inp.value:'', histBtn:hist?hist.querySelectorAll('button').length:0, listDir:getComputedStyle(document.querySelector('.lbw-nb-list')).flexDirection}; })()`);
check('移动端 390×844 记录本：书页不溢出、搜索框在目录内、当前页显示 1 个历史记录按钮', mob.vw === 390 && mob.bookW <= 384 && mob.left >= 0 && mob.left + mob.bookW <= 390 && mob.paperOverflow <= 2 && mob.searchW > 150 && mob.histBtn === 1 && mob.listDir === 'row', JSON.stringify(mob));
await shot('09-notebook-mobile-search-history');

const pngs = fs.readdirSync(OUT).filter(f => f.endsWith('.png'));
report.errors = errors.slice(); report.jsErrorCount = errors.length;
check('全程零 JS 错误 / 零未捕获异常', errors.length === 0, JSON.stringify(errors.slice(0, 6)));
check('实拍脚本记录 9 张过程截图', pngs.length >= 9, pngs.join(', '));
report.fail = fail.slice(); report.pass = Object.keys(report.checks).length - fail.length; report.total = Object.keys(report.checks).length;
fs.writeFileSync(path.join(OUT, 'round18-bench-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, total: report.total, jsErrorCount: report.jsErrorCount, fail: report.fail, pngs: pngs.length }, null, 2));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
process.exit(fail.length ? 1 : 0);
