// 汇总评分并产 weak-20 草稿（只读输入，只写本目录）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url));
const a = JSON.parse(fs.readFileSync(path.join(D, 'audit-raw.json'), 'utf8'));
const SPLIT = new Set(['P206-EXAM-0282', 'P206-EXAM-0287', 'P206-EXAM-0328', 'P206-EXAM-0392', 'P206-EXAM-0363', 'P206-EXAM-0371', 'P206-EXAM-0426', 'P206-EXAM-0523', 'P206-EXAM-0625', 'P206-EXAM-0464', 'P206-EXAM-0594', 'P206-EXAM-0003', 'P206-EXAM-0006', 'P206-EXAM-0010', 'P206-EXAM-0023', 'P206-EXAM-0085', 'P206-EXAM-0318']);
const QUOTE = new Set(['P206-EXAM-0580', 'P206-EXAM-0679']);
const PARALLEL = new Set(['P206-EXAM-0719']);
const ODDNAME = new Set(['P206-EXAM-0820', 'P206-EXAM-0822', 'P206-EXAM-0823', 'P206-EXAM-0824', 'P206-EXAM-0206', 'P206-EXAM-0236', 'P206-EXAM-0140', 'P206-EXAM-0050', 'P206-EXAM-0220', 'P206-EXAM-0200', 'P206-EXAM-0401', 'P206-EXAM-0402']);
const DROP = new Set(['P206-EXAM-0298', 'P206-EXAM-0354', 'P206-EXAM-0359', 'P206-EXAM-0361', 'P206-EXAM-0380', 'P206-EXAM-0392', 'P206-EXAM-0006']);
const rows = a.records.map((r) => {
  let s = r.weaknessScore; const why = [...r.weaknessReasons];
  if (SPLIT.has(r.id)) { s += 8; why.push('顿号/括号误切致易错或步骤残句（已对原卡原文核实）'); }
  if (QUOTE.has(r.id)) { s += 5; why.push('引号不配对（题面/母题/示例）'); }
  if (PARALLEL.has(r.id)) { s += 5; why.push('并列分支被串成顺序步骤'); }
  if (ODDNAME.has(r.id)) { s += 3; why.push('考法名不是名词性知识点名（源卡名）'); }
  if (DROP.has(r.id)) { s += 3; why.push('切分时丢了中间项（已核实原卡）'); }
  if (r.stepCount === 1 && /(要点|原则|关系|注意事项)/.test(r.path[0] || '')) { s += 2; why.push('单步但内容是并列要点，不是动作'); }
  return { ...r, finalScore: s, finalReasons: why };
}).sort((x, y) => y.finalScore - x.finalScore || y.essenceLen - x.essenceLen);
fs.writeFileSync(path.join(D, 'audit-ranked.json'), JSON.stringify(rows.slice(0, 60), null, 1), 'utf8');
for (const r of rows.slice(0, 30)) console.log(r.finalScore, r.id, r.subject, '|', r.name, '| steps', r.stepCount, r.pathSource, '|', r.finalReasons.join(' + '));