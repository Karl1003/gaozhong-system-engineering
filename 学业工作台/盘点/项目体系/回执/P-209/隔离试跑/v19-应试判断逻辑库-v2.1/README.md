# v19 应试判断逻辑库 v2.1.2（v32 审定修订回写 + 抽检回修）

- 版本：v2.1.2（schema 仍为 `p209/exam-judgment-library/v2.1`）
- 目录：`回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/`
- 打开：直接双击 `index.html`（离线单文件，无外链、无 fetch/XHR）
- 状态：正式源（P-209 应试专项判断逻辑库）；`reviewStatus` 仍为草案，须经教师审定后才写“已过关”；不部署、不打包

## 这版做了什么（v2.1.1 → v2.1.2）

1. **v32 审定修订回写**：新增 `audit-patch.mjs` + `audit-patch.json`（schema `p209/judgment-audit-patch/v1`，924 条 edits，来源 `隔离试跑/修订候选-v32`，依据 `审定-v1` 台账 ai.fix）。
   - `build.mjs` 生成四层卡片后、优先队列前调用 `applyAuditPatch({typeCards,knowledgeCards,compositeCards,questionCards})`：按卡号建索引，`before` 必须逐字相等，已等于 `after` 的计 `alreadyApplied` 跳过（物理复合卡与物理判断卡同源，改一处会同步变化）。
   - 本轮 `applied=921 / alreadyApplied=3 / cardsTouched=196`；按类：硬伤修复 651、表述修复 270；按层：knowledgeCards 889、compositeCards 4、questionCards 28。
   - **抽检回修**（2027-01-01 组 A no16）：`P206-EXAM-0321` 最值点相位方程漏最低点支，8 个叶子（sentenceParts.judge、steps[1]、think、basis、basisParts.keyStep、basisParts.criterion、sentence、logic.criterion）`after` 改为「最值点处 ωx+φ=π/2+kπ（k∈Z：最高点取 π/2+2kπ，最低点取 3π/2+2kπ）」。
2. **物理正式判断卡同源升 v1.0.2**：物理判断卡回写 13 条后重建为 `v1.0.2`（json SHA-256 `88f81e1875fb19ad0dd02f0bab40d6cd489d555de25d5b3ce501751acec5a537`），本库 4 张物理题型卡与 7 张物理复合卡随之同步（CP-WL-03 basis[0]、CP-WL-07 think 两处随源变化）。
3. **v26 统一模型层同步**：v26 回写 155 条（124 卡）后重建（version 仍 `v2.0-unified-164`，SHA-256 `f4742a02c74720816ad086c4ddc3f1a5016a8b7f6f1c5bdcc2c26a9c28f213d7`）。
4. **页面与验收同步**：页头/总纲/页脚拆出 `v2.1.2` 段并保留 `v2.1.1` 段；`priority-patch.mjs` PACKAGE_VERSION 与 `verify.mjs` 版本断言改 `v2.1.2`；运行态 36/36 通过。

## 计数（构建实测）

| 层 | 数量 | 状态 |
|---|---:|---|
| 题型判断卡 | 30 | 30/30 含题型边界、三句判据、判定链；物理 4 张同源正式物理判断卡 v1.0.2 |
| 考点考法卡 | 825 | 825/825 含对比边界、三句判据、判定链；`keyStep` 缺失 0 |
| 复合考法卡 | 51 | 51/51 含接口边界、三句判据、判定链；五科 44 张挂 92/149 真题 + 物理 7 张同源正式物理判断卡 |
| 真题判断卡 | 149 | 149/149 含 4 工具选项、3 错项排除、三句判据 |
| 判断链覆盖 | 1,055/1,055 | 题型 30 + 考点 825 + 复合 51 + 真题 149 |
| 物理结构索引 | 15 | 含第 7 题；题级判断卡与方法卡见正式「物理15题判断卡-v1」v1.0.2 与 v32 正式方法卡源 |
| 对比边界 | 935 组 | 825 张覆盖；110 张两组对比 |
| 工具选项/错项排除 | 596 / 447 | 149 题 × 4 选项 / × 3 错项 |

按科：考点考法卡 数学 76 / 化学 15 / 生物 251 / 语文 46 / 英语 68 / 物理 363 / 未分科 6；真题卡 数学 19 / 化学 19 / 生物 22 / 英语 67 / 语文 22。

## 验收命令与结果

```powershell
cd "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v19-应试判断逻辑库-v2.1"
node build.mjs
node verify.mjs
```

- 构建：`P209_V19_LOGIC_LIBRARY_BUILD_PASS knowledge=825 types=30 composite=51 questions=149 linked=92/149 physicsIndexed=15 contrast=825/825 toolExclusions=149/149 judgment=1055/1055`
- 构建检查 31 项全绿；`auditPatch = { edits: 924, applied: 921, alreadyApplied: 3, cardsTouched: 196, byKind: { 硬伤修复: 651, 表述修复: 270 }, byLayer: { knowledgeCards: 889, compositeCards: 4, questionCards: 28 } }`；`priorityPatch = { knowledgeReplacements: 153, replacedCards: 18, keyStepFilled: 13, keyStepRemaining: 0 }`
- 运行态：`P209_V19_LOGIC_LIBRARY_VERIFY_PASS 36/36`，0 pageerror / 0 console error / 0 远程请求；6 张截图落盘。
- 产物指纹（2027-01-01 抽检回修后重建）：
  - `data/应试判断逻辑库.json` 6,306,155 B，SHA-256 `79f313a8523937016eb5d8a958b782545910e295c83cc3e5f54c9821928f9737`
  - `index.html` 5,637,798 B，SHA-256 `e614752489ff95e2e452bb149f99c8877c05555374f52a0097882a46331a41b6`

## 文件

- `build.mjs`：构建全库（825 考点 + 30 题型 + 51 复合 + 149 真题 + 15 物理索引），生成 JSON 与单文件 HTML。
- `audit-patch.mjs` / `audit-patch.json`：v32 审定修订表（924 条 edits；924 条中 921 条实际打补丁、3 条 alreadyApplied）。
- `priority-patch.mjs`：v2.1.1 优先队列修订表（18 张考点卡措辞替换 + 13 张 `keyStep` 回填）。
- `verify.mjs`：静态断言 + Edge headless CDP 运行态 36 断言 + 6 张截图 + `evidence/runtime-evidence.json`。
- `data/补编/{步骤补全-13.json,题型判断卡.json,复合考法卡.json}`：既有补编源（物理题型/复合由构建时以正式物理判断卡替换）。
- `data/应试判断逻辑库.json`、`index.html`、`build-report.json`、`evidence/`、`README.md`。

## 边界与仍缺

- 本目录是 P-209 隔离试跑正式源；不改 `应用/`、`content/`、`法/`、`项目总表.json`、`P-200` 文件。
- 825 张考点卡、30 张题型卡、51 张复合卡仍属规则抽取与改写草案：结构齐全，语义须六科教师逐条审定，不能当定稿。
- 物理 15 题题级判断卡与方法卡的正式源分别为 `物理15题判断卡-v1`（v1.0.2）与 `v32-物理方法卡补齐`（15 张）；本库只并入结构索引、4 张题型卡与 7 张复合卡。
- 英语听力 20 题缺真实音频；语文 150:00、化学/生物 75:00 待核；这些挂账不在本轮范围。
- 抽检 45 条遗留 16 条「有疑问」（多为同卡其他叶残留旧表述/旧互斥路由）与 pending 62 张，均已转单挂账，见 `回执/P-209/20270101-应试专项冲刺-v32回写与抽检v1.15.md`。
