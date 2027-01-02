#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(HERE, '../../../..');
const REPO = path.resolve(PROJECT, '../../..');
const DATA = path.join(HERE, 'data');
const REPORT = path.join(HERE, 'reports', 'verify-report.json');
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const checks = [];
const check = (name, cond, detail = '') => {
  checks.push({ name, pass: !!cond, detail: String(detail).slice(0, 500) });
  if (!cond) console.error('FAIL', name, detail);
};
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let buildReport, interop, learning, alignment, ownership;
try {
  buildReport = readJson(path.join(HERE, 'reports', 'build-report.json'));
  interop = readJson(path.join(DATA, '数据互通索引.json'));
  learning = readJson(path.join(DATA, '学习吸收层.json'));
  alignment = readJson(path.join(DATA, '考标对齐审计.json'));
  ownership = readJson(path.join(DATA, '职责边界-v1.json'));
  check('00 四份数据与构建报告可解析', true);
} catch (e) {
  check('00 四份数据与构建报告可解析', false, e.message);
  fs.writeFileSync(REPORT, JSON.stringify({ schema: 'p209/interop-verify/v1', passed: 0, failed: checks.length, checks }, null, 2) + '\n');
  process.exit(1);
}

const outFiles = {
  ownership: path.join(DATA, '职责边界-v1.json'),
  interop: path.join(DATA, '数据互通索引.json'),
  learning: path.join(DATA, '学习吸收层.json'),
  alignment: path.join(DATA, '考标对齐审计.json'),
};
for (const [key, p] of Object.entries(outFiles)) {
  const r = buildReport.outputs[key];
  check(`01 输出哈希一致:${key}`, r && r.sha256 === sha256(p) && r.bytes === fs.statSync(p).size, `${sha256(p)}`);
}

let ledgerBad = [];
for (const s of buildReport.sourceLedger || []) {
  const abs = path.join(REPO, s.path);
  if (!fs.existsSync(abs)) {
    if (s.exists) ledgerBad.push(`${s.path}:missing`);
    continue;
  }
  const sha = sha256(abs);
  if (s.exists && sha !== s.sha256) ledgerBad.push(`${s.path}:sha`);
}
check('02 源文件台账全部存在且哈希一致', ledgerBad.length === 0, ledgerBad.slice(0, 5).join('; ') || `count=${buildReport.sourceLedger.length}`);

const s = interop.summary;
check('03 题目=164', s.questions === 164 && interop.questions.length === 164);
check('04 判断卡=1059（题型30/考点825/复合40/真题164）', s.judgmentCards === 1059 && s.typeCards === 30 && s.knowledgeCards === 825 && s.compositeCards === 40 && s.questionJudgmentCards === 164, JSON.stringify(s));
check('05 模型卡=164，总卡=1223', s.modelCards === 164 && s.totalCardsWithModels === 1223);
check('06 模型族=86', s.modelFamilies === 86 && interop.modelFamilies.length === 86);
check('07 方法卡=164，六科全覆盖（物理15张补齐草案已入）', s.methodCards === 164 && s.methodCardsMissing === 0 && interop.methodCards.length === 164 && interop.questions.every((q) => q.source.methodCardId && !q.source.methodCardMissing));
check('08 P206=825 全量互链', s.p206Records === 825 && s.p206LinkedKnowledgeCards === 825 && interop.knowledgeCards.length === 825 && interop.knowledgeCards.every((k) => k.p206 && k.p206.recordId && k.p206.cardId === k.knowledgeCardId));
check('09 题→考点未伪造直链', s.directQuestionKnowledgeLinks === 0 && s.pendingP401 === true && interop.questions.every((q) => q.links.p401QuestionRelation.status === 'pending-official'));
check('10 客观/主观口径 113/51', s.objectiveQuestions === 113 && s.subjectiveQuestions === 51);
check('11 审阅状态统计：draft328/待核824/合并重定向1/未标70', eq(s.reviewStatusCounts, { unknown: 70, 待核: 824, 'merged-redirect-v34-待教师审定': 1, draft: 328 }), JSON.stringify(s.reviewStatusCounts));

const expectedSubjectCounts = { SX: 19, WL: 15, HX: 19, SW: 22, YY: 67, YW: 22 };
for (const [code, n] of Object.entries(expectedSubjectCounts)) {
  const b = interop.bySubject[code];
  check(`12 分科计数 ${code}=${n}`, b && b.questionCount === n && interop.questions.filter((q) => q.subjectCode === code).length === n);
}
check('13 六科方法卡均挂链（物理无缺口）', Object.values(interop.bySubject).every((b) => b.methodCardMissing === 0) && interop.bySubject.WL.methodCardCount === 15);

const qids = new Set(interop.questions.map((q) => q.questionId));
const typeIds = new Set(interop.typeCards.map((t) => t.id));
const compIds = new Set(interop.compositeCards.map((c) => c.id));
const modelIds = new Set(interop.modelCards.map((m) => m.id));
const methodIds = new Set(interop.methodCards.map((m) => m.id));
const familyIds = new Set(interop.modelFamilies.map((f) => f.familyId));
let linkBad = [];
const compById = new Map(interop.compositeCards.map((c) => [c.id, c]));
for (const q of interop.questions) {
  if (!q.source.modelCardId || !modelIds.has(q.source.modelCardId)) linkBad.push(`${q.questionId}:model`);
  if (!q.source.modelFamilyId || !familyIds.has(q.source.modelFamilyId)) linkBad.push(`${q.questionId}:family`);
  if (!typeIds.has(q.source.typeCardId)) linkBad.push(`${q.questionId}:type`);
  for (const cid of q.source.compositeIds) {
    if (!compIds.has(cid)) linkBad.push(`${q.questionId}:comp`);
    const c = compById.get(cid);
    if (!c || !c.questionIds.includes(q.questionId)) linkBad.push(`${q.questionId}:comp-rev`);
  }
  if (q.source.methodCardId && !methodIds.has(q.source.methodCardId)) linkBad.push(`${q.questionId}:method`);
  if (!q.source.methodCardId) linkBad.push(`${q.questionId}:method-missing`);
}
check('14 题目→模型/模型族/题型/复合/方法链接完整', linkBad.length === 0, linkBad.slice(0, 8).join('; '));
check('15 164 题均覆盖且唯一', qids.size === 164 && interop.questions.length === 164);
check('16 题型/复合/模型/方法/模型族 ID 唯一', typeIds.size === 30 && compIds.size === 40 && modelIds.size === 164 && methodIds.size === 164 && familyIds.size === 86);
check('17 索引字典与数组自洽', Object.keys(interop.indexes.byQuestionId).length === 164 && Object.keys(interop.indexes.byKnowledgeCardId).length === 825 && Object.keys(interop.indexes.byP206RecordId).length === 825);
let revBad = [];
for (const m of interop.modelCards) for (const qid of m.questionIds) if (!qids.has(qid)) revBad.push(`${m.id}->${qid}`);
for (const m of interop.methodCards) if (!qids.has(m.questionId)) revBad.push(`${m.id}->${m.questionId}`);
for (const t of interop.typeCards) for (const qid of t.questionIds) if (!qids.has(qid)) revBad.push(`${t.id}->${qid}`);
for (const c of interop.compositeCards) for (const qid of c.questionIds) if (!qids.has(qid)) revBad.push(`${c.id}->${qid}`);
check('18 模型/方法/题型/复合反向题号全部有效', revBad.length === 0, revBad.slice(0, 8).join('; '));

const p206Dir = path.join(REPO, '学业工作台', 'content', 'knowledge', 'exam-structured');
let p206Actual = 0;
for (const f of fs.readdirSync(p206Dir).filter((x) => x.endsWith('.json') && !['meta.json', 'schema.v0.2.json'].includes(x))) {
  p206Actual += (readJson(path.join(p206Dir, f)).records || []).length;
}
const p206Meta = readJson(path.join(p206Dir, 'meta.json'));
check('19 P206 实际源记录 825 且与 meta 一致', p206Actual === 825 && p206Meta.totalRecords === 825);

check('20 题目学习卡=164', learning.questionLearningCards.length === 164 && new Set(learning.questionLearningCards.map((c) => c.questionId)).size === 164);
let learnBad = [];
const setIds = new Set(learning.interleavedSets.map((x) => x.setId));
for (const c of learning.questionLearningCards) {
  if (!qids.has(c.questionId)) learnBad.push(`${c.questionId}:unknown`);
  if (c.retrievalPrompts.length !== 4) learnBad.push(`${c.questionId}:prompts`);
  if (c.retrievalPrompts.some((p) => !p.prompt || !p.answer || !String(p.answer).trim())) learnBad.push(`${c.questionId}:emptyPrompt`);
  if (c.fadeProtocol.length !== 3) learnBad.push(`${c.questionId}:fade`);
  if (!c.errorClinic.length || c.errorClinic.some((e) => !e.symptom || !e.correction)) learnBad.push(`${c.questionId}:clinic`);
  if (!eq(c.spacing.stepsDays, [1, 3, 7, 14, 30])) learnBad.push(`${c.questionId}:spacing`);
  if (c.interleaving.setIds.length !== 1 || !setIds.has(c.interleaving.setIds[0])) learnBad.push(`${c.questionId}:set`);
  if (c.calibration.beforeScale.length !== 4 || !c.calibration.masteryNote.includes('掌握')) learnBad.push(`${c.questionId}:calibration`);
  if (!c.fiveStepScaffold || !c.fiveStepScaffold.execute || !c.fiveStepScaffold.check) learnBad.push(`${c.questionId}:scaffold`);
}
check('21 164 张学习卡字段完整（回忆4/渐隐3/错因/间隔/交错/校准）', learnBad.length === 0, learnBad.slice(0, 8).join('; '));
check('22 主动回忆单元=1223（题型30/考点825/复合40/真题164/模型164）', learning.judgmentRecallUnits.length === 1223 && eq(learning.judgmentRecallUnits.reduce((a, u) => { a[u.layer] = (a[u.layer] || 0) + 1; return a; }, {}), { type: 30, knowledge: 825, composite: 40, question: 164, model: 164 }));
check('23 每个回忆单元 4 条提示，答案非空', learning.judgmentRecallUnits.every((u) => u.prompts.length === 4 && u.prompts.every((p) => p.prompt && p.answer && String(p.answer).trim())));
check('24 考点卡 check 语义标注为 pitfall-check', learning.judgmentRecallUnits.filter((u) => u.layer === 'knowledge').every((u) => u.prompts.find((p) => p.kind === 'pitfall-check')?.checkSemantics === 'pitfall-check'));
check('25 交错组=35，覆盖164题且组内不连续同族', learning.interleavedSets.length === 35 && new Set(learning.interleavedSets.flatMap((x) => x.questionIds)).size === 164 && learning.interleavedSets.every((set) => set.questionIds.length <= 5 && set.familyIds.every((f, i) => i === 0 || f !== set.familyIds[i - 1])));
check('26 学习层不写掌握：自评非掌握声明存在', learning.design.masteryPolicy.selfReportIsNotMastery === true && learning.design.spacingProtocol.notMastery === true);

const a = alignment;
check('27 考标审计状态与范围', a.schema === 'p209/assessment-alignment/v1' && a.status === 'audit-draft-proxy' && a.summary.questions === 164 && a.summary.cardsTotal === 1223 && a.summary.cardsNonReviewed === 1223 && a.summary.officialItemLevelCoding === false);
check('28 六科官方核心素养齐全', Object.keys(a.bySubject).length === 6 && a.bySubject.WL.competencies.map((x) => x.competency).join(',') === '物理观念,科学思维,科学探究,科学态度与责任' && a.bySubject.SX.competencies.length === 6 && a.bySubject.HX.competencies.length === 5);
let alignBad = [];
for (const [code, v] of Object.entries(a.bySubject)) {
  if (v.competencies.some((c) => !(c.hitQuestions >= 0 && c.hitQuestions <= v.questionCount) || c.hitRatio !== Math.round((c.hitQuestions / v.questionCount) * 1000) / 1000)) alignBad.push(`${code}:competency`);
  if (v.fourWingsProxy.基础性.proxyCount + v.fourWingsProxy.综合性.proxyCount !== v.questionCount) alignBad.push(`${code}:composite-sum`);
  if (Object.values(v.fourWingsProxy).some((w) => w.ratio < 0 || w.ratio > 1)) alignBad.push(`${code}:ratio`);
}
check('29 六科素养/四翼代理计数自洽', alignBad.length === 0, alignBad.join('; '));
check('30 官方框架来源与边界声明', a.officialFramework.noticeUrl.startsWith('http') && a.itemLevelOfficialCoding.status === 'not-started' && a.officialFramework.note.includes('不冒充'));
check('31 缺口账 G-01—G-08 齐全', ['G-01', 'G-02', 'G-03', 'G-04', 'G-05', 'G-06', 'G-07', 'G-08'].every((id) => a.gaps.some((g) => g.id === id)));

check('32 职责边界机器可读', ownership.schema === 'p209/ownership-boundary/v1' && ownership.p209Owns.length >= 5 && ownership.p200StopDoing.length >= 4 && ownership.p200KeepsDoing.length >= 3 && ownership.singleOwnerMatrix.some((x) => x.item.includes('判断逻辑库') && x.owner === 'P-209'));
const agreement = path.join(PROJECT, '回执', 'P-209', '20261231-P209-P200不重复劳动与数据互通协定.md');
const proposal = path.join(PROJECT, '提案', 'P-209-20261231-P200停止重复P209与数据互通.md');
check('33 协定与总装提案已落盘', fs.existsSync(agreement) && fs.existsSync(proposal) && fs.readFileSync(agreement, 'utf8').includes('P-209 独占应试专项内容') && fs.readFileSync(proposal, 'utf8').includes('不再排 P-209 的工'));

const cli = path.join(HERE, 'lookup.mjs');
const runCli = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
{
  const r = runCli('--stats');
  let j = null;
  try { j = JSON.parse(r.stdout); } catch {}
  check('34 CLI --stats 正常', r.status === 0 && j && j.ok && j.summary.questions === 164 && j.summary.totalCardsWithModels === 1223, r.stderr.slice(0, 200));
}
{
  const r = runCli('question', 'GK2026-WL-07');
  let j = null;
  try { j = JSON.parse(r.stdout); } catch {}
  check('35 CLI question 查询（物理 WL-07 已挂 M-WL-07）', r.status === 0 && j && j.question.questionId === 'GK2026-WL-07' && j.question.subjectCode === 'WL' && j.question.source.methodCardMissing === false && j.question.source.methodCardId === 'M-WL-07');
}
{
  const r = runCli('knowledge', 'SX-GN-030');
  let j = null;
  try { j = JSON.parse(r.stdout); } catch {}
  check('36 CLI knowledge 双向（SX-GN-030 ↔ P206-EXAM-0267）', r.status === 0 && j && j.knowledgeCard.knowledgeCardId === 'SX-GN-030' && j.knowledgeCard.p206.recordId === 'P206-EXAM-0267' && j.recallUnit && j.recallUnit.layer === 'knowledge');
}
{
  const r = runCli('p206', 'P206-EXAM-0267');
  let j = null;
  try { j = JSON.parse(r.stdout); } catch {}
  check('37 CLI p206 反查 knowledgeCardId', r.status === 0 && j && j.knowledgeCardId === 'SX-GN-030');
}
{
  const r = runCli('learning', 'GK2026-SX-01');
  let j = null;
  try { j = JSON.parse(r.stdout); } catch {}
  check('38 CLI learning 返回 4 条回忆提示', r.status === 0 && j && j.learningCard.retrievalPrompts.length === 4);
}
{
  const r = runCli('question', 'GK9999-XX-01');
  check('39 CLI 未知题号负例返回失败', r.status !== 0 && r.stderr.includes('未找到题目'));
}

{
  const wlMethodPath = path.join(PROJECT, '回执', 'P-209', '隔离试跑', 'v32-物理方法卡补齐', 'data', '物理15题方法卡-v1.json');
  const wlMethods = readJson(wlMethodPath);
  const wlJudgment = readJson(path.join(PROJECT, '回执', 'P-209', '隔离试跑', '物理15题判断卡-v1', 'data', '物理15题判断卡-v1.json'));
  const wlBank = readJson(path.join(REPO, '学业工作台', 'content', 'quiz', 'banks', 'gk2026-hb-WL.json'));
  const bankById = new Map(wlBank.items.map((x) => [x.id, x]));
  const wlQById = new Map(wlJudgment.questionCards.map((q) => [q.id, q]));
  const wlOk = wlMethods.cards.length === 15 && wlMethods.cards.every((c, i) => {
    const q = wlQById.get(c.questionId);
    const bank = bankById.get(c.questionId);
    return c.id === `M-WL-${String(i + 1).padStart(2, '0')}` && q && bank && q.verifiedAnswer === bank.answer && c.answer.form === q.answerForm && c.answer.check === q.answerCheck && c.firstLook.length >= 2 && c.toolChoices.length >= 2 && c.thinking.length >= 2 && c.pitfalls.length >= 2 && c.reviewStatus === 'draft';
  });
  check('40 物理15题方法卡草案15张、字段完整、答案与题库逐题一致', wlOk);
}

const cs = a.curriculumStandards || {};
const perSub2025 = cs.perSubject || {};
check('41 考标审计现行口径=2017年版2025年修订（教材〔2025〕1号）', cs.revision === '2017年版2025年修订' && a.officialFramework.noticeDocumentNumber === '教材〔2025〕1号' && a.officialFramework.noticeDate === '2025-10-30' && a.officialFramework.noticeUrl.startsWith('https://yun.jyyzjk.cn/'));
const subj2025Ok = Object.keys(perSub2025).length === 6 && Object.values(perSub2025).every((x) => x.title.includes('2025年修订') && /^[a-f0-9]{64}$/.test(x.pdfSha256) && x.pdfPages >= 60 && x.textChars >= 40000 && x.sourceUrl.startsWith('https://ft.jyyzjk.cn/') && Array.isArray(x.keyAssessmentRequirements) && x.keyAssessmentRequirements.length >= 4);
check('42 六科2025课标逐科索引齐全（标题/哈希/页数/字数/来源）', subj2025Ok);
let idx2025 = null;
try { idx2025 = readJson(path.join(PROJECT, '回执', 'P-209', '数据采集', '20270101-课标2025与考情数据补采-v1', 'data', '课程标准2025修订-六科索引.json')); } catch {}
const idxMatch = idx2025 && idx2025.subjects.every((s) => perSub2025[s.code] && perSub2025[s.code].pdfSha256 === s.pdfSha256 && perSub2025[s.code].pdfPages === s.pdfPages && perSub2025[s.code].pdfBytes === s.pdfBytes && perSub2025[s.code].sourceUrl === s.sourceUrl && perSub2025[s.code].title === s.title);
check('43 审计逐科字段与2025课标索引源件一致', !!idxMatch);
const hist = Array.isArray(cs.history) ? cs.history : [];
check('44 2020修订版作为历史口径保留且迁移声明完整', hist.some((h) => h.revision === '2017年版2020年修订' && h.noticeUrl.includes('moe.gov.cn') && h.status === 'historical') && cs.migration && cs.migration.from === '2017年版2020年修订' && cs.migration.to === '2017年版2025年修订' && cs.migration.competencyNamesUnchanged === true && cs.migration.sentenceLevelDiffDone === false);
const cpc = cs.competencyNameCheck2025 || {};
const cpcVals = Object.values(cpc);
check('45 六科核心素养27项名称均在2025课标文本中检出', cpcVals.length === 6 && cpcVals.every((x) => x.textExists && x.missing.length === 0 && x.present === x.checked) && cpcVals.reduce((s, x) => s + x.checked, 0) === 27);
check('46 来源表含2025现行通知与2020历史通知', Array.isArray(a.sources) && a.sources.some((x) => x.url === a.officialFramework.noticeUrl) && a.sources.some((x) => x.url === hist[0]?.noticeUrl));
check('47 G-08逐句差异挂账存在', a.gaps.some((g) => g.id === 'G-08' && g.gap.includes('逐句')));
const alc = (cs.migration && cs.migration.assessmentLevelChanges) || {};
const expectAlc = { YW: '5→3', SX: '3→3', YY: '3→3', WL: '5→3', HX: '4→4', SW: '4→3' };
check('48 2025学业质量水平级数变化已并入考标审计且引用的差异包存在', Object.keys(alc).length === 6 && Object.entries(expectAlc).every(([code, v]) => alc[code] && alc[code].levelCount2020to2025 === v && alc[code].before && alc[code].after) && !!(cs.migration && cs.migration.curriculumDiffPack) && fs.existsSync(path.join(REPO, cs.migration.curriculumDiffPack)));
const eac = (cs.migration && cs.migration.examAdviceChanges) || {};
const eap = cs.migration && cs.migration.examAdviceDiffPack ? path.join(REPO, cs.migration.examAdviceDiffPack) : null;
let eapJson = null;
try { eapJson = eap && fs.existsSync(eap) ? readJson(eap) : null; } catch {}
check('49 2025考试建议实质变化已并入考标审计且引用的变化包有效', Object.keys(eac).length === 6 && ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'].every((code) => eac[code] && eac[code].chars2025 > 0 && eac[code].highlights >= 4 && typeof eac[code].headline === 'string' && eac[code].headline.length > 8) && !!eapJson && eapJson.schema === 'p209/curriculum-exam-advice-diff/v1' && eapJson.subjects.length === 6);

const passed = checks.filter((c) => c.pass).length;
const failed = checks.length - passed;
const report = {
  schema: 'p209/interop-verify/v1',
  packageId: 'p209-interop-v1',
  version: interop.version,
  generatedAt: '2026-12-31T21:21:10+08:00',
  passed,
  failed,
  total: checks.length,
  result: failed === 0 ? 'PASS' : 'FAIL',
  checks,
  outputHashes: Object.fromEntries(Object.entries(outFiles).map(([k, p]) => [k, { sha256: sha256(p), bytes: fs.statSync(p).size }])),
};
fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n');
console.log(`P209_INTEROP_VERIFY ${report.result} ${passed}/${checks.length}`);
if (failed) process.exit(1);
