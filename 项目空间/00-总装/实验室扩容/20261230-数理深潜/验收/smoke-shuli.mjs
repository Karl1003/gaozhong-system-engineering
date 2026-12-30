/* smoke-shuli.mjs — 数理深潜（函数动态台 + 运动与函数联动）真实 Edge 冒烟
 * 用法：node smoke-shuli.mjs <zones/lab 目录> <输出目录>
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
const LAB = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => { try { const u = new URL(req.url, 'http://127.0.0.1'); if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; } const fp = path.join(LAB, decodeURIComponent(u.pathname.replace(/^\/+/, ''))); if (!fp.startsWith(LAB)) { res.writeHead(403); res.end(); return; } const body = fs.readFileSync(fp); res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' }); res.end(body); } catch (e) { console.error('[http 404]', req.url, e.message); try { res.writeHead(404); res.end('not found'); } catch { /* already sent */ } } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9600 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-ldb-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,1000', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = l.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const events = { exceptions: [], consoleErrors: [], logErrors: [] };
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') events.exceptions.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.consoleErrors.push(m.params.args.map((a) => a.value || a.description || '').join(' ')); if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') events.logErrors.push((m.params.entry.url || '') + ' ' + m.params.entry.text); };
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; const timer = setTimeout(() => { pending.delete(id); rej(new Error('CDP timeout: ' + method)); }, 20000); pending.set(id, (m) => { clearTimeout(timer); m.error ? rej(new Error(method + ' ' + JSON.stringify(m.error))) : res(m.result); }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const goto = async (page) => { console.error('[goto]', page); const [pagePath, pageHash] = page.split('#'); await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(pagePath) + (pageHash ? '#' + pageHash : '') }); for (let i = 0; i < 80; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; } await sleep(900); console.error('[loaded]', page); };
const shot = async (name, full = false) => { let params = { format: 'png' }; if (full) { const m = await send('Page.getLayoutMetrics'); const w = Math.ceil(m.cssContentSize.width), h = Math.ceil(m.cssContentSize.height); await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: Math.min(2600, h), deviceScaleFactor: 1, mobile: false }); await sleep(250); params = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } }; } const s = await send('Page.captureScreenshot', params); fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64')); if (full) await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false }); };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false });
const report = { checks: {}, errors: {} };

/* 1. 数学页 #shuli */
await goto('数学演示.html#shuli');
await sleep(500);
report.checks.mathLoaded = await evaluate(`({ api:!!window.ShuliLab, draw:!!window.ShuliLabDraw, view:!!window.ShuliLabView, root:!!document.getElementById('sl-root'), tab:!!document.getElementById('mathTabShuli'), bridge:!!window.LabDataBridge, notebook:!!window.LabNotebook, mathFamily:!!window.MathFunctionFamily })`);
report.checks.mathOpen = await evaluate(`(function(){
  var root=document.getElementById('sl-root'), tab=document.getElementById('mathTabShuli');
  var cv=document.getElementById('sl-fn-canvas'), mv=document.getElementById('sl-mv-canvas');
  return {
    tabOn:tab.classList.contains('on'), rootOn:root.classList.contains('on'), active:root.getAttribute('data-sl-active'),
    otherVisible:Array.from(document.querySelectorAll('#view-math .math-module')).filter(function(s){ return s!==root && getComputedStyle(s).display!=='none'; }).length,
    famTabs:root.querySelectorAll('[data-sl-family]').length, curFam:ShuliLabView.state().family,
    formula:document.getElementById('sl-fn-formula').textContent, props:root.querySelectorAll('#sl-fn-props .sl-prop').length,
    fnCanvasW:cv.width, fnCanvasH:cv.height, mvCanvasW:mv.width, mvCanvasH:mv.height,
    tags:document.getElementById('sl-fn-tags').textContent, hash:location.hash,
    bridge:document.getElementById('sl-bridge-state').textContent
  };
})()`);
await shot('shuli-math-linear.png', true);
/* 切二次函数 */
await evaluate(`document.querySelector('[data-sl-family="quadratic"]').click(); 1`);
await sleep(700);
report.checks.mathQuadratic = await evaluate(`(function(){ return { fam:ShuliLabView.state().family, formula:document.getElementById('sl-fn-formula').textContent, std:document.getElementById('sl-fn-standard').textContent, props:document.querySelectorAll('#sl-fn-props .sl-prop').length, controls:document.querySelectorAll('#sl-fn-controls input[type=range]').length, pairHidden:document.getElementById('sl-pair-wrap').hidden }; })()`);
/* 拖动参数滑条 a */
await evaluate(`(function(){ var el=document.getElementById('sl-fn-a'); el.value='0'; el.dispatchEvent(new Event('input',{bubbles:true})); return 1; })()`);
await sleep(500);
report.checks.mathQuadraticDegenerate = await evaluate(`(function(){ return { a:ShuliLabView.state().params.a, warning:document.getElementById('sl-fn-warning').textContent, warnHidden:document.getElementById('sl-fn-warning').hidden }; })()`);
/* 恢复默认并切指数函数 + 反函数同屏 */
await evaluate(`document.getElementById('sl-fn-reset').click(); 1`);
await sleep(300);
await evaluate(`document.querySelector('[data-sl-family="exponential"]').click(); 1`);
await sleep(700);
report.checks.mathExpBeforePair = await evaluate(`(function(){ return { fam:ShuliLabView.state().family, pairWrapHidden:document.getElementById('sl-pair-wrap').hidden, formula:document.getElementById('sl-fn-formula').textContent }; })()`);
await evaluate(`(function(){ var c=document.getElementById('sl-pair'); c.click(); return 1; })()`);
await sleep(700);
report.checks.mathExpPair = await evaluate(`(function(){ return { pair:ShuliLabView.state().pair, tags:document.getElementById('sl-fn-tags').textContent, formula:document.getElementById('sl-fn-formula').textContent, props:Array.from(document.querySelectorAll('#sl-fn-props .sl-prop')).map(function(x){return x.textContent;}).join(' | ') }; })()`);
await shot('shuli-math-exponential-pair.png', true);
/* 描线动画按钮 */
await evaluate(`document.getElementById('sl-fn-anim').click(); 1`);
await sleep(150);
report.checks.mathAnim = await evaluate(`({ pressed:document.getElementById('sl-fn-anim').textContent })`);
await sleep(650);
/* 运动预设：先减速（折返点） */
await evaluate(`document.querySelector('[data-sl-preset="decel"]').click(); 1`);
await sleep(450);
report.checks.mvDecelPreset = await evaluate(`(function(){ var s=ShuliLabView.state(), sm=ShuliLab.motionSummary(s.motion); return { v0:s.motion.v0, a:s.motion.a, tMax:s.motion.tMax, xt:sm.xtType, vt:sm.vtType, turnTime:sm.turnTime, xFormula:sm.xFormula, vFormula:sm.vFormula, xf:document.getElementById('sl-mv-xformula').textContent, vf:document.getElementById('sl-mv-vformula').textContent, props:document.querySelectorAll('#sl-mv-props .sl-prop').length }; })()`);
/* 暂停播放，拖时间轴到 t=3：x=9m v=0 */
await evaluate(`(function(){ var p=document.getElementById('sl-mv-play'); if(p.getAttribute('aria-pressed')==='true') p.click(); var t=document.getElementById('sl-mv-time'); t.value='3'; t.dispatchEvent(new Event('input',{bubbles:true})); return 1; })()`);
await sleep(350);
report.checks.mvTime3 = await evaluate(`(function(){ var s=ShuliLabView.state(); return { t:s.t, mt:document.getElementById('sl-m-t').textContent, mx:document.getElementById('sl-m-x').textContent, mv:document.getElementById('sl-m-v').textContent, mk:document.getElementById('sl-m-kind').textContent, timeLbl:document.getElementById('sl-mv-time-lbl').textContent }; })()`);
/* 播放再暂停：时间前进 */
await evaluate(`document.getElementById('sl-mv-play').click(); 1`);
await sleep(450);
const playState = await evaluate(`({ playing:ShuliLabView.state().playing, t:ShuliLabView.state().t, btn:document.getElementById('sl-mv-play').textContent })`);
await evaluate(`document.getElementById('sl-mv-play').click(); 1`);
await sleep(150);
report.checks.mvPlay = playState;
/* 改 tMax / v0 滑条并切匀速预设 */
await evaluate(`document.querySelector('[data-sl-preset="uniform"]').click(); 1`);
await sleep(400);
report.checks.mvUniform = await evaluate(`(function(){ var s=ShuliLabView.state(), sm=ShuliLab.motionSummary(s.motion); return { v0:s.motion.v0, a:s.motion.a, xt:sm.xtType, vt:sm.vtType, xf:document.getElementById('sl-mv-xformula').textContent }; })()`);
/* 聚焦布局 */
await evaluate(`document.querySelector('[data-sl-focus="math"]').click(); 1`);
await sleep(350);
report.checks.focusMath = await evaluate(`(function(){ var r=document.getElementById('sl-root'); return { focus:r.getAttribute('data-sl-focus'), physDisplay:getComputedStyle(r.querySelector('.sl-card-phys')).display, mathDisplay:getComputedStyle(r.querySelector('.sl-card-math')).display, pressed:r.querySelector('[data-sl-focus="math"]').getAttribute('aria-pressed'), cols:getComputedStyle(r.querySelector('.sl-grid')).gridTemplateColumns }; })()`);
await evaluate(`document.querySelector('[data-sl-focus="all"]').click(); 1`);
await sleep(350);
report.checks.focusAll = await evaluate(`(function(){ var r=document.getElementById('sl-root'); return { focus:r.getAttribute('data-sl-focus'), physDisplay:getComputedStyle(r.querySelector('.sl-card-phys')).display, cols:getComputedStyle(r.querySelector('.sl-grid')).gridTemplateColumns }; })()`);
/* 保存记录本 + 全真记录 */
const beforeRec = await evaluate(`window.LabDataBridge && window.LabDataBridge.records3D ? window.LabDataBridge.records3D().length : -1`);
await evaluate(`document.getElementById('sl-save-notebook').click(); 1`);
await sleep(200);
report.checks.saveNotebook = await evaluate(`document.getElementById('sl-msg').textContent`);
await evaluate(`document.getElementById('sl-save-full').click(); 1`);
await sleep(250);
report.checks.saveFull = await evaluate(`(function(){ var recs=LabDataBridge.records3D(); var last=recs[0]||{}; return { before:${beforeRec}, after:recs.length, msg:document.getElementById('sl-msg').textContent, source:last.source, subject:last.subject, experiment:last.experiment, bridge:document.getElementById('sl-bridge-state').textContent, stored:(localStorage.getItem('wb-lab-3d-records-v1')||'').indexOf('shuli-lab')>=0 }; })()`);
/* 切走再切回 */
await evaluate(`document.querySelector('.subtab[data-math="trig"]').click(); 1`);
await sleep(350);
report.checks.mathAway = await evaluate(`({ rootOn:document.getElementById('sl-root').classList.contains('on'), tabOn:document.getElementById('mathTabShuli').classList.contains('on'), trigOn:document.getElementById('math-trig').classList.contains('on') })`);
await evaluate(`document.getElementById('mathTabShuli').click(); 1`);
await sleep(450);
report.checks.mathBack = await evaluate(`({ rootOn:document.getElementById('sl-root').classList.contains('on'), tabOn:document.getElementById('mathTabShuli').classList.contains('on'), trigOn:document.getElementById('math-trig').classList.contains('on'), hash:location.hash })`);
/* 刷新恢复：族 = exponential、pair = true */
report.checks.savedStateRaw = await evaluate(`localStorage.getItem('wb-shuli-v1')`);
await goto('数学演示.html#shuli');
await sleep(600);
report.checks.mathRestore = await evaluate(`(function(){ var s=ShuliLabView.state(); return { active:s.active, family:s.family, pair:s.pair, formula:document.getElementById('sl-fn-formula').textContent, tabsTag:document.getElementById('sl-fn-tags').textContent }; })()`);

/* 2. 物理页 #shuli */
await goto('物理演示.html#shuli');
await sleep(600);
report.checks.phyLoaded = await evaluate(`({ api:!!window.ShuliLab, draw:!!window.ShuliLabDraw, view:!!window.ShuliLabView, root:!!document.getElementById('sl-root'), tab:!!document.getElementById('phyTabShuli'), bridge:!!window.LabDataBridge })`);
report.checks.phyOpen = await evaluate(`(function(){
  var root=document.getElementById('sl-root'), tab=document.getElementById('phyTabShuli');
  var others=Array.from(document.querySelectorAll('#view-phy > div[id^="phy-"]')).filter(function(el){ return el!==root && getComputedStyle(el).display!=='none'; });
  return { tabOn:tab.classList.contains('on'), active:root.getAttribute('data-sl-active'), display:getComputedStyle(root).display, othersVisible:others.length, otherIds:others.map(function(x){return x.id;}), famTabs:root.querySelectorAll('[data-sl-family]').length, formula:document.getElementById('sl-fn-formula').textContent, mvCanvasW:document.getElementById('sl-mv-canvas').width, hash:location.hash };
})()`);
await shot('shuli-phy-motion.png', true);
await evaluate(`document.querySelector('[data-sl-preset="accel"]').click(); 1`);
await sleep(400);
report.checks.phyAccel = await evaluate(`(function(){ var s=ShuliLabView.state(), sm=ShuliLab.motionSummary(s.motion); return { fam:s.family, v0:s.motion.v0, a:s.motion.a, xt:sm.xtType, xf:document.getElementById('sl-mv-xformula').textContent }; })()`);
await evaluate(`document.getElementById('sl-save-full').click(); 1`);
await sleep(250);
report.checks.phySaveFull = await evaluate(`(function(){ var recs=LabDataBridge.records3D(); var last=recs[0]||{}; return { count:recs.length, msg:document.getElementById('sl-msg').textContent, source:last.source, subject:last.subject, stationId:last.stationId, experiment:last.experiment }; })()`);
/* 物理页切换其它物理 tab 自动隐藏 */
await evaluate(`document.querySelector('.subtab[data-phy="incline"]').click(); 1`);
await sleep(400);
report.checks.phyAway = await evaluate(`({ active:document.getElementById('sl-root').getAttribute('data-sl-active'), tabOn:document.getElementById('phyTabShuli').classList.contains('on'), disp:getComputedStyle(document.getElementById('sl-root')).display, kinOn:document.querySelector('.subtab[data-phy="incline"]').classList.contains('on') })`);

report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
const c = report.checks;
report.pass = c.mathLoaded.api && c.mathLoaded.draw && c.mathLoaded.view && c.mathLoaded.root && c.mathLoaded.tab && c.mathLoaded.bridge && c.mathLoaded.notebook && c.mathLoaded.mathFamily
  && c.mathOpen.tabOn && c.mathOpen.rootOn && c.mathOpen.active === 'true' && c.mathOpen.otherVisible === 0 && c.mathOpen.famTabs === 7 && c.mathOpen.curFam === 'linear' && c.mathOpen.props >= 5 && c.mathOpen.fnCanvasW > 0 && c.mathOpen.fnCanvasH > 0 && c.mathOpen.mvCanvasW > 0 && c.mathOpen.mvCanvasH > 0 && c.mathOpen.hash === '#shuli' && c.mathOpen.bridge.includes('数据互通桥')
  && c.mathQuadratic.fam === 'quadratic' && c.mathQuadratic.formula.includes('²') && c.mathQuadratic.props >= 5 && c.mathQuadratic.controls === 3 && c.mathQuadratic.pairHidden === true
  && c.mathQuadraticDegenerate.a === 0 && c.mathQuadraticDegenerate.warning.length > 0 && c.mathQuadraticDegenerate.warnHidden === false
  && c.mathExpBeforePair.fam === 'exponential' && c.mathExpBeforePair.pairWrapHidden === false
  && c.mathExpPair.pair === true && c.mathExpPair.tags.includes('对数函数')
  && c.mvDecelPreset.v0 === 6 && c.mvDecelPreset.a === -2 && c.mvDecelPreset.xt === '二次函数' && c.mvDecelPreset.vt === '一次函数' && c.mvDecelPreset.turnTime === 3 && c.mvDecelPreset.props === 5
  && Math.abs(c.mvTime3.t - 3) < 0.01 && c.mvTime3.mx === '9 m' && c.mvTime3.mv === '0 m/s' && c.mvTime3.mk.includes('匀变速直线运动') && c.mvTime3.mk.includes('二次函数')
  && c.mvPlay.playing === true && c.mvPlay.t > 3 && c.mvPlay.btn.includes('暂停')
  && c.mvUniform.a === 0 && c.mvUniform.xt === '一次函数（正比例）' && c.mvUniform.vt === '常值函数' && c.mvUniform.v0 === 4
  && c.focusMath.focus === 'math' && c.focusMath.physDisplay === 'none' && c.focusMath.mathDisplay !== 'none' && c.focusMath.pressed === 'true'
  && c.focusAll.focus === 'all' && c.focusAll.physDisplay !== 'none'
  && c.saveNotebook.includes('已保存到实验记录本')
  && c.saveFull.after === c.saveFull.before + 1 && c.saveFull.source === 'shuli-lab' && c.saveFull.subject === 'SX' && c.saveFull.msg.includes('已写入全真实验室记录') && c.saveFull.stored
  && !c.mathAway.rootOn && !c.mathAway.tabOn && c.mathAway.trigOn
  && c.mathBack.rootOn && c.mathBack.tabOn && !c.mathBack.trigOn && c.mathBack.hash === '#shuli'
  && c.mathRestore.active && c.mathRestore.family === 'exponential' && c.mathRestore.pair === true && c.mathRestore.tabsTag.includes('对数函数')
  && c.phyLoaded.api && c.phyLoaded.draw && c.phyLoaded.view && c.phyLoaded.root && c.phyLoaded.tab && c.phyLoaded.bridge
  && c.phyOpen.tabOn && c.phyOpen.active === 'true' && c.phyOpen.display !== 'none' && c.phyOpen.othersVisible === 0 && c.phyOpen.famTabs === 7 && c.phyOpen.mvCanvasW > 0 && c.phyOpen.hash === '#shuli'
  && c.phyAccel.fam === 'exponential' && c.phyAccel.v0 === 0 && c.phyAccel.a === 2 && c.phyAccel.xt === '二次函数'
  && c.phySaveFull.source === 'shuli-lab' && c.phySaveFull.subject === 'WL' && c.phySaveFull.stationId === 'mech' && c.phySaveFull.msg.includes('已写入全真实验室记录')
  && c.phyAway.active !== 'true' && !c.phyAway.tabOn && c.phyAway.disp === 'none' && c.phyAway.kinOn
  && report.errors.exceptions.length === 0 && report.errors.consoleErrors.length === 0 && report.errors.logErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'edge-smoke-shuli.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1200);



