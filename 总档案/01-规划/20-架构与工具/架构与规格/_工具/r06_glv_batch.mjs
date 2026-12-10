#!/usr/bin/env node
// R-06 批次执行器 · E-02「代工补全 864 条 glv=A→B」专用
// 依据：裁定单 v1.2 §五 R-06（≤50/批 · diff · 守恒断言 · 失败整批回滚）＋ §十四 82·E-02 定档
// 宪法 v2.2 §四：改对外统计值属 U，须用户终判 —— 本器默认 dry-run，--commit 需显式 --yes
// 用法：
//   node r06_glv_batch.mjs --dry-run                 # 只出 diff 报告，零写入（默认）
//   node r06_glv_batch.mjs --commit 1 --yes           # 提交第1批（≤50条），自动备份+守恒断言
//   node r06_glv_batch.mjs --verify                   # 只跑守恒断言，零写入
// 守恒断言 DF-06：仅目标卡 glv 由 A→B；非目标卡 glv 不变；目标卡其余字段不变；卡数守恒；src_type 不变
// DF 派生字段断言挂载（裁定单 v1.2 §七 L401）：commit 写入后真调用 派生字段断言.mjs（DF-01~05，owner=逻辑与思维负责人）
//   失败即从 before 备份整批回滚；本器只调用判据执行器，不改判据、不写他人产出。
//   2026-11-26 已实装并三路验证：隔离commit DF 4项PASS / 反向探针(DF桩FAIL)整批回滚exit2 / dry-run·verify生产件sha不变。

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const DATA = path.join(ROOT, "产出物/台/学业工作台/学业工作台-数据-v3.8.11.json");
const OUT = path.join(ROOT, "产出物/台/_体检/R06-E02批次");
const ARGS = process.argv.slice(2);
const BATCH_SIZE = 50;
// process.execPath 在本机是 Electron exe，直接 spawn Node 脚本会假成功 → 显式本机 Node
const NODE = "D:/DSH/home/dsh-runtimes/dsh-primary-runtime/dependencies/node/bin/node.exe";
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

function jload(p) { return JSON.parse(fs.readFileSync(p, "utf8")); }
function jdump(p, v) { fs.writeFileSync(p, JSON.stringify(v, null, 2), "utf8"); }

// 目标集：src_type=代工补全 且 glv=A（E-02 的 864 条）
function targets(j) {
  return Object.keys(j.cards).filter(k => {
    const c = j.cards[k];
    return c.term && c.term.src_type === "代工补全" && c.glv === "A";
  }).sort();
}

// DF-06 守恒断言：before→after 只允许「目标卡 glv A→B」
function conservation(before, after, targetSet) {
  const checks = [];
  const bk = Object.keys(before.cards), ak = Object.keys(after.cards);
  checks.push({ id: "DF-06a", ok: bk.length === ak.length && bk.every(k => ak.includes(k)),
    detail: `卡数守恒 ${bk.length}→${ak.length}` });
  let tgtOk = 0, tgtBad = [];
  for (const k of targetSet) {
    const b = before.cards[k], a = after.cards[k];
    if (!b || !a) { tgtBad.push(k + ":缺卡"); continue; }
    if (!(b.glv === "A" && a.glv === "B")) { tgtBad.push(k + ":glv非A→B"); continue; }
    const bb = JSON.parse(JSON.stringify(b)), aa = JSON.parse(JSON.stringify(a));
    delete bb.glv; delete aa.glv;
    if (sha(JSON.stringify(bb)) !== sha(JSON.stringify(aa))) { tgtBad.push(k + ":其他字段变动"); continue; }
    if (b.term.src_type !== "代工补全") { tgtBad.push(k + ":src_type非代工补全"); continue; }
    tgtOk++;
  }
  checks.push({ id: "DF-06b", ok: tgtBad.length === 0 && tgtOk === targetSet.length,
    detail: `目标卡仅glv A→B ${tgtOk}/${targetSet.length} 异常=${tgtBad.slice(0,5).join(",")||"无"}` });
  let nonBad = [];
  for (const k of bk) { if (targetSet.includes(k)) continue;
    if (before.cards[k].glv !== after.cards[k].glv) nonBad.push(k); }
  checks.push({ id: "DF-06c", ok: nonBad.length === 0,
    detail: `非目标卡glv变动 ${nonBad.slice(0,5).join(",")||"无"}` });
  return checks;
}

const raw = fs.readFileSync(DATA, "utf8");
const J = JSON.parse(raw);
const T = targets(J);
const nb = Math.ceil(T.length / BATCH_SIZE);
console.log(`数据件: ${path.basename(DATA)} | sha256=${sha(raw).slice(0,16)}`);
console.log(`目标（代工补全 & glv=A）: ${T.length} 条 | 批次: ${nb} 批（≤${BATCH_SIZE}/批）`);

const mode = ARGS.includes("--commit") ? "commit" : ARGS.includes("--verify") ? "verify" : "dry";

if (mode === "dry") {
  fs.mkdirSync(OUT, { recursive: true });
  const batches = [];
  for (let i = 0; i < nb; i++) {
    const ids = T.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE);
    const diff = ids.map(k => ({ id: k, field: "glv", from: "A", to: "B", src_type: J.cards[k].term.src_type }));
    batches.push({ batch: i + 1, count: ids.length, diff });
  }
  const after = JSON.parse(JSON.stringify(J));
  for (const k of T) after.cards[k].glv = "B";
  const checks = conservation(J, after, T);
  const glvAfter = {}; for (const k of Object.keys(after.cards)) { const g = after.cards[k].glv; glvAfter[g] = (glvAfter[g]||0)+1; }
  const rep = {
    mode: "dry-run", generated: new Date().toISOString(), source: DATA,
    sourceSha256: sha(raw), targetCount: T.length, batchSize: BATCH_SIZE, batchCount: nb,
    glvBefore: (() => { const o = {}; for (const k of Object.keys(J.cards)) { const g = J.cards[k].glv; o[g]=(o[g]||0)+1; } return o; })(),
    glvAfterIfCommitted: glvAfter,
    conservation: checks, batches,
    note: "dry-run 未写任何文件；对外 A 档计数将 1627→763，属 U 类须用户终判后方可 --commit"
  };
  const rp = path.join(OUT, "E02-dryrun-864条.json");
  jdump(rp, rep);
  console.log(`\n守恒断言(模拟提交后):`); for (const c of checks) console.log(`  [${c.ok?"PASS":"FAIL"}] ${c.id} ${c.detail}`);
  console.log(`glv 分布: ${JSON.stringify(rep.glvBefore)} → ${JSON.stringify(glvAfter)}`);
  console.log(`报告已落盘: ${rp}`);
  process.exit(checks.every(c=>c.ok) ? 0 : 2);
}

if (mode === "verify") {
  const after = JSON.parse(JSON.stringify(J));
  for (const k of T) after.cards[k].glv = "B";
  const checks = conservation(J, after, T);
  for (const c of checks) console.log(`[${c.ok?"PASS":"FAIL"}] ${c.id} ${c.detail}`);
  console.log(`注：当前数据件尚未提交任何批次；本 verify 为「模拟提交后」守恒预演。`);
  process.exit(checks.every(c=>c.ok) ? 0 : 2);
}

// commit：显式 --commit N --yes
const ci = ARGS.indexOf("--commit");
const bn = Number(ARGS[ci + 1]);
if (!ARGS.includes("--yes")) { console.error("提交需显式 --yes（U 类须用户终判）"); process.exit(3); }
if (!Number.isInteger(bn) || bn < 1 || bn > nb) { console.error(`批号须 1..${nb}`); process.exit(4); }
const ids = T.slice((bn - 1) * BATCH_SIZE, bn * BATCH_SIZE);
const bk = path.join(OUT, `数据件.before-批次${bn}.json`);
if (!fs.existsSync(bk)) fs.copyFileSync(DATA, bk);
const before = jload(bk);
const after = JSON.parse(JSON.stringify(before));
for (const k of ids) after.cards[k].glv = "B";
const checks = conservation(before, after, ids);
if (!checks.every(c => c.ok)) { console.error("守恒断言未过，整批不提交"); for(const c of checks) console.error(`[${c.ok?"PASS":"FAIL"}] ${c.id} ${c.detail}`); process.exit(2); }
jdump(DATA, after);
// —— DF-01~05 派生字段断言挂载点（裁定单 v1.2 §七 L401）——
// 真调用判据执行器；--json 输出取 fails[]，任一 FAIL 即从 before 备份整批回滚。
const DF = path.join(ROOT, "规划/01-架构与规格/_工具/派生字段断言.mjs");
let dfResult = { ok: false, checked: 0, fails: [], note: "未执行" };
try {
  const dr = spawnSync(NODE, [DF, "--json"], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  const dout = dr.stdout || "";
  const di = dout.indexOf("{");
  if (di < 0) { dfResult.note = "DF 断言无 JSON 输出"; }
  else {
    const dj = JSON.parse(dout.slice(di));
    dfResult = { ok: (dj.fails || []).length === 0, checked: dj.checked || 0, fails: dj.fails || [], note: "exit=" + dr.status };
  }
} catch (e) { dfResult.note = "DF 断言异常: " + e.message; }
if (!dfResult.ok) {
  fs.copyFileSync(bk, DATA); // 整批回滚
  const rp = path.join(OUT, `DF-回滚-批次${bn}.json`);
  jdump(rp, { batch: bn, generated: new Date().toISOString(), reason: "DF 派生字段断言未过", df: dfResult, restoredFrom: path.basename(bk) });
  console.error(`[DF 挂载] FAIL — 整批已回滚，见 ${path.basename(rp)}`);
  for (const f of dfResult.fails) console.error(`  ${f.id} ${f.detail}`);
  process.exit(2);
}
console.log(`[DF 挂载] PASS — DF-01~05 ${dfResult.checked} 项全过（${dfResult.note}）`);
const diffp = path.join(OUT, `diff-批次${bn}.json`);
jdump(diffp, { batch: bn, generated: new Date().toISOString(), changes: ids.map(k => ({ id: k, from: "A", to: "B" })), conservation: checks });
console.log(`批次${bn}提交完成: ${ids.length} 条 A→B | 备份 ${path.basename(bk)} | diff ${path.basename(diffp)}`);
console.log(`注意：commit 仅改数据件 JSON；主台内联 D 须随后跑 console_kit.mjs sync-inline 同步，并重跑五闸。`);