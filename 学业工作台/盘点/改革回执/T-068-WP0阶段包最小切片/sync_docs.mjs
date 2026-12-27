import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const summary = '新建 `应用/data/stage-pack.js`（考试日 2027-01-25 估算、数学 4.4 对数函数范围、过关线「20 道基础题 ≥16（正确率 ≥80%）；会/不会/要回炉；自评不计」）与 `应用/src/stage-pack.js`（纯函数：证据统计、过关判定、容量 1—2 件调度、R1—R5 reasonCode；同输入同输出）；`today-start.js` 英雄区首屏新增「阶段包 · WP-0」slide（1—2 件＋reasonCode＋当前判定）；`final-exam.js` 倒计时改读阶段包；容量 chips 与精力 chips 即时重排（25 分 2 件／15 分 1 件／5 分或低精力只做 R5 最小闭环，顺延不记失败）；`check-learning.mjs` 增阶段包夹具断言（56/0）';

function patch(rel, fn) {
  const p = path.join(root, rel);
  let s = fs.readFileSync(p, 'utf8');
  const bom = s.charCodeAt(0) === 0xFEFF;
  if (bom) s = s.slice(1);
  const out = fn(s);
  if (out == null) throw new Error('patch failed: ' + rel);
  fs.writeFileSync(p, (bom ? '\uFEFF' : '') + out, 'utf8');
}

patch('本地AGENTS/现在.md', (s) => {
  if (s.includes('T-068')) return null;
  s = s.replace(/## 刚做完（只留最近三条，历史见 `学业工作台\/更新日志.md`）\n\n/, (m) => m +
    '- **2026-12-27 · 阶段包最小切片 WP-0（T-068）**：' + summary.slice(0, 190) + '……\n');
  s = s.replace(/(T-044～T-067 已落地，最新 T-067 完成\*\*技能分包与目录收口（dev-quality-kit 入核心工程包，check-all 28\/28 PASS）\*\*)/,
    'T-044～T-068 已落地，最新 T-068 完成**阶段包最小切片 WP-0（data/stage-pack.js＋纯函数调度/过关判定＋today 英雄区 1—2 件＋reasonCode，容量 chips 生效）**；前承 T-067 技能分包收口（dev-quality-kit 入核心工程包，check-all 28/28 PASS）');
  s = s.replace(/\| 主线改革接力 \| 进行中 \| T-044～T-067 已落地；等待用户对 T-065\/T-066 架构成果与改革成果验收清单确认；主线下批候选：架构层继续加码（按用户反馈）／新增 44 篇注译句式朗读分批／U-94；实验室单点交专项线；验收线复核 T-051～T-067；T-067 已把 `dev-quality-kit` 登记进 `skill-packs.json`，`check-all` 28\/28 PASS，原 1 项 FAIL 已清 \|/,
    '| 主线改革接力 | 进行中 | T-044～T-068 已落地；T-068 阶段包最小切片 WP-0 已交（data/stage-pack.js、纯函数调度/判定、today 英雄区 1—2 件＋reasonCode、容量 chips 生效）；等待用户对 T-065/T-066 架构成果与 T-068 阶段包验收清单确认；主线下批候选：阶段作战台/定位引擎（按用户反馈）／新增 44 篇注译句式朗读分批／U-94；实验室单点交专项线；验收线复核 T-051～T-068 |');
  return s;
});

patch('本地AGENTS/工程现状.md', (s) => {
  if (s.includes('T-068')) return null;
  return s.replace('T-044～T-067 已落地（T-064 前', 'T-044～T-068 已落地（T-068 阶段包最小切片 WP-0：data/stage-pack.js＋纯函数调度/过关判定、today 英雄区 1—2 件＋reasonCode、容量 chips 生效、today 首屏读阶段包；T-064 前');
});

patch('学业工作台/盘点/改革接力台/接力台.md', (s) => {
  if (s.includes('T-068 / ML-20261227-28')) return null;
  const mark = '> **唯一期末事实源**';
  const line = '> **2026-12-27 09:45 主线更新**：阶段包最小切片 WP-0（T-068 / ML-20261227-28）——' + summary + '；`check-all` 28/28 PASS、`build-all -VerifyIdempotent` 幂等 PASS、Electron 实测英雄区阶段切片/容量重排/自评不计/客观证据过关与回炉/考试日单源读取 PASS；不打包不部署不动安装版与用户数据。\n';
  if (s.includes(mark)) return s.replace(mark, line + mark);
  return s + '\n' + line;
});

patch('学业工作台/盘点/改革接力台/状态-主线.md', (s) => {
  if (s.includes('## 2026-12-27 09:45 · 阶段包最小切片 WP-0（T-068')) return null;
  return s + `\n\n---\n\n## 2026-12-27 09:45 · 阶段包最小切片 WP-0（T-068，ML-20261227-28）\n\n- **背景**：用户要求主线在架构层有可感知改动；按《守中致通·学习系统总体设计与改革方案 v2》§4 与《产品评审与改革建议-20261226》§18.4 WP-0，只开一个包：阶段包最小切片（数学 4.4 对数函数麻雀）。\n- **落盘**：${summary}。\n- **验收（能用五步缩短版）**：打开总览 → 英雄区首屏「阶段包 · WP-0」显示「数学 4.4 对数函数 · 今天 1—2 件」＋reasonCode＋当前判定（默认 不会/EVIDENCE_MISSING）→ 点「开始：读课本 + 例题」进入学习会话（active block secId=SX-4-4）→ 在隔离档案写入客观答题证据后回到总览，判定从 不会 → 会（R1_DUE_REVIEW）或 要回炉（R2_RELEARN），容量 15 分自动只排 1 件、5 分或低精力只做 R5 最小闭环。\n- **验证**：check-learning 56/0（含阶段包 11 项夹具）；check-architecture 29/0；check-modules PASS；check-generated 16/0；check-policy PASS（60/60）；check-all 28/28 PASS；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 2ef4138dd392）；Electron 探针 12/12 PASS（pageErrors/consoleErrors 0）；合宪自检 SC-01～SC-05 PASS。\n- **边界**：只碰阶段包新文件、today 英雄区读取、final-exam 倒计时读取、构建配置与 check-learning 断言；不改其他模块/视图、题库全量、内核、契约大版本、双基底、打包/部署、安装版、用户数据。\n- **留痕**：\`盘点/改革回执/T-068-WP0阶段包最小切片/\`（backup、verify_stage.cjs、verify-stage.log、electron-stage-today.png、check-*.log、build-all.log）；\`收件箱/20261227-主线-WP0阶段包最小切片/\`（交付回执、manifest）。\n\n停点：T-044～T-068 已落地；ML-20261226-04～25、ML-20261227-26～28 已释放；\`check-all\` 28/28 PASS；T-068 阶段包最小切片已交，等待用户审阅验收清单确认，OK 后再更新守中致通；主线下一棒候选：WP-2 阶段作战台英雄位 / WP-3 调度引擎（基于同一阶段包）/ 新增 44 篇注译句式朗读分批；验收线待复核 T-051～T-068。\n`;
});

patch('学业工作台/盘点/改革执行台账-20261224.md', (s) => {
  if (s.includes('## 26. 2026-12-27 · 阶段包最小切片 WP-0')) return null;
  return s + `\n\n## 26. 2026-12-27 · 阶段包最小切片 WP-0（T-068 / ML-20261227-28）\n\n- **落盘**：${summary}。\n- **验收**：Electron 真渲染 12/12 PASS（默认 25 分 2 件 R3；15 分 1 件；5 分/低精力 R5 最小闭环；自评 1 条不计、仍 不会；20 题 16 对判定 会/R1；再错 1 题判定 要回炉/R2；改阶段包考试日 2027-01-28 后阶段切片、倒计时与期末作战台同步；点第一件进入 lesson 且 active secId=SX-4-4；pageErrors/consoleErrors=0）。\n- **验证**：check-learning 56/0、check-architecture 29/0、check-modules PASS、check-generated 16/0、check-policy PASS（60/60）、check-all 28/28 PASS、build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 2ef4138dd392）、合宪自检 SC-01～SC-05 PASS。\n- **留痕**：\`盘点/改革回执/T-068-WP0阶段包最小切片/\`、\`收件箱/20261227-主线-WP0阶段包最小切片/\`；同步接力台、状态-主线、总控台、锁表、流水、现在、更新日志、决策台账、验收清单、工程现状、重启包、接手卡、上下文入口。\n- **下一步**：等待用户审阅 T-065/T-066/T-068 成果与验收清单；OK 后更新 \`D:\\Apps\\守中致通\`（数据目录不动）；下一棒候选 WP-2 阶段作战台英雄位 / WP-3 调度引擎（或按用户反馈）。\n`;
});

patch('学业工作台/更新日志.md', (s) => {
  if (s.includes('## 2026-12-27 · 阶段包最小切片 WP-0（T-068')) return null;
  const mark = '## 2026-12-27 · 技能分包与目录收口（T-067';
  const entry = `## 2026-12-27 · 阶段包最小切片 WP-0（T-068，6.0.1-M5D178 同版本）\n\n### 做了什么\n\n- **阶段包单一源最小切片**：${summary}。\n- **今日英雄区**：总览首屏第一张 slide 显示「阶段包 · WP-0 / 数学 4.4 对数函数 · 今天 1—2 件」，逐件显示 reasonCode（R1_DUE_REVIEW／R2_RELEARN／R3_NEXT_STEP／R5_MIN_LOOP）、时长与范围、过关线；点第一件直接启动该节学习会话。\n- **过关判定**：只认客观答题证据（会／不会／要回炉），自评铁律不计；判定变化实时反映在英雄区与件数安排上，顺延只进 deferred 不记失败。\n- **验证**：check-learning 56/0；check-architecture 29/0；check-modules PASS；check-generated 16/0；check-policy PASS（60/60）；check-all 28/28 PASS；build-all -VerifyIdempotent 幂等 PASS（344 产物 2ef4138dd392）；Electron 探针 12/12 PASS（pageErrors/consoleErrors 0）；合宪自检 SC-01～SC-05 PASS。\n- **边界**：未改其他模块/视图、题库全量、内核、契约大版本、基底/音频、安装版、用户数据；不打包不部署；未 \`git add -A\`。\n\n---\n\n`;
  if (s.includes(mark)) return s.replace(mark, entry + mark);
  return s;
});

patch('学业工作台/盘点/改革成果验收清单-20261226.md', (s) => {
  if (s.includes('T-068')) return null;
  s = s.replace('> 用途：用户逐项试用 T-044～T-067 已落地的改革成果', '> 用途：用户逐项试用 T-044～T-068 已落地的改革成果');
  s = s.replace('（2026-12-26 T-065 同步架构层升级与必背全文 60/60；2026-12-27 T-066 同步巧传成范 18 面板拆分、T-067 同步技能分包与目录收口）', '（2026-12-26 T-065 同步架构层升级与必背全文 60/60；2026-12-27 T-066 同步巧传成范 18 面板拆分、T-067 同步技能分包与目录收口、T-068 同步阶段包最小切片 WP-0）');
  const marker = '### 2. 学情 · 周报（`#progress`）';
  const item1b = `### 1.1 总览 · 今日英雄区阶段包切片（T-068 / WP-0）\n\n- **入口**：打开工作台默认进入「总览 · 今天」，看首屏英雄区第一张 slide（「阶段包 · WP-0」）。\n- **应看到**：标题「数学 4.4 对数函数 · 今天 1—2 件」；范围「人教 A 版必修一 4.4 对数函数（概念、图象与性质）」；过关线「20 道基础题 ≥16（正确率 ≥80%）；判定只有 会 / 不会 / 要回炉；自评不计」；默认 25 分显示 2 件并逐件带 reasonCode（R3_NEXT_STEP），当前判定「不会（自评不计）」；点「可用 15 分」变 1 件、点「5 分」或「低精力」只做 R5_MIN_LOOP 最小闭环（顺延不记失败）；点「开始：读课本 + 例题」进入该节学习会话。\n- **巡检结果**：Electron 隔离档案实测 12/12 PASS（默认 25 分 2 件 R3；15 分 1 件；5 分/低精力 R5；自评 1 条不计仍 不会；写入 20 条客观答题 16 对→判定 会并排 R1_DUE_REVIEW；再错 1 题→判定 要回炉并排 R2_RELEARN；改阶段包考试日 2027-01-28 后阶段切片、倒计时与期末作战台同步；点第一件进入 lesson 且 active secId=SX-4-4；pageErrors/consoleErrors=0）；「check-learning」56/0；「check-all」28/28 PASS。\n- **请你看**：首屏是否一眼看到「今天这一节的 1—2 件＋理由码＋当前判定」；点进去后能否直接做；改天回来（写入客观答题证据后）判定与建议是否变化。\n\n`;
  if (s.includes(marker)) s = s.replace(marker, item1b + marker);
  s = s.replace('8. **T-067 技能分包收口**：', '8. **T-067 技能分包收口**：');
  s = s.replace(/(## 五、已知缺口与本轮未做（诚实交代）)/, '$1\n\n- **T-068 阶段包最小切片（WP-0）**：阶段包当前只含考试日估算、数学 4.4 这一节范围、过关线与容量调度规则；其他科/其他节、阶段作战台英雄位与完整调度引擎仍按 WP-1～WP-3 后续包推进；不影响既有 six-subject 期末作战台与题库。');
  s = s.replace('- **验收线状态**：验收线第 19 批复核 T-062～T-065 通过；T-066/T-067 在途待复核（T-065 为架构层＋必背 60/60，T-066 为巧传成范拆分，T-067 为技能分包收口）。', '- **验收线状态**：验收线第 19 批复核 T-062～T-065 通过；T-066/T-067/T-068 在途待复核（T-065 为架构层＋必背 60/60，T-066 为巧传成范拆分，T-067 为技能分包收口，T-068 为阶段包最小切片 WP-0）。');
  s = s.replace('| 已用编号 | T-062 / ML-20261226-22；2026-12-26 T-064（ML-20261226-24）与 T-065（ML-20261226-25）、2026-12-27 T-066（ML-20261227-26）与 T-067（ML-20261227-27）同步更新 |', '| 已用编号 | T-062 / ML-20261226-22；2026-12-26 T-064（ML-20261226-24）与 T-065（ML-20261226-25）、2026-12-27 T-066（ML-20261227-26）、T-067（ML-20261227-27）与 T-068（ML-20261227-28）同步更新 |');
  s = s.replace('| 已定粒度 | 全工作台核心学习流程巡检与改革成果验收清单＋T-065 架构层升级与必背全文 60/60＋T-066 巧传成范 18 面板拆分＋T-067 技能分包与目录收口同步：逐项试用入口/预期/证据/待确认项 |', '| 已定粒度 | 全工作台核心学习流程巡检与改革成果验收清单＋T-065 架构层升级与必背全文 60/60＋T-066 巧传成范 18 面板拆分＋T-067 技能分包与目录收口＋T-068 阶段包最小切片 WP-0 同步：逐项试用入口/预期/证据/待确认项 |');
  s = s.replace('| 已用词表 | 改革成果验收清单、验收入口、60 篇必背考查清单、60/60、模块契约 v2、单一源、实时架构总览、16 节点、28 闸门、巧传成范 18 面板拆分（panels/panel-*.js）、技能分包（dev-quality-kit 入 core-engineering）、能力总目录 413 条、双核心基底、隔离临时档案、待用户确认 |', '| 已用词表 | 改革成果验收清单、验收入口、60 篇必背考查清单、60/60、模块契约 v2、单一源、实时架构总览、16 节点、28 闸门、巧传成范 18 面板拆分（panels/panel-*.js）、技能分包（dev-quality-kit 入 core-engineering）、能力总目录 413 条、阶段包最小切片、WP-0、reasonCode、自评不计、双核心基底、隔离临时档案、待用户确认 |');
  s = s.replace('| 已定边界 | 在内＝Electron 巡检证据、验收清单、T-062/T-064/T-065/T-066/T-067 回执与 manifest、主线留痕；在外＝专项线/验收线文件、安装版、用户数据、打包部署 |', '| 已定边界 | 在内＝Electron 巡检证据、验收清单、T-062/T-064/T-065/T-066/T-067/T-068 回执与 manifest、主线留痕；在外＝专项线/验收线文件、安装版、用户数据、打包部署 |');
  s = s.replace('| 对齐声明 | 对齐用户「主线聚焦整个守中智通改革、实验室主要由专项线负责」「语文必背按全高中 60 篇，允许课标/权威古籍补录」「主线要在架构层有改动」「成果 OK 后再更新守中致通」；不替用户拍板；不打包不部署不 `git add -A` |', '| 对齐声明 | 对齐用户「主线聚焦整个守中智通改革、实验室主要由专项线负责」「语文必背按全高中 60 篇，允许课标/权威古籍补录」「主线要在架构层有改动」「过期文件/路径指向/口径依赖清理」「成果 OK 后再更新守中致通」；T-068 以阶段包单一源、纯函数判定/调度与 hero 英雄区实读落地架构层小切口；不替用户拍板；不打包不部署不 `git add -A` |');
  return s;
});

patch('本地AGENTS/决策台账.md', (s) => {
  if (s.includes('## 2026-12-27 · 阶段包最小切片 WP-0（T-068）')) return null;
  return s + `\n\n## 2026-12-27 · 阶段包最小切片 WP-0（T-068）\n\n- 决策：按《守中致通·学习系统总体设计与改革方案 v2》§4 与《产品评审与改革建议-20261226》§18.4 的 WP-0，只开一个包做阶段包最小切片（数学 4.4 对数函数麻雀），不碰其他模块/视图、题库全量、内核、契约大版本、双基底、打包部署、安装版与用户数据。\n- 做法：新建 \`应用/data/stage-pack.js\`（考试日估算、这一节范围、过关线）与 \`应用/src/stage-pack.js\`（纯函数证据统计、会/不会/要回炉判定、自评不计、容量 1—2 件与 R1—R5 reasonCode）；\`today-start.js\` 英雄区首屏新增阶段切片 slide；\`final-exam.js\` 倒计时改读阶段包；容量/精力 chips 即时重排；\`check-learning.mjs\` 增阶段包夹具。\n- 状态：T-068 落地；check-learning 56/0、check-architecture 29/0、check-modules PASS、check-generated 16/0、check-policy PASS（60/60）、check-all 28/28 PASS、build-all 幂等 PASS（344 产物 2ef4138dd392）、Electron 探针 12/12 PASS、合宪自检 PASS；ML-20261227-28 已释放。\n`;
});

console.log('DOCS_SYNCED');