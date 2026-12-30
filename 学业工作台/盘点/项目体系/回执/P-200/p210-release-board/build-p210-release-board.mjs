import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../..');
const REC = path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-200');
const P = (...x) => path.join(REC, ...x);
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const accept = read(P('p210-acceptance-gate/live-acceptance.json'));
const inv = read(P('subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/p210-evidence-unlock-inventory.json'));
const assist = read(P('repair-assist/20261230-P210-needs-repair30-原文定位包.json'));
const qmap = read(P('question-card-proposal/20261230-P210题卡映射表-契约提案.json'));
const adopt = read(P('20261230-P208-P201五科今日链补丁-采用状态快照.json'));
const rehearse = read(P('p210-acceptance-gate/rehearse-p210-six-subject-today-chain.json'));

const rows = accept.rows.map((r) => {
  const subj = inv.subjects.find((s) => s.projectId === r.projectId && s.sectionId === r.sectionId);
  if (!subj) throw new Error(`inventory missing ${r.projectId}`);
  const recs = qmap.records.filter((x) => x.sectionId === r.sectionId);
  const assistRows = assist.entries.filter((x) => x.projectId === r.projectId && x.sectionId === r.sectionId);
  const missingLoc = assistRows.filter((x) => (x.locatorMissing || []).length > 0).length;
  const located = assistRows.filter((x) => x.matched.method !== 'unmatched').length;
  const needsRepair = subj.questionMap.needsRepair;
  const activeObj = subj.objectiveActive.count;
  const blockers = [];
  if (r.verdict !== 'ACCEPTED') blockers.push(`学习节运行卡未落盘（${r.verdict}）`);
  if (needsRepair > 0) blockers.push(`needs-repair ${needsRepair} 条待 P-402/P-401 补答案/解析`);
  if (activeObj === 0) blockers.push('active 客观题 0（无客观证据入口）');
  if (adopt.verdict !== 'PASS') blockers.push('P-208/P-201 五科今日链采用 PENDING 0/2');
  if ((subj.examChain?.confirmed || false) === false) blockers.push('exam chain 未通/no questionId 映射');
  blockers.push(`题卡映射 ${recs.length} 条全 proposed（reviewed 0，directHit 0）`);
  return {
    projectId: r.projectId,
    sectionId: r.sectionId,
    subjectName: r.subjectName,
    sectionTitle: subj.sectionTitle || null,
    landing: { verdict: r.verdict, ok: r.verdict === 'ACCEPTED', cardStatus: r.card.status, receiptStatus: r.receipt.status, errorCount: (r.errors || []).length },
    questionMap: { total: subj.questionMap.total, active: subj.questionMap.active, needsRepair, quarantined: subj.questionMap.quarantined },
    activeObjective: activeObj,
    activeNonObjective: subj.objectiveActive.nonObjectiveActiveCount,
    needsRepairAssist: { count: assistRows.length, located, missingLocatorEntries: missingLoc, allLocated: assistRows.length === located },
    questionCardProposal: { records: recs.length, examIds: recs.reduce((n, x) => n + (x.examIds || []).length, 0), statuses: [...new Set(recs.map((x) => x.status))], directConfirmed: 0 },
    examChain: { status: subj.examChain?.status || '未知', confirmed: !!subj.examChain?.confirmed },
    todayChain: { rehearsal: rehearse.verdict, adoption: adopt.verdict },
    releaseVerdict: 'NOT_READY',
    blockers,
    nextActions: [
      `由 ${r.projectId} 窗口按 p210-acceptance-gate/P210-ACCEPTANCE-RUNBOOK.md 先跑 land-six-subject.mjs --check，再 --apply --subject=${r.projectId} 并交落卡回执`,
      needsRepair > 0 ? `P-402/P-401 用 repair-assist 原文定位包修 ${needsRepair} 条（本包已定位 ${located}/${assistRows.length}）` : '无 needs-repair；需 P-402/P-401 为准入样例题补 active 客观题或确认无客观题放行口径',
      'P-208/P-201 owner 采用五科今日链补丁（自测/演练已 PASS，正式仍 PENDING）',
      'P-206/P-300 复核题卡映射契约提案（当前 6/6 全 proposed）',
    ],
  };
});

const out = {
  schema: 'shouzhong/p200-p210-six-subject-release-board/v1',
  generatedAt: '2026-12-30T19:55:00+08:00',
  title: 'P-210 六科首学放行板（只读汇总；六科均 NOT_READY）',
  status: 'readonly-summary',
  boundary: [
    '只读汇总：不写 P-211—P-216 状态/回执、不写 content/question-map、不写 P-209 文件、不部署。',
    '各列来自现有实跑/只读产物；任何单项 PASS 均不等于六科已可真实首学。',
    '放行判据：学习节运行卡落卡并验收 + 今日链正式采用 + 有 active 客观题可产生真实答错证据 + 题卡映射复核；当前六科全部 NOT_READY。',
  ],
  sources: {
    liveAcceptance: { path: '回执/P-200/p210-acceptance-gate/live-acceptance.json', schema: accept.schema, verdict: accept.verdict, summary: accept.summary },
    evidenceInventory: { path: '回执/P-200/subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/p210-evidence-unlock-inventory.json', summary: inv.summary },
    repairAssist: { path: '回执/P-200/repair-assist/20261230-P210-needs-repair30-原文定位包.json', summary: assist.summary },
    questionCardProposal: { path: '回执/P-200/question-card-proposal/20261230-P210题卡映射表-契约提案.json', summary: qmap.summary },
    fiveSubjectAdoption: { path: '回执/P-200/20261230-P208-P201五科今日链补丁-采用状态快照.json', verdict: adopt.verdict },
    todayChainRehearsal: { path: '回执/P-200/p210-acceptance-gate/rehearse-p210-six-subject-today-chain.json', verdict: rehearse.verdict },
  },
  global: {
    subjects: rows.length,
    landingAccepted: rows.filter((r) => r.landing.ok).length,
    releaseReady: rows.filter((r) => r.releaseVerdict === 'READY').length,
    needsRepairTotal: rows.reduce((n, r) => n + r.questionMap.needsRepair, 0),
    activeObjectiveTotal: rows.reduce((n, r) => n + r.activeObjective, 0),
    activeNonObjectiveTotal: rows.reduce((n, r) => n + r.activeNonObjective, 0),
    repairAssistLocatedTotal: rows.reduce((n, r) => n + r.needsRepairAssist.located, 0),
    repairAssistCountTotal: rows.reduce((n, r) => n + r.needsRepairAssist.count, 0),
    repairAssistMissingLocatorTotal: rows.reduce((n, r) => n + r.needsRepairAssist.missingLocatorEntries, 0),
    questionCardProposedRecords: rows.reduce((n, r) => n + r.questionCardProposal.records, 0),
    questionCardExamIds: rows.reduce((n, r) => n + r.questionCardProposal.examIds, 0),
    todayChainRehearsal: rehearse.verdict,
    fiveSubjectAdoption: adopt.verdict,
  },
  rows,
};
const outJosnPath = path.join(__dirname, '20261230-P210六科首学放行板.json');
const outMdPath = path.join(__dirname, '20261230-P210六科首学放行板.md');
fs.writeFileSync(outJosnPath, `${JSON.stringify(out, null, 2)}\n`, 'utf8');

const md = [];
md.push('# P-210 六科首学放行板（只读汇总）');
md.push('');
md.push(`- 生成：${out.generatedAt}；状态：只读汇总，不改任何六科状态/回执/content。`);
md.push('- 放行判据：学习节运行卡落卡并验收 + 今日链正式采用 + 有 active 客观题可产生真实答错证据 + 题卡映射复核。');
md.push('');
md.push('## 总览');
md.push('');
md.push(`- 六科放行：**0/6 READY，6/6 NOT_READY**；运行卡验收 accepted=${out.global.landingAccepted}/6（live ${accept.verdict}）。`);
md.push(`- 题目侧：needs-repair ${out.global.needsRepairTotal} 条；active 客观题 ${out.global.activeObjectiveTotal}；active 非客观 ${out.global.activeNonObjectiveTotal}；原文定位包已定位 ${out.global.repairAssistLocatedTotal}/${out.global.repairAssistCountTotal}（其中 ${out.global.repairAssistMissingLocatorTotal} 条原缺定位元数据）。`);
md.push(`- 今日链：隔离演练 ${out.global.todayChainRehearsal}（6/6），P-208/P-201 正式采用 ${out.global.fiveSubjectAdoption}（PENDING 0/2）。`);
md.push(`- 题卡映射：${out.global.questionCardProposedRecords} 条记录 / ${out.global.questionCardExamIds} 个 examId，全部 proposed；reviewed 0，directHit 0。`);
md.push('');
md.push('| 项目 | 节 | 运行卡 | question-map（总/active/待修/隔离） | active 客观 | needs-repair 定位 | 题卡提案 | exam chain | 今日链 | 放行 |');
md.push('| --- | --- | --- | --- | ---: | --- | --- | --- | --- | --- |');
for (const r of rows) {
  md.push(`| ${r.projectId} ${r.subjectName} | ${r.sectionId} | ${r.landing.verdict} | ${r.questionMap.total}/${r.questionMap.active}/${r.questionMap.needsRepair}/${r.questionMap.quarantined} | ${r.activeObjective} | ${r.needsRepairAssist.located}/${r.needsRepairAssist.count}（原缺定位 ${r.needsRepairAssist.missingLocatorEntries}） | ${r.questionCardProposal.records} 条 / ${r.questionCardProposal.examIds} examId / proposed | ${r.examChain.confirmed ? '已通' : '未通'} | 演练 ${r.todayChain.rehearsal} / 采用 ${r.todayChain.adoption} | **${r.releaseVerdict}** |`);
}
md.push('');
for (const r of rows) {
  md.push(`## ${r.projectId} ${r.subjectName} · ${r.sectionId}`);
  md.push('');
  md.push(`- 放行：**${r.releaseVerdict}**`);
  md.push(`- 阻塞：${r.blockers.map((x) => `【${x}】`).join(' ')}`);
  for (const a of r.nextActions) md.push(`- 下一步：${a}`);
  md.push('');
}
md.push('## 输入来源');
md.push('');
for (const [k, v] of Object.entries(out.sources)) md.push(`- ${k}: \`${v.path}\`${v.verdict ? `（${v.verdict}）` : ''}`);
md.push('');
fs.writeFileSync(outMdPath, `${md.join('\n')}\n`, 'utf8');
console.log(`WROTE release board rows=${rows.length} ready=${out.global.releaseReady} needsRepair=${out.global.needsRepairTotal} activeObj=${out.global.activeObjectiveTotal} assist=${out.global.repairAssistLocatedTotal}/${out.global.repairAssistCountTotal}`);
