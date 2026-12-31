/* equipment-ops-smoke.mjs — P-316 第八轮真实 Edge 冒烟：6 项新增器材实验操作
 * 用法：node equipment-ops-smoke.mjs <输出目录>
 * 覆盖：原电池 / 电镀 / 恒温水浴 / 乙酸乙酯制备 / PCR 扩增 / 琼脂糖凝胶电泳
 * 输出：electro-result.png / plating-result.png / waterbath-result.png / ester-result.png / pcr-result.png / gel-result.png / equipment-ops-smoke.json
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/equipment-ops'));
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
const PORT = 10210 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-equipops-' + Date.now());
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
const waitFor = async (expr, tries = 120) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };
const panel = () => evaluate(`(function(){ var b=document.getElementById('fpPanelBody'); return { title:(document.getElementById('fpPanelTitle')||{}).textContent||'', text:b?b.innerText.replace(/\\s+/g,' ').trim():'', tabs:[].map.call(document.querySelectorAll('#fpPanelBody [data-fp-act$="-tab"]'),function(x){return (x.textContent||'').trim();}) }; })()`);
const clickAct = (act, attr, val) => evaluate(`(function(){ var bs=document.querySelectorAll('#fpPanelBody [data-fp-act="${act}"]'); for(var i=0;i<bs.length;i++){ var b=bs[i]; if(${attr ? `b.getAttribute(${JSON.stringify(attr)})===${JSON.stringify(String(val))}` : 'true'}){ b.click(); return true; } } return false; })()`);
const openStation = async (id) => { await evaluate(`(function(){ FullLabFP3D.closeStation(); FullLabFP3D.openStation(${JSON.stringify(id)}); return FullLabFP3D.state().stationOpen; })()`); await sleep(350); };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
const PAGE = BASE + '/学业工作台/应用/zones/lab/全真实验室.html';
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: PAGE });
await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && window.FullLabFP3D.state)');
await sleep(900);
await evaluate(`(function(){ var bs=document.querySelectorAll('button'); for (var i=0;i<bs.length;i++) { if ((bs[i].textContent||'').trim()==='跳过') { bs[i].click(); return true; } } return false; })()`);
const report = { time: new Date().toISOString(), page: PAGE, checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }

await evaluate(`(function(){ if (FullLabFP3D.state().subject !== 'chem') FullLabFP3D.switch('chem'); if (!FullLabFP3D.state().open) document.getElementById('fl3dOpen').click(); return true; })()`);
const opened = await waitFor('window.FullLabFP3D && FullLabFP3D.state().open === true && document.querySelector("#f3dOverlay.open")', 120);
await sleep(700);
await evaluate(`(function(){ ['goggles','coat','gloves'].forEach(function(id){ var b=document.querySelector('#f3dPpe [data-ppe="'+id+'"]'); if(b && !b.classList.contains('on')) b.click(); }); return true; })()`);
await sleep(300);
check('全真 3D 化学区打开并穿戴防护', opened && await evaluate(`Object.values(FullLabFP3D.state().ppe||{}).every(Boolean)`), JSON.stringify(await evaluate(`FullLabFP3D.state().ppe`)));

/* 1. 化学中央实验台：原电池 / 电镀 / 恒温水浴 */
await openStation('bench');
const bench0 = await panel();
check('化学中央实验台出现 4 个器材实验页签（试剂混合/原电池/电镀/恒温水浴）',
  bench0.tabs.length === 4 && bench0.tabs.join('|') === '试剂混合|原电池|电镀|恒温水浴', JSON.stringify(bench0.tabs));
await clickAct('eq-bench-tab', 'data-mode', 'electro'); await sleep(300);
const electro0 = await panel();
check('原电池页：电极组合与电解质溶液可选择', /电极组合/.test(electro0.text) && /Zn–Cu/.test(electro0.text) && /电解质溶液/.test(electro0.text) && /稀硫酸/.test(electro0.text), electro0.text.slice(0, 220));
await clickAct('eq-electro-pair', 'data-v', 'zn_cu'); await clickAct('eq-electro-elec', 'data-v', 'h2so4'); await clickAct('eq-electro-run'); await sleep(350);
const electro1 = await panel();
check('原电池实测：Zn–Cu 稀硫酸 → 电流计偏转、Cu 片产生气泡、方程式出现', /电流计指针偏转/.test(electro1.text) && /Cu 片表面产生气泡/.test(electro1.text) && /Zn−2e⁻=Zn²⁺/.test(electro1.text) && /记入记录本/.test(electro1.text), electro1.text.slice(0, 360));
await shot('electro-result');
await clickAct('eq-electro-elec', 'data-v', 'ethanol'); await clickAct('eq-electro-run'); await sleep(300);
const electro2 = await panel();
check('原电池反例：乙醇为非电解质 → 指针不偏转', /电流计指针不偏转/.test(electro2.text) && /乙醇是非电解质/.test(electro2.text), electro2.text.slice(0, 260));
await clickAct('eq-electro-run'); await sleep(200);
await clickAct('record'); await sleep(250);
check('原电池操作可记入记录本（done 含 bench）', await evaluate(`FullLabFP3D.state().done.indexOf('bench') >= 0`), JSON.stringify(await evaluate(`FullLabFP3D.state().done`)));

await clickAct('eq-bench-tab', 'data-mode', 'plating'); await sleep(300);
await clickAct('eq-plating-toggle'); await sleep(350);
const plating1 = await panel();
check('电镀实测：铁钉作阴极、CuSO₄ 电镀液 → 铁钉表面覆盖红色铜', /电镀进行中/.test(plating1.text) && /铁钉表面覆盖一层红色铜/.test(plating1.text) && /Cu−2e⁻=Cu²⁺/.test(plating1.text), plating1.text.slice(0, 300));
await shot('plating-result');
await clickAct('eq-plating-bath', 'data-v', 'nacl'); await clickAct('eq-plating-toggle'); await sleep(300);
const plating2 = await panel();
check('电镀反例：NaCl 溶液无 Cu²⁺ → 不能镀铜', /未形成有效镀层/.test(plating2.text) && /没有镀层金属 Cu²⁺/.test(plating2.text), plating2.text.slice(0, 260));

await clickAct('eq-bench-tab', 'data-mode', 'waterbath'); await sleep(300);
await clickAct('eq-water-temp', 'data-v', '37'); await clickAct('eq-water-run'); await sleep(350);
const water1 = await panel();
check('恒温水浴实测：37 ℃ 水浴 5 min 加碘液 → 不变蓝', /碘液检测结果/.test(water1.text) && /37 ℃ 接近唾液淀粉酶的最适温度/.test(water1.text) && /不变蓝/.test(water1.text), water1.text.slice(0, 300));
await shot('waterbath-result');
await clickAct('eq-water-temp', 'data-v', '0'); await clickAct('eq-water-run'); await sleep(300);
const water2 = await panel();
check('恒温水浴对照：0 ℃ 冰水 → 变蓝、低温抑制酶活性', /0 ℃ 低温抑制/.test(water2.text) && /变蓝/.test(water2.text), water2.text.slice(0, 240));

/* 2. 通风柜：乙酸乙酯制备 */
await openStation('hood');
const hood0 = await panel();
check('通风柜出现 2 个页签（试剂混合/乙酸乙酯制备）', hood0.tabs.length === 2 && hood0.tabs.join('|') === '试剂混合|乙酸乙酯制备', JSON.stringify(hood0.tabs));
await clickAct('eq-hood-tab', 'data-mode', 'ester'); await sleep(300);
await clickAct('eq-ester-step', 'data-step', '加乙酸'); await sleep(200);
const esterErr = await panel();
check('乙酸乙酯制备：跳步操作被拦截并提示正确顺序', /操作顺序不对/.test(esterErr.text) && /下一步：乙醇\+碎瓷片/.test(esterErr.text), esterErr.text.slice(0, 260));
for (const step of ['乙醇+碎瓷片', '缓加浓硫酸并冷却', '加乙酸', '导管口置于 Na₂CO₃ 液面上方', '加热反应']) { await clickAct('eq-ester-step', 'data-step', step); await sleep(180); }
const ester1 = await panel();
check('乙酸乙酯制备完成：油状液体/果香味/饱和 Na₂CO₃ 作用说明', /制备完成 · 乙酸乙酯/.test(ester1.text) && /油状液体/.test(ester1.text) && /果香味/.test(ester1.text) && /饱和 Na₂CO₃/.test(ester1.text), ester1.text.slice(0, 360));
await shot('ester-result');
await clickAct('record'); await sleep(250);
check('乙酸乙酯制备可记入记录本（done 含 hood）', await evaluate(`FullLabFP3D.state().done.indexOf('hood') >= 0`), JSON.stringify(await evaluate(`FullLabFP3D.state().done`)));

/* 3. 生物准备室：PCR 扩增 + 琼脂糖凝胶电泳 */
await evaluate(`(function(){ FullLabFP3D.closeStation(); FullLabFP3D.switch('bio'); return true; })()`); await sleep(650);
await evaluate(`(function(){ ['goggles','coat','gloves'].forEach(function(id){ var b=document.querySelector('#f3dPpe [data-ppe="'+id+'"]'); if(b && !b.classList.contains('on')) b.click(); }); return true; })()`); await sleep(250);
await openStation('prep');
const prep0 = await panel();
check('生物准备室出现 3 个页签（临时装片/PCR 扩增/琼脂糖电泳）', prep0.tabs.length === 3 && prep0.tabs.join('|') === '临时装片|PCR 扩增|琼脂糖电泳', JSON.stringify(prep0.tabs));
await clickAct('eq-prep-tab', 'data-mode', 'pcr'); await sleep(300);
await clickAct('eq-pcr-cycles', 'data-v', '30'); await clickAct('eq-pcr-start'); await sleep(1900);
const pcr1 = await panel();
check('PCR 扩增完成：30 循环后提示扩增约 1.07×10⁹ 倍并可电泳鉴定', /扩增完成/.test(pcr1.text) && /1\.07×10⁹/.test(pcr1.text) && /琼脂糖凝胶电泳/.test(pcr1.text), pcr1.text.slice(0, 340));
await shot('pcr-result');
await clickAct('record'); await sleep(250);
await clickAct('eq-prep-tab', 'data-mode', 'gel'); await sleep(300);
await clickAct('eq-gel-run'); await sleep(200);
const gelBefore = await panel();
check('未加样直接电泳 → 未出现结果（被拦截）', !/电泳完成/.test(gelBefore.text), gelBefore.text.slice(0, 200));
await clickAct('eq-gel-load'); await sleep(200);
await clickAct('eq-gel-voltage', 'data-v', '100'); await clickAct('eq-gel-time', 'data-v', '25'); await clickAct('eq-gel-run'); await sleep(350);
const gel1 = await panel();
check('琼脂糖电泳完成：Marker 100/250/500/1000 bp，样品约 500 bp 单一条带', /电泳完成/.test(gel1.text) && /500 bp/.test(gel1.text) && /1000 bp/.test(gel1.text) && /与 Marker 500 bp 对齐/.test(gel1.text), gel1.text.slice(0, 380));
await shot('gel-result');
await clickAct('record'); await sleep(250);
check('生物准备室可记入记录本（done 含 prep，跨科操作无串态）',
  await evaluate(`FullLabFP3D.state().done.indexOf('prep') >= 0 && FullLabFP3D.state().subject === 'bio' && !(document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)`),
  JSON.stringify(await evaluate(`({done:FullLabFP3D.state().done,subject:FullLabFP3D.state().subject})`)));

report.errors = errors.slice(); report.jsErrorCount = errors.length;
check('全程零 JS 错误 / 零未捕获异常', errors.length === 0, JSON.stringify(errors));
report.fail = fail; report.pass = fail.length === 0;
fs.writeFileSync(path.join(OUT, 'equipment-ops-smoke.json'), JSON.stringify(report, null, 2));
console.log((report.pass ? 'PASS' : 'FAIL') + ' ' + (Object.keys(report.checks).length - fail.length) + '/' + Object.keys(report.checks).length + ' · jsError ' + errors.length + (fail.length ? '\nFAILED: ' + fail.join(' | ') : ''));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
process.exit(report.pass ? 0 : 1);
