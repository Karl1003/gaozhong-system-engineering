import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(here, '20261230-P200专题互通能力查询台.json');
const pkg = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const val = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const help = `P-200 专题互通能力查询台（只读快照）
用法：
  node lookup-p200-topic-interconnect.mjs --stats
  node lookup-p200-topic-interconnect.mjs --topic P-209
  node lookup-p200-topic-interconnect.mjs --route R12
  node lookup-p200-topic-interconnect.mjs --bus B6
  node lookup-p200-topic-interconnect.mjs --key questionId
  node lookup-p200-topic-interconnect.mjs --gaps P-209
  node lookup-p200-topic-interconnect.mjs --search 回炉
  node lookup-p200-topic-interconnect.mjs --help
说明：只读快照，不是各专题正式状态/验收。`;

const line = (s = '') => console.log(s);

if (has('--help') || args.length === 0) {
  line(help);
  process.exit(0);
}

if (has('--stats')) {
  const s = pkg.summary;
  line(`P-200 专题互通能力查询台 · ${pkg.generatedAt}`);
  line(`专题 ${s.topicsTotal} / 总线 ${s.busesTotal} / 路由 ${s.routesTotal} / 端到端 Ready ${s.routesEndToEndReady}/${s.routesTotal} / 六科 READY ${s.sixSubjectsReady}/${s.sixSubjectsTotal}`);
  line(`共用键 ${s.sharedKeysTotal} / 缺口记录 ${s.gapsTotal} / 缺失状态 ${s.liveStatesMissing.length} / 回执缺失 ${s.liveStateReceiptMissing.length}`);
  line('专题状态：');
  for (const t of pkg.topics) line(`  ${t.id} ${t.name} | ${t.status} | updatedAt=${t.stateUpdatedAt || '—'} | routes out=${t.outgoingRoutes.join(',') || '—'} in=${t.incomingRoutes.join(',') || '—'}`);
  line(`P-209：${pkg.p209.q6}；v7 五步=${pkg.p209.v7.fifthStepImplemented}（${pkg.p209.v7.packSchema}，${pkg.p209.v7.assertions} 断言）；v8=${pkg.p209.v8.verdict} ${pkg.p209.v8.assertions}；v9 化学=${pkg.p209.v9.verdict} ${pkg.p209.v9.assertions} 断言/${pkg.p209.v9.buildChecks} 检查；v10 生物=${pkg.p209.v10.verdict} ${pkg.p209.v10.assertions} 断言/${pkg.p209.v10.buildChecks} 检查；v11 生物整卷=${pkg.p209.v11.verdict} ${pkg.p209.v11.assertions} 断言/${pkg.p209.v11.buildChecks} 检查（${pkg.p209.v11.questions} 题，客观 ${pkg.p209.v11.objectiveGrade}/${pkg.p209.v11.objectiveMax}）；v12 化学整卷=${pkg.p209.v12.verdict} ${pkg.p209.v12.assertions} 断言/${pkg.p209.v12.buildChecks} 检查（${pkg.p209.v12.questions} 题，客观 ${pkg.p209.v12.objectiveGrade}/${pkg.p209.v12.objectiveMax}）；v13 语文方法卡=${pkg.p209.v13.verdict} ${pkg.p209.v13.assertions} 断言/${pkg.p209.v13.buildChecks} 检查（${pkg.p209.v13.cards} 卡）；v14 英语方法卡=${pkg.p209.v14.verdict} ${pkg.p209.v14.assertions} 断言/${pkg.p209.v14.buildChecks} 检查（${pkg.p209.v14.cards} 卡）；v15 英语整卷=${pkg.p209.v15.verdict} ${pkg.p209.v15.assertions} 断言/${pkg.p209.v15.buildChecks} 检查（${pkg.p209.v15.questions} 题，客观 ${pkg.p209.v15.objectiveGrade}/${pkg.p209.v15.objectiveMax}）；v16 语文整卷=${pkg.p209.v16.verdict} ${pkg.p209.v16.assertions} 断言/${pkg.p209.v16.buildChecks} 检查（${pkg.p209.v16.questions} 题，客观 ${pkg.p209.v16.objectiveGrade}/${pkg.p209.v16.objectiveMax}）；v15/v16 整卷适配桥=${pkg.p209.v15.bridge.verdict}（v15 ${pkg.p209.v15.bridge.objectiveDrafts} 草约/${pkg.p209.v15.bridge.objectiveWrong} 错、v16 ${pkg.p209.v16.bridge.objectiveDrafts} 草约/${pkg.p209.v16.bridge.objectiveWrong} 错，E_QUESTION_RELATION，fixture 1 条，checker 44/44）；v8 适配器=${pkg.p209.v8Adapter.verdict} ${pkg.p209.v8Adapter.passed}/${pkg.p209.v8Adapter.total}；方法卡 draft=${pkg.p209.methodCards.draft}/verified=${pkg.p209.methodCards.verified}（数 ${pkg.p209.methodCards.math.total}+化 ${pkg.p209.methodCards.chem.total}+生 ${pkg.p209.methodCards.bio.total}+语 ${pkg.p209.methodCards.chinese.total}+英 ${pkg.p209.methodCards.english.total}）；P-401 题关系覆盖=${pkg.p209.p401RelationCoverage.coverage}（unmapped=${pkg.p209.p401RelationCoverage.unmappedAliasMiss}/absent=${pkg.p209.p401RelationCoverage.absentNoSubjectSchema}/liveProjected=${pkg.p209.p401RelationCoverage.liveProjectedTasks}）；全量 ${pkg.p209.p401RelationCoverage.allTotal} 题覆盖=${pkg.p209.p401RelationCoverage.allCoverage}（unmapped=${pkg.p209.p401RelationCoverage.allUnmappedAliasMiss}/absent=${pkg.p209.p401RelationCoverage.allAbsentNoSubjectSchema}/待补=${pkg.p209.p401RelationCoverage.allPendingRelations}/物理剩余 ${pkg.p209.p401RelationCoverage.remainingNoMethodCard} 缺 ${pkg.p209.p401RelationCoverage.missingQuestionNumbers.join(',')}）；P-401 题关系缺口分诊=${pkg.p209.p401SchemaGap.mappableCount}/${pkg.p209.p401SchemaGap.total} 可直接用现有题型、部分可用 ${pkg.p209.p401SchemaGap.partialCount}、需扩学科内节/题型 ${pkg.p209.p401SchemaGap.needsNewSectionOrTypeCount}、需整科建节 ${pkg.p209.p401SchemaGap.needsNewSubjectSchemaCount}（需 schema 工作 ${pkg.p209.p401SchemaGap.requiresSchemaWork}）；五题优先建议包=5 题（收集 5/5、严格预检 PROJECTED 4/MISSING 145/BLOCKED 0/NO_METHOD_CARD 14）；扩节 schema 草案=42 节（合并后 ${pkg.p209.p401FollowUps.expansionSchemaDraft.afterDraftSections}/${pkg.p209.p401FollowUps.expansionSchemaDraft.afterDraftTypes}，潜在直接 ${pkg.p209.p401FollowUps.expansionSchemaDraft.potentialDirectCoverage}，整科 ${pkg.p209.p401FollowUps.expansionSchemaDraft.wholeSubjectCoverage}）；五题部分可用决策单=${pkg.p209.p401FollowUps.partialDecisionSheet.count} 题/${pkg.p209.p401FollowUps.partialDecisionSheet.optionsTotal} 选项（推荐 ${Object.entries(pkg.p209.p401FollowUps.partialDecisionSheet.recommendations).map(([q, o]) => q + ' ' + o).join('/')}，ownerDecision 留空）；设计稿 required-fix=${pkg.p209.patchDesign.requiredFixCount}；v2-split 补丁包只读复核=${pkg.p209.patchPackageReview.verdict}（5 直接+3 边界推迟+0 open，advisory 3/3，断言 ${pkg.p209.patchPackageReview.evidence.assertionPassed}/${pkg.p209.patchPackageReview.evidence.assertionTotal}，正式基线未改=${pkg.p209.patchPackageReview.formalBaseline.insertionHashesMatch}，不是验收/合入许可）`);
  line(`P-401 整科建节与总决策板：语文英语草案 ${pkg.p209.p401FollowUps.ywyySchemaDesign.sections} 节/${pkg.p209.p401FollowUps.ywyySchemaDesign.types} 题型/${pkg.p209.p401FollowUps.ywyySchemaDesign.questions} 题（YW 7/22/22、YY 5/11/67；map 命中 ${pkg.p209.p401FollowUps.ywyySchemaDesign.mapLiveSectionsFound}/12，前置选项 A/B 待 owner）；owner 总决策板 4 包/160 题（WP1 5、WP2 61、WP3 89、WP4 5），全采纳投影 active ${pkg.p209.p401FollowUps.ownerDecisionBoard.projectionActive}/${pkg.p209.p401FollowUps.ownerDecisionBoard.projectionBase}（${pkg.p209.p401FollowUps.ownerDecisionBoard.projectionRatio}），节/题型 ${pkg.p209.p401FollowUps.ownerDecisionBoard.afterAllSections}/${pkg.p209.p401FollowUps.ownerDecisionBoard.afterAllTypes}；选项 A 结构模拟 baseline ${pkg.p209.p401FollowUps.optionASimulation.baselineErrors} 错→${pkg.p209.p401FollowUps.optionASimulation.optionASectionsOk}/${pkg.p209.p401FollowUps.optionASimulation.optionASectionsTotal} 节 ${pkg.p209.p401FollowUps.optionASimulation.optionATypesOk}/${pkg.p209.p401FollowUps.optionASimulation.optionATypesTotal} 题型 0 错，关键词自命中 ${pkg.p209.p401FollowUps.optionASimulation.keywordQuestionsHit}/${pkg.p209.p401FollowUps.optionASimulation.keywordQuestionsTotal} 题；P-301 map 增补提案 2 章/12 节/${pkg.p209.p401FollowUps.mapExamSectionsProposal.nodes} nodes/${pkg.p209.p401FollowUps.mapExamSectionsProposal.types} 题型/${pkg.p209.p401FollowUps.mapExamSectionsProposal.questions} 题，去 DRAFT 冲突 ${pkg.p209.p401FollowUps.mapExamSectionsProposal.strippedDraftCollisionCount}/12→*-EX-* 冲突 ${pkg.p209.p401FollowUps.mapExamSectionsProposal.suggestedIdCollisionCount}，待 P-301/P-401`);
  process.exit(0);
}

if (has('--topic')) {
  const id = val('--topic');
  const t = pkg.topics.find((x) => x.id === id);
  if (!t) {
    console.error(`未找到专题：${id}`);
    process.exit(1);
  }
  line(`== ${t.id} ${t.name} ==`);
  line(`归属：${t.ownership}`);
  line(`状态：${t.status}；state.updatedAt=${t.stateUpdatedAt || '—'}；lastReceipt=${t.stateLastReceipt || '—'}（存在=${t.stateLastReceiptExists}）`);
  line(`角色：${t.role}`);
  line('提供：');
  for (const x of t.provides || []) line(`  - ${x}`);
  line('消费：');
  for (const x of t.consumes || []) line(`  - ${x}`);
  line('缺口：');
  for (const x of t.gaps || []) line(`  - ${x}`);
  line(`入路由：${t.incomingRoutes.join('、') || '无'}；出路由：${t.outgoingRoutes.join('、') || '无'}；关联键：${t.relatedKeys.join('、') || '—'}`);
  line(`关键产物：${(t.canonical || []).map((c) => c.path).join(' ; ')}`);
  if (t.id === 'P-209') {
    line(`P-209 最新回执：state.updatedAt=${pkg.p209.stateUpdatedAt}；lastReceipt=${pkg.p209.lastReceipt}（${pkg.p209.lastReceiptTitle}）`);
    line(`P-209 v7 第五步（21:25 历史）：五步落地=${pkg.p209.v7.fifthStepImplemented}（${pkg.p209.v7.packSchema}，构建 ${pkg.p209.v7.buildChecks} 项全 true=${pkg.p209.v7.buildChecksAllTrue}，verify ${pkg.p209.v7.assertions} 断言/${pkg.p209.v7.stepsRun} 步/${pkg.p209.v7.screenshots} 截图，reviewKey=${pkg.p209.v7.reviewKey}）；v7 逐卡 review 字段${pkg.p209.v7.perCardReviewFieldsAdded ? '已加' : '未加'}（v10 生物为独立 review 对象 22/22，不能反推 v7）；其余 140 题未做=${pkg.p209.receiptFacts.historicalV7Remaining140}`);
    line(`P-209 v9 化学（21:42 历史）：${pkg.p209.v9.verdict} ${pkg.p209.v9.assertions} 断言/${pkg.p209.v9.stepsRun} 步/${pkg.p209.v9.screenshots} 截图，${pkg.p209.v9.buildChecks} 项构建检查全 true=${pkg.p209.v9.buildChecksAllTrue}；${pkg.p209.v9.cards} 卡/${pkg.p209.v9.toolChoices} 工具选项（${pkg.p209.v9.cardSchema}），draft=${pkg.p209.v9.draft}/verified=${pkg.p209.v9.verified}；reviewKey=${pkg.p209.v9.reviewKey}；mhchem=${pkg.p209.v9.mhchem}；自动判分闭环=${pkg.p209.v9.autoGradingLoop}、并入 v2-split=${pkg.p209.v9.mergedIntoSplit}`);
    line(`P-209 v10 生物（21:52 历史）：${pkg.p209.v10.verdict} ${pkg.p209.v10.assertions} 断言/${pkg.p209.v10.stepsRun} 步/${pkg.p209.v10.screenshots} 截图，${pkg.p209.v10.buildChecks} 项构建检查全 true=${pkg.p209.v10.buildChecksAllTrue}；${pkg.p209.v10.cards} 卡/${pkg.p209.v10.toolChoices} 工具选项（${pkg.p209.v10.cardSchema}），draft=${pkg.p209.v10.draft}/verified=${pkg.p209.v10.verified}；review 对象=${pkg.p209.v10.reviewObjectCards}（status=draft ${pkg.p209.v10.reviewObjectDraft}）；键 progress=${pkg.p209.v10.progressKey} / review=${pkg.p209.v10.reviewKey} / metrics=${pkg.p209.v10.metricsKey}；首点/计时字段=${pkg.p209.v10.metricsFields.join('/')}；自动判分闭环=${pkg.p209.v10.autoGradingLoop}、并入 v2-split=${pkg.p209.v10.mergedIntoSplit}；未做：${pkg.p209.receiptFacts.remainingSubjects.join('、')}`);
    line(`P-209 v11 生物整卷（22:05 历史）：${pkg.p209.v11.verdict} ${pkg.p209.v11.assertionsOk}/${pkg.p209.v11.assertions} 断言/${pkg.p209.v11.stepsRun} 步/${pkg.p209.v11.screenshots} 截图，${pkg.p209.v11.buildChecks} 项构建检查全 true=${pkg.p209.v11.buildChecksAllTrue}，页面异常 ${pkg.p209.v11.pageErrors}/控制台错误 ${pkg.p209.v11.consoleErrors}；${pkg.p209.v11.questions} 题（选择 ${pkg.p209.v11.choiceCount}/主观 ${pkg.p209.v11.subjectiveCount}）/满分 ${pkg.p209.v11.totalScore}（${pkg.p209.v11.objectiveScore}+${pkg.p209.v11.subjectiveScore}）/限时 ${pkg.p209.v11.timeLimitSeconds}s；终态客观 ${pkg.p209.v11.objectiveGrade}/${pkg.p209.v11.objectiveMax}、错题 ${pkg.p209.v11.wrongIds.join('、')}、主观自评 ${Object.entries(pkg.p209.v11.selfEvalSummary).map(([k, v]) => `${k}:${v}`).join(' / ')}（第 21 题未评）；回炉 ${pkg.p209.v11.reviewTask?.status}（due ${pkg.p209.v11.reviewTask?.dueDate}，passedAt ${pkg.p209.v11.reviewTask?.passedAt}，nextDue ${pkg.p209.v11.reviewTask?.nextDue}）；方法卡嵌入 ${pkg.p209.v11.methodCardsEmbedded}/${pkg.p209.v11.questions}（draft=${pkg.p209.v11.methodCardsDraft}/verified=${pkg.p209.v11.methodCardsVerified}）；存储键=${pkg.p209.v11.storageKey}；客观自动判分=${pkg.p209.v11.objectiveAutoJudge}、主观自动判分=${pkg.p209.v11.subjectiveAutoJudge}、并入 v2-split=${pkg.p209.v11.mergedIntoSplit}；交卷后三问=${pkg.p209.v11.reflectionKeys.join('/')}；整卷调用卡 v0.4 存在=${pkg.p209.docs.wholePaperCallCardV04Exists}`);
    line(`P-209 v11 P-200 适配探针：回执/P-200/p209-v11-exam-bridge/（PASS 31/31；18 条客观草约、4 条主观自评仅本地；空关系 18/18 E_QUESTION_RELATION；SW-01 单条 fixture 1/18；passed 回炉由适配器 E_REVIEW_STATUS 拒绝、提取器 held=1/可行动=0（双层守卫））`);
line(`P-209 v11 安全投影 CLI：回执/P-200/p209-v11-exam-bridge/project-v11-safe.mjs（checker PASS 13/13；live 无关系 verdict=BLOCKED_ON_P401_RELATIONS，objective 0/18、review held=1/actionable=0/projected=0；全 fixture 18/18 OBJECTIVE_PROJECTION_OK；pending 形状可投影 P-204 relearn + P-201 R2/dueQueue；只读演练，不写任何专题）`);
    line(`P-209 v12 化学整卷（22:15 历史）：${pkg.p209.v12.verdict} ${pkg.p209.v12.assertionsOk}/${pkg.p209.v12.assertions} 断言/${pkg.p209.v12.stepsRun} 步/${pkg.p209.v12.screenshots} 截图，${pkg.p209.v12.buildChecks} 项构建检查全 true=${pkg.p209.v12.buildChecksAllTrue}，页面异常 ${pkg.p209.v12.pageErrors}/控制台错误 ${pkg.p209.v12.consoleErrors}；${pkg.p209.v12.questions} 题（选择 ${pkg.p209.v12.choiceCount}/主观 ${pkg.p209.v12.subjectiveCount}）/满分 ${pkg.p209.v12.totalScore}（${pkg.p209.v12.objectiveScore}+${pkg.p209.v12.subjectiveScore}）/限时 ${pkg.p209.v12.timeLimitSeconds}s；终态客观 ${pkg.p209.v12.objectiveGrade}/${pkg.p209.v12.objectiveMax}、错题 ${pkg.p209.v12.wrongIds.join('、')}、主观自评 ${Object.entries(pkg.p209.v12.selfEvalSummary).map(([k, v]) => `${k}:${v}`).join(' / ')}；回炉 ${pkg.p209.v12.reviewTask?.status}（due ${pkg.p209.v12.reviewTask?.dueDate}，passedAt ${pkg.p209.v12.reviewTask?.passedAt}，nextDue ${pkg.p209.v12.reviewTask?.nextDue}）；方法卡嵌入 ${pkg.p209.v12.methodCardsEmbedded}/${pkg.p209.v12.questions}（draft=${pkg.p209.v12.methodCardsDraft}/verified=${pkg.p209.v12.methodCardsVerified}）；存储键=${pkg.p209.v12.storageKey}；客观自动判分=${pkg.p209.v12.objectiveAutoJudge}、主观自动判分=${pkg.p209.v12.subjectiveAutoJudge}、并入 v2-split=${pkg.p209.v12.mergedIntoSplit}；交卷后三问=${pkg.p209.v12.reflectionKeys.join('/')}；整卷调用卡 v0.5 存在=${pkg.p209.docs.wholePaperCallCardV05Exists}`);
    line(`P-209 v12 P-200 适配探针：回执/P-200/p209-v12-exam-bridge/（PASS 31/31；15 条客观草约、4 条主观自评仅本地；空关系 15/15 E_QUESTION_RELATION；HX-01 单条 fixture 1/15；passed 回炉由适配器 E_REVIEW_STATUS 拒绝、提取器 held=1/可行动=0（双层守卫））`);
    line(`P-209 v13 语文方法卡（22:25 历史）：${pkg.p209.v13.verdict} ${pkg.p209.v13.passed}/${pkg.p209.v13.assertions} 断言/${pkg.p209.v13.stepsRun} 步/${pkg.p209.v13.screenshots} 截图，${pkg.p209.v13.buildChecks} 项构建检查全 true=${pkg.p209.v13.buildChecksAllTrue}，页面异常 ${pkg.p209.v13.pageErrors}/控制台错误 ${pkg.p209.v13.consoleErrors}；${pkg.p209.v13.cards} 卡/${pkg.p209.v13.toolChoices} 工具选项（pack ${pkg.p209.v13.packSchema}，卡 schema ${pkg.p209.v13.cardSchema}），draft=${pkg.p209.v13.draft}/verified=${pkg.p209.v13.verified}；review 对象=${pkg.p209.v13.reviewObjectCards}（status=draft ${pkg.p209.v13.reviewObjectDraft}）；键 progress=${pkg.p209.v13.progressKey} / review=${pkg.p209.v13.reviewKey} / metrics=${pkg.p209.v13.metricsKey}；自动判分闭环=${pkg.p209.v13.autoGradingLoop}、并入 v2-split=${pkg.p209.v13.mergedIntoSplit}`);
    line(`P-209 v14 英语方法卡（22:48 历史）：${pkg.p209.v14.verdict} ${pkg.p209.v14.passed}/${pkg.p209.v14.assertions} 断言/${pkg.p209.v14.stepsRun} 步/${pkg.p209.v14.screenshots} 截图，${pkg.p209.v14.buildChecks} 项构建检查全 true=${pkg.p209.v14.buildChecksAllTrue}，页面异常 ${pkg.p209.v14.pageErrors}/控制台错误 ${pkg.p209.v14.consoleErrors}；${pkg.p209.v14.cards} 卡/${pkg.p209.v14.toolChoices} 工具选项（pack ${pkg.p209.v14.packSchema}，卡 schema ${pkg.p209.v14.cardSchema}），draft=${pkg.p209.v14.draft}/verified=${pkg.p209.v14.verified}；review 对象=${pkg.p209.v14.reviewObjectCards}（status=draft ${pkg.p209.v14.reviewObjectDraft}）；听力 1—20 无音频、录音原文复盘=${pkg.p209.v14.audioHonestNotice}；键 progress=${pkg.p209.v14.progressKey} / review=${pkg.p209.v14.reviewKey} / metrics=${pkg.p209.v14.metricsKey}；自动判分闭环=${pkg.p209.v14.autoGradingLoop}、并入 v2-split=${pkg.p209.v14.mergedIntoSplit}`);
    line(`P-209 v15 英语 67 题整卷（23:38）：${pkg.p209.v15.verdict} ${pkg.p209.v15.assertionsOk}/${pkg.p209.v15.assertions} 断言/${pkg.p209.v15.stepsRun} 步/${pkg.p209.v15.screenshots} 截图，${pkg.p209.v15.buildChecks} 项构建检查全 true=${pkg.p209.v15.buildChecksAllTrue}，页面异常 ${pkg.p209.v15.pageErrors}/控制台错误 ${pkg.p209.v15.consoleErrors}；${pkg.p209.v15.questions} 题（choice ${pkg.p209.v15.choiceCount}/fill ${pkg.p209.v15.fillCount}/essay ${pkg.p209.v15.essayCount}）/满分 ${pkg.p209.v15.totalScore}（${pkg.p209.v15.objectiveScore}+${pkg.p209.v15.subjectiveScore}）/限时 ${pkg.p209.v15.timeLimitSeconds}s；终态客观 ${pkg.p209.v15.objectiveGrade}/${pkg.p209.v15.objectiveMax}、错题 ${pkg.p209.v15.wrongIds.join('、')}、自评 ${Object.entries(pkg.p209.v15.selfEvalSummary).map(([k, v]) => `${k}:${v}`).join(' / ')}；回炉 ${pkg.p209.v15.reviewTask.status}（due ${pkg.p209.v15.reviewTask.dueDate}，passedAt ${pkg.p209.v15.reviewTask.passedAt}，nextDue ${pkg.p209.v15.reviewTask.nextDue}，source ${pkg.p209.v15.reviewTask.source}）；方法卡嵌入 ${pkg.p209.v15.methodCardsEmbedded}/${pkg.p209.v15.questions}；存储键=${pkg.p209.v15.storageKey}；自动判分=${pkg.p209.v15.autoGradingLoop}、并入 v2-split=${pkg.p209.v15.mergedIntoSplit}`);
    line(`P-209 v15 P-200 整卷适配桥：回执/P-200/p209-v15-v16-exam-bridge/（checker PASS 44/44；${pkg.p209.v15.bridge.verdict}；${pkg.p209.v15.bridge.objectiveDrafts} 条客观草约=${pkg.p209.v15.bridge.objectiveCorrect} 对+${pkg.p209.v15.bridge.objectiveWrong} 错、${pkg.p209.v15.bridge.subjectiveSelfEval} 条作文自评仅本地；空关系 ${pkg.p209.v15.bridge.noRelationsFailed}/${pkg.p209.v15.bridge.objectiveDrafts} ${pkg.p209.v15.bridge.noRelationsCode}；fixture 单条 ${pkg.p209.v15.bridge.fixtureOk}/${pkg.p209.v15.bridge.objectiveDrafts}（fixtureOnly=${pkg.p209.v15.bridge.fixtureOnly}）；passed 回炉 ${pkg.p209.v15.bridge.passedGuardCode}、held=${pkg.p209.v15.bridge.heldReviewTasks}/actionable=${pkg.p209.v15.bridge.actionableReviewTasks}；pending 形状可投影 P-204 relearn ${pkg.p209.v15.bridge.pendingFixtureMinutes} 分钟+P-201 R2/dueQueue；安全基线 ${pkg.p209.v15.bridge.safeBaselineVerdict} 0/${pkg.p209.v15.bridge.safeBaselineAttempted}）`);
    line(`P-209 v16 语文 22 题整卷（23:47）：${pkg.p209.v16.verdict} ${pkg.p209.v16.assertionsOk}/${pkg.p209.v16.assertions} 断言/${pkg.p209.v16.stepsRun} 步/${pkg.p209.v16.screenshots} 截图，${pkg.p209.v16.buildChecks} 项构建检查全 true=${pkg.p209.v16.buildChecksAllTrue}，页面异常 ${pkg.p209.v16.pageErrors}/控制台错误 ${pkg.p209.v16.consoleErrors}；${pkg.p209.v16.questions} 题（choice ${pkg.p209.v16.choiceCount}/duanju ${pkg.p209.v16.duanjuCount}/short ${pkg.p209.v16.shortCount}/essay ${pkg.p209.v16.essayCount}）/满分 ${pkg.p209.v16.totalScore}（${pkg.p209.v16.objectiveScore}+${pkg.p209.v16.subjectiveScore}）/限时 ${pkg.p209.v16.timeLimitSeconds}s；终态客观 ${pkg.p209.v16.objectiveGrade}/${pkg.p209.v16.objectiveMax}、错题 ${pkg.p209.v16.wrongIds.join('、')}、主观自评已评 ${Object.values(pkg.p209.v16.selfEvalSummary).filter((x) => x !== 'unrated').length}/12；回炉 ${pkg.p209.v16.reviewTask.status}（due ${pkg.p209.v16.reviewTask.dueDate}，passedAt ${pkg.p209.v16.reviewTask.passedAt}，nextDue ${pkg.p209.v16.reviewTask.nextDue}，source ${pkg.p209.v16.reviewTask.source}）；方法卡嵌入 ${pkg.p209.v16.methodCardsEmbedded}/${pkg.p209.v16.questions}；存储键=${pkg.p209.v16.storageKey}；自动判分=${pkg.p209.v16.autoGradingLoop}、并入 v2-split=${pkg.p209.v16.mergedIntoSplit}`);
    line(`P-209 v16 P-200 整卷适配桥：回执/P-200/p209-v15-v16-exam-bridge/（checker PASS 44/44；${pkg.p209.v16.bridge.verdict}；${pkg.p209.v16.bridge.objectiveDrafts} 条客观草约=${pkg.p209.v16.bridge.objectiveCorrect} 对+${pkg.p209.v16.bridge.objectiveWrong} 错、${pkg.p209.v16.bridge.subjectiveSelfEval} 条主观自评仅本地（已评 ${pkg.p209.v16.bridge.subjectiveRated}）；空关系 ${pkg.p209.v16.bridge.noRelationsFailed}/${pkg.p209.v16.bridge.objectiveDrafts} ${pkg.p209.v16.bridge.noRelationsCode}；fixture 单条 ${pkg.p209.v16.bridge.fixtureOk}/${pkg.p209.v16.bridge.objectiveDrafts}（fixtureOnly=${pkg.p209.v16.bridge.fixtureOnly}）；passed 回炉 ${pkg.p209.v16.bridge.passedGuardCode}、held=${pkg.p209.v16.bridge.heldReviewTasks}/actionable=${pkg.p209.v16.bridge.actionableReviewTasks}；pending 形状可投影 P-204 relearn ${pkg.p209.v16.bridge.pendingFixtureMinutes} 分钟+P-201 R2/dueQueue；安全基线 ${pkg.p209.v16.bridge.safeBaselineVerdict} 0/${pkg.p209.v16.bridge.safeBaselineAttempted}）`);
    line(`P-209 P-401 候选合并包隔离试跑：回执/P-200/p401-candidate-merge-pack-isolated/（checker PASS 61/61；${pkg.p209.p401CandidateMergePack.status}；目标 ${pkg.p209.p401CandidateMergePack.targetMapped}/${pkg.p209.p401CandidateMergePack.targetQuestions} 题有候选关系；候选 types ${pkg.p209.p401CandidateMergePack.typesSections.candidate} 节/${pkg.p209.p401CandidateMergePack.typesTotal.candidate} 题型、map ${pkg.p209.p401CandidateMergePack.map.candidate.chapters} 章/${pkg.p209.p401CandidateMergePack.map.candidate.sections} 节；候选 question-map mapped=${pkg.p209.p401CandidateMergePack.candidateQuestionMap.mapped}/active=${pkg.p209.p401CandidateMergePack.candidateQuestionMap.byStatus.active}/unmarked=${pkg.p209.p401CandidateMergePack.candidateQuestionMap.byStatus.unmarked}；候选关系下 v15 ${pkg.p209.p401CandidateMergePack.projection.v15.candidate.objectiveAdapted}/${pkg.p209.p401CandidateMergePack.projection.v15.candidate.objectiveAttempted}、v16 ${pkg.p209.p401CandidateMergePack.projection.v16.candidate.objectiveAdapted}/${pkg.p209.p401CandidateMergePack.projection.v16.candidate.objectiveAttempted} 可适配，passed 回炉仍 held=1；候选未落库、160 题全 unmarked、live active 仍 3/163）`);
    line(`P-209 方法卡投影总桥：回执/P-200/p209-method-cards-bridge/（checker PASS 31/31；v7/v9/v10/v13/v14 共 149 卡/596 工具选项/111 review 对象，全 draft=149、verified=0；真实缺 P-401 关系 5/5 E_QUESTION_RELATION；全 passed 5/5 EMPTY_QUEUE；fixture 单条形状 5/5 可投影但非正式关系；sourceRefs 只指题库/题源、P-206 方法卡引用 0；P-206 名称字面审计 1 精确同名+5 字面包含候选全 confirmed=false；不写任何专题）`);
    line(`P-209 P-401 题关系覆盖单：回执/P-200/p209-p401-relation-coverage/（checker PASS 46/46；五版 149 卡：已映射 active ${pkg.p209.p401RelationCoverage.coverage}（SX-06/SX-13/SX-19），unmapped ${pkg.p209.p401RelationCoverage.unmappedAliasMiss}，absent ${pkg.p209.p401RelationCoverage.absentNoSubjectSchema}，待补 ${pkg.p209.p401RelationCoverage.pendingRelations}；全量 ${pkg.p209.p401RelationCoverage.allTotal} 题（含物理剩余 ${pkg.p209.p401RelationCoverage.remainingNoMethodCard}，缺 ${pkg.p209.p401RelationCoverage.missingQuestionNumbers.join(',')}）：覆盖 ${pkg.p209.p401RelationCoverage.allCoverage}、unmapped ${pkg.p209.p401RelationCoverage.allUnmappedAliasMiss}、absent ${pkg.p209.p401RelationCoverage.allAbsentNoSubjectSchema}、待补 ${pkg.p209.p401RelationCoverage.allPendingRelations}；六科题库对账 ${pkg.p209.p401RelationCoverage.bankTotal}=${pkg.p209.p401RelationCoverage.bankTotal} true=${pkg.p209.p401RelationCoverage.bankInventoryMatched}（19/19/22/22/67/14）；question-map.unmapped ${pkg.p209.p401RelationCoverage.unmappedTotalInQuestionMap} 条 = 163 题内 ${pkg.p209.p401RelationCoverage.allUnmappedAliasMiss} + 题外 ${pkg.p209.p401RelationCoverage.unmappedOutsideGk2026}（${pkg.p209.p401RelationCoverage.unmappedOutsideIds.join('/')}）；补关系工作表 ${pkg.p209.p401RelationCoverage.worklistRows} 行（${pkg.p209.p401RelationCoverage.worklistCsv}；收集器 selftest 5/5）；3 条现有 P-401 active 关系实跑 v7 投影器 ${pkg.p209.p401RelationCoverage.liveProjectedTasks} 条 P-204+P-201 非 fixture，负对照 M-SX-01 E_QUESTION_RELATION；预检器 v0.2（selftest 17/17，--scope all 校验 163 题含物理 WL，--strict-p401-types 校验 secId/typeId 存在于 types.json 且 subject 匹配）；v11/v12 共 41 题题号完全落在 v10/v9 方法卡，P-401 映射 0/41；只读，不写 P-401/P-209/content/应用）`);
    line(`P-209 P-401 题关系缺口分诊：回执/P-200/p401-schema-gap-triage/（checker PASS 27/27；160 题逐题对照 P-401 现有 ${pkg.p209.p401SchemaGap.existingSections} 节/${pkg.p209.p401SchemaGap.existingTypes} 题型：可直接用现有题型 ${pkg.p209.p401SchemaGap.mappableCount}/160（${pkg.p209.p401SchemaGap.directCoverage}；${pkg.p209.p401SchemaGap.mappableCandidates.map((x) => `${x.questionId}→${x.candidateSecId}/${x.candidateTypeId}`).join('、')}），部分可用 ${pkg.p209.p401SchemaGap.partialCount}（${pkg.p209.p401SchemaGap.partialQuestionIds.join('、')}），需扩学科内节/题型 ${pkg.p209.p401SchemaGap.needsNewSectionOrTypeCount}，需整科建节 ${pkg.p209.p401SchemaGap.needsNewSubjectSchemaCount}（YW 22/YY 67）；${pkg.p209.p401SchemaGap.requiresSchemaWork} 题在现有词表下无法落关系；CSV=${pkg.p209.p401SchemaGap.csv}；只读建议，advisory=true、writesP401=false、needsOwnerReview=true，ownerDecision 留空由 P-401 owner 回填）`);
    line(`P-209 P-401 五题优先建议包与扩节 schema 草案：回执/P-200/p401-schema-gap-triage/（五题建议包 checker PASS 13/13：5 行收集 5/5、错误 0、严格预检 PROJECTED 4/MISSING_RELATION 145/BLOCKED 0/NO_METHOD_CARD 14；candidateLevel 留空由 P-401 owner 定级；扩节 schema 草案 checker PASS 15/15：42 节+42 题型 DRAFT-* 骨架，合并模拟 ${pkg.p209.p401FollowUps.expansionSchemaDraft.afterDraftSections} 节/${pkg.p209.p401FollowUps.expansionSchemaDraft.afterDraftTypes} 题型，潜在直接 ${pkg.p209.p401FollowUps.expansionSchemaDraft.potentialDirectCoverage}，整科 ${pkg.p209.p401FollowUps.expansionSchemaDraft.wholeSubjectCoverage}；均只读 advisory=true/writesP401=false；五题部分可用归属决策单 checker PASS 12/12：5 题共 ${pkg.p209.p401FollowUps.partialDecisionSheet.optionsTotal} 选项（${Object.entries(pkg.p209.p401FollowUps.partialDecisionSheet.optionCounts).map(([q, n]) => q + ' ' + n).join('/')}），推荐 ${Object.entries(pkg.p209.p401FollowUps.partialDecisionSheet.recommendations).map(([q, o]) => q + ' ' + o).join('/')}，ownerDecision 留空由 owner 回填）`);
    line(`P-209 P-401 语文英语整科建节 + owner 总决策板：回执/P-200/p401-schema-gap-triage/（语文英语草案 checker PASS 15/15：${pkg.p209.p401FollowUps.ywyySchemaDesign.sections} 节/${pkg.p209.p401FollowUps.ywyySchemaDesign.types} 题型/${pkg.p209.p401FollowUps.ywyySchemaDesign.questions} 题，YW 7/22/22、YY 5/11/67，map 命中 ${pkg.p209.p401FollowUps.ywyySchemaDesign.mapLiveSectionsFound}/12 需先定选项 A/B；owner 总决策板 checker PASS 15/15：4 包/160 题（WP1 5/WP2 61/WP3 89/WP4 5），全采纳投影 active ${pkg.p209.p401FollowUps.ownerDecisionBoard.projectionActive}/${pkg.p209.p401FollowUps.ownerDecisionBoard.projectionBase}（${pkg.p209.p401FollowUps.ownerDecisionBoard.projectionRatio}），节/题型 ${pkg.p209.p401FollowUps.ownerDecisionBoard.afterAllSections}/${pkg.p209.p401FollowUps.ownerDecisionBoard.afterAllTypes}，ownerDecision 全空；选项 A 结构模拟 checker PASS 10/10：baseline ${pkg.p209.p401FollowUps.optionASimulation.baselineErrors} 错、${pkg.p209.p401FollowUps.optionASimulation.optionASectionsOk}/${pkg.p209.p401FollowUps.optionASimulation.optionASectionsTotal} 节与 ${pkg.p209.p401FollowUps.optionASimulation.optionATypesOk}/${pkg.p209.p401FollowUps.optionASimulation.optionATypesTotal} 题型 0 错、关键词 ${pkg.p209.p401FollowUps.optionASimulation.keywordQuestionsHit}/${pkg.p209.p401FollowUps.optionASimulation.keywordQuestionsTotal} 自命中；P-301 map exam 域增补提案 checker PASS 14/14：YW-EXAM/YY-EXAM 2 章、12 节、${pkg.p209.p401FollowUps.mapExamSectionsProposal.nodes} nodes、${pkg.p209.p401FollowUps.mapExamSectionsProposal.nodeRefsResolved}/${pkg.p209.p401FollowUps.mapExamSectionsProposal.nodeRefsTotal} 引用解析；直接去 DRAFT- 与教材节冲突 ${pkg.p209.p401FollowUps.mapExamSectionsProposal.strippedDraftCollisionCount}/12，正式 ID 用 <学科>-EX-* 冲突 ${pkg.p209.p401FollowUps.mapExamSectionsProposal.suggestedIdCollisionCount}；writesMap=false/writesP401=false，待 P-301 map owner / P-401 schema owner）`);
    line(`P-209 v8 P-200 适配器：${pkg.p209.v8Adapter.verdict} ${pkg.p209.v8Adapter.passed}/${pkg.p209.v8Adapter.total}（fixture 适配 ${pkg.p209.v8Adapter.adaptedCount}、拒绝 ${pkg.p209.v8Adapter.rejectedCount}、全量投影拒绝=${pkg.p209.v8Adapter.fullProjectionRejected}；fixture-only=${pkg.p209.v8Adapter.fixtureOnly}）；证据=${pkg.p209.v8Adapter.evidencePath}`);
    line(`P-209 v8=${pkg.p209.v8.verdict} ${pkg.p209.v8.assertions} 断言/${pkg.p209.v8.questions} 题；multi-partial-v1=${pkg.p209.receiptFacts.multiPartialFixed}；方法卡合计 draft=${pkg.p209.methodCards.draft}/verified=${pkg.p209.methodCards.verified}（${pkg.p209.methodCards.schema}，数学 ${pkg.p209.methodCards.math.total}+化学 ${pkg.p209.methodCards.chem.total}+生物 ${pkg.p209.methodCards.bio.total}+语文 ${pkg.p209.methodCards.chinese.total}+英语 ${pkg.p209.methodCards.english.total}）`);
    line(`P-209 设计稿：${pkg.p209.patchDesign.path}；designOnly=${pkg.p209.patchDesign.designOnly}；required-fix=${pkg.p209.patchDesign.requiredFixCount}；未写补丁代码=${pkg.p209.receiptFacts.noPatchCode}`);
    line(`P-209 v2-split 隔离补丁包 v1 P-200 只读复核（证据 v1.3）：回执/P-200/p209-v2split-patch-isolated-review/（checker PASS 29/29；${pkg.p209.patchPackageReview.verdict}；候选 ${pkg.p209.patchPackageReview.candidate.files} 文件；证据 ${pkg.p209.patchPackageReview.candidate.evidencePatchVersion}（${pkg.p209.patchPackageReview.candidate.evidenceGeneratedAt}）；required 5 直接关闭+3 边界推迟+0 open、advisory 3/3；README 已同步=${!pkg.p209.patchPackageReview.candidate.readmeStaleAgainstEvidence}；断言 ${pkg.p209.patchPackageReview.evidence.assertionPassed}/${pkg.p209.patchPackageReview.evidence.assertionTotal}、${pkg.p209.patchPackageReview.evidence.runtimeSteps} 步/${pkg.p209.patchPackageReview.evidence.runtimeScreenshots} 截图、构建 48 项=${pkg.p209.patchPackageReview.evidence.buildChecks48}、knockouts=${pkg.p209.patchPackageReview.evidence.knockoutsOk}、沙箱 index sha256=${pkg.p209.patchPackageReview.evidence.sandboxIndex.sha256}；check-preview newFailures=[] 失败 ${pkg.p209.patchPackageReview.evidence.compare.baselineFailures}→${pkg.p209.patchPackageReview.evidence.compare.sandboxFailures}；正式 v2-split ${pkg.p209.patchPackageReview.formalBaseline.files} 文件哈希未改=${pkg.p209.patchPackageReview.formalBaseline.insertionHashesMatch}、未合入；边界：v1 不发 P-203 事件/不写 P-204/P-201/不伪造题关系，回炉/due 仅本机 localOnly；只读复核，不是验收/不是合入许可；下一轮接入走 P-200 adapter 契约，是否合入由总装/用户口令决定）`);
    for (const f of pkg.p209.patchDesign.findings) line(`  [${f.severity}] ${f.id} ${f.title}`);
  }
  process.exit(0);
}

if (has('--route')) {
  const id = val('--route');
  const r = pkg.routes.find((x) => x.id === id);
  if (!r) {
    console.error(`未找到路由：${id}`);
    process.exit(1);
  }
  line(`== ${r.id} ${r.from} → ${(r.to || []).join('/')} ==`);
  line(`能力：${r.capability}`);
  line(`阶段：${r.stage}；端到端 Ready：${r.endToEndReady ? 'YES' : 'NO'}`);
  line('证据：');
  for (const x of r.evidence || []) line(`  - ${x}`);
  line('阻塞：');
  for (const x of r.blockers || []) line(`  - ${x}`);
  process.exit(0);
}

if (has('--bus')) {
  const id = val('--bus');
  const b = pkg.buses.find((x) => x.id === id);
  if (!b) {
    console.error(`未找到总线：${id}`);
    process.exit(1);
  }
  line(`== ${b.id} ${b.name} ==`);
  line(`链路：${b.path}`);
  line(`状态：${b.status}`);
  line('证据：');
  for (const x of b.evidence || []) line(`  - ${x}`);
  line('阻塞：');
  for (const x of b.blockers || []) line(`  - ${x}`);
  line(`下一步：${b.next}`);
  line(`相关路由：${(b.relatedRoutes || []).join('、') || '—'}`);
  process.exit(0);
}

if (has('--key')) {
  const key = val('--key');
  const k = pkg.sharedKeys.find((x) => x.key === key);
  if (!k) {
    console.error(`未找到共用键：${key}`);
    process.exit(1);
  }
  line(`== 共用键 ${k.key}：${k.meaning} ==`);
  line(`值：${k.values.join('、')}`);
  line(`生产：${k.producers.join('；')}`);
  line(`消费：${k.consumers.join('；')}`);
  line(`约束：${k.constraint}`);
  line(`证据：${k.evidence}`);
  process.exit(0);
}

if (has('--gaps')) {
  const topic = val('--gaps');
  const list = topic ? pkg.gaps.filter((g) => g.topic === topic) : pkg.gaps;
  if (list.length === 0) {
    console.error(`未找到缺口：${topic}`);
    process.exit(1);
  }
  line(`== 缺口清单${topic ? `（${topic}）` : ''} ${list.length} 条 ==`);
  for (const g of list) line(`- [${g.scope}] ${g.topic}${g.from ? `（${g.from}→${(g.to || []).join('/')}）` : ''}：${g.text}`);
  process.exit(0);
}

if (has('--search')) {
  const q = val('--search');
  if (!q) {
    console.error('--search 需要关键词');
    process.exit(1);
  }
  const hits = [];
  for (const t of pkg.topics) {
    const text = [t.id, t.name, t.role, ...(t.provides || []), ...(t.consumes || []), ...(t.gaps || [])].join(' ');
    if (text.includes(q)) hits.push(`[topic] ${t.id} ${t.name} :: ${t.role}`);
  }
  for (const r of pkg.routes) {
    const text = [r.id, r.from, ...(r.to || []), r.capability, r.stage, ...(r.blockers || [])].join(' ');
    if (text.includes(q)) hits.push(`[route] ${r.id} ${r.from}→${(r.to || []).join('/')} :: ${r.capability}`);
  }
  for (const b of pkg.buses) {
    const text = [b.id, b.name, b.path, b.status, b.next, ...(b.blockers || [])].join(' ');
    if (text.includes(q)) hits.push(`[bus] ${b.id} ${b.name} :: ${b.status}`);
  }
  for (const k of pkg.sharedKeys) {
    const text = [k.key, k.meaning, ...(k.values || []), ...(k.producers || []), ...(k.consumers || []), k.constraint].join(' ');
    if (text.includes(q)) hits.push(`[key] ${k.key} :: ${k.meaning} — ${k.constraint}`);
  }
  if (hits.length === 0) {
    console.error(`未找到匹配：${q}`);
    process.exit(1);
  }
  line(`== 搜索「${q}」${hits.length} 条 ==`);
  for (const h of hits) line(`- ${h}`);
  process.exit(0);
}

console.error(`未知参数：${args.join(' ')}\n\n${help}`);
process.exit(1);
