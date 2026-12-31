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
const PROFILE = path.join(os.tmpdir(), 'edge-wave-link-' + Date.now());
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

const report = { page: '物理演示.html#spectrum', checks: {}, spectrumToComm: {}, commToSpectrum: {}, spectrumToOsc: {}, oscToSpectrum: {}, clamp: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#spectrum' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1800);

report.checks = await evaluate(`(function(){
  function btn(id){ var e=document.getElementById(id); if(!e) return null; var r=e.getBoundingClientRect(); var cs=getComputedStyle(e); return {text:e.textContent.trim(),w:Math.round(r.width),h:Math.round(r.height),shown:cs.display!=='none'&&cs.visibility!=='hidden'}; }
  function tab(){ var b=document.querySelector('.subtab[data-phy].on'); return b?b.getAttribute('data-phy'):''; }
  return {
    hasAll: !!(window.LabWaveLink && window.PhySpectrum && window.PhyComm && window.PhyOsc && window.LabWaveLink.VERSION==='1.0.0'),
    tab: tab(),
    panel: getComputedStyle(document.getElementById('phy-spectrum')).display,
    buttons: { spOpenComm: btn('spOpenComm'), spOpenOsc: btn('spOpenOsc'), cmToSpectrum: btn('cmToSpectrum'), ocToSpectrum: btn('ocToSpectrum') },
    sticky: (function(){ var s=document.getElementById('labSticky'); if(!s) return null; var cs=getComputedStyle(s); var r=s.getBoundingClientRect(); return {shown:cs.display!=='none'&&cs.visibility!=='hidden',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height)}; })(),
    note: (function(){ var n=document.querySelector('.lnote-fixed'); if(!n) return null; var cs=getComputedStyle(n); var r=n.getBoundingClientRect(); return {shown:!n.hidden&&cs.display!=='none',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height)}; })()
  };
})()`);
await evaluate(`(document.getElementById('phy-spectrum').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(300);
await shotTo('wave-link-spectrum-initial.png');

report.spectrumToComm = await evaluate(`(function(){
  document.querySelector('#phy-spectrum [data-sp-preset="am"]').click();
  var before={logf:PhySpectrum.state.logf,freq:document.getElementById('spMFreq').textContent};
  document.getElementById('spOpenComm').click();
  return new Promise(function(resolve){
    setTimeout(function(){
      var tab=document.querySelector('.subtab[data-phy].on');
      resolve({before:before,tab:tab?tab.getAttribute('data-phy'):'',panel:getComputedStyle(document.getElementById('phy-comm')).display,fc:PhyComm.state.fc,ft:PhyComm.state.ft,state:document.getElementById('cmState').textContent,warn:document.getElementById('cmWarn').textContent,mFc:document.getElementById('cmMFc').textContent,wavelength:document.getElementById('cmMLambda').textContent,saveMsg:document.getElementById('spSaveMsg').textContent,flash:document.getElementById('cmState').classList.contains('wl-flash')});
    },350);
  });
})()`);
await sleep(200);
await shotTo('wave-link-comm-from-spectrum.png');

report.commToSpectrum = await evaluate(`(function(){
  var fc=document.getElementById('cmFc');
  fc.value='1200'; fc.dispatchEvent(new Event('input',{bubbles:true}));
  var before={fc:PhyComm.state.fc,mFc:document.getElementById('cmMFc').textContent,wavelength:document.getElementById('cmMLambda').textContent};
  document.getElementById('cmToSpectrum').click();
  return new Promise(function(resolve){
    setTimeout(function(){
      var tab=document.querySelector('.subtab[data-phy].on');
      resolve({before:before,tab:tab?tab.getAttribute('data-phy'):'',panel:getComputedStyle(document.getElementById('phy-spectrum')).display,mode:PhySpectrum.state.mode,logf:PhySpectrum.state.logf,wantLogf:Math.log10(1200000),freq:document.getElementById('spMFreq').textContent,band:document.getElementById('spMBand').textContent,state:document.getElementById('spState').textContent,saveMsg:document.getElementById('spSaveMsg').textContent,flash:document.getElementById('spState').classList.contains('wl-flash')});
    },350);
  });
})()`);
await sleep(180);
await shotTo('wave-link-spectrum-from-comm.png');

report.spectrumToOsc = await evaluate(`(function(){
  var before={logf:PhySpectrum.state.logf,freq:document.getElementById('spMFreq').textContent};
  document.getElementById('spOpenOsc').click();
  return new Promise(function(resolve){
    setTimeout(function(){
      var tab=document.querySelector('.subtab[data-phy].on'), r=PhyOsc.calc(PhyOsc.state.L,PhyOsc.state.C,PhyOsc.state.U0,PhyOsc.state.damp,0);
      resolve({before:before,tab:tab?tab.getAttribute('data-phy'):'',panel:getComputedStyle(document.getElementById('phy-osc')).display,L:PhyOsc.state.L,C:PhyOsc.state.C,fKHz:r.fKHz,freqKHz:r.fKHz,state:document.getElementById('ocState').textContent,warn:document.getElementById('ocWarn').textContent,saveMsg:document.getElementById('spSaveMsg').textContent,lVal:document.getElementById('ocLVal').textContent,cVal:document.getElementById('ocCVal').textContent,flash:document.getElementById('ocState').classList.contains('wl-flash')});
    },350);
  });
})()`);
await sleep(180);
await shotTo('wave-link-osc-from-spectrum.png');

report.oscToSpectrum = await evaluate(`(function(){
  var r=PhyOsc.calc(PhyOsc.state.L,PhyOsc.state.C,PhyOsc.state.U0,PhyOsc.state.damp,0);
  var before={fKHz:r.fKHz,L:PhyOsc.state.L,C:PhyOsc.state.C};
  document.getElementById('ocToSpectrum').click();
  return new Promise(function(resolve){
    setTimeout(function(){
      var tab=document.querySelector('.subtab[data-phy].on');
      resolve({before:before,tab:tab?tab.getAttribute('data-phy'):'',panel:getComputedStyle(document.getElementById('phy-spectrum')).display,logf:PhySpectrum.state.logf,wantLogf:Math.log10(r.fKHz*1000),freq:document.getElementById('spMFreq').textContent,band:document.getElementById('spMBand').textContent,saveMsg:document.getElementById('spSaveMsg').textContent,flash:document.getElementById('spState').classList.contains('wl-flash')});
    },350);
  });
})()`);
await sleep(160);

report.clamp = await evaluate(`(function(){
  document.querySelector('#phy-spectrum [data-sp-preset="fm"]').click();
  var before={logf:PhySpectrum.state.logf,freq:document.getElementById('spMFreq').textContent};
  document.getElementById('spOpenComm').click();
  return new Promise(function(resolve){
    setTimeout(function(){
      var tab=document.querySelector('.subtab[data-phy].on');
      resolve({before:before,tab:tab?tab.getAttribute('data-phy'):'',fc:PhyComm.state.fc,ft:PhyComm.state.ft,warn:document.getElementById('cmWarn').textContent,mFc:document.getElementById('cmMFc').textContent});
    },350);
  });
})()`);
await sleep(180);
await shotTo('wave-link-clamp-fm.png');

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: true });
await sleep(300);
report.narrow = await evaluate(`(function(){
  document.querySelector('.subtab[data-phy="osc"]').click();
  return new Promise(function(resolve){
    setTimeout(function(){
      var btn=document.getElementById('ocToSpectrum'), r=btn.getBoundingClientRect(), p=document.getElementById('phy-osc').getBoundingClientRect();
      var s=document.getElementById('labSticky'), sn=document.querySelector('.lnote-fixed');
      function box(e){ if(!e) return null; var b=e.getBoundingClientRect(), cs=getComputedStyle(e); return {w:Math.round(b.width),h:Math.round(b.height),pos:cs.position,shown:cs.display!=='none'&&cs.visibility!=='hidden'}; }
      resolve({innerWidth:window.innerWidth,scrollWidth:document.documentElement.scrollWidth,tabOn:!!document.querySelector('.subtab[data-phy="osc"].on'),button:{left:Math.round(r.left),right:Math.round(r.right),top:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),inside:r.left>=0&&r.right<=window.innerWidth&&r.left>=p.left-1&&r.right<=p.right+1},canvas:(function(){ var c=document.getElementById('ocCanvas'), b=c.getBoundingClientRect(); return {w:Math.round(b.width),h:Math.round(b.height)}; })(),sticky:box(s),note:box(sn)});
    },450);
  });
})()`);
await sleep(250);
await evaluate(`(document.getElementById('phy-osc').scrollIntoView({block:'start'}), window.scrollBy(0,-10), 1)`);
await sleep(250);
await shotTo('wave-link-narrow-390.png');

report.errors = { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors };
const c = report.checks, s2c = report.spectrumToComm, c2s = report.commToSpectrum, s2o = report.spectrumToOsc, o2s = report.oscToSpectrum, cl = report.clamp, n = report.narrow;
const assertions = {
  hasAll: c.hasAll === true,
  buttonsExist: Object.values(c.buttons).every((b) => b && b.text.length > 0),
  spectrumButtonsShown: c.buttons.spOpenComm.shown && c.buttons.spOpenComm.w > 20 && c.buttons.spOpenComm.h > 16 && c.buttons.spOpenOsc.shown && c.buttons.spOpenOsc.w > 20 && c.buttons.spOpenOsc.h > 16,
  stickyFixed: c.sticky && c.sticky.shown && c.sticky.pos === 'fixed' && c.note && c.note.shown && c.note.pos === 'fixed',
  spectrumToComm: s2c.tab === 'comm' && s2c.fc === 990 && s2c.ft === 990 && s2c.warn.includes('电磁波谱') && s2c.warn.includes('990 kHz') && s2c.state === '谐振锁定' && s2c.flash === true,
  commToSpectrum: c2s.tab === 'spectrum' && Math.abs(c2s.logf - c2s.wantLogf) < 1e-6 && c2s.band.includes('中波') && c2s.saveMsg.includes('无线电发射与接收') && c2s.saveMsg.includes('1.2 MHz') && c2s.flash === true,
  spectrumToOsc: s2o.tab === 'osc' && s2o.L >= 10 && s2o.L <= 500 && s2o.C >= 20 && s2o.C <= 1000 && s2o.L % 10 === 0 && s2o.C % 20 === 0 && Math.abs(s2o.freqKHz * 1000 - 1200000) / 1200000 < 0.01 && s2o.warn.includes('电磁波谱') && s2o.warn.includes('LC 参数') && s2o.flash === true,
  oscToSpectrum: o2s.tab === 'spectrum' && Math.abs(o2s.logf - o2s.wantLogf) < 1e-6 && o2s.saveMsg.includes('LC 电磁振荡') && o2s.flash === true,
  clampFm: cl.tab === 'comm' && cl.fc === 1600 && cl.ft === 1600 && cl.warn.includes('超出中波接收范围') && cl.warn.includes('钳制到 fc=1600 kHz'),
  narrowOk: n.scrollWidth <= n.innerWidth + 1 && n.tabOn === true && n.button.inside === true && n.canvas.w > 280 && n.canvas.w <= 390 && n.sticky && n.sticky.shown && n.sticky.pos === 'fixed' && n.note && n.note.shown && n.note.pos === 'fixed',
  noErrors: report.errors.exceptions.length === 0 && report.errors.consoleErrors.length === 0 && report.errors.logErrors.length === 0
};
report.assertions = assertions;
report.pass = Object.values(assertions).every(Boolean);
fs.writeFileSync(path.join(RESULT_DIR, 'wave-link-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, assertions, errors: report.errors }, null, 2));
try { ws.close(); } catch { /* ignore */ }
edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
