/* fp25-equipment-smoke.mjs — 2.5D 第一人称共用面板器材实操回归
 * 用法：node fp25-equipment-smoke.mjs <输出目录>
 * 输出：fp25-bio-pcr.png / fp25-equipment-smoke.json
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
const PORT = 10290 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-fp25equip-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 180000);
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
const clickAct = (act, attr, val) => evaluate(`(function(){ var bs=document.querySelectorAll('#fpPanelBody [data-fp-act="${act}"]'); for(var i=0;i<bs.length;i++){ var b=bs[i]; if(${attr ? `b.getAttribute(${JSON.stringify(attr)})===${JSON.stringify(String(val))}` : 'true'}){ b.click(); return true; } } return false; })()`);
const panel = () => evaluate(`(function(){ var b=document.getElementById('fpPanelBody'); return {open:!!(document.getElementById('fpPanel')&&document.getElementById('fpPanel').classList.contains('open')),title:(document.getElementById('fpPanelTitle')||{}).textContent||'',text:b?b.innerText.replace(/\\s+/g,' ').trim():'',tabs:[].map.call(document.querySelectorAll('#fpPanelBody [data-fp-act$="-tab"]'),function(x){return (x.textContent||'').trim();})}; })()`);

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
await waitFor('document.readyState === "complete" && !!(window.FullLab && window.FullLabFP && window.FullLabFPStations)');
await sleep(900);
await evaluate(`(function(){ var bs=document.querySelectorAll('button'); for (var i=0;i<bs.length;i++) { if ((bs[i].textContent||'').trim()==='跳过') { bs[i].click(); return true; } } return false; })()`);
const report = { time: new Date().toISOString(), checks: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }

await evaluate(`(function(){ if (FullLab.state().subject !== 'chem') FullLab.switch('chem'); var b=document.getElementById('flFpOpen'); if(b) b.click(); return !!b; })()`);
const opened = await waitFor('window.FullLabFP && FullLabFP.state().open === true && document.querySelector("#fpOverlay.open")');
await sleep(500);
await evaluate(`(function(){ ['goggles','coat','gloves'].forEach(function(id){ var b=document.querySelector('#fpPpe [data-ppe="'+id+'"]'); if(b && !b.classList.contains('on')) b.click(); }); return true; })()`);
await sleep(250);
check('2.5D 第一人称化学区打开并穿戴三件防护', opened && await evaluate(`['goggles','coat','gloves'].every(function(id){ return !!(FullLab.state().rooms.chem.ppe && FullLab.state().rooms.chem.ppe[id]); })`), JSON.stringify(await evaluate(`FullLab.state().rooms.chem.ppe`)));

await evaluate(`FullLabFP.openStation('bench'); true`); await sleep(350);
const b0 = await panel();
check('2.5D 岛式中央实验台出现 4 页签', b0.open && b0.tabs.length === 4 && b0.tabs.join('|') === '试剂混合|原电池|电镀|恒温水浴', JSON.stringify(b0.tabs));
const nameCheck = await evaluate(`(function(){
  var fp={chem:['入口缓冲区','岛式中央实验台','通风柜','定量分析室','试剂库','应急冲淋站'],bio:['入口缓冲区','生物准备室','显微镜室','无菌操作区','洗消间','应急冲淋站'],phy:['入口缓冲区','力学实验区','电磁学实验区','光学平台','热学实验区','近代物理实验区','用电应急站']};
  var core={chem:['岛式中央实验台','通风柜','定量分析室','试剂库','应急冲淋站'],bio:['生物准备室','显微镜室','无菌操作区','洗消间','应急冲淋站'],phy:['力学实验区','电磁学实验区','光学平台','热学实验区','近代物理实验区']};
  var bad=[];
  Object.keys(fp).forEach(function(s){ var n=FullLabFPData.subjects[s].stations.map(function(x){return x.name}); if(JSON.stringify(n)!==JSON.stringify(fp[s])) bad.push('fp.'+s+':'+n.join('/')); });
  Object.keys(core).forEach(function(s){ var n=FullLabData.subjects[s].zones.map(function(x){return x.name}); if(JSON.stringify(n)!==JSON.stringify(core[s])) bad.push('core.'+s+':'+n.join('/')); });
  return {ok:bad.length===0,bad:bad};
})()`);
check('2.5D 核心与第一人称 18 站/15 区全部使用真实场所名', nameCheck.ok && b0.title === '岛式中央实验台', JSON.stringify(nameCheck) + ' title=' + b0.title);
await clickAct('eq-bench-tab', 'data-mode', 'waterbath'); await sleep(250);
await clickAct('eq-water-temp', 'data-v', '37'); await clickAct('eq-water-run'); await sleep(300);
const b1 = await panel();
check('2.5D 恒温水浴 37 ℃ 实操：碘液不变蓝', /碘液检测结果/.test(b1.text) && /不变蓝/.test(b1.text), b1.text.slice(0, 220));
await clickAct('record'); await sleep(200);
check('2.5D 记入记录本生效（done 含 bench）', await evaluate(`FullLabFP.state().done.indexOf('bench') >= 0`), JSON.stringify(await evaluate(`FullLabFP.state().done`)));

await evaluate(`(function(){ FullLabFP.switch('bio'); return true; })()`); await sleep(450);
await evaluate(`(function(){ ['goggles','coat','gloves'].forEach(function(id){ var b=document.querySelector('#fpPpe [data-ppe="'+id+'"]'); if(b && !b.classList.contains('on')) b.click(); }); return true; })()`); await sleep(250);
await evaluate(`FullLabFP.openStation('prep'); true`); await sleep(350);
const p0 = await panel();
check('2.5D 生物准备室出现 3 页签', p0.open && p0.tabs.length === 3 && p0.tabs.join('|') === '临时装片|PCR 扩增|琼脂糖电泳', JSON.stringify(p0.tabs));
await clickAct('eq-prep-tab', 'data-mode', 'pcr'); await sleep(250);
await clickAct('eq-pcr-cycles', 'data-v', '30'); await clickAct('eq-pcr-start'); await sleep(1900);
const p1 = await panel();
check('2.5D PCR 30 循环完成：扩增约 1.07×10⁹ 倍', /扩增完成/.test(p1.text) && /1\.07×10⁹/.test(p1.text), p1.text.slice(0, 260));
await shot('fp25-bio-pcr');
await clickAct('record'); await sleep(200);
check('2.5D 生物记录本生效且跨科不串态', await evaluate(`FullLabFP.state().done.indexOf('prep') >= 0 && FullLabFP.state().subject === 'bio' && !(document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)`), JSON.stringify(await evaluate(`({done:FullLabFP.state().done,subject:FullLabFP.state().subject})`)));

report.errors = errors.slice(); report.jsErrorCount = errors.length;
check('全程零 JS 错误 / 零未捕获异常', errors.length === 0, JSON.stringify(errors));
report.fail = fail; report.pass = fail.length === 0;
fs.writeFileSync(path.join(OUT, 'fp25-equipment-smoke.json'), JSON.stringify(report, null, 2));
console.log((report.pass ? 'PASS' : 'FAIL') + ' ' + (Object.keys(report.checks).length - fail.length) + '/' + Object.keys(report.checks).length + ' · jsError ' + errors.length + (fail.length ? '\nFAILED: ' + fail.join(' | ') : ''));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
process.exit(report.pass ? 0 : 1);
