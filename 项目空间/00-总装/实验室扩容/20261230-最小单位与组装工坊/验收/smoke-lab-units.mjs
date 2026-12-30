/* smoke-lab-units.mjs — 最小单位与组装工坊四页真实 Edge 冒烟
 * 用法：node smoke-lab-units.mjs <zones/lab 目录> <输出目录>
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
const LAB = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const fp = path.join(LAB, decodeURIComponent(u.pathname.replace(/^\/+/, '')));
    if (!fp.startsWith(LAB)) { res.writeHead(403); res.end(); return; }
    const body = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(body);
  } catch (e) {
    console.error('[http 404]', req.url, e.message);
    try { res.writeHead(404); res.end('not found'); } catch { /* already sent */ }
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9600 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-ldb-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,960', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = l.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const events = { exceptions: [], consoleErrors: [], logErrors: [] };
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') events.exceptions.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.consoleErrors.push(m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') events.logErrors.push((m.params.entry.url || '') + ' ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq;
  const timer = setTimeout(() => { pending.delete(id); rej(new Error('CDP timeout: ' + method)); }, 20000);
  pending.set(id, (m) => { clearTimeout(timer); m.error ? rej(new Error(method + ' ' + JSON.stringify(m.error))) : res(m.result); });
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const goto = async (page) => {
  console.error('[goto]', page);
  const [pagePath, pageHash] = page.split('#');
  await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(pagePath) + (pageHash ? '#' + pageHash : '') });
  for (let i = 0; i < 80; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; }
  await sleep(900);
  console.error('[loaded]', page);
};
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64')); };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 960, deviceScaleFactor: 1, mobile: false });
const report = { checks: {}, errors: {} };

/* 1. 模型页：单位组装（四科切换、配方组装、自由组合、3D 跳转链接） */
await goto('模型演示.html#units-chem');
report.checks.modelLoaded = await evaluate(`!!window.LabUnits && !!window.LabUnitsView && !!window.ModelLab && !!document.getElementById('modelTabUnits') && !!document.getElementById('modelUnits')`);
await sleep(500);
report.checks.modelOpen = await evaluate(`(function(){
  return {
    tabOn:document.getElementById('modelTabUnits').classList.contains('on'),
    panelShown:getComputedStyle(document.getElementById('modelUnits')).display!=='none',
    viewHidden:getComputedStyle(document.getElementById('modelView')).display==='none',
    subjectOn:(document.querySelector('.lu-subjects button.on')||{}).textContent||'',
    unitCount:document.querySelectorAll('#model-units-host .lu-unit').length,
    recipeCount:document.querySelectorAll('#model-units-host .lu-recipe-tabs button').length,
    compareChips:document.querySelectorAll('#model-units-host .lu-compare-chips button').length,
    kitLink:(document.querySelector('#model-units-host .lu-ext-links a')||{}).getAttribute?document.querySelector('#model-units-host .lu-ext-links a').getAttribute('href'):''
  };
})()`);
await evaluate(`document.querySelector('#model-units-host [data-lu-action="auto"]').click(); 1`);
await sleep(250);
report.checks.modelChemAuto = await evaluate(`(function(){
  var verdict=document.querySelector('#model-units-host [data-lu-verdict]').textContent;
  var tokens=document.querySelectorAll('#model-units-host .lu-workspace .lu-token:not(.bond)').length;
  return { verdict:verdict, ok:verdict.includes('组装成功'), tokens:tokens };
})()`);
await shot('units-model-chem-h2o.png');
/* 化学自由组合 */
await evaluate(`document.querySelector('#model-units-host [data-lu-recipe="chem-free"]').click(); 1`);
await sleep(200);
for (const id of ['chem-C','chem-H','chem-O']) { await evaluate(`document.querySelector('#model-units-host [data-lu-unit="${id}"]').click(); 1`); await sleep(80); }
report.checks.modelChemFree = await evaluate(`(function(){ return { verdict:document.querySelector('#model-units-host [data-lu-verdict]').textContent, tokens:document.querySelectorAll('#model-units-host .lu-workspace .lu-token:not(.bond)').length }; })()`);
await evaluate(`document.querySelector('#model-units-host [data-lu-remove="chem-C"]').click(); 1`);
await sleep(150);
report.checks.modelChemRemove = await evaluate(`document.querySelector('#model-units-host [data-lu-verdict]').textContent`);
/* 切到生物：配方 + 对比卡 */
await evaluate(`document.querySelector('#model-units-host [data-lu-subject="bio"]').click(); 1`);
await sleep(250);
for (let i = 0; i < 4; i++) { await evaluate(`document.querySelector('#model-units-host [data-lu-unit="bio-amino"]').click(); 1`); await sleep(80); }
report.checks.modelBioProtein = await evaluate(`(function(){ return { verdict:document.querySelector('#model-units-host [data-lu-verdict]').textContent, units:document.querySelectorAll('#model-units-host .lu-unit').length, cards:document.querySelectorAll('#model-units-host .lu-bio-cards .lu-bio-card').length, subject:(document.querySelector('#model-units-host .lu-subjects button.on')||{}).textContent||'' }; })()`);
await evaluate(`document.querySelectorAll('#model-units-host [data-lu-compare]')[2].click(); 1`);
await sleep(200);
report.checks.modelBioCompare = await evaluate(`(function(){ var cards=document.querySelectorAll('#model-units-host .lu-bio-card'); return { cards:cards.length, text:document.getElementById('model-units-host').textContent.includes('脱氧核糖'), verdict:document.querySelector('#model-units-host .lu-cmp-verdict').textContent.slice(0,40) }; })()`);
await shot('units-model-bio-compare.png');
/* 记入全真实验室记录 → 在生物页验证同一 localStorage 可读到 */
await evaluate(`document.querySelector('#model-units-host [data-lu-action="record3d"]').click(); 1`);
await sleep(250);
report.checks.modelBridgeRecord = await evaluate(`(function(){
  var recs=window.LabDataBridge?LabDataBridge.records3D():[];
  var r=recs[0]||{};
  return { count:recs.length, source:r.source, subject:r.subject, station:r.stationId, experiment:r.experiment, summary:r.summary, msg:(document.querySelector('#model-units-host [data-lu-bridge-msg]')||{}).textContent||'' };
})()`);
/* 切到数学：函数家族配方 */
await evaluate(`document.querySelector('#model-units-host [data-lu-subject="math"]').click(); 1`);
await sleep(200);
await evaluate(`document.querySelector('#model-units-host [data-lu-recipe="math-exp-log"]').click(); document.querySelector('#model-units-host [data-lu-action="auto"]').click(); 1`);
await sleep(200);
report.checks.modelMath = await evaluate(`(function(){ var links=Array.from(document.querySelectorAll('#model-units-host .lu-ext-links a')).map(function(a){return a.getAttribute('href');}); return { verdict:document.querySelector('#model-units-host [data-lu-verdict]').textContent, units:document.querySelectorAll('#model-units-host .lu-unit').length, links:links }; })()`);

/* 2. 生物页：单位组装与对比（锁生物 + BioTabs） */
await goto('生物演示.html#units');
report.checks.bioOpen = await evaluate(`(function(){
  return {
    loaded:!!window.LabUnits && !!window.LabUnitsView && !!window.BioUnits && !!window.BioTabs,
    tabOn:document.querySelector('.subtab[data-bio="units"]').classList.contains('on'),
    panelShown:getComputedStyle(document.getElementById('bio-units')).display!=='none',
    otherShown:Array.from(document.querySelectorAll('#view-bio > div[id^="bio-"]')).filter(function(el){ return el.id!=='bio-units' && getComputedStyle(el).display!=='none'; }).length,
    hostUnits:document.querySelectorAll('#bio-units-host .lu-unit').length,
    subjects:document.querySelectorAll('#bio-units-host .lu-subjects button').length,
    compares:document.querySelectorAll('#bio-units-host .lu-compare-chips button').length,
    cards:document.querySelectorAll('#bio-units-host .lu-bio-card').length,
    bioTabs:window.BioTabs?window.BioTabs.ids():[],
    bridgeLoaded:!!window.LabDataBridge,
    bridgeLine:(document.querySelector('#bio-units-host .lu-bridge .lu-note')||{}).textContent||'',
    bridgeRecords:(window.LabDataBridge?LabDataBridge.records3D().length:-1)
  };
})()`);
await evaluate(`document.querySelector('#bio-units-host [data-lu-recipe="bio-protein"]').click(); document.querySelector('#bio-units-host [data-lu-action="auto"]').click(); 1`);
await sleep(250);
report.checks.bioProteinAuto = await evaluate(`(function(){ var v=document.querySelector('#bio-units-host [data-lu-verdict]').textContent; return { verdict:v, ok:v.includes('组装成功'), tokens:document.querySelectorAll('#bio-units-host .lu-workspace .lu-token:not(.bond)').length }; })()`);
await evaluate(`document.querySelector('#bio-units-host [data-lu-compare="bio-cmp-dna-rna"]').click(); 1`);
await sleep(200);
report.checks.bioDnaRna = await evaluate(`(function(){ var t=document.getElementById('bio-units-host').textContent; return { cards:document.querySelectorAll('#bio-units-host .lu-bio-card').length, deoxy:t.includes('脱氧核糖'), uracil:t.includes('U'), verdict:document.querySelector('#bio-units-host .lu-cmp-verdict').textContent.slice(0,50) }; })()`);
await shot('units-bio-compare.png');
/* 切去别的生物 tab 再回来：面板隐藏/恢复，状态保留 */
await evaluate(`document.querySelector('.subtab[data-bio="microscope"]').click(); 1`);
await sleep(300);
report.checks.bioSwitchAway = await evaluate(`(function(){ return { unitsHidden:getComputedStyle(document.getElementById('bio-units')).display==='none', unitsTabOn:document.querySelector('.subtab[data-bio="units"]').classList.contains('on'), microscopeShown:getComputedStyle(document.getElementById('bio-microscope')).display!=='none' }; })()`);
await evaluate(`document.querySelector('.subtab[data-bio="units"]').click(); 1`);
await sleep(300);
report.checks.bioSwitchBack = await evaluate(`(function(){ return { panelShown:getComputedStyle(document.getElementById('bio-units')).display!=='none', verdict:document.querySelector('#bio-units-host [data-lu-verdict]').textContent, cards:document.querySelectorAll('#bio-units-host .lu-bio-card').length }; })()`);

/* 3. 化学页：嵌入标签 + 原面板切换 + 组装 */
await goto('化学演示.html#units');
report.checks.chemEmbed = await evaluate(`(function(){
  return {
    embed:!!window.LabUnitsEmbed && window.LabUnitsEmbed.subject==='chem',
    tabExists:!!document.getElementById('chem-tab-units'),
    tabOn:document.getElementById('chem-tab-units').classList.contains('on'),
    panelShown:getComputedStyle(document.getElementById('chem-units')).display!=='none',
    benchShown:getComputedStyle(document.getElementById('chem-bench')).display!=='none',
    allChemPanels:Array.from(document.querySelectorAll('#view-chem > div[id^="chem-"]')).filter(function(el){ return getComputedStyle(el).display!=='none'; }).map(function(el){return el.id;}),
    hostUnits:document.querySelectorAll('#chem-units-host .lu-unit').length,
    hostRecipes:document.querySelectorAll('#chem-units-host .lu-recipe-tabs button').length
  };
})()`);
await evaluate(`document.querySelector('#chem-units-host [data-lu-recipe="chem-h2o"]').click(); document.querySelector('#chem-units-host [data-lu-action="auto"]').click(); 1`);
await sleep(250);
report.checks.chemAuto = await evaluate(`(function(){ var v=document.querySelector('#chem-units-host [data-lu-verdict]').textContent; return { verdict:v, ok:v.includes('组装成功'), formula:(document.querySelector('#chem-units-host .lu-formula')||{}).textContent||'' }; })()`);
await shot('units-chem-h2o.png');
await evaluate(`document.querySelector('[data-chem="bench"]').click(); 1`);
await sleep(300);
report.checks.chemSwitchAway = await evaluate(`(function(){ return { unitsHidden:getComputedStyle(document.getElementById('chem-units')).display==='none', benchShown:getComputedStyle(document.getElementById('chem-bench')).display!=='none', unitsTabOn:document.getElementById('chem-tab-units').classList.contains('on') }; })()`);
await evaluate(`document.getElementById('chem-tab-units').click(); 1`);
await sleep(300);
report.checks.chemSwitchBack = await evaluate(`(function(){ return { panelShown:getComputedStyle(document.getElementById('chem-units')).display!=='none', benchShown:getComputedStyle(document.getElementById('chem-bench')).display!=='none', benchInline:document.getElementById('chem-bench').style.display, benchComputed:getComputedStyle(document.getElementById('chem-bench')).display, unitsInline:document.getElementById('chem-units').style.display }; })()`);
await evaluate(`window.LabUnitsEmbed.activate(); 1`);
await sleep(200);
report.checks.chemDebugReactivate = await evaluate(`(function(){ return { benchShown:getComputedStyle(document.getElementById('chem-bench')).display!=='none', benchInline:document.getElementById('chem-bench').style.display }; })()`);

/* 4. 物理页：嵌入标签 + 原面板切换 + 伏安法组装 */
await goto('物理演示.html#units');
report.checks.phyEmbed = await evaluate(`(function(){
  return {
    embed:!!window.LabUnitsEmbed && window.LabUnitsEmbed.subject==='phy',
    tabOn:document.getElementById('phy-tab-units').classList.contains('on'),
    panelShown:getComputedStyle(document.getElementById('phy-units')).display!=='none',
    inclineShown:getComputedStyle(document.getElementById('phy-incline')).display!=='none',
    visiblePhys:Array.from(document.querySelectorAll('#view-phy > div[id^="phy-"]')).filter(function(el){ return getComputedStyle(el).display!=='none'; }).map(function(el){return el.id;}),
    hostUnits:document.querySelectorAll('#phy-units-host .lu-unit').length,
    hostRecipes:document.querySelectorAll('#phy-units-host .lu-recipe-tabs button').length
  };
})()`);
await evaluate(`document.querySelector('#phy-units-host [data-lu-recipe="phy-ohm-law"]').click(); document.querySelector('#phy-units-host [data-lu-action="auto"]').click(); 1`);
await sleep(250);
report.checks.phyAuto = await evaluate(`(function(){ var v=document.querySelector('#phy-units-host [data-lu-verdict]').textContent; return { verdict:v, ok:v.includes('组装成功'), tokens:document.querySelectorAll('#phy-units-host .lu-workspace .lu-token:not(.bond)').length, formula:(document.querySelector('#phy-units-host .lu-formula')||{}).textContent||'' }; })()`);
await shot('units-phy-ohm-law.png');
await evaluate(`document.querySelector('[data-phy="incline"]').click(); 1`);
await sleep(300);
report.checks.phySwitchAway = await evaluate(`(function(){ return { unitsHidden:getComputedStyle(document.getElementById('phy-units')).display==='none', inclineShown:getComputedStyle(document.getElementById('phy-incline')).display!=='none', unitsTabOn:document.getElementById('phy-tab-units').classList.contains('on') }; })()`);
await evaluate(`document.getElementById('phy-tab-units').click(); 1`);
await sleep(300);
report.checks.phySwitchBack = await evaluate(`(function(){ return { panelShown:getComputedStyle(document.getElementById('phy-units')).display!=='none', inclineShown:getComputedStyle(document.getElementById('phy-incline')).display!=='none', inclineInline:document.getElementById('phy-incline').style.display, inclineComputed:getComputedStyle(document.getElementById('phy-incline')).display, unitsInline:document.getElementById('phy-units').style.display, hash:location.hash }; })()`);
await evaluate(`window.LabUnitsEmbed.activate(); 1`);
await sleep(200);
report.checks.phyDebugReactivate = await evaluate(`(function(){ return { inclineShown:getComputedStyle(document.getElementById('phy-incline')).display!=='none', inclineInline:document.getElementById('phy-incline').style.display }; })()`);

/* 5. 刷新后本机记忆恢复（物理：伏安法配方仍在） */
await evaluate(`location.reload(); 1`);
await sleep(1500);
report.checks.phyReload = await evaluate(`(function(){ return { tabOn:document.getElementById('phy-tab-units')&&document.getElementById('phy-tab-units').classList.contains('on'), panelShown:getComputedStyle(document.getElementById('phy-units')).display!=='none', verdict:document.querySelector('#phy-units-host [data-lu-verdict]').textContent, tokens:document.querySelectorAll('#phy-units-host .lu-workspace .lu-token:not(.bond)').length }; })()`);

const C = report.checks;
report.pass = C.modelLoaded && C.modelOpen.tabOn && C.modelOpen.panelShown && C.modelOpen.viewHidden
  && C.modelOpen.subjectOn.includes('化学') && C.modelOpen.unitCount === 12 && C.modelOpen.recipeCount === 9 && C.modelOpen.compareChips === 4
  && C.modelOpen.kitLink.includes('#kit-h2o')
  && C.modelChemAuto.ok && C.modelChemAuto.tokens === 3
  && C.modelChemFree.verdict.includes('自由组合完成') && C.modelChemFree.tokens === 3
  && C.modelChemRemove.includes('自由组合完成') && !C.modelChemRemove.includes('C×')
  && C.modelBioProtein.verdict.includes('组装成功') && C.modelBioProtein.units === 15 && C.modelBioProtein.cards === 6 && C.modelBioProtein.subject.includes('生物')
  && C.modelBioCompare.cards === 5 && C.modelBioCompare.text && C.modelBioCompare.verdict.includes('五碳糖')
  && C.modelBridgeRecord.count === 1 && C.modelBridgeRecord.source === 'lab-units' && C.modelBridgeRecord.subject === 'SW' && C.modelBridgeRecord.station === 'micro' && C.modelBridgeRecord.summary.includes('氨基酸') && C.modelBridgeRecord.msg.includes('已写入全真实验室记录')
  && C.modelMath.verdict.includes('组装成功') && C.modelMath.units === 8 && C.modelMath.links.some((h) => h.includes('数学演示.html#family'))
  && C.bioOpen.tabOn && C.bioOpen.panelShown && C.bioOpen.otherShown === 0 && C.bioOpen.hostUnits === 15 && C.bioOpen.subjects === 0 && C.bioOpen.compares === 5 && C.bioOpen.cards >= 5
  && C.bioOpen.bioTabs.includes('units') && C.bioOpen.bridgeLoaded && C.bioOpen.bridgeRecords === 1 && C.bioOpen.bridgeLine.includes('3D 记录 1 条')
  && C.bioProteinAuto.ok && C.bioProteinAuto.tokens === 4
  && C.bioDnaRna.cards === 5 && C.bioDnaRna.deoxy && C.bioDnaRna.uracil
  && C.bioSwitchAway.unitsHidden && !C.bioSwitchAway.unitsTabOn && C.bioSwitchAway.microscopeShown
  && C.bioSwitchBack.panelShown && C.bioSwitchBack.verdict.includes('组装成功') && C.bioSwitchBack.cards >= 5
  && C.chemEmbed.embed && C.chemEmbed.tabExists && C.chemEmbed.tabOn && C.chemEmbed.panelShown && !C.chemEmbed.benchShown && C.chemEmbed.allChemPanels.join(',') === 'chem-units' && C.chemEmbed.hostUnits === 12 && C.chemEmbed.hostRecipes === 9
  && C.chemAuto.ok && C.chemAuto.formula === 'H₂O'
  && C.chemSwitchAway.unitsHidden && C.chemSwitchAway.benchShown && !C.chemSwitchAway.unitsTabOn
  && C.chemSwitchBack.panelShown && C.chemSwitchBack.benchShown === false
  && C.phyEmbed.embed && C.phyEmbed.tabOn && C.phyEmbed.panelShown && !C.phyEmbed.inclineShown && C.phyEmbed.visiblePhys.join(',') === 'phy-units' && C.phyEmbed.hostUnits === 19 && C.phyEmbed.hostRecipes === 7
  && C.phyAuto.ok && C.phyAuto.tokens === 11 && C.phyAuto.formula.includes('R = U / I')
  && C.phySwitchAway.unitsHidden && C.phySwitchAway.inclineShown && !C.phySwitchAway.unitsTabOn
  && C.phySwitchBack.panelShown && C.phySwitchBack.inclineShown === false
  && C.phyReload.tabOn && C.phyReload.panelShown && C.phyReload.verdict.includes('组装成功') && C.phyReload.tokens === 11;
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
report.pass = report.pass && report.errors.exceptions.length === 0 && report.errors.consoleErrors.length === 0 && report.errors.logErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'edge-smoke-lab-units.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1200);
