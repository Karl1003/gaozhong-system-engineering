import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const ts = '2026-12-27T11:20:00+08:00';
const stamp = '2026-12-27 11:20';
const summary = '内容工厂首单（WP-4）：新增 `src/content-factory.js`（`WB.ContentFactory`，schema `workbench/content-factory/v1`，版本 1.0.0；六态 `raw/drafted/needs-repair/active/quarantined/retired` 与流转 `canTransition/transition`、准入卡 `validateCard`、`admit` 不达标回退 needs-repair 且不改原对象、`summarize` 指标、`renderPanel` 面板）；新增 `scripts/build-content-factory.mjs` 从答案+解析齐全的 2026 湖北卷数理化生真题按序取 50 题（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题）生成 `content/content-factory/batch-20261227-A.json`（schema `content-factory/batch/v1`，ruleId `CF-ADMIT-01`，version `1.0.0`，每题独立准入卡：sourceRef/sourceSha256/itemSha256/answerSha256/solutionSha256/readable/hasAnswer/hasSolution/attached/verifiedBy；抽检 sampleIds 每 5 抽 1 共 10 题）与 `data/content-factory.js`（schema `workbench/content-factory/v1`，digest a9ed5debb43bf81e，50 条精简题卡）；新增 `scripts/check-content-factory.mjs` 35 项机检（含非法题回退 needs-repair 夹具）；`modules/build.js` 在法依程式首屏 `rolesPanel` 后接入内容工厂面板（六态流、activeStock 50 / repairQueue 800 / weeklyActiveDelta +50 / 抽检 10/10、样本 6 题、可见文本不显示题号 ID）；`styles/module-build.css` 增 `.cf-*` 样式与窄屏适配；`index.html` 加载 data/content-factory.js 与 src/content-factory.js；原 800 道 needs-repair 全为教材/textbook-b OCR 题、缺答案缺解析，不伪造答案、不批量激活';

function patch(rel, fn) {
  const p = path.join(root, rel);
  let s = fs.readFileSync(p, 'utf8');
  const bom = s.charCodeAt(0) === 0xFEFF;
  if (bom) s = s.slice(1);
  const out = fn(s);
  if (out == null) return;
  fs.writeFileSync(p, (bom ? '\uFEFF' : '') + out, 'utf8');
}
function must(s, from, to) {
  if (!s.includes(from)) throw new Error('missing: ' + from.slice(0, 100));
  return s.replace(from, to);
}

patch('本地AGENTS/现在.md', (s) => {
  if (s.includes('内容工厂首单（T-071）')) return null;
  s = s.replace(/(## 刚做完（只留最近三条，历史见 `学业工作台\/更新日志.md`）\n\n)([\s\S]*?)(\n## 任务分配)/, (m, head, body, tail) => {
    const existing = body.split('\n').filter((x) => x.trim());
    const bullet = '- **2026-12-27 · 内容工厂首单（T-071）**：新增 `应用/src/content-factory.js`（`WB.ContentFactory`，schema `workbench/content-factory/v1`），六态 `raw/drafted/needs-repair/active/quarantined/retired` 与流转守卫、准入卡校验、`admit` 不达标回退 needs-repair 且不改原对象、`summarize` 指标、`renderPanel` 法依程式面板；`scripts/build-content-factory.mjs` 从答案+解析齐全的 2026 湖北卷数理化生真题取 50 题（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题）生成 `content/content-factory/batch-20261227-A.json` 与 `data/content-factory.js`（digest a9ed5debb43bf81e），每题独立准入卡并抽检 10 题；`modules/build.js` 法依程式首屏接入内容工厂面板（activeStock 50 / repairQueue 800 / weeklyActiveDelta +50 / 抽检 10/10）；`check-content-factory` 35/0、`check-all` 28/28、`check-learning` 58/0、`build-all -VerifyIdempotent` 344 产物 cad56d54a05a、Electron 内容工厂探针 8/8 PASS；原 800 道教材 needs-repair 缺答案缺解析，不伪造答案不批量激活；不打包不部署不动安装版与用户数据。';
    return head + [bullet, ...existing.slice(0, 2)].join('\n') + tail;
  });
  s = must(s, 'T-044～T-070 已落地，最新 T-070 完成**调度引擎 v1（WP-3：新增 src/schedule-engine.js 纯函数 Stage+Mastery+Review+Capacity→todayPlan，1—2 件＋R1—R5 reasonCode＋deferred，容量 15 只放 R1，同输入同输出、顺延不改掌握；stage-pack.js 委托引擎，today 英雄区与阶段作战台今日执行接入）**；前承 T-069 阶段作战台英雄位 WP-2（三支基线 82/22/8、五视角＋四账本、stageView）、T-068 阶段包最小切片 WP-0、T-067 技能分包收口、T-066 巧传成范 18 面板拆分与 T-065 架构层升级（模块契约 v2）＋必背 60/60。',
    'T-044～T-071 已落地，最新 T-071 完成**内容工厂首单（WP-4：新增 src/content-factory.js 六态状态机＋准入卡校验＋指标＋法依程式面板；50 题真题准入 active＋抽检 10 题；原 800 道 needs-repair 缺答案缺解析不伪造不批量激活）**；前承 T-070 调度引擎 v1（WP-3：src/schedule-engine.js 纯函数 todayPlan，1—2 件＋R1—R5＋deferred，容量 15 只放 R1）、T-069 阶段作战台英雄位 WP-2（三支基线 82/22/8、五视角＋四账本、stageView）、T-068 阶段包最小切片 WP-0、T-067 技能分包收口、T-066 巧传成范 18 面板拆分与 T-065 架构层升级（模块契约 v2）＋必背 60/60。');
  s = must(s, '下一步：用户审阅 T-065/T-066/T-068/T-069/T-070 与验收清单；主线下一棒候选为 WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94 等（开工先登记写令牌）。',
    '下一步：用户审阅 T-065/T-066/T-068/T-069/T-070/T-071 与验收清单；主线下一棒候选为内容工厂答案源补齐（教材 800 道 needs-repair 待答案源）、新增 44 篇注译/句式/朗读分批、U-94 等（开工先登记写令牌）。');
  s = s.replace(/\| 主线改革接力 \| 进行中 \|[^\n]*\|/, '| 主线改革接力 | 进行中 | T-044～T-071 已落地；T-071 内容工厂首单已交（WB.ContentFactory 六态＋准入卡＋activeStock 50 / repairQueue 800 / weeklyActiveDelta +50 / 抽检 10/10，法依程式首屏面板，check-content-factory 35/0、check-all 28/28 PASS、Electron 探针 8/8）；等待用户对 T-065/T-066/T-068/T-069/T-070/T-071 与验收清单确认；下一棒候选：内容工厂答案源补齐（教材 800 道待答案源）／新增 44 篇注译/句式/朗读分批／U-94；实验室单点交专项线；验收线复核 T-051～T-071 |');
  return s;
});

patch('本地AGENTS/工程现状.md', (s) => {
  if (s.includes('T-044～T-071')) return null;
  s = must(s, 'T-044～T-070 已落地（T-070 调度引擎 v1 WP-3：',
    'T-044～T-071 已落地（T-071 内容工厂首单 WP-4：新增 src/content-factory.js（WB.ContentFactory，schema workbench/content-factory/v1，VERSION 1.0.0，六态 raw/drafted/needs-repair/active/quarantined/retired、流转守卫、准入卡校验、admit 不达标回退 needs-repair 且不改原对象、summarize、renderPanel）＋scripts/build-content-factory.mjs 从答案+解析齐全的 2026 湖北卷数理化生真题取 50 题（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题）生成 content/content-factory/batch-20261227-A.json 与 data/content-factory.js（digest a9ed5debb43bf81e）＋scripts/check-content-factory.mjs 35 项机检＋法依程式首屏接入内容工厂面板（activeStock 50 / repairQueue 800 / weeklyActiveDelta +50 / 抽检 10/10、样本 6 题）；原 800 道教材 OCR needs-repair 缺答案缺解析，不伪造答案、不批量激活；check-content-factory 35/0、check-all 28/28、check-learning 58/0、verify-learning-loop 9/9、build-all 344 产物 cad56d54a05a、Electron 内容工厂探针 8/8 PASS；前承 T-070 调度引擎 v1 WP-3：');
  s = must(s, '当前停点：T-044～T-070 已落地，等待用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片、T-069 阶段作战台英雄位、T-070 调度引擎 v1 与验收清单，OK 后再更新守中致通',
    '当前停点：T-044～T-071 已落地，等待用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片、T-069 阶段作战台英雄位、T-070 调度引擎 v1、T-071 内容工厂首单与验收清单，OK 后再更新守中致通');
  return s;
});

patch('本地AGENTS/重启包.md', (s) => {
  if (s.includes('T-071 基线')) return null;
  s = s.replaceAll('T-044～T-070', 'T-044～T-071');
  s = s.replace(/T-070 基线：.*?；前承 T-069 阶段作战台英雄位 WP-2 与 T-068 阶段包最小切片 12\/12、T-067 契约基线：/, 'T-071 基线：check-content-factory 35/0（50 题 active、准入卡哈希、抽检 10 题、非法题回退 needs-repair、面板渲染与接线）、check-learning 58/0、verify-learning-loop 9/9 PASS、check-all 28/28 PASS、build-all -VerifyIdempotent 344 产物 cad56d54a05a、Electron 内容工厂探针 8/8 PASS（#build 页 .cf-panel、data-cf-active=50/repair=800/week=50/audit=10/10、六态、6 样本、可见文本不泄题号、1440/390 无横向溢出、0 错误）；前承 T-070 调度引擎 v1（check-learning 58/0、Electron 回归 13/13＋引擎探针 6/6、344 产物 b9ace6b73ae3）、T-069 阶段作战台英雄位 WP-2 与 T-068 阶段包最小切片 12/12、T-067 契约基线：');
  s = must(s, '| 主线焦点 | 三线制改革主线 **T-044～T-071** 已落地（T-067 技能分包与目录收口：`dev-quality-kit` 入 `core-engineering`、能力总目录 413 条/项目技能 38、`check-all` 28/28 PASS；',
    '| 主线焦点 | 三线制改革主线 **T-044～T-071** 已落地（T-071 内容工厂首单 WP-4：WB.ContentFactory 六态＋准入卡＋50 题真题 active＋抽检 10 题＋法依程式首屏面板，原 800 道教材 needs-repair 缺答案缺解析不伪造不激活；T-070 调度引擎 v1：src/schedule-engine.js 纯函数 todayPlan＋stage-pack 委托＋today 两处接入；前承 T-069 阶段作战台英雄位 WP-2、T-068 阶段包最小切片 WP-0、T-067 技能分包与目录收口：`dev-quality-kit` 入 `core-engineering`、能力总目录 413 条/项目技能 38、`check-all` 28/28 PASS；');
  s = must(s, '| 下一步 | 用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片、T-069 阶段作战台英雄位、T-070 调度引擎 v1 与 `学业工作台/盘点/改革成果验收清单-20261226.md`（OK 后更新守中致通）；T-070 已收尾（调度引擎 v1 纯函数 todayPlan＋today 英雄区/阶段作战台接入，check-learning 58/0、check-all 28/28 PASS）；主线下一棒候选：WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94；专项线/验收线各自补 manifest 与复核 |',
    '| 下一步 | 用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片、T-069 阶段作战台英雄位、T-070 调度引擎 v1、T-071 内容工厂首单与 `学业工作台/盘点/改革成果验收清单-20261226.md`（OK 后更新守中致通）；T-071 已收尾（内容工厂首单 50 题真题 active＋抽检 10 题＋法依程式面板，check-content-factory 35/0、check-all 28/28 PASS、Electron 8/8）；主线下一棒候选：内容工厂答案源补齐（教材 800 道待答案源）／新增 44 篇注译/句式/朗读分批／U-94；专项线/验收线各自补 manifest 与复核 |');
  s = must(s, '2. **主线下一棒（按用户架构反馈选）**：候选为 WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94；',
    '2. **主线下一棒（按用户架构反馈选）**：T-071 已完成内容工厂首单（50 题真题准入 active、原 800 道教材 needs-repair 待答案源）；候选为内容工厂答案源补齐／新增 44 篇注译/句式/朗读分批／U-94；');
  return s;
});

patch('本地AGENTS/接手卡.json', (s) => {
  const j = JSON.parse(s);
  if (String(j.n[1].s).includes('T-071')) return null;
  j.meta.updated = '2026-12-27';
  j.desc = j.desc.replace('T-044～T-070 已落地', 'T-044～T-071 已落地');
  j.desc = j.desc.replace('主线下一棒候选：WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94。',
    'T-071 内容工厂首单 WP-4 落地（新增 src/content-factory.js：WB.ContentFactory，schema workbench/content-factory/v1，六态状态机／准入卡校验／admit 不达标回退 needs-repair／指标／renderPanel；build-content-factory 从 2026 湖北卷数理化生真题取 50 题（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题）生成 content/content-factory/batch-20261227-A.json 与 data/content-factory.js（digest a9ed5debb43bf81e），每题独立准入卡、抽检 10 题；build.js 法依程式首屏接入内容工厂面板；原 800 道教材 needs-repair 缺答案缺解析，不伪造不批量激活；check-content-factory 35/0、Electron 内容工厂探针 8/8、check-all 28/28）。主线下一棒候选：内容工厂答案源补齐（教材 800 道待答案源）／新增 44 篇注译/句式/朗读分批／U-94。');
  j.n[1].s = j.n[1].s.replace('T-044～T-070 已落地（T-070 调度引擎 v1 WP-3：',
    'T-044～T-071 已落地（T-071 内容工厂首单 WP-4：新增 src/content-factory.js（WB.ContentFactory，schema workbench/content-factory/v1，VERSION 1.0.0，六态 raw/drafted/needs-repair/active/quarantined/retired、canTransition/transition、validateCard、admit 不达标回退 needs-repair 且不改原对象、summarize、renderPanel）＋build-content-factory 从答案+解析齐全的 2026 湖北卷数理化生真题取 50 题（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题）生成 content/content-factory/batch-20261227-A.json（schema content-factory/batch/v1，ruleId CF-ADMIT-01，version 1.0.0，每题独立准入卡＋抽检 10 题）与 data/content-factory.js（digest a9ed5debb43bf81e）＋check-content-factory 35 项机检＋build.js 法依程式首屏接入内容工厂面板（activeStock 50 / repairQueue 800 / weeklyActiveDelta +50 / 抽检 10/10）；原 800 道教材 needs-repair 缺答案缺解析，不伪造不批量激活；check-content-factory 35/0、check-all 28/28、Electron 内容工厂探针 8/8；前承 T-070 调度引擎 v1 WP-3：');
  j.n[3].s = j.n[3].s.replace('check-learning 58/0 含 T-070 WP-3 调度引擎 11 断言夹具；verify-learning-loop 9/9 与 Electron 回归探针 13/13＋调度引擎探针 6/6 PASS；build-all 幂等 344 产物 b9ace6b73ae3',
    'check-content-factory 35/0、check-learning 58/0 含 T-070 WP-3 调度引擎 11 断言夹具；verify-learning-loop 9/9 与 Electron 内容工厂探针 8/8（#build .cf-panel、data-cf-active=50/repair=800/week=50/audit=10/10、六态、6 样本、不泄题号、1440/390 无溢出、0 错误）、T-070 回归 13/13＋调度引擎探针 6/6 PASS；build-all 幂等 344 产物 cad56d54a05a');
  j.n[9].s = j.n[9].s.replace('改革成果验收清单已同步 T-066/T-067/T-068/T-069/T-070 待用户确认；下一棒候选：WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译句式朗读分批／U-94。',
    'T-071 内容工厂首单 WP-4 落地（WB.ContentFactory 六态＋准入卡＋50 题真题 active＋抽检 10 题＋法依程式首屏面板，check-content-factory 35/0、Electron 8/8、check-all 28/28；原 800 道教材 needs-repair 缺答案缺解析不伪造不批量激活），改革成果验收清单已同步 T-066/T-067/T-068/T-069/T-070/T-071 待用户确认；下一棒候选：内容工厂答案源补齐（教材 800 道待答案源）／新增 44 篇注译句式朗读分批／U-94。');
  j.n[9].s = j.n[9].s.replace('T-044～T-071 已落地', 'T-044～T-071 已落地');
  j.n[9].s = j.n[9].s.replace('改革成果验收清单已同步 T-066/T-067/T-068/T-069/T-070 待用户确认；下一棒候选：WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译句式朗读分批／U-94。',
    'T-071 内容工厂首单 WP-4 落地（WB.ContentFactory 六态＋准入卡＋50 题真题 active＋抽检 10 题＋法依程式首屏面板，check-content-factory 35/0、Electron 8/8、check-all 28/28；原 800 道教材 needs-repair 缺答案缺解析不伪造不批量激活），改革成果验收清单已同步 T-066/T-067/T-068/T-069/T-070/T-071 待用户确认；下一棒候选：内容工厂答案源补齐（教材 800 道待答案源）／新增 44 篇注译句式朗读分批／U-94。');
  j.n[9].s = j.n[9].s.replace('T-044～T-070 已落地', 'T-044～T-071 已落地').replace('T-070 调度引擎 v1 WP-3 落地', 'T-070 调度引擎 v1 WP-3 落地；T-071 内容工厂首单 WP-4 落地');
  return JSON.stringify(j, null, 2) + '\n';
});

patch('本地AGENTS/上下文入口.md', (s) => {
  if (s.includes('T-071')) return null;
  s = s.replaceAll('T-044～T-070', 'T-044～T-071');
  s = must(s, 'T-070 调度引擎 v1 WP-3（新增 src/schedule-engine.js 纯函数 Stage+Mastery+Review+Capacity→todayPlan，1—2 件＋R1—R5＋deferred，容量 15 只放 R1、顺延不改掌握；stage-pack.js 委托引擎，today 英雄区/阶段作战台接入，check-learning 58/0、Electron 回归 13/13＋引擎探针 6/6、check-all 28/28）与 T-067 技能分包与目录收口',
    'T-070 调度引擎 v1 WP-3（新增 src/schedule-engine.js 纯函数 Stage+Mastery+Review+Capacity→todayPlan，1—2 件＋R1—R5＋deferred，容量 15 只放 R1、顺延不改掌握；stage-pack.js 委托引擎，today 英雄区/阶段作战台接入，check-learning 58/0、Electron 回归 13/13＋引擎探针 6/6、check-all 28/28）、T-071 内容工厂首单 WP-4（新增 src/content-factory.js：WB.ContentFactory，schema workbench/content-factory/v1，六态状态机／准入卡校验／admit 不达标回退 needs-repair／指标／renderPanel；build-content-factory 从答案+解析齐全的 2026 湖北卷真题取 50 题（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题）生成 content/content-factory/batch-20261227-A.json 与 data/content-factory.js，每题独立准入卡＋抽检 10 题；build.js 法依程式首屏接入内容工厂面板；原 800 道教材 needs-repair 缺答案缺解析，不伪造不批量激活；check-content-factory 35/0、Electron 8/8、check-all 28/28）与 T-067 技能分包与目录收口');
  s = must(s, '主线下一棒候选：WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94；等待用户确认 T-065/T-066/T-068/T-069/T-070 与验收清单 OK 后更新守中致通。',
    '主线下一棒候选：内容工厂答案源补齐（教材 800 道待答案源）／新增 44 篇注译/句式/朗读分批／U-94；等待用户确认 T-065/T-066/T-068/T-069/T-070/T-071 与验收清单 OK 后更新守中致通。');
  return s;
});

patch('本地AGENTS/决策台账.md', (s) => {
  if (s.includes('## 2026-12-27 · 内容工厂首单（T-071）')) return null;
  return s + `\n\n## 2026-12-27 · 内容工厂首单（T-071）\n\n- 决策：按《守中致通·学习系统总体设计与改革方案 v2》§7 WP-4 与架构口径 \`305c285d\`（内容工厂／准入／治理归法依程式），把内容准入从静态 \`admission-status.json\` 提升为可运行的内容工厂首单：新增 \`WB.ContentFactory\`（六态状态机＋准入卡＋指标＋面板）并入法依程式首屏，不另设「内容·治理」一级面。\n- 边界：原 800 道 needs-repair 全为教材/textbook-b OCR 题，\`hasAnswer=false\`、\`hasSolution=false\` 且源教材 MD 无答案；在不伪造答案前提下无法批量修 50 道。因此首单从答案＋解析齐全的 2026 湖北卷数理化生 A 级真题取 50 题走准入 active（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题），原 800 道保留 needs-repair 待答案源；不声称已修教材题。\n- 做法：\`scripts/build-content-factory.mjs\` 生成 \`content/content-factory/batch-20261227-A.json\`（schema \`content-factory/batch/v1\`，ruleId \`CF-ADMIT-01\`，version 1.0.0，每题独立准入卡：sourceRef/sourceSha256/itemSha256/answerSha256/solutionSha256/readable/hasAnswer/hasSolution/attached/verifiedBy，抽检 10 题）与 \`data/content-factory.js\`（schema \`workbench/content-factory/v1\`，digest a9ed5debb43bf81e，50 条精简题卡）；\`src/content-factory.js\` 定义六态 \`raw/drafted/needs-repair/active/quarantined/retired\`、\`canTransition\`/\`transition\`、\`validateCard\`、\`admit\`（不达标回退 needs-repair 且不改原对象）、\`summarize\`、\`getModel\`、\`renderPanel\`；\`modules/build.js\` 在法依程式首屏 rolesPanel 后接入内容工厂面板（activeStock 50 / repairQueue 800 / weeklyActiveDelta +50 / 抽检 10/10、六态流、样本 6 题、可见文本不显示题号 ID）；\`styles/module-build.css\` 增 \`.cf-*\` 样式与窄屏适配；\`index.html\` 加载 data 与引擎；\`check-content-factory.mjs\` 35 项机检（含非法题回退 needs-repair 夹具）。\n- 状态：T-071 落地；check-content-factory 35/0；check-learning 58/0；verify-learning-loop 9/9 PASS；check-all 28/28 PASS；build-all 幂等 344 产物 cad56d54a05a；Electron 内容工厂探针 8/8 PASS（pageErrors/consoleErrors 0）；合宪自检 PASS；ML-20261227-31 已释放。\n`;
});

patch('学业工作台/盘点/改革接力台/接力台.md', (s) => {
  if (s.includes('T-071 / ML-20261227-31')) return null;
  const mark = '> **唯一期末事实源**';
  const line = `> **${stamp} 主线更新**：内容工厂首单（T-071 / ML-20261227-31）——${summary}；check-content-factory 35/0、check-learning 58/0、verify-learning-loop 9/9、check-all 28/28、build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 cad56d54a05a）、Electron 内容工厂探针 8/8 PASS（#build 面板、active 50/repair 800/week +50/audit 10/10、六态、6 样本、不泄题号、1440/390 无溢出、0 错误）、合宪自检 PASS；不打包不部署不动安装版与用户数据。\n`;
  if (s.includes(mark)) return s.replace(mark, line + mark);
  return s + '\n' + line;
});

patch('学业工作台/盘点/改革接力台/状态-主线.md', (s) => {
  if (s.includes('## 2026-12-27 11:20 · 内容工厂首单（T-071')) return null;
  return s + `\n\n---\n\n## 2026-12-27 11:20 · 内容工厂首单（T-071，ML-20261227-31）\n\n- **背景**：按方案 v2 §7 WP-4「内容工厂首单：50 题过准入 → active；写校验记录；active ≥ 50；抽检 10 题；不达标标 needs-repair；不修 800 全量」与架构口径 \`305c285d\`（内容工厂/准入/治理归法依程式），把内容准入从静态 \`admission-status.json\` 提升为可运行的内容工厂（六态状态机＋准入卡＋指标＋法依程式首屏面板）。\n- **事实边界**：\`content/learning/admission-status.json\` 现 815 题中 active 3、needs-repair 800、quarantined 12；800 道 needs-repair 全为教材/textbook-b OCR 题（\`hasAnswer=false\`、\`hasSolution=false\`，源教材 MD 无答案），不能在不伪造答案前提下批量修 50 道。本包诚实替代：从答案＋解析齐全的真实 2026 湖北卷数理化生 A 级真题取 50 题走准入 active（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题），原 800 道保留 needs-repair 待答案源，不伪造答案、不批量激活、不声称已修教材题。\n- **落盘**：${summary}。\n- **验收（能用五步）**：打开「法依程式」→ 首屏 rolesPanel 后见「内容工厂 · 首单 batch 2026-12-27-A」面板，四个指标 activeStock 50 / repairQueue 800 / weeklyActiveDelta +50 / 抽检 10/10，六态流高亮 active 50、needs-repair 800、quarantined 12，样本 6 题显示「题 01…题 06」不露题号 ID → 再跑 \`node scripts/build-content-factory.mjs\` 与 \`node scripts/check-content-factory.mjs\` 复核 35/0 → 查 \`content/content-factory/batch-20261227-A.json\` 50 条准入卡（sourceRef/sourceSha256/itemSha256/answerSha256/solutionSha256/readable/hasAnswer/hasSolution/attached）与抽检 10 题 → 用非法题（缺答案/缺解析/不可读/未挂接）调用 \`WB.ContentFactory.admit\` 应回退 needs-repair 且不改原对象（单测夹具）→ 窄屏 390 面板单列无横向溢出。\n- **验证**：check-content-factory 35/0（独立读源批次、题库哈希、数据 digest、引擎六态与非法题回退、指标、渲染 data 属性、build.js/index 顺序/CSS 接线）；check-learning 58/0；verify-learning-loop 9/9；check-all 28/28；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 cad56d54a05a）；Electron 内容工厂探针 8/8（#build 页 \`.cf-panel\`、data-cf-active=50/repair=800/week=50/audit=10/10、六态、6 样本、可见文本不泄题号、1440/390 无横向溢出、pageErrors/consoleErrors 0）；合宪自检 SC-01～SC-05 PASS。\n- **边界**：只碰内容工厂新引擎/生成器/校验脚本、生成数据与源批次、法依程式面板小改（build.js/module-build.css/index.html）与主线文档；原 800 道教材 needs-repair 保留待答案源；不改题库全量、admission-status.json、双基底/配乐、一级导航、契约大版本、考纲口径；不打包、不部署、不动安装版 \`D:\\Apps\\守中致通\`、用户数据 \`D:\\Data\\ShouzhongZhitong\` 与手机版；未 \`git add -A\`。\n- **留痕**：\`盘点/改革回执/T-071-WP4内容工厂首单/\`（backup/{build.js,index.html,module-build.css}、register_token.mjs、verify_console.cjs、verify-console.log、electron-build-1440.png、electron-build-390.png、check-content-factory.log、check-learning.log、verify-learning-loop.log、build-all.log、check-all.log、constitution-check.log）；\`收件箱/20261227-主线-WP4内容工厂首单/\`（交付回执、manifest）。\n\n停点：T-044～T-071 已落地；ML-20261226-04～25、ML-20261227-26～31 已释放；\`check-all\` 28/28 PASS；T-071 内容工厂首单已交，等待用户审阅验收清单确认，OK 后再更新守中致通；主线下一棒候选：内容工厂答案源补齐（教材 800 道待答案源）／新增 44 篇注译/句式/朗读分批／U-94；验收线待复核 T-051～T-071。\n`;
});

patch('学业工作台/盘点/改革执行台账-20261224.md', (s) => {
  if (s.includes('## 29. 2026-12-27 · 内容工厂首单（T-071')) return null;
  return s + `\n\n## 29. 2026-12-27 · 内容工厂首单（T-071 / ML-20261227-31）\n\n- **落盘**：${summary}。\n- **验收**：check-content-factory 35/0（独立读源批次、50 题题库哈希、数据 digest、引擎纯函数与非法题回退 needs-repair、指标、渲染 data 属性、build.js/index 顺序/CSS 接线）；Electron 内容工厂探针 8/8 PASS（#build 页 \`.cf-panel\`、data-cf-active=50/repair=800/week=50/audit=10/10、六态流、6 样本、可见文本不泄题号、1440/390 无横向溢出、pageErrors/consoleErrors 0；截图 electron-build-1440.png 与 electron-build-390.png）。\n- **验证**：check-content-factory 35/0、check-learning 58/0、verify-learning-loop 9/9 PASS、check-all 28/28 PASS、build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 cad56d54a05a）、合宪自检 SC-01～SC-05 PASS。\n- **留痕**：\`盘点/改革回执/T-071-WP4内容工厂首单/\`、\`收件箱/20261227-主线-WP4内容工厂首单/\`；同步接力台、状态-主线、总控台、锁表、流水、现在、更新日志、决策台账、验收清单、工程现状、重启包、接手卡、上下文入口、执行台账。\n- **下一步**：等待用户审阅 T-065/T-066/T-068/T-069/T-070/T-071 与验收清单；OK 后按新版更新 \`D:\\Apps\\守中致通\`（数据目录不动）；下一棒候选：内容工厂答案源补齐（教材 800 道待答案源）／新增 44 篇注译/句式/朗读分批／U-94。\n`;
});

patch('学业工作台/更新日志.md', (s) => {
  if (s.includes('## 2026-12-27 · 内容工厂首单（T-071')) return null;
  const mark = '## 2026-12-27 · 调度引擎 v1（T-070';
  const entry = `## 2026-12-27 · 内容工厂首单（T-071，6.0.1-M5D178 同版本）\n\n### 做了什么\n\n- **内容工厂引擎与法依程式面板**：新增 \`应用/src/content-factory.js\`（\`WB.ContentFactory\`，schema \`workbench/content-factory/v1\`，版本 1.0.0），定义六态 \`raw/drafted/needs-repair/active/quarantined/retired\` 与流转 \`canTransition/transition\`、准入卡 \`validateCard\`（可读/有答案/有解析/归属/sourceRef/规则版本）、\`admit\`（不达标回退 needs-repair 且不改原对象）、\`summarize\`（activeStock／repairQueue／weeklyActiveDelta／stateCounts／audit）、\`getModel\`、\`renderPanel\`；\`应用/src/modules/build.js\` 在法依程式首屏 \`rolesPanel\` 后接入内容工厂面板（六态流、四个指标、样本 6 题、抽检说明），\`styles/module-build.css\` 增 \`.cf-*\` 样式与窄屏适配，\`index.html\` 加载 data 与引擎。\n- **50 题准入批次（诚实替代口径）**：\`content/learning/admission-status.json\` 现 815 题中 active 3、needs-repair 800、quarantined 12；800 道 needs-repair 全为教材/textbook-b OCR 题，\`hasAnswer=false\`、\`hasSolution=false\`，源教材 MD 无答案，无法在不伪造答案前提下批量修 50 道。新增 \`应用/scripts/build-content-factory.mjs\` 从答案＋解析齐全的 2026 湖北卷数理化生 A 级真题按序取 50 题（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题），生成 \`content/content-factory/batch-20261227-A.json\`（schema \`content-factory/batch/v1\`，ruleId \`CF-ADMIT-01\`，version 1.0.0，每题独立准入卡含 sourceRef/sourceSha256/itemSha256/answerSha256/solutionSha256/readable/hasAnswer/hasSolution/attached/verifiedBy，抽检 sampleIds 每 5 抽 1 共 10 题全 PASS）与 \`应用/data/content-factory.js\`（schema \`workbench/content-factory/v1\`，digest \`a9ed5debb43bf81e\`，50 条精简题卡）；原 800 道保留 needs-repair 待答案源。\n- **机检与验证**：新增 \`应用/scripts/check-content-factory.mjs\` 35 项（独立读源批次、题库哈希、数据 digest、引擎纯函数/非法题回退 needs-repair/状态流转、指标、渲染 data 属性、build.js/index 顺序/CSS 接线）；check-content-factory 35/0；check-learning 58/0；verify-learning-loop 9/9 PASS；check-all 28/28 PASS；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 \`cad56d54a05a\`）；Electron 内容工厂探针 8/8 PASS（#build 页 \`.cf-panel\`、data-cf-active=50/repair=800/week=50/audit=10/10、六态、6 样本、可见文本不泄题号、1440/390 无横向溢出、pageErrors/consoleErrors 0）；合宪自检 SC-01～SC-05 PASS。\n- **边界**：不改题库全量、\`admission-status.json\`、双基底/配乐、一级导航、契约大版本、考纲口径；不伪造答案、不批量激活教材 800 道 needs-repair；不打包不部署不动安装版与用户数据；未 \`git add -A\`。\n\n---\n\n`;
  if (s.includes(mark)) return s.replace(mark, entry + mark);
  return s;
});

patch('学业工作台/盘点/改革成果验收清单-20261226.md', (s) => {
  if (s.includes('T-071 / WP-4')) return null;
  s = must(s, '> 用途：用户逐项试用 T-044～T-070 已落地的改革成果，确认是否 OK（2026-12-26 T-065 同步架构层升级与必背全文 60/60；2026-12-27 T-066 同步巧传成范 18 面板拆分、T-067 同步技能分包与目录收口、T-068 同步阶段包最小切片 WP-0、T-069 同步阶段作战台入「学情·周报」英雄位 WP-2、T-070 同步调度引擎 v1 WP-3）。',
    '> 用途：用户逐项试用 T-044～T-071 已落地的改革成果，确认是否 OK（2026-12-26 T-065 同步架构层升级与必背全文 60/60；2026-12-27 T-066 同步巧传成范 18 面板拆分、T-067 同步技能分包与目录收口、T-068 同步阶段包最小切片 WP-0、T-069 同步阶段作战台入「学情·周报」英雄位 WP-2、T-070 同步调度引擎 v1 WP-3、T-071 同步内容工厂首单 WP-4）。');
  s = must(s, '### 3. 真实题库（`#practice`）', '### 2.3 内容工厂首单（T-071 / WP-4）\n\n- **入口**：左侧「法依程式」→ 首屏 \`rolesPanel\` 下方的「内容工厂 · 首单 batch 2026-12-27-A」面板；数据与机检在 \`content/content-factory/batch-20261227-A.json\`、\`应用/data/content-factory.js\`、\`应用/scripts/check-content-factory.mjs\`。\n- **应看到**：\n  - 面板 \`data-cf-panel\`、\`data-cf-batch="2026-12-27-A"\`，四个指标牌：内容库存 activeStock \`50\`、待修队列 repairQueue \`800\`、本周新增 weeklyActiveDelta \`+50\`、抽检 \`10/10\`；\n  - 六态流 \`raw / drafted / needs-repair / active / quarantined / retired\` 高亮 active 50、needs-repair 800、quarantined 12；\n  - 样本 6 题（显示「题 01…题 06」、科目 · 知识点、题干摘要、答案摘要、解析字数；页面可见文本不显示题号 ID，\`data-cf-item\` 属性保留完整 ID 供机检）；\n  - 页脚说明：抽检 10 题全过（按每 5 题抽 1 题可复核）；原 800 道教材 needs-repair 缺答案缺解析，未伪造答案、不批量激活；\n  - 窄屏 390 无横向溢出，六态流与指标牌折行不破版。\n- **请你看**：法依程式首屏是否多出内容工厂面板且四个指标一眼可读；六态流与「抽检 10 题全过」是否说明清楚；页脚是否明示原 800 道教材题待答案源、没有伪造答案。\n- **巡检结果**：check-content-factory 35/0（独立读源批次、50 题题库哈希、数据 digest、引擎纯函数/非法题回退 needs-repair/状态流转、指标、渲染 data 属性、build.js/index 顺序/CSS 接线）；check-learning 58/0；verify-learning-loop 9/9 PASS；check-all 28/28 PASS；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 cad56d54a05a）；Electron 内容工厂探针 8/8 PASS（#build 页 \`.cf-panel\`、data-cf-active=50/repair=800/week=50/audit=10/10、六态、6 样本、不泄题号、1440/390 无横向溢出、pageErrors/consoleErrors 0）；截图 \`盘点/改革回执/T-071-WP4内容工厂首单/electron-build-1440.png\` 与 \`electron-build-390.png\`。\n- **已知边界**：原 800 道 needs-repair 全为教材/textbook-b OCR 题（\`hasAnswer=false\`、\`hasSolution=false\`，源教材 MD 无答案），本包不伪造答案、不批量激活、不声称已修教材题；其答案源补齐留待后续内容包；\`admission-status.json\` 未改动；WP-4 首单采用答案＋解析齐全的 2026 湖北卷 50 道 A 级真题走准入 active（SX 16＋HX 19＋WL 14＋SW 1）。\n\n### 3. 真实题库（`#practice`）');
  s = must(s, '- **T-069 阶段作战台英雄位（WP-2）**：学情·周报顶部已落五视角英雄区＋四本小账本＋三支基线（82/22/8，总 112·已学 47，基线口径 2026-12-25）；三支不混算，本机证据另计不并入基线；WP-3 调度引擎 v1 已由 T-070 落地；WP-4 第一批 50 高频题修复与内容工厂未开始。',
    '- **T-069 阶段作战台英雄位（WP-2）**：学情·周报顶部已落五视角英雄区＋四本小账本＋三支基线（82/22/8，总 112·已学 47，基线口径 2026-12-25）；三支不混算，本机证据另计不并入基线；WP-3 调度引擎 v1 已由 T-070 落地；WP-4 首单已由 T-071 落地，但原教材 800 道 needs-repair 缺答案缺解析，答案源补齐未开始。');
  s = must(s, '- **T-070 调度引擎 v1（WP-3）**：新增 `src/schedule-engine.js` 纯函数 Stage+Mastery+Review+Capacity→todayPlan（1—2 件＋R1—R5＋deferred；容量 15 只放 R1、同输入同输出、顺延不改掌握）；stage-pack 委托引擎；today 英雄区与阶段作战台接入；当前阶段包仍只含数学 4.4 一节，多 unit 由纯函数夹具验证；未接新数据源、未做推荐算法。',
    '- **T-070 调度引擎 v1（WP-3）**：新增 `src/schedule-engine.js` 纯函数 Stage+Mastery+Review+Capacity→todayPlan（1—2 件＋R1—R5＋deferred；容量 15 只放 R1、同输入同输出、顺延不改掌握）；stage-pack 委托引擎；today 英雄区与阶段作战台接入；当前阶段包仍只含数学 4.4 一节，多 unit 由纯函数夹具验证；未接新数据源、未做推荐算法。\n- **T-071 内容工厂首单（WP-4）**：新增 `src/content-factory.js`（WB.ContentFactory）六态状态机＋准入卡校验＋admit 不达标回退 needs-repair＋指标＋renderPanel；build-content-factory 从 2026 湖北卷数理化生真题取 50 题走准入 active（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题），每题独立准入卡并抽检 10 题；法依程式首屏接入内容工厂面板；原 800 道 needs-repair 全为教材 OCR 题（缺答案缺解析，源教材 MD 无答案），不伪造答案、不批量激活、不声称已修教材题，答案源补齐留待后续。');
  s = must(s, '- **验收线状态**：验收线第 19 批复核 T-062～T-065 通过；T-066/T-067/T-068/T-069/T-070 在途待复核（T-065 为架构层＋必背 60/60，T-066 为巧传成范拆分，T-067 为技能分包收口，T-068 为阶段包最小切片 WP-0，T-069 为阶段作战台英雄位 WP-2，T-070 为调度引擎 v1 WP-3）。',
    '- **验收线状态**：验收线第 19 批复核 T-062～T-065 通过；T-066/T-067/T-068/T-069/T-070/T-071 在途待复核（T-065 为架构层＋必背 60/60，T-066 为巧传成范拆分，T-067 为技能分包收口，T-068 为阶段包最小切片 WP-0，T-069 为阶段作战台英雄位 WP-2，T-070 为调度引擎 v1 WP-3，T-071 为内容工厂首单 WP-4）。');
  s = must(s, 'T-070 只做调度引擎 v1（独立纯函数 Stage+Mastery+Review+Capacity→todayPlan、stage-pack 委托与 today 两处接入），不接新数据源、不做推荐算法，未做 WP-4 内容工厂与第一批 50 高频题修复，未扩到其他科/其他节，不改题库全量、内核与契约大版本；',
    'T-070 只做调度引擎 v1（独立纯函数 Stage+Mastery+Review+Capacity→todayPlan、stage-pack 委托与 today 两处接入），不接新数据源、不做推荐算法；T-071 只做内容工厂首单（WB.ContentFactory 六态＋准入卡＋50 题真题准入 active＋抽检 10 题＋法依程式首屏面板），原 800 道教材 needs-repair 未修、未伪造答案、未批量激活，未改 admission-status.json、题库全量、内核与契约大版本；未扩到其他科/其他节；');
  s = must(s, '| 已用编号 | T-062 / ML-20261226-22；2026-12-26 T-064（ML-20261226-24）与 T-065（ML-20261226-25）、2026-12-27 T-066（ML-20261227-26）、T-067（ML-20261227-27）、T-068（ML-20261227-28）、T-069（ML-20261227-29）与 T-070（ML-20261227-30）同步更新 |',
    '| 已用编号 | T-062 / ML-20261226-22；2026-12-26 T-064（ML-20261226-24）与 T-065（ML-20261226-25）、2026-12-27 T-066（ML-20261227-26）、T-067（ML-20261227-27）、T-068（ML-20261227-28）、T-069（ML-20261227-29）、T-070（ML-20261227-30）与 T-071（ML-20261227-31）同步更新 |');
  s = must(s, '| 已定粒度 | 全工作台核心学习流程巡检与改革成果验收清单＋T-065 架构层升级与必背全文 60/60＋T-066 巧传成范 18 面板拆分＋T-067 技能分包与目录收口＋T-068 阶段包最小切片 WP-0＋T-069 阶段作战台英雄位 WP-2＋T-070 调度引擎 v1 WP-3 同步：逐项试用入口/预期/证据/待确认项 |',
    '| 已定粒度 | 全工作台核心学习流程巡检与改革成果验收清单＋T-065 架构层升级与必背全文 60/60＋T-066 巧传成范 18 面板拆分＋T-067 技能分包与目录收口＋T-068 阶段包最小切片 WP-0＋T-069 阶段作战台英雄位 WP-2＋T-070 调度引擎 v1 WP-3＋T-071 内容工厂首单 WP-4 同步：逐项试用入口/预期/证据/待确认项 |');
  s = must(s, '容量 15 只放 R1、顺延不改掌握、双核心基底、隔离临时档案、待用户确认 |',
    '容量 15 只放 R1、顺延不改掌握、内容工厂、WP-4、WB.ContentFactory、六态（raw/drafted/needs-repair/active/quarantined/retired）、准入卡、CF-ADMIT-01、batch 2026-12-27-A、activeStock 50、repairQueue 800、weeklyActiveDelta +50、抽检 10/10、回退 needs-repair、admit、不伪造答案、不批量激活、双核心基底、隔离临时档案、待用户确认 |');
  s = must(s, '| 已定边界 | 在内＝Electron 巡检证据、验收清单、T-062/T-064/T-065/T-066/T-067/T-068/T-069/T-070 回执与 manifest、主线留痕；在外＝专项线/验收线文件、安装版、用户数据、打包部署 |',
    '| 已定边界 | 在内＝Electron 巡检证据、验收清单、T-062/T-064/T-065/T-066/T-067/T-068/T-069/T-070/T-071 回执与 manifest、主线留痕；在外＝专项线/验收线文件、安装版、用户数据、打包部署 |');
  s = must(s, 'T-070 以独立纯函数调度引擎（Stage+Mastery+Review+Capacity→todayPlan，容量 15 只放 R1、顺延不改掌握）继续落引擎层架构；不替用户拍板；不打包不部署不 `git add -A` |',
    'T-070 以独立纯函数调度引擎（Stage+Mastery+Review+Capacity→todayPlan，容量 15 只放 R1、顺延不改掌握）继续落引擎层架构；T-071 以内容工厂（WB.ContentFactory 六态＋准入卡＋指标＋法依程式首屏面板）落内容治理架构，同时对 800 道教材 needs-repair 缺答案源如实标边界、不伪造不批量激活；不替用户拍板；不打包不部署不 `git add -A` |');
  return s;
});

const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes('| 已释放（2026-12-27 11:20） | PASS：T-071')) {
  const re = /\| ML-20261227-31 \|[^\n]*\| 已占用（2026-12-27 11:20） \| 写入中 \|/;
  if (!re.test(lock)) throw new Error('lock row T-071 not found');
  const row = lock.match(re)[0].replace('| 已占用（2026-12-27 11:20） | 写入中 |', '| 已释放（2026-12-27 11:20） | PASS：T-071 check-content-factory 35/0、check-learning 58/0、verify-learning-loop 9/9、check-all 28/28、build-all 幂等 344 产物 cad56d54a05a、Electron 内容工厂探针 8/8（#build .cf-panel、data-cf-active=50/repair=800/week=50/audit=10/10、六态、6 样本、不泄题号、1440/390 无溢出、0 错误）、合宪自检 PASS；原 800 道教材 needs-repair 缺答案缺解析不伪造不批量激活；不打包不部署不动安装版与用户数据 |');
  lock = lock.replace(re, row);
  fs.writeFileSync(lockPath, lock, 'utf8');
}

const ctlPath = path.join(root, '本地AGENTS/工作总线/总控台.md');
let ctl = fs.readFileSync(ctlPath, 'utf8');
if (!ctl.includes('T-071 / ML-20261227-31 落地')) {
  ctl += `\n\n> ${stamp} A 登记：主线 T-071 / ML-20261227-31 内容工厂首单（WP-4）落地——新增 \`src/content-factory.js\`（WB.ContentFactory，schema \`workbench/content-factory/v1\`，VERSION 1.0.0，六态 raw/drafted/needs-repair/active/quarantined/retired、canTransition/transition、validateCard、admit 不达标回退 needs-repair 且不改原对象、summarize、renderPanel）＋\`scripts/build-content-factory.mjs\` 从答案+解析齐全的 2026 湖北卷数理化生真题取 50 题（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题）生成 \`content/content-factory/batch-20261227-A.json\` 与 \`data/content-factory.js\`（digest a9ed5debb43bf81e，每题独立准入卡＋抽检 10 题）＋\`scripts/check-content-factory.mjs\` 35 项机检＋\`modules/build.js\` 法依程式首屏接入内容工厂面板（activeStock 50 / repairQueue 800 / weeklyActiveDelta +50 / 抽检 10/10，样本 6 题不露题号 ID）；原 800 道 needs-repair 全为教材 OCR 缺答案缺解析，不伪造答案、不批量激活；check-content-factory 35/0、check-learning 58/0、verify-learning-loop 9/9、check-all 28/28、build-all 幂等 344 产物 cad56d54a05a、Electron 内容工厂探针 8/8（pageErrors/consoleErrors 0）、合宪自检 PASS；ML-20261227-31 已释放；不打包不部署不动安装版与用户数据。等待用户审阅 T-065/T-066/T-068/T-069/T-070/T-071 与验收清单，OK 后更新守中致通；主线下一棒候选：内容工厂答案源补齐（教材 800 道待答案源）／新增 44 篇注译/句式/朗读分批／U-94。`;
  fs.writeFileSync(ctlPath, ctl, 'utf8');
}

const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.includes('T-071 落地：')) {
  const rows = [
    { event: 'mainline-fix-landed', by: '主线(A 总控与施工)', ts,
      summary: 'T-071 WP-4 内容工厂首单落地：新增 src/content-factory.js（WB.ContentFactory，schema workbench/content-factory/v1，VERSION 1.0.0，六态 raw/drafted/needs-repair/active/quarantined/retired、canTransition/transition、validateCard、admit 不达标回退 needs-repair 且不改原对象、summarize、getModel、renderPanel）；scripts/build-content-factory.mjs 从答案+解析齐全的 2026 湖北卷数理化生真题按序取 50 题（SX 16＋HX 19＋WL 14＋SW 1，排除既有 active 3 题）生成 content/content-factory/batch-20261227-A.json（schema content-factory/batch/v1，ruleId CF-ADMIT-01，version 1.0.0，每题独立准入卡 sourceRef/sourceSha256/itemSha256/answerSha256/solutionSha256/readable/hasAnswer/hasSolution/attached/verifiedBy，抽检 sampleIds 每 5 抽 1 共 10 题）与 data/content-factory.js（schema workbench/content-factory/v1，digest a9ed5debb43bf81e，50 条精简题卡）；scripts/check-content-factory.mjs 35 项机检（含非法题回退 needs-repair 夹具）；modules/build.js 法依程式首屏 rolesPanel 后接入内容工厂面板（六态流、activeStock 50/repairQueue 800/weeklyActiveDelta +50/抽检 10/10、样本 6 题不露题号 ID）；styles/module-build.css .cf-* 样式与窄屏适配；index.html 加载 data 与引擎；原 800 道 needs-repair 全为教材/textbook-b OCR 缺答案缺解析，不伪造答案、不批量激活；check-content-factory 35/0、check-learning 58/0、verify-learning-loop 9/9、check-all 28/28、build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 cad56d54a05a）、Electron 内容工厂探针 8/8 PASS（#build .cf-panel、data-cf-active=50/repair=800/week=50/audit=10/10、六态、6 样本、不泄题号、1440/390 无溢出、pageErrors/consoleErrors 0）、合宪自检 PASS；不打包不部署不动安装版与用户数据' },
    { event: 'mainline-write-token-release', by: '主线(A 总控与施工)', ts,
      summary: '释放 ML-20261227-31；留痕 收件箱/20261227-主线-WP4内容工厂首单/ 与 盘点/改革回执/T-071-WP4内容工厂首单/；停点=T-044..T-071已落地，ML-20261226-04..25、ML-20261227-26..31已释放，check-all 28/28 PASS；等用户审阅 T-065/T-066/T-068/T-069/T-070/T-071 成果与验收清单，OK 后再更新守中致通；主线下一棒候选：内容工厂答案源补齐（教材 800 道待答案源）／新增 44 篇注译/句式/朗读分批／U-94' }
  ];
  if (!flow.endsWith('\n')) flow += '\n';
  flow += rows.map((x) => JSON.stringify(x)).join('\n') + '\n';
  fs.writeFileSync(flowPath, flow, 'utf8');
}
console.log('DOCS_SYNCED_T071');