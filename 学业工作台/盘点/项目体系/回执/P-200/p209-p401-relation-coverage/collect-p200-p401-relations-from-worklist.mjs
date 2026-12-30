import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCHEMA = 'shouzhong/p200/p209-p401-worklist-collector/v0.1';
const here = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_WORKLIST = path.join(here, '20261230-P401补关系工作表-160题.csv');
const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const val = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined; };

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = '';
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cur += '"'; i += 1; } else { inQuotes = false; }
      } else cur += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); cur = ''; rows.push(row); row = []; }
    else if (ch === '\r') { /* skip */ }
    else cur += ch;
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c !== ''));
}

function collect(csvText) {
  const table = parseCsv(csvText);
  if (!table.length) return { error: '空 CSV' };
  const head = table[0].map((h) => h.trim());
  const idx = Object.fromEntries(head.map((h, i) => [h, i]));
  const need = ['subjectCode', 'questionId', 'candidateSecId', 'candidateTypeId', 'candidateLevel'];
  const missingCols = need.filter((c) => !(c in idx));
  if (missingCols.length) return { error: `缺列 ${missingCols.join(',')}` };
  const relations = {};
  const filled = [];
  const unfilled = [];
  const errors = [];
  for (let i = 1; i < table.length; i += 1) {
    const r = table[i];
    const qid = (r[idx.questionId] || '').trim();
    const subject = (r[idx.subjectCode] || '').trim();
    const secId = (r[idx.candidateSecId] || '').trim();
    const typeId = (r[idx.candidateTypeId] || '').trim();
    const level = (r[idx.candidateLevel] || '').trim();
    if (!qid) { errors.push(`第 ${i + 1} 行缺 questionId`); continue; }
    if (!secId && !typeId) { unfilled.push(qid); continue; }
    if (!secId || !typeId) { errors.push(`${qid} 候选列只填一半（secId=${secId || '空'} typeId=${typeId || '空'}）`); continue; }
    if (!subject) { errors.push(`${qid} 缺 subjectCode`); continue; }
    if (relations[qid]) { errors.push(`${qid} 重复`); continue; }
    relations[qid] = { subject, secId, typeId, ...(level ? { level } : {}) };
    filled.push(qid);
  }
  return { head, totalRows: table.length - 1, filled, unfilled, relations, errors };
}

if (has('--self-test')) {
  let pass = 0; let total = 0;
  const ok = (name, cond, detail = '') => { total += 1; if (cond) { pass += 1; console.log(`PASS ${name}`); } else console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`); };
  const head = 'subjectCode,subjectName,questionId,sourceVersion,cardId,knowledge,questionType,p401Status,existingSecId,existingTypeId,existingLevel,candidateSecId,candidateTypeId,candidateLevel,notes';
  const mk = (rows) => '\uFEFF' + [head, ...rows].join('\r\n') + '\r\n';
  const empty = collect(fs.readFileSync(DEFAULT_WORKLIST, 'utf8'));
  ok('空白工作表 160 行：0 已填 / 160 未填 / 0 错误', empty.totalRows === 160 && empty.filled.length === 0 && empty.unfilled.length === 160 && empty.errors.length === 0 && Object.keys(empty.relations).length === 0, JSON.stringify({ t: empty.totalRows, f: empty.filled.length, u: empty.unfilled.length, e: empty.errors.length }));
  const one = collect(mk([
    'SX,数学,GK2026-SX-01,v7,M-SX-01,"定义域,值域",单选题,unmapped-alias-miss,,,,"SX-4-2","SX-4-2-T1",C,note',
    'SX,数学,GK2026-SX-02,v7,M-SX-02,"指数函数",单选题,unmapped-alias-miss,,,,"","","","note"',
    'WL,物理,GK2026-WL-01,none,,质点,单选题,unmapped-alias-miss,,,,"WL-1-1","WL-1-1-T1","",note',
  ]));
  ok('已填行转关系 JSON（含带逗号的引号 knowledge 字段不串列）', one.totalRows === 3 && one.filled.length === 2 && one.unfilled.length === 1 && one.errors.length === 0 && one.relations['GK2026-SX-01'].secId === 'SX-4-2' && one.relations['GK2026-SX-01'].typeId === 'SX-4-2-T1' && one.relations['GK2026-SX-01'].level === 'C' && one.relations['GK2026-WL-01'].subject === 'WL' && !('level' in one.relations['GK2026-WL-01']), JSON.stringify(one.relations));
  const half = collect(mk(['SX,数学,GK2026-SX-01,v7,M-SX-01,k,t,unmapped-alias-miss,,,,"SX-4-2","","",note']));
  ok('只填 secId 不填 typeId → 报错不输出关系', half.filled.length === 0 && half.errors.length === 1 && /只填一半/.test(half.errors[0]) && Object.keys(half.relations).length === 0, JSON.stringify(half.errors));
  const dup = collect(mk(['SX,数学,GK2026-SX-01,v7,M-SX-01,k,t,s,,,,"SX-4-2","SX-4-2-T1",C,n', 'SX,数学,GK2026-SX-01,v7,M-SX-01,k,t,s,,,,"SX-4-2","SX-4-2-T1",C,n']));
  ok('重复题号 → 报错且只保留首条', dup.errors.length === 1 && /重复/.test(dup.errors[0]) && dup.filled.length === 1, JSON.stringify(dup.errors));
  const noCols = collect('a,b\r\n1,2\r\n');
  ok('缺列直接报错', /缺列/.test(noCols.error || ''), noCols.error);
  console.log(`COLLECT SELFTEST ${pass === total ? 'PASS' : 'FAIL'} ${pass}/${total}`);
  process.exit(pass === total ? 0 : 1);
}

if (has('--help') || args.length === 0) {
  console.log('用法：node collect-p200-p401-relations-from-worklist.mjs --worklist <补关系工作表.csv> [--out <候选关系.json>] [--json]');
  console.log('说明：只读取工作表 candidateSecId/candidateTypeId/candidateLevel，输出给 preview-p200-p209-p401-relations.mjs --relations 用的候选关系 JSON；不写 P-401。');
  process.exit(0);
}

const worklist = val('--worklist') || DEFAULT_WORKLIST;
if (!fs.existsSync(worklist)) { console.error(`工作表不存在：${worklist}`); process.exit(2); }
const res = collect(fs.readFileSync(worklist, 'utf8'));
if (res.error) { console.error(`工作表错误：${res.error}`); process.exit(2); }
const report = {
  schema: SCHEMA,
  generatedAt: new Date().toISOString(),
  sourceWorklist: worklist,
  totalRows: res.totalRows,
  filledCount: res.filled.length,
  unfilledCount: res.unfilled.length,
  errors: res.errors,
  relationCount: Object.keys(res.relations).length,
  relations: res.relations,
};
if (val('--out')) {
  const outPath = val('--out');
  if (!outPath) { console.error('--out 需要路径'); process.exit(2); }
  fs.writeFileSync(outPath, JSON.stringify(res.relations, null, 2) + '\n', 'utf8');
}
if (has('--json')) console.log(JSON.stringify(report, null, 2));
else {
  console.log(`P-401 补关系工作表收集 · ${path.basename(worklist)}`);
  console.log(`总行 ${report.totalRows} → 已填 ${report.filledCount} / 未填 ${report.unfilledCount} / 错误 ${report.errors.length} / 可输出关系 ${report.relationCount}`);
  if (report.errors.length) console.log(`错误：${report.errors.slice(0, 5).join('；')}${report.errors.length > 5 ? ' …' : ''}`);
  console.log('只读工作表；输出仅为候选关系草稿，需交 preview 预检后才可给 P-401 owner 审核。');
}
process.exit(res.errors.length ? 1 : 0);
