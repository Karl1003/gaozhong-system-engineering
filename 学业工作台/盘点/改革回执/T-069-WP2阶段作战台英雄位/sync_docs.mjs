import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const ts = '2026-12-27T10:26:00+08:00';
const stamp = '2026-12-27 10:26';

const summary = '阶段作战台入「学情 · 周报」英雄位（WP-2）：`data/stage-pack.js` 升 `2026-12-27.2` 补三支基线（四科逐节 82／语文题型 22／英语题型 8，总 112·已学 47，asOf 2026-12-25）；新建 `src/stage-console.js`（`WB.StageConsole`，schema `workbench/stage-console/v1`），从阶段包＋`WB_FINAL_EXAM`＋学习账本合成模型，学情·周报默认页签顶部提供五视角英雄区（六科总览／四科逐节／语文题型／英语题型／今日执行）＋四本小账本（今日容量／今日执行／到期复习／错题回炉）＋三支分支条与本周收口/证据条数；`progress.js` 首屏接入且不新增一级导航（rail-main 仍 5 个）；`learning-store.js` prefs 增 `stageView`（默认 overview，非法值回退）；`actions.js` 增 `stage-view` 切换；`module-progress.css` 响应式；`index.html` 加载脚本；`check-learning.mjs` 增 WP-2 夹具（57/0）；`verify-learning-loop` 9/9、Electron 探针 13/13 PASS';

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
  if (!s.includes(from)) throw new Error('missing: ' + from.slice(0, 80));
  return s.replace(from, to);
}

patch('本地AGENTS/现在.md', (s) => {
  if (s.includes('阶段作战台英雄位 WP-2（T-069）')) return null;
  s = s.replace(/(## 刚做完[^\n]*\n\n)([\s\S]*?)(\n## 现在只做这一件)/, (m, head, body, tail) => {
    const bodyLines = body.split('\n').filter((x) => x.startsWith('- **2026-12-27 · 阶段作战台英雄位 WP-2（T-069）')).join('\n');
    const existing = body.split('\n').filter((x) => x.trim() && !x.includes('阶段作战台英雄位 WP-2（T-069）'));
    const bullet = '- **2026-12-27 · 阶段作战台英雄位 WP-2（T-069）**：阶段包补三支基线（四科逐节 82／语文题型 22／英语题型 8，总 112·已学 47 基线）；新建 `src/stage-console.js`（`WB.StageConsole`），学情·周报默认页签顶部新增阶段作战台英雄区（五视角：六科总览／四科逐节／语文题型／英语题型／今日执行＋四本小账本＋分支条＋本周收口/证据条数）；`progress.js` 接入不改一级导航；`learning-store.js` prefs 增 `stageView` 并校验回退；`actions.js` 增 `stage-view`；`module-progress.css` 响应式；`check-learning` 57/0、`check-all` 28/28 PASS、`build-all -VerifyIdempotent` 344 产物 68bde328a0e9、Electron 13/13 PASS、`verify-learning-loop` 9/9 PASS；不打包不部署不动安装版与用户数据。';
    return head + [bullet, ...existing.slice(0, 2)].join('\n') + tail;
  });
  s = s.replaceAll('T-044～T-068', 'T-044～T-069');
  s = must(s, '最新 T-068 完成**阶段包最小切片 WP-0（data/stage-pack.js＋纯函数调度/过关判定＋today 英雄区 1—2 件＋reasonCode，容量 chips 生效）**；前承 T-067 技能分包收口（dev-quality-kit 入核心工程包，check-all 28/28 PASS）；前承 T-066 巧传成范子站 18 面板拆分（U-99 收口，index 225.5KB→28.9KB，架构闸门 29 项）与 T-065 架构层升级（模块契约 v2／视图与槽位单一源／实时架构总览）＋语文必背 60/60。',
    '最新 T-069 完成**阶段作战台入「学情·周报」英雄位 WP-2（阶段包补 82/22/8 三支基线、src/stage-console.js 五视角英雄区＋四本小账本、stageView 偏好、无新增一级导航）**；前承 T-068 阶段包最小切片 WP-0、T-067 技能分包收口、T-066 巧传成范 18 面板拆分与 T-065 架构层升级（模块契约 v2）＋必背 60/60。');
  s = must(s, '下一步：用户审阅 T-065/T-066 架构层改动与验收清单；主线下一棒按用户架构反馈继续加码，候选为架构层下一切口、新增 44 篇注译/句式/朗读分批、U-94 等（开工先登记写令牌）。',
    '下一步：用户审阅 T-065/T-066/T-068/T-069 与验收清单；主线下一棒候选为 WP-3 调度/定位引擎（沿用同一阶段包）、新增 44 篇注译/句式/朗读分批、U-94 等（开工先登记写令牌）。');
  s = s.replace(/\| 主线改革接力 \| 进行中 \|[^\n]*\|/, '| 主线改革接力 | 进行中 | T-044～T-069 已落地；T-069 阶段作战台英雄位 WP-2 已交（三支基线 82/22/8、五视角英雄区、四本小账本、stageView 偏好）；check-all 28/28 PASS；等待用户对 T-065/T-066/T-068/T-069 与验收清单确认；下一棒候选：WP-3 调度/定位引擎／新增 44 篇注译/句式/朗读分批／U-94；实验室单点交专项线；验收线复核 T-051～T-069 |');
  return s;
});

patch('本地AGENTS/工程现状.md', (s) => {
  if (s.includes('T-044～T-069')) return null;
  s = must(s, 'T-044～T-068 已落地（T-068 阶段包最小切片 WP-0：data/stage-pack.js＋纯函数调度/过关判定、today 英雄区 1—2 件＋reasonCode、容量 chips 生效、today 首屏读阶段包；',
    'T-044～T-069 已落地（T-069 阶段作战台入「学情·周报」英雄位 WP-2：阶段包补 82/22/8 三支基线（总 112·已学 47），新建 src/stage-console.js 五视角英雄区（六科总览/四科逐节/语文题型/英语题型/今日执行）＋四本小账本，progress.js 首屏接入、prefs 增 stageView、check-learning 57/0、Electron 13/13、check-all 28/28；前承 T-068 阶段包最小切片 WP-0：data/stage-pack.js＋纯函数调度/过关判定、today 英雄区 1—2 件＋reasonCode、容量 chips 生效、today 首屏读阶段包；');
  s = s.replace('当前停点：T-044～T-068 已落地，等待用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片与验收清单，OK 后再更新守中致通',
    '当前停点：T-044～T-069 已落地，等待用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片、T-069 阶段作战台英雄位与验收清单，OK 后再更新守中致通');
  return s;
});

patch('本地AGENTS/重启包.md', (s) => {
  if (s.includes('T-069 基线')) return null;
  s = s.replaceAll('T-044～T-068', 'T-044～T-069');
  s = s.replace(/T-068 基线：.*?；T-067 契约基线：/, 'T-069 基线：check-learning 57/0（含 WP-2 五视角与 prefs 夹具）、verify-learning-loop 9/9 PASS、Electron 探针 13/13 PASS（pageErrors/consoleErrors 0）、check-all 28/28 PASS、build-all -VerifyIdempotent 344 产物 68bde328a0e9；前承 T-068 阶段包最小切片 12/12 与 T-067 契约基线：');
  s = must(s, '| 下一步 | 用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片与 `学业工作台/盘点/改革成果验收清单-20261226.md`（OK 后更新守中致通）；T-068 已收尾（阶段包单一源＋纯函数判定/调度＋today 英雄区 1—2 件＋reasonCode，容量 chips 生效，check-all 28/28 PASS）；主线下一棒候选：WP-2 阶段作战台英雄位／WP-3 调度引擎（同一阶段包）／新增 44 篇注译/句式/朗读分批；专项线/验收线各自补 manifest 与复核 |',
    '| 下一步 | 用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片、T-069 阶段作战台英雄位与 `学业工作台/盘点/改革成果验收清单-20261226.md`（OK 后更新守中致通）；T-069 已收尾（学情·周报英雄位五视角＋四本小账本＋stageView 偏好，check-all 28/28 PASS）；主线下一棒候选：WP-3 调度/定位引擎（同一阶段包）／新增 44 篇注译/句式/朗读分批／U-94；专项线/验收线各自补 manifest 与复核 |');
  s = must(s, '2. **主线下一棒（按用户架构反馈选）**：候选为 WP-2 阶段作战台英雄位／WP-3 调度引擎（沿用同一阶段包）／新增 44 篇注译/句式/朗读分批；',
    '2. **主线下一棒（按用户架构反馈选）**：候选为 WP-3 调度/定位引擎（沿用同一阶段包）／新增 44 篇注译/句式/朗读分批／U-94；');
  return s;
});

patch('本地AGENTS/接手卡.json', (s) => {
  const j = JSON.parse(s);
  if (j.meta && !String(j.n[1].s).includes('T-069')) {
    j.meta.pushedBaseline = '5beb3020';
    j.meta.updated = '2026-12-27';
    j.desc = j.desc.replace('T-044～T-068 已落地', 'T-044～T-069 已落地');
    j.desc = j.desc.replace('主线下一棒按用户架构反馈继续加码，候选为架构层下一切口、新增 44 篇注译/句式/朗读分批、U-94。', 'T-068 阶段包最小切片 WP-0 落地；T-069 阶段作战台入「学情·周报」英雄位 WP-2 落地（阶段包补 82/22/8 三支基线、src/stage-console.js 五视角英雄区＋四本小账本、stageView 偏好、不新增一级导航、check-learning 57/0、Electron 13/13、check-all 28/28）。主线下一棒候选：WP-3 调度/定位引擎（同阶段包）／新增 44 篇注译/句式/朗读分批／U-94。');
    j.n[1].s = j.n[1].s.replace('T-044～T-068 已落地（T-068 阶段包最小切片 WP-0（data/stage-pack.js、纯函数调度/判定、today 英雄区 1—2 件＋reasonCode、容量 chips 生效）、', 'T-044～T-069 已落地（T-069 阶段作战台入「学情·周报」英雄位 WP-2（data/stage-pack.js 补 82/22/8 三支基线总 112·已学 47、src/stage-console.js 五视角英雄区＋四本小账本、stageView 偏好、check-learning 57/0、Electron 13/13、check-all 28/28）；前承 T-068 阶段包最小切片 WP-0（data/stage-pack.js、纯函数调度/判定、today 英雄区 1—2 件＋reasonCode、容量 chips 生效）、');
    j.n[3].s = j.n[3].s.replace('当前 28/28 PASS，dev-quality-kit 已入 core-engineering；check-learning 56/0 含 T-068 阶段包 11 项夹具；build-all 幂等 344 产物 2ef4138dd392', '当前 28/28 PASS，dev-quality-kit 已入 core-engineering；check-learning 57/0 含 T-069 WP-2 五视角与 prefs 夹具；verify-learning-loop 9/9 与 Electron 探针 13/13 PASS；build-all 幂等 344 产物 68bde328a0e9');
    j.n[9].s = j.n[9].s.replace('T-044～T-068 已落地（T-067 技能分包与目录收口：dev-quality-kit 入 core-engineering、能力总目录 413 条、check-all 28/28 PASS），改革成果验收清单已同步 T-066/T-067 待用户确认；下一棒候选：按用户架构反馈继续加码／新增 44 篇注译句式朗读分批／U-94／架构层下一切口（U-99 已关）。', 'T-044～T-069 已落地（T-069 阶段作战台英雄位 WP-2：三支基线 82/22/8、五视角英雄区、四本小账本、stageView，check-learning 57/0、Electron 13/13、check-all 28/28；T-067 技能分包与目录收口：dev-quality-kit 入 core-engineering、能力总目录 413 条），改革成果验收清单已同步 T-066/T-067/T-068/T-069 待用户确认；下一棒候选：WP-3 调度/定位引擎（同阶段包）／新增 44 篇注译句式朗读分批／U-94。');
  }
  return JSON.stringify(j, null, 2) + '\n';
});

patch('本地AGENTS/上下文入口.md', (s) => {
  if (s.includes('T-069')) return null;
  s = s.replaceAll('T-044～T-068', 'T-044～T-069');
  s = must(s, 'T-068 阶段包最小切片 WP-0（data/stage-pack.js＋纯函数判定/调度＋today 英雄区 1—2 件＋reasonCode，容量 chips 生效）与 T-067 技能分包与目录收口',
    'T-068 阶段包最小切片 WP-0（data/stage-pack.js＋纯函数判定/调度＋today 英雄区 1—2 件＋reasonCode，容量 chips 生效）、T-069 阶段作战台入「学情·周报」英雄位 WP-2（阶段包补 82/22/8 三支基线、src/stage-console.js 五视角英雄区＋四本小账本、stageView 偏好、check-learning 57/0、Electron 13/13、check-all 28/28）与 T-067 技能分包与目录收口');
  s = must(s, '主线下一棒按用户对 T-065/T-066 架构成果的反馈继续加码，候选：新增 44 篇注译/句式/朗读分批／U-94／架构层下一切口（U-99 已关）。',
    '主线下一棒候选：WP-3 调度/定位引擎（同阶段包）／新增 44 篇注译/句式/朗读分批／U-94；等待用户确认 T-065/T-066/T-068/T-069 与验收清单 OK 后更新守中致通。');
  s = s.replace('用户按 T-066 同步后的验收清单确认 OK 后', '用户按 T-069 同步后的验收清单确认 OK 后');
  return s;
});

patch('本地AGENTS/决策台账.md', (s) => {
  if (s.includes('## 2026-12-27 · 阶段作战台入「学情·周报」英雄位（T-069）')) return null;
  return s + `\n\n## 2026-12-27 · 阶段作战台入「学情·周报」英雄位（T-069）\n\n- 决策：按《守中致通·学习系统总体设计与改革方案 v2》§7 WP-2 与用户「主线必须拿主架构／整体架构／细节架构可感知改动」「阶段作战台放学情·周报顶部英雄位、不新增一级导航」口径，把阶段包从今日首屏再扩为学情页页级英雄区：阶段包为单一事实源，模型由阶段包＋WB_FINAL_EXAM＋学习账本合成，视图只读模型。\n- 做法：\`data/stage-pack.js\` 升 \`2026-12-27.2\` 增 \`branches\` 三支基线（四科逐节 82／语文题型 22／英语题型 8，总 112·已学 47）；新建 \`src/stage-console.js\`（\`WB.StageConsole\`，schema \`workbench/stage-console/v1\`）提供五视角（六科总览／四科逐节／语文题型／英语题型／今日执行）与四本小账本；\`progress.js\` 在页签下、原状态条上接入；\`learning-store.js\` 增 \`stageView\` 默认 overview 并校验非法值；\`actions.js\` 增 \`stage-view\` 切换；\`module-progress.css\` 响应式；\`index.html\` 挂脚本；\`check-learning\` 增 WP-2 夹具（57/0）。\n- 状态：T-069 落地；check-all 28/28 PASS；build-all 幂等 344 产物 68bde328a0e9；Electron 探针 13/13（1440/390 无横向溢出、五视角、容量重排、持久化、点击进 SX-4-4、0 错误）；verify-learning-loop 9/9；合宪自检 PASS；ML-20261227-29 已释放。\n`;
});

patch('学业工作台/盘点/改革接力台/接力台.md', (s) => {
  if (s.includes('T-069 / ML-20261227-29')) return null;
  const mark = '> **唯一期末事实源**';
  const line = `> **${stamp} 主线更新**：阶段作战台入「学情 · 周报」英雄位（T-069 / ML-20261227-29）——${summary}；固定 1440 与 390 宽度 Electron 实测五视角、四账本、分支与容量切换、持久化、点击区块进 \`SX-4-4\` 与无横向溢出全 PASS、pageErrors/consoleErrors 0；\`verify-learning-loop\` 9/9 PASS；\`check-all\` 28/28 PASS、\`build-all -VerifyIdempotent\` 16 节点幂等 PASS（344 产物 68bde328a0e9）；不打包不部署不动安装版与用户数据。\n`;
  if (s.includes(mark)) return s.replace(mark, line + mark);
  return s + '\n' + line;
});

patch('学业工作台/盘点/改革接力台/状态-主线.md', (s) => {
  if (s.includes('## 2026-12-27 10:26 · 阶段作战台入「学情·周报」英雄位（T-069')) return null;
  return s + `\n\n---\n\n## 2026-12-27 10:26 · 阶段作战台入「学情·周报」英雄位（T-069，ML-20261227-29）\n\n- **背景**：用户要求主线在架构层有可感知改动、不能只交专项内容；按《守中致通·学习系统总体设计与改革方案 v2》§7 WP-2，阶段包从总览首屏扩到学情·周报顶部英雄位，且不新增一级导航。\n- **落盘**：${summary}。\n- **验收（能用五步）**：打开学情·周报 → 顶部直接看到「一体 · 学情 · 阶段作战台」、离估算考试还有 29 天、总进度基线 47/112（42%，2026-12-25 口径）、三支 82/22/8 与「本周收口 0 块 · 证据 0 条（本机另计，不并入基线）」 → 默认「六科总览」六科定位，点「四科逐节／语文题型／英语题型／今日执行」切换视角（语文 16 篇必背、英语 198 词、今日执行按容量 25→2 件／5→1 件／15→1 件）→ 点「看全」跳到该科板块，点今日执行件按钮跳到该节学习会话 → 刷新后保留上次视角（prefs.stageView）→ 窄屏 390 单列无横向溢出 → 四本小账本（今日容量／今日执行／到期复习／错题回炉）与页面原状态、周报同口径。\n- **验证**：check-learning 57/0；check-all 28/28 PASS；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 68bde328a0e9）；verify-learning-loop 9/9 PASS；Electron 探针 13/13 PASS（boot/default1440/sections/yuwen/yingyu/today25/cap5/cap15/cap25Again/persisted/clickAction/mobile390/errors）；合宪自检 SC-01～SC-05 PASS。\n- **边界**：只碰阶段包数据、学情英雄区新模块与接入、prefs 校验、actions 切换、样式与测试夹具；不改双核心基底/配乐/音效、不改契约大版本、不改一级导航、不改题库全量、不打包部署、不动安装版 \`D:\\Apps\\守中致通\`、用户数据 \`D:\\Data\\ShouzhongZhitong\` 与手机版；未 \`git add -A\`。\n- **留痕**：\`盘点/改革回执/T-069-WP2阶段作战台英雄位/\`（backup、verify_console.cjs、verify-console.log、electron-stage-console-1440.png、electron-stage-console-390.png、check-*.log、build-all.log、verify-learning-loop.log）；\`收件箱/20261227-主线-WP2阶段作战台英雄位/\`（交付回执、manifest）。\n\n停点：T-044～T-069 已落地；ML-20261226-04～25、ML-20261227-26～29 已释放；\`check-all\` 28/28 PASS；T-069 阶段作战台英雄位已交，等待用户审阅验收清单确认，OK 后再更新守中致通；主线下一棒候选：WP-3 调度/定位引擎（同阶段包）／新增 44 篇注译/句式/朗读分批／U-94；验收线待复核 T-051～T-069。\n`;
});

patch('学业工作台/盘点/改革执行台账-20261224.md', (s) => {
  if (s.includes('## 27. 2026-12-27 · 阶段作战台入「学情·周报」英雄位')) return null;
  return s + `\n\n## 27. 2026-12-27 · 阶段作战台入「学情·周报」英雄位（T-069 / ML-20261227-29）\n\n- **落盘**：${summary}。\n- **验收**：Electron 真渲染 13/13 PASS（1440 默认 overview、倒计时 29 天、三支 82/22/8、5 tab、4 账本、六科总览 6 行无溢出；五视角切换与内容正确；容量 25/5/15/25 重排；刷新保留 stageView；点区块进 lesson 且 active secId=SX-4-4；390 宽单列无横向溢出；pageErrors/consoleErrors=0）。\n- **验证**：check-learning 57/0、check-all 28/28 PASS、build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 68bde328a0e9）、verify-learning-loop 9/9 PASS、合宪自检 SC-01～SC-05 PASS。\n- **留痕**：\`盘点/改革回执/T-069-WP2阶段作战台英雄位/\`、\`收件箱/20261227-主线-WP2阶段作战台英雄位/\`；同步接力台、状态-主线、总控台、锁表、流水、现在、更新日志、决策台账、验收清单、工程现状、重启包、接手卡、上下文入口。\n- **下一步**：等待用户审阅 T-065/T-066/T-068/T-069 与验收清单；OK 后按新版更新 \`D:\\Apps\\守中致通\`（数据目录不动）；下一棒候选 WP-3 调度/定位引擎（同阶段包）／新增 44 篇注译/句式/朗读分批／U-94。\n`;
});

patch('学业工作台/更新日志.md', (s) => {
  if (s.includes('## 2026-12-27 · 阶段作战台入「学情·周报」英雄位（T-069')) return null;
  const mark = '## 2026-12-27 · 阶段包最小切片 WP-0（T-068';
  const entry = `## 2026-12-27 · 阶段作战台入「学情·周报」英雄位（T-069，6.0.1-M5D178 同版本）\n\n### 做了什么\n\n- **学情·周报页级英雄区**：新建 \`应用/src/stage-console.js\`（\`WB.StageConsole\`，schema \`workbench/stage-console/v1\`），读阶段包＋\`WB_FINAL_EXAM\`＋学习账本合成模型，默认「状态」页签顶部显示「一体 · 学情 · 阶段作战台」英雄区；原页签、状态摘要、周报、导入导出保持原位。\n- **阶段包补三支基线**：\`应用/data/stage-pack.js\` 升 \`2026-12-27.2\`，新增 \`branches\`：四科逐节 82（数学 24／物理 27／化学 12／生物 19）、语文题型 22（7 类题型＋16 篇必背，不按节打勾）、英语题型 8（7 类题型＋198 词，应用文 18 组＋读后续写）；总 112、已学 47（asOf 2026-12-25），三支不混算；本机事件证据另计「本周收口 N 块 · 证据 N 条」，不并入基线。\n- **五视角＋四账本**：六科总览（六科当前定位，行尾「看全」跳科）/ 四科逐节（当前节与可执行任务）/ 语文题型（8 标签）/ 英语题型（8 标签）/ 今日执行（判定「不会」/EVIDENCE_MISSING、容量 25 分 2 件、5 分 1 件最小闭环、15 分 1 件）；右侧四本小账本：今日容量、今日执行、到期复习、错题回炉。\n- **接入与偏好**：\`progress.js\` 在 \`.pg-tabs\` 后、账本条前插入英雄区，不改一级导航（rail-main 仍 5 个）；\`learning-store.js\` 增 \`STAGE_VIEWS\` 与 \`prefs.stageView\`（默认 overview，非法值回退）；\`actions.js\` 增 \`stage-view\` 切换并持久化；\`module-progress.css\` 增响应式（720 以下三列分支变单列，390 下条目纵向按钮全宽）；\`index.html\` 在 \`stage-pack.js\`/\`today-start.js\` 后、\`modules/progress.js\` 前加载 \`stage-console.js\`；\`check-learning.mjs\` 增 WP-2 夹具（57/0）。\n- **验证**：check-learning 57/0；verify-learning-loop 9/9 PASS；check-all 28/28 PASS；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 68bde328a0e9）；Electron 探针 13/13 PASS（1440/390、五视角、容量、持久化、点击进 SX-4-4、无溢出、0 错误）；合宪自检 SC-01～SC-05 PASS。\n- **边界**：未改双核心基底/配乐/音效、模块契约大版本、题库全量、一级导航；不打包不部署不动安装版与用户数据；未 \`git add -A\`。\n\n---\n\n`;
  if (s.includes(mark)) return s.replace(mark, entry + mark);
  return s;
});

patch('学业工作台/盘点/改革成果验收清单-20261226.md', (s) => {
  if (s.includes('T-069 / WP-2')) return null;
  s = must(s, '> 用途：用户逐项试用 T-044～T-068 已落地的改革成果，确认是否 OK（2026-12-26 T-065 同步架构层升级与必背全文 60/60；2026-12-27 T-066 同步巧传成范 18 面板拆分、T-067 同步技能分包与目录收口、T-068 同步阶段包最小切片 WP-0）。',
    '> 用途：用户逐项试用 T-044～T-069 已落地的改革成果，确认是否 OK（2026-12-26 T-065 同步架构层升级与必背全文 60/60；2026-12-27 T-066 同步巧传成范 18 面板拆分、T-067 同步技能分包与目录收口、T-068 同步阶段包最小切片 WP-0、T-069 同步阶段作战台入「学情·周报」英雄位 WP-2）。');
  const item2 = `### 2.1 学情 · 周报顶部阶段作战台英雄位（T-069 / WP-2）\n\n- **入口**：左侧「学情 · 周报」默认「状态」页签，最先看到「一体 · 学情 · 阶段作战台」英雄区（在页签下、原状态摘要上方）。\n- **应看到**：\n  - 标题「离估算考试还有 29 天」，考试元信息「估算 2027-01-25 · 窗口 01-19—01-29（待学校通知）」；\n  - 总进度「基线 47 / 112（42%）· 2026-12-25 口径」＋「本周收口 N 块 · 证据 N 条（本机另计，不并入基线）」；\n  - 三张分支卡分开记：四科逐节 82（数学 24·物理 27·化学 12·生物 19）、语文题型 22（7 类题型＋16 篇必背，不按节打勾）、英语题型 8（7 类题型＋198 词，应用文 18 组＋读后续写）；\n  - 容量档 5／15／25／45／90 分与精力 低／中／高 chips；五个视角 tab：六科总览／四科逐节／语文题型／英语题型／今日执行；\n  - 右侧四本小账本：今日容量（默认 25 分·阶段包预算 5 档）、今日执行（2 件）、到期复习、错题回炉（隔离档案下后两项为「无」）。\n- **请你看**：在学情页顶部是否能一眼看出「我现在在哪、三支各剩多少、今天先做哪件」；切「四科逐节」看数学 4.4 当前节与「回炉 16/21」并点「读」是否进入该节学习会话；切「语文题型」「英语题型」看 8 个标签与口径；切「今日执行」换 25／5／15 分看件数与最小闭环变化；刷新后是否保留上次视角；窄屏是否单列不横向溢出。\n- **巡检结果**：Electron 隔离档案实测 13/13 PASS（1440 默认 overview、倒计时 29 天、三支 82/22/8、5 tab、4 账本、六科总览 6 行无溢出、五视角内容正确、容量 25/5/15/25 重排、刷新持久化 stageView、点击区块进 lesson 且 active secId=SX-4-4、390 宽单列无横向溢出、pageErrors/consoleErrors=0）；「check-learning」57/0；「verify-learning-loop」9/9 PASS；「check-all」28/28 PASS；截图 \`盘点/改革回执/T-069-WP2阶段作战台英雄位/electron-stage-console-{1440,390}.png\`。\n- **已知边界**：阶段作战台当前为 WP-2（三支基线＋五视角＋四账本＋stageView），统计与调度仍读单一阶段包与现有学习账本；WP-3 完整调度/定位引擎与内容工厂尚未开始。\n\n`;
  s = must(s, '### 3. 真实题库（`#practice`）', item2 + '### 3. 真实题库（`#practice`）');
  s = must(s, '- **T-068 阶段包最小切片（WP-0）**：阶段包当前只含考试日估算、数学 4.4 这一节范围、过关线与容量调度规则；其他科/其他节、阶段作战台英雄位与完整调度引擎仍按 WP-1～WP-3 后续包推进；不影响既有 six-subject 期末作战台与题库。',
    '- **T-068 阶段包最小切片（WP-0）**：阶段包当前只含考试日估算、数学 4.4 这一节范围、过关线与容量调度规则；其他科/其他节、完整调度引擎仍按 WP-3 后续包推进；不影响既有 six-subject 期末作战台与题库。\n- **T-069 阶段作战台英雄位（WP-2）**：学情·周报顶部已落五视角英雄区＋四本小账本＋三支基线（82/22/8，总 112·已学 47，基线口径 2026-12-25）；三支不混算，本机证据另计不并入基线；WP-3 完整调度/定位引擎与内容工厂未开始。');
  s = must(s, '- **验收线状态**：验收线第 19 批复核 T-062～T-065 通过；T-066/T-067/T-068 在途待复核（T-065 为架构层＋必背 60/60，T-066 为巧传成范拆分，T-067 为技能分包收口，T-068 为阶段包最小切片 WP-0）。',
    '- **验收线状态**：验收线第 19 批复核 T-062～T-065 通过；T-066/T-067/T-068/T-069 在途待复核（T-065 为架构层＋必背 60/60，T-066 为巧传成范拆分，T-067 为技能分包收口，T-068 为阶段包最小切片 WP-0，T-069 为阶段作战台英雄位 WP-2）。');
  s = must(s, '- **未做**：T-066 只做巧传成范面板静态拆分与架构闸门守卫（未改点击按需加载 DOM 的路由分页；重库仍靠 `lazy-tools.js` 按需加载）；T-067 只登记技能分包与同步能力总目录，不改产品代码；T-068 只做阶段包最小切片（数学 4.4 一节麻雀、考试日估算、纯函数判定/调度与今日英雄区接入），未扩到其他科/其他节、阶段作战台与完整调度引擎，不改题库全量、内核与契约大版本；T-065 只补 10 篇原文层并改架构，未补新增 44 篇注译/句式/朗读；不改考纲口径与基底/音频；不打包、不部署、不覆盖 `D:\\Apps\\守中致通`、不动用户数据、不改手机版、不 `git add -A`。',
    '- **未做**：T-066 只做巧传成范面板静态拆分与架构闸门守卫（未改点击按需加载 DOM 的路由分页；重库仍靠 `lazy-tools.js` 按需加载）；T-067 只登记技能分包与同步能力总目录，不改产品代码；T-068 只做阶段包最小切片（数学 4.4 一节麻雀、考试日估算、纯函数判定/调度与今日英雄区接入）；T-069 只做阶段作战台英雄位 WP-2（三支基线、五视角、四账本、stageView 偏好与响应式，不改一级导航），未做 WP-3 完整调度/定位引擎与内容工厂，未扩到其他科/其他节，不改题库全量、内核与契约大版本；T-065 只补 10 篇原文层并改架构，未补新增 44 篇注译/句式/朗读；不改考纲口径与基底/音频；不打包、不部署、不覆盖 `D:\\Apps\\守中致通`、不动用户数据、不改手机版、不 `git add -A`。');
  s = must(s, '| 已用编号 | T-062 / ML-20261226-22；2026-12-26 T-064（ML-20261226-24）与 T-065（ML-20261226-25）、2026-12-27 T-066（ML-20261227-26）、T-067（ML-20261227-27）与 T-068（ML-20261227-28）同步更新 |',
    '| 已用编号 | T-062 / ML-20261226-22；2026-12-26 T-064（ML-20261226-24）与 T-065（ML-20261226-25）、2026-12-27 T-066（ML-20261227-26）、T-067（ML-20261227-27）、T-068（ML-20261227-28）与 T-069（ML-20261227-29）同步更新 |');
  s = must(s, '| 已定粒度 | 全工作台核心学习流程巡检与改革成果验收清单＋T-065 架构层升级与必背全文 60/60＋T-066 巧传成范 18 面板拆分＋T-067 技能分包与目录收口＋T-068 阶段包最小切片 WP-0 同步：逐项试用入口/预期/证据/待确认项 |',
    '| 已定粒度 | 全工作台核心学习流程巡检与改革成果验收清单＋T-065 架构层升级与必背全文 60/60＋T-066 巧传成范 18 面板拆分＋T-067 技能分包与目录收口＋T-068 阶段包最小切片 WP-0＋T-069 阶段作战台英雄位 WP-2 同步：逐项试用入口/预期/证据/待确认项 |');
  s = must(s, '| 已用词表 | 改革成果验收清单、验收入口、60 篇必背考查清单、60/60、模块契约 v2、单一源、实时架构总览、16 节点、28 闸门、巧传成范 18 面板拆分（panels/panel-*.js）、技能分包（dev-quality-kit 入 core-engineering）、能力总目录 413 条、阶段包最小切片、WP-0、reasonCode、自评不计、双核心基底、隔离临时档案、待用户确认 |',
    '| 已用词表 | 改革成果验收清单、验收入口、60 篇必背考查清单、60/60、模块契约 v2、单一源、实时架构总览、16 节点、28 闸门、巧传成范 18 面板拆分（panels/panel-*.js）、技能分包（dev-quality-kit 入 core-engineering）、能力总目录 413 条、阶段包最小切片、WP-0、reasonCode、自评不计、阶段作战台、WP-2、WB.StageConsole、五视角、四本小账本、三支基线、stageView、双核心基底、隔离临时档案、待用户确认 |');
  s = must(s, '| 已定边界 | 在内＝Electron 巡检证据、验收清单、T-062/T-064/T-065/T-066/T-067/T-068 回执与 manifest、主线留痕；在外＝专项线/验收线文件、安装版、用户数据、打包部署 |',
    '| 已定边界 | 在内＝Electron 巡检证据、验收清单、T-062/T-064/T-065/T-066/T-067/T-068/T-069 回执与 manifest、主线留痕；在外＝专项线/验收线文件、安装版、用户数据、打包部署 |');
  s = must(s, '| 对齐声明 | 对齐用户「主线聚焦整个守中智通改革、实验室主要由专项线负责」「语文必背按全高中 60 篇，允许课标/权威古籍补录」「主线要在架构层有改动」「过期文件/路径指向/口径依赖清理」「成果 OK 后再更新守中致通」；T-068 以阶段包单一源、纯函数判定/调度与 hero 英雄区实读落地架构层小切口；不替用户拍板；不打包不部署不 `git add -A` |',
    '| 对齐声明 | 对齐用户「主线聚焦整个守中智通改革、实验室主要由专项线负责」「语文必背按全高中 60 篇，允许课标/权威古籍补录」「主线要在架构层有改动」「过期文件/路径指向/口径依赖清理」「成果 OK 后再更新守中致通」；T-068 以阶段包单一源、纯函数判定/调度与 hero 英雄区实读落地架构层小切口；T-069 以同一阶段包扩为学情页页级英雄区（五视角＋四账本＋stageView，不改一级导航）继续落整体/细节架构；不替用户拍板；不打包不部署不 `git add -A` |');
  return s;
});

const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes('ML-20261227-29') || !lock.includes('| 已释放（2026-12-27 10:26） | PASS：T-069')) {
  const re = /\| ML-20261227-29 \|[^\n]*\| 已占用（2026-12-27 10:00） \| 写入中 \|/;
  if (!re.test(lock)) throw new Error('lock row not found');
  lock = lock.replace(re, '| ML-20261227-29 | 主线 T-069 WP-2 阶段作战台入「学情 · 周报」英雄位：阶段包补三支进度基线（四科逐节 82 / 语文 22 / 英语 8，总 112 · 已学 47 基线），新建 `src/stage-console.js`（阶段性英雄区模型与五视角渲染：六科总览 / 四科逐节 / 语文题型 / 英语题型 / 今日执行），`progress.js` 首屏接入，`learning-store.js` prefs 增 `stageView`，`actions.js` 增 `stage-view` 切换，`styles/module-progress.css` 响应式样式，`index.html` 加载脚本，`check-learning.mjs` 增模型与五视角夹具；不改双基底、不新增一级导航、不打包/部署/安装版/用户数据 | 同上 | 已释放（2026-12-27 10:26） | PASS：T-069 check-learning 57/0、verify-learning-loop 9/9、check-all 28/28、build-all 幂等 344 产物 68bde328a0e9、Electron 13/13（1440/390 无横向溢出、五视角、容量、持久化、点区块进 SX-4-4、0 错误）、合宪自检 PASS；不打包不部署不动安装版与用户数据 |');
  fs.writeFileSync(lockPath, lock, 'utf8');
}

const ctlPath = path.join(root, '本地AGENTS/工作总线/总控台.md');
let ctl = fs.readFileSync(ctlPath, 'utf8');
if (!ctl.includes('T-069 / ML-20261227-29 落地')) {
  ctl += `\n\n> ${stamp} A 登记：主线 T-069 / ML-20261227-29 阶段作战台入「学情 · 周报」英雄位（WP-2）落地——\`data/stage-pack.js\` 升 \`2026-12-27.2\` 补三支基线（四科逐节 82／语文 22／英语 8，总 112·已学 47）；新建 \`src/stage-console.js\`（WB.StageConsole，schema \`workbench/stage-console/v1\`）提供五视角（六科总览／四科逐节／语文题型／英语题型／今日执行）＋四本小账本（今日容量／今日执行／到期复习／错题回炉）＋分支条与本周收口/证据条数；\`progress.js\` 首屏接入、\`prefs.stageView\` 持久化与非法回退、\`actions.js\` 增 stage-view、样式响应式、\`index.html\` 加载；不新增一级导航（rail-main 仍 5）。check-learning 57/0、verify-learning-loop 9/9、check-all 28/28、build-all 幂等 344 产物 68bde328a0e9、Electron 13/13（1440/390 无横向溢出、五视角、容量、持久化、点区块进 SX-4-4、0 错误）、合宪自检 PASS；ML-20261227-29 已释放；不打包不部署不动安装版与用户数据。等待用户审阅 T-065/T-066/T-068/T-069 与验收清单，OK 后更新守中致通；主线下一棒候选 WP-3 调度/定位引擎（同阶段包）／新增 44 篇注译/句式/朗读分批／U-94。`;
  fs.writeFileSync(ctlPath, ctl, 'utf8');
}

const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.includes('T-069 落地：')) {
  const rows = [
    {
      event: 'mainline-fix-landed',
      by: '主线(A 总控与施工)',
      ts,
      summary: 'T-069 WP-2 落地：data/stage-pack.js 升 2026-12-27.2 补 branches 三支基线（四科逐节 82/语文题型 22/英语题型 8，总 112·已学 47，asOf 2026-12-25，三支不混算）；新建 src/stage-console.js（WB.StageConsole，schema workbench/stage-console/v1）五视角（六科总览/四科逐节/语文题型/英语题型/今日执行）＋四本小账本（今日容量/今日执行/到期复习/错题回炉）＋分支条与本周收口/证据条数（本机另计不并入基线）；progress.js 在 .pg-tabs 后、账本条前接入（不改一级导航，rail-main 仍 5）；learning-store.js 增 STAGE_VIEWS 与 prefs.stageView 默认 overview、非法值回退；actions.js 增 stage-view 切换并持久化；module-progress.css 响应式；index.html 挂脚本；check-learning.mjs 增 WP-2 夹具至 57/0；check-all 28/28 PASS；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 68bde328a0e9）；verify-learning-loop 9/9 PASS；Electron 探针 13/13 PASS（1440 默认 overview、29 天、三支 82/22/8、5 tab、4 账本、6 行、五视角切换、容量 25/5/15/25、stageView 持久化、点区块进 lesson SX-4-4、390 单列无溢出、pageErrors/consoleErrors 0）；不打包不部署不动安装版与用户数据'
    },
    {
      event: 'mainline-write-token-release',
      by: '主线(A 总控与施工)',
      ts,
      summary: '释放 ML-20261227-29；留痕 收件箱/20261227-主线-WP2阶段作战台英雄位/ 与 盘点/改革回执/T-069-WP2阶段作战台英雄位/；停点=T-044..T-069已落地，ML-20261226-04..25、ML-20261227-26..29已释放，check-all 28/28 PASS；等用户审阅 T-065/T-066/T-068/T-069 成果与验收清单，OK 后再更新守中致通；主线下一棒候选 WP-3 调度/定位引擎（同阶段包）／新增 44 篇注译/句式/朗读分批／U-94'
    }
  ];
  if (!flow.endsWith('\n')) flow += '\n';
  flow += rows.map((x) => JSON.stringify(x)).join('\n') + '\n';
  fs.writeFileSync(flowPath, flow, 'utf8');
}

console.log('DOCS_SYNCED_T069');