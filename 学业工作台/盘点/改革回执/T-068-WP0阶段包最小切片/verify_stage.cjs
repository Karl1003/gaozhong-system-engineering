const { app, BrowserWindow } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const APP = 'E:/高中系统工程/学业工作台/应用';
const EV = 'E:/高中系统工程/学业工作台/盘点/改革回执/T-068-WP0阶段包最小切片';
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

const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'szt-t068-'));
app.setPath('userData', PROFILE);
app.commandLine.appendSwitch('disable-gpu');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const win = new BrowserWindow({ width: 1440, height: 1000, x: 30, y: 30, show: false, webPreferences: { partition: 't068-verify', contextIsolation: true, nodeIntegration: false } });
  const pageErrors = [];
  const consoleErrors = [];
  win.webContents.on('console-message', (e, level, message) => {
    if (level >= 3 && !/Electron Security Warning/.test(message)) consoleErrors.push(message);
  });
  win.webContents.on('render-process-gone', (e, d) => pageErrors.push('render-gone:' + (d && d.reason)));
  await win.loadURL(`http://127.0.0.1:${port}/index.html`);
  for (let i = 0; i < 60; i++) {
    const ready = await win.webContents.executeJavaScript(`!!(window.WB && window.WB.LS && window.WB.StagePack && document.querySelector('.hero-slide--stage'))`);
    if (ready) break;
    await sleep(250);
  }
  await sleep(400);

  const result = await win.webContents.executeJavaScript(`(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const stageInfo = () => {
      const el = document.querySelector('.hero-slide--stage');
      if (!el) return null;
      const judge = el.querySelector('[data-stage-judge]');
      const btns = Array.from(el.querySelectorAll('[data-stage-item]')).map((b) => ({ id: b.dataset.stageItem, code: b.dataset.stageCode, text: b.textContent.trim() }));
      return {
        active: el.classList.contains('is-active'),
        title: (el.querySelector('.hero-slide-title') || {}).textContent || '',
        meta: (el.querySelector('.lp-hero-reason') || {}).textContent || '',
        judge: judge ? judge.dataset.stageJudge : '',
        reason: judge ? judge.dataset.stageReason : '',
        detail: judge ? judge.dataset.stageDetail : '',
        btns,
        slideCount: document.querySelectorAll('.hero-slide').length
      };
    };
    const clickChip = async (action, val) => {
      const b = document.querySelector('[data-action="' + action + '"][data-value="' + val + '"]');
      if (!b) return false;
      b.click();
      await wait(260);
      return true;
    };
    const out = { boot: null, steps: {} };
    out.boot = {
      version: window.APP_VERSION,
      displayVersion: window.APP_DISPLAY_VERSION,
      packSchema: window.WB_STAGE_PACK && window.WB_STAGE_PACK.schema,
      packVersion: window.WB_STAGE_PACK && window.WB_STAGE_PACK.version,
      engineSchema: window.WB.StagePack && window.WB.StagePack.schema,
      lessonViewFn: typeof render
    };
    out.steps.default25 = stageInfo();
    await clickChip('ls-minutes', 15);
    out.steps.cap15 = stageInfo();
    await clickChip('ls-minutes', 5);
    out.steps.cap5 = stageInfo();
    await clickChip('ls-minutes', 25);
    await clickChip('ls-energy', 'low');
    out.steps.energyLow = stageInfo();
    await clickChip('ls-energy', 'mid');
    await clickChip('ls-minutes', 25);
    out.steps.back25 = stageInfo();

    window.WB.LS.events.append({ kind: 'quiz_attempt', ts: new Date().toISOString(), refs: { secId: 'SX-4-4', questionId: 'self-1' }, value: { self: true, correct: true, result: 'self', selfVerdict: 'pass' } });
    await clickChip('ls-minutes', 25);
    out.steps.afterSelfOnly = stageInfo();
    out.steps.afterSelfOnlyStats = window.WB.StagePack.todayPlan({ minutes: 25, energy: 'mid', today: '2026-12-27' }).judgement.stats;

    for (let i = 0; i < 20; i++) {
      window.WB.LS.events.append({ kind: 'quiz_attempt', ts: new Date().toISOString(), refs: { secId: 'SX-4-4', questionId: 'probe-' + i, typeId: 'SX-4-4-T1' }, value: { correct: i < 16, result: i < 16 ? 'correct' : 'wrong' } });
    }
    await clickChip('ls-minutes', 25);
    out.steps.after20Objective = stageInfo();

    window.WB.LS.events.append({ kind: 'quiz_attempt', ts: new Date().toISOString(), refs: { secId: 'SX-4-4', questionId: 'probe-extra-wrong', typeId: 'SX-4-4-T1' }, value: { correct: false, result: 'wrong' } });
    await clickChip('ls-minutes', 15);
    out.steps.afterExtraWrongCap15 = stageInfo();
    await clickChip('ls-minutes', 25);
    out.steps.afterExtraWrongCap25 = stageInfo();

    window.WB_STAGE_PACK.window.examDate = '2027-01-28';
    window.WB_STAGE_PACK.window.examDateLabel = '2027-01-28（周四）';
    await clickChip('ls-minutes', 25);
    out.steps.afterExamDateOverride = {
      stage: stageInfo(),
      countdown: window.WB.finalExam.countdown(),
      examSlideMeta: (document.querySelector('.hero-slide--step .lp-hero-reason') || {}).textContent || ''
    };

    const btn = document.querySelector('.hero-slide--stage [data-stage-item]');
    if (btn) btn.click();
    await wait(700);
    const cur = window.WB.LS.query.current();
    out.steps.afterClickItem = {
      hash: location.hash,
      hasLessonView: !!document.querySelector('section.page') && /4\.4 对数函数/.test(document.body.textContent),
      activeBlockSecId: cur && cur.targetRefs ? cur.targetRefs.secId : '',
      activeBlockTitle: cur ? cur.title : '',
      bodyHas4_4: document.body.textContent.indexOf('4.4 对数函数') >= 0
    };
    return out;
  })()`);

  await win.loadURL(`http://127.0.0.1:${port}/index.html`);
  for (let i = 0; i < 40; i++) {
    const ready = await win.webContents.executeJavaScript(`!!document.querySelector('.hero-slide--stage')`);
    if (ready) break;
    await sleep(200);
  }
  await sleep(500);
  await win.webContents.capturePage().then((img) => fs.writeFileSync(path.join(EV, 'electron-stage-today.png'), img.toPNG()));

  result.profile = PROFILE;
  result.pageErrors = pageErrors;
  result.consoleErrors = consoleErrors;
  fs.writeFileSync(path.join(EV, 'verify-stage.log'), JSON.stringify(result, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(result, null, 2));

  const s = result.steps || {};
  const chk = {
    boot: result.boot && result.boot.packSchema === 'workbench/stage-pack/v1' && result.boot.engineSchema === 'workbench/stage-pack-engine/v1',
    default25: s.default25 && s.default25.active && s.default25.btns.length === 2 && s.default25.judge === '不会' && s.default25.reason === 'EVIDENCE_MISSING' && /R3_NEXT_STEP/.test(s.default25.meta) && /2027-01-25/.test(s.default25.meta) && /29 天/.test(s.default25.meta),
    cap15: s.cap15 && s.cap15.btns.length === 1 && /容量 15 分钟/.test(s.cap15.meta) && s.cap15.btns[0].code === 'R3_NEXT_STEP',
    cap5: s.cap5 && s.cap5.btns.length === 1 && s.cap5.btns[0].code === 'R5_MIN_LOOP' && /容量 5 分钟/.test(s.cap5.meta),
    energyLow: s.energyLow && s.energyLow.btns.length === 1 && s.energyLow.btns[0].code === 'R5_MIN_LOOP' && /低精力/.test(s.energyLow.meta),
    selfOnly: s.afterSelfOnly && s.afterSelfOnly.judge === '不会' && s.afterSelfOnlyStats && s.afterSelfOnlyStats.attempts === 0 && s.afterSelfOnlyStats.selfCount >= 1 && /自评/.test(s.afterSelfOnly.detail + s.afterSelfOnly.meta),
    pass20: s.after20Objective && s.after20Objective.judge === '会' && s.after20Objective.reason === 'PASS_OBJECTIVE' && s.after20Objective.btns.length === 1 && s.after20Objective.btns[0].code === 'R1_DUE_REVIEW' && /16\/20/.test(s.after20Objective.detail),
    relearn15: s.afterExtraWrongCap15 && s.afterExtraWrongCap15.judge === '要回炉' && s.afterExtraWrongCap15.reason === 'KEEP_RELEARN' && s.afterExtraWrongCap15.btns.length === 1 && s.afterExtraWrongCap15.btns[0].code === 'R2_RELEARN',
    relearn25: s.afterExtraWrongCap25 && s.afterExtraWrongCap25.btns.length === 2 && s.afterExtraWrongCap25.btns[0].code === 'R2_RELEARN' && s.afterExtraWrongCap25.btns[1].code === 'R3_NEXT_STEP',
    examOverride: s.afterExamDateOverride && s.afterExamDateOverride.stage && /2027-01-28/.test(s.afterExamDateOverride.stage.meta) && /32 天/.test(s.afterExamDateOverride.stage.meta) && s.afterExamDateOverride.countdown && s.afterExamDateOverride.countdown.date === '2027-01-28' && /2027-01-28/.test(s.afterExamDateOverride.examSlideMeta),
    clickItem: s.afterClickItem && /#lesson/.test(s.afterClickItem.hash) && s.afterClickItem.activeBlockSecId === 'SX-4-4' && s.afterClickItem.hasLessonView,
    errors: pageErrors.length === 0 && consoleErrors.length === 0
  };
  result.checks = chk;
  fs.writeFileSync(path.join(EV, 'verify-stage.log'), JSON.stringify(result, null, 2) + '\n', 'utf8');
  const ok = Object.values(chk).every(Boolean);
  try { win.destroy(); } catch (e) {}
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) {}
  app.exit(ok ? 0 : 1);
}

app.whenReady().then(main).catch((e) => { console.error(e); app.exit(1); });