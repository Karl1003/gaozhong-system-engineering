# P-205 第五棒（v1.1 合并版）独立只读复核 · findings

- 复核时间：2026-12-29 14:10–14:14 CST｜复核角色：P-200 只读复核子任务｜方式：只读复跑 + 独立回源核对，未改任何正式状态/回执/脚本/数据
- 复核对象：`调度/P-205.md`、`回执/P-205/20261229-第五棒-合并版v1.1回执.md`、`状态/P-205.json`、`合并版-unitId-targetId-map.v1.1-draft.json`、`给-合并版-links.draft.json`、`check-merged-v1.1.mjs`、`check-four-subjects-links.mjs`、`check-link-targets.mjs`、`check-e05-e06.mjs`、`subagents/merged/{build-merged-v1.1,negative-merged}.mjs`、`subagents/map-v1/negative-test.mjs`、`subagents/map-four/negative-four.mjs`

## 结论：PASS（可验收，无阻塞项；附 5 条非阻塞提示/缺口）

验收判据（7 节 64 条、v1 25 行原样保留、导出 7 卡、资源口径「匹配即列」、SX-4-4 #51/#199 处理、越界未改）全部成立；全部脚本复跑 exit 0；未发现编造、越界写入或把待修/无配套写成可用。提示项不改变本棒 PASS 判定，但建议在合入正式 v1.1 / 扩展校验时处理。

## 一、命令复跑与关键输出行

| 命令 | exit | 关键输出 |
| --- | ---: | --- |
| `node 回执/P-205/check-merged-v1.1.mjs` | 0 | `check-merged-v1.1（只读）PASS：v1.1 合并草案 64 条（v1 25 原样保留 + SX-4-4 匹配资源增补 2〔#51/#199〕+ 四科 37 原样并入）；可用 24 / 待修 25 / 待接 1 / 无配套 14；7 节覆盖 WL-3-4、SX-4-4、WL-3-1、YW-1-1、YY-0-2、HX-1-2、SW-1-2；导出草案 7 张卡逐行一致；mergedChecks 与实算一致`；分节：WL-3-4 10〔3/4/0/3〕、SX-4-4 5〔2/2/1/0〕、WL-3-1 12〔3/8/0/1〕、YW-1-1 4〔1/0/0/3〕、YY-0-2 4〔0/0/0/4〕、HX-1-2 16〔9/6/0/1〕、SW-1-2 13〔6/5/0/2〕 |
| `node 回执/P-205/subagents/merged/negative-merged.mjs` | 0 | `negative-merged: 7/7`；A v1 行被改→`v1 行未原样保留：WL-3-4 行[0] 与 v1 不一致`；B 四节丢行→`YW-1-1 行数 3 ≠ 四科草案 4`+`总条数 63 应为 64`；C 无配套填 targetId→`status=无配套 必须 targetId=null`；D 待修 clickable=true→`只允许在 status=可用 时为 true`；E summary 改→`summary.可用=3 应为 2`；F 导出 links 改→`与合并映射不一致`；G mergedChecks 篡改→`mergedChecks.total=63 应为 64` |
| `node 回执/P-205/check-link-targets.mjs` | 0 | `check-link-targets v1（只读）PASS：映射 25 条（可用 6 / 待修 14 / 待接 1 / 无配套 4 / 待核 0），覆盖 WL-3-4、SX-4-4、WL-3-1；导出与映射一致（3 张卡，2 份导出）` |
| `node 回执/P-205/check-four-subjects-links.mjs` | 0 | `check-four-subjects-links（v1.1-draft，只读）PASS：草案映射 37 条（可用 16 / 待修 11 / 待接 0 / 无配套 10），覆盖 YW-1-1、YY-0-2、HX-1-2、SW-1-2；导出草案 4 张卡与映射逐行一致（4 张卡）` |
| `node 回执/P-205/check-e05-e06.mjs` | 0 | `check-e05-e06（静态）PASS：E05 降级/返回规则 + E06 地毯式跳转静态遍历`；`映射 25 条（可用 6 / 待修 14 / 待接 1 / 无配套 4）；运行态点击：未做；三条点击链截图：未做（不伪造）` |
| `node 回执/P-205/subagents/map-v1/negative-test.mjs` | 0 | `negative-test PASS：5/5 反例全部退出码 1` |
| `node 回执/P-205/subagents/map-four/negative-four.mjs` | 0 | `negative-four: 5/5` |
| `node 盘点/项目体系/relay-dispatch.mjs --check` | 0 | `项目体系校验 PASS：项目 50 个（元素 249 个）；对话槽位 46 个；错误 0。` |

反例运行后 `subagents/merged/` 仅剩 `build-merged-v1.1.mjs / negative-merged.mjs / survey-merged.mjs`，无 `neg-*` 临时文件残留。

## 二、独立核对（不依赖交付脚本口径）

### 1. 7 节 64 条与分节计数 —— 一致
独立遍历合并映射 `links`（64 行，`draftKind=merged（第五棒）`、`version=v1.1-draft`、`schema=shouzhong/unit-target-map/v1`）：
- 分节 total/可用/待修/待接/无配套/clickable：WL-3-4 10/3/4/0/3/3、SX-4-4 5/2/2/1/0/2、WL-3-1 12/3/8/0/1/3、YW-1-1 4/1/0/0/3/1、YY-0-2 4/0/0/0/4/0、HX-1-2 16/9/6/0/1/9、SW-1-2 13/6/5/0/2/6；合计 64，可用 24 / 待修 25 / 待接 1 / 无配套 14 / clickable 24，与 `mergedChecks` 与回执表逐项相同。
- 行级不变量：全部行 `status` 仅四词（无待核）；`clickable===true` 当且仅当 `status=可用`（24/24 双向成立）；`targetId===null` 只出现在 `无配套`（14 行，无 `无配套` 却非 null）；必填字段（unitId/targetType/targetId/params/source/status/clickable/clickCondition/owner/evidence/note）零缺失；12 条 resource 行无重复 targetId。

### 2. v1 25 行与四科 37 行「原样保留」—— 成立
- 逐行 `JSON.stringify` 深等：v1 全部 25 行在合并映射中都能找到逐字段完全相同的行；四科 37 行同理（`all preserved = true` ×2）。
- 顺序：合并 links 索引 0–12 = v1 0–12；13–14 = 新增 SX 资源；15–26 = v1 13–24；27–63 = 四科 0–36，未穿插。四科 37 行在合并中的索引恰为 27–63 连续。
- 指纹回算：`mergedFrom.v1RowsSha256=646ada88e4a9265ac170ccbd8bcc2f3fc76b457c28653859f19c25ace3be50c1` 与 `sha256(JSON.stringify(v1.links))` 一致；`fourRowsSha256=9e40a2768da37108e9d6fb5ba0f170ed4137a9a390e4add66d9b517469def44a` 一致。

### 3. 导出 7 卡与映射一致 —— 成立（附口径说明）
- 卡序与元数据：P-214/WL/WL-3-4 → P-212/SX/SX-4-4 → P-214/WL/WL-3-1 → P-211/YW/YW-1-1 → P-213/YY/YY-0-2 → P-215/HX/HX-1-2 → P-216/SW/SW-1-2，7 卡。
- 每卡 links 与合并映射同节行在字段 `targetType/targetId/params/status/clickable/clickCondition/owner/evidence/note`（+无配套行 `suggestedTargets`）上逐字段一致；逐行深比较显示差异仅是导出**按设计省略**了 `unitId` 与 `source`（导出卡本身带 unitId，属于卡内 scoped 行），以及 `suggestedTargets` 字段位置变化，不丢信息。
- summary 逐卡独立回算 = 映射同节统计；pairingState 7 卡：SX-4-4 `has_clickable`（原 v1 pending，因新增 #51/#199 可用 2）、YY-0-2 `no_pairing`（可用 0、待修 0），其余 5 卡 `has_clickable`，与回执表一致。
- 字段集与正式 v1 导出一致（top-level 多 `purpose`、`cardTitleNote` 为说明性新增；`consumeRules`/`degradeCopy` 与 v1 同构：noPairing=「本节暂无配套工具/实验」、pending=「即将直达」）。`consumeRules` 6 条（v1 6 条、四科 7 条）。

### 4. 资源口径「匹配即列」与 SX-4-4 #51/#199 —— 成立（规则文字有一处不全，见提示 G1）
独立加载 `应用/data/resources.js`（`WB_RESOURCES`，211 条）按 `sectionId` 实扫，与合并映射 resource 行比对：

| 节 | resources.js 中 sectionId=本节 的条目（实际标题） | 合并资源行 | 判定 |
| --- | --- | --- | --- |
| SX-4-4 | #51《4.4 对数函数（站内检索：对数函数 指数函数与对数函数）》国家中小学智慧教育平台·外链·站内检索；#199《对数函数 · 对数函数参考（定义域、渐近线与单调性）》数学乐·外链·阅读 | #51 可用、#199 可用 | 真匹配，2/2 列行且可用，与「匹配即列」相符 |
| YW-1-1 | #1《沁园春·长沙（站内检索）》 | #1 可用 | 沿用第四棒 |
| HX-1-2 | #22《离子反应 · 反应物与生成物》；#84《离子反应 · 糖和盐溶液》 | #22、#84 可用 | 沿用第四棒 |
| SW-1-2 | #27《1.2 细胞的多样性和统一性》；#95《细胞的多样性和统一性 · Cell Size and Scale》 | #27、#95 可用 | 沿用第四棒 |
| YY-0-2 | 无（sectionId=YY-0-2 为 0 条） | resource 无配套（targetId=null） | 相符（但见 G4） |
| WL-3-4 | #77《4 自由落体运动》、#205《自由落体运动 · 斜抛运动》均 sectionId=WL-3-4，但内容属 WL-2-4 | 未立行；另保留 v1 #71 待修（现挂 WL-2-4） | 错挂不立行，合并 gaps 有专条记录「错挂资源未立行：#77/#205」（候选 C-04/C-05） |
| WL-3-1 | #74/#204《实验：探究小车速度随时间变化的规律》sectionId=WL-3-1，但内容属 WL-2-1 | 未立行；保留 v1 #19/#66/#67 待修（现挂 WL-2-1） | 整章互换已在 gaps 记录 |

- SX-4-4 #51/#199：`targetType=resource`、`status=可用`、`clickable=true`、`owner=P-205`、note 明确「v1 未列资源行；第五棒按 P-200 2026-12-29 裁定『匹配即列』增补（v1 文件不改）」，证据中的 title/platform/usage/sectionId 与 `resources.js` 实读逐字一致；资源区渲染机制核实：`应用/src/modules/knowledge.js:235-238` 按 `r.sectionId === sec.id` 过滤，`:443-444` 输出 `<a href=url target=_blank>`，知识页侧栏 `:543` 挂载 → 「可用（学习节资源区直出外链）」的点击条件成立。两条资源均有 `url`。
- v1 的 25 行、四科 37 行未被覆盖改：哈希与回执表一致（v1 `3466aaf2e586b6b7`、四科 `8ba5ab5b100f44eb`、四科导出 `314bb143df5cffa8`、正式导出两份 `896c8d96f00714ec`/`b5d0e362cfaa5f4d`）；两份新增件哈希也与回执表一致（`dc1729a40729da1e`/`a9dc077ac1a5e567`），`check-merged-v1.1.mjs` `109ddce8cc1d3f97`、`build-merged-v1.1.mjs` `99daeb387af708d0`、`negative-merged.mjs` `ea0f3dc34a21ebe6` 同。

### 5. gaps 与「不把待修写成可用」—— 成立
- gaps 共 29 条（按节 WL-3-4 6 / SX-4-4 3 / WL-3-1 8 / YW-1-1 1 / YY-0-2 1 / HX-1-2 5 / SW-1-2 5），字段统一为 `{unitId,item,owner,impact,nextCheck}`；v1 17 条 + 四科 13 条各去掉 1 条已解除条目（「SX-4-4 无可用可点链」「同源发现 SX-4-4 未纳入 #51/#199」）+ 新增 1 条 WL-3-4 错挂 gap = 29，算式自洽。
- 25 待修 + 1 待接全部 `clickable=false`，解除条件写的是 R-01/R-02/R-05/R-06、P-314/P-317、P-402 改挂等未落地事项；`check-e05-e06.mjs` 运行态点击/截图明示「未做（不伪造）」。

### 6. 是否越界改 应用 / content / 项目总表 —— 未发现越界
- P-205 全部脚本写操作扫描：仅 `subagents/merged/build-merged-v1.1.mjs:151,211` 写 `OUT_MAP`/`OUT_EXPORT`（均在 `回执/P-205/` 下）；`negative-*.mjs` 只写/删自己 `subagents/*/neg-*` 临时文件；其余校验脚本无写调用（本次复核亦未运行生成器，保持只读）。
- 文件时间戳窗口（12-29 13:00–13:50，即第五棒落盘 13:39–13:43 前后）：`content/` 0 个修改、`法/` 0 个修改；`盘点/项目体系/项目总表.json` mtime 11:41:12（早于本棒），未改；`应用/` 仅 1 个文件 `应用/contracts/lab-modules.json`（13:41:01，33687B，哈希 `1996a3a4cb72cd00`）——该文件属实验室能力线（前序复核已记录为并发窗口的实质更新，pages 10→16），P-205 代码无任何路径写它，也无脚本引用它写；`应用/data/resources.js` mtime 2026-12-27 未动。
- 与 P-209 复核在 14:06 CST 取的 v3 基线逐文件比对（应用 9818 文件 / content / 法 / 项目总表）：至 14:14 **新增 0、删除 0、变更 0**。
- 状态文件 `状态/P-205.json` 已更新 `status=待验收`、`lastReceipt` 指向第五棒回执、notes 追加第五棒段（调度允许）；其余正式状态/回执未见本棒写入证据。

## 三、验收判据逐项结论

| 判据 | 结论 | 依据 |
| --- | --- | --- |
| 合并草案 7 节齐全（≥62 条）、v1 25 行保留、四科 37 行不丢 | PASS | 64 条；7 节计数与实算一致；v1 25/四科 37 逐行深等；指纹回算一致 |
| 资源口径「匹配即列」统一记录；SX-4-4 #51/#199 处理 | PASS（规则文字见 G1） | `resourcePolicy{decision,rule,appliedInMerge[5]}`+`mergedChanges[5]`+`answersForP302`；#51/#199 在 resources.js 中 sectionId=SX-4-4 且内容为对数函数，标可用；错挂 #77/#205 不立行只记 gap；v1 不改 |
| 合并导出 7 卡、字段与 v1 一致、summary 实算、pairingState 同第四棒 | PASS | 7 卡顺序/元数据/逐行字段/summary 独立回算通过；SX-4-4 has_clickable、YY-0-2 no_pairing |
| `check-merged-v1.1.mjs` exit 0 + 反例 | PASS | exit 0；`negative-merged` 7/7；反例无残留 |
| 复跑三脚本保持 PASS | PASS | 三脚本 exit 0；旧反例 5/5 + 5/5 |
| 回执、状态、台账、Skill、`relay-dispatch --check` | PASS | 回执含交付表/判据/验证/五项原则/开源卡；状态已更新；`--check` 项目 50/元素 249/错误 0 |
| 只写 `回执/P-205/` 与 `状态/P-205.json`，不改 应用/content/法/项目总表/正式导出 | PASS | 写面静态扫描 + 时间戳窗口 + 14:06 v3 基线零漂移 |

## 四、非阻塞提示 / 缺口（不影响本棒 PASS，建议后续处理）

- **G1 资源口径规则文字缺一类情形**：`resourcePolicy.rule` 只写三类「真匹配（sectionId 同且内容一致）→ 立行可用；错挂（sectionId 对但内容不符）→ 不立行只记 gap；无匹配 → 不立行」，但实际还保留了 v1 的「内容与本 section 一致、sectionId 挂在别节」的资源行（#71 现挂 WL-2-4、#19/#66/#67 现挂 WL-2-1）为待修行。`appliedInMerge` 第 2/3 条已交代这些保留行，但规则句本身未定义该第四类；建议合入正式 v1.1 时把规则句补为四类（含「内容一致但挂错节：沿 v1 记待修、改挂后转可用」），免得 P-302/后续维护误读。
- **G2 校验脚本未机检「匹配即列」完整性**：`check-merged-v1.1.mjs` 对资源只检「SX-4-4 增补恰为 #51/#199 且可用」「可用 resource 的 sectionId 必须等于 unitId」，未反向扫描 resources.js 断言「每个 unitId 下 sectionId 相同且内容匹配的资源都在表内、且无错配可用行」。本次已由复核独立实扫（上表）确认 7 节全部相符，结论不受影响；建议后续并入校验脚本防回归（如新增节/新增资源时漏列不会报错）。
- **G3 `check-e05-e06.mjs` 仍只遍历 v1 25 条（3 节）**：其输出里 SX-4-4 还是 `state=pending（可用 0）`，与合并草案 SX-4-4 has_clickable（可用 2）口径已不同步；本棒按调度只要求旧脚本保持 PASS，属可接受回归基线；但 7 节 64 条的 E05 降级原因码/静态可达性尚未有对应遍历——建议合入正式 v1.1 后把 e05-e06 扩到 7 节 64 条，或合入 `check-merged-v1.1.mjs` 一部分。
- **G4 YY-0-2「资源无配套」只在 sectionId 精确过滤层成立，UI 有标题模糊回退**：`应用/src/modules/knowledge.js:235-245` 的 `knResources` 在 `sectionId` 精确匹配为空时会按节标题前 6 字回退匹配资源标题。YY-0-2 节标题「Reading and Thinking」会命中其它单元的 10 条同名资源（#11/#12/#13/#15/#153/#160 等，均为 YY-1-2…YY-4-2 的 Reading and Thinking / Reading for Writing）。因此映射写「YY-0-2 resource 无配套（资源区无本节资源）」在 sectionId 事实层为真，但运行态学习节页仍可能展示这些外链；若 P-302/产品按 `no_pairing` 显示「本节暂无配套工具/实验」会与页面实际展示的外部讲解并存，建议合入时说明或由 P-301 决定是否收紧回退逻辑。
- **G5 「可用」资源 #51 是站内检索外链，不是精准深链**：#51 的 url 是 `basic.smartedu.cn/syncClassroom`（与国家中学智慧教育平台同口径，站内检索「对数函数」），与 YW-1-1 #1 的既有「可用」先例一致；`clickable=true` 的含义是「资源区直出可点外链」而非「直达具体课时」。建议回执/消费规则对「可用 resource」的语义保持明示，避免被误读成精准直达。
- **G6（说明）生成器幂等性未由复核重跑**：复核为只读，未执行 `build-merged-v1.1.mjs`（该脚本会覆盖两份 P-205 新增件）；已读码确认其只读 v1/四科两份输入、只写 `OUT_MAP`/`OUT_EXPORT`、无 `new Date`/时间戳等非确定字段（`updated: '2026-12-29'` 与 `generated: '2026-12-29'` 为固定字符串，builder 第 85/188 行），与回执「重跑幂等」声明相容。

## 五、证据文件索引

- 复核脚本（临时，非交付，位于 `D:\Temp\p205-review*.mjs`，仅本次使用）
- 只读输入：`回执/P-205/` 目录全量、`状态/P-205.json`、`调度/P-205.md`、`应用/data/{resources,map,labs}.js`、`应用/src/modules/knowledge.js`、`应用/contracts/lab-modules.json`、`content/learning/section-labs.json`、`盘点/项目体系/项目总表.json`、`回执/P-209/prototype/guard-baseline.json`（v3 对照基线）
- 复核写面：仅本文件（`回执/P-200/subagents/复核-P205第五棒/findings.md`）及对其所在目录的创建