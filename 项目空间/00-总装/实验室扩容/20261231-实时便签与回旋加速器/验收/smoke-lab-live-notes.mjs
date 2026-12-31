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
    const data = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch { /* ignore */ } }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9300 + Math.floor(Math.random() * 500);
const PROFILE = path.join(os.tmpdir(), 'edge-live-notes-' + Date.now());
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
const waitReady = async () => { for (let i = 0; i < 100; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } } };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1250, deviceScaleFactor: 1, mobile: false });

const noteSnap = `function noteSnap(){ var n=document.querySelector('.lnote-fixed'); if(!n) return null; var r=n.getBoundingClientRect(), cs=getComputedStyle(n); return {hidden:!!n.hidden,shown:cs.display!=='none'&&cs.visibility!=='hidden'&&!n.hidden,pos:cs.position,cls:n.className,w:Math.round(r.width),h:Math.round(r.height),left:Math.round(r.left),top:Math.round(r.top),x:Math.round(r.left),y:Math.round(r.top),title:((n.querySelector('.lnote-title')||{}).textContent||'').trim(),rows:n.querySelectorAll('.lnote-row').length,aria:n.getAttribute('aria-label')||''}; } function stickySnap(){ var s=document.getElementById('labSticky'); if(!s) return null; var r=s.getBoundingClientRect(), cs=getComputedStyle(s); return {shown:cs.display!=='none'&&cs.visibility!=='hidden',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height),cls:s.className,txt:s.textContent.replace(/\\s+/g,' ').trim().slice(0,60)}; }`;
const report = { page: '物理演示.html#comm', initial: {}, expanded: {}, drag: {}, collapsed: {}, persisted: {}, procedureTabs: {}, chem: {}, bio: {}, model: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#comm' });
await waitReady(); await sleep(1600);
report.initial = await evaluate(`(function(){ ${noteSnap} return {note:noteSnap(),sticky:stickySnap(),inCard:document.querySelectorAll('#phy-comm .card > .lnote').length,canvas:(function(){var r=document.getElementById('cmCanvas').getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width)};})(),body:document.body.className}; })()`);
await evaluate(`(document.getElementById('phy-comm').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(250);
await shotTo('notes-comm-collapsed.png');

report.expanded = await evaluate(`(function(){ ${noteSnap} return new Promise(function(resolve){
  var n=document.querySelector('.lnote-fixed'), h=n.querySelector('.lnote-head'), r0=h.getBoundingClientRect();
  var px=r0.left+r0.width/2, py=r0.top+r0.height/2;
  h.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:41,clientX:px,clientY:py}));
  h.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:41,clientX:px,clientY:py}));
  setTimeout(function(){ ${noteSnap} var c=document.getElementById('cmCanvas').getBoundingClientRect(); resolve({note:noteSnap(),sticky:stickySnap(),canvas:{x:Math.round(c.left),y:Math.round(c.top),w:Math.round(c.width)},pos:localStorage.getItem('labLiveNotesDockPos'),col:localStorage.getItem('labLiveNotesDockCollapsed')}); },220);
});})()`);
await sleep(150);
await shotTo('notes-comm-expanded.png');

report.drag = await evaluate(`(function(){ ${noteSnap} return new Promise(function(resolve){
  var n=document.querySelector('.lnote-fixed'), h=n.querySelector('.lnote-head'), r0=h.getBoundingClientRect();
  var sx=r0.left+r0.width/2, sy=r0.top+r0.height/2;
  h.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:42,clientX:sx,clientY:sy}));
  h.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:42,clientX:sx+140,clientY:sy-300}));
  setTimeout(function(){
    h.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:42,clientX:sx+140,clientY:sy-300}));
    h.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:42,clientX:sx+140,clientY:sy-300}));
    setTimeout(function(){ ${noteSnap} resolve({note:noteSnap(),pos:localStorage.getItem('labLiveNotesDockPos'),col:localStorage.getItem('labLiveNotesDockCollapsed'),canvas:(function(){var r=document.getElementById('cmCanvas').getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width)};})()}); },120);
  },80);
});})()`);
await sleep(120);
await shotTo('notes-comm-dragged.png');

report.collapsed = await evaluate(`(function(){ ${noteSnap} return new Promise(function(resolve){
  var n=document.querySelector('.lnote-fixed'), h=n.querySelector('.lnote-head'), r0=h.getBoundingClientRect();
  var px=r0.left+r0.width/2, py=r0.top+r0.height/2;
  h.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:43,clientX:px,clientY:py}));
  h.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:43,clientX:px,clientY:py}));
  setTimeout(function(){ ${noteSnap} resolve({note:noteSnap(),pos:localStorage.getItem('labLiveNotesDockPos'),col:localStorage.getItem('labLiveNotesDockCollapsed')}); },200);
});})()`);

await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#comm' });
await waitReady(); await sleep(1500);
report.persisted = await evaluate(`(function(){ ${noteSnap} return {note:noteSnap(),pos:localStorage.getItem('labLiveNotesDockPos'),col:localStorage.getItem('labLiveNotesDockCollapsed'),sticky:stickySnap()}; })()`);

report.procedureTabs = await evaluate(`(async function(){
  const keys=['em','lenz','ac','transformer','osc','lens']; const out={};
  for (const k of keys){ document.querySelector('.subtab[data-phy="'+k+'"]').click(); await new Promise(r=>setTimeout(r,260));
    const s=document.getElementById('labSticky'); const r=s?s.getBoundingClientRect():null; const cs=s?getComputedStyle(s):null;
    out[k]={shown:!!s&&cs.display!=='none'&&cs.visibility!=='hidden',pos:cs?cs.position:'',collapsed:s?s.classList.contains('collapsed'):false,w:r?Math.round(r.width):0,txt:s?s.textContent.replace(/\\s+/g,' ').trim().slice(0,36):'',name:window.LabCoachData&&LabCoachData.LABS&&LabCoachData.LABS['phy:'+k]?LabCoachData.LABS['phy:'+k].name:''};
  }
  out.procedures=keys.map(k=>!!(window.LabProcedures&&LabProcedures['phy:'+k]));
  return out;
})()`);
await evaluate(`document.querySelector('.subtab[data-phy="comm"]').click(), 1`);
await sleep(250);

await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('化学演示.html') });
await waitReady(); await sleep(1500);
report.chem = await evaluate(`(function(){ ${noteSnap} var root=document.getElementById('view-chem'); return {note:noteSnap(),viewVisible:!!root&&getComputedStyle(root).display!=='none',dockCount:document.querySelectorAll('#labLiveNotesDock').length,pos:localStorage.getItem('labLiveNotesDockPos')}; })()`);
await shotTo('notes-chem-collapsed.png');

await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('生物演示.html') });
await waitReady(); await sleep(1500);
report.bio = await evaluate(`(function(){ ${noteSnap} var root=document.getElementById('view-bio'); return {note:noteSnap(),viewVisible:!!root&&getComputedStyle(root).display!=='none',dockCount:document.querySelectorAll('#labLiveNotesDock').length}; })()`);

await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('模型演示.html') });
await waitReady(); await sleep(1500);
report.model = await evaluate(`(function(){ ${noteSnap} var root=document.getElementById('view-model'); return {note:noteSnap(),viewVisible:!!root&&getComputedStyle(root).display!=='none',dockCount:document.querySelectorAll('#labLiveNotesDock').length}; })()`);
await shotTo('notes-model-collapsed.png');

report.errors = events;
const i = report.initial, ex = report.expanded, dr = report.drag, co = report.collapsed, pe = report.persisted, pt = report.procedureTabs, ch = report.chem, bi = report.bio, mo = report.model;
const tabsOk = ['em','lenz','ac','transformer','osc','lens'].every((k) => pt[k] && pt[k].shown && pt[k].pos === 'fixed' && pt[k].collapsed && pt[k].w <= 100 && pt[k].name.length > 0);
report.pass = i.note && i.note.shown && i.note.pos === 'fixed' && i.note.cls.includes('collapsed') && i.note.w === 162 && i.note.h === 32 && i.note.title.includes('实时 · 物理') && i.note.rows === 4
  && i.sticky && i.sticky.shown && i.sticky.pos === 'fixed' && i.sticky.cls.includes('collapsed') && i.sticky.w === 89 && i.sticky.h === 30 && i.sticky.txt.includes('1/5') && i.sticky.txt.includes('认识')
  && i.inCard === 0 && i.body.includes('has-sticky') && i.body.includes('sticky-collapsed')
  && ex.note && ex.note.shown && ex.note.pos === 'fixed' && !ex.note.cls.includes('collapsed') && ex.note.w > 250 && ex.note.h > 180 && ex.note.rows === 4 && ex.note.aria.includes('已展开')
  && ex.canvas.x === i.canvas.x && ex.canvas.w === i.canvas.w
  && ex.sticky.w === i.sticky.w && ex.sticky.h === i.sticky.h && ex.col === '0'
  && dr.note && !dr.note.cls.includes('collapsed') && dr.pos && Math.abs(dr.note.left - dr.note.x) <= 1 && dr.canvas.x === i.canvas.x && dr.canvas.w === i.canvas.w
  && Math.abs(JSON.parse(dr.pos).x - dr.note.left) <= 2 && Math.abs(JSON.parse(dr.pos).y - dr.note.top) <= 2
  && dr.note.left > ex.note.left + 80 && dr.note.top < ex.note.top - 200
  && co.note && co.note.cls.includes('collapsed') && co.note.w === 162 && co.note.h === 32 && co.col === '1' && co.pos === dr.pos
  && pe.note && pe.note.shown && pe.note.cls.includes('collapsed') && Math.abs(pe.note.left - dr.note.left) <= 1 && Math.abs(pe.note.top - dr.note.top) <= 1 && pe.col === '1' && pe.pos === dr.pos
  && pe.sticky && pe.sticky.shown && pe.sticky.pos === 'fixed'
  && pt.procedures.every(Boolean) && tabsOk
  && ch.note && ch.note.shown && ch.note.pos === 'fixed' && ch.note.title.includes('化学') && ch.note.w <= 170 && ch.dockCount === 1 && ch.viewVisible
  && bi.note && bi.note.shown && bi.note.pos === 'fixed' && bi.note.title.includes('生物') && bi.dockCount === 1 && bi.viewVisible
  && mo.note && mo.note.shown && mo.note.pos === 'fixed' && mo.note.title.includes('模型') && mo.dockCount === 1 && mo.viewVisible
  && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'lab-live-notes-smoke.json'), JSON.stringify(report, null, 2));
console.log('lab live notes smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
