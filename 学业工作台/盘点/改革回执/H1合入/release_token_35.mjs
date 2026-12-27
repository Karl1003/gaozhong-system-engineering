import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
const token = 'ML-20261227-35';

let lock = fs.readFileSync(lockPath, 'utf8');
const lines = lock.split(/\r?\n/);
const idx = lines.findIndex((l) => l.startsWith('| ' + token + ' |'));
if (idx < 0) throw new Error('token row not found');
const cols = lines[idx].split('|');
cols[cols.length - 2] = ' 已释放（2026-12-27 14:55） ';
cols[cols.length - 3] = ' 已完成：H1 29 道合入（active 32／needs-repair 771／SX-4-4 active 29/38）＋sound.js 779 行拆分＋check-learning 排除 build；check-all 28/0、build-all 幂等 PASS、探针 PASS、合宪 PASS ';
cols[cols.length - 4] = ' 已完成 ';
lines[idx] = cols.join('|');
fs.writeFileSync(lockPath, lines.join('\n'), 'utf8');

let ctl = fs.readFileSync(consolePath, 'utf8');
const line = '\n> 2026-12-27 14:55 A 登记：主线接力 / ' + token + ' 完成——清第 23 批两项红灯（`sound.js` 927→779 行，抽 `sound-sfx.js`；`check-learning` 排除生成 `build` 目录）＋H1 29 道 SX-4-4 候选异源复核 29/29 并合入置 active（active 3→32、needs-repair 800→771、SX-4-4 active 0→29/38，repairQueue 771）；`check-all` 28/0、`build-all -VerifyIdempotent` 16 节点 344 产物幂等 PASS（d8efc5baea64）、Electron 拆分探针 PASS、合宪自检 PASS；RC-5 前置 ③⑤ 齐，② BA-1、④ 确认五步仍缺，不出包不装 D 盘。\n';
if (!ctl.includes('主线接力 / ' + token + ' 完成')) ctl += line;
fs.writeFileSync(consolePath, ctl, 'utf8');

const events = [
  { event: 'mainline-fix-landed', by: '主线(A 总控与施工)', ts: '2026-12-27T14:55:00+08:00', summary: '清第23批红灯＋H1合入：sound.js 779行拆分 sound-sfx.js；check-learning排除build；29道SX-4-4候选异源复核29/29合入active（active 32/needs-repair 771/SX-4-4 active 29/38）；check-all 28/0，build-all幂等 PASS d8efc5baea64' },
  { event: 'mainline-write-token-release', by: '主线(A 总控与施工)', ts: '2026-12-27T14:55:00+08:00', summary: '释放 ' + token + '（H1合入已完成并留痕）' }
];
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
for (const ev of events) {
  if (!flow.includes('"' + ev.event + '"') || !flow.includes(ev.ts)) flow += JSON.stringify(ev) + '\n';
}
fs.writeFileSync(flowPath, flow, 'utf8');
console.log('RELEASED ' + token);