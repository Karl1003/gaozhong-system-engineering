import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '../../..');
const workbench = path.resolve(projectRoot, '../..');
const repo = path.resolve(workbench, '..');
const abs = (p) => (p.startsWith('content/') ? path.join(workbench, p) : p.startsWith('学业工作台/') ? path.join(repo, p) : path.join(projectRoot, p));
const readText = (p) => fs.readFileSync(abs(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));

const JSON_NAME = '20261230-P200-P209对接协作台.json';
const MD_NAME = '20261230-P200-P209对接协作台.md';
const base = '回执/P-200/p209-collab';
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

for (const f of ['build-p200-p209-collab.mjs', JSON_NAME, MD_NAME]) {
  check(`产物存在 ${f}`, fs.existsSync(path.join(here, f)), `${base}/${f}`);
}
const pkg = readJson(`${base}/${JSON_NAME}`);
const md = readText(`${base}/${MD_NAME}`);

check('协作台 schema v0.3 / date 固定', pkg.schema === 'shouzhong/p200/p209-collab/v0.3' && pkg.date === '2026-12-30', `${pkg.schema} ${pkg.date}`);
check('观察窗 20:21 起（v7 20:50 构建时快照）', /2026-12-30 20:21 起/.test(pkg.observationWindow || '') && /构建时快照/.test(pkg.observationWindow || ''), pkg.observationWindow);
check('边界：不写 P-209、无直接发消息工具、共享文件握手', pkg.boundary && pkg.boundary.p209Write === false && pkg.boundary.noDirectChatSendTool === true && /共享文件握手/.test(pkg.boundary.handshake || ''), '');

const s = pkg.p209Snapshot;
check('P-209 状态快照 21:04:03、new lastReceipt、nextAction 非空', s.state.updatedAt === '2026-12-30T21:04:03+08:00' && /数学19题全量方法卡与确定性修复/.test(s.state.lastReceipt || '') && typeof s.state.nextAction === 'string' && s.state.nextAction.length > 100, s.state.updatedAt);
const nr = s.latestReceipt.stateDeclaredReceipt;
check('状态回执已补齐：声明新回执存在、21:00 落盘、v8/19卡/确定性/draft/未并入/补丁待做', s.latestReceipt.stateDeclaredExists === true && nr && /20261230-应试专项冲刺-数学19题全量方法卡与确定性修复\.md/.test(s.latestReceipt.stateDeclaredPath || '') && /补齐/.test(s.latestReceipt.note || '') && nr.v7Cards19 === true && nr.v8FullPaperPass === true && nr.v8Details.questions === true && nr.v8Details.fullScore150 === true && nr.v8Details.objective73 === true && nr.v8Details.subjective77 === true && nr.determinismFix === true && nr.draftOnly === true && nr.indicatesNoFormalMerge === true && nr.minimalPatchPending === true, s.latestReceipt.stateDeclaredPath);
check('P-209 正在写 p200-adapter-check.mjs：import P-200 适配器、3 fixture、5 题拒绝、回执已给', s.adapterWorkObservation && s.adapterWorkObservation.exists === true && s.adapterWorkObservation.importsP200Adapter === true && s.adapterWorkObservation.usesValidateP203Event === true && s.adapterWorkObservation.usesAdaptAttemptToP203 === true && s.adapterWorkObservation.mentionsFixtureRelations === true && s.adapterWorkObservation.mentionsEQuestionRelationRejected === true && /20261230-P209-P200对接回传-Q1-Q4与适配器自检\.md/.test(s.adapterWorkObservation.resultReceipt || ''), s.adapterWorkObservation ? s.adapterWorkObservation.source.sha256.slice(0, 12) : '');
const pd = s.patchDesignObservation;
check('21:03 最小补丁包设计稿快照：存在、designOnly、4模块未落盘、4插入文件存在、锚点、验收8条、quiz_attempt/源枚举', pd && pd.exists !== false && pd.designOnly === true && pd.statesNotMerged === true && pd.modules.length === 4 && pd.modules.every((m) => m.existsInV2Split === false && m.mentionedInDesign === true) && pd.insertionFiles.length === 4 && pd.insertionFiles.every((f) => f.existsInV2Split === true) && pd.anchors.overviewGridInSource === true && pd.anchors.todayZoneInSource === true && pd.anchors.selfcheckInSource === true && pd.acceptanceChecklistItems === 8 && pd.v8SourceReferenced === true && pd.mentionsQuizAttemptDraft === true && pd.mentionsP209SourceEnumForbidden === true && pd.nextHopIsolationDir === true, pd ? `${pd.bytes} B ${pd.sha256.slice(0, 12)}` : 'missing');
const reply = s.p209ReplyToP200;
check('P-209 20:55 回传 Q1—Q4 存在且守边界', reply && reply.exists === true && reply.boundaryRespected === true && reply.source && /^[0-9a-f]{64}$/.test(reply.source.sha256), reply && reply.source ? reply.source.sha256.slice(0, 12) : 'missing');
check('Q1 已闭合：适配器自检 12/12 PASS + evidence 12/12 + 5 题拒绝', reply && reply.q1.status === 'closed' && reply.q1.passed === 12 && reply.q1.total === 12 && reply.q1.exitCode === 0 && reply.q1.verdict === 'P209_V6_P200_ADAPTER_PASS' && reply.q1.evidence && reply.q1.evidence.verdict === 'P209_V6_P200_ADAPTER_PASS' && reply.q1.evidence.passed === 12 && reply.q1.evidence.total === 12 && reply.q1.evidence.adaptedCount === 3 && reply.q1.evidence.rejectedCount === 5 && reply.q1.rejectedCode === 'E_QUESTION_RELATION' && reply.q1.fixtureBoundary === true && reply.q1.noFormalStorage === true && reply.q1.adapterSelftest === 'PASS 28/28', JSON.stringify(reply && reply.q1.evidence));
check('Q2 answered：5 状态词表（140/14/19/0/0）+ 有卡≠已核 + 需 P-401', reply && reply.q2.status === 'answered' && reply.q2.planGiven === true && JSON.stringify(reply.q2.statusVocabulary) === JSON.stringify(['pending-deep-card', 'needs-answer-verification', 'method-card-drafted', 'method-card-reviewed', 'method-card-repair']) && JSON.stringify(reply.q2.currentCounts) === JSON.stringify({ 'pending-deep-card': 140, 'needs-answer-verification': 14, 'method-card-drafted': 19, 'method-card-reviewed': 0, 'method-card-repair': 0 }) && reply.q2.draftedIsNotVerified === true && reply.q2.needsP401FormalRelations === true, JSON.stringify(reply && reply.q2.currentCounts));
check('Q3 answered：不要全量 CSV，可选 20 条候选 CSV，不自动并表', reply && reply.q3.status === 'answered' && reply.q3.fullCsvNeeded === false && reply.q3.optionalCandidateCsvCount === 20 && reply.q3.noAutomaticMerge === true, '');
check('Q4 closed：schema v0.2 正式草案，采纳 reviewStatus/sourceRefs，19 draft/0 verified', reply && reply.q4.status === 'closed' && reply.q4.schema === 'p209/method-card/v0.2' && reply.q4.formalDraftConfirmed === true && reply.q4.adoptedFields.join(',') === 'reviewStatus,sourceRefs' && reply.q4.reviewStatusEnum.join(',') === 'draft,verified,needs-repair' && reply.q4.draftedCount === 19 && reply.q4.verifiedCount === 0 && reply.q4.shortMaxLength === 8 && reply.q4.buildChecks === 11 && reply.q4.v7IndexSha256 === 'f37d098650a92d286308b9998036455c8a9871463d65d14bbc5f663b2d53da22', JSON.stringify(reply && reply.q4.schema));
check('调度快照含 20:28 接口裁决与 4 步顺序', s.dispatch.interfaceRuling.hasInterfaceRuling === true && s.dispatch.interfaceRuling.nextOrder.length === 4 && /构建确定性/.test(s.dispatch.interfaceRuling.nextOrder[0]) && /适配器/.test(s.dispatch.interfaceRuling.nextOrder[1]) && /数学 19 题/.test(s.dispatch.interfaceRuling.nextOrder[2]) && /最小补丁包/.test(s.dispatch.interfaceRuling.nextOrder[3]), '');
check('会话观察标注非正式回执', s.activeConversationObservation.notFormalReceipt === true && /做题方法论/.test(s.activeConversationObservation.directionSummary || '') && /判据/.test(s.activeConversationObservation.directionSummary || ''), '');
check('旧冲刺回执：首轮 v7 9 卡 PASS、未合入正式、20:51:43 追加第二轮更正段', s.latestReceipt.firstRoundNineCardV7Pass === true && s.latestReceipt.indicatesNoFormalMerge === true && s.latestReceipt.hasSecondRound19CardAddendum === true && /第 0/.test(s.latestReceipt.title || '') === false, s.latestReceipt.fallbackReadPath);

const c = s.questionConversion;
check('题库转化快照：2738 条与分库计数', c.totals.allNormalized === 2738 && c.byLibrary['exam-paper'] === 168 && c.byLibrary['method-example'] === 919 && c.byLibrary['textbook-exercise'] === 985 && c.byLibrary['c-level-paper'] === 666, JSON.stringify(c.byLibrary));
check('题库转化快照：判分/练习/C 级口径', c.totals.contentCanAutoGrade === 130 && c.totals.contentCanPractice === 1051 && c.totals.cLevelUsable === 0 && c.totals.cLevelProvisionalCandidates === 26 && c.totals.cLevelRaw === 666, JSON.stringify(c.totals));
check('方法工具库 283 条（四科）且语文/生物待补', c.methodTools.totalMethods === 283 && JSON.stringify(c.methodTools.bySubject) === JSON.stringify({ HX: 72, SX: 72, WL: 72, YY: 67 }), JSON.stringify(c.methodTools.bySubject));
check('168 道 exam-paper 的 methodName 全空、methodologyStatus 全 pending-deep-card', c.examItemsObserved === 168 && c.examMethodNameNonNull === 0 && c.examMethodologyStatus['pending-deep-card'] === 168 && Object.keys(c.examMethodologyStatus).length === 1, JSON.stringify(c.examMethodologyStatus));

const m = s.methodologyMaster;
check('总纲 v0.1 快照：标题、版本、试跑、四关、9 字段', /做题方法论总纲 v0\.1/.test(m.title) && m.version === 'v0.1' && m.status === '试跑' && m.gates.join(',') === '判据,工具,思考,作答' && m.methodCardFields.length === 9, m.title);
check('总纲字段约束：firstLook≥3 / toolChoices 4选1 / thinking≥3 / pitfalls≥2', m.constraints.firstLookMinItems === 3 && m.constraints.toolChoicesCount === 4 && m.constraints.toolChoicesCorrectCount === 1 && m.constraints.thinkingMinSteps === 3 && m.constraints.pitfallsMinItems === 2 && m.constraints.answerParts.join(',') === 'form,check', '');
check('总纲覆盖（20:55 文本）：深卡 19/168，缺 149；schema v0.2；无导引方法名 语文/生物', m.coverage.deepCards === 19 && m.coverage.examQuestions === 168 && m.coverage.deepCardGap === 149 && m.coverage.initialDeclaredDeepCards === 9 && m.coverage.noGuideMethodSubjects.join(',') === '语文,生物' && m.schemaMentioned === 'p209/method-card/v0.2' && m.adoptsReviewStatusAndSourceRefs === true, JSON.stringify(m.coverage));
check('v7 实时快照 19 张（全数学；其余 149 道无深卡）', m.coverage.liveV7DeepCards === 19 && m.coverage.liveV7DeepCardGap === 149 && /19\/19/.test(m.coverage.note || ''), `${m.coverage.liveV7DeepCards}/${m.coverage.liveV7DeepCardGap}`);
check('P-200 建议两项字段已被 P-209 v0.2 采纳（只记时间先后）', m.p200SuggestedFieldsAdoptedByP209 === true && /reviewStatus\/sourceRefs/.test(m.p200SuggestedFieldsAdoptionNote || '') && /不宣称因果/.test(m.p200SuggestedFieldsAdoptionNote || ''), '');
check('P-200 建议的 schema 增补 2 项 reviewStatus/sourceRefs', Array.isArray(m.schemaAdditionsRecommendedByP200) && m.schemaAdditionsRecommendedByP200.length === 2 && m.schemaAdditionsRecommendedByP200[0].field === 'reviewStatus' && m.schemaAdditionsRecommendedByP200[1].field === 'sourceRefs', '');
check('转化总账快照：2738/168/130/1051/C级0/候选26', s.conversionLedger.keyFacts.unifiedQuestions === 2738 && s.conversionLedger.keyFacts.examPaper === 168 && s.conversionLedger.keyFacts.contentCanAutoGrade === 130 && s.conversionLedger.keyFacts.contentCanPractice === 1051 && s.conversionLedger.keyFacts.cLevelUsable === 0 && s.conversionLedger.keyFacts.cLevelProvisionalCandidates === 26, JSON.stringify(s.conversionLedger.keyFacts));

const o = s.methodLibraryOverlapWithP206;
check('方法对账：283 vs 825，同名 2、子串候选 18、已确认 0', o.p209MethodLibraryTotal === 283 && o.p206MethodCardsTotal === 825 && o.exactNameMatches === 2 && o.substringCandidateMatches === 18 && o.acceptedMappings === 0, `${o.exactNameMatches}/${o.substringCandidateMatches}`);
check('同名项为数学「分析法」「解析法」', o.exactMatches.length === 2 && o.exactMatches.some((x) => x.methodName === '分析法' && x.p206Cards.some((c2) => c2.cardId === 'SX-GN-059')) && o.exactMatches.some((x) => x.methodName === '解析法' && x.p206Cards.some((c2) => c2.cardId === 'SX-GN-057')), '');
check('子串候选全部 accepted=false', o.substringCandidates.length === 18 && o.substringCandidates.every((x) => x.accepted === false), '');

const e = s.examKnowledgeProbe;
check('168 题 knowledge 探针：42 有候选 / 69 链接 / 52 卡 / 53 低精度 / 16 较长名 / 0 确认', e.examItems === 168 && e.itemsWithAnyNameSubstringCandidate === 42 && e.candidateLinks === 69 && e.lowPrecisionRiskLinks === 53 && e.higherPrecisionLinks === 16 && e.acceptedMappings === 0, `${e.itemsWithAnyNameSubstringCandidate}/${e.candidateLinks}/${e.lowPrecisionRiskLinks}/${e.higherPrecisionLinks}`);

const v7 = s.v7Methodology;
check('v7 做题方法论快照：schema v0.2、19 卡、76 工具反馈、build 19/76 全 true', v7 && v7.schema === 'p209/method-card/v0.2' && v7.cardCount === 19 && v7.questionIds.length === 19 && v7.totalToolChoices === 76 && v7.buildReportSummary && v7.buildReportSummary.ok === true && v7.buildReportSummary.questions === 19 && v7.buildReportSummary.cards === 19 && v7.buildReportSummary.toolChoices === 76 && v7.buildReportSummary.allChecksTrue === true, v7 ? `${v7.schema} ${v7.cardCount} cards ${v7.totalToolChoices} choices` : 'missing');
check('v7 运行态 evidence：P209_V7_METHOD_RUNTIME_PASS 18/18、0 失败', v7 && v7.runtimeEvidence && v7.runtimeEvidence.verdict === 'P209_V7_METHOD_RUNTIME_PASS' && v7.runtimeEvidence.totalAssertions === 18 && v7.runtimeEvidence.passed === 18 && v7.runtimeEvidence.failed === 0 && v7.runtimeEvidence.allPass === true, v7 ? JSON.stringify(v7.runtimeEvidence) : '');
check('v7 卡片字段含 firstLook/tool/toolChoices/thinking/answer/pitfalls', v7 && ['firstLook', 'tool', 'toolChoices', 'thinking', 'answer', 'pitfalls'].every((k) => v7.cardFields.includes(k)), v7 ? v7.cardFields.join(',') : '');
check('v7 build checks 11 项全 true 且字段映射 6 行', v7 && v7.buildChecks && Object.keys(v7.buildChecks).length === 11 && Object.values(v7.buildChecks).every((x) => x === true) && ['eachShortAtMost8', 'eachHasReviewStatus', 'eachHasSourceRefs'].every((k) => v7.buildChecks[k] === true) && v7.fieldMapping.length === 6, Object.keys(v7 && v7.buildChecks || {}).length);
check('v7 P-200 只读形状检查：19/19 完全符合、0 告警、0 硬错误、schema v0.2', v7 && v7.p200ShapeCheck && v7.p200ShapeCheck.totalCards === 19 && v7.p200ShapeCheck.fullyConformingCards === 19 && v7.p200ShapeCheck.cardsWithWarnings === 0 && v7.p200ShapeCheck.cardsWithHardErrors === 0 && v7.p200ShapeCheck.warningSummary.length === 0 && v7.p200ShapeCheck.schema === 'p209/method-card/v0.2' && v7.p200ShapeCheck.sourceRefsTotal === 38 && JSON.stringify(v7.p200ShapeCheck.reviewStatusCounts) === JSON.stringify({ draft: 19 }), v7 && v7.p200ShapeCheck ? `${v7.p200ShapeCheck.fullyConformingCards}/${v7.p200ShapeCheck.totalCards}` : '');

check('P-200 对接包 4 个且结果计数正确', pkg.p200Ready.length === 4 && pkg.p200Ready[0].result.includes('81/85') && pkg.p200Ready[1].result.includes('28/28') && pkg.p200Ready[1].result.includes('39/41') && pkg.p200Ready[2].result.includes('34/34') && pkg.p200Ready[3].result.includes('60/60'), pkg.p200Ready.map((r) => r.result).join(' | '));
let readyPathsOk = 0;
let readyPathTotal = 0;
for (const r of pkg.p200Ready) {
  for (const k of ['md', 'json', 'adapter', 'selftest', 'check', 'lookup']) {
    if (r[k]) {
      readyPathTotal += 1;
      if (fs.existsSync(abs(r[k]))) readyPathsOk += 1;
    }
  }
}
check('P-200 对接包路径全部存在', readyPathsOk === readyPathTotal && readyPathTotal >= 14, `${readyPathsOk}/${readyPathTotal}`);
check('适配器目录有给 P-209 的下一站对接条', fs.existsSync(abs('回执/P-200/p209-interface-adapter/下一站-P209对接条.md')) && /p209-collab/.test(readText('回执/P-200/p209-interface-adapter/下一站-P209对接条.md')), '');

const supplyPkg = readJson('回执/P-200/p209-method-supply/20261230-P200-P209方法卡素材供给包.json');
const ss = pkg.p200MethodSupplySnapshot.summary;
check('R4 供给包快照与供给包 JSON 一致（168/42/69/52/53/16）', ss.examQuestions === supplyPkg.summary.examQuestions && ss.examWithCandidate === supplyPkg.summary.examWithCandidate && ss.candidateLinks === supplyPkg.summary.candidateLinks && ss.distinctCandidateCards === supplyPkg.summary.distinctCandidateCards && ss.lowPrecisionRiskLinks === supplyPkg.summary.lowPrecisionRiskLinks && ss.higherPrecisionLinks === supplyPkg.summary.higherPrecisionLinks && ss.p206CardNameSeeds === 819, `${ss.examWithCandidate}/${ss.candidateLinks}/${ss.distinctCandidateCards}`);
check('R4 供给包六科供给板 6 行', pkg.p200MethodSupplySnapshot.subjectBoard.length === 6, '');
check('R4 与供给包 v7 形状检查一致（19/19/0/0，v0.2）', pkg.p200MethodSupplySnapshot.v7ShapeCheck.schema === 'p209/method-card/v0.2' && pkg.p200MethodSupplySnapshot.v7ShapeCheck.totalCards === supplyPkg.v7ShapeCheck.totalCards && pkg.p200MethodSupplySnapshot.v7ShapeCheck.fullyConformingCards === supplyPkg.v7ShapeCheck.fullyConformingCards && pkg.p200MethodSupplySnapshot.v7ShapeCheck.cardsWithWarnings === supplyPkg.v7ShapeCheck.cardsWithWarnings && pkg.p200MethodSupplySnapshot.v7ShapeCheck.cardsWithHardErrors === supplyPkg.v7ShapeCheck.cardsWithHardErrors && pkg.p200MethodSupplySnapshot.v7ShapeCheck.sourceRefsTotal === 38, `${pkg.p200MethodSupplySnapshot.v7ShapeCheck.fullyConformingCards}/${pkg.p200MethodSupplySnapshot.v7ShapeCheck.totalCards}`);

check('P-209 下一步顺序 5 条且覆盖数学19题/物理/C级/待回传/供给包', pkg.p209NextActions.length === 5 && pkg.p209NextActions.map((x) => x.priority).join(',') === '1,2,3,4,5' && /数学 19 题深卡/.test(pkg.p209NextActions[0].action) && /p209\/method-card\/v0\.2/.test(pkg.p209NextActions[0].action) && /物理先核 14 题/.test(pkg.p209NextActions[0].action) && /C 级 666/.test(pkg.p209NextActions[2].action) && /构建确定性/.test(pkg.p209NextActions[3].action) && /最小补丁包/.test(pkg.p209NextActions[3].action) && /R4/.test(pkg.p209NextActions[4].action), '');
check('向 P-209 提 8 个回执问题 Q1—Q8，状态 closed/answered/answered/closed/closed 后接 Q6—Q8 open', pkg.requestsFromP200ToP209.length === 8 && pkg.requestsFromP200ToP209.map((x) => x.id).join(',') === 'Q1,Q2,Q3,Q4,Q5,Q6,Q7,Q8' && pkg.requestsFromP200ToP209.map((x) => x.status).join(',') === 'closed,answered,answered,closed,closed,open,open,open' && /v8 隔离样板回传/.test(pkg.requestsFromP200ToP209[5].request), pkg.requestsFromP200ToP209.map((x) => `${x.id}:${x.status}`).join(','));
check('P-200 对接承诺 >=5 条且保留 0/2、R12、待核、候选 false', pkg.p200Commitments.length >= 5 && pkg.p200Commitments.some((x) => /正式端到端 0\/2/.test(x) && /R12/.test(x)) && pkg.p200Commitments.some((x) => /待核/.test(x)) && pkg.p200Commitments.some((x) => /accepted:false/.test(x)), '');
check('未闭合缺口 >=8 条', pkg.openGaps.length >= 8, `${pkg.openGaps.length}`);

for (const phrase of ['v0.3', '21:04:03', '21:03 最小补丁包设计稿', '设计稿不是补丁代码', 'p2-ov-grid', 'quiz_attempt', '状态回执对齐', '21:00 现役冲刺回执', 'P209_V8_FULLPAPER_PASS', 'v8 数学 19 题整卷', 'p200-adapter-check.mjs', 'P-209 → P-200 回传', '12/12', 'Q1 closed', 'Q2 answered', 'Q3 answered', 'Q4 closed', 'Q5 closed', 'p209/method-card/v0.2', '做题方法论总纲 v0.1', '试跑', '19/168', '其余 149 道无深卡', '19 张', '19/19 张完全符合', '--shape', '20:50 构建时快照', '42/168', '69 条链接', '52 张不同卡', '53 条', '16 条', '819 条', '数学 19 题深卡', '物理先核 14 题', 'C 级 666', 'Q1（closed）', 'Q2（answered）', 'Q3（answered）', 'Q4（closed）', 'R4 方法卡素材供给包', 'p209-method-supply', 'reviewStatus', 'sourceRefs', '不是 P-209 正式状态/验收']) {
  check(`协作台 MD 含关键口径「${phrase}」`, md.includes(phrase), '');
}

console.log(lines.join('\n'));
console.log(`RESULT ${failures.length === 0 ? 'PASS' : 'FAIL'} ${passed}/${passed + failures.length}`);
if (failures.length > 0) {
  console.error(`FAILED: ${failures.join(' | ')}`);
  process.exit(1);
}
