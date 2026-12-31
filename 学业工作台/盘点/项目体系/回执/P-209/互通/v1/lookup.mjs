#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(HERE, 'data');
const load = (name) => JSON.parse(fs.readFileSync(path.join(DATA, name), 'utf8'));
const interop = load('数据互通索引.json');
const learning = load('学习吸收层.json');

const args = process.argv.slice(2).filter(Boolean);
const fail = (msg) => {
  console.error(JSON.stringify({ ok: false, error: msg }, null, 2));
  process.exit(1);
};
const out = (obj) => {
  console.log(JSON.stringify(obj, null, 2));
};

const HELP = `P-209 数据互通 v1 查询

用法：
  node lookup.mjs --stats
  node lookup.mjs question <GK2026-SX-01>
  node lookup.mjs knowledge <SX-GN-030 | P206-EXAM-0267>
  node lookup.mjs p206 <P206-EXAM-0267>
  node lookup.mjs model <MD-SX-01>
  node lookup.mjs family <FAM-SX-STAT>
  node lookup.mjs type <QT-SX-CHOICE>
  node lookup.mjs composite <CP-WL-01>
  node lookup.mjs method <M-SX-01>
  node lookup.mjs learning <GK2026-SX-01>
  node lookup.mjs recall <cardId | knowledgeCardId | P206-EXAM-0267 | MD-SX-01>
  node lookup.mjs --help
`;

if (!args.length || args[0] === '--help' || args[0] === '-h') {
  console.log(HELP);
  process.exit(0);
}

if (args[0] === '--stats' || args[0] === 'stats') {
  out({
    ok: true,
    packageId: interop.packageId,
    version: interop.version,
    summary: interop.summary,
    bySubject: interop.bySubject,
    externalProjects: Object.fromEntries(Object.entries(interop.externalProjects).map(([k, v]) => [k, { project: v.project, role: v.role, status: v.status || 'linked' }])),
  });
  process.exit(0);
}

const [cmd, rawId] = args;
if (!rawId) fail(`缺少查询 ID；用法：node lookup.mjs ${cmd} <id>`);
const id = rawId.trim();

if (cmd === 'question' || /^GK2026-/.test(cmd)) {
  const qid = cmd === 'question' ? id : cmd;
  const q = interop.indexes.byQuestionId[qid];
  if (!q) fail(`未找到题目 ${qid}`);
  out({ ok: true, kind: 'question', question: q });
  process.exit(0);
}

if (cmd === 'knowledge') {
  let kcId = id;
  if (interop.indexes.byP206RecordId[id]) kcId = interop.indexes.byP206RecordId[id];
  const judgmentId = interop.indexes.byKnowledgeCardId[kcId];
  const k = interop.knowledgeCards.find((x) => x.knowledgeCardId === kcId);
  if (!k) fail(`未找到考点卡 ${id}`);
  const unit = learning.judgmentRecallUnits.find((u) => u.knowledgeCardId === kcId);
  out({ ok: true, kind: 'knowledge', knowledgeCard: k, judgmentCardId: judgmentId, recallUnit: unit || null });
  process.exit(0);
}

if (cmd === 'p206') {
  const kcId = interop.indexes.byP206RecordId[id];
  if (!kcId) fail(`未找到 P-206 记录 ${id}`);
  const k = interop.knowledgeCards.find((x) => x.knowledgeCardId === kcId);
  out({ ok: true, kind: 'p206', recordId: id, knowledgeCardId: kcId, knowledgeCard: k });
  process.exit(0);
}

if (cmd === 'model') {
  const m = interop.modelCards.find((x) => x.id === id);
  if (!m) fail(`未找到模型卡 ${id}`);
  out({ ok: true, kind: 'model', modelCard: m, questions: m.questionIds.map((qid) => interop.indexes.byQuestionId[qid]).filter(Boolean) });
  process.exit(0);
}

if (cmd === 'family') {
  const f = interop.modelFamilies.find((x) => x.familyId === id);
  if (!f) fail(`未找到模型族 ${id}`);
  out({ ok: true, kind: 'family', family: f, questions: f.questionIds });
  process.exit(0);
}

if (cmd === 'type') {
  const t = interop.typeCards.find((x) => x.id === id);
  if (!t) fail(`未找到题型卡 ${id}`);
  out({ ok: true, kind: 'type', typeCard: t });
  process.exit(0);
}

if (cmd === 'composite') {
  const c = interop.compositeCards.find((x) => x.id === id);
  if (!c) fail(`未找到复合卡 ${id}`);
  out({ ok: true, kind: 'composite', compositeCard: c });
  process.exit(0);
}

if (cmd === 'method') {
  const m = interop.methodCards.find((x) => x.id === id);
  if (!m) fail(`未找到方法卡 ${id}`);
  out({ ok: true, kind: 'method', methodCard: m, question: interop.indexes.byQuestionId[m.questionId] || null });
  process.exit(0);
}

if (cmd === 'learning') {
  const c = learning.questionLearningCards.find((x) => x.questionId === id);
  if (!c) fail(`未找到题目学习卡 ${id}`);
  out({ ok: true, kind: 'learning', learningCard: c });
  process.exit(0);
}

if (cmd === 'recall') {
  let unit = learning.judgmentRecallUnits.find((u) => u.id === id);
  if (!unit && interop.indexes.byP206RecordId[id]) {
    const kcId = interop.indexes.byP206RecordId[id];
    unit = learning.judgmentRecallUnits.find((u) => u.knowledgeCardId === kcId);
  }
  if (!unit && interop.indexes.byKnowledgeCardId[id]) {
    unit = learning.judgmentRecallUnits.find((u) => u.knowledgeCardId === id);
  }
  if (!unit) fail(`未找到主动回忆单元 ${id}`);
  out({ ok: true, kind: 'recall', unit });
  process.exit(0);
}

fail(`未知查询类型 ${cmd}；运行 node lookup.mjs --help 查看用法。`);
