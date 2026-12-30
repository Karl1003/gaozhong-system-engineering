import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const jsonPath = path.join(here, '20261230-P200-P209最小补丁包接入审查.json');
const mdPath = path.join(here, '20261230-P200-P209最小补丁包接入审查.md');
let pass = 0;
let fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) {
    pass += 1;
    console.log(`PASS ${name}`);
  } else {
    fail += 1;
    console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`);
  }
};
const j = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const md = fs.readFileSync(mdPath, 'utf8');

check('schema v0.2 + generatedAt ISO', j.schema === 'shouzhong/p200/p209-v2split-patch-review/v0.2' && /^2026-12-30T\d{2}:\d{2}:\d{2}\+08:00$/.test(j.generatedAt || ''), j.schema);
check('边界声明：只读审查、不写 P-209/v2-split', /只读审阅/.test(j.boundary) && /不写 P-209/.test(j.boundary) && /不改 v2-split/.test(j.boundary));
check('设计稿存在、6554 B、sha256 2c9c8696…、designOnly', j.design.exists === true && j.design.bytes === 6554 && /^2c9c8696[0-9a-f]{56}$/.test(j.design.sha256) && j.design.designOnly === true, JSON.stringify({ bytes: j.design.bytes, sha: j.design.sha256 }));
check('v2-split baseline v5.1 + index 11,617,712 B + sha 一致', j.v2split.version === 'v5.1' && j.v2split.indexFile.exists === true && j.v2split.indexFile.bytes === 11617712 && /^[0-9a-f]{64}$/.test(j.v2split.indexFile.sha256), JSON.stringify({ version: j.v2split.version, bytes: j.v2split.indexFile.bytes }));
check('4 模块均新增未落盘且设计稿均提到', j.modules.length === 4 && j.modules.every((m) => m.exists === false && m.mentionedInDesign === true), JSON.stringify(j.modules.map((m) => m.exists)));
check('4 插入文件均存在且 sha 非空', j.insertionFiles.length === 4 && j.insertionFiles.every((f) => f.exists === true && /^[0-9a-f]{64}$/.test(f.sha256 || '')), j.insertionFiles.map((f) => f.exists).join(','));
check('4 源码锚点存在 + 五区 tab=5 + 路径表达式/组合/编排函数存在', j.v2split.anchors.overviewZoneId === true && j.v2split.anchors.overviewGridClass === true && j.v2split.anchors.todayZoneId === true && j.v2split.anchors.selfcheckId === true && j.v2split.anchors.overviewCardIds.includes('p2-ov-card-subjects') && j.v2split.anchors.fiveTabs === 5 && j.v2split.anchors.composeHasRenderClientScript === true && j.v2split.anchors.composeHasRenderBackupEvents === true && j.v2split.anchors.orchestratorHasBuildPreview === true && j.v2split.anchors.pathsWorkspaceExpr === true, JSON.stringify(j.v2split.anchors));
check('v8 19题/150分/客观73/主观77/14客观/5主观/19 sourceHtml/5 rubric', j.v8.actualQuestions === 19 && j.v8.questionCount === 19 && j.v8.totalScore === 150 && j.v8.objectiveScore === 73 && j.v8.subjectiveScore === 77 && j.v8.objectiveCountActual === 14 && j.v8.subjectiveCountActual === 5 && j.v8.sourceHtmlShaCount === 19 && j.v8.subjectiveWithRubric === 5 && j.v8.idsAllSequential === true, JSON.stringify({ q: j.v8.actualQuestions, src: j.v8.sourceHtmlShaCount }));
check('v8 scoringModes 四类计数', JSON.stringify(j.v8.scoringModes) === JSON.stringify({ 'single-exact': 8, 'multi-partial-v1': 3, 'fill-normalized': 3, 'self-eval': 5 }), JSON.stringify(j.v8.scoringModes));
check('v8 schema p209-v6-real-exam-sample/v1', j.v8.schema === 'p209-v6-real-exam-sample/v1', j.v8.schema);
check('P-200 adapter schema + 6 键信封', j.p200Adapter.schema === 'shouzhong/p200/p209-adapter-reference/v0.1' && JSON.stringify(j.p200Adapter.envelopeKeys) === JSON.stringify(['id', 'ts', 'kind', 'refs', 'value', 'sessionId']), j.p200Adapter.schema);
check('adapter probes 7/7 ok', j.p200Adapter.probes.length === 7 && j.p200Adapter.probes.every((p) => p.ok === true), JSON.stringify(j.p200Adapter.probes.map((p) => `${p.id}:${p.ok}`)));
const p = Object.fromEntries(j.p200Adapter.probes.map((x) => [x.id, x.value]));
check('v8 客观错题 fixture 适配 P-203 成功且 localOnly 留 examId/score/maxScore', p['objective-v8-attempt-to-p203'].validated === true && p['objective-v8-attempt-to-p203'].refs.evidenceMode === 'auto' && p['objective-v8-attempt-to-p203'].value.self === false && p['objective-v8-attempt-to-p203'].value.result === 'wrong' && p['objective-v8-attempt-to-p203'].localOnly.examId === 'GK2026-SX' && p['objective-v8-attempt-to-p203'].localOnly.score === 36 && p['objective-v8-attempt-to-p203'].localOnly.maxScore === 41, JSON.stringify(p['objective-v8-attempt-to-p203']));
check('缺题关系拒绝 E_QUESTION_RELATION', p['missing-relation-rejected'].expectedError === true && p['missing-relation-rejected'].code === 'E_QUESTION_RELATION', JSON.stringify(p['missing-relation-rejected']));
check('主观 self 不进 auto：E_SELF_FALSE', p['subjective-not-auto-rejected'].expectedError === true && p['subjective-not-auto-rejected'].code === 'E_SELF_FALSE', JSON.stringify(p['subjective-not-auto-rejected']));
check('reviewTask 投影：P-204 relearn / P-201 dueQueue / localOnly 留 p209-v8-exam', p['review-task-projection'].tasksCount === 1 && p['review-task-projection'].sourceEnumOk === true && p['review-task-projection'].p204Task.source === 'relearn' && p['review-task-projection'].p201Item.source === 'dueQueue' && p['review-task-projection'].localOnly.source === 'p209-v8-exam', JSON.stringify(p['review-task-projection']));
check('F-DUE-07 探针：P-204 due=today(2026-12-30)，本地 dueDate=2026-12-31 只留 localOnly，P-201 source=dueQueue', p['review-task-today-due'].dueSeparated === true && p['review-task-today-due'].p204Due === '2026-12-30' && p['review-task-today-due'].localDueDate === '2026-12-31' && p['review-task-today-due'].localNextDue === '2027-01-02' && p['review-task-today-due'].p201Source === 'dueQueue' && p['review-task-today-due'].localSource === 'p209-v8-exam', JSON.stringify(p['review-task-today-due']));
check('F-EVENT-06 探针：P-203 信封顶层 evidenceMode 被拒绝', p['envelope-top-level-evidenceMode-rejected'].expectedError === true, JSON.stringify(p['envelope-top-level-evidenceMode-rejected']));
check('findings 17 条：required-fix 8（主 4 + 子高优 4）+ advisory 3 + verified 6', j.findings.length === 17 && j.findings.filter((f) => f.severity === 'required-fix-before-patch').length === 8 && j.findings.filter((f) => f.severity === 'subagent-advisory').length === 3 && j.findings.filter((f) => f.severity === 'verified').length === 6 && ['F-PATH-01', 'F-V8-02', 'F-ADAPTER-02', 'F-ACCEPT-01', 'F-RENDER-02', 'F-ROOT-03', 'F-EVENT-06', 'F-DUE-07'].every((id) => j.findings.some((f) => f.id === id && f.severity === 'required-fix-before-patch')), JSON.stringify(j.findings.map((f) => `${f.id}:${f.severity}`)));
check('子智能体复核合并：CONDITIONAL_PASS_WITH_GAPS、F01—F08 全在、映射 8 条', j.subagentReview && j.subagentReview.verdict.code === 'CONDITIONAL_PASS_WITH_GAPS' && j.subagentReview.findings.length === 8 && j.subagentMapping.length === 8 && j.subagentReview.meta.exists === true && /p209-patch-design-review\/review\.json$/.test(j.subagentReview.meta.path), j.subagentReview ? JSON.stringify({ verdict: j.subagentReview.verdict.code, findings: j.subagentReview.findings.length, mapping: j.subagentMapping.length }) : 'missing');
check('子智能体关键事实落到 J/F：renderWorkbench 未解构 examCardHtml、无 p2-exam-root、report 无 examPatch/checks、内部检查无 examPatch', j.v2split.anchors.renderWorkbenchHasExamCardHtml === false && j.v2split.anchors.battleHasExamRoot === false && j.v2split.anchors.reportSrcHasExamPatch === false && j.v2split.anchors.reportJsonHasExamPatch === false && j.v2split.anchors.reportJsonHasChecks === false && j.v2split.anchors.scanSymbolsAbsent === true, JSON.stringify(j.v2split.anchors));
check('子复核 F08 题型描述已更正：Q1—Q8 单选/Q9—Q11 多选/Q12—Q14 填空/Q15—Q19 解答', j.subagentCorrections && j.subagentCorrections.length === 1 && j.subagentCorrections[0].subId === 'F08' && /Q1—Q8 单选/.test(j.subagentCorrections[0].v8Actual) && /Q9—Q11 多选/.test(j.subagentCorrections[0].v8Actual) && j.findings.find((f) => f.id === 'F-QTYPE-08')?.mappedFrom === 'subagent:F08(corrected)' && /Q9—Q11 多选/.test(j.findings.find((f) => f.id === 'F-QTYPE-08')?.title || ''), JSON.stringify(j.subagentCorrections));
check('F-PATH-01 指出 workspace 相对前缀缺失并给正确路径', /盘点\/项目体系\/回执\/P-209\/隔离试跑\/v8-数学19题整卷\/questions\.json/.test(JSON.stringify(j.findings.find((f) => f.id === 'F-PATH-01'))) && /学业工作台/.test(JSON.stringify(j.findings.find((f) => f.id === 'F-PATH-01'))), '');
check('8 条 P-200 最小合入闸门 G1—G8', j.p200MinimumGates.length === 8 && j.p200MinimumGates.map((g) => g.id).join(',') === 'G1,G2,G3,G4,G5,G6,G7,G8', j.p200MinimumGates.map((g) => g.id).join(','));
check('结论：baseline 兼容 true、requiredFix 8、readyForPatchImplementation false', j.verdict.designBaselineCompatible === true && j.verdict.requiredFixCount === 8 && j.verdict.readyForPatchImplementation === false, JSON.stringify(j.verdict));
for (const phrase of ['只读接入审查', '设计稿可进入隔离补丁实现', '路径少了 v2-split workspace 前缀', 'F-PATH-01', 'F-V8-02', 'F-ADAPTER-02', 'F-ACCEPT-01', 'F-RENDER-02', 'F-ROOT-03', 'F-EVENT-06', 'F-DUE-07', 'CONDITIONAL_PASS_WITH_GAPS', '子智能体独立复核', 'P209_V2SPLIT_PATCH_PASS', 'P-204 relearn', 'P-201 dueQueue', 'P-200 不给 P-209 验收', '0 行/0 题']) {
  check(`MD 含关键口径「${phrase}」`, md.includes(phrase));
}
console.log(`RESULT ${fail === 0 ? 'PASS' : 'FAIL'} ${pass}/${pass + fail}`);
process.exit(fail === 0 ? 0 : 1);
