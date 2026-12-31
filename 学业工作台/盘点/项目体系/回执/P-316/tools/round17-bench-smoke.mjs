/* round17-bench-smoke.mjs — P-316 第十七轮真实 Edge 冒烟：酸碱中和滴定、过氧化氢酶对比、记录本操作时间线与学科筛选 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round17-bench'));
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
const PORT = 10920 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-labbw17-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 280000);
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
  await mouse('mouseReleased', to.x, to.y, { clickCount: 1, buttons: 0 }); await sleep(520);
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
report.states.boot = await evaluate(`({ready:${ready}, work: !!window.LabBenchWork, nb: !!window.LabBenchNotebook, nbVer: window.LabBenchNotebook && LabBenchNotebook.version, models: LabBenchModels.ids().length, recipes: LabBenchRecipes.ids().length})`);
check('页面加载：52 个物件模型 / 29 个配方，记录本数据层 v1.1.0', report.states.boot.work && report.states.boot.nb && report.states.boot.nbVer === '1.1.0' && report.states.boot.models === 52 && report.states.boot.recipes === 29, JSON.stringify(report.states.boot));
await evaluate(`LabBenchNotebook.clear(); true`);

/* 1. 化学滴定实验：进入工位，验证 6 张卡与滴定台物件 */
await evaluate(`FullLabFP3D.openStation('bench'); true`); await sleep(900);
await clickGate();
const bs = await evaluate(`LabBenchWork.state()`);
check('化学中央实验台：7 张实验卡含酸碱中和滴定与反应速率，环境 chem|bench', bs.mainOn && bs.tasks.length === 7 && bs.tasks.some(t => t.id === 'chem-bench-titration') && bs.tasks.some(t => t.id === 'chem-bench-rate') && bs.geom.envKey === 'chem|bench', JSON.stringify(bs.tasks.map(t => t.id)));
await evaluate(`document.querySelector('[data-task="chem-bench-titration"]').click(); true`); await sleep(680);
const ts0 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {task:s.task, objs:s.objects.map(o=>o.uid), reads:document.querySelector('#lbwReads').innerText, hint:document.querySelector('#lbwStepText').textContent, dots:document.querySelectorAll('#lbwDots i').length}; })()`);
check('滴定实验初始：滴定台/碱式滴定管/锥形瓶/酚酞就位，6 步首步为“锥形瓶拖到滴定台”', ts0.task === 'chem-bench-titration' && ['stand', 'burette', 'flask', 'phenol'].every(u => ts0.objs.includes(u)) && /拖到滴定台/.test(ts0.hint) && ts0.dots === 6 && /未调零/.test(ts0.reads), JSON.stringify(ts0).slice(0, 360));
await shot('01-titration-start', 4600);

/* 2. 实际拖放：锥形瓶→滴定台；跳步点滴定被拦截 */
const tp = await evaluate(`({flask:LabBenchWork.center('flask'), stand:LabBenchWork.center('stand'), phenol:LabBenchWork.center('phenol'), burette:LabBenchWork.center('burette')})`);
await dragTo(tp.flask, tp.stand);
const placed = await evaluate(`(function(){ var s=LabBenchWork.state(); return {flask:s.objects.find(o=>o.uid==='flask'), steps:s.steps.map(x=>x.done), last:document.querySelector('#lbwLast').textContent, chips:document.querySelectorAll('.lbw-phen-chip').length}; })()`);
check('拖锥形瓶到滴定台：锥形瓶吸附到滴定管下方、第 1 步完成、最近操作记录就位提示', placed.steps[0] && placed.last.includes('瓶口正对') && Math.abs(placed.flask.x + 0.34) < 0.02 && placed.chips === 0, JSON.stringify(placed).slice(0, 320));
await evaluate(`LabBenchWork.act('burette','fast'); true`); await sleep(220);
const early = await evaluate(`(function(){ var s=LabBenchWork.state(); return {step1:s.steps[1].done, last:document.querySelector('#lbwLast').textContent, toast:(document.querySelector('#lbwToast')||{}).textContent||'', ops:s.ops}; })()`);
check('跳步拦截：未检查润洗/调零就点滴定，提示先检查并记入操作记录，不推进步骤', !early.step1 && /先检查/.test(early.last) && early.ops >= 2, JSON.stringify(early).slice(0, 300));

/* 3. 检查润洗、装液调零、拖酚酞到锥形瓶 */
await evaluate(`LabBenchWork.select('burette'); LabBenchWork.act('burette','check'); true`); await sleep(220);
await evaluate(`LabBenchWork.act('burette','zero'); true`); await sleep(240);
const zero = await evaluate(`(function(){ var s=LabBenchWork.state(); return {reads:document.querySelector('#lbwReads').innerText, step2:s.steps[2].done, bubbleChip:document.querySelectorAll('.lbw-phen-chip').length}; })()`);
check('检查润洗并装液排气调零：初读数 0.00 mL、第 3 步完成', zero.step2 && /0\.00 mL/.test(zero.reads) && /消耗 NaOH 标准液/.test(zero.reads), JSON.stringify(zero.reads).slice(0, 260));
const ph = await evaluate(`({phenol:LabBenchWork.center('phenol'), flask:LabBenchWork.center('flask')})`);
await dragTo(ph.phenol, ph.flask);
const ind = await evaluate(`(function(){ var s=LabBenchWork.state(); return {step3:s.steps[3].done, tag:[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent).filter(x=>/锥形瓶|酚酞/.test(x)), reads:document.querySelector('#lbwReads').innerText}; })()`);
check('拖酚酞滴瓶到锥形瓶：滴加 2 滴酚酞，第 4 步完成、溶液仍无色', ind.step3 && /无色/.test(ind.reads) && ind.tag.some(x => /已加酚酞/.test(x)), JSON.stringify(ind).slice(0, 300));

/* 4. 滴定：19.00 mL 无色 → 20.00 mL 仍无色 → 半滴 20.04 mL 浅粉红终点 */
await evaluate(`LabBenchWork.act('burette','fast'); true`); await sleep(300);
const near = await evaluate(`(function(){ var s=LabBenchWork.state(); return {chips:[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent), reads:document.querySelector('#lbwReads').innerText, last:document.querySelector('#lbwLast').textContent}; })()`);
check('逐滴加入至 19.00 mL：出现“仍为无色·接近终点”浮签与读数 19.00 mL', near.chips.some(x => /接近终点/.test(x)) && /19\.00 mL/.test(near.reads) && /改为缓慢/.test(near.last), JSON.stringify(near).slice(0, 380));
await shot('02-titration-near-endpoint');
for (let i = 0; i < 4; i++) { await evaluate(`LabBenchWork.act('burette','slow'); true`); await sleep(240); }
const at20 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {chips:[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent), last:document.querySelector('#lbwLast').textContent, step4:s.steps[4].done}; })()`);
check('缓慢逐滴加至 20.00 mL：仍无色、提示改用半滴、尚未到终点', !at20.step4 && /20\.00 mL/.test(at20.last) && /半滴/.test(at20.last) && at20.chips.some(x => /接近终点/.test(x)), JSON.stringify(at20).slice(0, 300));
await evaluate(`LabBenchWork.act('burette','half'); true`); await sleep(420);
const endp = await evaluate(`(function(){ var s=LabBenchWork.state(); return {done:s.steps.slice(0,5).map(x=>x.done), pulse:s.geom.pulse, phen:s.geom.phenomena, chips:[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent), reads:document.querySelector('#lbwReads').innerText, res:document.querySelector('#lbwResult').innerText, ops:s.ops, last:document.querySelector('#lbwLast').textContent}; })()`);
check('半滴加入至 20.04 mL：溶液浅粉红、气泡/终点现象浮签、步骤 1–5 全完成、结论给出 c(HCl)=0.1002 mol/L 与 +0.2%', endp.done.every(Boolean) && endp.pulse === 'flask' && endp.chips.some(x => /浅粉红色/.test(x)) && endp.chips.some(x => /尖嘴无气泡/.test(x)) && /0\.1002 mol\/L/.test(endp.res) && /\+0\.2%/.test(endp.res) && /半滴加入/.test(endp.last), JSON.stringify({ chips: endp.chips, pulse: endp.pulse, ops: endp.ops }).slice(0, 420));
await shot('03-titration-endpoint');

/* 5. 记入记录本：操作时间线、过滤、导出 */
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(650);
const nb1 = await evaluate(`(function(){ var s=LabBenchWork.state(), page=document.querySelector('#lbwNbPage'); return {open:s.notebook.open, count:LabBenchNotebook.count(), title:(document.querySelector('.lbw-nbp-title')||{}).textContent||'', pageText:page.innerText, opsItems:document.querySelectorAll('.lbw-nbp-ops li').length, opsText:(document.querySelector('.lbw-nbp-ops')||{}).innerText||'', filters:document.querySelectorAll('[data-nb-filter]').length, idx:document.querySelectorAll('.lbw-nb-item').length, badge:document.querySelector('#lbwNbCount').textContent, md:LabBenchNotebook.markdown(), csv:LabBenchNotebook.csv()}; })()`);
check('滴定记入记录本：自动翻开第 1 页，含自动操作时间线（≥6 条、含半滴加入与浅粉红）、4 个学科筛选按钮', nb1.open && nb1.count === 1 && /酸碱中和滴定/.test(nb1.title) && nb1.opsItems >= 6 && /半滴加入/.test(nb1.opsText) && /浅粉红/.test(nb1.opsText) && /0\.1002/.test(nb1.pageText) && /操作记录/.test(nb1.md) && /半滴加入/.test(nb1.md) && /操作记录/.test(nb1.csv) && nb1.filters === 4 && nb1.idx === 1 && nb1.badge === '1', JSON.stringify({ opsItems: nb1.opsItems, filters: nb1.filters, badge: nb1.badge, title: nb1.title }).slice(0, 320));
await shot('04-notebook-titration-page');
await evaluate(`(function(){ var o=document.querySelector('.lbw-nbp-ops'); if(o) o.scrollIntoView({block:'center'}); return true; })()`); await sleep(220);
await shot('05-notebook-ops-timeline');
const nbf = await evaluate(`(function(){ document.querySelector('[data-nb-filter="bio"]').click(); var bio={items:document.querySelectorAll('.lbw-nb-item').length, empty:(document.querySelector('.lbw-nb-empty-idx')||{}).textContent||'', sub:document.getElementById('lbwNbSub').textContent}; document.querySelector('[data-nb-filter="chem"]').click(); var chem={items:document.querySelectorAll('.lbw-nb-item').length, on:(document.querySelector('[data-nb-filter="chem"]')||{}).className, sub:document.getElementById('lbwNbSub').textContent}; document.querySelector('[data-nb-filter="all"]').click(); return {bio:bio, chem:chem, itemsAll:document.querySelectorAll('.lbw-nb-item').length}; })()`);
check('学科筛选：切“生物”显示该学科暂无记录，切“化学”只剩 1 条且副标题显示筛选 1 页，切回“全部”恢复', nbf.bio.items === 0 && /该学科还没有记录/.test(nbf.bio.empty) && /筛选 0 页/.test(nbf.bio.sub) && nbf.chem.items === 1 && /筛选 1 页/.test(nbf.chem.sub) && nbf.itemsAll === 1, JSON.stringify(nbf).slice(0, 360));
await evaluate(`document.querySelector('[data-nb="close"]').click(); true`); await sleep(280);
await evaluate(`LabBenchWork.leave(); true`); await sleep(480);

/* 6. 生物准备室：四孔试管架 + 过氧化氢分解对比 */
await evaluate(`FullLabFP3D.switch('bio'); true`);
await waitFor('FullLabFP3D.state().subject === "bio" && FullLabFP3D.state().open'); await sleep(700);
await evaluate(`FullLabFP3D.openStation('prep'); true`); await sleep(800);
await clickGate();
const bp = await evaluate(`LabBenchWork.state()`);
check('生物准备室：5 张实验卡含过氧化氢不同条件分解与绿叶色素提取分离，环境 bio|prep', bp.mainOn && bp.tasks.length === 5 && bp.tasks.some(t => t.id === 'bio-prep-catalase') && bp.tasks.some(t => t.id === 'bio-prep-pigment') && bp.geom.envKey === 'bio|prep', JSON.stringify(bp.tasks.map(t => t.id)));
await evaluate(`document.querySelector('[data-task="bio-prep-catalase"]').click(); true`); await sleep(680);
const cat0 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {objs:s.objects.map(o=>o.uid), hint:document.querySelector('#lbwStepText').textContent, chips:document.querySelectorAll('.lbw-phen-chip').length, dots:document.querySelectorAll('#lbwDots i').length}; })()`);
check('过氧化氢实验初始：四孔试管架 4 支试管、水浴锅、FeCl₃ 与肝脏研磨液滴瓶就位，5 步', ['rack', 't1', 't2', 't3', 't4', 'bath', 'fe', 'liver'].every(u => cat0.objs.includes(u)) && /2 号试管/.test(cat0.hint) && cat0.chips === 0 && cat0.dots === 5, JSON.stringify(cat0).slice(0, 340));
await shot('06-catalase-start');
const bc = await evaluate(`({t2:LabBenchWork.center('t2'), bath:LabBenchWork.center('bath'), t3:LabBenchWork.center('t3'), t4:LabBenchWork.center('t4'), fe:LabBenchWork.center('fe'), liver:LabBenchWork.center('liver')})`);
await dragTo(bc.t2, bc.bath);
const bathDrop = await evaluate(`(function(){ var s=LabBenchWork.state(); return {steps:s.steps.map(x=>x.done), objs:s.objects.map(o=>o.uid), pulse:s.geom.pulse, phen:s.geom.phenomena, chips:[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent), tag:[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent).filter(x=>/水浴|2号/.test(x))}; })()`);
check('拖 2 号试管入 90℃ 水浴：试管收入水浴锅、水浴锅脉冲、出现“2号受热：少量气泡”浮签', bathDrop.steps[0] && !bathDrop.objs.includes('t2') && bathDrop.phen.some(x => /^bath:.*少量气泡/.test(x)) && bathDrop.chips.some(x => /2号受热/.test(x)) && bathDrop.tag.some(x => /2 号在浴/.test(x)), JSON.stringify({ steps: bathDrop.steps, phen: bathDrop.phen, tag: bathDrop.tag }).slice(0, 380));
await evaluate(`LabBenchWork.act('t1','observe'); true`); await sleep(240);
const bc2 = await evaluate(`({t3:LabBenchWork.center('t3'), t4:LabBenchWork.center('t4'), fe:LabBenchWork.center('fe'), liver:LabBenchWork.center('liver')})`);
await dragTo(bc2.fe, bc2.t3);
await dragTo(bc2.liver, bc2.t4);
const cat1 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {steps:s.steps.map(x=>x.done), chips:[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent), reads:document.querySelector('#lbwReads').innerText, res:document.querySelector('#lbwResult').innerText, ops:s.ops}; })()`);
check('常温对照 + FeCl₃ + 肝脏研磨液：4 支试管与对照共 5 个现象浮签，结论“4号＞3号＞2号＞1号 / 酶具有高效性”', cat1.steps.slice(0, 4).every(Boolean) && cat1.chips.length === 5 && cat1.chips.some(x => /大量气泡/.test(x)) && cat1.chips.some(x => /较多气泡/.test(x)) && cat1.chips.some(x => /几乎无气泡/.test(x)) && /4\s*号＞3\s*号＞2\s*号＞1\s*号/.test(cat1.res) && /高效性/.test(cat1.res), JSON.stringify({ chips: cat1.chips, steps: cat1.steps }).slice(0, 420));
await shot('07-catalase-phenomena');
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(650);
const nb2 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {open:s.notebook.open, count:LabBenchNotebook.count(), items:document.querySelectorAll('.lbw-nb-item').length, title:(document.querySelector('.lbw-nbp-title')||{}).textContent||'', opsText:(document.querySelector('.lbw-nbp-ops')||{}).innerText||'', badge:document.querySelector('#lbwNbCount').textContent}; })()`);
check('过氧化氢实验记入记录本：自动翻开第 2 页（P.02），自动带出 4 分钟操作时间线', nb2.open && nb2.count === 2 && nb2.items === 2 && /过氧化氢/.test(nb2.title) && /水浴/.test(nb2.opsText) && /肝脏研磨液/.test(nb2.opsText) && nb2.badge === '2', JSON.stringify({ count: nb2.count, title: nb2.title, badge: nb2.badge }).slice(0, 260));
await evaluate(`document.querySelector('[data-nb-filter="bio"]').click(); true`); await sleep(240);
const bioFilter = await evaluate(`(function(){ return {items:document.querySelectorAll('.lbw-nb-item').length, no:(document.querySelector('.lbw-nb-item .no')||{}).textContent||'', title:(document.querySelector('.lbw-nb-item b')||{}).textContent||'', sub:document.getElementById('lbwNbSub').textContent, bioOn:document.querySelector('[data-nb-filter="bio"]').classList.contains('on')}; })()`);
check('记录本切“生物”筛选：只显示 P.02 过氧化氢实验，页码保持全局编号，副标题显示筛选 1 页', bioFilter.items === 1 && bioFilter.no === 'P.02' && /过氧化氢/.test(bioFilter.title) && bioFilter.bioOn && /筛选 1 页/.test(bioFilter.sub), JSON.stringify(bioFilter).slice(0, 260));

/* 7. 移动端 390×844：记录本与筛选条不横向溢出 */
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
await evaluate(`LabBenchWork.resize(); true`); await sleep(450);
const mob = await evaluate(`(function(){ var book=document.querySelector('.lbw-nb-book'), paper=document.querySelector('.lbw-nb-paper'), fl=document.getElementById('lbwNbFilter'); var r=book.getBoundingClientRect(); return {vw:window.innerWidth, bookW:Math.round(r.width), left:Math.round(r.left), paperOverflow:paper.scrollWidth-paper.clientWidth, listDir:getComputedStyle(document.querySelector('.lbw-nb-list')).flexDirection, filterH:Math.round(fl.getBoundingClientRect().height), filterBtn:fl.querySelectorAll('button').length}; })()`);
check('移动端 390×844 记录本：书页不超出视口、无横向溢出、筛选条与目录横排可见', mob.vw === 390 && mob.bookW <= 384 && mob.left >= 0 && mob.left + mob.bookW <= 390 && mob.paperOverflow <= 2 && mob.listDir === 'row' && mob.filterBtn === 4 && mob.filterH > 20 && mob.filterH < 80, JSON.stringify(mob));
await shot('08-notebook-mobile-filter');
await evaluate(`(function(){ document.querySelector('[data-nb-filter="all"]').click(); return true; })()`); await sleep(200);
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await evaluate(`LabBenchWork.resize(); true`); await sleep(300);

const pngs = fs.readdirSync(OUT).filter(f => f.endsWith('.png'));
report.errors = errors.slice(); report.jsErrorCount = errors.length;
check('全程零 JS 错误 / 零未捕获异常', errors.length === 0, JSON.stringify(errors.slice(0, 6)));
check('实拍脚本记录 8 张过程截图', pngs.length >= 8, pngs.join(', '));
report.fail = fail.slice(); report.pass = Object.keys(report.checks).length - fail.length; report.total = Object.keys(report.checks).length;
fs.writeFileSync(path.join(OUT, 'round17-bench-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, total: report.total, jsErrorCount: report.jsErrorCount, fail: report.fail, pngs: pngs.length }, null, 2));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
process.exit(fail.length ? 1 : 0);
