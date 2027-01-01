import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2]);
const APP = path.resolve(LAB, '..', '..');
const OUT = path.resolve(process.argv[3]);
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
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(fs.readFileSync(fp));
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch { /* ignore */ } }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 11400 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-particle-link-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1320', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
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
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1320, deviceScaleFactor: 1, mobile: false });

const report = { page: '物理演示.html#selector', checks: {}, defaultToMass: {}, blocked: {}, tunedToMass: {}, massToCyclo: {}, alphaToCyclo: {}, backLink: {}, narrow: {}, errors: {}, pass: false };
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#selector' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1800);
const stateEval = `(function(){
  function tab(){ var b=document.querySelector('.subtab[data-phy].on'); return b?b.getAttribute('data-phy'):''; }
  function txt(id){ var e=document.getElementById(id); return e?e.textContent.trim():null; }
  function bar(id){ var b=document.querySelector('.pl-bar[data-pl-bar="'+id+'"]'); if(!b) return null; var s=b.querySelector('[data-pl-summary]'), n=b.querySelector('[data-pl-note]'); return {summary:s?s.textContent.trim():'',note:n?n.textContent.trim():'',incoming:b.classList.contains('pl-incoming'),rect:(function(){ var r=b.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right)}; })(),overflow:b.scrollWidth>b.clientWidth+1}; }
  function btn(id){ var e=document.getElementById(id); if(!e) return null; var r=e.getBoundingClientRect(); return {disabled:!!e.disabled,aria:e.getAttribute('aria-disabled'),text:e.textContent.trim(),w:Math.round(r.width),h:Math.round(r.height)}; }
  function sticky(){ var s=document.getElementById('labSticky'); var n=document.querySelector('.lnote-fixed'); function info(e){ if(!e) return null; var cs=getComputedStyle(e), r=e.getBoundingClientRect(); return {shown:cs.display!=='none'&&cs.visibility!=='hidden',hidden:!!e.hidden,pos:cs.position,w:Math.round(r.width),h:Math.round(r.height)}; } return {sticky:info(s),note:info(n)}; }
  function panelBox(id){ var e=document.getElementById('phy-'+id); if(!e) return null; var r=e.getBoundingClientRect(); return {display:getComputedStyle(e).display,w:Math.round(r.width),overflow:e.scrollWidth>e.clientWidth+1}; }
  return {
    tab:tab(), linked:!!(window.LabParticleLink&&LabParticleLink.VERSION==='1.0.0'&&LabParticleLink.isBound&&LabParticleLink.isBound()),
    cycloVersion:window.PhyCyclo?PhyCyclo.VERSION:null,
    bars:document.querySelectorAll('.pl-bar').length,
    barSelector:bar('selector'), barMass:bar('mass'), barCyclo:bar('cyclo'),
    btnSendMass:btn('ssSendMass'), btnSendCyclo:btn('msSendCyclo'), btnBackMass:btn('msBackSelector'), btnCyBackMass:btn('cyBackMass'), btnCyBackSel:btn('cyBackSelector'),
    panels:{selector:panelBox('selector'),mass:panelBox('mass'),cyclo:panelBox('cyclo')},
    sticky:sticky(),
    selector:{ion:PhySelector.state.ion,pass:PhySelector.state.result?PhySelector.state.result.pass:null,v5:PhySelector.state.v5,E:PhySelector.state.E,B1:PhySelector.state.B1,v0_5:PhySelector.state.result?PhySelector.state.result.v0_5:null},
    mass:{ion:PhyMass.state.ion,U:PhyMass.state.U,B:PhyMass.state.B,uVal:txt('msUVal'),bVal:txt('msBVal'),ionText:txt('msMIon')},
    cyclo:{particle:PhyCyclo.state.particle,B:PhyCyclo.state.B,R:PhyCyclo.state.R,U:PhyCyclo.state.U,pText:txt('cyMParticle'),bVal:txt('cyBVal'),f:txt('cyMF'),ek:txt('cyMEk'),tritonOn:!!(document.querySelector('#phy-cyclo [data-cy-part="triton"]')&&document.querySelector('#phy-cyclo [data-cy-part="triton"]').classList.contains('on'))}
  };
})()`;

report.checks = await evaluate(stateEval);
assert(report.checks.linked && report.checks.bars === 3, '链路模型未就绪或未注入 3 条');
assert(report.checks.tab === 'selector' && report.checks.panels.selector.display !== 'none', '初始页签应为 selector');
assert(report.checks.barSelector && report.checks.barSelector.summary.includes('v₀=E/B₁') && report.checks.btnSendMass && !report.checks.btnSendMass.disabled, '选择器条或送入按钮异常');
assert(report.checks.sticky.sticky && report.checks.sticky.sticky.shown && report.checks.sticky.sticky.pos === 'fixed', '实验便签不是 fixed');
assert(report.checks.sticky.note && report.checks.sticky.note.shown && report.checks.sticky.note.pos === 'fixed', '实时便签不是 fixed');
await evaluate(`(document.getElementById('phy-selector').scrollIntoView({block:'start'}), window.scrollBy(0,-120), 1)`);
await sleep(250);
await shotTo('particle-link-selector-initial.png');

report.defaultToMass = await evaluate(`(function(){
  document.getElementById('ssSendMass').click();
  return new Promise(function(resolve){
    setTimeout(function(){
      var b=document.querySelector('.pl-bar[data-pl-bar="mass"]'), n=b?b.querySelector('[data-pl-note]'):null;
      resolve({tab:(document.querySelector('.subtab[data-phy].on')||{getAttribute:function(){return ''}}).getAttribute('data-phy'),panel:getComputedStyle(document.getElementById('phy-mass')).display,ion:PhyMass.state.ion,U:PhyMass.state.U,B:PhyMass.state.B,uVal:document.getElementById('msUVal').textContent,ionText:document.getElementById('msMIon').textContent,note:n?n.textContent:'',incoming:b?b.classList.contains('pl-incoming'):false,flash:document.getElementById('msState').classList.contains('pl-flash'),sendCyclo:(function(){var e=document.getElementById('msSendCyclo'); return e?{w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height)}:null;})()});
    },350);
  });
})()`);
assert(report.defaultToMass.tab === 'mass' && report.defaultToMass.ion === 'h' && report.defaultToMass.U === 500 && report.defaultToMass.B === 0.5, '默认选择器送入质谱仪参数异常');
assert(report.defaultToMass.note.includes('已带入') && report.defaultToMass.note.includes('钳制到 U=500 V'), '默认钳制提示缺失');
assert(report.defaultToMass.incoming && report.defaultToMass.flash, '到达动效类未挂上');
await sleep(150);
await shotTo('particle-link-mass-from-default.png');

report.blocked = await evaluate(`(function(){
  document.getElementById('msBackSelector').click();
  return new Promise(function(resolve){
    setTimeout(function(){
      var v=document.getElementById('ssV'); v.value='3'; v.dispatchEvent(new Event('input',{bubbles:true}));
      setTimeout(function(){
        var b=document.querySelector('.pl-bar[data-pl-bar="selector"]'), n=b?b.querySelector('[data-pl-note]'):null, btn=document.getElementById('ssSendMass');
        var before=(document.querySelector('.subtab[data-phy].on')||{getAttribute:function(){return ''}}).getAttribute('data-phy');
        btn.click();
        setTimeout(function(){
          var after=(document.querySelector('.subtab[data-phy].on')||{getAttribute:function(){return ''}}).getAttribute('data-phy');
          resolve({tabBefore:before,tabAfter:after,pass:PhySelector.state.result?PhySelector.state.result.pass:null,code:PhySelector.state.result?PhySelector.state.result.code:null,disabled:btn.disabled,aria:btn.getAttribute('aria-disabled'),note:n?n.textContent:'',massIon:PhyMass.state.ion,massU:PhyMass.state.U});
        },180);
      },220);
    },250);
  });
})()`);
assert(report.blocked.tabBefore === 'selector' && report.blocked.tabAfter === 'selector', '未通过时不应跳转');
assert(report.blocked.pass === false && report.blocked.disabled === true && report.blocked.note.includes('被极板截获'), '未通过禁用与提示异常');
await shotTo('particle-link-selector-blocked.png');

report.tunedToMass = await evaluate(`(function(){
  var e=document.getElementById('ssE'), b1=document.getElementById('ssB1'), v=document.getElementById('ssV');
  e.value='60'; e.dispatchEvent(new Event('input',{bubbles:true}));
  b1.value='0.12'; b1.dispatchEvent(new Event('input',{bubbles:true}));
  v.value='5'; v.dispatchEvent(new Event('input',{bubbles:true}));
  return new Promise(function(resolve){
    setTimeout(function(){
      var r=PhySelector.state.result, btn=document.getElementById('ssSendMass'), bar=document.querySelector('.pl-bar[data-pl-bar="selector"]'), note=bar?bar.querySelector('[data-pl-note]').textContent:'';
      var before={pass:r?r.pass:null,v0_5:r?r.v0_5:null,disabled:btn.disabled,note:note};
      btn.click();
      setTimeout(function(){
        var b=document.querySelector('.pl-bar[data-pl-bar="mass"]'), n=b?b.querySelector('[data-pl-note]').textContent:'';
        resolve({before:before,tab:(document.querySelector('.subtab[data-phy].on')||{getAttribute:function(){return ''}}).getAttribute('data-phy'),ion:PhyMass.state.ion,U:PhyMass.state.U,B:PhyMass.state.B,uVal:document.getElementById('msUVal').textContent,note:n});
      },350);
    },280);
  });
})()`);
assert(report.tunedToMass.before.pass === true && report.tunedToMass.before.disabled === false, '调平后选择器应通过');
assert(report.tunedToMass.tab === 'mass' && report.tunedToMass.U === 1300 && report.tunedToMass.B === 0.5, '调平后送入质谱仪应取 1300 V / 保持 0.5 T');
assert(report.tunedToMass.note.includes('最近格点 U=1300 V') && report.tunedToMass.note.includes('偏差 0.18%'), '格点提示异常');
await sleep(150);
await shotTo('particle-link-mass-from-tuned.png');

report.massToCyclo = await evaluate(`(function(){
  document.querySelector('#phy-mass [data-ms-ion="t"]').click();
  var b=document.getElementById('msB'); b.value='0.25'; b.dispatchEvent(new Event('input',{bubbles:true}));
  return new Promise(function(resolve){
    setTimeout(function(){
      var bar=document.querySelector('.pl-bar[data-pl-bar="mass"]'), note=bar?bar.querySelector('[data-pl-note]').textContent:'';
      document.getElementById('msSendCyclo').click();
      setTimeout(function(){
        var cb=document.querySelector('.pl-bar[data-pl-bar="cyclo"]'), cn=cb?cb.querySelector('[data-pl-note]').textContent:'';
        resolve({massIon:PhyMass.state.ion,massB:PhyMass.state.B,massNoteCleared:!note.includes('已带入'),tab:(document.querySelector('.subtab[data-phy].on')||{getAttribute:function(){return ''}}).getAttribute('data-phy'),particle:PhyCyclo.state.particle,B:PhyCyclo.state.B,R:PhyCyclo.state.R,U:PhyCyclo.state.U,pText:document.getElementById('cyMParticle').textContent,bVal:document.getElementById('cyBVal').textContent,f:document.getElementById('cyMF').textContent,ek:document.getElementById('cyMEk').textContent,tritonOn:document.querySelector('#phy-cyclo [data-cy-part="triton"]').classList.contains('on'),note:cn,incoming:cb?cb.classList.contains('pl-incoming'):false,flash:document.getElementById('cyState').classList.contains('pl-flash')});
      },350);
    },260);
  });
})()`);
assert(report.massToCyclo.massIon === 't' && report.massToCyclo.massB === 0.25, '质谱仪手动改参数未生效');
assert(report.massToCyclo.tab === 'cyclo' && report.massToCyclo.particle === 'triton' && report.massToCyclo.B === 0.4, '回旋加速器应带入氚核且 B 钳制到 0.4 T');
assert(report.massToCyclo.tritonOn && report.massToCyclo.pText.includes('氚核') && report.massToCyclo.note.includes('已钳制') && report.massToCyclo.note.includes('氚核 ³H⁺'), '氚核按钮/钳制说明异常');
assert(report.massToCyclo.note.includes('f=2.03 MHz') && report.massToCyclo.note.includes('Ekmax=0.64 MeV') && report.massToCyclo.note.includes('U=100 kV') && report.massToCyclo.U === 100, '回旋预测值或 U 保留异常');
assert(report.massToCyclo.incoming && report.massToCyclo.flash, '回旋到达动效类未挂上');
await sleep(150);
await shotTo('particle-link-cyclo-triton-clamped.png');

report.alphaToCyclo = await evaluate(`(function(){
  document.getElementById('cyBackMass').click();
  return new Promise(function(resolve){
    setTimeout(function(){
      document.querySelector('#phy-mass [data-ms-ion="alpha"]').click();
      var b=document.getElementById('msB'); b.value='0.8'; b.dispatchEvent(new Event('input',{bubbles:true}));
      setTimeout(function(){
        document.getElementById('msSendCyclo').click();
        setTimeout(function(){
          var cb=document.querySelector('.pl-bar[data-pl-bar="cyclo"]'), cn=cb?cb.querySelector('[data-pl-note]').textContent:'';
          resolve({tab:(document.querySelector('.subtab[data-phy].on')||{getAttribute:function(){return ''}}).getAttribute('data-phy'),particle:PhyCyclo.state.particle,B:PhyCyclo.state.B,pText:document.getElementById('cyMParticle').textContent,f:document.getElementById('cyMF').textContent,ek:document.getElementById('cyMEk').textContent,note:cn,alphaOn:document.querySelector('#phy-cyclo [data-cy-part="alpha"]').classList.contains('on')});
        },350);
      },260);
    },220);
  });
})()`);
assert(report.alphaToCyclo.particle === 'alpha' && report.alphaToCyclo.B === 0.8 && report.alphaToCyclo.alphaOn, 'α 带入回旋参数异常');
assert(report.alphaToCyclo.note.includes('同磁场 B=0.80 T') && !report.alphaToCyclo.note.includes('已钳制'), 'α 同场提示异常');
await sleep(150);
await shotTo('particle-link-cyclo-alpha.png');

report.backLink = await evaluate(`(function(){
  document.getElementById('cyBackSelector').click();
  return new Promise(function(resolve){
    setTimeout(function(){
      var b=document.querySelector('.pl-bar[data-pl-bar="selector"]');
      resolve({tab:(document.querySelector('.subtab[data-phy].on')||{getAttribute:function(){return ''}}).getAttribute('data-phy'),panel:getComputedStyle(document.getElementById('phy-selector')).display,ion:PhySelector.state.ion,E:PhySelector.state.E,B1:PhySelector.state.B1,v5:PhySelector.state.v5,pass:PhySelector.state.result?PhySelector.state.result.pass:null,note:b?b.querySelector('[data-pl-note]').textContent:''});
    },260);
  });
})()`);
assert(report.backLink.tab === 'selector' && report.backLink.panel !== 'none' && report.backLink.E === 60 && report.backLink.B1 === 0.12 && report.backLink.v5 === 5 && report.backLink.pass === true, '回看选择器状态未保留');

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: true });
await sleep(600);
await evaluate(`(function(){ var b=document.querySelector('.pl-bar[data-pl-bar="selector"]'); window.scrollTo(0, Math.max(0, b.getBoundingClientRect().top + window.scrollY - 235)); return 1; })()`);
await sleep(250);
report.narrow = await evaluate(`(function(){
  function box(id){ var b=document.querySelector('.pl-bar[data-pl-bar="'+id+'"]'); if(!b) return null; var r=b.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right),overflow:b.scrollWidth>b.clientWidth+1}; }
  function sticky(){ var s=document.getElementById('labSticky'), n=document.querySelector('.lnote-fixed'); function info(e){ if(!e) return null; var cs=getComputedStyle(e), r=e.getBoundingClientRect(); return {hidden:!!e.hidden,shown:cs.display!=='none'&&cs.visibility!=='hidden',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height)}; } return {sticky:info(s),note:info(n)}; }
  var p=document.getElementById('phy-selector');
  return {innerW:window.innerWidth,bar:box('selector'),panelOverflow:p.scrollWidth>p.clientWidth+1,docOverflow:document.documentElement.scrollWidth>window.innerWidth+1,sticky:sticky()};
})()`);
assert(report.narrow.innerW === 390 && report.narrow.bar && report.narrow.bar.right <= 391 && !report.narrow.bar.overflow && !report.narrow.panelOverflow, '390 窄屏条形溢出');
assert(report.narrow.sticky.sticky && report.narrow.sticky.sticky.pos === 'fixed' && report.narrow.sticky.note && report.narrow.sticky.note.pos === 'fixed', '390 窄屏便签不是 fixed');
await shotTo('particle-link-narrow-390.png');

report.errors = { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors };
assert(events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0, '浏览器控制台有错误');
report.pass = true;
fs.writeFileSync(path.join(RESULT_DIR, 'phy-particle-link-smoke.json'), JSON.stringify(report, null, 2));
console.log('PASS particle-link smoke');
console.log(JSON.stringify({ defaultClamp: report.defaultToMass.note, tuned: report.tunedToMass.note, tritonClamp: report.massToCyclo.note, alpha: report.alphaToCyclo.note, narrowBar: report.narrow.bar, sticky: report.narrow.sticky }, null, 2));
try { ws.close(); } catch { /* ignore */ }
edge.kill();
server.close();
await sleep(200);
try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ }
