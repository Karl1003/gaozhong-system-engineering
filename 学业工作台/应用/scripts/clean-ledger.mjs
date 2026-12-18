#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(SCRIPT_DIR, '..');
const WORKBENCH_ROOT = path.resolve(APP_ROOT, '..');
const SUBJECTS = new Set(['YW', 'SX', 'YY', 'WL', 'HX', 'SW', 'ALL']);
const KINDS = new Set(['wrong', 'question', 'point', 'todo', 'review']);
const ACTS = new Set(['test', 'study', 'drill', 'review']);
const RESULTS = new Set(['right', 'wrong', 'partial', 'skip']);
const WRONGS = new Set(['concept', 'calc', 'direction', 'careless', 'none']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const BAD_CHAR_RE = /\uFFFD/;

function stripBom(text) { return String(text || '').replace(/^\uFEFF/, ''); }
function isValidDate(s) {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(s + 'T12:00:00');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
function pad(n) { return String(n).padStart(2, '0'); }
function stamp() { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`; }
function ensureDir(dir) { fs.mkdirSync(dir, { recursive: true }); }
function writeReport(outDir, name, data) {
  ensureDir(outDir);
  fs.writeFileSync(path.join(outDir, name + '.json'), JSON.stringify(data, null, 2) + '\n', 'utf8');
  const md = renderMarkdown(name, data);
  fs.writeFileSync(path.join(outDir, name + '.md'), md, 'utf8');
}
function renderMarkdown(name, data) {
  const lines = [`# ${name}`, '', `- 生成时间：${data.generatedAt}`, `- 模式：${data.mode}`, `- 结论：${data.conclusion}`];
  if (data.sources) {
    lines.push('', '## 来源', '');
    data.sources.forEach(s => lines.push(`- ${s.file}：${s.rows} 行，表头 ${s.columns.join(' / ') || '无'}`));
  }
  if (data.rows !== undefined) lines.push('', `- 输出记录：${data.rows} 行${data.dedupe ? '（已按整行去重）' : '（未去重）'}`);
  if (data.valid !== undefined) lines.push('', `- 有效记录：${data.valid} 条；隔离：${data.quarantined} 条；原始：${data.total} 条`);
  if (data.missingByColumn && Object.keys(data.missingByColumn).length) {
    lines.push('', '## 缺失值', '');
    Object.entries(data.missingByColumn).forEach(([k, v]) => lines.push(`- ${k}：${v}`));
  }
  if (data.typeProfile && Object.keys(data.typeProfile).length) {
    lines.push('', '## 字段类型画像', '');
    Object.entries(data.typeProfile).forEach(([k, v]) => lines.push(`- ${k}：${Object.entries(v).filter(([, n]) => n).map(([t, n]) => `${t} ${n}`).join('，')}`));
  }
  if (data.issues && data.issues.length) {
    lines.push('', '## 问题', '');
    data.issues.slice(0, 80).forEach(x => lines.push(`- [${x.severity}] ${x.type}${x.row ? ' 第 ' + x.row + ' 行' : ''}${x.column ? ' · ' + x.column : ''}：${x.message}`));
    if (data.issues.length > 80) lines.push(`- ……其余 ${data.issues.length - 80} 条见 JSON`);
  }
  if (data.needsUserParse && data.needsUserParse.length) {
    lines.push('', '## 需要用户确认（未自动修复）', '');
    data.needsUserParse.slice(0, 40).forEach(x => lines.push(`- ${x.file || ''}${x.row ? ' 第 ' + x.row + ' 行' : ''}：${x.message}`));
  }
  if (data.note) lines.push('', `> ${data.note}`);
  return lines.join('\n') + '\n';
}
function parseDelimited(text, delim) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"' && cell === '') { quoted = true; continue; }
    if (ch === delim) { row.push(cell); cell = ''; continue; }
    if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
      continue;
    }
    cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
function detectDelimiter(file, text) {
  if (/\.tsv$/i.test(file)) return '\t';
  const first = text.split(/\r?\n/)[0] || '';
  return (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? '\t' : ',';
}
function normalizeHeader(cells) { return cells.map(c => String(c || '').trim().replace(/\s+/g, ' ')); }
function isBlankRow(row) { return row.every(c => String(c || '').trim() === ''); }
function csvCell(v) {
  const s = String(v == null ? '' : v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function typeOfCell(v) {
  if (v === '') return 'empty';
  if (/^-?\d+(\.\d+)?%?$/.test(v)) return 'number';
  if (isValidDate(v)) return 'date';
  if (/^\d{4}-\d{2}-\d{2}T/.test(v)) return 'datetime';
  return 'text';
}
function mergeTables(files, outDir, options = {}) {
  const sources = [];
  const issues = [];
  const needsUserParse = [];
  let header = null;
  let merged = [];
  let droppedBlank = 0;
  let dedupe = !!options.dedupe;
  for (const file of files) {
    const abs = path.resolve(file);
    const raw = stripBom(fs.readFileSync(abs, 'utf8'));
    if (BAD_CHAR_RE.test(raw)) {
      needsUserParse.push({ file, message: '检测到 Unicode 替换字符 U+FFFD，可能编码不明或文件损坏；停止自动清洗，请先确认编码/导出源' });
      continue;
    }
    const delim = detectDelimiter(abs, raw);
    const rows = parseDelimited(raw, delim);
    while (rows.length && isBlankRow(rows[rows.length - 1])) rows.pop();
    if (!rows.length) { issues.push({ severity: 'error', type: 'empty_file', file, message: '文件没有表头或数据' }); continue; }
    const h = normalizeHeader(rows[0]);
    if (h.some(x => !x)) { needsUserParse.push({ file, row: 1, message: '表头存在空列名，列含义不唯一' }); continue; }
    if (header && (header.length !== h.length || header.some((v, i) => v !== h[i]))) {
      needsUserParse.push({ file, row: 1, message: `表头不一致：期望 ${header.join(' / ')}，实际 ${h.join(' / ')}` });
      continue;
    }
    if (!header) header = h;
    let kept = 0;
    for (let r = 1; r < rows.length; r++) {
      if (isBlankRow(rows[r])) { droppedBlank++; continue; }
      const vals = header.map((_, i) => String(rows[r][i] == null ? '' : rows[r][i]).trim());
      if (vals.some(v => BAD_CHAR_RE.test(v))) {
        needsUserParse.push({ file, row: r + 1, message: '单元格含 U+FFFD，需确认原编码后再处理' });
        continue;
      }
      merged.push(vals); kept++;
    }
    sources.push({ file, rows: kept, columns: h, delimiter: delim === '\t' ? 'tab' : 'comma' });
  }
  if (!header) {
    const data = { schema: 'workbench/ledger-clean/v1', mode: 'merge_only', generatedAt: new Date().toISOString(), sources, rows: 0, columns: [], conclusion: 'FAIL：没有可合并的表', needsUserParse, issues };
    writeReport(outDir, 'quality-report', data);
    return { ok: false, blocked: true, data };
  }
  const before = merged.length;
  if (dedupe) {
    const seen = new Set(); merged = merged.filter(r => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; });
  }
  const counts = new Map();
  merged.forEach(r => { const k = JSON.stringify(r); counts.set(k, (counts.get(k) || 0) + 1); });
  const duplicateRows = [...counts.values()].filter(n => n > 1).reduce((a, n) => a + n - 1, 0);
  const missingByColumn = {}, typeProfile = {};
  header.forEach((col, i) => {
    const prof = { empty: 0, number: 0, date: 0, datetime: 0, text: 0 };
    merged.forEach(r => { const t = typeOfCell(r[i]); prof[t]++; });
    missingByColumn[col] = prof.empty;
    typeProfile[col] = prof;
    const nonEmpty = ['number', 'date', 'datetime', 'text'].filter(t => prof[t] > 0);
    if (nonEmpty.length > 1) issues.push({ severity: 'warning', type: 'mixed_type', column: col, message: `同列存在多种类型：${nonEmpty.join(' / ')}` });
  });
  if (duplicateRows) issues.push({ severity: dedupe ? 'info' : 'warning', type: 'duplicate_rows', message: dedupe ? `整行重复 ${duplicateRows} 行已去除` : `整行重复 ${duplicateRows} 行（未自动删除）` });
  if (droppedBlank) issues.push({ severity: 'info', type: 'blank_rows', message: `跳过空白行 ${droppedBlank} 行` });
  const blocked = needsUserParse.length > 0;
  ensureDir(outDir);
  if (!blocked) {
    const lines = [header.map(csvCell).join(','), ...merged.map(r => r.map(csvCell).join(','))];
    fs.writeFileSync(path.join(outDir, 'clean.csv'), '\uFEFF' + lines.join('\r\n') + '\r\n', 'utf8');
  }
  const data = {
    schema: 'workbench/ledger-clean/v1', mode: dedupe ? 'merge_validate_dedupe' : 'merge_only', generatedAt: new Date().toISOString(),
    sources, rows: merged.length, inputRows: before, columns: header, dedupe, duplicateRows, missingByColumn, typeProfile, issues, needsUserParse,
    conclusion: blocked ? 'FAIL：存在需用户确认的解析问题，未写出 clean.csv' : 'PASS：已写出 clean.csv 与质量报告',
    note: '只读原始文件；按规范化后完全同名列纵向合并；不推断同义列；未通过 --dedupe 时不去重、不补空、不纠错。'
  };
  writeReport(outDir, 'quality-report', data);
  return { ok: !blocked, blocked, data };
}
function validateLedgerRecord(rec, lineNo, seenIds, issues) {
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) { issues.push({ severity: 'error', type: 'not_object', row: lineNo, message: '不是 JSON 对象' }); return false; }
  let ok = true;
  const bad = (type, column, message) => { ok = false; issues.push({ severity: 'error', type, row: lineNo, column, message }); };
  const text = String(rec.text == null ? '' : rec.text).trim();
  const raw = String(rec.raw == null ? '' : rec.raw).trim();
  if (!text && !raw) bad('missing_text', 'text', 'text 与 raw 均为空');
  if (rec.schema && rec.schema !== 'study-note/v2') issues.push({ severity: 'warning', type: 'schema_version', row: lineNo, column: 'schema', message: `旧 schema=${rec.schema}，按原样保留` });
  if (rec.subject !== undefined && !SUBJECTS.has(rec.subject)) bad('invalid_subject', 'subject', `未知学科：${rec.subject}`);
  if (rec.kind !== undefined && !KINDS.has(rec.kind)) bad('invalid_kind', 'kind', `未知 kind：${rec.kind}`);
  if (rec.act !== undefined && !ACTS.has(rec.act)) bad('invalid_act', 'act', `未知 act：${rec.act}`);
  if (rec.result !== undefined && !RESULTS.has(rec.result)) bad('invalid_result', 'result', `未知 result：${rec.result}`);
  if (rec.wrong !== undefined && !WRONGS.has(rec.wrong)) bad('invalid_wrong', 'wrong', `未知 wrong：${rec.wrong}`);
  if (rec.date !== undefined && !isValidDate(String(rec.date))) bad('invalid_date', 'date', `日期不是 YYYY-MM-DD：${rec.date}`);
  if (rec.due !== undefined && !isValidDate(String(rec.due))) bad('invalid_due', 'due', `到期日不是 YYYY-MM-DD：${rec.due}`);
  if (rec.schema === 'study-note/v2') {
    if (!text) bad('missing_text', 'text', 'v2 记录缺少 text');
    if (!rec.date || !isValidDate(String(rec.date))) bad('missing_date', 'date', 'v2 记录缺少合法 date');
    if (!rec.subject || !SUBJECTS.has(rec.subject)) bad('missing_subject', 'subject', 'v2 记录缺少合法 subject');
    if (!rec.kind || !KINDS.has(rec.kind)) bad('missing_kind', 'kind', 'v2 记录缺少合法 kind');
  }
  if (rec.id) {
    const id = String(rec.id);
    if (seenIds.has(id)) { ok = false; issues.push({ severity: 'error', type: 'duplicate_id', row: lineNo, column: 'id', message: `重复 id：${id}` }); }
    else seenIds.add(id);
  }
  return ok;
}
function cleanLedger(file, outDir) {
  const abs = path.resolve(file);
  const raw = stripBom(fs.readFileSync(abs, 'utf8'));
  const lines = raw.split(/\r?\n/);
  const issues = [], needsUserParse = [], valid = [], quarantined = [];
  const seenIds = new Set();
  let total = 0;
  lines.forEach((line, idx) => {
    const s = line.trim();
    if (!s) return;
    total++;
    const lineNo = idx + 1;
    if (BAD_CHAR_RE.test(s)) {
      needsUserParse.push({ file, row: lineNo, message: '记录含 U+FFFD，需确认原编码，未自动修复' });
      quarantined.push({ line: lineNo, reason: 'needs_user_parse', raw: s });
      return;
    }
    let rec;
    try { rec = JSON.parse(s); } catch (e) {
      issues.push({ severity: 'error', type: 'invalid_json', row: lineNo, message: 'JSON 解析失败：' + e.message });
      quarantined.push({ line: lineNo, reason: 'invalid_json', raw: s });
      return;
    }
    const before = issues.length;
    const ok = validateLedgerRecord(rec, lineNo, seenIds, issues);
    if (ok) valid.push(s);
    else quarantined.push({ line: lineNo, reason: issues.slice(before).map(x => x.type).join(','), raw: s });
  });
  ensureDir(outDir);
  fs.writeFileSync(path.join(outDir, 'clean.jsonl'), valid.length ? valid.join('\n') + '\n' : '', 'utf8');
  fs.writeFileSync(path.join(outDir, 'quarantine.jsonl'), quarantined.length ? quarantined.map(q => JSON.stringify(q)).join('\n') + '\n' : '', 'utf8');
  const blocked = needsUserParse.length > 0;
  const data = {
    schema: 'workbench/ledger-clean/v1', mode: 'ledger_validate', generatedAt: new Date().toISOString(), sources: [{ file, rows: total, columns: ['study-note'] }],
    total, valid: valid.length, quarantined: quarantined.length, issues, needsUserParse,
    conclusion: blocked ? 'FAIL：存在需用户确认的编码问题；clean.jsonl 仅保留可判定有效记录' : (total ? 'PASS：已校验并写出 clean.jsonl / quarantine.jsonl' : 'PASS：台账为空，未造数'),
    note: '只读原始 记录.jsonl；clean.jsonl 为直接可用的原始记录行；异常行进 quarantine.jsonl，不自动纠错、不补字段。'
  };
  writeReport(outDir, 'ledger-quality-report', data);
  return { ok: !blocked, blocked, data };
}
function parseCli(argv) {
  const modeIdx = argv.findIndex(a => ['--merge', '--ledger', '--self-test', '--help'].includes(a));
  if (modeIdx < 0) return { mode: 'help' };
  const mode = argv[modeIdx].slice(2);
  if (mode === 'help' || mode === 'self-test') return { mode };
  const outIdx = argv.indexOf('--out');
  const out = outIdx >= 0 ? argv[outIdx + 1] : '';
  if (mode === 'ledger') {
    const after = argv[modeIdx + 1];
    const file = after && !after.startsWith('--') ? after : path.join(WORKBENCH_ROOT, '工作台账', '学习记录', '记录.jsonl');
    return { mode, file, out, dedupe: argv.includes('--dedupe') };
  }
  const files = [];
  for (let i = modeIdx + 1; i < argv.length; i++) {
    if (argv[i] === '--out') { i++; continue; }
    if (argv[i] === '--dedupe') continue;
    if (argv[i].startsWith('--')) break;
    files.push(argv[i]);
  }
  return { mode: 'merge', files, out, dedupe: argv.includes('--dedupe') };
}
function usage() {
  console.log(`用法：
  node clean-ledger.mjs --merge <a.csv> [b.tsv ...] --out <目录> [--dedupe]
  node clean-ledger.mjs --ledger [记录.jsonl] --out <目录>
  node clean-ledger.mjs --self-test`);
}
function selfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-clean-'));
  try {
    const a = path.join(dir, 'a.csv'), b = path.join(dir, 'b.csv'), bad = path.join(dir, 'bad.csv'), c = path.join(dir, 'c.csv');
    fs.writeFileSync(a, '\uFEFF日期,学科,分数\n2026-12-18,数学,90\n\n', 'utf8');
    fs.writeFileSync(b, '日期,学科,分数\n2026-12-17,语文,88\n2026-12-18,数学,90\n', 'utf8');
    fs.writeFileSync(bad, '日期,学科,分数\n2026-12-17,\uFFFD,88\n', 'utf8');
    fs.writeFileSync(c, '日期,科目,分数\n2026-12-17,语文,88\n', 'utf8');
    const r1 = mergeTables([a, b], path.join(dir, 'out1'));
    assert.equal(r1.ok, true);
    assert.equal(r1.data.rows, 3);
    assert.equal(r1.data.duplicateRows, 1);
    assert.equal(fs.existsSync(path.join(dir, 'out1', 'clean.csv')), true);
    const r2 = mergeTables([a, b], path.join(dir, 'out2'), { dedupe: true });
    assert.equal(r2.data.rows, 2);
    const r3 = mergeTables([a, bad], path.join(dir, 'out3'));
    assert.equal(r3.ok, false);
    assert.equal(fs.existsSync(path.join(dir, 'out3', 'clean.csv')), false);
    const r4 = mergeTables([a, c], path.join(dir, 'out4'));
    assert.equal(r4.ok, false);
    assert.ok(r4.data.needsUserParse.length > 0);
    const ledger = path.join(dir, '记录.jsonl');
    fs.writeFileSync(ledger, [
      JSON.stringify({ schema: 'study-note/v2', id: 'sn-1', date: '2026-12-18', subject: 'SX', kind: 'wrong', text: '函数定义域错', act: 'test', result: 'wrong' }),
      JSON.stringify({ schema: 'study-note/v2', id: 'sn-1', date: '2026-13-99', subject: 'XX', kind: 'bad', text: '' }),
      '{bad json',
      ''
    ].join('\n'), 'utf8');
    const r5 = cleanLedger(ledger, path.join(dir, 'out5'));
    assert.equal(r5.ok, true);
    assert.equal(r5.data.total, 3);
    assert.equal(r5.data.valid, 1);
    assert.equal(r5.data.quarantined, 2);
    const empty = path.join(dir, 'empty.jsonl');
    fs.writeFileSync(empty, '', 'utf8');
    const r6 = cleanLedger(empty, path.join(dir, 'out6'));
    assert.equal(r6.ok, true);
    assert.equal(r6.data.total, 0);
    console.log('self-test PASS：合并/去重/编码阻断/表头不一致/台账校验/空台账 6 项通过');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
function main() {
  const args = parseCli(process.argv.slice(2));
  if (args.mode === 'help') { usage(); return 0; }
  if (args.mode === 'self-test') { selfTest(); return 0; }
  if (!args.out) { console.error('缺少 --out <目录>'); usage(); return 1; }
  if (args.mode === 'merge') {
    if (!args.files.length) { console.error('缺少待合并文件'); return 1; }
    const r = mergeTables(args.files, path.resolve(args.out), { dedupe: args.dedupe });
    console.log(`${r.data.conclusion}；输出 ${args.out}`);
    return r.ok ? 0 : 2;
  }
  const r = cleanLedger(args.file, path.resolve(args.out));
  console.log(`${r.data.conclusion}；有效 ${r.data.valid}/${r.data.total}；输出 ${args.out}`);
  return r.ok ? 0 : 2;
}
process.exitCode = main();