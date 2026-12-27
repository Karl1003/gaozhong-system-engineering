import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:/高中系统工程';
const outDir = path.join(root, '学业工作台/收件箱/20261227-主线-WP3调度引擎v1');
const files = [
  '学业工作台/应用/src/schedule-engine.js',
  '学业工作台/应用/src/stage-pack.js',
  '学业工作台/应用/src/today-start.js',
  '学业工作台/应用/src/stage-console.js',
  '学业工作台/应用/index.html',
  '学业工作台/应用/scripts/check-learning.mjs',
  '本地AGENTS/现在.md',
  '本地AGENTS/工程现状.md',
  '本地AGENTS/重启包.md',
  '本地AGENTS/接手卡.json',
  '本地AGENTS/上下文入口.md',
  '本地AGENTS/决策台账.md',
  '本地AGENTS/工作总线/锁表.md',
  '本地AGENTS/工作总线/总控台.md',
  '本地AGENTS/工作总线/流水.jsonl',
  '学业工作台/更新日志.md',
  '学业工作台/盘点/改革成果验收清单-20261226.md',
  '学业工作台/盘点/改革执行台账-20261224.md',
  '学业工作台/盘点/改革接力台/接力台.md',
  '学业工作台/盘点/改革接力台/状态-主线.md',
  '学业工作台/收件箱/20261227-主线-WP3调度引擎v1/交付回执.md',
  '学业工作台/盘点/改革回执/T-070-WP3调度引擎v1'
];
function collect(rel) {
  const p = path.join(root, rel);
  if (fs.statSync(p).isDirectory()) {
    let list = [];
    for (const name of fs.readdirSync(p).sort()) {
      const child = path.join(p, name);
      if (fs.statSync(child).isDirectory()) list = list.concat(collect(path.posix.join(rel, name)));
      else list.push(path.posix.join(rel, name));
    }
    return list;
  }
  return [rel];
}
const all = [];
for (const f of files) for (const x of collect(f)) if (!all.includes(x)) all.push(x);
const manifest = {
  schema: 'inbox-manifest/v1',
  package: '20261227-主线-WP3调度引擎v1',
  title: '调度引擎 v1 WP-3（T-070）',
  target: 'app',
  status: '待验收',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-30'],
  task: 'T-070',
  summary: '主线 WP-3 调度引擎 v1：新增 应用/src/schedule-engine.js（WB.ScheduleEngine，schema workbench/schedule-engine/v1，版本 1.0.0）纯函数 todayPlan({stage,mastery,review,capacity,today})：Stage（units 或 slice）+Mastery+Review（due/errors）+Capacity（minutes 5—120、energy low/mid/high）→ items（1—2 件）＋R1_DUE_REVIEW／R2_RELEARN／R3_NEXT_STEP／R4_NEW_UNIT／R5_MIN_LOOP reasonCode＋deferred（CAPACITY 顺延）＋reasonSummary；低精力或容量 ≤5 只排 1 件（有 R1 排 R1 否则 R5 最小闭环）；容量 <25（15）有 R1 只放 R1、无 R1 只放最高优先 1 件可装任务；≥25 按 R1→R2→R3→R4 最多 2 件；当前 unit 会→下一未会 unit 首任务 R4，错题单元/要回炉→R2；同输入同输出、不改输入与掌握；stage-pack.js 改委托引擎并保留 evidenceStats/judge/daysUntil 与 exam/passLine 元数据、opts.review 透传；today-start.js pill「阶段包 · 调度引擎 v1」、meta 顺延不记失败不改掌握、任务按钮按 it.unitId || p.unitId 进入并带 data-stage-engine；stage-console.js 今日执行标「今日执行 · 调度引擎 v1」并带 data-stage-engine；index.html 在 stage-pack 前加载 schedule-engine；check-learning.mjs 增 WP-3 11 断言夹具至 58/0；verify-learning-loop 9/9 PASS；check-all 28/28 PASS；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 b9ace6b73ae3）；Electron 回归探针 13/13 PASS＋调度引擎探针 6/6 PASS（纯函数 schema／容量15只放R1／25两件／确定性／next R4、引擎加载/plan 委托、今日执行面板、点击进 lesson SX-4-4、总览阶段切片 pill/engine/2 按钮、pageErrors/consoleErrors 0）；截图 electron-stage-slide-1440.png；合宪自检 SC-01～SC-05 PASS；同步主线文档与停点；不打包不部署不动安装版与用户数据。',
  files: all.map((rel) => {
    const buf = fs.readFileSync(path.join(root, rel));
    return { path: rel, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
  })
};
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('manifest files:', all.length);