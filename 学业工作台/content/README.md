# 内容源仓

- 定位：**唯一事实源**，不是 UI、不是生成物、不是索引副本。
- 口径：湖北武汉新高考全国卷；内容只做必修一／必修上；数学以人教 A 版（2019）必修第一册为准，B 版仅方法补充；语文必背篇目以 `../应用/contracts/curriculum-policy.json` 为单一源。
- 真值：**本文件不写死计数**；实时数量以 `manifest.json` 的 `counts` 与 `scripts/validate-content.mjs` 的输出为准，需要看数时运行校验命令，不手工改本文件追数字。

## 现行内容

| 内容 | 文件 | 说明 |
| --- | --- | --- |
| 知识板块 | `knowledge/boards/<boardId>.json` | 一板块一文件；板块数、卡数看 `manifest.json` |
| 板块内卡 / 总卡 | 同上 | 未归类卡单独留在 `unassigned.json`，不静默丢卡 |
| 真实题库 | `quiz/manifest.json` + `quiz/banks/*.json` | 题源与分片数以 `quiz/manifest.json` 为准 |
| 自产习题（隔离） | `quarantine/quiz/` | 只作统计参考与边界留档，不读取、不回流 |
| 元素周期表 | `knowledge/periodic-table.json` | 高中常用元素周期表数据 |
| 术语 | `knowledge/terms.json` | 学科术语与缩写 |
| 模型 | `knowledge/models.json` | 学科模型卡片 |
| 配图 | `knowledge/figures.json` | 配图与图注索引 |
| 法依程式表 | `build/tables.json` | 法依程式表全文 |
| 法依程式节 | `build/sections.json` | 法依程式节与速览 |
| 考试事实层 | `exam/format.json`、`exam/contrast.json`、`exam/tables.json` | 由 `scripts/extract-exam.mjs` 从 `料/` 抽取并带源哈希 |
| 专题 | `topics/<学科>/*.json` | active 专题以目录内实际 `status` 为准，schema v2 |
| 方法 | `methods/registry.json` | 通用方法与六科 `subjectMethods` |
| 工具注册表 | `toolbox/registry.json` | 工具入口与分类 |
| 学习记录 | `../工作台账/学习记录/记录.jsonl` | 浏览器不直接写，走 `study-backfill`；条数以文件实际为准 |

> 口径说明：`knowledge/boards` 里的 `template` 只是卡片版式（概念/阅读/方法/题型/写作/实验型），**不是内容类型全集**。`template=experiment` 只说明该板块用实验型版式，不代表实验内容都在 `content/`；物理/化学/生物实验卡与交互实验台入口在 `../应用/data/labs.js` 与 `../应用/zones/lab/`，实验目录实时清单看 `../应用/zones/lab/lab-manifest.js`。

## 题库：真实题源与自产题隔离（2026-12-18）

- **真实题库** `quiz/manifest.json` + `quiz/banks/*.json`：由 `scripts/extract-quiz.mjs` 从 2026 湖北高考、思想方法导引例题、必修一/必修上教材原题三类题源抽取；题源数量与分片数以 `quiz/manifest.json` 为准。`validate-content.mjs` 校验 schema、分片存在与题数、ID 唯一、字段完整、选择题选项与答案、高考题必须带答案与解析、OCR 题源 `ocr:true`。
- **自产题隔离** `quarantine/quiz/`：原 `quiz.json` 与 `deepen-KK.v1.json` 只作统计参考与边界留档，不读取、不构建、不判分、不推荐、不进搜索/进度/导出，不得回流活动区；`summary.json` 与 `README.md` 记统计与边界。
- **练习**：应用侧 `build-quiz.mjs` 投影为 `data/quiz-index.js` + `data/quiz/*.js` 按需加载，`#practice` 真实题库视图；`料/题库/2026湖北新高考I卷-A级打印版/` 为线下核对资料。

## 目录

```text
content/
├── manifest.json                 # 计数、隔离统计、板块 hash、状态
├── schemas/                      # content / topic / exam-chain 契约
├── boundaries/registry.json      # 三位边界：owner、inventory、未决项
├── knowledge/
│   ├── boards/<boardId>.json     # 每板块一文件（总数以 manifest 为准）
│   ├── unassigned.json           # 未归类卡入口，空时也保留，不静默丢卡
│   ├── terms.json / models.json / periodic-table.json / figures.json
│   ├── card-index.json / card-brief.json / map.json
│   └── logic-methods.json / logic-chain.json
├── exam/                         # 考试事实层：format / contrast / tables / skills / paths / intents
├── textbook/                     # 教材结构投影（与 policy 口径对齐）
├── topics/                       # 专题源：只存结构／引用／缺口，不抄正文
├── quiz/                         # 真实题库源：manifest + banks 分片
├── quarantine/quiz/              # 自产题隔离区（只读参考，不参与构建、不回流）
├── build/                        # 法依程式表全文与节
├── methods/registry.json
├── toolbox/registry.json
├── indexes/                      # 由源仓生成的索引（board/tool/build/board-chapters 等）
├── scripts/
│   ├── build-indexes.mjs
│   ├── extract-knowledge.mjs / extract-build.mjs / extract-exam.mjs / extract-quiz.mjs
│   ├── knowledge-pack-intake.mjs  # 课堂知识包试跑/候选 staging（不写 content）
│   ├── validate-content.mjs / validate-indexes.mjs / audit-data.mjs
│   └── 历史抽取与一次性修卡脚本（保留作溯源，不作日常入口）
└── reports/                      # 校验、审计与历史探针输出（只作证据）
```

## 规则

1. **源仓之外不手改生成物**。改内容改 `content/`，改教材/范围口径改 `../应用/contracts/curriculum-policy.json`（过 `check-policy`），改资料先改 `料/` 后跑 `extract-exam.mjs`，随后构建。
2. **ID 永不复用**。显示名可改，`id` 不改，路由只认 `id`。
3. **正文与来源分离**。`card.prov` 记来源状态；无来源可标 `active-with-debt`，不得标 `verified`。
4. **不写死计数**。数字以 `manifest.json`、`../应用/status.json` 为准；`check-numbers` 校验前端不写死。
5. **自产题不回流**。隔离区文件不得被构建脚本、页面模块、专题引用或导出器读取；活动区题目只从 `content/quiz/` 真实题库构建，`validate-content` 校验真实题库契约并确认隔离件在位，`check-budget` 守首屏只放清单、无旧 `quiz-bank*` 生成物。
6. **缺口写待补，不造内容**。专题与考试栏的待核/待补项如实登记；空样本不编数（学习记录以文件实际条数为准，不写死）。

## 校验命令（工作目录 `学业工作台/`）

```powershell
node content\scripts\validate-content.mjs   # 计数、ID 唯一、板块 hash、真实题库契约、隔离件在位
node content\scripts\audit-data.mjs         # 数据体检：同名/重复/过期分类/隔离残片
```

## 挂节题准入状态（A-04 落字段、A-05 隔离，2026-12-25）

- 人工源：`learning/admission-status.json`（schema `learning/admission-status/v1`），逐题登记 `status` 及同族字段；字段口径与枚举以 `../应用/contracts/learning-evidence.json#questionAdmission`（Q4=A 严格 active）为唯一契约源，本文件不复制规则正文。
- 枚举：`active` / `needs-repair` / `quarantined`；`active` 须 `statusReason` + `statusUpdatedAt(YYYY-MM-DD)` + `statusEvidence` 四键全真（`readable`/`hasAnswer`/`hasSolution`/`attached`，由题库源复算，不得自证）；`needs-repair` 须非空 `statusDefects`；`quarantined` 须非空 `statusQuarantineRef`。
- 生成关系：`../应用/scripts/build-relations.mjs` 读取人工源，把状态及同族字段同源注入 `learning/question-map.json` 的 `entries[]` 与 `../应用/data/learning-index-<学科>.js` 的 `questions[]`，并在 `counts.byStatus` 输出分布。未标记题不注入 `status`（缺省即非 active，运行时不计 count、不可练、不计证据），不得伪装 active；非法枚举或必填字段缺项由构建拦截。隔离与重绑原因同时由构建脚本逐条打印（`id | status | statusReason`），不改 `entries` 总数与分片 `questionIds` 计数自洽。
- 运行时过滤：`../应用/src/learning-selectors.js` 的 `questionActive(q)` 要求 `q.status === 'active'` 且无 `statusDefects`、无 `statusQuarantineRef`（Q4=A 严格过滤）；因此 `quarantined` 题虽保留在溯源 `entries`/`questionIds` 中，不可练、不计 count、不计证据。
- 实时分布：以 `learning/question-map.json` 的 `counts.byStatus` 与 `admission-status.json` 的 `counts.byStatus` 为准（不写死追数）；当前 `active` 仅 `GK2026-SX-06/13/19`（正样板 `SX-4-2/GK2026-SX-06`），12 道已证实导引错挂在 A-05 标为 `quarantined`。
- 闸门消费：D-03 `check-relations`、D-04 `validate-content` 按契约 `gateAssertions` 读取本字段表（属后续包；A-04/A-05 只落字段与构建输出，不宣称「Q4=A 已由闸门守住」）。
- 维护与重生成：人工源直接维护 `learning/admission-status.json`（A-04 的 `gen-admission-status.mjs` 生成器未随包合入产品，仓库内无此文件，勿直接运行该文件名），改后运行 `node ../应用/scripts/build-relations.mjs`（在 `content/` 目录下）并跑 `check-relations.mjs` 验证。

### A-05 已知错挂处置与边界裁定

1. **12 道导引错挂（前/后归属与状态变化）**：错挂根因在 `learning/types.json` 把导引 `methodNo` 当节专属例题编号配进 `methodRefs`（`SX-4-1-T2` 配 `01`、`SX-4-2-T1` 配 `05`、`SX-4-2-T3` 配 `09`），而《思想方法导引》的 `01/05/09` 实为跨章通用方法「公式法/定义法/比较法」。A-05 采用「保留溯源挂载位置 + 题级 `quarantined` 隔离」（`statusQuarantineRef` 指向本文件），使 12 题退出 `active` 与可练/计数，同时保持 `entries` 与 `admission-status.statuses` 键集一一对应（不多余 id）、分片计数断言不回退。逐条前/后归属与理由见下表（原始例题库 `guide-*.json` 未删改）：

| 题号 | 前归属（挂载未动） | 前状态 | 后状态 | 后归属说明与隔离理由 |
| --- | --- | --- | --- | --- |
| GUIDE-SX-M01-E01～E05（5 题） | SX-4-1 / SX-4-1-T2 | needs-repair | **quarantined** | 挂载仍 SX-4-1 / SX-4-1-T2（仅作溯源）；M01=公式法（三角/等比数列/圆最值，非指数幂），隔离 |
| GUIDE-SX-M05-E01～E04（4 题） | SX-4-2 / SX-4-2-T1 | needs-repair | **quarantined** | 挂载仍 SX-4-2 / SX-4-2-T1（仅作溯源）；M05=定义法（抽象函数周期/周期序列/圆锥曲线，非指数函数定义），隔离 |
| GUIDE-SX-M09-E01～E03（3 题） | SX-4-2 / SX-4-2-T3 | needs-repair | **quarantined** | 挂载仍 SX-4-2 / SX-4-2-T3（仅作溯源）；M09=比较法（无理不等式/对数比较，非已核实指数例题），隔离 |

2. **`SW-4-1` 事实核实与裁定（不硬塞题级 `statuses`）**：
   - `SW-4-1` 在 `knowledge/map.json` **真实存在**：生物「第4章 细胞的物质输入和输出 · 第1节 被动运输」（2 个节点），且在 `learning/section-labs.json` 已挂实验 `SW-08`（节点「渗透作用」「半透膜」）。因此它不是拼写错误的假节，也不是「被题错挂到的节」（它在 `question-map.json` 挂题数为 **0**）。
   - 它**不在 `types.json` 的 `sections`**（生物试点索引仅 `SW-1-2`、`SW-5-1`、`SW-5-4`），故 `data/learning-index-SW.js` 分片无 `SW-4-1`，属**「节未接入学习题型索引」的节级缺口**，不是题级准入对象；A-05 按约束**不往题级 `statuses` 写任何 `SW-4-1` 假键，也不把 `SW-1-2` 的题改挂到 `SW-4-1`**。
   - 构建可见性：`build-relations.mjs` 末尾确定性打印「节级缺口（`map.json` 存在且有实验挂接但未入 `types.json`）」，当前输出含 `SW-4-1`，避免再次把「分片里没这一节」误读成「`map.json` 没这一节」。
   - **遗留前端缺陷移交（不在 A-05 writeScope）**：`../应用/src/practice-bank.js` 第 309 行 `const pickSec = secId && shard.sections[secId] ? secId : (ids[0] || '');` 在请求 `SW-4-1` 无索引时仍静默回退到 `ids[0]`（`SW-1-2`）加载别节题（旁观者评审第二轮/第三轮 P0 根因未除）。A-05 已写明节级裁定，建议 A 按共享锁序派单给 B/C-03 改为：`secId` 已指定但不在 `shard.sections` 时**显式提示「本节未接入学习索引」并清空题目、禁止回退 `ids[0]`**，事件 `secId` 保持当前课节不串写。若未来要给 `SW-4-1` 建学习索引（新增 `types.json` 节题型），须另立带证据的小包，不在本包抢建。
3. **未挂节坏题名单（接 A-02 C4 F1；unmapped 无 `admission-status` 容器）**：契约规定 `unmapped` 未挂节题不要求题级 `status`，因此下列题**不写入** `admission-status.json`（避免成为不在 815 内的多余 id），统一在本 README 登记并遵守准入禁令：
   - `GK2026-SX-03`（数学，当前在 `unmapped`，`knowledge` 未命中别名）：A-02 判「可疑·高」，源解析把 `A={-1/2,1/2,1}`、`B={-√3/2,1/2,1}` 的交集错写成 `{-1/2,1}`（正确 `{1/2,1}` 不在选项内）。**禁止挂节或练用**；若未来拟挂节，必须先在本文件人工源标 `needs-repair`（`statusDefects` 含非空缺陷项，`statusReason` 写明源交集矛盾）并经 C 质检。
   - `GK2026-SX-15`（数学，当前同在 `unmapped`，未挂节）：A-02 判「可疑·中」，源无几何 `<img>` 仅文字代图、`answer` 混入证明文字。同样**不挂节**；若未来拟挂节须先标 `needs-repair` 并人工核原卷图。
   - 题源统计与基线引用统一口径（接 A-02 F3/F4）：2026 湖北高考六科对外表述固定为**「源 164 题块 / 入库 163 题 / 1 题 WL-07 因源答案『待补』主动跳过」**（不单独说 163 或 164）；SX-06/13/19 的「修复前基线」为**重算基线（已与 A-01 存档 1217/56/243 吻合）**，非直接读取的历史快照。
