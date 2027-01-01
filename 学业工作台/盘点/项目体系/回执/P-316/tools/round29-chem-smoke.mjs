import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round29-chem'));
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
const PORT = 12060 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem29-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
let closed = false;
const cleanup = () => { if (closed) return; closed = true; try { edge.kill(); } catch {} try { server.close(); } catch {} };
const timer = setTimeout(() => { console.error('watchdog timeout'); cleanup(); process.exit(3); }, 180000);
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
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shot = async (name, waitMs) => { if (waitMs) await sleep(waitMs); const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 100) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };
const clickGate = async () => { if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(900); } };
const moveMouse = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x), y: Math.round(y), button: 'none', buttons: 0 }); await sleep(140); };
const openTask = async (id, station) => {
  await evaluate(`try { LabBenchWork.leave(); } catch(e){} try { FullLabFP3D.openStation('${station}'); } catch(e){} true`);
  await sleep(750); await clickGate();
  const ok = await waitFor(`!!document.querySelector('[data-task="${id}"]')`, 60);
  if (ok) { await evaluate(`document.querySelector('[data-task="${id}"]').click(); true`); await sleep(850); }
  return ok;
};

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }
const act = async (uid, id, wait = 180) => { await moveMouse(1240, 730); const r = await evaluate(`(function(){var r=LabBenchWork.act('${uid}','${id}');var t=document.querySelector('#lbwToast');return {msg:t?t.textContent:'',cls:t?t.className:''};})()`); await sleep(wait); return r; };
const snap = async () => evaluate(`(function(){var s=LabBenchWork.state();function d(u){return LabBenchWork.objData(u)||{};}var bk=d('beaker'),t2=d('t2'),t3=d('t3'),p=d('phPaper'),bath=d('bath');return {steps:s.steps.map(function(x){return x.done;}),recorded:s.recorded,result:!!s.result,phen:s.geom.phenomena,beaker:{level:bk.level,liquidColor:bk.liquidColor,colloid:!!bk.colloid,steam:!!bk.steam,bubbles:!!bk.bubbles},lamp:{lit:!!d('lamp').lit,x:d('lamp').x},t2:{liquidColor:t2.liquidColor,turbid:!!t2.turbid},t3:{liquidColor:t3.liquidColor,level:t3.level},ph:{a:!!p.a,b:!!p.b,aAt:p.aAt,bAt:p.bAt},bath:{noTubes:bath.noTubes,tubeCount:bath.tubeCount,oil:!!bath.oil,oilAt:bath.oilAt,oilFadeAt:bath.oilFadeAt,oilFadeDur:bath.oilFadeDur},t5:{hidden:!!d('t5').hidden}};})()`);
const paperColors = async () => evaluate(`(function(){var p=LabBenchWork.objData('phPaper');var parts=LabBenchModels.get('phPaper').build(p,Date.now()/1000,true);return parts.map(function(x){return x.color.join(',');});})()`);

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`({ready:${ready}, models: window.LabBenchModels && LabBenchModels.ids().length, recipes: window.LabBenchRecipes && LabBenchRecipes.ids().length, info: window.LabBenchCatalog && LabBenchCatalog.info('chem-bench-hydrolysis')})`);
report.states.boot = { ready: boot.ready, models: boot.models, recipes: boot.recipes, info: boot.info };
check('页面启动：57 个台面物件模型 + 34 个配方加载', boot.ready && boot.models === 57 && boot.recipes === 34, JSON.stringify({ models: boot.models, recipes: boot.recipes }));
check('目录唯一底账：chem-bench-hydrolysis 对接到 HX-LAB-12 完整实现', boot.info && boot.info.mapped && boot.info.card && boot.info.card.id === 'HX-LAB-12' && boot.info.relation === 'exact', JSON.stringify(boot.info && boot.info.card));

const op = await openTask('chem-bench-hydrolysis', 'bench');
check('打开盐类水解的应用实验台（化学中央台）', op && (await evaluate(`LabBenchWork.state().task`)) === 'chem-bench-hydrolysis', await evaluate(`LabBenchWork.state().task`));
const badge = await evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);
report.states.badge = badge;
check('右侧实验便签显示目录卡徽标：HX-LAB-12 · 盐类水解的应用 · 完整实现', /HX-LAB-12/.test(badge) && /盐类水解的应用/.test(badge) && /完整实现/.test(badge), badge);
const layout = await evaluate(`(function(){var s=LabBenchWork.state();return s.objects.map(function(o){return {uid:o.uid,model:o.model,x:o.x,z:o.z};});})()`);
report.states.layout = layout;
check('初始台面：三脚架+烧杯+酒精灯+四孔试管架（4 管）+⑤号管+水浴锅+pH 试纸+洗瓶+5 只试剂瓶', layout.filter(o => o.model === 'testTube').length === 5 && layout.filter(o => o.model === 'reagentBottle').length === 4 && layout.filter(o => o.model === 'dropperBottle').length === 1 && layout.some(o => o.model === 'phPaper') && layout.some(o => o.model === 'waterBath') && layout.some(o => o.model === 'tripod'), JSON.stringify(layout.map(o => o.uid)));
await shot('round29-01-hydrolysis-ready');

await act('wash', 'addWater', 300);
const water = await snap();
report.states.water = water;
check('蒸馏水洗瓶向烧杯加水：液位 0.42，步骤 1 完成，烧杯坐三脚架', water.beaker.level === 0.42 && water.steps[0] === true && water.steps[1] === false && !water.beaker.steam, JSON.stringify(water.beaker));

const early = await act('b_fecl3sat', 'to-beaker', 220);
const earlySnap = await snap();
check('拦截：水未沸腾滴入饱和 FeCl₃ 给出警告且不生成胶体', /tone-warn/.test(early.cls) && /煮沸/.test(early.msg) && !earlySnap.beaker.colloid && earlySnap.steps[2] === false, JSON.stringify(early));

await act('lamp', 'heat', 1700);
const boil = await snap();
report.states.boil = boil;
check('点燃酒精灯移到三脚架下：烧杯冒蒸汽、沸腾，步骤 2 完成', boil.lamp.lit && boil.beaker.bubbles && boil.beaker.steam && boil.steps[1] === true && boil.steps[2] === false, JSON.stringify({ lamp: boil.lamp, beaker: boil.beaker }));
await shot('round29-02-water-boiling');

await act('b_fecl3sat', 'to-beaker', 500);
await shot('round29-03-colloid-forming', 600);
await sleep(2100);
const col = await snap();
report.states.colloid = col;
check('向沸水逐滴加入饱和 FeCl₃：生成红褐色透明胶体 [150,64,32]，步骤 3 完成（不是沉淀）', col.beaker.colloid && col.beaker.liquidColor.join() === '150,64,32' && col.steps[2] === true && col.steps[3] === false && /beaker:.*胶体/.test(col.phen.join(' ')), JSON.stringify({ beaker: col.beaker, phen: col.phen }));
await shot('round29-04-colloid-final');

await act('lamp', 'snuff', 600);
const snuff = await snap();
report.states.snuff = snuff;
check('灯帽盖灭酒精灯：停止加热、蒸汽消散，步骤 4 完成，胶体保持', !snuff.lamp.lit && !snuff.beaker.steam && snuff.steps[3] === true && snuff.beaker.colloid && snuff.beaker.liquidColor.join() === '150,64,32', JSON.stringify({ lamp: snuff.lamp, beaker: snuff.beaker }));

await act('b_h2so4c', 'to-t3', 2200);
const acid = await snap();
report.states.acid = acid;
check('③号滴入少量浓硫酸：颜色变浅 [238,226,164]、澄清，②号颜色加深变浊，步骤 5 完成', acid.t3.liquidColor.join() === '238,226,164' && acid.t2.liquidColor.join() === '218,172,70' && acid.t2.turbid && acid.steps[4] === true && /t3:.*变浅/.test(acid.phen.join(' ')), JSON.stringify({ t2: acid.t2, t3: acid.t3 }));
await shot('round29-05-acid-inhibition');

await act('b_na2co3', 'to-ph', 1800);
const pha = await snap();
const ca = await paperColors();
report.states.phA = { ph: pha.ph, colors: ca };
check('①号 pH 试纸滴饱和 Na₂CO₃：变蓝 [48,108,178]，步骤 6 完成', pha.ph.a && !pha.ph.b && ca.some(c => c === '48,108,178') && pha.steps[5] === true && pha.steps[6] === false, JSON.stringify({ ph: pha.ph, colors: ca }));
await shot('round29-06-ph-soda');

await act('b_fecl3', 'to-ph', 1800);
const phb = await snap();
const cab = await paperColors();
report.states.phB = { ph: phb.ph, colors: cab };
check('②号 pH 试纸滴 FeCl₃：变红/橙 [214,82,48]，与①号蓝色对比，步骤 7 完成', phb.ph.a && phb.ph.b && cab.some(c => c === '48,108,178') && cab.some(c => c === '214,82,48') && phb.steps[6] === true && phb.steps[7] === false && /phPaper:.*pH≈11/.test(phb.phen.join(' ')), JSON.stringify({ ph: phb.ph, colors: cab }));
await shot('round29-07-ph-both');

const cold = await act('t4', 'to-bath', 220);
const coldSnap = await snap();
check('拦截：④号冷水对照管不能放入 80℃ 水浴锅', /tone-warn/.test(cold.cls) && /④号/.test(cold.msg) && !coldSnap.bath.tubeCount && !coldSnap.t5.hidden, JSON.stringify(cold));

await act('t5', 'to-bath', 450);
await shot('round29-08-bath-oil-fading', 350);
await sleep(2700);
const hot = await snap();
report.states.hot = hot;
check('⑤号试管入 80℃ 水浴：油层渐隐、只显示 1 支试管，④号油污仍在，步骤 8 完成', !hot.bath.noTubes && hot.bath.tubeCount === 1 && hot.bath.oil && hot.bath.oilFadeAt != null && hot.bath.oilFadeDur === 2.2 && hot.steps[7] === true && hot.steps[8] === false && /bath:.*油污/.test(hot.phen.join(' ')) && /t4:.*油污仍/.test(hot.phen.join(' ')), JSON.stringify(hot.bath));
const res = await evaluate(`(function(){var r=LabBenchWork.state().result;return r?{ok:r.ok,title:r.title,sum:r.sum,lines:r.lines}:null;})()`);
report.states.result = res;
check('终态结论：含 Fe(OH)₃ 胶体、Fe₂(SO₄)₃/浓硫酸、pH≈11/pH≈2、热纯碱去油污与吸热', res && res.ok && /Fe\(OH\)₃ 胶体/.test(res.sum) && /Fe₂\(SO₄\)₃/.test(res.sum) && /浓硫酸/.test(res.sum) && /pH≈11/.test(res.sum) && /pH≈2/.test(res.sum) && /热纯碱/.test(res.sum) && /去油污/.test(res.sum) && /吸热/.test(res.sum), JSON.stringify(res && res.sum));
await shot('round29-09-bath-oil-gone');

await evaluate(`LabBenchWork.record(); true`);
await sleep(900);
const nb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{},st=LabBenchWork.state();return {count:l.length,title:p.title,catalog:p.catalog,phen:p.phenomena,conclusion:p.conclusion,open:st.notebook.open,page:st.notebook.page};})()`);
report.states.nb = { count: nb.count, title: nb.title, catalog: nb.catalog, conclusion: nb.conclusion, phen: nb.phen, open: nb.open };
check('记入实验记录本：目录卡 HX-LAB-12、结论含胶体与去油污、操作时间线完整', nb.count >= 1 && nb.catalog && nb.catalog.id === 'HX-LAB-12' && nb.catalog.relation === 'exact' && nb.conclusion && nb.conclusion.lines.join(' ').includes('Fe(OH)₃') && nb.conclusion.lines.join(' ').includes('去油污') && nb.phen && nb.phen.length >= 4, JSON.stringify(report.states.nb));
await shot('round29-10-notebook');

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round29-chem-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
