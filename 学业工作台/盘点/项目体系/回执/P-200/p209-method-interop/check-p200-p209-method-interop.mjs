import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildPackage, SCHEMA } from './build-p200-p209-method-interop.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '../../..');
const workbench = path.resolve(projectRoot, '../..');
const repo = path.resolve(workbench, '..');
const abs = (p) => (p.startsWith('content/') ? path.join(workbench, p) : p.startsWith('学业工作台/') ? path.join(repo, p) : path.join(projectRoot, p));
const readText = (p) => fs.readFileSync(abs(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(abs(p))).digest('hex');

const JSON_NAME = '20261230-P200-P209做题方法论接口包.json';
const MD_NAME = '20261230-P200-P209做题方法论接口说明.md';
const base = '回执/P-200/p209-method-interop';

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
const run = (args) => spawnSync(process.execPath, [path.join(here, 'lookup-p200-p209-method.mjs'), ...args], { cwd: repo, encoding: 'utf8', timeout: 60000 });

for (const f of ['build-p200-p209-method-interop.mjs', 'lookup-p200-p209-method.mjs', JSON_NAME, MD_NAME]) {
  check(`产物存在 ${f}`, fs.existsSync(path.join(here, f)), `${base}/${f}`);
}

const pkg = readJson(`${base}/${JSON_NAME}`);
const md = readText(`${base}/${MD_NAME}`);
check('接口包 schema 固定', pkg.schema === SCHEMA, pkg.schema);
check('接口包日期固定', pkg.date === '2026-12-30', pkg.date);
check('边界：不写 P-209、不改 content/应用', pkg.boundary && pkg.boundary.p209Write === false && pkg.boundary.contentReadOnly === true && /不是正式题级映射/.test(pkg.boundary.status || ''), '');

const s = pkg.summary;
check('P-206 方法卡总数 825 且与 meta 一致', s.p206ExamStructured.totalRecords === 825 && s.p206ExamStructured.metaTotalRecords === 825 && pkg.p206MethodIndex.length === 825, `${s.p206ExamStructured.totalRecords}`);
check('P-206 分科计数正确', JSON.stringify(s.p206ExamStructured.bySubject) === JSON.stringify({ 语文: 46, 数学: 76, 英语: 68, 物理: 363, 化学: 15, 生物: 251, 未分科: 6 }), JSON.stringify(s.p206ExamStructured.bySubject));
check('P-206 字段覆盖计数正确', JSON.stringify(s.p206ExamStructured.fieldCoverage) === JSON.stringify({ angles: 825, steps: 812, template: 812, pitfalls: 825, motherQuestions: 825, examples: 633 }), JSON.stringify(s.p206ExamStructured.fieldCoverage));
check('P-206 缺失原因计数正确（steps 13、examples 192）', s.p206ExamStructured.missingReasonCounts.stepsMissingReason === 13 && s.p206ExamStructured.missingReasonCounts.examplesMissingReason === 192 && s.p206ExamStructured.missingReasonCounts.pitfallsMissingReason === 0 && s.p206ExamStructured.missingReasonCounts.motherQuestionsMissingReason === 0, JSON.stringify(s.p206ExamStructured.missingReasonCounts));
check('P-206 审核状态全为待核', s.p206ExamStructured.reviewStatuses['待核'] === 825 && Object.keys(s.p206ExamStructured.reviewStatuses).length === 1, JSON.stringify(s.p206ExamStructured.reviewStatuses));

check('exam-chain 仅 2 技能/1 路径/1 意图示例', s.examChain.counts.skills === 2 && s.examChain.counts.paths === 1 && s.examChain.counts.intents === 1, JSON.stringify(s.examChain.counts));
check('exam-chain 示例题号唯一且为 QJ-SX-FX-031-37', s.examChain.questionIds.length === 1 && s.examChain.questionIds[0] === 'QJ-SX-FX-031-37', s.examChain.questionIds.join(','));
check('exam-chain 全为 example 状态', s.examChain.statuses.example === 4 && Object.keys(s.examChain.statuses).length === 1, JSON.stringify(s.examChain.statuses));

check('需求映射 5 条且含判据/工具/挂载', pkg.conceptMapping.length === 5 && pkg.conceptMapping.map((x) => x.id).join(',') === 'M1,M2,M3,M4,M5' && /题级映射 0/.test(pkg.conceptMapping[3].fit), '');
check('方法论条目草案存在且标注非正式契约', /不是正式契约/.test(pkg.suggestedMethodCardDraft.note || '') && Array.isArray(pkg.suggestedMethodCardDraft.shape.criteria) && Array.isArray(pkg.suggestedMethodCardDraft.shape.steps), '');

const card = pkg.sampleCard;
check('样例 SX-GN-030 交集运算字段完整', card && card.methodId === 'P206-EXAM-0267' && card.name === '交集运算' && card.steps.length === 2 && card.pitfalls.length === 4 && card.reviewStatus === '待核' && /数轴/.test(card.template), card ? card.cardId : 'none');

check('题级探针 9 题、已确认映射 0、候选均未接受', pkg.questionProbe.length === 9 && s.p209QuestionProbe.verifiedQuestionSkillMappings === 0 && pkg.questionProbe.every((q) => q.candidatesAccepted === false && q.verifiedSkillRefs.length === 0), `hitQuestions=${s.p209QuestionProbe.candidateOnlyHitQuestions}`);
check('题级探针保留候选但不硬配', pkg.questionProbe.find((q) => q.questionId === 'GK2026-SX-03').nameSubstringCandidates.some((c) => c.cardId === 'SX-GN-006') && /不得写成正式题级映射/.test(pkg.questionProbe.find((q) => q.questionId === 'GK2026-SX-03').note || ''), '');

let pinsOk = 0;
for (const p of pkg.sourcePins || []) {
  if (fs.existsSync(abs(p.path)) && sha256(p.path) === p.sha256) pinsOk += 1;
}
check('内容源 pin 全部存在且哈希一致（不硬 pin  P-209 活文件）', pinsOk === pkg.sourcePins.length && pinsOk >= 14, `${pinsOk}/${pkg.sourcePins.length}`);
check('P-209 探针快照已登记且不参与硬 pin', Array.isArray(pkg.p209EvidenceSnapshot) && pkg.p209EvidenceSnapshot.length === 3 && pkg.p209EvidenceSnapshot.every((x) => /快照/.test(x.note || '') && /不作硬 pin/.test(x.note || '')), '');

const rebuilt = buildPackage();
const rebuiltJson = JSON.stringify(rebuilt.pkg, null, 2) + '\n';
const rebuiltMd = rebuilt.md.endsWith('\n') ? rebuilt.md : rebuilt.md + '\n';
check('重建 JSON 字节与落盘一致（确定性）', rebuiltJson === readText(`${base}/${JSON_NAME}`), `bytes=${Buffer.byteLength(rebuiltJson)}`);
check('重建 MD 字节与落盘一致（确定性）', rebuiltMd === md, `bytes=${Buffer.byteLength(rebuiltMd)}`);

for (const phrase of ['825 条知识卡', 'reviewStatus 全为 `待核`', '已确认题级映射 **0** 个', '不是正式题级映射', 'SX-GN-030', '交集运算']) {
  check(`说明含关键口径「${phrase}」`, md.includes(phrase), '');
}

const rStats = run(['--stats']);
check('lookup --stats exit 0 且 825', rStats.status === 0 && /"totalRecords": 825/.test(rStats.stdout || ''), `exit=${rStats.status}`);
const rCard = run(['--cardId', 'SX-GN-030']);
check('lookup --cardId SX-GN-030 exit 0 且命中交集运算/步骤/待核', rCard.status === 0 && /"name": "交集运算"/.test(rCard.stdout || '') && /数轴/.test(rCard.stdout || '') && /"reviewStatus": "待核"/.test(rCard.stdout || ''), `exit=${rCard.status}`);
const rQ = run(['--question', 'GK2026-SX-03']);
check('lookup --question GK2026-SX-03 输出 accepted=false 且候选未确认', rQ.status === 0 && /"accepted": false/.test(rQ.stdout || '') && /"candidatesAccepted": false/.test(rQ.stdout || ''), `exit=${rQ.status}`);
const rKw = run(['--subject', '数学', '--keyword', '交集', '--limit', '5']);
check('lookup 关键词查询命中交集运算', rKw.status === 0 && /交集运算/.test(rKw.stdout || ''), `exit=${rKw.status}`);

console.log(lines.join('\n'));
console.log(`RESULT ${failures.length === 0 ? 'PASS' : 'FAIL'} ${passed}/${passed + failures.length}`);
if (failures.length > 0) {
  console.error(`FAILED: ${failures.join(' | ')}`);
  process.exit(1);
}
