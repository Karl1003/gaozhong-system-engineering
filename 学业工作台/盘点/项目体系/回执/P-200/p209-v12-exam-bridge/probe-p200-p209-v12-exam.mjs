import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
export const SCHEMA = 'shouzhong/p200/p209-v12-exam-probe/v0.1';
const OUT_JSON = '20261230-P200-P209v12整卷闭环适配探针.json';
const OUT_MD = '20261230-P200-P209v12整卷闭环适配探针.md';
const V12 = '回执/P-209/隔离试跑/v12-化学19题整卷闭环';
const rel = (p) => path.join(root, p);
const readText = (p) => fs.readFileSync(rel(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex');
const meta = (p) => ({ path: p, bytes: fs.statSync(rel(p)).size, sha256: sha(p) });
const cstNow = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';

const extractor = await import(pathToFileURL(rel('回执/P-200/p209-v12-exam-bridge/extract-p209-v12-drafts.mjs')).href);
const adapter = await import(pathToFileURL(rel('回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs')).href);

const questionsDoc = readJson(V12 + '/questions.json');
const report = readJson(V12 + '/build-report.json');
const evidence = readJson(V12 + '/evidence/runtime-evidence.json');
const appText = readText(V12 + '/app.js');
const readmeText = readText(V12 + '/README.md');
const stateP209 = readJson('状态/P-209.json');
const questions = Array.isArray(questionsDoc.questions) ? questionsDoc.questions : [];
const state = evidence.finalState;
const assertions = Array.isArray(evidence.assertions) ? evidence.assertions : [];
const storageKey = (appText.match(/const STORAGE_KEY = '([^']+)'/) || [])[1] || null;

const extracted = extractor.extractP209V12Drafts({ state, questions });
const fixtureRelations = {
  'GK2026-HX-01': {
    questionId: 'GK2026-HX-01',
    subject: 'HX',
    secId: 'FIXTURE-HX-01-UNIT',
    typeId: 'FIXTURE-HX-01-TYPE',
    level: 'A',
    unitId: 'FIXTURE-HX-01-UNIT'
  }
};

const adaptResultsNoRelations = extracted.objectiveDrafts.map((d) => {
  try {
    adapter.adaptAttemptToP203(d, { id: `p200-v12-probe-${d.refs.questionId}`, sessionId: 'p200-v12-probe-session', questionRelations: {} });
    return { questionId: d.refs.questionId, ok: true, code: null };
  } catch (e) {
    return { questionId: d.refs.questionId, ok: false, code: e.code || null };
  }
});
const adaptResultsFixture = extracted.objectiveDrafts.map((d) => {
  try {
    const r = adapter.adaptAttemptToP203(d, { id: `p200-v12-probe-${d.refs.questionId}`, sessionId: 'p200-v12-probe-session', questionRelations: fixtureRelations });
    return {
      questionId: d.refs.questionId,
      ok: true,
      code: null,
      refs: r.event.refs,
      value: r.event.value,
      localOnly: r.localOnly,
      droppedUnregistered: r.droppedUnregistered,
      pendingRegistrationUsed: r.pendingRegistrationUsed
    };
  } catch (e) {
    return { questionId: d.refs.questionId, ok: false, code: e.code || null };
  }
});
const noRelFailures = adaptResultsNoRelations.filter((r) => !r.ok);
const fixtureOk = adaptResultsFixture.filter((r) => r.ok);
const fixtureBlocked = adaptResultsFixture.filter((r) => !r.ok);

const firstSubjective = extracted.subjectiveSelfEval[0];
let selfEvalRejection = null;
try {
  adapter.adaptAttemptToP203({
    kind: 'quiz_attempt',
    evidenceMode: 'self',
    at: state.attempt.submittedAt,
    refs: { questionId: firstSubjective.questionId },
    value: { self: true, correct: null, result: null }
  }, { id: 'p200-v12-self-probe', sessionId: 'p200-v12-probe-session', questionRelations: fixtureRelations });
  selfEvalRejection = { ok: true, code: null };
} catch (e) {
  selfEvalRejection = { ok: false, code: e.code || null };
}

const rawPassedProjection = (() => {
  try {
    const r = adapter.projectP209ReviewTask(state.reviewTask, { today: state.baseDate, questionRelations: fixtureRelations });
    return { ok: true, code: null, tasks: r.tasks.length, task: r.tasks[0] || null };
  } catch (e) {
    return { ok: false, code: e.code || null, message: e.message || '', tasks: 0, task: null };
  }
})();
const pendingReviewTask = extractor.makePendingReviewTask(state.reviewTask);
const pendingNoRelation = (() => {
  try {
    const r = adapter.projectP209ReviewTask(pendingReviewTask, { today: state.baseDate, questionRelations: {} });
    return { ok: true, code: null, tasks: r.tasks.length };
  } catch (e) {
    return { ok: false, code: e.code || null, tasks: 0 };
  }
})();
const pendingFixture = (() => {
  try {
    const r = adapter.projectP209ReviewTask(pendingReviewTask, { today: state.baseDate, questionRelations: fixtureRelations });
    return { ok: true, code: null, tasks: r.tasks.length, task: r.tasks[0] || null, localOnly: r.localOnly, contractNotes: r.contractNotes };
  } catch (e) {
    return { ok: false, code: e.code || null, tasks: 0, task: null, localOnly: null, contractNotes: null };
  }
})();

const reportChecks = report.checks && typeof report.checks === 'object' ? Object.values(report.checks) : [];
const liveHashes = {
  indexHtml: sha(V12 + '/index.html'),
  questionsJson: sha(V12 + '/questions.json'),
  cards: sha(V12 + '/data/method-cards-chem.json')
};
const readmeIndexHash = (readmeText.match(/`index\.html`[^\n]*`([0-9a-f]{64})`/) || [])[1] || null;
const readmeEvidenceHash = (readmeText.match(/`evidence\/runtime-evidence\.json`[^\n]*`([0-9a-f]{64})`/) || [])[1] || null;
const readmeClaimedAssertions = Number((readmeText.match(/\*\*(\d+) 项断言全过\*\*/) || [])[1] || NaN);
const statePointsToV12 = typeof stateP209.lastReceipt === 'string' && /v12|整卷闭环/.test(stateP209.lastReceipt);

const result = {
  schema: SCHEMA,
  generatedAt: cstNow(),
  title: '2026-12-30 P-200 × P-209 v12 化学 19 题整卷闭环适配只读探针（v0.1）',
  boundary: '只读探针：读 P-209 v12 隔离样板、其 runtime-evidence finalState 与 P-200 参考适配器，不改 P-209/v12/正式 v2-split/content/应用/法；不写 P-203/P-204/P-201；fixture 关系仅用于形状自检，不是 P-401 正式题关系',
  sources: {
    v12Index: meta(V12 + '/index.html'),
    v12Questions: meta(V12 + '/questions.json'),
    v12App: meta(V12 + '/app.js'),
    v12Cards: meta(V12 + '/data/method-cards-chem.json'),
    v12Report: meta(V12 + '/build-report.json'),
    v12Evidence: meta(V12 + '/evidence/runtime-evidence.json'),
    v12Readme: meta(V12 + '/README.md'),
    extractor: meta('回执/P-200/p209-v12-exam-bridge/extract-p209-v12-drafts.mjs'),
    adapter: meta('回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs')
  },
  v12Facts: {
    questionCount: questions.length,
    choiceCount: questions.filter((q) => q.kind === 'choice').length,
    subjectiveCount: questions.filter((q) => q.kind === 'subjective').length,
    totalScore: questionsDoc.totalScore,
    objectiveScore: questionsDoc.objectiveScore,
    subjectiveScore: questionsDoc.subjectiveScore,
    timeLimitSeconds: questionsDoc.timeLimitSeconds,
    storageKey,
    reportOk: report.ok === true,
    reportChecksTrue: reportChecks.filter(Boolean).length,
    reportChecksTotal: reportChecks.length,
    reportHashesMatchLive: report.hashes && report.hashes.indexHtml === liveHashes.indexHtml && report.hashes.questionsJson === liveHashes.questionsJson && report.hashes.cards === liveHashes.cards,
    evidenceSchema: evidence.schema,
    assertionsTotal: assertions.length,
    assertionsOk: assertions.filter((a) => a.ok === true).length,
    steps: Array.isArray(evidence.steps) ? evidence.steps.length : null,
    screenshots: Array.isArray(evidence.screenshots) ? evidence.screenshots.length : null,
    pageErrors: Array.isArray(evidence.pageErrors) ? evidence.pageErrors.length : null,
    consoleErrors: Array.isArray(evidence.consoleErrors) ? evidence.consoleErrors.length : null,
    finalAttempt: {
      objectiveScore: state.attempt.objectiveScore,
      objectiveMax: state.attempt.objectiveMax,
      wrongIds: state.attempt.wrongIds,
      elapsedSeconds: state.attempt.elapsedSeconds,
      autoSubmitted: state.attempt.autoSubmitted
    },
    finalReviewTask: {
      id: state.reviewTask.id,
      dueDate: state.reviewTask.dueDate,
      questionIds: state.reviewTask.questionIds,
      reasonCode: state.reviewTask.reasonCode,
      source: state.reviewTask.source,
      status: state.reviewTask.status,
      passedAt: state.reviewTask.passedAt,
      nextDue: state.reviewTask.nextDue,
      reviewAttempts: Array.isArray(state.reviewTask.reviewAttempts) ? state.reviewTask.reviewAttempts.length : null
    },
    finalSelfEval: state.selfEval,
    reflectionKeys: state.reflection ? Object.keys(state.reflection) : [],
    readme: {
      claimedAssertions: Number.isFinite(readmeClaimedAssertions) ? readmeClaimedAssertions : null,
      liveAssertions: assertions.length,
      claimedVerdict: /P209_V12_CHEM_EXAM_PASS/.test(readmeText) ? 'P209_V12_CHEM_EXAM_PASS' : null,
      readmeIndexHash,
      liveIndexHash: liveHashes.indexHtml,
      readmeEvidenceHash,
      liveEvidenceHash: sha(V12 + '/evidence/runtime-evidence.json'),
      readmeMatchesLive: readmeIndexHash === liveHashes.indexHtml && readmeEvidenceHash === sha(V12 + '/evidence/runtime-evidence.json') && readmeClaimedAssertions === assertions.length
    },
    p209StateSnapshot: {
      updatedAt: stateP209.updatedAt || null,
      lastReceipt: stateP209.lastReceipt || null,
      pointsToV12: statePointsToV12
    }
  },
  extraction: {
    counts: extracted.counts,
    objectiveWrongIds: extracted.objectiveDrafts.filter((d) => d.value.correct === false).map((d) => d.refs.questionId),
    errorTypes: extracted.attempt.errorTypes,
    subjectiveSelfEval: extracted.subjectiveSelfEval.map((s) => ({ questionId: s.questionId, rating: s.rating, parts: s.parts, p203Eligible: s.p203Eligible })),
    actionableReviewTasks: extracted.actionableReviewTasks,
    heldReviewTasks: extracted.heldReviewTasks
  },
  probes: {
    adaptNoRelations: {
      attempted: adaptResultsNoRelations.length,
      ok: adaptResultsNoRelations.filter((r) => r.ok).length,
      failed: noRelFailures.length,
      failureCodes: Array.from(new Set(noRelFailures.map((r) => r.code))),
      missingQuestionIds: noRelFailures.map((r) => r.questionId)
    },
    adaptFixtureSingleRelation: {
      fixtureOnly: true,
      fixtureQuestionId: 'GK2026-HX-01',
      attempted: adaptResultsFixture.length,
      ok: fixtureOk.length,
      blocked: fixtureBlocked.length,
      blockedCodes: Array.from(new Set(fixtureBlocked.map((r) => r.code))),
      adapted: fixtureOk[0] ? { questionId: fixtureOk[0].questionId, refs: fixtureOk[0].refs, value: fixtureOk[0].value, localOnly: fixtureOk[0].localOnly, droppedUnregistered: fixtureOk[0].droppedUnregistered, pendingRegistrationUsed: fixtureOk[0].pendingRegistrationUsed } : null
    },
    subjectiveSelfEval: {
      count: extracted.subjectiveSelfEval.length,
      eligibleForP203: extracted.subjectiveSelfEval.filter((s) => s.p203Eligible).length,
      adapterRejectsSelfWith: selfEvalRejection.code,
      simulatedProbeOk: selfEvalRejection.ok
    },
    rawPassedReviewTaskProjection: {
      statusPassed: state.reviewTask.status === 'passed',
      rawAdapterWouldProject: rawPassedProjection,
      adapterRejectsPassed: rawPassedProjection.ok === false && rawPassedProjection.code === 'E_REVIEW_STATUS',
      guardHeldByExtractor: extracted.actionableReviewTasks.length === 0 && extracted.heldReviewTasks.length === 1 && extracted.heldReviewTasks[0].heldReason === 'passed_review_must_not_requeue'
    },
    pendingReviewTaskProjection: {
      simulatedFromPassedByStatusReset: true,
      noRelations: pendingNoRelation,
      fixtureSingleRelation: {
        ok: pendingFixture.ok,
        code: pendingFixture.code,
        tasks: pendingFixture.tasks,
        p204Task: pendingFixture.task ? pendingFixture.task.p204Task : null,
        p201Item: pendingFixture.task ? pendingFixture.task.p201Item : null,
        localOnly: pendingFixture.localOnly
      }
    }
  },
  verdict: 'BLOCKED_ON_P401_RELATIONS_EXTRACTOR_READY_STATUS_GUARD_ENFORCED',
  findings: [
    `V12-01 v12 整卷 finalState 可提取 ${extracted.counts.objectiveDrafts} 条客观 quiz_attempt 草约（${extracted.counts.objectiveCorrect} 对 ${extracted.counts.objectiveWrong} 错，错题 ${JSON.stringify(extracted.objectiveDrafts.filter((d) => d.value.correct === false).map((d) => d.refs.questionId))}，客观 ${state.attempt.objectiveScore}/${state.attempt.objectiveMax}）；${extracted.counts.subjectiveSelfEval} 道主观题只有自评，不产生 quiz_attempt；草约按适配器口径把本题 score/maxScore 放 value，适配后 localOnly 保留本题 0/${extracted.objectiveDrafts.find((d) => d.value.correct === false)?.localOnly?.maxScore ?? '—'}，整卷 ${state.attempt.objectiveScore}/${state.attempt.objectiveMax} 留在提取器 attempt.localOnly，不塞进单题事件。`,
    `V12-02 真实 v12 无 P-401 化学题关系：${noRelFailures.length}/${extracted.counts.objectiveDrafts} 客观草约均以 ${JSON.stringify(Array.from(new Set(noRelFailures.map((r) => r.code))))} 被拒；仅给 HX-01 一条 fixture 占位关系时 ${fixtureOk.length}/${extracted.counts.objectiveDrafts} 可适配、${fixtureBlocked.length}/${extracted.counts.objectiveDrafts} 仍缺关系（fixture-only，不是正式题关系）。`,
    `V12-03 ${extracted.counts.subjectiveSelfEval} 道主观自评（已评 ${extracted.counts.subjectiveRated} 条、未评 ${extracted.counts.subjectiveSelfEval - extracted.counts.subjectiveRated} 条）必须留在 localOnly，不得折算客观错题或送 P-203；按 self 事件送参考适配器被 ${selfEvalRejection.code} 拒绝。`,
    `V12-04 回炉状态守卫已双层加固：适配器 projectP209ReviewTask 现在只接受 status pending/failed，把已 ${state.reviewTask.status} 的 v12 回炉任务原样传入${rawPassedProjection.ok ? `仍会投影出 ${rawPassedProjection.tasks} 个 P-204 任务` : `以 ${rawPassedProjection.code} 拒绝（${rawPassedProjection.message}）`}（${rawPassedProjection.ok ? 'GUARD-REQUIRED' : 'GUARD-ENFORCED'}）；P-200 提取器仍先按 status 过滤（仅 ${Array.from(extractor.ACTIONABLE_REVIEW_STATUSES).join('/')} 可行动），passed 任务只进 heldReviewTasks，不外送。`,
    `V12-05 把 v12 任务状态重置为 pending 的形状自检：空关系 → ${pendingNoRelation.code}；给 HX-01 fixture 关系 → ${pendingFixture.ok ? `${pendingFixture.tasks} 个 P-204 relearn（taskId ${pendingFixture.task.p204Task.taskId}、due=${pendingFixture.task.p204Task.due}、minutes=${pendingFixture.task.p204Task.minutes}、${pendingFixture.task.p204Task.reasonCode}）与 1 个 P-201 item（${pendingFixture.task.p201Item.reasonCode}/${pendingFixture.task.p201Item.source}）` : `失败 ${pendingFixture.code}`}；本地 dueDate/status/nextDue 只留 localOnly。`,
    `V12-06 以 live 证据与 build-report 为准：${assertions.filter((a) => a.ok === true).length}/${assertions.length} 断言、${reportChecks.filter(Boolean).length}/${reportChecks.length} 构建检查、report 哈希与 live 一致=${report.hashes.indexHtml === liveHashes.indexHtml && report.hashes.questionsJson === liveHashes.questionsJson && report.hashes.cards === liveHashes.cards}；README 与 live 一致=${readmeIndexHash === liveHashes.indexHtml && readmeEvidenceHash === sha(V12 + '/evidence/runtime-evidence.json') && readmeClaimedAssertions === assertions.length}（宣称 ${readmeClaimedAssertions} 项 / live ${assertions.length} 项）；状态/P-209.json updatedAt=${stateP209.updatedAt}，lastReceipt 指向 v12=${statePointsToV12}。`
  ]
};

function renderMd(p) {
  const lines = [];
  lines.push(`# ${p.title}`);
  lines.push('');
  lines.push(`- 生成：${p.generatedAt}（Asia/Shanghai）；结论：**${p.verdict}**`);
  lines.push(`- ${p.boundary}`);
  lines.push(`- 源：v12 index \`${p.sources.v12Index.sha256}\`（${p.sources.v12Index.bytes} B）、questions \`${p.sources.v12Questions.sha256}\`（${p.sources.v12Questions.bytes} B）、evidence \`${p.sources.v12Evidence.sha256}\`（${p.sources.v12Evidence.bytes} B）`);
  lines.push('');
  lines.push('## v12 事实');
  lines.push('');
  lines.push(`- ${p.v12Facts.questionCount} 题（选择 ${p.v12Facts.choiceCount} / 主观 ${p.v12Facts.subjectiveCount}），满分 ${p.v12Facts.totalScore}（客观 ${p.v12Facts.objectiveScore} + 主观 ${p.v12Facts.subjectiveScore}），限时 ${p.v12Facts.timeLimitSeconds}s；storageKey \`${p.v12Facts.storageKey}\`。`);
  lines.push(`- 构建：ok=${p.v12Facts.reportOk}，${p.v12Facts.reportChecksTrue}/${p.v12Facts.reportChecksTotal} 检查 true，report 哈希与 live 一致=${p.v12Facts.reportHashesMatchLive}。`);
  lines.push(`- 运行证据：${p.v12Facts.assertionsOk}/${p.v12Facts.assertionsTotal} 断言 ok，${p.v12Facts.steps} 步 / ${p.v12Facts.screenshots} 截图 / pageErrors ${p.v12Facts.pageErrors} / consoleErrors ${p.v12Facts.consoleErrors}。`);
  lines.push(`- 终态：客观 ${p.v12Facts.finalAttempt.objectiveScore}/${p.v12Facts.finalAttempt.objectiveMax}，错题 ${JSON.stringify(p.v12Facts.finalAttempt.wrongIds)}；本轮回炉 \`${p.v12Facts.finalReviewTask.status}\`，due ${p.v12Facts.finalReviewTask.dueDate}，passedAt ${p.v12Facts.finalReviewTask.passedAt}，nextDue ${p.v12Facts.finalReviewTask.nextDue}。`);
  lines.push(`- README 快照：宣称 ${p.v12Facts.readme.claimedAssertions} 项断言 / live ${p.v12Facts.readme.liveAssertions} 项，哈希一致=${p.v12Facts.readme.readmeMatchesLive}；P-209 状态 updatedAt ${p.v12Facts.p209StateSnapshot.updatedAt}，lastReceipt 指向 v12=${p.v12Facts.p209StateSnapshot.pointsToV12}。`);
  lines.push('');
  lines.push('## 提取与适配探针');
  lines.push('');
  lines.push(`- 提取：${p.extraction.counts.objectiveDrafts} 条客观草约（对 ${p.extraction.counts.objectiveCorrect} / 错 ${p.extraction.counts.objectiveWrong}，错题 ${JSON.stringify(p.extraction.objectiveWrongIds)}）；主观自评 ${p.extraction.counts.subjectiveSelfEval} 条（已评 ${p.extraction.counts.subjectiveRated}）；可行动回炉 ${p.extraction.counts.actionableReviewTasks}，held ${p.extraction.counts.heldReviewTasks}。`);
  lines.push(`- 空关系适配：尝试 ${p.probes.adaptNoRelations.attempted}，成功 ${p.probes.adaptNoRelations.ok}，失败 ${p.probes.adaptNoRelations.failed}，错误码 ${JSON.stringify(p.probes.adaptNoRelations.failureCodes)}。`);
  lines.push(`- HX-01 单条 fixture 关系：成功 ${p.probes.adaptFixtureSingleRelation.ok}，被拒 ${p.probes.adaptFixtureSingleRelation.blocked}（${JSON.stringify(p.probes.adaptFixtureSingleRelation.blockedCodes)}）；适配 event refs=${JSON.stringify(p.probes.adaptFixtureSingleRelation.adapted ? p.probes.adaptFixtureSingleRelation.adapted.refs : null)}，value=${JSON.stringify(p.probes.adaptFixtureSingleRelation.adapted ? p.probes.adaptFixtureSingleRelation.adapted.value : null)}。`);
  lines.push(`- 主观自评：${p.probes.subjectiveSelfEval.count} 条，可送 P-203 ${p.probes.subjectiveSelfEval.eligibleForP203} 条；self 事件适配拒绝码 \`${p.probes.subjectiveSelfEval.adapterRejectsSelfWith}\`。`);
  lines.push(`- 已 passed 回炉任务：原样调用 projectP209ReviewTask ${p.probes.rawPassedReviewTaskProjection.rawAdapterWouldProject.ok ? `仍投影 tasks=${p.probes.rawPassedReviewTaskProjection.rawAdapterWouldProject.tasks}` : `以 ${p.probes.rawPassedReviewTaskProjection.rawAdapterWouldProject.code} 拒绝（tasks=${p.probes.rawPassedReviewTaskProjection.rawAdapterWouldProject.tasks}）`}；适配器状态守卫=${p.probes.rawPassedReviewTaskProjection.adapterRejectsPassed}；提取器守卫=${p.probes.rawPassedReviewTaskProjection.guardHeldByExtractor}（held ${p.extraction.counts.heldReviewTasks}，原因 ${p.extraction.heldReviewTasks[0] ? p.extraction.heldReviewTasks[0].heldReason : '—'}）。`);
  lines.push(`- pending 形状自检：空关系 → \`${p.probes.pendingReviewTaskProjection.noRelations.code}\`；fixture 关系 → tasks=${p.probes.pendingReviewTaskProjection.fixtureSingleRelation.tasks}，P-204 taskId=${p.probes.pendingReviewTaskProjection.fixtureSingleRelation.p204Task ? p.probes.pendingReviewTaskProjection.fixtureSingleRelation.p204Task.taskId : '—'}，due=${p.probes.pendingReviewTaskProjection.fixtureSingleRelation.p204Task ? p.probes.pendingReviewTaskProjection.fixtureSingleRelation.p204Task.due : '—'}，P-201 reasonCode=${p.probes.pendingReviewTaskProjection.fixtureSingleRelation.p201Item ? p.probes.pendingReviewTaskProjection.fixtureSingleRelation.p201Item.reasonCode : '—'}，source=${p.probes.pendingReviewTaskProjection.fixtureSingleRelation.p201Item ? p.probes.pendingReviewTaskProjection.fixtureSingleRelation.p201Item.source : '—'}。`);
  lines.push('');
  lines.push('## findings');
  lines.push('');
  for (const f of p.findings) lines.push(`- ${f}`);
  lines.push('');
  lines.push('## 边界');
  lines.push('');
  lines.push('- P-200 只读探针：不改 P-209 v12 / 正式 v2-split / content / 应用 / 法；不写 P-203/P-204/P-201；未生成任何真实任务。');
  lines.push('- fixture 关系只测形状，不是 P-401 正式题关系；正式接线须等 P-401 补化学 19 题关系。passed 任务已由适配器 E_REVIEW_STATUS 与提取器 heldReviewTasks 双层守住，不会重复投影回炉。');
  lines.push('');
  return lines.join('\n') + '\n';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = JSON.stringify(result, null, 2) + '\n';
  const md = renderMd(result);
  fs.writeFileSync(rel(path.join('回执/P-200/p209-v12-exam-bridge', OUT_JSON)), json, 'utf8');
  fs.writeFileSync(rel(path.join('回执/P-200/p209-v12-exam-bridge', OUT_MD)), md, 'utf8');
  console.log(`WROTE ${OUT_JSON} (${Buffer.byteLength(json)} bytes) / ${OUT_MD} (${Buffer.byteLength(md)} bytes)`);
  console.log(`SNAPSHOT questions=${result.v12Facts.questionCount} assertions=${result.v12Facts.assertionsOk}/${result.v12Facts.assertionsTotal} drafts=${result.extraction.counts.objectiveDrafts} wrong=${result.extraction.counts.objectiveWrong} noRel=${result.probes.adaptNoRelations.failed}/${result.probes.adaptNoRelations.attempted} fixtureOk=${result.probes.adaptFixtureSingleRelation.ok} rawPassedTasks=${result.probes.rawPassedReviewTaskProjection.rawAdapterWouldProject.tasks} rawPassedCode=${result.probes.rawPassedReviewTaskProjection.rawAdapterWouldProject.code} guardEnforced=${result.probes.rawPassedReviewTaskProjection.adapterRejectsPassed} held=${result.extraction.counts.heldReviewTasks} verdict=${result.verdict}`);
}
