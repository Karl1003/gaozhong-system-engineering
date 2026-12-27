import fs from 'node:fs';
const R = 'E:/高中系统工程/';
function read(p) { return fs.readFileSync(R + p, 'utf8'); }
function write(p, s) { fs.writeFileSync(R + p, s, 'utf8'); }
function rep(p, oldS, newS, min = 1) {
  const s = read(p);
  const parts = s.split(oldS);
  if (parts.length - 1 < min) throw new Error(`NOT FOUND in ${p}: ${oldS.slice(0, 80)} (found ${parts.length - 1})`);
  write(p, parts.join(newS));
}
function append(p, s) { write(p, read(p).replace(/\s*$/, '\n') + s); }

// 1. 现在.md
{
  const p = '本地AGENTS/现在.md';
  let s = read(p);
  s = s.replace('# 现在 · 2026-12-26 · 6.0.1-M5D178', '# 现在 · 2026-12-27 · 6.0.1-M5D178');
  const t067 = '- **2026-12-27 · 技能分包与目录收口（T-067）**：把并行线新建的 `dev-quality-kit` 正式登记进 `本地AGENTS/skill-packs.json` 的 `core-engineering` 核心工程包（14→15 项，清单 updated 2026-12-27），同步 `build_capability_catalog.py` 与 `能力总目录.md/.csv`（项目技能 37→38、总条目 412→413），`platform-skill-router` 描述同步；`check-engineering-contract` **PASS 100/0**，`check-all` **28 项 28/28 PASS**（清掉原唯一 FAIL）；不改产品代码、不打包不部署不动安装版与用户数据。';
  s = s.replace('## 刚做完（只留最近三条，历史见 `学业工作台/更新日志.md`）\n\n', '## 刚做完（只留最近三条，历史见 `学业工作台/更新日志.md`）\n\n' + t067 + '\n');
  s = s.split('\n').filter((line) => !line.startsWith('- **2026-12-26 · 语文必背 60 篇全文层补齐（T-064）**')).join('\n');
  s = s.replace('T-044～T-066 已落地，最新 T-066 完成**巧传成范子站 18 面板拆分（U-99 收口，index 225.5KB→28.9KB，架构闸门 29 项）**；前承 T-065 架构层升级（模块契约 v2／视图与槽位单一源／实时架构总览）＋语文必背 60/60。', 'T-044～T-067 已落地，最新 T-067 完成**技能分包与目录收口（dev-quality-kit 入核心工程包，check-all 28/28 PASS）**；前承 T-066 巧传成范子站 18 面板拆分（U-99 收口，index 225.5KB→28.9KB，架构闸门 29 项）与 T-065 架构层升级（模块契约 v2／视图与槽位单一源／实时架构总览）＋语文必背 60/60。');
  s = s.replace('下一步：用户审阅 T-065/T-066 架构层改动与验收清单；若用户认为架构改动仍不足，下一棒按架构层继续加码，候选为新增 44 篇注译/句式/朗读分批、U-94、架构层下一切口等（开工先登记写令牌）。', '下一步：用户审阅 T-065/T-066 架构层改动与验收清单；主线下一棒按用户架构反馈继续加码，候选为架构层下一切口、新增 44 篇注译/句式/朗读分批、U-94 等（开工先登记写令牌）。');
  s = s.replace(/^\| 主线改革接力 \|.*$/m, '| 主线改革接力 | 进行中 | T-044～T-067 已落地；等待用户对 T-065/T-066 架构成果与改革成果验收清单确认；主线下批候选：架构层继续加码（按用户反馈）／新增 44 篇注译句式朗读分批／U-94；实验室单点交专项线；验收线复核 T-051～T-067；T-067 已把 `dev-quality-kit` 登记进 `skill-packs.json`，`check-all` 28/28 PASS，原 1 项 FAIL 已清 |');
  write(p, s);
}

// 2. 重启包.md
{
  const p = '本地AGENTS/重启包.md';
  let s = read(p);
  s = s.replace(/^\| 最新验证 \|.*$/m, '| 最新验证 | T-067 基线：`check-engineering-contract` PASS 100/0（`dev-quality-kit` 已归入 `core-engineering` 核心工程包，项目技能 38/38 全部入包）；`check-all` 28 项 **28/28 PASS**（原唯一契约项 FAIL 已清）；`check-architecture` 29/0、`check-modules` 五项 5/5＋体系化缺口 0＋工程化 16 节点/28 闸门、`check-generated` 16/0、`check-learning` 55/0、`check-connect`/`check-policy`/`check-usability` PASS、`check-policy` 语文必背 60 篇全文 60/60、`check-bases`/`check-sound`/`check-contrast` PASS；`build-all -VerifyIdempotent -SkipChecks` T-066 基线 16 节点＋幂等 PASS（344 产物 e77b8e8f3952，本轮未改构建输入）；`build-all -VerifyIdempotent` 以当次输出为准 |');
  s = s.replace(/^\| 主线焦点 \|.*$/m, '| 主线焦点 | 三线制改革主线 **T-044～T-067** 已落地（T-067 技能分包与目录收口：`dev-quality-kit` 入 `core-engineering`、能力总目录 413 条/项目技能 38、`check-all` 28/28 PASS；T-066 巧传成范 18 面板拆分收口 U-99：index 225.5KB→28.9KB、`site/panels/panel-*.js` 18 片段、架构闸门 29 项；前承 T-065 架构层升级：模块契约 v2 56/56、视图注册与面板槽位单一源、法依程式实时架构总览、16 构建节点、28 项闸门；语文必背 60 篇全文 60/60；前承基底与配乐保留基线、工程清理、H 组助手、K-01/LAB 建模与契约、滴定会话真值、全工作台口径对齐、核心流程巡检与验收清单 10 组全过、过期指向与碎屑清理第三轮）；U-100 P0–P5 已收口；Windows 桌面版 6.0.0 已安装，用户按验收清单确认 OK 后重建 6.0.1 安装包并覆盖旧版（数据目录不动），本轮不打包不部署不覆盖 |');
  s = s.replace(/^\| 下一步 \|.*$/m, '| 下一步 | 用户审阅 T-065/T-066 架构层成果与 `学业工作台/盘点/改革成果验收清单-20261226.md`（OK 后更新守中致通）；T-067 已收尾（`skill-packs.json` 与能力总目录同步，`check-all` 28/28 PASS）；主线下一棒按用户架构反馈继续加码，候选：架构层下一切口／新增 44 篇注译/句式/朗读分批／U-94；专项线/验收线各自补 manifest 与复核 |');
  s = s.replace(/^2\. \*\*主线下一棒.*$/m, '2. **主线下一棒（按用户架构反馈选）**：候选为架构层下一切口／新增 44 篇注译/句式/朗读分批／U-94；开工时按 ready 与无阻塞判据选其一并登记写令牌。T-067 已收尾（`dev-quality-kit` 登记进 `core-engineering`、能力总目录同步、`check-all` 28/28 PASS）；前承 T-066 巧传成范 18 面板拆分与 T-065 架构契约 v2 及全文 60/60。');
  s = s.replace(' "focus": "三线制主线 T-044～T-066 落地（T-066 巧传成范 18 面板拆分收口 U-99、架构闸门 29 项；前承 T-065 架构层升级：模块契约 v2 56/56、视图注册与面板槽位单一源、法依程式实时架构总览、16 构建节点、28 项闸门；语文必背 60 篇全文 60/60；前承基底与配乐保留基线、工程清理、H 组助手、K-01/LAB 建模与契约、滴定会话真值、全工作台口径对齐、核心流程巡检与验收清单 10 组全过、过期指向与碎屑清理第三轮）；改革成果验收清单已同步 T-065，待用户确认，OK 后再更新守中致通",', ' "focus": "三线制主线 T-044～T-067 落地（T-067 技能分包与目录收口：dev-quality-kit 入 core-engineering、能力总目录 413 条/项目技能 38、check-all 28/28 PASS；T-066 巧传成范 18 面板拆分收口 U-99、架构闸门 29 项；前承 T-065 架构层升级：模块契约 v2 56/56、视图注册与面板槽位单一源、法依程式实时架构总览、16 构建节点、28 项闸门；语文必背 60 篇全文 60/60；前承基底与配乐保留基线、工程清理、H 组助手、K-01/LAB 建模与契约、滴定会话真值、全工作台口径对齐、核心流程巡检与验收清单 10 组全过、过期指向与碎屑清理第三轮）；改革成果验收清单已同步 T-066，待用户确认，OK 后再更新守中致通",');
  s = s.replace(' "verified": "check-all 27/28(1 FAIL=并行线dev-quality-kit契约项); check-architecture 29/0(含T-066巧传成范18面板5项契约); check-modules 5/5+体系化0缺口+工程化16节点/28闸门; check-generated 16/0; check-learning 55/0; check-policy FAIL0(必背60篇,全文60/60); check-sound PASS0(UI22/BGM29/朗读42/授权93); check-bases PASS; check-contrast 12/12; check-usability PASS; check-connect PASS; Electron 实测架构总览与语文必背60/60、巧传成范18面板与懒加载重库(HTTP+file://) PASS; build-all -VerifyIdempotent -SkipChecks 16节点+幂等PASS(344产物 e77b8e8f3952)",', ' "verified": "check-all 28/28 FAIL 0(含契约 100/0，dev-quality-kit 已入 core-engineering); check-architecture 29/0(含T-066巧传成范18面板5项契约); check-modules 5/5+体系化0缺口+工程化16节点/28闸门; check-generated 16/0; check-learning 55/0; check-policy FAIL0(必背60篇,全文60/60); check-sound PASS0(UI22/BGM29/朗读42/授权93); check-bases PASS; check-contrast 12/12; check-usability PASS; check-connect PASS; Electron 实测架构总览与语文必背60/60、巧传成范18面板与懒加载重库(HTTP+file://) PASS; build-all -VerifyIdempotent -SkipChecks 16节点+幂等PASS(344产物 e77b8e8f3952)",');
  s = s.replace(' "next": ["用户审阅 学业工作台/盘点/改革成果验收清单-20261226.md（已同步 T-065/T-066 架构层、巧传成范 18 面板与必背 60/60），OK 后重建 6.0.1 桌面安装包并覆盖 D:\\\\Apps\\\\守中致通（数据目录不动）", "主线下一棒按用户架构反馈继续加码，候选：新增 44 篇注译/句式/朗读分批／U-94／架构层下一切口（U-99 已关；开工先登记写令牌）", "新增 44 篇注译/句式/朗读是否排下一批待用户确认；专项线/验收线各自补 manifest 与复核；U-90/U-91/U-87/U-94 按用户主题推进（U-99 已完）", "并行线 dev-quality-kit 未入 skill-packs.json 致 check-all 契约项 1 FAIL，待其登记后复跑"],', ' "next": ["用户审阅 学业工作台/盘点/改革成果验收清单-20261226.md（已同步 T-066/T-067），OK 后重建 6.0.1 桌面安装包并覆盖 D:\\\\Apps\\\\守中致通（数据目录不动）", "主线下一棒按用户架构反馈继续加码，候选：架构层下一切口／新增 44 篇注译/句式/朗读分批／U-94（U-99 已关；开工先登记写令牌）", "新增 44 篇注译/句式/朗读是否排下一批待用户确认；专项线/验收线各自补 manifest 与复核；U-90/U-91/U-87/U-94 按用户主题推进（U-99 已完）"],');
  write(p, s);
}

// 3. 接手卡.json
{
  const p = '本地AGENTS/接手卡.json';
  const j = JSON.parse(read(p));
  j.desc = j.desc.replace('2026-12-26 三线制改革主线 T-044～T-066 已落地', '2026-12-26 三线制改革主线 T-044～T-067 已落地');
  j.desc = j.desc.replace('；主线下一棒按用户架构反馈继续加码，候选为新增 44 篇注译/句式/朗读分批、U-94、架构层下一切口。', '；T-067 完成技能分包与目录收口（dev-quality-kit 登记进 skill-packs.json 的 core-engineering，能力总目录项目技能 38/总条目 413，check-all 28/28 PASS）；主线下一棒按用户架构反馈继续加码，候选为架构层下一切口、新增 44 篇注译/句式/朗读分批、U-94。');
  for (const n of j.n) {
    if (n.id === 'n2') {
      n.s = n.s.replace('T-044～T-066 已落地', 'T-044～T-067 已落地').replace('T-066 巧传成范 18 面板拆分收口 U-99', 'T-067 技能分包与目录收口（dev-quality-kit 入 core-engineering、能力总目录 413 条/项目技能 38、check-all 28/28 PASS）；T-066 巧传成范 18 面板拆分收口 U-99');
    }
    if (n.id === 'n4') n.s = n.s.replace('（28 项，FAIL 0 才交付；当前仅并行线 dev-quality-kit 未入 skill-packs.json 1 FAIL）', '（28 项，FAIL 0 才交付；当前 28/28 PASS，dev-quality-kit 已入 core-engineering）');
    if (n.id === 'n10') n.s = n.s.replace('T-044～T-066 已落地，改革成果验收清单已同步 T-066（架构层＋巧传成范 18 面板＋必背 60/60）待用户确认；下一棒候选：按用户架构反馈继续加码／新增 44 篇注译句式朗读分批／U-94／架构层下一切口（U-99 已关）。', 'T-044～T-067 已落地（T-067 技能分包与目录收口：dev-quality-kit 入 core-engineering、能力总目录 413 条、check-all 28/28 PASS），改革成果验收清单已同步 T-066/T-067 待用户确认；下一棒候选：按用户架构反馈继续加码／新增 44 篇注译句式朗读分批／U-94／架构层下一切口（U-99 已关）。');
  }
  write(p, JSON.stringify(j, null, 2) + '\n');
}

// 4. 工程现状.md
{
  const p = '本地AGENTS/工程现状.md';
  let s = read(p);
  s = s.replace('# 工程现状 · 6.0.1-M5D178（2026-12-26）', '# 工程现状 · 6.0.1-M5D178（2026-12-27）');
  s = s.replace('**2026-12-26 改革进展**：T-044～T-066 已落地（T-064 前 `check-all` 27 项 FAIL 0；T-065 更新为 28 项，仅并行线 `dev-quality-kit` 未入 `skill-packs.json` 1 FAIL）——', '**2026-12-26/27 改革进展**：T-044～T-067 已落地（T-064 前 `check-all` 27 项 FAIL 0；T-065 升 28 项；T-067 把 `dev-quality-kit` 登记进 `skill-packs.json` 的 `core-engineering` 并同步能力总目录，`check-all` 28/28 PASS）——');
  s = s.replace('**T-066 巧传成范 18 面板拆分（U-99 收口）**：`site/index.html` 225,501→28,877 字节，18 个 `.panel` 拆入 `site/panels/panel-*.js` 并在原脚本前按序装配，`check-architecture` 增 5 项至 29 项、`check-modules` 增防回落断言，Electron HTTP＋`file://` 实测 18 面板/17 tab 切换与懒加载重库全 PASS。', '**T-066 巧传成范 18 面板拆分（U-99 收口）**：`site/index.html` 225,501→28,877 字节，18 个 `.panel` 拆入 `site/panels/panel-*.js` 并在原脚本前按序装配，`check-architecture` 增 5 项至 29 项、`check-modules` 增防回落断言，Electron HTTP＋`file://` 实测 18 面板/17 tab 切换与懒加载重库全 PASS。**T-067 技能分包与目录收口**：`dev-quality-kit` 登记进 `本地AGENTS/skill-packs.json` 的 `core-engineering`（核心包 14→15），`build_capability_catalog.py` 补中文名并重生成 `能力总目录.md/.csv`（项目技能 37→38、总条目 412→413），`check-engineering-contract` PASS 100/0、`check-all` 28/28 FAIL 0。');
  s = s.replace('当前停点：T-044～T-066 已落地，等待用户审阅 T-065/T-066 架构成果与验收清单', '当前停点：T-044～T-067 已落地，等待用户审阅 T-065/T-066 架构成果与验收清单');
  s = s.replace('`check-all.ps1` 28 项（含 2026-12-26 T-065 新增 `check-architecture` 架构层单一源，T-066 后 29 项）', '`check-all.ps1` 28 项（当前 28/28 PASS；含 2026-12-26 T-065 新增 `check-architecture` 架构层单一源，`check-architecture` 29 项）');
  s = s.replace('项目技能 37 个（含五项原则 `principle-*`、`workbench-fx`、`workbench-bridge`、`workbench-content`、`workbench-evolve`、`workspace-upkeep`、`platform-skill-router` 等）；统一能力总目录 412 条（项目 37／平台 263／工作流 18／产品命令 41／插件 27／工作台 26）', '项目技能 38 个（含五项原则 `principle-*`、`workbench-fx`、`workbench-bridge`、`workbench-content`、`workbench-evolve`、`workspace-upkeep`、`platform-skill-router`、`dev-quality-kit` 等）；统一能力总目录 413 条（项目 38／平台 263／工作流 18／产品命令 41／插件 27／工作台 26）');
  s = s.replace('分包 6 组（核心 14 / 内容与学习 6 / 教材处理 3 / 平台资源线 6 / 质量原则 7 / 实验室 3，分组可重叠）', '分包 6 组（核心 15 / 内容与学习 6 / 教材处理 3 / 平台资源线 6 / 质量原则 7 / 实验室 3，分组可重叠；`all` 为全量快照）');
  write(p, s);
}

// 5. 上下文入口.md
{
  const p = '本地AGENTS/上下文入口.md';
  let s = read(p);
  s = s.replace('2026-12-26 三线制改革主线 **T-044～T-066** 已落地', '2026-12-26/27 三线制改革主线 **T-044～T-067** 已落地');
  s = s.replace('T-066 巧传成范 18 面板拆分（U-99 收口：index 225.5KB→28.9KB，18 个 `site/panels/panel-*.js`，架构闸门 29 项），并清掉过期 v1 契约与旧解析依赖；', 'T-066 巧传成范 18 面板拆分（U-99 收口：index 225.5KB→28.9KB，18 个 `site/panels/panel-*.js`，架构闸门 29 项）、T-067 技能分包与目录收口（`dev-quality-kit` 入 `core-engineering`、能力总目录 413 条/项目技能 38、`check-all` 28/28 PASS），并清掉过期 v1 契约与旧解析依赖；');
  s = s.replace('`本地AGENTS/.skills/`（37 个；', '`本地AGENTS/.skills/`（38 个；');
  s = s.replace('| 能力总目录（412 条） | 找不到用哪个技能/工作流/插件时先搜 `本地AGENTS\\能力总目录.md` 或跑 `platform-skill-router`；含项目技能 37、平台技能 263', '| 能力总目录（413 条） | 找不到用哪个技能/工作流/插件时先搜 `本地AGENTS\\能力总目录.md` 或跑 `platform-skill-router`；含项目技能 38、平台技能 263');
  s = s.replace('**U-99（开）巧传成范子站拆分**', '**U-99（完，T-066）巧传成范子站拆分**');
  write(p, s);
}

// 6. 验收清单
{
  const p = '学业工作台/盘点/改革成果验收清单-20261226.md';
  let s = read(p);
  s = s.replace('用户逐项试用 T-044～T-066 已落地的改革成果', '用户逐项试用 T-044～T-067 已落地的改革成果');
  s = s.replace('2026-12-27 T-066 同步巧传成范 18 面板拆分）。', '2026-12-27 T-066 同步巧传成范 18 面板拆分、T-067 同步技能分包与目录收口）。');
  s = s.replace('架构口径为模块契约 v2（56/56）、视图/面板槽位单一源、构建 16 节点、闸门 28 项；', '架构口径为模块契约 v2（56/56）、视图/面板槽位单一源、构建 16 节点、闸门 28 项；项目技能分包口径为 38 个技能全部入包（`dev-quality-kit` 归入核心工程包），能力总目录 413 条；');
  s = s.replace('`check-all` 28 项中 27 项 PASS、1 项 FAIL 来自并行线 19:45 后新建的 `dev-quality-kit` 技能尚未登记进 `skill-packs.json`（契约项，非本产品代码回归；主线不代改并行线技能）。', '`check-all` 28 项 **28/28 PASS**（`dev-quality-kit` 已由 T-067 登记进 `skill-packs.json` 的 `core-engineering`，契约 100/0，原 1 项 FAIL 已清）。');
  s = s.replace('1. **总体现收结论**', '1. **总体验收结论**');
  s = s.replace('1. **总体验收结论**：以上 T-044～T-065 的改革成果', '1. **总体验收结论**：以上 T-044～T-067 的改革成果');
  s = s.replace('7. **考试日期**：等学校正式通知后，请把实际考试日期/窗口告知主线；在此之前首屏保留「估算 2027-01-25（待学校通知）」。', '7. **考试日期**：等学校正式通知后，请把实际考试日期/窗口告知主线；在此之前首屏保留「估算 2027-01-25（待学校通知）」。\n8. **T-067 技能分包收口**：`dev-quality-kit` 已登记进核心工程包，能力总目录同步为 413 条/项目技能 38，`check-all` 28/28 PASS；请确认是否认可这一契约与目录收口。');
  s = s.replace('- **验收线状态**：验收线已复核 T-060、T-061 通过；T-062～T-065 在途待复核（T-065 为最新架构层＋必背 60/60）。', '- **验收线状态**：验收线第 19 批复核 T-062～T-065 通过；T-066/T-067 在途待复核（T-065 为架构层＋必背 60/60，T-066 为巧传成范拆分，T-067 为技能分包收口）。');
  s = s.replace('- **并行线在途**：`本地AGENTS/.skills/dev-quality-kit` 与 `本地AGENTS/工具/dev-kit` 为 2026-12-26 19:45 后并行线新增未跟踪文件，尚未登记进 `本地AGENTS/skill-packs.json`，因此 `check-all` 的「契约」项报 1 FAIL；其余 27 项 PASS，产品代码检查与闸门无回归。主线不代改该技能，待并行线登记后复跑。', '- **技能分包已收口（T-067）**：`dev-quality-kit` 已由 T-067 登记进 `本地AGENTS/skill-packs.json` 的 `core-engineering` 核心工程包（14→15），`build_capability_catalog.py` 与 `能力总目录.md/.csv` 同步（项目技能 38、总条目 413），`check-engineering-contract` PASS 100/0、`check-all` 28/28 PASS；不再有原先的契约项 1 FAIL。');
  s = s.replace('T-066 只做巧传成范面板静态拆分与架构闸门守卫（未改点击按需加载 DOM 的路由分页；重库仍靠 `lazy-tools.js` 按需加载）；', 'T-066 只做巧传成范面板静态拆分与架构闸门守卫（未改点击按需加载 DOM 的路由分页；重库仍靠 `lazy-tools.js` 按需加载）；T-067 只登记技能分包与同步能力总目录，不改产品代码；');
  s = s.replace('| 已用编号 | T-062 / ML-20261226-22；2026-12-26 T-064（ML-20261226-24）与 T-065（ML-20261226-25）、2026-12-27 T-066（ML-20261227-26）同步更新 |', '| 已用编号 | T-062 / ML-20261226-22；2026-12-26 T-064（ML-20261226-24）与 T-065（ML-20261226-25）、2026-12-27 T-066（ML-20261227-26）与 T-067（ML-20261227-27）同步更新 |');
  s = s.replace('＋T-066 巧传成范 18 面板拆分同步：', '＋T-066 巧传成范 18 面板拆分＋T-067 技能分包与目录收口同步：');
  s = s.replace('巧传成范 18 面板拆分（panels/panel-*.js）、双核心基底', '巧传成范 18 面板拆分（panels/panel-*.js）、技能分包（dev-quality-kit 入 core-engineering）、能力总目录 413 条、双核心基底');
  s = s.replace('T-062/T-064/T-065/T-066 回执与 manifest', 'T-062/T-064/T-065/T-066/T-067 回执与 manifest');
  write(p, s);
}

// 7. 接力台.md
{
  const p = '学业工作台/盘点/改革接力台/接力台.md';
  let s = read(p);
  const line = '> **2026-12-27 09:00 主线更新**：技能分包与目录收口（T-067 / ML-20261227-27）——`dev-quality-kit` 登记进 `本地AGENTS/skill-packs.json` 的 `core-engineering` 核心工程包（14→15），`build_capability_catalog.py` 补中文名并重生成 `能力总目录.md/.csv`（项目技能 37→38、总条目 412→413），`platform-skill-router` 描述同步；`check-engineering-contract` PASS 100/0、`check-all` 28 项 **28/28 PASS**（清掉原唯一 FAIL）；不改产品代码、不打包不部署不动安装版与用户数据。';
  const marker = '> **唯一期末事实源**：';
  if (!s.includes(marker)) throw new Error('接力台 marker missing');
  s = s.replace(marker, line + '\n' + marker);
  write(p, s);
}

// 8. 状态-主线.md
{
  const p = '学业工作台/盘点/改革接力台/状态-主线.md';
  const lines = [
    '',
    '---',
    '',
    '## 2026-12-27 09:00 · 技能分包与目录收口（T-067，ML-20261227-27）',
    '',
    '- **背景**：T-066 交付后 `check-all` 28 项仍有唯一 1 项 FAIL：并行线 2026-12-26 19:45 后新建的 `本地AGENTS/.skills/dev-quality-kit` 未登记进 `本地AGENTS/skill-packs.json`，契约项报「项目技能均已归入分包：dev-quality-kit」。验收线注明等并行线/MainAgent 登记；本包由主线按全工作台契约收口处理。',
    '- **登记分包**：`本地AGENTS/skill-packs.json` 的 `core-engineering` 加入 `dev-quality-kit`（核心包 14→15），清单 `updated` 改 2026-12-27；项目技能 38 个全部入包、无多余条目。',
    '- **目录同步**：`本地AGENTS/工具/build_capability_catalog.py` 的 `PROJECT_NAMES` 补「开发质量工具箱」中文名与别名，重生成 `本地AGENTS/能力总目录.md/.csv`（项目技能 37→38、总条目 412→413）；`platform-skill-router/SKILL.md` 描述计数同步。',
    '- **文档同步**：`现在.md`、`工程现状.md`、`上下文入口.md`、`重启包.md`、`接手卡.json`、`决策台账.md`、`更新日志.md`、`规划/治理索引.md`、`盘点/改革成果验收清单-20261226.md`、`文件与分工-主线整理-20261226.md`、`改革执行台账-20261224.md` 同步 T-067 与 38/413 口径。',
    '- **验证**：`python scripts/check-engineering-contract.py` **PASS 100 / FAIL 0**（两项分包检查 PASS）；`check-modules` PASS（五项 5/5＋体系化缺口 0＋工程化 16 节点/28 闸门）；`check-all.ps1` **28 项 28/28 PASS（FAIL 0）**；未改产品代码，未重跑 `build-all`（无构建输入变化），T-066 的 16 节点幂等基线 344 产物 `e77b8e8f3952` 不变。',
    '- **边界**：只改技能分包清单、目录生成器/生成物与主线文档；不改产品代码与考核口径；不动基底/音频、安装版、用户数据、手机版；不打包不部署；未 `git add -A`。',
    '- **留痕**：`盘点/改革回执/T-067-技能分包收口/`（backup、patch_skill_packs.mjs、check-contract/check-modules/check-all 日志）；`收件箱/20261227-主线-技能分包收口/`（交付回执、manifest）。',
    '',
    '停点：T-044～T-067 已落地；ML-20261226-04～25、ML-20261227-26、ML-20261227-27 已释放；`check-all` 28/28 PASS；等待用户审阅 T-065/T-066 架构成果与验收清单确认，OK 后再更新守中致通；下一棒按用户架构反馈继续加码（候选：架构层下一切口／新增 44 篇注译/句式/朗读分批／U-94）；主线聚焦整个守中智通改革，不领实验室单点包；验收线待复核 T-051～T-067。',
  ];
  append(p, lines.join('\n') + '\n');
}

// 9. 文件与分工
{
  const p = '学业工作台/盘点/改革接力台/文件与分工-主线整理-20261226.md';
  let s = read(p);
  s = s.replace('（T-060／T-061 已复核通过；T-062～T-066 在途未判）', '（T-060／T-061 已复核通过；第 19 批复核 T-062～T-065 通过；T-066／T-067 在途待复核）');
  s = s.replace('主线下一棒：T-066 巧传成范 18 面板拆分', '主线下一棒：T-067 技能分包与目录收口（`dev-quality-kit` 入 core-engineering、能力总目录 413 条/项目技能 38、`check-all` 28/28 PASS）已收尾；前承 T-066 巧传成范 18 面板拆分');
  s = s.replace('下一棒按用户架构反馈继续加码（候选：新增 44 篇注译/', '下一棒按用户架构反馈继续加码（候选：架构层下一切口／新增 44 篇注译/');
  s = s.replace('| 已用编号 | T-065 / ML-20261226-25；写令牌 ML-20261226-04～25 已释放；下一棒待用户反馈后登记 |', '| 已用编号 | T-067 / ML-20261227-27；写令牌 ML-20261226-04～25、ML-20261227-26～27 已释放；下一棒按用户架构反馈后登记 |');
  write(p, s);
}
console.log('docs synced');