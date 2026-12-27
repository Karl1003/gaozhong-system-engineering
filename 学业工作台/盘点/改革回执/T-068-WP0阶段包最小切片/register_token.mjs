import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const ts = '2026-12-27T09:35:00+08:00';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');

const lockRow = '| ML-20261227-28 | 主线 T-068 WP-0 阶段包最小切片：新建 `data/stage-pack.js`（考试日 2027-01-25 估算、数学 4.4 对数函数范围、过关线）与 `src/stage-pack.js`（纯函数：过关判定会/不会/要回炉、自评不计、容量 1—2 件调度与 R1—R5 reasonCode）；`today-start.js` 英雄区新增阶段切片 slide（1—2 件＋理由码）；`final-exam.js` 倒计时改读阶段包；容量 chips 生效；`check-learning.mjs` 增阶段包夹具断言；不改契约大版本、双基底、题库全量、打包/部署/安装版/用户数据 | `学业工作台/应用/data/stage-pack.js`（新）、`应用/src/stage-pack.js`（新）、`应用/src/today-start.js`、`应用/src/final-exam.js`、`应用/index.html`、`应用/scripts/check-learning.mjs`、`盘点/改革回执/T-068-WP0阶段包最小切片/`、`收件箱/20261227-主线-WP0阶段包最小切片/`、台账/状态/接力台/总控台/锁表/流水/现在/更新日志/验收清单 | 已占用（2026-12-27 09:35） | 写入中 |';
const consoleLine = '\n\n> 2026-12-27 09:35 A 登记：主线 T-068 / ML-20261227-28 WP-0 阶段包最小切片（`data/stage-pack.js` + 纯函数调度/过关判定 + today 英雄区 1—2 件＋reasonCode + 容量 chips 生效 + final-exam 倒计时改读阶段包）；写入中，完成后回报。';
const flowRows = [
  {
    event: 'mainline-write-token',
    by: '主线(A 总控与施工)',
    ts,
    summary: '登记写令牌 ML-20261227-28 → T-068 WP-0 阶段包最小切片：新建 data/stage-pack.js（考试日 2027-01-25 估算、数学 4.4 对数函数范围、过关线）与 src/stage-pack.js（纯函数判定/调度，自评不计、R1—R5 reasonCode）；today 英雄区显示 1—2 件；final-exam 倒计时改读阶段包；容量 chips 生效；不碰其他模块/契约大版本/双基底/题库全量/打包部署/安装版/用户数据'
  }
];

let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes('ML-20261227-28')) {
  if (!lock.endsWith('\n')) lock += '\n';
  lock += lockRow + '\n';
}
fs.writeFileSync(lockPath, lock, 'utf8');

let ctl = fs.readFileSync(consolePath, 'utf8');
if (!ctl.includes('T-068 / ML-20261227-28')) {
  ctl += consoleLine;
}
fs.writeFileSync(consolePath, ctl, 'utf8');

let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
if (!flow.includes('ML-20261227-28')) {
  flow += flowRows.map((x) => JSON.stringify(x)).join('\n') + '\n';
}
fs.writeFileSync(flowPath, flow, 'utf8');
console.log('TOKEN_REGISTERED ML-20261227-28 T-068');