#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = "E:\\高中系统工程\\学业工作台\\收件箱\\20261214-必修一深化";
const SUBJ = ["物理", "数学", "化学", "生物", "语文", "英语"];
const MIN = { 物理: 10, 数学: 20, 化学: 10, 生物: 10, 语文: 10, 英语: 10 };
const PRE = { 物理: "WL-TK-", 数学: "SX-TK-", 化学: "HX-TK-", 生物: "SW-TK-", 语文: "YW-TK-", 英语: "YY-TK-" };
const COMMON = ["id", "title", "subject", "kind", "level", "definition", "exam", "position", "textbook", "source", "verify", "body"];
const BODY = ["block", "stem", "options", "answer", "analysis", "points", "difficulty", "trap", "paper", "qno", "origin"];

const fails = [];
const warns = [];
const rows = [];

for (const subject of SUBJ) {
  const p = join(ROOT, subject, "题库补录.json");
  if (!existsSync(p)) {
    if (subject === "数学") continue;
    fails.push(`${subject}: 缺 题库补录.json`);
    continue;
  }
  let d;
  try {
    d = JSON.parse(readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
  } catch (e) {
    fails.push(`${subject}: 解析失败 ${e.message}`);
    continue;
  }
  if (d.schema !== "workbench/deepen/v1") fails.push(`${subject}: schema 不对`);
  if (d.subject !== subject) fails.push(`${subject}: subject=${d.subject}`);
  const items = Array.isArray(d.items) ? d.items : [];
  if (d.count !== items.length) fails.push(`${subject}: count=${d.count} 与 ${items.length} 不符`);
  if (items.length < MIN[subject]) fails.push(`${subject}: ${items.length} < 下限 ${MIN[subject]}`);
  if (!Array.isArray(d.bank) || !d.bank.length) fails.push(`${subject}: bank 为空`);
  let papers = 0;
  for (const it of items) {
    const tag = `${subject}/${it.id || "<无id>"}`;
    for (const k of COMMON) if (!(k in it)) fails.push(`${tag}: 缺 ${k}`);
    if (!String(it.id || "").startsWith(PRE[subject])) fails.push(`${tag}: id 前缀应为 ${PRE[subject]}`);
    if (it.kind !== "question") fails.push(`${tag}: kind=${it.kind}`);
    if (!["A", "B", "C"].includes(it.level)) fails.push(`${tag}: level=${it.level}`);
    if (!["已核", "待核"].includes(it.verify)) fails.push(`${tag}: verify=${it.verify}`);
    for (const k of ["definition", "exam", "position", "textbook", "source"]) {
      if (!String(it[k] || "").trim()) fails.push(`${tag}: ${k} 为空`);
    }
    if (!String(it.textbook).includes("必修")) fails.push(`${tag}: textbook 未写册次`);
    if (!/第[Xx0-9一二三四五六七八九十]+[章节]|Unit|单元/.test(String(it.textbook))) fails.push(`${tag}: textbook 未落到章/单元`);
    if (!String(it.source).includes("题")) fails.push(`${tag}: source 未写题号`);
    if (String(it.source).includes("相关章节")) fails.push(`${tag}: source 出现「相关章节」`);
    const b = it.body;
    if (!b || typeof b !== "object") {
      fails.push(`${tag}: body 不是对象`);
      continue;
    }
    for (const k of BODY) if (!(k in b)) fails.push(`${tag}: body 缺 ${k}`);
    if (!String(b.stem || "").trim()) fails.push(`${tag}: stem 为空`);
    if (!String(b.answer || "").trim()) fails.push(`${tag}: answer 为空`);
    if (!Array.isArray(b.analysis) || b.analysis.length < 2) fails.push(`${tag}: analysis < 2 步`);
    if (!Array.isArray(b.points) || !b.points.length) fails.push(`${tag}: points 为空`);
    if (!Array.isArray(b.options) && b.options !== null) fails.push(`${tag}: options 应为数组或 null`);
    if (Array.isArray(b.options) && (b.options.length < 2 || b.options.length > 8)) fails.push(`${tag}: 选项数 ${b.options.length} 不合（2–8）`);
    if (Array.isArray(b.options) && b.options.length !== 4) warns.push(`${tag}: 选项 ${b.options.length} 项（非 4 项题型，需人工确认题型一致）`);
    if (!["易", "中", "难"].includes(b.difficulty)) warns.push(`${tag}: difficulty=${b.difficulty}`);
    if (!String(b.qno || "").trim()) fails.push(`${tag}: qno 为空（要对回原卷题号）`);
    if (!String(b.paper || "").trim()) fails.push(`${tag}: paper 为空`);
    if (b.origin !== "题库原题") warns.push(`${tag}: origin=${b.origin}`);
    if (it.verify === "已核" && /待核/.test(String(it.source))) fails.push(`${tag}: source 待核却标已核`);
    papers += 1;
  }
  const sel = items.filter((i) => Array.isArray(i.body.options)).length;
  rows.push({ subject, n: items.length, sel, papers: d.bank.length, bank: d.bank.map((x) => x.paper) });
}

console.log("题库补录");
for (const r of rows) {
  console.log(`  ${r.subject}: ${r.n} 题（选择 ${r.sel}）｜卷 ${r.papers}: ${r.bank.join("、").slice(0, 80)}`);
}
console.log(`合计 ${rows.reduce((a, r) => a + r.n, 0)} 题`);
for (const w of warns.slice(0, 30)) console.log("WARN", w);
for (const f of fails.slice(0, 60)) console.log("FAIL", f);
console.log(`FAIL ${fails.length} / WARN ${warns.length}`);
process.exit(fails.length ? 1 : 0);
