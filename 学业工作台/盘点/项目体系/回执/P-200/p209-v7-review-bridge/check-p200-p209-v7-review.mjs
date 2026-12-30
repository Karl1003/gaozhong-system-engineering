import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const jsonPath = path.join(here, '20261230-P200-P209v7回顾校准接口探针.json');
const mdPath = path.join(here, '20261230-P200-P209v7回顾校准接口探针.md');
const j = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const md = fs.readFileSync(mdPath, 'utf8');
let pass = 0;
let fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) { pass += 1; console.log(`PASS ${name}`); }
  else { fail += 1; console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`); }
};
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex');

check('schema v0.1 + generatedAt ISO', j.schema === 'shouzhong/p200/p209-v7-review-bridge/v0.1' && /^2026-12-30T\d{2}:\d{2}:\d{2}\+08:00$/.test(j.generatedAt || ''), j.schema);
check('边界：只读探针、fixture 仅测试样例、不写 P-209/content/应用', /只读探针/.test(j.boundary) && /fixture 关系仅测试样例/.test(j.boundary) && /不写 P-209/.test(j.boundary));
check('源哈希 live 一致（v7 index/app/template/data + 适配器 + 适配器自测）', j.sources.v7Index.sha256 === sha('回执/P-209/隔离试跑/v7-做题方法论/index.html') && j.sources.v7App.sha256 === sha('回执/P-209/隔离试跑/v7-做题方法论/app.js') && j.sources.v7Template.sha256 === sha('回执/P-209/隔离试跑/v7-做题方法论/template.html') && j.sources.v7Data.sha256 === sha('回执/P-209/隔离试跑/v7-做题方法论/data/method-cards-math.json') && j.sources.adapter.sha256 === sha('回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs'));
check('v7 事实：pack schema v0.5 / 19 卡 / 19 题 / REVIEW_KEY / 8 errorType / 逐卡 review 0', j.v7Facts.packSchema === 'p209/method-pack/v0.5' && j.v7Facts.cards === 19 && j.v7Facts.questions === 19 && j.v7Facts.reviewKey === 'p209-v7-review-v1' && j.v7Facts.errorTypeOptions.length === 8 && j.v7Facts.errorTypeOptions.includes('无错（回顾通过）') && j.v7Facts.errorTypeOptions.includes('漏选（部分得分）') && j.v7Facts.reviewFieldOnPackCards === 0, JSON.stringify(j.v7Facts));
check('记录形状：cardId 为键 / 无 questionId/sessionId/evidenceMode/score / at 为 date-only', j.recordShape.key.startsWith('M-SX-') && j.recordShape.resolvedQuestionId.startsWith('GK2026-SX-') && j.recordShape.atIsDateOnly === true && j.v7Facts.hasQuestionIdInRecord === false && j.v7Facts.hasSessionIdInRecord === false && j.v7Facts.hasEvidenceModeInRecord === false && j.v7Facts.hasObjectiveScoreInRecord === false && j.recordShape.recordKeys.join(',') === 'errorType,thought,rule,nextAction,status,at', JSON.stringify(j.recordShape));
check('队列投影：19/19 cardId→questionId 可解析；fixture 关系 3/19；缺 16 条', j.queueProjection.totalCards === 19 && j.queueProjection.cardToQuestionResolved === 19 && j.queueProjection.p401RelationResolvedUsingFixture === 3 && j.queueProjection.p401RelationMissingUsingFixture === 16 && j.queueProjection.fixtureOnly === true, JSON.stringify(j.queueProjection));
const wf = j.probes.withFixtureRelation;
check('带 fixture 关系探针成功：P-204 due=today/source=relearn/unitId=SX-4-4；P-201 R2/dueQueue；本地 dueDate/nextDue 进 localOnly', wf.ok === true && wf.p204Task?.due === '2026-12-30' && wf.p204Task?.source === 'relearn' && wf.p204Task?.unitId === 'SX-4-4' && wf.p204Task?.taskId === 'SX-4-4-relearn' && wf.p201Item?.reasonCode === 'R2' && wf.p201Item?.source === 'dueQueue' && wf.localOnly?.dueDate === '2026-12-31' && wf.localOnly?.nextDue === '2027-01-02' && wf.localOnly?.status === 'pending' && wf.localOnly?.source === 'p209-v7-review-v1', JSON.stringify(wf));
check('缺题关系探针 E_QUESTION_RELATION；passed/空队列探针 E_LOCAL_QUESTION_IDS', j.probes.withoutRelation.ok === false && j.probes.withoutRelation.error === 'E_QUESTION_RELATION' && j.probes.passedOrEmptyQueue.ok === false && j.probes.passedOrEmptyQueue.error === 'E_LOCAL_QUESTION_IDS', JSON.stringify(j.probes));
check('findings：5 条 = blocker 1 + adapter-gap 1 + boundary-ok 2 + info 1；结论 CONDITIONAL_PASS_WITH_GAPS / ready false / localOnly safe', j.findings.length === 5 && j.findings.filter((f) => f.severity === 'blocker-before-projection').length === 1 && j.findings.filter((f) => f.severity === 'adapter-gap').length === 1 && j.findings.filter((f) => f.severity === 'boundary-ok').length === 2 && j.findings.filter((f) => f.severity === 'info').length === 1 && j.findings.map((f) => f.id).join(',') === 'V7-KEY-01,V7-REL-02,V7-LOCAL-03,V7-SCORE-04,V7-PACK-05' && j.summary.verdict === 'CONDITIONAL_PASS_WITH_GAPS' && j.summary.readyForProjection === false && j.summary.safeLocalOnly === true, JSON.stringify(j.summary));
check('投影规则 5 条含 passed 不入回炉、cardId→questionId→P-401、due=today、回顾非 quiz_attempt', j.projectionRules.length === 5 && /passed 不进入/.test(j.projectionRules[0]) && /cardId→questionId/.test(j.projectionRules[1]) && /due 取 context\.today/.test(j.projectionRules[2]) && /不是 quiz_attempt/.test(j.projectionRules[4]));
for (const phrase of ['状态：**CONDITIONAL_PASS_WITH_GAPS**', 'cardId 为键', '缺 **16** 条', 'E_QUESTION_RELATION', '不是 quiz_attempt', '边界与下一步']) {
  check(`MD 含关键口径「${phrase}」`, md.includes(phrase));
}

console.log(`RESULT ${fail === 0 ? 'PASS' : 'FAIL'} ${pass}/${pass + fail}`);
process.exit(fail === 0 ? 0 : 1);
