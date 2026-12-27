import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
const token = 'ML-20261227-36';

const lockRow = '| ML-20261227-36 | 主线 BA-1 收口合并：按独立复核报告合并学习回路 12 项修复（stage-pack／review-engine／stage-console／final-exam／exam-mode／check-learning 补丁）、补齐阶段包 scope 与 5 周 weeks 数据、更新学习证据契约与 practice 写入端、重跑全闸门与回归测试、写回执与留痕 | `学业工作台/应用/src/{stage-pack.js,review-engine.js,schedule-engine.js,stage-console.js,final-exam.js,exam-mode.js,modules/practice.js}`、`学业工作台/应用/data/stage-pack.js`、`学业工作台/应用/contracts/learning-evidence.json`、`学业工作台/应用/scripts/check-learning.mjs`、`学业工作台/收件箱/20261227-主线-BA1收口合并/`、`学业工作台/盘点/改革回执/BA1-合并/`、状态/现在/台账/总控台/锁表/流水/更新日志 | 已占用（2026-12-27 15:21） | 写入中 |';

let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes(token)) {
  if (!lock.endsWith('\n')) lock += '\n';
  lock += lockRow + '\n';
  fs.writeFileSync(lockPath, lock, 'utf8');
}
let ctl = fs.readFileSync(consolePath, 'utf8');
if (!ctl.includes('BA-1 收口合并 / ' + token)) {
  ctl += '\n\n> 2026-12-27 15:21 A 登记：主线 BA-1 收口合并 / ' + token + '——按 6.1 版本计划第一阻塞项，合并 BA-1 候选 12 项学习回路修复、补齐阶段包 weeks/scope 与缺件、独立跑回归与全闸门；不打包不部署不动安装版与用户数据。';
  fs.writeFileSync(consolePath, ctl, 'utf8');
}
const row = { event: 'mainline-write-token-register', by: '主线(A 总控与施工)', ts: '2026-12-27T15:21:30+08:00', summary: '登记 ' + token + '：合并 BA-1 候选（12 缺陷修复）＋阶段包数据完整回填＋契约与写入端同步＋全闸门验证；只写本轮路径' };
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
if (!flow.includes(token)) {
  flow += JSON.stringify(row) + '\n';
  fs.writeFileSync(flowPath, flow, 'utf8');
}
console.log('REGISTERED ' + token);