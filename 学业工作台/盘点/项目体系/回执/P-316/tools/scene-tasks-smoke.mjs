/* scene-tasks-smoke.mjs — P-316 第七轮真实 Edge 冒烟（新增器材 + 实验前安全引导 E02 + 19 站可达 E01）
 * 用法：node scene-tasks-smoke.mjs <输出目录>
 * 输出：guided-task-start.png / guided-ppe.png / guided-waste.png / guided-safety.png / guided-task-complete.png /
 *       equip-chem-bench.png / equip-chem-hood.png / equip-bio-prep.png / scene-tasks-smoke.json
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/scene-tasks'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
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
const PORT = 10130 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-scenetask-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 240000);
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console: ' + m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('log: ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 100) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };
const pressEsc = async () => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
};

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
const PAGE = BASE + '/学业工作台/应用/zones/lab/全真实验室.html';
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: PAGE });
await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && window.FullLabFP3D.state && window.FullLab3DCurriculum && window.FullLab3DCurriculum.task)');
await sleep(900);
await evaluate(`(function(){ var bs=document.querySelectorAll('button'); for (var i=0;i<bs.length;i++) { if ((bs[i].textContent||'').trim()==='跳过') { bs[i].click(); return true; } } return false; })()`);

const report = { time: new Date().toISOString(), page: PAGE, checks: {}, states: {}, stationSweep: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }

/* ---------- 0. 打开 3D（化学） ---------- */
await evaluate(`(function(){ if (FullLabFP3D.state().subject !== 'chem') FullLabFP3D.switch('chem'); if (!FullLabFP3D.state().open) document.getElementById('fl3dOpen').click(); return true; })()`);
const opened = await waitFor('window.FullLabFP3D && FullLabFP3D.state().open === true && document.querySelector("#f3dOverlay.open")', 120);
check('全真 3D 漫游打开（化学）· 安全引导入口在场', opened && await evaluate(`!!document.getElementById('f3dTasks') && typeof FullLab3DCurriculum.task.state === 'function'`), await evaluate(`JSON.stringify({v3d:FullLabFP3D.version, vcur:FullLab3DCurriculum.version, btn:!!document.getElementById('f3dTasks')})`));

/* ---------- 1. 真实场景命名、15 分区与新增器材数据 ---------- */
const sceneInfo = await evaluate(`(function(){
  var res = {};
  ['chem','bio','phy'].forEach(function(s){
    FullLabFP3D.switch(s);
    res[s] = FullLabFP3D.stations().map(function(st){ return { id: st.id, kind: st.kind, name: st.name, venue: st.venue, devices: st.devices }; });
  });
  FullLabFP3D.switch('chem');
  var bridge = window.LabDataBridge && LabDataBridge.STATION_NAMES ? LabDataBridge.STATION_NAMES : {};
  function note(s, k){ var n = FullLabFP3D.notes(k); return n ? { venue: n.venue, devices: n.devices.map(function(d){ return d.id; }), names: n.devices.map(function(d){ return d.name; }) } : null; }
  return { stations: res, bridge: bridge, notes: { bench: note('chem','bench'), hood: note('chem','hood'), prep: note('bio','prep') } };
})()`);
report.states.sceneInfo = sceneInfo;
const allStations = Object.values(sceneInfo.stations).flat();
const kinds = Array.from(new Set(allStations.map((s) => s.kind))).sort();
const needKinds = ['bench', 'culture', 'elec', 'hood', 'instrument', 'mech', 'micro', 'modern', 'optics', 'ppe', 'prep', 'safety', 'store', 'thermal', 'wash'];
check('三科 19 站覆盖 15 类真实分区（通用设施共享，化学6/生物6/物理7）',
  allStations.length === 19 && sceneInfo.stations.chem.length === 6 && sceneInfo.stations.bio.length === 6 && sceneInfo.stations.phy.length === 7 && needKinds.every((k) => kinds.includes(k)) && kinds.length === 15,
  JSON.stringify({ total: allStations.length, counts: [sceneInfo.stations.chem.length, sceneInfo.stations.bio.length, sceneInfo.stations.phy.length], kinds }));
const chemBench = sceneInfo.stations.chem.find((s) => s.kind === 'bench'), chemHood = sceneInfo.stations.chem.find((s) => s.kind === 'hood'), bioPrep = sceneInfo.stations.bio.find((s) => s.kind === 'prep');
check('化学 bench 新增电化学实验角 + 恒温水浴（原电池/电镀槽/水浴锅）',
  ['electro', 'plating', 'waterbath'].every((k) => chemBench.devices.includes(k)) && /原电池/.test(sceneInfo.notes.bench.venue) && /恒温水浴锅/.test(sceneInfo.notes.bench.venue),
  JSON.stringify({ devices: chemBench.devices, noteDevices: sceneInfo.notes.bench.devices }));
check('化学通风柜新增酯化/回流装置（圆底烧瓶 + 冷凝管 + 接收烧杯）',
  chemHood.devices.includes('ester') && /酯化\/回流装置/.test(sceneInfo.notes.hood.venue) && sceneInfo.notes.hood.devices.includes('ester'),
  JSON.stringify({ devices: chemHood.devices, names: sceneInfo.notes.hood.names }));
check('生物准备室新增 PCR 仪与水平电泳槽/稳压电源（分子生物学角）',
  ['pcr', 'electro'].every((k) => bioPrep.devices.includes(k)) && /PCR 仪/.test(sceneInfo.notes.prep.venue) && /水平电泳槽/.test(sceneInfo.notes.prep.venue),
  JSON.stringify({ devices: bioPrep.devices, names: sceneInfo.notes.prep.names }));
check('数据桥六工位显示名改为真实实验室场所名（不含“3D 工位/××台”旧口径）',
  Object.values(sceneInfo.bridge).every((v) => !/3D 工位/.test(v) && !/^(力学台|电学台|光学台|热学台|化学台|生物台)/.test(v)) && /力学实验区/.test(sceneInfo.bridge.mech) && /显微镜室/.test(sceneInfo.bridge.micro) && /岛式中央实验台/.test(sceneInfo.bridge.bench),
  JSON.stringify(sceneInfo.bridge));

/* ---------- 2. 实验前安全引导：E02 四步可判定 ---------- */
const initialTask = await evaluate(`FullLab3DCurriculum.task.state()`);
report.states.taskInitial = initialTask;
check('安全引导初始态（化学）：4 步全部待完成，0/4，不可跳过判定',
  initialTask && initialTask.subject === 'chem' && initialTask.total === 4 && initialTask.done === 0 && initialTask.complete === false && initialTask.steps.map((s) => s.id).join() === 'ppe,waste,safety,record' && initialTask.steps.every((s) => !s.ok),
  JSON.stringify(initialTask));
await evaluate(`document.getElementById('f3dTasks').click(); true`); await sleep(500);
const taskStart = await evaluate(`(function(){ var p=document.getElementById('f3dTaskPanel'); if(!p) return {missing:true}; return { open:p.classList.contains('on'), aria:p.getAttribute('aria-hidden'), btnOn:document.getElementById('f3dTasks').classList.contains('on'), sub:p.querySelector('#f3dTaskSub').textContent, steps:[].map.call(p.querySelectorAll('.f3d-task-step'),function(x){return {step:x.getAttribute('data-task-step'),done:x.classList.contains('done'),text:x.innerText.replace(/\\s+/g,' ').trim()};}), prog:p.querySelector('.f3d-task-prog i').style.width, docOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1 }; })()`);
check('点顶栏「安全引导」打开面板：显示 4 步判定卡、进度 0%、无横向溢出',
  taskStart.open && taskStart.aria === 'false' && taskStart.btnOn && taskStart.steps.length === 4 && taskStart.steps.every((s) => !s.done) && /0 \/ 4/.test(taskStart.sub) && taskStart.prog === '0%' && !taskStart.docOverflow && /穿戴本区个人防护/.test(taskStart.steps[0].text) && /危废分类/.test(taskStart.steps[1].text) && /安全情景处置/.test(taskStart.steps[2].text) && /记入记录本/.test(taskStart.steps[3].text),
  JSON.stringify(taskStart));
await shot('guided-task-start');

/* 步骤 1：PPE 穿戴门禁 */
await evaluate(`document.querySelector('#f3dTaskBody [data-task-go="ppe"]').click(); true`); await sleep(650);
const ppeOpen = await evaluate(`(function(){ var t=document.getElementById('fpPanelTitle'); var p=document.getElementById('fpPanel'); return { open:FullLabFP3D.state().stationOpen, title:t?t.textContent:'', panelOpen:!!(p&&p.classList.contains('open')), body:(document.getElementById('fpPanelBody')?document.getElementById('fpPanelBody').innerText.replace(/\\s+/g,' ').trim().slice(0,260):'') }; })()`);
check('引导第 1 步跳转到入口缓冲区（ppe 站）：面板打开并显示防护穿戴',
  ppeOpen.open === 'ppe' && ppeOpen.panelOpen && /入口|防护|缓冲/.test(ppeOpen.title) && /护目镜|实验服|手套/.test(ppeOpen.body),
  JSON.stringify(ppeOpen));
const ppeBefore = await evaluate(`FullLab3DCurriculum.task.state().steps[0]`);
check('穿戴前：PPE 步骤未完成，提示缺少所需防护', !ppeBefore.ok && /待完成/.test(ppeBefore.note) && /护目镜/.test(ppeBefore.note), JSON.stringify(ppeBefore));
const ppeClicked = await evaluate(`(function(){
  var req = ['goggles','coat','gloves'], clicks = [];
  req.forEach(function(id){ if (!(FullLabFP3D.state().ppe||{})[id]) { var b=document.querySelector('#f3dPpe [data-ppe="'+id+'"]'); if(b){ b.click(); clicks.push(id); } } });
  return { clicks: clicks, ppe: FullLabFP3D.state().ppe };
})()`);
await sleep(300);
const ppeAfter = await evaluate(`(function(){ var s=FullLabFP3D.state(); return { task:FullLab3DCurriculum.task.state().steps[0], ppe:s.ppe, title:document.getElementById('fpPanelTitle').textContent, body:document.getElementById('fpPanelBody').innerText.replace(/\\s+/g,' ').trim().slice(0,220) }; })()`);
check('穿戴门禁可判定：逐项点顶部防护按钮后 PPE 步骤完成（真实状态驱动）',
  ppeClicked.clicks.length >= 1 && ppeAfter.task.ok && /已完成/.test(ppeAfter.task.note) && ['goggles', 'coat', 'gloves'].every((id) => ppeAfter.ppe[id] === true),
  JSON.stringify({ clicks: ppeClicked.clicks, task: ppeAfter.task, ppe: ppeAfter.ppe }));
await shot('guided-ppe');
await evaluate(`FullLabFP3D.closeStation(); true`); await sleep(300);

/* 步骤 2：试剂库危废分类 */
await evaluate(`FullLab3DCurriculum.task.open(); true`); await sleep(450);
await evaluate(`document.querySelector('#f3dTaskBody [data-task-go="store"]').click(); true`); await sleep(700);
const storeBefore = await evaluate(`(function(){ var s=FullLabFP3D.state(), c=FullLabFPData.wasteCases[s.memory.store.idx % FullLabFPData.wasteCases.length]; return { station:s.stationOpen, idx:s.memory.store.idx, caseName:c.name, answer:c.answer, title:document.getElementById('fpPanelTitle').textContent }; })()`);
await evaluate(`(function(){ var b=document.querySelector('#fpPanelBody [data-fp-act="store-pick"][data-opt="${storeBefore.answer}"]'); if(b) b.click(); return !!b; })()`); await sleep(400);
const storeAfter = await evaluate(`(function(){ var s=FullLabFP3D.state(), body=document.getElementById('fpPanelBody'); return { station:s.stationOpen, fixed:s.memory.store.fixed, ok:s.memory.store.ok, body:body?body.innerText.replace(/\\s+/g,' ').trim().slice(0,300):'', hasRec:!!document.querySelector('#fpPanelBody [data-fp-act="record"]'), task:FullLab3DCurriculum.task.state().steps[1] }; })()`);
check('危废分类可判定：在试剂库选择正确收集桶后 fixed=1，任务第 2 步完成，出现记录按钮',
  storeBefore.station === 'store' && /试剂|药品/.test(storeBefore.title) && storeAfter.fixed >= 1 && storeAfter.ok === true && /正确/.test(storeAfter.body) && storeAfter.hasRec && storeAfter.task.ok,
  JSON.stringify({ before: storeBefore, after: storeAfter }));
await shot('guided-waste');
await evaluate(`FullLabFP3D.closeStation(); true`); await sleep(300);

/* 步骤 3：应急站安全情景处置 + 步骤 4 记入记录本 */
await evaluate(`FullLab3DCurriculum.task.open(); true`); await sleep(450);
await evaluate(`document.querySelector('#f3dTaskBody [data-task-go="safety"]').click(); true`); await sleep(750);
const safetyBefore = await evaluate(`(function(){ var s=FullLabFP3D.state(), sc=FullLabFPData.safetyScenarios.chem; var idx=-1; for(var i=0;i<sc.opts.length;i++){ if(sc.opts[i].ok){ idx=i; break; } } return { station:s.stationOpen, title:document.getElementById('fpPanelTitle').textContent, q:sc.q, correctIndex:idx, body:document.getElementById('fpPanelBody').innerText.replace(/\\s+/g,' ').trim().slice(0,220) }; })()`);
await evaluate(`(function(){ var b=document.querySelector('#fpPanelBody [data-fp-act="safety-pick"][data-i="${safetyBefore.correctIndex}"]'); if(b) b.click(); return !!b; })()`); await sleep(400);
const safetyAfter = await evaluate(`(function(){ var s=FullLabFP3D.state(), body=document.getElementById('fpPanelBody'); return { choice:s.memory.safety.choice, body:body?body.innerText.replace(/\\s+/g,' ').trim().slice(0,300):'', hasRec:!!document.querySelector('#fpPanelBody [data-fp-act="record"]'), task:FullLab3DCurriculum.task.state().steps[2], done:s.done }; })()`);
check('安全情景可判定：应急站选择正确处置后显示“处置正确”，任务第 3 步完成',
  safetyBefore.station === 'safety' && /应急|冲淋|洗眼/.test(safetyBefore.title) && safetyAfter.choice === safetyBefore.correctIndex && /处置正确/.test(safetyAfter.body) && safetyAfter.task.ok,
  JSON.stringify({ before: safetyBefore, after: safetyAfter }));
await shot('guided-safety');
await evaluate(`(function(){ var b=document.querySelector('#fpPanelBody [data-fp-act="record"]'); if(b) b.click(); return !!b; })()`); await sleep(400);
const recAfter = await evaluate(`(function(){ var s=FullLabFP3D.state(); return { done:s.done, task:FullLab3DCurriculum.task.state() }; })()`);
check('记录本可判定：点「记入记录本」后 done 含 safety，任务第 4 步完成，4/4 已通过',
  recAfter.done.includes('safety') && recAfter.task.complete === true && recAfter.task.done === 4 && recAfter.task.steps[3].ok,
  JSON.stringify(recAfter));
await evaluate(`FullLabFP3D.closeStation(); true`); await sleep(350);
await evaluate(`FullLab3DCurriculum.task.open(); true`); await sleep(600);
const taskDone = await evaluate(`(function(){ var p=document.getElementById('f3dTaskPanel'); if(!p) return {missing:true}; return { open:p.classList.contains('on'), sub:p.querySelector('#f3dTaskSub').textContent, done:p.querySelectorAll('.f3d-task-step.done').length, steps:[].map.call(p.querySelectorAll('.f3d-task-step'),function(x){return {step:x.getAttribute('data-task-step'),done:x.classList.contains('done'),note:(x.querySelector('em')||{}).textContent||''};}), prog:p.querySelector('.f3d-task-prog i').style.width, bodyOverflow:p.querySelector('#f3dTaskBody').scrollWidth>p.querySelector('#f3dTaskBody').clientWidth+1 }; })()`);
check('安全引导完成态：4/4 已通过，四步全部 ✓，进度 100%，无横向溢出',
  taskDone.open && /4 \/ 4/.test(taskDone.sub) && /已通过/.test(taskDone.sub) && taskDone.done === 4 && taskDone.prog === '100%' && !taskDone.bodyOverflow && taskDone.steps.every((s) => s.done),
  JSON.stringify(taskDone));
await shot('guided-task-complete');
await pressEsc(); await sleep(350);
const afterEsc = await evaluate(`(function(){ var c=FullLab3DCurriculum.task, p=document.getElementById('f3dTaskPanel'); return { open3d:FullLabFP3D.state().open, taskOpen:c.isOpen(), panelOn:p?p.classList.contains('on'):false, btnOn:document.getElementById('f3dTasks').classList.contains('on') }; })()`);
check('Esc 分层：只关闭安全引导面板，3D 漫游保持打开（不再连带退出）',
  afterEsc.open3d === true && afterEsc.taskOpen === false && afterEsc.panelOn === false && afterEsc.btnOn === false,
  JSON.stringify(afterEsc));

/* ---------- 2.5 新增器材近景实拍（无面板遮挡，便于逐件核对外观与位置） ---------- */
const closeups = [];
async function closeup(sub, kind, lx, lz, ty, dist, dx, name) {
  await evaluate(`(function(){
    if (FullLabFP3D.state().subject !== '${sub}') FullLabFP3D.switch('${sub}');
    FullLabFP3D.closeStation();
    var st = FullLabFP3D.stations().filter(function(s){ return s.kind === '${kind}'; })[0];
    var px = st.x + ${lx} + ${dx}, pz = Math.min(10.15, st.z + st.hy + ${dist});
    var tx = st.x + ${lx}, tz = st.z + ${lz};
    var ang = Math.atan2(tz - pz, tx - px);
    var pitch = Math.atan2(${ty} - 1.42, Math.hypot(tx - px, tz - pz));
    FullLabFP3D.teleport(px, pz, ang, pitch);
    return { x: px, z: pz, ang: ang, pitch: pitch };
  })()`);
  await sleep(420); await shot(name); closeups.push({ name: name, state: await evaluate(`FullLabFP3D.state()`), target: await evaluate(`FullLabFP3D.state().target`) });
}
await closeup('chem', 'bench', -0.78, -0.28, 1.04, 0.06, 0.06, 'device-chem-bench-electro');
await closeup('chem', 'bench', -0.74, 0.31, 1.0, 0.35, 0.05, 'device-chem-bench-plating');
await closeup('chem', 'bench', 0.82, 0.29, 1.08, 0.1, -0.08, 'device-chem-bench-waterbath');
await closeup('chem', 'hood', 0.62, -0.1, 1.15, 0.95, -0.3, 'device-chem-hood-ester');
await closeup('bio', 'prep', 0.47, 0.06, 1.06, 0.35, -0.05, 'device-bio-prep-pcr');
await closeup('bio', 'prep', -0.68, 0.2, 1.02, 0.52, 0.14, 'device-bio-prep-electro');

/* ---------- 3. E01 19 站可达与面板可操作巡检（含新增器材站点截图） ---------- */
const sweep = { opened: [], missing: [], noControls: [], ppeGates: [], shots: [] };
for (const sub of ['chem', 'bio', 'phy']) {
  await evaluate(`(function(){ if (FullLabFP3D.state().subject !== '${sub}') FullLabFP3D.switch('${sub}'); return FullLabFP3D.state().open; })()`);
  await sleep(550);
  if (sub !== 'chem') { await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { code:'KeyC', key:'c' })); true`); await sleep(350); }
  const sts = await evaluate(`FullLabFP3D.stations().map(function(s){ return { id:s.id, kind:s.kind, name:s.name, x:s.x, z:s.z, hy:s.hy }; })`);
  for (const st of sts) {
    const wantShot = (sub === 'chem' && (st.kind === 'bench' || st.kind === 'hood')) || (sub === 'bio' && st.kind === 'prep');
    await evaluate(`(function(){ FullLabFP3D.teleport(${st.x}, Math.min(10.05, ${st.z} + ${st.hy} + 1.35), -Math.PI/2, 0); FullLabFP3D.lookAt(${JSON.stringify(st.id)}); FullLabFP3D.openStation(${JSON.stringify(st.id)}); return true; })()`);
    await sleep(wantShot ? 800 : 220);
    const info = await evaluate(`(function(){ var s=FullLabFP3D.state(), p=document.getElementById('fpPanel'), t=document.getElementById('fpPanelTitle'), b=document.getElementById('fpPanelBody'); var body=b?b.innerText.replace(/\\s+/g,' ').trim():''; var q=function(sel){ return b?b.querySelectorAll(sel).length:0; }; return { stationOpen:s.stationOpen, panelOpen:!!(p&&p.classList.contains('open')), title:t?t.textContent:'', bodyLen:body.length, bodyStart:body.slice(0,80), controls:q('button,select,input,canvas'), liveControls:q('button:not([disabled]),select:not([disabled]),input:not([disabled]),canvas'), hasCanvas:q('canvas')>0, overlap:document.documentElement.scrollWidth>document.documentElement.clientWidth+1 }; })()`);
    sweep.opened.push({ subject: sub, id: st.id, kind: st.kind, name: st.name, title: info.title, bodyLen: info.bodyLen, panelOpen: info.panelOpen, controls: info.controls, liveControls: info.liveControls });
    if (info.stationOpen !== st.id || !info.panelOpen || !info.title || info.bodyLen < 30) sweep.missing.push({ subject: sub, id: st.id, info });
    if (info.liveControls < 1) sweep.noControls.push({ subject: sub, id: st.id, kind: st.kind, title: info.title, controls: info.controls, liveControls: info.liveControls });
    if (wantShot) {
      const name = st.kind === 'bench' ? 'equip-chem-bench' : st.kind === 'hood' ? 'equip-chem-hood' : 'equip-bio-prep';
      await shot(name); sweep.shots.push(name);
    }
    await evaluate(`FullLabFP3D.closeStation(); true`); await sleep(90);
  }
}
report.stationSweep = sweep;
check('E01 三科 19 站逐站进入：全部门板可打开、标题与正文非空、0 失配',
  sweep.opened.length === 19 && sweep.missing.length === 0,
  JSON.stringify({ count: sweep.opened.length, missing: sweep.missing, titles: sweep.opened.map((x) => x.subject + '.' + x.id + '=' + x.title) }));
check('E01 19 站器材可操作：每站面板至少 1 个可交互控件（按钮/下拉/滑杆/画布），0 站空壳',
  sweep.opened.length === 19 && sweep.noControls.length === 0,
  JSON.stringify({ count: sweep.opened.length, noControls: sweep.noControls, byStation: sweep.opened.map((x) => x.subject + '.' + x.kind + ':' + x.liveControls) }));
check('新增器材站点实拍：化学中央实验台 / 通风柜 / 生物准备室 3 张',
  sweep.shots.length === 3 && fs.existsSync(path.join(OUT, 'equip-chem-bench.png')) && fs.existsSync(path.join(OUT, 'equip-chem-hood.png')) && fs.existsSync(path.join(OUT, 'equip-bio-prep.png')),
  JSON.stringify(sweep.shots));
report.closeups = closeups;
const wantCloseups = ['device-chem-bench-electro', 'device-chem-bench-plating', 'device-chem-bench-waterbath', 'device-chem-hood-ester', 'device-bio-prep-pcr', 'device-bio-prep-electro'];
check('新增器材近景实拍：原电池、电镀槽、恒温水浴锅、酯化/回流装置、PCR 仪、水平电泳槽 6 张',
  closeups.length === wantCloseups.length && wantCloseups.every((n) => fs.existsSync(path.join(OUT, n + '.png'))),
  JSON.stringify(closeups.map((c) => ({ name: c.name, target: c.state.target }))));

/* ---------- 3.5 跨学科切换：安全引导面板不悬空 ---------- */
await evaluate(`FullLab3DCurriculum.task.open(); true`); await sleep(500);
await evaluate(`(function(){ var b=document.querySelector('#f3dSwitch [data-sub="bio"]'); if (b) b.click(); return !!b; })()`); await sleep(700);
const crossTask = await evaluate(`(function(){ var t=FullLab3DCurriculum.task.state(), p=document.getElementById('f3dTaskPanel'), s=FullLabFP3D.state(); return { subject:s.subject, open:s.open, taskOpen:FullLab3DCurriculum.task.isOpen(), panelOn:!!(p&&p.classList.contains('on')), sub:p&&p.querySelector('#f3dTaskSub')?p.querySelector('#f3dTaskSub').textContent:'', subjectState:t?t.subject:null, total:t?t.total:0 }; })()`);
check('跨学科切换（化学→生物）时安全引导自动更新为生物区 4 步判定（不悬空/不残留化学状态）',
  crossTask.open === true && crossTask.subject === 'bio' && crossTask.taskOpen === true && crossTask.panelOn && /生物实验区/.test(crossTask.sub) && crossTask.subjectState === 'bio' && crossTask.total === 4,
  JSON.stringify(crossTask));
await evaluate(`FullLab3DCurriculum.task.close(); true`); await sleep(250);

/* ---------- 4. 收尾 ---------- */
await evaluate(`(function(){ if (FullLabFP3D.state().subject !== 'chem') FullLabFP3D.switch('chem'); return true; })()`); await sleep(500);
const finalState = await evaluate(`(function(){ var s=FullLabFP3D.state(); return { open:s.open, subject:s.subject, stationOpen:s.stationOpen, taskOpen:FullLab3DCurriculum.task.isOpen(), ppe:s.ppe, done:s.done, stations:s.stations, overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1 }; })()`);
report.states.final = finalState;
check('收尾回到化学区：3D 仍打开、无残留面板、本区 6 站（全馆 19 站已巡检）、无横向溢出',
  finalState.open === true && finalState.subject === 'chem' && finalState.stationOpen === null && finalState.taskOpen === false && finalState.stations === 6 && finalState.done.includes('safety') && !finalState.overflow,
  JSON.stringify(finalState));
report.errors = errors.slice(); report.jsErrorCount = errors.length;
check('全程零 JS 错误 / 零未捕获异常', errors.length === 0, JSON.stringify(errors));
report.fail = fail; report.pass = fail.length === 0;
fs.writeFileSync(path.join(OUT, 'scene-tasks-smoke.json'), JSON.stringify(report, null, 2));
console.log((report.pass ? 'PASS' : 'FAIL') + ' ' + (Object.keys(report.checks).length - fail.length) + '/' + Object.keys(report.checks).length + ' · jsError ' + errors.length + (fail.length ? '\nFAILED: ' + fail.join(' | ') : ''));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
process.exit(report.pass ? 0 : 1);
