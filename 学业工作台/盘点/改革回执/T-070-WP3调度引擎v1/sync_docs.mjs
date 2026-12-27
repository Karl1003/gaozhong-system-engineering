import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const ts = '2026-12-27T11:02:00+08:00';
const stamp = '2026-12-27 11:02';
const summary = '调度引擎 v1（WP-3）：新增 \`src/schedule-engine.js\`（\`WB.ScheduleEngine\`，schema \`workbench/schedule-engine/v1\`，版本 1.0.0），纯函数 \`todayPlan({stage, mastery, review, capacity, today})\` 把 Stage（\`units\` 或单个 \`slice\`）+ Mastery（每 unit 的 state/reasonCode/detail）+ Review（\`due\` 到期复习、\`errors\` 错题单元）+ Capacity（\`minutes\` 5—120、\`energy\` low/mid/high）→ \`items\`（1—2 件）＋R1_DUE_REVIEW／R2_RELEARN／R3_NEXT_STEP／R4_NEW_UNIT／R5_MIN_LOOP reasonCode＋\`deferred\`（CAPACITY 顺延，不改掌握）；规则：低精力或容量 ≤5 只排 1 件（有 R1 排 R1，否则 R5 最小闭环）；容量 <25（如 15）有 R1 只放 R1，无 R1 只放最高优先 1 件能装下任务（无则 R5）；≥25 按 R1→R2→R3→R4 最多 2 件、装不下进 deferred；当前 unit 会则下一未会 unit 首任务出 R4，错题单元或要回炉出 R2；同输入同输出、不改输入与掌握；\`stage-pack.js\` 改为委托引擎（保留 evidenceStats／judge／daysUntil 与 exam／passLine 等元数据，新增 engineSchema／engineVersion／reasonSummary，\`opts.review\` 可透传）；\`today-start.js\` 阶段包切片 pill 改「阶段包 · 调度引擎 v1」、按 \`it.unitId || p.unitId\` 进入任务、meta 写顺延「不记失败、不改掌握」并暴露 \`data-stage-engine\`；\`stage-console.js\` 今日执行面板标「今日执行 · 调度引擎 v1」并带 \`data-stage-engine\`；\`index.html\` 在 stage-pack 前加载 schedule-engine；\`check-learning.mjs\` 增 WP-3 11 断言夹具至 58/0';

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
  if (s.includes('调度引擎 v1（T-070）')) return null;
  s = s.replace(/(## 刚做完[^\n]*\n\n)([\s\S]*?)(\n## 现在只做这一件)/, (m, head, body, tail) => {
    const existing = body.split('\n').filter((x) => x.trim() && !x.includes('调度引擎 v1（T-070）'));
    const bullet = '- **2026-12-27 · 调度引擎 v1（T-070）**：新增 \`应用/src/schedule-engine.js\`（\`WB.ScheduleEngine\`，schema \`workbench/schedule-engine/v1\`），纯函数 Stage（\`units\`/\`slice\`）+ Mastery + Review（due/errors）+ Capacity → todayPlan（1—2 件＋R1—R5 reasonCode＋deferred；容量 ≤5 或低精力只排 1 件最低闭环，容量 15 有 R1 只放 R1、无 R1 只放 1 件，≥25 按 R1→R2→R3→R4 最多 2 件；当前 unit 会 → 下一 unit R4，错题/要回炉 → R2；同输入同输出、不改输入与掌握）；\`stage-pack.js\` 改委托引擎并保留判定/倒计时元数据；\`today-start.js\` 与 \`stage-console.js\` 今日执行标「调度引擎 v1」并按任务 unitId 进入；\`check-learning\` 58/0、\`check-all\` 28/28 PASS、\`build-all -VerifyIdempotent\` 344 产物 b9ace6b73ae3、\`verify-learning-loop\` 9/9 PASS、Electron 回归 13/13＋引擎探针 6/6 PASS；不打包不部署不动安装版与用户数据。';
    return head + [bullet, ...existing.slice(0, 2)].join('\n') + tail;
  });
  s = must(s, 'T-044～T-069 已落地，最新 T-069 完成**阶段作战台入「学情·周报」英雄位 WP-2（阶段包补 82/22/8 三支基线、src/stage-console.js 五视角英雄区＋四本小账本、stageView 偏好、无新增一级导航）**；前承 T-068 阶段包最小切片 WP-0、T-067 技能分包收口、T-066 巧传成范 18 面板拆分与 T-065 架构层升级（模块契约 v2）＋必背 60/60。',
    'T-044～T-070 已落地，最新 T-070 完成**调度引擎 v1（WP-3：新增 src/schedule-engine.js 纯函数 Stage+Mastery+Review+Capacity→todayPlan，1—2 件＋R1—R5 reasonCode＋deferred，容量 15 只放 R1，同输入同输出、顺延不改掌握；stage-pack.js 委托引擎，today 英雄区与阶段作战台今日执行接入）**；前承 T-069 阶段作战台英雄位 WP-2（三支基线 82/22/8、五视角＋四账本、stageView）、T-068 阶段包最小切片 WP-0、T-067 技能分包收口、T-066 巧传成范 18 面板拆分与 T-065 架构层升级（模块契约 v2）＋必背 60/60。');
  s = must(s, '下一步：用户审阅 T-065/T-066/T-068/T-069 与验收清单；主线下一棒候选为 WP-3 调度/定位引擎（沿用同一阶段包）、新增 44 篇注译/句式/朗读分批、U-94 等（开工先登记写令牌）。',
    '下一步：用户审阅 T-065/T-066/T-068/T-069/T-070 与验收清单；主线下一棒候选为 WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94 等（开工先登记写令牌）。');
  s = s.replace(/\| 主线改革接力 \| 进行中 \|[^\n]*\|/, '| 主线改革接力 | 进行中 | T-044～T-070 已落地；T-070 调度引擎 v1 WP-3 已交（纯函数 Stage+Mastery+Review+Capacity→todayPlan，1—2 件＋R1—R5＋deferred，容量 15 只放 R1，today 英雄区与阶段作战台接入，check-learning 58/0、Electron 回归 13/13＋引擎探针 6/6）；check-all 28/28 PASS；等待用户对 T-065/T-066/T-068/T-069/T-070 与验收清单确认；下一棒候选：WP-4 第一批 50 高频题修复／新增 44 篇注译/句式/朗读分批／U-94；实验室单点交专项线；验收线复核 T-051～T-070 |');
  return s;
});

patch('本地AGENTS/工程现状.md', (s) => {
  if (s.includes('T-044～T-070')) return null;
  s = must(s, 'T-044～T-069 已落地（T-069 阶段作战台入「学情·周报」英雄位 WP-2：',
    'T-044～T-070 已落地（T-070 调度引擎 v1 WP-3：新增 src/schedule-engine.js 纯函数 Stage+Mastery+Review+Capacity→todayPlan，1—2 件＋R1—R5 reasonCode＋deferred，容量 15 只放 R1、同输入同输出、顺延不改掌握；stage-pack.js 委托引擎，today 英雄区与阶段作战台今日执行标「调度引擎 v1」并按任务 unitId 进入；check-learning 58/0、Electron 回归 13/13＋引擎探针 6/6、check-all 28/28；前承 T-069 阶段作战台入「学情·周报」英雄位 WP-2：');
  s = must(s, '当前停点：T-044～T-069 已落地，等待用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片、T-069 阶段作战台英雄位与验收清单，OK 后再更新守中致通',
    '当前停点：T-044～T-070 已落地，等待用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片、T-069 阶段作战台英雄位、T-070 调度引擎 v1 与验收清单，OK 后再更新守中致通');
  return s;
});

patch('本地AGENTS/重启包.md', (s) => {
  if (s.includes('T-070 基线')) return null;
  s = s.replaceAll('T-044～T-069', 'T-044～T-070');
  s = s.replace(/T-069 基线：.*?；前承 T-068 阶段包最小切片 12\/12 与 T-067 契约基线：/, 'T-070 基线：check-learning 58/0（含 WP-3 调度引擎 11 断言夹具）、verify-learning-loop 9/9 PASS、Electron 回归探针 13/13 PASS＋调度引擎探针 6/6 PASS（纯函数/启动/今日执行/点击/总览切片/0 错误；pageErrors/consoleErrors 0）、check-all 28/28 PASS、build-all -VerifyIdempotent 344 产物 b9ace6b73ae3；前承 T-069 阶段作战台英雄位 WP-2 与 T-068 阶段包最小切片 12/12、T-067 契约基线：');
  s = must(s, '| 下一步 | 用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片、T-069 阶段作战台英雄位与 `学业工作台/盘点/改革成果验收清单-20261226.md`（OK 后更新守中致通）；T-069 已收尾（学情·周报英雄位五视角＋四本小账本＋stageView 偏好，check-all 28/28 PASS）；主线下一棒候选：WP-3 调度/定位引擎（同一阶段包）／新增 44 篇注译/句式/朗读分批／U-94；专项线/验收线各自补 manifest 与复核 |',
    '| 下一步 | 用户审阅 T-065/T-066 架构层成果、T-068 阶段包最小切片、T-069 阶段作战台英雄位、T-070 调度引擎 v1 与 `学业工作台/盘点/改革成果验收清单-20261226.md`（OK 后更新守中致通）；T-070 已收尾（调度引擎 v1 纯函数 todayPlan＋today 英雄区/阶段作战台接入，check-learning 58/0、check-all 28/28 PASS）；主线下一棒候选：WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94；专项线/验收线各自补 manifest 与复核 |');
  s = must(s, '2. **主线下一棒（按用户架构反馈选）**：候选为 WP-3 调度/定位引擎（沿用同一阶段包）／新增 44 篇注译/句式/朗读分批／U-94；',
    '2. **主线下一棒（按用户架构反馈选）**：候选为 WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94；');
  return s;
});

patch('本地AGENTS/接手卡.json', (s) => {
  const j = JSON.parse(s);
  if (String(j.n[1].s).includes('T-070')) return null;
  j.meta.pushedBaseline = '78d596bd';
  j.meta.updated = '2026-12-27';
  j.desc = j.desc.replace('T-044～T-069 已落地', 'T-044～T-070 已落地');
  j.desc = j.desc.replace('主线下一棒候选：WP-3 调度/定位引擎（同阶段包）／新增 44 篇注译/句式/朗读分批／U-94。',
    'T-070 调度引擎 v1 WP-3 落地（新增 src/schedule-engine.js 纯函数 Stage+Mastery+Review+Capacity→todayPlan，1—2 件＋R1—R5 reasonCode＋deferred，容量 15 只放 R1、同输入同输出、顺延不改掌握；stage-pack.js 委托引擎，today 英雄区与阶段作战台今日执行标「调度引擎 v1」并按任务 unitId 进入；check-learning 58/0、Electron 回归 13/13＋引擎探针 6/6、check-all 28/28）。主线下一棒候选：WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94。');
  j.n[1].s = j.n[1].s.replace('T-044～T-069 已落地（T-069 阶段作战台入「学情·周报」英雄位 WP-2（',
    'T-044～T-070 已落地（T-070 调度引擎 v1 WP-3：新增 src/schedule-engine.js 纯函数 Stage+Mastery+Review+Capacity→todayPlan，1—2 件＋R1—R5 reasonCode＋deferred，容量 15 只放 R1、同输入同输出、顺延不改掌握；stage-pack.js 委托引擎，today 英雄区与阶段作战台今日执行接入并标「调度引擎 v1」；check-learning 58/0、Electron 回归 13/13＋引擎探针 6/6、check-all 28/28；前承 T-069 阶段作战台入「学情·周报」英雄位 WP-2（');
  j.n[3].s = j.n[3].s.replace('check-learning 57/0 含 T-069 WP-2 五视角与 prefs 夹具；verify-learning-loop 9/9 与 Electron 探针 13/13 PASS；build-all 幂等 344 产物 68bde328a0e9',
    'check-learning 58/0 含 T-070 WP-3 调度引擎 11 断言夹具；verify-learning-loop 9/9 与 Electron 回归探针 13/13＋调度引擎探针 6/6 PASS；build-all 幂等 344 产物 b9ace6b73ae3');
  j.n[9].s = j.n[9].s.replace('改革成果验收清单已同步 T-066/T-067/T-068/T-069 待用户确认；下一棒候选：WP-3 调度/定位引擎（同阶段包）／新增 44 篇注译句式朗读分批／U-94。',
    'T-070 调度引擎 v1 WP-3 落地（src/schedule-engine.js 纯函数 todayPlan＋stage-pack 委托＋today 英雄区/阶段作战台接入，check-learning 58/0、Electron 回归 13/13＋引擎探针 6/6、check-all 28/28），改革成果验收清单已同步 T-066/T-067/T-068/T-069/T-070 待用户确认；下一棒候选：WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译句式朗读分批／U-94。');
  return JSON.stringify(j, null, 2) + '\n';
});

patch('本地AGENTS/上下文入口.md', (s) => {
  if (s.includes('T-070')) return null;
  s = s.replaceAll('T-044～T-069', 'T-044～T-070');
  s = must(s, 'T-069 阶段作战台入「学情·周报」英雄位 WP-2（阶段包补 82/22/8 三支基线、src/stage-console.js 五视角英雄区＋四本小账本、stageView 偏好、check-learning 57/0、Electron 13/13、check-all 28/28）与 T-067 技能分包与目录收口',
    'T-069 阶段作战台入「学情·周报」英雄位 WP-2（阶段包补 82/22/8 三支基线、src/stage-console.js 五视角英雄区＋四本小账本、stageView 偏好）、T-070 调度引擎 v1 WP-3（新增 src/schedule-engine.js 纯函数 Stage+Mastery+Review+Capacity→todayPlan，1—2 件＋R1—R5＋deferred，容量 15 只放 R1、顺延不改掌握；stage-pack.js 委托引擎，today 英雄区/阶段作战台接入，check-learning 58/0、Electron 回归 13/13＋引擎探针 6/6、check-all 28/28）与 T-067 技能分包与目录收口');
  s = must(s, '主线下一棒候选：WP-3 调度/定位引擎（同阶段包）／新增 44 篇注译/句式/朗读分批／U-94；等待用户确认 T-065/T-066/T-068/T-069 与验收清单 OK 后更新守中致通。',
    '主线下一棒候选：WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94；等待用户确认 T-065/T-066/T-068/T-069/T-070 与验收清单 OK 后更新守中致通。');
  return s;
});

patch('本地AGENTS/决策台账.md', (s) => {
  if (s.includes('## 2026-12-27 · 调度引擎 v1（T-070）')) return null;
  return s + `\n\n## 2026-12-27 · 调度引擎 v1（T-070）\n\n- 决策：按《守中致通·学习系统总体设计与改革方案 v2》§7 WP-3 与用户「主线要拿架构层可感知改动」口径，把调度从 \`stage-pack.js\` 里的单节分支提升为独立纯函数引擎：\`WB.ScheduleEngine.todayPlan({stage, mastery, review, capacity, today})\` 以 Stage+Mastery+Review+Capacity 为唯一输入，输出 1—2 件＋R1—R5 reasonCode＋deferred；\`stage-pack.js\` 只保留证据统计/判定/倒计时与阶段包元数据适配并委托引擎，避免两处调度规则。\n- 规则：低精力或容量 ≤5 只排 1 件（有 R1 排 R1，否则 R5 最小闭环）；容量 <25（15）有 R1 只放 R1，无 R1 只放最高优先 1 件能装下任务（无则 R5）；≥25 按 R1→R2→R3→R4 最多 2 件、装不下进 deferred；当前 unit 会则下一未会 unit 首任务出 R4，错题单元或要回炉出 R2；同输入同输出、不改输入与掌握；不接新数据源、不做推荐算法。\n- 状态：T-070 落地；check-learning 58/0；verify-learning-loop 9/9 PASS；check-all 28/28 PASS；build-all 幂等 344 产物 b9ace6b73ae3；Electron 回归 13/13＋调度引擎探针 6/6 PASS（pageErrors/consoleErrors 0）；合宪自检 PASS；ML-20261227-30 已释放。\n`;
});

patch('学业工作台/盘点/改革接力台/接力台.md', (s) => {
  if (s.includes('T-070 / ML-20261227-30')) return null;
  const mark = '> **唯一期末事实源**';
  const line = `> **${stamp} 主线更新**：调度引擎 v1（T-070 / ML-20261227-30）——${summary}；check-learning 58/0、verify-learning-loop 9/9、check-all 28/28、build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 b9ace6b73ae3）、Electron 回归探针 13/13＋调度引擎探针 6/6 PASS（pageErrors/consoleErrors 0）、合宪自检 PASS；不打包不部署不动安装版与用户数据。\n`;
  if (s.includes(mark)) return s.replace(mark, line + mark);
  return s + '\n' + line;
});

patch('学业工作台/盘点/改革接力台/状态-主线.md', (s) => {
  if (s.includes('## 2026-12-27 11:02 · 调度引擎 v1（T-070')) return null;
  return s + `\n\n---\n\n## 2026-12-27 11:02 · 调度引擎 v1（T-070，ML-20261227-30）\n\n- **背景**：按方案 v2 §7 WP-3「引擎 1 文件＋view 小改＋单测」，把调度从阶段包单节分支提升为独立纯函数引擎；用户多次强调主线要在主架构/整体架构/细节架构有可感知改动。\n- **落盘**：${summary}。\n- **验收（能用五步）**：打开总览 → 阶段包切片 pill「阶段包 · 调度引擎 v1」、标题「数学 4.4 对数函数 · 今天 2 件」、meta 首段「调度引擎 v1 · 容量 25 分钟…」、两件任务按钮带 \`data-stage-engine="workbench/schedule-engine/v1"\` 与各自 \`data-sec="SX-4-4"\` → 切学情·周报「今日执行」见标题「今日执行 · 调度引擎 v1」与两件任务 → 点任一任务进入 \`#lesson\`，当前块 secId=SX-4-4 → 容量切 15 分时：无 R1 时只排 1 件（读课本）；有 R1 到期复习时只排 R1（单测夹具）→ 切 5 分/低精力只排 5 分钟最小闭环 R5 → 顺延任务列在「容量顺延」并与掌握无关（不改输入、不改掌握）。\n- **验证**：check-learning 58/0（WP-3 新增 11 断言：schema、容量 15 只放 R1、容量 25 两件、确定性、顺延不改掌握、错题回炉 R2、下一单元 R4、低容量 R5、stage-pack 委托、视图接线）；verify-learning-loop 9/9；check-all 28/28；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 b9ace6b73ae3）；Electron 回归探针 13/13（1440/390 无溢出、五视角、容量/持久化/点击/0 错误）；调度引擎探针 6/6（纯函数 schema/容量15只放R1/25两件/确定性/next R4、引擎加载/plan 委托、今日执行面板、点击进 lesson SX-4-4、总览阶段切片 pill 与两按钮、0 错误）；合宪自检 SC-01～SC-05 PASS。\n- **边界**：只碰调度引擎新文件、stage-pack 委托、today-start/stage-console 小改、index.html 加载、check-learning 夹具；不接新数据源、不做推荐算法、不改阶段包内容/题库/双基底/一级导航/契约大版本/考试口径；不打包、不部署、不动安装版 \`D:\\Apps\\守中致通\`、用户数据 \`D:\\Data\\ShouzhongZhitong\` 与手机版；未 \`git add -A\`。\n- **留痕**：\`盘点/改革回执/T-070-WP3调度引擎v1/\`（backup、verify_console.cjs、verify-console.log、verify_engine.cjs、verify-engine.log、electron-*.png、check-*.log、build-all.log、verify-learning-loop.log、constitution-check.log）；\`收件箱/20261227-主线-WP3调度引擎v1/\`（交付回执、manifest）。\n\n停点：T-044～T-070 已落地；ML-20261226-04～25、ML-20261227-26～30 已释放；\`check-all\` 28/28 PASS；T-070 调度引擎 v1 已交，等待用户审阅验收清单确认，OK 后再更新守中致通；主线下一棒候选：WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94；验收线待复核 T-051～T-070。\n`;
});

patch('学业工作台/盘点/改革执行台账-20261224.md', (s) => {
  if (s.includes('## 28. 2026-12-27 · 调度引擎 v1（T-070')) return null;
  return s + `\n\n## 28. 2026-12-27 · 调度引擎 v1（T-070 / ML-20261227-30）\n\n- **落盘**：${summary}。\n- **验收**：Electron 回归探针 13/13 PASS（1440/390 无溢出、五视角、容量重排、stageView 持久化、点区块进 lesson SX-4-4、0 错误）；调度引擎探针 6/6 PASS（pure 5 项＋boot 3 项＋today 面板/属性/任务、click 进 lesson SX-4-4、总览阶段切片 pill/engine 属性/2 按钮、0 错误）；\`verify-engine.log\` 全 true。\n- **验证**：check-learning 58/0、verify-learning-loop 9/9 PASS、check-all 28/28 PASS、build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 b9ace6b73ae3）、合宪自检 SC-01～SC-05 PASS。\n- **留痕**：\`盘点/改革回执/T-070-WP3调度引擎v1/\`、\`收件箱/20261227-主线-WP3调度引擎v1/\`；同步接力台、状态-主线、总控台、锁表、流水、现在、更新日志、决策台账、验收清单、工程现状、重启包、接手卡、上下文入口。\n- **下一步**：等待用户审阅 T-065/T-066/T-068/T-069/T-070 与验收清单；OK 后按新版更新 \`D:\\Apps\\守中致通\`（数据目录不动）；下一棒候选 WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94。\n`;
});

patch('学业工作台/更新日志.md', (s) => {
  if (s.includes('## 2026-12-27 · 调度引擎 v1（T-070')) return null;
  const mark = '## 2026-12-27 · 阶段作战台入「学情·周报」英雄位（T-069';
  const entry = `## 2026-12-27 · 调度引擎 v1（T-070，6.0.1-M5D178 同版本）\n\n### 做了什么\n\n- **独立纯函数调度引擎**：新增 \`应用/src/schedule-engine.js\`（\`WB.ScheduleEngine\`，schema \`workbench/schedule-engine/v1\`，版本 1.0.0），\`todayPlan({stage, mastery, review, capacity, today})\`：Stage（\`units\` 或单个 \`slice\`）+ Mastery（每 unit 的 state/reasonCode/detail）+ Review（\`due\` 到期复习、\`errors\` 错题单元）+ Capacity（\`minutes\` 5—120、\`energy\` low/mid/high）→ \`items\`（1—2 件）＋R1_DUE_REVIEW／R2_RELEARN／R3_NEXT_STEP／R4_NEW_UNIT／R5_MIN_LOOP reasonCode＋\`deferred\`（reason=CAPACITY）＋\`reasonSummary\`；同输入同输出、不改输入对象、顺延不改掌握。\n- **调度规则**：低精力或容量 ≤5 只排 1 件（有 R1 到期复习排 R1，否则 R5 最小闭环）；容量 <25（如 15）有 R1 只放 R1，无 R1 只放最高优先 1 件能装下任务（无则 R5）；≥25 按 R1→R2（要回炉/错题单元）→R3（在学下一小步）→R4（当前 unit 会时下一未会 unit 首任务）最多 2 件，装不下进 deferred；多 unit 任务的 \`unitId\`/\`href\` 独立。\n- **阶段包改为委托**：\`应用/src/stage-pack.js\` 保留 \`evidenceStats\`／\`judge\`／\`daysUntil\` 与阶段包元数据（考试日、过关线、examDays），调度部分改调 \`WB.ScheduleEngine.todayPlan\`；新增 \`engineSchema\`／\`engineVersion\`／\`reasonSummary\`，\`opts.review\` 可透传；当前单节（数学 4.4）行为与 WP-0 基线兼容。\n- **今日英雄区与阶段作战台小改**：\`应用/src/today-start.js\` 阶段包切片 pill 改「阶段包 · 调度引擎 v1」，meta 首段「调度引擎 v1 · 容量…」，顺延文案「不记失败、不改掌握」，任务按钮按 \`it.unitId || p.unitId\` 进入并带 \`data-stage-engine\`；\`应用/src/stage-console.js\` 今日执行面板标「今日执行 · 调度引擎 v1」并带 \`data-stage-engine\`；\`index.html\` 在 \`src/stage-pack.js\` 前加载 \`src/schedule-engine.js\`；\`scripts/check-learning.mjs\` 增 WP-3 夹具 11 断言（58/0）。\n- **验证**：check-learning 58/0；verify-learning-loop 9/9 PASS；check-all 28/28 PASS；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 b9ace6b73ae3）；Electron 回归探针 13/13 PASS＋调度引擎探针 6/6 PASS（pageErrors/consoleErrors 0）；合宪自检 SC-01～SC-05 PASS。\n- **边界**：不接新数据源、不做推荐算法、不改阶段包内容/题库/双基底/一级导航/契约大版本/考纲口径；不打包不部署不动安装版与用户数据；未 \`git add -A\`。\n\n---\n\n`;
  if (s.includes(mark)) return s.replace(mark, entry + mark);
  return s;
});

patch('学业工作台/盘点/改革成果验收清单-20261226.md', (s) => {
  if (s.includes('T-070 / WP-3')) return null;
  s = must(s, '> 用途：用户逐项试用 T-044～T-069 已落地的改革成果，确认是否 OK（2026-12-26 T-065 同步架构层升级与必背全文 60/60；2026-12-27 T-066 同步巧传成范 18 面板拆分、T-067 同步技能分包与目录收口、T-068 同步阶段包最小切片 WP-0、T-069 同步阶段作战台入「学情·周报」英雄位 WP-2）。',
    '> 用途：用户逐项试用 T-044～T-070 已落地的改革成果，确认是否 OK（2026-12-26 T-065 同步架构层升级与必背全文 60/60；2026-12-27 T-066 同步巧传成范 18 面板拆分、T-067 同步技能分包与目录收口、T-068 同步阶段包最小切片 WP-0、T-069 同步阶段作战台入「学情·周报」英雄位 WP-2、T-070 同步调度引擎 v1 WP-3）。');
  const item = `### 2.2 调度引擎 v1（T-070 / WP-3）\n\n- **入口**：① 左侧「总览 · 今天」英雄区阶段包切片；② 「学情 · 周报」→「今日执行」视角；③ 纯函数单测夹具在 \`应用/scripts/check-learning.mjs\`（WP-3 块）。\n- **应看到**：\n  - 总览阶段切片 pill 为「阶段包 · 调度引擎 v1」，标题「数学 4.4 对数函数 · 今天 2 件」，meta 首段「调度引擎 v1 · 容量 25 分钟…」，两件按钮 \`data-stage-engine="workbench/schedule-engine/v1"\`；\n  - 学情·周报「今日执行」标题「今日执行 · 调度引擎 v1」，容器带 \`data-stage-engine\`；两件任务（R3_NEXT_STEP · 读课本 10 分／R3_NEXT_STEP · 基础题 15 分）；\n  - 容量 25→两件；15 分无 R1 时只排 1 件（读课本）；5 分或低精力只排 1 件 R5_MIN_LOOP 最小闭环；有 R1 到期时 15 分只放 R1（单测夹具，非当前页面数据）；\n  - 点击任一任务进入 \`#lesson\`，当前块 \`secId=SX-4-4\`；\n  - 引擎纯函数：多 unit stage 下当前 unit 会且下一 unit 未会 → R4_NEW_UNIT；错题单元/要回炉 → R2_RELEARN；顺延任务只进 deferred（reason=CAPACITY），不修改输入 mastery（深比较不变）。\n- **请你看**：总览阶段切片与学情今日执行是否标明调度引擎 v1 且两处一致；15/5 分切换时件数与最小闭环是否符合「先到期复习、再回炉、再下一小步、再新单元、低容量最小闭环」；点击新单元任务是否能正确按各任务 unitId 进入（多 unit 能力已由单测覆盖，当前阶段包仍只放数学 4.4 一节）。\n- **巡检结果**：check-learning 58/0（WP-3 11 断言：schema、容量 15 只放 R1、容量 25 两件、确定性、顺延不改掌握、错题回炉 R2、下一单元 R4、低容量 R5、stage-pack 委托、视图接线）；verify-learning-loop 9/9 PASS；check-all 28/28 PASS；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 b9ace6b73ae3）；Electron 回归探针 13/13＋调度引擎探针 6/6 PASS（1440 可见总览阶段切片与今日执行，点击进 lesson SX-4-4，pageErrors/consoleErrors 0）；截图 \`盘点/改革回执/T-070-WP3调度引擎v1/electron-stage-slide-1440.png\`。\n- **已知边界**：调度引擎 v1 不接新数据源、不做推荐算法；当前阶段包数据仍只有数学 4.4 一节，多 unit 能力在纯函数夹具验证；WP-4 第一批 50 高频题修复与内容工厂尚未开始。\n\n`;
  s = must(s, '### 3. 真实题库（`#practice`）', item + '### 3. 真实题库（`#practice`）');
  s = must(s, '- **T-069 阶段作战台英雄位（WP-2）**：学情·周报顶部已落五视角英雄区＋四本小账本＋三支基线（82/22/8，总 112·已学 47，基线口径 2026-12-25）；三支不混算，本机证据另计不并入基线；WP-3 完整调度/定位引擎与内容工厂未开始。',
    '- **T-069 阶段作战台英雄位（WP-2）**：学情·周报顶部已落五视角英雄区＋四本小账本＋三支基线（82/22/8，总 112·已学 47，基线口径 2026-12-25）；三支不混算，本机证据另计不并入基线；WP-3 调度引擎 v1 已由 T-070 落地；WP-4 第一批 50 高频题修复与内容工厂未开始。\n- **T-070 调度引擎 v1（WP-3）**：新增 \`src/schedule-engine.js\` 纯函数 Stage+Mastery+Review+Capacity→todayPlan（1—2 件＋R1—R5＋deferred；容量 15 只放 R1、同输入同输出、顺延不改掌握）；stage-pack 委托引擎；today 英雄区与阶段作战台接入；当前阶段包仍只含数学 4.4 一节，多 unit 由纯函数夹具验证；未接新数据源、未做推荐算法。');
  s = must(s, '- **验收线状态**：验收线第 19 批复核 T-062～T-065 通过；T-066/T-067/T-068/T-069 在途待复核（T-065 为架构层＋必背 60/60，T-066 为巧传成范拆分，T-067 为技能分包收口，T-068 为阶段包最小切片 WP-0，T-069 为阶段作战台英雄位 WP-2）。',
    '- **验收线状态**：验收线第 19 批复核 T-062～T-065 通过；T-066/T-067/T-068/T-069/T-070 在途待复核（T-065 为架构层＋必背 60/60，T-066 为巧传成范拆分，T-067 为技能分包收口，T-068 为阶段包最小切片 WP-0，T-069 为阶段作战台英雄位 WP-2，T-070 为调度引擎 v1 WP-3）。');
  s = must(s, '- **未做**：T-066 只做巧传成范面板静态拆分与架构闸门守卫（未改点击按需加载 DOM 的路由分页；重库仍靠 `lazy-tools.js` 按需加载）；T-067 只登记技能分包与同步能力总目录，不改产品代码；T-068 只做阶段包最小切片（数学 4.4 一节麻雀、考试日估算、纯函数判定/调度与今日英雄区接入）；T-069 只做阶段作战台英雄位 WP-2（三支基线、五视角、四账本、stageView 偏好与响应式，不改一级导航），未做 WP-3 完整调度/定位引擎与内容工厂，未扩到其他科/其他节，不改题库全量、内核与契约大版本；T-065 只补 10 篇原文层并改架构，未补新增 44 篇注译/句式/朗读；不改考纲口径与基底/音频；不打包、不部署、不覆盖 `D:\\Apps\\守中致通`、不动用户数据、不改手机版、不 `git add -A`。',
    '- **未做**：T-066 只做巧传成范面板静态拆分与架构闸门守卫（未改点击按需加载 DOM 的路由分页；重库仍靠 `lazy-tools.js` 按需加载）；T-067 只登记技能分包与同步能力总目录，不改产品代码；T-068 只做阶段包最小切片（数学 4.4 一节麻雀、考试日估算、纯函数判定/调度与今日英雄区接入）；T-069 只做阶段作战台英雄位 WP-2（三支基线、五视角、四账本、stageView 偏好与响应式，不改一级导航）；T-070 只做调度引擎 v1（独立纯函数 Stage+Mastery+Review+Capacity→todayPlan、stage-pack 委托与 today 两处接入），不接新数据源、不做推荐算法，未做 WP-4 内容工厂与第一批 50 高频题修复，未扩到其他科/其他节，不改题库全量、内核与契约大版本；T-065 只补 10 篇原文层并改架构，未补新增 44 篇注译/句式/朗读；不改考纲口径与基底/音频；不打包、不部署、不覆盖 `D:\\Apps\\守中致通`、不动用户数据、不改手机版、不 `git add -A`。');
  s = must(s, '| 已用编号 | T-062 / ML-20261226-22；2026-12-26 T-064（ML-20261226-24）与 T-065（ML-20261226-25）、2026-12-27 T-066（ML-20261227-26）、T-067（ML-20261227-27）、T-068（ML-20261227-28）与 T-069（ML-20261227-29）同步更新 |',
    '| 已用编号 | T-062 / ML-20261226-22；2026-12-26 T-064（ML-20261226-24）与 T-065（ML-20261226-25）、2026-12-27 T-066（ML-20261227-26）、T-067（ML-20261227-27）、T-068（ML-20261227-28）、T-069（ML-20261227-29）与 T-070（ML-20261227-30）同步更新 |');
  s = must(s, '| 已定粒度 | 全工作台核心学习流程巡检与改革成果验收清单＋T-065 架构层升级与必背全文 60/60＋T-066 巧传成范 18 面板拆分＋T-067 技能分包与目录收口＋T-068 阶段包最小切片 WP-0＋T-069 阶段作战台英雄位 WP-2 同步：逐项试用入口/预期/证据/待确认项 |',
    '| 已定粒度 | 全工作台核心学习流程巡检与改革成果验收清单＋T-065 架构层升级与必背全文 60/60＋T-066 巧传成范 18 面板拆分＋T-067 技能分包与目录收口＋T-068 阶段包最小切片 WP-0＋T-069 阶段作战台英雄位 WP-2＋T-070 调度引擎 v1 WP-3 同步：逐项试用入口/预期/证据/待确认项 |');
  s = must(s, '| 已用词表 | 改革成果验收清单、验收入口、60 篇必背考查清单、60/60、模块契约 v2、单一源、实时架构总览、16 节点、28 闸门、巧传成范 18 面板拆分（panels/panel-*.js）、技能分包（dev-quality-kit 入 core-engineering）、能力总目录 413 条、阶段包最小切片、WP-0、reasonCode、自评不计、阶段作战台、WP-2、WB.StageConsole、五视角、四本小账本、三支基线、stageView、双核心基底、隔离临时档案、待用户确认 |',
    '| 已用词表 | 改革成果验收清单、验收入口、60 篇必背考查清单、60/60、模块契约 v2、单一源、实时架构总览、16 节点、28 闸门、巧传成范 18 面板拆分（panels/panel-*.js）、技能分包（dev-quality-kit 入 core-engineering）、能力总目录 413 条、阶段包最小切片、WP-0、reasonCode、自评不计、阶段作战台、WP-2、WB.StageConsole、五视角、四本小账本、三支基线、stageView、调度引擎 v1、WP-3、WB.ScheduleEngine、todayPlan、Stage+Mastery+Review+Capacity、R1_DUE_REVIEW／R2_RELEARN／R3_NEXT_STEP／R4_NEW_UNIT／R5_MIN_LOOP、deferred、容量 15 只放 R1、顺延不改掌握、双核心基底、隔离临时档案、待用户确认 |');
  s = must(s, '| 已定边界 | 在内＝Electron 巡检证据、验收清单、T-062/T-064/T-065/T-066/T-067/T-068/T-069 回执与 manifest、主线留痕；在外＝专项线/验收线文件、安装版、用户数据、打包部署 |',
    '| 已定边界 | 在内＝Electron 巡检证据、验收清单、T-062/T-064/T-065/T-066/T-067/T-068/T-069/T-070 回执与 manifest、主线留痕；在外＝专项线/验收线文件、安装版、用户数据、打包部署 |');
  s = must(s, '| 对齐声明 | 对齐用户「主线聚焦整个守中智通改革、实验室主要由专项线负责」「语文必背按全高中 60 篇，允许课标/权威古籍补录」「主线要在架构层有改动」「过期文件/路径指向/口径依赖清理」「成果 OK 后再更新守中致通」；T-068 以阶段包单一源、纯函数判定/调度与 hero 英雄区实读落地架构层小切口；T-069 以同一阶段包扩为学情页页级英雄区（五视角＋四账本＋stageView，不改一级导航）继续落整体/细节架构；不替用户拍板；不打包不部署不 `git add -A` |',
    '| 对齐声明 | 对齐用户「主线聚焦整个守中智通改革、实验室主要由专项线负责」「语文必背按全高中 60 篇，允许课标/权威古籍补录」「主线要在架构层有改动」「过期文件/路径指向/口径依赖清理」「成果 OK 后再更新守中致通」；T-068 以阶段包单一源、纯函数判定/调度与 hero 英雄区实读落地架构层小切口；T-069 以同一阶段包扩为学情页页级英雄区（五视角＋四账本＋stageView，不改一级导航）；T-070 以独立纯函数调度引擎（Stage+Mastery+Review+Capacity→todayPlan，容量 15 只放 R1、顺延不改掌握）继续落引擎层架构；不替用户拍板；不打包不部署不 `git add -A` |');
  return s;
});

const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes('| 已释放（2026-12-27 11:02） | PASS：T-070')) {
  const re = /\| ML-20261227-30 \|[^\n]*\| 已占用（2026-12-27 10:42） \| 写入中 \|/;
  if (!re.test(lock)) throw new Error('lock row T-070 not found');
  const newRow = '| ML-20261227-30 | 主线 T-070 WP-3 调度引擎 v1：新增 `src/schedule-engine.js`（WB.ScheduleEngine，schema workbench/schedule-engine/v1，版本 1.0.0）纯函数 todayPlan({stage, mastery, review, capacity, today})：Stage（units 或 slice）+ Mastery + Review（due/errors）+ Capacity（minutes 5—120、energy low/mid/high）→ items（1—2 件）＋R1_DUE_REVIEW／R2_RELEARN／R3_NEXT_STEP／R4_NEW_UNIT／R5_MIN_LOOP reasonCode＋deferred（CAPACITY 顺延）、reasonSummary；低精力或容量 ≤5 只排 1 件（有 R1 排 R1 否则 R5 最小闭环）；容量 <25 有 R1 只放 R1、无 R1 只放最高优先 1 件能装下任务；≥25 按 R1→R2→R3→R4 最多 2 件、装不下进 deferred；当前 unit 会则下一未会 unit 首任务出 R4，错题单元/要回炉出 R2；同输入同输出、不改输入与掌握；`stage-pack.js` 改委托引擎并保留证据统计/判定/天数与 exam/passLine 元数据；`today-start.js` 阶段包切片 pill 改「阶段包 · 调度引擎 v1」并按 it.unitId || p.unitId 进入、`stage-console.js` 今日执行标「今日执行 · 调度引擎 v1」并带 data-stage-engine；`index.html` 在 stage-pack 前加载 schedule-engine；`check-learning.mjs` 增 WP-3 11 断言夹具；不改双基底、不新增一级导航、不接新数据源、不做推荐算法、不打包/部署/安装版/用户数据 | 应用/src/schedule-engine.js（新）、应用/src/stage-pack.js、应用/src/today-start.js、应用/src/stage-console.js、应用/index.html、应用/scripts/check-learning.mjs、盘点/改革回执/T-070-WP3调度引擎v1/、收件箱/20261227-主线-WP3调度引擎v1/、台账/状态/接力台/总控台/锁表/流水/现在/更新日志/验收清单/工程现状/重启包/接手卡/上下文入口 | 同上 | 已释放（2026-12-27 11:02） | PASS：T-070 check-learning 58/0、verify-learning-loop 9/9、check-all 28/28、build-all 幂等 344 产物 b9ace6b73ae3、Electron 回归探针 13/13＋调度引擎探针 6/6（纯函数 schema/容量15只放R1/25两件/确定性/next R4、引擎加载/plan 委托、今日执行面板、总览阶段切片 pill/engine/2 按钮、点击进 lesson SX-4-4、0 错误）、合宪自检 PASS；不打包不部署不动安装版与用户数据 |';
  lock = lock.replace(re, newRow);
  fs.writeFileSync(lockPath, lock, 'utf8');
}

const ctlPath = path.join(root, '本地AGENTS/工作总线/总控台.md');
let ctl = fs.readFileSync(ctlPath, 'utf8');
if (!ctl.includes('T-070 / ML-20261227-30 落地')) {
  ctl += `\n\n> ${stamp} A 登记：主线 T-070 / ML-20261227-30 调度引擎 v1（WP-3）落地——新增 \`src/schedule-engine.js\`（WB.ScheduleEngine，schema \`workbench/schedule-engine/v1\`，版本 1.0.0）纯函数 todayPlan({stage, mastery, review, capacity, today})：Stage+Mastery+Review+Capacity → items（1—2 件）＋R1_DUE_REVIEW／R2_RELEARN／R3_NEXT_STEP／R4_NEW_UNIT／R5_MIN_LOOP＋deferred（CAPACITY）；低精力或容量 ≤5 只排 1 件（有 R1 排 R1 否则 R5 最小闭环）；容量 <25 有 R1 只放 R1、无 R1 只放最高优先 1 件；≥25 按 R1→R2→R3→R4 最多 2 件；当前 unit 会→下一 unit R4，错题/要回炉→R2；同输入同输出、顺延不改掌握；\`stage-pack.js\` 改委托引擎，\`today-start.js\` 与 \`stage-console.js\` 今日执行标「调度引擎 v1」并按任务 unitId 进入；check-learning 58/0、verify-learning-loop 9/9、check-all 28/28、build-all 幂等 344 产物 b9ace6b73ae3、Electron 回归 13/13＋调度引擎探针 6/6（pageErrors/consoleErrors 0）、合宪自检 PASS；ML-20261227-30 已释放；不打包不部署不动安装版与用户数据。等待用户审阅 T-065/T-066/T-068/T-069/T-070 与验收清单，OK 后更新守中致通；主线下一棒候选 WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94。`;
  fs.writeFileSync(ctlPath, ctl, 'utf8');
}

const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.includes('T-070 落地：')) {
  const rows = [
    { event: 'mainline-fix-landed', by: '主线(A 总控与施工)', ts,
      summary: 'T-070 WP-3 调度引擎 v1 落地：新增 src/schedule-engine.js（WB.ScheduleEngine，schema workbench/schedule-engine/v1，版本 1.0.0）纯函数 todayPlan({stage,mastery,review,capacity,today})：Stage（units 或 slice）+Mastery+Review（due/errors）+Capacity（minutes 5—120、energy low/mid/high）→items（1—2 件）＋R1_DUE_REVIEW/R2_RELEARN/R3_NEXT_STEP/R4_NEW_UNIT/R5_MIN_LOOP reasonCode＋deferred（CAPACITY）+reasonSummary；低精力或容量≤5 只排 1 件（有 R1 排 R1 否则 R5 最小闭环）；容量<25 有 R1 只放 R1、无 R1 只放最高优先 1 件能装下任务；≥25 按 R1→R2→R3→R4 最多 2 件；当前 unit 会→下一未会 unit 首任务 R4，错题单元/要回炉→R2；同输入同输出、不改输入、顺延不改掌握；stage-pack.js 改委托引擎并保留 evidenceStats/judge/daysUntil 与 exam/passLine 元数据、opts.review 透传；today-start.js pill「阶段包 · 调度引擎 v1」、按 it.unitId || p.unitId 进入、meta 顺延不记失败不改掌握、data-stage-engine；stage-console.js「今日执行 · 调度引擎 v1」并带 data-stage-engine；index.html 在 stage-pack 前加载 schedule-engine；check-learning.mjs 增 WP-3 11 断言夹具至 58/0；verify-learning-loop 9/9 PASS；check-all 28/28 PASS；build-all -VerifyIdempotent 16 节点幂等 PASS（344 产物 b9ace6b73ae3）；Electron 回归探针 13/13＋调度引擎探针 6/6 PASS（纯函数 schema/容量15只放R1/25两件/确定性/next R4、引擎加载/plan 委托、今日执行面板、点击进 lesson SX-4-4、总览阶段切片 pill/2按钮、pageErrors/consoleErrors 0）；不打包不部署不动安装版与用户数据' },
    { event: 'mainline-write-token-release', by: '主线(A 总控与施工)', ts,
      summary: '释放 ML-20261227-30；留痕 收件箱/20261227-主线-WP3调度引擎v1/ 与 盘点/改革回执/T-070-WP3调度引擎v1/；停点=T-044..T-070已落地，ML-20261226-04..25、ML-20261227-26..30已释放，check-all 28/28 PASS；等用户审阅 T-065/T-066/T-068/T-069/T-070 成果与验收清单，OK 后再更新守中致通；主线下一棒候选 WP-4 第一批 50 高频题修复（内容工厂首单）／新增 44 篇注译/句式/朗读分批／U-94' }
  ];
  if (!flow.endsWith('\n')) flow += '\n';
  flow += rows.map((x) => JSON.stringify(x)).join('\n') + '\n';
  fs.writeFileSync(flowPath, flow, 'utf8');
}
console.log('DOCS_SYNCED_T070');