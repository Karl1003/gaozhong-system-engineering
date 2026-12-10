#!/usr/bin/env node
// 派生字段断言 v1.0 · R-06 数据件回改守恒（2026-11-26 · 依据裁定单 v1.2 §五 R-06／§七 L208）
// 用法：node 派生字段断言.mjs [--json] [--demo] [--before <改前数据件.json>]
// check_id：
//   DF-01 两表 code 集合与条数守恒：examaxis ↔ exam_discern 必须一一对应
//   DF-02 big 联动：examaxis.big === exam_discern.name（实测 44/44）
//   DF-03 discern 文本联动：discern 含本条 big（实测 44/44）
//   DF-04 peers 引用完整性：每个 peer code 必须存在于 examaxis（实测 132/132）；
//         **不检查 peers 与 big 同值**——实测同 big 仅 18/132、跨 big 114，跨 big 是辨析对照设计，写同值断言会造 114 条误报
//   DF-05 --before 模式：只许字段订正与条目标记，结构字段（code/subject/type/how/trap）不得变，条目不得删
// 失败动作：任一断言失败 exit 2；owner 逻辑与思维负责人（判据执行器，不写任何数据件）
// 数据真源：产出物/台/学业工作台/学业工作台-数据-v3.8.11.json（8,484,714B，meta.version=V3.8.11）

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const DATA = path.join(ROOT, '产出物/台/学业工作台/学业工作台-数据-v3.8.11.json');
const ARGS = process.argv.slice(2);
const ASJSON = ARGS.includes('--json');
const DEMO = ARGS.includes('--demo');
const bi = ARGS.indexOf('--before');
const BEFORE = bi >= 0 ? ARGS[bi + 1] : null;

function load(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function assertData(j, label, results) {
  const axis = j.examaxis || [];
  const disc = j.exam_discern || [];
  const A = new Map(axis.map(e => [e.code, e]));
  const D = new Map(disc.map(e => [e.code, e]));
  // DF-01
  const missingInD = axis.map(e => e.code).filter(c => !D.has(c));
  const missingInA = disc.map(e => e.code).filter(c => !A.has(c));
  results.push({ id: 'DF-01', label, ok: missingInD.length === 0 && missingInA.length === 0 && axis.length === disc.length,
    detail: `axis=${axis.length} discern=${disc.length} 缺discern=${missingInD.join(',')||'无'} 缺axis=${missingInA.join(',')||'无'}` });
  // DF-02
  let nOk = 0, nBad = [];
  for (const a of axis) { const d = D.get(a.code); if (d && a.big === d.name) nOk++; else nBad.push(a.code); }
  results.push({ id: 'DF-02', label, ok: nBad.length === 0,
    detail: `big===name ${nOk}/${axis.length} 不符=${nBad.join(',')||'无'}` });
  // DF-03
  let dOk = 0, dBad = [];
  for (const a of axis) { const d = D.get(a.code); if (d && a.big && (d.discern || '').includes(a.big)) dOk++; else dBad.push(a.code); }
  results.push({ id: 'DF-03', label, ok: dBad.length === 0,
    detail: `discern含big ${dOk}/${axis.length} 不符=${dBad.join(',')||'无'}` });
  // DF-04（只查引用存在，不查同 big）
  let pOk = 0, pBad = [];
  for (const d of disc) for (const p of (d.peers || [])) { if (A.has(p)) pOk++; else pBad.push(d.code + '->' + p); }
  results.push({ id: 'DF-04', label, ok: pBad.length === 0,
    detail: `peers引用存在 ${pOk} 失效=${pBad.join(',')||'无'}` });
  return { axis, disc, A, D };
}

function assertBefore(before, after, results) {
  const bA = new Map((before.examaxis || []).map(e => [e.code, e]));
  const aA = new Map((after.examaxis || []).map(e => [e.code, e]));
  const del = [...bA.keys()].filter(c => !aA.has(c));
  const add = [...aA.keys()].filter(c => !bA.has(c));
  const structBad = [];
  for (const [c, e] of bA) { const n = aA.get(c); if (!n) continue;
    for (const f of ['code', 'subject', 'type', 'how', 'trap']) if (e[f] !== n[f]) structBad.push(c + '.' + f);
  }
  results.push({ id: 'DF-05a', label: 'before', ok: del.length === 0 && add.length === 0,
    detail: `删除=${del.join(',')||'无'} 新增=${add.join(',')||'无'}` });
  results.push({ id: 'DF-05b', label: 'before', ok: structBad.length === 0,
    detail: `结构字段变动=${structBad.join(',')||'无'}` });
}

const results = [];
const j = load(DATA);
const cur = assertData(j, 'real', results);
if (BEFORE) assertBefore(load(BEFORE), j, results);

if (DEMO) {
  // 回归样例：内存中注入三处已知错误，验证断言会拦住；不落盘、不进真数据
  const bad = JSON.parse(JSON.stringify(j));
  bad.exam_discern[0].name = '__注入错误__';
  bad.exam_discern[1].discern = '__注入错误__';
  bad.exam_discern[2].peers = ['NO-SUCH-CODE'];
  const demo = [];
  assertData(bad, 'demo', demo);
  results.push(...demo.filter(r => !r.ok));
}

const fails = results.filter(r => !r.ok);
if (ASJSON) console.log(JSON.stringify({ data: DATA, checked: results.length, fails }, null, 2));
else {
  console.log('派生字段断言 v1.0 · ' + DATA.slice(ROOT.length + 1));
  for (const r of results) console.log(`[${r.ok ? 'PASS' : 'FAIL'}] ${r.id} (${r.label}) ${r.detail}`);
  console.log(`合计 ${results.length} 项，失败 ${fails.length} 项`);
}
process.exit(fails.length ? 2 : 0);
