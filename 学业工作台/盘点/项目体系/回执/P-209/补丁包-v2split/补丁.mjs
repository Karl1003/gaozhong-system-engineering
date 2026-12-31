import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const PATCH_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(PATCH_DIR, '../../../../../..');
export const WORKSPACE = path.join(REPO_ROOT, '学业工作台');
export const BASELINE = path.resolve(PATCH_DIR, '../prototype/v2-split');
export const SANDBOX = path.join(PATCH_DIR, '沙箱');
export const MODULES_DIR = path.join(PATCH_DIR, '源码/应试');

export const MODULES = ['数据.mjs', '判分.mjs', '存储.mjs', '界面.mjs'];

export const BASELINE_SNAPSHOT = {
  '源码/数据/读取.mjs': 'c7ae94613d9081b680d1051cb0cf6e0473836ea970a6eaf6eb5f4eb0a3f9ce22',
  '源码/编排.mjs': 'da2c791ba09ee238ba10d2bf974c82be794ae0a288997cc694e2edb49c6f0b1d',
  '源码/模板/作战台.mjs': '72ef968718bb7976d0d290aefc747b144f1b849be677a8f3f5e28d442daec238',
  '源码/浏览器/组合.mjs': '97b8f243cc9e84f36442a3f309526e3837ca45357d9c646b964acf505e0c4e31'
};

export function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function assertReplace(text, oldText, newText, label) {
  const first = text.indexOf(oldText);
  if (first < 0) throw new Error('补丁锚点缺失：' + label);
  if (text.indexOf(oldText, first + oldText.length) >= 0) throw new Error('补丁锚点不唯一：' + label);
  return text.replace(oldText, newText);
}

export function verifyBaselineUntouched() {
  const result = {};
  for (const rel of Object.keys(BASELINE_SNAPSHOT)) {
    const file = path.join(BASELINE, rel);
    const actual = sha256File(file);
    result[rel] = { expected: BASELINE_SNAPSHOT[rel], actual, ok: actual === BASELINE_SNAPSHOT[rel] };
  }
  return result;
}

function copyTree(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === 'index.html') continue;
    const from = path.join(src, entry.name);
    const to = path.join(dst, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

export function copySandbox() {
  fs.rmSync(SANDBOX, { recursive: true, force: true });
  copyTree(BASELINE, SANDBOX);
}

export function applyPatch(sandbox = SANDBOX) {
  const applied = {};
  const target = path.join(sandbox, '源码/应试');
  fs.mkdirSync(target, { recursive: true });
  for (const name of MODULES) {
    const src = path.join(MODULES_DIR, name);
    const dst = path.join(target, name);
    fs.copyFileSync(src, dst);
    applied['源码/应试/' + name] = sha256File(dst);
  }
  const vendorTarget = path.join(sandbox, 'vendor');
  fs.mkdirSync(vendorTarget, { recursive: true });
  for (const name of ['temml.cjs', 'temml-LICENSE.txt']) {
    const src = path.join(PATCH_DIR, 'vendor', name);
    const dst = path.join(vendorTarget, name);
    fs.copyFileSync(src, dst);
    applied['vendor/' + name] = sha256File(dst);
  }

  const planFile = path.join(sandbox, '源码/编排.mjs');
  let plan = fs.readFileSync(planFile, 'utf8');
  const planOld = [
    '  const js = renderClientScript(LEVEL_QUIZ);',
    '  const context = { paths, ...data, ...plan, ...nineFaces, ...methods, coverageStats, qualityStats, essenceStats, lectureStats, qualityReview, qualityReviewHtml, coverageHtml, cssPage, js, LEVEL_QUIZ };',
    '  const html = renderDocument(context);'
  ].join('\n');
  const planNew = [
    '  const jsBase = renderClientScript(LEVEL_QUIZ);',
    '  const examPatch = await loadExamPatch(paths.workspace);',
    '  const js = jsBase + (examPatch.clientHtml || \'\');',
    '  const context = { paths, ...data, ...plan, ...nineFaces, ...methods, coverageStats, qualityStats, essenceStats, lectureStats, qualityReview, qualityReviewHtml, coverageHtml, cssPage, js, LEVEL_QUIZ, examPatch, examCardHtml: examPatch.cardHtml || \'\' };',
    '  const html = renderDocument(context);'
  ].join('\n');
  plan = assertReplace(plan, planOld, planNew, '编排主流程');
  const helper = `

async function loadExamPatch(workspace) {
  const mods = await Promise.all([
    import('./应试/数据.mjs').catch(() => null),
    import('./应试/判分.mjs').catch(() => null),
    import('./应试/存储.mjs').catch(() => null),
    import('./应试/界面.mjs').catch(() => null)
  ]);
  const mData = mods[0], mGrade = mods[1], mStore = mods[2], mIf = mods[3];
  const source = '盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';
  const flags = { data: !!mData, grade: !!mGrade, storage: !!mStore, interface: !!mIf };
  const makeReport = (ok, reason, pack) => ({
    enabled: !!mIf, ok: ok, reason: reason || '', modules: flags, source: source,
    questionCount: pack && pack.ok ? pack.questionCount : 0,
    objectiveCount: pack && pack.ok ? pack.objectiveCount : 0,
    subjectiveCount: pack && pack.ok ? pack.subjectiveCount : 0,
    objectiveScore: pack && pack.ok ? pack.objectiveScore : 0,
    subjectiveScore: pack && pack.ok ? pack.subjectiveScore : 0,
    totalScore: pack && pack.ok ? pack.totalScore : 0,
    methodCardCount: pack && pack.ok ? pack.methodCardCount : 0,
    sourceHashes: pack && pack.ok ? pack.sourceHashes : {}
  });
  if (!mIf) return { enabled: false, ok: false, reason: 'M4 界面模块未接入', cardHtml: '', clientHtml: '', report: makeReport(false, 'M4 界面模块未接入', null) };
  let pack;
  if (!mData) pack = { ok: false, reason: 'M1 数据模块未接入' };
  else { try { pack = mData.loadExamPack(workspace); } catch (err) { pack = { ok: false, reason: 'M1 读数据异常：' + err.message }; } }
  if (!pack.ok) {
    const reason = pack.reason || 'M1 数据闸门未过';
    return { enabled: true, ok: false, reason: reason, cardHtml: mIf.renderExamCard({ pack: { ok: false, reason: reason } }), clientHtml: '', report: makeReport(false, reason, null) };
  }
  if (!mGrade || !mStore) {
    const miss = (!mGrade ? 'M2 判分' : '') + (mGrade ? '' : (!mStore ? '、' : '')) + (!mStore ? 'M3 存储' : '') + ' 模块未接入';
    return { enabled: true, ok: false, reason: miss, cardHtml: mIf.renderExamCard({ pack: { ok: false, reason: miss } }), clientHtml: '', report: makeReport(false, miss, null) };
  }
  try {
    const clientHtml = mIf.renderExamClient({ pack: pack, grade: mGrade, storage: mStore });
    const report = makeReport(true, '', pack);
    return { enabled: true, ok: true, reason: '', cardHtml: mIf.renderExamCard({ pack: pack }), clientHtml: clientHtml, report: report };
  } catch (err) {
    const reason = 'M4 渲染异常：' + err.message;
    return { enabled: true, ok: false, reason: reason, cardHtml: mIf.renderExamCard({ pack: { ok: false, reason: reason } }), clientHtml: '', report: makeReport(false, reason, pack) };
  }
}
`;
  plan += helper;
  fs.writeFileSync(planFile, plan, 'utf8');
  applied['源码/编排.mjs'] = sha256File(planFile);

  const benchFile = path.join(sandbox, '源码/模板/作战台.mjs');
  let bench = fs.readFileSync(benchFile, 'utf8');
  bench = assertReplace(
    bench,
    'export function renderWorkbench({ coverageHtml, essenceStats, meta, methodChips, levelChips, methodRows, qualityReviewHtml, six, qualityStats, talkOptions }) {',
    'export function renderWorkbench({ coverageHtml, essenceStats, meta, methodChips, levelChips, methodRows, qualityReviewHtml, six, qualityStats, talkOptions, examCardHtml = \'\' }) {',
    '作战台参数解构'
  );
  bench = assertReplace(
    bench,
    [
      '          </div>',
      '        </div>',
      '        <div class="p2-ov-flow" id="p2-ov-flow">'
    ].join('\n'),
    [
      '          </div>',
      '          <div id="p2-ov-exam-slot">${examCardHtml}</div>',
      '        </div>',
      '        <div class="p2-ov-flow" id="p2-ov-flow">'
    ].join('\n'),
    '总览网格注入'
  );
  bench = assertReplace(
    bench,
    '      <details class="p2-selfcheck" id="p2-selfcheck" open>',
    [
      '      <div id="p2-today-exam-slot">${examCardHtml}</div>',
      '      <details class="p2-selfcheck" id="p2-selfcheck" open>'
    ].join('\n'),
    '今日区注入'
  );
  fs.writeFileSync(benchFile, bench, 'utf8');
  applied['源码/模板/作战台.mjs'] = sha256File(benchFile);

  const reportFile = path.join(sandbox, '源码/报告/报告.mjs');
  let reportSrc = fs.readFileSync(reportFile, 'utf8');
  reportSrc = assertReplace(
    reportSrc,
    [
      '  sourceHashes',
      '  };',
      '}'
    ].join('\n'),
    [
      '  sourceHashes,',
      '  examPatch: context.examPatch && context.examPatch.report ? context.examPatch.report : { enabled: false, ok: false, reason: \'not-run\', modules: { data: false, grade: false, storage: false, interface: false }, source: \'\', questionCount: 0, objectiveCount: 0, subjectiveCount: 0, objectiveScore: 0, subjectiveScore: 0, totalScore: 0, sourceHashes: {} }',
      '  };',
      '}'
    ].join('\n'),
    '报告 examPatch 字段'
  );
  fs.writeFileSync(reportFile, reportSrc, 'utf8');
  applied['源码/报告/报告.mjs'] = sha256File(reportFile);

  const checkFile = path.join(sandbox, '源码/报告/内部检查.mjs');
  let checkSrc = fs.readFileSync(checkFile, 'utf8');
  checkSrc = assertReplace(
    checkSrc,
    'const checks = {',
    'const allowDegraded = process.env.P209_PATCH_ALLOW_DEGRADED === \'1\';\nconst checks = {',
    '内部检查 allowDegraded'
  );
  const addedChecks = [
    '  examPatchCardTwice: allowDegraded || ((html.match(/class="p2-ovcard p2-exam-card"/g) || []).length === 2 && html.includes(\'id="p2-ov-exam-slot"\') && html.includes(\'id="p2-today-exam-slot"\')),',
    '  examPatchData19: allowDegraded || ((html.match(/"scoringMode":"single-exact"/g) || []).length === 8 && (html.match(/"scoringMode":"multi-partial-v1"/g) || []).length === 3 && (html.match(/"scoringMode":"fill-normalized"/g) || []).length === 3 && (html.match(/"scoringMode":"self-eval"/g) || []).length === 5),',
    '  examPatchRoot: allowDegraded || (context.examPatch && context.examPatch.ok === true && html.includes("el.id = \'p2-exam-root\'") && html.includes(\'window.__p209ExamPatch = {\')),',
    '  examPatchReport: allowDegraded || (!!(context.examPatch && context.examPatch.ok === true && context.examPatch.report && context.examPatch.report.questionCount === 19 && context.examPatch.report.objectiveScore === 73 && context.examPatch.report.subjectiveScore === 77 && context.examPatch.report.totalScore === 150 && context.examPatch.report.sourceHashes && context.examPatch.report.sourceHashes.questionsSha256 && context.examPatch.report.sourceHashes.sourceHtmlSha256)),',
    '  examPatchRuntime: allowDegraded || (html.includes("state.review.status === \'passed\'") && html.includes(\'PACK.reviewNextDueAfterPass\') && html.includes(\'gradeAll(PACK, state.answers)\') && html.includes(\'createExamStore(window.localStorage, EXAM_STORAGE_KEY)\')),',
    '  noExternal:'
  ].join('\n');
  checkSrc = assertReplace(checkSrc, '  noExternal:', addedChecks, '内部检查增补');
  fs.writeFileSync(checkFile, checkSrc, 'utf8');
  applied['源码/报告/内部检查.mjs'] = sha256File(checkFile);

  return applied;
}
