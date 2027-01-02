# 信号卡第 5 层候选（signalCards v0.1.0-draft）

> 候选工程，**不是正式 v19**。本目录由 `隔离试跑/v19-应试判断逻辑库-v2.1/`（v2.1.3）整体复制后只做增量修改；正式 v19、v26、v2-split、互通与状态/回执文件均未改动，未 git 提交，未部署打包。
>
> 用户裁定（2027-01-02）：「批准以独立层 signalCards 加入 v19（5 张新建卡先标草案·未审定，3 个别名只补索引，不改四层计数）；同步 verify/页面/互通，先候选过门禁后正式，版本独立标注。」

## 1. 这是什么

在 v19 四层判断库（knowledge 825 / types 30 / composite 51 / questions 149，判断链覆盖 1,055）之外，新增**独立顶层第 5 层 `signalCards`**：

- **5 张新建命题信号卡**：内容逐字来自 v33 审阅并通过的并入候选 v1.0（`../v33-命题信号卡审阅与并入候选/data/命题信号卡并入候选-v1.json`，AI 初筛 confidence=B，待教师审定），本候选只补 `kind/layer/status` 等草案字段，不改判断内容。
- **3 个别名**：经 v33 审阅**不新建卡**，仅以 `signalCardAliases` 做检索索引映射到既有四层卡；不改目标卡任何字段。
- 信号卡只负责「看到什么信号 → 先想什么」的触发；确认、排除、判定仍走原四层判据卡。

## 2. 版本与计数（独立标注）

| 项 | 值 |
| --- | --- |
| 基础库版本（`library.version`，沿用正式） | `v2.1.3` |
| 信号层版本（`signalLayer.version`） | **`v0.1.0-draft`（草案·未审定，独立版本）** |
| 信号卡 | 5（全部 `status=草案·未审定` / `statusCode=draft-unreviewed` / `draft=true`） |
| 别名索引 | 3（`index-only-alias-to-existing`） |
| 四层计数 | **825 / 30 / 51 / 149 不变**；`stats.judgmentCoverage.totalCards=1055` 不变；`stats` 对象不挂 signalCards |
| build checks | 仍为 31 项（信号层校验结果单独写 `report.signalLayer.validation=pass`，不进 `report.checks`） |

版本策略说明：为不破坏正式 v2.1.3 既有断言与哈希口径，候选**不把基础库版本改成 v2.1.4**，而是以独立字段 `signalLayer.version=v0.1.0-draft` 标注；正式回写时再由主线决定是否升 `v2.2.0` 或 `v2.1.4-signal` 并同步全部钉版（见第 7 节待办）。

## 3. 5 张卡与 3 别名

### 5 张新建卡（草案·未审定）

| ID | 学科 | 名称（一句话） | 证据真题 |
| --- | --- | --- | --- |
| SIG-2026-YW-01 | 语文 | 多文本组合：先判材料间关系（补充/对照/问答/反驳） | GK2026-YW-01/02/04/14 |
| SIG-2026-SX-01 | 数学 | 题序变化：题号不等于难度，按当前题面审题 | GK2026-SX-01/03/15 |
| SIG-2026-SX-03 | 数学 | 解析几何/向量计算复杂：先找对称、几何性质、向量降算关系 | GK2026-SX-10/18 |
| SIG-2026-HX-01 | 化学 | 化学图像三读：轴 → 点 → 曲线，再落守恒/平衡式 | GK2026-HX-11/15/19 |
| SIG-2026-SW-02 | 生物 | 阶梯设问：先定位描述/原因/结论/迁移的设问层次 | GK2026-SW-19/20/21/22 |

每张卡字段：`id/name/subject/subjectCode/kind=signalCard/layer=signalCards/status/statusCode/draft/signal/see/think/criterion/trap/action/sentence/boundary/evidenceQuestionIds/relatedCardIds/sourceRefs/sourceReviewId`。

### 3 个别名（只补索引，不新建卡）

| 别名 ID | 检索词 | 映射目标（既有四层卡） |
| --- | --- | --- |
| SIG-2026-SX-02 | 递进式、分问拿分、开放参数、第19题 | QT-SX-SOLVE、CP-SX-10 |
| SIG-2026-HX-03 | 制备实验、装置作用、操作目的、防倒吸 | QT-HX-EXPLAB、CP-HX-07 |
| SIG-2026-SW-03 | 偷换概念、以偏概全、因果倒置、限定词 | QT-SW-CHOICE、P206-EXAM-0744 |

## 4. 候选改动文件（全部在本目录内）

| 文件 | 改动 |
| --- | --- |
| `data/signal-cards-draft.json` | **新增**：5 卡 + 3 别名草稿（schema `p209/signal-cards-draft/v1`，含裁定原文、v33 来源、计数声明） |
| `build.mjs` | 新增草稿加载与强校验（id 集合/必填字段/证据真题与关联卡存在性/撞号/四层计数一致性）；library 增加 `signalLayer/signalCards/signalCardAliases`；build-report 增加独立 `signalLayer` 段；页面增加独立入口按钮、总纲候选面板、第 5 层渲染（卡片+别名表+搜索/学科筛选/证据跳转）、草案样式与页脚版本标注；原 31 项 checks 与构建输出行不变 |
| `verify.mjs` | **原 36 项断言一字未删改**；新增 12 项信号层断言（静态 S1–S6、运行态 R1–R6），合计 48 项；运行证据增加 `signalLayer` 段 |
| `index.html` | 由 `node build.mjs` 重新生成（数据内联；原四层与全部既有交互保留） |
| `data/应试判断逻辑库.json` | 由 build 重新生成：仅新增 3 个顶层键，既有四层数据与 stats 不变 |
| `build-report.json` | 重新生成：checks 仍 31 项全绿，新增 `signalLayer` 段 |
| `evidence/` | 重新跑门禁的截图（新增 `07-信号卡第5层候选.png`）与 `runtime-evidence.json` |
| `门禁输出.log` | 本次 build+verify 真实输出与 48 条逐条断言 |
| `README.md` / `README-v19-base.md` | 本说明 / v19 原始 README 留底 |

未改动：`audit-patch.mjs`、`audit-patch.json`、`priority-patch.mjs`、`data/补编/`、外部只读源（`学业工作台/content/...`、`隔离试跑/v7/v8/v15/v16/物理15题判断卡-v1` 等）。

## 5. 如何复跑（原生 node，无第三方依赖）

```powershell
cd 'E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\信号卡第5层候选'
node build.mjs
node verify.mjs
```

- `build.mjs` 从仓库正式只读源重新派生（与 v19 同一套源与 audit/priority 补丁），产物只写本目录。
- `verify.mjs` 用本机 Edge headless 跑真实页面（默认路径 `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`，可用 `EDGE_PATH` 覆盖），不需要联网；运行时 0 远程请求、0 页面错误、0 控制台错误。

### 本次真实结果（2027-01-02）

```
P209_V19_LOGIC_LIBRARY_BUILD_PASS knowledge=825 types=30 composite=51 questions=149 linked=91/149 physicsIndexed=15 contrast=825/825 toolExclusions=149/149 judgment=1055/1055
P209_V19_SIGNAL_LAYER_BUILD_DRAFT_PASS version=v0.1.0-draft status=草案·未审定 cards=5 aliases=3 fourLayerUnchanged=825/30/51/149
P209_V19_LOGIC_LIBRARY_VERIFY_PASS 48/48
```

- 原 36 项断言全部 PASS（含 825/30/51/149、1055、`#tabs .tab=5`、`.layer=4`、hero 6 项统计等结构断言，期望值未改）。
- 新增 12 项全部 PASS：S1 版本/草案身份与 base 版本；S2 五卡字段；S3 三别名索引合法性；S4 四层计数与 stats 隔离；S5 草稿文件与内联同源；S6 页面标记；R1 进入第 5 层（5 卡 3 行、页签仍 5）；R2 版本横幅；R3 搜索；R4 学科筛选；R5 证据真题跳转；R6 回总纲原四层完好。
- 完整逐条清单、哈希与截图见 `门禁输出.log`、`evidence/runtime-evidence.json`、`evidence/07-信号卡第5层候选.png`。

## 6. 页面入口

- 顶部页签下方虚线橙色按钮「第 5 层候选 · 命题信号卡…」（独立入口，**不占 `#tabs` 页签**，因此原 5 页签结构与断言不变）。
- 总纲页「第 5 层候选：命题信号卡 signalCards」面板内有同名入口。
- 信号卡支持关键词搜索、学科筛选、证据真题按钮跳转真题卡；别名以索引表展示。

## 7. 正式回写待办（候选过门禁 ≠ 正式上线）

1. **教师审定**：5 张卡内容与 3 别名映射逐条审定（v33 confidence=B，D1—D23 源文瑕疵另册登记、只改源交内容审定，不阻塞本候选）；审定后状态由 `草案·未审定` 改为正式状态并留审定人/日期。
2. **schema 与版本**：确定正式 schema（建议 `p209/exam-judgment-library/v2.2` 或在 v2.1 下以 `signalLayer` 独立版本发布），决定基础库版本号与 `signalLayer.version` 同步策略；更新 `verify.mjs` 中 v2.1.3 钉版断言与判分模块哈希钉版（如有）。
3. **正式源回写**：经主线把 `data/signal-cards-draft.json` 转正为正式数据文件、build/verify/index.html/README 改动合入正式 `隔离试跑/v19-应试判断逻辑库-v2.1/`（或新版本目录），重跑全量门禁并留存新哈希。
4. **互通重建**：按 P-209→P-206/P-205 接口，把 signalCards 纳入互通索引/深链（信号卡 `evidenceQuestionIds` 已可跳真题；`relatedCardIds` 目前为静态索引，正式化时再接卡间跳转）；同步六科入口/数据互联看板与回执。
5. **页面与证据**：正式版决定第 5 层是否升为第 6 个顶部页签（届时需同步更新页签/层级计数断言与截图基线）；本候选为不破坏原 36 断言采用独立入口。
6. **未做事项**：未改正式 v19/v26/v2-split/互通/状态/回执；未 git 操作；未部署、未打包；未把信号卡计入任何掌握度/自评红线。
