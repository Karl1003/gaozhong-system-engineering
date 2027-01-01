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
const PORT = 11800 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-chem-oxid-' + Date.now());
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
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1320, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

const report = { page: '化学演示.html#oxid', checks: {}, hot: {}, dipped: {}, saved: {}, auto: {}, narrow: {}, errors: {}, pass: false };
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const snapshotExpr = `(function(){
  function txt(id){ var e=document.getElementById(id); return e?e.textContent.trim():null; }
  function sticky(){ var s=document.getElementById('labSticky'); var n=document.querySelector('.lnote-fixed'); function info(e){ if(!e) return null; var cs=getComputedStyle(e), r=e.getBoundingClientRect(); return {shown:cs.display!=='none'&&cs.visibility!=='hidden',hidden:!!e.hidden,pos:cs.position,w:Math.round(r.width),h:Math.round(r.height)}; } return {sticky:info(s),note:info(n)}; }
  var ox=window.ChemOxid, m=ox&&ox.state?ox.state.m:null, c=document.getElementById('oxCanvas');
  var rows=document.querySelectorAll('#oxRows tr');
  return {
    ver:ox?ox.version:null, hasInit:!!(ox&&ox.state), visible:!!(ox&&ox.state&&ox.state.visible),
    tab:(document.querySelector('.subtab[data-chem].on')||{getAttribute:function(){return '';}}).getAttribute('data-chem'),
    panelDisplay:getComputedStyle(document.getElementById('chem-oxid')).display,
    hash:location.hash,
    steps:document.querySelectorAll('#oxFlow .flow-step').length, stepOn:document.querySelectorAll('#oxFlow .flow-step.on').length,
    stepOnIdx:(function(){ var a=document.querySelectorAll('#oxFlow .flow-step'); for(var i=0;i<a.length;i++){ if(a[i].classList.contains('on')) return i; } return -1; })(),
    tips:document.querySelectorAll('#oxTips li').length,
    eq:txt('oxEqTotal'), phase:txt('oxPhase'), temp:txt('oxTemp'), cover:txt('oxCover'), yieldTxt:txt('oxYield'), cyclesTxt:txt('oxCycles'), theory:txt('oxTheory'),
    tag:txt('oxTag'), phen:txt('oxPhen'), hint:txt('oxHint'), count:txt('oxCount'), massLbl:txt('oxMassLbl'),
    canvas:{w:c?c.clientWidth:0,h:c?c.clientHeight:0},
    rows:rows.length, rowText:rows.length?rows[0].textContent.trim():'',
    fullLink:(document.getElementById('oxFullLink')||{}).getAttribute?document.getElementById('oxFullLink').getAttribute('href'):'',
    state: m?{lampOn:m.lampOn,pos:m.pos,tempC:m.tempC,oxide:m.oxide,cycles:m.cycles,acetaldehydeMmol:m.acetaldehydeMmol,o2Mmol:m.o2Mmol,wireG:m.wireG,lastEvent:m.lastEvent}:null,
    stRows: ox&&ox.state&&ox.state.rows?ox.state.rows.length:0,
    autoOn: !!(ox&&ox.state&&ox.state.auto), autoTarget: ox&&ox.state?ox.state.autoTarget:0,
    pulse: document.getElementById('oxArt').classList.contains('ox-pulse'),
    reduced: !!(ox&&ox.state&&ox.state.reduced),
    artClass: document.getElementById('oxArt').className,
    sticky: sticky(),
    docOverflow: document.documentElement.scrollWidth>window.innerWidth+1,
    panelOverflow: (function(){ var p=document.getElementById('chem-oxid'); return p.scrollWidth>p.clientWidth+1; })()
  };
})()`;
const snap = () => evaluate(snapshotExpr);

await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('化学演示.html') + '#oxid' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1800);

report.checks = await snap();
if (!(report.checks.ver === '1.0.0' && report.checks.hasInit && report.checks.visible)) { console.error('DEBUG', JSON.stringify({ checks: report.checks, events }, null, 2)); }
assert(report.checks.ver === '1.0.0' && report.checks.hasInit && report.checks.visible, 'ChemOxid 未就绪或未显示');
assert(report.checks.reduced === false, '动态路径应在 no-preference 下运行');
assert(report.checks.tab === 'oxid' && report.checks.panelDisplay !== 'none' && report.checks.hash === '#oxid', '初始页签应为 oxid');
assert(report.checks.steps === 5 && report.checks.stepOn === 1 && report.checks.tips === 4, '流程步或易错点数异常');
assert(report.checks.eq && report.checks.eq.includes('2CH₃CH₂OH') && report.checks.eq.includes('2CH₃CHO'), '总反应式缺失');
assert(report.checks.canvas.w > 200 && report.checks.canvas.h > 120, '画布尺寸异常');
assert(report.checks.phase === '待加热' && report.checks.state.cycles === 0 && report.checks.state.oxide === 0 && report.checks.rows === 1, '初始状态异常');
assert(report.checks.sticky.sticky && report.checks.sticky.sticky.shown && report.checks.sticky.sticky.pos === 'fixed', '实验便签不是 fixed');
assert(report.checks.sticky.note && report.checks.sticky.note.shown && report.checks.sticky.note.pos === 'fixed', '实时便签不是 fixed');
assert(report.checks.fullLink === '全真实验室.html#station-bench', '全真深链异常');
await evaluate(`(document.getElementById('chem-oxid').scrollIntoView({block:'start'}), window.scrollBy(0,-110), 1)`);
await sleep(250);
await shotTo('oxid-initial.png');

await evaluate(`(document.getElementById('oxLamp').click(), 1)`);
await sleep(3300);
report.hot = await snap();
assert(report.hot.state.lampOn && report.hot.state.tempC >= 440 && report.hot.state.oxide >= 0.9, '灼烧后应达高温高 CuO 覆盖：' + JSON.stringify(report.hot.state));
assert(report.hot.phase.includes('趁热插入'), '灼烧阶段文案异常：' + report.hot.phase);
assert(report.hot.stepOnIdx === 1, '流程步未推进到第 2 步：' + report.hot.stepOnIdx);
await shotTo('oxid-hot.png');

await evaluate(`(document.getElementById('oxDip').click(), 1)`);
let done = null;
for (let i = 0; i < 60; i++) { await sleep(100); const s = await snap(); if (s.stRows >= 1 && s.state.cycles >= 1 && s.rows >= 1) { done = s; break; } }
assert(done, '插入乙醇后未完成第 1 轮循环');
report.dipped = { ...done, pulseSeen: done.pulse };
assert(done.state.pos === 'tube' && done.state.cycles === 1 && done.state.acetaldehydeMmol > 8 && done.state.acetaldehydeMmol <= 10.01, '第 1 轮产率异常：' + JSON.stringify(done.state));
assert(done.rows === 1 && done.count === '1 条' && done.rowText.includes('0.64'), '实验记录表未写入：' + done.rowText);
assert(done.phase.includes('已变红'), '还原后阶段文案异常：' + done.phase);
assert(done.pulse, '完成一轮后未挂 ox-pulse 动效类：reduced=' + done.reduced + ' class=' + done.artClass);
await sleep(120);
await shotTo('oxid-reduced.png');

report.saved = await evaluate(`(function(){
  document.getElementById('oxSave').click();
  var nb=window.LabNotebook&&LabNotebook.list?LabNotebook.list():[];
  var recs=window.LabDataBridge&&LabDataBridge.records3D?LabDataBridge.records3D():[];
  var first=recs[0]||null, nbLast=nb.length?nb[nb.length-1]:null;
  return {nbCount:nb.length, nbLast:nbLast, rec:first, hint:document.getElementById('oxHint').textContent.trim()};
})()`);
assert(report.saved.nbCount >= 1 && report.saved.nbLast && String(report.saved.nbLast.experiment).includes('乙醇的催化氧化'), '记录本未写入');
assert(report.saved.rec && report.saved.rec.source === 'chem-oxid' && report.saved.rec.subject === 'chem' && report.saved.rec.stationId === 'bench', '数据桥记录异常：' + JSON.stringify(report.saved.rec));
assert(report.saved.rec.summary.includes('乙醛') && report.saved.hint.includes('已保存'), '摘要或提示异常：' + report.saved.hint);

await evaluate(`(document.getElementById('oxReset').click(), 1)`);
await sleep(250);
const afterReset = await snap();
assert(afterReset.state.cycles === 0 && afterReset.state.oxide === 0 && afterReset.stRows === 0 && afterReset.phase === '待加热' && afterReset.rows === 1, '重置未清空状态或记录');

await evaluate(`(document.getElementById('oxAuto').click(), 1)`);
let autoDone = null;
for (let i = 0; i < 400; i++) { await sleep(100); const s = await snap(); if (s.state.cycles >= 3 && !s.autoOn && s.rows === 3 && s.stRows === 3) { autoDone = s; break; } }
assert(autoDone, '自动演示 3 次未在 40 s 内完成：' + JSON.stringify((await snap()).state));
report.auto = { cycles: autoDone.state.cycles, acetaldehydeMmol: autoDone.state.acetaldehydeMmol, o2Mmol: autoDone.state.o2Mmol, rows: autoDone.rows, count: autoDone.count, phase: autoDone.phase, lastEvent: autoDone.state.lastEvent, stRows: autoDone.stRows };
assert(autoDone.state.cycles === 3 && autoDone.state.acetaldehydeMmol > 26, '自动演示 3 轮累计产率异常');
assert(autoDone.rows === 3 && autoDone.stRows === 3, '自动演示 3 轮记录行数异常：' + autoDone.rows);
assert(autoDone.state.lastEvent.includes('自动演示完成'), '自动演示完成文案缺失：' + autoDone.state.lastEvent);
await sleep(150);
await shotTo('oxid-auto-3cycles.png');

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: true });
await sleep(600);
await evaluate(`(function(){ var e=document.getElementById('chem-oxid'); window.scrollTo(0, Math.max(0, e.getBoundingClientRect().top + window.scrollY - 60)); return 1; })()`);
await sleep(300);
report.narrow = await snap();
assert(report.narrow.docOverflow === false && report.narrow.panelOverflow === false, '390 窄屏出现横向溢出');
assert(report.narrow.sticky.sticky && report.narrow.sticky.sticky.pos === 'fixed' && report.narrow.sticky.note && report.narrow.sticky.note.pos === 'fixed', '390 窄屏便签不是 fixed');
await shotTo('oxid-narrow-390.png');

report.errors = { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors };
assert(events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0, '浏览器控制台有错误：' + JSON.stringify(report.errors));
report.pass = true;
fs.writeFileSync(path.join(RESULT_DIR, 'chem-oxid-smoke.json'), JSON.stringify(report, null, 2));
console.log('PASS chem-oxid smoke');
console.log(JSON.stringify({ hotPhase: report.hot.phase, dip: report.dipped.state, auto: report.auto, narrowSticky: report.narrow.sticky, errors: report.errors }, null, 2));
try { ws.close(); } catch { /* ignore */ }
edge.kill();
server.close();
await sleep(200);
try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ }
