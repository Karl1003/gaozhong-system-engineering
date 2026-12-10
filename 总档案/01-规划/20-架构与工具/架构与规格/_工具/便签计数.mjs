#!/usr/bin/env node
/**
 * 便签计数.mjs —— 支线便签计数与漏数报警 v1.0（2026-11-25 · 外部复核 Q4/Q6 落地）
 *
 * 立此件的理由：
 *   便签计数在 2026-11-25 一天内从 120 → 121 → 122 三次变化，每次都是人肉正则重算，
 *   且 120/115/104 三个数字分别来自单格式、双格式、三格式三种口径——"谁对"取决于用哪条正则。
 *   格式还会继续长（三格式是补，不是治）。故改为：不穷举格式，只做漏数报警。
 *
 * 用法：
 *   node 便签计数.mjs              三格式计数 + 漏数报警
 *   node 便签计数.mjs --json       机器可读输出
 *   node 便签计数.mjs --since 2026-11-25   列出该日期之后的待决（待归族清单）
 *   node 便签计数.mjs --file <path>        对指定文件跑（回归测试用）
 *
 * 判据（对应 check_id）：
 *   BK-01 三格式计数：待决/已处理/线索/回复 四类各多少条
 *   BK-02 漏数报警：含 [待决] 等标记但不匹配任何已知格式的行 → 嫌疑行
 *         白名单三条件：①在「格式约定」小节内 ②说明性前缀（> | （ ( ** # 数字. **）
 *         ③标记被反引号包裹（在引用格式）。三者都不命中才报警。
 *   BK-03 待归族：日期晚于给定锁时点的待决条目，供人工/规则归族
 *
 * 失败动作：BK-02 输出非空且不在白名单 → 退出码 2（阻断）。
 * owner：逻辑与思维负责人（阈值=白名单，改动须在本文件头登记）。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, "../../..");
const LEDGER = path.join(ROOT, '支线便签.md');

// 三格式：行首 / 日期前置 / 列表符前缀
const RE_COUNT = /^\s*(?:\d{4}-\d{2}-\d{2}\s*)?(?:[-*]\s*)?\[(待决|已处理|线索|回复)\]/;
const RE_ANY = /[\[【](待决|已处理|线索|回复)[\]】]/; // 兼容全角括号：真漏数格式之一

const TARGET = (() => { const i = process.argv.indexOf("--file"); return i >= 0 ? path.resolve(process.argv[i + 1]) : LEDGER; })();
const raw = fs.readFileSync(TARGET, "utf8").replace(/^\uFEFF/, "");
const lines = raw.split("\n");

// 白名单：位于「## 格式约定」小节内的行，是格式说明本身，不是条目
let fmtStart = -1, fmtEnd = -1;
for (let i = 0; i < lines.length; i++) {
  if (/^##\s*格式约定/.test(lines[i])) { fmtStart = i; continue; }
  if (fmtStart >= 0 && /^##\s/.test(lines[i])) { fmtEnd = i; break; }
}
const inFmtSection = (i) => fmtStart >= 0 && i > fmtStart && (fmtEnd < 0 || i < fmtEnd);

// 说明性行：引用块(>)、表格(|)、全角括号、加粗(**)、标题(#)、有序列表(1. **)。
// 这些行提到 [待决] 是在"讲这条规矩"，不是"一条待决"。真条目不会以这些前缀开头。
const RE_EXPLAIN = /^\s*(?:[>|（(]|\*\*|#{1,6}\s|\d+\.\s*\*\*)/;
// 标记被反引号包裹（`[已处理]`）＝在引用格式，不是条目
const inBacktick = (line) => /\`\[(待决|已处理|线索|回复)\]\`/.test(line);

const count = { 待决: 0, 已处理: 0, 线索: 0, 回复: 0 };
const form = { 行首: 0, 日期前置: 0, 列表符: 0 }; // 全部四类条目的格式分布（非仅待决）
const suspects = [];
const pending = [];

lines.forEach((line, i) => {
  const m = line.match(RE_COUNT);
  if (m) {
    count[m[1]]++;
    if (/^\s*\d{4}-\d{2}-\d{2}/.test(line)) form.日期前置++;
    else if (/^\s*[-*]\s/.test(line)) form.列表符++;
    else form.行首++;
    if (m[1] === "待决") {
      const d = line.match(/(\d{4}-\d{2}-\d{2})/);
      pending.push({ line: i + 1, date: d ? d[1] : null, text: line.slice(0, 90) });
    }
  } else if (RE_ANY.test(line) && !inFmtSection(i) && !RE_EXPLAIN.test(line) && !inBacktick(line)) {
    suspects.push({ line: i + 1, text: line.slice(0, 90) });
  }
});

const args = process.argv.slice(2);
const fileIdx = args.indexOf("--file");
const sinceIdx = args.indexOf("--since");
const since = sinceIdx >= 0 ? args[sinceIdx + 1] : null;

const out = {
  file: TARGET,
  bytes: Buffer.byteLength(raw),
  lines: lines.length,
  mtime: fs.statSync(TARGET).mtime.toISOString(),
  count, form,
  suspects,
  ungrouped: since ? pending.filter(p => !p.date || p.date >= since) : [],
};

if (args.includes("--json")) {
  console.log(JSON.stringify(out, null, 2));
} else {
  console.log(`便签 ${out.lines} 行 / ${out.bytes} B / mtime ${out.mtime}`);
  console.log(`待决 ${count.待决}／已处理 ${count.已处理}／线索 ${count.线索}／回复 ${count.回复}`);
  console.log(`（四类合计 ${count.待决 + count.已处理 + count.线索 + count.回复} 条；格式分布：行首 ${form.行首} + 日期前置 ${form.日期前置} + 列表符 ${form.列表符}）`);
  if (suspects.length) {
    console.log(`\n[BK-02 漏数报警] 含标记但不匹配任何格式的行 ${suspects.length} 条（不在格式约定小节内）：`);
    suspects.forEach(s => console.log(`  L${s.line}: ${s.text}`));
  } else {
    console.log("\n[BK-02 漏数报警] 0 条 —— 无未识别格式");
  }
  if (since) {
    console.log(`\n[BK-03 待归族] 日期 >= ${since} 的待决 ${out.ungrouped.length} 条：`);
    out.ungrouped.forEach(p => console.log(`  L${p.line} [${p.date || "无日期"}] ${p.text}`));
  }
}

process.exit(suspects.length ? 2 : 0);
