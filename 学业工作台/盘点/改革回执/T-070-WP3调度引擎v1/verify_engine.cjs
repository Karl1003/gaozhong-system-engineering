const { app, BrowserWindow } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const APP = 'E:/高中系统工程/学业工作台/应用';
const EV = 'E:/高中系统工程/学业工作台/盘点/改革回执/T-070-WP3调度引擎v1';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  try {
    const u = decodeURIComponent((req.url || '/').split('?')[0]);
    const rel = u === '/' ? 'index.html' : u.replace(/^\/+/, '');
    const full = path.resolve(APP, rel);
    if (!full.startsWith(path.resolve(APP)) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(full).pipe(res);
  } catch (e) { res.writeHead(500); res.end(String(e)); }
});
const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'szt-t070-engine-'));
app.setPath('userData', PROFILE);
app.commandLine.appendSwitch('disable-gpu');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(win, expr, tries, gap) {
  for (let i = 0; i < tries; i++) {
    if (await win.webContents.executeJavaScript(expr).catch(() => false)) return true;
    await sleep(gap);
  }
  return false;
}
async function main() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const win = new BrowserWindow({ width: 1440, height: 1000, show: false, webPreferences: { partition: 't070-engine-verify', contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const pageErrors = [];
  const consoleErrors = [];
  win.webContents.on('console-message', (e, level, message) => { if (level >= 3 && !/Electron Security Warning/.test(message)) consoleErrors.push(message); });
  win.webContents.on('render-process-gone', (e, d) => pageErrors.push('render-gone:' + (d && d.reason)));
  await win.loadURL(`http://127.0.0.1:${port}/index.html#progress?engine=1`);
  await waitFor(win, '!!window.WB', 40, 200);
  await win.webContents.executeJavaScript(`localStorage.setItem('sz-prefs-onboarding-v1', JSON.stringify({ seen: true })); localStorage.removeItem('sz-learn-prefs-v1');`);
  await win.webContents.reload();
  await waitFor(win, `!!(window.WB && window.WB.ScheduleEngine && window.WB.StagePack && window.WB.StageConsole && document.querySelector('[data-pg-console]'))`, 80, 250);
  await sleep(600);
  const res = await win.webContents.executeJavaScript(`(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const q = (s) => document.querySelector(s);
    const qa = (s) => Array.from(document.querySelectorAll(s));
    const SE = WB.ScheduleEngine;
    const pack = WB_STAGE_PACK;
    const stage2 = { id: 'verify', version: 't', currentUnitId: 'U1', units: [
      { unitId: 'U1', subjectCode: 'SX', subjectName: '数学', title: '4.4 对数函数', href: '#lesson/U1', items: [{ id: 'U1-read', title: '读课本', shortTitle: '读', kind: 'learn', minutes: 10 }, { id: 'U1-drill', title: '基础题', shortTitle: '练', kind: 'practice', minutes: 15 }], review: { id: 'U1-review', title: '复测', shortTitle: '复测', kind: 'review', minutes: 5 }, minLoop: { id: 'U1-min', title: '最小闭环', shortTitle: '5 分钟', kind: 'min-loop', minutes: 5 } },
      { unitId: 'U2', subjectCode: 'SX', subjectName: '数学', title: '4.5 函数应用', href: '#lesson/U2', items: [{ id: 'U2-read', title: '读 4.5 课本', shortTitle: '读 4.5', kind: 'learn', minutes: 10 }] }
    ] };
    const mastery = { U1: { state: '不会' }, U2: { state: '不会' } };
    const review = { due: [{ unitId: 'U1', taskId: 'U1-review', title: '到期复测', shortTitle: '到期复测', kind: 'review', minutes: 15 }], errors: [] };
    const p15a = SE.todayPlan({ stage: stage2, mastery, review, capacity: { minutes: 15, energy: 'mid' }, today: '2026-12-27' });
    const p15b = SE.todayPlan({ stage: stage2, mastery, review, capacity: { minutes: 15, energy: 'mid' }, today: '2026-12-27' });
    const p25 = SE.todayPlan({ stage: stage2, mastery, review, capacity: { minutes: 25, energy: 'mid' }, today: '2026-12-27' });
    const pNext = SE.todayPlan({ stage: stage2, mastery: { U1: { state: '会' }, U2: { state: '不会' } }, review: { due: [], errors: [] }, capacity: { minutes: 25, energy: 'mid' }, today: '2026-12-27' });
    const pure = {
      schema: SE.schema === 'workbench/schedule-engine/v1' && p15a.engineSchema === 'workbench/schedule-engine/v1',
      cap15OnlyR1: p15a.items.length === 1 && p15a.items[0].reasonCode === 'R1_DUE_REVIEW' && p15a.deferred.length === 2 && p15a.deferred.every((x) => x.reason === 'CAPACITY'),
      cap25Two: p25.items.length === 2 && p25.items[0].reasonCode === 'R1_DUE_REVIEW' && p25.items[1].reasonCode === 'R3_NEXT_STEP',
      deterministic: JSON.stringify(p15a) === JSON.stringify(p15b),
      nextUnitR4: pNext.items.length === 1 && pNext.items[0].reasonCode === 'R4_NEW_UNIT' && pNext.items[0].unitId === 'U2'
    };
    const runtimePlan25 = WB.StagePack.plan(pack, { events: [], minutes: 25, energy: 'mid', today: '2026-12-27' });
    const runtimePlan15 = WB.StagePack.plan(pack, { events: [], minutes: 15, energy: 'mid', today: '2026-12-27' });
    const boot = {
      engineLoaded: !!SE && SE.schema === 'workbench/schedule-engine/v1',
      planEngine: runtimePlan25.engineSchema === 'workbench/schedule-engine/v1' && runtimePlan25.items.length === 2 && runtimePlan25.reasonSummary.R3_NEXT_STEP === 2,
      planCap15One: runtimePlan15.items.length === 1 && runtimePlan15.items[0].taskId === 'SX-4-4-read'
    };
    const todayTab = q('[data-action="stage-view"][data-stage-view="today"]');
    if (todayTab) { todayTab.click(); await wait(500); }
    const todayPane = q('[data-stage-panel="today"]');
    const paneEl = q('[data-stage-panel="today"] .pg-console-today');
    const today = {
      showed: !!todayPane && /今日执行 · 调度引擎 v1/.test(todayPane.textContent || ''),
      engineAttr: !!paneEl && paneEl.dataset.stageEngine === 'workbench/schedule-engine/v1',
      items: qa('[data-stage-panel="today"] [data-stage-item]').map((b) => b.dataset.stageItem)
    };
    const itemBtn = q('[data-stage-panel="today"] [data-stage-item]');
    if (itemBtn) { itemBtn.click(); await wait(700); }
    const cur = WB.LS.query.current();
    const click = {
      hash: location.hash,
      active: cur && cur.targetRefs ? cur.targetRefs.secId : '',
      pageTextHas44: document.body.textContent.indexOf('4.4 对数函数') >= 0
    };
    return { pure, boot, today, click, pageErrors: [], consoleErrors: [] };
  })()`);
  await sleep(300);
  res.pageErrors = pageErrors;
  res.consoleErrors = consoleErrors;
  await win.loadURL(`http://127.0.0.1:${port}/index.html?slide=${Date.now()}`);
  await waitFor(win, `!!document.querySelector('.hero-slide--stage')`, 80, 250);
  await sleep(700);
  await win.webContents.executeJavaScript(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))))`);
  await win.webContents.capturePage().then((img) => fs.writeFileSync(path.join(EV, 'electron-stage-slide-1440.png'), img.toPNG()));
  res.slide = await win.webContents.executeJavaScript(`(function () {
    var el = document.querySelector('.hero-slide--stage');
    if (!el) return { exists: false };
    var btns = Array.from(el.querySelectorAll('[data-stage-item]')).map(function (b) { return { id: b.dataset.stageItem, code: b.dataset.stageCode, engine: b.dataset.stageEngine, sec: b.dataset.sec, text: b.textContent.trim() }; });
    return { exists: true, text: (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 420), btns: btns };
  })()`);
  res.checks = {
    pure: Object.values(res.pure).every(Boolean),
    boot: Object.values(res.boot).every(Boolean),
    today: res.today.showed && res.today.engineAttr && res.today.items.length >= 1,
    click: /#lesson/.test(res.click.hash || '') && res.click.active === 'SX-4-4' && res.click.pageTextHas44,
    slide: res.slide.exists && /调度引擎 v1/.test(res.slide.text || '') && res.slide.btns.length === 2 && res.slide.btns.every((b) => b.engine === 'workbench/schedule-engine/v1' && b.sec === 'SX-4-4'),
    errors: pageErrors.length === 0 && consoleErrors.length === 0
  };
  fs.writeFileSync(path.join(EV, 'verify-engine.log'), JSON.stringify(res, null, 2));
  console.log(JSON.stringify({ checks: res.checks, pure: res.pure, boot: res.boot, today: res.today, click: res.click, slide: res.slide, pageErrors, consoleErrors }));
  server.close();
  win.destroy();
  app.quit();
}
app.whenReady().then(main).catch((e) => { console.error(e); app.quit(); });