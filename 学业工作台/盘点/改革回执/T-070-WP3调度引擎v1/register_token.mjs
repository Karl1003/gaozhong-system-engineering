import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const ts = '2026-12-27T10:42:00+08:00';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
const lockRow = '| ML-20261227-30 | 主线 T-070 WP-3 调度引擎 v1：新增 `src/schedule-engine.js`（纯函数：Stage + Mastery + Review + Capacity → todayPlan，1—2 件＋R1—R5 reasonCode＋deferred，容量 15 只放 R1，同输入同输出，顺延不改掌握）；`stage-pack.js` 改为委托引擎（保留 evidenceStats/judge/daysUntil 与 exam/passLine 元数据）；today 英雄区与阶段作战台今日执行小改（按任务 unitId 进入、显示调度引擎 v1）；`check-learning.mjs` 增 WP-3 单测夹具；不改双基底、不新增一级导航、不接新数据源、不做推荐算法、不打包/部署/安装版/用户数据 | 应用/src/schedule-engine.js（新）、应用/src/stage-pack.js、应用/src/today-start.js、应用/src/stage-console.js、应用/index.html、应用/scripts/check-learning.mjs、盘点/改革回执/T-070-WP3调度引擎v1/、收件箱/20261227-主线-WP3调度引擎v1/、台账/状态/接力台/总控台/锁表/流水/现在/更新日志/验收清单 | 已占用（2026-12-27 10:42） | 写入中 |';
const consoleLine = '\n\n> 2026-12-27 10:42 A 登记：主线 T-070 / ML-20261227-30 WP-3 调度引擎 v1（新增 src/schedule-engine.js 纯函数 Stage+Mastery+Review+Capacity→todayPlan，1—2 件+R1—R5 reasonCode+deferred，容量 15 只放 R1；stage-pack.js 委托引擎，today 英雄区与阶段作战台今日执行按任务 unitId 进入并显示调度引擎 v1；不改双基底、不新增一级导航、不接新数据源、不做推荐算法）；写入中，完成后回报。';
const flowRows = [{
  event: 'mainline-write-token', by: '主线(A 总控与施工)', ts,
  summary: '登记写令牌 ML-20261227-30 → T-070 WP-3 调度引擎 v1：新增 src/schedule-engine.js 纯函数 Stage+Mastery+Review+Capacity→todayPlan（1—2 件＋R1_DUE_REVIEW/R2_RELEARN/R3_NEXT_STEP/R4_NEW_UNIT/R5_MIN_LOOP＋deferred；容量 15 只放 R1；同输入同输出；顺延不改掌握），stage-pack.js 改为委托引擎，today-start/stage-console 小改（按任务 unitId 进入、调度引擎 v1 标识），check-learning 增 WP-3 单测夹具；不接新数据源、不做推荐算法、不打包部署不动安装版与用户数据'
}];
let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes('ML-20261227-30')) { if (!lock.endsWith('\n')) lock += '\n'; lock += lockRow + '\n'; fs.writeFileSync(lockPath, lock, 'utf8'); }
let ctl = fs.readFileSync(consolePath, 'utf8');
if (!ctl.includes('T-070 / ML-20261227-30')) { ctl += consoleLine; fs.writeFileSync(consolePath, ctl, 'utf8'); }
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
if (!flow.includes('ML-20261227-30')) { flow += flowRows.map((x) => JSON.stringify(x)).join('\n') + '\n'; fs.writeFileSync(flowPath, flow, 'utf8'); }
console.log('TOKEN_REGISTERED ML-20261227-30 T-070');