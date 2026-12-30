import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = 'E:\\高中系统工程\\学业工作台\\网页版\\lab';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9339;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://x'); if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    let p = path.join(ROOT, decodeURIComponent(u.pathname));
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!p.startsWith(ROOT) || !fs.existsSync(p)) { console.log('404 ' + req.url); res.writeHead(404); res.end('missing'); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  } catch (e) { res.writeHead(500); res.end(String(e)); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const profile = path.join(os.tmpdir(), 'szt-smoke-621-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', `--user-data-dir=${profile}`, `--remote-debugging-port=${PORT}`, 'about:blank'], { stdio: 'ignore' });
let ws;
const errors = [];
try {
  let targets = null;
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/list`); targets = await r.json(); if (targets.length) break; } catch {}
    await sleep(200);
  }
  if (!targets || !targets.length) throw new Error('Edge CDP 未就绪');
  const page = targets.find((t) => t.type === 'page') || targets[0];
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.text || 'exception');
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const evalv = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('eval error: ' + JSON.stringify(r.result.exceptionDetails));
    return r.result?.result?.value;
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Page.navigate', { url: `${base}/全真实验室.html?base=soviet&theme=night` });
  await sleep(1500);
  const initial = await evalv(`(() => ({
    title: document.title,
    base: document.documentElement.getAttribute('data-base'),
    theme: document.documentElement.getAttribute('data-theme'),
    boot: !!window.LabThemeBoot,
    fp: !!window.FullLabFP,
    fp3d: !!window.FullLabFP3D,
    fl3dText: document.querySelector('#fl3dOpen')?.textContent.trim(),
    flFpText: document.querySelector('#flFpOpen')?.textContent.trim(),
    fp3dBtn: !!document.querySelector('#fp3D')
  }))()`);
  console.log('INITIAL ' + JSON.stringify(initial));
  await evalv(`document.querySelector('#fl3dOpen').click(); true`);
  await sleep(1200);
  const in3d = await evalv(`(() => ({
    open3d: !!(window.FullLabFP3D && (()=>{try{return FullLabFP3D.state().open}catch(e){return false}})()),
    subject3d: (()=>{try{return FullLabFP3D.state().subject}catch(e){return null}})(),
    legacyBtn: document.querySelector('#f3dLegacy')?.textContent.trim(),
    fpOpen: !!(window.FullLabFP && (()=>{try{return FullLabFP.state().open}catch(e){return false}})()),
    bodyLock: document.body.className
  }))()`);
  console.log('IN_3D ' + JSON.stringify(in3d));
  await evalv(`document.querySelector('#f3dLegacy').click(); true`);
  await sleep(800);
  const inFp = await evalv(`(() => ({
    openFp: !!(window.FullLabFP && FullLabFP.state().open),
    subjectFp: window.FullLabFP ? FullLabFP.state().subject : null,
    open3d: !!(window.FullLabFP3D && FullLabFP3D.state().open),
    to3dBtn: document.querySelector('#fp3D')?.textContent.trim(),
    bodyLock: document.body.className,
    overlayOpen: document.querySelector('#fpOverlay')?.classList.contains('open')
  }))()`);
  console.log('IN_2D ' + JSON.stringify(inFp));
  await evalv(`document.querySelector('#fp3D').click(); true`);
  await sleep(1200);
  const back3d = await evalv(`(() => ({
    open3d: !!(window.FullLabFP3D && (()=>{try{return FullLabFP3D.state().open}catch(e){return false}})()),
    subject3d: (()=>{try{return FullLabFP3D.state().subject}catch(e){return null}})(),
    openFp: !!(window.FullLabFP && (()=>{try{return FullLabFP.state().open}catch(e){return false}})()),
    bodyLock: document.body.className,
    mapTiles: !!(window.FullLabFP3D && FullLabFP3D.state().open)
  }))()`);
  console.log('BACK_3D ' + JSON.stringify(back3d));
  await evalv(`window.FullLabFP3D && FullLabFP3D.close && FullLabFP3D.close(); true`);
  await sleep(300);
  const closed = await evalv(`({ open3d: !!(window.FullLabFP3D && FullLabFP3D.state().open), lock: document.body.className })`);
  console.log('CLOSED ' + JSON.stringify(closed));
  console.log('ERRORS ' + JSON.stringify(errors));
  const ok = initial.base === 'soviet' && initial.theme === 'night' && initial.boot && initial.fl3dText === '进入全真漫游' && initial.flFpText === '2.5D 兼容' && initial.fp3dBtn
    && in3d.open3d && in3d.subject3d === 'chem' && in3d.legacyBtn === '2.5D 兼容' && !in3d.fpOpen
    && inFp.openFp && inFp.subjectFp === 'chem' && !inFp.open3d && inFp.to3dBtn === '3D 内核' && inFp.overlayOpen
    && back3d.open3d && back3d.subject3d === 'chem' && !back3d.openFp
    && !closed.open3d && errors.length === 0;
  console.log(ok ? 'SMOKE PASS' : 'SMOKE FAIL');
  process.exitCode = ok ? 0 : 1;
} catch (e) {
  console.error('SMOKE ERROR', e);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  try { edge.kill(); } catch {}
  await sleep(400);
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch {}
  server.close();
}
