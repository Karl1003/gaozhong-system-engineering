// 总装复核：巧传成范公式库可检索表运行态冒烟（Edge 无头 + CDP）
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const site = path.resolve(process.argv[2]);
const out = process.argv[3] ? path.resolve(process.argv[3]) : '';
const base = 'file:///' + path.join(site, 'index.html').split(String.fromCharCode(92)).join('/');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'tb-table-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const child = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--mute-audio', '--disable-dev-shm-usage', '--edge-skip-compat-layer-relaunch', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { stdio: ['ignore', 'pipe', 'pipe'] });
const wsUrl = await new Promise((res, rej) => {
  let b = '';
  const t = setTimeout(() => rej(new Error('devtools timeout')), 30000);
  child.stderr.on('data', (d) => { b += d.toString(); const m = /DevTools listening on (ws:\/\/[^\s]+)/.exec(b); if (m) { clearTimeout(t); res(m[1]); } });
  child.on('exit', (c) => { clearTimeout(t); rej(new Error('edge exited ' + c)); });
});
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.addEventListener('open', r, { once: true }); ws.addEventListener('error', j, { once: true }); });
const pending = new Map(); let seq = 0;
const send = (method, params = {}, sid) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params, sessionId: sid })); });
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId);
const ev = async (expr, wait = 300) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300)); await sleep(wait); return r.result.value; };
await send('Page.navigate', { url: base }, sessionId);
await sleep(7000);
await ev(`(()=>{const b=document.querySelector('button[data-tool="formula"]'); if(b) b.click(); return !!b;})()`, 900);
await ev(`(()=>{const b=document.querySelector('#formulaTableToggle'); if(b) b.click(); return !!b;})()`, 900);
const initial = await ev(`(()=>{const rows=[...document.querySelectorAll('#formulaTableBody tr')]; return JSON.stringify({hash:location.hash, rows:rows.length, note:(document.querySelector('#formulaTableNote')||{}).textContent||'', total:(document.querySelector('#formulaTotalCount')||{}).textContent||'', toggle:(document.querySelector('#formulaTableToggle')||{}).getAttribute('aria-pressed'), blockHidden:(document.querySelector('#formulaTableBlock')||{}).hidden, first:rows[0]?rows[0].innerText.replace(/\\s+/g,' ').slice(0,120):''});})()`);
await ev(`(()=>{const s=document.querySelector('#formulaTableCat'); if(!s) throw new Error('no cat'); s.value='chem'; s.dispatchEvent(new Event('change',{bubbles:true})); return s.value;})()`, 600);
const chem = await ev(`(()=>{const rows=[...document.querySelectorAll('#formulaTableBody tr')]; const t=document.querySelector('#formulaTableTopic'); return JSON.stringify({rows:rows.length, note:(document.querySelector('#formulaTableNote')||{}).textContent||'', topics:t?[...t.options].map(o=>o.value+':'+o.textContent).slice(0,8):[]});})()`);
await ev(`(()=>{const s=document.querySelector('#formulaTableTopic'); if(!s) return false; const o=[...s.options].find(o=>/电化学/.test(o.textContent||'')); if(!o) return false; s.value=o.value; s.dispatchEvent(new Event('change',{bubbles:true})); return true;})()`, 600);
const topic = await ev(`(()=>JSON.stringify({rows:document.querySelectorAll('#formulaTableBody tr').length, note:(document.querySelector('#formulaTableNote')||{}).textContent||''}))()`);
await ev(`(()=>{const s=document.querySelector('#formulaTableCat'); if(!s) return; s.value='all'; s.dispatchEvent(new Event('change',{bubbles:true})); const t=document.querySelector('#formulaTableTopic'); if(t){t.value=''; t.dispatchEvent(new Event('change',{bubbles:true}));} const q=document.querySelector('#formulaSearch'); if(q){q.value='能斯特'; q.dispatchEvent(new Event('input',{bubbles:true})); return q.value;} return '';})()`, 700);
const search = await ev(`(()=>{const rows=[...document.querySelectorAll('#formulaTableBody tr')]; return JSON.stringify({rows:rows.length, note:(document.querySelector('#formulaTableNote')||{}).textContent||'', first:rows[0]?rows[0].innerText.replace(/\\s+/g,' ').slice(0,160):''});})()`);
await ev(`(()=>{const row=document.querySelector('#formulaTableBody tr'); if(!row) return false; row.click(); return true;})()`, 800);
const detail = await ev(`(()=>{const b=document.querySelector('#formulaRun'); if(b) b.click(); return JSON.stringify({expr:(document.querySelector('#formulaExpr')||{}).textContent||'', value:(document.querySelector('#formulaValue')||{}).textContent||'', unit:(document.querySelector('#formulaUnit')||{}).textContent||'', blockHidden:(document.querySelector('#formulaTableBlock')||{}).hidden});})()`, 800);
const result = { base, initial: JSON.parse(initial), chem: JSON.parse(chem), topic: JSON.parse(topic), search: JSON.parse(search), detail: JSON.parse(detail) };
console.log(JSON.stringify(result, null, 2));
if (out) fs.writeFileSync(out, JSON.stringify({ at: new Date().toISOString(), ...result }, null, 2) + '\n', 'utf8');
try { child.kill(); } catch (e) { void e; }
process.exit(0);
