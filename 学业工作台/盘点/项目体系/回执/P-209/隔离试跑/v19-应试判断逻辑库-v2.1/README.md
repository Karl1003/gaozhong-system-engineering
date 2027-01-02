# v19 应试判断逻辑库 v2.1.4（正式回写 v34）

> 状态：正式源。2027-01-02 按用户裁定把 `隔离试跑/修订候选-v34/` 原样正式移植回 v19；v34 候选目录保留为历史证据，不再作为生产源。

## 版本与口径

| 项 | 值 |
| --- | --- |
| 库版本 | `v2.1.4`（`priority-patch.mjs` 的 `PACKAGE_VERSION` 与 `lib.version` 同源） |
| 基线 | `v2.1.3`（audit-patch 996 edits：993 applied / 3 already） |
| 四层判断卡 | 题型 30 / 考点 825 / 复合 40 / 真题 149；判断链覆盖 1044/1044 |
| 复合挂题 | 66/149（生物 7/7、语文 2/2；基线 91/149） |
| 板块考点清单（plateChecklists） | 11 张（D2 降级卡，不计入四层与 judgmentCoverage） |
| 第 5 层 signalCards | 独立版本 `v0.1.0-draft`；5 张新卡（`草案·未审定`）+ 3 个别名索引；不计入四层计数 |
| 构建 | 31/31 检查通过（`node build.mjs`） |
| 验收 | 60/60 通过（`node verify.mjs`，Edge 无头 CDP 全离线运行态） |

## v2.1.4 正式变更（裁定已确认通过）

- **D2 结构卡分层路由**：CP-SW-09 保留并收窄为「体细胞杂交交集法基因定位」（仅挂 GK2026-SW-19，(2)→(3) 真链）；11 张跨题复合撤销（CP-SW-01/02/04/06/11/12/14、CP-YW-01/02/03/05），整体移入 `plateChecklists`，`questionIds` 清空、原题号保留。CP-YW-05 按路线①降级为板块考点清单。
- **D3 联动卡**：0343→0379（平衡列式）、0344→0395/0442（语境分流）、0825↔0367（WL-C-0032）、0367 反向 0825/0397 等已 resolved；5 个无现成同名卡名称路由（平衡力、合力合成、受迫振动、溶液、摩尔体积）只登记 gap，不伪造指针。
- **D5 0276 别名重定向**：P206-EXAM-0276 改名「函数概念·对应关系判定」，表格信号与 steps[0] 并入 0286，0307 为取整术语主卡；0276 保留全字段别名/重定向卡（**不物理删除、不双主卡**），`reviewStatus='merged-redirect-v34-待教师审定'`，知识卡总数仍 825。上游 `content/knowledge/exam-structured/SX.json` 的 SX-GN-049 板块与名称回写仍登记待 P-402/P-206 owner 处理。
- **继续登记的 gap**：小问/选项级 questionId 缺失；5 个无现成卡名称（见上）；0276 上游 `SX.json`/`SX-B01.json` 待回写；以上均不伪造。
- **不入正式化**：v42 语文 Q10 口径对齐仅保留候选，待内容线修源后再走正式化评审；源文瑕疵 D1—D23 只登记不改源。

## 第 5 层 signalCards（独立层）

- 数据文件：`data/signal-cards-draft.json`；构建时写入 `library.signalLayer`、`library.signalCards`、`library.signalCardAliases`。
- 5 张新卡：`SIG-2026-YW-01`、`SIG-2026-SX-01`、`SIG-2026-SX-03`、`SIG-2026-HX-01`、`SIG-2026-SW-02`，均明确标注 `草案·未审定`（`statusCode='draft-unreviewed'`）。
- 3 个别名仅补索引：`SIG-2026-SX-02→QT-SX-SOLVE/CP-SX-10`、`SIG-2026-HX-03→QT-HX-EXPLAB/CP-HX-07`、`SIG-2026-SW-03→QT-SW-CHOICE/P206-EXAM-0744`。
- 独立层不改变四层计数（825/30/40/149、1044），不改既有四层卡字段；`relatedCardIds` 允许指向四层卡或 `plateChecklists`（CP-YW-01 已降级）。

## 构建与验收

```powershell
cd 学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v19-应试判断逻辑库-v2.1
node build.mjs
node verify.mjs
```

下游同步：

- `prototype/v2-split/`：v1.17，`node build-preview-v2.mjs` + `skill/p209-split-maintain/scripts/重建并校验.mjs`（67 检查 / 245 题验收）。
- `互通/v1`–`v4`：随 v19 v2.1.4 全链重建。

## 产物指纹

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `data/应试判断逻辑库.json` | 6,391,460 | `8180b2c8be229eb31ed59c5c4ccf98c11baaec759e20a62fd50ef6a9b5bcdaa3` |
| `index.html` | 5,724,211 | `824bc5f8a62e09dcccdde3fad9fb9d4d191c93edc0e6d9f8879800b5434f2786` |
| `build-report.json` | 5,968 | `17009b05aca93ef3108af278991c087ffb9a8c71036e117fb6919c246cd06040` |

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `build.mjs` | 原生全量构建：上游七科 JSON + 补编 + priority + audit + v34 补丁（`v34-candidate-patch.mjs`，保留文件名以衔接构建链）+ signalCards 第 5 层 + 页面内联 |
| `v34-candidate-patch.mjs` | v34 一等补丁链（D2/D3/D5 变换、changes、路由与缺口校验） |
| `priority-patch.mjs` | `PACKAGE_VERSION='v2.1.4'` |
| `verify.mjs` | 60 项静态 + 浏览器运行态验收（含 S1–S6 信号层、R1–R6 回归） |
| `data/changes.json` | 逐卡逐叶 before/after 变更台账（不参与门禁） |
| `data/signal-cards-draft.json` | 第 5 层信号卡草稿数据（5 卡 + 3 别名） |

## 未完成 / 后续

1. 上游 `content/knowledge/exam-structured/SX.json`、`SX-B01.json` 的 SX-GN-049 板块归属与名称/合并/主从关系待 P-402/P-206 owner 回写。
2. 5 张信号卡与四层卡仍待六科教师逐条审定；信号卡第 5 层在教师审定前保持「草案·未审定」。
3. D2 降级清单的小问/选项级单点卡与 questionId 缺口、D3 五个名称路由缺口待内容 owner 决策。
4. v42 语文 Q10 只保留对齐候选，不改正式源。
