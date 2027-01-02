# C2 p208-stage · P-208 阶段包与学习运营互通通道（P-209 互通 v3）

> 一句话：P-208 阶段包 v0.1 只有 schema+官方示例（stageId=g1-final-2027，examDate.status=estimating）；示例 scope 3 节 SX-4-4(core)/SX-4-5(safe)/WL-3-4(core) 与 P-209 live active 3 题所在节 SX-4-2/SX-5-4/SX-3-2 **交集为 0**；passLine 四键 objectiveOnly 全 true、“自评不计”，与 P-203/P-209 客观判据同口径，但 schema 未定义 passLine 子字段，且全 schema 无 questionId/回忆单元/考点指针。

## entries 结构与主键（共 84 条）

- `kind=scopeUnit`（3）：主键 `unitId`+`stageId`；字段 subject/tier(core|safe)/inP401Sections/weekPlanWeek。
- `kind=schemaField`（77）：主键 `path`（顶层 16 + 嵌套 + 示例-only 叶子）；`required` 来自 schema，`constraint` 为约束摘要，`origin=schema|schema-required-name-only|example-only`。
- `kind=passLineRule`（4）：主键 `key`=section/questionType/recitation/wordlist；含 objectiveOnly 与示例规则摘要。

## 怎么查（lookupKeys：unitId / stageId / passLine.key / schemaField.path）

- 查节归属：`entries.filter(e=>e.kind==="scopeUnit"&&e.unitId==="SX-4-4")` → core/SX、weekPlanWeek=1。
- 查过关线：`kind=passLineRule, key=section` → objectiveOnly=true、requireRelearnPass=true、relearnWindowHours=48。
- 查字段约束：`kind=schemaField, path="window.start"`；example-only 叶子（如 passLine.section.minAttempts）schema 未定义，勿当约束。
- 跨通道 join：`unitId` 与 P-401 `types.json#sections`（58 节）、P-205、P-210 同命名空间；stageId=g1-final-2027。
- P-209 题→unit 仅取 v2 考法桥 live active 3 条；其余 161 题不得臆造 unitId。

## 关键缺口（前 6 条，全量见 channel.json#gaps，共 10）

- [P1] G-P208-01 v0.1 只有 schema+示例，无正式落盘阶段包实例，getStagePack 无实现证据
- [P1] G-P208-02 示例 scope 3 节与 P-209 live active 3 题所在节交集为 0
- [P1] G-P208-03 passLine 四键 objectiveOnly 与 P-203/P-209 同口径，但 schema 未定义子字段且无题源指针
- [P1] G-P208-04 schema 无 questionId / 回忆单元 / 考点引用字段，阶段包与 P-209 题层断链
- [P1] G-P208-05 v0.1 增量 slice/units/nextUnit 供 P-204 G04 R4_NEW_UNIT 使用，但 P-204 侧对接未见落地
- [P2] G-P208-06 接口字段表.md 与 schema v0.1 多处不一致（版本停在 v0、contentRefs 无 schema、getStagePack 无契约实现）

## 提案（前 5 条，全量见 channel.json#proposals，共 7；只提案不代改）

- [P1] →P-208 P-208-V3-01 阶段包增加可选 p209Refs 指针字段与 passLine 题源指针（只放 id，不复制题面）
- [P1] →P-208 P-208-V3-02 补 schema v0.2 约束并把接口字段表升级到 v0.1，消除文档漂移
- [P1] →P-204 P-204-V3-01 G04 R4_NEW_UNIT 对接 v0.1 slice/nextUnit，回炉任务不回写阶段包
- [P1] →P-401 P-401-V3-01 题关系转 active 时优先覆盖阶段包当前 scope 节（SX-4-4/WL-3-4/SX-4-5）
- [P2] →P-210 P-210-V3-01 六科学习节运行卡按 unitId 反向引用阶段包 scope，补齐 SX-4-5 卡缺口

## 自检数字

- entries=84（scopeUnit 3 / schemaField 77 / passLineRule 4）；sources=15；gaps=10；proposals=7。
- summary 实算：requiredCount=13（含 schema 常量字段；业务必填 12）、propertyCount=16、scopeUnitCount=3、scopeUnitsInP401Sections=3、p209LiveActiveUnits=["SX-4-2","SX-5-4","SX-3-2"]、交集=[]、objectiveOnlyAllTrue=true、weekPlanWeeks=1。
- 基线 pin 现场复算：存在不一致，见 summary.baselinePins；sources 均为现场 bytes+sha256。
- 复跑：`node build-channel.mjs` 两次生成 channel.json 逐字节一致（脚本无时间戳/随机量，generatedAt 固定）。
- fixtureOnly=false：未构造演练输入；example v0.1 是 P-208 官方示例（examDate=estimating，nextUnit 标题含“待 P-402 内容确认”），不是正式落盘实例。
- 边界：只写本目录 3 个文件；未改任何其他路径，未 git、未联网；P-204/P-208/P-401 等仅出 proposals。
