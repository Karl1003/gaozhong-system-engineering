import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round40-halogen'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };

const previewHtml = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#dfe8ec;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style></head><body><canvas id="cv"></canvas>
<script src="/学业工作台/应用/zones/lab/3d/fulllab-3d-core.js"></script>
<script src="/学业工作台/应用/zones/lab/bench/bench-models.js"></script>
<script src="/学业工作台/应用/zones/lab/bench/models/test-tube.js"></script>
<script>
(function(){
  var C=window.FullLab3DCore, M=window.LabBenchModels, cv=document.getElementById('cv'), W=window.innerWidth, H=window.innerHeight, dpr=Math.min(window.devicePixelRatio||1,2);
  cv.width=W*dpr; cv.height=H*dpr; cv.style.width=W+'px'; cv.style.height=H+'px'; var ctx=cv.getContext('2d'); ctx.scale(dpr,dpr);
  var TABLE_Y=0.85, yaw=-Math.PI/2+0.34, pitch=-0.42, dist=1.38, tgt=[0,0.935,0], cp=Math.cos(pitch);
  var cam=C.makeCamera({x:tgt[0]-cp*Math.cos(yaw)*dist,y:tgt[1]-Math.sin(pitch)*dist,z:tgt[2]-cp*Math.sin(yaw)*dist,yaw:yaw,pitch:pitch,fov:38,w:W,h:H,near:0.05,far:40});
  var LIGHTS={ambient:0.54,dir:[{dir:C.norm([-0.38,0.84,0.46]),i:0.62},{dir:C.norm([0.6,0.42,0.5]),i:0.24}],point:[{pos:[0.08,1.58,0.55],i:0.5,k:0.85},{pos:[-0.85,1.45,0.35],i:0.3,k:1.1},{pos:[0.62,1.08,0.9],i:0.18,k:1.4}]};
  var FOG={color:[221,230,234],near:20,far:60};
  var items=[{mesh:C.box(1.12,0.05,0.62),pos:[0,TABLE_Y-0.025,0.01],color:[196,208,210],spec:0.2}];
  var labels=[], now=Date.now()/1000;
  var list=[
    {x:-0.225,z:-0.02,label:'① KBr + 氯水 · 水层橙黄',data:{level:0.42,liquidColor:[232,160,58]}},
    {x:-0.075,z:-0.02,label:'① 加 CCl₄ · 下层橙红',data:{level:0.42,liquidColor:[236,236,220],extract:true,extractColor:[194,68,32],extractAt:now-6,extractDur:1.8}},
    {x:0.075,z:-0.02,label:'② 加 CCl₄ · 下层紫红',data:{level:0.42,liquidColor:[234,232,216],extract:true,extractColor:[104,38,130],extractAt:now-6,extractDur:1.8}},
    {x:0.225,z:-0.02,label:'③ 加 CCl₄ · 下层紫红',data:{level:0.42,liquidColor:[234,232,216],extract:true,extractColor:[104,40,134],extractAt:now-6,extractDur:1.8}}
  ];
  var md=M.get('testTube');
  list.forEach(function(o){
    var parts=md.build(o.data,now,true)||[];
    parts.forEach(function(p){ var q={}; for(var k in p) q[k]=p[k]; q.pos=[o.x+p.pos[0],TABLE_Y+p.pos[1],o.z+p.pos[2]]; items.push(q); });
    labels.push({p:[o.x,TABLE_Y+0.165,o.z],text:o.label,size:13,color:'rgb(22,56,72)',bg:'rgba(250,252,252,0.86)',prio:1});
  });
  C.render(ctx,cam,{bg:'#dfe8ec',items:items,lights:LIGHTS,fog:FOG,labels:labels,cull:false});
  document.title='READY-'+items.length+'-'+labels.length;
})();
</script></body></html>`;
const previewPath = path.join(OUT, '_round40-halogen-preview.html');

const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (u.pathname === '/__preview.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(previewHtml); return;
    }
    const fp = path.join(ROOT, decodeURIComponent(u.pathname.replace(/^\/+/, '')));
    if (!fp.startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end(); return; }
    const body = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 12740 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-methyl40-' + Date.now());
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
const moveMouse = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x), y: Math.round(y), button: 'none', buttons: 0 }); await sleep(180); };
const openTask = async (id, station) => {
  await evaluate(`try { LabBenchWork.leave(); } catch(e){} try { FullLabFP3D.openStation('${station}'); } catch(e){} true`);
  await sleep(750); await clickGate();
  const ok = await waitFor(`!!document.querySelector('[data-task="${id}"]')`, 60);
  if (ok) { await evaluate(`document.querySelector('[data-task="${id}"]').click(); true`); await sleep(950); }
  return ok;
};
const act = async (uid, id, wait = 300) => { await moveMouse(1240, 730); const r = await evaluate(`(function(){LabBenchWork.select('${uid}');LabBenchWork.act('${uid}','${id}');var t=document.querySelector('#lbwToast');return {msg:t?t.textContent:'',cls:t?t.className:''};})()`); await sleep(wait); return r; };
const zoomIn = async () => { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 640, y: 410, deltaX: 0, deltaY: -650 }); await sleep(450); };
const tube = async (uid) => evaluate(`(function(){var d=LabBenchWork.objData('${uid}');return d?{level:d.level,liq:(d.liquidColor||[]).join(','),extract:!!d.extract,ex:(d.extractColor||[]).join(','),extractAt:d.extractAt==null?null:d.extractAt,swirlAt:d.swirlAt==null?null:d.swirlAt}:null;})()`);

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }

fs.writeFileSync(previewPath, previewHtml, 'utf8');
await send('Page.navigate', { url: BASE + '/__preview.html' });
const pvOk = await waitFor(`document.title.indexOf('READY-')===0`, 80);
check('试管 CCl₄ 萃取层预览渲染完成（水层橙黄、下层橙红、下层紫红×2）', pvOk, await evaluate(`document.title`));
await shot('round40-00-extract-preview', 350);

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`(function(){
  var inf=LabBenchCatalog.info('chem-halogen-displacement');
  var r=LabBenchRecipes.get('chem-halogen-displacement');
  return {ready:${ready},models:LabBenchModels.ids().length,recipes:LabBenchRecipes.ids().length,
    card:inf&&inf.card?{id:inf.card.id,rel:inf.relation,title:inf.card.title}:null,station:r?r.station:'',steps:r?r.steps.length:0,
    stats:LabBenchCatalog.stats()};
})()`);
report.states.boot = boot;
check('页面启动：71 模型 / 45 配方；HX-LAB-4.1 exact 且落在通风柜工位（7 步）', boot.ready && boot.models === 71 && boot.recipes === 45 && boot.card && boot.card.id === 'HX-LAB-4.1' && boot.card.rel === 'exact' && boot.station === 'hood' && boot.steps === 7, JSON.stringify(boot));

let opened = await openTask('chem-halogen-displacement', 'hood');
await sleep(500);
const init = await evaluate(`(function(){var s=LabBenchWork.state();return {task:s.task,station:s.station,steps:s.steps.map(function(x){return x.done;}),objs:s.objects.map(function(o){return o.uid;}),t1:LabBenchWork.objData('t1'),t2:LabBenchWork.objData('t2'),t3:LabBenchWork.objData('t3'),cl:LabBenchWork.objData('b_cl2'),br:LabBenchWork.objData('b_br2'),ccl:LabBenchWork.objData('b_ccl4')};})()`);
report.states.init = { opened, task: init.task, station: init.station, steps: init.steps, objs: init.objs, t1: init.t1.liquidColor, clLevel: init.cl.level, brLevel: init.br.level, cclLevel: init.ccl.level };
check('打开 HX-LAB-4.1 通风柜台面：7 个物件、7 步全未完成、三管初始无色 2 mL', opened && init.task === 'chem-halogen-displacement' && init.station === 'hood' && init.objs.length === 7 && init.steps.length === 7 && init.steps.every((d) => !d) && init.t1.liquidColor.join(',') === '216,232,236' && init.t2.liquidColor.join(',') === '216,232,236' && init.t3.liquidColor.join(',') === '216,232,236' && init.cl.level === 0.78 && init.br.level === 0.74 && init.ccl.level === 0.72, JSON.stringify(report.states.init));
await shot('round40-01-halogen-initial', 300);

await act('b_cl2', 'to-t1', 2300);
const s1 = await evaluate(`(function(){var s=LabBenchWork.state();return {t1:LabBenchWork.objData('t1'),cl:LabBenchWork.objData('b_cl2'),steps:s.steps.slice(0,2).map(function(x){return x.done;}),ph:s.geom.phenomena};})()`);
report.states.s1 = { liq: s1.t1.liquidColor, swirlAt: s1.t1.swirlAt, clLevel: s1.cl.level, dripAt: s1.cl.dripAt, dripCount: s1.cl.dripCount, steps: s1.steps, ph: s1.ph };
check('①号滴氯水：水层无色→橙黄 [232,160,58]，滴瓶液面下降且滴管滴落动画触发', s1.t1.liquidColor.join(',') === '232,160,58' && s1.t1.swirlAt != null && s1.cl.level < 0.78 && s1.cl.dripAt != null && s1.cl.dripCount === 2 && s1.steps[0] === true && s1.steps[1] === false && s1.ph.some((p) => /^t1:/.test(p) && /橙黄/.test(p)), JSON.stringify(report.states.s1));
await shot('round40-02-t1-chlorine-yellow');

await act('b_ccl4', 'to-t1', 2500);
const s2 = await evaluate(`(function(){var s=LabBenchWork.state();return {t1:LabBenchWork.objData('t1'),ccl:LabBenchWork.objData('b_ccl4'),steps:s.steps.slice(0,3).map(function(x){return x.done;}),ph:s.geom.phenomena,proj:LabBenchWork.project('t1')};})()`);
report.states.s2 = { t1: await tube('t1'), cclLevel: s2.ccl.level, steps: s2.steps, ph: s2.ph, proj: s2.proj ? { x: s2.proj.x, y: s2.proj.y } : null };
check('①号加 CCl₄：下层橙红 [194,68,32] 萃取层生成、水层变浅 [236,236,220]、步骤 2 完成', s2.t1.extract === true && s2.t1.extractColor.join(',') === '194,68,32' && s2.t1.liquidColor.join(',') === '236,236,220' && s2.t1.extractAt != null && s2.ccl.level < 0.72 && s2.steps[0] === true && s2.steps[1] === true && s2.steps[2] === false && s2.ph.some((p) => /^t1:/.test(p) && /橙红/.test(p) && /下层/.test(p)), JSON.stringify(report.states.s2));
await shot('round40-03-t1-ccl4-orange-red');
if (s2.proj && s2.proj.x > 0) { await moveMouse(s2.proj.x, s2.proj.y); await sleep(420); await shot('round40-03b-t1-hover-orange-red'); }

await act('b_cl2', 'to-t2', 2300);
const s3 = await tube('t2');
report.states.s3 = s3;
check('②号 KI 滴氯水：水层无色→棕黄 [190,128,48]', s3.liq === '190,128,48' && s3.extract === false, JSON.stringify(s3));
await shot('round40-04-t2-chlorine-brown');

await act('b_ccl4', 'to-t2', 2500);
const s4 = await evaluate(`(function(){var s=LabBenchWork.state();return {t2:LabBenchWork.objData('t2'),steps:s.steps.slice(0,5).map(function(x){return x.done;}),ph:s.geom.phenomena};})()`);
report.states.s4 = { t2: await tube('t2'), steps: s4.steps, ph: s4.ph };
check('②号加 CCl₄：下层紫红 [104,38,130]、水层变浅 [234,232,216]、步骤 4 完成', s4.t2.extract === true && s4.t2.extractColor.join(',') === '104,38,130' && s4.t2.liquidColor.join(',') === '234,232,216' && s4.steps[0] && s4.steps[1] && s4.steps[2] && s4.steps[3] && !s4.steps[4] && s4.ph.some((p) => /^t2:/.test(p) && /紫红/.test(p)), JSON.stringify(report.states.s4));
await shot('round40-05-t2-ccl4-purple');

await act('b_br2', 'to-t3', 2300);
const s5 = await evaluate(`(function(){var d=LabBenchWork.objData('t3'),b=LabBenchWork.objData('b_br2');return {t3:d,brLevel:b.level,brDrip:b.dripAt!=null,brCount:b.dripCount};})()`);
report.states.s5 = { liq: s5.t3.liquidColor, brLevel: s5.brLevel, brDrip: s5.brDrip, brCount: s5.brCount, extract: s5.t3.extract };
check('③号 KI 滴溴水：水层棕黄 [190,126,44]、溴水滴瓶液面下降', s5.t3.liquidColor.join(',') === '190,126,44' && !s5.t3.extract && s5.brLevel < 0.74 && s5.brDrip === true && s5.brCount === 2, JSON.stringify(report.states.s5));
await shot('round40-06-t3-bromine-brown');

await act('b_ccl4', 'to-t3', 2500);
const s6 = await evaluate(`(function(){var s=LabBenchWork.state();return {t3:LabBenchWork.objData('t3'),steps:s.steps,recorded:s.recorded,result:s.result,ph:s.geom.phenomena};})()`);
report.states.s6 = { t3: await tube('t3'), steps: s6.steps.map((x) => x.done), recorded: s6.recorded, ph: s6.ph, result: s6.result ? { ok: s6.result.ok, title: s6.result.title, lines: s6.result.lines ? s6.result.lines.length : 0, sum: s6.result.sum } : null };
check('③号加 CCl₄：下层紫红 [104,40,134]；前 6 步完成、第 7 步待记录；结果卡 5 行含氧化性顺序与两层颜色', s6.t3.extract === true && s6.t3.extractColor.join(',') === '104,40,134' && s6.t3.liquidColor.join(',') === '234,232,216' && s6.steps.slice(0, 6).every((x) => x.done) && !s6.steps[6].done && s6.recorded === false && s6.result && s6.result.ok === true && s6.result.lines.length === 5 && /Cl₂＞Br₂＞I₂/.test(s6.result.sum) && /下层橙红/.test(s6.result.sum) && /下层紫红/.test(s6.result.sum) && /有机废液桶/.test(s6.result.sum) && s6.ph.some((p) => /^rack:/.test(p) && /Cl₂/.test(p)), JSON.stringify(report.states.s6));
await shot('round40-07-t3-ccl4-all');
await evaluate(`LabBenchWork.select('rack'); true`); await moveMouse(1240, 730); await sleep(3200); await zoomIn(); await shot('round40-07b-t3-ccl4-zoom');

await evaluate(`LabBenchWork.record(); true`);
await sleep(750);
const nb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{};var s=LabBenchWork.state();return {count:l.length,title:p.title,lines:p.lines?p.lines.length:0,catalog:p.catalog?{id:p.catalog.id,relation:p.catalog.relation}:null,conclusion:p.conclusion?p.conclusion.title:'',recorded:s.recorded,lastStep:s.steps[6].done};})()`);
report.states.notebook = nb;
check('记录本：写入卤素置换结论、关联 HX-LAB-4.1 exact、第 7 步与 recorded 置真', nb.count >= 1 && nb.recorded === true && nb.lastStep === true && /卤素单质间的置换反应/.test(nb.title) && nb.catalog && nb.catalog.id === 'HX-LAB-4.1' && nb.catalog.relation === 'exact' && /置换反应/.test(nb.conclusion), JSON.stringify(nb));
await shot('round40-08-notebook');
const nbScroll = await evaluate(`(function(){var p=document.querySelector('.lbw-nb-paper');if(!p)return -1;p.scrollTop=p.scrollHeight;return p.scrollTop;})()`);
await sleep(350);
await shot('round40-08b-notebook-bottom');
report.states.notebook.scrollTop = nbScroll;

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/实验目录.html' });
const catOk = await waitFor(`!!document.querySelector('.lab-card[data-id="HX-LAB-4.1"]')`, 100);
if (catOk) { await evaluate(`document.querySelector('.lab-card[data-id="HX-LAB-4.1"]').click(); true`); await sleep(500); }
const catText = await evaluate(`(function(){var d=document.querySelector('#catDialog');return d?d.innerText:'';})()`);
check('学生端实验目录弹窗：HX-LAB-4.1 渲染安全提示（通风柜 / 有机废液桶 / 含氯·含氰废液桶 / 护目镜）', catOk && /安全提示/.test(catText) && /通风柜/.test(catText) && /有机废液桶/.test(catText) && /含氯·含氰废液桶/.test(catText) && /护目镜/.test(catText), catText.slice(0, 220));
await shot('round40-09-catalog-hx41-safety');

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round40-smoke.json'), JSON.stringify(report, null, 2));
try { fs.unlinkSync(previewPath); } catch {}
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
