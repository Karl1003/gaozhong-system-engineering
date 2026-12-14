#!/usr/bin/env node
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = "E:\\高中系统工程\\学业工作台\\收件箱\\20261214-必修一深化";
const MAP = "E:\\高中系统工程\\学业工作台\\收件箱\\20261214-必修一逻辑地图";
const SUBJ = ["物理", "数学", "化学", "生物", "语文", "英语", "跨科"];
const FILES = {
  物理: ["物理-公式与模型链.json"],
  数学: ["数学-函数主线与公式链.json"],
  化学: ["化学-实验卡.json"],
  生物: ["生物-结构与代谢链.json"],
  语文: ["语文-文言实词与必背.json"],
  英语: ["英语-词汇与语法.json"],
  跨科: ["跨科-板块题组.json"],
};

function loadSections(subject) {
  const p = join(MAP, subject, `目录-${subject}.json`);
  if (!existsSync(p)) return { sections: [], chapters: [] };
  const d = JSON.parse(readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
  const chapters = [];
  const sections = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (typeof node.title === "string") {
      if (Array.isArray(node.sections) || Array.isArray(node.chapters)) chapters.push(node.title);
      else sections.push(node.title);
    }
    for (const k of ["book", "chapters", "sections", "units"]) {
      const v = node[k];
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") walk(v);
    }
  };
  walk(d);
  return { sections, chapters };
}

const norm = (s) => String(s).replace(/[\s　·（）()【】]/g, "");

const rows = [];
for (const subject of SUBJ) {
  const dir = join(ROOT, subject);
  const files = FILES[subject].map((f) => join(dir, f)).filter((f) => existsSync(f));
  if (!files.length) continue;
  const { sections, chapters } = loadSections(subject);
  const secN = sections.map(norm);
  const chapN = chapters.map(norm);
  let total = 0, atSection = 0, atChapter = 0, weak = 0;
  const weakList = [];
  for (const f of files) {
    const d = JSON.parse(readFileSync(f, "utf8").replace(/^\uFEFF/, ""));
    for (const it of d.items || []) {
      total += 1;
      const src = norm(it.source || "");
      const hitSec = src.includes("节") || secN.some((s) => s && src.includes(s));
      const hitChap = chapN.some((c) => c && src.includes(c)) || src.includes("章") || /Unit\s*\d/i.test(src) || src.includes("单元");
      if (hitSec) atSection += 1;
      else if (hitChap) atChapter += 1;
      else {
        weak += 1;
        if (weakList.length < 5) weakList.push(`${it.id} ${it.title}｜${it.source}`);
      }
    }
  }
  rows.push({
    subject,
    total,
    atSection,
    atChapter,
    weak,
    sectionRate: total ? Math.round((atSection / total) * 1000) / 10 : 0,
    weakList,
  });
}
for (const r of rows) {
  console.log(
    `${r.subject}: ${r.total} 条｜节级 ${r.atSection}｜章级 ${r.atChapter}｜空话/待核 ${r.weak}｜节级率 ${r.sectionRate}%` +
      (r.weakList.length ? `\n    例: ${r.weakList.join(" / ")}` : "")
  );
}
const t = rows.reduce((a, r) => a + r.total, 0);
const s = rows.reduce((a, r) => a + r.atSection, 0);
console.log(`合计 ${t} 条，节级 ${s} 条（${t ? Math.round((s / t) * 1000) / 10 : 0}%）`);
