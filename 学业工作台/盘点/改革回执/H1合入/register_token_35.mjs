import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
const token = 'ML-20261227-35';

const lockRow = '| ML-20261227-35 | 主线 H1 合入：独立复核专项线 29 道 SX-4-4 候选，更新题库答案/解析与准入状态置 active、重建题库分片与学习关系索引、同步内容工厂与文档、留存异源复核记录并保持闸门/构建绿 | `学业工作台/content/quiz/banks/textbook-SX.json`、`textbook-b-SX.json`、`学业工作台/content/learning/admission-status.json`（生成）、`question-map.json`（生成）、`node-card.json`（生成）、`应用/data/quiz/`（生成）、`data/quiz-index.js`（生成）、`data/learning-index*.js`（生成）、`data/assistant-admission.js`（生成）、`data/content-factory.js`（生成）、`content/content-factory/batch-20261227-A.json`（生成）、`应用/scripts/check-content-factory.mjs`、`应用/scripts/check-learning.mjs`、`应用/scripts/build-content-factory.mjs`、`学业工作台/收件箱/20261227-主线-H1合入/`、`学业工作台/盘点/改革回执/H1合入/`、状态/现在/台账/总控台/锁表/流水 | 已占用（2026-12-27 14:38） | 写入中 |';

let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes(token)) {
  if (!lock.endsWith('\n')) lock += '\n';
  lock += lockRow + '\n';
  fs.writeFileSync(lockPath, lock, 'utf8');
}
let ctl = fs.readFileSync(consolePath, 'utf8');
if (!ctl.includes('H1 合入 / ' + token)) {
  ctl += '\n\n> 2026-12-27 14:38 A 登记：主线 H1 合入 / ' + token + '——按验收线第 22 批「建议放行（候选，待主线合入）」与 H1 回件 29 道候选，先做主线异源复核，再更新题库答案/解析、准入状态置 active、重建索引与内容工厂计数、留痕；完成后回报。';
  fs.writeFileSync(consolePath, ctl, 'utf8');
}
const row = { event: 'mainline-write-token-register', by: '主线(A 总控与施工)', ts: '2026-12-27T14:38:30+08:00', summary: '登记 ' + token + '：H1 SX-4-4 29 道候选主线异源复核、合入题库并置 active、重建索引、补留痕；只写本轮路径' };
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
if (!flow.includes(token)) {
  flow += JSON.stringify(row) + '\n';
  fs.writeFileSync(flowPath, flow, 'utf8');
}
console.log('REGISTERED ' + token);