import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const jsonPath = path.join(here, '20261230-P200专题互通能力查询台.json');
const mdPath = path.join(here, '20261230-P200专题互通能力查询台.md');
const cliPath = path.join(here, 'lookup-p200-topic-interconnect.mjs');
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
const runCli = (...args) => {
  const r = spawnSync(process.execPath, [cliPath, ...args], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  return { status: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
};

check('schema v0.4 + generatedAt ISO', j.schema === 'shouzhong/p200/topic-interop-console/v0.4' && /^2026-12-30T\d{2}:\d{2}:\d{2}\+08:00$/.test(j.generatedAt || ''), j.schema);
check('边界声明：只读汇总、不写 201-210、P-209 独立只读', /只读汇总/.test(j.boundary) && /不写 P-201—P-210/.test(j.boundary) && /P-209 为独立应试专项/.test(j.boundary));
check('汇总：8 专题/6 总线/13 路由/端到端 0/13/六科 0/6/10 共用键/67 缺口', j.summary.topicsTotal === 8 && j.summary.busesTotal === 6 && j.summary.routesTotal === 13 && j.summary.routesEndToEndReady === 0 && j.summary.sixSubjectsTotal === 6 && j.summary.sixSubjectsReady === 0 && j.summary.sharedKeysTotal === 10 && j.summary.gapsTotal === 67, JSON.stringify(j.summary));
check('状态缺失 0 + 状态回执缺失 0', j.summary.liveStatesMissing.length === 0 && j.summary.liveStateReceiptMissing.length === 0, JSON.stringify(j.summary));
check('8 个专题卡：P-201..P-210 中 8 个（无 P-202/P-207），P-209 标外部', j.topics.length === 8 && j.topics.map((t) => t.id).join(',') === 'P-201,P-203,P-204,P-205,P-206,P-208,P-210,P-209' && /外部专题/.test(j.topics.find((t) => t.id === 'P-209').ownership), j.topics.map((t) => t.id).join(','));
check('每专题有状态/提供/消费/缺口/入出路由', j.topics.every((t) => t.status && Array.isArray(t.provides) && Array.isArray(t.consumes) && Array.isArray(t.gaps) && Array.isArray(t.incomingRoutes) && Array.isArray(t.outgoingRoutes)));
check('P-209 卡：live state 21:52 + v10 生物回执 + Q6 open + 历史 v7/v9 + v8 36 断言/multi-partial-v1 + v10 34 断言/17 检查/22 卡 + v8适配器 14/14 + 60 draft/0 verified + 设计稿 required-fix 8 条', /最小补丁包/.test(j.p209.q6) && j.p209.stateUpdatedAt === '2026-12-30T21:52:00+08:00' && j.p209.lastReceipt === '回执/P-209/20261230-应试专项冲刺-生物22题方法卡与v8适配器.md' && j.p209.v7.verdict === 'P209_V7_METHOD_RUNTIME_PASS' && j.p209.v7.fifthStepImplemented === true && j.p209.v7.packSchema === 'p209/method-pack/v0.5' && j.p209.v7.buildChecks === 12 && j.p209.v7.buildChecksAllTrue === true && j.p209.v7.assertions === 29 && j.p209.v7.stepsRun === 6 && j.p209.v7.screenshots === 5 && j.p209.v7.runtimeEvidence.passed === 29 && j.p209.v7.runtimeEvidence.failed === 0 && j.p209.v9.verdict === 'P209_V9_CHEM_METHOD_RUNTIME_PASS' && j.p209.v9.cards === 19 && j.p209.v9.toolChoices === 76 && j.p209.v9.draft === 19 && j.p209.v9.verified === 0 && j.p209.v9.buildChecks === 14 && j.p209.v9.buildChecksAllTrue === true && j.p209.v9.assertions === 30 && j.p209.v9.passed === 30 && j.p209.v9.failed === 0 && j.p209.v9.stepsRun === 6 && j.p209.v9.screenshots === 6 && j.p209.v9.pageErrors === 0 && j.p209.v9.consoleErrors === 0 && j.p209.v9.reviewKey === 'p209-v9-chem-review-v1' && j.p209.v9.reviewKeyInPage === true && j.p209.v9.mhchem === true && j.p209.v9.autoGradingLoop === false && j.p209.v9.mergedIntoSplit === false && j.p209.v9.sourceFiles.cards.sha256 === 'fd4b2014dc96c086614c639bda485ef7cb99e01b44fa3891caf2a7878ff061d5' && /^[a-f0-9]{64}$/.test(j.p209.v9.sourceFiles.runtimeEvidence.sha256 || '') && j.p209.v10.verdict === 'P209_V10_BIO_METHOD_RUNTIME_PASS' && j.p209.v10.packSchema === 'p209/method-pack/v0.5' && j.p209.v10.cards === 22 && j.p209.v10.toolChoices === 88 && j.p209.v10.cardSchema === 'p209/method-card/v0.2' && j.p209.v10.draft === 22 && j.p209.v10.verified === 0 && j.p209.v10.reviewObjectCards === 22 && j.p209.v10.reviewObjectDraft === 22 && j.p209.v10.buildChecks === 17 && j.p209.v10.buildChecksAllTrue === true && j.p209.v10.assertions === 34 && j.p209.v10.passed === 34 && j.p209.v10.failed === 0 && j.p209.v10.stepsRun === 6 && j.p209.v10.screenshots === 8 && j.p209.v10.pageErrors === 0 && j.p209.v10.consoleErrors === 0 && j.p209.v10.progressKey === 'p209-v10-bio-progress-v1' && j.p209.v10.reviewKey === 'p209-v10-bio-review-v1' && j.p209.v10.metricsKey === 'p209-v10-bio-metrics-v1' && j.p209.v10.metricsFields.join(',') === 'firstToolMs,firstToolCorrect,firstToolName,attempts,wrongTools' && j.p209.v10.autoGradingLoop === false && j.p209.v10.mergedIntoSplit === false && j.p209.v10.sourceFiles.cards.sha256 === '742fcf1bf12868e355eadc3b58e0fde1061b3d029677b88b20113584a4fb4975' && j.p209.v10.sourceFiles.index.sha256 === 'a06104bf3ded175dc816324490e74799185dccf28edfc91c886c8e445617e075' && j.p209.v10.sourceFiles.runtimeEvidence.sha256 === 'ad730cd44fc1f1adc5341271d7485183f7cde34520046ed22a946825ad34babf' && j.p209.v8Adapter.verdict === 'P209_V8_P200_ADAPTER_PASS' && j.p209.v8Adapter.passed === 14 && j.p209.v8Adapter.total === 14 && j.p209.v8Adapter.objectiveCount === 14 && j.p209.v8Adapter.adaptedCount === 3 && j.p209.v8Adapter.rejectedCount === 11 && j.p209.v8Adapter.fullProjectionRejected === 'E_QUESTION_RELATION' && j.p209.v8Adapter.fixtureOnly === true && j.p209.v8Adapter.sourceFiles.evidence.sha256 === '2bba0a2520b0b4eb03b0690e853f3bcb3eebdd20dbaca35ba432ff2917b920c0' && j.p209.v8.verdict === 'P209_V8_FULLPAPER_PASS' && j.p209.v8.assertions === '36' && j.p209.v8.multiPartialRule === true && j.p209.v8.questions === 19 && j.p209.v8.mergedIntoSplit === false && j.p209.methodCards.total === 60 && j.p209.methodCards.draft === 60 && j.p209.methodCards.verified === 0 && j.p209.methodCards.math.total === 19 && j.p209.methodCards.chem.total === 19 && j.p209.methodCards.chem.toolChoices === 76 && j.p209.methodCards.bio.total === 22 && j.p209.methodCards.bio.toolChoices === 88 && j.p209.methodCards.bio.reviewObjectCards === 22 && j.p209.patchDesign.requiredFixCount === 8 && j.p209.patchDesign.designOnly === true && j.p209.patchDesign.findings.some((f) => f.id === 'F-PATH-01' && f.severity === 'required-fix-before-patch') && j.p209.patchDesign.findings.some((f) => f.id === 'F-RENDER-02' && f.severity === 'required-fix-before-patch'), JSON.stringify({ state: j.p209.stateUpdatedAt, q6: j.p209.q6, v10: j.p209.v10, adapter: j.p209.v8Adapter }));
check('P-209 回执事实：历史 v7 五步落地=true/其余 140 题=true；v9 化学 19 卡=true/无化学自动判分闭环=true/mhchem=true；最新 v10 生物 22 卡=true/埋点=true/review 对象=true；v8 适配器 14/14=true/fixture-only=true；补丁仍只有设计稿=true', j.p209.receiptFacts.historicalV7FiveStep === true && j.p209.receiptFacts.historicalV7FifthStepPage === true && j.p209.receiptFacts.historicalV7Remaining140 === true && j.p209.receiptFacts.historicalV9Chem === true && j.p209.receiptFacts.v9Chem19Cards === true && j.p209.receiptFacts.v9NoChemAutoLoop === true && j.p209.receiptFacts.v9Mhchem === true && j.p209.receiptFacts.latestReceiptIsV10Bio === true && j.p209.receiptFacts.v10Bio22Cards === true && j.p209.receiptFacts.v10Metrics === true && j.p209.receiptFacts.v10ReviewObject === true && j.p209.receiptFacts.v8Adapter14 === true && j.p209.receiptFacts.v8AdapterFixtureOnly === true && j.p209.v7.fifthStepImplemented === true && j.p209.v7.perCardReviewFieldsAdded === false && j.p209.receiptFacts.multiPartialFixed === true && j.p209.docs.outlineV02Exists === true && j.p209.docs.quickCardV03Exists === true && j.p209.docs.evidenceV01Exists === true && j.p209.docs.fiveStepImplementedInPage === true && j.p209.receiptFacts.remaining140Cards === true && j.p209.receiptFacts.noPatchCode === true && j.p209.receiptFacts.remainingSubjects.join(',') === '英语 67,语文 22,物理 14（答案待核且缺第 7 题）', JSON.stringify(j.p209.receiptFacts));
check('共用键 10 个：subject/unitId/questionId/examId/cardId/taskId/source/evidenceMode/methodologyStatus/reviewStatus', j.sharedKeys.length === 10 && j.sharedKeys.map((k) => k.key).join(',') === 'subject,unitId,questionId,examId,cardId,taskId,source,evidenceMode,methodologyStatus,reviewStatus', j.sharedKeys.map((k) => k.key).join(','));
check('questionId 键含 P-401 关系约束与 E_QUESTION_RELATION', /P-401/.test(j.sharedKeys.find((k) => k.key === 'questionId').constraint) && /E_QUESTION_RELATION/.test(j.sharedKeys.find((k) => k.key === 'questionId').constraint));
check('source 键：P-204 relearn / P-201 dueQueue / p209-v8-exam localOnly 禁止写枚举', /relearn/.test(j.sharedKeys.find((k) => k.key === 'source').values.join(' ')) && /dueQueue/.test(j.sharedKeys.find((k) => k.key === 'source').values.join(' ')) && /p209-v8-exam/.test(j.sharedKeys.find((k) => k.key === 'source').constraint));
check('evidenceMode 键：只接 auto、self 抛 E_SELF_FALSE', /auto/.test(j.sharedKeys.find((k) => k.key === 'evidenceMode').constraint) && /E_SELF_FALSE/.test(j.sharedKeys.find((k) => k.key === 'evidenceMode').constraint));
check('6 条总线 + B6 关联 R12；13 路由', j.buses.length === 6 && JSON.stringify(j.buses.find((b) => b.id === 'B6').relatedRoutes) === JSON.stringify(['R12']) && j.routes.length === 13 && j.routes.every((r) => r.endToEndReady === false), JSON.stringify(j.buses.map((b) => b.id)));
check('六科 6 条全 NOT_READY', j.sixSubjects.length === 6 && j.sixSubjects.every((s) => s.releaseVerdict === 'NOT_READY'));
check('缺口包含 patch-review 8 条 required-fix、v9 缺口与 v10 缺口', j.gaps.some((g) => g.scope === 'patch-review' && /F-PATH-01/.test(g.text) && /F-ACCEPT-01/.test(g.text) && /F-RENDER-02/.test(g.text) && /F-EVENT-06/.test(g.text)) && j.gaps.some((g) => g.scope === 'v9-review-bridge' && /化学 19 题方法卡/.test(g.text)) && j.gaps.some((g) => g.scope === 'v10-bio-metrics' && /生物 22 题方法卡/.test(g.text) && /p209-v10-bio-metrics-v1/.test(g.text)));
for (const phrase of ['专题能力卡', '跨专题共用键与口径表', '六条能力总线', '专题互通路由', '六科首学互通矩阵', 'P-209 独立应试专项查询卡', '缺口清单', 'lookup-p200-topic-interconnect.mjs', '不是各专题正式状态/验收']) {
  check(`MD 含关键口径「${phrase}」`, md.includes(phrase));
}
const s = runCli('--stats');
check('CLI --stats exit 0 + 关键计数 + P-209 设计稿 required-fix=8 + v7 五步 29 断言 + v9 30 断言/14 检查 + v10 34 断言/17 检查 + v8 适配器 14/14', s.status === 0 && /专题 8 \/ 总线 6 \/ 路由 13 \/ 端到端 Ready 0\/13/.test(s.out) && /共用键 10/.test(s.out) && /P-209：.*最小补丁包/.test(s.out) && /required-fix=8/.test(s.out) && /v7 五步=true/.test(s.out) && /29 断言/.test(s.out) && /v9 化学=P209_V9_CHEM_METHOD_RUNTIME_PASS 30 断言\/14 检查/.test(s.out) && /v10 生物=P209_V10_BIO_METHOD_RUNTIME_PASS 34 断言\/17 检查/.test(s.out) && /v8 适配器=P209_V8_P200_ADAPTER_PASS 14\/14/.test(s.out), s.out.slice(0, 500));
const t = runCli('--topic', 'P-209');
check('CLI --topic P-209 exit 0 + 21:52 状态 + 历史 v7 29 断言/6 步/5 截图 + v9 30 断言/6 步/6 截图/14 检查/19 卡/76 工具 + v10 34 断言/6 步/8 截图/17 检查/22 卡/88 工具/22 review 对象 + v8 适配器 14/14 + 设计稿 F-PATH-01/F-RENDER-02 + v8 36 断言/60 draft', t.status === 0 && /state\.updatedAt=2026-12-30T21:52:00\+08:00/.test(t.out) && /生物22题方法卡与v8适配器/.test(t.out) && /五步落地=true/.test(t.out) && /29 断言\/6 步\/5 截图/.test(t.out) && /P209_V9_CHEM_METHOD_RUNTIME_PASS 30 断言\/6 步\/6 截图/.test(t.out) && /14 项构建检查全 true=true/.test(t.out) && /19 卡\/76 工具选项/.test(t.out) && /mhchem=true/.test(t.out) && /P209_V10_BIO_METHOD_RUNTIME_PASS 34 断言\/6 步\/8 截图/.test(t.out) && /17 项构建检查全 true=true/.test(t.out) && /22 卡\/88 工具选项/.test(t.out) && /review 对象=22（status=draft 22）/.test(t.out) && /metrics=p209-v10-bio-metrics-v1/.test(t.out) && /P209_V8_P200_ADAPTER_PASS 14\/14/.test(t.out) && /fixture-only=true/.test(t.out) && /自动判分闭环=false/.test(t.out) && /multi-partial-v1=true/.test(t.out) && /F-PATH-01/.test(t.out) && /F-RENDER-02/.test(t.out) && /required-fix=8/.test(t.out) && /36 断言\/19 题/.test(t.out) && /draft=19\/verified=0/.test(t.out) && /draft=60\/verified=0/.test(t.out), t.out.slice(0, 900));
const r = runCli('--route', 'R12');
check('CLI --route R12 exit 0 + handoff-index-ready + 25 文件', r.status === 0 && /handoff-index-ready/.test(r.out) && /files=25/.test(r.out), r.out.slice(0, 300));
const k = runCli('--key', 'questionId');
check('CLI --key questionId exit 0 + P-401 关系 + GK2026-SX-19', k.status === 0 && /P-401/.test(k.out) && /GK2026-SX-19/.test(k.out), k.out.slice(0, 300));
const b = runCli('--bus', 'B6');
check('CLI --bus B6 exit 0 + 应试专项承接总线 + R12', b.status === 0 && /应试专项承接总线/.test(b.out) && /相关路由：R12/.test(b.out), b.out.slice(0, 300));
const g = runCli('--gaps', 'P-209');
check('CLI --gaps P-209 exit 0 + patch-review 缺口', g.status === 0 && /F-PATH-01/.test(g.out), g.out.slice(0, 300));
const q = runCli('--search', '回炉');
check('CLI --search 回炉 exit 0 + 命中 topic/route', q.status === 0 && /\[topic\] P-204/.test(q.out) && /\[route\]/.test(q.out), q.out.slice(0, 300));
const h = runCli('--help');
check('CLI --help exit 0 + 用法', h.status === 0 && /用法/.test(h.out) && /--topic P-209/.test(h.out), h.out.slice(0, 200));
const skillPath = path.resolve(here, '../skills/p200-topic-interop-lookup/SKILL.md');
const skill = fs.existsSync(skillPath) ? fs.readFileSync(skillPath, 'utf8') : '';
check('Skill 草案存在且含 name/description/只读约束', /name: p200-topic-interop-lookup/.test(skill) && /description:/.test(skill) && /不是各专题正式状态或验收/.test(skill) && /不要宣称已全链打通/.test(skill));
const bad = runCli('--topic', 'P-999');
check('CLI 未找到专题 exit 1', bad.status === 1 && /未找到专题/.test(bad.out), String(bad.status));
console.log(`RESULT ${fail === 0 ? 'PASS' : 'FAIL'} ${pass}/${pass + fail}`);
process.exit(fail === 0 ? 0 : 1);
