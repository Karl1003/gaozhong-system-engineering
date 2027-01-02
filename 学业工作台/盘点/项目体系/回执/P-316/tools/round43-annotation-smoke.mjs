import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round43-annotation'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };

const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const fp = path.join(ROOT, decodeURIComponent(u.pathname.replace(/^\/+/, '')));
    if (!fp.startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end(); return; }
    const body = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 12830 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-ann43-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
let closed = false;
const cleanup = () => { if (closed) return; closed = true; try { edge.kill(); } catch {} try { server.close(); } catch {} };
const timer = setTimeout(() => { console.error('watchdog timeout'); cleanup(); process.exit(3); }, 360000);
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) { cleanup(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console: ' + m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('log: ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate fail: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shot = async (name, waitMs) => { if (waitMs) await sleep(waitMs); const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 100, gap = 200) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(gap); } return false; };
const clickGate = async () => { if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(900); } };
const openStation = async (sid, zone) => {
  await evaluate(`try { LabBenchWork.leave(); } catch(e){} true`);
  await sleep(160);
  if (zone) {
    const cur = await evaluate(`FullLabFP3D.state().subject`);
    if (cur !== zone) {
      await evaluate(`try { FullLabFP3D.switch('${zone}'); } catch(e){} true`);
      await sleep(1200);
      await waitFor(`!!(FullLabFP3D.state && FullLabFP3D.state().open)`, 40, 150);
    }
  }
  await evaluate(`try { FullLabFP3D.openStation('${sid}'); } catch(e){} true`);
  await sleep(700); await clickGate();
  return waitFor(`!!document.querySelector('#lbw.on #lbwTasks [data-task]')`, 60, 200);
};
const openTask = async (id, station, zone) => {
  const ok = await openStation(station, zone);
  if (ok) { await evaluate(`var tb=document.querySelector('#lbwTasks [data-task="${id}"]'); if(tb) tb.click(); true`); await sleep(900); }
  return ok;
};
const readAnn = `(function(){
  var s=LabBenchWork.state(), el=document.getElementById('lbwAnn'), body=document.getElementById('lbwAnnBody'), btn=document.getElementById('lbwDemoAnn');
  function rect(e){if(!e)return null;var r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right),bottom:Math.round(r.bottom)};}
  function alpha(e){var c=getComputedStyle(e).backgroundColor||'';var m=c.match(/rgba\\(([^)]+)\\)/);if(!m)return 1;var p=m[1].split(',').map(Number);return p.length>3?p[3]:1;}
  var kb=[].slice.call(document.querySelectorAll('#lbwAnnBody .lbw-ann-k')).map(function(x){return x.textContent;});
  var tabs=[].slice.call(document.querySelectorAll('#lbwAnn [data-lbw="ann-tab"]')).map(function(x){return {tab:x.getAttribute('data-tab'),on:x.classList.contains('on'),text:x.textContent};});
  var bar=document.getElementById('lbwDemo'), cam=document.getElementById('lbwCam'), rail=document.getElementById('lbwFRail'), tools=document.getElementById('lbwFTools'), toast=document.getElementById('lbwToast');
  return {
    state:s.ann, demo:s.demo, card:{hidden:el.hidden,on:el.classList.contains('on'),display:getComputedStyle(el).display,alpha:alpha(el),blur:getComputedStyle(el).backdropFilter,rect:rect(el)},
    bar:rect(bar), cam:rect(cam), rail:rect(rail), tools:rect(tools), toast:rect(toast), toastOn:!!(toast&&toast.classList.contains('on')), toastText:toast?toast.textContent:'', annOn:document.getElementById('lbw').classList.contains('ann-on'),
    btn:{text:btn?btn.textContent:'',on:!!(btn&&btn.classList.contains('on'))},
    tabs:tabs, keys:kb, prog:document.getElementById('lbwAnnProg').textContent,
    title:(document.querySelector('#lbwAnnBody .lbw-ann-step-t span')||{}).textContent||'',
    bodyText:(body?body.textContent:'').trim(), bodyOverflow:body?getComputedStyle(body).overflowY:'', bodyScrollH:body?body.scrollHeight:0, bodyClientH:body?body.clientHeight:0,
    stepText:s.steps.length?s.steps[Math.max(0,(s.ann&&s.ann.step||1)-1)].text:''
  };
})()`;
const overlap = (a, b) => {
  if (!a || !b) return 0;
  const w = Math.min(a.right, b.right) - Math.max(a.x, b.x);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? Math.round(w * h) : 0;
};

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
check('页面启动并可进入全真实验室', ready, ready);
const opened = await openTask('chem-halogen-displacement', 'hood', 'chem');
await sleep(500);

const dataInfo = await evaluate(`(function(){var A=window.LabBenchAnnotations;return {ok:!!A,version:A&&A.version,ids:A?A.ids().length:0,steps:A?A.countSteps():0,subs:A?A.ids().reduce(function(m,id){var s=A.get(id).subject;m[s]=(m[s]||0)+1;return m;},{}):null};})()`);
report.states.data = dataInfo;
check('批注数据层已在真实页面加载：45 配方 / 288 步 / 化学28·生物9·物理8', dataInfo.ok && dataInfo.ids === 45 && dataInfo.steps === 288 && dataInfo.subs['化学'] === 28 && dataInfo.subs['生物'] === 9 && dataInfo.subs['物理'] === 8, JSON.stringify(dataInfo));

const pre = await evaluate(readAnn);
report.states.pre = { ann: pre.state, card: pre.card, btn: pre.btn, demo: pre.demo };
check('未开始演示：批注卡隐藏且不可见，批注开关按钮为“批注：开”', pre.demo === null && pre.state.available === true && pre.state.visible === false && pre.state.open === true && pre.state.taskId === 'chem-halogen-displacement' && pre.card.hidden === true && pre.card.display === 'none' && pre.card.on === false && pre.btn.text === '批注：开', JSON.stringify(report.states.pre));

await evaluate(`LabBenchWork.select('b_cl2'); LabBenchWork.act('b_cl2','to-t1'); true`);
await sleep(140);
await evaluate(`document.querySelector('.lbw-cam-demo').click(); true`);
await sleep(360);
const s1 = await evaluate(readAnn);
const ovAnn = {
  bar: overlap(s1.card.rect, s1.bar), cam: overlap(s1.card.rect, s1.cam), rail: overlap(s1.card.rect, s1.rail), tools: overlap(s1.card.rect, s1.tools), toast: overlap(s1.card.rect, s1.toast)
};
report.states.stepOpen = { state: s1.state, card: s1.card, keys: s1.keys, prog: s1.prog, title: s1.title, stepText: s1.stepText, btn: s1.btn, tabs: s1.tabs, overlap: ovAnn, toastOn: s1.toastOn, toastRect: s1.toast, toastText: s1.toastText.slice(0, 80), annOn: s1.annOn, bodyLen: s1.bodyText.length };
check('点击标准流程演示：右侧出现半透明毛玻璃批注卡，位于视口内且不遮挡演示条/视角面板/工具轨/底部工具条，且不弹出普通 toast', s1.demo && s1.demo.taskId === 'chem-halogen-displacement' && s1.state.visible === true && s1.state.open === true && s1.state.tab === 'step' && s1.card.hidden === false && s1.card.on === true && s1.card.display === 'flex' && s1.card.alpha > 0 && s1.card.alpha < 0.8 && /blur/.test(s1.card.blur) && s1.card.rect.x >= 0 && s1.card.rect.y >= 48 && s1.card.rect.right <= 1280 && s1.card.rect.bottom <= 760 && s1.card.rect.w >= 280 && s1.card.rect.h >= 220 && ovAnn.bar === 0 && ovAnn.cam === 0 && ovAnn.rail === 0 && ovAnn.tools === 0 && ovAnn.toast === 0 && s1.toastOn === false && s1.annOn === true, JSON.stringify({ card: s1.card, overlap: ovAnn, toastOn: s1.toastOn, toastRect: s1.toast, annOn: s1.annOn }));
await evaluate(`LabBenchWork.record(); true`);
await sleep(180);
const s1w = await evaluate(readAnn);
const ovToast = { card: overlap(s1w.card.rect, s1w.toast), bar: overlap(s1w.toast, s1w.bar), cam: overlap(s1w.toast, s1w.cam), rail: overlap(s1w.toast, s1w.rail) };
report.states.demoWarnToast = { toastOn: s1w.toastOn, text: s1w.toastText.slice(0, 80), overlap: ovToast, toastRect: s1w.toast };
check('演示中触发警告提示（记录本守卫）：toast 显示在批注卡左侧且与批注卡/演示条/视角面板/右轨零重叠，演示不中断', s1w.toastOn === true && /演示/.test(s1w.toastText) && ovToast.card === 0 && ovToast.bar === 0 && ovToast.cam === 0 && ovToast.rail === 0 && !!s1w.demo && s1w.demo.taskId === 'chem-halogen-displacement' && s1w.demo.playing === true && s1w.annOn === true, JSON.stringify(ovToast));
check('本步批注默认展示五类信息：注意 / 考点 / 术语 / 规范答题 / 计算，且与本步步骤文字对应', JSON.stringify(s1.keys) === JSON.stringify(['注意', '考点', '术语', '规范答题', '计算']) && s1.title === s1.stepText && s1.title.length > 3 && /第 1 \/ 7 步/.test(s1.prog) && s1.tabs.find((t) => t.tab === 'step').on === true && s1.tabs.find((t) => t.tab === 'overview').on === false && s1.bodyText.length > 160 && s1.bodyOverflow === 'auto', JSON.stringify({ keys: s1.keys, title: s1.title, stepText: s1.stepText, prog: s1.prog, tabs: s1.tabs, len: s1.bodyText.length }));
await shot('round43-01-chem-step-annotation');
report.states.stepOpen.bodySnippet = s1.bodyText.slice(0, 260);

await evaluate(`LabBenchWork.stopDemo(); true`);
await sleep(200);
const stopped0 = await evaluate(readAnn);
check('退出演示后批注卡立即隐藏', stopped0.demo === null && stopped0.card.hidden === true && stopped0.card.display === 'none' && stopped0.state.visible === false, JSON.stringify({ hidden: stopped0.card.hidden, display: stopped0.card.display }));

await evaluate(`LabBenchWork.startDemo('chem-halogen-displacement', { gap: 130, waitScale: 0.05 }); true`);
await sleep(280);
const fast1 = await evaluate(readAnn);
const advanced = await waitFor(`(function(){var s=LabBenchWork.state();return s.ann && s.ann.step >= 2 && s.demo && s.demo.playing;})()`, 80, 100);
await evaluate(`LabBenchWork.toggleDemoPause(); true`);
await sleep(120);
const fast2 = await evaluate(readAnn);
report.states.stepSwitch = { from: { step: fast1.state.step, title: fast1.title, body: fast1.bodyText.slice(0, 120) }, to: { step: fast2.state.step, title: fast2.title, body: fast2.bodyText.slice(0, 120) }, advanced };
check('随演示步骤推进：批注自动切换到当前步骤，步骤标题与五类批注内容同步变化', advanced && fast2.state.step >= 2 && fast2.state.step > fast1.state.step && fast2.title === fast2.stepText && fast2.bodyText !== fast1.bodyText && fast2.title !== fast1.title && JSON.stringify(fast2.keys) === JSON.stringify(['注意', '考点', '术语', '规范答题', '计算']) && /第 \d+ \/ 7 步/.test(fast2.prog), JSON.stringify(report.states.stepSwitch));

await evaluate(`document.querySelector('#lbwAnn [data-lbw="ann-tab"][data-tab="overview"]').click(); true`);
await sleep(150);
const ov = await evaluate(readAnn);
report.states.overview = { state: ov.state, keys: ov.keys, tabs: ov.tabs, subj: await evaluate(`(document.querySelector('#lbwAnnBody .lbw-ann-subj')||{}).textContent||''`), bodyLen: ov.bodyText.length, overflow: ov.bodyOverflow, scrollH: ov.bodyScrollH, clientH: ov.bodyClientH, bodySnippet: ov.bodyText.slice(0, 260) };
check('切到“实验总览”：展示学科徽标、核心原理、高频考点、术语速查、计算与定量关系、规范答题表述', ov.state.tab === 'overview' && ov.tabs.find((t) => t.tab === 'overview').on === true && ov.tabs.find((t) => t.tab === 'step').on === false && JSON.stringify(ov.keys) === JSON.stringify(['高频考点', '术语速查', '计算与定量关系', '规范答题表述']) && /化学/.test(report.states.overview.subj) && /卤素|氧化/.test(ov.bodyText) && /答题模板|规范/.test(ov.bodyText) && ov.bodyText.length > 600 && ov.bodyOverflow === 'auto', JSON.stringify(report.states.overview));
await shot('round43-02-chem-overview-annotation');

await evaluate(`document.querySelector('#lbwAnn [data-lbw="ann-tab"][data-tab="step"]').click(); true`);
await sleep(120);
const backStep = await evaluate(readAnn);
check('可从总览切回“本步批注”，仍对应暂停时步骤', backStep.state.tab === 'step' && JSON.stringify(backStep.keys) === JSON.stringify(['注意', '考点', '术语', '规范答题', '计算']) && backStep.title === backStep.stepText && backStep.state.step === fast2.state.step, JSON.stringify({ step: backStep.state.step, title: backStep.title, keys: backStep.keys }));

await evaluate(`document.getElementById('lbwDemoAnn').click(); true`);
await sleep(140);
const off = await evaluate(readAnn);
const offRect = off.card;
check('演示条“批注：开”可收起批注：卡片隐藏、按钮变“批注：关”、演示仍保持暂停', off.state.open === false && off.state.visible === false && off.card.hidden === true && off.card.display === 'none' && off.btn.text === '批注：关' && off.btn.on === false && off.demo && off.demo.taskId === 'chem-halogen-displacement', JSON.stringify({ state: off.state, card: offRect, btn: off.btn }));
await shot('round43-03-annotation-collapsed', 120);

await evaluate(`document.getElementById('lbwDemoAnn').click(); true`);
await sleep(140);
const onAgain = await evaluate(readAnn);
check('再次点击“批注：关”可展开批注：卡片恢复且按钮变回“批注：开”', onAgain.state.open === true && onAgain.state.visible === true && onAgain.card.hidden === false && onAgain.card.display === 'flex' && onAgain.btn.text === '批注：开' && onAgain.btn.on === true, JSON.stringify({ state: onAgain.state, btn: onAgain.btn }));

await evaluate(`LabBenchWork.stopDemo(); true`);
await sleep(200);

const bioOpen = await openTask('bio-prep-pigment', 'prep', 'bio');
await sleep(300);
await evaluate(`LabBenchWork.startDemo('bio-prep-pigment', { gap: 130, waitScale: 0.05 }); true`);
await sleep(320);
const bio1 = await evaluate(readAnn);
await evaluate(`document.querySelector('#lbwAnn [data-lbw="ann-tab"][data-tab="overview"]').click(); true`);
await sleep(140);
const bioOv = await evaluate(readAnn);
const bioSubj = await evaluate(`(document.querySelector('#lbwAnnBody .lbw-ann-subj')||{}).textContent||''`);
report.states.bio = { state: bio1.state, keys: bioOv.keys, subj: bioSubj, bodyLen: bioOv.bodyText.length, snippet: bioOv.bodyText.slice(0, 260) };
check('生物实验批注：生物学科批注卡正常显示，总览含纸层析法术语、CaCO₃/SiO₂ 作用与色素带考点', bioOpen && bio1.state.available && bio1.state.visible && bio1.state.subject === '生物' && JSON.stringify(bio1.keys) === JSON.stringify(['注意', '考点', '术语', '规范答题', '计算']) && bioSubj === '生物' && /纸层析|无水乙醇/.test(bioOv.bodyText) && /CaCO|碳酸钙/.test(bioOv.bodyText) && /叶绿素/.test(bioOv.bodyText) && bioOv.bodyText.length > 500, JSON.stringify(report.states.bio));
await shot('round43-04-bio-overview');
await evaluate(`LabBenchWork.stopDemo(); true`);
await sleep(180);

const phyOpen = await openTask('phy-optics-double', 'optics', 'phy');
await sleep(300);
await evaluate(`LabBenchWork.startDemo('phy-optics-double', { gap: 130, waitScale: 0.05 }); true`);
await sleep(320);
const phy1 = await evaluate(readAnn);
await evaluate(`document.querySelector('#lbwAnn [data-lbw="ann-tab"][data-tab="overview"]').click(); true`);
await sleep(140);
const phyOv = await evaluate(readAnn);
const phySubj = await evaluate(`(document.querySelector('#lbwAnnBody .lbw-ann-subj')||{}).textContent||''`);
report.states.phy = { state: phy1.state, keys: phyOv.keys, subj: phySubj, bodyLen: phyOv.bodyText.length, snippet: phyOv.bodyText.slice(0, 260) };
check('物理实验批注：物理学科批注卡正常显示，总览含双缝干涉公式 λ=dΔy/L 与条纹间距考点', phyOpen && phy1.state.available && phy1.state.visible && phy1.state.subject === '物理' && JSON.stringify(phy1.keys) === JSON.stringify(['注意', '考点', '术语', '规范答题', '计算']) && phySubj === '物理' && /双缝干涉/.test(phyOv.bodyText) && /λ=dΔy\/L|λ = dΔy\/L|dΔy/.test(phyOv.bodyText) && /条纹间距/.test(phyOv.bodyText) && phyOv.bodyText.length > 500, JSON.stringify(report.states.phy));
await shot('round43-05-phy-overview');
await evaluate(`LabBenchWork.stopDemo(); true`);
await sleep(220);

const finalSt = await evaluate(readAnn);
check('停止最后一个演示后：批注卡隐藏、无残留演示态', finalSt.demo === null && finalSt.card.hidden === true && finalSt.card.display === 'none' && finalSt.state.visible === false, JSON.stringify({ demo: finalSt.demo, card: finalSt.card }));

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round43-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
