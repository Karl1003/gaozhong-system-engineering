#!/usr/bin/env node
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');

const APP_ROOT = 'E:\\高中系统工程\\学业工作台\\应用';
const DESKTOP = path.join(APP_ROOT, 'desktop');
const ELECTRON = path.join(DESKTOP, 'node_modules', 'electron', 'dist', 'electron.exe');
const PORT = 18773;
const CDP_PORT = 19223;
const OUT_DIR = __dirname;
const tempProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'szt-desk-'));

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
    ws.addEventListener('error', () => reject(new Error('ws error')), { once: true });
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

async function pressKey(cdp, key, code, vk, modifiers) {
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers: modifiers || 0 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers: modifiers || 0 });
  await sleep(350);
}

async function main() {
  if (!fs.existsSync(ELECTRON)) throw new Error('Electron not found: ' + ELECTRON);
  const env = Object.assign({}, process.env, { SZT_APP_ROOT: APP_ROOT, SZT_DATA_DIR: tempProfile, SZT_PORT: String(PORT) });
  const child = spawn(ELECTRON, [DESKTOP, '--remote-debugging-port=' + CDP_PORT], {
    cwd: DESKTOP, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true
  });
  let log = '';
  child.stdout.on('data', (d) => { log += d.toString(); });
  child.stderr.on('data', (d) => { log += d.toString(); });
  const checks = [];
  const ok = (name, cond, detail) => checks.push({ name, ok: !!cond, detail: detail === undefined ? '' : detail });
  let cdp = null;
  try {
    const page = await waitForPage();
    cdp = connect(page.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Runtime.enable');
    for (let i = 0; i < 80; i += 1) {
      const ready = await cdp.evalJs("Boolean(window.WBDesktop && window.WBSettings)").catch(() => false);
      if (ready) break;
      await sleep(200);
    }
    const info = await cdp.evalJs('WBDesktop.info()');
    ok('info.buildVersion', info.buildVersion === '6.1.0-M5D179', info.buildVersion);
    ok('info.version', info.version === '6.1.0', info.version);
    ok('info.electron/chrome', !!info.electron && !!info.chrome, info.electron + ' / ' + info.chrome);
    ok('info.dataDir', info.dataDir === path.resolve(tempProfile), info.dataDir);
    ok('info.logFile', /logs[\\/]desktop\.log$/.test(info.logFile || ''), info.logFile);
    ok('tray.reload', (info.trayMenu || []).some((m) => m.submenu && m.submenu.includes('重新加载界面')), JSON.stringify(info.trayMenu));
    ok('tray.restart', (info.trayMenu || []).some((m) => m.submenu && m.submenu.includes('重启守中致通')));
    ok('tray.about', (info.trayMenu || []).some((m) => m.submenu && m.submenu.includes('关于守中致通')));
    ok('tray.openData', (info.trayMenu || []).some((m) => m.submenu && m.submenu.includes('打开数据目录')));

    await cdp.evalJs("WBSettings.open('software'); true");
    await sleep(700);
    const ui = await cdp.evalJs(`(function(){
      var q=function(s){var el=document.querySelector(s);return el?el.textContent.trim():'';};
      var btn=function(id){var el=document.getElementById(id);return el?el.textContent.trim():'';};
      return {
        ver:q('#wbDeskVer'), build:q('#wbDeskBuild'), kernel:q('#wbDeskKernel'), data:q('#wbDeskData'), log:q('#wbDeskLog'),
        about:btn('wbDeskAbout'), notes:btn('wbDeskNotes'), reload:btn('wbDeskReload'), restart:btn('wbDeskRestart'), quit:btn('wbDeskQuit'), logDir:btn('wbDeskLogDir'), diag:btn('wbDeskDiag'),
        backup:btn('wbDeskBackup'), restore:btn('wbDeskRestore')
      };
    })()`);
    ok('settings.version', /v6\.1\.0/.test(ui.ver), ui.ver);
    ok('settings.build', ui.build === '6.1.0-M5D179', ui.build);
    ok('settings.kernel', /Electron/.test(ui.kernel) && /Chromium/.test(ui.kernel), ui.kernel);
    ok('settings.dataDir', ui.data === path.resolve(tempProfile), ui.data);
    ok('settings.logFile', /desktop\.log$/.test(ui.log), ui.log);
    ok('settings.about', ui.about === '关于守中致通', ui.about);
    ok('settings.notes', ui.notes === '本版更新说明', ui.notes);
    ok('settings.reload', ui.reload === '重新加载界面', ui.reload);
    ok('settings.restart', ui.restart === '重启软件', ui.restart);
    ok('settings.quit', ui.quit === '退出软件', ui.quit);
    ok('settings.logDir', ui.logDir === '打开日志目录', ui.logDir);
    ok('settings.diag', ui.diag === '复制诊断信息', ui.diag);
    ok('settings.backupKept', /^立即备份/.test(ui.backup), ui.backup);
    ok('settings.restoreKept', /从备份恢复/.test(ui.restore), ui.restore);

    const diag = await cdp.evalJs('WBDesktop.diagnostics()');
    ok('diagnostics.version', String(diag).includes('6.1.0-M5D179'));
    ok('diagnostics.kernel', String(diag).includes('Electron') && String(diag).includes('Chromium'));
    ok('diagnostics.dataDir', String(diag).includes(path.resolve(tempProfile)));
    const copied = await cdp.evalJs('WBDesktop.copyDiagnostics()');
    ok('copyDiagnostics', copied && copied.ok === true, JSON.stringify(copied));

    const w0 = (await cdp.evalJs('WBDesktop.info()')).window;
    ok('window.initialZoom', w0 && Math.abs(w0.zoomFactor - 1) < 0.01, JSON.stringify(w0));
    ok('window.initialFullscreen', w0 && w0.fullscreen === false, JSON.stringify(w0));
    await pressKey(cdp, 'F11', 'F11', 122, 0);
    let w1 = (await cdp.evalJs('WBDesktop.info()')).window;
    const fullOn = w1 && w1.fullscreen === true;
    await pressKey(cdp, 'F11', 'F11', 122, 0);
    let w2 = (await cdp.evalJs('WBDesktop.info()')).window;
    const fullOff = w2 && w2.fullscreen === false;
    ok('shortcut.F11.toggle', fullOn && fullOff, JSON.stringify({ w0, w1, w2 }));
    await pressKey(cdp, '=', 'Equal', 187, 2);
    let w3 = (await cdp.evalJs('WBDesktop.info()')).window;
    ok('shortcut.zoomIn', w3 && w3.zoomFactor > w0.zoomFactor + 0.05, JSON.stringify(w3));
    await pressKey(cdp, '0', 'Digit0', 48, 2);
    let w4 = (await cdp.evalJs('WBDesktop.info()')).window;
    ok('shortcut.zoomReset', w4 && Math.abs(w4.zoomFactor - 1) < 0.01, JSON.stringify(w4));
    await pressKey(cdp, '-', 'Minus', 189, 2);
    let w5 = (await cdp.evalJs('WBDesktop.info()')).window;
    ok('shortcut.zoomOut', w5 && w5.zoomFactor < w0.zoomFactor - 0.05, JSON.stringify(w5));
    await pressKey(cdp, '0', 'Digit0', 48, 2);

    const logFile = path.join(tempProfile, 'logs', 'desktop.log');
    const logText = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8') : '';
    ok('logFile.exists', fs.existsSync(logFile), logFile);
    ok('logFile.start', logText.includes('start version=6.1.0-M5D179'), logText.split(/\r?\n/)[0] || '');
    ok('logFile.diagCopied', logText.includes('diagnostics copied'));
    const mainSrc = fs.readFileSync(path.join(DESKTOP, 'main.js'), 'utf8');
    ok('static.devToolsPackagedOff', mainSrc.includes('devTools: !app.isPackaged'));
    ok('static.debugShortcutBlocked', mainSrc.includes("key === 'F12'") && mainSrc.includes("['I', 'J', 'C']"));
    ok('static.aboutDialog', mainSrc.includes("title: '关于' + APP_NAME"));
    ok('static.updateNotesDialog', mainSrc.includes('showUpdateNotesDialog'));

    try { await cdp.evalJs('WBDesktop.about()'); } catch (err) {}
    await sleep(500);
    const logText2 = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8') : '';
    ok('about.dialogInvoked', logText2.includes('about dialog opened'));

    const result = { schema: 'desktop-basics-probe/v1', at: new Date().toISOString(), appRoot: APP_ROOT, checks, pass: checks.filter((c) => c.ok).length, fail: checks.filter((c) => !c.ok).length, ui, infoSummary: { buildVersion: info.buildVersion, version: info.version, electron: info.electron, chrome: info.chrome, logFile: info.logFile, trayMenu: info.trayMenu } };
    fs.writeFileSync(path.join(OUT_DIR, 'probe-result.json'), JSON.stringify(result, null, 2), 'utf8');
    if (logText2) fs.writeFileSync(path.join(OUT_DIR, 'probe-desktop.log'), logText2, 'utf8');
    console.log(JSON.stringify(result, null, 2));
  } finally {
    try { if (cdp && cdp.ws.readyState === 1) cdp.ws.close(); } catch (err) {}
    await sleep(300);
    try { child.kill(); } catch (err) {}
    try { fs.rmSync(tempProfile, { recursive: true, force: true }); } catch (err) {}
    if (log.trim()) fs.writeFileSync(path.join(OUT_DIR, 'probe-electron.log'), log, 'utf8');
  }
}

main().catch((err) => { console.error(err && err.stack || err); process.exit(1); });