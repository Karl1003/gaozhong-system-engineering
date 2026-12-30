#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RECEIPTS_DIR = path.resolve(HERE, '..', '..', '..', '..');
const PROJECT_SYSTEM_DIR = path.resolve(RECEIPTS_DIR, '..');
const WORKBENCH_ROOT = path.resolve(PROJECT_SYSTEM_DIR, '..', '..');
const APP_DIR = path.join(WORKBENCH_ROOT, '应用');

const P203_CAND_DIR = path.join(RECEIPTS_DIR, 'P-200', 'subagents', 'P203-E04E05候选实现');
const P204_CAND_DIR = path.join(RECEIPTS_DIR, 'P-200', 'subagents', 'P204第六棒候选');
const P201_DIR = path.join(RECEIPTS_DIR, 'P-201');
const P203_DIR = path.join(RECEIPTS_DIR, 'P-203');
const P204_DIR = path.join(RECEIPTS_DIR, 'P-204');
const P208_DIR = path.join(RECEIPTS_DIR, 'P-208');
const PROPOSAL = path.join(RECEIPTS_DIR, 'P-200', 'proposals', '20261230-P210六科接口缺口关闭清单.md');

const SRC = {
  objectiveAttempt: path.join(P203_CAND_DIR, 'objective-attempt.mjs'),
  relearnPath: path.join(P204_CAND_DIR, 'relearn-path.mjs'),
  sx44Samples: path.join(P203_DIR, 'sx44-objective-samples-20plus.json'),
  p201Check: path.join(P201_DIR, 'check-today-plan.mjs'),
  p201Example: path.join(P201_DIR, 'todayPlan.example.json'),
  p208Pack: path.join(P208_DIR, 'stage-pack.example.v0.1.json'),
  nextDayResult: path.join(P204_CAND_DIR, 'check-nextday-ready-result.json'),
  appStagePackData: path.join(APP_DIR, 'data', 'stage-pack.js'),
  appReviewEngine: path.join(APP_DIR, 'src', 'review-engine.js'),
  appScheduleEngine: path.join(APP_DIR, 'src', 'schedule-engine.js'),
  appStagePack: path.join(APP_DIR, 'src', 'stage-pack.js')
};

const realTargets = [
  ['state:P-201', path.join(PROJECT_SYSTEM_DIR, '状态', 'P-201.json')],
  ['state:P-203', path.join(PROJECT_SYSTEM_DIR, '状态', 'P-203.json')],
  ['state:P-204', path.join(PROJECT_SYSTEM_DIR, '状态', 'P-204.json')],
  ['state:P-208', path.join(PROJECT_SYSTEM_DIR, '状态', 'P-208.json')],
  ['state:P-210', path.join(PROJECT_SYSTEM_DIR, '状态', 'P-210.json')],
  ['receipts:P-201', P201_DIR],
  ['receipts:P-203', P203_DIR],
  ['receipts:P-204', P204_DIR],
  ['receipts:P-208-example-pack', SRC.p208Pack],
  ['candidate:P203-E04E05', P203_CAND_DIR],
  ['candidate:P204', P204_CAND_DIR],
  ['proposal:P210-gap-closeout', PROPOSAL],
  ['app:stage-pack-data', SRC.appStagePackData],
  ['app:review-engine', SRC.appReviewEngine],
  ['app:schedule-engine', SRC.appScheduleEngine],
  ['app:stage-pack', SRC.appStagePack]
];

const sixRevCells = [
  {
    projectId: 'P-211',
    subject: 'YW',
    sectionId: 'YW-1-1',
    status: '外部待闭',
    evidence: { questionMap: { total: 0, active: 0, needsRepair: 0 }, activeObjective: 0 },
    reasons: [
      'YW-1-1 question-map 0 条，无 active 客观题；样例题 deepen-KK.v1.json#items[57] 仅在隔离区、未准入。',
      '无真实答题 attempt 进入 dueQueue；P-203 objective-attempt 与 P-204 relearn-path 均为归档候选、未合主线。',
      '真实次日仍 NOT_READY（归档检查 targetNextDay=2026-12-28，ready=false）。'
    ]
  },
  {
    projectId: 'P-212',
    subject: 'SX',
    sectionId: 'SX-4-4',
    status: '外部待闭',
    evidence: { questionMap: { total: 38, active: 29, needsRepair: 9 }, activeObjective: 0, candidateObjectiveSamples: 25, candidateActive: 0 },
    reasons: [
      'SX-4-4 无 active 客观题：question-map 38 条中 active 29 全为教材主观题，另有 9 条 needs-repair。',
      'P-203 的 25 道 SX-4-4 客观题仅候选（candidate- 前缀、status=candidate-pending-review、reviewStatus=待核），active=0，未合入正式题库。',
      '无真实答错 attempt 进入 dueQueue；P-203 objective-attempt 与 P-204 relearn-path 候选未合入主线。',
      '真实次日仍 NOT_READY（归档检查 targetNextDay=2026-12-28，ready=false）；本轮模拟不能替代真实次日证据。'
    ]
  },
  {
    projectId: 'P-213',
    subject: 'YY',
    sectionId: 'YY-0-2',
    status: '外部待闭',
    evidence: { questionMap: { total: 0, active: 0, needsRepair: 0 }, activeObjective: 0 },
    reasons: [
      'YY-0-2 question-map 0 条，无 active 客观题；样例题仅在隔离区、未准入。',
      '无真实答题 attempt 进入 dueQueue；P-203 objective-attempt 与 P-204 relearn-path 候选未合主线。',
      '真实次日仍 NOT_READY（归档检查 targetNextDay=2026-12-28，ready=false）。'
    ]
  },
  {
    projectId: 'P-214',
    subject: 'WL',
    sectionId: 'WL-3-4',
    status: '外部待闭',
    evidence: { questionMap: { total: 7, active: 0, needsRepair: 7 }, activeObjective: 0 },
    reasons: [
      'WL-3-4 question-map 7 条全为 needs-repair（无 active 客观题）；样例题 TEXTBOOK-WL-143 缺答案/解析（missing-answer、missing-solution）。',
      '无真实答题 attempt 进入 dueQueue；P-203 objective-attempt 与 P-204 relearn-path 候选未合主线。',
      '真实次日仍 NOT_READY（归档检查 targetNextDay=2026-12-28，ready=false）。'
    ]
  },
  {
    projectId: 'P-215',
    subject: 'HX',
    sectionId: 'HX-1-2',
    status: '外部待闭',
    evidence: { questionMap: { total: 9, active: 0, needsRepair: 9 }, activeObjective: 0 },
    reasons: [
      'HX-1-2 question-map 9 条全为 needs-repair（无 active 客观题）；样例题 deepen-KK.v1.json#items[28] 在隔离区。',
      '无真实答题 attempt 进入 dueQueue；P-203 objective-attempt 与 P-204 relearn-path 候选未合主线。',
      '真实次日仍 NOT_READY（归档检查 targetNextDay=2026-12-28，ready=false）。'
    ]
  },
  {
    projectId: 'P-216',
    subject: 'SW',
    sectionId: 'SW-1-2',
    status: '外部待闭',
    evidence: { questionMap: { total: 5, active: 0, needsRepair: 5 }, activeObjective: 0 },
    reasons: [
      'SW-1-2 question-map 5 条全为 needs-repair（无 active 客观题）；样例题 deepen-KK.v1.json#items[40] 在隔离区。',
      '无真实答题 attempt 进入 dueQueue；P-203 objective-attempt 与 P-204 relearn-path 候选未合主线。',
      '真实次日仍 NOT_READY（归档检查 targetNextDay=2026-12-28，ready=false）。'
    ]
  }
];

const checks = [];
function check(name, cond, detail) {
  const ok = !!cond;
  checks.push({ name, ok, detail: detail === undefined ? '' : String(detail) });
  if (!ok) throw new Error('CHECK_FAILED: ' + name + (detail !== undefined ? ' | ' + detail : ''));
}
function sha256Text(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}
function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}
function relFromWorkbench(p) {
  return path.relative(WORKBENCH_ROOT, p).split(path.sep).join('/');
}
function collectFiles(root) {
  const out = [];
  const walk = (dir) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : (a.name > b.name ? 1 : 0));
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile()) out.push(full);
    }
  };
  walk(root);
  return out;
}
function hashPath(abs) {
  if (!fs.existsSync(abs)) return { exists: false, kind: 'missing', files: 0, bytes: 0, aggregate: null };
  const st = fs.statSync(abs);
  if (st.isFile()) {
    return { exists: true, kind: 'file', files: 1, bytes: st.size, aggregate: sha256File(abs) };
  }
  if (st.isDirectory()) {
    const files = collectFiles(abs).sort();
    const lines = [];
    let bytes = 0;
    for (const f of files) {
      const r = path.relative(abs, f).split(path.sep).join('/');
      const s = sha256File(f);
      const b = fs.statSync(f).size;
      bytes += b;
      lines.push(r + '\0' + s + '\n');
    }
    return { exists: true, kind: 'directory', files: files.length, bytes, aggregate: sha256Text(lines.join('')) };
  }
  return { exists: true, kind: 'other', files: 0, bytes: 0, aggregate: null };
}
function snapshotReal() {
  const out = {};
  for (const [key, abs] of realTargets) {
    const h = hashPath(abs);
    out[key] = Object.assign({ path: relFromWorkbench(abs) }, h);
  }
  return out;
}
function copyFileEnsure(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}
function loadTodayPlanValidate(scriptPath) {
  const src = fs.readFileSync(scriptPath, 'utf8');
  const start = src.indexOf('const validCodes = new Set');
  const end = src.indexOf('\nfunction expectPass', start);
  if (start < 0 || end < 0) throw new Error('P-201 official validate() block not found in ' + scriptPath);
  const block = src.slice(start, end) + '\nglobalThis.__officialValidate = validate;\n';
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(block, ctx, { filename: scriptPath });
  if (typeof ctx.__officialValidate !== 'function') throw new Error('P-201 official validate() did not load');
  return ctx.__officialValidate;
}
function shortHash(h) {
  return h ? h.slice(0, 12) + '…' + h.slice(-4) : '(none)';
}
function yesNo(v) { return v ? '是' : '否'; }

async function main() {
  const generatedAt = new Date().toISOString();
  const before = snapshotReal();
  const tempBase = process.env.TEMP || process.env.TMP || os.tmpdir();
  const tempRoot = fs.mkdtempSync(path.join(tempBase, 'p210-review-chain-rehearsal-'));
  const tmp = {
    root: tempRoot,
    inputs: path.join(tempRoot, 'inputs'),
    app: path.join(tempRoot, 'app'),
    work: path.join(tempRoot, 'work')
  };
  fs.mkdirSync(tmp.inputs, { recursive: true });
  fs.mkdirSync(tmp.app, { recursive: true });
  fs.mkdirSync(tmp.work, { recursive: true });

  const copySpecs = [
    { src: SRC.objectiveAttempt, dst: path.join(tmp.inputs, 'P203-E04E05候选实现', 'objective-attempt.mjs'), rel: '回执/P-200/subagents/P203-E04E05候选实现/objective-attempt.mjs' },
    { src: SRC.relearnPath, dst: path.join(tmp.inputs, 'P204第六棒候选', 'relearn-path.mjs'), rel: '回执/P-200/subagents/P204第六棒候选/relearn-path.mjs' },
    { src: SRC.sx44Samples, dst: path.join(tmp.inputs, 'P-203', 'sx44-objective-samples-20plus.json'), rel: '回执/P-203/sx44-objective-samples-20plus.json' },
    { src: SRC.p201Check, dst: path.join(tmp.inputs, 'P-201', 'check-today-plan.mjs'), rel: '回执/P-201/check-today-plan.mjs' },
    { src: SRC.p201Example, dst: path.join(tmp.inputs, 'P-201', 'todayPlan.example.json'), rel: '回执/P-201/todayPlan.example.json' },
    { src: SRC.p208Pack, dst: path.join(tmp.inputs, 'P-208', 'stage-pack.example.v0.1.json'), rel: '回执/P-208/stage-pack.example.v0.1.json' },
    { src: SRC.appStagePackData, dst: path.join(tmp.app, 'data', 'stage-pack.js'), rel: '应用/data/stage-pack.js' },
    { src: SRC.appReviewEngine, dst: path.join(tmp.app, 'src', 'review-engine.js'), rel: '应用/src/review-engine.js' },
    { src: SRC.appScheduleEngine, dst: path.join(tmp.app, 'src', 'schedule-engine.js'), rel: '应用/src/schedule-engine.js' },
    { src: SRC.appStagePack, dst: path.join(tmp.app, 'src', 'stage-pack.js'), rel: '应用/src/stage-pack.js' }
  ];
  const copiedInputs = [];
  let tempCleaned = false;
  let runError = null;
  let result = null;

  try {
    for (const c of copySpecs) {
      copyFileEnsure(c.src, c.dst);
      const realSha = sha256File(c.src);
      const tempSha = sha256File(c.dst);
      check('临时副本与真实输入一致: ' + c.rel, realSha === tempSha, realSha);
      copiedInputs.push({ path: c.rel, sha256: realSha, bytes: fs.statSync(c.src).size, tempShaMatch: true });
    }

    const p203 = await import(pathToFileURL(copySpecs[0].dst).href);
    const p204 = await import(pathToFileURL(copySpecs[1].dst).href);
    const sample = JSON.parse(fs.readFileSync(copySpecs[2].dst, 'utf8'));
    const validate = loadTodayPlanValidate(copySpecs[3].dst);

    globalThis.window = globalThis;
    for (const rel of ['data/stage-pack.js', 'src/review-engine.js', 'src/schedule-engine.js', 'src/stage-pack.js']) {
      const full = path.join(tmp.app, rel);
      vm.runInThisContext(fs.readFileSync(full, 'utf8'), { filename: full });
    }
    const WB = globalThis.WB;
    const PACK = JSON.parse(fs.readFileSync(copySpecs[5].dst, 'utf8'));
    check('应用引擎只读加载成功: WB.StagePack/ReviewEngine 与阶段包可用', !!(WB && WB.StagePack && typeof WB.StagePack.plan === 'function' && WB.ReviewEngine && typeof WB.ReviewEngine.buildQueue === 'function' && PACK && PACK.slice && PACK.slice.unitId === 'SX-4-4'), PACK && PACK.id);

    const items = Array.isArray(sample.items) ? sample.items : [];
    const candidateMarked = items.filter((it) => it && typeof it.id === 'string' && it.id.startsWith('candidate-')).length;
    const activeMarked = items.filter((it) => it && (it.active === true || it.status === 'active')).length;
    const pendingReview = items.filter((it) => it && it.reviewStatus === '待核').length;
    check('SX-4-4 候选样本 25 道、全部 candidate-、reviewStatus 待核、无 active 标记',
      items.length === 25 && candidateMarked === 25 && pendingReview === 25 && activeMarked === 0 && sample.status === 'candidate-pending-review' && sample.reviewStatus === '待核',
      JSON.stringify({ total: items.length, candidateMarked, pendingReview, activeMarked, status: sample.status, reviewStatus: sample.reviewStatus }));

    const item = items.find((it) => it.id === 'candidate-SX44-001') || items[0];
    const correctAnswer = String(item.answer);
    const wrongResponse = item.kind === 'choice' ? (correctAnswer === 'A' ? 'B' : 'A') : '__SIMULATED_WRONG__';
    const preGrade = p203.gradeObjectiveAttempt({ kind: item.kind, answerRule: item.answerRule, evidenceMode: 'auto' }, wrongResponse);
    check('模拟错误作答被 P-203 候选判为 wrong', preGrade && preGrade.outcome === 'graded' && preGrade.correct === false && preGrade.result === 'wrong', JSON.stringify(preGrade));

    const fixture = {
      schema: 'shouzhong/p210-review-chain-rehearsal/fixture/v1',
      simulated: true,
      nonEvidence: true,
      note: '模拟 fixture，不是真实答题证据；仅用于 %TEMP% 隔离演练，不得写入正式状态/回执/证据/content/应用。',
      projectId: 'P-212',
      subject: 'SX',
      sectionId: 'SX-4-4',
      previousDay: '2026-12-30',
      nextDay: '2026-12-31',
      source: {
        path: '回执/P-203/sx44-objective-samples-20plus.json',
        sha256: sha256File(copySpecs[2].dst),
        sampleStatus: sample.status,
        reviewStatus: sample.reviewStatus,
        total: items.length,
        candidateMarked,
        reviewStatusPending: pendingReview,
        activeMarked,
        note: '25 道均为候选、待核，active=0，未准入正式题库'
      },
      question: {
        id: item.id,
        kind: item.kind,
        typeId: item.typeId,
        level: item.level,
        stem: item.stem,
        answerRule: item.answerRule,
        answer: item.answer,
        nodeIds: item.nodeIds || []
      },
      wrongResponse,
      eventId: 'sim-p210-rehearsal-sx44-wrong-001',
      eventTs: '2026-12-30T20:15:00+08:00',
      sessionId: 'sim-p210-rehearsal-session-20261230',
      mode: 'practice'
    };
    const fixturePath = path.join(tmp.work, 'simulated-sx44-fixture.json');
    fs.writeFileSync(fixturePath, JSON.stringify(fixture, null, 2), 'utf8');
    const fixtureReadBack = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
    check('模拟 fixture 显式 simulated:true', fixtureReadBack.simulated === true && fixtureReadBack.nonEvidence === true, fixturePath);

    const grade = p203.gradeObjectiveAttempt({ kind: item.kind, answerRule: item.answerRule, evidenceMode: 'auto' }, wrongResponse);
    const derived = p203.deriveEvidenceEvent({
      questionId: item.id,
      evidenceMode: 'auto',
      kind: item.kind,
      response: wrongResponse,
      mode: fixture.mode,
      eventId: fixture.eventId,
      ts: fixture.eventTs,
      sessionId: fixture.sessionId,
      context: {
        subject: 'SX',
        source: 'simulated-fixture',
        secId: 'SX-4-4',
        typeId: item.typeId,
        level: item.level,
        unitId: 'SX-4-4',
        taskId: 'SX-4-4-objective-simulated',
        title: '[SIMULATED] ' + item.id,
        nodeIds: item.nodeIds || []
      },
      question: { kind: item.kind, answerRule: item.answerRule, answer: item.answer }
    });
    check('P-203 deriveEvidenceEvent 生成 objective_attempt 且 correct=false/result=wrong',
      derived && derived.outcome === 'event' && derived.valid === true && derived.derivedClass === 'objective_attempt' && derived.event && derived.event.value && derived.event.value.correct === false && derived.event.value.result === 'wrong' && p203.isObjectiveAttempt(derived.event) === true,
      JSON.stringify({ outcome: derived && derived.outcome, derivedClass: derived && derived.derivedClass, reason: derived && derived.reason }));

    const event = derived.event;
    const store = { events: [], objectiveAttempts: 0, objectiveCorrectQuestions: 0, selfCount: 0, pendingQuestionIds: [], dueQueue: [] };
    const pendingSnapshot = JSON.stringify(store.pendingQuestionIds);
    const dueSnapshot = JSON.stringify(store.dueQueue);
    const appendResult = p203.appendQuizAttempt(store, event);
    check('P-203 appendQuizAttempt 写入成功且不改 pending/dueQueue',
      appendResult && appendResult.ok === true && appendResult.derivedClass === 'objective_attempt' && store.events.length === 1 && store.objectiveAttempts === 1 && store.objectiveCorrectQuestions === 0 && JSON.stringify(store.pendingQuestionIds) === pendingSnapshot && JSON.stringify(store.dueQueue) === dueSnapshot,
      JSON.stringify(appendResult));
    const classInfo = p203.classifyQuizAttemptEvent(event);
    check('P-203 只读分类为 objective_attempt', classInfo && classInfo.derivedClass === 'objective_attempt' && classInfo.isObjectiveAttempt === true && classInfo.isSelfAttempt === false, JSON.stringify(classInfo));
    fs.writeFileSync(path.join(tmp.work, 'simulated-events.json'), JSON.stringify(store.events, null, 2), 'utf8');

    const qs = p204.questionStates(store.events, 'SX-4-4');
    check('P-204 questionStates 识别 1 道待回炉错题',
      qs && qs.total === 1 && qs.pendingCount === 1 && qs.pending.includes(item.id) && qs.questions[item.id] && qs.questions[item.id].state === '需回炉' && qs.questions[item.id].wrongCount === 1,
      JSON.stringify({ total: qs.total, pending: qs.pending, state: qs.questions[item.id] && qs.questions[item.id].state }));

    const proposal = p204.proposeNextDayPlan({
      wb: WB,
      pack: PACK,
      events: store.events,
      today: '2026-12-31',
      minutes: 25,
      energy: 'mid',
      capacityMin: 25
    });
    check('P-204 dueQueue 为 DQ_HAS_RELEARN 且含 R2_RELEARN 任务',
      proposal && proposal.dueQueue && proposal.dueQueue.reasonCode === 'DQ_HAS_RELEARN' && Array.isArray(proposal.dueQueue.items) && proposal.dueQueue.items.some((it) => it.reasonCode === 'R2_RELEARN' && it.taskId === 'SX-4-4-relearn' && Array.isArray(it.questionIds) && it.questionIds.includes(item.id)) && Array.isArray(proposal.dueQueue.pendingQuestionIds) && proposal.dueQueue.pendingQuestionIds.includes(item.id),
      JSON.stringify(proposal && proposal.dueQueue));
    check('P-204 proposal 以 R2_RELEARN 进入次日 items（judgement=需回炉）',
      proposal && proposal.judgement && proposal.judgement.state === '需回炉' && Array.isArray(proposal.items) && proposal.items.length >= 1 && proposal.items[0].reasonCode === 'R2_RELEARN' && proposal.items[0].taskId === 'SX-4-4-relearn',
      JSON.stringify({ judgement: proposal && proposal.judgement && { state: proposal.judgement.state, reasonCode: proposal.judgement.reasonCode, detail: proposal.judgement.detail }, items: proposal && proposal.items && proposal.items.map((it) => ({ taskId: it.taskId, reasonCode: it.reasonCode, minutes: it.minutes, questionIds: it.questionIds })) }));
    fs.writeFileSync(path.join(tmp.work, 'simulated-proposal.json'), JSON.stringify(proposal, null, 2), 'utf8');

    const plan = p204.toTodayPlan(proposal, {
      date: '2026-12-31',
      capacityMin: 25,
      subjectName: '数学',
      sliceTitle: PACK.slice.title,
      source: { id: PACK.id, version: PACK.version }
    });
    check('P-204 toTodayPlan 生成 2026-12-31 次日 todayPlan（R2/dueQueue）',
      plan && plan.date === '2026-12-31' && plan.capacityMin === 25 && plan.subjectName === '数学' && plan.sliceTitle === PACK.slice.title && Array.isArray(plan.items) && plan.items.length === 1 && plan.items[0].taskId === 'SX-4-4-relearn' && plan.items[0].reasonCode === 'R2' && plan.items[0].source === 'dueQueue' && plan.items[0].minutes === 5 && Array.isArray(plan.deferred) && plan.deferred.length === 0 && plan.emptyState === undefined && plan.source && plan.source.id === PACK.id && plan.source.version === PACK.version,
      JSON.stringify(plan));
    const planPath = path.join(tmp.work, 'todayPlan-2026-12-31.json');
    fs.writeFileSync(planPath, JSON.stringify(plan, null, 2), 'utf8');

    const validation = validate(plan);
    check('P-201 官方 validate() 校验通过（errors=0, items=1, minutes=5）',
      validation && Array.isArray(validation.errors) && validation.errors.length === 0 && validation.count === 1 && validation.minutes === 5,
      JSON.stringify(validation));
    fs.writeFileSync(path.join(tmp.work, 'p201-validate-result.json'), JSON.stringify(validation, null, 2), 'utf8');

    let nextDaySnapshot = null;
    if (fs.existsSync(SRC.nextDayResult)) {
      const nd = JSON.parse(fs.readFileSync(SRC.nextDayResult, 'utf8'));
      nextDaySnapshot = {
        path: relFromWorkbench(SRC.nextDayResult),
        at: nd.at || '',
        targetNextDay: nd.targetNextDay || '',
        previousDay: nd.previousDay || '',
        ready: nd.ready === true,
        conclusion: nd.conclusion || '',
        writesOnNextDay: nd.writesOnNextDay,
        evidenceHitCountNextDay: nd.storageScan ? nd.storageScan.evidenceHitCountNextDay : undefined,
        note: '归档只读结果快照；本轮未重跑 D 盘扫描，也未写 D 盘。'
      };
    }
    check('归档真实次日检查结果仍为 NOT_READY', nextDaySnapshot && nextDaySnapshot.ready === false && /未就绪/.test(nextDaySnapshot.conclusion), JSON.stringify(nextDaySnapshot));

    result = {
      schema: 'shouzhong/p210-review-chain-rehearsal/report/v1',
      generatedAt,
      simulated: true,
      simulatedFlag: 'simulated:true',
      verdict: 'PASS',
      exitCode: 0,
      boundary: '只在 %TEMP% 隔离副本执行；只写本演练目录；不改正式 P-201/P-203/P-204 状态回执、content、应用、D 盘。',
      rerunCommand: 'node "' + fileURLToPath(import.meta.url) + '"',
      temp: {
        base: tempBase,
        ephemeral: true,
        cleaned: true,
        note: '临时目录在结束后递归清理；报告不保留临时绝对路径。'
      },
      inputs: {
        copies: copiedInputs,
        sampleSummary: {
          path: '回执/P-203/sx44-objective-samples-20plus.json',
          sha256: sha256File(SRC.sx44Samples),
          total: items.length,
          candidateMarked,
          reviewStatusPending: pendingReview,
          activeMarked,
          status: sample.status,
          reviewStatus: sample.reviewStatus,
          sourceNote: '25 道均为候选、待核，active=0，未准入正式题库'
        },
        p208Pack: {
          path: '回执/P-208/stage-pack.example.v0.1.json',
          sha256: sha256File(SRC.p208Pack),
          id: PACK.id,
          version: PACK.version,
          sliceUnitId: PACK.slice && PACK.slice.unitId
        }
      },
      chain: {
        simulated: true,
        fixture: {
          simulated: true,
          nonEvidence: true,
          questionId: item.id,
          questionKind: item.kind,
          wrongResponse,
          correctAnswer,
          eventTs: fixture.eventTs,
          eventId: fixture.eventId,
          sessionId: fixture.sessionId,
          sourceStatus: sample.status,
          sourceReviewStatus: sample.reviewStatus
        },
        step1_objectiveAttempt: {
          simulated: true,
          grade: { outcome: grade.outcome, correct: grade.correct, result: grade.result, ruleVersion: grade.ruleVersion, normalized: grade.normalized },
          derived: { outcome: derived.outcome, valid: derived.valid, derivedClass: derived.derivedClass, reason: derived.reason },
          event: event,
          appendResult,
          storeCounts: { events: store.events.length, objectiveAttempts: store.objectiveAttempts, objectiveCorrectQuestions: store.objectiveCorrectQuestions, selfCount: store.selfCount, pendingQuestionIds: store.pendingQuestionIds, dueQueue: store.dueQueue },
          classification: classInfo
        },
        step2_p204Relearn: {
          simulated: true,
          questionStates: { unitId: qs.unitId, total: qs.total, pending: qs.pending, pendingCount: qs.pendingCount, passedCount: qs.passedCount, itemState: qs.questions[item.id] },
          dueQueue: {
            reasonCode: proposal.dueQueue.reasonCode,
            reasonText: proposal.dueQueue.reasonText,
            pendingQuestionIds: proposal.dueQueue.pendingQuestionIds,
            items: proposal.dueQueue.items.map((it) => ({ taskId: it.taskId, unitId: it.unitId, kind: it.kind, reasonCode: it.reasonCode, reasonLabel: it.reasonLabel, title: it.title, minutes: it.minutes, questionIds: it.questionIds || [], source: it.source, due: it.due }))
          },
          judgement: { state: proposal.judgement.state, reasonCode: proposal.judgement.reasonCode, detail: proposal.judgement.detail, stats: proposal.judgement.stats },
          proposalItems: proposal.items.map((it) => ({ taskId: it.taskId, unitId: it.unitId, kind: it.kind, reasonCode: it.reasonCode, reasonLabel: it.reasonLabel, title: it.title, minutes: it.minutes, questionIds: it.questionIds || [], source: it.source, due: it.due }))
        },
        step3_nextDayTodayPlan: {
          simulated: true,
          plan,
          planPathInTempOnly: 'todayPlan-2026-12-31.json'
        },
        step4_p201Validate: {
          simulated: true,
          validateSource: '回执/P-201/check-today-plan.mjs#validate（复制到 %TEMP% 后加载同一官方函数）',
          validateSourceSha256: sha256File(SRC.p201Check),
          result: validation,
          passed: validation.errors.length === 0
        }
      },
      simulatedVsReal: {
        simulated: [
          'SX-4-4 候选样本 candidate-SX44-001 的模拟错误作答与模拟 objective_attempt',
          'P-204 候选 relearn/dueQueue 对模拟事件的规则输出（R2_RELEARN → todayPlan R2）',
          '2026-12-31 次日 todayPlan 对象仅由模拟 fixture 在临时副本生成'
        ],
        real: [
          '候选样本文件现状：25 道均为 candidate-、reviewStatus=待核、active=0，未准入正式题库',
          '正式 question-map 事实：SX-4-4 无 active 客观题；其余五科 0 active 或全 needs-repair',
          'P-203/P-204 候选仍未合入主线；真实答题 attempt=0；真实次日检查为 NOT_READY',
          '本轮前后真实文件哈希不变；未写正式 P-201/P-203/P-204 状态/回执、content、应用、D 盘'
        ],
        warning: '本轮为隔离演练，不等于正式落盘，不得写成“真实次日已复现”或“六科回炉已通”。'
      },
      sixSubjectRev: {
        stillExternalPending: '6/6',
        statusLabel: '外部待闭',
        cells: sixRevCells,
        realNextDaySnapshot: nextDaySnapshot,
        sharedConclusion: '六科 REV 格仍 6/6 外部待闭：无 active 客观题与真实答错 attempt；P-203/P-204 候选未合主线；真实次日仍 NOT_READY。'
      },
      realStateBeforeAfter: {
        unchanged: true,
        targets: []
      },
      checks
    };

    const tempPathForLog = tempRoot;
    fs.rmSync(tempRoot, { recursive: true, force: true });
    tempCleaned = !fs.existsSync(tempRoot);
    check('临时副本已清理', tempCleaned, tempPathForLog ? '%TEMP% 隔离目录' : '');
    result.temp.cleaned = tempCleaned;

    const after = snapshotReal();
    const targetRows = [];
    let allUnchanged = true;
    for (const [key] of realTargets) {
      const same = JSON.stringify(before[key]) === JSON.stringify(after[key]);
      if (!same) allUnchanged = false;
      targetRows.push({ key, path: before[key].path, kind: before[key].kind, files: before[key].files, bytes: before[key].bytes, before: before[key].aggregate, after: after[key].aggregate, unchanged: same });
    }
    result.realStateBeforeAfter = { unchanged: allUnchanged, targets: targetRows };
    check('真实状态/回执/输入/应用文件前后哈希零变化', allUnchanged, targetRows.filter((r) => !r.unchanged).map((r) => r.key).join(',') || 'all unchanged');

    const reportPath = path.join(HERE, 'report.json');
    const mdPath = path.join(HERE, 'REPORT.md');
    result.checks = checks;
    result.verdict = checks.every((c) => c.ok) ? 'PASS' : 'FAIL';
    result.exitCode = result.verdict === 'PASS' ? 0 : 1;
    fs.writeFileSync(reportPath, JSON.stringify(result, null, 2) + '\n', 'utf8');

    const md = buildReportMd(result);
    fs.writeFileSync(mdPath, md, 'utf8');
    return result;
  } catch (err) {
    runError = err;
    throw err;
  } finally {
    if (fs.existsSync(tempRoot)) {
      try { fs.rmSync(tempRoot, { recursive: true, force: true }); } catch (_e) {}
    }
    if (runError) {
      try {
        const fail = {
          schema: 'shouzhong/p210-review-chain-rehearsal/report/v1',
          generatedAt,
          simulated: true,
          verdict: 'FAIL',
          exitCode: 1,
          error: String(runError && runError.stack ? runError.stack : runError),
          checks,
          realStateUnchanged: JSON.stringify(before) === JSON.stringify(snapshotReal())
        };
        fs.writeFileSync(path.join(HERE, 'report.json'), JSON.stringify(fail, null, 2) + '\n', 'utf8');
        fs.writeFileSync(path.join(HERE, 'REPORT.md'), '# P-210 回炉链路隔离演练报告（FAIL）\n\n- simulated:true\n- 结论：FAIL\n- 错误：' + String(runError.message || runError) + '\n', 'utf8');
      } catch (_e2) {}
    }
  }
}

function buildReportMd(r) {
  const c = r.chain;
  const rows = r.realStateBeforeAfter.targets.map((t) => `| ${t.key} | \`${t.path}\` | ${t.files} | ${t.bytes} | \`${shortHash(t.before)}\` | \`${shortHash(t.after)}\` | ${t.unchanged ? '未变' : '**变化**'} |`).join('\n');
  const revRows = r.sixSubjectRev.cells.map((x) => `| ${x.projectId} | ${x.sectionId} ${x.subject} | ${x.status} | ${x.reasons.join(' ')} |`).join('\n');
  const inputRows = r.inputs.copies.map((x) => `| \`${x.path}\` | ${x.bytes} | \`${x.sha256}\` | ${x.tempShaMatch ? '一致' : '不一致'} |`).join('\n');
  const planJson = JSON.stringify(c.step3_nextDayTodayPlan.plan, null, 2);
  const dq = c.step2_p204Relearn.dueQueue;
  const prop = c.step2_p204Relearn.proposalItems;
  const nd = r.sixSubjectRev.realNextDaySnapshot;
  return `# P-210 回炉链路隔离演练报告（SX-4-4 模拟 fixture，非真实证据）

- **性质**：P-200 只读/隔离演练；\`simulated:true\`；**不是真实答题证据，不是正式落盘**。
- **生成时间**：${r.generatedAt}
- **结论**：**${r.verdict}**（exit ${r.exitCode}；检查 ${r.checks.length}/${r.checks.length} 通过）
- **唯一写入目录**：\`回执/P-200/subagents/复核-P210六科首棒-20261230/p210-review-chain-rehearsal/\`
- **边界**：只在 \`%TEMP%\` 隔离副本执行并清理；不改正式 P-201/P-203/P-204 状态回执，不改 \`content/\`、\`应用/\`、D 盘；不改正式 P-210 状态/回执。

## 1. 输入（只读；复制到临时副本后加载）

| 输入 | 字节 | SHA-256 | 临时副本核对 |
| --- | ---: | --- | --- |
${inputRows}

- **SX-4-4 候选样本**：\`回执/P-203/sx44-objective-samples-20plus.json\`，25 道，全部 \`candidate-\` 前缀、\`reviewStatus=待核\`、\`status=candidate-pending-review\`、\`activeMarked=0\`；**25 道未准入 active**，本轮不把它们写成已准入。
- **P-208 阶段包示例**：\`${r.inputs.p208Pack.path}\`，\`id=${r.inputs.p208Pack.id}\`，\`version=${r.inputs.p208Pack.version}\`，slice=\`${r.inputs.p208Pack.sliceUnitId}\`。
- **P-201 官方校验函数**：从 \`回执/P-201/check-today-plan.mjs\` 复制到临时副本后加载其 \`validate()\`（源 SHA-256 \`${c.step4_p201Validate.validateSourceSha256}\`），未改官方脚本。

## 2. 演练链路（全部为 simulated:true）

### 2.1 显式 simulated:true 的 SX-4-4 候选 fixture

- \`simulated:true\`，\`nonEvidence:true\`。
- 取材：\`candidate-SX44-001\`（P-203 25 道候选之一；\`kind=${c.fixture.questionKind}\`，\`status=${c.fixture.sourceStatus}\`，\`reviewStatus=${c.fixture.sourceReviewStatus}\`）。
- 模拟错误作答：\`${c.fixture.wrongResponse}\`（正确项 \`${c.fixture.correctAnswer}\`）；模拟事件时间 \`${c.fixture.eventTs}\`；eventId=\`${c.fixture.eventId}\`。
- 明确：这是临时副本里的模拟 fixture，**不是真实 attempt，不写入任何正式存储**。

### 2.2 Step 1：错误客观 attempt（P-203 候选实现）

- \`gradeObjectiveAttempt\`：\`outcome=${c.step1_objectiveAttempt.grade.outcome}\`，\`correct=${c.step1_objectiveAttempt.grade.correct}\`，\`result=${c.step1_objectiveAttempt.grade.result}\`，\`ruleVersion=${c.step1_objectiveAttempt.grade.ruleVersion}\`，\`normalized=${c.step1_objectiveAttempt.grade.normalized}\`。
- \`deriveEvidenceEvent\`：\`outcome=${c.step1_objectiveAttempt.derived.outcome}\`，\`derivedClass=${c.step1_objectiveAttempt.derived.derivedClass}\`，\`valid=${c.step1_objectiveAttempt.derived.valid}\`。
- 生成事件：\`id=${c.step1_objectiveAttempt.event.id}\`，\`refs.questionId=${c.step1_objectiveAttempt.event.refs.questionId}\`，\`refs.evidenceMode=${c.step1_objectiveAttempt.event.refs.evidenceMode}\`，\`value.self=${c.step1_objectiveAttempt.event.value.self}\`，\`value.correct=${c.step1_objectiveAttempt.event.value.correct}\`，\`value.result=${c.step1_objectiveAttempt.event.value.result}\`，\`value.gradedBy=${c.step1_objectiveAttempt.event.value.gradedBy}\`。
- \`appendQuizAttempt\`：\`ok=${c.step1_objectiveAttempt.appendResult.ok}\`，\`derivedClass=${c.step1_objectiveAttempt.appendResult.derivedClass}\`；内存 store 计数：events=${c.step1_objectiveAttempt.storeCounts.events}、objectiveAttempts=${c.step1_objectiveAttempt.storeCounts.objectiveAttempts}、objectiveCorrectQuestions=${c.step1_objectiveAttempt.storeCounts.objectiveCorrectQuestions}、selfCount=${c.step1_objectiveAttempt.storeCounts.selfCount}；pendingQuestionIds/dueQueue 未被 append 改写。
- 读侧分类：\`${JSON.stringify(c.step1_objectiveAttempt.classification)}\`。

### 2.3 Step 2：P-204 候选 relearn / dueQueue 规则

- \`questionStates(events, 'SX-4-4')\`：total=${c.step2_p204Relearn.questionStates.total}，pendingCount=${c.step2_p204Relearn.questionStates.pendingCount}，pending=${JSON.stringify(c.step2_p204Relearn.questionStates.pending)}，题目状态=\`${c.step2_p204Relearn.questionStates.itemState.state}\`。
- 初判 judgement：\`state=${c.step2_p204Relearn.judgement.state}\`，\`reasonCode=${c.step2_p204Relearn.judgement.reasonCode}\`，\`detail=${c.step2_p204Relearn.judgement.detail}\`。
- dueQueue：\`reasonCode=${dq.reasonCode}\`，\`reasonText=${dq.reasonText}\`，\`pendingQuestionIds=${JSON.stringify(dq.pendingQuestionIds)}\`。
- dueQueue items：${dq.items.map((it) => `\`${it.taskId}\` / \`${it.reasonCode}\` / ${it.minutes}min / questionIds=${JSON.stringify(it.questionIds)}`).join('；')}。
- proposal items：${prop.map((it) => `\`${it.taskId}\` / \`${it.reasonCode}\` / \`${it.reasonLabel}\` / ${it.minutes}min / source=${it.source}`).join('；')}。

### 2.4 Step 3：2026-12-31 次日 todayPlan（P-204 toTodayPlan）

\`\`\`json
${planJson}
\`\`\`

- 说明：R2_RELEARN 按候选实际映射口径转为 todayPlan 的 \`reasonCode=R2\`、\`source=dueQueue\`；taskId 保持 \`SX-4-4-relearn\`；\`deferred=[]\`，无 \`emptyState\`。**此计划是模拟生成物，不是 2026-12-31 真实次日计划。**

### 2.5 Step 4：P-201 官方 validate() 校验

- 来源：\`回执/P-201/check-today-plan.mjs#validate\`（复制到临时副本后加载同一函数）。
- 结果：\`errors=${JSON.stringify(c.step4_p201Validate.result.errors)}\`，\`count=${c.step4_p201Validate.result.count}\`，\`minutes=${c.step4_p201Validate.result.minutes}\`，**PASS**。
- 校验口径：v0.4 严格（空窗日 emptyState；全顺延日全 CAPACITY；非空窗日不得带 emptyState；items 不超 capacityMin；R1—R5/source 枚举合法）。

## 3. 哪些是模拟，哪些是真实结论

| 类型 | 内容 |
| --- | --- |
| **模拟（simulated:true）** | 候选样本 \`candidate-SX44-001\` 的模拟错误作答与模拟 objective_attempt；P-204 候选 relearn/dueQueue 对该模拟事件的规则输出；2026-12-31 次日 todayPlan 对象。 |
| **真实结论（只读事实）** | SX-4-4 25 道客观题仅候选（待核、active=0）；正式 question-map 中 SX-4-4 无 active 客观题（active 29 全主观、needs-repair 9）；其余五科 0 active 或全 needs-repair；无真实答题 attempt；P-203/P-204 候选未合主线；真实次日检查仍 NOT_READY；真实文件前后哈希未变。 |
| **不得写成** | 不得写成“真实次日已复现”“六科回炉已通”“25 道已准入 active”“正式 todayPlan 已落盘”。 |

## 4. 六科 REV 格仍外部待闭（6/6）

| 项目 | 节 | 状态 | 真实原因（逐科） |
| --- | --- | --- | --- |
${revRows}

- **共同结论**：六科 REV 格仍 **6/6 外部待闭**；核心原因：无 active 客观题与真实答错 attempt；P-203 objective-attempt / P-204 relearn-path 候选未合入主线；真实次日仍 NOT_READY。
- **真实次日快照**（只读归档，未重跑 D 盘）：${nd ? `\`${nd.path}\`（at=${nd.at}，targetNextDay=${nd.targetNextDay}，ready=${nd.ready}，writesOnNextDay=${nd.writesOnNextDay}）→ ${nd.conclusion}。` : '未找到归档快照；按既有正式口径仍为 NOT_READY。'}

## 5. 真实文件前后哈希零变化

| 目标 | 路径 | 文件数 | 字节 | 前 | 后 | 状态 |
| --- | --- | ---: | ---: | --- | --- | --- |
${rows}

- 汇总：**${r.realStateBeforeAfter.unchanged ? '全部未变（真实状态/回执/候选/输入/应用文件前后哈希一致）' : '存在变化（见上表）'}**。
- 临时目录：\`%TEMP%\` 隔离副本已清理（\`cleaned=${r.temp.cleaned}\`）。

## 6. 复跑命令与验收

\`\`\`powershell
node "${r.rerunCommand.replace(/^node "/, '').replace(/"$/, '')}"
\`\`\`

- 期望：**exit 0**，stdout 含 \`PASS\`；\`report.json\` 与 \`REPORT.md\` 含 \`${r.simulatedFlag}\` 和六科 REV 6/6 外部待闭结论；真实文件哈希不变。
- 本脚本只写本演练目录的 \`report.json\`、\`REPORT.md\`；不写正式 P-201/P-203/P-204 状态/回执、content、应用、D 盘。
`;
}

try {
  const result = await main();
  console.log('P-210 回炉链路隔离演练（SX-4-4 simulated fixture）');
  console.log('simulated:true');
  console.log('PASS 6/6 REV 外部待闭（模拟链路演练通过，不等于真实次日复现）');
  console.log('fixture=' + JSON.stringify({ questionId: result.chain.fixture.questionId, wrongResponse: result.chain.fixture.wrongResponse, simulated: true }));
  console.log('attempt=' + JSON.stringify({ outcome: result.chain.step1_objectiveAttempt.derived.outcome, derivedClass: result.chain.step1_objectiveAttempt.derived.derivedClass, correct: result.chain.step1_objectiveAttempt.event.value.correct, result: result.chain.step1_objectiveAttempt.event.value.result }));
  console.log('dueQueue=' + JSON.stringify({ reasonCode: result.chain.step2_p204Relearn.dueQueue.reasonCode, pendingQuestionIds: result.chain.step2_p204Relearn.dueQueue.pendingQuestionIds, itemReasonCodes: result.chain.step2_p204Relearn.dueQueue.items.map((x) => x.reasonCode) }));
  console.log('todayPlan=' + JSON.stringify({ date: result.chain.step3_nextDayTodayPlan.plan.date, items: result.chain.step3_nextDayTodayPlan.plan.items.map((x) => ({ taskId: x.taskId, reasonCode: x.reasonCode, source: x.source, minutes: x.minutes })), deferred: result.chain.step3_nextDayTodayPlan.plan.deferred.length }));
  console.log('p201Validate=' + JSON.stringify(result.chain.step4_p201Validate.result));
  console.log('sixREV=' + result.sixSubjectRev.stillExternalPending + ' 外部待闭; realNextDay=' + (result.sixSubjectRev.realNextDaySnapshot ? (result.sixSubjectRev.realNextDaySnapshot.ready ? 'READY' : 'NOT_READY') : 'unknown'));
  console.log('realStateUnchanged=' + result.realStateBeforeAfter.unchanged + '; tempCleaned=' + result.temp.cleaned);
  console.log('checks=' + result.checks.filter((c) => c.ok).length + '/' + result.checks.length);
  console.log('exit=0');
} catch (err) {
  console.error('FAIL: ' + (err && err.message ? err.message : err));
  process.exit(1);
}
