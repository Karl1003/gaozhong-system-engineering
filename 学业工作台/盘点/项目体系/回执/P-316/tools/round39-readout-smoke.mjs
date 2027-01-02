import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round39-readout'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };

const previewHtml = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#dfe8ec;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style></head><body><canvas id="cv"></canvas>
<script src="/学业工作台/应用/zones/lab/3d/fulllab-3d-core.js"></script>
<script src="/学业工作台/应用/zones/lab/bench/bench-models.js"></script>
<script src="/学业工作台/应用/zones/lab/bench/bench-readout.js"></script>
<script src="/学业工作台/应用/zones/lab/bench/models/graduated-cylinder.js"></script>
<script src="/学业工作台/应用/zones/lab/bench/models/stopwatch.js"></script>
<script src="/学业工作台/应用/zones/lab/bench/models/galvanometer.js"></script>
<script src="/学业工作台/应用/zones/lab/bench/models/meter-box.js"></script>
<script>
(function(){
  var C=window.FullLab3DCore, M=window.LabBenchModels, cv=document.getElementById('cv'), W=window.innerWidth, H=window.innerHeight, dpr=Math.min(window.devicePixelRatio||1,2);
  cv.width=W*dpr; cv.height=H*dpr; cv.style.width=W+'px'; cv.style.height=H+'px'; var ctx=cv.getContext('2d'); ctx.scale(dpr,dpr);
  var TABLE_Y=0.85, yaw=-Math.PI/2+0.36, pitch=-0.52, dist=1.5, tgt=[0,0.93,0], cp=Math.cos(pitch);
  var cam=C.makeCamera({x:tgt[0]-cp*Math.cos(yaw)*dist,y:tgt[1]-Math.sin(pitch)*dist,z:tgt[2]-cp*Math.sin(yaw)*dist,yaw:yaw,pitch:pitch,fov:38,w:W,h:H,near:0.05,far:40});
  var LIGHTS={ambient:0.54,dir:[{dir:C.norm([-0.38,0.84,0.46]),i:0.62},{dir:C.norm([0.6,0.42,0.5]),i:0.24}],point:[{pos:[0.08,1.58,0.55],i:0.5,k:0.85},{pos:[-0.85,1.45,0.35],i:0.3,k:1.1},{pos:[0.62,1.08,0.9],i:0.18,k:1.4}]};
  var FOG={color:[221,230,234],near:20,far:60};
  var items=[{mesh:C.box(1.9,0.05,0.95),pos:[0,TABLE_Y-0.025,0.02],color:[196,208,210],spec:0.2}];
  var labels=[], now=Date.now()/1000;
  var list=[
    {x:-0.30,z:-0.04,model:'graduatedCylinder',data:{capacityMl:100,volumeMl:60,liquidColor:[64,142,186]}},
    {x:-0.10,z:0.05,model:'graduatedCylinder',data:{capacityMl:100,volumeMl:20,liquidColor:[64,142,186],parallax:'down'}},
    {x:0.055,z:-0.03,model:'graduatedCylinder',data:{capacityMl:10,volumeMl:7.5,liquidColor:[64,142,186]}},
    {x:-0.44,z:0.16,model:'stopwatch',data:{seconds:8,running:false}},
    {x:0.24,z:0.12,model:'galvanometer',data:{needle:36}},
    {x:0.40,z:0.04,model:'meterBox',data:{kind:'A',angle:32}}
  ];
  list.forEach(function(o){
    var md=M.get(o.model), data=o.data, t=now, parts=md.build(data,t,true)||[];
    parts.forEach(function(p){ var q={}; for(var k in p) q[k]=p[k]; q.pos=[o.x+p.pos[0],TABLE_Y+p.pos[1],o.z+p.pos[2]]; items.push(q); });
    if(md.screen){ var ls=md.screen(data,t)||[]; ls.forEach(function(lb){ if(!lb||!lb.text) return; var c=lb.color||[20,70,90]; labels.push({p:[o.x+lb.pos[0],TABLE_Y+lb.pos[1],o.z+lb.pos[2]],text:String(lb.text),size:Math.max(10,Math.round((lb.size||0.012)*1050)),color:'rgb('+c[0]+','+c[1]+','+c[2]+')',bg:'rgba(250,252,252,0.0)',prio:lb.size||0.01}); }); }
  });
  C.render(ctx,cam,{bg:'#dfe8ec',items:items,lights:LIGHTS,fog:FOG,labels:labels,cull:false});
  document.title='READY-'+items.length+'-'+labels.length;
})();
</script></body></html>`;
const previewPath = path.join(OUT, '_round39-cylinder-preview.html');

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
const PORT = 12640 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem39-' + Date.now());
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
const moveMouse = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x), y: Math.round(y), button: 'none', buttons: 0 }); await sleep(120); };
const openTask = async (id, station) => {
  await evaluate(`try { LabBenchWork.leave(); } catch(e){} try { FullLabFP3D.openStation('${station}'); } catch(e){} true`);
  await sleep(750); await clickGate();
  const ok = await waitFor(`!!document.querySelector('[data-task="${id}"]')`, 60);
  if (ok) { await evaluate(`document.querySelector('[data-task="${id}"]').click(); true`); await sleep(950); }
  return ok;
};
const act = async (uid, id, wait = 240) => { await moveMouse(1240, 730); const r = await evaluate(`(function(){LabBenchWork.select('${uid}');LabBenchWork.act('${uid}','${id}');var t=document.querySelector('#lbwToast');return {msg:t?t.textContent:'',cls:t?t.className:''};})()`); await sleep(wait); return r; };
const screenOf = async (modelId, uid) => evaluate(`(function(){var md=LabBenchModels.get('${modelId}');var d=LabBenchWork.objData('${uid}');var ls=md.screen(d,Date.now()/1000+20)||[];return ls.slice(0,3).map(function(x){return x.text;});})()`);
const zoomIn = async () => { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 640, y: 410, deltaX: 0, deltaY: -650 }); await sleep(450); };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }

fs.writeFileSync(previewPath, previewHtml, 'utf8');
await send('Page.navigate', { url: BASE + '/__preview.html' });
const pvOk = await waitFor(`document.title.indexOf('READY-')===0`, 80);
check('量筒与仪表预览页渲染完成（100 mL 60/20 mL、10 mL 7.5 mL、秒表、电流计、电流表）', pvOk, await evaluate(`document.title`));
await shot('round39-00-cylinder-devices-preview', 400);

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`(function(){
  var RD=window.LabBenchReadout, gm=LabBenchModels.get('graduatedCylinder'), gc=gm.screen({capacityMl:100,volumeMl:20},30)||[];
  return {ready:${ready},models:LabBenchModels.ids().length,recipes:LabBenchRecipes.ids().length,rd:RD&&RD.VERSION,hasGm:!!gm,
    g100:gc.slice(0,3).map(function(x){return x.text;}), g100ticks:gc.filter(function(x){return x.text==='100'||x.text==='20';}).length,
    gDown:(gm.screen({capacityMl:100,volumeMl:20,parallax:'down'},30)||[])[0].text,
    g10:(gm.screen({capacityMl:10,volumeMl:5},30)||[])[0].text,
    sw:(LabBenchModels.get('stopwatch').screen({seconds:8},30)||[]).map(function(x){return x.text;}),
    ga:(LabBenchModels.get('galvanometer').screen({needle:36},30)||[]).map(function(x){return x.text;}),
    mb:(LabBenchModels.get('meterBox').screen({kind:'A',angle:32},30)||[]).map(function(x){return x.text;})};
})()`);
report.states.boot = boot;
check('页面启动：71 模型 / 44 配方，LabBenchReadout 1.0.0 已加载', boot.ready && boot.models === 71 && boot.recipes === 44 && boot.rd === '1.0.0' && boot.hasGm, JSON.stringify({ models: boot.models, recipes: boot.recipes, rd: boot.rd }));
check('量筒屏显：100 mL 20.0 mL / 平视；俯视 20.8 mL；10 mL 5.0 mL；刻度 20/100 存在', boot.g100.join('|') === '20.0 mL|100 mL 量筒 · 分度 1 mL|平视读数' && boot.gDown === '20.8 mL' && boot.g10 === '5.0 mL' && boot.g100ticks === 2, JSON.stringify({ l: boot.g100, down: boot.gDown, ten: boot.g10, ticks: boot.g100ticks }));
check('三表屏显：秒表 00:08.0 / 已停表，电流计 右偏 36°，电流表 0.32 A / 正接', boot.sw.join('|') === '00:08.0|秒表 · 分度 0.1 s|已停表' && boot.ga.join('|') === '右偏 36°|灵敏电流计 · 零位居中' && boot.mb.join('|') === '0.32 A|量程 0.6 A · 分度 0.02 A|正接', JSON.stringify({ sw: boot.sw, ga: boot.ga, mb: boot.mb }));

let opened = await openTask('chem-bench-rate', 'bench');
await act('bath', 'put', 500);
await act('acid', 'drop', 1300);
const rateSw = await screenOf('stopwatch', 'watch');
report.states.rate = { opened, screen: rateSw, seconds: await evaluate(`LabBenchWork.objData('watch').seconds`) };
check('速率实验台：秒表屏显随加酸更新为 00:08.0 / 已停表', opened && rateSw.join('|') === '00:08.0|秒表 · 分度 0.1 s|已停表', JSON.stringify(report.states.rate));
await shot('round39-01-rate-stopwatch');
await evaluate(`LabBenchWork.select('watch'); true`); await moveMouse(1240, 730);
await sleep(3300); await zoomIn(); await shot('round39-01b-rate-stopwatch-zoom');

opened = await openTask('chem-bench-electro', 'bench');
await act('b_h2so4', 'pour', 400);
await act('el_zn', 'insert', 300);
await act('el_cu', 'insert', 300);
await act('galvo', 'connect', 1700);
const gaScr = await screenOf('galvanometer', 'galvo');
report.states.electro = { opened, screen: gaScr, needle: await evaluate(`LabBenchWork.objData('galvo').needle`) };
check('原电池实验台：灵敏电流计屏显 右偏 36° / 零位居中', opened && gaScr.join('|') === '右偏 36°|灵敏电流计 · 零位居中', JSON.stringify(report.states.electro));
await shot('round39-02-electro-galvo');
await sleep(3300); await zoomIn(); await shot('round39-02b-electro-galvo-zoom');

opened = await openTask('chem-bench-electrolysis', 'bench');
await act('b_cucl2', 'pour', 350);
await act('el_pos', 'insert', 300);
await act('el_neg', 'insert', 300);
await act('power', 'toggle', 1500);
const amOn = await screenOf('meterBox', 'ammeter');
report.states.electrolysis = { opened, on: amOn, angle: await evaluate(`LabBenchWork.objData('ammeter').angle`) };
check('电解实验台通电：电流表 0.32 A / 量程 0.6 A · 分度 0.02 A / 正接', opened && amOn.join('|') === '0.32 A|量程 0.6 A · 分度 0.02 A|正接', JSON.stringify(report.states.electrolysis));
await shot('round39-03-electrolysis-ammeter');
await evaluate(`LabBenchWork.select('ammeter'); true`); await moveMouse(1240, 730);
await sleep(3300); await zoomIn(); await shot('round39-03b-electrolysis-ammeter-zoom');
await act('power', 'toggle', 1400);
const amOff = await screenOf('meterBox', 'ammeter');
report.states.electrolysis.off = amOff;
check('电解实验台断电：电流表回 0.00 A / 正接 / 0.6 A 量程', amOff.join('|') === '0.00 A|量程 0.6 A · 分度 0.02 A|正接', JSON.stringify(amOff));
await shot('round39-04-electrolysis-ammeter-off');

opened = await openTask('chem-bench-electro-pairs', 'bench');
await act('b_h2so4', 'pour', 600);
await act('el_zn', 'insert', 300);
await act('el_cu', 'insert', 300);
await act('galvo', 'connect', 1900);
const pairs1 = await evaluate(`(function(){var g=LabBenchWork.objData('galvo');return {needle:g.needle,zn:LabBenchWork.objData('el_zn'),cu:LabBenchWork.objData('el_cu')};})()`);
await shot('round39-05-pairs-zn-cu');
const pairsN4 = await act('el_fe', 'insert', 300);
const pairsN4in = await evaluate(`LabBenchWork.objData('el_fe').in`);
report.states.pairs = { opened, first: { needle: pairs1.needle, znDissolve: pairs1.zn.anodeDissolve, cuBubbles: pairs1.cu.bubbles }, n4: pairsN4.msg, n4In: pairsN4in };
check('电极组合台第 1 组 Zn–Cu：指针 36°、Zn 溶解、Cu 表面气泡；连接中插第三根被拦截', opened && pairs1.needle === 36 && pairs1.zn.anodeDissolve === true && pairs1.cu.bubbles === true && /先记录本组/.test(pairsN4.msg) && pairsN4in === false, JSON.stringify(report.states.pairs));
await act('galvo', 'record', 500);
await act('el_cu', 'takeOut', 400);
await act('el_c', 'insert', 300);
await act('galvo', 'connect', 1900);
const pairs2 = await evaluate(`(function(){var g=LabBenchWork.objData('galvo'),c=LabBenchWork.objData('el_c');return {needle:g.needle,cBubbles:c.bubbles,in:c.in};})()`);
await act('galvo', 'record', 500);
await shot('round39-06-pairs-zn-c');
await act('el_zn', 'takeOut', 350); await act('el_c', 'takeOut', 350);
await act('el_cu', 'insert', 300); await act('el_c', 'insert', 300);
await act('galvo', 'connect', 1900);
const pairs3 = await evaluate(`(function(){var g=LabBenchWork.objData('galvo');return {needle:g.needle,noBubbles:!LabBenchWork.objData('el_cu').bubbles&&!LabBenchWork.objData('el_c').bubbles};})()`);
await act('galvo', 'record', 500);
await shot('round39-07-pairs-cu-c-zero');
await act('el_cu', 'takeOut', 350); await act('el_c', 'takeOut', 350);
await act('el_fe', 'insert', 300); await act('el_cu', 'insert', 300);
await act('galvo', 'connect', 1900);
const pairs4 = await evaluate(`(function(){var g=LabBenchWork.objData('galvo');return {needle:g.needle,feDissolve:LabBenchWork.objData('el_fe').anodeDissolve,cuBubbles:LabBenchWork.objData('el_cu').bubbles};})()`);
await act('galvo', 'record', 500);
await shot('round39-08-pairs-fe-cu');
const pairsRes = await evaluate(`(function(){var s=LabBenchWork.state();return s.result?{ok:s.result.ok,title:s.result.title,sum:s.result.sum,lines:s.result.lines.length}:null;})()`);
await evaluate(`LabBenchWork.record(); true`);
await sleep(650);
const pairsNb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{};return {count:l.length,title:p.title,catalog:p.catalog?{id:p.catalog.id,relation:p.catalog.relation}:null,conclusion:p.conclusion?p.conclusion.title:''};})()`);
report.states.pairsSequence = { second: pairs2, third: pairs3, fourth: pairs4, result: pairsRes, notebook: pairsNb };
check('电极组合四组：Zn–Cu 36° → Zn–C 32°（石墨气泡）→ Cu–C 0° 不偏转 → Fe–Cu 20°（Fe 溶解）', pairs2.needle === 32 && pairs2.cBubbles === true && pairs2.in === true && pairs3.needle === 0 && pairs3.noBubbles === true && pairs4.needle === 20 && pairs4.feDissolve === true && pairs4.cuBubbles === true, JSON.stringify({ second: pairs2, third: pairs3, fourth: pairs4 }));
check('电极组合结果卡：4 组结论与电子流向写入记录本（HX-LAB-6 exact）', pairsRes && pairsRes.ok === true && pairsRes.lines === 5 && /Cu–C 不偏转/.test(pairsRes.sum) && /电子由负极/.test(pairsRes.sum) && pairsNb.catalog && pairsNb.catalog.id === 'HX-LAB-6' && pairsNb.catalog.relation === 'exact' && /HX-LAB-6/.test(pairsNb.conclusion), JSON.stringify({ result: pairsRes, notebook: pairsNb }));
await shot('round39-09-pairs-notebook');

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/实验目录.html' });
const catOk = await waitFor(`!!document.querySelector('.lab-card[data-id="HX-LAB-15"]')`, 100);
if (catOk) { await evaluate(`document.querySelector('.lab-card[data-id="HX-LAB-15"]').click(); true`); await sleep(500); }
const catText = await evaluate(`(function(){var d=document.querySelector('#catDialog');return d?d.innerText:'';})()`);
check('学生端实验目录弹窗：HX-LAB-15 渲染安全提示（重金属废液 / Cl₂ / 断开电源）', catOk && /安全提示/.test(catText) && /重金属废液/.test(catText) && /Cl₂/.test(catText) && /断开电源/.test(catText), catText.slice(0, 160));
await shot('round39-10-catalog-hx15-safety');
await evaluate(`(function(){var b=document.querySelector('#catClose');if(b)b.click();return true;})()`);
await sleep(250);
await evaluate(`document.querySelector('.lab-card[data-id="HX-LAB-1.3"]').click(); true`);
await sleep(450);
const catText2 = await evaluate(`(function(){var d=document.querySelector('#catDialog');return d?d.innerText:'';})()`);
check('学生端实验目录弹窗：HX-LAB-1.3 新补安全提示渲染（钡盐有毒 / 单独收集）', /安全提示/.test(catText2) && /钡盐/.test(catText2) && /单独收集/.test(catText2), catText2.slice(0, 160));
await shot('round39-11-catalog-hx13-safety');

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/化学演示.html' });
const demoOk = await waitFor(`!!(window.LabCoachData && document.querySelector('.subtab[data-chem="prep"]'))`, 120);
if (demoOk) { await evaluate(`document.querySelector('.subtab[data-chem="prep"]').click(); true`); await sleep(700); }
await evaluate(`(function(){var b=document.querySelector('#coachExam');if(b)b.click();return true;})()`);
await sleep(500);
await evaluate(`(function(){var b=document.querySelector('#examTabs .exam-tab[data-et="essence"]');if(b)b.click();return true;})()`);
await sleep(450);
const coachText = await evaluate(`(function(){var b=document.querySelector('#examBody');return b?b.innerText:'';})()`);
const coachDebug = await evaluate(`(function(){var on=document.querySelector('.subtab[data-chem].on');var ck=on?('chem:'+on.dataset.chem):'';var def=(window.LabCoachData&&LabCoachData.LABS||{})[ck]||{};var lab=def.catalog&&window.LAB_CATALOG?LAB_CATALOG.labs.filter(function(x){return x.id===def.catalog;})[0]:null;return {on:ck,cat:def.catalog||'',safety:lab?String(lab.safety||'').slice(0,50):'',tabs:Array.prototype.map.call(document.querySelectorAll('#examTabs .exam-tab'),function(b){return b.dataset.et+(b.classList.contains('on')?'*':'');}),title:(document.querySelector('#examTitle')||{}).textContent||''};})()`);
report.states.coach = { debug: coachDebug, text: coachText.slice(0, 600) };
check('演示页教练抽屉：HX-LAB-2.10 安全提示正常渲染', demoOk && /安全提示/.test(coachText) && /容量瓶/.test(coachText) && /易碎/.test(coachText), JSON.stringify({ debug: coachDebug, text: coachText.slice(-180) }));
await shot('round39-12-coach-safety');

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round39-smoke.json'), JSON.stringify(report, null, 2));
try { fs.unlinkSync(previewPath); } catch {}
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
