import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const ts = '2026-12-27T12:36:00+08:00';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
const lockRow = '| ML-20261227-33 | 主线 RC-3 架构 P0 落草（P0-1 定位判定补回炉通过＋统一掌握词表；P0-2 巩固引擎小包；P0-3 考试日单一源）：改 `src/stage-pack.js`（isSelfAttempt 对齐 DR-01、questionId 必填、active 过滤、ts 排序 latest、retry48 回炉通过、四态词表 未学/在学/已过关/需回炉、passedAt/evidenceRefs）、`src/schedule-engine.js`（词表别名兼容）、`src/today-start.js`＋`src/stage-console.js`（配色/tone）、`data/stage-pack.js` passLine（requireRelearnPass/relearnWindowHours，去 unitId/levels）、`data/final-exam.js`＋`src/final-exam.js`＋`src/exam-mode.js`＋`content/face/engineering-face.json`（考试日改读阶段包 window.examDate，考试周由 examDate 派生）、新增 `src/review-engine.js`（间隔 1/3/7/14＋回炉）并接 index.html；同步改 check-learning 夹具（I-01…I-07、A1—A10、巩固 A1—A8）＋退役 CL:414 字面量日期断言 | `学业工作台/应用`、`学业工作台/盘点/改革回执/RC3-架构P0落草/`、`学业工作台/收件箱/20261227-主线-RC3架构P0落草/`、状态-主线.md／现在.md／四线任务分配体系／总控台／锁表／流水 | 已占用（2026-12-27 12:36） | 写入中 |';
const consoleLine = '\n\n> 2026-12-27 12:36 A 登记：主线 RC-3 / ML-20261227-33 架构 P0 落草（P0-1 定位判定补回炉通过＋统一掌握词表；P0-2 巩固引擎小包；P0-3 考试日单一源＋退项）；写入中，完成后回报。';
const flowRow = {
  event: 'mainline-write-token', by: '主线(A 总控与施工)', ts,
  summary: '登记写令牌 ML-20261227-33 → RC-3 架构 P0 落草：P0-1 定位判定补回炉通过＋统一掌握词表（stage-pack/schedule-engine/展示层）；P0-2 巩固引擎小包 src/review-engine.js；P0-3 考试日单一源（final-exam/exam-mode/face 改读阶段包）＋退役 CL:414 字面量断言；跑 check-learning／build-all -VerifyIdempotent／check-all／合宪自检'
};
let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes('ML-20261227-33')) { if (!lock.endsWith('\n')) lock += '\n'; lock += lockRow + '\n'; fs.writeFileSync(lockPath, lock, 'utf8'); }
let ctl = fs.readFileSync(consolePath, 'utf8');
if (!ctl.includes('RC-3 / ML-20261227-33')) { ctl += consoleLine; fs.writeFileSync(consolePath, ctl, 'utf8'); }
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
if (!flow.includes('ML-20261227-33')) { flow += JSON.stringify(flowRow) + '\n'; fs.writeFileSync(flowPath, flow, 'utf8'); }
console.log('TOKEN_REGISTERED ML-20261227-33 RC-3');