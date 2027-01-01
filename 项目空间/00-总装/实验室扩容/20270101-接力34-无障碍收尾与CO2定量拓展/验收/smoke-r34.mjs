import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2]);
const APP = path.resolve(LAB, '..', '..');
const OUT = path.resolve(process.argv[3]);
const RESULT_DIR = path.join(OUT, 'result');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(RESULT_DIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (u.pathname === '/api/site') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }); res.end('{}'); return; }
    const rel = decodeURIComponent(u.pathname.replace(/^\/+/, ''));
    const fp = path.join(APP, rel);
    if (!fp.startsWith(APP)) { res.writeHead(403); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(fs.readFileSync(fp));
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch { /* ignore */ } }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 13100 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-r34-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1320', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const events = { exceptions: [], consoleErrors: [], logErrors: [] };
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') events.exceptions.push(m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.consoleErrors.push(m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') events.logErrors.push((m.params.entry.url || '') + ' ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shotTo = async (name) => { const shot = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name), Buffer.from(shot.data, 'base64')); };
const waitReady = async () => { for (let i = 0; i < 100; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } } };
const setMedia = (value) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
const go = async (file, suffix, waitMs) => { await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent(file) + suffix }); await waitReady(); await sleep(waitMs); };
const key = async (k, code, vk) => {
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
  await sleep(160);
};
const KEYS = { ArrowRight: ['ArrowRight', 39], ArrowLeft: ['ArrowLeft', 37], ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], End: ['End', 35], Home: ['Home', 36] };
const press = (k) => key(KEYS[k][0], k, KEYS[k][1]);

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1320, deviceScaleFactor: 1, mobile: false });
await setMedia('no-preference');

const report = { suites: {}, errors: {}, pass: false };
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

await go('化学演示.html', '?smoke=r34#co2', 1600);

const co2 = await evaluate(`(function(){
  function set(id,v){ var el=document.getElementById(id); el.value=String(v); el.dispatchEvent(new Event('input',{bubbles:true})); }
  var tab=document.querySelector('.subtab[data-chem="co2"]');
  if(tab && getComputedStyle(document.getElementById('chem-co2')).display==='none') tab.click();
  function snap(){ return { n1:document.getElementById('co2N1').textContent, n2:document.getElementById('co2N2').textContent, lim:document.getElementById('co2Lim').textContent, tag:document.getElementById('co2LimTag').textContent, v:document.getElementById('co2V').textContent, rows:document.querySelectorAll('#co2Rows tr').length, ph:document.getElementById('co2Rows').textContent.indexOf('暂无测算记录')>=0, count:document.getElementById('co2Count').textContent, mass:document.getElementById('co2Mass').value, lblMass:document.getElementById('lblCo2Mass').textContent, lblConc:document.getElementById('lblCo2Conc').textContent, lblVol:document.getElementById('lblCo2Vol').textContent }; }
  var out={ formula:(document.querySelector('#co2Quant .formula')||{}).textContent||'', headers:document.querySelectorAll('#co2Quant thead th').length, sliders:document.querySelectorAll('#co2Quant input[type=range]').length };
  out.initial=snap();
  document.getElementById('co2Rec').click();
  out.row1=snap();
  set('co2Mass',20);
  out.mass20=snap();
  set('co2Conc',6); set('co2Vol',200);
  out.excess=snap();
  document.getElementById('co2Rec').click();
  out.row2=snap();
  out.hasCsv=!!document.getElementById('co2Csv'); out.hasRec=!!document.getElementById('co2Rec');
  return out;
})()`);
report.suites.co2Quant = co2;
assert(co2.formula.indexOf('CaCO₃ + 2HCl') >= 0 && co2.formula.indexOf('CO₂↑') >= 0, '化学#co2 定量公式缺失');
assert(co2.headers === 8, '化学#co2 表格应 8 列：' + co2.headers);
assert(co2.sliders === 3, '化学#co2 应有 3 个参数滑杆：' + co2.sliders);
assert(co2.initial.n1 === '0.100 mol' && co2.initial.n2 === '0.200 mol' && co2.initial.tag === '恰好完全反应' && co2.initial.v === '2.24 L', '初始读数异常：' + JSON.stringify(co2.initial));
assert(co2.initial.ph === true && co2.initial.count === '0 组', '初始记录区应空态：' + JSON.stringify(co2.initial));
assert(co2.row1.count === '1 组' && co2.row1.ph === false && co2.row1.rows === 1, '记录一组后表格未出现行：' + JSON.stringify(co2.row1));
assert(co2.mass20.n1 === '0.200 mol' && co2.mass20.tag === 'HCl 不足' && co2.mass20.v === '2.24 L', 'm=20 g 限量判断异常：' + JSON.stringify(co2.mass20));
assert(co2.excess.n2 === '1.200 mol' && co2.excess.tag === 'CaCO₃ 完全反应' && co2.excess.v === '4.48 L', '盐酸过量读数异常：' + JSON.stringify(co2.excess));
assert(co2.row2.count === '2 组' && co2.row2.rows === 2, '第二条记录未入表：' + JSON.stringify(co2.row2));
assert(co2.hasCsv && co2.hasRec, '缺 CSV/记录一组按钮');
await shotTo('r34-co2.png');

const co2Reset = await evaluate(`(function(){
  document.getElementById('chemReset').click();
  return { n1:document.getElementById('co2N1').textContent, tag:document.getElementById('co2LimTag').textContent, v:document.getElementById('co2V').textContent, count:document.getElementById('co2Count').textContent, ph:document.getElementById('co2Rows').textContent.indexOf('暂无测算记录')>=0, mass:document.getElementById('co2Mass').value, conc:document.getElementById('co2Conc').value, vol:document.getElementById('co2Vol').value, progress:document.getElementById('chemProgress').textContent };
})()`);
report.suites.co2Reset = co2Reset;
assert(co2Reset.n1 === '0.100 mol' && co2Reset.tag === '恰好完全反应' && co2Reset.v === '2.24 L', 'chemReset 后定量读数未回初始：' + JSON.stringify(co2Reset));
assert(co2Reset.count === '0 组' && co2Reset.ph === true, 'chemReset 后表格未清空：' + JSON.stringify(co2Reset));
assert(co2Reset.mass === '10' && co2Reset.conc === '2' && co2Reset.vol === '100', 'chemReset 后滑杆未回初始：' + JSON.stringify(co2Reset));
assert(co2Reset.progress === '步骤 0 / 5', 'chemReset 后步骤未归零：' + co2Reset.progress);

const bench = await evaluate(`(function(){
  var tab=document.querySelector('.subtab[data-chem="bench"]'); if(tab) tab.click();
  document.querySelector('#benchReagents .reagent[data-r="naoh"]').click();
  var vi=document.getElementById('benchVolInput'); vi.value=String(Math.min(25, Number(vi.max)||25)); vi.dispatchEvent(new Event('input',{bubbles:true}));
  document.getElementById('benchAdd').click();
  function pick(){ var on=document.querySelector('#benchReagents .reagent.on'); return on?on.dataset.r:null; }
  var out={ volWant:Number(vi.value) };
  out.before={vol:document.getElementById('benchVol').textContent, count:document.getElementById('benchCount').textContent, pick:pick(), lbl:document.getElementById('lblBenchVol').textContent, input:vi.value};
  document.getElementById('benchReset').click();
  out.after={vol:document.getElementById('benchVol').textContent, count:document.getElementById('benchCount').textContent, pick:pick(), lbl:document.getElementById('lblBenchVol').textContent, input:document.getElementById('benchVolInput').value, label:document.getElementById('benchReset').textContent};
  return out;
})()`);
report.suites.benchReset = bench;
assert(bench.before.vol === bench.volWant + ' mL' && bench.before.count === '1' && bench.before.pick === 'naoh', 'bench 预备操作失败：' + JSON.stringify(bench.before));
assert(bench.after.vol === '0 mL' && bench.after.count === '0' && bench.after.pick === 'hcl' && bench.after.lbl === '10 mL' && bench.after.input === '10', 'benchReset 未真正回初始：' + JSON.stringify(bench.after));
assert(bench.after.label.indexOf('复位') >= 0, 'benchReset 文本缺复位：' + bench.after.label);

const tit = await evaluate(`(function(){
  var tab=document.querySelector('.subtab[data-chem="titration"]'); if(tab) tab.click();
  var start=document.getElementById('titStart'); if(start) start.click();
  var drop=document.getElementById('titDrop5'); if(drop) drop.click();
  var out={ label:document.getElementById('titReset')?document.getElementById('titReset').textContent:null, beforeVol:window.ChemTitration?window.ChemTitration.volume():-1 };
  document.getElementById('titReset').click();
  out.afterVol=window.ChemTitration?window.ChemTitration.volume():-1;
  var r=document.getElementById('titResult'); out.resultShown=r?getComputedStyle(r).display!=='none':null;
  return out;
})()`);
report.suites.titrationReset = tit;
assert(tit.label && tit.label.indexOf('复位') >= 0, 'titReset 文本缺复位：' + tit.label);
assert(tit.beforeVol > 0 && tit.afterVol === 0, 'titReset 未回初始体积：' + JSON.stringify(tit));

const planar = await evaluate(`(function(){
  var tab=document.querySelector('.subtab[data-chem="planar"]'); if(tab) tab.click();
  return new Promise(function(res){ setTimeout(function(){
    var out={};
    var r=document.getElementById('cvp-cr-p-v0');
    out.def=r?r.value:null;
    if(r){ r.value=String(Number(r.min)+(Number(r.max)-Number(r.min))*0.9); r.dispatchEvent(new Event('input',{bubbles:true})); out.changed=r.value; }
    var btn=document.getElementById('planarReset'); out.label=btn?btn.textContent:null;
    if(btn) btn.click();
    var r2=document.getElementById('cvp-cr-p-v0'); out.after=r2?r2.value:null;
    res(out);
  },700); });
})()`);
report.suites.planarReset = planar;
assert(planar.def !== null && planar.changed !== planar.def && planar.after === planar.def, 'planarReset 未回初始参数：' + JSON.stringify(planar));
assert(planar.label && planar.label.indexOf('复位') >= 0, 'planarReset 文本缺复位：' + planar.label);

await go('化学演示.html', '?smoke=r34b#planar', 1700);
const stickyBefore = await evaluate(`(function(){
  var s=document.getElementById('labSticky'), h=document.getElementById('lsHead');
  var out={ hasSticky:!!s, hasHead:!!h, tabindex:h?h.getAttribute('tabindex'):null, role:h?h.getAttribute('role'):null, aria:h?h.getAttribute('aria-label'):null };
  if(!s||!h) return out;
  h.focus();
  var r=s.getBoundingClientRect();
  out.left=Math.round(r.left); out.top=Math.round(r.top); out.w=Math.round(r.width); out.h=Math.round(r.height);
  out.active=document.activeElement===h;
  return out;
})()`);
assert(stickyBefore.hasSticky && stickyBefore.hasHead && stickyBefore.tabindex === '0' && stickyBefore.active === true, 'labSticky #lsHead 不可聚焦：' + JSON.stringify(stickyBefore));
const stickyDir = (1440 - (stickyBefore.left + stickyBefore.w)) > 40 ? 'ArrowRight' : 'ArrowLeft';
await press(stickyDir);
const stickyAfter = await evaluate(`(function(){
  var s=document.getElementById('labSticky'), h=document.getElementById('lsHead');
  var r=s.getBoundingClientRect();
  return { left:Math.round(r.left), top:Math.round(r.top), active:document.activeElement===h, pos:localStorage.getItem('labStickyPos') };
})()`);
report.suites.stickyKeyboard = { before: stickyBefore, dir: stickyDir, after: stickyAfter };
assert(Math.abs(stickyAfter.left - stickyBefore.left) >= 8, '方向键未移动实验便签 ≥8px：' + JSON.stringify({ b: stickyBefore.left, a: stickyAfter.left, dir: stickyDir }));
assert(stickyAfter.active === true, '方向键后焦点丢失');
assert(stickyAfter.pos && Math.abs(JSON.parse(stickyAfter.pos).x - stickyAfter.left) <= 2, 'labStickyPos 未保存：' + stickyAfter.pos);

const lnoteBefore = await evaluate(`(function(){
  var ln=document.querySelector('.lnote-fixed'); var lh=ln?ln.querySelector('.lnote-head'):null;
  if(!ln||!lh) return { err:'no lnote-fixed', found:!!ln };
  lh.focus();
  var r=ln.getBoundingClientRect();
  return { left:Math.round(r.left), top:Math.round(r.top), w:Math.round(r.width), h:Math.round(r.height), tab:lh.getAttribute('tabindex'), active:document.activeElement===lh };
})()`);
assert(!lnoteBefore.err && lnoteBefore.tab === '0' && lnoteBefore.active === true, '实时便签 .lnote-head 不可聚焦：' + JSON.stringify(lnoteBefore));
const lnoteDir = (1440 - (lnoteBefore.left + lnoteBefore.w)) > 40 ? 'ArrowRight' : 'ArrowLeft';
await press(lnoteDir);
const lnoteAfter = await evaluate(`(function(){
  var ln=document.querySelector('.lnote-fixed'); var lh=ln.querySelector('.lnote-head');
  var r=ln.getBoundingClientRect();
  return { left:Math.round(r.left), top:Math.round(r.top), active:document.activeElement===lh, pos:localStorage.getItem('labLiveNotesDockPos') };
})()`);
report.suites.liveNoteKeyboard = { before: lnoteBefore, dir: lnoteDir, after: lnoteAfter };
assert(Math.abs(lnoteAfter.left - lnoteBefore.left) >= 8, '方向键未移动实时便签 ≥8px：' + JSON.stringify({ b: lnoteBefore.left, a: lnoteAfter.left, dir: lnoteDir }));
assert(lnoteAfter.pos && Math.abs(JSON.parse(lnoteAfter.pos).x - lnoteAfter.left) <= 2, 'labLiveNotesDockPos 未保存：' + lnoteAfter.pos);

await go('化学演示.html', '?smoke=r34c#planar', 1700);
const restored = await evaluate(`(function(){
  var s=document.getElementById('labSticky'), ln=document.querySelector('.lnote-fixed');
  return { stickyLeft:s?Math.round(s.getBoundingClientRect().left):null, lnoteLeft:ln?Math.round(ln.getBoundingClientRect().left):null };
})()`);
report.suites.stickyRestore = restored;
assert(Math.abs(restored.stickyLeft - stickyAfter.left) <= 2, '刷新后实验便签位置未恢复：' + JSON.stringify({ want: stickyAfter.left, got: restored.stickyLeft }));
assert(Math.abs(restored.lnoteLeft - lnoteAfter.left) <= 2, '刷新后实时便签位置未恢复：' + JSON.stringify({ want: lnoteAfter.left, got: restored.lnoteLeft }));
await shotTo('r34-sticky.png');

await go('模型演示.html', '?smoke=r34#view', 1800);
const per0 = await evaluate(`(function(){
  var tab=document.getElementById('modelTabPeriodic'); if(tab) tab.click();
  return new Promise(function(res){ setTimeout(function(){
    var cells=document.querySelectorAll('#ptGrid .pt-cell');
    var t0=document.querySelectorAll('#ptGrid .pt-cell[tabindex="0"]');
    var t1=document.querySelectorAll('#ptGrid .pt-cell[tabindex="-1"]');
    var h=t0[0]; if(h) h.focus();
    res({ cells:cells.length, tab0:t0.length, tabNeg:t1.length, first:h?Number(h.dataset.z):null, focusOk:document.activeElement===h, z:window.ModelPeriodic?window.ModelPeriodic.state.z:null });
  },800); });
})()`);
report.suites.periodicInit = per0;
assert(per0.cells === 118 && per0.tab0 === 1 && per0.tabNeg === 117, '周期表应恰 1 格 tabindex=0：' + JSON.stringify(per0));
assert(per0.first === 1 && per0.focusOk === true && per0.z === 0, '周期表初始焦点/状态异常：' + JSON.stringify(per0));

const perState = async () => evaluate(`(function(){
  var a=document.activeElement; var sel=document.querySelector('#ptGrid .pt-cell.sel');
  return { actTag:a&&a.className?a.className.split(' ')[0]:null, actZ:a&&a.dataset&&a.dataset.z?Number(a.dataset.z):null, selZ:sel?Number(sel.dataset.z):0, tab0:document.querySelectorAll('#ptGrid .pt-cell[tabindex="0"]').length, stateZ:window.ModelPeriodic.state.z, inGrid:!!(a&&a.closest&&a.closest('#ptGrid')) };
})()`);
await press('ArrowRight');
const perRight = await perState();
report.suites.periodicRight = perRight;
assert(perRight.inGrid === true && perRight.actZ === 2 && perRight.selZ === 2 && perRight.stateZ === 2 && perRight.tab0 === 1, 'ArrowRight 未从 H 到 He：' + JSON.stringify(perRight));
await press('ArrowDown');
const perDown = await perState();
report.suites.periodicDown = perDown;
assert(perDown.actZ === 10 && perDown.stateZ === 10 && perDown.tab0 === 1, 'ArrowDown 未从 He 到 Ne：' + JSON.stringify(perDown));
await press('End');
const perEnd = await perState();
await press('Home');
const perHome = await perState();
report.suites.periodicHomeEnd = { end: perEnd, home: perHome };
assert(perEnd.actZ === 118 && perEnd.stateZ === 118, 'End 未到 118 号元素：' + JSON.stringify(perEnd));
assert(perHome.actZ === 1 && perHome.stateZ === 1 && perHome.tab0 === 1, 'Home 未回 1 号元素：' + JSON.stringify(perHome));
await shotTo('r34-periodic.png');
const perReset = await evaluate(`(function(){
  document.getElementById('ptReset').click();
  return { z:window.ModelPeriodic.state.z, sel:document.querySelectorAll('#ptGrid .pt-cell.sel').length, tab0:document.querySelectorAll('#ptGrid .pt-cell[tabindex="0"]').length, empty:!!document.querySelector('#ptDetail .pt-empty'), search:document.getElementById('ptSearch').value, count:document.getElementById('ptCount').textContent };
})()`);
report.suites.periodicReset = perReset;
assert(perReset.z === 0 && perReset.sel === 0 && perReset.tab0 === 1 && perReset.empty === true && perReset.search === '' && perReset.count === '118 / 118', 'ptReset 未回初始：' + JSON.stringify(perReset));

const build = await evaluate(`(function(){
  var tab=document.getElementById('modelTabBuild'); if(tab) tab.click();
  return new Promise(function(res){ setTimeout(function(){
    var out={ label:document.getElementById('buildReset')?document.getElementById('buildReset').textContent:null };
    var pal=document.getElementById('atomPalette'); var btn=pal?pal.querySelector('button:not(.not-target)'):null;
    if(btn){ btn.click(); }
    out.pick=btn?btn.dataset.el:null;
    out.before={ total:document.getElementById('buildTotal').textContent, formula:document.getElementById('buildFormula').textContent };
    var rb=document.getElementById('buildReset'); if(rb) rb.click();
    out.after={ total:document.getElementById('buildTotal').textContent, formula:document.getElementById('buildFormula').textContent };
    res(out);
  },600); });
})()`);
report.suites.buildReset = build;
assert(build.before.total === '1', 'build 预备加原子失败：' + JSON.stringify(build));
assert(build.after.total === '0' && build.after.formula === '—', 'buildReset 未清零：' + JSON.stringify(build.after));
assert(build.label && build.label.indexOf('复位') >= 0, 'buildReset 文本缺复位：' + build.label);

const units = await evaluate(`(function(){
  var tab=document.getElementById('modelTabUnits'); if(tab) tab.click();
  return new Promise(function(res){ setTimeout(function(){
    var host=document.getElementById('model-units-host');
    var out={ mounted:!!(host&&host.children.length), label:document.getElementById('unitsReset')?document.getElementById('unitsReset').textContent:null };
    var auto=host?host.querySelector('[data-lu-action="auto"]'):null;
    if(auto) auto.click();
    out.before=window.LabUnitsView?Object.keys(window.LabUnitsView.state.counts).length:-1;
    out.checkedBefore=window.LabUnitsView?window.LabUnitsView.state.checked:null;
    var rb=document.getElementById('unitsReset'); if(rb) rb.click();
    out.after=window.LabUnitsView?Object.keys(window.LabUnitsView.state.counts).length:-1;
    out.checkedAfter=window.LabUnitsView?window.LabUnitsView.state.checked:null;
    res(out);
  },900); });
})()`);
report.suites.unitsReset = units;
assert(units.mounted === true, '模型#Units 未挂载');
assert(units.before > 0 && units.after === 0 && units.checkedAfter === false, 'unitsReset 未清空组装：' + JSON.stringify(units));
assert(units.label && units.label.indexOf('复位') >= 0, 'unitsReset 文本缺复位：' + units.label);

const compare = await evaluate(`(function(){
  var tab=document.getElementById('modelTabCompare'); if(tab) tab.click();
  return new Promise(function(res){ setTimeout(function(){
    var out={ label:document.getElementById('compareReset')?document.getElementById('compareReset').textContent:null };
    document.getElementById('mcDiff').click(); document.getElementById('mcBlind').click();
    var st=window.ModelCompare.state;
    out.before={ topic:st.topic, diff:st.diffOnly, blind:st.blind };
    document.getElementById('compareReset').click();
    out.after={ topic:st.topic, diff:st.diffOnly, blind:st.blind, dim:st.dim, revealed:Object.keys(st.revealed||{}).length };
    res(out);
  },700); });
})()`);
report.suites.compareReset = compare;
assert(compare.before.diff === true && compare.before.blind === true, 'compare 预备开关失败：' + JSON.stringify(compare.before));
assert(compare.after.diff === false && compare.after.blind === false && compare.after.revealed === 0, 'compareReset 未复位：' + JSON.stringify(compare.after));
assert(compare.label && compare.label.indexOf('复位') >= 0, 'compareReset 文本缺复位：' + compare.label);

await go('数学演示.html', '?smoke=r34#func', 1800);
const math = await evaluate(`(function(){
  localStorage.removeItem('wb-lab-3d-records-v1');
  var out={ btn:!!document.getElementById('mathFuncSave'), hash:location.hash };
  if(!out.btn && window.MathLab && window.MathLab.setModule){ window.MathLab.setModule('func'); out.btn=!!document.getElementById('mathFuncSave'); out.retry=true; }
  var b=document.getElementById('mathFuncSave'); if(!b) return out;
  b.click();
  var recs=[]; try{ recs=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); }catch(e){ out.err=String(e); }
  out.n=recs.length; out.rec=recs[0]||null;
  var B=window.LabDataBridge;
  out.bridge=B?{ label:B.SOURCE_LABELS['math-lab'], color:B.SOURCE_COLORS['math-lab'], subj:B.SUBJECT_LABELS.math, sourceLabel:B.sourceLabel?B.sourceLabel('math-lab'):null }:null;
  return out;
})()`);
report.suites.mathBridge = math;
assert(math.btn === true, '数学演示 #func 页未找到 #mathFuncSave：' + JSON.stringify(math));
assert(math.n >= 1 && math.rec, '点击 #mathFuncSave 后 wb-lab-3d-records-v1 未新增记录：' + JSON.stringify(math));
assert(math.rec.source === 'math-lab' && math.rec.subject === 'math', '数学记录 source/subject 异常：' + JSON.stringify(math.rec));
const ms = math.rec.summary || '';
assert(ms.indexOf('a = ') >= 0 && ms.indexOf('，h = ') >= 0 && ms.indexOf('，k = ') >= 0, '数学摘要缺 a/h/k：' + ms);
assert(ms.indexOf('顶点') >= 0 && ms.indexOf('判别式') >= 0 && ms.indexOf('值域') >= 0, '数学摘要缺顶点/判别式/值域：' + ms);
assert(math.bridge && math.bridge.label === '数学演示' && math.bridge.color && math.bridge.subj === '数学' && math.bridge.sourceLabel === '数学演示', '数据桥 math-lab 标签异常：' + JSON.stringify(math.bridge));
await shotTo('r34-math.png');

await go('物理演示.html', '?smoke=r34#mass', 1800);
const mass = await evaluate(`(function(){
  var t=document.querySelector('.subtab[data-phy="mass"]'); var sec=document.getElementById('phy-mass');
  if(t && sec && getComputedStyle(sec).display==='none') t.click();
  return new Promise(function(res){ setTimeout(function(){
    var c=document.querySelector('#phy-mass .ms-canvas-wrap canvas');
    res({ has:!!c, cursor:c?getComputedStyle(c).cursor:null, warn:document.getElementById('msWarn')?document.getElementById('msWarn').textContent:null, secShown:sec?getComputedStyle(sec).display!=='none':false });
  },600); });
})()`);
await setMedia('reduce'); await sleep(350);
const massReduce = await evaluate(`(function(){ var c=document.querySelector('#phy-mass .ms-canvas-wrap canvas'); return { cursor:c?getComputedStyle(c).cursor:null }; })()`);
await setMedia('no-preference');
report.suites.massCursor = { normal: mass, reduce: massReduce };
assert(mass.has === true && mass.secShown === true, '物理#mass 未显示或画布缺失：' + JSON.stringify(mass));
assert(mass.cursor === massReduce.cursor, 'reduce 与 normal 光标不一致：' + JSON.stringify({ n: mass.cursor, r: massReduce.cursor }));

report.errors = { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors };
assert(events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0, '浏览器控制台有错误：' + JSON.stringify(report.errors));
report.pass = true;
fs.writeFileSync(path.join(RESULT_DIR, 'r34-smoke.json'), JSON.stringify(report, null, 2));
console.log('PASS r34 smoke');
console.log(JSON.stringify({
  co2: { initial: co2.initial, row1: co2.row1.count, mass20: co2.mass20.tag + '/' + co2.mass20.v, excess: co2.excess.tag + '/' + co2.excess.v, row2: co2.row2.count },
  co2Reset,
  bench: bench.after,
  tit,
  planar,
  sticky: { dir: stickyDir, from: stickyBefore.left, to: stickyAfter.left, restored: restored.stickyLeft },
  lnote: { dir: lnoteDir, from: lnoteBefore.left, to: lnoteAfter.left, restored: restored.lnoteLeft },
  periodic: { init: per0, right: perRight, down: perDown, end: perEnd.actZ, home: perHome.actZ, reset: perReset },
  build: build.after,
  units: { before: units.before, after: units.after },
  compare: compare.after,
  math: { n: math.n, rec: math.rec, bridge: math.bridge },
  mass: { normal: mass.cursor, reduce: massReduce.cursor },
  errors: report.errors
}, null, 2));
try { ws.close(); } catch { /* ignore */ }
edge.kill();
server.close();
await sleep(200);
try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ }
