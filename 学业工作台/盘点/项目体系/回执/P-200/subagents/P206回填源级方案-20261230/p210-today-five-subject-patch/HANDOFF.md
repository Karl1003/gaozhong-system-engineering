# HANDOFF · P-210 今日链五科最小补丁草案（P-208 / P-201）

- 状态：**完成（只读草案，仅写本子目录；未改任何正式文件/状态/回执/content/应用）**
- 日期：2026-12-30（P-200 16:52 冲刺）
- 目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230\p210-today-five-subject-patch\`

## 产物与哈希

| 文件 | 字节 | SHA256 |
|---|---:|---|
| `p210-today-five-subject-patch.json` | 17,112 | `4b6ed1c5939a86b9f18befcf701b4cae806b0ad45834d05d781d47eaef87f0fc` |
| `p210-today-five-subject-patch.md` | 14,599 | `e4bb9bdd1d099701518bfa8669533d38467bf01e493b9fab0954aa3dd5329d5f` |
| `check-p210-today-five-subject-patch.mjs` | 25,759 | `cc80022eeff37034c34d8ec09b9390f9c6303b7b1e34a29a99666bb1b4d4b4fa` |

只读基线（未改官方文件，实跑通过）：

- `node 回执/P-208/check-stage-pack-v01.mjs` → `PASS stage-pack v0.1：slice=SX-4-4，units=2，nextUnit=SX-4-5（firstTask=SX-4-5-read），v0 旧例兼容`
- `node 回执/P-201/check-today-plan.mjs` → `PASS todayPlan 三处同数：items=2 minutes=30/30（v0.1示例）；phasePack 示例 items=1 minutes=10/25（R4/phasePack）；全顺延日示例 items=0 deferred=1（R4/CAPACITY，无 overflow）；空窗日示例 items=0 deferred=0 emptyState=NO_NEXT_UNIT_SINGLE_SLICE；反向对照 4 项均报错`

## 只读校验实跑输出（末尾摘要）

```text
INFO selfJson=4b6ed1c5939a86b9f18befcf701b4cae806b0ad45834d05d781d47eaef87f0fc
INFO stagePackBase=3000e3e71832e24e0acf5f7fbe39a8d12c053a992d3ab3fcb48644721b8e02cf
INFO closeout=b26803ffe5f942fa0635a913afbda1b9943f176550dc59fcb39462bc3c71ca1b
INFO plan YW-1-1 语文 沁园春·长沙 items=2 minutes=30/30 views=2/2/0
INFO plan YY-0-2 英语 Reading and Thinking items=2 minutes=30/30 views=2/2/0
INFO plan WL-3-4 物理 4 力的合成和分解 items=2 minutes=30/30 views=2/2/0
INFO plan HX-1-2 化学 第二节 离子反应 items=2 minutes=30/30 views=2/2/0
INFO plan SW-1-2 生物 第2节 细胞的多样性和统一性 items=2 minutes=30/30 views=2/2/0
SUMMARY pass=341 fail=0 subjects=5 plans=5 cellMap=10 patchOps=5 conflicts=3
RESULT PASS
```

校验覆盖：
- P-208 补丁：OLD 与官方 base 一致；5 个 operations 在内存应用后等于 NEW；六节 scope 精确覆盖（YW-1-1 / YY-0-2 / SX-4-4 / WL-3-4 / HX-1-2 / SW-1-2，safe 仅 SX-4-5）；weekPlan[0].units 六节无重复；SX/WL、`slice`/`units`/`nextUnit`、id/version/updatedAt 等全部保持原值；按 `check-stage-pack-v01.mjs` 同规则模拟校验 0 错。
- P-201 五份 plan：全部过 v0.4 全规则（字段、枚举、分钟和 30/30、taskId 唯一、deferred=[]、无 emptyState、三处视图同数 2/2/0、source 标识 `g1-final-2027` / `2026-12-29.0`）；`subjectName`/`sliceTitle` 回读六卡标题一致。
- cellMap：10 格 = 5 个 TODAY IF ×（P-208 5 + P-201 5）；IF 与 closeout JSON 的 5 个 `外部待闭` 今日格一一对应；所有 cell 状态为 `外部待闭`、采用状态为「提案样例，待 owner 采用」。
- 源路径全部存在；MD 关键标题与五科标题/IF 均存在；3 条冲突记录 C-01/C-02/C-03 均已落盘。

## 未决

1. **等 P-208 owner 采用**：按 `p208Patch` 应用 `scope.sections` + `weekPlan[0].units`，跑 `node 回执/P-208/check-stage-pack-v01.mjs` 并回执；本草案未改官方阶段包。
2. **等 P-201 owner 采用**：五份 todayPlan 样例纳入正式样本/校验并跑 `node 回执/P-201/check-today-plan.mjs` + 五份 v0.4 校验；现有官方 `check-today-plan.mjs` 不会自动读取新增样例，采用时需新增校验入口。
3. **5 个 TODAY 格状态不变**：`IF-YW/YY/WL/HX/SW-TODAY-01` 仍为 `外部待闭`，在 P-208/P-201 均正式回执并验收前不得写已闭/已通。
4. **冲突待 owner 明确**：
   - C-01：P-208 阶段包标识 `g1-final-2027` / `2026-12-29.0` 与 P-201 旧示例 `stage-2027-gaoyi-shang-final` / `2026-12-25` 不一致；本草案统一用 P-208 实际标识，P-208 若升版本需同步五份 plan 的 `source.version`。
   - C-02：六卡 header 写已落回 `回执/P-211/`，但 `回执/P-211`—`P-216` 实际只有 20261229 首棒文件；本草案只用六卡标题/节标识，不写学习节已闭。
   - C-03：补丁扩 scope/weekPlan 但顶层 `slice/units/nextUnit` 保持 SX-4-4/SX-4-5；现有 stage-pack 校验模拟可通过，若 P-208 要求顶层 `units` 列六节或补五科 `nextUnit`，需另行确认且不得编造。

## 下一句续跑提示词

> 续跑：读 `回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/HANDOFF.md`，接 P-208 / P-201 owner 对 `p210-today-five-subject-patch.json` 的采用回执：核对 P-208 是否按 `p208Patch` 落盘且 `node 回执/P-208/check-stage-pack-v01.mjs` PASS、P-201 五份 todayPlan 样例是否过 v0.4 且 `node 回执/P-201/check-today-plan.mjs` PASS；同步确认 C-01（source.id/version）、C-02（六卡落盘口径）、C-03（顶层 units/nextUnit）；仅在 owner 正式回执并验收后更新 5 个 TODAY 格状态，只写 P-200 子目录，不改官方状态/回执/content/应用。