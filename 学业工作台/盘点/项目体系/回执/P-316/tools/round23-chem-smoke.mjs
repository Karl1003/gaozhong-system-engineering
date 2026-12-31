/* round23-chem-smoke.mjs — P-316 第二十三轮真实 Edge 冒烟：悬浮标签+透明底、过滤装置与蒸发皿、粗盐提纯 9 步完整流程与记录本实拍 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round23-chem'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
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
const PORT = 11600 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-chem23-' + Date.now());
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
  if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console: ' + m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('log: ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shot = async (name, waitMs) => { if (waitMs) await sleep(waitMs); const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 100) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };
const clickGate = async () => { if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(900); } };
const moveMouse = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x), y: Math.round(y), button: 'none', buttons: 0 }); await sleep(180); };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, perf: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }
await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);

const boot = await evaluate(`({ready:${ready}, env: window.LabBenchEnv && LabBenchEnv.version, models: window.LabBenchModels && LabBenchModels.ids().length, recipes: window.LabBenchRecipes && LabBenchRecipes.ids().length, salt: !!(window.LabBenchRecipes && LabBenchRecipes.get('chem-bench-salt')), steps: (window.LabBenchRecipes && LabBenchRecipes.get('chem-bench-salt') || {}).steps ? LabBenchRecipes.get('chem-bench-salt').steps.length : 0, funnel: !!(window.LabBenchModels && LabBenchModels.get('funnel')), evap: !!(window.LabBenchModels && LabBenchModels.get('evaporatingDish'))})`);
report.states.boot = boot;
check('54 个物件模型 + 31 个配方随页加载；新增 funnel 过滤装置、evaporatingDish 蒸发皿与 9 步粗盐提纯配方', boot.ready && boot.env === '1.1.0' && boot.models === 54 && boot.recipes === 31 && boot.salt && boot.steps === 9 && boot.funnel && boot.evap, JSON.stringify(boot));

const perf = await evaluate(`FullLabFP3D.teleport(7.5, 6.08, -Math.PI/2, -0.44); FullLabFP3D.bench(36)`);
report.perf.bench = perf;

await evaluate(`FullLabFP3D.openStation('bench'); true`); await sleep(950);
await clickGate();
await evaluate(`document.querySelector('[data-task="chem-bench-salt"]').click(); true`); await sleep(700);
await sleep(1600);
const labels0 = await evaluate(`(function(){ var all=[].slice.call(document.querySelectorAll('.lbw-tag')); var vis=all.filter(function(x){return getComputedStyle(x).display!=='none';}); return {total:all.length, visible:vis.length, texts:vis.map(function(x){return x.textContent;}), state:LabBenchWork.state().objects.map(function(o){return o.uid;})}; })()`);
report.states.labelsDefault = labels0;
check('粗盐提纯实验 9 个物件就位；默认无选中时所有物件注释标签全部隐藏', labels0.total >= 9 && labels0.visible === 0 && ['sample','beaker','wash','rod','funnel','beaker2','tripod','evap','lamp'].every(u => labels0.state.includes(u)), JSON.stringify(labels0).slice(0, 360));
await shot('round23-01-salt-start');

const bc = await evaluate(`LabBenchWork.center('beaker')`);
await moveMouse(bc.x, bc.y);
const hover1 = await evaluate(`(function(){ var all=[].slice.call(document.querySelectorAll('.lbw-tag')); var vis=all.filter(function(x){return getComputedStyle(x).display!=='none';}); var el=document.querySelector('.lbw-tag[data-tag="beaker"]'); var cs=el?getComputedStyle(el):null; return {visible:vis.map(function(x){return x.getAttribute('data-tag')+':'+x.textContent;}), bg:cs&&cs.backgroundColor, border:cs&&cs.borderTopColor, shadow:cs&&cs.boxShadow}; })()`);
report.states.hoverBeaker = hover1;
check('鼠标悬浮烧杯：仅烧杯注释显示，底色透明（alpha=0）、无投影边框透明', hover1.visible.length === 1 && hover1.visible[0].startsWith('beaker:烧杯') && /rgba\(0, 0, 0, 0\)/.test(hover1.bg) && hover1.shadow === 'none', JSON.stringify(hover1));
await shot('round23-02-hover-beaker');

await moveMouse(1240, 730);
const hoverOut = await evaluate(`(function(){ return [].slice.call(document.querySelectorAll('.lbw-tag')).filter(function(x){return getComputedStyle(x).display!=='none';}).length; })()`);
check('光标移出实验台物件后，注释标签立即全部隐藏（不占用全局视野）', hoverOut === 0, 'visible=' + hoverOut);
await shot('round23-03-hover-out');

const act = async (uid, id, wait = 300) => { await moveMouse(1240, 730); const r = await evaluate(`(function(){ LabBenchWork.act('${uid}','${id}'); var s=LabBenchWork.state(); return {msg:document.querySelector('#lbwToast').textContent, ops:s.ops, steps:s.steps.map(function(x){return x.done;})}; })()`); await sleep(wait); return r; };

let r = await act('sample', 'add');
const d1 = await evaluate(`(function(){var d=LabBenchWork.objData('beaker'); return {level:d.level, precip:d.precip};})()`);
check('步骤①：粗盐样品加入烧杯，杯底出现白色粗盐与黄褐色泥沙固体', d1.level === 0 && Array.isArray(d1.precip) && d1.precip.join() === '196,186,164' && r.steps[0] === true, JSON.stringify({ d1, msg: r.msg }));

r = await act('beaker', 'filter');
check('负向校验：未溶解前直接拖去过滤不生效，并提示先加蒸馏水、搅拌溶解', (await evaluate(`LabBenchWork.state().steps[3].done`)) === false && /加蒸馏水|溶解/.test(r.msg || ''), r.msg);

r = await act('wash', 'pour');
const d2 = await evaluate(`(function(){var d=LabBenchWork.objData('beaker'); return {level:d.level, liquidColor:d.liquidColor};})()`);
check('步骤②：洗瓶加蒸馏水，烧杯液面上升至 0.52 并略显浑浊', Math.abs(d2.level - 0.52) < 1e-6 && r.steps[1] === true, JSON.stringify(d2));

r = await act('rod', 'stir', 420);
const d3 = await evaluate(`(function(){var d=LabBenchWork.objData('beaker'), rod=LabBenchWork.objData('rod'); return {level:d.level, precip:d.precip, liquidColor:d.liquidColor, tip:rod.tipColor};})()`);
check('步骤③：玻璃棒搅拌后粗盐溶解，杯底只留不溶性泥沙 [154,132,102]，玻璃棒蘸液', d3.precip.join() === '154,132,102' && Array.isArray(d3.tip) && r.steps[2] === true, JSON.stringify({ d3, msg: r.msg }));
await shot('round23-04-salt-dissolved');

r = await act('beaker', 'filter', 520);
const d4 = await evaluate(`(function(){var f=LabBenchWork.objData('funnel'), b2=LabBenchWork.objData('beaker2'), b=LabBenchWork.objData('beaker'); return {residue:f.residue, wet:f.wet, b2level:b2.level, b2color:b2.liquidColor, bLevel:b.level, msgs:[].slice.call(document.querySelectorAll('.lbw-phen-chip')).map(function(x){return x.textContent;})}; })()`);
check('步骤④：沿玻璃棒过滤——滤纸上有泥沙、湿润，下方烧杯收到 0.42 澄清滤液，粗盐烧杯倒空', d4.residue === true && d4.wet === true && Math.abs(d4.b2level - 0.42) < 1e-6 && d4.bLevel <= 0.03 && d4.msgs.some(x => /泥沙/.test(x)) && d4.msgs.some(x => /滤液澄清/.test(x)), JSON.stringify(d4).slice(0, 420));
await shot('round23-05-salt-filtered');

const fc = await evaluate(`LabBenchWork.center('funnel')`);
await moveMouse(fc.x, fc.y - 38);
await sleep(260);
const hoverF = await evaluate(`(function(){ var vis=[].slice.call(document.querySelectorAll('.lbw-tag')).filter(function(x){return getComputedStyle(x).display!=='none';}); return vis.map(function(x){return x.getAttribute('data-tag')+':'+x.textContent;}); })()`);
await shot('round23-06-hover-funnel');
report.states.hoverFunnel = hoverF;

r = await act('beaker2', 'pour', 420);
const d5 = await evaluate(`(function(){var e=LabBenchWork.objData('evap'), b2=LabBenchWork.objData('beaker2'); return {solution:e.solution, b2level:b2.level};})()`);
check('步骤⑤：澄清滤液倒入蒸发皿，滤液烧杯倒空', d5.solution === true && d5.b2level === 0 && r.steps[4] === true, JSON.stringify(d5));

r = await act('evap', 'place', 520);
const d6 = await evaluate(`(function(){var e=LabBenchWork.objData('evap'), s=LabBenchWork.state().objects; var ev=s.filter(function(o){return o.uid==='evap';})[0], tr=s.filter(function(o){return o.uid==='tripod';})[0]; return {lift:e.lift, onTripod:e.onTripod, ex:ev.x, ez:ev.z, tx:tr.x, tz:tr.z, fixed:ev.fixed};})()`);
check('步骤⑥：蒸发皿平稳放到三脚架石棉网上（抬升 0.18、与三脚架同心固定）', d6.lift === 0.18 && d6.onTripod === true && d6.ex === d6.tx && d6.ez === d6.tz && d6.fixed === true && r.steps[5] === true, JSON.stringify(d6));
await shot('round23-07-evap-on-tripod');

r = await act('lamp', 'heat', 500);
const d7 = await evaluate(`(function(){var e=LabBenchWork.objData('evap'), l=LabBenchWork.objData('lamp'), s=LabBenchWork.state().objects; var ev=s.filter(function(o){return o.uid==='lamp';})[0], tr=s.filter(function(o){return o.uid==='tripod';})[0]; function pr(u){var p=LabBenchWork.project(u); return p?[Math.round(p.x),Math.round(p.y)]:null;} return {steam:e.steam, heating:e.heating, lit:l.lit, lx:ev.x, lz:ev.z, tx:tr.x, tz:tr.z, proj:{lamp:pr('lamp'), tripod:pr('tripod'), evap:pr('evap')}, msgs:[].slice.call(document.querySelectorAll('.lbw-phen-chip')).map(function(x){return x.textContent;})}; })()`);
report.states.heating = d7;
check('步骤⑦：酒精灯移至三脚架正下方点燃，外焰加热蒸发皿，出现“大量水蒸气逸出”现象', d7.steam === true && d7.heating === true && d7.lit === true && d7.lx === d7.tx && d7.lz === d7.tz && d7.msgs.some(x => /水蒸气/.test(x)) && r.steps[6] === true, JSON.stringify(d7));
await shot('round23-08-evap-heating', 700);

r = await act('evap', 'stop', 520);
const d8 = await evaluate(`(function(){var e=LabBenchWork.objData('evap'), l=LabBenchWork.objData('lamp'); return {stopped:LabBenchWork.state().steps[7].done, solid:e.solid, solution:e.solution, steam:e.steam, lit:l.lit, msgs:[].slice.call(document.querySelectorAll('.lbw-phen-chip')).map(function(x){return x.textContent;}), res:(document.querySelector('#lbwResult')||document.body).innerText}; })()`);
check('步骤⑧：出现较多固体时停止加热——酒精灯熄灭、蒸汽消失、蒸发皿析出白色精盐，结论含“一贴二低三靠”', d8.stopped === true && d8.solid === true && d8.solution === false && d8.steam === false && d8.lit === false && d8.msgs.some(x => /精盐/.test(x)) && /一贴/.test(d8.res) && /二低/.test(d8.res) && /三靠/.test(d8.res) && /余热/.test(d8.res), JSON.stringify({ stopped: d8.stopped, solid: d8.solid, lit: d8.lit, msgs: d8.msgs }).slice(0, 380));
await shot('round23-09-salt-crystals');

await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(760);
const nb = await evaluate(`(function(){ var s=LabBenchWork.state(); return {recorded:s.recorded, steps:s.steps.map(x=>x.done), count:LabBenchNotebook.count(), open:s.notebook.open, title:(document.querySelector('.lbw-nbp-title')||{}).textContent||'', page:(document.querySelector('#lbwNbPage')||document.body).innerText||'', ops:document.querySelectorAll('.lbw-nbp-ops li').length}; })()`);
report.states.notebook = { recorded: nb.recorded, count: nb.count, open: nb.open, title: nb.title, ops: nb.ops, hasFilter: /一贴二低三靠/.test(nb.page), hasSalt: nb.page.includes('精盐') };
check('步骤⑨记入记录本：自动翻到新页，标题含粗盐，页内出现操作时间线、“一贴二低三靠”与“精盐”', nb.recorded && nb.steps.every(Boolean) && nb.count === 1 && nb.open && /粗盐/.test(nb.title) && nb.ops >= 7 && /一贴二低三靠/.test(nb.page) && nb.page.includes('精盐'), JSON.stringify(report.states.notebook));
await shot('round23-10-salt-notebook');
await evaluate(`try { LabBenchNotebook.clear(); } catch(e){} try { LabBenchWork.leave(); } catch(e){} true`);
await sleep(520);

report.errors = errors.slice();
check('页面零 JS 异常 / 控制台错误', errors.length === 0, errors.join(' | ').slice(0, 300));
report.fail = fail;
report.pass = fail.length === 0;
report.total = Object.keys(report.checks).length;
report.failed = fail.length;
fs.writeFileSync(path.join(OUT, 'round23-chem-smoke.json'), JSON.stringify(report, null, 2));
for (const k of Object.keys(report.checks)) console.log((report.checks[k].pass ? 'PASS  ' : 'FAIL  ') + k + '  · ' + report.checks[k].detail);
console.log('\n' + (fail.length ? 'FAIL ' + fail.length : 'ALL PASS') + ' · ' + report.total + ' 项');
console.log('perf chemBench:', JSON.stringify(perf));
try { ws.close(); } catch {} try { edge.kill(); } catch {} try { server.close(); } catch {} clearTimeout(timer); process.exit(fail.length ? 1 : 0);
