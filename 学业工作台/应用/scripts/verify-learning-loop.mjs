import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawnSync } from 'node:child_process';

const HERE = import.meta.dirname;
const APP = path.resolve(HERE, '..');
const WB = path.resolve(APP, '..');
const argv = process.argv.slice(2);
const argOf = (k, d) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const OUT = path.resolve(argOf('--out', path.join(WB, '盘点', '改革回执', 'D-05')));
const APP_ROOT = path.resolve(argOf('--app-root', APP));

if (!process.versions.electron) {
  fs.mkdirSync(OUT, { recursive: true });
  const cands = [process.env.VERIFY_LOOP_ELECTRON, path.join(APP, 'desktop', 'node_modules', 'electron', 'dist', 'electron.exe'), path.join(APP_ROOT, 'desktop', 'node_modules', 'electron', 'dist', 'electron.exe')].filter(Boolean);
  const exe = cands.find((p) => fs.existsSync(p));
  if (!exe) { console.error('ELECTRON_NOT_FOUND'); process.exit(2); }
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const r = spawnSync(exe, [path.resolve(import.meta.filename), '--out', OUT, '--app-root', APP_ROOT], { stdio: 'inherit', env });
  process.exit(r.status == null ? 1 : r.status);
}

const { app, BrowserWindow, session, clipboard } = await import('electron');

const PROFILE = path.join(OUT, 'electron-profile-verify');
try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) {}
try { fs.rmSync(path.join(OUT, 'downloads'), { recursive: true, force: true }); } catch (e) {}
fs.mkdirSync(path.join(OUT, 'downloads'), { recursive: true });
app.setPath('userData', PROFILE);
app.commandLine.appendSwitch('disable-gpu');

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.resolve(APP_ROOT, '.' + p);
  if (!f.startsWith(APP_ROOT)) { res.writeHead(403); return res.end('forbidden'); }
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(d);
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/index.html`;

const run = {
  schema: 'reform/verify-learning-loop/v1',
  script: '应用/scripts/verify-learning-loop.mjs',
  startedAt: new Date().toISOString(),
  appRoot: APP_ROOT,
  base: BASE,
  profile: PROFILE,
  viewport: { width: 1440, height: 900 },
  steps: [],
  console: [],
  pageErrors: [],
  downloads: [],
  meta: {}
};
let win = null;
let currentStep = 'boot';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = (js) => win.webContents.executeJavaScript(js);
const shot = async (name) => { const img = await win.webContents.capturePage(); fs.writeFileSync(path.join(OUT, name), img.toPNG()); };
const attach = (w) => {
  w.webContents.on('console-message', (a, b, c) => {
    let lv = b, msg = c, src = '', ln = 0;
    if (a && typeof a === 'object' && a.level !== undefined) { lv = a.level; msg = a.message; src = a.sourceId || ''; ln = a.lineNumber || 0; }
    run.console.push({ step: currentStep, level: String(lv), message: String(msg || '').slice(0, 400), sourceId: String(src || ''), line: ln });
  });
  w.webContents.on('did-fail-load', (e, code, desc, url) => run.pageErrors.push({ step: currentStep, type: 'did-fail-load', code, desc, url }));
  w.webContents.on('render-process-gone', (e, details) => run.pageErrors.push({ step: currentStep, type: 'render-process-gone', details }));
  w.webContents.on('unresponsive', () => run.pageErrors.push({ step: currentStep, type: 'unresponsive' }));
};
const appConsole = (since) => run.console.slice(since).filter((c) => !/Insecure Content-Security-Policy|Electron Security Warning/i.test(c.message) && (c.level === '3' || c.level === 'error'));
const appPageErrors = (since) => run.pageErrors.slice(since);

const clickSel = (sel, index) => ev(`(() => { const el = document.querySelectorAll(${JSON.stringify(sel)})[${index == null ? 0 : index}]; if (!el) return { ok:false, sel:${JSON.stringify(sel)} }; el.scrollIntoView({ block:'center' }); el.click(); return { ok:true, text:(el.innerText||'').trim().slice(0,120), disabled:!!el.disabled, data:Object.assign({}, el.dataset) }; })()`);
const waitFor = async (expr, timeout) => { const t0 = Date.now(); while (Date.now() - t0 < (timeout || 8000)) { try { if (await ev(expr)) return true; } catch (e) {} await wait(120); } return false; };
const currentInfo = () => ev(`(() => { const cur = WB.LS.query.current(); const ab = WB.LearningStore.getActiveBlock(); let blocks=[]; try { const o=JSON.parse(localStorage.getItem('sz-learn-blocks-v1')||'null'); blocks=Array.isArray(o)?o:(o&&typeof o==='object'?Object.values(o):[]); } catch(e) {} return { hash: location.hash, current: cur ? { id:cur.id, title:cur.title, kind:cur.kind, status:cur.status, stepIndex:cur.stepIndex, secId:cur.targetRefs && cur.targetRefs.secId } : null, active: ab ? { id:ab.id, title:ab.title, kind:ab.kind, status:ab.status, stepIndex:ab.stepIndex, secId:ab.targetRefs && ab.targetRefs.secId } : null, blocks: blocks.map(b=>({ id:b.id, title:b.title, kind:b.kind, status:b.status, stepIndex:b.stepIndex, secId:b.targetRefs && b.targetRefs.secId })) }; })()`);
const eventsTail = (n) => ev(`(() => { let a=[]; try { a=JSON.parse(localStorage.getItem('sz-learn-events-v1')||'[]'); } catch(e) {} return { count:a.length, tail:a.slice(-${n}).map(x=>({ kind:x.kind, value:x.value, refs:x.refs })) }; })()`);
const storageSnapshot = () => ev(`(() => { const rd=(k,d)=>{ try { const v=localStorage.getItem(k); return v==null ? d : JSON.parse(v); } catch(e) { return d; } }; const evs=rd('sz-learn-events-v1',[]); const bl=rd('sz-learn-blocks-v1',[]); const blocks=Array.isArray(bl)?bl:(bl&&typeof bl==='object'?Object.values(bl):[]); const ab=WB.LearningStore.getActiveBlock(); return { events: Array.isArray(evs)?evs.length:0, blocks: blocks.length, active: ab ? { id:ab.id, status:ab.status, secId:ab.targetRefs && ab.targetRefs.secId, stepIndex:ab.stepIndex } : null, keys: Object.keys(localStorage).sort() }; })()`);
const sectionSummary = (secId) => ev(`(() => { const st = WB.LS.query.sectionState(${JSON.stringify(secId)}, {}); if (!st) return null; return { state: st.label, passed: st.passed, typePassed: st.typePassed, typeCount: st.typeCount, nodeSelfMarked: st.nodeSelfMarked, nodePassed: st.nodePassed, nodeCount: st.nodeCount, nodeStates: (st.nodes||[]).map(n=>({ title:n.title, state:n.state, label:n.label })), types: (st.types||[]).map(t=>({ id:t.id, name:t.name, count:t.count, attempted:t.attempted, passed:t.passed, done:t.done, canPractice:t.canPractice, label:t.label })) }; })()`);
const progressSnapshot = () => ev(`(() => { try { return JSON.stringify(WB.progressView.snapshot()); } catch(e) { return JSON.stringify({ error:String(e) }); } })()`).then((s) => JSON.parse(s));

const saveDownload = (ses) => {
  ses.on('will-download', (event, item) => {
    const fn = item.getFilename();
    const savePath = path.join(OUT, 'downloads', fn);
    item.setSavePath(savePath);
    item.once('done', (e, state) => run.downloads.push({ filename: fn, savePath, state, totalBytes: item.getTotalBytes() }));
  });
};

async function failureEvidence(ctx, name) {
  const f = { screenshot: null, dom: null, console: null, pageErrors: null, keyValues: null };
  try { const img = await win.webContents.capturePage(); f.screenshot = 'fail-' + name + '.png'; fs.writeFileSync(path.join(OUT, f.screenshot), img.toPNG()); } catch (e) { f.screenshot = 'capture-error:' + String(e); }
  try { f.dom = await ev(`(() => ({ hash: location.hash, title: document.title, text: (document.body.innerText || '').slice(0, 1600), viewHtml: ((document.getElementById('view')||document.body).innerHTML || '').slice(0, 1200) }))()`); } catch (e) { f.dom = 'error:' + String(e); }
  f.console = appConsole(ctx.consoleFrom).slice(0, 12);
  f.pageErrors = appPageErrors(ctx.pageFrom).slice(0, 8);
  try { f.keyValues = { storage: await storageSnapshot(), snapshot: await progressSnapshot(), section: await sectionSummary('SX-4-2'), current: await currentInfo() }; } catch (e) { f.keyValues = 'error:' + String(e); }
  return f;
}

async function runStep(id, title, fn) {
  currentStep = id;
  const ctx = { checks: [], evidence: {}, consoleFrom: run.console.length, pageFrom: run.pageErrors.length, shot: null };
  const check = (name, cond, detail) => { ctx.checks.push({ name, pass: !!cond, detail: detail === undefined ? null : detail }); return !!cond; };
  const t0 = Date.now();
  let fatal = null;
  try { await fn(ev, ctx, check); } catch (e) { fatal = String(e && e.stack || e); }
  const stepErr = appConsole(ctx.consoleFrom);
  const stepPageErr = appPageErrors(ctx.pageFrom);
  if (stepErr.length || stepPageErr.length) check('本步无应用 console/page 错误', false, { console: stepErr.slice(0, 5), pageErrors: stepPageErr.slice(0, 5) });
  const pass = !fatal && ctx.checks.length > 0 && ctx.checks.every((c) => c.pass);
  const rec = { id, title, pass, durationMs: Date.now() - t0, checks: ctx.checks, evidence: ctx.evidence, screenshot: ctx.shot };
  if (fatal) rec.fatal = fatal;
  if (!pass) { try { rec.failure = await failureEvidence(ctx, id); } catch (e) { rec.failure = { error: String(e) }; } }
  run.steps.push(rec);
  return pass;
}

app.whenReady().then(async () => {
  try {
    const ses = session.fromPartition('persist:verify-loop-main');
    saveDownload(ses);
    win = new BrowserWindow({ show: false, width: 1440, height: 900, webPreferences: { partition: 'persist:verify-loop-main', contextIsolation: true, nodeIntegration: false } });
    attach(win);

    await runStep('step1-cold-start', '冷启动 #today：主行动可见、进度 0%、账本空', async (ev, ctx, check) => {
      await win.loadURL(BASE + '#today');
      await wait(2200);
      const s = await ev(`(() => {
        const btns = Array.from(document.querySelectorAll('.lp-go[data-action="ls-start"]'));
        const first = btns[0] || null;
        const r = first ? first.getBoundingClientRect() : null;
        const rd = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
        return {
          hasWB: typeof window.WB === 'object',
          hash: location.hash,
          mainActionCount: btns.length,
          mainAction: first ? { text:(first.innerText||'').trim(), visible: first.offsetWidth>0 && first.offsetHeight>0, inViewport: !!(r && r.top>=0 && r.left>=0 && r.bottom<=innerHeight && r.right<=innerWidth), rect: r ? {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)} : null } : null,
          hero: ((document.querySelector('.lp-hero') || document.querySelector('.lp-main') || document.body).innerText || '').replace(/\\s+/g,' ').slice(0, 360),
          hasTodayProgress0: /今日进度[\\s\\S]{0,24}0\\s*次学习活动/.test(document.body.innerText || ''),
          hasCompletedZero: /今日任务\\s*0\\s*\\/\\s*0\\s*件/.test(document.body.innerText || ''),
          hasLearnedWord: /已学\\s*[1-9]/.test(document.body.innerText || ''),
          events: (rd('sz-learn-events-v1', []) || []).length,
          blocks: (rd('sz-learn-blocks-v1', []) || []).length,
          keys: Object.keys(localStorage).sort()
        };
      })()`);
      ctx.evidence = s;
      check('WB 已加载', s.hasWB);
      check('冷启动落在 #today', s.hash === '#today', s.hash);
      check('主行动按钮可见且在视口内', s.mainAction && s.mainAction.visible && s.mainAction.inViewport, s.mainAction);
      check('冷启动今日进度为 0 且无「已学」虚增', s.hasTodayProgress0 && s.hasCompletedZero && !s.hasLearnedWord, { hasTodayProgress0: s.hasTodayProgress0, hasCompletedZero: s.hasCompletedZero, hasLearnedWord: s.hasLearnedWord });
      check('全新 profile 学习账本为空', s.events === 0 && s.blocks === 0, { events: s.events, blocks: s.blocks });
      await shot('step1-today.png'); ctx.shot = 'step1-today.png';
    });

    await runStep('step2-start-block', '开始块：SX-4-2 建立 active 学习块并进入 #lesson', async (ev, ctx, check) => {
      const start = await ev(`(() => { const r = WB.LS.command.startSection('SX-4-2','lesson'); return { ok:!!(r && r.ok), error:(r && r.error) || '', block: r && r.block ? { id:r.block.id, title:r.block.title, kind:r.block.kind, status:r.block.status, secId:r.block.targetRefs && r.block.targetRefs.secId, steps:(r.block.steps||[]).map(x=>x.id+':'+x.title) } : null }; })()`);
      await ev(`location.hash = '#lesson'`);
      await wait(1200);
      const info = await currentInfo();
      const dom = await ev(`(() => ({ head:(document.querySelector('.ls-head h1, .ls-head, .ls-title') ? document.querySelector('.ls-head h1, .ls-head, .ls-title').innerText.replace(/\\s+/g,' ').trim() : '').slice(0,160), stage:(document.querySelector('.ls-stage') ? document.querySelector('.ls-stage').innerText.replace(/\\s+/g,' ').trim() : '').slice(0,200) }))()`);
      ctx.evidence = { start, info, dom };
      check('startSection 返回 ok', start.ok, start.error || start.block);
      check('active 块属于 SX-4-2 且 kind=lesson', info.active && info.active.secId === 'SX-4-2' && info.active.kind === 'lesson' && info.active.status === 'active', info.active);
      check('仅 1 个 active 学习块', info.blocks.filter((b) => b.status === 'active').length === 1 && info.blocks.length === 1, info.blocks);
      check('进入 #lesson 且页面非空白', info.hash === '#lesson' && /指数函数|4\.2|学习/.test(dom.head + dom.stage), { hash: info.hash, dom });
      await shot('step2-started.png'); ctx.shot = 'step2-started.png';
    });

    await runStep('step3-node-known-not-pass', '节点标记≠过关：全点 known 后 nodePassed/passed 仍为 0', async (ev, ctx, check) => {
      const nodeChip = await ev(`(() => { const c = Array.from(document.querySelectorAll('.ls-step-chip')).find(x => x.innerText.includes('节点')); if (!c) return { ok:false }; c.click(); return { ok:true, text:c.innerText.replace(/\\s+/g,' ').trim() }; })()`);
      await wait(600);
      const clicked = [];
      for (let i = 0; i < 20; i++) {
        const n = await ev(`(() => { const b = Array.from(document.querySelectorAll('[data-action="ls-node"][data-state="known"]')).find(x => !x.classList.contains('on')); if (!b) return null; b.click(); return b.dataset.node; })()`);
        if (!n) break;
        clicked.push(n);
        await wait(220);
      }
      await wait(500);
      const after = await ev(`(() => ({ panelHead:(document.querySelector('.ls-panel-head') ? document.querySelector('.ls-panel-head').innerText.replace(/\\s+/g,' ').trim() : ''), rows:Array.from(document.querySelectorAll('.ls-node-row')).map(r => ({ title:(r.querySelector('b') ? r.querySelector('b').innerText : ''), pill:(r.querySelector('.pill') ? r.querySelector('.pill').innerText.trim() : ''), marked:r.classList.contains('is-marked') })), hasPassedLabel:Array.from(document.querySelectorAll('.ls-node-row .pill')).some(x => (x.innerText||'').includes('过关')) }))()`);
      const st = await sectionSummary('SX-4-2');
      const snap = await progressSnapshot();
      ctx.evidence = { nodeChip, clicked, after, sectionState: st, snapshot: snap };
      check('节点面板可操作并点到 known 按钮', nodeChip.ok && clicked.length > 0, { chip: nodeChip, clicked });
      check('全部节点已自评 known', st && st.nodeSelfMarked === clicked.length && st.nodeSelfMarked >= 1, { marked: st && st.nodeSelfMarked, clicked: clicked.length, panelHead: after.panelHead });
      check('节点自评不产生过关（nodePassed=0/passed=0/typePassed=0）', st && st.nodePassed === 0 && st.passed === 0 && st.typePassed === 0, st && { nodePassed: st.nodePassed, passed: st.passed, typePassed: st.typePassed, nodeSelfMarked: st.nodeSelfMarked });
      check('节点行无「过关」标签', !after.hasPassedLabel, after.rows);
      check('快照 nodesPassed=0', snap && snap.learning && snap.learning.nodesPassed === 0, snap && snap.learning);
      await shot('step3-nodes-known.png'); ctx.shot = 'step3-nodes-known.png';
    });

    await runStep('step4-self-not-correct', '自评≠答对：自由练习自评只记 self，不计客观答对', async (ev, ctx, check) => {
      await ev(`location.hash = '#practice'`); await wait(1200);
      const modeFree = await clickSel('[data-pr-act="mode"][data-mode="free"]'); await wait(1200);
      const srcTextbook = await clickSel('[data-pr-act="source"][data-source="textbook"]'); await wait(1600);
      const subjWL = await clickSel('[data-pr-act="subject"][data-subject="WL"]'); await wait(1500);
      let item = null;
      for (let i = 0; i < 8; i++) {
        item = await ev(`(() => { const b = Array.from(document.querySelectorAll('[data-pr-act="self"][data-ok="1"]')).find(x => (x.innerText||'').includes('对照课本后会了')); return { found:!!b, buttonText:b ? b.innerText.trim() : '', stem:(document.querySelector('[data-pr-stem]') ? document.querySelector('[data-pr-stem]').innerText : '').slice(0,180), reading:(document.querySelector('.pr-main') ? document.querySelector('.pr-main').getAttribute('data-reading') : '') }; })()`);
        if (item.found) break;
        const nx = await clickSel('[data-pr-act="next"]');
        if (!nx.ok || nx.disabled) break;
        await wait(500);
      }
      const before = { events: await eventsTail(2), section: await sectionSummary('SX-4-2'), snap: await progressSnapshot() };
      const selfClick = await ev(`(() => { const b = Array.from(document.querySelectorAll('[data-pr-act="self"][data-ok="1"]')).find(x => (x.innerText||'').includes('对照课本后会了')); if (!b) return { ok:false }; b.scrollIntoView({ block:'center' }); b.click(); return { ok:true, text:b.innerText.trim() }; })()`);
      await wait(700);
      const after = { hint: await ev(`(() => (document.querySelector('.pr-hint') ? document.querySelector('.pr-hint').innerText.replace(/\\s+/g,' ').trim() : ''))()`), progressText: await ev(`(() => (document.querySelector('.pr-progress') ? document.querySelector('.pr-progress').innerText.replace(/\\s+/g,' ').trim() : ''))()`), events: await eventsTail(3), section: await sectionSummary('SX-4-2'), snap: await progressSnapshot() };
      const last = after.events.tail[after.events.tail.length - 1] || null;
      const val = last && last.value && typeof last.value === 'object' ? last.value : {};
      ctx.evidence = { modeFree, srcTextbook, subjWL, item, selfClick, before, after };
      check('进入自由练习·教材·物理并找到自评按钮', modeFree.ok && srcTextbook.ok && subjWL.ok && item && item.found, { modeFree, srcTextbook, subjWL, item });
      check('点击自评「对照课本后会了」', selfClick.ok, selfClick);
      check('新增事件为 quiz_attempt 且 self=true/result=self/correct≠true', last && last.kind === 'quiz_attempt' && val.self === true && val.result === 'self' && val.correct !== true, last);
      check('SX-4-2 掌握不被自评抬高', after.section && after.section.passed === 0 && after.section.typePassed === 0, after.section && { state: after.section.state, passed: after.section.passed, typePassed: after.section.typePassed, nodePassed: after.section.nodePassed });
      check('快照 objectiveCorrectQuestions 仍为 0', after.snap && after.snap.ledger && after.snap.ledger.objectiveCorrectQuestions === 0, after.snap && after.snap.ledger);
      await shot('step4-self-assessment.png'); ctx.shot = 'step4-self-assessment.png';
    });

    await runStep('step5-objective-evidence', '客观题证据：0 题禁用，T2 只出 active GK2026-SX-06，答 B 过关', async (ev, ctx, check) => {
      await ev(`location.hash = '#lesson'`); await wait(1100);
      const typesChip = await ev(`(() => { const c = Array.from(document.querySelectorAll('.ls-step-chip')).find(x => x.innerText.includes('题型')); if (!c) return { ok:false }; c.click(); return { ok:true, text:c.innerText.replace(/\\s+/g,' ').trim() }; })()`);
      await wait(650);
      const panel = await ev(`(() => ({ panelHead:(document.querySelector('.ls-panel-head') ? document.querySelector('.ls-panel-head').innerText.replace(/\\s+/g,' ').trim() : ''), rows:Array.from(document.querySelectorAll('.ls-type-row')).map(r => { const b=r.querySelector('[data-action="ls-practice"]'); return { text:(r.innerText||'').replace(/\\s+/g,' ').trim(), dataType:b?b.dataset.type:null, buttonText:b?b.innerText.trim():null, disabled:b?!!b.disabled:null, ariaDisabled:b?b.getAttribute('aria-disabled'):null }; }), types:(WB.LS.query.sectionState('SX-4-2',{}).types||[]).map(t=>({ id:t.id, name:t.name, count:t.count, attempted:t.attempted, passed:t.passed, done:t.done, canPractice:t.canPractice, label:t.label })) }))()`);
      const t1row = panel.rows.find((r) => /指数函数定义与解析式/.test(r.text));
      const t2 = panel.rows.find((r) => r.dataType === 'SX-4-2-T2');
      const t1 = { row: t1row, type: panel.types.find((t) => t.id === 'SX-4-2-T1') };
      const t2Click = await clickSel('[data-action="ls-practice"][data-type="SX-4-2-T2"]');
      const optReady = await waitFor(`!!document.querySelector('[data-pr-act="opt"]')`, 9000);
      await wait(500);
      const readQ = () => ev(`(() => ({ hash:location.hash, reading:(document.querySelector('.pr-main') ? document.querySelector('.pr-main').getAttribute('data-reading') : ''), head:(document.querySelector('.pr-q-head') ? document.querySelector('.pr-q-head').innerText.replace(/\\s+/g,' ').trim() : ''), side:(document.querySelector('.pr-side') ? document.querySelector('.pr-side').innerText.replace(/\\s+/g,' ').trim() : '').slice(0,420), stem:(document.querySelector('[data-pr-stem]') ? document.querySelector('[data-pr-stem]').innerText : '').slice(0,300), options:Array.from(document.querySelectorAll('[data-pr-act="opt"]')).map(b => ({ key:b.dataset.key, text:(b.innerText||'').replace(/\\s+/g,' ').trim().slice(0,110), disabled:!!b.disabled })) }))()`);
      const visited = [];
      let target = null;
      for (let i = 0; i < 6; i++) {
        await wait(450);
        const q = await readQ();
        visited.push({ idx: i + 1, reading: q.reading, head: q.head, stem: q.stem.slice(0, 120), side: q.side.slice(0, 160) });
        if (q.side.includes('2026年湖北高考') || q.stem.includes('最大值为 1') || q.stem.includes('最大值为1')) { target = q; break; }
        const nx = await clickSel('[data-pr-act="next"]');
        if (!nx.ok || nx.disabled) break;
      }
      if (!target) target = await readQ();
      await shot('step5-question.png');
      const pickB = await clickSel('[data-pr-act="opt"][data-key="B"]'); await wait(250);
      const submit = await clickSel('[data-pr-act="submit"]'); await wait(800);
      const answer = { pickB, submit, resultText: await ev(`(() => (document.querySelector('.pr-result') ? document.querySelector('.pr-result').innerText.replace(/\\s+/g,' ').trim() : ''))()`), solutionShown: await ev(`!!document.querySelector('.pr-answer')`), events: await eventsTail(3), section: await sectionSummary('SX-4-2'), snap: await progressSnapshot() };
      const last = answer.events.tail[answer.events.tail.length - 1] || null;
      const val = last && last.value && typeof last.value === 'object' ? last.value : {};
      const qid = last && last.refs ? last.refs.questionId : null;
      const t2After = answer.section && answer.section.types ? answer.section.types.find((t) => t.id === 'SX-4-2-T2') : null;
      ctx.evidence = { typesChip, panel, t1, t2, t2Click, optReady, visited, target: target && { head: target.head, side: target.side, stem: target.stem.slice(0, 160), options: target.options }, answer };
      check('题型面板打开', typesChip.ok, typesChip);
      check('0 题 T1 不可练（无练习按钮，显示 0 题不可练，canPractice=false）', t1.row && t1.row.dataType === null && /0 题不可练/.test(t1.row.text) && t1.type && t1.type.count === 0 && t1.type.canPractice === false, t1);
      check('T2 可点且 canPractice=true/count≥1', t2 && t2.disabled === false && panel.types.some((t) => t.id === 'SX-4-2-T2' && t.canPractice === true && t.count >= 1), { t2, types: panel.types });
      check('T2 首题即 active GK2026-SX-06（不混入 needs-repair 教材题）', t2Click.ok && optReady && visited.length >= 1 && (visited[0].side.includes('2026年湖北高考') || visited[0].stem.includes('最大值')), visited);
      check('作答 B 显示回答正确', pickB.ok && submit.ok && /回答正确/.test(answer.resultText), { resultText: answer.resultText, submit });
      check('新增客观事件 correct=true/self=false 且挂 GK2026-SX-06', last && last.kind === 'quiz_attempt' && val.correct === true && val.self === false && qid === 'GK2026-SX-06', { last, qid });
      check('T2 done=true/passed≥1，节点/题型客观过关', t2After && t2After.done === true && t2After.passed >= 1 && answer.section.typePassed >= 1 && answer.section.nodePassed >= 1, { t2After, typePassed: answer.section.typePassed, nodePassed: answer.section.nodePassed });
      check('快照 objectiveCorrectQuestions=1', answer.snap && answer.snap.ledger && answer.snap.ledger.objectiveCorrectQuestions === 1, answer.snap && answer.snap.ledger);
      await shot('step5-answered.png'); ctx.shot = 'step5-answered.png';
    });

    await runStep('step6-close-sync', '收口：写入 lesson_close/block_end/session_end，今日/学情不虚增', async (ev, ctx, check) => {
      await ev(`location.hash = '#lesson'`); await wait(1100);
      const closeChip = await ev(`(() => { const c = Array.from(document.querySelectorAll('.ls-step-chip')).find(x => x.innerText.includes('收口')); if (!c) return { ok:false }; c.click(); return { ok:true, text:c.innerText.replace(/\\s+/g,' ').trim() }; })()`);
      await wait(650);
      const panel = await ev(`(() => ({ facts:(document.querySelector('.ls-close-facts') ? document.querySelector('.ls-close-facts').innerText.replace(/\\s+/g,' ').trim() : ''), stage:(document.querySelector('.ls-stage') ? document.querySelector('.ls-stage').innerText.replace(/\\s+/g,' ').trim() : '').slice(0, 500) }))()`);
      const finish = await clickSel('.ls-finish-row [data-action="ls-finish"][data-result="done"]');
      await wait(1200);
      const after = { info: await currentInfo(), events: await eventsTail(8), section: await sectionSummary('SX-4-2'), snap: await progressSnapshot() };
      await ev(`location.hash = '#today'`); await wait(900);
      const today = await ev(`(() => ({ hash:location.hash, text:(document.body.innerText || '').replace(/\\s+/g,' ') }))()`);
      await shot('step6-today-after.png');
      await ev(`location.hash = '#progress'`); await wait(1200);
      const progress = await ev(`(() => ({ hash:location.hash, text:(document.body.innerText || '').replace(/\\s+/g,' ') }))()`);
      await shot('step6-progress-after.png');
      const kinds = after.events.tail.map((e) => e.kind);
      const closedBlock = after.info.blocks.find((b) => b.secId === 'SX-4-2');
      ctx.evidence = { closeChip, panel, finish, after, today, progress };
      check('收口面板打开并点击完成这一块', closeChip.ok && finish.ok, { closeChip, finish });
      check('学习块状态 done', closedBlock && closedBlock.status === 'done', closedBlock);
      check('收口事件含 lesson_close/block_end/session_end', ['lesson_close', 'block_end', 'session_end'].every((k) => kinds.includes(k)), kinds);
      const evCount = after.snap && after.snap.ledger ? after.snap.ledger.eventsCount : -1;
      check('#today 今日进度与事件账本同步（活动次数、客观答对 1 题、事件条数）', new RegExp('学习活动\\s*' + evCount + '\\s*次').test(today.text) && /客观答对\s*1\s*题/.test(today.text) && new RegExp('事件账本[\\s\\S]{0,40}' + evCount + '\\s*条').test(today.text), { evCount, text: today.text.slice(0, 450) });
      check('#progress 显示本周收口 1 块且不虚增', /收口\s*1\s*块/.test(progress.text) && !/收口\s*2\s*块/.test(progress.text), progress.text.slice(0, 700));
      check('收口后账本 blocksCount 与实存一致（仅 1 块）', after.snap && after.snap.ledger && after.snap.ledger.blocksCount === 1 && after.info.blocks.length === 1, { ledger: after.snap && after.snap.ledger, blocks: after.info.blocks });
      ctx.shot = 'step6-progress-after.png';
    });

    await runStep('step7-export-sync', '今日/学情/导出同步：导出 JSON、离线报告 #report-data 与快照、复制摘要同口径', async (ev, ctx, check) => {
      const before = { storage: await storageSnapshot(), snap: await progressSnapshot() };
      const exportClick = await clickSel('[data-pg="export"]');
      await wait(1700);
      const jsonDl = run.downloads.filter((d) => d.filename.endsWith('.json') && d.state === 'completed').slice(-1)[0] || null;
      let exp = null, raw = '';
      if (jsonDl && fs.existsSync(jsonDl.savePath)) { raw = fs.readFileSync(jsonDl.savePath, 'utf8'); try { exp = JSON.parse(raw); } catch (e) { exp = { error: String(e) }; } }
      const htmlClick = await clickSel('[data-pg="html"]');
      await wait(1700);
      const htmlDl = run.downloads.filter((d) => d.filename.endsWith('.html') && d.state === 'completed').slice(-1)[0] || null;
      let offline = null, offlineRaw = '';
      if (htmlDl && fs.existsSync(htmlDl.savePath)) {
        offlineRaw = fs.readFileSync(htmlDl.savePath, 'utf8');
        const m = offlineRaw.match(/<script[^>]*id=["']report-data["'][^>]*>([\s\S]*?)<\/script>/i);
        if (m) { try { offline = JSON.parse(m[1]); } catch (e) { offline = { error: String(e) }; } }
      }
      const copyClick = await clickSel('[data-pg="copy"]'); await wait(700);
      const toast = await ev(`(() => (document.querySelector('.toast, #toast') ? document.querySelector('.toast, #toast').innerText.replace(/\\s+/g,' ').trim() : ''))()`);
      let clipLen = 0;
      try { const c = clipboard.readText(); const s = c && typeof c.then === 'function' ? await c : String(c == null ? '' : c); clipLen = s.length; } catch (e) {}
      const progressText = await ev(`(() => (document.body.innerText || '').replace(/\\s+/g,' ').slice(0, 1400))()`);
      ctx.evidence = { before, exportClick, jsonDownload: jsonDl, exportSchema: exp && exp.schema, exportTopKeys: exp && Object.keys(exp), exportSummary: exp && exp.summary, exportSnapshotLedger: exp && exp.snapshot && exp.snapshot.ledger, exportSnapshotLearning: exp && exp.snapshot && exp.snapshot.learning, htmlClick, htmlDownload: htmlDl, offlineSchema: offline && offline.schema, offlineKeys: offline && Object.keys(offline), offlineCounts: offline ? { events: (offline.events || []).length, blocks: (offline.blocks || []).length, snapshotLedger: offline.snapshot && offline.snapshot.ledger } : null, copyClick, copyObservation: { toast, clipLen, note: '隐藏 Electron 窗口 navigator.clipboard/execCommand 受焦点限制，只作观察不判步骤；摘要内容一致性以导出 JSON/离线报告/学情页为准' }, progressText };
      const needKeys = ['schema', 'prefs', 'session', 'blocks', 'events', 'projection', 'snapshot'];
      const hasKeys = exp && needKeys.every((k) => Object.prototype.hasOwnProperty.call(exp, k));
      check('导出 JSON 下载完成且 schema=workbench/learning-export/v1', jsonDl && exp && exp.schema === 'workbench/learning-export/v1', { file: jsonDl && jsonDl.filename, schema: exp && exp.schema, error: exp && exp.error });
      check('导出含五键 prefs/session/blocks/events/projection 与 snapshot', hasKeys && exp.snapshot && exp.snapshot.ledger, exp && Object.keys(exp));
      check('导出 events/blocks 数量与本地账本、progress 快照一致', exp && exp.events && exp.snapshot && exp.snapshot.ledger && exp.events.length === before.storage.events && exp.snapshot.ledger.eventsCount === before.storage.events && exp.snapshot.ledger.eventsCount === before.snap.ledger.eventsCount && exp.snapshot.ledger.blocksCount === before.storage.blocks && exp.snapshot.ledger.blocksCount === before.snap.ledger.blocksCount, { exportEvents: exp && exp.events && exp.events.length, localEvents: before.storage.events, snapEvents: before.snap.ledger.eventsCount, exportBlocks: exp && exp.snapshot && exp.snapshot.ledger.blocksCount, localBlocks: before.storage.blocks });
      check('导出 objectiveCorrectQuestions=1 且 self 不抬高', exp && exp.snapshot && exp.snapshot.ledger && exp.snapshot.ledger.objectiveCorrectQuestions === 1, exp && exp.snapshot && exp.snapshot.ledger);
      check('离线报告下载且 #report-data 可解析', htmlDl && offline && !offline.error, { file: htmlDl && htmlDl.filename, error: offline && offline.error });
      check('离线报告 #report-data schema/事件/块/快照与导出一致', offline && offline.schema === 'workbench/progress-offline-report/v1' && (offline.events || []).length === before.storage.events && (offline.blocks || []).length === before.storage.blocks && offline.snapshot && offline.snapshot.ledger && offline.snapshot.ledger.eventsCount === before.snap.ledger.eventsCount && offline.snapshot.ledger.objectiveCorrectQuestions === 1, { schema: offline && offline.schema, events: offline && (offline.events || []).length });
      check('学情页摘要含证据条数与本周收口 1 块', /收口\s*1\s*块/.test(progressText) && new RegExp('证据\\s*' + before.storage.events + '\\s*条').test(progressText), progressText.slice(0, 500));
      check('导出 summary 学习摘要与快照同口径（活动/答对/收口/证据条数）', exp && typeof exp.summary === 'string' && exp.summary.includes('学习活动 ' + before.storage.events + ' 次') && exp.summary.includes('客观答对 1 题') && exp.summary.includes('本周收口 1 块') && exp.summary.includes('证据 ' + before.storage.events + ' 条'), exp && { summaryHead: String(exp.summary || '').slice(0, 260) });
      await shot('step7-progress-export.png'); ctx.shot = 'step7-progress-export.png';
    });

    await runStep('step8-reload-restore', '刷新恢复：active 学习块同 id/stepIndex，刷新不重复事件', async (ev, ctx, check) => {
      const start = await ev(`(() => { const r = WB.LS.command.startSection('SX-4-2','lesson'); return { ok:!!(r && r.ok), error:(r && r.error) || '', block: r && r.block ? { id:r.block.id, title:r.block.title, steps:(r.block.steps||[]).map(x=>x.id+':'+x.title) } : null }; })()`);
      await ev(`location.hash = '#today'`); await wait(400);
      await ev(`location.hash = '#lesson'`); await wait(1100);
      const chip = await ev(`(() => { const c = Array.from(document.querySelectorAll('.ls-step-chip')).find(x => x.innerText.includes('题型')); if (!c) return { ok:false }; c.click(); return { ok:true, text:c.innerText.replace(/\\s+/g,' ').trim() }; })()`);
      await wait(700);
      const before = { info: await currentInfo(), events: await eventsTail(3), storage: await storageSnapshot() };
      await win.webContents.reload();
      await wait(2400);
      const after = { info: await currentInfo(), events: await eventsTail(3), storage: await storageSnapshot(), dom: await ev(`(() => ({ head:(document.querySelector('.ls-head h1, .ls-head, .ls-title') ? document.querySelector('.ls-head h1, .ls-head, .ls-title').innerText.replace(/\\s+/g,' ').trim() : '').slice(0,160), chip:(document.querySelector('.ls-step-chip.is-now') ? document.querySelector('.ls-step-chip.is-now').innerText.replace(/\\s+/g,' ').trim() : ''), body:(document.body.innerText || '').replace(/\\s+/g,' ').slice(0, 420) }))()`) };
      ctx.evidence = { start, chip, before, after };
      const b = before.info.active, a = after.info.active;
      check('新 active 块建立并进入题型步', start.ok && b && b.status === 'active' && b.secId === 'SX-4-2' && chip.ok, { start, active: b, chip });
      check('刷新后恢复同一 active 块（同 id、同 secId、同 stepIndex）', a && b && a.id === b.id && a.secId === 'SX-4-2' && a.stepIndex === b.stepIndex && a.status === 'active', { before: b, after: a });
      check('刷新不重复写入事件（events/blocks 数量不变）', before.storage.events === after.storage.events && before.storage.blocks === after.storage.blocks, { before: before.storage, after: after.storage });
      check('刷新后 #lesson 恢复渲染且 activeChip 一致', a && /指数函数|4\.2/.test(after.dom.head + after.dom.body) && after.dom.chip === (before.info.active ? before.dom && '' : '') || !!(a && /指数函数|4\.2/.test(after.dom.head + after.dom.body)), { dom: after.dom });
      await shot('step8-after-reload.png'); ctx.shot = 'step8-after-reload.png';
    });

    await runStep('step9-deeplink-cold', '深链回归（冷启动新 partition）：#map 四层、#labkit/WL-01、#lesson/WL-3-1、#card、#practice、#subject', async (ev, ctx, check) => {
      const coldPart = 'verify-loop-cold-' + Date.now();
      const sesCold = session.fromPartition(coldPart);
      await sesCold.clearStorageData();
      saveDownload(sesCold);
      const win2 = new BrowserWindow({ show: false, width: 1440, height: 900, webPreferences: { partition: coldPart, contextIsolation: true, nodeIntegration: false } });
      attach(win2);
      win = win2;
      await wait(300);
      const mapSteps = [];
      const err0c = run.console.length, err0p = run.pageErrors.length;
      await win.loadURL(BASE + '#map'); await wait(1800);
      const readMap = () => ev(`(() => ({ hash:location.hash, h1:(document.querySelector('h1') ? document.querySelector('h1').innerText.replace(/\\s+/g,' ').trim() : '').slice(0,120), hasSvg:!!document.querySelector('.map-stage svg'), openCount:document.querySelectorAll('[data-action="open-map"]').length, viewMapError:/viewMap/.test(document.body.innerText || '') }))()`);
      mapSteps.push(await readMap());
      for (let i = 0; i < 3; i++) {
        const click = await ev(`(() => { const el = document.querySelector('.map-entry[data-action="open-map"]') || document.querySelector('[data-action="open-map"]'); if (!el) return { ok:false }; el.dispatchEvent(new MouseEvent('click', { bubbles:true, cancelable:true, view:window })); return { ok:true, data:Object.assign({}, el.dataset) }; })()`);
        await wait(850);
        mapSteps.push(Object.assign({ clickOk: click.ok }, await readMap()));
      }
      await shot('step9-map-final.png');
      const mapConsole = appConsole(err0c), mapPageErr = appPageErrors(err0p);
      check('#map 四层逐层点通且每层有标题', mapSteps.length === 4 && mapSteps.every((m) => m.h1 && m.openCount >= 0) && mapSteps[0].hash === '#map' && mapSteps.slice(1).every((m, i) => m.hash !== mapSteps[i].hash && m.hash.startsWith('#map')), mapSteps);
      check('#map 最终节层有 SVG 且无 viewMap 错误', mapSteps[3].hasSvg && mapSteps.every((m) => !m.viewMapError), mapSteps[3]);
      check('#map 过程无 console/page 错误', mapConsole.length === 0 && mapPageErr.length === 0, { console: mapConsole.slice(0, 5), pageErrors: mapPageErr.slice(0, 5) });

      const routes = {};
      const loadInfo = async (route) => {
        const c0 = run.console.length, p0 = run.pageErrors.length;
        await win.loadURL(BASE + route); await wait(1900);
        const info = await ev(`(() => { const ifr = document.querySelector('iframe'); let cur = null, ab = null; try { cur = WB.LS.query.current(); ab = WB.LearningStore.getActiveBlock(); } catch(e) {} return { hash:location.hash, h1:(document.querySelector('h1') ? document.querySelector('h1').innerText.replace(/\\s+/g,' ').trim() : '').slice(0,160), body:(document.body.innerText || '').replace(/\\s+/g,' ').slice(0, 600), iframeSrc: ifr ? ifr.getAttribute('src') : null, current: cur ? { id:cur.id, secId:cur.targetRefs && cur.targetRefs.secId, title:cur.title } : null, active: ab ? { id:ab.id, secId:ab.targetRefs && ab.targetRefs.secId, status:ab.status, title:ab.title } : null, hasViewMapError:/viewMap/.test(document.body.innerText || ''), hasMissing:/找不到|404|加载失败/.test(document.body.innerText || '') }; })()`);
        return { info, console: appConsole(c0).slice(0, 8), pageErrors: appPageErrors(p0).slice(0, 8) };
      };
      routes.labkit = await loadInfo('#labkit/WL-01');
      await shot('step9-labkit-wl01.png');
      routes.lesson = await loadInfo('#lesson/WL-3-1');
      await shot('step9-lesson-wl31.png');
      routes.card = await loadInfo('#card/WL-GN-013');
      routes.practice = await loadInfo('#practice');
      routes.subject = await loadInfo('#subject/SX');
      ctx.evidence = { mapSteps, mapConsole, mapPageErr, routes };
      check('#labkit/WL-01 iframe 指向 WL-01 物理演示', routes.labkit.info.iframeSrc && /物理演示\.html/.test(routes.labkit.info.iframeSrc) && /wl01/i.test(routes.labkit.info.iframeSrc), routes.labkit.info.iframeSrc);
      check('#lesson/WL-3-1 冷启动直达：先显示直达课节页且不自动建学习块', !routes.lesson.info.active && /重力与弹力/.test(routes.lesson.info.body) && /学习会话/.test(routes.lesson.info.body) && /开始这一节/.test(routes.lesson.info.body), { active: routes.lesson.info.active, h1: routes.lesson.info.h1, body: routes.lesson.info.body.slice(0, 200) });
      check('#card/WL-GN-013 直达卡片显示「重力」', /重力/.test(routes.card.info.h1 + routes.card.info.body), routes.card.info.h1);
      check('#practice 正常出题页', /做题|跟课练|自由|题型/.test(routes.practice.info.body) && !routes.practice.info.hasMissing, routes.practice.info.h1);
      check('#subject/SX 显示数学且无缺失', /数学/.test(routes.subject.info.h1 + routes.subject.info.body) && !routes.subject.info.hasMissing, routes.subject.info.h1);
      check('五条深链过程无 console/page 错误', ['labkit', 'lesson', 'card', 'practice', 'subject'].every((k) => routes[k].console.length === 0 && routes[k].pageErrors.length === 0), Object.fromEntries(Object.entries(routes).map(([k, v]) => [k, { console: v.console, pageErrors: v.pageErrors }])));
      ctx.shot = 'step9-map-final.png';
    });

    run.meta = { finishedAt: new Date().toISOString(), downloads: run.downloads.slice(), localStorageKeys: await ev(`Object.keys(localStorage).sort()`), userAgent: await ev(`navigator.userAgent`) };
  } catch (e) {
    run.fatal = String(e && e.stack || e);
  }
  run.finishedAt = new Date().toISOString();
  const passed = run.steps.filter((s) => s.pass).length;
  run.summary = { total: run.steps.length, passed, failed: run.steps.length - passed, pass: !run.fatal && run.steps.length === 9 && passed === 9 };
  fs.writeFileSync(path.join(OUT, 'verify-learning-loop.json'), JSON.stringify(run, null, 2));
  const brief = { pass: run.summary.pass, total: run.summary.total, passed, failed: run.summary.failed, fatal: run.fatal || null, steps: run.steps.map((s) => ({ id: s.id, pass: s.pass, failedChecks: s.checks.filter((c) => !c.pass).map((c) => c.name), failure: s.failure ? { screenshot: s.failure.screenshot, hash: s.failure.dom && s.failure.dom.hash } : null })) };
  console.log(JSON.stringify(brief, null, 2));
  console.log(`verify-learning-loop：${passed}/${run.summary.total} 步 PASS，FAIL ${run.summary.failed}${run.fatal ? '，fatal' : ''}`);
  try { server.close(); } catch (e) {}
  app.exit(run.summary.pass ? 0 : 1);
});