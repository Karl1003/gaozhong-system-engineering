const { app, BrowserWindow } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const APP = 'E:/高中系统工程/学业工作台/应用';
const EV = 'E:/高中系统工程/学业工作台/盘点/改革回执/T-069-WP2阶段作战台英雄位';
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

const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'szt-t069-'));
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
  const win = new BrowserWindow({ width: 1440, height: 1100, x: 20, y: 20, show: false, webPreferences: { partition: 't069-verify', contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const pageErrors = [];
  const consoleErrors = [];
  win.webContents.on('console-message', (e, level, message) => {
    if (level >= 3 && !/Electron Security Warning/.test(message)) consoleErrors.push(message);
  });
  win.webContents.on('render-process-gone', (e, d) => pageErrors.push('render-gone:' + (d && d.reason)));
  const url = `http://127.0.0.1:${port}/index.html#progress`;
  await win.loadURL(url);
  await waitFor(win, `!!window.WB`, 40, 200);
  await win.webContents.executeJavaScript(`localStorage.setItem('sz-prefs-onboarding-v1', JSON.stringify({ seen: true }));`);
  await win.webContents.reload();
  await waitFor(win, `!!(window.WB && window.WB.StageConsole && document.querySelector('[data-pg-console]'))`, 80, 250);
  await sleep(500);

  const result = await win.webContents.executeJavaScript(`(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const q = (s) => document.querySelector(s);
    const qa = (s) => Array.from(document.querySelectorAll(s));
    const consoleInfo = () => {
      const el = q('[data-pg-console]');
      if (!el) return null;
      return {
        view: el.dataset.stageView,
        packVersion: el.dataset.packVersion,
        title: (el.querySelector('.pg-console-title') || {}).textContent || '',
        sub: (el.querySelector('.pg-console-sub') || {}).textContent || '',
        branches: qa('[data-pg-console] [data-branch]').map((b) => ({ key: b.dataset.branch, text: b.textContent.replace(/\\s+/g, ' ').trim() })),
        tabs: qa('[data-pg-console] .pg-console-tab').map((b) => ({ view: b.dataset.stageView, label: b.textContent.trim(), on: b.classList.contains('on') })),
        ledger: qa('[data-pg-console] [data-stage-ledger]').map((b) => ({ key: b.dataset.stageLedger, text: b.textContent.replace(/\\s+/g, ' ').trim() })),
        panel: el.querySelector('[data-stage-panel]') ? el.querySelector('[data-stage-panel]').dataset.stagePanel : '',
        rows: qa('[data-pg-console] .pg-console-row').length,
        tags: qa('[data-pg-console] .pg-console-tag').length,
        items: qa('[data-pg-console] [data-stage-item]').map((b) => ({ id: b.dataset.stageItem, text: b.textContent.trim() })),
        judge: (q('[data-pg-console] [data-stage-judge]') || {}).dataset ? q('[data-pg-console] [data-stage-judge]').dataset.stageJudge : '',
        reason: (q('[data-pg-console] [data-stage-judge]') || {}).dataset ? q('[data-pg-console] [data-stage-judge]').dataset.stageReason : '',
        panelText: (el.querySelector('[data-stage-panel]') || {}).textContent || '',
        railMain: qa('.rail-main').length,
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth
      };
    };
    const out = { boot: null, steps: {} };
    out.boot = {
      version: window.APP_VERSION,
      displayVersion: window.APP_DISPLAY_VERSION,
      consoleSchema: window.WB.StageConsole && window.WB.StageConsole.schema,
      packVersion: window.WB_STAGE_PACK && window.WB_STAGE_PACK.version,
      packBranches: window.WB_STAGE_PACK && window.WB_STAGE_PACK.branches ? [window.WB_STAGE_PACK.branches.sections.total, window.WB_STAGE_PACK.branches.yuwen.total, window.WB_STAGE_PACK.branches.yingyu.total] : null
    };
    out.steps.desktop1440Default = consoleInfo();
    await wait(200);

    const clickTab = async (id) => {
      const b = q('[data-pg-console] [data-action="stage-view"][data-stage-view="' + id + '"]');
      if (!b) return null;
      b.click();
      await wait(260);
      return consoleInfo();
    };
    out.steps.sections = await clickTab('sections');
    out.steps.yuwen = await clickTab('yuwen');
    out.steps.yingyu = await clickTab('yingyu');
    out.steps.today25 = await clickTab('today');

    const clickChip = async (action, val) => {
      const b = q('[data-pg-console] [data-action="' + action + '"][data-value="' + val + '"]');
      if (!b) return null;
      b.click();
      await wait(260);
      return consoleInfo();
    };
    out.steps.today5 = await clickChip('ls-minutes', 5);
    out.steps.today15 = await clickChip('ls-minutes', 15);
    out.steps.today25Again = await clickChip('ls-minutes', 25);

    const persistedBeforeReload = window.WB.LS.store().readPrefs().stageView;
    out.steps.persistedBeforeReload = persistedBeforeReload;
    return out;
  })()`);

  // Reload to verify persisted stageView; then force overview before taking the canonical screenshot.
  await win.webContents.reload();
  await waitFor(win, `!!document.querySelector('[data-pg-console]')`, 60, 200);
  await sleep(350);
  const reloadedViewInitial = await win.webContents.executeJavaScript(`(function () { var el = document.querySelector('[data-pg-console]'); return el ? el.dataset.stageView : ''; })()`);
  await win.webContents.executeJavaScript(`window.WB.LS.store().savePrefs({ stageView: 'overview' });`);
  await win.loadURL(`http://127.0.0.1:${port}/index.html?shot=${Date.now()}#progress`);
  await waitFor(win, `!!document.querySelector('[data-pg-console]')`, 60, 200);
  await sleep(900);
  await win.webContents.executeJavaScript(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))))`);
  await win.webContents.capturePage().then((img) => fs.writeFileSync(path.join(EV, 'electron-stage-console-1440.png'), img.toPNG()));
  const afterReload = await win.webContents.executeJavaScript(`(() => { const el = document.querySelector('[data-pg-console]'); return el ? { view: el.dataset.stageView, hash: location.hash, tabs: Array.from(document.querySelectorAll('[data-pg-console] .pg-console-tab')).map(b => b.dataset.stageView + ':' + b.classList.contains('on')), overflow: document.documentElement.scrollWidth > window.innerWidth + 1, innerWidth: window.innerWidth, scrollWidth: document.documentElement.scrollWidth } : null; })()`);

  // Click real task action from sections view; verify route to lesson and block secId.
  await win.webContents.executeJavaScript(`(async () => { document.querySelector('[data-pg-console] [data-action="stage-view"][data-stage-view="sections"]').click(); await new Promise(r => setTimeout(r, 250)); const b = document.querySelector('[data-pg-console] [data-stage-item="SX-4-4-read"]'); if (b) b.click(); await new Promise(r => setTimeout(r, 700)); })()`);
  const clickResult = await win.webContents.executeJavaScript(`(() => { const cur = window.WB.LS.query.current(); return { hash: location.hash, pageTextHas44: document.body.textContent.indexOf('4.4 对数函数') >= 0, activeSec: cur && cur.targetRefs ? cur.targetRefs.secId : '', activeTitle: cur ? cur.title : '' }; })()`);

  // Reload to progress for mobile check at 390.
  await win.loadURL(`http://127.0.0.1:${port}/index.html?m=${Date.now()}#progress`);
  await waitFor(win, `!!document.querySelector('[data-pg-console]')`, 60, 200);
  await win.setContentSize(390, 900);
  await sleep(500);
  const mobile = await win.webContents.executeJavaScript(`(async () => {
    let el = document.querySelector('[data-pg-console]');
    if (!el) return null;
    const b = el.querySelector('[data-action="stage-view"][data-stage-view="overview"]');
    if (b) b.click();
    await new Promise(r => setTimeout(r, 350));
    el = document.querySelector('[data-pg-console]');
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return {
      innerWidth: window.innerWidth,
      docScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      elLeft: Math.round(rect.left), elRight: Math.round(rect.right), elWidth: Math.round(rect.width),
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      consoleOverflow: rect.right > window.innerWidth + 1,
      tabsWrap: Array.from(el.querySelectorAll('.pg-console-tab')).every(t => t.getBoundingClientRect().right <= window.innerWidth + 1),
      branchesCols: getComputedStyle(el.querySelector('.pg-console-branches')).gridTemplateColumns,
      statsCols: getComputedStyle(el.querySelector('.pg-console-stats')).gridTemplateColumns
    };
  })()`);
  await win.webContents.capturePage().then((img) => fs.writeFileSync(path.join(EV, 'electron-stage-console-390.png'), img.toPNG()));

  result.afterReload = afterReload;
  result.reloadedViewInitial = reloadedViewInitial;
  result.clickResult = clickResult;
  result.mobile390 = mobile;
  result.profile = PROFILE;
  result.pageErrors = pageErrors;
  result.consoleErrors = consoleErrors;
  const s = result.steps || {};
  const chk = {
    boot: result.boot && result.boot.consoleSchema === 'workbench/stage-console/v1' && result.boot.packVersion === '2026-12-27.2' && JSON.stringify(result.boot.packBranches) === '[82,22,8]',
    default1440: s.desktop1440Default && s.desktop1440Default.view === 'overview' && /离估算考试还有/.test(s.desktop1440Default.title) && /29/.test(s.desktop1440Default.title) && s.desktop1440Default.branches.length === 3 && s.desktop1440Default.branches[0].text.indexOf('82') >= 0 && s.desktop1440Default.branches[1].text.indexOf('22') >= 0 && s.desktop1440Default.branches[2].text.indexOf('8') >= 0 && s.desktop1440Default.tabs.length === 5 && s.desktop1440Default.ledger.length === 4 && s.desktop1440Default.rows === 6 && !s.desktop1440Default.overflow && s.desktop1440Default.railMain === 5,
    sections: s.sections && s.sections.view === 'sections' && s.sections.rows === 4 && s.sections.items.length === 1 && s.sections.items[0].id === 'SX-4-4-read',
    yuwen: s.yuwen && s.yuwen.view === 'yuwen' && s.yuwen.tags === 8 && /16 篇必背/.test(s.yuwen.panelText) && /信息类/.test(s.yuwen.panelText) && /打开语文必背与题型/.test(s.yuwen.panelText),
    yingyu: s.yingyu && s.yingyu.view === 'yingyu' && s.yingyu.tags === 8 && /198 词/.test(s.yingyu.panelText) && /读后续写/.test(s.yingyu.panelText) && /打开英语题型与词汇/.test(s.yingyu.panelText),
    today25: s.today25 && s.today25.view === 'today' && s.today25.judge === '不会' && s.today25.reason === 'EVIDENCE_MISSING' && s.today25.items.length === 2 && /20 道基础题/.test(s.today25.panelText),
    cap5: s.today5 && s.today5.view === 'today' && s.today5.items.length === 1 && s.today5.items[0].id === 'SX-4-4-min',
    cap15: s.today15 && s.today15.view === 'today' && s.today15.items.length === 1 && s.today15.items[0].id === 'SX-4-4-read',
    cap25Again: s.today25Again && s.today25Again.items.length === 2,
    persisted: s.persistedBeforeReload === 'today' && reloadedViewInitial === 'today' && result.afterReload && result.afterReload.view === 'overview',
    clickAction: result.clickResult && /#lesson/.test(result.clickResult.hash) && result.clickResult.activeSec === 'SX-4-4' && result.clickResult.pageTextHas44,
    mobile390: result.mobile390 && Math.abs(result.mobile390.innerWidth - 390) <= 2 && !result.mobile390.overflow && !result.mobile390.consoleOverflow && result.mobile390.tabsWrap && result.mobile390.branchesCols.trim().split(/\s+/).length === 1 && result.mobile390.statsCols.trim().split(/\s+/).length === 1 && result.mobile390.elRight <= result.mobile390.innerWidth + 1,
    errors: pageErrors.length === 0 && consoleErrors.length === 0
  };
  result.checks = chk;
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