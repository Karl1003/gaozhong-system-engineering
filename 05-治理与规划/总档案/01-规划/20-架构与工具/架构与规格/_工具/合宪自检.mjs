#!/usr/bin/env node
// 合宪自检.mjs v1.3 · 给各负责人/接读AI开工用的守宪自检（2026-12-06 · 宪法 v3.0 第十三条／第十四条／第二十条）
// 用法：node 合宪自检.mjs [--check] [--json]
//   --check 只查环境与必读件是否到位（exit 0=可开工）；--json 机器可读输出
// 判据：SC-01~SC-05；失败动作=exit 2 并列出缺项（不阻断手工工作，但按宪法第三章「跳过自检的产出视为未完成」）
// 变更（2026-12-06）：SC-01 改读标题版本＋新结构性标志；SC-05 由「禁词表唯一」反转为「禁词表已废除」
// owner：逻辑与思维负责人（误报后由本角色改判据，不改就绕过）

import fs from "node:fs";
import path from "node:path";

const ROOT = String.raw`E:\高中系统工程`;
const CONST_PATH = path.join(ROOT, "总档案/01-规划/00-纲领/宪法与纲领/工程宪法-v1.0.md");
const CMD_PATH = path.join(ROOT, "总档案/01-规划/00-纲领/宪法与纲领/项目指令.md");
// 期望主版本：宪法升版时只改这一处（版本唯一源＝宪法标题）
const VER = "v3.0";
const args = process.argv.slice(2);
const asJson = args.includes("--json");

function readTitleVersion() {
  if (!fs.existsSync(CONST_PATH)) return null;
  const head = fs.readFileSync(CONST_PATH, "utf8").split("\n").slice(0, 3).join("\n");
  const m = head.match(/#\s*工程宪法\s*v(\d+\.\d+)/);
  return m ? "v" + m[1] : null;
}

const CHECKS = [
  { id: "SC-01", desc: "宪法 L0 件：标题版本＝期望版本，且含 v3.0 结构性标志（第八条默认继续／第九条人判三型／第十四条补丁纪律／第二十条三问）",
    check: () => {
      if (!fs.existsSync(CONST_PATH)) return { ok: false, detail: "宪法件缺失：" + CONST_PATH };
      const t = fs.readFileSync(CONST_PATH, "utf8");
      const tv = readTitleVersion();
      const marks = ["第八条（默认继续", "第九条（人判三型", "第十四条（补丁纪律", "第二十条（三问"];
      const miss = marks.filter(x => !t.includes(x));
      const verOk = tv === VER;
      return { ok: verOk && miss.length === 0,
        detail: (verOk ? "标题版本 " + tv : "标题版本 " + tv + " ≠ 期望 " + VER) +
                (miss.length ? "；缺标志：" + miss.join("、") : "；四条结构性标志齐") }; } },
  { id: "SC-02", desc: "开工必读三件齐全（AGENTS／宪法／项目指令）",
    check: () => { const ps = ["AGENTS.md", "总档案/01-规划/00-纲领/宪法与纲领/工程宪法-v1.0.md", "总档案/01-规划/00-纲领/宪法与纲领/项目指令.md"];
      const miss = ps.filter(x => !fs.existsSync(path.join(ROOT, x)));
      return { ok: miss.length === 0, detail: miss.length ? "缺：" + miss.join(", ") : "三件齐全" }; } },
  { id: "SC-03", desc: "任务卡 TC-07（开工合宪自检）存在",
    check: () => { const p = path.join(ROOT, "总档案/01-规划/10-制度与工作模式/制度件与任务卡/任务卡库-v1.0/TC-07-开工合宪自检-v1.0.md");
      return { ok: fs.existsSync(p), detail: fs.existsSync(p) ? "TC-07 在位" : "TC-07 缺失" }; } },
  { id: "SC-04", desc: "启动器三件套在位（任务卡库／工具层／回执层）",
    check: () => { const ps = ["总档案/01-规划/10-制度与工作模式/制度件与任务卡/任务卡库-v1.0", "总档案/01-规划/20-架构与工具/架构与规格/_工具", "总档案/02-锚点/会话回执"];
      const miss = ps.filter(x => !fs.existsSync(path.join(ROOT, x)));
      return { ok: miss.length === 0, detail: miss.length ? "缺：" + miss.join(", ") : "三件套齐全" }; } },
  { id: "SC-05", desc: "禁词表已废除：宪法与项目指令均不得再列固定词表，只留「判定必须可判定」",
    check: () => {
      const files = [CONST_PATH, CMD_PATH].filter(fs.existsSync);
      if (files.length !== 2) return { ok: false, detail: "宪法或项目指令缺失，无法判定" };
      const c = fs.readFileSync(CONST_PATH, "utf8");
      const cmd = fs.readFileSync(CMD_PATH, "utf8");
      const bannedList = /禁不可判定词|词表以宪法[^\n]{0,20}为唯一准据|六词唯一词表/;
      const hasClause = c.includes("不设固定禁词表") || c.includes("不设固定禁词表");
      const bad = [];
      if (bannedList.test(c)) bad.push("宪法仍列固定词表");
      if (bannedList.test(cmd)) bad.push("项目指令仍列固定词表");
      return { ok: hasClause && bad.length === 0,
        detail: (hasClause ? "宪法保留「不设固定禁词表」" : "宪法缺「不设固定禁词表」") +
                (bad.length ? "；" + bad.join("；") : "；两件均无固定词表") }; } },
];

const results = CHECKS.map(c => { try { return { id: c.id, desc: c.desc, ...c.check() }; }
  catch (e) { return { id: c.id, desc: c.desc, ok: false, detail: "异常：" + e.message }; } });
const pass = results.every(r => r.ok);

if (asJson) console.log(JSON.stringify({ pass, titleVersion: readTitleVersion(), expect: VER, results }, null, 2));
else {
  console.log("=== 合宪自检 v1.3（宪法 v3.0 第三章／第五章）===");
  for (const r of results) console.log("[" + (r.ok ? "PASS" : "FAIL") + "] " + r.id + " " + r.desc + " — " + r.detail);
  console.log(pass ? "结论：可开工（SC-01~05 全过）" : "结论：缺项见上，补齐后开工；跳过自检的产出视为未完成");
}
process.exit(pass ? 0 : 2);
