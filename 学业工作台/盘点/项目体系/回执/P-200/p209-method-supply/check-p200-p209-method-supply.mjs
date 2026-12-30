import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const JSON_NAME = '20261230-P200-P209方法卡素材供给包.json';
const MD_NAME = '20261230-P200-P209方法卡素材供给包.md';
const lookup = path.join(here, 'lookup-p200-p209-method-supply.mjs');
const lines = [];
const failures = [];
let passed = 0;
const check = (label, cond, detail = '') => {
  if (cond) {
    passed += 1;
    lines.push(`PASS ${label}${detail ? ` | ${detail}` : ''}`);
  } else {
    failures.push(label);
    lines.push(`FAIL ${label}${detail ? ` | ${detail}` : ''}`);
  }
};

const requiredFiles = [
  ['build-p200-p209-method-supply.mjs', path.join(here, 'build-p200-p209-method-supply.mjs')],
  ['lookup-p200-p209-method-supply.mjs', lookup],
  [JSON_NAME, path.join(here, JSON_NAME)],
  [MD_NAME, path.join(here, MD_NAME)]
];
for (const [f, full] of requiredFiles) {
  check(`产物存在 ${f}`, fs.existsSync(full), `回执/P-200/p209-method-supply/${f}`);
}
const pkg = JSON.parse(fs.readFileSync(path.join(here, JSON_NAME), 'utf8'));
const md = fs.readFileSync(path.join(here, MD_NAME), 'utf8');

check('schema/date 固定', pkg.schema === 'shouzhong/p200/p209-method-supply/v0.1' && pkg.date === '2026-12-30', `${pkg.schema} ${pkg.date}`);
check('边界：不写 P-209、候选层、已确认映射 0', pkg.boundary && pkg.boundary.p209Write === false && pkg.boundary.candidateOnly === true && pkg.boundary.acceptedMappings === 0 && /待核/.test(pkg.boundary.note || ''), '');
check('观察窗含 2026-12-30 20:36 起', /2026-12-30 20:36 起/.test(pkg.observationWindow || ''), pkg.observationWindow);

const s = pkg.summary;
check('总题数 168 且六科分布正确', s.examQuestions === 168 && JSON.stringify(s.examBySubject) === JSON.stringify({ SX: 19, WL: 14, HX: 19, SW: 26, YW: 23, YY: 67 }), JSON.stringify(s.examBySubject));
check('候选口径：42 有候选 / 126 无候选 / 69 链接 / 52 不同卡 / 17 多候选 / 0 确认', s.examWithCandidate === 42 && s.examWithoutCandidate === 126 && s.candidateLinks === 69 && s.distinctCandidateCards === 52 && s.multiCandidateQuestions === 17 && s.acceptedMappings === 0, `${s.examWithCandidate}/${s.examWithoutCandidate}/${s.candidateLinks}/${s.distinctCandidateCards}/${s.multiCandidateQuestions}`);
check('低精度风险 53 条、较长名 16 条', s.lowPrecisionRiskLinks === 53 && s.higherPrecisionLinks === 16, `${s.lowPrecisionRiskLinks}/${s.higherPrecisionLinks}`);
check('P-206 825 卡且全待核；六科卡名种子 819', s.p206CardsTotal === 825 && JSON.stringify(s.p206ReviewStatus) === JSON.stringify({ 待核: 825 }) && s.p206CardNameSeeds === 819 && JSON.stringify(s.p206CardNameSeedsBySubject) === JSON.stringify({ SX: 76, WL: 363, HX: 15, SW: 251, YW: 46, YY: 68 }), JSON.stringify({ rs: s.p206ReviewStatus, seeds: s.p206CardNameSeedsBySubject }));
check('深卡全数学（快照任一非零张数）；方法库 283（HX72/SX72/WL72/YY67）', s.p209DeepCardsTotal >= 9 && s.deepCardsBySubject.SX === s.p209DeepCardsTotal && ['WL', 'HX', 'SW', 'YW', 'YY'].every((k) => s.deepCardsBySubject[k] === 0) && s.methodLibraryTotal === 283 && JSON.stringify(s.methodLibraryBySubject) === JSON.stringify({ HX: 72, SX: 72, WL: 72, YY: 67 }), `${s.p209DeepCardsTotal}`);
const sh = pkg.v7ShapeCheck;
check('v7 形状摘要与对象一致（硬错误 0）', sh && s.v7ShapeFullyConforming === sh.fullyConformingCards && s.v7ShapeWarnings === sh.cardsWithWarnings && s.v7ShapeHardErrors === 0 && sh.cardsWithHardErrors === 0 && s.v7ShapeWarnings === sh.warningSummary.length, `${s.v7ShapeFullyConforming}/${s.v7ShapeWarnings}/${s.v7ShapeHardErrors}`);
check('v7 形状检查对象：卡数一致 / 范围非验收 / 每卡有结论', sh && sh.totalCards === s.p209DeepCardsTotal && sh.cards.length === sh.totalCards && sh.cards.every((c) => typeof c.hardErrors === 'number' && typeof c.warnings === 'number' && c.issues.length === c.hardErrors + c.warnings && c.fullyConforming === (c.issues.length === 0)) && /不是 P-209 验收/.test(sh.scope || ''), sh ? `${sh.fullyConformingCards}/${sh.totalCards}` : 'missing');
check('v7 schema v0.2：19 张全部完全符合、0 告警、0 硬错误', sh && sh.schema === 'p209/method-card/v0.2' && sh.fullyConformingCards === 19 && sh.cardsWithWarnings === 0 && sh.cardsWithHardErrors === 0 && sh.warningSummary.length === 0 && ['reviewStatus', 'sourceRefs'].every((k) => sh.fields.includes(k)), sh ? `${sh.schema} ${sh.fullyConformingCards}/${sh.totalCards}` : 'missing');
check('v7 溯源字段：reviewStatus=draft 19；sourceRefs 共 38 条（每卡 2）', sh && JSON.stringify(sh.reviewStatusCounts) === JSON.stringify({ draft: 19 }) && sh.sourceRefsTotal === 38 && sh.cards.every((c) => c.issues.every((x) => x.severity !== 'error')), JSON.stringify({ rs: sh.reviewStatusCounts, refs: sh.sourceRefsTotal }));
check('v7 形状检查不替代 P-209 验收', /不替代 P-209 的 build\/verify 与验收/.test(sh.note || ''), '');

const board = pkg.subjectBoard;
const bByCode = Object.fromEntries(board.map((b) => [b.subjectCode, b]));
check('六科供给板 6 行', board.length === 6 && board.map((b) => b.subjectCode).join(',') === 'SX,WL,HX,SW,YW,YY', board.map((b) => b.subjectCode).join(','));
check('供给板：P-206 卡数 76/363/15/251/46/68', bByCode.SX.p206Cards === 76 && bByCode.WL.p206Cards === 363 && bByCode.HX.p206Cards === 15 && bByCode.SW.p206Cards === 251 && bByCode.YW.p206Cards === 46 && bByCode.YY.p206Cards === 68, '');
check('供给板：深卡/缺口（数学=快照总卡数/补足19，其余 0/n）', bByCode.SX.deepCards === s.p209DeepCardsTotal && bByCode.SX.deepCardGap === 19 - bByCode.SX.deepCards && ['WL', 'HX', 'SW', 'YW', 'YY'].every((k) => bByCode[k].deepCards === 0 && bByCode[k].deepCardGap === bByCode[k].examQuestions), `${bByCode.SX.deepCards}/${bByCode.SX.deepCardGap}`);
check('供给板：导引方法名（数学72/物理72/化学72/英语67/语文0/生物0）', bByCode.SX.guideMethodNames === 72 && bByCode.WL.guideMethodNames === 72 && bByCode.HX.guideMethodNames === 72 && bByCode.YY.guideMethodNames === 67 && bByCode.YW.guideMethodNames === 0 && bByCode.SW.guideMethodNames === 0, '');
check('供给板：候选命中（数学8/物理13/化学2/生物19/语文0/英语0）', bByCode.SX.candidateHitQuestions === 8 && bByCode.WL.candidateHitQuestions === 13 && bByCode.HX.candidateHitQuestions === 2 && bByCode.SW.candidateHitQuestions === 19 && bByCode.YW.candidateHitQuestions === 0 && bByCode.YY.candidateHitQuestions === 0, '');

const qs = pkg.questionSupplies;
check('questionSupplies 168 条且全 pending-deep-card', qs.length === 168 && qs.every((q) => q.methodologyStatus === 'pending-deep-card'), `${qs.length}`);
const sumLinks = qs.reduce((n, q) => n + q.candidateCount, 0);
const hitQs = qs.filter((q) => q.candidateCount > 0).length;
const multiQs = qs.filter((q) => q.candidateCount > 1).length;
check('逐题候选计数与 summary 一致（69 链接 / 42 题 / 17 多候选）', sumLinks === 69 && hitQs === 42 && multiQs === 17 && qs.every((q) => q.candidates.length === q.candidateCount), `${sumLinks}/${hitQs}/${multiQs}`);
check('所有候选链接 accepted=false 且 reviewStatus=待核', qs.every((q) => q.candidates.every((c) => c.accepted === false && c.reviewStatus === '待核' && c.matchType === 'knowledge_contains_card_name')), '');
check('语文/英语 0 候选；生物 19/26 命中 27 链接', qs.filter((q) => q.subjectCode === 'YW' && q.candidateCount > 0).length === 0 && qs.filter((q) => q.subjectCode === 'YY' && q.candidateCount > 0).length === 0 && qs.filter((q) => q.subjectCode === 'SW' && q.candidateCount > 0).length === 19 && qs.filter((q) => q.subjectCode === 'SW').reduce((n, q) => n + q.candidateCount, 0) === 27, '');
check('无候选题带 noCandidateNote，有候选题为 null', qs.every((q) => (q.candidateCount === 0 ? typeof q.noCandidateNote === 'string' && q.noCandidateNote.length > 10 : q.noCandidateNote === null)), '');

const cards = pkg.p206CandidateCards;
check('候选卡 52 张、全待核、字段齐', cards.length === 52 && cards.every((c) => c.reviewStatus === '待核' && Array.isArray(c.angles) && Array.isArray(c.steps) && Array.isArray(c.pitfalls) && typeof c.name === 'string'), `${cards.length}`);
const cardIds = new Set(cards.map((c) => c.cardId));
check('候选链接的 cardId 都存在于候选卡表', qs.every((q) => q.candidates.every((c) => cardIds.has(c.cardId))), '');

const seeds = pkg.p206CardNameSeeds;
check('卡名种子六科、全部 accepted:false、无未分科', seeds.bySubject.length === 6 && seeds.bySubject.every((x) => x.accepted === false && x.count === x.names.length) && seeds.bySubject.reduce((n, x) => n + x.count, 0) === 819 && seeds.bySubject.every((x) => x.names.every((n) => n.reviewStatus === '待核')), '');

const fc = pkg.fieldCrosswalk;
check('四关对照 4 行 + 每关填 P-209', fc.gates.length === 4 && fc.gates.every((g) => /P-209/.test(g.fillOwner)) && fc.kindAnswerFormHints && Object.keys(fc.kindAnswerFormHints).length === 4, '');
check('schema 增补建议 2 项（reviewStatus/sourceRefs）', fc.schemaAdditionsCandidate.length === 2 && fc.schemaAdditionsCandidate[0].field === 'reviewStatus' && fc.schemaAdditionsCandidate[1].field === 'sourceRefs' && /不是 P-209 正式契约/.test(fc.note), '');
check('源快照 6 个文件 + 总纲 v0.1 四关 + 总账', pkg.sourceSnapshot.files.length === 6 && pkg.sourceSnapshot.files.every((f) => /^[0-9a-f]{64}$/.test(f.sha256)) && pkg.sourceSnapshot.p209MethodologyMaster.version === 'v0.1' && pkg.sourceSnapshot.p209MethodologyMaster.gates.join(',') === '判据,工具,思考,作答', '');
check('使用顺序 >=5 条、待确认问题 >=4 条', pkg.useStepsForP209.length >= 5 && pkg.openQuestionsForP209.length >= 4, `${pkg.useStepsForP209.length}/${pkg.openQuestionsForP209.length}`);

for (const phrase of ['42/168', '69 条候选链接', '52 张不同 P-206 卡', '126 题无候选', `${s.p209DeepCardsTotal} 张`, '819 条', '53 条', '16 条', `${s.v7ShapeFullyConforming}/${s.p209DeepCardsTotal} 张完全符合`, '19 张完全符合', 'schema', 'p209/method-card/v0.2', '硬字段错误 0', '--shape', 'accepted:false', '不是题级方法挂载', '不是 P-209 正式方法卡', 'reviewStatus', 'sourceRefs', '语文/生物无导引方法名']) {
  check(`MD 含关键口径「${phrase}」`, md.includes(phrase), '');
}

try {
  const statsOut = JSON.parse(execFileSync(process.execPath, [lookup, '--stats'], { encoding: 'utf8' }));
  check('lookup --stats 可用', statsOut.schema === pkg.schema && statsOut.summary.examQuestions === 168, 'exit 0');
  const qOut = JSON.parse(execFileSync(process.execPath, [lookup, '--question', 'GK2026-SX-03'], { encoding: 'utf8' }));
  check('lookup --question GK2026-SX-03 返回候选卡', qOut.question.id === 'GK2026-SX-03' && qOut.question.candidateCount > 0 && qOut.candidateCards.length === qOut.question.candidateCount && qOut.candidateCards.every((c) => c.reviewStatus === '待核'), `${qOut.question.candidateCount}`);
  const subjOut = JSON.parse(execFileSync(process.execPath, [lookup, '--subject', '生物'], { encoding: 'utf8' }));
  check('lookup --subject 生物 可用（19/26 命中）', subjOut.board.candidateHitQuestions === 19 && subjOut.candidateQuestions.length === 19 && subjOut.noCandidateQuestionIds.length === 7, '');
  const cardOut = JSON.parse(execFileSync(process.execPath, [lookup, '--card', 'SW-GN-130'], { encoding: 'utf8' }));
  check('lookup --card SW-GN-130 可用', cardOut.card && cardOut.card.cardId === 'SW-GN-130' && cardOut.linkedQuestions.length >= 1 && cardOut.linkedQuestions.every((q) => q.accepted === false), `${cardOut.linkedQuestions.length}`);
  const namesOut = JSON.parse(execFileSync(process.execPath, [lookup, '--names', '语文', '--limit', '5'], { encoding: 'utf8' }));
  check('lookup --names 语文 --limit 5 可用', namesOut.subjectCode === 'YW' && namesOut.count === 46 && namesOut.names.length === 5 && namesOut.accepted === false, '');
  const shapeOut = JSON.parse(execFileSync(process.execPath, [lookup, '--shape'], { encoding: 'utf8' }));
  check('lookup --shape 可用（与 JSON 一致）', shapeOut.schema === 'p209/method-card/v0.2' && shapeOut.totalCards === s.p209DeepCardsTotal && shapeOut.fullyConformingCards === 19 && shapeOut.cardsWithWarnings === 0 && shapeOut.cardsWithHardErrors === 0 && shapeOut.sourceRefsTotal === 38, `${shapeOut.totalCards}/${shapeOut.fullyConformingCards}`);
} catch (e) {
  check('lookup CLI smoke 执行', false, String(e && e.message ? e.message : e));
}

console.log(lines.join('\n'));
console.log(`RESULT ${failures.length === 0 ? 'PASS' : 'FAIL'} ${passed}/${passed + failures.length}`);
if (failures.length > 0) {
  console.error(`FAILED: ${failures.join(' | ')}`);
  process.exit(1);
}
