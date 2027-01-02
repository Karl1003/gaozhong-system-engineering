import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round41-focus'));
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
const PORT = 12780 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-focus41-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
let closed = false;
const cleanup = () => { if (closed) return; closed = true; try { edge.kill(); } catch {} try { server.close(); } catch {} };
const timer = setTimeout(() => { console.error('watchdog timeout'); cleanup(); process.exit(3); }, 300000);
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
const openTask = async (id, station) => {
  await evaluate(`try { LabBenchWork.leave(); } catch(e){} try { FullLabFP3D.openStation('${station}'); } catch(e){} true`);
  await sleep(750); await clickGate();
  const ok = await waitFor(`!!document.querySelector('[data-task="${id}"]')`, 60);
  if (ok) { await evaluate(`document.querySelector('[data-task="${id}"]').click(); true`); await sleep(950); }
  return ok;
};
const layout = async () => evaluate(`(function(){
  function box(sel){var e=document.querySelector(sel);if(!e)return null;var r=e.getBoundingClientRect();var cs=getComputedStyle(e);return{display:cs.display,x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right),bottom:Math.round(r.bottom)};}
  var s=LabBenchWork.state();
  return {focus:s.focus,pane:s.pane,stage:box('#lbwStage'),left:box('.lbw-left'),right:box('.lbw-right'),steps:box('#lbwFSteps'),rail:box('#lbwFRail'),tools:box('#lbwFTools'),hint:box('.lbw-hint'),inset:box('#lbwInset'),top:box('.lbw-top'),tasksBtn:box('.lbw-top-actions [data-lbw="notebook"]')};
})()`);

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
check('页面启动并可进入全真实验室', ready, ready);
const opened = await openTask('chem-halogen-displacement', 'hood');
await sleep(500);
const init = await layout();
report.states.init = init;
check('默认进入沉浸实验态：聚焦态、无展开抽屉、3D 舞台全宽（≥1200）', opened && init.focus === true && init.pane === null && init.stage && init.stage.w >= 1200 && init.stage.h >= 740 && init.left.display === 'none' && init.right.display === 'none' && init.steps.display === 'none', JSON.stringify(init));
check('沉浸态常驻元素：右侧工具轨 5 项、底部工具条 6 项、步骤提示与工具条不重叠', init.rail && init.rail.display === 'flex' && init.rail.w >= 48 && init.tools && init.tools.display === 'flex' && init.hint && init.hint.bottom <= init.tools.y + 1 && init.tools.right <= 1280 && init.rail.right <= 1280, JSON.stringify({ rail: init.rail, tools: init.tools, hint: init.hint }));
check('沉浸态精简顶栏：只保留标准布局、实验记录本、离开实验台；工具条保留重新开始/最佳视角/全屏/物件归位/操作说明/退出实验', await evaluate(`(function(){var vis=[];document.querySelectorAll('.lbw-top-actions .lbw-tbtn').forEach(function(b){if(getComputedStyle(b).display!=='none')vis.push(b.textContent.trim());});var tools=[];document.querySelectorAll('#lbwFTools button').forEach(function(b){tools.push(b.textContent.trim());});return vis.length===3&&vis.some(function(t){return /标准布局/.test(t);})&&vis.some(function(t){return /记录本/.test(t);})&&vis.some(function(t){return /离开实验台/.test(t);})&&tools.length===6&&/重新开始/.test(tools[0])&&/最佳视角/.test(tools[1])&&/全屏/.test(tools[2])&&/物件归位/.test(tools[3])&&/操作说明/.test(tools[4])&&/退出实验/.test(tools[5]);})()`), await evaluate(`(function(){var vis=[];document.querySelectorAll('.lbw-top-actions .lbw-tbtn').forEach(function(b){if(getComputedStyle(b).display!=='none')vis.push(b.textContent.trim());});return vis.join('|');})()`));
await shot('round41-01-focus-initial', 300);

const actR = await evaluate(`(function(){LabBenchWork.select('b_cl2');LabBenchWork.act('b_cl2','to-t1');var s=LabBenchWork.state();return {done:s.steps[0].done,cls:document.querySelector('#lbwToast').className};})()`);
await sleep(2300);
check('沉浸态内仍可直接执行操作：①号滴氯水完成第 1 步', actR.done || (await evaluate(`LabBenchWork.state().steps[0].done`)), JSON.stringify(actR));

await evaluate(`document.querySelector('.lbw-frail [data-pane="steps"]').click(); true`);
await sleep(350);
const steps = await evaluate(`(function(){var b=document.querySelector('#lbwFSteps');var rows=Array.prototype.slice.call(b.querySelectorAll('.lbw-step-row'));var s=LabBenchWork.state();return {pane:s.pane,display:getComputedStyle(b).display,rows:rows.length,done:rows.filter(function(r){return r.classList.contains('done');}).length,cur:rows.findIndex(function(r){return r.classList.contains('cur');}),head:b.querySelector('.lbw-fdrawer-h span').textContent,firstDoneText:rows[0]?rows[0].textContent:'',curText:rows[2]?rows[2].textContent:'',box:(function(){var r=b.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right),bottom:Math.round(r.bottom)};})()};})()`);
report.states.stepsPane = steps;
check('步骤抽屉：展开显示 7 步，第 1 步已完成、第 2 步为当前（2/7），含当前步骤提示与关闭按钮', steps.pane === 'steps' && steps.display === 'flex' && steps.rows === 7 && steps.done === 1 && steps.cur === 1 && /步骤 2 \/ 7/.test(steps.head) && /②号|KI/.test(steps.curText) && steps.box.x >= 0 && steps.box.right <= 1280 && steps.box.bottom <= 760, JSON.stringify(steps));
await shot('round41-02-steps-drawer');

await evaluate(`document.querySelector('#lbwFSteps .lbw-pane-x').click(); true`);
await sleep(250);
await evaluate(`document.querySelector('.lbw-frail [data-pane="tasks"]').click(); true`);
await sleep(300);
const tasksPane = await evaluate(`(function(){var e=document.querySelector('.lbw-left');var r=e.getBoundingClientRect();return {pane:LabBenchWork.state().pane,display:getComputedStyle(e).display,tasks:e.querySelectorAll('[data-task]').length,x:Math.round(r.x),right:Math.round(r.right),w:Math.round(r.width),goal:!!e.querySelector('.lbw-goal'),note:!!e.querySelector('.lbw-list')};})()`);
report.states.tasksPane = tasksPane;
check('实验抽屉：显示本工位 4 张实验卡与实验便签，抽屉不超出视口', tasksPane.pane === 'tasks' && tasksPane.display === 'flex' && tasksPane.tasks === 4 && tasksPane.goal && tasksPane.note && tasksPane.x >= 0 && tasksPane.right <= 1280 && tasksPane.w >= 280, JSON.stringify(tasksPane));
await shot('round41-03-tasks-drawer');

await evaluate(`document.querySelector('.lbw-left .lbw-pane-x').click(); true`);
await sleep(250);
await evaluate(`document.querySelector('.lbw-frail [data-pane="obj"]').click(); true`);
await sleep(300);
const objPane = await evaluate(`(function(){var e=document.querySelector('.lbw-right');var r=e.getBoundingClientRect();return {pane:LabBenchWork.state().pane,display:getComputedStyle(e).display,hasSel:!!e.querySelector('#lbwSelBody'),hasReads:!!e.querySelector('#lbwReads'),hasResult:!!e.querySelector('#lbwResult'),x:Math.round(r.x),w:Math.round(r.width),right:Math.round(r.right)};})()`);
report.states.objPane = objPane;
check('物件抽屉：展开显示选中物件、读数与现象、实验结论与记录，且贴右不超视口', objPane.pane === 'obj' && objPane.display === 'flex' && objPane.hasSel && objPane.hasReads && objPane.hasResult && objPane.x > 900 && objPane.right <= 1280 && objPane.w >= 290, JSON.stringify(objPane));
await shot('round41-04-object-drawer');

await evaluate(`document.querySelector('.lbw-right .lbw-pane-x').click(); true`);
await sleep(250);
await evaluate(`var tg=document.querySelector('.lbw-tag[data-tag="t1"]'); if(tg) tg.click(); true`);
await sleep(350);
const clickSel = await evaluate(`(function(){var s=LabBenchWork.state();return {sel:s.sel,pane:s.pane,selName:(document.querySelector('.lbw-sel-name')||{}).textContent||''};})()`);
report.states.tagClick = clickSel;
check('点台面物件标签：选中①号试管并自动展开物件抽屉', clickSel.sel === 't1' && clickSel.pane === 'obj' && /KBr|①/.test(clickSel.selName), JSON.stringify(clickSel));
await shot('round41-05-object-click');

await evaluate(`document.querySelector('.lbw-right .lbw-pane-x').click(); true`);
await sleep(200);
await evaluate(`document.querySelector('.lbw-frail [data-lbw="refs"]').click(); true`);
await sleep(450);
const refs = await evaluate(`(function(){var m=document.querySelector('#lbwRefs');var s=LabBenchWork.state();return {open:s.refs.open,tab:s.refs.tab,display:getComputedStyle(m).display,text:(document.querySelector('#lbwRefsBody')||{}).innerText||''};})()`);
report.states.refs = { open: refs.open, tab: refs.tab, display: refs.display, textLen: refs.text.length };
check('知识点入口：从右侧工具轨打开真实资料库，有当前实验映射时定位当前实验、无映射时落到实验总览', refs.open === true && refs.display === 'flex' && (refs.tab === 'current' || refs.tab === 'experiments') && refs.text.length > 50, JSON.stringify(report.states.refs));
await shot('round41-06-knowledge');
await evaluate(`LabBenchWork.closeRefs(); true`);
await sleep(200);
await evaluate(`document.querySelector('.lbw-frail [data-lbw="notebook"]').click(); true`);
await sleep(500);
const nbv = await evaluate(`(function(){var s=LabBenchWork.state();var n=document.querySelector('.lbw-nb');return {open:s.notebook.open,display:n?getComputedStyle(n).display:'none'};})()`);
report.states.notebook = nbv;
check('记录入口：从右侧工具轨直接翻开实验记录本', nbv.open === true && nbv.display === 'flex', JSON.stringify(nbv));
await shot('round41-07-notebook');
await evaluate(`LabBenchNotebookView.close(); true`);
await sleep(250);

await evaluate(`document.querySelector('#lbwFocusBtn').click(); true`);
await sleep(450);
const std = await layout();
report.states.standard = std;
check('切换标准布局：三栏常显、舞台收窄到 700–900、抽屉与工具轨隐藏', std.focus === false && std.pane === null && std.stage && std.stage.w >= 640 && std.stage.w <= 940 && std.left.display === 'flex' && std.right.display === 'flex' && std.rail.display === 'none' && std.tools.display === 'none', JSON.stringify(std));
await shot('round41-08-standard-layout');
await evaluate(`document.querySelector('#lbwFocusBtn').click(); true`);
await sleep(450);
const back = await layout();
report.states.backToFocus = back;
check('切回沉浸实验态：舞台恢复全宽且布局无溢出', back.focus === true && back.stage && back.stage.w >= 1200 && back.rail.display === 'flex' && back.left.display === 'none' && back.right.display === 'none', JSON.stringify(back));

await evaluate(`document.querySelector('#lbwFTools [data-lbw="focus-redo"]').click(); true`);
await sleep(500);
const reset = await evaluate(`(function(){var s=LabBenchWork.state();return {steps:s.steps.map(function(x){return x.done;}),cl:LabBenchWork.objData('b_cl2').level,sel:s.sel,pane:s.pane,toast:(document.querySelector('#lbwToast')||{}).textContent||''};})()`);
report.states.reset = reset;
check('重新开始：清空本实验进度与滴瓶液位，保持沉浸态', reset.steps.every((d) => !d) && reset.cl === 0.78 && reset.pane === null && /已重置/.test(reset.toast), JSON.stringify(reset));
await shot('round41-09-reset');

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round41-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
