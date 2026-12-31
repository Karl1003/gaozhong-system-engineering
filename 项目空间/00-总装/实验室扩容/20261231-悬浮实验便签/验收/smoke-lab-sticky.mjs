/* smoke-lab-sticky.mjs — 物理演示「悬浮实验便签」真实 Edge 冒烟
 * 用法：node smoke-lab-sticky.mjs <zones/lab 目录> <输出目录>
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2]);
const APP = path.resolve(LAB, '..', '..');
const OUT = path.resolve(process.argv[3]);
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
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
    const data = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch { /* ignore */ } }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9800 + Math.floor(Math.random() * 500);
const PROFILE = path.join(os.tmpdir(), 'edge-lab-sticky-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1250', 'about:blank'], { stdio: 'ignore' });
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
const waitReady = async () => { for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } } await sleep(1100); };
const snapshotSticky = () => evaluate(`(function(){
  var el=document.getElementById('labSticky'); if(!el) return {exists:false};
  var r=el.getBoundingClientRect(), now=document.getElementById('lsNow'), body=document.getElementById('lsBody'), tog=document.getElementById('lsToggle');
  return {exists:true, display:getComputedStyle(el).display, position:getComputedStyle(el).position, collapsed:el.classList.contains('collapsed'), open:el.getAttribute('data-open'), ariaExpanded:tog.getAttribute('aria-expanded'), ariaLabel:tog.getAttribute('aria-label'), headTitle:document.getElementById('lsHead').title, toggleText:tog.textContent, title:document.querySelector('#lsHead b').textContent, posText:document.getElementById('lsPos').textContent, nowText:now.textContent, nowDisplay:getComputedStyle(now).display, bodyDisplay:getComputedStyle(body).display, bodyH:Math.round(body.getBoundingClientRect().height), stepText:(body.querySelector('.ls-step')||{textContent:''}).textContent, h4:(body.querySelector('h4')||{textContent:''}).textContent, rect:{x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right),bottom:Math.round(r.bottom)}, inView:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1, styleLeft:el.style.left, styleTop:el.style.top, vw:innerWidth, vh:innerHeight};
})()`);
const layoutSnap = () => evaluate(`(function(){
  var c=Array.from(document.querySelectorAll('.canvas-wrap')).find(function(el){return el.offsetParent!==null;});
  var h=document.querySelector('.page-head');
  function r(el){ if(!el) return null; var b=el.getBoundingClientRect(); return {x:Math.round(b.left),w:Math.round(b.width),h:Math.round(b.height)}; }
  return {bodyPadRight:getComputedStyle(document.body).paddingRight, bodyPadLeft:getComputedStyle(document.body).paddingLeft, canvas:r(c), head:r(h), scrollW:document.documentElement.scrollWidth, innerW:innerWidth};
})()`);

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1250, deviceScaleFactor: 1, mobile: false });

const report = { page: '物理演示.html#incline', hashes: {}, initialCollapsed: {}, expanded: {}, layout: {}, step: {}, collapsedAgain: {}, keyboard: {}, drag: {}, reload: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#incline' });
await waitReady();
await evaluate(`localStorage.removeItem('labStickyOpen'); localStorage.removeItem('labStickyPos'); 1`);
await send('Page.reload');
await waitReady();

report.hashes = await evaluate(`(function(){ var k=LabCoach.getActiveKey(); var p=window.LabProcedures&&LabProcedures[k]; return {key:k,total:p&&p.steps?p.steps.length:0,first:p&&p.steps?p.steps[0].t:'',second:p&&p.steps&&p.steps[1]?p.steps[1].t:''}; })()`);
report.layout.collapsed = await layoutSnap();
report.initialCollapsed = await snapshotSticky();
await shotTo('sticky-desktop-collapsed.png');

await evaluate(`document.getElementById('lsToggle').click(), 1`);
await sleep(260);
report.expanded = await snapshotSticky();
report.layout.expanded = await layoutSnap();
await shotTo('sticky-desktop-expanded.png');

await evaluate(`document.getElementById('lsNext').click(), 1`);
await sleep(260);
report.step.afterNext = await snapshotSticky();
report.step.expectedSecond = report.hashes.second;

await evaluate(`document.getElementById('lsToggle').click(), 1`);
await sleep(260);
report.collapsedAgain = await snapshotSticky();
await shotTo('sticky-desktop-step2-collapsed.png');

await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'n',bubbles:true})), 1`);
await sleep(240);
report.keyboard.afterN = await snapshotSticky();
await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'n',bubbles:true})), 1`);
await sleep(240);
report.keyboard.afterN2 = await snapshotSticky();

report.drag.before = await snapshotSticky();
await evaluate(`(function(){
  var h=document.getElementById('lsHead'); var r=h.getBoundingClientRect();
  var sx=Math.round(r.left+Math.min(70,r.width/2)), sy=Math.round(r.top+r.height/2);
  h.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:21,clientX:sx,clientY:sy}));
  document.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:21,clientX:sx-200,clientY:sy-170}));
  document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:21,clientX:sx-200,clientY:sy-170}));
  return {sx:sx,sy:sy};
})()`);
await sleep(260);
report.drag.after = await snapshotSticky();
report.drag.stored = await evaluate(`(function(){ try{ return JSON.parse(localStorage.getItem('labStickyPos')||'null'); }catch(e){ return null; } })()`);

await send('Page.reload');
await waitReady();
report.reload = await snapshotSticky();

await evaluate(`(function(){
  var h=document.getElementById('lsHead'); var r=h.getBoundingClientRect();
  var sx=Math.round(r.left+Math.min(70,r.width/2)), sy=Math.round(r.top+r.height/2);
  h.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:22,clientX:sx,clientY:sy}));
  document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:22,clientX:sx,clientY:sy}));
  return 1;
})()`);
await sleep(260);
report.reload.clickPillToExpand = await snapshotSticky();

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(250);
await evaluate(`localStorage.removeItem('labStickyOpen'); localStorage.removeItem('labStickyPos'); 1`);
await send('Page.reload');
await waitReady();
report.narrow.collapsed = await snapshotSticky();
report.narrow.collapsedLayout = await layoutSnap();
await shotTo('sticky-narrow-390-collapsed.png');
await evaluate(`document.getElementById('lsToggle').click(), 1`);
await sleep(300);
report.narrow.expanded = await snapshotSticky();
report.narrow.expandedLayout = await layoutSnap();
await shotTo('sticky-narrow-390-expanded.png');

await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1250, deviceScaleFactor: 1, mobile: false });
report.crossPages = {};
for (const item of [{ name: 'chem', file: '化学演示.html', hash: '#bench' }, { name: 'bio', file: '生物演示.html', hash: '#microscope' }]) {
  await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent(item.file) + item.hash });
  await waitReady();
  await evaluate(`localStorage.removeItem('labStickyOpen'); localStorage.removeItem('labStickyPos'); 1`);
  await send('Page.reload');
  await waitReady();
  report.crossPages[item.name] = { file: item.file + item.hash, hash: await evaluate(`(function(){ var k=LabCoach.getActiveKey(); var p=window.LabProcedures&&LabProcedures[k]; return {key:k,total:p&&p.steps?p.steps.length:0,first:p&&p.steps?p.steps[0].t:''}; })()`), snap: await snapshotSticky() };
}

report.errors = { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors };
const checks = {
  pageHasProcedure: report.hashes.total >= 3 && !!report.hashes.first && !!report.hashes.second,
  initialCollapsedVisible: report.initialCollapsed.exists && report.initialCollapsed.display !== 'none' && report.initialCollapsed.collapsed && report.initialCollapsed.position === 'fixed' && report.initialCollapsed.rect.w >= 56 && report.initialCollapsed.rect.w <= 110 && report.initialCollapsed.rect.h >= 22 && report.initialCollapsed.rect.h <= 40 && report.initialCollapsed.inView,
  initialShowsCurrentStep: report.initialCollapsed.posText === '1/' + report.hashes.total && report.initialCollapsed.nowText === report.hashes.first && report.initialCollapsed.nowDisplay === 'none' && (report.initialCollapsed.headTitle || '').indexOf(report.hashes.first) >= 0 && report.initialCollapsed.ariaExpanded === 'false' && report.initialCollapsed.ariaLabel === '展开实验便签' && report.initialCollapsed.toggleText === '▸',
  expandFloating: report.expanded.collapsed === false && report.expanded.ariaExpanded === 'true' && report.expanded.toggleText === '收起' && report.expanded.nowDisplay === 'none' && report.expanded.bodyDisplay !== 'none' && report.expanded.bodyH > 60 && report.expanded.inView,
  noLayoutOccupy: report.layout.expanded.bodyPadRight === report.layout.collapsed.bodyPadRight && report.layout.expanded.bodyPadRight === '0px' && report.layout.expanded.canvas && report.layout.collapsed.canvas && report.layout.expanded.canvas.x === report.layout.collapsed.canvas.x && report.layout.expanded.canvas.w === report.layout.collapsed.canvas.w && report.layout.expanded.head && report.layout.collapsed.head && report.layout.expanded.head.x === report.layout.collapsed.head.x && report.layout.expanded.head.w === report.layout.collapsed.head.w,
  stepFollowsNext: report.step.afterNext.collapsed === false && report.step.afterNext.posText === '2/' + report.hashes.total && report.step.afterNext.nowText === report.step.expectedSecond && report.step.afterNext.h4 === report.step.expectedSecond && report.step.afterNext.stepText.indexOf('第 2 / ' + report.hashes.total + ' 步') >= 0,
  collapseKeepsStepPill: report.collapsedAgain.collapsed && report.collapsedAgain.display !== 'none' && report.collapsedAgain.rect.w <= 110 && report.collapsedAgain.rect.h <= 40 && report.collapsedAgain.inView && report.collapsedAgain.posText === '2/' + report.hashes.total && report.collapsedAgain.nowText === report.step.expectedSecond && report.collapsedAgain.nowDisplay === 'none' && (report.collapsedAgain.headTitle || '').indexOf(report.step.expectedSecond) >= 0 && report.collapsedAgain.toggleText === '▸' && report.collapsedAgain.ariaExpanded === 'false' && report.collapsedAgain.rect.w < report.expanded.rect.w * 0.45,
  keyboardNToggles: report.keyboard.afterN.collapsed === false && report.keyboard.afterN2.collapsed === true,
  dragMovesAndSaves: report.drag.after.exists && report.drag.after.styleLeft !== report.drag.before.styleLeft && report.drag.after.styleTop !== report.drag.before.styleTop && report.drag.stored && report.drag.after.styleLeft === report.drag.stored.x + 'px' && report.drag.after.styleTop === report.drag.stored.y + 'px' && report.drag.after.inView,
  reloadRestoresPositionAndCollapse: report.reload.exists && report.reload.collapsed && report.reload.styleLeft === report.drag.stored.x + 'px' && report.reload.styleTop === report.drag.stored.y + 'px' && report.reload.inView,
  clickCollapsedPillExpands: report.reload.clickPillToExpand.collapsed === false && report.reload.clickPillToExpand.ariaExpanded === 'true' && report.reload.clickPillToExpand.inView,
  narrowCollapsedFits: report.narrow.collapsed.exists && report.narrow.collapsed.display !== 'none' && report.narrow.collapsed.collapsed && report.narrow.collapsed.inView && report.narrow.collapsed.rect.w <= 110 && report.narrow.collapsedLayout.scrollW <= report.narrow.collapsedLayout.innerW + 1 && report.narrow.collapsed.posText === '1/' + report.hashes.total && report.narrow.collapsed.nowDisplay === 'none' && (report.narrow.collapsed.headTitle || '').indexOf(report.hashes.first) >= 0,
  narrowExpandedFits: report.narrow.expanded.exists && report.narrow.expanded.collapsed === false && report.narrow.expanded.inView && report.narrow.expanded.rect.w <= 301 && report.narrow.expanded.rect.w >= 200 && report.narrow.expandedLayout.scrollW <= report.narrow.expandedLayout.innerW + 1,
  crossPages: ['chem', 'bio'].every((k) => { const c = report.crossPages[k]; return c && c.hash.total >= 3 && c.snap.exists && c.snap.display !== 'none' && c.snap.collapsed && c.snap.rect.w <= 110 && c.snap.inView && c.snap.posText === '1/' + c.hash.total && c.snap.nowDisplay === 'none' && (c.snap.headTitle || '').indexOf(c.hash.first) >= 0; }),
  noErrors: events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0
};
report.checks = checks;
report.pass = Object.values(checks).every(Boolean);
fs.writeFileSync(path.join(OUT, 'lab-sticky-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, checks: report.checks, failed: Object.keys(checks).filter((k) => !checks[k]), errors: report.errors, hashes: report.hashes }, null, 2));
try { ws.close(); } catch { /* ignore */ }
try { edge.kill(); } catch { /* ignore */ }
server.close();
process.exit(report.pass ? 0 : 1);
