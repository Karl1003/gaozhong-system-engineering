import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
const ROOT = 'E:/高中系统工程';
const OUT = path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round44-ux');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => { try { const u = new URL(req.url, 'http://127.0.0.1'); if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; } const fp = path.join(ROOT, decodeURIComponent(u.pathname.replace(/^\/+/, ''))); if (!fp.startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(fs.readFileSync(fp)); } catch { res.writeHead(404); res.end('not found'); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 13110 + Math.floor(Math.random() * 60);
const PROFILE = path.join(os.tmpdir(), 'edge-r44-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const cleanup = () => { try { edge.kill(); } catch {} try { server.close(); } catch {} };
const timer = setTimeout(() => { cleanup(); process.exit(3); }, 280000);
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) { cleanup(); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errors = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description || '').join(' ')); };
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 100, gap = 200) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(gap); } return false; };
const drag = async (x1, y1, x2, y2, steps = 8) => { await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x1, y: y1, button: 'left', clickCount: 1 }); for (let i = 1; i <= steps; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x1 + (x2 - x1) * i / steps, y: y1 + (y2 - y1) * i / steps, button: 'left', buttons: 1 }); await sleep(20); } await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x2, y: y2, button: 'left', clickCount: 1 }); };
const setSize = async (w, h) => { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(520); };
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }
const ov = (a, b) => { if (!a || !b) return 0; const w = Math.min(a.right, b.right) - Math.max(a.x, b.x), h = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y); return w > 0 && h > 0 ? Math.round(w * h) : 0; };
const pick = (s) => ({ demo: s.demo, view: s.view, pane: s.pane, sel: s.sel, focus: s.focus, steps: s.steps.map((x) => x.done), task: s.task, notebook: s.notebook, ops: s.ops, ann: s.ann, layout: s.layout });
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
check('页面启动并可进入全真实验室', ready, ready);
const cur = await evaluate(`FullLabFP3D.state().subject`); if (cur !== 'chem') { await evaluate(`FullLabFP3D.switch('chem'); true`); await sleep(1200); await waitFor(`!!(FullLabFP3D.state && FullLabFP3D.state().open)`, 40, 150); }
await evaluate(`FullLabFP3D.openStation('hood'); true`); await sleep(700);
if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(900); }
await waitFor(`!!document.querySelector('#lbw.on #lbwTasks [data-task]')`, 60, 200);
await evaluate(`document.querySelector('#lbwTasks [data-task="chem-halogen-displacement"]').click(); true`); await sleep(900);
await evaluate(`LabBenchWork.setFocus(true); true`); await sleep(420);
await evaluate(`LabBenchWork.applyPreset('left', true); LabBenchWork.select('b_cl2'); LabBenchWork.act('b_cl2','to-t1'); true`); await sleep(320);
await evaluate(`LabBenchWork.setPane('obj'); true`); await sleep(380);
const before = await evaluate(`(function(){var s=LabBenchWork.state();return {demo:s.demo,view:s.view,pane:s.pane,sel:s.sel,focus:s.focus,steps:s.steps.map(function(x){return x.done}),task:s.task,notebook:s.notebook,ops:s.ops};})()`);
report.states.beforeDemo = before;
check('预置用户实验态：左视 + 物件抽屉打开 + 已选中氯水并完成第 1 步', before.demo === null && before.focus === true && before.pane === 'obj' && before.sel === 'b_cl2' && before.task === 'chem-halogen-displacement' && before.steps[0] === true && before.view.name === 'left', JSON.stringify(before));
await shot('r44-01-user-before-demo');
await evaluate(`LabBenchWork.select('b_cl2'); LabBenchWork.setPane('obj'); true`); await sleep(120);
await evaluate(`document.querySelector('.lbw-cam-demo').click(); true`); await sleep(1250);
const demoStart = await evaluate(`(function(){var s=LabBenchWork.state(),t=document.getElementById('lbwToast'),red=document.querySelector('#lbwFTools [data-lbw="focus-redo"]'),tid=document.querySelector('#lbwFTools [data-lbw="tidy"]');return {demo:s.demo,ann:s.ann,view:s.view,pane:s.pane,sel:s.sel,annOn:document.getElementById('lbw').classList.contains('ann-on'),toastOn:t.classList.contains('on'),toastText:t.textContent,redoText:red.textContent,tidyDisabled:tid.disabled,tidyTitle:tid.title,annHidden:document.getElementById('lbwAnn').hidden,barHidden:document.getElementById('lbwDemo').hidden};})()`);
report.states.demoStart = demoStart;
check('演示启动：进入独立沙盒（清空抽屉、切正对），批注卡打开，不弹普通 toast，物件归位禁用、主按钮改为重播演示', !!demoStart.demo && demoStart.demo.taskId === 'chem-halogen-displacement' && demoStart.demo.playing === true && demoStart.pane === null && (demoStart.sel === null || demoStart.sel === 'b_cl2') && demoStart.annOn === true && demoStart.annHidden === false && demoStart.barHidden === false && demoStart.toastOn === false && demoStart.tidyDisabled === true && /重播演示/.test(demoStart.redoText) && demoStart.ann.visible === true, JSON.stringify({ demo: demoStart.demo, pane: demoStart.pane, sel: demoStart.sel, annOn: demoStart.annOn, toastOn: demoStart.toastOn, redo: demoStart.redoText, tidyDisabled: demoStart.tidyDisabled }));
await shot('r44-02-demo-started');
const yaw0 = demoStart.view.yaw;
await drag(520, 350, 640, 400);
await sleep(420);
const dragged = await evaluate(`(function(){var s=LabBenchWork.state();return {demo:s.demo,view:s.view,pane:s.pane,sel:s.sel};})()`);
report.states.dragDuringDemo = { yaw0, after: dragged };
check('演示中拖动画布：仅旋转视角，演示保持运行不退出，批注卡保持打开', !!dragged.demo && dragged.demo.taskId === 'chem-halogen-displacement' && dragged.demo.playing === true && Math.abs(dragged.view.yaw - yaw0) > 0.08 && dragged.view.name === '自定义' && dragged.view.focus === true, JSON.stringify({ yaw0, yaw1: dragged.view.yaw, name: dragged.view.name, demo: dragged.demo }));
await shot('r44-03-demo-drag');
await evaluate(`document.querySelector('#lbwFTools [data-lbw="focus-redo"]').click(); true`); await sleep(320);
const replayed = await evaluate(`(function(){var s=LabBenchWork.state(),red=document.querySelector('#lbwFTools [data-lbw="focus-redo"]');return {demo:s.demo,redoText:red.textContent,notebook:s.notebook,annOn:document.getElementById('lbw').classList.contains('ann-on')};})()`);
report.states.replayDuringDemo = replayed;
check('演示中点「重播演示」：从第 1 步重新播放，演示不退出，用户记录本页数不变', !!replayed.demo && replayed.demo.i <= 1 && replayed.demo.playing === true && replayed.demo.step === 1 && /重播演示/.test(replayed.redoText) && replayed.notebook.count === before.notebook.count && replayed.annOn === true, JSON.stringify(replayed));
await evaluate(`LabBenchWork.act('b_cl2','to-t1'); true`); await sleep(180);
const guardAct = await evaluate(`(function(){var s=LabBenchWork.state(),t=document.getElementById('lbwToast');return {demo:s.demo,ops:s.ops,toastOn:t.classList.contains('on'),toastText:t.textContent,notebook:s.notebook};})()`);
report.states.guardAct = guardAct;
check('演示中尝试替用户操作：被守卫拦截并弹出警告提示，演示不中断且演示沙盒操作数为 0', !!guardAct.demo && guardAct.demo.playing === true && guardAct.ops === 0 && guardAct.toastOn === true && /演示/.test(guardAct.toastText), JSON.stringify(guardAct));
await evaluate(`LabBenchWork.record(); true`); await sleep(180);
const guardRec = await evaluate(`(function(){var s=LabBenchWork.state(),t=document.getElementById('lbwToast');return {demo:s.demo,toastOn:t.classList.contains('on'),toastText:t.textContent,notebook:s.notebook};})()`);
report.states.guardRecord = guardRec;
check('演示中尝试写入记录本：被守卫拦截，记录本页数不增加，仅显示警告提示', !!guardRec.demo && guardRec.demo.playing === true && guardRec.toastOn === true && /演示/.test(guardRec.toastText) && guardRec.notebook.count === before.notebook.count, JSON.stringify(guardRec));
await evaluate(`document.querySelector('.lbw-nbbtn').click(); true`); await sleep(380);
const nbPause = await evaluate(`(function(){var s=LabBenchWork.state();return {demo:s.demo,notebook:s.notebook,pauseText:document.getElementById('lbwDemoPause').textContent,nbOn:document.querySelector('.lbw-nb.on')?true:!!document.querySelector('.lbw-nb')};})()`);
report.states.notebookPause = nbPause;
check('演示中打开实验记录本：演示自动暂停，记录本打开', nbPause.notebook.open === true && !!nbPause.demo && nbPause.demo.playing === false && /继续/.test(nbPause.pauseText), JSON.stringify(nbPause));
await shot('r44-04-demo-paused-notebook');
await evaluate(`document.querySelector('[data-nb="close"]').click(); true`); await sleep(300);
await evaluate(`document.getElementById('lbwDemoPause').click(); true`); await sleep(220);
const resumed1 = await evaluate(`(function(){var s=LabBenchWork.state();return {demo:s.demo,nb:s.notebook,text:document.getElementById('lbwDemoPause').textContent};})()`);
check('合上记录本后点「继续」：演示从暂停处恢复播放', !!resumed1.demo && resumed1.demo.playing === true && resumed1.nb.open === false && /暂停/.test(resumed1.text), JSON.stringify(resumed1));
await evaluate(`document.querySelector('#lbwFTools [data-lbw="help"]').click(); true`); await sleep(250);
const helpPause = await evaluate(`(function(){var s=LabBenchWork.state();return {demo:s.demo,helpOn:document.getElementById('lbwHelp').classList.contains('on'),text:document.getElementById('lbwDemoPause').textContent};})()`);
check('演示中打开操作说明：演示自动暂停且帮助弹层打开', helpPause.helpOn === true && !!helpPause.demo && helpPause.demo.playing === false && /继续/.test(helpPause.text), JSON.stringify(helpPause));
await evaluate(`document.querySelector('[data-lbw="close-help"]').click(); true`); await sleep(200);
await evaluate(`document.getElementById('lbwDemoPause').click(); true`); await sleep(200);
await evaluate(`document.querySelector('#lbwFRail [data-lbw="refs"]').click(); true`); await sleep(300);
const refsPause = await evaluate(`(function(){var s=LabBenchWork.state();return {demo:s.demo,refs:s.refs,text:document.getElementById('lbwDemoPause').textContent};})()`);
check('演示中打开真实资料库：演示自动暂停且资料库抽屉打开', refsPause.refs.open === true && !!refsPause.demo && refsPause.demo.playing === false && /继续/.test(refsPause.text), JSON.stringify(refsPause));
await evaluate(`document.querySelector('[data-lbw="refs-close"]').click(); true`); await sleep(200);
await evaluate(`document.getElementById('lbwDemoPause').click(); true`); await sleep(200);
await evaluate(`document.querySelector('[data-lbw="demo-exit"]').click(); true`); await sleep(520);
const restored = await evaluate(`(function(){var s=LabBenchWork.state(),t=document.getElementById('lbwToast'),red=document.querySelector('#lbwFTools [data-lbw="focus-redo"]'),tid=document.querySelector('#lbwFTools [data-lbw="tidy"]');return {demo:s.demo,view:s.view,pane:s.pane,sel:s.sel,focus:s.focus,steps:s.steps.map(function(x){return x.done}),task:s.task,notebook:s.notebook,annOn:document.getElementById('lbw').classList.contains('ann-on'),annHidden:document.getElementById('lbwAnn').hidden,toastText:t.textContent,redoText:red.textContent,tidyDisabled:tid.disabled};})()`);
report.states.afterExit = restored;
check('退出演示：用户实验进度、选中物件、左视视角与物件抽屉全部恢复，批注卡隐藏，按钮文案复原', restored.demo === null && restored.task === 'chem-halogen-displacement' && restored.sel === 'b_cl2' && restored.steps[0] === true && restored.steps.slice(1).every((x) => !x) && restored.view.name === 'left' && restored.pane === 'obj' && restored.focus === true && restored.notebook.count === before.notebook.count && restored.annOn === false && restored.annHidden === true && /已退出标准流程演示/.test(restored.toastText) && /重新开始/.test(restored.redoText) && restored.tidyDisabled === false, JSON.stringify({ task: restored.task, sel: restored.sel, steps: restored.steps, view: restored.view.name, pane: restored.pane, count: restored.notebook.count, annOn: restored.annOn, annHidden: restored.annHidden, toast: restored.toastText, redo: restored.redoText, tidyDisabled: restored.tidyDisabled }));
await shot('r44-05-exit-restored');
await evaluate(`LabBenchWork.startDemo('chem-halogen-displacement'); true`); await sleep(650);
await drag(520, 350, 640, 400); await sleep(320);
const dblPre = await evaluate(`(function(){var s=LabBenchWork.state();return {view:s.view,demo:s.demo};})()`);
await evaluate(`(function(){var c=document.getElementById('lbwCanvas');c.dispatchEvent(new MouseEvent('dblclick',{clientX:420,clientY:430,bubbles:true,cancelable:true,view:window}));return true;})()`);
await sleep(520);
const dblReset = await evaluate(`(function(){var s=LabBenchWork.state();return {demo:s.demo,view:s.view};})()`);
const dblPt = [420, 430];
report.states.dblclickBlank = { pre: dblPre, pt: dblPt, after: dblReset };
check('演示中双击空白台面：从旋转后的自定义视角复位为正对实验台，但演示不退出、继续播放', !!dblPre.demo && dblPre.view.name === '自定义' && !!dblReset && !!dblReset.demo && dblReset.demo.playing === true && dblReset.view.name === 'front' && dblReset.view.focus === true, JSON.stringify({ pre: dblPre.view.name, view: dblReset && dblReset.view.name, name: dblReset && dblReset.view.name, demo: dblReset && dblReset.demo }));
await evaluate(`LabBenchWork.stopDemo(); true`); await sleep(420);
await evaluate(`LabBenchWork.setPane(null); LabBenchWork.startDemo('chem-halogen-displacement'); true`); await sleep(500);
const geoExpr = `(function(){
  function r(e){if(!e)return null;var b=e.getBoundingClientRect();return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),right:Math.round(b.right),bottom:Math.round(b.bottom)};}
  function by(id){return r(document.getElementById(id));}
  var W=innerWidth,H=innerHeight;
  var labels=[].slice.call(document.querySelectorAll('#lbwLabels .lbw-tag.on')).filter(function(e){return e.offsetParent!==null;}).map(function(e){var b=r(e);b.t=e.textContent.slice(0,26);return b;});
  var phens=[].slice.call(document.querySelectorAll('#lbwPhen .lbw-phen-chip')).filter(function(e){return e.style.display!=='none'&&e.offsetParent!==null;}).map(function(e){var b=r(e);b.t=e.textContent.slice(0,26);return b;});
  var card=document.getElementById('lbwAnn'), cs=getComputedStyle(card);
  var rp=document.querySelector('.lbw.focus .lbw-right');
  return {W:W,H:H,demo:by('lbwDemo'),cam:by('lbwCam'),ann:by('lbwAnn'),annDisplay:cs.display,rail:by('lbwFRail'),tools:by('lbwFTools'),hint:r(document.querySelector('.lbw-hint')),toast:by('lbwToast'),toastOn:document.getElementById('lbwToast').classList.contains('on'),labels:labels,phens:phens,view:LabBenchWork.state().view,drawer:r(document.querySelector('.lbw.focus.pane-obj .lbw-right')),rightScroll:rp?Math.round(rp.scrollTop):null};
})()`;
const geoReport = {};
for (const [w, h] of [[1280, 760], [1024, 700], [860, 640]]) {
  await setSize(w, h);
  await evaluate(`LabBenchWork.applyPreset('front', true); true`); await sleep(620);
  const g = await evaluate(geoExpr);
  geoReport[w + 'x' + h] = g;
  report.states['front_' + w + 'x' + h] = {
    ann: g.ann, demo: g.demo, cam: g.cam, rail: g.rail, tools: g.tools, hint: g.hint,
    overlaps: { ann_demo: ov(g.ann, g.demo), ann_cam: ov(g.ann, g.cam), ann_rail: ov(g.ann, g.rail), ann_tools: ov(g.ann, g.tools), ann_hint: ov(g.ann, g.hint), demo_cam: ov(g.demo, g.cam), demo_rail: ov(g.demo, g.rail), demo_ann: ov(g.demo, g.ann), hint_tools: ov(g.hint, g.tools) },
    chips: g.phens.length, labels: g.labels.length
  };
  if (w !== 1280) await shot('r44-0' + (w === 1024 ? 6 : 7) + '-front-' + w + 'x' + h);
}
const frontGeomOk = (g, w, h) => {
  const cardW = g.ann.w;
  return g.annDisplay !== 'none' && g.ann.x >= 0 && g.ann.right <= w && g.ann.y >= 48 && g.ann.bottom <= g.hint.y && cardW >= 280
    && ov(g.ann, g.demo) === 0 && ov(g.ann, g.cam) === 0 && ov(g.ann, g.rail) === 0 && ov(g.ann, g.tools) === 0 && ov(g.ann, g.hint) === 0
    && ov(g.demo, g.cam) === 0 && ov(g.demo, g.rail) === 0 && ov(g.demo, g.ann) === 0
    && g.tools.h <= 48 && g.tools.bottom <= h && g.hint.bottom <= g.tools.y + 1 && g.hint.y >= g.ann.bottom
    && g.labels.every((l) => l.x >= 0 && l.y >= 0 && l.right <= w && l.bottom <= h)
    && g.phens.every((p) => p.x >= 0 && p.y >= 0 && p.right <= w && p.bottom <= h);
};
const frontObs = (g) => { const obs = [g.cam, g.demo, g.ann, g.rail, g.tools, g.hint].concat(g.toastOn ? [g.toast] : []); let sum = 0; for (const l of g.labels.concat(g.phens)) for (const o of obs) sum += ov(l, o); return sum; };
check('响应式 1280×760 正对演示：批注卡收口在底部提示上方，工具条单行，演示条/视角面板/右轨互不重叠，标签与现象浮签避让全部浮动 UI', frontGeomOk(geoReport['1280x760'], 1280, 760) && frontObs(geoReport['1280x760']) === 0, JSON.stringify(report.states.front_1280x760));
check('响应式 1024×700 正对演示：批注卡不被底部提示/提示条遮挡，工具条不换行，标签与现象浮签不与任何浮动 UI 重叠', frontGeomOk(geoReport['1024x700'], 1024, 700) && frontObs(geoReport['1024x700']) === 0, JSON.stringify(report.states.front_1024x700));
check('响应式 860×640 正对演示：演示条避开视角面板与右轨，批注卡与底部提示零重叠，工具条单行，标签与现象浮签全避让', frontGeomOk(geoReport['860x640'], 860, 640) && frontObs(geoReport['860x640']) === 0, JSON.stringify(report.states.front_860x640));
const paneReport = {};
for (const [w, h] of [[1280, 760], [1024, 700], [860, 640]]) {
  await setSize(w, h);
  await evaluate(`LabBenchWork.setPane('obj'); true`); await sleep(560);
  await evaluate(`LabBenchWork.record(); true`); await sleep(220);
  const g = await evaluate(geoExpr);
  paneReport[w + 'x' + h] = g;
  report.states['paneObj_' + w + 'x' + h] = {
    ann: g.ann, annDisplay: g.annDisplay, demo: g.demo, cam: g.cam, toast: g.toast, toastOn: g.toastOn, rightScroll: g.rightScroll,
    overlaps: { toast_ann: g.annDisplay === 'none' ? 0 : ov(g.toast, g.ann), toast_demo: ov(g.toast, g.demo), toast_cam: ov(g.toast, g.cam), ann_hint: g.annDisplay === 'none' ? 0 : ov(g.ann, g.hint), ann_tools: g.annDisplay === 'none' ? 0 : ov(g.ann, g.tools) },
    labels: g.labels.length, phens: g.phens.length
  };
  if (w === 1280) await shot('r44-08-pane-obj-1280');
}
const paneOk = (g, w) => {
  if (g.annDisplay === 'none') return g.toastOn === true && g.toast.x >= 10 && g.toast.right <= w - 10 && ov(g.toast, g.demo) === 0 && ov(g.toast, g.cam) === 0;
  return g.toastOn === true && g.toast.right <= g.ann.x - 4 && ov(g.toast, g.ann) === 0 && ov(g.toast, g.demo) === 0 && ov(g.toast, g.cam) === 0 && g.ann.bottom <= g.hint.y && ov(g.ann, g.hint) === 0 && ov(g.ann, g.tools) === 0 && g.rightScroll === 0;
};
check('物件抽屉打开（1280×760）：批注卡左移后警告 toast 仍与其保持间隙，toast/演示条/视角面板/卡片互不重叠，卡片不压底部提示', paneOk(paneReport['1280x760'], 1280), JSON.stringify(report.states['paneObj_1280x760']));
check('物件抽屉打开（1024×700）：toast 避让左移后的批注卡，卡片与底部提示零重叠', paneOk(paneReport['1024x700'], 1024), JSON.stringify(report.states['paneObj_1024x700']));
check('物件抽屉打开（860×640）：批注卡隐藏后 toast 恢复全宽且不遮挡演示条/视角面板', paneOk(paneReport['860x640'], 860), JSON.stringify(report.states['paneObj_860x640']));
await setSize(1280, 760);
await evaluate(`LabBenchWork.setPane(null); LabBenchWork.stopDemo(); true`); await sleep(350);
await evaluate(`LabBenchWork.startDemo('chem-halogen-displacement', { gap: 140, waitScale: 0.05 }); true`);
const done = await waitFor(`(function(){var s=LabBenchWork.state();return s.demo && (s.demo.done || s.demo.i >= s.demo.total - 1);})()`, 100, 150);
await sleep(420);
const views = {};
for (const v of ['front', 'top', 'left', 'right']) {
  await evaluate(`LabBenchWork.applyPreset('${v}', true); true`); await sleep(560);
  const g = await evaluate(geoExpr);
  views[v] = { ann: g.ann, demo: g.demo, cam: g.cam, rail: g.rail, tools: g.tools, hint: g.hint, labels: g.labels.length, phens: g.phens.length, overlaps: { ann_demo: ov(g.ann, g.demo), ann_hint: ov(g.ann, g.hint), ann_tools: ov(g.ann, g.tools), demo_cam: ov(g.demo, g.cam), demo_rail: ov(g.demo, g.rail) }, obs: frontObs(g) };
  if (v === 'top' || v === 'right') await shot('r44-09-' + v + '-done');
}
report.states.viewsDone = { done, views };
check('演示跑到最后一步后切换正对/俯视/左视/右视：批注卡与演示条/底部提示/工具条零重叠，各视角现象浮签与选中标签均避让浮动 UI 且不出视口', done === true && ['front', 'top', 'left', 'right'].every((v) => views[v].overlaps.ann_demo === 0 && views[v].overlaps.ann_hint === 0 && views[v].overlaps.ann_tools === 0 && views[v].overlaps.demo_cam === 0 && views[v].overlaps.demo_rail === 0 && views[v].obs === 0), JSON.stringify(views));
await evaluate(`LabBenchWork.stopDemo(); true`); await sleep(300);
report.errors = errors;
report.checksCount = Object.keys(report.checks).length;
report.fail = fail;
fs.writeFileSync(path.join(OUT, 'round44-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ checks: report.checksCount, total: report.checksCount, jsErrors: errors.length, fail, errors }, null, 2));
clearTimeout(timer); cleanup(); process.exit(fail.length ? 1 : 0);
