#!/usr/bin/env node
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');

const APP_ROOT = 'E:\\高中系统工程\\学业工作台\\应用';
const DESKTOP = path.join(APP_ROOT, 'desktop');
const ELECTRON = path.join(DESKTOP, 'node_modules', 'electron', 'dist', 'electron.exe');
const PORT = 18772;
const CDP_PORT = 19222;
const OUT_DIR = __dirname;
const tempProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'szt-bg-'));

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (d) => { body += d; });
      res.on('end', () => { try { resolve(JSON.parse(body)); } catch (err) { reject(err); } });
    }).on('error', reject);
  });
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function waitForPage() {
  let last = null;
  for (let i = 0; i < 100; i += 1) {
    try {
      const list = await getJson('http://127.0.0.1:' + CDP_PORT + '/json/list');
      last = list;
      const page = list.find((x) => x.type === 'page' && String(x.url || '').startsWith('http://127.0.0.1:' + PORT));
      if (page && page.webSocketDebuggerUrl) return page;
    } catch (err) {}
    await sleep(250);
  }
  throw new Error('CDP page not found; last=' + JSON.stringify(last));
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let seq = 0;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  });
  const ready = new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', (e) => reject(new Error('ws error')), { once: true });
  });
  function send(method, params) {
    const id = ++seq;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params: params || {} }));
    });
  }
  async function evalJs(expression) {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'eval exception');
    return r.result ? r.result.value : undefined;
  }
  return { ws, ready, evalJs, send };
}

async function main() {
  if (!fs.existsSync(ELECTRON)) throw new Error('Electron not found: ' + ELECTRON);
  const env = Object.assign({}, process.env, {
    SZT_APP_ROOT: APP_ROOT,
    SZT_DATA_DIR: tempProfile,
    SZT_PORT: String(PORT)
  });
  const child = spawn(ELECTRON, [DESKTOP, '--remote-debugging-port=' + CDP_PORT, '--hidden'], {
    cwd: DESKTOP, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true
  });
  let log = '';
  child.stdout.on('data', (d) => { log += d.toString(); });
  child.stderr.on('data', (d) => { log += d.toString(); });
  let cdp = null;
  try {
    const page = await waitForPage();
    cdp = connect(page.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Runtime.enable');
    for (let i = 0; i < 60; i += 1) {
      const ok = await cdp.evalJs("Boolean(window.WBSound && window.WBDesktop && window.WBDesktop.soundCommand)").catch(() => false);
      if (ok) break;
      await sleep(200);
    }
    await cdp.evalJs("(function(){var c={};try{c=JSON.parse(localStorage.getItem('wb-settings-v1')||'{}');}catch(e){}c.bgm=true;c.sfx=true;c.sfxLevel='mid';c.bgmLevel='low';c.bgmPick='auto';c.bgmFlow='rotate';localStorage.setItem('wb-settings-v1',JSON.stringify(c));location.reload();return true;})()");
    await sleep(1200);
    for (let i = 0; i < 60; i += 1) {
      const ok = await cdp.evalJs("Boolean(window.WBSound && window.WBDesktop && window.WBDesktop.soundCommand)").catch(() => false);
      if (ok) break;
      await sleep(200);
    }
    await cdp.evalJs("window.WBDesktop.soundCommand('play')");
    await sleep(2200);
    const snap1 = await cdp.evalJs(`(async()=>{
      const s0=WBSound.state();
      await new Promise(r=>setTimeout(r,1800));
      const s1=WBSound.state();
      const info=await WBDesktop.info();
      return { state0:s0, state1:s1, docHidden:document.hidden, visibility:document.visibilityState, meta: navigator.mediaSession && navigator.mediaSession.metadata ? navigator.mediaSession.metadata.title : null, info };
    })()`);
    await cdp.evalJs("try{Object.defineProperty(document,'hidden',{configurable:true,get:function(){return true;}});Object.defineProperty(document,'visibilityState',{configurable:true,get:function(){return 'hidden';}});}catch(e){};document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('blur'));true");
    await sleep(300);
    const hiddenSim = await cdp.evalJs(`(async()=>{
      const s0=WBSound.state();
      await new Promise(r=>setTimeout(r,1800));
      const s1=WBSound.state();
      return { state0:s0, state1:s1, docHidden:document.hidden };
    })()`);
    await cdp.evalJs("window.WBDesktop.soundCommand('pause')");
    await sleep(500);
    const paused = await cdp.evalJs("WBSound.state()");
    await cdp.evalJs("window.WBDesktop.soundCommand('play')");
    await sleep(800);
    const resumed = await cdp.evalJs("WBSound.state()");
    await cdp.evalJs("window.WBDesktop.soundCommand('next')");
    await sleep(1100);
    const next = await cdp.evalJs("WBSound.state()");
    const infoAfter = await cdp.evalJs("WBDesktop.info()");
    const sfxProbe = await cdp.evalJs(`(async()=>{
      const s0=WBSound.state();
      const okEmit=WBSound.emit('confirm');
      await new Promise(r=>setTimeout(r,160));
      const s1=WBSound.state();
      const okPrev=WBSound.previewSfx({category:'select'});
      const okRec=WBSound.emitRecite('page');
      await new Promise(r=>setTimeout(r,160));
      const s2=WBSound.state();
      return { okEmit, okPrev, okRec, s0, s1, s2 };
    })()`);
    const result = { hiddenStart: snap1, hiddenSim, paused, resumed, next, infoAfter, sfxProbe };
    fs.writeFileSync(path.join(OUT_DIR, 'sound-split-probe-result.json'), JSON.stringify(result, null, 2), 'utf8');
    console.log(JSON.stringify(result, null, 2));
    try { await cdp.evalJs("window.WBDesktop.quit()"); } catch (err) {}
  } finally {
    try { if (cdp && cdp.ws.readyState === 1) cdp.ws.close(); } catch (err) {}
    await sleep(800);
    if (!child.killed) { try { child.kill(); } catch (err) {} }
    try { fs.rmSync(tempProfile, { recursive: true, force: true }); } catch (err) {}
    if (log.trim()) fs.writeFileSync(path.join(OUT_DIR, 'sound-split-electron.log'), log, 'utf8');
  }
}

main().catch((err) => { console.error(err && err.stack || err); process.exit(1); });