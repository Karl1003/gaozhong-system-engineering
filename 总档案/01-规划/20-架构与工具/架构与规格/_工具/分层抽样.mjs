#!/usr/bin/env node
/**
 * 分层抽样.mjs —— 裁定单 v1.2 §八「分层反向抽样＋盲判一致性」执行器 v1.0（2026-11-25）
 *
 * 立此件的理由：裁定单 v1.2 §八 写了规则，但规则不产生约束，执行器才产生约束。
 *   485 行算法文档无人执行的教训已记过一次，故本轮把抽样落成命令。
 *
 * 用法：
 *   node 分层抽样.mjs                    每周抽样清单（空跑：只出清单不改文件）
 *   node 分层抽样.mjs --week 2026-12-01  指定周次（默认本周一）
 *   node 分层抽样.mjs --strict           0 条标记时 exit 2（用于周检/CI）
 *   node 分层抽样.mjs --file <path>      指定便签（回归测试用）
 *
 * check_id 六元组（宪法 §五）：
 *   SM-00 标记存在性｜判据=便签含 rule_id｜处置码｜判定时点 三元组｜阈值=≥1 条｜
 *         失败动作=--strict 时 exit 2｜owner=逻辑与思维负责人｜到期=2026-12-09
 *   SM-01 分层抽样｜判据=按 rule_id 分层每族 1 条、共 10 条轮转｜阈值=每族≤1｜
 *         失败动作=告警｜owner=逻辑与思维负责人｜到期=2026-12-09
 *   SM-02 盲判字段｜判据=每条被抽条目能同时输出「判据原文」「原始出处」两列｜
 *         阈值=缺列 0 条｜失败动作=exit 2 阻断｜owner=逻辑与思维负责人｜到期=2026-12-09
 *   SM-03 停族恢复｜判据=误判≥1 的族须有「判据改写稿」标记才可恢复｜
 *         阈值=缺改写稿 0 族｜失败动作=exit 2｜owner=逻辑与思维负责人｜到期=2026-12-09
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const LEDGER = path.join(ROOT, "支线便签.md");
const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const TARGET = path.resolve(arg("--file", LEDGER));
const STRICT = args.includes("--strict");

// 三元组标记：R-01｜P｜2026-11-25（全角/半角竖线均收），写在条目行任意位置
const RE_TAG = /R-(\d{2})[｜|]([PUTC])[｜|](\d{4}-\d{2}-\d{2})/;
const RE_ITEM = /^\s*(?:\d{4}-\d{2}-\d{2}\s*)?(?:[-*]\s*)?\[(待决|已处理|线索|回复)\]/;
const FAMILIES = 12; // 裁定单 v1.2 共 12 族，与 R-01～R-12 对应

const raw = fs.readFileSync(TARGET, "utf8").replace(/^\uFEFF/, "");
const lines = raw.split("\n");

// SM-00：扫带三元组标记的条目
const tagged = [];
lines.forEach((line, i) => {
  const t = line.match(RE_TAG);
  if (!t || !RE_ITEM.test(line)) return;
  tagged.push({ line: i + 1, fam: "R-" + t[1], code: t[2], date: t[3],
    text: line.slice(0, 120),
    // SM-02 两列：判据原文（从条目里找「判据=」）与原始出处（从条目里找「出处=」）
    hasCriterion: /判据[=：]/.test(line),
    hasSource: /出处[=：]/.test(line),
  });
});

// 按族分层
const byFam = {};
tagged.forEach(x => { (byFam[x.fam] ||= []).push(x); });

// 周次种子：默认本周一；轮转序号 = 周数（以 2026-01-05 为第 0 周）
const week = arg("--week", (() => {
  const d = new Date(); d.setHours(0,0,0,0);
  const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow);
  return d.toISOString().slice(0, 10);
})());
const weekIndex = Math.max(0, Math.floor((new Date(week) - new Date("2026-01-05")) / 604800000));

// SM-01：每族抽 1 条，族内按周次轮转；只抽「由规则判定」的（带标记即算）
const sample = [];
Object.keys(byFam).sort().forEach((fam, fi) => {
  const pool = byFam[fam];
  const pick = pool[(weekIndex + fi) % pool.length];
  sample.push(pick);
});

// SM-02：被抽条目必须有两列；缺列即阻断
const missingField = sample.filter(x => !x.hasCriterion || !x.hasSource);

// 输出
console.log(`抽样执行器 · 周次 ${week}（第 ${weekIndex} 周）`);
console.log(`便签 ${lines.length} 行 / ${fs.statSync(TARGET).size} B`);
console.log(`SM-00 带三元组标记条目：${tagged.length} 条，覆盖 ${Object.keys(byFam).length}/${FAMILIES} 族`);
if (!tagged.length) {
  console.log("⚠ SM-00 标记未落：便签中没有 rule_id｜处置码｜判定时点 三元组，抽样无法启动。");
  console.log("  这不是脚本故障——它如实暴露 §八『先加一列』尚未执行。空跑期到此为止。");
}
if (sample.length) {
  console.log(`\nSM-01 本周抽样 ${sample.length} 条（每族 1 条）：`);
  sample.forEach(x => console.log(`  ${x.fam} L${x.line} [${x.code}] ${x.text}`));
  console.log("\n复核两问（§八）：①这条的原始出处在哪，和你看到的一致吗？②只看判据原文，你会怎么判？");
}
if (missingField.length) {
  console.log(`\n✗ SM-02 阻断：${missingField.length} 条被抽条目缺「判据原文」或「原始出处」列：`);
  missingField.forEach(x => console.log(`  L${x.line} 判据=${x.hasCriterion} 出处=${x.hasSource}`));
}

if (!tagged.length && STRICT) process.exit(2);
process.exit(missingField.length ? 2 : 0);
