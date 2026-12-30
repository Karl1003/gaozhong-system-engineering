# HANDOFF · P-200 冻结期只读复核 P-210 六科首棒（2026-12-30）

## 状态

- **状态：完成（只读复核＋§4 运行卡补齐草案）｜待续（解冻后落正式回执目录、补待补项与验收）**
- 执行：P-200 解行相应-大项目（本窗）＋三路并行子复核（语英 / 数理 / 化生）
- 写入边界：只写 `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\`；未改正式状态/回执/对账表/校验脚本/P-205/P-209/应用/content，未碰已归档的 P-203/P-204/P-205 与 P-209 冻结快照

## 本轮完成

1. 派三路子复核并行核对 P-211—P-216：
   - `map-A-语英`：P-211（YW-1-1）、P-213（YY-0-2）→ 7 条差异（中 2 / 低 5）
   - `map-B-数理`：P-212（SX-4-4）、P-214（WL-3-4）→ 12 条差异（中 7 / 低 5）
   - `map-C-化生`：P-215（HX-1-2）、P-216（SW-1-2）→ 7 条差异（中 3 / 低 4）
2. 汇总总 findings：**六科首棒事实性声明全部属实（0 失实、无高级别差异）；但六科 0/6 达到《边界与接口冻结.md》§4「学习节运行卡 v1」要求（4 科无本科卡、2 科字段不齐）；P-210 自身对账/校验/状态仍停在旧口径 50（19/17/1/13），正式 v1.1 为 52（21/17/1/13）；六科状态 workItems 全「待启动」未回写**。共 26 条差异（高 0 / 中 12 / 低 14），归并为 11 个主题组。
3. 新写只读校验脚本并正向/负向验证：`check-p210-six-subjects-review.mjs`
   - 正向 PASS（exit 0）：六节 52＝可用21/待修17/待接1/无配套13（YW-1-1=4[1/0/0/3] · YY-0-2=4[0/0/0/4] · SX-4-4=5[2/2/1/0] · WL-3-4=10[3/4/0/3] · HX-1-2=16[9/6/0/1] · SW-1-2=13[6/5/0/2]）；九面 54＝有据52/缺口2（summary＋faces 明细＋coverage 三口径互证）；六科回执存在 6/6、状态均进行中、lastReceipt 可解析；交叉核 question-map 题数、map.js 节存在、section-labs 挂接
   - 负向：改预期为旧口径 50/19 的副本 exit 1（可 FAIL），副本已删
4. 现有脚本只读复跑（均 exit 0）：`回执/P-210/check-four-subjects.mjs`、`回执/P-210/check-p210-reconcile.mjs`（旧口径 50）、`回执/P-212/check-math-sample.mjs`、`回执/P-214/check-physics-sample.mjs`

## 产物路径（绝对）

- 总 findings：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\findings.md`
- 只读校验脚本：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\check-p210-six-subjects-review.mjs`
- 交接单：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\HANDOFF.md`
- 子复核：`...\复核-P210六科首棒-20261230\map-A-语英\findings.md`、`...\map-B-数理\findings.md`、`...\map-C-化生\findings.md`

复跑命令（在任意目录）：`node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\check-p210-six-subjects-review.mjs"`

## 下一步（解冻/有写权后）

1. **P-210/P-200 口径收口（第一优先）**：`回执/P-210/check-p210-reconcile.mjs` 切到 `回执/P-205/unitId-targetId-map.v1.1.json`、基线改 52（21/17/1/13）并纳入九面逐面校验；更新 `回执/P-210/20261229-P210-六科样板对账表.md`（合计 50→52、SX 行 5 条 2/2/1/0）与 `状态/P-210.json` nextAction；对账表分列 `pairingState` 与状态四词；本目录复核脚本可直接当闸门复用。
2. **P-211/P-213/P-215/P-216 补卡**：各在本科 `回执/P-21x/` 新建 1 份 §4 全字段「学习节运行卡 v1」（schema/subject/sectionId/title/book/unit/nodes/types/links 逐条照 v1.1/evidence/gaps/sourceRefs），运行路径六步注提供方与「未核」；隔离区题只列结构验证、不入 sampleIds；状态文件回写 workItems（不得自标完成）。
3. **P-212/P-214 改卡**：P-212 按 v1.1 5 条重写（#51/#199 可用、graph/formula 待修、#explog 待接并引 P-315 第一棒回执），`sx-log`/`VIS-SX-105` 单列索引证据，更正「P-315 无实现」，补 §4 字段与九面 9/0；P-214 按 v1.1 10 条逐条（待修 4 含 `#equilibrium` 与 #71、无配套 3、待接 0），更正 P-312 表述与 owner 拆行，补 §4 字段与九面 7/2 缺面；两科增强各自 check 并回写 workItems。
4. **外部 owner 催办**：P-301 R-01/R-02 hash 透传＋R-06 数学演示登记（解主体待修）；P-402/P-401/P-400（30 条待修题、WL #71 错挂合入、隔离区准入）；P-303 R-05 参数消费；P-313/P-314/P-315/P-312 保锚点与补 prokcell/hashRoutes；P-206/P-300 exam chain；P-208 扩 scope；P-203 SX 25 候选中立验收；P-201/P-202/P-204 实跑证据（P-210-E02/E03）。
5. 旁证更正：P-200 提案 L25 的 WL-3-1 附注（实测 12 条 3/8/0/1）；P-400 清单 IF-21/IF-24 由 P-400 更正；v1.1 `note` 定稿措辞。

## 续跑补记（2026-12-30 第二轮：六科 §4 学习节运行卡补齐草案）

- 触发：主对话复核 findings/check 通过，并要求基于「六科 0/6 达到 §4 运行卡 v1」起草六科补齐草案。
- 本轮完成（只写本子智能体目录，未改 P-211—P-216 状态/回执、P-210 正式文件、content/应用、P-209 冻结文件，未碰已归档 P-203/P-204/P-205）：
  1. `run-cards-draft/_模板-学习节运行卡v1.md`：从 `回执/P-210/边界与接口冻结.md` §4（L52-L84）提取统一字段（schema/subject/sectionId/title/book/unit/nodes/types/links/evidence/gaps/sourceRefs）＋四值状态＋六步运行路径＋交付位置约束＋待补/未提供标记约定。
  2. 六张同构 Markdown 运行卡草案（每张 8 节＋待补清单，数据全部从真实文件抽取，无证据字段显式 `待补`/`未提供`）：
     - `run-cards-draft/YW-1-1-学习节运行卡.md`（P-211 语文；links 4＝1/0/0/3；nodes 7；types 待补未定义）
     - `run-cards-draft/YY-0-2-学习节运行卡.md`（P-213 英语；links 4＝0/0/0/4；nodes 7；types 待补未定义）
     - `run-cards-draft/SX-4-4-学习节运行卡.md`（P-212 数学；links 5＝2/2/1/0；nodes 7；types 5 类实计 29+9）
     - `run-cards-draft/WL-3-4-学习节运行卡.md`（P-214 物理；links 10＝3/4/0/3；nodes 0 如实；types 3 类实计 7 待修）
     - `run-cards-draft/HX-1-2-学习节运行卡.md`（P-215 化学；links 16＝9/6/0/1；nodes 8；types 3 类实计 9 待修）
     - `run-cards-draft/SW-1-2-学习节运行卡.md`（P-216 生物；links 13＝6/5/0/2；nodes 0 如实；types 3 类实计 5 待修）
  3. `run-cards-draft/build-run-cards.mjs`：可复跑生成器（只读上游数据 → 重写六张卡；上游变则重跑即可）。
  4. `run-cards-draft/check-run-cards.mjs`：只读校验脚本 ✅ PASS（exit 0）。断言：六卡存在；9 个必需节齐全；标识 schema=`shouzhong/learning-run-card/v1`、subject/sectionId/title/unit/book 与 map.js/P-209 一致；nodes 与 map.js `nodes[].k` 逐条一致（空则须标 `nodes=[]`）；types 与 P-209 `types.names`＋question-map 按 typeId 状态分布逐行一致（未定义须标待补且不得出现 typeId）；links 逐条与正式 v1.1（targetType/targetId/params/status）多重集完全一致且 status 只用四值；resource/lab/tool 目标 id 在 resources.js/section-labs/tool-index 中存在；evidence 三字段齐、mode 为 none/待补、self 标未提供/待补；gaps 含 v1.1 每条 gap 原文与 P-209 每个 gap id、每行五列非空、owner 中所有 P-xxx 均有 `状态/P-xxx.json`；运行路径 6 步且每步标提供方项目号；sourceRefs 路径全部存在且含 9 类必需来源；待补清单 ≥3 项。负向测试：把 SW-1-2 一条 link 的「待修」改为「可用」→ exit 1 并报缺/多 key，还原后复跑 exit 0。
  5. 本 HANDOFF 追加本补记与续跑提示。
- 仍待补清单（卡内 `待补清单` 汇总，详见各卡）：
  - 六科共有：`evidence.self` 未提供（本棒无自评证据）；运行路径六步均「否（未实跑）」；gaps 中 P-209 来源行的 `impact`/`nextCheck` 待补（P-209 原字段只有 kind/detail/returnTo）；`cardStatus` 为草案未落回 `回执/P-21x/`。
  - YW-1-1 / YY-0-2：`types` 未定义（types.json 无该节，待 P-206/P-402）；question-map 0 条、客观题内容待补（隔离区样例题未准入）。
  - SX-4-4：P-203 25 道客观候选待独立验收（question-map 无 reviewStatus 可验）；links 待修/待接（graph/formula 待修、#explog 待接）待 P-301/P-303/P-315。
  - WL-3-4：nodes 空（map.js nodes=[]、node-card 为空，实测事实）；九面 2 面 gap（处理路径/核心判断依据）待 P-402/P-401 补答案解析；links 待修 4 条待 P-301/P-312/P-402。
  - HX-1-2：node-card 3 节点无卡（电离方程式/自由移动的离子/原子守恒与电荷守恒，待 P-206/P-402）。
  - SW-1-2：nodes/节点卡空；SW-01.lab.related 无 prokcell 入口（待 P-314）。
- 下一步（未变，落正式时的原子动作）：解冻/有写权后各科把对应 `run-cards-draft/<节>-学习节运行卡.md` 复核确认后写入 `回执/P-21x/`（文件名去掉「草案」字样、文内标题行写版本），随后 P-210 复跑 `check-run-cards.mjs`（改路径指向正式目录）＋ `check-p210-six-subjects-review.mjs`；P-210 自身 check 切 v1.1 基线 52 仍待做；外部催办次序不变（P-301 → P-402/P-401/P-400 → P-303 → P-313/314/315/312 → P-206/P-300/P-208/P-203/P-201/202/204）。

## 续跑提示词

```text
接力。先读 学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\HANDOFF.md 与 findings.md，复跑 node 回执\P-200\subagents\复核-P210六科首棒-20261230\check-p210-six-subjects-review.mjs（六节 52＝21/17/1/13、九面 52/2、六科回执 6/6；exit 0）与 node 回执\P-200\subagents\复核-P210六科首棒-20261230\run-cards-draft\check-run-cards.mjs（六科 §4 运行卡草案 6/6 PASS；exit 0）。若仍在冻结期，只读现状不变（只写该目录）。若已解冻或有写权：①P-210 校验脚本/对账表/状态切正式 v1.1 基线 52；②各科确认 run-cards-draft 对应运行卡草案并落回 回执/P-21x/（去「草案」、文内写版本），补齐七类「待补」；③P-210 对正式目录复跑 check-run-cards.mjs；④按 owner 发催办（P-301 → P-402/P-401/P-400 → P-303 → P-313/314/315/312 → P-206/P-300/P-208/P-203/P-201/202/204）。若上游数据变化，重跑 run-cards-draft/build-run-cards.mjs 再生六卡并跑 check。不得改他人状态/回执、应用/content、已归档 P-203/P-204/P-205 与 P-209 冻结快照。
```