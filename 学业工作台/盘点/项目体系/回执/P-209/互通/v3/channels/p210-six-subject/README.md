# C3 通道 · p210-six-subject（P-210 六科学习运行）

> P-209 应试专项「跨项目互通与学习吸收扩展 v3」并行通道。只做**只读结构索引**：把 P-200 派工包内 6 张六科学习节运行卡 v1.0 索引成 `entries[]`，并对齐 P-205 links、P-401 sections、P-209 v2 考法桥 live 题。卡正文不复制。
>
- 主键：`unitId`（如 `SX-4-4`）；状态：`ready-for-consumption`；生成时间：`2027-01-01T10:30:00+08:00`（固定值，保证两遍逐字节一致）
- 产物：`channel.json`（`JSON.stringify(obj,null,2)+'\n'`）、`build-channel.mjs`（复现脚本）、本 README
- 复现：在本目录执行 `node build-channel.mjs`；脚本现场读源、算 bytes/sha256、实跑 3 个只读检查，不写 channel.json 以外任何文件

## 一句话结论

6 张卡（YW-1-1/YY-0-2/SX-4-4/WL-3-4/HX-1-2/SW-1-2，共 68,248 B / 698 行）结构齐全（每张 9 个 H2：标识/nodes/types/links/evidence/gaps/运行路径/sourceRefs/待补清单），P-205 links 52 条全部对齐；但**六节与 P-209 live active 3 题（SX-4-2/SX-5-4/SX-3-2）交集为 0，卡内真题/模型卡/方法卡指针为 0，6 卡 objective 全 none、sampleIds 全 []**，且派工包 2027-01-01 实跑仍 **6/6 未落盘、24 块状态补丁待应用**，本通道只索引派工文本，不代表已落卡或已验收。

## entries 速览（数值均实算，明细见 channel.json）

| unitId | 科/项目 | bytes | 行 | P-205 links（可/修/接/无） | P-401 节 | P-209 live 题 | 宽匹配 P-209 等 |
| --- | --- | ---: | ---: | --- | :---: | --- | :---: |
| YW-1-1 | 语文/P-211 | 9,109 | 109 | 4（1/0/0/3） | 否（types 无此节） | [] | true |
| YY-0-2 | 英语/P-213 | 8,935 | 109 | 4（0/0/0/4） | 否（types 无此节） | [] | true |
| SX-4-4 | 数学/P-212 | 9,613 | 116 | 5（2/2/1/0） | 是 | [] | true |
| WL-3-4 | 物理/P-214 | 12,044 | 117 | 10（3/4/0/3） | 是 | [] | true |
| HX-1-2 | 化学/P-215 | 14,924 | 128 | 16（9/6/0/1） | 是 | [] | true |
| SW-1-2 | 生物/P-216 | 13,623 | 119 | 13（6/5/0/2） | 是 | [] | true |

- `mentionsP209=true` 是**宽口径**（正则 `P-209|真题|模型卡|方法卡|考点`）：6 卡共出现 `P-209` 87 次、`考点` 1 次（WL-3-4，且为未准入隔离候选语境），`真题/模型卡/方法卡` 均 0。这些 P-209 字样来自《六科九面样板数据-v0.1》的 sectionStats/gaps 快照，**不是题源或方法卡指针**，禁止据此挂题。
- 每张卡 `hasLinksSection=true`；`headings` 为 `##`/`###` 标题原文（≤20，本批均为 9 个 H2，无 H3）；`role` 由 DISPATCH.md §2 目标表单元格拼出（≤80 字）。

## summary 关键数

- `p205CoveredUnitsOnCards=6`；P-205 合并导出 v1.1 共 **7 卡 64 条**（可用24/待修25/待接1/无配套14），六卡 6 节 **52 条**（21/17/1/13），额外 `WL-3-1` 12 条（3/8/0/1）不在六科范围。
- `p209LiveActiveUnits=["SX-4-2","SX-5-4","SX-3-2"]`（考法桥 164 条 readiness 中仅 3 条 live.state=active：GK2026-SX-06/13/19）；`p209LiveActiveUnitsOnCards=[]`。
- `typesSectionsTotal=58`；六卡中 4 节在 P-401 sections，`YW-1-1`、`YY-0-2` 不在 sections 且无别名。
- `sixSubjectProjects=["P-211"…"P-216"]`（state-patches 实有 6 份：YW/SX/YY/WL/HX/SW）。
- 实跑只读检查（stdout 原文存 `summary.*Checks.stdout`）：
  - `check-dispatch-pack.mjs` **exit 0 PASS**：6/6 字段齐、links 52 一致；尚未落盘 6/已落盘同文 0/冲突 0；补丁待应用 24/已应用 0。
  - `land-six-subject.mjs --check` **exit 0**（只读）：6 科 PENDING、已落卡 0、补丁 0/4。
  - `check-p210-reconcile.mjs` **exit 0 PASS**：六节 links=52（21/17/1/13），九面=54（有据52/缺口2）。
- 基线哈希核对 `baselinePinChecks.allMatch=true`（v1 索引/吸收层、v2 扩展索引/考法桥、types.json 五件 bytes+sha256 与规范 §3 一致）。
- `sources[]=35`，全部现场 bytes/sha256；已用 PowerShell `Get-FileHash` 对 35 条独立复核，0 不一致。

## 怎么消费（howToConsume 摘要）

- `lookupKeys=["unitId"]`；先 `entries.find(e=>e.unitId===...)` 拿 `cardPath/bytes/sha256/headings`，正文按 `cardPath` 回读，links 明细去 P-205 导出 `cards[unitId].links`。
- 例 1 查 `SX-4-4`：5 条 links（2/2/1/0）、在 P-401、`p209LiveQuestions=[]`；不得因同属数学把 SX-4-2 的 live 题挂到 SX-4-4。
- 例 2 读 `WL-3-4`：10 条 links（3/4/0/3）、9 条 gaps（7 条教材题全 needs-repair＋九面 2 gap）；「考点」仅隔离候选说明。
- 题→节反查：本通道无 questionId 索引；先查 v2 考法桥 `p401.readiness[].live.secId`（仅 3 active），再 join 本通道与 P-205；其余 161 题 unitId=null（pending-official），163 条 candidate 仅 candidate-not-official。

## 主要 gaps（共 8 条，详见 `gaps[]`）

1. **P0** 六卡 6 节与 P-209 live active 3 节交集 0；卡内 P-209 仅九面 v0.1 快照引用。
2. **P0** 「练」节点无题源/方法卡指针：objective 全 none、sampleIds 全 []；真题/模型卡/方法卡 0 命中，隔离候选不得当 active 题源。
3. **P1** P-210 仅 6 节卡（types 58 节中 52 节未建）；YW-1-1/YY-0-2 连 P-401 节定义/别名都没有。
4. **P1** 派工包草案未落盘：实跑 6/6 缺失、24 块补丁待应用；正式目标 `回执/P-211…P-216/` 现场不存在；`--apply` 归 P-211—P-216/P-210，本通道未执行。
5. **P1** P-205 导出 64 条仅覆盖 7 节：六卡 52，差 WL-3-1 12 条；7 节待修 25 条；合并版（cards 包装 67,715 B）与 v1.1 平铺映射（88,680 B）双源需指定唯一机器源。
6. **P1** 卡内「2026-12-30 落盘/已落回」完成态措辞与现场 0/6 矛盾（landing HANDOFF 亦声明不采信 header）。
7. **P2** 六步运行路径全部「未实跑」、evidence.self 全空，是静态核对产物而非运行证据。
8. **P2** 格式/口径不一：YW/YY types 占位行、WL/SW nodes 占位行与表头差异、书名「必修第一册/必修上册/必修1」三种写法、九面 v0.1 gaps 缺 impact/nextCheck。

## proposals（共 6 条，只提案不代改，详见 `proposals[]`）

- **P-C3-01 → P-210（P1）**：运行卡 v1.1 增可选 `p209Refs`（questionIds/recallUnitIds/modelCardIds/methodCardIds/sourceSnapshot）与 `practiceRefs`，无证据给空数组。
- **P-C3-02 → P-401（P0）**：优先修 WL/HX/SW 21 条 needs-repair 并评估 SX 主观题客观化；评估 YW/YY 建节；live secId 扩关系前 163 条 candidate 不得转 active。
- **P-C3-03 → P-205（P1）**：指定 links 唯一消费源并带导出哈希；裁定 WL-3-1 归属；按 owner 解 25 条待修。
- **P-C3-04 → P-211…P-216（P0）**：按 DISPATCH 落卡＋应用 24 块补丁，P-210 按 §4 验收；或由 P-210 用 land 工具单科 `--apply`（先备份可回滚），落盘后闸门到 6/6、24/24。
- **P-C3-05 → P-200（P2）**：修正派工卡预写完成态措辞，或在 DISPATCH/HANDOFF 顶部声明状态以 check/目标文件为准。
- **P-C3-06 → P-208（P2）**：四科未入阶段包 scope（现仅 SX-4-4/WL-3-4），若应试吸收要覆盖六科需评估扩 scope，P-201 再排程。

## 边界与自检

- 只读：未改本目录外任何路径，未 `--apply`、未写状态/回执/备份、未 git、未联网；未复制卡正文；未把 candidate/隔离题/v0.1 快照当 live 映射；未重算题关系、未重建 links、未跑 P-209 正式三源。
- 无 fixture：全部数值来自现场文件解析与检查脚本实跑；`generatedAt` 为固定逻辑时间，不含 mtime/当前时钟，两遍 `node build-channel.mjs` 输出逐字节一致（最终 `channel.json` 45,671 B，sha256 前 16 位 `2AF8FEDDED0A61B7`，以现场重算为准）。
- 已知口径：`lineCount` 按编辑器行号（先去末尾单个换行再 split；六卡均无尾换行，故比 `wc -l` 多 1）；`headings` 取 `##`/`###` 标题文本（不含 `#` 标记）；`title` 取首个 H1 文本；路径一律 repo-relative 正斜杠（检查 stdout 中的绝对 root 已归一化）。
