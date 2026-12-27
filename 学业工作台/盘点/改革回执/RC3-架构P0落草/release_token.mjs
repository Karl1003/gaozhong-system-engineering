import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');

let lock = fs.readFileSync(lockPath, 'utf8');
if (lock.includes('| 已占用（2026-12-27 12:36） | 写入中 |')) {
  lock = lock.replace('| 已占用（2026-12-27 12:36） | 写入中 |', '| 已释放（2026-12-27 13:05） | PASS：check-learning 59/0、check-all 28/0、build-all 16 节点幂等 PASS（344 产物 54f43cfe0115）、Electron 探针 11/11 PASS、合宪自检 PASS；I-01 已修→需回炉；考试日字面量仅剩 data/stage-pack.js 1 处；回执 收件箱/20261227-主线-RC3架构P0落草/ |');
  fs.writeFileSync(lockPath, lock, 'utf8');
}

const consoleLine = '\n\n> 2026-12-27 13:05 A 登记：主线 RC-3 / ML-20261227-33 架构 P0 落草落地——P0-1 判定补「错题回炉通过」＋四态词表（未学／在学／已过关／需回炉，I-01 已修→需回炉）；P0-2 新增 `src/review-engine.js`（WB.ReviewEngine，间隔 1/3/7/14、复测错转回炉、回炉对重置、末档入 stale；plan() 接入 reviewQueue）；P0-3 考试日单一源＝`data/stage-pack.js window.examDate`（全应用字面量仅剩 1 文件 1 处，末档周表改 examWeek 派生）；check-learning 59/0、check-all 28/0、build-all 16 节点幂等 PASS（344 产物 54f43cfe0115）、Electron 探针 11/11 PASS、合宪自检 PASS；回执 `收件箱/20261227-主线-RC3架构P0落草/`、证据 `盘点/改革回执/RC3-架构P0落草/`；ML-20261227-33 已释放；不打包不部署不动安装版与用户数据。下一步：第三轮——等验收线 FL-Q2 后收口 RC-1；B 版口径改 policy／checks／docs；朗读全量化样板；独立复核 BA-1；前置齐后出稳定覆盖版。';
let ctl = fs.readFileSync(consolePath, 'utf8');
if (!ctl.includes('主线 RC-3 / ML-20261227-33 架构 P0 落草落地')) {
  ctl += consoleLine;
  fs.writeFileSync(consolePath, ctl, 'utf8');
}

const ts = '2026-12-27T13:05:00+08:00';
const rows = [
  { event: 'mainline-fix-landed', by: '主线(A 总控与施工)', ts, summary: 'RC-3 架构 P0 落草（ML-20261227-33）：P0-1 stage-pack 重写（四态词表 未学/在学/已过关/需回炉、retry48 回炉通过、passedAt/evidenceRefs、active 过滤、latest 按 ts，I-01 已修→需回炉）；data/stage-pack.js 升 2026-12-27.3（requireRelearnPass/relearnWindowHours，去 unitId/levels）；P0-2 新增 src/review-engine.js（WB.ReviewEngine，schema workbench/review-engine/v1，INTERVALS 1/3/7/14，buildQueue→reviewQueue＋stale；plan() 接入）；P0-3 考试日单一源＝data/stage-pack.js window.examDate（字面量仅剩 1 文件 1 处；data/final-exam.js exam 置空＋6 处周表 examWeek 派生；src/final-exam.js／exam-mode.js／content/face 跟进）；check-learning 59/0、check-all 28/0、build-all 16 节点幂等 PASS（344 产物 54f43cfe0115）、Electron 探针 11/11 PASS、合宪自检 SC-01～SC-05 PASS' },
  { event: 'mainline-write-token-release', by: '主线(A 总控与施工)', ts, summary: '释放 ML-20261227-33；留痕 收件箱/20261227-主线-RC3架构P0落草/ 与 盘点/改革回执/RC3-架构P0落草/；停点=RC-3 已交（待验收线复核）；下一步第三轮：FL-Q2 后收口 RC-1 → B 版口径改 policy/validate-content/check-policy/docs → 朗读全量化样板＋授权核查 → 独立复核 BA-1 → 前置齐后出稳定覆盖版' },
];
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
if (!flow.includes('RC-3 架构 P0 落草（ML-20261227-33）')) {
  for (const r of rows) flow += JSON.stringify(r) + '\n';
  fs.writeFileSync(flowPath, flow, 'utf8');
}
console.log('RELEASED ML-20261227-33');