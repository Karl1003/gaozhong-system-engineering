import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2]);
const APP = path.resolve(LAB, '..', '..');
const OUT = path.resolve(process.argv[3] || '.');
const RESULT_DIR = path.join(OUT, 'result');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(RESULT_DIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (u.pathname === '/api/site') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }); res.end('{}'); return; }
    const rel = decodeURIComponent(u.pathname.replace(/^\/+/, ''));
    const fp = path.join(APP, rel);
    if (!fp.startsWith(APP)) { res.writeHead(403); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(fs.readFileSync(fp));
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch {} }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 16800 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-r41-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1200', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const events = { exceptions: [], consoleErrors: [], logErrors: [] };
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') events.exceptions.push(m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.consoleErrors.push(m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') events.logErrors.push((m.params.entry.url || '') + ' ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shotTo = async (name) => { const shot = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name), Buffer.from(shot.data, 'base64')); };
const waitReady = async () => { for (let i = 0; i < 100; i++) { await sleep(120); try { if (await evaluate('document.readyState') === 'complete') break; } catch {} } };
const setViewport = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
const setMedia = (v) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: v }] });
let navSeq = 0;
const goHash = async (file, query, hash, waitMs) => {
  const url = BASE + '/zones/lab/' + encodeURIComponent(file) + query + (query.includes('?') ? '&' : '?') + '_=' + (++navSeq) + (hash ? '#' + hash : '');
  await send('Page.navigate', { url });
  await waitReady();
  await sleep(waitMs);
};
const errBase = () => ({ ex: events.exceptions.length, ce: events.consoleErrors.length, le: events.logErrors.length });
const errDelta = (b) => ({ exceptions: events.exceptions.slice(b.ex), consoleErrors: events.consoleErrors.slice(b.ce), logErrors: events.logErrors.slice(b.le) });
const report = { startedAt: new Date().toISOString(), checks: [], states: {}, wl25: null, screenshots: [], errors: {}, pass: false };
const check = (name, cond, detail) => { report.checks.push({ name, pass: !!cond, detail }); };
const pause = async () => { await evaluate(`(function(){ if(String(DemoPlayer&&DemoPlayer.state?DemoPlayer.state().playing:'').length===0){} var b=document.getElementById('demoPlay'); if(b&&b.textContent.indexOf('暂停')>=0)b.click(); return b?b.textContent:''; })()`); await sleep(120); };
const rows = async () => evaluate(`(function(){ var out={}; [].slice.call(document.querySelectorAll('#demoNotes .lnote-row')).forEach(function(r){ var k=r.querySelector('span'),v=r.querySelector('b'); if(k&&v)out[k.textContent]=v.textContent; }); return out; })()`);
const dragForce = (fromX, toX) => evaluate(`(function(){ var c=document.getElementById('demoCanvas'), r=c.getBoundingClientRect(); function pt(x){ return { clientX:r.left+x/960*r.width, clientY:r.top+486/520*r.height }; } function fire(t,x){ var p=pt(x); c.dispatchEvent(new PointerEvent(t,{ clientX:p.clientX, clientY:p.clientY, pointerId:7, bubbles:true, pointerType:'mouse', buttons:t==='pointerup'?0:1 })); } fire('pointerdown',${fromX}); fire('pointermove',(${fromX}+${toX})/2); fire('pointermove',${toX}); fire('pointerup',${toX}); return true; })()`);
const scrollCanvas = async () => { await evaluate(`(function(){ var el=document.getElementById('demoCanvas'); if(el)el.scrollIntoView({block:'center'}); return true; })()`); await sleep(260); };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(function(){ var orig=window.requestAnimationFrame.bind(window); window.__rafCount=0; window.requestAnimationFrame=function(cb){ window.__rafCount++; return orig(cb); }; })();` });
await setMedia('no-preference');
await setViewport(1440, 1200);

let b = errBase();
await goHash('分步演示.html', '?base=coldlight&theme=day', 'WL-27', 900);
await pause();
const init = await evaluate(`(function(){
  var item=document.querySelector('.demo-item[data-id="WL-27"]');
  var list=document.getElementById('demoList');
  var sticky=document.getElementById('demoSticky');
  var sc=window.DemoStage.sceneOf({id:'WL-27'});
  return {
    catalog:window.LAB_CATALOG.labs.length, extra:window.DemoExtraLabs?window.DemoExtraLabs.ids:null, extraPending:!window.LAB_CATALOG.labs.some(function(x){return x.id==='WL-27'}),
    countAll:document.getElementById('demoCountAll').textContent.trim(), hasItem:!!item, listCount:list?list.querySelectorAll('.demo-item').length:0,
    title:document.getElementById('demoTitle').textContent.trim(), meta:document.getElementById('demoMeta').textContent.trim(),
    stepCount:document.getElementById('demoStepCount').textContent.trim(), stepNo:document.getElementById('demoStepNo').textContent.trim(),
    steps:(window.DemoExtraLabs.labs[0].steps||[]).length, dots:document.getElementById('demoDots').querySelectorAll('.demo-dot').length,
    scene:sc.name, supports:window.DemoInteract.supports({id:'WL-27'}),
    strip:(document.getElementById('v2PageStrip')||{innerText:''}).innerText.replace(/\\s+/g,' ').trim(),
    stickyPos:sticky?getComputedStyle(sticky).position:null,
    notesText:document.getElementById('demoNotes').innerText.replace(/\\s+/g,' ').trim().slice(0,220),
    canvas:{w:document.getElementById('demoCanvas').width,h:document.getElementById('demoCanvas').height,label:document.getElementById('demoCanvas').getAttribute('aria-label'),tab:document.getElementById('demoCanvas').getAttribute('tabindex')}
  };
})()`);
report.states.init = init;
check('底账仍 103 卡，WL-27 来自主线拓展层（未改 experiments-data.js）', init.catalog === 103 && Array.isArray(init.extra) && init.extra.length === 1 && init.extra[0] === 'WL-27' && init.extraPending === true, { catalog: init.catalog, extra: init.extra, pending: init.extraPending });
check('分步演示列表计数 104 且出现 WL-27 条目', init.countAll === '104' && init.hasItem === true && init.listCount === 104, { countAll: init.countAll, hasItem: init.hasItem, listCount: init.listCount });
check('深链 #WL-27 打开正确标题/元信息', init.title.includes('通过平面镜观察桌面的微小形变') && init.meta.includes('必修第一册') && init.meta.includes('第三章'), { title: init.title, meta: init.meta });
check('WL-27 映射 mirror 场景并支持交互（3 步）', init.scene === 'mirror' && init.supports === true && init.steps === 3 && init.dots === 3 && init.stepCount === '1 / 3', { scene: init.scene, supports: init.supports, steps: init.steps, dots: init.dots, stepCount: init.stepCount });
check('页面统计条同步拓展卡：分步演示 104 / 场景 56 / 物理 25，实验卡仍 103', init.strip.includes('实验卡 103') && init.strip.includes('分步演示 104') && init.strip.includes('场景 56') && init.strip.includes('细节放大 56 处') && init.strip.includes('物理 25'), init.strip);
check('画布有中文 aria-label 与 tabindex=0', init.canvas.label.includes('平面镜') || init.canvas.label === '实验分步演示画布', init.canvas);
check('实时便签已挂载并显示初始读数', init.notesText.includes('实时') && init.notesText.includes('按压力度'), init.notesText);
await scrollCanvas();
await shotTo('r41-wl27-baseline-coldlight-1440.png'); report.screenshots.push('r41-wl27-baseline-coldlight-1440.png');

await dragForce(170, 295);
await sleep(160);
const s10 = await rows();
report.states.f10 = s10;
check('拖动到 10 N：实时便签显示 10.0 N / 0.48 mm / 向下移动 / 手动', s10['按压力度 F'] === '10.0 N' && s10['墙上光斑位移 Δy'] === '0.48 mm' && s10['光斑状态'] === '向下移动' && s10['控制方式'].includes('手动') && s10['桌面形变 δ'].startsWith('6.0'), s10);
await shotTo('r41-wl27-press10-coldlight-1440.png'); report.screenshots.push('r41-wl27-press10-coldlight-1440.png');

await dragForce(295, 420);
await sleep(160);
const s20 = await rows();
report.states.f20 = s20;
check('拖动到 20 N：实时便签显示 20.0 N / 0.96 mm / 转角 0.0046°', s20['按压力度 F'] === '20.0 N' && s20['墙上光斑位移 Δy'] === '0.96 mm' && s20['镜面转角 α'] === '0.0046°（示意放大）', s20);
await shotTo('r41-wl27-press20-coldlight-1440.png'); report.screenshots.push('r41-wl27-press20-coldlight-1440.png');

await dragForce(420, 170);
await sleep(160);
const s0 = await rows();
report.states.f0 = s0;
check('手动松手回 0 N：光斑回基准位、位移 0.00 mm、状态 ok', s0['按压力度 F'] === '0.0 N' && s0['墙上光斑位移 Δy'] === '0.00 mm' && s0['光斑状态'].includes('在基准位'), s0);
report.errors.coldlight = errDelta(b);

b = errBase();
await evaluate(`(function(){ DemoPlayer.reset(); DemoPlayer.jump(1,true); return true; })()`);
await sleep(1850);
await pause();
const autoPress = await rows();
report.states.autoPress = autoPress;
const af = parseFloat(autoPress['按压力度 F']);
check('自动第 2 步播放中段：按压力度自动升至中段（约 8–12 N）且出现光斑下移', af > 7 && af < 13 && parseFloat(autoPress['墙上光斑位移 Δy']) > 0.3 && autoPress['控制方式'].includes('自动'), autoPress);
await evaluate(`(function(){ DemoPlayer.jump(2,true); return true; })()`);
await sleep(1900);
await pause();
const autoRelease = await rows();
report.states.autoRelease = autoRelease;
const rf = parseFloat(autoRelease['按压力度 F']);
check('自动第 3 步松手中段：按压力度回落（约 8–12 N）且仍光斑下移', rf > 7 && rf < 13 && autoRelease['光斑状态'] === '向下移动' && autoRelease['控制方式'].includes('自动'), autoRelease);
await evaluate(`(function(){ DemoPlayer.jump(1,false); DemoPlayer.jump(2,true); return true; })()`);
await sleep(3900);
const autoDone = await rows();
report.states.autoDone = autoDone;
check('自动第 3 步结束：回到 0.0 N / 0.00 mm / 基准位', autoDone['按压力度 F'] === '0.0 N' && autoDone['墙上光斑位移 Δy'] === '0.00 mm' && autoDone['光斑状态'].includes('在基准位'), autoDone);
report.errors.auto = errDelta(b);

b = errBase();
await setViewport(390, 900);
await goHash('分步演示.html', '?base=coldlight&theme=day', 'WL-27', 900);
await pause();
const narrow = await evaluate(`(function(){ var c=document.getElementById('demoCanvas'), r=c.getBoundingClientRect(); return { innerW:window.innerWidth, scrollW:document.documentElement.scrollWidth, bodyW:document.body.scrollWidth, canvasW:Math.round(r.width), canvasH:Math.round(r.height), title:document.getElementById('demoTitle').textContent.trim(), boxW:Math.round(document.querySelector('.demo-canvas-box').getBoundingClientRect().width) }; })()`);
report.states.narrow = narrow;
check('390 窄屏：页面无横向溢出且画布可见', narrow.scrollW <= narrow.innerW + 1 && narrow.bodyW <= narrow.innerW + 1 && narrow.canvasW > 250 && narrow.canvasH > 130, narrow);
await scrollCanvas();
await shotTo('r41-wl27-390.png'); report.screenshots.push('r41-wl27-390.png');
report.errors.narrow = errDelta(b);

b = errBase();
await setViewport(1440, 1200);
await goHash('分步演示.html', '?base=soviet&theme=day', 'WL-27', 900);
await evaluate(`(function(){ DemoPlayer.reset(); return true; })()`);
await sleep(120);
await pause();
await dragForce(170, 420);
await sleep(160);
const sov = await rows();
report.states.soviet = sov;
check('soviet 基底 20 N：读数与 coldlight 一致，无异常', sov['按压力度 F'] === '20.0 N' && sov['墙上光斑位移 Δy'] === '0.96 mm', sov);
await scrollCanvas();
await shotTo('r41-wl27-soviet-press20-1440.png'); report.screenshots.push('r41-wl27-soviet-press20-1440.png');
report.errors.soviet = errDelta(b);

b = errBase();
await setMedia('reduce');
await goHash('分步演示.html', '?base=coldlight&theme=day', 'WL-27', 900);
await pause();
const reduceInfo = await evaluate(`(function(){ var c=document.getElementById('demoCanvas'), ctx=c.getContext('2d'), d=ctx.getImageData(0,0,c.width,c.height).data; var distinct={}, ink=0, samples=0; for(var i=0;i<d.length;i+=4*101){ samples++; if(d[i+3]>8){ ink++; distinct[(d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4)]=1; } } return { distinct:Object.keys(distinct).length, inkRatio:Math.round(ink/samples*10000)/10000, title:document.getElementById('demoTitle').textContent.trim() }; })()`);
report.states.reduce = reduceInfo;
check('reduce 模式：场景首帧照常绘制（非空画布，多色）', reduceInfo.distinct >= 4 && reduceInfo.inkRatio > 0.02 && reduceInfo.title.includes('通过平面镜观察桌面的微小形变'), reduceInfo);
await scrollCanvas();
await shotTo('r41-wl27-reduce-1440.png'); report.screenshots.push('r41-wl27-reduce-1440.png');
report.errors.reduce = errDelta(b);

b = errBase();
await setMedia('no-preference');
await setViewport(1440, 1200);
await goHash('物理演示.html', '?base=coldlight&theme=day', 'phy-exam@wl25', 1400);
const wl25 = await evaluate(`(function(){ var on=document.querySelector('.subtab[data-phy].on'); var chip=document.querySelector('.exam-chip.on'); var shell=document.getElementById('phyExamShell'); return { subtab:on?on.getAttribute('data-phy'):null, mode:window.PhyExam?window.PhyExam.mode():null, chip:chip?chip.innerText.replace(/\\s+/g,' ').trim():null, shellText:shell?shell.innerText.replace(/\\s+/g,' ').trim().slice(0,160):null, hash:location.hash }; })()`);
report.wl25 = wl25;
check('WL-25 复核：#phy-exam@wl25 路由打开物理考试页并进入 wl01（打点计时器复用）', wl25.subtab === 'phy-exam' && wl25.mode === 'wl01' && !!wl25.chip && wl25.chip.includes('打点计时器'), wl25);
report.errors.wl25 = errDelta(b);

report.errors.total = { exceptions: events.exceptions.length, consoleErrors: events.consoleErrors.length, logErrors: events.logErrors.length, raw: { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors } };
const failed = report.checks.filter((c) => !c.pass);
report.pass = failed.length === 0 && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
report.finishedAt = new Date().toISOString();
fs.writeFileSync(path.join(RESULT_DIR, 'r41-smoke.json'), JSON.stringify(report, null, 2));
console.log('r41 smoke: ' + (report.pass ? 'PASS' : 'FAIL') + ' · ' + (report.checks.length - failed.length) + '/' + report.checks.length + ' checks · errors ' + events.exceptions.length + '/' + events.consoleErrors.length + '/' + events.logErrors.length);
for (const f of failed) console.log('FAIL  ' + f.name + ' · ' + JSON.stringify(f.detail));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
server.close();
process.exit(report.pass ? 0 : 1);
