# v26 统一题目模型层（六科 164 题）

## 定位

把此前分裂的两套题目模型卡源合并为唯一的六科模型层：

- 输入 A：`v22-题目模型卡-v1/data/题目模型卡-v1.json`（数学 19 + 物理 15 = 34 张，15 族），SHA-256 `595df7b993071ab596374c51e0eeccadd62dca589607a0a5cf8dcffced53a648`。
- 输入 B：`v24-题目模型卡-四科扩展/data/题目模型卡四科扩展-v1.json`（化学 19 + 生物 22 + 语文 22 + 英语 67 = 130 张，71 族），SHA-256 `5689d41e0683a10f2fb8c6c2a30df49798707bd3a0409626a5017ef9f520fe89`。
- 输出：`data/unified-model-cards.json`，schema `p209/exam-model-card-layer/v2`，version `v2.0-unified-164`，164 张卡 / 86 族，全部 `draft`，未教师审定。
- 数据哈希：`2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9`（659,051 B）。

## 本轮修正的数据问题

1. **v24 全部 130 张卡的 `familyId` 都是错链**：卡里写 `hx-01` 等流水号，族表实际 id 是 `hx-化学与生活` 等，130/130 无法回指。构建按族表 `modelIds` 成员关系回填规范 `familyId`，并校验 `familyName` 与族名一致。
2. **族 schema 统一**：六科统一为 `id / subjectCode / subject / name / count / cardIds` 六个字段；v22 原有 `cardIds` 与 v24 原有 `modelIds` 归一为 `cardIds`。
3. **英语听力 20 条截断考点标签补全**：`听力理解（第一节` → `听力理解（第一节）`（Q1–5），`听力理解（第二节` → `听力理解（第二节）`（Q6–20）；只补闭合括号，不改考点信息，逐条登记在数据 `repairs` 中。

## 结构与统计

- 学科顺序：`SX, WL, HX, SW, YW, YY`；卡按学科顺序 + 题号排序。
- 卡数：数学 19 / 物理 15 / 化学 19 / 生物 22 / 语文 22 / 英语 67 = 164；一卡一题，题号 164 个唯一。
- 族数：9 + 6 + 19 + 22 + 21 + 9 = 86；每张卡在且只在一个族，族与卡双向回指闭合。
- 关联：题型卡 30 种、复合卡 51 种、挂复合题 99 道、单点模型 65 道。
- 字段完整性：名称、短名、工具、四层句法、逻辑六键、步骤、陷阱、答题形式、检查、来源均非空。

## 重建与校验

```powershell
cd "E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v26-统一题目模型层"
node build.mjs
node verify.mjs
```

- `node build.mjs` → `UNIFIED_MODEL_BUILD_OK ...`
- `node verify.mjs` → `UNIFIED_MODEL_VERIFY_PASS 29/29 ...`
- 构建无当前时间戳，`generatedAt` 固定 `2026-12-31`，连续两次构建逐字节一致。

## 正式接入

- 正式 `prototype/v2-split` 自 v1.9 起，数学/物理/化学三科模型卡统一读本目录 `data/unified-model-cards.json`，`判断.mjs` 不再分别读 v22 与 v24。
- 正式锁定的哈希见 `源码/应试/判断.mjs` 的 `EXPECTED_MODEL_SHA256` 与 `skill/p209-split-maintain` 门禁脚本。
