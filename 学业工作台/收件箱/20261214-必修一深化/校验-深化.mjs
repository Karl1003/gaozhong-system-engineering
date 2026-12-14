#!/usr/bin/env node
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = "E:\\高中系统工程\\学业工作台\\收件箱\\20261214-必修一深化";
const COMMON = ["id", "title", "subject", "kind", "level", "definition", "exam", "position", "textbook", "source", "verify", "body"];

const SPEC = {
  物理: { file: "物理-公式与模型链.json", dimension: "必修一公式与模型链", min: 55, kinds: ["formula", "model"] },
  数学: { file: "数学-函数主线与公式链.json", dimension: "必修一函数主线与公式链", min: 25, kinds: [], lite: true },
  化学: { file: "化学-实验卡.json", dimension: "必修一实验卡", min: 30, kinds: ["lab"] },
  生物: { file: "生物-结构与代谢链.json", dimension: "必修一结构与代谢链", min: 50, kinds: ["structure", "process"] },
  语文: { file: "语文-文言实词与必背.json", dimension: "必修一文言实词与必背篇目", min: 77, kinds: ["classical-word", "recite"] },
  英语: { file: "英语-词汇与语法.json", dimension: "必修一词汇与语法点", min: 92, kinds: ["vocab", "grammar"] },
  跨科: { file: "跨科-板块题组.json", dimension: "必修一板块题组", min: 99, kinds: ["question"] },
};

const BODY = {
  formula: { expr: "str", unit: "str", cond: "str", variables: "arr", up: "arr", down: "arr" },
  model: { chain: "arr", typical: "str", boundary: "str" },
  concept: { def: "str", notation: "str", properties: "arr", graphNote: "str", up: "arr", down: "arr" },
  method: { steps: "arr", whenToUse: "str", errors: "arr" },
  lab: { operation: "arr", phenomenon: "arr", conclusion: "str", equation: "str|empty", error: "arr", safety: "str" },
  structure: { parts: "arr", up: "arr", down: "arr" },
  process: { stages: "arr", up: "arr", down: "arr" },
  "classical-word": { char: "str", pinyin: "str", senses: "arr", errors: "arr" },
  recite: { piece: "str", author: "str", dynasty: "str", genre: "str", lines: "arr", mustKnow: "arr", errors: "arr" },
  vocab: { word: "str", pos: "str", meaning: "str", example: "str", collocation: "str", family: "arr" },
  grammar: { point: "str", rule: "str", forms: "arr", examples: "arr", errors: "arr" },
  question: { block: "str", stem: "str", options: "arr|nil", answer: "str", analysis: "arr", points: "arr", difficulty: "str", trap: "str" },
};

const fails = [];
const warns = [];
const rows = [];
const pending = [];

function text(v) {
  return typeof v === "string" ? v.trim() : "";
}

for (const [subject, spec] of Object.entries(SPEC)) {
  const p = join(ROOT, subject, spec.file);
  if (!existsSync(p)) {
    fails.push(`${subject}: 缺文件 ${spec.file}`);
    continue;
  }
  let data;
  try {
    data = JSON.parse(readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
  } catch (e) {
    fails.push(`${subject}: JSON 解析失败 ${e.message}`);
    continue;
  }
  if (data.schema !== "workbench/deepen/v1") fails.push(`${subject}: schema 不是 workbench/deepen/v1`);
  if (data.subject !== subject) fails.push(`${subject}: subject 字段为 ${data.subject}`);
  if (text(data.dimension) !== spec.dimension) warns.push(`${subject}: dimension「${data.dimension}」与规范「${spec.dimension}」不同`);
  if (text(data.updated) !== "2026-12-14") warns.push(`${subject}: updated 不是 2026-12-14`);
  const items = Array.isArray(data.items) ? data.items : [];
  if (!items.length) {
    fails.push(`${subject}: items 为空`);
    continue;
  }
  if (data.count !== items.length) fails.push(`${subject}: count=${data.count} 与条目数 ${items.length} 不符`);
  if (items.length < spec.min) fails.push(`${subject}: 条目 ${items.length} < 下限 ${spec.min}`);

  if (spec.lite) {
    const LITE = ["id", "title", "definition", "exam", "position", "textbook", "source", "verify"];
    const titles = new Map();
    let badSrc = 0;
    for (const it of items) {
      const tag = `${subject}/${it.id || "<无id>"}`;
      for (const k of LITE) {
        if (typeof it[k] !== "string" || !it[k].trim()) fails.push(`${tag}: ${k} 应为非空字符串`);
      }
      for (const [k, v] of Object.entries(it)) {
        if (typeof v === "object" && v !== null) fails.push(`${tag}: 字段 ${k} 是数组/对象（lite 只许字符串）`);
      }
      if (!/^SX-DH-\d{3}$/.test(String(it.id))) fails.push(`${tag}: id 不合 SX-DH-XXX`);
      if (String(it.exam).length < 20) fails.push(`${tag}: exam < 20 字`);
      if (String(it.position).length < 10) fails.push(`${tag}: position < 10 字`);
      if (!String(it.textbook).includes("必修")) fails.push(`${tag}: textbook 未写册次`);
      if (!["已核", "待核"].includes(it.verify)) fails.push(`${tag}: verify 不合规`);
      if (!String(it.source).trim() || String(it.source).startsWith("待核")) badSrc += 1;
      if (it.verify === "待核") pending.push({ subject, id: it.id, title: it.title, source: it.source });
      titles.set(it.title, (titles.get(it.title) || 0) + 1);
    }
    for (const [t, n] of titles) if (n > 1) fails.push(`${subject}: 重名「${t}」×${n}`);
    const rate = (items.length - badSrc) / items.length;
    rows.push({ subject, n: items.length, kinds: { 条目: items.length }, rate });
    continue;
  }

  const titles = new Map();
  const kinds = {};
  let badSrc = 0;
  for (const it of items) {
    const tag = `${subject}/${it.id || "<无id>"}`;
    for (const k of COMMON) {
      if (!(k in it)) fails.push(`${tag}: 缺通用字段 ${k}`);
    }
    for (const k of ["id", "title", "subject", "kind", "definition", "exam", "position", "textbook", "source"]) {
      if (!text(it[k])) fails.push(`${tag}: ${k} 为空`);
    }
    if (!spec.kinds.includes(it.kind)) fails.push(`${tag}: kind=${it.kind} 不在 ${spec.kinds.join("/")}`);
    if (!["A", "B", "C"].includes(it.level)) fails.push(`${tag}: level=${it.level} 不合规`);
    if (!["已核", "待核"].includes(it.verify)) fails.push(`${tag}: verify=${it.verify} 不合规`);
    if (text(it.definition).length < 6) fails.push(`${tag}: definition 过短`);
    if (text(it.exam).length < 20) fails.push(`${tag}: exam < 20 字`);
    if (text(it.position).length < 10) fails.push(`${tag}: position < 10 字`);
    if (!text(it.textbook).includes("必修")) fails.push(`${tag}: textbook 未写册次`);
    const src = text(it.source);
    if (!src || src.startsWith("待核")) {
      badSrc += 1;
      if (it.verify === "已核") fails.push(`${tag}: source 待核却标 已核`);
    }
    if (it.verify === "待核") pending.push({ subject, id: it.id, title: it.title, source: it.source });
    if (!text(it.title)) fails.push(`${tag}: title 为空`);
    titles.set(it.title, (titles.get(it.title) || 0) + 1);
    kinds[it.kind] = (kinds[it.kind] || 0) + 1;

    if (typeof it.body !== "object" || it.body === null) {
      fails.push(`${tag}: body 不是对象`);
      continue;
    }
    const need = BODY[it.kind];
    if (!need) continue;
    for (const [k, t] of Object.entries(need)) {
      const v = it.body[k];
      if (t === "arr") {
        if (!Array.isArray(v) || v.length === 0) fails.push(`${tag}: body.${k} 应为非空数组`);
      } else if (t === "arr|nil") {
        if (!(Array.isArray(v) || v === null)) fails.push(`${tag}: body.${k} 应为数组或 null`);
      } else if (t === "str|empty") {
        if (typeof v !== "string") fails.push(`${tag}: body.${k} 应为字符串（无方程式写空串）`);
      } else if (t === "str") {
        if (typeof v !== "string" || !v.trim()) fails.push(`${tag}: body.${k} 应为非空字符串`);
      }
    }
    if (it.kind === "formula" && Array.isArray(it.body.variables) && it.body.variables.length === 0)
      fails.push(`${tag}: variables 为空`);
    if (it.kind === "lab") {
      if (Array.isArray(it.body.operation) && it.body.operation.length < 3) fails.push(`${tag}: operation < 3 步`);
      if (Array.isArray(it.body.phenomenon) && it.body.phenomenon.length < 2) fails.push(`${tag}: phenomenon < 2 条`);
      if (Array.isArray(it.body.error) && it.body.error.length < 2) fails.push(`${tag}: error < 2 条`);
    }
    if (it.kind === "model" && Array.isArray(it.body.chain) && it.body.chain.length < 4) fails.push(`${tag}: chain < 4 步`);
    if (it.kind === "concept") {
      if (Array.isArray(it.body.properties) && it.body.properties.length < 3) fails.push(`${tag}: properties < 3 条`);
    }
    if (it.kind === "method" && Array.isArray(it.body.errors) && it.body.errors.length < 2) fails.push(`${tag}: errors < 2 条`);
    if (it.kind === "structure" && Array.isArray(it.body.parts) && it.body.parts.length < 3) fails.push(`${tag}: parts < 3 项`);
    if (it.kind === "process" && Array.isArray(it.body.stages) && it.body.stages.length < 3) fails.push(`${tag}: stages < 3 阶段`);
    if (it.kind === "recite") {
      if (Array.isArray(it.body.lines) && it.body.lines.length < 2) fails.push(`${tag}: lines < 2 句`);
      if (Array.isArray(it.body.errors) && it.body.errors.length < 2) fails.push(`${tag}: 默写易错 < 2 条`);
    }
    if (it.kind === "grammar" && Array.isArray(it.body.examples) && it.body.examples.length < 2) fails.push(`${tag}: examples < 2 组`);
    if (it.kind === "question") {
      if (Array.isArray(it.body.analysis) && it.body.analysis.length < 2) fails.push(`${tag}: analysis < 2 步`);
      if (Array.isArray(it.body.points) && it.body.points.length < 1) fails.push(`${tag}: points 为空`);
      if (text(it.body.answer).length < 1) fails.push(`${tag}: answer 为空`);
      if (!["易", "中", "难"].includes(text(it.body.difficulty))) warns.push(`${tag}: difficulty=${it.body.difficulty}`);
    }
  }
  for (const [t, n] of titles) if (n > 1) fails.push(`${subject}: 重名「${t}」×${n}`);
  const rate = (items.length - badSrc) / items.length;
  if (rate < 0.9) fails.push(`${subject}: 待核比例 ${(1 - rate).toFixed(0)}% > 10%`);
  if (data.count !== items.length) fails.push(`${subject}: count 不符`);
  rows.push({ subject, n: items.length, kinds, rate });
}

// id 全局唯一
const allIds = new Map();
for (const subject of Object.keys(SPEC)) {
  const p = join(ROOT, subject, SPEC[subject].file);
  if (!existsSync(p)) continue;
  try {
    const d = JSON.parse(readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
    for (const it of d.items || []) allIds.set(it.id, (allIds.get(it.id) || 0) + 1);
  } catch {}
}
for (const [id, n] of allIds) if (n > 1) fails.push(`id 重复：${id} ×${n}`);

console.log("维度统计");
for (const r of rows) {
  console.log(`  ${r.subject}: ${r.n} 条（${Object.entries(r.kinds).map(([k, v]) => k + " " + v).join("，")}），已核率 ${(r.rate * 100).toFixed(0)}%`);
}
const total = rows.reduce((s, r) => s + r.n, 0);
console.log(`合计 ${rows.length} 维度 / ${total} 条；待核 ${pending.length} 条`);
for (const w of warns.slice(0, 40)) console.log("WARN", w);
for (const f of fails.slice(0, 80)) console.log("FAIL", f);
console.log(`FAIL ${fails.length} / WARN ${warns.length}`);
process.exit(fails.length ? 1 : 0);
