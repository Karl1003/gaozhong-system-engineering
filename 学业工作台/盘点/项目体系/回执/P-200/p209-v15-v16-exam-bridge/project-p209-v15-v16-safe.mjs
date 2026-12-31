import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractP209V15V16Drafts, ACTIONABLE_REVIEW_STATUSES, PROFILES } from './extract-p209-v15-v16-drafts.mjs';
import { adaptAttemptToP203, projectP209ReviewTask } from '../p209-interface-adapter/adapter-p209-interface.mjs';

export const SCHEMA = 'shouzhong/p200/p209-v15v16-safe-projection/v0.1';

const pad2 = (n) => String(n).padStart(2, '0');

export function projectExamSafe({
  state,
  questions,
  questionRelations = {},
  today,
  href = '',
  sessionId = 'p200-exam-dryrun',
  eventIdPrefix = 'p200-exam-dryrun',
  profile = 'v15',
  examId,
  storageKey
} = {}) {
  if (typeof today !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(today)) {
    const e = new Error('today 必须为 YYYY-MM-DD');
    e.code = 'E_TODAY';
    throw e;
  }
  if (typeof sessionId !== 'string' || sessionId.length === 0) {
    const e = new Error('sessionId 必须非空');
    e.code = 'E_SESSION';
    throw e;
  }
  const questionList = Array.isArray(questions) ? questions : questions?.questions;
  const extracted = extractP209V15V16Drafts({ state, questions: questionList, profile, examId, storageKey });
  const adapted = [];
  const adaptedRejected = [];
  extracted.objectiveDrafts.forEach((draft, index) => {
    const questionId = draft.refs.questionId;
    try {
      const result = adaptAttemptToP203(draft, {
        id: `${eventIdPrefix}-${pad2(index + 1)}-${questionId}`,
        sessionId,
        questionRelations,
        today,
        href
      });
      adapted.push({ questionId, ...result });
    } catch (e) {
      adaptedRejected.push({ questionId, code: e.code || 'E_UNKNOWN', message: e.message });
    }
  });

  const reviewTasks = [];
  const reviewRejected = [];
  for (const task of extracted.actionableReviewTasks) {
    if (!ACTIONABLE_REVIEW_STATUSES.has(task.status)) {
      reviewRejected.push({ id: task.id ?? null, code: 'E_REVIEW_STATUS', message: `非可行动状态：${String(task.status)}` });
      continue;
    }
    try {
      const projected = projectP209ReviewTask(task, { today, href, questionRelations });
      for (const t of projected.tasks) {
        reviewTasks.push({
          reviewTaskId: task.id ?? null,
          reviewTaskStatus: task.status,
          p204Task: t.p204Task,
          p201Item: t.p201Item
        });
      }
    } catch (e) {
      reviewRejected.push({ id: task.id ?? null, code: e.code || 'E_UNKNOWN', message: e.message });
    }
  }

  const relationRejects = adaptedRejected.filter((r) => r.code === 'E_QUESTION_RELATION').length;
  const otherRejects = adaptedRejected.length - relationRejects;
  let verdict = 'OBJECTIVE_PROJECTION_OK';
  if (relationRejects > 0) verdict = 'BLOCKED_ON_P401_RELATIONS';
  else if (otherRejects > 0) verdict = 'BLOCKED_BY_OTHER_ERRORS';

  const held = extracted.heldReviewTasks;
  return {
    schema: SCHEMA,
    profile: extracted.profile,
    baseDate: state.baseDate ?? null,
    today,
    storageKey: extracted.storageKey,
    dryRun: true,
    boundary: 'P-200 只读投影演练：不写 P-203/P-204/P-201，不写 P-209；事件 id 为 dry-run 合成，真实接入须由 append 存储提供 id；fixture 关系不是 P-401 正式题关系。',
    verdict,
    objective: {
      attempted: extracted.objectiveDrafts.length,
      adapted: adapted.length,
      rejected: adaptedRejected.length,
      rejectedByCode: adaptedRejected.reduce((acc, r) => { acc[r.code] = (acc[r.code] || 0) + 1; return acc; }, {}),
      events: adapted,
      rejections: adaptedRejected
    },
    subjectiveSelfEval: {
      count: extracted.subjectiveSelfEval.length,
      p203Eligible: 0,
      items: extracted.subjectiveSelfEval
    },
    review: {
      actionable: extracted.actionableReviewTasks.length,
      held: held.length,
      heldReasons: held.map((t) => ({ id: t.id ?? null, status: t.status, heldReason: t.heldReason })),
      projected: reviewTasks.length,
      tasks: reviewTasks,
      rejected: reviewRejected
    },
    localOnlyAttempt: extracted.attempt
  };
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--json') out.json = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else if (a === '--profile') out.profile = argv[++i];
    else if (a === '--state') out.state = argv[++i];
    else if (a === '--questions') out.questions = argv[++i];
    else if (a === '--relations') out.relations = argv[++i];
    else if (a === '--today') out.today = argv[++i];
    else if (a === '--out') out.out = argv[++i];
    else if (a === '--session-id') out.sessionId = argv[++i];
    else if (a === '--id-prefix') out.idPrefix = argv[++i];
    else if (a === '--exam-id') out.examId = argv[++i];
    else if (a === '--storage-key') out.storageKey = argv[++i];
  }
  return out;
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(path.resolve(p), 'utf8'));
}

export function loadStateForProjection(raw) {
  if (raw && typeof raw === 'object' && raw.state && typeof raw.state === 'object') return raw.state;
  if (raw && typeof raw === 'object' && raw.finalState && typeof raw.finalState === 'object') return raw.finalState;
  return raw;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.state || !args.questions) {
    console.log('用法：node project-p209-v15-v16-safe.mjs --profile v15|v16 --state <整卷 finalState/evidence JSON> --questions <questions.json> [--relations <map.json>] [--today YYYY-MM-DD] [--out <report.json>] [--json] [--session-id <id>] [--id-prefix <prefix>] [--exam-id <examId>] [--storage-key <localStorageKey>]');
    process.exit(args.help ? 0 : 1);
  }
  try {
    const profile = args.profile || 'v15';
    if (!PROFILES[profile]) throw new Error('profile 必须为 v15 或 v16');
    const state = loadStateForProjection(readJson(args.state));
    const questions = readJson(args.questions);
    const relations = args.relations ? readJson(args.relations) : {};
    const today = args.today || state.baseDate || '2026-12-30';
    const report = projectExamSafe({
      state,
      questions,
      questionRelations: relations,
      today,
      sessionId: args.sessionId || `p200-${profile}-dryrun`,
      eventIdPrefix: args.idPrefix || `p200-${profile}-dryrun`,
      profile,
      examId: args.examId,
      storageKey: args.storageKey
    });
    if (args.out) {
      fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
      fs.writeFileSync(path.resolve(args.out), JSON.stringify(report, null, 2) + '\n', 'utf8');
    }
    if (args.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`EXAM_SAFE_PROJECTION profile=${report.profile} verdict=${report.verdict} objective=${report.objective.adapted}/${report.objective.attempted} rejected=${report.objective.rejected} reviewActionable=${report.review.actionable} reviewHeld=${report.review.held} reviewProjected=${report.review.projected} subjectiveLocalOnly=${report.subjectiveSelfEval.count}`);
    }
  } catch (e) {
    console.error(`EXAM_SAFE_PROJECTION_ERROR ${e.code || ''} ${e.message}`.trim());
    process.exit(1);
  }
}
