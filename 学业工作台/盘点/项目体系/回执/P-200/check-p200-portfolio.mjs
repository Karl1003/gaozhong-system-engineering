import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const errors = [];
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));

const p205 = json('回执/P-205/unitId-targetId-map.v1.1.json');
const nine = json('回执/P-209/六科九面样板数据-v0.1.json');
const units = ['YW-1-1', 'YY-0-2', 'SX-4-4', 'WL-3-4', 'HX-1-2', 'SW-1-2'];
const expected = {
  'YW-1-1': { total: 4, 可用: 1, 待修: 0, 待接: 0, 无配套: 3, filled: 9, gap: 0 },
  'YY-0-2': { total: 4, 可用: 0, 待修: 0, 待接: 0, 无配套: 4, filled: 9, gap: 0 },
  'SX-4-4': { total: 5, 可用: 2, 待修: 2, 待接: 1, 无配套: 0, filled: 9, gap: 0 },
  'WL-3-4': { total: 10, 可用: 3, 待修: 4, 待接: 0, 无配套: 3, filled: 7, gap: 2 },
  'HX-1-2': { total: 16, 可用: 9, 待修: 6, 待接: 0, 无配套: 1, filled: 9, gap: 0 },
  'SW-1-2': { total: 13, 可用: 6, 待修: 5, 待接: 0, 无配套: 2, filled: 9, gap: 0 }
};
const all = { total: 0, 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
for (const u of units) {
  const rows = p205.links.filter((x) => x.unitId === u);
  const got = { total: rows.length, 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
  for (const r of rows) got[r.status]++;
  const n = nine.summary?.bySection?.[u] || {};
  const e = expected[u];
  for (const k of ['total', '可用', '待修', '待接', '无配套']) {
    if (got[k] !== e[k]) errors.push(`${u} ${k}=${got[k]} expected ${e[k]}`);
    all[k] += got[k];
  }
  if (n.filled !== e.filled || n.gap !== e.gap) errors.push(`${u} 九面 filled/gap=${n.filled}/${n.gap} expected ${e.filled}/${e.gap}`);
}
if (all.total !== 52 || all.可用 !== 21 || all.待修 !== 17 || all.待接 !== 1 || all.无配套 !== 13) errors.push(`六节合计 ${JSON.stringify(all)}`);
if (p205.links.length !== 64) errors.push(`正式 v1.1 全表 ${p205.links.length} ≠ 64`);
if (nine.summary.filledFaces !== 52 || nine.summary.gapFaces !== 2) errors.push(`九面总摘要 ${nine.summary.filledFaces}/${nine.summary.gapFaces} ≠ 52/2`);

const subjects = ['P-211', 'P-212', 'P-213', 'P-214', 'P-215', 'P-216'];
const subjReceipts = [];
for (const id of subjects) {
  const s = json(`状态/${id}.json`);
  if (s.status !== '进行中') errors.push(`${id} status=${s.status}`);
  if (!s.lastReceipt || !fs.existsSync(path.join(root, s.lastReceipt))) errors.push(`${id} lastReceipt 缺失: ${s.lastReceipt}`);
  else subjReceipts.push(`${id}:${s.lastReceipt}`);
}
const eTable = read('回执/P-200/20261230-P200-E01-E05现状表.md');
for (const e of ['E01', 'E02', 'E03', 'E04', 'E05']) if (!eTable.includes(`| ${e} `)) errors.push(`现状表缺 ${e}`);
if (!eTable.includes('52：21/17/1/13') && !eTable.includes('52（可用 21/待修 17/待接 1/无配套 13）')) errors.push('现状表缺 v1.1 六节基线');

const draft = json('回执/P-200/proposals/20261230-P206回填29条修复数据-草案.json');
const dcount = draft.counts || {};
if ((dcount.total ?? draft.items?.length) !== 29) errors.push('P-206 回填草案总数 ≠ 29');
if (!fs.existsSync(path.join(root, '回执/P-200/proposals/20261230-P210六科学习运行只读对账-v1.1正式口径.md'))) errors.push('缺 P-210 只读对账草案');
if (!fs.existsSync(path.join(root, '回执/P-200/20261230-P210六科只读对账补记-回填后接口单.md'))) errors.push('缺 P-210 回填后只读对账补记');
if (!fs.existsSync(path.join(root, '回执/P-200/20261230-父级验收收口-P203至P206.md'))) errors.push('缺父级验收收口回执');
if (!fs.existsSync(path.join(root, '回执/P-200/20261230-P206回填29条执行回执.md'))) errors.push('缺 P-206 回填执行回执');
const p206state = json('状态/P-206.json');
if (p206state.status !== '已完成' || p206state.lastReceipt !== '回执/P-200/20261230-P206回填29条执行回执.md') errors.push(`P-206 状态/回执不符: ${p206state.status} / ${p206state.lastReceipt}`);
if ((p206state.workItems || []).some((w) => w.status !== '已完成')) errors.push('P-206 存在未完成 workItem');
if (!fs.existsSync(path.join(root, '回执/P-200/subagents/复核-P210六科首棒-20261230/post-p206-recheck/check-post-p206.mjs'))) errors.push('缺 P-210 回填后复核脚本');
const p206meta = json('../../content/knowledge/exam-structured/meta.json');
if (p206meta.stats?.slices?.total !== 7896 || p206meta.stats?.templateParts !== 1796 || p206meta.stats?.stepsSingle !== 99) errors.push(`P-206 meta 回填后统计不符: ${JSON.stringify(p206meta.stats?.slices?.total)}/${p206meta.stats?.templateParts}/${p206meta.stats?.stepsSingle}`);
const adoptDir = '回执/P-200/subagents/复核-P210六科首棒-20261230/adoption-pack';
for (const f of ['apply-runbook.md', 'check-adoption-pack.mjs', 'patches/P-210-reconcile-alignment.draft.md', 'patches/check-p210-reconcile.v1.1.draft.mjs']) {
  if (!fs.existsSync(path.join(root, adoptDir, f))) errors.push(`缺六科采纳包文件 ${f}`);
}

for (const rel of [
  '回执/P-200/skills/sz-portfolio-readonly-audit/SKILL.md',
  '回执/P-200/skills/sz-portfolio-readonly-audit/WORKFLOW.md',
  '回执/P-200/proposals/20261230-P204第六棒只读验收清单-消费P201契约v0.3.md',
  '回执/P-200/proposals/20261230-P206回填29条干跑预览.md',
  '回执/P-200/retell-drafts/_模板-复述留痕.md'
]) if (!fs.existsSync(path.join(root, rel))) errors.push(`缺 ${rel}`);
const retell = fs.existsSync(path.join(root, '回执/P-200/retell-drafts')) ? fs.readdirSync(path.join(root, '回执/P-200/retell-drafts')).filter((f) => f.endsWith('.md') && !f.startsWith('_')) : [];
if (retell.length < 2) errors.push(`复述样例不足 2 份（${retell.length}）`);
const dry = json('回执/P-200/proposals/20261230-P206回填29条干跑快照.json');
if (!dry.allValid || dry.counts?.total !== 29 || dry.counts?.validationFail !== 0) errors.push('P-206 干跑快照未通过或不是 29 条');

const p206dir = '回执/P-200/subagents/P206回填源级方案-20261230';
for (const f of ['findings.md', 'plan.json', 'verify-plan.mjs', 'HANDOFF.md', 'generate-plan.mjs', 'repro-check.mjs', 'lab.mjs']) {
  if (!fs.existsSync(path.join(root, p206dir, f))) errors.push(`缺 P-206 源级方案文件 ${f}`);
}
if (fs.existsSync(path.join(root, p206dir, 'plan.json'))) {
  const plan = json(`${p206dir}/plan.json`);
  if (plan.schema !== 'shouzhong/p200/p206-source-fix-plan/v0.1') errors.push(`P-206 源级方案 schema=${plan.schema}`);
  const kc = {};
  for (const it of plan.items || []) kc[it.kind] = (kc[it.kind] || 0) + 1;
  if ((plan.items || []).length !== 29 || kc.FIELD_FIX !== 23 || kc.TEXT_REPLACEMENT !== 2 || kc.NAME_FIX !== 4) errors.push(`P-206 源级方案条目/类型计数不符 ${JSON.stringify(kc)}`);
  if ((plan.sourceEdits || []).length !== 20) errors.push(`P-206 源级方案 sourceEdits=${(plan.sourceEdits || []).length} ≠ 20`);
  if ((plan.pipelineRules || []).map((r) => r.id).join(',') !== 'R1,R2,R3,R4') errors.push('P-206 源级方案 pipelineRules 不是 R1–R4');
  if (plan.rebuildImpact?.statsAfter?.stepsSingle !== 99 || plan.rebuildImpact?.statsAfter?.textBlockTotal !== 40293) errors.push('P-206 源级方案重建后统计基线不符（stepsSingle 99 / textBlockTotal 40293）');
}

for (const rel of [
  '回执/P-200/proposals/20261230-P210题卡映射建议-草案.json',
  '回执/P-200/proposals/20261230-P210六节样板题到考法卡映射建议-草案.md',
  '回执/P-200/check-p210-question-card-map.mjs',
  '回执/P-200/proposals/20261230-P210六节首学就绪度记分卡.json',
  '回执/P-200/proposals/20261230-P210六节首学就绪度记分卡.md',
  '回执/P-200/check-p210-first-run-readiness.mjs'
]) if (!fs.existsSync(path.join(root, rel))) errors.push(`缺 P-210 题卡映射/就绪度文件 ${rel}`);
if (fs.existsSync(path.join(root, '回执/P-200/proposals/20261230-P210六节首学就绪度记分卡.json'))) {
  const readiness = json('回执/P-200/proposals/20261230-P210六节首学就绪度记分卡.json');
  if (readiness.schema !== 'shouzhong/p200/p210-first-run-readiness/v0.1' || (readiness.sections || []).length !== 6) errors.push('P-210 首学就绪度记分卡 schema/节数不符');
  const top = [...(readiness.sections || [])].sort((a, b) => b.score - a.score)[0];
  if (!top || top.sectionId !== 'SX-4-4' || top.score !== 5) errors.push(`P-210 首学就绪度首推不是 SX-4-4 5/7: ${top?.sectionId} ${top?.score}`);
}
if (fs.existsSync(path.join(root, '回执/P-200/proposals/20261230-P210题卡映射建议-草案.json'))) {
  const qmap = json('回执/P-200/proposals/20261230-P210题卡映射建议-草案.json');
  if (qmap.schema !== 'shouzhong/p200/p210-question-card-map-proposal/v0.1' || (qmap.sections || []).length !== 6) errors.push('P-210 题卡映射建议 schema/节数不符');
  if ((qmap.sections || []).some((s) => s.directHitNow !== false)) errors.push('P-210 题卡映射建议不得声称直接命中');
}

for (const rel of [
  '回执/P-200/adoption-pack-dryrun-20261230/run-dryrun.mjs',
  '回执/P-200/adoption-pack-dryrun-20261230/dryrun-result.json',
  '回执/P-200/adoption-pack-dryrun-20261230/DRYRUN-REPORT.md'
]) if (!fs.existsSync(path.join(root, rel))) errors.push(`缺采纳包演练文件 ${rel}`);
if (fs.existsSync(path.join(root, '回执/P-200/adoption-pack-dryrun-20261230/dryrun-result.json'))) {
  const dr = json('回执/P-200/adoption-pack-dryrun-20261230/dryrun-result.json');
  if (dr.schema !== 'shouzhong/p200/p210-adoption-pack-dryrun/v0.1' || dr.ok !== true) errors.push('采纳包演练未通过或 schema 不符');
  if (dr.counts?.blocks !== 43 || dr.counts?.replace !== 37 || dr.counts?.create !== 6 || dr.counts?.targets !== 9) errors.push(`采纳包演练计数不符 ${JSON.stringify(dr.counts)}`);
  if ((dr.officialChanged || []).length !== 0 || (dr.officialRunCards || []).length !== 0) errors.push('采纳包演练声称改动了正式文件/生成了正式运行卡');
  if ((dr.checks || []).length !== 14 || (dr.checks || []).some((c) => !c.ok)) errors.push('采纳包演练检查不是 14/14 PASS');
}

for (const rel of [
  '回执/P-200/proposals/20261230-P210候选考法卡质量审计.json',
  '回执/P-200/proposals/20261230-P210候选考法卡质量审计.md',
  '回执/P-200/proposals/20261230-P210解冻后放行清单.md',
  '回执/P-200/check-p210-candidate-card-quality-audit.mjs'
]) if (!fs.existsSync(path.join(root, rel))) errors.push(`缺 P-210 质量审计/放行清单 ${rel}`);
if (fs.existsSync(path.join(root, '回执/P-200/proposals/20261230-P210候选考法卡质量审计.json'))) {
  const qa = json('回执/P-200/proposals/20261230-P210候选考法卡质量审计.json');
  if (qa.schema !== 'shouzhong/p200/p210-candidate-card-quality-audit/v0.1' || qa.summary?.candidates !== 12) errors.push('P-210 质量审计 schema/候选数不符');
  if (qa.summary?.reviewPending !== 12 || qa.summary?.examplesMissing !== 6 || qa.summary?.primaryExamplesMissing !== 3) errors.push(`P-210 质量审计汇总不符 ${JSON.stringify(qa.summary)}`);
}

for (const rel of [
  '回执/P-200/20261230-P203至P206收口清单.md',
  '回执/P-200/check-p203-p206-closeout.mjs',
  '回执/P-200/20261230-长跑批次-P206复验输出.txt',
  '回执/P-200/20261230-P206回填复验与v2-split只读哈希.md',
  '回执/P-200/20261230-P209-v2-split-只读哈希基线.json',
  '回执/P-200/check-v2split-readonly-hash.mjs',
  '回执/P-200/proposals/20261230-P210六科接口单收口.json',
  '回执/P-200/proposals/20261230-P210六科接口单收口.md',
  '回执/P-200/check-p210-interface-closeout.mjs',
  '回执/P-200/20261230-P209-v5.2隔离验收准备清单.md',
  '回执/P-200/20261230-长跑批次一收口回执.md'
]) if (!fs.existsSync(path.join(root, rel))) errors.push(`缺长跑批次文件 ${rel}`);
if (fs.existsSync(path.join(root, '回执/P-200/proposals/20261230-P210六科接口单收口.json'))) {
  const ic = json('回执/P-200/proposals/20261230-P210六科接口单收口.json');
  if (ic.schema !== 'shouzhong/p200/p210-six-subject-interface-closeout/v0.1' || (ic.sections || []).length !== 6) errors.push('P-210 接口单收口 schema/节数不符');
  if (ic.summary?.linksTotal !== 52 || ic.summary?.available !== 21 || ic.summary?.confirmedQuestionCardMaps !== 0 || ic.summary?.candidateQuestionCardMaps !== 12) errors.push(`P-210 接口单汇总不符 ${JSON.stringify(ic.summary)}`);
}

if (errors.length) { console.error('FAIL:', errors.join(' ; ')); process.exit(1); }
console.log(`check-p200-portfolio: PASS 六节52（21/17/1/13）·九面52/2·六科样板6/6·E01—E05五行·P-206草案29条·P-206源级方案20处/4规则`);
console.log(`六科回执: ${subjReceipts.join(' | ')}`);