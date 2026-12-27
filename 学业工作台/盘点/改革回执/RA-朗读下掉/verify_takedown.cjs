const { app, BrowserWindow } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const APP = 'E:/高中系统工程/学业工作台/应用';
const EV = 'E:/高中系统工程/学业工作台/盘点/改革回执/RA-朗读下掉';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.pdf': 'application/pdf', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  try {
    const u = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = u === '/' ? 'index.html' : u.replace(/^\/+/, '');
    const full = path.resolve(APP, rel);
    if (!full.startsWith(path.resolve(APP))) { res.writeHead(403); return res.end(); }
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(full).pipe(res);
  } catch (e) { res.writeHead(500); res.end(String(e)); }
});
const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'szt-ra-'));
app.setPath('userData', PROFILE);
app.commandLine.appendSwitch('disable-gpu');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(win, expr, tries, gap) { for (let i = 0; i < tries; i++) { const ok = await win.webContents.executeJavaScript(expr).catch(() => false); if (ok) return true; await sleep(gap); } return false; }
async function main() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const win = new BrowserWindow({ width: 1440, height: 1100, x: 20, y: 20, show: false, webPreferences: { partition: 'ra-verify', contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const pageErrors = [], consoleErrors = [];
  win.webContents.on('console-message', (e, level, message) => { if (level >= 3 && !/Electron Security Warning/.test(message)) consoleErrors.push(message); });
  win.webContents.on('render-process-gone', (e, d) => pageErrors.push('render-gone:' + (d && d.reason)));
  await win.loadURL(`http://127.0.0.1:${port}/index.html#subject/YW/recite`);
  await waitFor(win, `!!window.WB`, 40, 200);
  await win.webContents.executeJavaScript(`localStorage.setItem('sz-prefs-onboarding-v1', JSON.stringify({ seen: true }));`);
  await win.webContents.reload();
  await waitFor(win, `!!(window.WB && document.querySelector('.recite-pane') && document.querySelector('.bibei-section'))`, 80, 250);
  await sleep(600);
  const recite = await win.webContents.executeJavaScript(`(() => {
    const view = document.querySelector('#view') || document.body;
    const text = view.textContent.replace(/\\s+/g, ' ').trim();
    const api = window.WB && window.WB.reciteUi;
    const picks = Array.from(document.querySelectorAll('.recite-pick'));
    let switched = null;
    if (picks.length > 1) {
      picks[1].click();
      const panes = Array.from(document.querySelectorAll('.recite-pane'));
      switched = panes.filter(p => !p.hidden).length === 1 && !panes[1].hidden;
    }
    const tabs = Array.from(document.querySelectorAll('.recite-pane:not([hidden]) .rtab'));
    let tabOk = null;
    if (tabs.length > 1) { tabs[1].click(); tabOk = tabs[1].getAttribute('aria-selected') === 'true'; }
    return {
      hash: location.hash,
      textLen: text.length,
      hasDengGao: text.includes('登高'),
      speaks: document.querySelectorAll('[data-action="speak-tpl"],[data-action="speak-selection"],[data-action="stop-speak"],[data-action="toggle-speak"],[data-action="recite-audio-toggle"],[data-recite-audio],audio[src*="recite"]').length,
      audioCount: document.querySelectorAll('audio').length,
      voiceBar: document.querySelectorAll('[data-recite-audio],[data-audio-seek],.recite-voice,.recite-voice-fold').length,
      textBad: ['本机朗读', '朗读音频', '本机朗读设置', '朗读设置'].filter(w => text.includes(w)),
      api: { WBReader: typeof window.WBReader, WBVoice: typeof window.WBVoice, WBSpeakSample: typeof window.WBSpeakSample, reciteUiPick: !!(api && typeof api.pick === 'function'), toggleAudio: !!(api && api.toggleAudio) },
      picks: picks.length, switched, tabOk,
      apiCount: window.WB ? Object.keys(window.WB).filter(k => /Voice|Reader/.test(k)) : []
    };
  })()`);
  await win.webContents.capturePage().then((img) => fs.writeFileSync(path.join(EV, 'electron-recite-1440.png'), img.toPNG()));
  const settings = await win.webContents.executeJavaScript(`(async () => {
    window.WBSettings.open('sound');
    await new Promise(r => setTimeout(r, 700));
    const rootEl = document.querySelector('.wb-settings, #wbSettings, [data-wb-settings]') || document.body;
    const pane = document.querySelector('.wb-pane.on[data-pane="sound"]') || document.querySelector('[data-pane="sound"]') || document.body;
    const text = pane.textContent.replace(/\\s+/g, ' ').trim();
    return {
      open: !!document.querySelector('.wb-settings.open, .wb-drawer.open, .wb-modal.open') || text.length > 20,
      textLen: text.length,
      hasBgm: text.includes('背景音乐'), hasSfx: text.includes('界面提示音'), hasSfxBoard: text.includes('提示音试听'),
      voiceNodes: document.querySelectorAll('#wbVoice,#wbVoiceEn,#wbVoiceTry,#wbVoiceEnTry,#wbVoiceRefresh,[data-voice-tpl],[data-voice-block]').length,
      badWords: ['声音模板', '更多系统音色', '朗读时压低其他声音', '语速'].filter(w => text.includes(w)),
      speakGroup: text.includes('朗读')
    };
  })()`);
  await win.webContents.capturePage().then((img) => fs.writeFileSync(path.join(EV, 'electron-settings-sound-1440.png'), img.toPNG()));
  const chk = {
    reciteBoot: recite.hash === '#subject/YW/recite' && recite.textLen > 600 && recite.hasDengGao,
    noReciteNodes: recite.speaks === 0 && recite.voiceBar === 0 && recite.audioCount === 0 && recite.textBad.length === 0,
    noVoiceApi: recite.api.WBReader === 'undefined' && recite.api.WBVoice === 'undefined' && recite.api.WBSpeakSample === 'undefined' && recite.api.toggleAudio === false,
    reciteWorks: recite.api.reciteUiPick === true && recite.picks > 0 && recite.switched === true && recite.tabOk === true,
    settingsBoot: settings.open === true && settings.hasBgm && settings.hasSfx && settings.hasSfxBoard,
    settingsNoVoice: settings.voiceNodes === 0 && settings.badWords.length === 0 && settings.speakGroup === false,
    errors: pageErrors.length === 0 && consoleErrors.length === 0
  };
  const result = { recite, settings, checks: chk, pageErrors, consoleErrors, profile: PROFILE };
  fs.writeFileSync(path.join(EV, 'verify-electron.log'), JSON.stringify(result, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(result, null, 2));
  const ok = Object.values(chk).every(Boolean);
  try { win.destroy(); } catch (e) {}
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) {}
  app.exit(ok ? 0 : 1);
}
app.whenReady().then(main).catch((e) => { try { fs.writeFileSync(path.join(EV, 'verify-electron-error.log'), String(e && e.stack || e), 'utf8'); } catch (x) {} console.error(e); app.exit(1); });