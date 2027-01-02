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
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch {} }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 14700 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-r36-' + Date.now());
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
const waitReady = async () => { for (let i = 0; i < 100; i++) { await sleep(150); try { if (await evaluate('document.readyState') === 'complete') break; } catch {} } };
const setViewport = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
const setMedia = (v) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: v }] });
let navSeq = 0;
const go = async (file, suffix, waitMs) => {
  const [q, h] = suffix.split('#');
  const url = BASE + '/zones/lab/' + encodeURIComponent(file) + q + (q.includes('?') ? '&' : '?') + '_=' + (++navSeq) + (h ? '#' + h : '');
  await send('Page.navigate', { url });
  await waitReady();
  await sleep(waitMs);
};
const press = async (k, vk) => {
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code: k, windowsVirtualKeyCode: vk });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: vk });
  await sleep(320);
};
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
const report = { suites: {}, errors: {}, pass: false };
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const contrastExpr = `(function(){
  function lum(c){ var m=c.match(/[\\d.]+/g).map(Number); var a=[0,1,2].map(function(i){var v=m[i]/255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);}); return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]; }
  function bg(el){ while(el){ var c=getComputedStyle(el).backgroundColor; if(c && c!=='rgba(0, 0, 0, 0)' && c!=='transparent'){ var m=c.match(/[\\d.]+/g).map(Number); if(m.length<4 || m[3]>0.5) return c; } el=el.parentElement; } return 'rgb(255,255,255)'; }
  function cr(fg,b){ var l1=lum(fg), l2=lum(b); return Math.round((Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05)*100)/100; }
  function one(el){ var cs=getComputedStyle(el); return { fg:cs.color, bg:bg(el), cr:cr(cs.color,bg(el)) }; }
  return { eq:one(document.getElementById('oxEqTotal')), span:one(document.querySelector('.ox-total span')) };
})()`;

const cvHashExpr = `(function(){ var c=document.getElementById('modelCanvas'); var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; var s=0; for(var i=0;i<d.length;i+=97) s=(s*31+d[i])>>>0; return s; })()`;

await setMedia('no-preference');
await setViewport(1440, 1200);

const reaction = {};
await go('模型演示.html', '?base=coldlight&theme=day#reaction-enzyme', 1800);
reaction.state = await evaluate(`({activeTab:document.querySelector('#modelTabs .subtab.on')?.id, chipOn:document.querySelector('#rxChips .model-chip.on')?.dataset.key, title:document.getElementById('rxTitle')?.textContent, hash:location.hash})`);
reaction.assert = reaction.state.activeTab === 'modelTabReaction' && reaction.state.chipOn === 'enzyme' && reaction.state.title === '酶催化分解底物';
assert(reaction.assert, 'L3-022 #reaction-enzyme 未选中 enzyme：' + JSON.stringify(reaction.state));
await shotTo('r36-model-reaction-1440.png');

const canvas = {};
await go('模型演示.html', '?base=coldlight&theme=day#view', 1300);
canvas.pre = await evaluate(`(function(){ var c=document.getElementById('modelCanvas'); c.scrollIntoView({block:'center'}); c.focus(); return {tabIndex:c.tabIndex, focused:document.activeElement===c, hint:document.getElementById('modelCanvasHint').textContent, outline:getComputedStyle(c).outlineStyle}; })()`);
await sleep(200);
canvas.beforeHash = await evaluate(cvHashExpr);
await evaluate(`(function(){ document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})); return true; })()`);
await sleep(320);
canvas.after = await evaluate(`(function(){ var c=document.getElementById('modelCanvas'); return {focused:document.activeElement===c}; })()`);
canvas.afterHash = await evaluate(cvHashExpr);
canvas.assert = canvas.pre.tabIndex === 0 && canvas.pre.focused && canvas.pre.hint.includes('聚焦画布后方向键') && canvas.after.focused && canvas.afterHash !== canvas.beforeHash;
assert(canvas.assert, 'L3-003 #modelCanvas 键盘未达标：' + JSON.stringify({ pre: canvas.pre, after: canvas.after, beforeHash: canvas.beforeHash, afterHash: canvas.afterHash }));

const contrast = {};
for (const base of ['soviet', 'coldlight']) {
  await go('化学演示.html', '?base=' + base + '&theme=day#oxid', 1500);
  await evaluate(`(function(){ var t=document.querySelector('.subtab[data-chem="oxid"]'); if(t) t.click(); })()`);
  await sleep(450);
  contrast[base] = await evaluate(contrastExpr);
  if (base === 'soviet') await shotTo('r36-oxid-soviet-1440.png');
}
report.suites.contrast = contrast;
for (const base of ['soviet', 'coldlight']) {
  assert(contrast[base].eq.cr >= 4.5 && contrast[base].span.cr >= 4.5, base + ' #oxEqTotal/span 对比度不足：' + JSON.stringify(contrast[base]));
}

const oxid = {};
await go('化学演示.html', '?base=soviet&theme=day#oxid', 1500);
await evaluate(`(function(){ var t=document.querySelector('.subtab[data-chem="oxid"]'); if(t) t.click(); })()`);
await sleep(350);
oxid.desktop = await evaluate(`(function(){ var b=document.getElementById('oxReset'); return {text:b.textContent, title:b.title}; })()`);
oxid.assert = oxid.desktop.text === '复位运动态（保留铜丝质量）' && oxid.desktop.title.includes('保留当前值');
assert(oxid.assert, 'L3-028 #oxReset 文案未达标：' + JSON.stringify(oxid.desktop));

const kit = {};
for (const mode of ['reduce', 'no-preference']) {
  await setMedia(mode);
  await go('模型演示.html', '?base=coldlight&theme=day#kit', 1600);
  await sleep(250);
  await evaluate(`(function(){ window.__rafN=0; var o=window.requestAnimationFrame.bind(window); window.requestAnimationFrame=function(cb){ window.__rafN++; return o(cb); }; })()`);
  await sleep(360);
  const idle = await evaluate('window.__rafN');
  const tpl = await evaluate(`(function(){ window.__rafN=0; var b=document.querySelector('#mkTemplates [data-tpl="nacl-cell"]'); if(b) b.click(); return !!b; })()`);
  assert(tpl, mode + ' 找不到 NaCl 晶胞模板按钮');
  await sleep(420);
  const draw = await evaluate(`(function(){ var c=document.getElementById('mkLatticeOverlay'); if(!c) return {missing:true}; var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; var non=0; for(var i=3;i<d.length;i+=4) if(d[i]) non++; var leg=document.getElementById('mkLatticeLegend'); return {w:c.width,h:c.height,non:non,ratio:Math.round(non/(c.width*c.height)*10000)/10000,legendShown:leg?!leg.hidden:null,legendText:leg?leg.textContent.slice(0,30):''}; })()`);
  const afterCrystal = await evaluate('window.__rafN');
  await evaluate(`(function(){ window.__rafN=0; document.getElementById('modelTabPeriodic').click(); })()`);
  await sleep(450);
  const leaveDelta = await evaluate('window.__rafN');
  const entry = { idleRafIn360: idle, rafAfterCrystal: afterCrystal, rafAfterLeave: leaveDelta, overlay: draw };
  if (mode === 'reduce') {
    entry.assert = idle <= 1 && draw.ratio > 0.004 && draw.legendShown === true && leaveDelta <= 1;
    assert(entry.assert, 'L3-029 reduce 门控未达标：' + JSON.stringify(entry));
  } else {
    entry.assert = draw.ratio > 0.004 && draw.legendShown === true;
    assert(entry.assert, 'L3-029 非 reduce 晶胞绘制未达标：' + JSON.stringify(entry));
    await evaluate(`(function(){ document.getElementById('modelTabKit').click(); })()`);
    await sleep(700);
    await shotTo('r36-kit-crystal-1440.png');
  }
  kit[mode] = entry;
}
report.suites.kit = kit;

await setMedia('no-preference');
await setViewport(390, 844);
const narrow = {};
for (const [name, suffix, clickSel] of [
  ['oxid', '?base=soviet&theme=day#oxid', '.subtab[data-chem="oxid"]'],
  ['co2', '?base=coldlight&theme=day#co2', null],
  ['planar', '?base=coldlight&theme=day#planar', '.subtab[data-chem="planar"]']
]) {
  await go('化学演示.html', suffix, 1500);
  if (clickSel) await evaluate(`(function(){ var t=document.querySelector(${JSON.stringify(clickSel)}); if(t) t.click(); })()`);
  await sleep(450);
  if (name === 'oxid') {
    await evaluate(`(function(){ var b=document.getElementById('oxReset'); if(b) b.scrollIntoView({block:'center'}); })()`);
    await sleep(250);
    await shotTo('r36-oxid-390.png');
  }
  narrow[name] = await evaluate(`(function(){ var d=document.documentElement, b=document.body; var btn=document.getElementById('oxReset'); var r=btn?btn.getBoundingClientRect():null; return {clientWidth:d.clientWidth, scrollWidth:d.scrollWidth, bodyScrollWidth:b.scrollWidth, oxReset:r?{w:Math.round(r.width),h:Math.round(r.height),text:btn.textContent}:null}; })()`);
  assert(narrow[name].scrollWidth <= narrow[name].clientWidth + 1 && narrow[name].bodyScrollWidth <= narrow[name].clientWidth + 1, '390 ' + name + ' 横向溢出：' + JSON.stringify(narrow[name]));
}
report.suites.narrow = narrow;

report.suites.reaction = reaction;
report.suites.canvas = canvas;
report.suites.oxid = oxid;
report.errors = events;
report.pass = events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'r36-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
try { ws.close(); } catch {}
edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
