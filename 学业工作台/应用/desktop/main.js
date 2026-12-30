const { app, BrowserWindow, Tray, Menu, nativeImage, dialog, ipcMain, shell, Notification, globalShortcut, session, clipboard } = require('electron');
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const APP_NAME = '守中致通';
const LOCAL_PORT = Number(process.env.SZT_PORT) || 8772;
const LOCAL_ORIGIN = 'http://127.0.0.1:' + LOCAL_PORT;
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (process.env.SZT_DATA_DIR) {
  try { app.setPath('userData', path.resolve(process.env.SZT_DATA_DIR)); } catch (err) {}
}
const gotLock = app.requestSingleInstanceLock();
if (process.platform === 'win32') { try { app.setAppUserModelId('com.gaozhong.shouzhongzhitong'); } catch (err) {} }

let mainWindow = null;
let tray = null;
let httpServer = null;
let isQuitting = false;
let trayHintShown = false;
let webRoot = '';
let dataDir = '';
let prefsFile = '';
let prefs = { closeToTray: true, autoStart: false, notifications: true };
let migrationInfo = null;
let saveTimer = null;
let dueTimer = null;
let soundState = { id: '', label: '', playing: false, paused: false, hasTrack: false };
let mediaKeysRegistered = 0;
let logDir = '';
let logFile = '';

function initLogging() {
  logDir = path.join(dataDir, 'logs');
  try { fs.mkdirSync(logDir, { recursive: true }); } catch (err) {}
  logFile = path.join(logDir, 'desktop.log');
  try {
    if (fs.existsSync(logFile) && fs.statSync(logFile).size > 1024 * 1024) {
      const old = logFile + '.1';
      if (fs.existsSync(old)) fs.unlinkSync(old);
      fs.renameSync(logFile, old);
    }
  } catch (err) {}
}

function logLine(level, message) {
  if (!logFile) return;
  const line = '[' + new Date().toISOString() + '] [' + level + '] ' + String(message == null ? '' : message) + '\n';
  try { fs.appendFileSync(logFile, line, 'utf8'); } catch (err) {}
}

function readBuildVersion() {
  try {
    if (webRoot) return fs.readFileSync(path.join(webRoot, 'VERSION'), 'utf8').trim() || app.getVersion();
  } catch (err) {}
  return app.getVersion();
}

function readUpdateNotes() {
  const candidates = [
    path.join(app.getAppPath(), '更新说明.md'),
    path.join(__dirname, '更新说明.md'),
    webRoot ? path.join(webRoot, '更新说明.md') : ''
  ].filter(Boolean);
  for (const p of candidates) {
    try { if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8'); } catch (err) {}
  }
  return '本版更新说明未随安装包提供；完整历史见工程内 学业工作台/更新日志.md。';
}

function appInfo() {
  return {
    version: app.getVersion(),
    buildVersion: readBuildVersion(),
    appName: APP_NAME,
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    isPackaged: app.isPackaged,
    dataDir,
    webRoot,
    logDir,
    logFile,
    updateNotesChars: readUpdateNotes().length,
    windowStateFile: path.join(dataDir, 'window-state.json'),
    autoStart: getAutoStart(),
    migration: migrationInfo || { done: false, copied: [] },
    backgroundPlayback: true,
    mediaKeys: mediaKeysRegistered,
    sound: { ...soundState },
    prefs,
    window: (() => {
      try {
        if (!mainWindow || mainWindow.isDestroyed()) return null;
        return {
          visible: mainWindow.isVisible(),
          fullscreen: mainWindow.isFullScreen(),
          zoomFactor: mainWindow.webContents.getZoomFactor(),
          zoomLevel: mainWindow.webContents.getZoomLevel()
        };
      } catch (err) { return null; }
    })(),
    trayMenu: (() => {
      try {
        if (!tray) return [];
        return buildTrayMenu().items.filter((it) => it.label).map((it) => ({
          label: it.label,
          submenu: it.submenu ? it.submenu.items.map((s) => s.label).filter(Boolean) : undefined
        }));
      } catch (err) { return []; }
    })()
  };
}

function reloadMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.reload();
  logLine('INFO', 'manual reload');
}

function setZoomBy(delta) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const wc = mainWindow.webContents;
  const next = Math.max(-3, Math.min(3, wc.getZoomLevel() + delta));
  wc.setZoomLevel(next);
  logLine('INFO', 'zoom level ' + next);
}

function setupWindowShortcuts(win) {
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.isAutoRepeat) return;
    const ctrl = input.control || input.meta;
    const key = String(input.key || '');
    if (key === 'F11') {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
      logLine('INFO', 'fullscreen ' + win.isFullScreen());
      return;
    }
    if (key === 'F12' || (ctrl && input.shift && ['I', 'J', 'C'].includes(key.toUpperCase()))) {
      event.preventDefault();
      return;
    }
    if (key === 'Escape' && win.isFullScreen()) {
      event.preventDefault();
      win.setFullScreen(false);
      logLine('INFO', 'fullscreen false');
      return;
    }
    if (ctrl && !input.alt && key.toLowerCase() === 'r') {
      event.preventDefault();
      reloadMainWindow();
      return;
    }
    if (ctrl && !input.alt && (key === '+' || key === '=')) {
      event.preventDefault();
      setZoomBy(0.5);
      return;
    }
    if (ctrl && !input.alt && (key === '-' || key === '_')) {
      event.preventDefault();
      setZoomBy(-0.5);
      return;
    }
    if (ctrl && !input.alt && key === '0') {
      event.preventDefault();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.setZoomLevel(0);
        logLine('INFO', 'zoom reset');
      }
    }
  });
}

function restartApp() {
  logLine('INFO', 'restart requested');
  isQuitting = true;
  saveWindowState();
  try { app.relaunch({ args: process.argv.slice(1).filter((a) => a !== '--hidden') }); } catch (err) { logLine('ERROR', 'relaunch failed ' + String((err && err.message) || err)); }
  app.quit();
}

function openLogDir() {
  try { fs.mkdirSync(logDir, { recursive: true }); } catch (err) {}
  return shell.openPath(logDir);
}

function getDiagnosticsText() {
  const info = appInfo();
  let logTail = '';
  try {
    if (logFile && fs.existsSync(logFile)) logTail = fs.readFileSync(logFile, 'utf8').split(/\r?\n/).slice(-60).join('\n');
  } catch (err) {}
  return [
    '守中致通诊断信息',
    '时间：' + new Date().toISOString(),
    '构建号：' + info.buildVersion,
    '运行内核：Electron ' + info.electron + ' / Chromium ' + info.chrome,
    '安装态：' + (info.isPackaged ? '是' : '否'),
    '数据目录：' + info.dataDir,
    '工作台目录：' + info.webRoot,
    '日志文件：' + info.logFile,
    '迁移：' + JSON.stringify(info.migration),
    '窗口：' + (info.window ? ((info.window.fullscreen ? '全屏' : '窗口') + ' / 缩放 ' + info.window.zoomLevel + ' / 因子 ' + info.window.zoomFactor) : '未知'),
    '后台播放：' + info.backgroundPlayback + ' / 媒体键：' + info.mediaKeys,
    '偏好：' + JSON.stringify(info.prefs),
    '',
    '最近日志：',
    logTail
  ].join('\n');
}

async function showUpdateNotesDialog() {
  const notes = readUpdateNotes();
  const res = await dialog.showMessageBox(mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined, {
    type: 'info',
    title: '更新说明',
    message: APP_NAME + ' ' + readBuildVersion() + ' 更新说明',
    detail: notes.slice(0, 12000),
    buttons: ['确定', '复制更新说明'],
    defaultId: 0,
    cancelId: 0,
    noLink: true
  });
  if (res.response === 1) {
    try { clipboard.writeText(notes); logLine('INFO', 'update notes copied'); } catch (err) {}
  }
}

async function showAboutDialog() {
  logLine('INFO', 'about dialog opened');
  const info = appInfo();
  const notes = readUpdateNotes().split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 10).join('\n');
  const res = await dialog.showMessageBox(mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined, {
    type: 'info',
    title: '关于' + APP_NAME,
    message: APP_NAME,
    detail: [
      '构建号：' + info.buildVersion,
      '运行内核：Electron ' + info.electron + ' / Chromium ' + info.chrome,
      '数据目录：' + info.dataDir,
      '工作台目录：' + info.webRoot,
      '',
      '本版更新说明：',
      notes
    ].join('\n'),
    buttons: ['确定', '完整更新说明', '打开数据目录'],
    defaultId: 0,
    cancelId: 0,
    noLink: true
  });
  if (res.response === 1) showUpdateNotesDialog();
  else if (res.response === 2) shell.openPath(dataDir);
}
function pathForDrive(letter) {
  return letter + ':' + path.sep;
}

function findWebRoot() {
  const envRoot = process.env.SZT_APP_ROOT;
  const candidates = [];
  if (envRoot) candidates.push(envRoot);
  if (app.isPackaged) {
    candidates.push(path.join(process.resourcesPath, 'web'));
  } else {
    candidates.push(path.resolve(__dirname, '..'));
  }
  for (const dir of candidates) {
    try {
      if (fs.existsSync(path.join(dir, 'index.html')) && fs.existsSync(path.join(dir, 'VERSION'))) return dir;
    } catch (err) {}
  }
  return '';
}

function resolveDataDir() {
  const envDir = process.env.SZT_DATA_DIR;
  if (envDir) {
    const dir = path.resolve(envDir);
    try { fs.mkdirSync(dir, { recursive: true }); } catch (err) {}
    return dir;
  }
  const dRoot = pathForDrive('D');
  const preferred = fs.existsSync(dRoot) ? path.join(dRoot, 'Data', 'ShouzhongZhitong') : '';
  const dir = preferred || path.join(app.getPath('appData'), 'ShouzhongZhitong');
  try { fs.mkdirSync(dir, { recursive: true }); } catch (err) {}
  return dir;
}

function readPrefs() {
  try {
    const raw = JSON.parse(fs.readFileSync(prefsFile, 'utf8'));
    prefs = {
      closeToTray: raw.closeToTray !== false,
      autoStart: raw.autoStart === true,
      notifications: raw.notifications !== false
    };
  } catch (err) {
    prefs = { closeToTray: true, autoStart: false, notifications: true };
  }
  return prefs;
}

function writePrefs() {
  try { fs.writeFileSync(prefsFile, JSON.stringify(prefs, null, 2), 'utf8'); } catch (err) {}
}

function migrateLegacy(webRootDir) {
  const marker = path.join(dataDir, 'legacy-migration.json');
  if (fs.existsSync(marker)) {
    try { return JSON.parse(fs.readFileSync(marker, 'utf8')); } catch (err) { return { done: false, copied: [] }; }
  }
  const legacyDefault = path.resolve(webRootDir, '..', '入口', '.app-profile', 'Default');
  const legacyLs = path.join(legacyDefault, 'Local Storage');
  if (!fs.existsSync(path.join(legacyLs, 'leveldb'))) return { done: false, copied: [], reason: '旧版数据不存在' };
  const destLs = path.join(dataDir, 'Local Storage');
  const destIdb = path.join(dataDir, 'IndexedDB');
  const copied = [];
  try {
    if (!fs.existsSync(path.join(destLs, 'leveldb'))) {
      fs.cpSync(legacyLs, destLs, { recursive: true });
      const lock = path.join(destLs, 'leveldb', 'LOCK');
      if (fs.existsSync(lock)) { try { fs.unlinkSync(lock); } catch (err) {} }
      copied.push('localStorage');
    }
    const legacyIdb = path.join(legacyDefault, 'IndexedDB');
    if (fs.existsSync(legacyIdb) && !fs.existsSync(destIdb)) {
      fs.cpSync(legacyIdb, destIdb, { recursive: true });
      copied.push('IndexedDB');
    }
  } catch (err) {
    return { done: false, copied, error: String((err && err.message) || err) };
  }
  const info = { done: copied.length > 0, copied, from: legacyDefault, at: new Date().toISOString() };
  if (copied.length) { try { fs.writeFileSync(marker, JSON.stringify(info, null, 2), 'utf8'); } catch (err) {} }
  return info;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.wasm': 'application/wasm'
};

function startLocalServer(webRootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let rel = '/';
      try {
        const u = new URL(req.url, LOCAL_ORIGIN);
        rel = decodeURIComponent(u.pathname || '/');
      } catch (err) {
        res.writeHead(400); res.end('Bad Request'); return;
      }
      if (rel.endsWith('/')) rel += 'index.html';
      const filePath = path.normalize(path.join(webRootDir, rel));
      const rootWithSep = webRootDir.endsWith(path.sep) ? webRootDir : webRootDir + path.sep;
      if (!filePath.startsWith(rootWithSep)) { res.writeHead(403); res.end('Forbidden'); return; }
      fs.stat(filePath, (err, st) => {
        if (err || !st.isFile()) {
          if (!err && st.isDirectory()) {
            res.writeHead(302, { Location: rel.replace(/\/?$/, '/') });
            res.end();
            return;
          }
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not Found'); return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Content-Length': st.size,
          'Cache-Control': 'no-cache'
        });
        if (req.method === 'HEAD') { res.end(); return; }
        fs.createReadStream(filePath).pipe(res);
      });
    });
    server.on('error', reject);
    server.listen(LOCAL_PORT, '127.0.0.1', () => resolve(server));
  });
}

function iconPath() {
  const p = path.join(webRoot, 'assets', 'app-icon.ico');
  return fs.existsSync(p) ? p : undefined;
}

function readWindowState() {
  const fallback = { width: 1440, height: 900 };
  try {
    const st = JSON.parse(fs.readFileSync(path.join(dataDir, 'window-state.json'), 'utf8'));
    if (st && st.width >= 900 && st.height >= 600) {
      const out = { width: st.width, height: st.height };
      if (st.maximized) out.maximized = true;
      if (Number.isFinite(st.x) && Number.isFinite(st.y)) {
        const visible = require('electron').screen.getAllDisplays().some((d) => {
          const a = d.workArea;
          return st.x < a.x + a.width - 80 && st.x + st.width > a.x + 80 && st.y < a.y + a.height - 80 && st.y + st.height > a.y + 80;
        });
        if (visible) { out.x = st.x; out.y = st.y; }
      }
      return out;
    }
  } catch (err) {}
  return fallback;
}

function saveWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    const maximized = mainWindow.isMaximized();
    const b = maximized ? mainWindow.getNormalBounds() : mainWindow.getBounds();
    fs.writeFileSync(path.join(dataDir, 'window-state.json'), JSON.stringify({
      x: b.x, y: b.y, width: b.width, height: b.height, maximized
    }, null, 2), 'utf8');
  } catch (err) {}
}

function scheduleSaveWindowState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveWindowState, 350);
}

function showMain(hash) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
  if (hash) {
    mainWindow.webContents.executeJavaScript("try{location.hash=" + JSON.stringify(hash) + "}catch(e){}").catch(() => {});
  }
}

function createMainWindow(startHidden) {
  const st = readWindowState();
  mainWindow = new BrowserWindow({
    width: st.width,
    height: st.height,
    x: st.x,
    y: st.y,
    minWidth: 1024,
    minHeight: 660,
    show: false,
    title: APP_NAME,
    icon: iconPath(),
    backgroundColor: '#f6f4ee',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      backgroundThrottling: false,
      devTools: !app.isPackaged
    }
  });
  if (st.maximized) mainWindow.maximize();
  mainWindow.once('ready-to-show', () => {
    if (!startHidden) mainWindow.show();
  });
  mainWindow.on('resize', scheduleSaveWindowState);
  mainWindow.on('move', scheduleSaveWindowState);
  mainWindow.on('close', (event) => {
    if (isQuitting) { saveWindowState(); return; }
    if (prefs.closeToTray) {
      event.preventDefault();
      saveWindowState();
      mainWindow.hide();
      if (!trayHintShown && Notification.isSupported() && prefs.notifications) {
        trayHintShown = true;
        try { new Notification({ title: APP_NAME, body: '已最小化到系统托盘，学习计时、到期检查与背景音乐继续在后台运行；点托盘图标可重新打开。', icon: iconPath() }).show(); } catch (err) {}
      }
    } else {
      saveWindowState();
    }
  });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url) && !url.startsWith(LOCAL_ORIGIN)) { shell.openExternal(url); return { action: 'deny' }; }
    /* 学科页、单个实验室、工具的新窗口：沿用同一套预加载与后台播放能力，音乐不断 */
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        width: 1320,
        height: 920,
        minWidth: 960,
        minHeight: 640,
        autoHideMenuBar: true,
        backgroundColor: '#0f1715',
        webPreferences: {
          preload: path.join(__dirname, 'preload.js'),
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: false,
          spellcheck: false,
          backgroundThrottling: false
        }
      }
    };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(LOCAL_ORIGIN)) { event.preventDefault(); if (/^https?:\/\//i.test(url)) shell.openExternal(url); }
  });
  mainWindow.webContents.on('did-fail-load', (event, code, desc, url, isMainFrame) => {
    if (isMainFrame) logLine('ERROR', 'did-fail-load ' + code + ' ' + desc + ' ' + url);
  });
  mainWindow.webContents.on('render-process-gone', (event, details) => {
    logLine('ERROR', 'render-process-gone ' + JSON.stringify(details));
  });
  mainWindow.on('unresponsive', () => logLine('WARN', 'window unresponsive'));
  setupWindowShortcuts(mainWindow);
  mainWindow.loadURL(LOCAL_ORIGIN + '/');
}

function isSoundPlaying() {
  return !!(soundState.hasTrack && soundState.playing && !soundState.paused);
}

function sendSound(action) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const code = "window.WBSound && typeof WBSound.desktopCommand === 'function' ? WBSound.desktopCommand(" + JSON.stringify(String(action || '')) + ") : null";
  mainWindow.webContents.executeJavaScript(code, true).catch(() => {});
}

function buildTrayMenu() {
  const autoStart = getAutoStart();
  const playing = isSoundPlaying();
  const current = soundState.hasTrack
    ? (soundState.label || '背景音乐') + (playing ? '' : '（已暂停）')
    : '未在播放';
  return Menu.buildFromTemplate([
    { label: '打开守中致通', click: () => showMain() },
    { type: 'separator' },
    { label: '今日学习', click: () => showMain('#today') },
    { label: '学情与指标报告', click: () => openMetricsReport() },
    { label: '软件设置…', click: () => openSoftwareSettings() },
    {
      label: '软件',
      submenu: [
        { label: '重新加载界面', click: () => reloadMainWindow() },
        { label: '重启守中致通', click: () => restartApp() },
        { label: '关于守中致通', click: () => { showMain(); showAboutDialog(); } },
        { type: 'separator' },
        { label: '打开数据目录', click: () => shell.openPath(dataDir) }
      ]
    },
    { type: 'separator' },
    {
      label: '背景音乐',
      submenu: [
        { label: '当前：' + current, enabled: false },
        { type: 'separator' },
        { label: playing ? '暂停背景音乐' : '播放背景音乐', click: () => sendSound(playing ? 'pause' : 'play') },
        { label: '上一首', click: () => sendSound('prev') },
        { label: '下一首', click: () => sendSound('next') }
      ]
    },
    {
      label: '开机自动启动（后台）',
      type: 'checkbox',
      checked: autoStart,
      click: (item) => { setPref('autoStart', !!item.checked); }
    },
    { type: 'separator' },
    { label: '退出守中致通', click: () => { isQuitting = true; saveWindowState(); app.quit(); } }
  ]);
}

function refreshTray() {
  if (!tray) return;
  tray.setContextMenu(buildTrayMenu());
  const tip = APP_NAME + ' · 本地学习工作台' + (isSoundPlaying() ? ' · 正在播放：' + (soundState.label || '背景音乐') : '');
  try { tray.setToolTip(tip); } catch (err) {}
}

function createTray() {
  try {
    const img = nativeImage.createFromPath(iconPath());
    tray = new Tray(img);
    tray.setToolTip(APP_NAME + ' · 本地学习工作台');
    refreshTray();
    tray.on('click', () => {
      if (mainWindow && mainWindow.isVisible()) mainWindow.hide();
      else showMain();
    });
    tray.on('double-click', () => showMain());
  } catch (err) {
    tray = null;
    logLine('ERROR', 'tray create failed: ' + String((err && err.message) || err));
  }
}

const RUN_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const AUTOSTART_NAME = 'ShouzhongZhitong';

function autoStartCommand(enabled) {
  const args = app.isPackaged ? ['--hidden'] : [app.getAppPath(), '--hidden'];
  const parts = [process.execPath].concat(args).map((s) => '"' + String(s).replace(/"/g, '\\"') + '"');
  return parts.join(' ');
}

function getAutoStart() {
  if (process.platform !== 'win32') return false;
  try {
    const out = execFileSync('reg', ['query', RUN_KEY, '/v', AUTOSTART_NAME], { stdio: ['ignore', 'pipe', 'ignore'] }).toString();
    return out.includes(AUTOSTART_NAME);
  } catch (err) { return false; }
}

function setAutoStart(enabled) {
  if (process.platform !== 'win32') return;
  try {
    if (enabled) {
      execFileSync('reg', ['add', RUN_KEY, '/v', AUTOSTART_NAME, '/t', 'REG_SZ', '/d', autoStartCommand(true), '/f'], { stdio: 'ignore' });
    } else {
      execFileSync('reg', ['delete', RUN_KEY, '/v', AUTOSTART_NAME, '/f'], { stdio: 'ignore' });
    }
  } catch (err) {}
}

function runInMain(code, delay) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const wc = mainWindow.webContents;
  const run = () => setTimeout(() => { wc.executeJavaScript(code, true).catch(() => {}); }, delay == null ? 140 : delay);
  if (wc.isLoading()) wc.once('did-finish-load', run);
  else run();
}

function openSoftwareSettings() {
  showMain();
  runInMain("(function(){var n=0;var t=setInterval(function(){n+=1;if(window.WBSettings){clearInterval(t);window.WBSettings.open('software');}else if(n>25){clearInterval(t);}},100);})()", 120);
}

function openMetricsReport() {
  showMain('#progress');
  runInMain("(function(){var n=0;var t=setInterval(function(){n+=1;var b=document.getElementById('metrics-open');if(b){clearInterval(t);b.click();}else if(n>30){clearInterval(t);}},100);})()", 260);
}

function setPref(key, value) {
  if (!(key in prefs)) return prefs;
  prefs[key] = !!value;
  if (key === 'autoStart') {
    setAutoStart(prefs.autoStart);
    prefs.autoStart = getAutoStart();
  }
  writePrefs();
  refreshTray();
  return prefs;
}

async function collectBackupJson() {
  const code = `(async () => {
    const ls = {};
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k !== null) ls[k] = localStorage.getItem(k);
    }
    const files = {};
    let db = null;
    try {
      db = await new Promise((resolve) => {
        const req = indexedDB.open('wb-quick-files', 1);
        req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('files')) req.result.createObjectStore('files', { keyPath: 'id' }); };
        req.onerror = () => resolve(null);
        req.onsuccess = () => resolve(req.result);
      });
    } catch (err) { db = null; }
    if (db && db.objectStoreNames.contains('files')) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction('files', 'readonly');
          const r = tx.objectStore('files').getAll();
          r.onerror = () => resolve();
          r.onsuccess = async () => {
            try {
              for (const item of (r.result || [])) {
                const blob = item.blob;
                let b64 = null, type = blob && blob.type || 'application/octet-stream', name = blob && blob.name || '';
                if (blob) {
                  const buf = await blob.arrayBuffer();
                  const bytes = new Uint8Array(buf);
                  let bin = '';
                  for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
                  b64 = btoa(bin);
                }
                files[item.id] = { savedAt: item.savedAt || Date.now(), type, name, b64 };
              }
            } catch (err) {}
            resolve();
          };
        } catch (err) { resolve(); }
      });
    }
    return JSON.stringify({ schema: 'shouzhong-backup/v1', exportedAt: new Date().toISOString(), origin: location.origin, localStorage: ls, indexedDb: { 'wb-quick-files': files } });
  })()`;
  return mainWindow.webContents.executeJavaScript(code, true);
}

async function backupData() {
  if (!mainWindow || mainWindow.isDestroyed()) return { ok: false, error: '主窗口不可用' };
  let payload;
  try { payload = await collectBackupJson(); } catch (err) { return { ok: false, error: String((err && err.message) || err) }; }
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 13);
  const result = await dialog.showSaveDialog(mainWindow, {
    title: '备份守中致通数据',
    defaultPath: path.join(app.getPath('documents'), '守中致通备份-' + stamp + '.json'),
    filters: [{ name: '守中致通备份 JSON', extensions: ['json'] }]
  });
  if (result.canceled || !result.filePath) return { ok: false, canceled: true };
  try { fs.writeFileSync(result.filePath, payload, 'utf8'); } catch (err) { return { ok: false, error: String((err && err.message) || err) }; }
  let parsed = null;
  try { parsed = JSON.parse(payload); } catch (err) {}
  const keys = parsed && parsed.localStorage ? Object.keys(parsed.localStorage).length : 0;
  const files = parsed && parsed.indexedDb && parsed.indexedDb['wb-quick-files'] ? Object.keys(parsed.indexedDb['wb-quick-files']).length : 0;
  return { ok: true, path: result.filePath, keys, files };
}

async function restoreData() {
  if (!mainWindow || mainWindow.isDestroyed()) return { ok: false, error: '主窗口不可用' };
  const pick = await dialog.showOpenDialog(mainWindow, {
    title: '从备份恢复守中致通数据',
    filters: [{ name: '守中致通备份 JSON', extensions: ['json'] }],
    properties: ['openFile']
  });
  if (pick.canceled || !pick.filePaths || !pick.filePaths[0]) return { ok: false, canceled: true };
  let raw;
  try { raw = fs.readFileSync(pick.filePaths[0], 'utf8'); } catch (err) { return { ok: false, error: '读取备份失败' }; }
  let data;
  try { data = JSON.parse(raw); } catch (err) { return { ok: false, error: '备份文件不是有效 JSON' }; }
  if (!data || data.schema !== 'shouzhong-backup/v1' || !data.localStorage || typeof data.localStorage !== 'object') {
    return { ok: false, error: '不是守中致通 v1 备份文件' };
  }
  const choice = await dialog.showMessageBox(mainWindow, {
    type: 'warning',
    buttons: ['取消', '确认恢复'],
    defaultId: 0,
    cancelId: 0,
    title: '确认从备份恢复',
    message: '恢复将覆盖当前本机的学习数据（今日任务、错题本、进度、偏好与速记附件）。',
    detail: '备份导出时间：' + (data.exportedAt || '未知') + '\n备份中的 localStorage 键数：' + Object.keys(data.localStorage).length
  });
  if (choice.response !== 1) return { ok: false, canceled: true };
  const payload = JSON.stringify({ localStorage: data.localStorage, files: (data.indexedDb && data.indexedDb['wb-quick-files']) || {} });
  const code = `(async () => {
    const payload = ${payload};
    try { localStorage.clear(); } catch (err) {}
    for (const k of Object.keys(payload.localStorage)) { try { localStorage.setItem(k, payload.localStorage[k]); } catch (err) {} }
    try {
      const db = await new Promise((resolve) => {
        const req = indexedDB.open('wb-quick-files', 1);
        req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('files')) req.result.createObjectStore('files', { keyPath: 'id' }); };
        req.onerror = () => resolve(null);
        req.onsuccess = () => resolve(req.result);
      });
      if (db && db.objectStoreNames.contains('files')) {
        await new Promise((resolve) => {
          const tx = db.transaction('files', 'readwrite');
          const store = tx.objectStore('files');
          store.clear();
          for (const id of Object.keys(payload.files)) {
            const f = payload.files[id];
            if (!f || !f.b64) continue;
            try {
              const bin = atob(f.b64);
              const bytes = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
              store.put({ id, blob: new Blob([bytes], { type: f.type || 'application/octet-stream' }), savedAt: f.savedAt || Date.now() });
            } catch (err) {}
          }
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      }
    } catch (err) {}
    return true;
  })()`;
  try { await mainWindow.webContents.executeJavaScript(code, true); } catch (err) { return { ok: false, error: '写入本机数据失败' }; }
  mainWindow.webContents.reload();
  return { ok: true };
}

function startDueWatcher() {
  if (dueTimer) return;
  const check = async () => {
    if (!prefs.notifications || !mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isVisible() && mainWindow.isFocused()) return;
    try {
      const raw = await mainWindow.webContents.executeJavaScript("(function(){try{var q=(window.WB&&WB.LS&&WB.LS.query&&WB.LS.query.dueQueue)?WB.LS.query.dueQueue({}):[];return JSON.stringify({n:Array.isArray(q)?q.length:0});}catch(e){return null;}})()");
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data.n) return;
      const stateFile = path.join(dataDir, 'notify-state.json');
      let state = {};
      try { state = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch (err) {}
      const today = new Date().toISOString().slice(0, 10);
      if (state.dueDate === today && state.dueCount === data.n) return;
      try { fs.writeFileSync(stateFile, JSON.stringify({ dueDate: today, dueCount: data.n }), 'utf8'); } catch (err) {}
      if (!Notification.isSupported()) return;
      const note = new Notification({ title: '守中致通 · 到期复习', body: '有 ' + data.n + ' 张卡片到期，点这里打开学情与复习。', icon: iconPath() });
      note.on('click', () => showMain('#progress'));
      note.show();
    } catch (err) {}
  };
  setTimeout(check, 25000);
  dueTimer = setInterval(check, 300000);
}

function registerIpc() {
  ipcMain.handle('desktop:info', () => appInfo());
  ipcMain.handle('desktop:about', () => { showAboutDialog(); return true; });
  ipcMain.handle('desktop:update-notes', () => { showUpdateNotesDialog(); return true; });
  ipcMain.handle('desktop:open-logs', () => openLogDir());
  ipcMain.handle('desktop:diagnostics', () => getDiagnosticsText());
  ipcMain.handle('desktop:copy-diagnostics', () => {
    try { clipboard.writeText(getDiagnosticsText()); logLine('INFO', 'diagnostics copied'); return { ok: true }; }
    catch (err) { return { ok: false, error: String((err && err.message) || err) }; }
  });
  ipcMain.handle('desktop:open-settings', () => { openSoftwareSettings(); return true; });
  ipcMain.handle('desktop:sound-command', (event, action) => { sendSound(action); return { ok: true }; });
  ipcMain.on('desktop:sound-state', (event, incoming) => {
    if (!mainWindow || mainWindow.isDestroyed() || event.sender !== mainWindow.webContents) return;
    const next = {
      id: String((incoming && incoming.id) || ''),
      label: String((incoming && incoming.label) || ''),
      playing: !!(incoming && incoming.playing),
      paused: !!(incoming && incoming.paused),
      hasTrack: !!(incoming && incoming.hasTrack)
    };
    if (JSON.stringify(next) === JSON.stringify(soundState)) return;
    soundState = next;
    refreshTray();
  });
  ipcMain.handle('desktop:open-data', () => shell.openPath(dataDir));
  ipcMain.handle('desktop:open-webroot', () => shell.openPath(webRoot));
  ipcMain.handle('desktop:get-prefs', () => ({ ...prefs, autoStart: getAutoStart() }));
  ipcMain.handle('desktop:set-pref', (event, key, value) => ({ ...prefs, ...setPref(key, value), autoStart: getAutoStart() }));
  ipcMain.handle('desktop:notify', (event, payload) => {
    if (!prefs.notifications || !Notification.isSupported()) return false;
    try {
      new Notification({ title: String((payload && payload.title) || APP_NAME), body: String((payload && payload.body) || ''), icon: iconPath() }).show();
      return true;
    } catch (err) { return false; }
  });
  ipcMain.handle('desktop:backup', () => backupData());
  ipcMain.handle('desktop:restore', () => restoreData());
  ipcMain.handle('desktop:reload', () => { reloadMainWindow(); return true; });
  ipcMain.handle('desktop:restart', () => { setTimeout(restartApp, 80); return true; });
  ipcMain.handle('desktop:quit', () => { isQuitting = true; saveWindowState(); app.quit(); return true; });
}

function setupSession() {
  try {
    session.defaultSession.webRequest.onBeforeRequest({ urls: [LOCAL_ORIGIN + '/sw.js*'] }, (details, callback) => callback({ cancel: true }));
  } catch (err) {}
  session.defaultSession.on('will-download', (event, item) => {
    try {
      item.setSaveDialogOptions({
        title: '保存文件',
        defaultPath: path.join(app.getPath('downloads'), item.getFilename())
      });
    } catch (err) {}
  });
}

async function start() {
  webRoot = findWebRoot();
  const startHidden = process.argv.includes('--hidden');
  if (!webRoot) {
    app.whenReady().then(() => { dialog.showErrorBox('守中致通启动失败', '找不到工作台页面目录（安装包应内置 resources/web；开发态应有 应用/index.html）。请重新运行构建脚本生成安装包，或设置环境变量 SZT_APP_ROOT 指向应用目录。'); app.quit(); });
    return;
  }
  dataDir = resolveDataDir();
  app.setPath('userData', dataDir);
  prefsFile = path.join(dataDir, 'desktop-prefs.json');
  initLogging();
  logLine('INFO', 'start version=' + readBuildVersion() + ' packaged=' + app.isPackaged + ' webRoot=' + webRoot);
  process.on('uncaughtException', (err) => { logLine('ERROR', 'uncaughtException ' + String((err && err.stack) || err)); });
  process.on('unhandledRejection', (err) => { logLine('ERROR', 'unhandledRejection ' + String((err && err.stack) || err)); });
  readPrefs();
  migrationInfo = migrateLegacy(webRoot);
  if (prefs.autoStart || getAutoStart()) {
    // keep Windows login item in sync with the saved preference
  }
  try {
    httpServer = await startLocalServer(webRoot);
  } catch (err) {
    logLine('ERROR', 'local server failed port=' + LOCAL_PORT + ' ' + String((err && err.message) || err));
    app.whenReady().then(() => {
      dialog.showErrorBox('守中致通启动失败', '本地端口 ' + LOCAL_PORT + ' 被占用或无法启动本地服务。请先退出旧版守中致通窗口或其他占用该端口的程序后再打开。');
      app.quit();
    });
    return;
  }
  app.on('second-instance', () => { showMain(); });
  app.on('before-quit', () => { isQuitting = true; saveWindowState(); logLine('INFO', 'before-quit'); });
  app.on('window-all-closed', () => { if (isQuitting) app.quit(); });
  app.on('activate', () => { showMain(); });
  await app.whenReady();
  setupSession();
  Menu.setApplicationMenu(null);
  createMainWindow(startHidden);
  createTray();
  registerIpc();
  startDueWatcher();
  try {
    globalShortcut.register('CommandOrControl+Alt+S', () => {
      if (mainWindow && mainWindow.isVisible() && mainWindow.isFocused()) mainWindow.hide();
      else showMain();
    });
  } catch (err) {}
  const mediaKeys = {
    MediaPlayPause: () => sendSound('toggle'),
    MediaNextTrack: () => sendSound('next'),
    MediaPreviousTrack: () => sendSound('prev')
  };
  Object.keys(mediaKeys).forEach((key) => {
    try {
      if (globalShortcut.register(key, mediaKeys[key])) mediaKeysRegistered += 1;
    } catch (err) {}
  });
  app.on('will-quit', () => {
    logLine('INFO', 'will-quit');
    globalShortcut.unregisterAll();
    if (dueTimer) clearInterval(dueTimer);
    if (httpServer) { try { httpServer.close(); } catch (err) {} }
  });
}

if (!gotLock) {
  app.quit();
} else {
  start().catch((err) => {
    logLine('ERROR', 'start failed ' + String((err && err.stack) || err));
    try {
      dialog.showErrorBox('守中致通启动失败', String((err && err.message) || err));
    } catch (e) {}
    app.quit();
  });
}