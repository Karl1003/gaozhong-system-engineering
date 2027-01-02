# v26 统一题目模型层（六科 164 题）

## 定位

六科唯一权威题目模型层，`data/unified-model-cards.json` 即规范数据本体的单一源：

- 数据：`data/unified-model-cards.json`，schema `p209/exam-model-card-layer/v2`，version `v2.0-unified-164`，164 张卡 / 86 族，全部 `draft`，未教师审定。
- 数据哈希：`02fd548dc28515465797c2ece8810dda1bbbdcdcefbc56ba2a669be5f33e557c`（671,111 B，2027-01-02 v33 回写后；v32 回写后为 670,751 B / `f4742a02…213d7`；回写前为 659,051 B / `2b254237…48b9`）。
- 历史来源：由 v22（数学 19 + 物理 15 = 34 张 / 15 族）与 v24（化学 19 + 生物 22 + 语文 22 + 英语 67 = 130 张 / 71 族）合并归一；v22/v24 旧目录已按用户授权删除。`sources` 字段仅保留历史哈希与统计凭证，构建不再读取旧目录。
- 历史源哈希留档：v22 `595df7b993071ab596374c51e0eeccadd62dca589607a0a5cf8dcffced53a648`；v24 `5689d41e0683a10f2fb8c6c2a30df49798707bd3a0409626a5017ef9f520fe89`。

## 已完成的数据归一

1. **130 条 `familyId` 错链修正**：旧 v24 卡里写 `hx-01` 等流水号，族表实际 id 为 `hx-化学与生活` 等规范中文族名，130/130 无法回指；已按族表成员关系回填规范 `familyId`，并校验 `familyName` 与族名一致。
2. **族 schema 统一**：六科统一为 `id / subjectCode / subject / name / count / cardIds`；族与卡双向回指闭合。
3. **英语听力 20 条截断考点标签补全**：`听力理解（第一节` → `听力理解（第一节）`（Q1–5），`听力理解（第二节` → `听力理解（第二节）`（Q6–20）；逐条登记在数据 `repairs` 中。

## 2027-01-01 审定修订回写（v32 → v26）

- 回写 `修订候选-v32` 中落在 `models` 层的 155 条修订（124 张卡，含整组 aliases 替换）；`build.mjs` 只重算 build-report、不改数据，改数据走 `回写-v32/writeback.mjs models`。
- 回写后：`UNIFIED_MODEL_BUILD_OK bytes=670751 sha256=f4742a02…213d7 cards=164 families=86 repairs=20 familyIdFixed=130`；`UNIFIED_MODEL_VERIFY_PASS 29/29`；`version` 仍 `v2.0-unified-164`。

## 2027-01-02 v33 抽检遗留叶回写（v33 → v26，D1=A）

- 回写 `修订候选-v33` 中落在 `models` 层的 6 条修订（2 张卡：`MD-HX-06` pitfalls[1] 立方换算指数 / think / logic.model / sentenceParts.recognize 旧名「晶胞·KPF₆」改「晶胞结构·均摊与密度计算」；`MD-YW-10` pitfalls[1]、pitfalls[0] 断句错因与答案 BEH 对齐）。
- 回写脚本 `隔离试跑/回写-v33/writeback.mjs models`（before 逐字校验）；回写后 `UNIFIED_MODEL_BUILD_OK bytes=671111 sha256=02fd548dc28515465797c2ece8810dda1bbbdcdcefbc56ba2a669be5f33e557c cards=164 families=86 repairs=20 familyIdFixed=130`；`UNIFIED_MODEL_VERIFY_PASS 29/29`；`version` 仍 `v2.0-unified-164`。重建结果与 `修订候选-v33/data/models-candidate.json` 深比对 0 差异。

## 结构与统计

- 学科顺序：`SX, WL, HX, SW, YW, YY`；卡按学科顺序 + 题号排序。
- 卡数：数学 19 / 物理 15 / 化学 19 / 生物 22 / 语文 22 / 英语 67 = 164；一卡一题，题号 164 个唯一。
- 族数：9 + 6 + 19 + 22 + 21 + 9 = 86；每张卡在且只在一个族。
- 关联：题型卡 30 种、复合卡 51 种、挂复合题 99 道、单点模型 65 道。
- 字段完整性：名称、短名、工具、四层句法、逻辑六键、步骤、陷阱、答题形式、检查、来源均非空。

## 重建与校验

```powershell
cd "E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v26-统一题目模型层"
node build.mjs
node verify.mjs
```

- `node build.mjs`：读取规范数据并重算 `data/build-report.json`，不改数据内容；输出 `UNIFIED_MODEL_BUILD_OK bytes=671111 sha256=02fd548d…e557c cards=164 families=86 repairs=20 familyIdFixed=130`。
- `node verify.mjs`：`UNIFIED_MODEL_VERIFY_PASS 29/29`；含旧目录已删除断言。
- 构建无当前时间戳，`generatedAt` 固定 `2026-12-31`，连续两次构建逐字节一致。

## 使用方

- 正式 `prototype/v2-split` 数学/物理/化学/生物判断逻辑的题目模型卡统一读本目录 `data/unified-model-cards.json`。
- 正式锁定的哈希见 `源码/应试/判断.mjs` 的 `EXPECTED_MODEL_SHA256` 与 `skill/p209-split-maintain` 门禁脚本。
