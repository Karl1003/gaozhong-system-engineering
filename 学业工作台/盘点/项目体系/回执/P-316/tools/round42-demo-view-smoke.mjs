import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round42-demo-view'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
const STATION_GROUPS = [
  { zone: 'chem', ids: ['bench', 'hood', 'instrument'] },
  { zone: 'bio', ids: ['prep', 'micro', 'culture', 'wash'] },
  { zone: 'phy', ids: ['mech', 'elec', 'optics', 'thermal', 'modern'] }
];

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
const PROFILE = path.join(os.tmpdir(), 'edge-demo42-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
let closed = false;
const cleanup = () => { if (closed) return; closed = true; try { edge.kill(); } catch {} try { server.close(); } catch {} };
const timer = setTimeout(() => { console.error('watchdog timeout'); cleanup(); process.exit(3); }, 480000);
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
const cdpMove = (x, y) => send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
const cdpClick = async (x, y) => { await cdpMove(x, y); await sleep(40); await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 }); await sleep(30); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 }); };
const cdpDrag = async (x1, y1, x2, y2, steps = 6) => {
  await cdpMove(x1, y1); await sleep(40);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x1, y: y1, button: 'left', buttons: 1, clickCount: 1 }); await sleep(40);
  for (let i = 1; i <= steps; i++) { const x = x1 + (x2 - x1) * i / steps, y = y1 + (y2 - y1) * i / steps; await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 }); await sleep(25); }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x2, y: y2, button: 'left', buttons: 0, clickCount: 1 }); await sleep(120);
};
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
const viewState = `(function(){var s=LabBenchWork.state();return {focus:s.focus,pane:s.pane,view:s.view,cam:s.geom.cam,drawers:s.drawers,items:s.geom.items,label:(document.getElementById('lbwViewLabel')||{}).textContent||''};})()`;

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

const init = await evaluate(viewState);
report.states.init = init;
check('默认沉浸实验态正对实验台：视角=front、偏航≈-π/2、相机位于台面正前方', opened && init.focus === true && init.view.name === 'front' && Math.abs(init.view.yaw + Math.PI / 2) < 0.01 && Math.abs(init.view.pitch + 0.40) < 0.01 && Math.abs(init.cam.x + 0.04) < 0.04 && init.cam.z > 1.4 && init.label === '正对实验台', JSON.stringify(init));
const camBox = await evaluate(`(function(){var e=document.getElementById('lbwCam');if(!e)return null;var r=e.getBoundingClientRect();return {display:getComputedStyle(e).display,x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),alpha:(function(){var c=getComputedStyle(e).backgroundColor.match(/rgba?\\(([^)]+)\\)/);if(!c)return 1;var p=c[1].split(',').map(Number);return p.length>3?p[3]:1;})(),blur:getComputedStyle(e).backdropFilter};})()`);
report.states.camBox = camBox;
check('沉浸态左上角出现半透明视角控制面板（正对/俯视/左视/右视/放大/缩小/演示）', camBox && camBox.display === 'flex' && camBox.w >= 240 && camBox.alpha < 0.7 && /blur/.test(camBox.blur) && camBox.x >= 0 && camBox.y >= 48, JSON.stringify(camBox));
await shot('round42-01-initial-front', 250);

await evaluate(`document.querySelector('.lbw-cam [data-view="top"]').click(); true`);
await sleep(45);
const animNow = await evaluate(`(function(){var s=LabBenchWork.state();return {name:s.view.name,anim:s.view.anim,pitch:s.view.pitch};})()`);
await sleep(650);
const topV = await evaluate(viewState);
report.states.topView = { animNow, top: topV.view, label: topV.label };
check('视角预设俯视：点击后进入平滑过渡（anim=true），过渡结束俯视参数到位', animNow.name === 'top' && animNow.anim === true && topV.view.name === 'top' && topV.view.anim === false && Math.abs(topV.view.pitch + 1.0) < 0.02 && Math.abs(topV.view.zoom - 0.92) < 0.03 && topV.label === '俯视台面', JSON.stringify(report.states.topView));
await shot('round42-02-top-view');

const dragPt = await evaluate(`(function(){var r=document.getElementById('lbwCanvas').getBoundingClientRect();return {x:r.left+r.width*0.80,y:r.top+r.height*0.28};})()`);
await cdpDrag(dragPt.x, dragPt.y, dragPt.x - 90, dragPt.y + 12, 6);
await sleep(250);
const orb = await evaluate(viewState);
report.states.orbit = orb.view;
check('空白处拖动自由旋转：视角变为自定义且偏航/俯仰实际变化', orb.view.name === '自定义' && Math.abs(orb.view.yaw - topV.view.yaw) > 0.08 && Math.abs(orb.view.pitch - topV.view.pitch) > 0.02, JSON.stringify(orb.view));
await shot('round42-03-custom-orbit');

await evaluate(`document.querySelector('.lbw-cam [data-view="front"]').click(); true`);
await sleep(650);
const frontBack = await evaluate(viewState);
await evaluate(`document.querySelector('.lbw-cam [data-view="in"]').click(); true`);
await sleep(650);
const zoomIn = await evaluate(viewState);
await evaluate(`document.querySelector('.lbw-cam [data-view="front"]').click(); true`);
await sleep(650);
report.states.viewReset = { frontBack: frontBack.view, zoomIn: zoomIn.view };
check('正对与放大按钮：回正到正对实验台，放大后 zoom 减小且标记为自定义', frontBack.view.name === 'front' && Math.abs(frontBack.view.yaw + Math.PI / 2) < 0.01 && zoomIn.view.name === '自定义' && zoomIn.view.zoom < 0.9, JSON.stringify(report.states.viewReset));

await evaluate(`document.querySelector('#lbwFocusBtn').click(); true`);
await sleep(700);
const std = await evaluate(viewState);
report.states.standard = std.view;
check('切回标准布局：视角自动恢复三栏默认视角（std）且非聚焦', std.focus === false && std.view.name === 'std' && Math.abs(std.view.yaw - (-Math.PI / 2 + 0.36)) < 0.02 && Math.abs(std.view.pitch + 0.52) < 0.02, JSON.stringify(std.view));
await shot('round42-04-standard-layout');
await evaluate(`document.querySelector('#lbwFocusBtn').click(); true`);
await sleep(750);
const backFocus = await evaluate(viewState);
check('再切回沉浸态：自动正对实验台（front）', backFocus.focus === true && backFocus.view.name === 'front' && Math.abs(backFocus.view.yaw + Math.PI / 2) < 0.01, JSON.stringify(backFocus.view));

const d0 = await evaluate(`(function(){var s=LabBenchWork.state();return {drawers:s.drawers,items:s.geom.items};})()`);
report.states.drawersInit = { count: d0.drawers.length, labels: d0.drawers.map((d) => d.label), contents: d0.drawers.map((d) => d.contents.length), items: d0.items };
check('台柜三只真实抽屉：有名称、有内置物品清单、初始全闭合', d0.drawers.length === 3 && d0.drawers.every((d) => d.label && d.contents.length >= 3) && d0.drawers.every((d) => !d.open && d.cur < 0.01), JSON.stringify(report.states.drawersInit));

const p0 = await evaluate(`LabBenchWork.drawerPoint('left')`);
await cdpMove(p0.x - 8, p0.y - 6); await sleep(80); await cdpMove(p0.x, p0.y); await sleep(220);
const hov = await evaluate(`(function(){var h=document.getElementById('lbwDrawerHint');return {on:h.classList.contains('on'),text:h.textContent,rect:(function(){var r=h.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};})()};})()`);
report.states.drawerHover = hov;
check('悬浮抽屉面板：出现悬浮提示，含抽屉名称、点击说明与内置物品，且提示在视口内', hov.on && /抽屉 ·/.test(hov.text) && /点击拉开/.test(hov.text) && /内置：/.test(hov.text) && hov.rect.x >= 0 && hov.rect.y >= 0 && hov.rect.x + hov.rect.w <= 1280 && hov.rect.y + hov.rect.h <= 760, JSON.stringify(hov));
await shot('round42-05-drawer-hover');

await cdpClick(p0.x, p0.y); await sleep(90);
const openedQuick = await evaluate(`(function(){var d=LabBenchWork.state().drawers[0];return {open:d.open,cur:d.cur,items:LabBenchWork.state().geom.items};})()`);
await sleep(700);
const openedD = await evaluate(`(function(){var s=LabBenchWork.state();return {drawer:s.drawers[0],items:s.geom.items,all:s.drawers.map(function(d){return d.open;} )};})()`);
report.states.drawerOpen = { openedQuick, openedD };
check('点击抽屉面板：抽屉真实拉开（开口动画 0→1）且内置物品模型随之渲染（items 增加）', openedQuick.open === true && openedD.drawer.open === true && openedD.drawer.cur > 0.92 && openedD.items > d0.items + 5, JSON.stringify({ quick: openedQuick, cur: openedD.drawer.cur, before: d0.items, after: openedD.items }));
await shot('round42-06-drawer-open-left', 150);

const p0b = await evaluate(`LabBenchWork.drawerPoint('left')`);
await cdpClick(p0b.x, p0b.y);
await waitFor(`(function(){var s=LabBenchWork.state();return s.drawers[0].open===false && s.drawers[0].cur<0.01 && s.geom.items===${d0.items};})()`, 60, 150);
const closedD = await evaluate(`(function(){var s=LabBenchWork.state();return {drawer:s.drawers[0],items:s.geom.items};})()`);
report.states.drawerClosed = closedD;
check('再点抽屉面板：抽屉推回（cur≈0）且内置物品从台面渲染中撤下', closedD.drawer.open === false && closedD.drawer.cur < 0.06 && closedD.items === d0.items, JSON.stringify({ cur: closedD.drawer.cur, items: closedD.items, before: d0.items }));

await evaluate(`document.querySelector('.lbw-frail [data-pane="steps"]').click(); true`);
await sleep(350);
const alphaInfo = await evaluate(`(function(){
  function a(el,prop){var c=getComputedStyle(el)[prop]||'';var m=c.match(/rgba\\(([^)]+)\\)/);if(!m)return 1;var p=m[1].split(',').map(Number);return p.length>3?p[3]:1;}
  var top=document.querySelector('.lbw-top'),left=document.querySelector('.lbw-left'),fsteps=document.querySelector('#lbwFSteps'),rail=document.querySelector('#lbwFRail'),tools=document.querySelector('#lbwFTools'),hint=document.querySelector('.lbw-hint'),cam=document.getElementById('lbwCam'),row=fsteps.querySelector('.lbw-step-row');
  var tcs=getComputedStyle(top);
  return {topBg:tcs.backgroundImage,topBlur:tcs.backdropFilter,fsteps:a(fsteps,'backgroundColor'),fstepsBlur:getComputedStyle(fsteps).backdropFilter,row:a(row,'backgroundColor'),rail:a(rail,'backgroundColor'),tools:a(tools,'backgroundColor'),hint:a(hint,'backgroundColor'),cam:a(cam,'backgroundColor'),left:a(document.querySelector('.lbw-left'),'backgroundColor')};
})()`);
report.states.transparency = alphaInfo;
check('沉浸态抽屉与悬浮窗半透明：顶栏/步骤抽屉/步骤行/工具轨/底部工具条/提示条均透出后方实验背景并带背景模糊', /rgba/.test(alphaInfo.topBg) && alphaInfo.fsteps > 0 && alphaInfo.fsteps < 0.75 && alphaInfo.row < 0.75 && alphaInfo.rail < 0.7 && alphaInfo.tools < 0.75 && alphaInfo.hint < 0.8 && alphaInfo.cam < 0.7 && /blur/.test(alphaInfo.fstepsBlur) && /blur/.test(alphaInfo.topBlur), JSON.stringify(alphaInfo));
await shot('round42-07-steps-transparency');
await evaluate(`document.querySelector('.lbw-frail [data-pane="tasks"]').click(); true`);
await sleep(300);
const leftAlpha = await evaluate(`(function(){var l=document.querySelector('.lbw-left');function a(el,prop){var c=getComputedStyle(el)[prop]||'';var m=c.match(/rgba\\(([^)]+)\\)/);if(!m)return 1;var p=m[1].split(',').map(Number);return p.length>3?p[3]:1;}return {pane:LabBenchWork.state().pane,leftBg:a(l,'backgroundColor'),cardBg:a(l.querySelector('.lbw-card'),'backgroundColor'),leftBlur:getComputedStyle(l).backdropFilter};})()`);
report.states.leftPaneTransparency = leftAlpha;
check('实验抽屉（左浮层）半透明：抽屉底与内部卡片均为半透明玻璃、透出 3D 台面', leftAlpha.pane === 'tasks' && leftAlpha.leftBg > 0 && leftAlpha.leftBg < 0.75 && leftAlpha.cardBg > 0 && leftAlpha.cardBg < 0.75 && /blur/.test(leftAlpha.leftBlur), JSON.stringify(leftAlpha));
await shot('round42-08-tasks-transparency');
await evaluate(`document.querySelector('.lbw-left .lbw-pane-x').click(); true`);
await sleep(200);

await evaluate(`LabBenchWork.select('b_cl2'); LabBenchWork.act('b_cl2','to-t1'); true`);
await sleep(900);
const beforeDemo = await evaluate(`(function(){var s=LabBenchWork.state();return {steps:s.steps.map(function(x){return x.done;}),recorded:s.recorded,nb:s.notebook.count,lastReaction:s.lastReaction,notebookPage:s.notebook.page,ops:s.ops};})()`);
await evaluate(`document.querySelector('.lbw-cam-demo').click(); true`);
await sleep(300);
const demoStart = await evaluate(`(function(){var s=LabBenchWork.state();var b=document.getElementById('lbwDemo');var r=b.getBoundingClientRect();return {demo:s.demo,focus:s.focus,view:s.view,bar:{hidden:b.hidden,display:getComputedStyle(b).display,x:Math.round(r.x),y:Math.round(r.y),right:Math.round(r.right),bottom:Math.round(r.bottom)},demoOn:document.getElementById('lbw').classList.contains('demo-on'),pane:s.pane};})()`);
report.states.demoStart = demoStart;
check('标准流程演示入口：点击后进入独立演示态，演示条显示进度/当前步骤/暂停/退出，视角正对实验台', !!demoStart.demo && demoStart.demo.taskId === 'chem-halogen-displacement' && demoStart.demo.playing === true && demoStart.demo.total >= 5 && demoStart.bar.display === 'block' && demoStart.bar.hidden === false && demoStart.bar.x >= 0 && demoStart.bar.right <= 1280 && demoStart.bar.y >= 48 && demoStart.demoOn === true && demoStart.view.name === 'front' && demoStart.pane === null, JSON.stringify(demoStart));
await sleep(1700);
const demoMid = await evaluate(`(function(){var s=LabBenchWork.state();var d=s.demo;return {i:d.i,total:d.total,playing:d.playing,text:d.text,barText:document.getElementById('lbwDemoNow').textContent,prog:document.getElementById('lbwDemoProg').textContent};})()`);
report.states.demoMid = demoMid;
check('演示自动推进：已执行多步，演示条同步当前步骤文字与进度', demoMid.i >= 1 && demoMid.i < demoMid.total && demoMid.playing === true && demoMid.text.length > 3 && demoMid.barText === demoMid.text && /第 \d+ \/ \d+ 步/.test(demoMid.prog), JSON.stringify(demoMid));
await shot('round42-09-demo-running');

await evaluate(`document.getElementById('lbwDemoPause').click(); true`);
await sleep(120);
const pause1 = await evaluate(`(function(){var d=LabBenchWork.state().demo;return {i:d.i,playing:d.playing,btn:document.getElementById('lbwDemoPause').textContent};})()`);
await sleep(700);
const pause2 = await evaluate(`(function(){var d=LabBenchWork.state().demo;return {i:d.i,playing:d.playing};})()`);
await evaluate(`document.getElementById('lbwDemoPause').click(); true`);
await sleep(220);
const resume = await evaluate(`(function(){var d=LabBenchWork.state().demo;return {playing:d.playing,btn:document.getElementById('lbwDemoPause').textContent};})()`);
report.states.demoPause = { pause1, pause2, resume };
check('演示暂停/继续：暂停期间步号停住，继续后恢复播放', pause1.playing === false && pause1.i === pause2.i && /暂停/.test(pause1.btn) === false && resume.playing === true, JSON.stringify(report.states.demoPause));

await evaluate(`document.querySelector('#lbwDemo [data-lbw="demo-exit"]').click(); true`);
await sleep(450);
const afterDemo = await evaluate(`(function(){var s=LabBenchWork.state();var b=document.getElementById('lbwDemo');return {demo:s.demo,barHidden:b.hidden,barDisplay:getComputedStyle(b).display,steps:s.steps.map(function(x){return x.done;}),recorded:s.recorded,nb:s.notebook.count,lastReaction:s.lastReaction,page:s.notebook.page,ops:s.ops,demoOn:document.getElementById('lbw').classList.contains('demo-on')};})()`);
report.states.afterDemoExit = { steps: afterDemo.steps, recorded: afterDemo.recorded, nb: afterDemo.nb, demo: afterDemo.demo, barHidden: afterDemo.barHidden, demoOn: afterDemo.demoOn, lastReactionSame: JSON.stringify(afterDemo.lastReaction) === JSON.stringify(beforeDemo.lastReaction) };
check('退出演示：演示条与演示态清除，用户自己的台面进度与最近反应原样恢复，记录本不被演示写入', afterDemo.demo === null && afterDemo.barHidden === true && afterDemo.barDisplay === 'none' && afterDemo.demoOn === false && JSON.stringify(afterDemo.steps) === JSON.stringify(beforeDemo.steps) && afterDemo.steps[0] === true && afterDemo.steps[1] === false && afterDemo.recorded === beforeDemo.recorded && afterDemo.nb === beforeDemo.nb && afterDemo.ops === beforeDemo.ops && JSON.stringify(afterDemo.lastReaction) === JSON.stringify(beforeDemo.lastReaction), JSON.stringify({ beforeDemo: { steps: beforeDemo.steps, recorded: beforeDemo.recorded, nb: beforeDemo.nb }, after: report.states.afterDemoExit }));

const nbBefore45 = await evaluate(`LabBenchWork.state().notebook.count`);
const demoResults = [];
for (const grp of STATION_GROUPS) {
  for (const sid of grp.ids) {
    const ok = await openStation(sid, grp.zone);
    if (!ok) { demoResults.push({ id: 'STATION:' + sid, failed: 'station open failed' }); continue; }
    const tasks = await evaluate(`LabBenchWork.state().tasks.map(function(t){return t.id;})`);
    for (const tid of tasks) {
      const hasPlan = await evaluate(`!!(window.LabBenchDemoPlans && LabBenchDemoPlans[${JSON.stringify(tid)}])`);
      if (!hasPlan) continue;
      const started = await evaluate(`LabBenchWork.startDemo(${JSON.stringify(tid)}, { gap: 10 })`);
      if (!started) { demoResults.push({ id: tid, station: sid, failed: 'startDemo returned false' }); continue; }
      const done = await waitFor(`(function(){var d=LabBenchWork.state().demo;return !d || d.done || !!d.failed;})()`, 240, 150);
      const d = await evaluate(`(function(){var d=LabBenchWork.state().demo;return d?{i:d.i,total:d.total,playing:d.playing,done:d.done,failed:d.failed,text:d.text,recorded:d.recorded,taskId:d.taskId}:null;})()`);
      demoResults.push(Object.assign({ id: tid, station: sid, waited: done }, d || { failed: 'demo state missing' }));
      await evaluate(`LabBenchWork.stopDemo(); true`);
      await sleep(50);
    }
  }
}
const nbAfter45 = await evaluate(`LabBenchWork.state().notebook.count`);
const demoFails = demoResults.filter((r) => !r || r.failed || r.done !== true || r.recorded !== true || r.taskId !== r.id);
report.states.demoAll = { count: demoResults.length, pass: demoResults.length - demoFails.length, fails: demoFails.slice(0, 6), nbBefore45, nbAfter45 };
check('45 个实验配方标准流程演示全部在真实 Edge 中完整回放并生成结论，且不写入用户记录本', demoResults.length === 45 && demoFails.length === 0 && nbAfter45 === nbBefore45, JSON.stringify(report.states.demoAll));

await openTask('chem-flame-test', 'bench', 'chem');
await sleep(300);
await evaluate(`LabBenchWork.startDemo('chem-flame-test', { gap: 110 }); true`);
const flameDone = await waitFor(`(function(){var d=LabBenchWork.state().demo;return !!d && (d.done || !!d.failed);})()`, 160, 150);
await sleep(250);
const flameFinal = await evaluate(`(function(){var s=LabBenchWork.state();var b=document.getElementById('lbwDemo');return {done:s.demo&&s.demo.done,failed:s.demo&&s.demo.failed,recorded:s.demo&&s.demo.recorded,prog:document.getElementById('lbwDemoProg').textContent,text:document.getElementById('lbwDemoNow').textContent,pauseBtn:document.getElementById('lbwDemoPause').textContent,result:(LabBenchWork.state().result||{}).title||'',barRect:(function(){var r=b.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};})()};})()`);
report.states.flameDemoFinal = flameFinal;
check('默认节奏完整演示（焰色试验）：播放至“演示完成”，进度条 100%，结论已生成，暂停按钮变“已完成”', flameDone && flameFinal.done === true && !flameFinal.failed && flameFinal.recorded === true && /完成/.test(flameFinal.prog) && /标准流程演示完成/.test(flameFinal.text) && /已完成/.test(flameFinal.pauseBtn) && flameFinal.barRect.x >= 0 && flameFinal.barRect.y >= 48, JSON.stringify(flameFinal));
await shot('round42-10-demo-complete');
await evaluate(`LabBenchWork.stopDemo(); true`);
await sleep(300);

const finalState = await evaluate(`(function(){var s=LabBenchWork.state();return {demo:s.demo,focus:s.focus,view:s.view,notebook:s.notebook.count,pane:s.pane};})()`);
report.states.final = finalState;
check('全套演示结束后回到用户台面：无残留演示态、沉浸正对视角与工作台状态正常', finalState.demo === null && finalState.focus === true && finalState.view.name === 'front', JSON.stringify(finalState));

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round42-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
