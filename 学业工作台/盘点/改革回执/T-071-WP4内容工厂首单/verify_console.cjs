const { app, BrowserWindow } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const APP = 'E:/高中系统工程/学业工作台/应用';
const EV = 'E:/高中系统工程/学业工作台/盘点/改革回执/T-071-WP4内容工厂首单';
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

const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'szt-t071-'));
app.setPath('userData', PROFILE);
app.commandLine.appendSwitch('disable-gpu');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(win, expr, tries, gap) {
  for (let i = 0; i < tries; i++) {
    const ok = await win.webContents.executeJavaScript(expr).catch(() => false);
    if (ok) return true;
    await sleep(gap);
  }
  return false;
}

async function main() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const win = new BrowserWindow({ width: 1440, height: 1100, x: 20, y: 20, show: false, webPreferences: { partition: 't071-verify', contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const pageErrors = [];
  const consoleErrors = [];
  win.webContents.on('console-message', (e, level, message) => {
    if (level >= 3 && !/Electron Security Warning/.test(message)) consoleErrors.push(message);
  });
  win.webContents.on('render-process-gone', (e, d) => pageErrors.push('render-gone:' + (d && d.reason)));
  await win.loadURL(`http://127.0.0.1:${port}/index.html#build`);
  await waitFor(win, `!!window.WB`, 40, 200);
  await win.webContents.executeJavaScript(`localStorage.setItem('sz-prefs-onboarding-v1', JSON.stringify({ seen: true }));`);
  await win.webContents.reload();
  await waitFor(win, `!!(window.WB && window.WB.ContentFactory && document.querySelector('[data-cf-panel]'))`, 80, 250);
  await sleep(600);

  const info = async () => win.webContents.executeJavaScript(`(() => {
    const el = document.querySelector('[data-cf-panel]');
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return {
      hash: location.hash,
      schema: window.WB.ContentFactory && window.WB.ContentFactory.SCHEMA,
      dataSchema: window.WB_CONTENT_FACTORY && window.WB_CONTENT_FACTORY.schema,
      active: el.dataset.cfActive,
      repair: el.dataset.cfRepair,
      week: el.dataset.cfWeek,
      audit: el.dataset.cfAudit,
      batch: el.dataset.cfBatch,
      states: Array.from(el.querySelectorAll('[data-cf-state]')).map((s) => s.dataset.cfState + ':' + s.textContent.replace(/\\s+/g, ' ').trim()),
      metrics: Array.from(el.querySelectorAll('[data-cf-metric]')).map((s) => s.dataset.cfMetric + ':' + s.textContent.replace(/\\s+/g, ' ').trim()),
      items: Array.from(el.querySelectorAll('[data-cf-item]')).length,
      panelText: el.textContent.replace(/\\s+/g, ' ').trim(),
      leakId: /GK2026-/.test(el.textContent),
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      elLeft: Math.round(rect.left), elRight: Math.round(rect.right), elWidth: Math.round(rect.width),
      panelOverflow: rect.right > window.innerWidth + 1
    };
  })()`);

  const desktop = await info();
  await win.webContents.executeJavaScript(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))))`);
  await win.webContents.capturePage().then((img) => fs.writeFileSync(path.join(EV, 'electron-build-1440.png'), img.toPNG()));

  await win.setContentSize(390, 900);
  await sleep(500);
  const mobile = await info();
  await win.webContents.capturePage().then((img) => fs.writeFileSync(path.join(EV, 'electron-build-390.png'), img.toPNG()));

  const chk = {
    boot: !!desktop && desktop.schema === 'workbench/content-factory/v1' && desktop.dataSchema === 'workbench/content-factory/v1' && desktop.hash === '#build',
    metrics: !!desktop && desktop.active === '50' && desktop.repair === '800' && desktop.week === '50' && desktop.audit === '10/10' && desktop.batch === '2026-12-27-A',
    states: !!desktop && desktop.states.length === 6 && desktop.states.some((s) => /^active:/.test(s) && /50/.test(s)) && desktop.states.some((s) => /^needs-repair:/.test(s) && /800/.test(s)),
    items: !!desktop && desktop.items === 6 && desktop.metrics.length === 4,
    noLeak: !!desktop && !desktop.leakId && desktop.panelText.indexOf('抽检 10 题全过') >= 0,
    desktop1440: !!desktop && !desktop.overflow && !desktop.panelOverflow && desktop.elWidth > 600,
    mobile390: !!mobile && Math.abs(mobile.innerWidth - 390) <= 2 && !mobile.overflow && !mobile.panelOverflow,
    errors: pageErrors.length === 0 && consoleErrors.length === 0
  };
  const result = { desktop, mobile, checks: chk, pageErrors, consoleErrors, profile: PROFILE };
  fs.writeFileSync(path.join(EV, 'verify-console.log'), JSON.stringify(result, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(result, null, 2));
  const ok = Object.values(chk).every(Boolean);
  try { win.destroy(); } catch (e) {}
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) {}
  app.exit(ok ? 0 : 1);
}

app.whenReady().then(main).catch((e) => {
  try { fs.writeFileSync(path.join(EV, 'verify-error.log'), String(e && e.stack || e), 'utf8'); } catch (x) {}
  console.error(e);
  app.exit(1);
});