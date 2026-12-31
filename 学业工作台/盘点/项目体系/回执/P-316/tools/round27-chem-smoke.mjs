/* round27-chem-smoke.mjs — P-316 第二十七轮真实 Edge 冒烟：电解氯化铜溶液、石墨电极/试纸模型、水浴锅数字屏显 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round27-chem'));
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
const PORT = 11960 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem27-' + Date.now());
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
const screenTexts = async (model, uid) => evaluate(`(function(){var d=LabBenchWork.objData('${uid}')||{};var fn=LabBenchModels.get('${model}').screen;if(!fn)return [];var l=fn(d,Date.now()/1000);return (Array.isArray(l)?l:[l]).map(function(x){return x.text;});})()`);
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
const act = async (uid, id, wait = 180) => { await moveMouse(1240, 730); const r = await evaluate(`(function(){var r=LabBenchWork.act('${uid}','${id}');return r||null;})()`); await sleep(wait); return r; };

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`({ready:${ready}, models: window.LabBenchModels && LabBenchModels.ids().length, recipes: window.LabBenchRecipes && LabBenchRecipes.ids().length, info: window.LabBenchCatalog && LabBenchCatalog.info('chem-bench-electrolysis')})`);
report.states.boot = { ready: boot.ready, models: boot.models, recipes: boot.recipes, info: boot.info };
check('页面启动：56 个台面物件模型 + 32 个配方加载', boot.ready && boot.models === 56 && boot.recipes === 32, JSON.stringify({ models: boot.models, recipes: boot.recipes }));
check('目录唯一底账：chem-bench-electrolysis 对接到 HX-LAB-15 完整实现', boot.info && boot.info.mapped && boot.info.card && boot.info.card.id === 'HX-LAB-15' && boot.info.relation === 'exact', JSON.stringify(boot.info && boot.info.card));

const opEl = await openTask('chem-bench-electrolysis', 'bench');
check('打开电解氯化铜溶液实验台（化学中央台）', opEl && (await evaluate(`LabBenchWork.state().task`)) === 'chem-bench-electrolysis', await evaluate(`LabBenchWork.state().task`));
const badge = await evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);
report.states.badge = badge;
check('右侧实验便签显示目录卡徽标：HX-LAB-15 · 电解氯化铜溶液（电解原理）· 完整实现', /HX-LAB-15/.test(badge) && /电解氯化铜溶液/.test(badge) && /完整实现/.test(badge), badge);
check('初始电源屏显：-- V / 0.00 A', JSON.stringify(await screenTexts('powerSupply', 'power')) === JSON.stringify(['-- V', '0.00 A']), JSON.stringify(await screenTexts('powerSupply', 'power')));

await act('b_cucl2', 'pour', 240);
const poured = await evaluate(`(function(){var s=LabBenchWork.state(),b=LabBenchWork.objData('beaker');return {contents:b.contents,color:b.liquidColor,level:b.level,steps:s.steps.map(function(x){return x.done;})};})()`);
report.states.poured = poured;
check('倒入 CuCl₂ 溶液：烧杯内容 cucl2、蓝绿色 [58,142,178]、液位 0.55，步骤 1 完成', poured.contents && poured.contents[0] === 'cucl2' && poured.color && poured.color.join() === '58,142,178' && poured.level === 0.55 && poured.steps[0] === true, JSON.stringify(poured));
await act('el_pos', 'insert', 220);
await act('el_neg', 'insert', 260);
const rods = await evaluate(`(function(){var s=LabBenchWork.state(),b=s.objects.filter(function(o){return o.uid==='beaker';})[0],p=s.objects.filter(function(o){return o.uid==='el_pos';})[0],n=s.objects.filter(function(o){return o.uid==='el_neg';})[0];return {pos:{x:p.x,z:p.z,in:LabBenchWork.objData('el_pos').in,lead:LabBenchWork.objData('el_pos').lead},neg:{x:n.x,z:n.z,in:LabBenchWork.objData('el_neg').in,lead:LabBenchWork.objData('el_neg').lead},beaker:{x:b.x,z:b.z},steps:s.steps.map(function(x){return x.done;})};})()`);
report.states.rods = rods;
check('两根石墨电极插入烧杯：阳极在左（x−0.042，红夹）、阴极在右（x+0.042，黑夹），步骤 2 完成', rods.pos.in && rods.neg.in && Math.abs(rods.pos.x - (rods.beaker.x - 0.042)) < 0.002 && Math.abs(rods.neg.x - (rods.beaker.x + 0.042)) < 0.002 && Math.abs(rods.pos.z - rods.beaker.z) < 0.002 && rods.pos.lead.join() === '196,62,52' && rods.neg.lead.join() === '34,38,42' && rods.steps[1] === true, JSON.stringify(rods));
await shot('round27-01-electrolysis-ready');

await act('power', 'toggle', 260);
const runMid = await evaluate(`(function(){var s=LabBenchWork.state(),p=LabBenchWork.objData('power'),a=LabBenchWork.objData('el_pos'),c=LabBenchWork.objData('el_neg'),b=LabBenchWork.objData('beaker');return {power:{on:p.on,voltage:p.voltage,current:p.current,onAt:p.onAt,onDur:p.onDur},anode:{bubbles:a.bubbles,intensity:a.bubbleIntensity},cathode:{coated:c.coated,coatedAt:c.coatedAt,coatedDur:c.coatedDur},beaker:{liquidColor:b.liquidColor,liquidAt:b.liquidAt,liquidDur:b.liquidDur},steps:s.steps.map(function(x){return x.done;})};})()`);
const pwTexts = await screenTexts('powerSupply', 'power');
report.states.runMid = { ...runMid, pwTexts };
check('接通 6 V 电源：阳极起泡、阴极开始镀铜、溶液向无色浅绿过渡（4.2 s）、电源读数滚动中段', runMid.power.on === true && runMid.power.voltage === 6 && runMid.power.current === 0.32 && typeof runMid.power.onAt === 'number' && runMid.power.onDur === 1.15 && runMid.anode.bubbles === true && runMid.anode.intensity === 1.55 && runMid.cathode.coated === true && runMid.cathode.coatedDur === 3 && runMid.beaker.liquidColor.join() === '198,224,216' && runMid.beaker.liquidDur === 4.2 && runMid.steps[2] === true && pwTexts[0] === '6.00 V' && pwTexts[1] !== '0.00 A' && pwTexts[1] !== '0.32 A', JSON.stringify(report.states.runMid));
await shot('round27-02-electrolysis-running', 1050);
const pwEnd = await screenTexts('powerSupply', 'power');
check('电源屏显稳定为 6.00 V / 0.32 A', JSON.stringify(pwEnd) === JSON.stringify(['6.00 V', '0.32 A']), JSON.stringify(pwEnd));

await sleep(3500);
await act('paper', 'test', 260);
const gas = await evaluate(`(function(){var s=LabBenchWork.state(),p=LabBenchWork.objData('paper'),pos=s.objects.filter(function(o){return o.uid==='el_pos';})[0],paper=s.objects.filter(function(o){return o.uid==='paper';})[0];return {paper:{wet:p.wet,blue:p.blue,blueAt:p.blueAt,blueDur:p.blueDur,x:paper.x,z:paper.z},posX:pos.x,steps:s.steps.map(function(x){return x.done;}),hasResult:!!s.result};})()`);
const phenText = await evaluate(`(function(){try{return LabBenchWork.state().geom.phenomena.join(' | ');}catch(e){return String(e);}})()`);
report.states.gas = { ...gas, phenText };
check('试纸检验阳极气体：试纸变蓝并移到阳极左侧，步骤 4 完成', gas.paper.wet === true && gas.paper.blue === true && typeof gas.paper.blueAt === 'number' && gas.paper.blueDur === 1.6 && Math.abs(gas.paper.x - (gas.posX - 0.115)) < 0.002 && gas.steps[3] === true && gas.hasResult === true, JSON.stringify(gas.paper));
check('现象浮签写入阴极析铜 / 阳极 Cl₂ / 试纸变蓝', /Cu²⁺ \+ 2e⁻ = Cu/.test(phenText) && /2Cl⁻ − 2e⁻ = Cl₂↑/.test(phenText) && /淀粉碘化钾试纸变蓝/.test(phenText), phenText);
await shot('round27-03-test-paper-blue', 1500);
await shot('round27-04-electrolysis-final');

await evaluate(`LabBenchWork.record(); true`);
await sleep(900);
const nb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{},st=LabBenchWork.state();return {count:l.length,title:p.title,catalog:p.catalog,phen:p.phenomena,conclusion:p.conclusion,open:st.notebook.open,page:st.notebook.page};})()`);
report.states.nb = { count: nb.count, title: nb.title, catalog: nb.catalog, conclusion: nb.conclusion, phen: nb.phen, open: nb.open };
check('记入实验记录本：目录卡 HX-LAB-15、结论含电极反应与总反应', nb.count >= 1 && nb.catalog && nb.catalog.id === 'HX-LAB-15' && nb.catalog.relation === 'exact' && nb.conclusion && nb.conclusion.lines.join(' ').includes('Cu²⁺ + 2e⁻ = Cu') && nb.conclusion.lines.join(' ').includes('Cu + Cl₂↑'), JSON.stringify(report.states.nb));
await shot('round27-05-notebook');
await evaluate(`(function(){var b=document.querySelector('[data-nb="close"]');if(b)b.click();return true;})()`);
await sleep(450);

const opWb = await openTask('chem-bench-waterbath', 'bench');
check('打开水浴实验台', opWb && (await evaluate(`LabBenchWork.state().task`)) === 'chem-bench-waterbath', await evaluate(`LabBenchWork.state().task`));
const wbIdle = await screenTexts('waterBath', 'bath');
check('水浴锅待机屏显：25.0℃ / 设定 37℃ 待机', JSON.stringify(wbIdle) === JSON.stringify(['25.0℃', '设定 37℃ 待机']), JSON.stringify(wbIdle));
await shot('round27-06-waterbath-idle');
for (let i = 0; i < 5; i++) await act('bath', 'temp', 80);
await act('bath', 'run', 350);
const wbRun = await screenTexts('waterBath', 'bath');
const wbData = await evaluate(`(function(){var b=LabBenchWork.objData('bath');return {running:b.running,temp:b.temp};})()`);
report.states.wbRun = { texts: wbRun, data: wbData };
check('水浴锅启动：屏显 37.0℃ / 设定 37℃ 恒温，数据 running=true', wbData.running === true && JSON.stringify(wbRun) === JSON.stringify(['37.0℃', '设定 37℃ 恒温']), JSON.stringify(report.states.wbRun));
await shot('round27-07-waterbath-running', 500);

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round27-chem-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
