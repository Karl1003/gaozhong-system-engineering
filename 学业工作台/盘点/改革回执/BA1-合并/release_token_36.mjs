import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
const token = 'ML-20261227-36';

let lock = fs.readFileSync(lockPath, 'utf8');
const lines = lock.split(/\r?\n/);
const idx = lines.findIndex((l) => l.startsWith('| ' + token + ' |'));
if (idx < 0) throw new Error('token row not found');
const cols = lines[idx].split('|');
cols[cols.length - 2] = ' 已释放（2026-12-27 15:50） ';
cols[cols.length - 3] = ' 已完成：BA-1 12 项学习回路缺陷合并＋阶段包 scope/weeks 回填＋契约 1.1.1；verify-ba1-learning 18/18、check-learning 59/0、check-all 28/0、build-all 16 节点 344 产物幂等 PASS 47820df2a757、合宪 PASS；RC-5 前置 ①②⑤⑥ 齐，④ 确认五步仍缺 → 不出包不装 D 盘 ';
cols[cols.length - 4] = ' 已完成 ';
lines[idx] = cols.join('|');
fs.writeFileSync(lockPath, lines.join('\n'), 'utf8');

let ctl = fs.readFileSync(consolePath, 'utf8');
const line = '\n> 2026-12-27 15:50 A 登记：主线 BA-1 收口合并 / ' + token + ' 完成——BA-1 12 项学习回路缺陷并入产品（stage-pack／review-engine／schedule-engine／stage-console／final-exam／exam-mode／practice，`learning-evidence.json` 升 1.1.1），`data/stage-pack.js` 升 `2026-12-27.5` 并补齐四科 scope／必修上 16 篇必背／语文英语题型／198 词／5 周 weeks；`verify-ba1-learning` 18/18、`check-learning` 59/0、`check-all` 28/0、`build-all -VerifyIdempotent` 16 节点 344 产物幂等 PASS（`47820df2a757`）、合宪 PASS；RC-5 前置 ①②⑤⑥ 齐，④ 确认五步仍缺、桌面基础未补 → 不出包不装 D 盘。\n';
if (!ctl.includes('主线 BA-1 收口合并 / ' + token + ' 完成')) ctl += line;
fs.writeFileSync(consolePath, ctl, 'utf8');

const events = [
  { event: 'mainline-fix-landed', by: '主线(A 总控与施工)', ts: '2026-12-27T15:50:00+08:00', summary: 'BA-1 收口合并（' + token + '）：12 项学习回路缺陷合并（stage-pack／review-engine／schedule-engine／stage-console／final-exam／exam-mode／practice），learning-evidence.json 1.1.1，data/stage-pack.js 2026-12-27.5 回填四科 scope／必修上 16 篇必背／题型／198 词／5 周 weeks；主线独立修旧 check-learning 夹具与 F-C 冲突断言、增 verify-ba1-learning 18/18；check-learning 59/0、check-all 28/0、build-all 幂等 PASS 47820df2a757、stage-pack-lite 7错6警→1错2警（D5 已知）、合宪 PASS；RC-5 前置 ② 齐，④ 确认五步仍缺、桌面基础未补 → 不出包不装 D 盘' },
  { event: 'mainline-write-token-release', by: '主线(A 总控与施工)', ts: '2026-12-27T15:50:00+08:00', summary: '释放 ' + token + '（BA-1 收口合并已完成并留痕）' }
];
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
for (const ev of events) {
  if (!flow.includes(ev.summary)) flow += JSON.stringify(ev) + '\n';
}
fs.writeFileSync(flowPath, flow, 'utf8');
console.log('RELEASED ' + token);