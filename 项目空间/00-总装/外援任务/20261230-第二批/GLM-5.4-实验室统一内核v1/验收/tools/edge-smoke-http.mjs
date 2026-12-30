/* edge-smoke-http.mjs — 总装补验：把三页闭环冒烟从 file:// 搬到 http://127.0.0.1（补齐 验收报告 未跑项 3）。
 * 用法：node edge-smoke.mjs <zones/lab 目录> <输出目录> [tag]
 * 依赖：Node ≥ 22（内置 WebSocket）；本机 msedge.exe。不联网（只连本机回环静态服务）。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
const TAG = process.argv[4] || 'work';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
const PORT = 9300 + Math.floor(Math.random() * 500);
const PROFILE = path.join(os.tmpdir(), 'edge-profile-' + TAG + '-' + Date.now());   /* 独立配置目录；放系统临时目录，不污染交付目录 */
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* 本机静态服务（只绑 127.0.0.1，只读 zones/lab 目录） */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    const fp = path.join(LAB, decodeURIComponent(u.pathname.replace(/^\/+/, '')));
    if (!fp.startsWith(LAB)) { res.writeHead(403); res.end(); return; }
    const data = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
console.error('static server: ' + BASE + ' -> ' + LAB);

const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files',
  '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,1400', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) {
  await sleep(250);
  try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* not up yet */ }
}
if (!wsUrl) { edge.kill(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const events = { exceptions: [], consoleErrors: [], logErrors: [] };
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
  if (msg.method === 'Runtime.exceptionThrown') events.exceptions.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') events.consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') events.logErrors.push(msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
};
const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error('evaluate failed: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
  return r.result.result.value;
};
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');

async function openPage(file) {
  events.exceptions.length = 0; events.consoleErrors.length = 0; events.logErrors.length = 0;
  await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(file) });
  await sleep(1800);
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  const p = path.join(OUT, `${TAG}-${name}.png`); fs.writeFileSync(p, Buffer.from(r.result.data, 'base64')); return p;
}
const report = { tag: TAG, lab: LAB, pages: {} };
async function clickIn(rootSel, label) { return evaluate(`(function(){ var root=document.querySelector('${rootSel}'); if(!root) return 'no-root'; var bs=root.querySelectorAll('button'); for(var i=0;i<bs.length;i++){ if(bs[i].textContent.trim()==='${label.replace(/'/g,"\\'")}'){ if(bs[i].disabled) return 'disabled'; bs[i].click(); return 'clicked'; } } return 'not-found'; })()`); }
async function setInput2(rootSel, name, value) { return evaluate(`(function(){ var el=document.querySelector('${rootSel} [data-lk="${name}"]'); if(!el) return 'not-found'; el.value=${JSON.stringify(String(value))}; el.dispatchEvent(new Event('input',{bubbles:true})); return el.value; })()`); }
async function clickId(id) { return evaluate(`(function(){ var b=document.getElementById('${id}'); if(!b) return 'not-found'; if(b.disabled) return 'disabled'; b.click(); return 'clicked'; })()`); }
async function setInput(id, value, evt) { return evaluate(`(function(){ var el=document.getElementById('${id}'); if(!el) return 'not-found'; el.value=${JSON.stringify(String(value))}; el.dispatchEvent(new Event(${JSON.stringify(evt || 'input')},{bubbles:true})); return el.value; })()`); }
async function panelAction(id, name) { return evaluate(`(function(){ var root=document.getElementById('${id.replace(/^#/,"")}'), b=root&&root.querySelector('[data-lk="${name}"]'); if(!b) return 'not-found'; if(b.disabled) return 'disabled'; b.click(); return 'clicked'; })()`); }


/* SMOKE_ERRORS_ONLY=1：只做三页只读加载并采集控制台错误（用于与基线对比） */
if (process.env.SMOKE_ERRORS_ONLY === '1') {
  for (const [key, file] of [['ohm', '欧姆定律闭环.html'], ['chem', '化学演示.html'], ['bio', '生物演示.html']]) {
    await openPage(file); await evaluate(`localStorage.clear(); 1`);
    report.pages[key] = { errors: { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() },
      kernelPresent: await evaluate(`typeof window.LabKernel === 'object'`) };
  }
  fs.writeFileSync(path.join(OUT, `edge-smoke-${TAG}.json`), JSON.stringify(report, null, 2)); console.log(JSON.stringify(report.pages, null, 2)); ws.close(); edge.kill(); process.exit(0);
}

/* ---------- 欧姆定律闭环.html ---------- */
await openPage('欧姆定律闭环.html');
{
  const o = {}; o.steps = [];
  await evaluate(`window.OhmSlice.kernel().clear(); window.OhmSlice.kernel().reset(); window.OhmSlice.refresh(); localStorage.removeItem('wb-lab-slice-ohm-v1'); 1`);
  o.kernelLoaded = await evaluate(`typeof window.LabKernel === 'object' && typeof window.LabKernelViews === 'object' && !!window.LabSlices && !!window.LabSlices.ohmLaw`);
  o.sessionSchema = await evaluate(`window.OhmSlice.session().schema`);
  const rows = [['3', '10', '0.3'], ['4.5', '10', '0.45'], ['4.5', '5', '0.9']];
  for (const r of rows) {
    await setInput('predictionInput', r[2]); await setInput('rationaleInput', 'I=U/R'); o.steps.push(await clickId('predictBtn'));
    await setInput('uControl', r[0]); await setInput('rControl', r[1]);
    o.steps.push(await clickId('runBtn')); o.steps.push(await clickId('observeBtn'));
  }
  await setInput('explanationInput', '电阻不变时电流与电压成正比；电压不变时电流与电阻成反比。'); o.steps.push(await clickId('explainBtn'));
  o.steps.push(await clickId('completeBtn'));
  Object.assign(o, await evaluate(`(function(){ var k=window.OhmSlice.kernel(), s=k.session(); return { observations:s.observations.map(function(x){return x.id;}).join(), closure:s.closure&&s.closure.verdict.code, completed:!!s.completedAt,
    tableRows:document.querySelectorAll('#observationBody tr').length, firstRow:document.querySelector('#observationBody tr').textContent, completeDisabled:document.getElementById('completeBtn').disabled,
    evidenceText:document.getElementById('evidenceState').textContent, svgDrawn:document.querySelectorAll('#circuitSvg path').length, liveReading:document.getElementById('liveResult').textContent,
    message:document.getElementById('sliceMessage').textContent, savedSchema:(JSON.parse(localStorage.getItem('wb-lab-slice-ohm-v1'))||{}).schema }; })()`));
  /* 刷新恢复：重新打开页面后应恢复 3 组观测与完成态 */
  await openPage('欧姆定律闭环.html');
  o.afterReload = await evaluate(`(function(){ var s=window.OhmSlice.session(); return { observations:s.observations.length, completed:!!s.completedAt, tableRows:document.querySelectorAll('#observationBody tr').length, evidenceText:document.getElementById('evidenceState').textContent }; })()`);
  report.pages.ohm = o;
}
report.pages.ohm.screenshot = await shot('ohm');

/* ---------- 化学演示.html（滴定视图） ---------- */
await openPage('化学演示.html');
{
  const o = { steps: [] }; const P = '#lk-demo-chem-titration';
  await evaluate(`localStorage.removeItem('wb-lab-slice-chem-titration-v1'); 1`); await openPage('化学演示.html');
  await evaluate(`var sub=document.querySelector('.subtab[data-chem="titration"]'); if(sub) sub.click(); 1`);
  o.kernelLoaded = await evaluate(`typeof window.LabKernel === 'object' && !!window.LabSlices && !!window.LabSlices.chemTitration && typeof window.ChemTitration.applyState === 'function'`);
  o.panelMounted = await evaluate(`!!document.querySelector('${P}')`); o.panelVisible = await evaluate(`(function(){ var r=document.querySelector('${P}').getBoundingClientRect(); return r.width>0&&r.height>0; })()`);
  o.sessionSchema = await evaluate(`window.ChemTitrationSlice.session().schema`);
  o.steps.push(await clickIn(P, '开始滴定·记录初读数'));
  await setInput2(P, 'value', '12.56'); await setInput2(P, 'rationale', 'n(OH-) 过剩'); o.steps.push(await panelAction(P, 'predict'));
  o.steps.push(await clickIn(P, '滴加 5.00 mL')); o.steps.push(await clickIn(P, '滴加 5.00 mL'));
  o.demoAfterPanelAdd = await evaluate(`document.getElementById('titV').textContent + ' / ' + document.getElementById('titPh').textContent`);
  o.steps.push(await panelAction(P, 'run')); o.steps.push(await panelAction(P, 'observe'));
  await setInput2(P, 'value', '0'); await evaluate(`document.querySelector('${P} [data-lk="metric"]').value='solution.color'; document.querySelector('${P} [data-lk="metric"]').dispatchEvent(new Event('change',{bubbles:true})); 1`); await setInput2(P, 'rationale', '过量后酚酞无色'); o.steps.push(await panelAction(P, 'predict'));
  o.steps.push(await clickIn(P, '滴加 1.00 mL')); o.steps.push(await panelAction(P, 'run')); o.steps.push(await panelAction(P, 'observe'));
  o.steps.push(await clickIn(P, '判定终点·计算浓度'));
  await setInput2(P, 'value', '0.104'); await evaluate(`document.querySelector('${P} [data-lk="metric"]').value='analyte.concentration'; document.querySelector('${P} [data-lk="metric"]').dispatchEvent(new Event('change',{bubbles:true})); 1`); await setInput2(P, 'rationale', 'c=0.1*V/20'); o.steps.push(await panelAction(P, 'predict'));
  o.steps.push(await panelAction(P, 'run')); o.steps.push(await panelAction(P, 'observe'));
  await setInput2(P, 'explanation', '终点体积 20.80 mL 反算浓度约 0.1040 mol/L。'); o.steps.push(await panelAction(P, 'explain')); o.steps.push(await panelAction(P, 'complete'));
  Object.assign(o, await evaluate(`(function(){ var k=window.ChemTitrationSlice.kernel(), s=k.session(); var saved=JSON.parse(localStorage.getItem('wb-lab-slice-chem-titration-v1'));
    return { closure:s.closure&&s.closure.verdict.code, completed:!!s.completedAt, demoShowsVolume:document.getElementById('titV').textContent, demoResultVisible:document.getElementById('titResult').style.display!=='none',
      panelRows:document.querySelectorAll('${P} tbody tr').length, panelCompleteDisabled:document.querySelector('${P} [data-lk="complete"]').disabled, panelMessage:document.querySelector('${P} [data-lk="message"]').textContent,
      savedSchema:saved&&saved.schema, savedKey:saved&&saved.storageKey, noTruthLeak:JSON.stringify(saved).indexOf('cNaOH')<0, panelClosure:document.querySelector('${P} [data-lk="closure"]').textContent, panelFeedback:document.querySelector('${P} [data-lk="feedback"]').textContent }; })()`));
  o.screenshotAfterComplete = await shot('chem-complete');
  /* 演示自带按钮 → 同步进同一会话 */
  o.steps.push(await clickId('titReset')); o.afterDemoReset = await evaluate(`window.ChemTitrationSlice.session().state.V + '/' + window.ChemTitrationSlice.session().state.started`);
  o.steps.push(await clickId('titStart')); o.steps.push(await clickId('titDrop5')); o.afterDemoDrop = await evaluate(`window.ChemTitrationSlice.session().state.V`);
  await openPage('化学演示.html'); await evaluate(`var sub=document.querySelector('.subtab[data-chem="titration"]'); if(sub) sub.click(); 1`);
  o.afterReload = await evaluate(`(function(){ var s=window.ChemTitrationSlice.session(); return { observations:s.observations.length, closure:s.closure&&s.closure.verdict.code, demoVolume:document.getElementById('titV').textContent, panelRows:document.querySelectorAll('${P} tbody tr').length }; })()`);
  report.pages.chem = o;
}
report.pages.chem.screenshot = await shot('chem');

/* ---------- 生物演示.html（质壁分离视图） ---------- */
await openPage('生物演示.html');
{
  const o = { steps: [] }; const P = '#lk-demo-bio-plasmolysis';
  await evaluate(`localStorage.removeItem('wb-lab-slice-bio-plasmolysis-v1'); 1`); await openPage('生物演示.html');
  await evaluate(`var sub=document.querySelector('.subtab[data-bio="plasmolysis"]'); if(sub) sub.click(); 1`); await sleep(400);
  o.kernelLoaded = await evaluate(`typeof window.LabKernel === 'object' && !!window.LabSlices && !!window.LabSlices.bioPlasmolysis && typeof window.BioPlasmolysis.applyState === 'function'`);
  o.panelMounted = await evaluate(`!!document.querySelector('${P}')`); o.sessionSchema = await evaluate(`window.BioPlasmolysisSlice.session().schema`);
  o.viewVisible = await evaluate(`(function(){ var v=document.getElementById('bio-plasmolysis'); return v.style.display!=='none'; })()`);
  await setInput2(P, 'value', '1'); await setInput2(P, 'rationale', '蔗糖浓度大于细胞液'); o.steps.push(await panelAction(P, 'predict'));
  o.steps.push(await clickIn(P, '引流加蔗糖')); await sleep(6500);
  o.afterSucrose = await evaluate(`(function(){ var s=window.BioPlasmolysisSlice.session().state; return s.p+'/'+s.medium+'/'+s.lastFlow; })()`);
  o.steps.push(await panelAction(P, 'run')); o.steps.push(await panelAction(P, 'observe'));
  await setInput2(P, 'value', '-1'); await setInput2(P, 'rationale', '清水浓度小于细胞液'); o.steps.push(await panelAction(P, 'predict'));
  o.steps.push(await clickIn(P, '引流加清水')); await sleep(5500);
  o.afterWater = await evaluate(`(function(){ var s=window.BioPlasmolysisSlice.session().state; return s.p+'/'+s.medium+'/'+s.recovered+'/'+s.lastFlow; })()`);
  o.steps.push(await panelAction(P, 'run')); o.steps.push(await panelAction(P, 'observe'));
  await setInput2(P, 'explanation', '原生质层相当于半透膜且具选择透过性，活细胞可分离也可复原。'); o.steps.push(await panelAction(P, 'explain')); o.steps.push(await panelAction(P, 'complete'));
  Object.assign(o, await evaluate(`(function(){ var k=window.BioPlasmolysisSlice.kernel(), s=k.session(); return { closure:s.closure&&s.closure.verdict.code, completed:!!s.completedAt, panelRows:document.querySelectorAll('${P} tbody tr').length,
    demoState:JSON.stringify(window.BioPlasmolysis.state()).slice(0,80), savedSchema:(JSON.parse(localStorage.getItem('wb-lab-slice-bio-plasmolysis-v1'))||{}).schema }; })()`));
  await openPage('生物演示.html');
  o.afterReload = await evaluate(`(function(){ var s=window.BioPlasmolysisSlice.session(); return { observations:s.observations.length, closure:s.closure&&s.closure.verdict.code, demoP:window.BioPlasmolysis.state().p, demoMedium:window.BioPlasmolysis.state().medium, panelRows:document.querySelectorAll('${P} tbody tr').length }; })()`);
  report.pages.bio = o;
}
report.pages.bio.screenshot = await shot('bio');

/* 三个页面各自的控制台错误（在截图后读取，含加载阶段） */
for (const k of ['ohm', 'chem', 'bio']) report.pages[k].errors = null;
/* 由于事件是按页累积后清空的，这里重新逐页采集一次只读加载 */
for (const [key, file] of [['ohm', '欧姆定律闭环.html'], ['chem', '化学演示.html'], ['bio', '生物演示.html']]) {
  await openPage(file);
  report.pages[key].errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
}
fs.writeFileSync(path.join(OUT, `edge-smoke-${TAG}.json`), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
try { setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked ok */ } }, 1500); } catch { /* ignore */ }
