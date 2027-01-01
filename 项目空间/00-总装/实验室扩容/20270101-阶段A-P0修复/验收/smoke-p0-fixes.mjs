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
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(fs.readFileSync(fp));
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch { /* ignore */ } }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9900 + Math.floor(Math.random() * 300);
const PROFILE = path.join(os.tmpdir(), 'edge-p0-fixes-' + Date.now());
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
const waitReady = async () => { for (let i = 0; i < 100; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } } await sleep(1200); };
const setViewport = async (width, height, mobile) => { await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); };
const URL_PAGE = BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#incline';
const snap = () => evaluate(`(function(){
  var st=document.getElementById('labSticky'), ln=document.querySelector('#labLiveNotesDock .lnote-fixed'), head=document.querySelector('.page-head');
  function box(el){ if(!el) return null; var r=el.getBoundingClientRect(), cs=getComputedStyle(el); return {display:cs.display,visibility:cs.visibility,position:cs.position,collapsed:el.classList.contains('collapsed'),hidden:!!el.hidden,x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right),bottom:Math.round(r.bottom),inView:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}; }
  var a=box(st), b=box(ln);
  var overlap=0;
  if(a&&b&&a.display!=='none'&&b.display!=='none'){ var ox=Math.max(0,Math.min(a.right,b.right)-Math.max(a.x,b.x)); var oy=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)); overlap=Math.round(ox*oy); }
  var hr=head?head.getBoundingClientRect():null;
  return {vw:innerWidth,vh:innerHeight,scrollW:document.documentElement.scrollWidth,sticky:a,live:b,overlap:overlap,head:hr?{x:Math.round(hr.left),y:Math.round(hr.top),w:Math.round(hr.width),h:Math.round(hr.height)}:null};
})()`);
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await setViewport(1440, 1250, false);
const report = { mu: {}, keyboard: {}, desktop: {}, narrow: {}, resize: {}, savedBoth: {}, errors: {} };
await send('Page.navigate', { url: URL_PAGE });
await waitReady();
await evaluate(`['labStickyOpen','labStickyPos','labLiveNotesDockCollapsed','labLiveNotesDockPos'].forEach(function(k){localStorage.removeItem(k)}), 1`);
await send('Page.reload');
await waitReady();
report.mu = await evaluate(`(function(){
  var mu=document.getElementById('mu'), lbl=document.getElementById('lbl-mu'), E=window.LabExact;
  var initial={value:mu.value,label:lbl.textContent,expected:E?E.fracOf(0.15):'0.15',hasExact:!!E};
  mu.value='0.20'; mu.dispatchEvent(new Event('input',{bubbles:true}));
  var out={initial:initial,changed:{value:mu.value,label:lbl.textContent,expected:E?E.fracOf(0.2):'0.20'}};
  mu.value='0.15'; mu.dispatchEvent(new Event('input',{bubbles:true}));
  out.restored={value:mu.value,label:lbl.textContent};
  return out;
})()`);
report.keyboard = await evaluate(`(function(){
  var keys=['r','f','n','e','s','p','z','d'];
  function fire(k,mods){ var o={key:k,bubbles:true,cancelable:true}; for(var p in mods) o[p]=mods[p]; var ev=new KeyboardEvent('keydown',o); var ret=document.dispatchEvent(ev); return {key:k,prevented:ev.defaultPrevented,ret:ret}; }
  var mod={ctrl:[],meta:[],alt:[]};
  keys.forEach(function(k){ mod.ctrl.push(fire(k,{ctrlKey:true})); mod.meta.push(fire(k,{metaKey:true})); mod.alt.push(fire(k,{altKey:true})); });
  var plain={};
  ['r','?','h'].forEach(function(k){ plain[k]=fire(k,{}); });
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  return {mod:mod,plain:plain};
})()`);
report.desktop.before = await snap();
await evaluate(`localStorage.setItem('labStickyOpen','1'); localStorage.setItem('labLiveNotesDockCollapsed','0'); 1`);
await send('Page.reload');
await waitReady();
report.desktop.bothOpen = await snap();
await shotTo('p0-desktop-both-open.png');

await setViewport(390, 844, true);
await sleep(300);
await evaluate(`['labStickyOpen','labStickyPos','labLiveNotesDockCollapsed','labLiveNotesDockPos'].forEach(function(k){localStorage.removeItem(k)}), 1`);
await send('Page.reload');
await waitReady();
report.narrow.baseline = await snap();
await shotTo('p0-narrow-390-both-collapsed.png');
await evaluate(`document.getElementById('lsToggle').click(), 1`);
await sleep(420);
report.narrow.stickyExpanded = await snap();
await shotTo('p0-narrow-390-sticky-expanded.png');
await evaluate(`document.querySelector('#labLiveNotesDock .lnote-fixed .lnote-fold').click(), 1`);
await sleep(420);
report.narrow.liveExpanded = await snap();
await shotTo('p0-narrow-390-live-expanded.png');
await evaluate(`document.getElementById('lsToggle').click(), 1`);
await sleep(420);
report.narrow.stickyAgain = await snap();
await shotTo('p0-narrow-390-sticky-again.png');

await evaluate(`localStorage.setItem('labStickyOpen','1'); localStorage.setItem('labLiveNotesDockCollapsed','0'); localStorage.removeItem('labStickyPos'); localStorage.removeItem('labLiveNotesDockPos'); 1`);
await send('Page.reload');
await waitReady();
report.savedBoth.reload = await snap();
await shotTo('p0-narrow-390-saved-both.png');

await setViewport(1440, 1250, false);
await sleep(250);
await evaluate(`['labStickyOpen','labStickyPos','labLiveNotesDockCollapsed','labLiveNotesDockPos'].forEach(function(k){localStorage.removeItem(k)}), 1`);
await send('Page.reload');
await waitReady();
await evaluate(`localStorage.setItem('labStickyOpen','1'); localStorage.setItem('labLiveNotesDockCollapsed','0'); 1`);
await send('Page.reload');
await waitReady();
report.resize.wideBothOpen = await snap();
await setViewport(390, 844, true);
await sleep(550);
report.resize.narrowAfterResize = await snap();
await shotTo('p0-narrow-390-after-resize.png');

report.errors = { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors };
const d = report.desktop.bothOpen, nb = report.narrow.baseline, ne = report.narrow.stickyExpanded, nl = report.narrow.liveExpanded, na = report.narrow.stickyAgain, sb = report.savedBoth.reload, rw = report.resize.wideBothOpen, rn = report.resize.narrowAfterResize;
const modsOk = ['ctrl','meta','alt'].every((m) => report.keyboard.mod[m].every((x) => x.prevented === false && x.ret === true));
const checks = {
  muLabelNotZero: report.mu.initial.hasExact && report.mu.initial.label === report.mu.initial.expected && report.mu.initial.label !== '0' && report.mu.changed.label === report.mu.changed.expected && report.mu.changed.label !== '0' && report.mu.restored.label === report.mu.initial.expected,
  shortcutModifiersPassThrough: modsOk && report.keyboard.plain.r.prevented === true && report.keyboard.plain['?'].prevented === true && report.keyboard.plain.h.prevented === true,
  desktopBothStayOpen: d.sticky && d.live && !d.sticky.collapsed && !d.live.collapsed && d.sticky.position === 'fixed' && d.live.position === 'fixed' && d.overlap === 0 && d.scrollW <= d.vw + 1,
  narrowBaselinePills: nb.sticky && nb.live && nb.sticky.collapsed && nb.live.collapsed && nb.sticky.position === 'fixed' && nb.live.position === 'fixed' && nb.sticky.w <= 110 && nb.sticky.h <= 40 && nb.live.w <= 170 && nb.live.h <= 40 && nb.sticky.inView && nb.live.inView && nb.overlap === 0 && nb.scrollW <= nb.vw + 1,
  narrowStickyExclusive: ne.sticky && ne.live && !ne.sticky.collapsed && ne.live.collapsed && ne.sticky.position === 'fixed' && ne.live.position === 'fixed' && ne.sticky.inView && ne.live.inView && ne.overlap === 0 && ne.scrollW <= ne.vw + 1 && ne.head && nb.head && ne.head.x === nb.head.x && ne.head.w === nb.head.w && ne.head.h === nb.head.h,
  narrowLiveExclusive: nl.sticky && nl.live && nl.sticky.collapsed && !nl.live.collapsed && nl.sticky.position === 'fixed' && nl.live.position === 'fixed' && nl.sticky.inView && nl.live.inView && nl.overlap === 0 && nl.scrollW <= nl.vw + 1 && nl.live.w >= 200 && nl.live.w <= 301 && nl.head && nb.head && nl.head.x === nb.head.x && nl.head.w === nb.head.w && nl.head.h === nb.head.h,
  narrowStickyAgain: na.sticky && na.live && !na.sticky.collapsed && na.live.collapsed && na.overlap === 0 && na.scrollW <= na.vw + 1,
  narrowSavedBothResolved: sb.sticky && sb.live && !sb.sticky.collapsed && sb.live.collapsed && sb.overlap === 0 && sb.sticky.position === 'fixed' && sb.live.position === 'fixed' && sb.scrollW <= sb.vw + 1,
  desktopToNarrowAutoResolve: rw.sticky && rw.live && !rw.sticky.collapsed && !rw.live.collapsed && rw.overlap === 0 && rn.sticky && rn.live && !rn.sticky.collapsed && rn.live.collapsed && rn.overlap === 0 && rn.position !== 'static' && rn.sticky.position === 'fixed' && rn.live.position === 'fixed' && rn.scrollW <= rn.vw + 1,
  noErrors: events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0
};
report.checks = checks;
report.pass = Object.values(checks).every(Boolean);
fs.writeFileSync(path.join(OUT, 'p0-fixes-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, checks: report.checks, failed: Object.keys(checks).filter((k) => !checks[k]), errors: report.errors, mu: report.mu, overlap: { desktop: d.overlap, baseline: nb.overlap, sticky: ne.overlap, live: nl.overlap, again: na.overlap, savedBoth: sb.overlap, resize: rn.overlap }, widths: { stickyPill: nb.sticky && nb.sticky.w, livePill: nb.live && nb.live.w, stickyOpen: ne.sticky && ne.sticky.w, liveOpen: nl.live && nl.live.w } }, null, 2));
try { ws.close(); } catch { /* ignore */ }
try { edge.kill(); } catch { /* ignore */ }
server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 500);
