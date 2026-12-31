/* round20-bench-smoke.mjs — P-316 第二十轮真实 Edge 冒烟：资料库扩容 11 实验 / 11 器皿 / 30 图 / 43 视频 / 8 可试听 WAV、物件资料直达、操作音效、7 个新实验映射 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round20-bench'));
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
const PORT = 11220 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-labbw20-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 295000);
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

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }
const PURE = BASE + '/学业工作台/应用/zones/lab/全真实验室.html';
await send('Page.navigate', { url: PURE });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);

/* 0. 资料库加载与版本 */
const boot = await evaluate(`({ready:${ready}, refs: !!window.LabBenchReferences, counts: window.LabBenchReferences && LabBenchReferences.meta.counts, ver: window.LabBenchReferences && LabBenchReferences.meta.version, models: LabBenchModels.ids().length, recipes: LabBenchRecipes.ids().length, sfx: LabBenchWork.state().sfx})`);
check('资料库 v1.2.0 随页加载：11 实验 / 11 器皿 / 30 图 / 43 视频 / 8 声音（8 个音频文件），52 模型 / 29 配方', boot.ready && boot.refs && boot.counts.experiments === 11 && boot.counts.vessels === 11 && boot.counts.images === 30 && boot.counts.videos === 43 && boot.counts.sounds === 8 && boot.counts.audioFiles === 8 && boot.ver === '1.2.0' && boot.models === 52 && boot.recipes === 29 && boot.sfx === true, JSON.stringify(boot));

/* 1. 化学中央实验台：平衡实验资料自动映射 + 真实数据 + 3 张本地图 */
await evaluate(`FullLabFP3D.openStation('bench'); true`); await sleep(900);
await clickGate();
await evaluate(`document.querySelector('[data-task="chem-bench-equilibrium"]').click(); true`); await sleep(900);
await shot('01-equil-start', 4800);
await evaluate(`document.querySelector('[data-lbw="refs"]').click(); true`); await sleep(720);
const refEq = await evaluate(`(function(){ var body=document.querySelector('#lbwRefsBody'), imgs=[].slice.call(body.querySelectorAll('.lbw-ref-exp img')), rows=body.querySelectorAll('.lbw-ref-exp .lbw-ref-table tbody tr'); var text=body.innerText; return {active:(document.querySelector('[data-lbw="refs-tab"].on')||{}).getAttribute?document.querySelector('[data-lbw="refs-tab"].on').getAttribute('data-tab'):'', text:text, imgs:imgs.length, imgOk:imgs.filter(x=>x.complete&&x.naturalWidth>0).length, rows:rows.length, meta:document.querySelector('#lbwRefsMeta').innerText, tabs:[].map.call(document.querySelectorAll('[data-lbw="refs-tab"] i'), x=>+x.textContent)}; })()`);
check('平衡实验打开资料库：自动定位“当前实验”，6 条真实数据、3 张本地图全部载入，6 个页签计数为 1/11/11/30/43/8', refEq.active === 'current' && refEq.rows >= 6 && refEq.imgs === 3 && refEq.imgOk === 3 && /浓度对化学平衡的影响/.test(refEq.text) && /加少量铁粉/.test(refEq.text) && /1 mol\/L KSCN/.test(refEq.text) && /5 mL 0\.005 mol\/L/.test(refEq.text) && refEq.meta.includes('103') && refEq.tabs.join(',') === '1,11,11,30,43,8', JSON.stringify({ active: refEq.active, rows: refEq.rows, imgs: refEq.imgs, imgOk: refEq.imgOk, meta: refEq.meta, tabs: refEq.tabs }));
await shot('02-refs-equilibrium');

/* 2. 声音页：8 张卡、8 个可播放 audio 控件、8 个 WAV 均能 HTTP 200 取到且为 RIFF/WAVE */
await evaluate(`document.querySelector('[data-lbw="refs-tab"][data-tab="sounds"]').click(); true`); await sleep(460);
const snd = await evaluate(`(async function(){ var cards=[].slice.call(document.querySelectorAll('#lbwRefsBody .lbw-ref-sound')), aus=[].slice.call(document.querySelectorAll('#lbwRefsBody audio.lbw-ref-audio')); var srcs=[...new Set(aus.map(a=>a.getAttribute('src')))].sort(); var got=await Promise.all(srcs.map(async function(s){ var r=await fetch(s); var b=await r.arrayBuffer(); var u=new Uint8Array(b); var head=String.fromCharCode.apply(null,u.slice(0,4))+String.fromCharCode.apply(null,u.slice(8,12)); return {s:s,ok:r.ok,head:head,len:b.byteLength}; })); return {cards:cards.length, audios:aus.length, controls:aus.filter(a=>a.controls).length, srcs:srcs, got:got, note:(document.querySelector('.lbw-ref-soundnote')||{}).innerText||''}; })()`);
check('声音页可离线试听：8 张声音卡、8 个带 controls 的 audio 控件，8 个 WAV 均为 200 且 RIFF/WAVE，注明程序合成', snd.cards === 8 && snd.audios === 8 && snd.controls === 8 && snd.srcs.length === 8 && snd.got.length === 8 && snd.got.every(x => x.ok && x.head === 'RIFFWAVE' && x.len > 9000) && /本地程序合成/.test(snd.note), JSON.stringify({ cards: snd.cards, audios: snd.audios, controls: snd.controls, srcs: snd.srcs.length, ok: snd.got.filter(x => x.ok && x.head === 'RIFFWAVE').length }));
await shot('03-refs-sounds');
await evaluate(`LabBenchWork.closeRefs(); true`); await sleep(260);

/* 3. 选中物件：物件资料直达（试剂瓶 -> 器皿卡聚焦） */
const selRef = await evaluate(`(function(){ LabBenchWork.select('b_fecl3'); var b=document.querySelector('.lbw-refsel'); if(!b) return {btn:false}; var txt=b.innerText; b.click(); return {btn:true, txt:txt}; })()`);
await sleep(520);
const vesselFocus = await evaluate(`(function(){ var on=document.querySelector('#lbwRefs').classList.contains('on'), tab=(document.querySelector('[data-lbw="refs-tab"].on')||{}).getAttribute?document.querySelector('[data-lbw="refs-tab"].on').getAttribute('data-tab'):'', f=document.querySelector('#lbwVessel-reagent-bottle'), txt=f?f.innerText:''; return {on:on, tab:tab, focus:!!(f&&f.classList.contains('focus')), text:txt}; })()`);
check('选中 FeCl₃ 试剂瓶：右栏出现“查看真实器皿资料”按钮，点击后打开真实器皿页并聚焦 reagent-bottle 卡片', selRef.btn && /查看/.test(selRef.txt) && vesselFocus.on && vesselFocus.tab === 'vessels' && vesselFocus.focus && /细口试剂瓶/.test(vesselFocus.text) && /透明或棕色/.test(vesselFocus.text), JSON.stringify({ sel: selRef, tab: vesselFocus.tab, focus: vesselFocus.focus }).slice(0, 320));
await shot('04-vessel-focus');
await evaluate(`LabBenchWork.closeRefs(); LabBenchWork.select('b_fecl3'); true`); await sleep(220);

/* 4. 音效开关 + 滴加动作触发滴液声（状态记录），并把平衡实验做完整 */
const sfx0 = await evaluate(`({on:LabBenchWork.state().sfx, txt:document.querySelector('#lbwSfxBtn').innerText})`);
await evaluate(`document.querySelector('#lbwSfxBtn').click(); true`); await sleep(180);
const sfxOff = await evaluate(`({on:LabBenchWork.state().sfx, txt:document.querySelector('#lbwSfxBtn').innerText})`);
await evaluate(`document.querySelector('#lbwSfxBtn').click(); true`); await sleep(180);
await evaluate(`LabBenchWork.act('b_fecl3','dropT2'); true`); await sleep(260);
const sfxOn = await evaluate(`(function(){ var s=LabBenchWork.state(); return {on:s.sfx, last:s.sfxLast, count:s.sfxCount}; })()`);
await evaluate(`LabBenchWork.act('b_kscn','dropT3'); true`); await sleep(240);
await evaluate(`LabBenchWork.act('b_naoh','dropT1'); true`); await sleep(340);
const eqDone = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent), chips=[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), chips:chips, res:document.querySelector('#lbwResult').innerText, colors:s.objects.filter(o=>['t1','t2','t3'].includes(o.uid)).map(o=>LabBenchWork.objData(o.uid).liquidColor)}; })()`);
check('音效开关：默认开启→点击静音→再点恢复；滴入 FeCl₃ 触发滴液音效（sfxLast=drip），平衡实验三步完成出现三枚现象浮签与勒夏特列结论', sfx0.on && /音效/.test(sfx0.txt) && !sfxOff.on && /静音/.test(sfxOff.txt) && sfxOn.on && sfxOn.last === 'drip' && sfxOn.count >= 1 && eqDone.steps.slice(0, 3).every(Boolean) && eqDone.chips.some(x => /暗红加深/.test(x)) && eqDone.chips.some(x => /深红加深/.test(x)) && eqDone.chips.some(x => /红褐色/.test(x)) && /勒夏特列/.test(eqDone.res), JSON.stringify({ sfx0, sfxOff, sfxOn, steps: eqDone.steps, chips: eqDone.chips }).slice(0, 420));
await shot('05-equil-done');

/* 5. 同站切换原电池任务：自动映射 chem-electro */
await evaluate(`document.querySelector('[data-task="chem-bench-electro"]').click(); true`); await sleep(720);
await evaluate(`LabBenchWork.openRefs(); true`); await sleep(680);
const refEl = await evaluate(`(function(){ var body=document.querySelector('#lbwRefsBody'), imgs=[].slice.call(body.querySelectorAll('.lbw-ref-exp img')); return {text:body.innerText, imgs:imgs.length, imgOk:imgs.filter(x=>x.complete&&x.naturalWidth>0).length, rows:body.querySelectorAll('.lbw-ref-exp .lbw-ref-table tbody tr').length}; })()`);
check('原电池任务自动定位资料：6 条真实数据含 1.10 V / 1.07 V / 盐桥离子迁移，2 张实拍载入', /铜锌双液原电池/.test(refEl.text) && /1\.10 V/.test(refEl.text) && /1\.07 V/.test(refEl.text) && /Cl⁻ 移向负极/.test(refEl.text) && refEl.rows >= 6 && refEl.imgs === 2 && refEl.imgOk === 2, JSON.stringify({ rows: refEl.rows, imgs: refEl.imgs, imgOk: refEl.imgOk }).slice(0, 200));
await shot('06-refs-electro');
await evaluate(`LabBenchWork.closeRefs(); LabBenchWork.leave(); true`); await sleep(480);

/* 6. 物理力学台：胡克定律资料映射 */
await evaluate(`FullLabFP3D.switch('phy'); true`);
await waitFor('FullLabFP3D.state().subject === "phy" && FullLabFP3D.state().open'); await sleep(700);
await evaluate(`FullLabFP3D.openStation('mech'); true`); await sleep(850);
await clickGate();
await evaluate(`document.querySelector('[data-task="phy-mech-spring"]').click(); true`); await sleep(720);
await evaluate(`LabBenchWork.openRefs(); true`); await sleep(680);
const refSp = await evaluate(`(function(){ var body=document.querySelector('#lbwRefsBody'), imgs=[].slice.call(body.querySelectorAll('.lbw-ref-exp img')); return {text:body.innerText, imgs:imgs.length, imgOk:imgs.filter(x=>x.complete&&x.naturalWidth>0).length, rows:body.querySelectorAll('.lbw-ref-exp .lbw-ref-table tbody tr').length}; })()`);
check('弹簧实验自动定位资料：F=kx、50 g 钩码 0.49/0.50 N、典型数据每 50 g 伸长 1.00 cm，3 张图载入', /探究弹簧弹力与形变量的关系/.test(refSp.text) && /F = kx/.test(refSp.text) && /0\.49 N/.test(refSp.text) && /1\.00 cm/.test(refSp.text) && refSp.rows >= 5 && refSp.imgs === 3 && refSp.imgOk === 3, JSON.stringify({ rows: refSp.rows, imgs: refSp.imgs, imgOk: refSp.imgOk }).slice(0, 200));
await shot('07-refs-spring');
await evaluate(`LabBenchWork.closeRefs(); LabBenchWork.leave(); true`); await sleep(460);

/* 7. 物理光学台：双缝干涉资料映射 */
await evaluate(`FullLabFP3D.openStation('optics'); true`); await sleep(850);
await clickGate();
await evaluate(`document.querySelector('[data-task="phy-optics-double"]').click(); true`); await sleep(720);
await evaluate(`LabBenchWork.openRefs(); true`); await sleep(680);
const refDb = await evaluate(`(function(){ var body=document.querySelector('#lbwRefsBody'), imgs=[].slice.call(body.querySelectorAll('.lbw-ref-exp img')); return {text:body.innerText, imgs:imgs.length, imgOk:imgs.filter(x=>x.complete&&x.naturalWidth>0).length}; })()`);
check('双缝干涉任务自动定位资料：Δx=Lλ/d、2.310 mm 与 660 nm、3.25 mm 典型参数，2 张实拍载入', /用双缝干涉测量光的波长/.test(refDb.text) && /Δx = Lλ\/d/.test(refDb.text) && /2\.310 mm/.test(refDb.text) && /660 nm/.test(refDb.text) && /3\.25 mm/.test(refDb.text) && refDb.imgs === 2 && refDb.imgOk === 2, JSON.stringify({ imgs: refDb.imgs, imgOk: refDb.imgOk }).slice(0, 200));
await shot('08-refs-double');
await evaluate(`LabBenchWork.closeRefs(); LabBenchWork.leave(); true`); await sleep(460);

/* 8. 生物显微台：质壁分离资料映射 */
await evaluate(`FullLabFP3D.switch('bio'); true`);
await waitFor('FullLabFP3D.state().subject === "bio" && FullLabFP3D.state().open'); await sleep(700);
await evaluate(`FullLabFP3D.openStation('micro'); true`); await sleep(850);
await clickGate();
await evaluate(`document.querySelector('[data-task="bio-micro-plasmolysis"]').click(); true`); await sleep(720);
await evaluate(`LabBenchWork.openRefs(); true`); await sleep(680);
const refPl = await evaluate(`(function(){ var body=document.querySelector('#lbwRefsBody'), imgs=[].slice.call(body.querySelectorAll('.lbw-ref-exp img')), vids=body.querySelectorAll('.lbw-ref-vlink'); return {text:body.innerText, imgs:imgs.length, imgOk:imgs.filter(x=>x.complete&&x.naturalWidth>0).length, vids:vids.length}; })()`);
check('质壁分离任务自动定位资料：0.3 g/mL 蔗糖、0.5 g/mL 致死、引流操作与 5 条视频线索，3 张显微实拍载入', /观察植物细胞的质壁分离与复原/.test(refPl.text) && /0\.3 g\/mL/.test(refPl.text) && /0\.5 g\/mL/.test(refPl.text) && /引流/.test(refPl.text) && refPl.vids >= 5 && refPl.imgs === 3 && refPl.imgOk === 3, JSON.stringify({ imgs: refPl.imgs, imgOk: refPl.imgOk, vids: refPl.vids, has: [/0\.3 g\/mL/.test(refPl.text), /0\.5 g\/mL/.test(refPl.text), /引流/.test(refPl.text)] }).slice(0, 240));
await shot('09-refs-plasmolysis');
await evaluate(`LabBenchWork.closeRefs(); LabBenchWork.leave(); true`); await sleep(460);

/* 9. 生物准备室：临时装片资料映射 */
await evaluate(`FullLabFP3D.openStation('prep'); true`); await sleep(850);
await clickGate();
await evaluate(`document.querySelector('[data-task="bio-prep-slide"]').click(); true`); await sleep(720);
await evaluate(`LabBenchWork.openRefs(); true`); await sleep(680);
const refSl = await evaluate(`(function(){ var body=document.querySelector('#lbwRefsBody'), imgs=[].slice.call(body.querySelectorAll('.lbw-ref-exp img')); return {text:body.innerText, imgs:imgs.length, imgOk:imgs.filter(x=>x.complete&&x.naturalWidth>0).length}; })()`);
check('临时装片任务自动定位资料：擦滴撕展盖染吸七步、0.5 cm×0.5 cm、气泡粗黑边，3 张实拍/拼图载入', /制作洋葱鳞片叶表皮细胞临时装片/.test(refSl.text) && /擦 → 滴 → 撕 → 展 → 盖 → 染 → 吸/.test(refSl.text) && /0\.5 cm×0\.5 cm/.test(refSl.text) && /气泡边缘粗黑/.test(refSl.text) && refSl.imgs === 3 && refSl.imgOk === 3, JSON.stringify({ imgs: refSl.imgs, imgOk: refSl.imgOk }).slice(0, 200));
await shot('10-refs-slide');
await evaluate(`LabBenchWork.closeRefs(); LabBenchWork.leave(); true`); await sleep(460);

/* 10. 化学仪器台：溶液配制资料映射 */
await evaluate(`FullLabFP3D.switch('chem'); true`);
await waitFor('FullLabFP3D.state().subject === "chem" && FullLabFP3D.state().open'); await sleep(700);
await evaluate(`FullLabFP3D.openStation('instrument'); true`); await sleep(850);
await clickGate();
await evaluate(`document.querySelector('[data-task="chem-instrument-volflask"]').click(); true`); await sleep(720);
await evaluate(`LabBenchWork.openRefs(); true`); await sleep(680);
const refVf = await evaluate(`(function(){ var body=document.querySelector('#lbwRefsBody'), imgs=[].slice.call(body.querySelectorAll('.lbw-ref-exp img')); return {text:body.innerText, imgs:imgs.length, imgOk:imgs.filter(x=>x.complete&&x.naturalWidth>0).length}; })()`);
check('容量瓶配制任务自动定位资料：c=n/V、5.85 g、洗涤 2–3 次、俯视偏高仰视偏低，3 张定容图载入', /配制一定物质的量浓度的 NaCl 溶液/.test(refVf.text) && /5\.85 g/.test(refVf.text) && /2–3 次/.test(refVf.text) && /俯视定容 → V 偏小/.test(refVf.text) && refVf.imgs === 3 && refVf.imgOk === 3, JSON.stringify({ imgs: refVf.imgs, imgOk: refVf.imgOk }).slice(0, 200));
await shot('11-refs-volflask');

/* 11. 跨分类搜索「盐桥」 */
await evaluate(`LabBenchWork.closeRefs(); true`); await sleep(240);
await evaluate(`(function(){ LabBenchWork.openRefs('experiments'); var i=document.querySelector('#lbwRefsSearch'); i.value='盐桥'; i.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`); await sleep(560);
const search = await evaluate(`(function(){ var body=document.querySelector('#lbwRefsBody'), imgs=[].slice.call(body.querySelectorAll('img')); return {text:body.innerText, groups:[].map.call(body.querySelectorAll('.lbw-ref-group > h5'), x=>x.innerText), imgs:imgs.length, imgOk:imgs.filter(x=>x.complete&&x.naturalWidth>0).length}; })()`);
check('资料库跨分类搜索「盐桥」：命中实验解析（铜锌双液原电池）与视频/图片，实验内 2 张本地图全部载入', /铜锌双液原电池/.test(search.text) && /盐桥/.test(search.text) && search.groups.some(x => /实验解析/.test(x)) && search.groups.some(x => /真实实验视频/.test(x)) && search.imgs >= 2 && search.imgOk === search.imgs, JSON.stringify({ groups: search.groups, imgs: search.imgs, imgOk: search.imgOk }).slice(0, 260));
await shot('12-search-bridge');

/* 12. 390×844 移动端声音页布局 */
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(480);
await evaluate(`LabBenchWork.openRefs('sounds'); true`); await sleep(520);
const mob = await evaluate(`(function(){ var m=document.querySelector('#lbwRefs .lbw-refs-card'), b=document.querySelector('#lbwRefsBody'), r=m.getBoundingClientRect(), auds=[].slice.call(document.querySelectorAll('#lbwRefsBody audio.lbw-ref-audio')), br=b.getBoundingClientRect(); return {w:Math.round(r.width), docW:document.documentElement.scrollWidth, winW:window.innerWidth, bodyOverflow:b.scrollWidth > b.clientWidth + 2, boxOverflow:m.scrollWidth > m.clientWidth + 2, auds:auds.length, audFit:auds.every(a=>{var ar=a.getBoundingClientRect(); return ar.right <= br.right + 2 && ar.left >= br.left - 2;})}; })()`);
check('390×844 移动端声音页：弹层不超出视口、无横向溢出，8 个 audio 控件都在内容区内', mob.w <= 390 && mob.docW <= mob.winW + 1 && !mob.bodyOverflow && !mob.boxOverflow && mob.auds === 8 && mob.audFit, JSON.stringify(mob));
await shot('13-mobile-sounds');

report.errors = errors;
report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
report.summary = { total: Object.keys(report.checks).length, failed: fail.length, errors: errors.length };
fs.writeFileSync(path.join(OUT, 'round20-bench-smoke.json'), JSON.stringify(report, null, 2));
console.log('SMOKE ' + JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) console.log((v.pass ? 'PASS ' : 'FAIL ') + k + (v.pass ? '' : ' :: ' + v.detail));
if (errors.length) console.log('ERRORS ' + errors.slice(0, 5).join(' | '));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
process.exit(report.pass ? 0 : 1);
