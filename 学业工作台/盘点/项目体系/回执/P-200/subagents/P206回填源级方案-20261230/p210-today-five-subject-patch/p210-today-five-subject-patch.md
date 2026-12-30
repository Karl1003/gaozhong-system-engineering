# P-210 六科今日链 P-208 / P-201 五科最小补丁草案（2026-12-30）

- 状态：**提案样例，待 owner 采用；只读草案，未落盘、未验收、未闭**
- 窗口：P-200 16:52 冲刺
- 性质：只读补丁草案。只写本子目录；不改 P-208 / P-201 正式文件、状态、回执、content、应用；不写 P-211—P-216 任何文件；不把提案写成已落盘或已闭。
- 机读文件：`p210-today-five-subject-patch.json`（同目录）
- 只读校验：`node 回执\P-200\subagents\P206回填源级方案-20261230\p210-today-five-subject-patch\check-p210-today-five-subject-patch.mjs`

## 1. 目标与边界

目标：把 P-210 六科接口单中 5 个「今日」外部待闭格（`IF-YW-TODAY-01`、`IF-YY-TODAY-01`、`IF-WL-TODAY-01`、`IF-HX-TODAY-01`、`IF-SW-TODAY-01`）拆成可直接交给 P-208 / P-201 owner 应用的最小补丁：

- P-208：阶段包 scope / weekPlan 扩到六节（保留 SX/WL 原值，不编造未确认单元）。
- P-201：五科 `todayPlan` 最小样例（每科 2 个 items，30 分钟，过 v0.4 规则，无 `emptyState`）。
- 10 格映射：5 个 IF × 2 个 owner 行（P-208 5 格 + P-201 5 格）。

边界：

- 不改 `回执/P-208/stage-pack.example.v0.1.json`、不改 `回执/P-201/todayPlan.example.json` / `check-today-plan.mjs`，只出补丁与样例。
- 不改 P-208 / P-201 状态与回执；不写 P-211—P-216；不改 content、应用、P-209。
- 五科样例是**提案样例，待 owner 采用**；在 P-208 与 P-201 均正式回执并通过验收前，5 个 TODAY 格仍保持 `外部待闭`，不得写成已闭或已通。
- 本草案不新增未确认单元、不新增其他五科 `nextUnit`、不修改阶段包顶层 `slice` / `units` / `nextUnit`。

只读依据：

- `回执/P-208/stage-pack.schema.v0.1.json`
- `回执/P-208/stage-pack.example.v0.1.json`
- `回执/P-208/check-stage-pack-v01.mjs`
- `回执/P-201/todayPlan-contract-v0.4.md`、`回执/P-201/todayPlan-contract-v0.3.md`
- `回执/P-201/todayPlan.example.json`
- `回执/P-201/check-today-plan.mjs`
- `回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md`
- `回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/cards/`（六张运行卡；五科标题取自卡片 `标识` 表）
- `回执/P-205/unitId-targetId-map.v1.1.json`

## 2. P-208 精确补丁块

目标文件：`回执/P-208/stage-pack.example.v0.1.json`
补丁方式：只替换 `scope.sections` 与 `weekPlan[0].units`，其他字段逐字保持。当前 P-208 标识：`id=g1-final-2027`、`version=2026-12-29.0`、`updatedAt=2026-12-29`。

### 2.1 OLD（官方当前值）

```json
"scope": {
  "sections": {
    "SX": {"core": ["SX-4-4"], "safe": ["SX-4-5"]},
    "WL": {"core": ["WL-3-4"], "safe": []},
    "HX": {"core": [], "safe": []},
    "SW": {"core": [], "safe": []}
  }
},
"weekPlan": [
  {"week": 1, "units": ["SX-4-4"]}
]
```

### 2.2 NEW（应用补丁后值）

```json
"scope": {
  "sections": {
    "SX": {"core": ["SX-4-4"], "safe": ["SX-4-5"]},
    "WL": {"core": ["WL-3-4"], "safe": []},
    "HX": {"core": ["HX-1-2"], "safe": []},
    "SW": {"core": ["SW-1-2"], "safe": []},
    "YW": {"core": ["YW-1-1"], "safe": []},
    "YY": {"core": ["YY-0-2"], "safe": []}
  }
},
"weekPlan": [
  {"week": 1, "units": ["SX-4-4", "WL-3-4", "YW-1-1", "YY-0-2", "HX-1-2", "SW-1-2"]}
]
```

### 2.3 逐条补丁操作

| # | 操作 | 路径 | 旧值 | 新值 |
| --- | --- | --- | --- | --- |
| 1 | replace | `scope.sections.HX.core` | `[]` | `["HX-1-2"]` |
| 2 | replace | `scope.sections.SW.core` | `[]` | `["SW-1-2"]` |
| 3 | add | `scope.sections.YW` | 不存在 | `{"core":["YW-1-1"],"safe":[]}` |
| 4 | add | `scope.sections.YY` | 不存在 | `{"core":["YY-0-2"],"safe":[]}` |
| 5 | replace | `weekPlan[0].units` | `["SX-4-4"]` | `["SX-4-4","WL-3-4","YW-1-1","YY-0-2","HX-1-2","SW-1-2"]` |

### 2.4 保留项与未改动项

- SX：`core=["SX-4-4"]`、`safe=["SX-4-5"]` 原值保留。
- WL：`core=["WL-3-4"]`、`safe=[]` 原值保留。
- 顶层 `slice= SX-4-4`、`units`（SX-4-4 当前、SX-4-5 下一节）、`nextUnit=SX-4-5`、`id`、`version`、`updatedAt`、`examDate`、`passLine`、`budget`、`tripwires` 均不改。
- 不编造其他五科 nextUnit；不把任何未确认单元写入 `safe`；不写入未确认的 YW-1-2 / YY-0-3 / WL-3-5 / HX-1-3 / SW-1-3。

补丁后 `scope.sections` 覆盖六节；`weekPlan[0].units` 为六节各 1 个当前节：`YW-1-1`、`YY-0-2`、`SX-4-4`、`WL-3-4`、`HX-1-2`、`SW-1-2`。

## 3. P-201 五科 todayPlan 最小样例

> 以下为**提案样例，待 owner 采用**；未写入 `回执/P-201/` 任何正式文件。五科 `subjectName` / `sliceTitle` 取自六张运行卡 `标识` 表；每科：`date=2026-12-30`、`capacityMin=30`、2 个 items（`<节>-read` 10 分钟 + `<节>-drill` 20 分钟）、`reasonCode=R3`、item `source=slice`、`deferred=[]`、无 `emptyState`；顶层 `source.id/version` 引用 P-208 阶段包标识 `g1-final-2027` / `2026-12-29.0`。

### 3.1 语文 YW-1-1（`IF-YW-TODAY-01`）— 沁园春·长沙

```json
{
  "schema": "workbench/today-plan/v0",
  "date": "2026-12-30",
  "capacityMin": 30,
  "subjectName": "语文",
  "sliceTitle": "沁园春·长沙",
  "items": [
    {"unitId": "YW-1-1", "taskId": "YW-1-1-read", "title": "读课本「沁园春·长沙」+ 例题，梳理本节要点", "reasonCode": "R3", "minutes": 10, "source": "slice"},
    {"unitId": "YW-1-1", "taskId": "YW-1-1-drill", "title": "遮答案重做例题 + 基础题 5—8 道", "reasonCode": "R3", "minutes": 20, "source": "slice"}
  ],
  "deferred": [],
  "source": {"id": "g1-final-2027", "version": "2026-12-29.0"}
}
```

### 3.2 英语 YY-0-2（`IF-YY-TODAY-01`）— Reading and Thinking

```json
{
  "schema": "workbench/today-plan/v0",
  "date": "2026-12-30",
  "capacityMin": 30,
  "subjectName": "英语",
  "sliceTitle": "Reading and Thinking",
  "items": [
    {"unitId": "YY-0-2", "taskId": "YY-0-2-read", "title": "读课本 Reading and Thinking + 例题，梳理本节要点", "reasonCode": "R3", "minutes": 10, "source": "slice"},
    {"unitId": "YY-0-2", "taskId": "YY-0-2-drill", "title": "遮答案重做例题 + 基础题 5—8 道", "reasonCode": "R3", "minutes": 20, "source": "slice"}
  ],
  "deferred": [],
  "source": {"id": "g1-final-2027", "version": "2026-12-29.0"}
}
```

### 3.3 物理 WL-3-4（`IF-WL-TODAY-01`）— 4 力的合成和分解

```json
{
  "schema": "workbench/today-plan/v0",
  "date": "2026-12-30",
  "capacityMin": 30,
  "subjectName": "物理",
  "sliceTitle": "4 力的合成和分解",
  "items": [
    {"unitId": "WL-3-4", "taskId": "WL-3-4-read", "title": "读课本「4 力的合成和分解」+ 例题，梳理本节要点", "reasonCode": "R3", "minutes": 10, "source": "slice"},
    {"unitId": "WL-3-4", "taskId": "WL-3-4-drill", "title": "遮答案重做例题 + 基础题 5—8 道", "reasonCode": "R3", "minutes": 20, "source": "slice"}
  ],
  "deferred": [],
  "source": {"id": "g1-final-2027", "version": "2026-12-29.0"}
}
```

### 3.4 化学 HX-1-2（`IF-HX-TODAY-01`）— 第二节 离子反应

```json
{
  "schema": "workbench/today-plan/v0",
  "date": "2026-12-30",
  "capacityMin": 30,
  "subjectName": "化学",
  "sliceTitle": "第二节 离子反应",
  "items": [
    {"unitId": "HX-1-2", "taskId": "HX-1-2-read", "title": "读课本「第二节 离子反应」+ 例题，梳理本节要点", "reasonCode": "R3", "minutes": 10, "source": "slice"},
    {"unitId": "HX-1-2", "taskId": "HX-1-2-drill", "title": "遮答案重做例题 + 基础题 5—8 道", "reasonCode": "R3", "minutes": 20, "source": "slice"}
  ],
  "deferred": [],
  "source": {"id": "g1-final-2027", "version": "2026-12-29.0"}
}
```

### 3.5 生物 SW-1-2（`IF-SW-TODAY-01`）— 第2节 细胞的多样性和统一性

```json
{
  "schema": "workbench/today-plan/v0",
  "date": "2026-12-30",
  "capacityMin": 30,
  "subjectName": "生物",
  "sliceTitle": "第2节 细胞的多样性和统一性",
  "items": [
    {"unitId": "SW-1-2", "taskId": "SW-1-2-read", "title": "读课本「第2节 细胞的多样性和统一性」+ 例题，梳理本节要点", "reasonCode": "R3", "minutes": 10, "source": "slice"},
    {"unitId": "SW-1-2", "taskId": "SW-1-2-drill", "title": "遮答案重做例题 + 基础题 5—8 道", "reasonCode": "R3", "minutes": 20, "source": "slice"}
  ],
  "deferred": [],
  "source": {"id": "g1-final-2027", "version": "2026-12-29.0"}
}
```

## 4. cellMap（10 格）

| cellId | IF 编号 | 节 | 学科 | owner | 角色 | patch 目标 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| YW-TODAY-P208 | `IF-YW-TODAY-01` | YW-1-1 | 语文 | P-208 | 主责 owner（stage-pack） | `scope.sections.YW` + `weekPlan[0].units` | 外部待闭；提案样例，待 P-208 owner 采用 |
| YW-TODAY-P201 | `IF-YW-TODAY-01` | YW-1-1 | 语文 | P-201 | 协同 owner（todayPlan） | `todayPlans.YW-1-1` | 外部待闭；提案样例，待 P-201 owner 采用 |
| YY-TODAY-P208 | `IF-YY-TODAY-01` | YY-0-2 | 英语 | P-208 | 主责 owner（stage-pack） | `scope.sections.YY` + `weekPlan[0].units` | 外部待闭；提案样例，待 P-208 owner 采用 |
| YY-TODAY-P201 | `IF-YY-TODAY-01` | YY-0-2 | 英语 | P-201 | 协同 owner（todayPlan） | `todayPlans.YY-0-2` | 外部待闭；提案样例，待 P-201 owner 采用 |
| WL-TODAY-P208 | `IF-WL-TODAY-01` | WL-3-4 | 物理 | P-208 | 主责 owner（stage-pack） | `weekPlan[0].units`（scope 已含 WL-3-4） | 外部待闭；提案样例，待 P-208 owner 采用 |
| WL-TODAY-P201 | `IF-WL-TODAY-01` | WL-3-4 | 物理 | P-201 | 协同 owner（todayPlan） | `todayPlans.WL-3-4` | 外部待闭；提案样例，待 P-201 owner 采用 |
| HX-TODAY-P208 | `IF-HX-TODAY-01` | HX-1-2 | 化学 | P-208 | 主责 owner（stage-pack） | `scope.sections.HX` + `weekPlan[0].units` | 外部待闭；提案样例，待 P-208 owner 采用 |
| HX-TODAY-P201 | `IF-HX-TODAY-01` | HX-1-2 | 化学 | P-201 | 协同 owner（todayPlan） | `todayPlans.HX-1-2` | 外部待闭；提案样例，待 P-201 owner 采用 |
| SW-TODAY-P208 | `IF-SW-TODAY-01` | SW-1-2 | 生物 | P-208 | 主责 owner（stage-pack） | `scope.sections.SW` + `weekPlan[0].units` | 外部待闭；提案样例，待 P-208 owner 采用 |
| SW-TODAY-P201 | `IF-SW-TODAY-01` | SW-1-2 | 生物 | P-201 | 协同 owner（todayPlan） | `todayPlans.SW-1-2` | 外部待闭；提案样例，待 P-201 owner 采用 |

## 5. owner 验收命令与回滚点

### 5.1 只读自检（本草案）

```powershell
node 回执\P-200\subagents\P206回填源级方案-20261230\p210-today-five-subject-patch\check-p210-today-five-subject-patch.mjs
```

### 5.2 P-208 落盘后验收

```powershell
node 回执\P-208\check-stage-pack-v01.mjs
```

- 预期：PASS（原 slice/units/nextUnit 不变，六节 scope/weekPlan 扩充不破坏现有校验）。
- 建议 P-208 owner 同时把六节 scope/weekPlan 覆盖断言纳入官方校验；本草案 check 已用等价规则对“仅内存应用补丁后的阶段包”做模拟校验。

### 5.3 P-201 落盘后验收

```powershell
node 回执\P-201\check-today-plan.mjs
```

- 预期：现有官方示例回归 PASS；五份样例应按同一 v0.4 规则全部 PASS（本草案 check 已逐份验证）。
- 注意：现有 `check-today-plan.mjs` 只读取固定 `todayPlan.example.json` 和内置示例，不会自动读取新增五份样例；P-201 owner 采用时需新增五份样例校验或纳入统一测试清单。

### 5.4 回滚点

- P-208：落盘前先备份 `回执/P-208/stage-pack.example.v0.1.json`（原文件 sha256 可在落盘前记录）；如需回滚，恢复备份文件并重跑 `node 回执\P-208\check-stage-pack-v01.mjs`。
- P-201：**不覆盖**现有 `回执/P-201/todayPlan.example.json`；五份样例建议作为新增文件（如 `todayPlan.YW-1-1.example.json` 等）由 P-201 owner 决定。回滚即删除新增样例并重跑 `node 回执\P-201\check-today-plan.mjs`；如 owner 选择覆盖式集成，落盘前先备份原 example/check，再按备份恢复。
- 状态回滚：本草案未改任何状态；如 owner 落盘后需回退，不得把 5 个 TODAY 格从 `外部待闭` 改为已闭，仍以 P-208/P-201 正式回执与验收结果为准。

## 6. 发现的数据 / 契约冲突（需 owner 核对）

- **C-01 阶段包标识不一致（P-208 vs P-201 旧示例）**：P-208 `stage-pack.example.v0.1.json` 当前标识为 `id=g1-final-2027`、`version=2026-12-29.0`；而 P-201 `todayPlan.example.json` 及 `check-today-plan.mjs` 内置示例仍使用 `source.id=stage-2027-gaoyi-shang-final`、`source.version=2026-12-25`。本草案按任务要求统一引用 P-208 实际标识 `g1-final-2027` / `2026-12-29.0`；P-208 若落盘时升版本，五份 todayPlan 的 `source.version` 必须同步。建议 P-201 owner 采用时统一或说明兼容口径。
- **C-02 六卡“已落回”声明 vs 正式回执目录（P-210 / P-211—P-216）**：六张运行卡 header 写 “v1.0（2026-12-30 落盘...已落回 回执/P-211/，待 P-210 验收）”，但 `回执/P-211`—`回执/P-216` 目录实际只有 20261229 首棒文件（无 20261230 运行卡文件）；正式提案与 closeout 仍把学习节列为 `可闭/待落盘`。本草案只取六卡的真实标题与节标识用于 todayPlan 标题，不改学习节状态、不写 P-211—P-216；学习节不得据此写成已闭，需 P-210 与 P-211—P-216 核实落盘口径。
- **C-03 扩 scope/weekPlan 但顶层 slice/units/nextUnit 保持 SX（P-208）**：补丁只扩 `scope.sections` 与 `weekPlan[0].units` 至六节；顶层 `slice`、`units`、`nextUnit` 仍是 `SX-4-4` / `SX-4-5`。现有 `check-stage-pack-v01.mjs` 不校验 weekPlan units 与顶层 slice/units 必须一致，模拟补丁可通过；若 P-208 要求顶层 `units` 也列六节，或为五科补 `nextUnit`，需另行确认（本草案不编造其他五科 nextUnit）。

补充说明：P-205 `unitId-targetId-map.v1.1.json` 本身不提供节标题字段；五科 `subjectName` / `sliceTitle` 取自六张运行卡 `标识` 表（title），并由只读校验脚本回读卡片核对。

## 7. 未决

- 等 P-208 owner 采用 p208Patch 并回执（`node 回执/P-208/check-stage-pack-v01.mjs` PASS）。
- 等 P-201 owner 采用五份 todayPlan 样例并回执（五份 v0.4 校验 PASS + 现有 `check-today-plan.mjs` 回归 PASS）。
- 在 owner 回执前，5 个 TODAY 格仍为 `外部待闭`；本草案不更新任何正式状态。
- 冲突 C-01 / C-02 / C-03 待对应 owner 明确口径。