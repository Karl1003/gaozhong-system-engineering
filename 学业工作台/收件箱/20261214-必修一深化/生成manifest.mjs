#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = "E:\\高中系统工程\\学业工作台\\收件箱\\20261214-必修一深化";
const SUBJECTS = [
  ["物理", "物理-公式与模型链.json", "公式与模型链", "人教版必修第一册", "WL-TK"],
  ["数学", "数学-函数主线与公式链.json", "函数主线与公式链（最小可交付）", "人教A版必修第一册", "SX-TK"],
  ["化学", "化学-实验卡.json", "必修一实验卡", "人教版必修第一册", "HX-TK"],
  ["生物", "生物-结构与代谢链.json", "细胞结构与代谢链", "人教版必修1 分子与细胞", "SW-TK"],
  ["语文", "语文-文言实词与必背.json", "文言实词按字落条＋必背篇目", "统编版必修上册", "YW-TK"],
  ["英语", "英语-词汇与语法.json", "必修一词汇与语法点", "人教版必修第一册", "YY-TK"],
  ["跨科", "跨科-板块题组.json", "板块题组（33 板块 × 3 题）", "六科必修一合册", "KK-DH"],
];

const readJson = (p) => JSON.parse(readFileSync(p, "utf8").replace(/^\uFEFF/, ""));

const subjects = [];
const pending = [];
let total = 0;
let quizTotal = 0;

for (const [subject, file, dimension, book, pre] of SUBJECTS) {
  const p = join(ROOT, subject, file);
  if (!existsSync(p)) {
    console.error(`缺文件：${subject}/${file}`);
    process.exit(1);
  }
  const d = readJson(p);
  const kinds = {};
  for (const it of d.items) {
    const k = it.kind || "条目";
    kinds[k] = (kinds[k] || 0) + 1;
    if (it.verify === "待核") pending.push(`${subject}/${it.id} ${it.title}｜${it.source}`);
  }
  total += d.items.length;

  let quiz = null;
  const qp = join(ROOT, subject, "题库补录.json");
  if (existsSync(qp)) {
    const q = readJson(qp);
    quiz = { count: q.items.length, papers: (q.bank || []).length, file: `${subject}\\题库补录.json` };
    quizTotal += q.items.length;
    for (const it of q.items) if (it.verify === "待核") pending.push(`${subject}/${it.id} ${it.title}｜待核（题库）`);
  }

  subjects.push({
    subject,
    book,
    dimension,
    file: `${subject}\\${file}`,
    count: d.items.length,
    kinds,
    verified: d.items.filter((i) => i.verify === "已核").length,
    pending: d.items.filter((i) => i.verify === "待核").length,
    quiz,
    idPrefix: pre,
  });
}

const manifest = {
  title: "必修一深化（七维度候选料包）",
  created: "2026-12-14",
  target: "knowledge",
  source: "内容线·子智能体（七个维度各一名，并行出料；第二波补出处、补题库、核目录）",
  schema: "workbench/deepen/v1",
  summary:
    `七维度纵深料（第一波）＋题库补录与出处收紧（第二波）。合计 ${subjects.length} 个维度 / ${total} 条深化条目、${quizTotal} 道题库原题；` +
    "每条带 source（人教版同＋册＋章＋节／单元）与 verify（已核／待核）。",
  counts: { dimensions: subjects.length, items: total, quizItems: quizTotal },
  policy:
    "source 只取 收件箱\\20261214-必修一逻辑地图\\<学科>\\目录-<学科>.json 的章/节/单元名＋人教版同教材；查不到节写章，连章都定不下的进 待核.md 并标「待核」；题库题 source 记卷名＋题号；不编页码、不写「教材相关章节」。",
  subjects,
  pending: { count: pending.length, items: pending },
  files: [
    "manifest.json",
    "规范.md",
    "校验-深化.mjs",
    "校验-补录.mjs",
    "审计出处.mjs",
    "生成manifest.mjs",
    "聚合待核.mjs",
    "来源校准.md",
    "待核.md",
    ...subjects.map((s) => s.file),
    ...subjects.filter((s) => s.quiz).map((s) => s.quiz.file),
  ],
  constraint:
    "只出文字料；未改 应用/ 任何文件、未动 content/、未跑工程闸门、未提交 git。题库题由 python-docx 解析原卷与答案卷抽取，未手抄；图依赖题列入 待核.md。",
  status: "待主线验收",
};

writeFileSync(join(ROOT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log(
  `manifest.json 已写：${subjects.length} 维度 / ${total} 条深化 / ${quizTotal} 道题库题 / 待核 ${pending.length} 条`
);
