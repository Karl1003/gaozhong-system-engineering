# GLM-5.3-Flash 评审意见（两轮合并版）：三位一体架构 v2.0

- 日期：2026-12-08
- 评审人角色：GLM 5.3 Flash（外部架构评审）
- 评审对象：`产出物\台\学业工作台\规划\三位一体架构-v2.0.md` + `three-domain-architecture.v2.json` + `三位架构模块清单-v2.csv`
- 本文件用途：**交给 DeepSeek V4.1 Flash 选择性执行**。执行人只改文档与索引设计，不碰生产。
- 执行产出：架构 v2.1（主报告 + v2 JSON 同步修订）+ 改动对照表。

---

## 0. 两轮评审记录

| 轮次 | 做了什么 | 结果 |
|---|---|---|
| 第一轮 | 按速读包全量评审 | 2 条 P0、3 条 P1、2 条 P2、2 条过度设计、3 条迁移风险 |
| 第二轮（复核） | 逐条核对第一轮证据（读源文件验证），补查门禁体系、题库回链、registry 状态 | 第一轮全部成立；新增 R2-1、R2-2 两条；P1-4 证据加强 |

第二轮已核实的证据：
- `content/boundaries/registry.json`：toolbox `tools = 18`，knowledge owns 含“970 题”，无 `supersededBy` 字段。
- `three-domain-modules.v1.json`：K-FORMULA `parentModule = K-MODEL`；v2 JSON 中 K-FORMULA `group = K-METHOD`。两份 registry 已实际漂移。
- v2 主报告存在“X 不拥有任何产品正文”表述，与 X-Question 本体字段（题干/选项/答案/解析）冲突。
- v2 主报告同时存在 G1–G8（§9.3 构建门禁）与 F1–F8（§15 适应度函数），内容重叠。
- v2 主报告全文 **0 次**提到 `status.json`：B-BUILD-STATUS 现状面板没有任何数据源定义。

> 核验更正：第二轮曾用 `| G1 |` 正则误判“G 表不存在”；实际 §9.3 单元格写作 `G1 ID`，表是存在的。复核后确认 G1–G8 与 F1–F8 双表并存，D4 成立。

---

## 1. 立即执行项（v2.1，只改文档/索引设计，不碰生产）

### D1（原 P0-1）修“X 不拥有任何产品正文”的矛盾

- 改法：全部出现处（主报告 §2.3、§15 F1、ADR-001/ADR-003 措辞；v2 JSON `contracts.XPractice.rule`、`objectModel.bodyRule`）统一改为：
  > “X 不拥有 K/T/B 的正文；题目正文是 X 自己的 canonical 本体。”
- F1 同步改为：同一 body/hash 不得出现在**非 owner 域**；按 owner 白名单校验，不做全局查重。
- 验收：全文搜索“不拥有任何产品正文”为 0 处；F1 措辞与 D1 一致；ADR-001/003 不再含旧表述。

### D2（原 P0-2）registry 收口，宣布 v2 为唯一 canonical

- 改法：
  1. `three-domain-modules.v1.json` 与 `content/boundaries/registry.json` 顶部各加 `"supersededBy": "content/indexes/three-domain-architecture.v2.json"` 和 `"status": "superseded-frozen"`；**不改两份文件的其他数据**。
  2. 主报告 §15 的 F4/F5 明确写“registry = three-domain-architecture.v2.json”。
- 验收：两份旧 registry 可被脚本读到 `supersededBy`；报告内无第二处“registry 指称”歧义。

### D3（原 P1-4）补 B-BUILD-STATUS 数据契约

- 改法：主报告 §7 后新增一节 `status.json` schema：
  - 四段：`version`（版本/门禁/探针）、`moduleHealth`（域→模块→status/version/maturity）、`contentDebt`（64 表 verified/debt 统计）、`nextSteps`（风险/待办/里程碑）；
  - 每段带 `generatedAt` + `source`（脚本名）；
  - 规则：能从 P4/探针/registry 自动生成的字段一律脚本生成；人工字段白名单只留“风险 owner、里程碑日期”。
- 只写 schema，**不建页面、不写 status.json 数据文件**。
- 验收：报告含完整 schema 示例；JSON 版本号升为 v2.1。

### D4（新 R2-1）合并 G1–G8 与 F1–F8 双门禁清单

- 证据：G1≈F3、G2≈F5、G3≈F2、G5+G7≈F6、G6≈F7，双清单会各自漂移。
- 改法：合并为一张门禁表（放 §15），列：`编号 / 检查内容 / 类型（构建时检查|持续不变量）/ owner`；原 G/F 编号在对照列保留一次映射，避免旧引用断链。
- 验收：报告中只剩一张门禁表；合并后总数 ≤ 10 条，无重复项。

### D5（原 P1-3）公式双源过渡规则写入 M4

- 改法：M4 波次描述加一条门禁：过渡期 `巧传成范/moju-formulas.js` 由构建脚本从 K-FORMULA 数据**单向生成**，禁止手改；T-FORMULA/T-CALC 只读生成物并按 `formulaId` 引用 K。
- 只写规则，不实施数据迁移。
- 验收：报告 M4 行含该门禁；ADR-005 补一句过渡规则。

### D6（原 P1-5）M3 法式 tab 的名实声明

- 改法：M3 波次描述加一句：法式 tab 在 M3 阶段嵌入旧 `AI主题全景.html`，界面必须标注“参考层·旧版全景（未按面板重组）”；面板级导航在 M3 只对营造/器用生效；B1/B2/B5 按面板拆分另立波次（M4 之后）。
- 验收：报告 M3 行含该声明。

### D7（执行纪律）改动对照表

- v2.1 交付时必须在报告末尾附“改动对照表”：`编号（D1–D6）/ 改前措辞 / 改后措辞 / 所在文件`。
- 没有对照表的 v2.1 视为未完成。

---

## 2. 暂缓项（记录到 openQuestions，M4 后处理，本轮不做）

| 编号 | 内容 | 原因 |
|---|---|---|
| R2-2 | 掌握度聚合依赖题目回链，970 题中 886 题无板块归属；M6 前需补 `knowledgeRefs` 或先按学科聚合 | 涉及题库数据，属 M6 |
| P2-6 | “台是视图”与“台=模块”表述统一为“台是 collection 模块的用户视图” | 措辞优化 |
| P2-7 | T-Run/T-Artifact 仅在有导出产物时持久化 | 涉及运行时实现 |
| OD-1 | S 层五模块合并（S-OBS 并入 S-BUILD；S-RUNTIME 降为运行形态） | 结构调整，影响面大 |
| OD-2 | 删除 `relatedTo` 引用类型，弱关联走 `refs` 数组 | 契约变更 |

---

## 3. 红线（DeepSeek 执行时不得越过）

1. 不改 `应用/index.html`、`应用/config/workbench.json`、`法依程式/AI主题全景.html`、`subtables.json`。
2. 不新增第四位业务；不把 X-PRACTICE 拆成独立域。
3. 不推翻 B 的 3×3 面板结构；不删 10 类核心对象中任何一类。
4. 不动 v1/boundaries 两份旧 registry 的正文数据（只加 `supersededBy`/`status` 两个字段）。
5. 不做公式数据迁移、不建建设台页面、不写 status.json 数据文件——这些属 M3/M4，不在 v2.1 范围。
6. 每处修改必须与 v2 JSON 同步（主报告与 JSON 不允许出现口径差）。

---

## 4. v2.1 验收清单

- [ ] “不拥有任何产品正文” 0 处；F1 为 owner 白名单表述
- [ ] 两份旧 registry 有 `supersededBy` + `status: superseded-frozen`
- [ ] F4/F5 指明 canonical registry 是 v2
- [ ] 报告含 status.json schema（四段 + generatedAt + source + 白名单规则）
- [ ] G/F 合并为一张门禁表，含旧编号映射
- [ ] M4 含 moju-formulas.js 单向生成门禁；ADR-005 有过渡规则
- [ ] M3 含法式 tab“未重组”声明
- [ ] 报告末尾有 D1–D6 改动对照表
- [ ] 主报告与 v2 JSON 数字、口径、ADR 措辞一致
- [ ] 生产文件 hash 不变（`应用/index.html` SHA256 `843E279D...`）

---

## 5. 给执行人的一句话

你是执行者，不是再审者：**只做 D1–D7，选择性跳过 §2 暂缓项，守住 §3 红线，交出 §4 验收清单和改动对照表。** 对某条意见有异议时，不要静默改方向——在对照表里标“采纳/部分采纳/不采纳 + 一句理由”。

---

## 6. 执行记录（2026-12-08）

| 编号 | 决定 | 实际改动 |
|---|---|---|
| D1 | 采纳 | 报告 §2.3 改写并补“跨域不复制、域内自有”；§15 F1 改 owner 白名单；ADR-001/003 措辞同步；JSON `ADR-001/003`、`XPractice.rule` 同步 |
| D2 | 采纳（微调） | v2 JSON 升 `three-domain-architecture/v2.1` 并加 `revision` 段；v1 与 boundaries 加 `supersededBy` + `status: superseded-frozen`，原状态存入 `previousStatus`（避免覆盖丢失） |
| D3 | 采纳 | 报告新增 §7.7 `status.json` 契约（四段 + `source` + 人工白名单）；JSON 新增 `contracts.BBuildStatus`；未建数据文件、未建页面 |
| D4 | 采纳 | 报告 §9.3 改为映射说明（6 行），§15 合并为 F1–F8 单表（含类型/原编号列）；JSON `fitnessFunctions` 加 `type`/`legacy`/`registry` |
| D5 | 采纳 | 报告 ADR-005 与 M4 行加单向生成门禁；JSON `ADR-005` 与 `migration.M4` 同步 |
| D6 | 采纳 | 报告新增“M3 的名实边界”小节；M3 行与 JSON `migration.M3` 同步 |
| D7 | 采纳 | 报告 §19 改动对照表；本表为执行侧记录 |
| P2-6/P2-7/R2-2/OD-1/OD-2 | 不采纳（暂缓） | 全部写入 v2 JSON `openQuestions` Q11–Q15，附建议与理由 |

红线自检：生产 `应用/index.html` SHA256 前 16 位仍为 `843E279DC965797C`；未新增第四域；未改 B 的 3×3；旧 registry 仅加元数据。

结论：GLM 评审两轮意见闭环完成，v2.1 可进入 M3。

