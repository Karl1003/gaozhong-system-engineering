import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_SYSTEM = path.resolve(HERE, '..', '..', '..');
const REPO = path.resolve(PROJECT_SYSTEM, '..', '..', '..');
const WS = path.join(REPO, '学业工作台');
const DRAFT = path.join(PROJECT_SYSTEM, '回执', 'P-200', 'proposals', '20261230-P210题卡映射建议-草案.json');
const EXAM_DIR = path.join(WS, 'content', 'knowledge', 'exam-structured');
const OUT_JSON = path.join(HERE, '20261230-P210题卡映射表-契约提案.json');
const OUT_MD = path.join(HERE, '20261230-P210题卡映射表-契约提案.md');
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const draft = JSON.parse(fs.readFileSync(DRAFT, 'utf8'));
const exams = new Map();
const examFiles = [];
for (const f of fs.readdirSync(EXAM_DIR).filter(f => /^(YW|YY|SX|WL|HX|SW)\.json$/.test(f)).sort()) {
  const full = path.join(EXAM_DIR, f);
  const buf = fs.readFileSync(full);
  const j = JSON.parse(buf.toString('utf8'));
  examFiles.push({ file: `content/knowledge/exam-structured/${f}`, sha256: sha(buf), records: (j.records || []).length });
  for (const r of j.records || []) exams.set(r.id, { ...r, __file: f });
}
const records = [];
const problems = [];
for (const sec of draft.sections || []) {
  const candidates = sec.candidates || [];
  const primaries = candidates.filter(c => c.role === 'primary');
  if (primaries.length !== 1) problems.push(`${sec.sectionId}: primary count ${primaries.length}`);
  const examIds = [];
  const evidence = [];
  for (const c of candidates) {
    const ex = exams.get(c.examId);
    if (!ex) { problems.push(`${sec.sectionId}: exam ${c.examId} not found`); continue; }
    if (ex.cardId !== c.cardId) problems.push(`${sec.sectionId}: exam ${c.examId} cardId ${ex.cardId} != ${c.cardId}`);
    if (ex.name !== c.name) problems.push(`${sec.sectionId}: exam ${c.examId} name ${ex.name} != ${c.name}`);
    if (ex.subject !== sec.subject) problems.push(`${sec.sectionId}: exam ${c.examId} subject ${ex.subject} != ${sec.subject}`);
    examIds.push(c.examId);
    evidence.push({ examId: c.examId, cardId: c.cardId, name: c.name, role: c.role, strength: c.strength, rationale: c.rationale });
  }
  records.push({
    questionId: sec.questionId,
    sectionId: sec.sectionId,
    examIds,
    primaryExamId: primaries[0]?.examId || null,
    status: 'proposed',
    evidence,
    reviewedBy: null,
    updatedAt: '2026-12-30'
  });
}
const out = {
  schema: 'shouzhong/p200/p210-question-card-map-proposal/v0.2',
  status: 'proposal-only（只提案，不落盘；不修改 content/exam-structured、不关闭 exam chain 0/6）',
  generatedAt: new Date().toISOString(),
  source: {
    draft: '回执/P-200/proposals/20261230-P210题卡映射建议-草案.json',
    draftSha256: sha(fs.readFileSync(DRAFT)),
    examFiles
  },
  targetFile: 'content/knowledge/exam-structured/question-card-map.json（只提案，不落盘）',
  contractFields: ['questionId', 'sectionId', 'examIds', 'primaryExamId', 'status', 'evidence', 'reviewedBy', 'updatedAt'],
  gate: '本文件 status 一律 proposed，reviewedBy=null；须经 P-206/P-300 复核、且样例题完成准入（quarantine）或修复（needs-repair）转 active 后才可转为 confirmed 并落盘；不得替代 P-401 主线/P-203 的客观题合入决定。',
  sectionContext: (draft.sections || []).map(s => ({ sectionId: s.sectionId, subject: s.subject, sectionTitle: s.sectionTitle, questionId: s.questionId, questionTitle: s.questionTitle, questionStatus: s.questionStatus, directHitNow: s.directHitNow, recommendation: s.recommendation })),
  records,
  summary: { sections: records.length, records: records.length, examIds: records.reduce((n, r) => n + r.examIds.length, 0), primaryFilled: records.filter(r => r.primaryExamId).length, reviewed: 0, directHitNow: 0 },
  problems
};
if (problems.length) {
  console.error('build-p210-question-card-contract-proposal: FAIL');
  for (const p of problems) console.error(' - ' + p);
  process.exit(1);
}
fs.writeFileSync(OUT_JSON, JSON.stringify(out, null, 2) + '\n');

const md = [];
md.push('# P-210 六节样板题 → 考法卡映射表契约提案（只提案，不落盘）');
md.push('');
md.push('- 生成时间：' + out.generatedAt);
md.push('- 性质：**提案**；`status` 全部 `proposed`，`reviewedBy=null`；不写 `content/`、不关闭 `exam chain 0/6`、不改变 `questionId 映射 0/6`。');
md.push('- 目标落点（若未来批准）：`content/knowledge/exam-structured/question-card-map.json`。');
md.push('- 上游草案：`回执/P-200/proposals/20261230-P210题卡映射建议-草案.json`（sha256 `' + out.source.draftSha256 + '`）。');
md.push('- 源考法卡：`content/knowledge/exam-structured/{YW,YY,SX,WL,HX,SW}.json`（逐文件哈希见 JSON `source.examFiles`）。');
md.push('');
md.push('## 汇总');
md.push('');
md.push('| 节 | 学科 | 样例题 | 样例题状态 | examIds | 主挂 | 状态 | 复核 |');
md.push('| --- | --- | --- | --- | ---: | --- | --- | --- |');
for (const r of records) {
  const c = out.sectionContext.find(x => x.sectionId === r.sectionId);
  const primary = r.evidence.find(e => e.examId === r.primaryExamId);
  md.push(`| ${r.sectionId} | ${c.subject} | ${c.questionTitle}（\`${r.questionId}\`） | ${c.questionStatus} | ${r.examIds.length} | ${primary ? `${primary.name}（\`${r.primaryExamId}\`）` : '—'} | proposed | 未复核 |`);
}
md.push('');
md.push(`合计：${records.length} 节 / ${out.summary.examIds} 个 examId / 主挂填齐 ${out.summary.primaryFilled}/${records.length} / 已复核 0。`);
md.push('');
md.push('## 逐节提案记录');
for (const r of records) {
  const c = out.sectionContext.find(x => x.sectionId === r.sectionId);
  md.push('');
  md.push(`### ${r.sectionId} ${c.subject} · ${c.sectionTitle}`);
  md.push('');
  md.push(`- questionId：\`${r.questionId}\`（${c.questionTitle}）— ${c.questionStatus}`);
  md.push(`- primaryExamId：\`${r.primaryExamId}\``);
  md.push(`- examIds：${r.examIds.map(id => `\`${id}\``).join('、')}`);
  md.push(`- 建议：${c.recommendation}`);
  md.push('');
  md.push('| 角色 | examId | cardId | 考法卡名 | 强度 | 依据 |');
  md.push('| --- | --- | --- | --- | --- | --- |');
  for (const e of r.evidence) md.push(`| ${e.role} | ${e.examId} | ${e.cardId} | ${e.name} | ${e.strength} | ${e.rationale} |`);
}
md.push('');
md.push('## 契约字段与准入闸门');
md.push('');
md.push('- 每条记录字段：`' + out.contractFields.join('`、`') + '`。');
md.push('- 全部 `status=proposed`、`reviewedBy=null`；`evidence` 保留角色/强度/依据，便于 P-206/P-300 复核时逐条取舍。');
md.push('- 放行前提：① P-206/P-300 复核批准；② quarantine 样例题由 P-400/P-402 准入、needs-repair 样例题由 P-402/P-401 修复转 active；③ 不改变 825 条考法卡记录结构与哈希。');
md.push('- 禁止：把本提案当正式 `question-card-map.json`；把候选映射报成已确认；以映射替代答案/解析补齐。');
fs.writeFileSync(OUT_MD, md.join('\n') + '\n');
console.log(`build-p210-question-card-contract-proposal: records=${records.length}; examIds=${out.summary.examIds}; primary=${out.summary.primaryFilled}/${records.length}; problems=${problems.length}`);
console.log(` - json=${OUT_JSON} sha256=${sha(fs.readFileSync(OUT_JSON))}`);
console.log(` - md=${OUT_MD} sha256=${sha(fs.readFileSync(OUT_MD))}`);
