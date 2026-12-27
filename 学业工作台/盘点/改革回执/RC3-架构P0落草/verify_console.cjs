const { app, BrowserWindow } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const APP = 'E:/高中系统工程/学业工作台/应用';
const EV = 'E:/高中系统工程/学业工作台/盘点/改革回执/RC3-架构P0落草';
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

const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'szt-rc3-'));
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
  const win = new BrowserWindow({ width: 1440, height: 1100, x: 20, y: 20, show: false, webPreferences: { partition: 'rc3-verify', contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  const pageErrors = [];
  const consoleErrors = [];
  win.webContents.on('console-message', (e, level, message) => {
    if (level >= 3 && !/Electron Security Warning/.test(message)) consoleErrors.push(message);
  });
  win.webContents.on('render-process-gone', (e, d) => pageErrors.push('render-gone:' + (d && d.reason)));
  await win.loadURL(`http://127.0.0.1:${port}/index.html#progress`);
  await waitFor(win, `!!window.WB`, 40, 200);
  await win.webContents.executeJavaScript(`localStorage.setItem('sz-prefs-onboarding-v1', JSON.stringify({ seen: true }));`);
  await win.webContents.reload();
  await waitFor(win, `!!(window.WB && window.WB.StageConsole && document.querySelector('[data-pg-console]'))`, 80, 250);
  await sleep(500);
  await win.webContents.executeJavaScript(`(() => { const t = document.querySelector('[data-pg-console] [data-stage-view="today"]'); if (t) t.click(); return !!t; })()`);
  await waitFor(win, `!!document.querySelector('[data-pg-console] [data-stage-judge]')`, 20, 200);
  await sleep(200);

  const page = await win.webContents.executeJavaScript(`(() => {
    const el = document.querySelector('[data-pg-console]');
    const j = document.querySelector('[data-pg-console] [data-stage-judge]');
    return {
      judge: j ? j.dataset.stageJudge : '',
      reason: j ? j.dataset.stageReason : '',
      judgeText: j ? j.textContent.trim() : '',
      packVersion: el ? el.dataset.packVersion : '',
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1
    };
  })()`);

  const runtime = await win.webContents.executeJavaScript(`(() => {
    const SP = window.WB.StagePack, P = window.WB_STAGE_PACK;
    const qEv = (qid, ok, ts) => ({ id: 'ev-' + qid + '-' + ts, kind: 'quiz_attempt', ts: ts, refs: { secId: 'SX-4-4', questionId: qid }, value: { correct: ok, result: ok ? 'correct' : 'wrong' } });
    const ev20 = [];
    for (let i = 0; i < 20; i++) ev20.push(qEv('rc3-' + i, i < 16, '2026-12-20T10:' + String(i).padStart(2, '0') + ':00+08:00'));
    const evPass = ev20.concat([16, 17, 18, 19].map((i) => qEv('rc3-' + i, true, '2026-12-20T12:00:00+08:00')));
    const allActive = () => 'active';
    const j01 = SP.judge(SP.evidenceStats(ev20, 'SX-4-4'), P.passLine.section);
    const jPass = SP.judge(SP.evidenceStats(evPass, 'SX-4-4', { itemStatus: allActive }), P.passLine.section);
    const planPass = SP.plan(P, { events: evPass, itemStatus: allActive, minutes: 25, energy: 'mid', today: '2026-12-27' });
    const planEmpty = SP.todayPlan({ minutes: 25, energy: 'mid', today: '2026-12-27' });
    const cd = window.WB.finalExam && window.WB.finalExam.countdown ? window.WB.finalExam.countdown() : null;
    const list = window.WB.finalExam && window.WB.finalExam.todayList ? window.WB.finalExam.todayList(new Date(2027, 0, 26)) : [];
    return {
      hasReviewEngine: !!(window.WB.ReviewEngine && typeof window.WB.ReviewEngine.buildQueue === 'function'),
      states: SP.STATE,
      j01: { state: j01.state, reason: j01.reasonCode, pending: j01.stats.relearnPending },
      jPass: { state: jPass.state, reason: jPass.reasonCode, passedAt: jPass.passedAt, refs: jPass.evidenceRefs.length },
      planPass: { items: planPass.items.map((x) => x.reasonCode), queue: planPass.reviewQueue },
      planEmpty: { state: planEmpty.judgement.state, items: planEmpty.items.map((x) => x.reasonCode), queue: planEmpty.reviewQueue.length },
      feRaw: { date: window.WB_FINAL_EXAM.exam.date, dateLabel: window.WB_FINAL_EXAM.exam.dateLabel, likely: window.WB_FINAL_EXAM.exam.likely },
      examDate: P.window.examDate,
      cd: cd ? { date: cd.date, dateLabel: cd.dateLabel, days: cd.days, likely: cd.likely } : null,
      weekRange: (list[0] || {}).range || ''
    };
  })()`);

  const chk = {
    boot: page.judge === '未学' && page.reason === 'EVIDENCE_MISSING' && /判定 · 未学/.test(page.judgeText),
    pack: /^2026-12-27\.3/.test(page.packVersion || ''),
    reviewEngine: runtime.hasReviewEngine === true && runtime.states && runtime.states.PASSED === '已过关',
    i01: runtime.j01.state === '需回炉' && runtime.j01.pending === 4,
    pass: runtime.jPass.state === '已过关' && runtime.jPass.passedAt === '2026-12-20' && runtime.jPass.refs === 20,
    planPass: runtime.planPass.items.length === 1 && runtime.planPass.items[0] === 'R1_DUE_REVIEW' && runtime.planPass.queue.length === 1 && runtime.planPass.queue[0].due === '2026-12-21',
    planEmpty: runtime.planEmpty.state === '未学' && runtime.planEmpty.queue === 0,
    examSingle: runtime.feRaw.date === '' && runtime.feRaw.dateLabel === '' && runtime.feRaw.likely === '' && !!runtime.cd && runtime.cd.date === runtime.examDate && typeof runtime.cd.days === 'number' && /最可能/.test(runtime.cd.likely || ''),
    examWeek: runtime.weekRange === '1.25—1.29',
    noOverflow: page.overflow === false,
    errors: pageErrors.length === 0 && consoleErrors.length === 0
  };
  const result = { page, runtime, checks: chk, pageErrors, consoleErrors, profile: PROFILE };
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