import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const rel = (p) => path.join(root, p);
const readText = (p) => fs.readFileSync(rel(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex');
const meta = (p) => ({ path: p, bytes: fs.statSync(rel(p)).size, sha256: sha(p) });
const GENERATED_AT = '2026-12-31T07:55:00+08:00';

const extractor = await import(pathToFileURL(rel('回执/P-200/p209-v15-v16-exam-bridge/extract-p209-v15-v16-drafts.mjs')).href);
const adapter = await import(pathToFileURL(rel('回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs')).href);

const CONFIGS = {
  v15: {
    id: 'v15',
    code: 'V15',
    label: '英语 67 题',
    subject: 'YY',
    dir: '回执/P-209/隔离试跑/v15-英语67题整卷闭环',
    cards: 'data/method-cards-yy.json',
    storageKey: 'p209-v15-en-exam-state-v1',
    passToken: 'P209_V15_EN_EXAM_PASS',
    receiptPattern: /英语|v15/i,
    fixtureQuestionId: 'GK2026-YY-01',
    fixtureUnit: 'FIXTURE-YY-01-UNIT',
    fixtureReviewUnit: 'FIXTURE-YY-REVIEW-UNIT',
    outJson: '20261231-P200-P209v15英语整卷适配探针.json',
    outMd: '20261231-P200-P209v15英语整卷适配探针.md',
    expected: {
      questionCount: 67,
      kinds: { choice: 55, fill: 10, essay: 2 },
      objectiveDrafts: 65,
      objectiveCorrect: 59,
      objectiveWrong: 6,
      wrongIds: ['GK2026-YY-01', 'GK2026-YY-21', 'GK2026-YY-35', 'GK2026-YY-40', 'GK2026-YY-41', 'GK2026-YY-56'],
      subjectiveSelfEval: 2,
      subjectiveRated: 2,
      totalScore: 150,
      objectiveScore: 110,
      subjectiveScore: 40,
      timeLimitSeconds: 7200,
      reportChecks: 29,
      assertions: 62,
      steps: 10,
      screenshots: 8,
      finalObjectiveScore: 98.5,
      finalObjectiveMax: 110,
      reviewMinutes: 18,
      fixtureMaxScore: 1.5
    }
  },
  v16: {
    id: 'v16',
    code: 'V16',
    label: '语文 22 题',
    subject: 'YW',
    dir: '回执/P-209/隔离试跑/v16-语文22题整卷闭环',
    cards: 'data/method-cards-yw.json',
    storageKey: 'p209-v16-yw-exam-state-v1',
    passToken: 'P209_V16_YW_EXAM_PASS',
    receiptPattern: /语文|v16/i,
    fixtureQuestionId: 'GK2026-YW-01',
    fixtureUnit: 'FIXTURE-YW-01-UNIT',
    fixtureReviewUnit: 'FIXTURE-YW-REVIEW-UNIT',
    outJson: '20261231-P200-P209v16语文整卷适配探针.json',
    outMd: '20261231-P200-P209v16语文整卷适配探针.md',
    expected: {
      questionCount: 22,
      kinds: { choice: 9, short: 11, duanju: 1, essay: 1 },
      objectiveDrafts: 10,
      objectiveCorrect: 6,
      objectiveWrong: 4,
      wrongIds: ['GK2026-YW-01', 'GK2026-YW-10', 'GK2026-YW-15', 'GK2026-YW-19'],
      subjectiveSelfEval: 12,
      subjectiveRated: 3,
      totalScore: 150,
      objectiveScore: 30,
      subjectiveScore: 120,
      timeLimitSeconds: 9000,
      reportChecks: 26,
      assertions: 64,
      steps: 12,
      screenshots: 9,
      finalObjectiveScore: 18,
      finalObjectiveMax: 30,
      reviewMinutes: 12,
      fixtureMaxScore: 3
    }
  }
};

function fixtureRelation(questionId, subject, unitId) {
  return {
    questionId,
    subject,
    secId: unitId,
    typeId: `${unitId}-TYPE`,
    level: 'A',
    unitId
  };
}

function buildProbe(cfg, stateP209) {
  const V = cfg.dir;
  const questionsDoc = readJson(V + '/questions.json');
  const report = readJson(V + '/build-report.json');
  const evidence = readJson(V + '/evidence/runtime-evidence.json');
  const appText = readText(V + '/app.js');
  const readmeText = readText(V + '/README.md');
  const questions = Array.isArray(questionsDoc.questions) ? questionsDoc.questions : [];
  const state = evidence.finalState;
  const assertions = Array.isArray(evidence.assertions) ? evidence.assertions : [];
  const storageKey = (appText.match(/const STORAGE_KEY = '([^']+)'/) || [])[1] || null;
  const extracted = extractor.extractP209V15V16Drafts({ state, questions, profile: cfg.id });
  const kinds = {};
  for (const q of questions) kinds[q.kind] = (kinds[q.kind] || 0) + 1;

  const fixtureRelations = {
    [cfg.fixtureQuestionId]: fixtureRelation(cfg.fixtureQuestionId, cfg.subject, cfg.fixtureUnit)
  };
  const adaptResultsNoRelations = extracted.objectiveDrafts.map((d) => {
    try {
      adapter.adaptAttemptToP203(d, { id: `p200-${cfg.id}-probe-${d.refs.questionId}`, sessionId: `p200-${cfg.id}-probe-session`, questionRelations: {} });
      return { questionId: d.refs.questionId, ok: true, code: null };
    } catch (e) {
      return { questionId: d.refs.questionId, ok: false, code: e.code || null };
    }
  });
  const adaptResultsFixture = extracted.objectiveDrafts.map((d) => {
    try {
      const r = adapter.adaptAttemptToP203(d, { id: `p200-${cfg.id}-probe-${d.refs.questionId}`, sessionId: `p200-${cfg.id}-probe-session`, questionRelations: fixtureRelations });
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
    }, { id: `p200-${cfg.id}-self-probe`, sessionId: `p200-${cfg.id}-probe-session`, questionRelations: fixtureRelations });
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
  const reviewFixtureRelations = {};
  for (const qid of state.reviewTask.questionIds) {
    reviewFixtureRelations[qid] = fixtureRelation(qid, cfg.subject, cfg.fixtureReviewUnit);
  }
  const pendingFixture = (() => {
    try {
      const r = adapter.projectP209ReviewTask(pendingReviewTask, { today: state.baseDate, questionRelations: reviewFixtureRelations });
      return { ok: true, code: null, tasks: r.tasks.length, task: r.tasks[0] || null, localOnly: r.localOnly, contractNotes: r.contractNotes };
    } catch (e) {
      return { ok: false, code: e.code || null, tasks: 0, task: null, localOnly: null, contractNotes: null };
    }
  })();

  const reportChecks = report.checks && typeof report.checks === 'object' ? Object.values(report.checks) : [];
  const liveHashes = {
    indexHtml: sha(V + '/index.html'),
    questionsJson: sha(V + '/questions.json'),
    cards: sha(V + '/' + cfg.cards)
  };
  const readmeIndexHash = (readmeText.match(/`index\.html`[^\n]*`([0-9a-f]{64})`/) || [])[1] || null;
  const readmeEvidenceHash = (readmeText.match(/`evidence\/runtime-evidence\.json`[^\n]*`([0-9a-f]{64})`/) || [])[1] || null;
  const readmeAssertionsMatch = readmeText.match(/\*\*(\d+)(?:\/(\d+))? 断言/);
  const readmeClaimedAssertions = readmeAssertionsMatch ? Number(readmeAssertionsMatch[1]) : NaN;
  const statePointsToThis = typeof stateP209.lastReceipt === 'string' && cfg.receiptPattern.test(stateP209.lastReceipt);

  const result = {
    schema: 'shouzhong/p200/p209-v15v16-exam-probe/v0.1',
    profile: cfg.id,
    generatedAt: GENERATED_AT,
    title: `2026-12-31 P-200 × P-209 ${cfg.id} ${cfg.label}整卷闭环适配只读探针（v0.1）`,
    boundary: `只读探针：读 P-209 ${cfg.id} 隔离样板、其 runtime-evidence finalState 与 P-200 参考适配器，不改 P-209/${cfg.id}/正式 v2-split/content/应用/法；不写 P-203/P-204/P-201；fixture 关系仅用于形状自检，不是 P-401 正式题关系`,
    sources: {
      [`${cfg.id}Index`]: meta(V + '/index.html'),
      [`${cfg.id}Questions`]: meta(V + '/questions.json'),
      [`${cfg.id}App`]: meta(V + '/app.js'),
      [`${cfg.id}Cards`]: meta(V + '/' + cfg.cards),
      [`${cfg.id}Report`]: meta(V + '/build-report.json'),
      [`${cfg.id}Evidence`]: meta(V + '/evidence/runtime-evidence.json'),
      [`${cfg.id}Readme`]: meta(V + '/README.md'),
      extractor: meta('回执/P-200/p209-v15-v16-exam-bridge/extract-p209-v15-v16-drafts.mjs'),
      adapter: meta('回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs')
    },
    [`${cfg.id}Facts`]: {
      questionCount: questions.length,
      kinds,
      choiceCount: questions.filter((q) => q.kind === 'choice').length,
      fillCount: questions.filter((q) => q.kind === 'fill').length,
      duanjuCount: questions.filter((q) => q.kind === 'duanju').length,
      shortCount: questions.filter((q) => q.kind === 'short').length,
      essayCount: questions.filter((q) => q.kind === 'essay').length,
      subjectiveCount: questions.filter((q) => !['choice', 'fill', 'duanju'].includes(q.kind)).length,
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
        claimedVerdict: readmeText.includes(cfg.passToken) ? cfg.passToken : null,
        readmeIndexHash,
        liveIndexHash: liveHashes.indexHtml,
        readmeEvidenceHash,
        liveEvidenceHash: sha(V + '/evidence/runtime-evidence.json'),
        readmeMatchesLive: readmeIndexHash === liveHashes.indexHtml && readmeEvidenceHash === sha(V + '/evidence/runtime-evidence.json') && readmeClaimedAssertions === assertions.length
      },
      p209StateSnapshot: {
        updatedAt: stateP209.updatedAt || null,
        lastReceipt: stateP209.lastReceipt || null,
        pointsToThis: statePointsToThis
      }
    },
    extraction: {
      objectiveKinds: Array.from(new Set(extracted.objectiveDrafts.map((d) => d.localOnly.questionKind))),
      counts: extracted.counts,
      objectiveWrongIds: extracted.objectiveDrafts.filter((d) => d.value.correct === false).map((d) => d.refs.questionId),
      errorTypes: extracted.attempt.errorTypes,
      subjectiveSelfEval: extracted.subjectiveSelfEval.map((s) => ({ questionId: s.questionId, kind: s.kind, rating: s.rating, parts: s.parts, p203Eligible: s.p203Eligible })),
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
        fixtureQuestionId: cfg.fixtureQuestionId,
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
    findings: []
  };

  const wrongDrafts = extracted.objectiveDrafts.filter((d) => d.value.correct === false);
  const adapted = result.probes.adaptFixtureSingleRelation.adapted;
  const firstWrong = wrongDrafts[0];
  const pending = result.probes.pendingReviewTaskProjection.fixtureSingleRelation;
  result.findings = [
    `${cfg.code}-01 ${cfg.id} 整卷 finalState 可提取 ${extracted.counts.objectiveDrafts} 条客观 quiz_attempt 草约（含题型 ${result.extraction.objectiveKinds.join('/')}；对 ${extracted.counts.objectiveCorrect} / 错 ${extracted.counts.objectiveWrong}，错题 ${JSON.stringify(result.extraction.objectiveWrongIds)}，客观 ${state.attempt.objectiveScore}/${state.attempt.objectiveMax}）；${extracted.counts.subjectiveSelfEval} 道主观题只有自评（已评 ${extracted.counts.subjectiveRated}），不产生 quiz_attempt；草约按适配器口径把本题 score/maxScore 放 value，适配后 localOnly 保留本题 ${firstWrong.value.score}/${firstWrong.value.maxScore}，整卷 ${state.attempt.objectiveScore}/${state.attempt.objectiveMax} 留在提取器 attempt.localOnly，不塞进单题事件。`,
    `${cfg.code}-02 真实 ${cfg.id} 无 P-401 ${cfg.subject} 题关系：${noRelFailures.length}/${extracted.counts.objectiveDrafts} 客观草约均以 ${JSON.stringify(Array.from(new Set(noRelFailures.map((r) => r.code))))} 被拒；仅给 ${cfg.fixtureQuestionId} 一条 fixture 占位关系时 ${fixtureOk.length}/${extracted.counts.objectiveDrafts} 可适配、${fixtureBlocked.length}/${extracted.counts.objectiveDrafts} 仍缺关系（fixture-only，不是正式题关系）。`,
    `${cfg.code}-03 ${extracted.counts.subjectiveSelfEval} 道主观自评（已评 ${extracted.counts.subjectiveRated} 条、未评 ${extracted.counts.subjectiveSelfEval - extracted.counts.subjectiveRated} 条）必须留在 localOnly，不得折算客观错题或送 P-203；按 self 事件送参考适配器被 ${selfEvalRejection.code} 拒绝。`,
    `${cfg.code}-04 回炉状态守卫已双层加固：适配器 projectP209ReviewTask 现在只接受 status pending/failed，把已 ${state.reviewTask.status} 的 ${cfg.id} 回炉任务原样传入${rawPassedProjection.ok ? `仍会投影出 ${rawPassedProjection.tasks} 个 P-204 任务` : `以 ${rawPassedProjection.code} 拒绝（${rawPassedProjection.message}）`}（${rawPassedProjection.ok ? 'GUARD-REQUIRED' : 'GUARD-ENFORCED'}）；P-200 提取器仍先按 status 过滤（仅 ${Array.from(extractor.ACTIONABLE_REVIEW_STATUSES).join('/')} 可行动），passed 任务只进 heldReviewTasks，不外送。`,
    `${cfg.code}-05 把 ${cfg.id} 任务状态重置为 pending 的形状自检：空关系 → ${pendingNoRelation.code}；给 ${state.reviewTask.questionIds.length} 道错题 fixture 关系 → ${pending.ok ? `${pending.tasks} 个 P-204 relearn（taskId ${pending.p204Task.taskId}、due=${pending.p204Task.due}、minutes=${pending.p204Task.minutes}、${pending.p204Task.reasonCode}）与 1 个 P-201 item（${pending.p201Item.reasonCode}/${pending.p201Item.source}）` : `失败 ${pending.code}`}；本地 dueDate/status/nextDue 只留 localOnly。`,
    `${cfg.code}-06 以 live 证据与 build-report 为准：${assertions.filter((a) => a.ok === true).length}/${assertions.length} 断言、${reportChecks.filter(Boolean).length}/${reportChecks.length} 构建检查、report 哈希与 live 一致=${result[`${cfg.id}Facts`].reportHashesMatchLive}；README 与 live 一致=${result[`${cfg.id}Facts`].readme.readmeMatchesLive}（宣称 ${Number.isFinite(readmeClaimedAssertions) ? readmeClaimedAssertions : '—'} 项 / live ${assertions.length} 项）；状态/P-209.json updatedAt=${stateP209.updatedAt}，lastReceipt 指向 ${cfg.id}=${statePointsToThis}。`
  ];
  return result;
}

function renderMd(p, cfg) {
  const facts = p[`${cfg.id}Facts`];
  const lines = [];
  lines.push(`# ${p.title}`);
  lines.push('');
  lines.push(`- 生成：${p.generatedAt}（Asia/Shanghai）；结论：**${p.verdict}**`);
  lines.push(`- ${p.boundary}`);
  lines.push(`- 源：${cfg.id} index \`${p.sources[`${cfg.id}Index`].sha256}\`（${p.sources[`${cfg.id}Index`].bytes} B）、questions \`${p.sources[`${cfg.id}Questions`].sha256}\`（${p.sources[`${cfg.id}Questions`].bytes} B）、evidence \`${p.sources[`${cfg.id}Evidence`].sha256}\`（${p.sources[`${cfg.id}Evidence`].bytes} B）`);
  lines.push('');
  lines.push(`## ${cfg.id} 事实`);
  lines.push('');
  lines.push(`- ${facts.questionCount} 题（${Object.entries(facts.kinds).map(([k, v]) => `${k} ${v}`).join(' / ')}），满分 ${facts.totalScore}（客观 ${facts.objectiveScore} + 主观 ${facts.subjectiveScore}），限时 ${facts.timeLimitSeconds}s；storageKey \`${facts.storageKey}\`。`);
  lines.push(`- 构建：ok=${facts.reportOk}，${facts.reportChecksTrue}/${facts.reportChecksTotal} 检查 true，report 哈希与 live 一致=${facts.reportHashesMatchLive}。`);
  lines.push(`- 运行证据：${facts.assertionsOk}/${facts.assertionsTotal} 断言 ok，${facts.steps} 步 / ${facts.screenshots} 截图 / pageErrors ${facts.pageErrors} / consoleErrors ${facts.consoleErrors}。`);
  lines.push(`- 终态：客观 ${facts.finalAttempt.objectiveScore}/${facts.finalAttempt.objectiveMax}，错题 ${JSON.stringify(facts.finalAttempt.wrongIds)}；本轮回炉 \`${facts.finalReviewTask.status}\`，due ${facts.finalReviewTask.dueDate}，passedAt ${facts.finalReviewTask.passedAt}，nextDue ${facts.finalReviewTask.nextDue}。`);
  lines.push(`- README 快照：宣称 ${facts.readme.claimedAssertions} 项断言 / live ${facts.readme.liveAssertions} 项，哈希一致=${facts.readme.readmeMatchesLive}；P-209 状态 updatedAt ${facts.p209StateSnapshot.updatedAt}，lastReceipt 指向 ${cfg.id}=${facts.p209StateSnapshot.pointsToThis}。`);
  lines.push('');
  lines.push('## 提取与适配探针');
  lines.push('');
  lines.push(`- 提取：${p.extraction.counts.objectiveDrafts} 条客观草约（题型 ${p.extraction.objectiveKinds.join('/')}；对 ${p.extraction.counts.objectiveCorrect} / 错 ${p.extraction.counts.objectiveWrong}，错题 ${JSON.stringify(p.extraction.objectiveWrongIds)}）；主观自评 ${p.extraction.counts.subjectiveSelfEval} 条（已评 ${p.extraction.counts.subjectiveRated}）；可行动回炉 ${p.extraction.counts.actionableReviewTasks}，held ${p.extraction.counts.heldReviewTasks}。`);
  lines.push(`- 空关系适配：尝试 ${p.probes.adaptNoRelations.attempted}，成功 ${p.probes.adaptNoRelations.ok}，失败 ${p.probes.adaptNoRelations.failed}，错误码 ${JSON.stringify(p.probes.adaptNoRelations.failureCodes)}。`);
  lines.push(`- ${cfg.fixtureQuestionId} 单条 fixture 关系：成功 ${p.probes.adaptFixtureSingleRelation.ok}，被拒 ${p.probes.adaptFixtureSingleRelation.blocked}（${JSON.stringify(p.probes.adaptFixtureSingleRelation.blockedCodes)}）；适配 event refs=${JSON.stringify(p.probes.adaptFixtureSingleRelation.adapted ? p.probes.adaptFixtureSingleRelation.adapted.refs : null)}，value=${JSON.stringify(p.probes.adaptFixtureSingleRelation.adapted ? p.probes.adaptFixtureSingleRelation.adapted.value : null)}。`);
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
  lines.push(`- P-200 只读探针：不改 P-209 ${cfg.id} / 正式 v2-split / content / 应用 / 法；不写 P-203/P-204/P-201；未生成任何真实任务。`);
  lines.push(`- fixture 关系只测形状，不是 P-401 正式题关系；正式接线须等 P-401 补 ${cfg.subject} 整卷题关系。passed 任务已由适配器 E_REVIEW_STATUS 与提取器 heldReviewTasks 双层守住，不会重复投影回炉。`);
  lines.push('');
  return lines.join('\n') + '\n';
}

const stateP209 = readJson('状态/P-209.json');
for (const cfg of Object.values(CONFIGS)) {
  const result = buildProbe(cfg, stateP209);
  const json = JSON.stringify(result, null, 2) + '\n';
  const md = renderMd(result, cfg);
  fs.writeFileSync(rel(path.join('回执/P-200/p209-v15-v16-exam-bridge', cfg.outJson)), json, 'utf8');
  fs.writeFileSync(rel(path.join('回执/P-200/p209-v15-v16-exam-bridge', cfg.outMd)), md, 'utf8');
  console.log(`WROTE ${cfg.outJson} (${Buffer.byteLength(json)} bytes) / ${cfg.outMd} (${Buffer.byteLength(md)} bytes)`);
  console.log(`SNAPSHOT ${cfg.id} questions=${result[`${cfg.id}Facts`].questionCount} assertions=${result[`${cfg.id}Facts`].assertionsOk}/${result[`${cfg.id}Facts`].assertionsTotal} objective=${result.extraction.counts.objectiveDrafts} wrong=${result.extraction.counts.objectiveWrong} noRel=${result.probes.adaptNoRelations.failed}/${result.probes.adaptNoRelations.attempted} fixtureOk=${result.probes.adaptFixtureSingleRelation.ok} held=${result.extraction.counts.heldReviewTasks} verdict=${result.verdict}`);
}
