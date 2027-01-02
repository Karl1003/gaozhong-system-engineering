import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2]);
const APP = path.resolve(LAB, '..', '..');
const OUT = path.resolve(process.argv[3] || '.');
const RESULT_DIR = path.join(OUT, 'result');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(RESULT_DIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const HARNESS = '<!doctype html><html><head><meta charset="utf-8"><title>r40-sound-harness</title></head><body style="margin:0"><iframe id="labFrame" src="/zones/lab/%E7%89%A9%E7%90%86%E6%BC%94%E7%A4%BA.html?base=coldlight&theme=day#incline" style="width:1200px;height:820px;border:0"></iframe><script>window.__msgs=[];window.addEventListener("message",function(e){if(e.data&&e.data.source==="wb-lab"&&e.data.type==="lab-sfx")window.__msgs.push(e.data.category);});</script></body></html>';
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (u.pathname === '/api/site') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }); res.end('{}'); return; }
    if (u.pathname === '/__r40_harness.html') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(HARNESS); return; }
    const rel = decodeURIComponent(u.pathname.replace(/^\/+/, ''));
    const fp = path.join(APP, rel);
    if (!fp.startsWith(APP)) { res.writeHead(403); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(fs.readFileSync(fp));
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch {} }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 16400 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-r40-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1200', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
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
const waitReady = async () => { for (let i = 0; i < 100; i++) { await sleep(120); try { if (await evaluate('document.readyState') === 'complete') break; } catch {} } };
const setViewport = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
const setMedia = (v) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: v }] });
let navSeq = 0;
const goHash = async (file, query, hash, waitMs) => {
  const url = BASE + '/zones/lab/' + encodeURIComponent(file) + query + (query.includes('?') ? '&' : '?') + '_=' + (++navSeq) + (hash ? '#' + hash : '');
  await send('Page.navigate', { url });
  await waitReady();
  await sleep(waitMs);
};
const errBase = () => ({ ex: events.exceptions.length, ce: events.consoleErrors.length, le: events.logErrors.length });
const errDelta = (b) => ({ exceptions: events.exceptions.slice(b.ex), consoleErrors: events.consoleErrors.slice(b.ce), logErrors: events.logErrors.slice(b.le) });
const report = { startedAt: new Date().toISOString(), checks: [], math: null, model: null, exams: {}, reduce: {}, sound: null, screenshots: [], errors: {}, pass: false };
const check = (name, cond, detail) => { report.checks.push({ name, pass: !!cond, detail }); };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(function(){ var orig=window.requestAnimationFrame.bind(window); window.__rafCount=0; window.requestAnimationFrame=function(cb){ window.__rafCount++; return orig(cb); }; })();` });

const CONTRAST_FN = `function parse(c){ var m=String(c).match(/rgba?\\(([^)]+)\\)/); if(!m)return null; var p=m[1].split(/[,\\s\\/]+/).map(parseFloat); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; }
function lum(c){ function f(v){ v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4); } return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); }
function ratio(a,b){ var la=lum(a),lb=lum(b); return (Math.max(la,lb)+0.05)/(Math.min(la,lb)+0.05); }
function bgOf(el){ var n=el; while(n&&n.nodeType===1){ var c=parse(getComputedStyle(n).backgroundColor); if(c&&c.a>=0.95)return c; n=n.parentElement; } return {r:255,g:255,b:255,a:1}; }
function inspect(el){ var cs=getComputedStyle(el); var fg=parse(cs.color); var bg=bgOf(el); return { text:(el.textContent||'').trim().slice(0,36), color:cs.color, bg:'rgb('+bg.r+','+bg.g+','+bg.b+')', ratio:Math.round(ratio(fg,bg)*100)/100 }; }`;
const inspectMany = async (selector) => evaluate(`(function(){ ${CONTRAST_FN}; var els=[].slice.call(document.querySelectorAll(${JSON.stringify(selector)})); return els.map(inspect); })()`);
const inspectOne = async (selector) => evaluate(`(function(){ ${CONTRAST_FN}; var el=document.querySelector(${JSON.stringify(selector)}); if(!el)return {missing:true}; return inspect(el); })()`);

await setMedia('no-preference');
await setViewport(1440, 1200);

let b = errBase();
await goHash('数学演示.html', '?base=coldlight&theme=day', 'func', 1400);
report.math = { vertex: await inspectOne('#funcEqVertex'), std: await inspectOne('#funcEqStd'), active: await evaluate(`document.querySelector('.subtab[data-math].on')?.dataset.math || ''`) };
check('数学 coldlight #func 激活', report.math.active === 'func', report.math.active);
check('数学 #funcEqVertex 对比度 ≥4.5', !report.math.vertex.missing && report.math.vertex.ratio >= 4.5, report.math.vertex);
check('数学 #funcEqStd 对比度 ≥4.5', !report.math.std.missing && report.math.std.ratio >= 4.5, report.math.std);
await evaluate(`(function(){ var el=document.getElementById('funcEqVertex'); if(el) el.scrollIntoView({block:'center'}); return true; })()`);
await sleep(250);
await shotTo('r40-math-func-coldlight-1440.png'); report.screenshots.push('r40-math-func-coldlight-1440.png');
report.errors.math = errDelta(b);

b = errBase();
await goHash('模型演示.html', '?base=soviet&theme=day', 'view', 1400);
report.model = { basisHidden: await evaluate(`(function(){ var c=document.getElementById('modelBasisCard'); return c?c.hidden:null; })()`), items: await inspectMany('#modelBasisCard .basis-grid b, #modelBasisCard .basis-src>b') };
check('模型 soviet #view 科学依据卡已渲染', report.model.basisHidden === false && report.model.items.length >= 3, { hidden: report.model.basisHidden, count: report.model.items.length });
check('模型 soviet .basis-grid b/.basis-src>b 全部 ≥4.5', report.model.items.length >= 3 && report.model.items.every((x) => x.ratio >= 4.5), report.model.items);
await evaluate(`(function(){ var el=document.getElementById('modelBasisCard'); if(el) el.scrollIntoView({block:'center'}); return true; })()`);
await sleep(250);
await shotTo('r40-model-basis-soviet-1440.png'); report.screenshots.push('r40-model-basis-soviet-1440.png');
report.errors.model = errDelta(b);

for (const [key, file, hash, id, word] of [
  ['phy', '物理演示.html', 'phy-exam', 'phyExamCanvas', '物理'],
  ['chem', '化学演示.html', 'chem-exam', 'chemExamCanvas', '化学'],
  ['bio', '生物演示.html', 'bio-exam', 'bioExamCanvas', '生物']
]) {
  b = errBase();
  await goHash(file, '?base=coldlight&theme=day', hash, 1200);
  const info = await evaluate(`(function(){ var el=document.getElementById(${JSON.stringify(id)}); if(!el)return {missing:true}; var r=el.getBoundingClientRect(); return { exists:true, role:el.getAttribute('role'), aria:el.getAttribute('aria-label'), tabindex:el.getAttribute('tabindex'), visible:el.offsetParent!==null, w:Math.round(r.width), h:Math.round(r.height) }; })()`);
  report.exams[key] = info;
  check(`${key} 考试页 canvas 有 role=img 与 aria-label`, info.exists && info.role === 'img' && typeof info.aria === 'string' && info.aria.includes(word), info);
  check(`${key} 考试页 canvas 可见且不误入 tab 序`, info.visible === true && info.w > 50 && info.h > 30 && info.tabindex === null, info);
  if (key === 'phy') { await evaluate(`(function(){ var el=document.getElementById('phyExamCanvas'); if(el) el.scrollIntoView({block:'center'}); return true; })()`); await sleep(250); await shotTo('r40-phy-exam-canvas-1440.png'); report.screenshots.push('r40-phy-exam-canvas-1440.png'); }
  report.errors['exam_' + key] = errDelta(b);
}

await setMedia('reduce');
for (const [key, file, hash, panel, canvas] of [
  ['phy-resonance', '物理演示.html', 'resonance', 'phy-resonance', 'rsCanvas'],
  ['phy-sensor', '物理演示.html', 'sensor', 'phy-sensor', 'seCanvas'],
  ['phy-problem', '物理演示.html', 'problem', 'phy-problem', 'probCanvas'],
  ['bio-plasmolysis', '生物演示.html', 'plasmolysis', 'bio-plasmolysis', 'plasCanvas'],
  ['bio-transport', '生物演示.html', 'transport', 'bio-transport', 'transCanvas'],
  ['bio-respiration', '生物演示.html', 'respiration', 'bio-respiration', 'respCanvas'],
  ['bio-blood', '生物演示.html', 'blood', 'bio-blood', 'bloodCanvas'],
  ['bio-pigments', '生物演示.html', 'pigments', 'bio-pigments', 'pigCanvas']
]) {
  b = errBase();
  await goHash(file, '?base=coldlight&theme=day', hash, 1000);
  await evaluate('window.__rafCount=0; true');
  await sleep(360);
  const info = await evaluate(`(function(){ var panel=document.getElementById(${JSON.stringify(panel)}); var cv=document.getElementById(${JSON.stringify(canvas)}); var out={ raf:window.__rafCount, anims:document.getAnimations?document.getAnimations().filter(function(a){return a.playState==='running'}).length:0, panelVisible:!!panel&&getComputedStyle(panel).display!=='none', canvas:!!cv, inkRatio:0, distinct:0, w:cv?cv.width:0, h:cv?cv.height:0 }; if(!cv)return out; try{ var d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; var samples=0,ink=0,dist={}; for(var i=0;i<d.length;i+=4*97){ samples++; if(d[i+3]>8){ ink++; dist[(d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4)]=1; } } out.inkRatio=Math.round(ink/samples*10000)/10000; out.distinct=Object.keys(dist).length; }catch(e){ out.imgErr=String(e); } return out; })()`);
  report.reduce[key] = info;
  check(`${key} reduce 常驻 rAF=0`, info.raf === 0, info);
  check(`${key} reduce CSS 动画=0`, info.anims === 0, info);
  check(`${key} reduce 首帧墨迹保留`, info.panelVisible && info.canvas && info.inkRatio > 0.01 && info.distinct >= 2, info);
  const ed = errDelta(b);
  check(`${key} reduce 运行零异常`, ed.exceptions.length === 0 && ed.consoleErrors.length === 0 && ed.logErrors.length === 0, ed);
  if (key === 'phy-resonance') { await shotTo('r40-reduce-resonance-1440.png'); report.screenshots.push('r40-reduce-resonance-1440.png'); }
}
await setMedia('no-preference');

b = errBase();
await send('Page.navigate', { url: BASE + '/__r40_harness.html' });
await waitReady();
for (let i = 0; i < 80; i++) { await sleep(150); try { const ready = await evaluate(`(function(){ var f=document.getElementById('labFrame'); return !!(f&&f.contentDocument&&f.contentDocument.readyState==='complete'&&f.contentDocument.getElementById('phy-sensor')); })()`); if (ready) break; } catch {} }
await evaluate(`(function(){ var f=document.getElementById('labFrame'); var doc=f.contentDocument; var s=doc.createElement('script'); s.src='/zones/lab/lab-sound.js?_r40='+Date.now(); s.setAttribute('data-wb-lab-sound','1'); (doc.head||doc.documentElement).appendChild(s); doc.documentElement.setAttribute('data-wb-lab-sound','1'); return true; })()`);
for (let i = 0; i < 40; i++) { await sleep(100); try { if (await evaluate(`!!document.getElementById('labFrame').contentWindow.WBLabSound`)) break; } catch {} }
await sleep(500);
await evaluate('window.__msgs=[]; true');
const appendExpr = (cls, text) => `(function(){ var doc=document.getElementById('labFrame').contentDocument; var d=doc.createElement('div'); d.className=${JSON.stringify(cls)}; d.textContent=${JSON.stringify(text)}; doc.body.appendChild(d); return true; })()`;
await evaluate(appendExpr('pred-result bad', '❌ 预测与正解不同：测试'));
await sleep(280);
const s1 = await evaluate('window.__msgs.slice()');
await evaluate(appendExpr('pred-result ok', '✅ 预测正确：与实际结果一致'));
await sleep(280);
const s2 = await evaluate('window.__msgs.slice()');
await sleep(200);
await evaluate('window.__msgs=[]; true');
await evaluate(appendExpr('exam-result bad', '错误示范：第 1 次'));
await sleep(280);
const s3 = await evaluate('window.__msgs.slice()');
await evaluate(`(function(){ var doc=document.getElementById('labFrame').contentDocument; var d=doc.querySelector('.exam-result.bad'); d.textContent='错误示范：第 2 次数值变化'; return true; })()`);
await sleep(300);
const s4 = await evaluate('window.__msgs.slice()');
await evaluate(`(function(){ var doc=document.getElementById('labFrame').contentDocument; var d=doc.querySelector('.exam-result'); d.className='exam-result ok'; d.textContent='正确：读数吻合'; return true; })()`);
await sleep(280);
const s5 = await evaluate('window.__msgs.slice()');
report.sound = { predBad: s1, predOk: s2, examBad: s3, examBadAfterTextChange: s4, examOk: s5 };
check('声音语义 .pred-result.bad → 单次 alert', s1.length === 1 && s1[0] === 'alert', s1);
check('声音语义 .pred-result.ok → 追加 complete', s2.length === 2 && s2[0] === 'alert' && s2[1] === 'complete', s2);
check('声音语义 .exam-result.bad → 单次 alert', s3.length === 1 && s3[0] === 'alert', s3);
check('声音语义 exam 同态改文案不重复告警', s4.length === 1 && s4[0] === 'alert', s4);
check('声音语义 .exam-result ok → 追加 complete', s5.length === 2 && s5[0] === 'alert' && s5[1] === 'complete', s5);
report.errors.sound = errDelta(b);

report.errors.all = { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors };
const failed = report.checks.filter((c) => !c.pass);
report.failed = failed.length;
report.pass = failed.length === 0 && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
report.finishedAt = new Date().toISOString();
fs.writeFileSync(path.join(RESULT_DIR, 'r40-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, checks: report.checks.length, failed: failed.map((f) => f.name), errors: { ex: events.exceptions.length, ce: events.consoleErrors.length, le: events.logErrors.length } }, null, 2));
ws.close(); edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
