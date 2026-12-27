#!/usr/bin/env node
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');

const APP_ROOT = 'E:\\高中系统工程\\学业工作台\\应用';
const DESKTOP = path.join(APP_ROOT, 'desktop');
const ELECTRON = path.join(DESKTOP, 'node_modules', 'electron', 'dist', 'electron.exe');
const PORT = 18776;
const CDP_PORT = 19226;
const OUT_DIR = __dirname;
const tempProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'szt-confirm-five-'));
const TODAY = '2026-12-27';
const NEXT_DAY = '2026-12-28';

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
  for (let i = 0; i < 120; i += 1) {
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
  async function shot(name) {
    try {
      const r = await send('Page.captureScreenshot', { format: 'png' });
      if (r && r.data) fs.writeFileSync(path.join(OUT_DIR, name), Buffer.from(r.data, 'base64'));
    } catch (err) {}
  }
  return { ws, ready, evalJs, send, shot };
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
  let cdp = null;
  const result = { schema: 'reform/confirm-five-step/v1', at: new Date().toISOString(), today: TODAY, nextDay: NEXT_DAY, checks: {}, evidence: {}, errors: [] };
  try {
    const page = await waitForPage();
    cdp = connect(page.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    for (let i = 0; i < 100; i += 1) {
      const ok = await cdp.evalJs("Boolean(window.WB && WB.LS && WB.StagePack && WB.Practice !== undefined)").catch(() => false);
      if (ok) break;
      await sleep(200);
    }
    await cdp.evalJs("location.hash = '#today'; true");
    await sleep(1500);
    // Dismiss onboarding if it blocks the page (best effort, never required for programmatic clicks).
    await cdp.evalJs(`(function(){
      var skip = Array.from(document.querySelectorAll('button,a')).find(function(b){ return /跳过|稍后|开始使用|关闭/.test((b.innerText||'').trim()) && b.offsetParent !== null; });
      if (skip) { skip.click(); return skip.innerText.trim(); }
      return '';
    })()`);
    await sleep(500);

    // Step 1-2: open today page and see 1-2 scheduled items.
    const today = await cdp.evalJs(`(function(){
      var plan = WB.StagePack.todayPlan({ minutes: 120, energy: 'mid' });
      var btns = Array.from(document.querySelectorAll('[data-action="ls-start-sec"]')).map(function(b){ return { text:(b.innerText||'').trim(), sec:b.dataset.sec, item:b.dataset.stageItem, code:b.dataset.stageCode, engine:b.dataset.stageEngine, disabled:!!b.disabled }; });
      var hero = (document.querySelector('.lp-hero, #heroCarousel, #view') || document.body).innerText.replace(/\\s+/g,' ').trim().slice(0, 600);
      var p = document.querySelector('[data-today-activity]');
      var progress = p ? { activity:Number(p.dataset.todayActivity||0), objective:Number(p.dataset.todayObjective||0), text:(p.innerText||'').replace(/\\s+/g,' ').trim() } : null;
      return { hash: location.hash, plan: plan ? { items:(plan.items||[]).map(function(it){ return { unitId:it.unitId, taskId:it.taskId, title:it.title, reasonCode:it.reasonCode, minutes:it.minutes }; }), capacityMin:plan.capacityMin, subjectName:plan.subjectName, sliceTitle:plan.sliceTitle, judgement:plan.judgement } : null, btns: btns, hero: hero, progress: progress };
    })()`);
    result.evidence.today = today;
    result.checks.step1_openToday = today.hash === '#today';
    result.checks.step2_seeItems = Boolean(today.plan && today.plan.items && today.plan.items.length >= 1 && today.plan.items.length <= 2 && today.btns.length >= 1);
    await cdp.shot('step2-today.png');

    // Click the first scheduled item in today page.
    const startClick = await cdp.evalJs(`(function(){ var b = document.querySelector('[data-action="ls-start-sec"]'); if (!b) return { ok:false }; b.scrollIntoView({ block:'center' }); b.click(); return { ok:true, text:(b.innerText||'').trim(), sec:b.dataset.sec, item:b.dataset.stageItem, code:b.dataset.stageCode }; })()`);
    await sleep(1400);
    const lesson = await cdp.evalJs(`(function(){
      var cur = (WB.LS && WB.LS.query && WB.LS.query.current) ? WB.LS.query.current() : null;
      var chips = Array.from(document.querySelectorAll('.ls-step-chip')).map(function(x){ return (x.innerText||'').trim(); });
      var acts = Array.from(document.querySelectorAll('[data-action]')).map(function(x){ return x.dataset.action; });
      return { hash: location.hash, active: cur ? { id:cur.id, title:cur.title, kind:cur.kind, status:cur.status, secId:cur.targetRefs && cur.targetRefs.secId } : null, chips:chips, actions: Array.from(new Set(acts)), body: (document.querySelector('#view')||document.body).innerText.replace(/\\s+/g,' ').slice(0, 400) };
    })()`);
    result.evidence.startClick = startClick;
    result.evidence.lesson = lesson;
    result.checks.step3_enterLesson = startClick.ok && lesson.hash === '#lesson' && Boolean(lesson.active && lesson.active.secId);
    const secId = lesson.active ? lesson.active.secId : '';
    await cdp.shot('step3-lesson.png');

    // Go to practice step of the lesson, then open follow practice.
    await cdp.evalJs(`(function(){
      var chip = Array.from(document.querySelectorAll('.ls-step-chip')).find(function(x){ return /题型|练|做/.test((x.innerText||'').trim()); });
      if (chip) { chip.click(); return 'chip'; }
      var b = document.querySelector('[data-action="ls-practice"]');
      return b ? 'direct' : 'none';
    })()`);
    await sleep(700);
    const practiceBtn = await cdp.evalJs(`(function(){ var b = Array.from(document.querySelectorAll('[data-action="ls-practice"]')).find(function(x){ return !x.disabled && x.offsetParent !== null; }) || document.querySelector('[data-action="ls-practice"]'); if (!b) return { ok:false, actions:Array.from(document.querySelectorAll('[data-action]')).map(function(x){return x.dataset.action;}).filter(function(v,i,a){return a.indexOf(v)===i;}) }; b.scrollIntoView({ block:'center' }); b.click(); return { ok:true, text:(b.innerText||'').trim() }; })()`);
    await sleep(1600);
    let practice = await cdp.evalJs(`(function(){
      var main = document.querySelector('.pr-main');
      if (!main) return { ok:false, hash:location.hash, body:(document.querySelector('#view')||document.body).innerText.replace(/\\s+/g,' ').slice(0, 500) };
      var reading = main.getAttribute('data-reading') || '';
      var m = /^practice:([^:]+):(.+)$/.exec(reading);
      return { ok:true, hash:location.hash, reading:reading, subject:m?m[1]:'', qid:m?m[2]:'', follow:Boolean(document.querySelector('.pr-follow-head')), options:Array.from(document.querySelectorAll('[data-pr-act="opt"]')).map(function(b){return b.dataset.key;}), stem:(document.querySelector('[data-pr-stem]')||main).innerText.replace(/\\s+/g,' ').slice(0,220) };
    })()`);
    // This section's active follow-practice items are textbook exercises assessed by self-report ("看懂且会做").
    result.evidence.practiceButton = practiceBtn;
    result.evidence.practice = practice;
    result.checks.step3_enterPractice = practiceBtn.ok && practice.ok && practice.hash === '#practice' && Boolean(practice.qid);
    await cdp.shot('step3-practice.png');

    const beforeDo = await cdp.evalJs(`(function(){
      var cur = (WB.LS.query.current && WB.LS.query.current()) || null;
      var st = WB.LS.query.sectionState(${JSON.stringify(secId)}, {});
      var evs = WB.LearningStore.readEvents ? WB.LearningStore.readEvents() : [];
      var p = document.querySelector('[data-today-activity]');
      return { events: evs.length, block: cur ? { id:cur.id, status:cur.status } : null, section: st ? { state:st.label, passed:st.passed, typePassed:st.typePassed, typeCount:st.typeCount } : null, progress: p ? { activity:Number(p.dataset.todayActivity||0), objective:Number(p.dataset.todayObjective||0), text:(p.innerText||'').replace(/\\s+/g,' ').trim() } : null };
    })()`);
    const doClick = await cdp.evalJs(`(function(){
      var b = document.querySelector('[data-pr-act="self"][data-ok="1"]');
      if (!b) return { ok:false, acts:Array.from(document.querySelectorAll('[data-pr-act]')).map(function(x){ return x.dataset.prAct; }).filter(function(v,i,a){return a.indexOf(v)===i;}) };
      b.scrollIntoView({ block:'center' }); b.click();
      return { ok:true, text:(b.innerText||'').trim() };
    })()`);
    await sleep(900);
    const afterDo = await cdp.evalJs(`(function(){
      var res = document.querySelector('.pr-result');
      var evs = WB.LearningStore.readEvents ? WB.LearningStore.readEvents() : [];
      var st = WB.LS.query.sectionState(${JSON.stringify(secId)}, {});
      var tail = evs.slice(-3).map(function(e){ return { kind:e.kind, value:e.value, refs:e.refs, ts:e.ts }; });
      return { resultText: res ? res.innerText.replace(/\\s+/g,' ').trim() : '', resultClass: res ? res.className : '', events: evs.length, tail: tail, section: st ? { state:st.label, passed:st.passed, typePassed:st.typePassed, typeCount:st.typeCount } : null, body:(document.querySelector('.pr-main')||document.body).innerText.replace(/\\s+/g,' ').slice(0,260) };
    })()`);
    result.evidence.doItem = { before: beforeDo, click: doClick, after: afterDo };
    result.checks.step4_doRecorded = doClick.ok && afterDo.events > beforeDo.events;
    await cdp.shot('step4-done-item.png');

    // Finish the lesson block ("做完").
    await cdp.evalJs("location.hash = '#lesson'; true");
    await sleep(900);
    const finishClick = await cdp.evalJs(`(function(){
      var b = document.querySelector('[data-action="ls-finish"][data-result="done"]');
      if (!b) return { ok:false, body:(document.querySelector('#view')||document.body).innerText.replace(/\\s+/g,' ').slice(0,300) };
      b.scrollIntoView({ block:'center' }); b.click();
      return { ok:true, text:(b.innerText||'').trim() };
    })()`);
    await sleep(1200);
    const afterFinish = await cdp.evalJs(`(function(){
      var cur = (WB.LS.query.current && WB.LS.query.current()) || null;
      var blocks = WB.LearningStore.readBlocks ? WB.LearningStore.readBlocks() : [];
      var evs = WB.LearningStore.readEvents ? WB.LearningStore.readEvents() : [];
      return { hash: location.hash, active: cur ? { id:cur.id, status:cur.status } : null, blocks: Array.isArray(blocks) ? blocks.map(function(b){ return { id:b.id, title:b.title, status:b.status, secId:b.targetRefs && b.targetRefs.secId }; }) : [], events: evs.length, tail: evs.slice(-2).map(function(e){ return { kind:e.kind, value:e.value, refs:e.refs }; }) };
    })()`);
    result.evidence.finish = { click: finishClick, after: afterFinish };
    result.checks.step4_finishBlock = finishClick.ok && !afterFinish.active && afterFinish.blocks.some((b) => b.status === 'done' || b.status === 'completed');

    // Back to today: progress should change from 0.
    await cdp.evalJs("location.hash = '#today'; true");
    await sleep(1300);
    const todayAfter = await cdp.evalJs(`(function(){
      var plan = WB.StagePack.todayPlan({ minutes: 120, energy: 'mid' });
      var tp = WB.LS.query.todayProgress ? WB.LS.query.todayProgress({}) : null;
      var p = document.querySelector('[data-today-activity]');
      var evs = WB.LearningStore.readEvents ? WB.LearningStore.readEvents() : [];
      return { hash:location.hash, progress: p ? { activity:Number(p.dataset.todayActivity||0), objective:Number(p.dataset.todayObjective||0), text:(p.innerText||'').replace(/\\s+/g,' ').trim() } : null, events: evs.length, plan: plan ? { items:(plan.items||[]).map(function(it){ return { unitId:it.unitId, taskId:it.taskId, title:it.title, reasonCode:it.reasonCode }; }) } : null, todayProgressApi: tp };
    })()`);
    result.evidence.todayAfter = todayAfter;
    const pa = todayAfter.progress;
    const pb = today.progress;
    result.checks.step4_todayUpdated = Boolean(pa && pb && (pa.activity > pb.activity || pa.objective > pb.objective || pa.text !== pb.text));
    await cdp.shot('step4-today-after.png');

    // Step 5: tomorrow preview via selector date injection; explicitly labeled preview-only.
    const nextPreview = await cdp.evalJs(`(function(){
      var st = WB.LS.query.sectionState(${JSON.stringify(secId)}, { now: ${JSON.stringify(NEXT_DAY + 'T09:00:00')} });
      var plan = WB.StagePack.todayPlan({ minutes: 120, energy: 'mid', today: ${JSON.stringify(NEXT_DAY)} });
      return {
        section: st ? { state:st.label, passed:st.passed, typePassed:st.typePassed, typeCount:st.typeCount } : null,
        plan: plan ? { items:(plan.items||[]).map(function(it){ return { unitId:it.unitId, taskId:it.taskId, title:it.title, reasonCode:it.reasonCode, minutes:it.minutes }; }) } : null,
        due: (WB.LS.query.dueQueue ? WB.LS.query.dueQueue({ now: ${JSON.stringify(NEXT_DAY + 'T09:00:00')} }) : []).slice(0, 8)
      };
    })()`);
    result.evidence.nextDayPreview = nextPreview;
    result.checks.step5_nextDayPreview = Boolean(nextPreview && (nextPreview.plan || nextPreview.section));
    result.nextDayPreviewOnly = true;
    result.nextDayConfirmed = false;
    result.nextDayNote = '第 5 步已用选择器注入 2026-12-28 做结构预览，未到真实次日；不得当作已确认的次日真用证据。';
    try { await cdp.evalJs('WBDesktop.quit()'); } catch (err) {}
  } catch (err) {
    result.errors.push(String((err && err.stack) || err));
  } finally {
    try { if (cdp && cdp.ws.readyState === 1) cdp.ws.close(); } catch (err) {}
    await sleep(800);
    try { if (child && !child.killed) child.kill(); } catch (err) {}
    try { fs.rmSync(tempProfile, { recursive: true, force: true }); } catch (err) {}
    if (log.trim()) fs.writeFileSync(path.join(OUT_DIR, 'confirm-five-electron.log'), log, 'utf8');
  }
  result.pass = Object.values(result.checks).every(Boolean);
  fs.writeFileSync(path.join(OUT_DIR, 'confirm-five-result.json'), JSON.stringify(result, null, 2), 'utf8');
  console.log(JSON.stringify(result, null, 2));
  if (!result.pass) process.exitCode = 1;
}

main().catch((err) => { console.error((err && err.stack) || err); process.exit(1); });