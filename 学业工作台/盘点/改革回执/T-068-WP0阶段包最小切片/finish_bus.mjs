import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
function patch(rel, fn) {
  const p = path.join(root, rel);
  let s = fs.readFileSync(p, 'utf8');
  const bom = s.charCodeAt(0) === 0xFEFF;
  if (bom) s = s.slice(1);
  const out = fn(s);
  if (out == null) throw new Error('patch failed: ' + rel);
  fs.writeFileSync(p, (bom ? '\uFEFF' : '') + out, 'utf8');
}

patch('本地AGENTS/重启包.md', (s) => {
  if (s.includes('T-068')) return null;
  s = s.replaceAll('T-044～T-067', 'T-044～T-068');
  s = s.replace('| 最新验证 | T-067 基线：', '| 最新验证 | T-068 基线：check-learning 56/0（含阶段包 11 项夹具）、Electron 探针 12/12 PASS（pageErrors/consoleErrors 0）、build-all -VerifyIdempotent 344 产物 2ef4138dd392；T-067 契约基线：');
  s = s.replace('| 下一步 | 用户审阅 T-065/T-066 架构层成果与 `学业工作台/盘点/改革成果验收清单-20261226.md`（OK 后更新守中致通）；T-067 已收尾（`skill-packs.json` 与能力总目录同步，`check-all` 28/28 PASS）；主线下一棒按用户架构反馈继续加码，候选：架构层下一切口／新增 44 篇注译/句式/朗读分批／U-94；',
    '| 下一步 | 用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片与 `学业工作台/盘点/改革成果验收清单-20261226.md`（OK 后更新守中致通）；T-068 已收尾（阶段包单一源＋纯函数判定/调度＋today 英雄区 1—2 件＋reasonCode，容量 chips 生效，check-all 28/28 PASS）；主线下一棒候选：WP-2 阶段作战台英雄位／WP-3 调度引擎（同一阶段包）／新增 44 篇注译/句式/朗读分批；');
  s = s.replace('2. **主线下一棒（按用户架构反馈选）**：候选为架构层下一切口／新增 44 篇注译/句式/朗读分批／U-94；', '2. **主线下一棒（按用户架构反馈选）**：候选为 WP-2 阶段作战台英雄位／WP-3 调度引擎（沿用同一阶段包）／新增 44 篇注译/句式/朗读分批；');
  return s;
});

patch('本地AGENTS/接手卡.json', (s) => {
  if (s.includes('T-068')) return null;
  s = s.replaceAll('T-044～T-067', 'T-044～T-068');
  s = s.replace('T-067 技能分包与目录收口（dev-quality-kit 入 core-engineering、', 'T-068 阶段包最小切片 WP-0（data/stage-pack.js、纯函数调度/判定、today 英雄区 1—2 件＋reasonCode、容量 chips 生效）、T-067 技能分包与目录收口（dev-quality-kit 入 core-engineering、');
  s = s.replace('当前 28/28 PASS，dev-quality-kit 已入 core-engineering）', '当前 28/28 PASS，dev-quality-kit 已入 core-engineering；check-learning 56/0 含 T-068 阶段包 11 项夹具；build-all 幂等 344 产物 2ef4138dd392）');
  return s;
});

patch('本地AGENTS/上下文入口.md', (s) => {
  if (s.includes('T-068')) return null;
  s = s.replaceAll('T-044～T-067', 'T-044～T-068');
  s = s.replace('T-067 技能分包与目录收口', 'T-068 阶段包最小切片 WP-0（data/stage-pack.js＋纯函数判定/调度＋today 英雄区 1—2 件＋reasonCode，容量 chips 生效）与 T-067 技能分包与目录收口');
  return s;
});

patch('本地AGENTS/工程现状.md', (s) => s);

const ts = '2026-12-27T09:45:00+08:00';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes('T-068 落地')) {
  lock = lock.replace('| ML-20261227-28 | 主线 T-068 WP-0 阶段包最小切片', '| ML-20261227-28 | 主线 T-068 WP-0 阶段包最小切片');
  lock = lock.replace(/\| 已占用（2026-12-27 09:35） \| 写入中 \|/,
    '| 已释放（2026-12-27 09:45） | PASS：data/stage-pack.js + src/stage-pack.js 纯函数判定/调度；today 英雄区阶段切片 slide（1—2 件＋reasonCode）；final-exam 倒计时改读阶段包；容量/精力 chips 即时重排；check-learning 56/0、check-architecture 29/0、check-modules PASS、check-generated 16/0、check-policy PASS（60/60）、check-all 28/28 PASS、build-all 幂等 PASS（344 产物 2ef4138dd392）、Electron 探针 12/12 PASS、合宪自检 PASS；不打包不部署不动安装版与用户数据 |');
  if (!lock.includes('T-068 落地')) lock = lock.replace('| 已占用（2026-12-27 09:35） | 写入中 |', '| 已释放（2026-12-27 09:45） | T-068 落地：check-all 28/28 PASS、Electron 12/12 PASS、build-all 幂等 PASS（344 产物 2ef4138dd392）；不打包不部署不动安装版与用户数据 |');
  fs.writeFileSync(lockPath, lock, 'utf8');
}

const ctlPath = path.join(root, '本地AGENTS/工作总线/总控台.md');
let ctl = fs.readFileSync(ctlPath, 'utf8');
if (!ctl.includes('T-068 / ML-20261227-28 落地')) {
  ctl += '\n\n> 2026-12-27 09:45 A 登记：主线 T-068 / ML-20261227-28 WP-0 阶段包最小切片落地——新建 `应用/data/stage-pack.js`（考试日 2027-01-25 估算、数学 4.4 对数函数范围、过关线 20 题≥16/正确率≥80%/自评不计）与 `应用/src/stage-pack.js`（纯函数：证据统计、会/不会/要回炉判定、容量 1—2 件调度、R1—R5 reasonCode，顺延不记失败）；`today-start.js` 英雄区首屏新增「阶段包 · WP-0」slide（1—2 件＋reasonCode＋当前判定）；`final-exam.js` 倒计时改读阶段包；容量/精力 chips 即时重排；`check-learning` 增 11 项夹具至 56/0；check-all 28/28 PASS、build-all 幂等 PASS（344 产物 2ef4138dd392）、Electron 12/12 PASS、合宪自检 PASS；ML-20261227-28 已释放；不打包不部署不动安装版与用户数据。等待用户审阅 T-065/T-066/T-068 成果与验收清单，OK 后更新守中致通；主线下一棒候选 WP-2 阶段作战台英雄位／WP-3 调度引擎（同一阶段包）／新增 44 篇注译/句式/朗读分批。';
  fs.writeFileSync(ctlPath, ctl, 'utf8');
}

const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.includes('T-068 落地：')) {
  const rows = [
    {
      event: 'mainline-fix-landed',
      by: '主线(A 总控与施工)',
      ts,
      summary: 'T-068 WP-0 落地：新建 应用/data/stage-pack.js（考试日 2027-01-25 估算、数学 4.4 对数函数范围、过关线「20 道基础题 ≥16（正确率 ≥80%）；会/不会/要回炉；自评不计」）与 应用/src/stage-pack.js（纯函数证据统计/过关判定/容量 1—2 件调度/R1—R5 reasonCode；25 分 2 件、15 分 1 件、5 分或低精力只做 R5 最小闭环，顺延不记失败）；today-start.js 英雄区首屏新增阶段切片 slide（1—2 件＋reasonCode＋当前判定）；final-exam.js 倒计时改读阶段包；index.html 挂载两脚本；check-learning 增阶段包 11 项夹具至 56/0；check-architecture 29/0、check-modules PASS、check-generated 16/0、check-policy PASS（60/60）、check-all 28/28 PASS；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 2ef4138dd392）；Electron 隔离档案探针 12/12 PASS（默认 25 分 2 件 R3、15 分 1 件、5 分/低精力 R5、自评不计、20 题 16 对判 会/R1、再错判 要回炉/R2、考试日单源覆盖、点第一件进 lesson 且 active secId=SX-4-4、pageErrors/consoleErrors 0）；不打包不部署不动安装版与用户数据'
    },
    {
      event: 'mainline-write-token-release',
      by: '主线(A 总控与施工)',
      ts,
      summary: '释放 ML-20261227-28；留痕 收件箱/20261227-主线-WP0阶段包最小切片/ 与 盘点/改革回执/T-068-WP0阶段包最小切片/；停点=T-044..T-068已落地，ML-20261226-04..25、ML-20261227-26..28已释放，check-all 28/28 PASS；等用户审阅 T-065/T-066/T-068 成果与验收清单，OK 后再更新守中致通；主线下一棒候选 WP-2 阶段作战台英雄位／WP-3 调度引擎（基于同一阶段包）／新增 44 篇注译/句式/朗读分批'
    }
  ];
  if (!flow.endsWith('\n')) flow += '\n';
  flow += rows.map((x) => JSON.stringify(x)).join('\n') + '\n';
  fs.writeFileSync(flowPath, flow, 'utf8');
}

console.log('BUS_AND_STATE_DOCS_DONE');