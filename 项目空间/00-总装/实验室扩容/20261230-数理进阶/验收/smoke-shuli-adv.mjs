/* smoke-shuli-adv.mjs — 数理进阶（函数变换工坊 + 追及相遇实验室）真实 Edge 冒烟
 * 用法：node smoke-shuli-adv.mjs <zones/lab 目录> <输出目录>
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
const goto = async (page) => { console.error('[goto]', page); const [pagePath, pageHash] = page.split('#'); await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(pagePath) + (pageHash ? '#' + pageHash : '') }); for (let i = 0; i < 80; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; } await sleep(1000); console.error('[loaded]', page); };
const shot = async (name, full = false) => { let params = { format: 'png' }; const vw = await evaluate('window.innerWidth'); const vh = await evaluate('window.innerHeight'); if (full) { const m = await send('Page.getLayoutMetrics'); const w = Math.ceil(m.cssContentSize.width), h = Math.ceil(m.cssContentSize.height); await send('Emulation.setDeviceMetricsOverride', { width: vw, height: Math.min(2800, h), deviceScaleFactor: 1, mobile: false }); await sleep(250); params = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } }; } const s = await send('Page.captureScreenshot', params); fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64')); if (full) { await send('Emulation.setDeviceMetricsOverride', { width: vw, height: vh, deviceScaleFactor: 1, mobile: false }); await sleep(120); } };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false });
const report = { checks: {}, errors: {} };

/* 1. 数学页 #shuli-adv */
await goto('数学演示.html#shuli-adv');
await sleep(500);
report.checks.mathLoaded = await evaluate(`({ api:!!window.ShuliLab, draw:!!window.ShuliLabAdvDraw, view:!!window.ShuliLabAdvView, root:!!document.getElementById('sl-adv-root'), tab:!!document.getElementById('mathTabAdv'), shuliTab:!!document.getElementById('mathTabShuli'), bridge:!!window.LabDataBridge, notebook:!!window.LabNotebook })`);
report.checks.mathOpen = await evaluate(`(function(){
  var root=document.getElementById('sl-adv-root'), tab=document.getElementById('mathTabAdv');
  var cv=document.getElementById('sla-fn-canvas'), mv=document.getElementById('sla-mv-canvas');
  return {
    tabOn:tab.classList.contains('on'), rootOn:root.classList.contains('on'), active:root.getAttribute('data-sl-active'),
    shuliActive:ShuliLabView.state().active,
    otherVisible:Array.from(document.querySelectorAll('#view-math .math-module')).filter(function(s){ return s!==root && getComputedStyle(s).display!=='none'; }).length,
    famTabs:root.querySelectorAll('[data-sla-family]').length, curFam:ShuliLabAdvView.state().family,
    formula:document.getElementById('sla-fn-formula').textContent, base:document.getElementById('sla-fn-base').textContent,
    props:root.querySelectorAll('#sla-fn-props .sl-prop').length,
    fnCanvasW:cv.width, fnCanvasH:cv.height, mvCanvasW:mv.width, mvCanvasH:mv.height,
    tags:document.getElementById('sla-fn-tags').textContent, hash:location.hash,
    bridge:document.getElementById('sla-bridge-state').textContent,
    meet:document.querySelector('#sla-mv-props .sl-prop b').textContent,
    gapFormula:document.getElementById('sla-mv-gapf').textContent,
    controls:root.querySelectorAll('#sla-fn-controls input[type=range]').length,
    mvControls:root.querySelectorAll('#sla-mv-controls input[type=range]').length,
    presets:root.querySelectorAll('[data-sla-preset]').length
  };
})()`);
await shot('adv-math.png', true);
/* 母函数切换 + 变换参数：exponential + A=2, B=-1, h=1, k=-1 */
await evaluate(`document.querySelector('[data-sla-family="exponential"]').click(); 1`);
await evaluate(`(function(){ [['A','2'],['B','-1'],['h','1'],['k','-1']].forEach(function(pair){ var el=document.getElementById('sla-tr-'+pair[0]); el.value=pair[1]; el.dispatchEvent(new Event('input',{bubbles:true})); }); return 1; })()`);
await sleep(500);
report.checks.mathTransform = await evaluate(`(function(){ var s=ShuliLabAdvView.state(); return { fam:s.family, tr:s.transform, formula:document.getElementById('sla-fn-formula').textContent, base:document.getElementById('sla-fn-base').textContent, tags:document.getElementById('sla-fn-tags').textContent, props:document.querySelectorAll('#sla-fn-props .sl-prop').length, warnHidden:document.getElementById('sla-fn-warning').hidden, evalAt0:ShuliLab.transformEval('exponential',s.transform,0) }; })()`);
await shot('adv-math-transform.png', true);
/* A=0 退化提醒 + 复原 */
await evaluate(`(function(){ var el=document.getElementById('sla-tr-A'); el.value='0'; el.dispatchEvent(new Event('input',{bubbles:true})); return 1; })()`);
await sleep(250);
report.checks.mathDegenerate = await evaluate(`({ a:ShuliLabAdvView.state().transform.A, formula:document.getElementById('sla-fn-formula').textContent, warning:document.getElementById('sla-fn-warning').textContent, warnHidden:document.getElementById('sla-fn-warning').hidden })`);
await evaluate(`document.getElementById('sla-fn-reset').click(); 1`);
await sleep(300);
report.checks.mathReset = await evaluate(`(function(){ var s=ShuliLabAdvView.state(); return { tr:s.transform, formula:document.getElementById('sla-fn-formula').textContent, warnHidden:document.getElementById('sla-fn-warning').hidden }; })()`);
/* 追及默认预设 + 时间轴到相遇时刻 */
await evaluate(`(function(){ var t=document.getElementById('sla-mv-time'); t.value='4.83'; t.dispatchEvent(new Event('input',{bubbles:true})); return 1; })()`);
await sleep(350);
report.checks.mathMeetTime = await evaluate(`(function(){ var s=ShuliLabAdvView.state(); return { t:s.t, mt:document.getElementById('sla-m-t').textContent, xa:document.getElementById('sla-m-xa').textContent, xb:document.getElementById('sla-m-xb').textContent, gap:document.getElementById('sla-m-gap').textContent, timeLbl:document.getElementById('sla-mv-time-lbl').textContent, summary:s.summary.code, meets:s.summary.meetTimes }; })()`);
/* 两次相遇预设 */
await evaluate(`document.querySelector('[data-sla-preset="two-meet"]').click(); 1`);
await sleep(350);
report.checks.mathTwoMeet = await evaluate(`(function(){ var s=ShuliLabAdvView.state(); return { code:s.summary.code, count:s.summary.meetCount, meets:s.summary.meetTimes, gapFormula:document.getElementById('sla-mv-gapf').textContent, props:document.querySelectorAll('#sla-mv-props .sl-prop').length, presetOn:document.querySelector('[data-sla-preset="two-meet"]').classList.contains('on'), t:s.t, playing:s.playing }; })()`);
/* 追不上预设 */
await evaluate(`document.querySelector('[data-sla-preset="no-meet"]').click(); 1`);
await sleep(300);
report.checks.mathNoMeet = await evaluate(`(function(){ var s=ShuliLabAdvView.state(); return { code:s.summary.code, label:s.summary.label, finalGap:s.summary.finalGap, minGap:s.summary.minGap, gapFormula:s.summary.gapFormula }; })()`);
/* 播放暂停 */
await evaluate(`document.querySelector('[data-sla-preset="catchup"]').click(); 1`);
await sleep(200);
await evaluate(`document.getElementById('sla-mv-play').click(); 1`);
await sleep(500);
const playState = await evaluate(`({ playing:ShuliLabAdvView.state().playing, t:ShuliLabAdvView.state().t, btn:document.getElementById('sla-mv-play').textContent })`);
await evaluate(`document.getElementById('sla-mv-play').click(); 1`);
await sleep(150);
report.checks.mathPlay = playState;
/* 记录本 + 全真记录 */
const beforeRec = await evaluate(`window.LabDataBridge && window.LabDataBridge.records3D ? window.LabDataBridge.records3D().length : -1`);
await evaluate(`document.getElementById('sla-fn-save').click(); 1`);
await sleep(200);
report.checks.mathSaveNotebook = await evaluate(`document.getElementById('sla-msg').textContent`);
await evaluate(`document.getElementById('sla-mv-save').click(); 1`);
await sleep(250);
report.checks.mathSaveFull = await evaluate(`(function(){ var recs=LabDataBridge.records3D(); var last=recs[0]||{}; return { before:${beforeRec}, after:recs.length, msg:document.getElementById('sla-msg').textContent, source:last.source, subject:last.subject, stationId:last.stationId, experiment:last.experiment, bridge:document.getElementById('sla-bridge-state').textContent, stored:(localStorage.getItem('wb-lab-3d-records-v1')||'').indexOf('shuli-adv')>=0 }; })()`);
/* 标签互斥：切到原数理深潜，再切回进阶，再切到 trig 再切回 */
await evaluate(`document.getElementById('mathTabShuli').click(); 1`);
await sleep(400);
report.checks.mathToShuli = await evaluate(`({ advOn:document.getElementById('sl-adv-root').classList.contains('on'), advTabOn:document.getElementById('mathTabAdv').classList.contains('on'), shuliOn:document.getElementById('sl-root').classList.contains('on'), shuliTabOn:document.getElementById('mathTabShuli').classList.contains('on'), shuliActive:ShuliLabView.state().active, otherVisible:Array.from(document.querySelectorAll('#view-math .math-module')).filter(function(s){ return getComputedStyle(s).display!=='none'; }).length })`);
await evaluate(`document.getElementById('mathTabAdv').click(); 1`);
await sleep(450);
report.checks.mathBack = await evaluate(`({ advOn:document.getElementById('sl-adv-root').classList.contains('on'), advTabOn:document.getElementById('mathTabAdv').classList.contains('on'), shuliOn:document.getElementById('sl-root').classList.contains('on'), shuliActive:ShuliLabView.state().active, hash:location.hash, otherVisible:Array.from(document.querySelectorAll('#view-math .math-module')).filter(function(s){ return getComputedStyle(s).display!=='none'; }).length })`);
await evaluate(`document.querySelector('.subtab[data-math="trig"]').click(); 1`);
await sleep(350);
report.checks.mathAway = await evaluate(`({ advOn:document.getElementById('sl-adv-root').classList.contains('on'), advTabOn:document.getElementById('mathTabAdv').classList.contains('on'), trigOn:document.getElementById('math-trig').classList.contains('on') })`);
await evaluate(`document.getElementById('mathTabAdv').click(); 1`);
await sleep(400);
/* 保存恢复状态：exponential + A=2 + two-meet */
await evaluate(`document.querySelector('[data-sla-family="exponential"]').click(); 1`);
await evaluate(`(function(){ var el=document.getElementById('sla-tr-A'); el.value='2'; el.dispatchEvent(new Event('input',{bubbles:true})); return 1; })()`);
await evaluate(`document.querySelector('[data-sla-preset="two-meet"]').click(); 1`);
await sleep(300);
report.checks.savedRaw = await evaluate(`localStorage.getItem('wb-shuli-adv-v1')`);
await goto('数学演示.html#shuli-adv');
await sleep(600);
report.checks.mathRestore = await evaluate(`(function(){ var s=ShuliLabAdvView.state(); return { active:s.active, family:s.family, transformA:s.transform.A, pursuitA:s.pursuit.aA, pursuitV0:s.pursuit.vA0, code:s.summary.code, formula:document.getElementById('sla-fn-formula').textContent, hash:location.hash }; })()`);
/* 窄屏布局（640px）：单列卡片、单列滑条、两列母函数标签、无横向溢出 */
await send('Emulation.setDeviceMetricsOverride', { width: 640, height: 900, deviceScaleFactor: 1, mobile: false });
await goto('数学演示.html#shuli-adv');
await sleep(500);
report.checks.mathNarrow = await evaluate(`(function(){
  var root=document.getElementById('sl-adv-root');
  var cols=function(sel){ return getComputedStyle(root.querySelector(sel)).gridTemplateColumns.trim().split(/\\s+/).length; };
  return { gridCols:cols('.sl-grid'), controlsCols:cols('.sl-controls-2'), famCols:cols('.sl-family-tabs'), metricCols:cols('.sl-metrics'), canvasW:document.getElementById('sla-fn-canvas').width, overflow:document.documentElement.scrollWidth - window.innerWidth, active:ShuliLabAdvView.state().active };
})()`);
await shot('adv-math-narrow.png', true);
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false });

/* 2. 物理页 #shuli-adv */
await goto('物理演示.html#shuli-adv');
await sleep(600);
report.checks.phyLoaded = await evaluate(`({ api:!!window.ShuliLab, draw:!!window.ShuliLabAdvDraw, view:!!window.ShuliLabAdvView, root:!!document.getElementById('sl-adv-root'), tab:!!document.getElementById('phyTabAdv'), shuliTab:!!document.getElementById('phyTabShuli'), bridge:!!window.LabDataBridge })`);
report.checks.phyOpen = await evaluate(`(function(){
  var root=document.getElementById('sl-adv-root'), tab=document.getElementById('phyTabAdv');
  var others=Array.from(document.querySelectorAll('#view-phy > div[id^="phy-"]')).filter(function(el){ return el!==root && getComputedStyle(el).display!=='none'; });
  return { tabOn:tab.classList.contains('on'), active:root.getAttribute('data-sl-active'), display:getComputedStyle(root).display, othersVisible:others.length, otherIds:others.map(function(x){return x.id;}), famTabs:root.querySelectorAll('[data-sla-family]').length, formula:document.getElementById('sla-fn-formula').textContent, mvCanvasW:document.getElementById('sla-mv-canvas').width, hash:location.hash, shuliActive:ShuliLabView.state().active };
})()`);
await shot('adv-phy.png', true);
await evaluate(`document.querySelector('[data-sla-preset="no-meet"]').click(); 1`);
await sleep(350);
report.checks.phyNoMeet = await evaluate(`(function(){ var s=ShuliLabAdvView.state(); return { code:s.summary.code, label:s.summary.label, finalGap:s.summary.finalGap, formula:document.getElementById('sla-mv-gapf').textContent }; })()`);
await evaluate(`document.getElementById('sla-save-full').click(); 1`);
await sleep(250);
report.checks.phySaveFull = await evaluate(`(function(){ var recs=LabDataBridge.records3D(); var last=recs[0]||{}; return { count:recs.length, msg:document.getElementById('sla-msg').textContent, source:last.source, subject:last.subject, stationId:last.stationId, experiment:last.experiment }; })()`);
await evaluate(`document.querySelector('.subtab[data-phy="incline"]').click(); 1`);
await sleep(400);
report.checks.phyAway = await evaluate(`({ active:document.getElementById('sl-adv-root').getAttribute('data-sl-active'), tabOn:document.getElementById('phyTabAdv').classList.contains('on'), disp:getComputedStyle(document.getElementById('sl-adv-root')).display, kinOn:document.querySelector('.subtab[data-phy="incline"]').classList.contains('on') })`);

report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
const c = report.checks;
report.pass = c.mathLoaded.api && c.mathLoaded.draw && c.mathLoaded.view && c.mathLoaded.root && c.mathLoaded.tab && c.mathLoaded.shuliTab && c.mathLoaded.bridge && c.mathLoaded.notebook
  && c.mathOpen.tabOn && c.mathOpen.rootOn && c.mathOpen.active === 'true' && c.mathOpen.shuliActive === false && c.mathOpen.otherVisible === 0
  && c.mathOpen.famTabs === 7 && c.mathOpen.curFam === 'quadratic' && c.mathOpen.formula === 'y = f(x)' && c.mathOpen.props >= 6
  && c.mathOpen.fnCanvasW > 0 && c.mathOpen.fnCanvasH > 0 && c.mathOpen.mvCanvasW > 0 && c.mathOpen.mvCanvasH > 0
  && c.mathOpen.hash === '#shuli-adv' && c.mathOpen.bridge.includes('数据互通桥') && c.mathOpen.controls === 4 && c.mathOpen.mvControls === 6 && c.mathOpen.presets === 3
  && c.mathOpen.meet.includes('相遇一次') && c.mathOpen.gapFormula.includes('Δx(t)')
  && c.mathTransform.fam === 'exponential' && c.mathTransform.tr.A === 2 && c.mathTransform.tr.B === -1 && c.mathTransform.tr.h === 1 && c.mathTransform.tr.k === -1
  && c.mathTransform.formula === 'y = 2f(-(x - 1)) - 1' && c.mathTransform.base.includes('母函数') && c.mathTransform.tags.includes('已变换') && c.mathTransform.props >= 6
  && c.mathDegenerate.a === 0 && c.mathDegenerate.formula.includes('退化为常函数') && c.mathDegenerate.warning.includes('A = 0') && c.mathDegenerate.warnHidden === false
  && c.mathReset.tr.A === 1 && c.mathReset.tr.B === 1 && c.mathReset.tr.h === 0 && c.mathReset.tr.k === 0 && c.mathReset.formula === 'y = f(x)' && c.mathReset.warnHidden === true
  && Math.abs(c.mathMeetTime.t - 4.83) < 0.01 && Math.abs(parseFloat(c.mathMeetTime.gap)) < 0.2 && c.mathMeetTime.summary === 'meet-once' && Math.abs(c.mathMeetTime.meets[0] - 4.82842712474619) < 1e-6
  && c.mathTwoMeet.code === 'meet-twice' && c.mathTwoMeet.count === 2 && c.mathTwoMeet.presetOn === true && c.mathTwoMeet.playing === false && c.mathTwoMeet.props >= 6 && c.mathTwoMeet.gapFormula.includes('Δx(t)')
  && c.mathNoMeet.code === 'no-meet' && c.mathNoMeet.finalGap === 2 && c.mathNoMeet.minGap === 2 && c.mathNoMeet.gapFormula.includes('10 + 6t - 2t²')
  && c.mathPlay.playing === true && c.mathPlay.t > 0 && c.mathPlay.btn.includes('暂停')
  && c.mathSaveNotebook.includes('已保存到实验记录本')
  && c.mathSaveFull.after === c.mathSaveFull.before + 1 && c.mathSaveFull.source === 'shuli-adv' && c.mathSaveFull.subject === 'SX' && c.mathSaveFull.msg.includes('已写入全真实验室记录') && c.mathSaveFull.stored
  && !c.mathToShuli.advOn && !c.mathToShuli.advTabOn && c.mathToShuli.shuliOn && c.mathToShuli.shuliTabOn && c.mathToShuli.shuliActive && c.mathToShuli.otherVisible === 1
  && c.mathBack.advOn && c.mathBack.advTabOn && !c.mathBack.shuliOn && !c.mathBack.shuliActive && c.mathBack.hash === '#shuli-adv' && c.mathBack.otherVisible === 1
  && !c.mathAway.advOn && !c.mathAway.advTabOn && c.mathAway.trigOn
  && c.mathRestore.active && c.mathRestore.family === 'exponential' && c.mathRestore.transformA === 2 && c.mathRestore.pursuitA === -1 && c.mathRestore.pursuitV0 === 6 && c.mathRestore.code === 'meet-twice' && c.mathRestore.formula === 'y = 2f(x)' && c.mathRestore.hash === '#shuli-adv'
  && c.mathNarrow.active && c.mathNarrow.gridCols === 1 && c.mathNarrow.controlsCols === 1 && c.mathNarrow.famCols === 2 && c.mathNarrow.metricCols === 2 && c.mathNarrow.canvasW > 200 && c.mathNarrow.overflow <= 2
  && c.phyLoaded.api && c.phyLoaded.draw && c.phyLoaded.view && c.phyLoaded.root && c.phyLoaded.tab && c.phyLoaded.shuliTab && c.phyLoaded.bridge
  && c.phyOpen.tabOn && c.phyOpen.active === 'true' && c.phyOpen.display !== 'none' && c.phyOpen.othersVisible === 0 && c.phyOpen.famTabs === 7 && c.phyOpen.mvCanvasW > 0 && c.phyOpen.hash === '#shuli-adv' && c.phyOpen.shuliActive === false
  && c.phyNoMeet.code === 'no-meet' && c.phyNoMeet.finalGap === 2 && c.phyNoMeet.label.includes('未相遇')
  && c.phySaveFull.source === 'shuli-adv' && c.phySaveFull.subject === 'WL' && c.phySaveFull.stationId === 'mech' && c.phySaveFull.msg.includes('已写入全真实验室记录')
  && c.phyAway.active !== 'true' && !c.phyAway.tabOn && c.phyAway.disp === 'none' && c.phyAway.kinOn
  && report.errors.exceptions.length === 0 && report.errors.consoleErrors.length === 0 && report.errors.logErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'edge-smoke-shuli-adv.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, errors: report.errors, checks: report.checks }, null, 2));
ws.close(); edge.kill(); try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1200);
