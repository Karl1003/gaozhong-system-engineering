# v34 候选工程：D2 结构卡分层路由 + D3 联动卡并入 + D5 P206-EXAM-0276 路线②

- 候选版本号：`v2.1.4-candidate-v34`（`priority-patch.mjs` 的 `PACKAGE_VERSION` 与库 `version` 同源）
- 候选目录（本目录，下称 CAND）：`回执/P-209/隔离试跑/修订候选-v34/`
- 基线正式源（只读，未改一字）：`回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/`（v2.1.3，build 31/31、verify 36/36）
- 上游候选：`修订候选-v33/`（78 edits 已由 D1 回写；13 张 pending 中 12 张在本候选处置，CP-YW-04 已随 D1 闭合）
- 状态：**候选，未回写正式源、未 git 提交/推送、未部署打包**；所有改动只在 CAND 与 `回执/P-209/subagents/d2d3d5-v34候选/报告.md`。
- 基线原版 README 留存：`README.v2.1.3-基线.md`。

---

## 1. 裁定口径与一等数据模型落点

### D2 结构卡分层路由（用户裁定 2027-01-02）

1. **CP-SW-09 保留复合卡并收窄为真链**：更名「体细胞杂交交集法基因定位」，只保留 SW-19 第 (2)(3) 小问构成的复合（体细胞杂交 → 交集法基因定位）；`components / interface / howCombine / boundary / think / see / order / traps / sentenceParts(三句) / logic(全部叶)` 整卡同步改写；新增 `scopeNote` 明确：
   - `compositeSubQuestions = ["GK2026-SW-19(2)","GK2026-SW-19(3)"]`；
   - (1) PEG 诱导、(4) FISH/姐妹染色单体/有丝分裂中期、(5) 表观遗传为**并列单点/缺口**，不补造缺失单点卡；其中 (5) 表观遗传挂既有知识卡 `P206-EXAM-0111`（仅顺带提及，`status=resolved` 的是「并列单点路由」，不是复合组件）；(1)(4) 登记 `GAP-D2-CP-SW-09-1 / -4`。
2. **其余 11 张撤销跨题复合、降级为板块考点清单/题级单点入口**：CP-SW-01/02/04/06/11/12/14、CP-YW-01/02/03/05（CP-YW-05 按 v33 `fixRoute` 的「降级路线①」处理）。
   - 模型落点：**新增顶层数组 `library.plateChecklists`**（不是塞进 `knowledgeCards`，避免污染 825 考法卡计数与四层覆盖；也不留在 `compositeCards` 冒充复合）。
   - 每张降级卡**整对象保留**（howCombine/interface/boundary/三句判据等旧字段在卡内折叠区可查），追加 `disposition:'downgraded-plate-checklist'`、`d2Ruling`、`plateChecklist{plateName,plateCardId,sourceQuestionIds,entries,parallelPoints,knowledgeHints,gaps}`、`sourceQuestionIds`；同时把 `questionIds=[]`、`physicsRefs=[]`，**清空复合挂接指针**，原题号只保留在 `sourceQuestionIds`（非复合挂接），杜绝伪造复合关系。
   - 6.7 原生反向索引只遍历剩余 40 张 `compositeCards`，因此被降级题的 `questionCards[*].compositeIds` 自动不再回指这些 C 卡（派生结果，不手写）。
   - 无现成单点卡的只登记 `GAP-D2-<卡号>`，不补造、不伪造指针；v33 建议的知识卡（如 CP-SW-01→0257/0262）只以 `knowledgeHints` 标「既有·建议待核」，不做选项级挂载。
3. **P206-EXAM-0276 不并入 D2**，归 D5（见下）。

### D3 联动卡并入 v34（有卡挂卡，无卡登记缺口）

- `P206-EXAM-0343`：删除「改走平衡力卡」悬空句 → 本卡对比 + 既有 `P206-EXAM-0379`《共点力平衡的条件》路由（resolved）；独立平衡力卡缺口 `GAP-D3-PINGHENG-LI`。
- `P206-EXAM-0344`：删除「改走合力」互斥句 → 语境分流到既有 `P206-EXAM-0395`《物体所受的合力》（动力学 \(a=F_{\text{合}}/m\)）与 `P206-EXAM-0442`《合力的冲量》（resolved）；`basisParts.contrasts[0]` 概念对比保留；独立「合力合成通则」卡缺口 `GAP-D3-HELI`。
- `P206-EXAM-0465`：「走受迫振动卡」→ 缺口 `GAP-D3-SHOUPUO`（`0446`/`0473` 仅提及，非同名主卡，不挂载）。
- `P206-EXAM-0001`：「转溶液子卡」→ 本卡直径区间+丁达尔判据兜底，缺口 `GAP-D3-RONGYE`。
- `P206-EXAM-0007`：「转摩尔体积卡」→ 本卡 \(V_m=V/n\) 通用定义边界，缺口 `GAP-D3-MOER-TIJI`。
- `P206-EXAM-0825`（惯性系简称）：外部术语号 `WL-C-0032` 映射到既有 `P206-EXAM-0367`《惯性参考系》（`termAliases` + `linkedRoutes`，resolved）；0367 反向挂 0825，并把既有 `P206-EXAM-0397`《非惯性系》结构化进 `linkedRoutes`（contrast-route，resolved）。
- `GK2026-YW-15.compositeIds`：D1 收窄 CP-YW-04 后已由 build 6.7 派生自动清空；本候选只在 `changes.json` 记一条 `derived-noop` 复核，**不手写该字段**。
- `P206-EXAM-0276 ↔ 0286/0307` 联动统一纳入 D5 结构（见下）。
- 路由纪律：补丁 `rel()` 校验所有 `status='resolved'` 的 `targetId` 必须真实存在于 knowledge/composite/question/plate 任一数组，否则 build 直接抛错；gap 项只允许 `targetName + gapId`，不造 id。

### D5 P206-EXAM-0276 路线②（改名 + 并入 + 别名重定向 + 主从 + 跨板登记）

1. **0286《函数》吸收正文**：0276 的表格判定信号并入 `howTested / angles[0] / see[0]`；表格逐行验证步插入 `steps[1]`（通用核对步之后）；`pitfalls` 追加「只看列出的几个数」；`motherQuestions`、`basis`、`basisParts.keyStep/criterion`、`sentence`、`sentenceParts.judge`、`logic.criterion` 同步追加；新增 `mergedFrom`（含 `notMerged` 说明：0276 旧 `steps[1]` 的 \([x]\) 区间步归 0307，且 0307 已有等价步，不重复并入）。
2. **0276 保留为别名/重定向卡**（知识卡总数仍 825，门禁改动最小、旧 id 可搜索）：
   - 改名「函数概念·对应关系判定」；`reviewStatus='merged-redirect-v34候选-待教师审定'`；
   - 旧卡全部字段快照到 `archivedCardBeforeV34`（32 个 set 叶可逐叶回溯）；
   - 全部判据叶改写为重定向口径（`redirectTo=P206-EXAM-0286`、`termMaster=P206-EXAM-0307`、`aliases`、`disposition`）；保留 `basisParts.contrasts` 2 组对比以维持 `knowledgeContrastMulti=110` 与四要素完整性；
   - 新增 `boardMigration{fromBoardId:'SX-B01',toBoardId:'SX-B02',upstreamCardId:'SX-GN-049',upstreamFile,upstreamSourceFile,status:'pending-mainline-writeback'}`；页面渲染橙色跨板迁移条。
3. **0307《高斯取整函数》主从**：新增 `masterSlave{masterCardId:'P206-EXAM-0307', deprecatedAliasCardId:'P206-EXAM-0276', ruling}` 与 `linkedRoutes`；`basis` 追加 D5 主从裁定；0276 的 `[x]` 区间步归此卡。
4. **上游只读核查（未改 content/）**：`content/knowledge/exam-structured/SX.json` 中 `SX-GN-049 = P206-EXAM-0276`，`boardId=SX-B01`，`source.file=content/knowledge/boards/SX-B01.json`；跨板 SX-B01→SX-B02 与名称/合并处置须主线经 P-402/P-206 owner 回写，登记 `GAP-D5-SX-GN-049-BOARD`（upstream-writeback）。

---

## 2. 变更清单（逐卡）

`data/changes.json`（schema `p209/v34-candidate-changes/v1`）记录 **120 条逐叶 before/after**（op：move 11 / set 83 / addField 22 / insert 1 / push 2 / derived-noop 1），并含 `cardDispositions` 13、`gaps` 19、`relations` 19、`pendingMainline` 5。

### 2.1 D2 降级 11 张（移出 compositeCards → plateChecklists，questionIds 清空，sourceQuestionIds 保留）

| 卡号 | 新板块清单名 | sourceQuestionIds（原题号，非挂接） |
|---|---|---|
| CP-SW-01 | 光合作用与生物固碳（板块考点清单） | GK2026-SW-04 |
| CP-SW-02 | 免疫细胞分化与功能（板块考点清单） | GK2026-SW-06 |
| CP-SW-04 | 群落演替与光合特性图表（板块考点清单） | GK2026-SW-10 |
| CP-SW-06 | 神经调节与脑机接口（板块考点清单） | GK2026-SW-16 |
| CP-SW-11 | 碱基编辑器与遗传病治疗（板块考点清单） | GK2026-SW-22 |
| CP-SW-12 | 免疫治疗（工程菌/新抗原/免疫监视）（板块考点清单） | GK2026-SW-12 |
| CP-SW-14 | 种间关系·密度制约·生态位·保护（板块考点清单） | GK2026-SW-20 |
| CP-YW-01 | QT-YW-INFO 信息类阅读板块考点清单 | GK2026-YW-01～05 |
| CP-YW-02 | QT-YW-LIT 小说阅读板块考点清单 | GK2026-YW-06～09 |
| CP-YW-03 | QT-YW-CLASSICAL 文言文板块考点清单 | GK2026-YW-10～14 |
| CP-YW-05 | QT-YW-LANGUAGE 语言文字运用板块考点清单（降级路线①） | GK2026-YW-18～21 |

### 2.2 D2 收窄 1 张

| 卡号 | 前 | 后 | questionIds |
|---|---|---|---|
| CP-SW-09 | 旧名（体细胞杂交×交集法等跨小问复合，components 含 PEG/FISH/表观遗传等） | **体细胞杂交交集法基因定位**；components=3（仅 (2)(3) 真链）；scopeNote 标注并列单点与缺口 | 仍 `[GK2026-SW-19]`（整题 id；小问级 id 缺失，精确到 (2)(3) 的挂接受限，见 GAP-D2-CP-SW-09-1/4） |

### 2.3 D3 联动 7 张 + D1 派生复核 1 张

| 卡号 | 处置 | resolved 路由 | 缺口 |
|---|---|---|---|
| P206-EXAM-0343 | 删悬空「平衡力卡」句，本卡对比+列式路由 | →0379 | GAP-D3-PINGHENG-LI |
| P206-EXAM-0344 | 删「改走合力」互斥句，语境分流 | →0395、→0442 | GAP-D3-HELI |
| P206-EXAM-0465 | 「受迫振动卡」改缺口 | （0446/0473 不挂） | GAP-D3-SHOUPUO |
| P206-EXAM-0001 | 「溶液子卡」改本卡兜底 | — | GAP-D3-RONGYE |
| P206-EXAM-0007 | 「摩尔体积卡」改 \(V_m=V/n\) 边界 | — | GAP-D3-MOER-TIJI |
| P206-EXAM-0825 | 简称→全称术语映射，加 termAliases `WL-C-0032` | →0367 | — |
| P206-EXAM-0367 | 反向挂 0825；0397 对比路由结构化 | →0825、→0397 | — |
| GK2026-YW-15 | D1 派生清空复核（derived-noop，不手写） | 原 CP-YW-04 引用已为空 | — |

### 2.4 D5 三张

| 卡号 | 处置 | 关键字段 |
|---|---|---|
| P206-EXAM-0286《函数》 | 并入 0276 表格信号+逐行验证步+坑+母题+判据叶 | `mergedFrom[0].cardId=P206-EXAM-0276`；steps 含「表格题逐行验证」 |
| P206-EXAM-0276 | 改名「函数概念·对应关系判定」+ 别名重定向卡 | `redirectTo=0286`、`termMaster=0307`、`archivedCardBeforeV34`、`boardMigration SX-B01→SX-B02 / SX-GN-049` |
| P206-EXAM-0307《高斯取整函数》 | 取整术语唯一规范主卡，主从裁定 | `masterSlave.masterCardId=0307 / deprecatedAliasCardId=0276` |

### 2.5 缺口总账（19 项，`data/changes.json.gaps`）

- D2 降级清单选项/小问级单点：11 项 `GAP-D2-<CP卡号>`（含 CP-YW-05 语文 q18–q21 路线待语文 owner 定）。
- D2 CP-SW-09 并列单点：`GAP-D2-CP-SW-09-1`（PEG）、`GAP-D2-CP-SW-09-4`（FISH/姐妹染色单体）。
- D3 悬空名称无卡：`GAP-D3-PINGHENG-LI / HELI / SHOUPUO / RONGYE / MOER-TIJI` 共 5 项。
- D5 上游回写：`GAP-D5-SX-GN-049-BOARD`（SX.json / SX-B01.json，pending-mainline）。

---

## 3. 前后统计（build 实测，非照抄预期）

| 指标 | v2.1.3 基线 | v34 候选 | 说明 |
|---|---:|---:|---|
| 复合考法卡 `compositeCards` | 51 | **40** | 51−11 降级；CP-SW-09 保留 |
| 板块考点清单 `plateChecklistCards` | 0（无此数组） | **11** | 新顶层数组，不计复合层、不计四层覆盖 |
| 复合挂题 `compositeLinkedQuestions` | 91/149 | **66/149** | 生物 14→7（7 张降级各挂 1 题）；语文 20→2（CP-YW-01/02/03/05 共 18 题移出，CP-YW-04 已在 D1 收窄）；其余学科不变 |
| 判断链四层覆盖 `totalCards` | 1,055 | **1,044** | 30 题型 + 825 考法 + 40 复合 + 149 真题；11 张清单不是第四层卡，不计入 |
| 生物 复合/挂题 | 14 / 14 | **7 / 7** |  |
| 语文 复合/挂题 | 6 / 20 | **2 / 2** | 仅剩 CP-YW-04（挂 YW-16）与 CP-YW-06（挂 YW-22） |
| 考点考法卡 | 825 | 825 | 0276 为别名卡保留在 825 内（方案甲；见待决） |
| 题型/真题/物理索引 | 30 / 149 / 15 | 30 / 149 / 15 | 不变 |
| 对比边界 / 多组对比 | 935 组 / 110 张 | 935 / 110 | 0276 保留 2 组 contrasts，计数不变 |
| 工具选项 / 错项排除 | 596 / 447 | 596 / 447 | 不变 |
| audit-patch | 996 edits（993 applied / 3 already） | **996 / 993 / 3** | 候选补丁在 audit 之后，不改动 996 条审计补丁 |
| build checks | 31/31 | **31/31** | 未新增/删除 check 键 |
| verify 断言 | 36/36 | **48/48** | 新增 12 条 v34 静态+运行态断言（见 verify.mjs） |

`compositeCoveragePct` 随挂题数变为 44.3%（66/149），由 build 实算。

---

## 4. 门禁命令与真实输出末行

工作目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\修订候选-v34`
环境：node v22.23.2；Edge headless（默认 `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`，可用 `P209_EDGE` 覆盖）；Windows PowerShell 7。

### 4.1 原生 build（从上游七科 JSON + 补编 + priority + audit + v34 候选补丁全量重建，不手改生成物）

```powershell
node build.mjs
```

真实末两行（`evidence/build-final.log`，exit 0；`build-run-5.log` 为同代码首次成功留痕）：

```
P209_V19_LOGIC_LIBRARY_BUILD_PASS knowledge=825 types=30 composite=40 questions=149 linked=66/149 physicsIndexed=15 contrast=825/825 toolExclusions=149/149 judgment=1044/1044
{"htmlBytes":5706276,"jsonBytes":6378378,"checks":31}
```

### 4.2 原生 verify（静态断言 + Edge CDP 运行态；写 `evidence/runtime-evidence.json` 与 6 张截图）

```powershell
node verify.mjs
```

真实末行（`verify-evidence.log`，exit 0）：

```
P209_V19_LOGIC_LIBRARY_VERIFY_PASS 48/48
```

运行态证据（`evidence/runtime-evidence.json`，schema `p209/exam-judgment-library/runtime-evidence/v2.1.4-candidate-v34`）：48 条断言全 ok；`pageErrors=0`、`consoleErrors=0`、`remoteReqCount=0`（全离线 file://）；截图 6 张（总纲/题型/考点/复合/真题/搜索）。

> 说明：verify 成功时只打印 PASS 汇总行（失败才逐条打印 FAIL），故 `verify-evidence.log` 为一行；逐条断言结果在 `evidence/runtime-evidence.json`。

### 4.3 候选新增/更新的断言（verify.mjs）

- 计数：复合 51→40、挂题 91→66、totalCards 1055→1044、version 候选串、新增 `plateChecklistCards=11`；生物 7/7、语文 2/2。
- D2：11 张清单字段与清空 questionIds/保留 sourceQuestionIds；CP-SW-09 新名/components=3/scopeNote/0111 并列路由；反向索引（SW-19 仅挂 09、YW-15 为空、被降级题无残留 C 卡引用）。
- D3：0825→0367、0343→0379、0344→0395/0442、0367→0825/0397 全部 resolved 且目标存在；5 个 gap id 齐全。
- D5：0276 改名/重定向/主卡/快照/跨板字段；0286 mergedFrom+表格信号+逐行步；0307 masterSlave。
- 完整性：19 条 resolved 路由 targetId 全部真实存在；19 gaps；`data/changes.json` 存在且 ≥100 条、13 dispositions。
- 运行态：标题/页头/总纲版本与 1044/1,055 历史留痕；复合页 40 `.card` + 11 `.plate-checklist`（清单不计入 `.card` 选择器）；搜 CP-SW-01 仅清单、搜 CP-SW-09 新名与 (2)→(3)；知识页 0276 重定向横幅+SX-B01/B02/SX-GN-049、0825 卡内路由与 WL-C-0032 别名、0286 折叠区内合并来源与逐行步；零 pageerror/console/远程请求。

---

## 5. 目录与产物

| 路径 | 说明 |
|---|---|
| `v34-candidate-patch.mjs` | **一等候选补丁**（D2/D3/D5 全部变换 + changes 记录 + 路由/缺口校验），由 build.mjs 在 audit 后、6.7 前调用 |
| `build.mjs` | CAND 副本：import 并调用补丁（6.65）；stats 新增 plate/relations/gaps/dispositions；library 新增 `plateChecklists`；写 `data/changes.json`；前端新增候选总纲面板、清单区、路由/重定向/合并/别名渲染与版本文案 |
| `priority-patch.mjs` | `PACKAGE_VERSION='v2.1.4-candidate-v34'`（正式回写时改 `v2.1.4`） |
| `verify.mjs` | CAND 副本：期望更新 + 12 条 v34 断言（48/48） |
| `audit-patch.json` / `audit-patch.mjs` | 原样复制（996 edits），未改 |
| `data/应试判断逻辑库.json` | 候选 build 生成物（6,378,378 B） |
| `data/changes.json` | **逐卡逐叶 before/after 台账**（120 条 + 汇总/处置/缺口/关系/待回写） |
| `index.html` | 候选单文件页面（5,706,276 B，内联数据） |
| `build-report.json` | 31 checks 全 true；audit 996/993/3 |
| `evidence/` | runtime-evidence.json、6 张截图、build-final.log（最终成功）与 build-run-1..5 调试留痕（run-1/2 为失败留痕，run-5 为首次成功） |
| `verify-evidence.log` | verify 真实末行 |
| `scripts/inspect.mjs`、`data/*.txt|*.json`（dump） | 只读巡检/摸底临时脚本与导出，可删，不参与 build |
| `README.v2.1.3-基线.md` | 复制自正式源的 v2.1.3 README |

---

## 6. 原样移植正式 v19 的回写步骤（建议 v2.1.4；本次未执行）

1. **复制补丁**：把 `v34-candidate-patch.mjs` 复制到正式 `v19-应试判断逻辑库-v2.1/`（与 build.mjs 同目录）。
2. **接入 build.mjs**：
   - 顶部 `import { applyV34Candidate, V34_META } from './v34-candidate-patch.mjs';`
   - 在 `applyAuditPatch(...)`（6.6）之后、6.7 反向索引之前插入 6.65 调用（CAND build.mjs L455–458 可直接照抄）；解构 `plateChecklists/relations/gaps/changes/dispositions`。
   - 数据写出对象 `library` 增加 `plateChecklists`、`candidateRelations`、`candidateGaps`、`candidateDispositions`；`stats` 增加 `plateChecklistCards/candidateRelations/candidateGaps/candidateDispositions` 与动态 `compositeCards/compositeLinkedQuestions/judgmentCoverage`（CAND 已改为实算，正式若仍是硬编码需同步）。
   - 写出 `data/changes.json`（schema 可升 `p209/v34-candidate-changes/v1`，或并入正式回写台账）。
   - 前端模板照抄 CAND：CSS（`.v34-banner/.plate-section/.plate-checklist/.route-box/.redirect-banner/.merge-banner`）、`routesHtml/plateSectionHtml/v34PanelHtml`、`renderGuide/renderKnowledge/renderComposites` 接入点、hero/title/eyebrow/footer 版本文案。
3. **版本**：`priority-patch.mjs` `PACKAGE_VERSION` 由 `v2.1.3` 升 **`v2.1.4`**；`lib.version` 与页面版本串同步（去掉 `-candidate-v34` 后缀）；README 新增 v2.1.4 段（可把本文件第 3、4 节并入）。
4. **verify.mjs**：照 CAND 同步期望（51→40、91→66、1055→1044、语文 6/20→2/2、生物 14/14→7/7、新增 plateChecklists=11 与 12 条断言；运行态选择器以 CAND 为准），正式跑 `node build.mjs` + `node verify.mjs`，留存 48/48 证据。
5. **audit-patch 不追加结构移动**：11 张卡的 move 与 questionIds 清空属于结构迁移，纯字段 edits（audit-patch）不适合；建议保留独立 `v34-candidate-patch.mjs` 步骤（或主线另建结构迁移补丁）。若主线要求单一补丁链，可把 83 条 set/22 条 addField/insert/push 转成 audit seq 997+，但 **move/数组搬运必须由迁移代码完成**，不能伪装成字段 edit。
6. **上游 content/ 回写（P-402/P-206 owner，不在 v19 目录）**：`content/knowledge/exam-structured/SX.json` 的 `SX-GN-049`（=P206-EXAM-0276）板块 SX-B01→SX-B02、名称与合并/主从处置；`content/knowledge/boards/SX-B01.json` 同步；回写后重跑 v26 模型层校验（v26 当前 29/29，本候选未改 v26）。
7. **正式形态二选一（待主线裁定，见第 7 节）**：0276 保留别名卡（本候选方案，知识卡 825 不变）或物理删除+独立 redirects 表（需改计数与搜索）。
8. **v2-split / 互通层**：本候选未改 `prototype/v2-split/`（v1.16，245/245、门禁 67）与互通数据；若主线确认 0276 别名/0286 合并，需另开任务评估 v2-split 题目模型与互通索引是否同步（尤其 SX-GN-049 板块与 0276/0286/0307 关系）。

---

## 7. 边界与还需主线/教师决定的事项

1. **0276 正式形态**：候选=保留全字段别名/重定向卡（825 不变、可搜索、可回溯）；备选=物理删除并建独立 redirects 表（计数变 824、verify/页面/互通需同步）。推荐前者：可回滚、不丢溯源，且 `archivedCardBeforeV34` 已留全量快照。
2. **上游 SX-GN-049 板块与命名**：候选只改判断库副本；`SX.json`/`SX-B01.json` 未动，需 P-402/P-206 回写并确认 sourceRef 与溯源（`GAP-D5-SX-GN-049-BOARD`）。
3. **小问级 id 缺失**：SW-19 只有整题 id，CP-SW-09 的 (2)(3) 精确挂接、11 张降级清单的选项/小问单点化均缺题级 id；候选不伪造，需 P-203/P-206 与内容 owner 补 id 或确认整题级入口即可。
4. **CP-YW-05 语文路线**：q18–q21 按「降级路线①」拆为板块清单；若语文 owner 认为 q20 病句诊断链/q21 义项归纳链应保留单题内部复合，需另开候选（不与跨题复合混同）。
5. **D3 语境路由复核**：0344→0395/0442 是语境分流建议（非同名卡），0343→0379 为平衡列式路由；正式回写前建议物理/化学 owner 各复核一次语境适配；5 个缺口名称（平衡力/合力合成/受迫振动/溶液/摩尔体积）是否补卡由内容生产流程决定，候选不补造。
6. **教师审定状态**：候选卡 `reviewStatus` 含 `merged-redirect-v34候选-待教师审定` 等候选标记；通过教师审定前不得把候选当定稿，不写「已过关」。
7. **未做事项**：未改正式 v19/v26/v2-split/互通/状态/缺口账/台账/接力入口；未 git 操作；未部署打包；未改 `content/` 与 D 盘数据；任务产物均在 CAND 与指定报告目录。
