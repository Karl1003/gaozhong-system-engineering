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

check('schema v0.1 + generatedAt ISO', j.schema === 'shouzhong/p200/topic-interop-console/v0.1' && /^2026-12-30T\d{2}:\d{2}:\d{2}\+08:00$/.test(j.generatedAt || ''), j.schema);
check('边界声明：只读汇总、不写 201-210、P-209 独立只读', /只读汇总/.test(j.boundary) && /不写 P-201—P-210/.test(j.boundary) && /P-209 为独立应试专项/.test(j.boundary));
check('汇总：8 专题/6 总线/13 路由/端到端 0/13/六科 0/6/10 共用键/65 缺口', j.summary.topicsTotal === 8 && j.summary.busesTotal === 6 && j.summary.routesTotal === 13 && j.summary.routesEndToEndReady === 0 && j.summary.sixSubjectsTotal === 6 && j.summary.sixSubjectsReady === 0 && j.summary.sharedKeysTotal === 10 && j.summary.gapsTotal === 65, JSON.stringify(j.summary));
check('状态缺失 0 + 状态回执缺失 0', j.summary.liveStatesMissing.length === 0 && j.summary.liveStateReceiptMissing.length === 0, JSON.stringify(j.summary));
check('8 个专题卡：P-201..P-210 中 8 个（无 P-202/P-207），P-209 标外部', j.topics.length === 8 && j.topics.map((t) => t.id).join(',') === 'P-201,P-203,P-204,P-205,P-206,P-208,P-210,P-209' && /外部专题/.test(j.topics.find((t) => t.id === 'P-209').ownership), j.topics.map((t) => t.id).join(','));
check('每专题有状态/提供/消费/缺口/入出路由', j.topics.every((t) => t.status && Array.isArray(t.provides) && Array.isArray(t.consumes) && Array.isArray(t.gaps) && Array.isArray(t.incomingRoutes) && Array.isArray(t.outgoingRoutes)));
check('P-209 卡：live state 21:17 + 21:15 回执 + Q6 open + v8 36 断言/multi-partial-v1 + 19 draft/0 verified + 设计稿 required-fix 8 条', /最小补丁包/.test(j.p209.q6) && j.p209.stateUpdatedAt === '2026-12-30T21:17:00+08:00' && j.p209.lastReceipt === '回执/P-209/20261230-应试专项冲刺-应试证据研究与多选判分修正.md' && j.p209.v8.verdict === 'P209_V8_FULLPAPER_PASS' && j.p209.v8.assertions === '36' && j.p209.v8.multiPartialRule === true && j.p209.v8.questions === 19 && j.p209.v8.mergedIntoSplit === false && j.p209.methodCards.draft === 19 && j.p209.methodCards.verified === 0 && j.p209.patchDesign.requiredFixCount === 8 && j.p209.patchDesign.designOnly === true && j.p209.patchDesign.findings.some((f) => f.id === 'F-PATH-01' && f.severity === 'required-fix-before-patch') && j.p209.patchDesign.findings.some((f) => f.id === 'F-RENDER-02' && f.severity === 'required-fix-before-patch'), JSON.stringify({ state: j.p209.stateUpdatedAt, q6: j.p209.q6, v8: j.p209.v8 }));
check('P-209 回执事实：多选修正=true、五步总纲 v0.2/速查卡 v0.3/证据研究 v0.1 存在、v7 页面仍四段=true、其余 140 卡未做=true', j.p209.receiptFacts.multiPartialFixed === true && j.p209.receiptFacts.fiveStep === true && j.p209.docs.outlineV02Exists === true && j.p209.docs.quickCardV03Exists === true && j.p209.docs.evidenceV01Exists === true && j.p209.receiptFacts.v7PageStillFourStages === true && j.p209.receiptFacts.remaining140Cards === true, JSON.stringify(j.p209.receiptFacts));
check('共用键 10 个：subject/unitId/questionId/examId/cardId/taskId/source/evidenceMode/methodologyStatus/reviewStatus', j.sharedKeys.length === 10 && j.sharedKeys.map((k) => k.key).join(',') === 'subject,unitId,questionId,examId,cardId,taskId,source,evidenceMode,methodologyStatus,reviewStatus', j.sharedKeys.map((k) => k.key).join(','));
check('questionId 键含 P-401 关系约束与 E_QUESTION_RELATION', /P-401/.test(j.sharedKeys.find((k) => k.key === 'questionId').constraint) && /E_QUESTION_RELATION/.test(j.sharedKeys.find((k) => k.key === 'questionId').constraint));
check('source 键：P-204 relearn / P-201 dueQueue / p209-v8-exam localOnly 禁止写枚举', /relearn/.test(j.sharedKeys.find((k) => k.key === 'source').values.join(' ')) && /dueQueue/.test(j.sharedKeys.find((k) => k.key === 'source').values.join(' ')) && /p209-v8-exam/.test(j.sharedKeys.find((k) => k.key === 'source').constraint));
check('evidenceMode 键：只接 auto、self 抛 E_SELF_FALSE', /auto/.test(j.sharedKeys.find((k) => k.key === 'evidenceMode').constraint) && /E_SELF_FALSE/.test(j.sharedKeys.find((k) => k.key === 'evidenceMode').constraint));
check('6 条总线 + B6 关联 R12；13 路由', j.buses.length === 6 && JSON.stringify(j.buses.find((b) => b.id === 'B6').relatedRoutes) === JSON.stringify(['R12']) && j.routes.length === 13 && j.routes.every((r) => r.endToEndReady === false), JSON.stringify(j.buses.map((b) => b.id)));
check('六科 6 条全 NOT_READY', j.sixSubjects.length === 6 && j.sixSubjects.every((s) => s.releaseVerdict === 'NOT_READY'));
check('缺口包含 patch-review 8 条 required-fix', j.gaps.some((g) => g.scope === 'patch-review' && /F-PATH-01/.test(g.text) && /F-ACCEPT-01/.test(g.text) && /F-RENDER-02/.test(g.text) && /F-EVENT-06/.test(g.text)));
for (const phrase of ['专题能力卡', '跨专题共用键与口径表', '六条能力总线', '专题互通路由', '六科首学互通矩阵', 'P-209 独立应试专项查询卡', '缺口清单', 'lookup-p200-topic-interconnect.mjs', '不是各专题正式状态/验收']) {
  check(`MD 含关键口径「${phrase}」`, md.includes(phrase));
}
const s = runCli('--stats');
check('CLI --stats exit 0 + 关键计数 + P-209 设计稿 required-fix=8', s.status === 0 && /专题 8 \/ 总线 6 \/ 路由 13 \/ 端到端 Ready 0\/13/.test(s.out) && /共用键 10/.test(s.out) && /P-209：.*最小补丁包/.test(s.out) && /required-fix=8/.test(s.out), s.out.slice(0, 300));
const t = runCli('--topic', 'P-209');
check('CLI --topic P-209 exit 0 + 21:17 状态 + 21:15 回执要点 + 设计稿 F-PATH-01/F-RENDER-02 + 36 断言/19 draft', t.status === 0 && /state\.updatedAt=2026-12-30T21:17:00\+08:00/.test(t.out) && /multi-partial-v1=true/.test(t.out) && /F-PATH-01/.test(t.out) && /F-RENDER-02/.test(t.out) && /required-fix=8/.test(t.out) && /36 断言\/19 题/.test(t.out) && /draft=19\/verified=0/.test(t.out), t.out.slice(0, 300));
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
