# P-401 候选合并包隔离试跑（P-200）

> 2026-12-31 上午冲刺产物 · **候选包只在隔离沙箱验证，live 未被修改**
> 目录：`学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/`

## 一句话结论

把 P-401/P-301 前几轮分散的四包草案（WP1 直接 5 题、WP2 扩节 61 题、WP3 语文英语整科 89 题、WP4 部分可用 5 题）合并成**可运行的完整候选 types/map**，在 `E:/Projects/p200-p401-candidate-merge-pack-20261231/sandbox` 复制真实 `应用/scripts/build-relations.mjs` 与最小只读数据后实跑：

- 隔离 `build-relations.mjs` **exit 0**：`112 节 / 250 题型 / 挂题 975 / unmapped 5 / 节点有卡 247/414`。
- 163 条 GK2026 真题 **163/163** 有候选关系（原有 active 3 + 新增 160）；原 `question-map` 的 815 条老关系 **0 条变化**，无附带挂载。
- P-209 v15/v16 安全投影从空关系的 **0/65、0/10 全拒 `E_QUESTION_RELATION`**，变为候选关系下 **65/65、10/10 可适配，verdict=`OBJECTIVE_PROJECTION_OK`**；已 passed 的回炉任务仍 held=1、projected=0。
- 160 条新增关系在候选 `question-map` 中全部是 **unmarked**（无准入状态），正式 `active` 仍 3/163；候选包不等于 P-401 正式关系，更不等于 P-402 准入放行。
- 全过程 live 六个受控文件哈希前后一致；checker **PASS 61/61**。

## 候选包怎么来的

| 来源 | 题数 | 落到哪里 | 说明 |
| --- | ---: | --- | --- |
| WP1 五题优先补关系建议 | 5 | 现有节/题型 | HX-02→HX-1-1-T1；HX-05→HX-4-2-T2；SW-04→SW-5-4-T1；SW-07→SW-5-1-T2；WL-05→WL-3-5-T1 |
| WP2 扩节 schema 草案 | 61 | 新增 42 节、42 题型 | 每桶一节一型：`SX/WL/HX/SW-EX-Bxx-T1`；节点名取主题短名，待 owner 审定 |
| WP3 语文英语整科建节设计草案 | 89 | 新增 12 节、33 题型 | 用 P-301 提案正式 ID `YW-EX-*` / `YY-EX-*`，未去掉 `DRAFT-`；节点沿用提案 45 nodes |
| WP4 五题部分可用旧推荐 | 5 | HX-4-3 新增 2 型 + 3 个现有题型 | HX-03→新 HX-4-3-T4；HX-07→新 HX-4-3-T5；SW-10→SW-5-4-T2；SX-03→SX-1-3-T1；WL-12→WL-4-2-T2；`ownerDecision` 仍为空，仅候选 |

- `types`：58 节 / 173 题型 → **112 节 / 250 题型**；别名规则新增 **104 条**（SX 16、WL 14、HX 19、SW 22、YW 22、YY 11），全部按 `knowledge` 精确锚定 `^…$`，SX 原 8 条保留在后。
- `map`：35 章 / 158 节 / 947 节点 → **41 章 / 212 节 / 1034 节点**；新增 `SX/WL/HX/SW/YW/YY-EXAM` 六章，`counts` 同步重算。
- YY 多题共用同一语篇 knowledge（听力 5/15 题、阅读每组 3—5 题、完形 15 题、语法 10 题），因此 89 题只用 33 条去重规则：同组题挂同一题型，无法按 knowledge 区分同组小题，这是草案粒度，需 owner 决定是否细化题型。
- YW/YY 首次进入 `subjectCodes` 扫描，`gk2025-hb YW` 1 题（GK2025-YW-05）首次进入 unmapped；原 75 条 unmapped 中解决 71 条 GK2026，剩余 5 条 = 4 条 GK2025-SW + 1 条 GK2025-YW。

## 文件清单

| 文件 | 用途 |
| --- | --- |
| `build-p200-p401-candidate-merge-pack.mjs` | 从 live + 四包草案生成候选 types/map，复制隔离沙箱，运行正式 `build-relations.mjs`，生成 163 条候选关系并跑 v15/v16 安全投影，输出报告 |
| `check-p200-p401-candidate-merge-pack.mjs` | 61 条断言：候选结构、覆盖、live 未改、哈希、投影、守卫 |
| `candidate-types.json` | live `types.json` 的完整候选克隆（209,900 B） |
| `candidate-map.json` | live `map.json` 的完整候选克隆（308,121 B） |
| `candidate-question-map.json` | 隔离沙箱正式 `build-relations.mjs` 产物（661,939 B） |
| `candidate-question-relations-163.json` | 163 条 GK2026 候选关系，P-209 适配器 `questionRelations` 直接可用形状；非正式关系 |
| `20261231-P401候选合并包隔离试跑报告.json` | 全量指标、源/产物哈希、104 条规则清单、构建 stdout、边界与 caveats |
| `20261231-P401候选合并包隔离试跑报告.md` | 人读摘要 |
| `isolated-build-stdout.txt` | 隔离 `build-relations.mjs` 原始输出 |
| `20261231-P200-P401候选包-v15安全投影.json` | v15 英语 67 题在候选关系下的 P-209 只读投影（65/65 适配，held=1） |
| `20261231-P200-P401候选包-v16安全投影.json` | v16 语文 22 题在候选关系下的 P-209 只读投影（10/10 适配，held=1） |

## 复跑

```powershell
node "E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/build-p200-p401-candidate-merge-pack.mjs"
node "E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/check-p200-p401-candidate-merge-pack.mjs"
```

无需安装依赖；仅 Node 22 内置模块。重建会重写 `E:/Projects/p200-p401-candidate-merge-pack-20261231/sandbox`（专用隔离路径，运行前先清空该沙箱子目录），并重新生成本目录的候选 JSON 与报告。

## 给 owner 的选择

- **P-401 schema owner**：本包是完整可落库草案，不是正式变更。可逐块复核后用 `candidate-types.json` 替换/合并 `content/learning/types.json`；WP2 的 42 个节名/题型名/节点名只是候选，建议优先只审 WP1+WP3 或分科合入；WP4 前需先回填 `ownerDecision` 或改选其他选项。
- **P-301 map owner**：`candidate-map.json` 中 `YW-EXAM`/`YY-EXAM` 为上一轮 12 节提案原样；`SX/WL/HX/SW-EXAM` 章为 WP2 新增候选章（每节 1 个候选节点），需审定节点命名与章节归属。
- **P-401/P-402 准入 owner**：候选关系全部 unmarked；本包不会自动把 160 题变成 active，正式 active 仍 3/163，准入须另走 P-402 证据流程。
- **P-209 应试专项**：本包只证明「如果这些题关系被 owner 正式落库并过准入，v15/v16 客观题可从 0 适配变为 75/75 可适配」；投影仍是 dry-run，事件 id 合成、不写 P-203/P-204/P-201。v15 听力无真实音频、作文无教师评阅；v16 语文 150 分钟口径待核、主观题无教师评阅均未变化。

## 边界

- 不写 `content/`、`应用/`、P-401/P-301/P-209/P-206/P-201/P-203/P-204/P-208/P-210 的正式状态/回执/产品；不改 D 盘；不部署、不打包、不安装。
- 隔离沙箱位于 `E:/Projects/p200-p401-candidate-merge-pack-20261231/sandbox`，仅含从 live 复制的 `content/learning`、`content/knowledge/{map,card-index}.json`、`content/quiz/{manifest.json,banks}`、`应用/scripts/build-relations.mjs` 与空 `应用/data`。
- 候选关系、候选投影均为 draft/proposal，不得在正式回执、状态或验收里当作已落库事实引用。
