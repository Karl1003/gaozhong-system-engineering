#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = "E:\\高中系统工程\\学业工作台\\收件箱\\20261214-必修一深化";
const SUBJ = ["物理", "数学", "化学", "生物", "语文", "英语", "跨科"];

const parts = [
  "# 待核清单（20261214-必修一深化）",
  "",
  "只收两类：① 出处连章/单元都定不下的条目；② 题库里有原卷但机器转不了的题（需人工看原卷）。逐条回指到学科目录，不合并、不改写。",
  "",
];

let total = 0;
for (const subject of SUBJ) {
  const p = join(ROOT, subject, `待核-${subject}.md`);
  if (!existsSync(p)) continue;
  const raw = readFileSync(p, "utf8").replace(/^\uFEFF/, "").trim();
  const body = raw
    .split(/\r?\n/)
    .map((l) => (l.startsWith("## ") ? "#### " + l.slice(3) : l.startsWith("# ") ? "### " + l.slice(2) : l))
    .join("\n");
  total += body.split(/\r?\n/).filter((l) => l.trim().startsWith("- ")).length;
  parts.push(`#### ${subject}`, "", body, "");
}

const idx = join(ROOT, "待核-索引.md");
parts.push("## 汇总", "");
for (const subject of SUBJ) {
  const p = join(ROOT, subject, `待核-${subject}.md`);
  parts.push(`- ${subject}：${existsSync(p) ? "有待核记录，见上" : "无"}`);
}

writeFileSync(join(ROOT, "待核.md"), parts.join("\n") + "\n", "utf8");
console.log(`待核.md 已写：${SUBJ.filter((s) => existsSync(join(ROOT, s, `待核-${s}.md`))).length} 个学科有记录`);
