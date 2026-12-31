/* round16-bench-smoke.mjs — P-316 第十六轮真实 Edge 冒烟：信息布局、现象标签与脉冲、纸质实验记录本（自动翻开/编辑持久/翻页/删除/移动端） */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round16-bench'));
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
const PORT = 10810 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-labbw16-' + Date.now());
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
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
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
const key = async (code, k) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k, windowsVirtualKeyCode: code === 'Escape' ? 27 : 87 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: code === 'Escape' ? 27 : 87 }); await sleep(220); };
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
report.states.boot = await evaluate(`({ready:${ready}, work: !!window.LabBenchWork, nb: !!window.LabBenchNotebook, nbv: !!window.LabBenchNotebookView, models: LabBenchModels.ids().length, recipes: LabBenchRecipes.ids().length})`);
check('页面加载：记录本数据层与视图已注入，46 模型 / 25 配方不变', report.states.boot.work && report.states.boot.nb && report.states.boot.nbv && report.states.boot.models === 46 && report.states.boot.recipes === 25, JSON.stringify(report.states.boot));
await evaluate(`LabBenchNotebook.clear(); true`);

/* 1. 化学中央实验台：检查新布局（无左上角浮层、步骤进度点、记录本入口计数 0） */
await evaluate(`FullLabFP3D.openStation('bench'); true`); await sleep(900);
await clickGate();
await evaluate(`document.querySelector('[data-task="chem-bench-equilibrium"]').click(); true`); await sleep(650);
const layout = await evaluate(`(function(){ var dots=[].map.call(document.querySelectorAll('#lbwDots i'), function(x){return x.className;}); return {open:LabBenchWork.state().open, mainOn:LabBenchWork.state().mainOn, tip:!!document.querySelector('.lbw-tip'), dots:dots, nbBtn:!!document.querySelector('[data-lbw="notebook"]'), nbCount:(document.querySelector('#lbwNbCount')||{}).textContent, hint:document.querySelector('#lbwStepText').textContent, inset:!!document.querySelector('#lbwInset'), phen:document.querySelectorAll('.lbw-phen-chip').length}; })()`);
check('布局整理：移除左上角浮层，步骤栏出现 4 个进度点（首个为当前步），顶栏出现记录本入口计数 0', layout.open && layout.mainOn && !layout.tip && layout.dots.length === 4 && /cur/.test(layout.dots[0]) && layout.nbBtn && layout.nbCount === '0' && layout.phen === 0, JSON.stringify(layout));
await shot('01-layout-equil-start');

/* 1.5 通用反应现象：旧配方只写数据标志也会自动浮现“生成沉淀”标签 */
await evaluate(`document.querySelector('[data-task="chem-bench-mix"]').click(); true`); await sleep(480);
await evaluate(`LabBenchWork.act('b_cuso4','pour'); true`); await sleep(180);
await evaluate(`LabBenchWork.act('b_naoh','pour'); true`); await sleep(260);
const autoPh = await evaluate(`(function(){ var s=LabBenchWork.state(); return {phen:s.geom.phenomena, chips:[].map.call(document.querySelectorAll('.lbw-phen-chip'), function(x){return x.textContent;}), reads:document.querySelector('#lbwReads').innerText}; })()`);
check('通用现象扫描：试剂混合生成 Cu(OH)₂ 蓝色沉淀时，烧杯自动出现“生成沉淀”浮签并写入右栏现象', autoPh.chips.some(x => /生成沉淀/.test(x)) && autoPh.phen.some(x => /沉淀/.test(x)) && /生成沉淀/.test(autoPh.reads), JSON.stringify(autoPh).slice(0, 300));
await evaluate(`document.querySelector('[data-task="chem-bench-equilibrium"]').click(); true`); await sleep(520);

/* 2. 拖 FeCl3 到②号试管：出现现象标签 + 右栏现象行 + 绿色脉冲光环 */
const ep = await evaluate(`({fecl3: LabBenchWork.center('b_fecl3'), t2: LabBenchWork.center('t2'), t1: LabBenchWork.center('t1'), t3: LabBenchWork.center('t3'), kscn: LabBenchWork.center('b_kscn'), naoh: LabBenchWork.center('b_naoh')})`);
await dragTo(ep.fecl3, ep.t2, true);
await mouse('mouseReleased', ep.t2.x, ep.t2.y, { clickCount: 1, buttons: 0 });
await sleep(150);
const ph1 = await evaluate(`(function(){ var s=LabBenchWork.state(); var chips=[].map.call(document.querySelectorAll('.lbw-phen-chip'), function(x){return {t:x.textContent, l:x.style.left, top:x.style.top, d:x.style.display};}); return {pulse:s.geom.pulse, phen:s.geom.phenomena, chips:chips, row:(document.querySelector('#lbwReads .lbw-phen-list')||{}).innerText||'', dots:[].map.call(document.querySelectorAll('#lbwDots i'), function(x){return x.className;})}; })()`);
check('加 FeCl₃ 后：②号试管出现“暗红加深”现象标签（紫色浮签）与右栏现象行，台面闪绿色脉冲，步骤点 2 变当前', ph1.pulse === 't2' && ph1.phen.some(x => /^t2:.*暗红/.test(x)) && ph1.chips.some(c => /暗红/.test(c.t) && c.d === 'block') && /暗红加深/.test(ph1.row) && /cur/.test(ph1.dots[1]), JSON.stringify(ph1).slice(0, 500));
await shot('02-phenomenon-chip-pulse');

/* 3. 完成③号 KSCN、①号 NaOH：三支试管现象标签 + 试管架对照标签 + 结论 */
await evaluate(`LabBenchWork.act('b_kscn','dropT3'); true`); await sleep(260);
await evaluate(`LabBenchWork.act('b_naoh','dropT1'); true`); await sleep(420);
const ph2 = await evaluate(`(function(){ var s=LabBenchWork.state(); var chips=[].map.call(document.querySelectorAll('.lbw-phen-chip'), function(x){return x.textContent;}); return {phen:s.geom.phenomena, chips:chips, reads:document.querySelector('#lbwReads').innerText, res:document.querySelector('#lbwResult').innerText, steps:s.steps.map(x=>x.done)}; })()`);
check('三支试管操作完成：出现暗红/深红/红褐色沉淀/对照 4 个现象标签，右栏现象与结论完整', ph2.chips.length === 4 && ph2.chips.some(x => /暗红/.test(x)) && ph2.chips.some(x => /深红/.test(x)) && ph2.chips.some(x => /红褐色/.test(x)) && ph2.chips.some(x => /对照/.test(x)) && /红褐色/.test(ph2.reads) && /勒夏特列/.test(ph2.res) && ph2.steps.slice(0, 3).every(Boolean), JSON.stringify({ chips: ph2.chips, steps: ph2.steps }));
await shot('03-phenomenon-all');

/* 4. 点「记入记录本」：本子自动翻开到新页，页内包含目的/步骤/现象/读数/结论，可编辑“我的记录”自动保存 */
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(620);
const nbOpen = await evaluate(`(function(){ var s=LabBenchWork.state(), el=document.querySelector('#lbwNb'); return {over:!!(el&&el.classList.contains('on')), nb:s.notebook, count:LabBenchNotebook.count(), title:(document.querySelector('.lbw-nbp-title')||{}).textContent||'', pageText:document.querySelector('#lbwNbPage').innerText, stamp:(document.querySelector('.lbw-nbp-stamp')||{}).textContent||'', idx:document.querySelectorAll('.lbw-nb-item').length, okSteps:document.querySelectorAll('.lbw-nbp-steps li.ok').length, hasNote:!!document.getElementById('lbwNbNote'), badge:document.querySelector('#lbwNbCount').textContent, sub:document.getElementById('lbwNbSub').textContent}; })()`);
check('记入记录本后本子自动翻开第 1 页：标题/目的/4 步打勾/现象/读数/结论/已记录印章齐全', nbOpen.over && nbOpen.nb.open && nbOpen.nb.count === 1 && nbOpen.count === 1 && /浓度对化学平衡/.test(nbOpen.title) && /实验目的/.test(nbOpen.pageText) && /暗红|红褐色/.test(nbOpen.pageText) && /FeCl₃/.test(nbOpen.pageText) && /勒夏特列/.test(nbOpen.pageText) && nbOpen.stamp === '已记录' && nbOpen.idx === 1 && nbOpen.okSteps === 4 && nbOpen.hasNote && nbOpen.badge === '1' && /共 1 页/.test(nbOpen.sub), JSON.stringify({ title: nbOpen.title, idx: nbOpen.idx, okSteps: nbOpen.okSteps, badge: nbOpen.badge, sub: nbOpen.sub }));
await shot('04-notebook-first-page');

const NOTE1 = '本次实验看到②③号颜色明显加深，①号出现红褐色沉淀；说明增大反应物浓度平衡正向移动，OH⁻ 消耗 Fe³⁺ 使平衡逆向移动。';
await evaluate(`(function(){ var t=document.getElementById('lbwNbNote'); t.focus(); t.value=${JSON.stringify(NOTE1)}; t.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
await sleep(220);
const note1 = await evaluate(`(function(){ var l=LabBenchNotebook.list()[0], raw=localStorage.getItem(LabBenchNotebook.key)||''; return {note:l.note, saved:(document.getElementById('lbwNbSaved')||{}).textContent, rawHas:raw.indexOf('红褐色沉淀')>=0}; })()`);
check('“我的记录”输入后自动保存：数据层与 localStorage 同步写入，状态显示已自动保存', note1.note === NOTE1 && /已自动保存/.test(note1.saved) && note1.rawHas, JSON.stringify({ saved: note1.saved, rawHas: note1.rawHas }).slice(0, 200));
await shot('05-notebook-note');

/* 5. 关闭、重开、Esc：关闭按钮与 Esc 都先关本子，不误退出实验台；重开后本子保留填写内容 */
await evaluate(`document.querySelector('[data-nb="close"]').click(); true`); await sleep(300);
const nbClosed = await evaluate(`(function(){ var s=LabBenchWork.state(), el=document.querySelector('#lbwNb'); return {open:el.classList.contains('on'), st:s.notebook.open, bench:s.open && s.mainOn}; })()`);
check('点「合上本子」关闭记录本，返回台面且未离开实验台', !nbClosed.open && !nbClosed.st && nbClosed.bench, JSON.stringify(nbClosed));
await evaluate(`document.querySelector('[data-lbw="notebook"]').click(); true`); await sleep(320);
const nbAgain = await evaluate(`(function(){ var t=document.getElementById('lbwNbNote'); return {val:t?t.value:'', open:document.querySelector('#lbwNb').classList.contains('on'), md:LabBenchNotebook.markdown(), csv:LabBenchNotebook.csv()}; })()`);
check('从顶栏重开记录本：仍显示第 1 页，反思文字与 Markdown/CSV 导出内容完整', nbAgain.open && nbAgain.val === NOTE1 && /我的记录/.test(nbAgain.md) && /红褐色沉淀/.test(nbAgain.md) && /测试|浓度对化学平衡/.test(nbAgain.csv), JSON.stringify({ open: nbAgain.open, valLen: nbAgain.val.length }).slice(0, 200));
await key('Escape', 'Escape'); await sleep(260);
const escRes = await evaluate(`(function(){ var s=LabBenchWork.state(); return {open:document.querySelector('#lbwNb').classList.contains('on'), bench:s.open && s.mainOn, nb:s.notebook.open}; })()`);
check('本子打开时按 Esc：只合上本子，实验台保持打开', !escRes.open && escRes.bench && !escRes.nb, JSON.stringify(escRes));

/* 6. 物理力学工位弹簧实验：原长与伸长现象标签、挂码后脉冲、4 钩码现象与记录本第 2 页、翻页与删除 */
await evaluate(`LabBenchWork.leave(); true`); await sleep(500);
await evaluate(`FullLabFP3D.switch('phy'); true`);
await waitFor('FullLabFP3D.state().subject === "phy" && FullLabFP3D.state().open'); await sleep(700);
await evaluate(`FullLabFP3D.openStation('mech'); true`); await sleep(800);
await clickGate();
await evaluate(`document.querySelector('[data-task="phy-mech-spring"]').click(); true`); await sleep(620);
await evaluate(`LabBenchWork.act('spring','zero'); true`); await sleep(180);
const sp0 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {phen:s.geom.phenomena, chips:[].map.call(document.querySelectorAll('.lbw-phen-chip'), function(x){return x.textContent;})}; })()`);
check('弹簧实验记录原长：弹簧架出现“原长 x₀ = 0.00 cm”现象标签', sp0.chips.some(x => /原长 x₀ = 0.00 cm/.test(x)) && sp0.phen.some(x => /x₀/.test(x)), JSON.stringify(sp0));
await evaluate(`LabBenchWork.act('spring','add'); true`); await sleep(160);
const sp1 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {pulse:s.geom.pulse, phen:s.geom.phenomena, chips:[].map.call(document.querySelectorAll('.lbw-phen-chip'), function(x){return x.textContent;}), dots:[].map.call(document.querySelectorAll('#lbwDots i'), function(x){return x.className;})}; })()`);
check('挂 1 个钩码：脉冲落在弹簧架，出现“指针下移 Δx = 2.00 cm”标签，步骤进度点变为 1 完成 1 当前', sp1.pulse === 'spring' && sp1.phen.some(x => /^spring:.*2\.00 cm/.test(x)) && /done/.test(sp1.dots[0]) && /cur/.test(sp1.dots[2]), JSON.stringify(sp1).slice(0, 400));
await shot('06-spring-phenomenon');
for (let i = 0; i < 3; i++) { await evaluate(`LabBenchWork.act('spring','add'); true`); await sleep(220); }
const sp4 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {phen:s.geom.phenomena, chips:[].map.call(document.querySelectorAll('.lbw-phen-chip'), function(x){return x.textContent;}), res:document.querySelector('#lbwResult').innerText}; })()`);
check('挂满 4 个钩码：弹簧架现象标签显示“Δx = 8.00 cm · k = 24.5 N/m”，结论含胡克定律', sp4.chips.some(x => /8\.00 cm/.test(x) && /24\.5 N\/m/.test(x)) && /胡克定律/.test(sp4.res), JSON.stringify(sp4.chips));
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(600);
const nb2 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {nb:s.notebook, items:[].map.call(document.querySelectorAll('.lbw-nb-item'), function(x){return {no:(x.querySelector('.no')||{}).textContent, title:(x.querySelector('b')||{}).textContent, on:x.classList.contains('on')};}), title:(document.querySelector('.lbw-nbp-title')||{}).textContent||'', pageText:document.querySelector('#lbwNbPage').innerText, badge:document.querySelector('#lbwNbCount').textContent}; })()`);
check('弹簧实验记入记录本：本子自动翻开第 2 页（P.02），目录两条且第 2 页为当前页', nb2.nb.open && nb2.nb.count === 2 && nb2.items.length === 2 && /P\.02/.test(nb2.items[0].no) && nb2.items[0].on && /弹簧/.test(nb2.title) && /8\.00 cm/.test(nb2.pageText) && /胡克定律/.test(nb2.pageText) && nb2.badge === '2', JSON.stringify({ items: nb2.items, title: nb2.title, badge: nb2.badge }));
const NOTE2 = '逐个加挂钩码时发现 Δx 与 F 成正比；第 4 个钩码后不再加挂，避免超过弹性限度。';
await evaluate(`(function(){ var t=document.getElementById('lbwNbNote'); t.value=${JSON.stringify(NOTE2)}; t.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
await sleep(220);
await shot('07-notebook-two-pages');

await evaluate(`(function(){ var items=document.querySelectorAll('.lbw-nb-item'); items[items.length-1].click(); return true; })()`); await sleep(300);
const flip = await evaluate(`(function(){ var el=document.querySelector('#lbwNbPage'); return {title:(document.querySelector('.lbw-nbp-title')||{}).textContent||'', note:(document.getElementById('lbwNbNote')||{}).value||'', no:(document.querySelector('.lbw-nbp-no')||{}).textContent||'', scrollW:el.scrollWidth, clientW:el.clientWidth}; })()`);
check('点目录切回第 1 页：显示平衡实验标题与反思原文，页码“第 1 页”，页面无横向溢出', /浓度对化学平衡/.test(flip.title) && flip.note === NOTE1 && /第 1 页/.test(flip.no) && flip.scrollW <= flip.clientW + 2, JSON.stringify({ title: flip.title, no: flip.no, scrollW: flip.scrollW, clientW: flip.clientW }));
await shot('08-notebook-page1');

await evaluate(`(function(){ var items=document.querySelectorAll('.lbw-nb-item'); items[0].click(); return true; })()`); await sleep(240);
await evaluate(`document.querySelector('[data-nb="del"]').click(); true`); await sleep(180);
const armed = await evaluate(`(function(){ var b=document.querySelector('[data-nb="del"]'); return {text:b.textContent, cls:b.className, count:LabBenchNotebook.count()}; })()`);
check('删除本页需二次确认：第一次点击按钮转为“确认删除”且页数不变', /再点一次确认删除本页/.test(armed.text) && /armed/.test(armed.cls) && armed.count === 2, JSON.stringify(armed));
await evaluate(`document.querySelector('[data-nb="del"]').click(); true`); await sleep(320);
const del = await evaluate(`(function(){ var l=LabBenchNotebook.list(); return {count:l.length, titles:l.map(x=>x.title), title:(document.querySelector('.lbw-nbp-title')||{}).textContent||'', note:(document.getElementById('lbwNbNote')||{}).value||'', badge:document.querySelector('#lbwNbCount').textContent, idx:document.querySelectorAll('.lbw-nb-item').length}; })()`);
check('再次点击删除本页：第 2 页被撕掉，剩 1 页并自动切回平衡实验页，目录与计数同步', del.count === 1 && /浓度对化学平衡/.test(del.title) && del.note === NOTE1 && del.idx === 1 && del.badge === '1', JSON.stringify({ count: del.count, title: del.title, badge: del.badge, idx: del.idx }));

/* 7. 移动端 390×844 记录本布局：目录横排、页面不横向溢出 */
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
await evaluate(`LabBenchWork.resize(); true`); await sleep(450);
const mob = await evaluate(`(function(){ var nb=document.querySelector('#lbwNb'), book=document.querySelector('.lbw-nb-book'), paper=document.querySelector('.lbw-nb-paper'); var r=book.getBoundingClientRect(); return {vw:window.innerWidth, bookW:Math.round(r.width), left:Math.round(r.left), paperOverflow:paper.scrollWidth - paper.clientWidth, barH:Math.round(document.querySelector('.lbw-nb-bar').getBoundingClientRect().height), listDir:getComputedStyle(document.querySelector('.lbw-nb-list')).flexDirection, idxCount:document.querySelectorAll('.lbw-nb-item').length}; })()`);
check('移动端 390×844 记录本：书页不超出视口、目录横排、页面无横向溢出', mob.vw === 390 && mob.bookW <= 384 && mob.left >= 0 && mob.left + mob.bookW <= 390 && mob.paperOverflow <= 2 && mob.listDir === 'row' && mob.idxCount === 1, JSON.stringify(mob));
await shot('09-notebook-mobile');
await key('Escape', 'Escape'); await sleep(260);
await evaluate(`LabBenchWork.leave(); true`); await sleep(450);

const pngs = fs.readdirSync(OUT).filter(f => f.endsWith('.png'));
report.errors = errors.slice(); report.jsErrorCount = errors.length;
check('全程零 JS 错误 / 零未捕获异常', errors.length === 0, JSON.stringify(errors.slice(0, 6)));
check('实拍脚本记录 9 张过程截图', pngs.length >= 9, pngs.join(', '));
report.fail = fail; report.pass = fail.length === 0;
fs.writeFileSync(path.join(OUT, 'round16-bench-smoke.json'), JSON.stringify(report, null, 2));
console.log((report.pass ? 'PASS' : 'FAIL') + ' ' + (Object.keys(report.checks).length - fail.length) + '/' + Object.keys(report.checks).length + ' · jsError ' + errors.length + (fail.length ? '\nFAILED: ' + fail.join(' | ') : ''));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
