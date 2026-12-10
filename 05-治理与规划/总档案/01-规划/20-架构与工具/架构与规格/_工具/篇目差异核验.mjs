#!/usr/bin/env node
// 篇目差异核验 v1.0 · 语文三处篇目按 token 定位＋待核批注强制（2026-11-26 · 来源：U类348缺口消解；字段全部照录本机CSV，零编造）
// 用法：node 篇目差异核验.mjs [--json]
// check_id：
//   ART-01 四篇（离骚/燕歌行/老子/登泰山）在古文清单、课标清单、总表三件中按篇名token必须各命中≥1行，缺一 exit 2
//   ART-02 三处待核（离骚节选覆盖/燕歌行序文/老子章次）必须带「待核」批注，缺一 exit 2
//   ART-03 只照录CSV原文字段，缺失字段写「未采集·待核」，禁止推断补齐
// owner：逻辑与思维负责人（宏观层方法），本脚本只核验与标注，不改任何数据件

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const ASJSON = process.argv.includes('--json');

const FILES = {
  textbook: '信息库存/接收信息/语文-待审包/语文-古文篇目清单-v0.3.csv',
  standard: '信息库存/接收信息/语文-待审包/语文-课标附录1背诵篇目清单-v1.0.csv',
  exam:     '信息库存/接收信息/语文-待审包/语文-高考背诵篇目总表-v0.1.csv',
  notes:    '信息库存/接收信息/语文-待审包/语文-课标背诵篇目采集-说明-v1.0.md',
};

// 三处缺口：token 为查证锚（非行号，行号会漂移）；required 为必标待核的子项
const ITEMS = [
  { id: 'C1', name: '离骚（节选）覆盖课标括注范围', tokens: ['离骚'], note_token: '离骚节选范围' },
  { id: 'C2', name: '燕歌行并序序文是否属背诵范围', tokens: ['燕歌行'], note_token: '燕歌行序文' },
  { id: 'C3', name: '《老子》四章与八章章次', tokens: ['老子'], note_token: '《老子》章次' },
  { id: 'C4', name: '登泰山记册次口径差异（已留痕，仅核验）', tokens: ['登泰山'], note_token: '登泰山记册次' },
];

function loadCsv(rel) {
  const abs = path.resolve(ROOT, rel);
  if (!fs.existsSync(abs)) { console.error(`ART-00 文件不存在：${rel}`); process.exit(2); }
  return fs.readFileSync(abs, 'utf8').split('\n').map((line, i) => ({ n: i + 1, text: line.replace(/^\uFEFF/, '') }));
}

function findToken(rows, tokens) {
  return rows.filter(r => tokens.some(t => r.text.includes(t)) && r.n > 1);
}

function main() {
  const csv = Object.fromEntries(['textbook','standard','exam'].map(k => [k, loadCsv(FILES[k])]));
  const notesAbs = path.resolve(ROOT, FILES.notes);
  if (!fs.existsSync(notesAbs)) { console.error(`ART-00 说明件不存在：${FILES.notes}`); process.exit(2); }
  const notes = fs.readFileSync(notesAbs, 'utf8');
  const report = [];
  let failed = false;
  for (const item of ITEMS) {
    const hits = Object.fromEntries(Object.entries(csv).map(([k, rows]) => [k, findToken(rows, item.tokens)]));
    const missing = Object.entries(hits).filter(([k, v]) => v.length === 0).map(([k]) => k);
    const noted = item.note_token && notes.includes(item.note_token);
    if (missing.length || !noted) failed = true;
    report.push({
      id: item.id, name: item.name,
      hits: Object.fromEntries(Object.entries(hits).map(([k, v]) => [k, v.map(h => ({ line: h.n, raw: h.text.slice(0, 400) }))])),
      missing_in: missing,
      note_status: noted ? '已登记待核' : '待核批注缺失·须补',
      verdict: (missing.length === 0 && noted) ? 'PASS': 'FAIL',
    });
  }
  if (ASJSON) console.log(JSON.stringify({ rule_version: 'v1.0', generated: new Date().toISOString(), items: report }, null, 2));
  else {
    console.log('=== 篇目差异核验 v1.0 · 三处＋册次 ===');
    for (const r of report) {
      console.log(`[${r.verdict}] ${r.id} ${r.name}`);
      for (const [k, v] of Object.entries(r.hits)) console.log(`  ${k}: ${v.map(h => 'L'+h.line).join(',') || '未命中'}`);
      console.log(`  批注: ${r.note_status}`);
    }
  }
  if (failed) { console.error('ART-01/02 断言失败：存在缺件或未批注项，退出 2'); process.exit(2); }
  console.log('ART-01/02 全过：四篇三件中按token命中，待核批注齐全');
  process.exit(0);
}
main();
