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
const PORT = 13900 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-r35-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1200', 'about:blank'], { stdio: 'ignore' });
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
const setViewport = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
const go = async (file, suffix, waitMs) => { await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent(file) + suffix }); await waitReady(); await sleep(waitMs); };
const press = async (k, vk) => {
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code: k, windowsVirtualKeyCode: vk });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: vk });
  await sleep(260);
};
const ARROW = { ArrowRight: 39, ArrowLeft: 37 };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

const report = { suites: {}, errors: {}, pass: false };
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

await setViewport(1440, 1200);

const contrastExpr = `(function(){
  function lum(c){ var m=c.match(/[\\d.]+/g).map(Number); var a=[0,1,2].map(function(i){var v=m[i]/255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);}); return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]; }
  function bg(el){ while(el){ var c=getComputedStyle(el).backgroundColor; if(c && c!=='rgba(0, 0, 0, 0)' && c!=='transparent'){ var m=c.match(/[\\d.]+/g).map(Number); if(m.length<4 || m[3]>0.5) return c; } el=el.parentElement; } return 'rgb(255,255,255)'; }
  function cr(fg,b){ var l1=lum(fg), l2=lum(b); return Math.round((Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05)*100)/100; }
  function one(el){ var cs=getComputedStyle(el); return { fg:cs.color, bg:bg(el), cr:cr(cs.color,bg(el)) }; }
  return { base:document.documentElement.getAttribute('data-base'), eq:one(document.getElementById('oxEqTotal')), span:one(document.querySelector('.ox-total span')) };
})()`;

const contrast = {};
for (const base of ['soviet', 'coldlight']) {
  await go('化学演示.html', '?base=' + base + '&theme=day#oxid', 1400);
  await evaluate(`(function(){ var t=document.querySelector('.subtab[data-chem="oxid"]'); if(t) t.click(); })()`);
  await sleep(450);
  contrast[base] = await evaluate(contrastExpr);
  await shotTo('r35-oxid-' + base + '-1440.png');
}
report.suites.contrast = contrast;
for (const base of ['soviet', 'coldlight']) {
  assert(contrast[base].eq.cr >= 4.5, base + ' #oxEqTotal 对比度不足：' + contrast[base].eq.cr);
  assert(contrast[base].span.cr >= 4.5, base + ' .ox-total span 对比度不足：' + contrast[base].span.cr);
}

const focusAndStep = async (sel, beforeExpr) => {
  const pre = await evaluate(`(function(){ var el=document.querySelector(${JSON.stringify(sel)}); if(!el) return {missing:true}; el.scrollIntoView({block:'center'}); el.focus(); return { tabIndex: el.tabIndex, focused: document.activeElement===el, text: (${beforeExpr})(el) }; })()`);
  assert(!pre.missing, '找不到 ' + sel);
  assert(pre.tabIndex === 0 && pre.focused, sel + ' 不可聚焦：' + JSON.stringify(pre));
  await press('ArrowRight', ARROW.ArrowRight);
  const post = await evaluate(`(function(){ var el=document.querySelector(${JSON.stringify(sel)}); return { focused: document.activeElement===el, text: (${beforeExpr})(el) }; })()`);
  return { before: pre.text, after: post.text, focusedAfter: post.focused };
};

await go('物理演示.html', '?base=coldlight&theme=day#incline', 1500);
await evaluate(`(function(){ var t=document.querySelector('.subtab[data-phy="incline"]'); if(t) t.click(); })()`);
await sleep(350);
const incline = {
  canvases: await evaluate(`['phyCanvas','phyTape','phyGraph'].map(function(id){ var c=document.getElementById(id); return { id: id, tabIndex: c ? c.tabIndex : null }; })`),
  step: await focusAndStep('#phyCanvas', `function(){ return document.getElementById('lbl-angle').textContent; }`)
};
report.suites.incline = incline;
assert(incline.canvases.every((c) => c.tabIndex === 0), '斜面三块 canvas 应 tabIndex=0：' + JSON.stringify(incline.canvases));
assert(incline.step.before !== incline.step.after, '斜面 ArrowRight 后倾角读数未变：' + JSON.stringify(incline.step));

await go('物理演示.html', '?base=coldlight&theme=day#projectile', 1500);
await evaluate(`(function(){ var t=document.querySelector('.subtab[data-phy="projectile"]'); if(t) t.click(); })()`);
await sleep(350);
const projectile = await focusAndStep('#projCanvas', `function(){ return document.getElementById('projV0').textContent; }`);
report.suites.projectile = projectile;
assert(projectile.before !== projectile.after, '平抛 ArrowRight 后 v₀ 读数未变：' + JSON.stringify(projectile));

await go('物理演示.html', '?base=coldlight&theme=day#mass', 1500);
await evaluate(`(function(){ var t=document.querySelector('.subtab[data-phy="mass"]'); if(t) t.click(); })()`);
await sleep(500);
const mass = await focusAndStep('#msCanvas', `function(el){ return el.closest('#phy-mass').innerText; }`);
report.suites.mass = { beforeLen: mass.before.length, afterLen: mass.after.length, changed: mass.before !== mass.after, focusedAfter: mass.focusedAfter };
assert(mass.before !== mass.after, '质谱仪 ArrowRight 后页面读数未变');

await go('化学演示.html', '?base=coldlight&theme=day#oxid', 1400);
await evaluate(`(function(){ var t=document.querySelector('.subtab[data-chem="oxid"]'); if(t) t.click(); })()`);
await sleep(400);
const oxid = await focusAndStep('#oxCanvas', `function(){ return document.getElementById('oxPhase').textContent + '|' + document.getElementById('oxTemp').textContent; }`);
report.suites.oxid = oxid;
assert(oxid.before !== oxid.after, '乙醇氧化 ArrowRight 后阶段/温度未变：' + JSON.stringify(oxid));

await go('化学演示.html', '?base=coldlight&theme=day#electrochem', 1400);
await evaluate(`(function(){ var t=document.querySelector('.subtab[data-chem="electrochem"]'); if(t) t.click(); })()`);
await sleep(400);
const ec = await focusAndStep('#ecCanvas', `function(el){ return el.closest('#chem-electrochem').innerText; }`);
report.suites.electrochem = { beforeLen: ec.before.length, afterLen: ec.after.length, changed: ec.before !== ec.after, focusedAfter: ec.focusedAfter };
assert(ec.before !== ec.after, '电化学 ArrowRight 后装置读数未变');

await go('化学演示.html', '?base=coldlight&theme=day#planar', 1400);
await evaluate(`(function(){ var t=document.querySelector('.subtab[data-chem="planar"]'); if(t) t.click(); })()`);
await sleep(500);
const planarKb = await focusAndStep('#chem-planar .cvp-canvas', `function(){ return document.querySelector('#chem-planar [data-role="hover"]').textContent; }`);
const planarCanvases = await evaluate(`Array.prototype.map.call(document.querySelectorAll('#chem-planar .cvp-canvas'), function(c){ return c.tabIndex; })`);
report.suites.planar = { canvases: planarCanvases, step: planarKb };
assert(planarCanvases.length >= 1 && planarCanvases.every((v) => v === 0), 'planar canvas 应全部 tabIndex=0：' + JSON.stringify(planarCanvases));
assert(planarKb.before !== planarKb.after, 'planar ArrowRight 后游标/读数文本未变：' + JSON.stringify(planarKb));

await go('生物演示.html', '?base=coldlight&theme=day#microscope', 1400);
const bio = await focusAndStep('#microCanvas', `function(){ return document.getElementById('microState').textContent; }`);
report.suites.bio = bio;
assert(bio.before !== bio.after, '显微镜 ArrowRight 后状态文本未变：' + JSON.stringify(bio));

await go('数学演示.html', '?base=coldlight&theme=day#func', 1400);
const math = await focusAndStep('#mathFuncCanvas', `function(){ return document.getElementById('funcALbl').textContent; }`);
report.suites.math = math;
assert(math.before !== math.after, '数学函数 ArrowRight 后参数读数未变：' + JSON.stringify(math));

await setViewport(390, 844);
const narrowExpr = `(function(){
  var de=document.documentElement, vw=de.clientWidth, bad=[];
  return { vw: vw, scrollW: de.scrollWidth, bodyScrollW: document.body.scrollWidth };
})()`;
await go('化学演示.html', '?base=coldlight&theme=day#co2', 1500);
await evaluate(`(function(){ var t=document.querySelector('.subtab[data-chem="co2"]'); if(t) t.click(); })()`);
await sleep(400);
const nCo2 = await evaluate(narrowExpr);
const nCo2Bad = await evaluate(`(function(){ var vw=document.documentElement.clientWidth, out=[]; document.querySelectorAll('#chem-co2 *').forEach(function(el){ var r=el.getBoundingClientRect(); if(r.width>0 && r.right>vw+2 && !el.closest('.table-wrap')){ out.push((el.id||el.className||el.tagName)+' right='+Math.round(r.right)); } }); return out.slice(0,8); })()`);
report.suites.narrowCo2 = { ...nCo2, offenders: nCo2Bad };
await shotTo('r35-co2-390.png');
assert(nCo2.scrollW === nCo2.vw, '390 化学#co2 出现页面横向溢出：' + JSON.stringify(nCo2));
assert(nCo2Bad.length === 0, '390 化学#co2 有元素越界：' + JSON.stringify(nCo2Bad));

await evaluate(`(function(){ var t=document.querySelector('.subtab[data-chem="planar"]'); if(t) t.click(); })()`);
await sleep(500);
const nPlanar = await evaluate(narrowExpr);
const nPlanarBad = await evaluate(`(function(){ var vw=document.documentElement.clientWidth, out=[]; document.querySelectorAll('#chem-planar *').forEach(function(el){ var r=el.getBoundingClientRect(); if(r.width>0 && r.right>vw+2 && !el.closest('.cvp-csvview')){ out.push((el.id||el.className||el.tagName)+' right='+Math.round(r.right)); } }); return out.slice(0,8); })()`);
const nPlanarDet = await evaluate(`(function(){ var g=document.querySelector('.cvp-grid'), c=document.querySelector('.cvp-card'), ctr=document.querySelector('.cvp-ctrls'); return { gridCols:g?getComputedStyle(g).gridTemplateColumns:'', cardW:c?Math.round(c.getBoundingClientRect().width):0, ctrCols:ctr?getComputedStyle(ctr).gridTemplateColumns:'' }; })()`);
report.suites.narrowPlanar = { ...nPlanar, ...nPlanarDet, offenders: nPlanarBad };
await shotTo('r35-planar-390.png');
assert(nPlanar.scrollW === nPlanar.vw, '390 化学#planar 出现页面横向溢出：' + JSON.stringify(nPlanar));
assert(nPlanarBad.length === 0, '390 化学#planar 有元素越界：' + JSON.stringify(nPlanarBad));

report.errors = events;
report.pass = events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'r35-smoke.json'), JSON.stringify(report, null, 2), 'utf8');
console.log(JSON.stringify(report, null, 1));
ws.close(); edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
