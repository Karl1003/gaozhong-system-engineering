# v47 六科闭环内核预检（隔离 · 契约 + 决策登记 + 正式化 readiness）

> 版本 `v47-kernel-precheck-v1` ｜ 契约正文见 `SPEC.md` ｜ 状态：**隔离验收 PASS 872/872**（build 85 条断言 OK，verify 8 步纯 Node、无浏览器）。
> 本包**无 HTML 页面、不启 Edge**：不堆 UI、不重复做入口页；只产三件机读资产 —— **决策登记**、**统一报告契约（exam-loop-report-v1）及其归一索引**、**正式化 readiness 矩阵** —— 另加两份人读说明（`统一报告契约-v1.md`、`预检报告-v1.md`）。
> **不升正式、不接正式链路、不部署、不打包、不改任何冻结包（v39—v46）**。三个资产全部只读取证，`formalizationApproved` 六科全 `false`。

## 1. 资产清单与实测哈希（2027-01-02，本包根目录运行）

| 文件 | 字节 | sha256 | 性质 |
| --- | ---: | --- | --- |
| `data/decision-registry-v1.json` | 37,502 | `5dbdb10058ce27f1cfabc6fea21f1896f35018fc084a0c8004981fc0a929318b` | 机读决策登记（15 条，DR-01…DR-12＋3 追加） |
| `data/unified-report-index-v1.json` | 5,912 | `38e4dff4708a66daf34c5413887a0a0b5f10ec8074f20e39f96e503129a09e22` | 六包 verify 报告统一索引（build 生成） |
| `data/readiness-matrix-v1.json` | 51,853 | `f59e80555540239436b4f5c7488a579ab03d5c24cfe5ccf3528c9bb3dcb1b993` | 六科 × 七闸门 readiness 矩阵 |
| `统一报告契约-v1.md` | 10,655 | `f51efd11e60aa361227873f5f2c474e352c1ae45731b9ee99b55648d8796807b` | 契约说明（build 生成） |
| `预检报告-v1.md` | 39,150 | `ad2de18a2c203c7874a6a0fe2a44f799d2087b9ca2bca7dfb4fda66b9b80f741` | 人读版预检报告 |
| `SPEC.md` | 17,270 | `3899fca8fcfd5ee3a9be63d3d794cb5834ec3f312db692e083570f35d1668bbb` | 契约（含主对话终裁的两处口径补写，见 §7） |
| `scripts/build.mjs` | 40,052 | `737a361dc920a22b0f6088c25484c84269de8ab8f82b5320a7b031db9150d19f` | 零依赖 Node ESM；`import.meta.url` 推包根；产物确定性（固定时间，无 `new Date()`） |
| `scripts/verify.mjs` | 63,077 | `913799024590433f31f6fbf32ab5c754c1d4a996823960afaaa8f00b1c986999` | 验收（纯 Node，≥120 断言；主对话终裁补丁见 §7） |
| `reports/build-report.json` | 20,027 | `ca3a93c78503d77d57970bfa29482f6531934e42d70075365e26891ed5c023ac` | token `P209_V47_KERNEL_PRECHECK_BUILD`；85 条构建断言；13 pins（7 报告＋6 模型） |
| `reports/verify-report.json` | 1,543 | `df86c9430847cb78490db93c2b2d250ba3505ea4c24a645a18f3508ebd440f74` | token `P209_V47_KERNEL_PRECHECK_VERIFY`；`verdict=PASS`；872/872 |
| `README.md` | — | — | 本文件 |

## 2. 决策登记（15 条，全部 `confirmed=true`，来源 54 条 sourceRefs 全部真实存在、去重 19 个文件）

| id | 主题 | layer | 要点 |
| --- | --- | --- | --- |
| DR-01 | 双形态过渡 | 流程裁定 | 隔离可复跑基线与化学正式样板并行保留，不推到重来 |
| DR-02 | 化学样板先行 | 流程裁定 | 仅化学 HB-016 在 `隔离试跑/v44-化学2024正式化/` 保持 v2-split 正式样板路径，不计入六卡 |
| DR-03 | 不批量升正式 | 流程裁定 | 不批量升正式、不接正式链路、不部署不打包不出上线包 |
| DR-04 | U-Time（英语 100 分钟） | 隔离练习假设 | 练习默认、非官方（官方 L13 的 120 为含听力全卷，不用于「纠正」练习设定） |
| DR-05 | U-Fill | 隔离练习假设 | 数学填空 3 题、英语语法填空 10 题：整题自评，自评不计掌握 |
| DR-06 | U-Writing | 隔离练习假设 | 英语写作 40 分整题自评，不计掌握 |
| DR-07 | U-Multi | 隔离练习假设 | 数学 6k/n、物理 4/2/0：隔离假设，进正式前须外部依据 |
| DR-08 | U-Bio16 | 隔离练习假设 | 生物 16 分/题＝显示假设（`scoreAssumed`） |
| DR-09 | YU-Q10 | 排下一阶段 | 口径 B 排下一阶段；六卡现用冻结口径 A；候选 `v42-语文Q10口径对齐候选`（108/108）单列、不计入 |
| DR-10 | M17 | 交并行窗 | v39/v40 隔离 model 与 v2-split 副本差 59 B（`durationNote`），交并行窗溯源，本轮只登记 |
| DR-11 | 英语听力整体裁掉 | 不处理 | 无 mp3 → 听力 1—20 题 30 分整体裁掉；不补听力、不伪造音频 |
| DR-12 | 数学 120 分钟 | 已裁依据登记 | 只引 `回执/P-209/20261231-湖北高考六科考试时长官方核定.md` L11/L13/L19 登记，不改冻结 v44 |
| DR-13（追加） | U-Vis | 隔离练习假设 | 详解辅助图不取，留正式化评审 |
| DR-14（追加） | 上线包红线 | 流程裁定 | 用户未明确要求不出包、不部署 |
| DR-15（追加） | v46 统一入口 | 已裁依据登记 | v46 只读隔离索引，不接应用导航 |

层级统计（实算＝`totals.byLayer`）：流程裁定 4、隔离练习假设 6、排下一阶段 1、交并行窗 1、不处理 1、已裁依据登记 2，合计 15。
M17 的「59 B」照录第80棒 D 线复核（回执 L108、缺口账 L554），未独立复算，DR-10 `evidence` 已如实标注转引。

## 3. 统一报告契约 `exam-loop-report-v1` 与归一结果（磁盘实读，build 期探测）

四种方言 + 前身 v39（同 D1）共 7 份报告归一，**未改任何冻结包**：

| key | 包 | dialect | 断言 | 截图 | errors.recorded | token |
| --- | --- | --- | ---: | ---: | --- | --- |
| chem | v40-化学2024回炉复测闭环 | `D1-runtime-v1` | 109/109 | 7 | true（根 `pageErrors/consoleErrors=[]`） | null |
| bio | v41-生物2026限时模考闭环 | `D1-runtime-v1` | 102/102 | 9 | true | null |
| yuwen | v42-语文2026限时模考闭环 | `D2-verify-v1-result` | 103/103 | 5 | **false**（全报告无错误字段 → 值为 null） | null |
| wuli | v43-物理2026限时模考闭环 | `D3-verify-v1-ok` | 220/220 | 5 | **false** | null |
| shuxue | v44-数学2026限时模考闭环 | `D3-verify-v1-ok` | 218/218 | 6 | true（`runtime.pageErrors/consoleErrors=[]`） | null |
| yingyu | v45-英语2026非听力限时模考闭环 | `D4-verdict-token` | 93/93 | 6 | true（`errors={pageerrors:[],consoleErrors:[]}`） | `P209_V45_YINGYU_EXAM_VERIFY` |
| 前身 | v39-化学2024限时模考闭环 | `D1-runtime-v1` | 87/87 | 5 | true | null |

合计：六卡 **845 断言 / 38 截图**；含 v39 **932 / 43**；`allEqual=true`、`unrecognized=[]`、`readOnly=true`。`steps`：chem/bio 10、其余四卡 8；`questions/totalScore`：19/100、22/100、22/150、15/100、19/150、47/120（v45 无 `paper` 段，取 `exam.totalScore`）。
契约语义：`errors.recorded=false` 只表示「报告里没记错误数组」，**不等于 0 error** —— v42/v43 只可写「未记录」。

## 4. 正式化 readiness 矩阵与候选排序

42 个闸门单元格：**pass 6 / hold 24 / blocked 12 / na 0**。六科结构一致：`G1 blocked、G2 hold、G3 hold、G4 hold、G5 blocked、G6 hold、G7 pass`（每科 pass=1，仅 G7 边界持续保持）；`formalizationApproved` 六科全 `false`，`formalizationApprovedCount=0`。
G1＝用户/主对话正式化口令（上线包红线）为总开关、G5＝「能用五步＋周报四数」未发生 → 六科**均不具备放行条件**；假设类（U-Time / U-Fill / U-Writing / U-Multi / U-Bio16 / 口径 B）一律留在隔离层，未写成已过闸。

**候选排序（优先级，不是批准顺序）：chem ＞ bio ＞ wuli ＞ yuwen ＞ shuxue ＞ yingyu**；`primary=chem`、`second=bio`、`notRecommended（仅首批）=["shuxue","yingyu"]`。

- **chem 第一**：唯一有正式化候选工程级外部校验证据（v44F 窗：Ajv/Python 0 错、v1 兼容 11/11、deep-equal/pin 0 失败）＋零 U-* 评分假设＋v40 隔离验收 PASS 109/109；但证据范围限 v44F 候选目录，**v40 六卡本身未走正式 schema 外部校验（G2 仍 hold）**，M17 与 2024 时长独立来源未闭合。
- **bio 第二**：102/102、错误数组已记录、仅 1 个显示假设 U-Bio16（不影响自动判分），销项路径最短。
- **物理未排第一的原因（回应「可评估物理为首选」）**：断言最高（220/220）且 4/2/0 有源文，但 D1 源哈希不一致＋3 条外链未核、D10 逐题分值缺前缀、D11/D12/D13 内容待核，U-Multi-4/2/0 影响 3 道客观题 12 分自动判分；另有 12 图/387 KaTeX 段资产压力 → 综合缺口重于生物。**隔离样板本身有效，不被否定。**
- **shuxue / yingyu 不入首批**：数学缺官方多选部分分细则（6k/n 假设）、92/150 分为 8 题自评、1298 KaTeX 段/2.42 MB 最重；英语是回忆版非官方裁剪练习卷（听力 30 分裁掉）、4 个假设标记最多、自评 55/120，正式化对象身份需用户先裁定。

逐科最小下一步、blocker 清单（含 M17、v42 A/B、D 系列源瑕疵、图片/公式资产、时长核定）见 `预检报告-v1.md` §4—§6。

## 5. 命令（PowerShell 7，Node v22.23.2；无需 Edge）

```powershell
cd "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v47-六科闭环内核预检"
node scripts\build.mjs     # 末行 P209_V47_KERNEL_PRECHECK_BUILD OK（85 条断言；两次跑三产物同哈希）
node scripts\verify.mjs    # 末行 P209_V47_KERNEL_PRECHECK_VERIFY PASS 872/872；写 reports\verify-report.json
```

- `build.mjs` 只写本包（`data/`、`reports/`、包根 md）；可用 `--out <dir>` 或 `V47_BUILD_OUT` 覆盖输出目录（草案态自测用），默认写脚本上级（本包根）。
- `verify.mjs` 只读本包、六包与 `隔离盘点\v46-…总览-v2-20270102\`，只写本包 `reports\verify-report.json`；缺数据写 FAIL 报告并 exit 2。

## 6. 本次验收记录（主对话集成后首跑与终裁）

- build：`P209_V47_KERNEL_PRECHECK_BUILD OK`，85 条构建断言全过；连跑两次 `unified-report-index`（`38e4dff4…`）、`build-report`（`ca3a93c7…`）、`统一报告契约-v1.md`（`f51efd11…`）三产物 sha256 完全一致；`pins` 13 条（7 报告 + 6 模型）与磁盘一致；`outputs` 与磁盘一致。
- verify：`P209_V47_KERNEL_PRECHECK_VERIFY PASS 872/872`（exit 0）——step1 15 / step2 224 / step3 168 / step4 71 / step5 292 / step6 48 / step7 28 / step8 26；`checkedAt 2027-01-02T00:00:00+08:00`（固定值保确定性）；`errors={pageerrors:[],consoleErrors:[],nonBrowser:true}`；`missingRequired=0`、`failureCount=0`。
- 六包未被触碰：pin 与 `build-report.pins` 逐条一致（字节＋sha256）。

## 7. 集成终裁（主对话，2027-01-02）：对 SPEC 与 verify 的四处口径补丁

首跑 `FAIL 857/866`（9 条失败），全部来自 D 组按 SPEC 示例字面写死的断言或 SPEC 措辞歧义；主对话逐条终裁后补丁**只校正口径、不放宽实质断言**：

| # | 首跑失败 | 终裁 | 改动 |
| --- | --- | --- | --- |
| 1 | `S2-TOT-LAYER-流程裁定/隔离练习假设/已裁依据登记` 声明的 3/5/1 vs 实际 4/6/2 | SPEC 示例数字非强制；A 组按 12 条必选＋3 条追加登记 15 条是对的 | verify 改为「declared==实际」＋新增「每层 ≥ DR-01…12 底数」断言（6 条），不写死绝对数 |
| 2 | `S3-shuxue-errors-recorded/page-null/console-null`（D 按「顶层」判 v44＝false，B 判 true） | **以磁盘真相为准：v44 的 `runtime.pageErrors/consoleErrors=[]` 是记录**，B 的 `recorded=true` 正确；v42/v43 全报告无字段 → false/null | verify `extractErrors` 增识 `runtime` 容器；SPEC §3/§5 措辞补写「含 D3 runtime 容器」与实测结论 |
| 3 | `S4-06 build version=v1` vs 实际 `v47-kernel-precheck-v1` | SPEC 未把 build 的 version 定死为 `v1`，包版本即 `v47-kernel-precheck-v1` | verify 期望值改为 `v47-kernel-precheck-v1` |
| 4 | `S7-DEC-12/S7-DEC-CONF` 写死 12 vs 实际 15 | 追加项允许，12 为下限 | verify 改为 `totals.decisions===decisions.length 且 ≥12`、`confirmed===decisions.length` |

补丁后重跑 **PASS 872/872**；`scripts/verify.mjs` 哈希已更新为上表值（`91379902…`），SPEC 亦更新（`3899fca8…`）。

## 8. 限制与未决（如实登记）

1. **只读预检，不是正式化**：`formalizationApproved` 全 false，无升正式、无口令、无 deploy/打包；G1/G5 是总开关。
2. **依赖假设**：D 组关于「报告字段形态」的断言以 `p209/exam-*` 现有字段为限；若未来六包报告升 schema，`dialect` 表需扩一列。
3. **v44 errors 口径以 runtime 容器为准**，已在契约 MD 与 SPEC 双处注明；如未来 v44 包重跑改版，需同步。
4. 排序是**优先级建议**，不是批准顺序；`notRecommended` 仅指首批候选，不否定隔离样板。
5. 复用 Skill 建议：可复用既有 `回执/P-209/skills/sz-exam-real-loop/` 与候选 `sz-exam-loop-audit`（当时只有 1 次实跑，未落盘成 Skill）；**本轮不新增 Skill 文件**（本棒写入范围不含 `skills/`），仅在台账与回执登记「复用候选」。

## 附 · 来源与分工

- 契约：`SPEC.md`（第81棒主对话）。
- A 决策登记：`subagents\v81-决策登记\`（`data\decision-registry-v1.json`、`决策登记说明.md`、`selfcheck.mjs`）。
- B 统一契约与构建：`subagents\v81-契约构建\`（`scripts\build.mjs`、`构建说明.md`）。
- C readiness：`subagents\v81-readiness预检\`（`data\readiness-matrix-v1.json`、`预检报告-v1.md`）。
- D 验收：`subagents\v81-验收脚本\`（`scripts\verify.mjs`、`验收说明.md`；主对话终裁补丁 4 处后落正稿位）。
- 读数来源：`隔离盘点\v46-六科整卷限时模考闭环总览-v2-20270102\`（v2）、第80棒回执、`subagents\v80-六科复核\`、六包 README/reports、`回执\P-209\20261231-湖北高考六科考试时长官方核定.md`、`隔离试跑\v44-化学2024正式化\`、`隔离试跑\v42-语文Q10口径对齐候选\`。

| 字段 | 内容 |
| --- | --- |
| 已用编号 | `v47-kernel-precheck-v1`、`P209_V47_KERNEL_PRECHECK_BUILD`、`P209_V47_KERNEL_PRECHECK_VERIFY`、`exam-loop-report-v1`、决策 id `DR-01…DR-15`、闸门 `G1—G7`、矛盾号 `M17`、规则号 `U-Time/U-Fill/U-Writing/U-Multi/U-Bio16/U-Vis/U-Listen/YU-Q10`（未新增知识点编号） |
| 已定粒度 | 三件机读资产（决策登记 15 条／统一索引 6+1 包／readiness 6 科×7 闸门＝42 格）＋两份人读件；验收 8 步 872 条断言 |
| 已用词表 | 统一报告契约、exam-loop-report-v1、方言 D1—D4、errors.recorded（未记录≠0）、决策登记、七闸门 readiness、blocker、候选排序、最小下一步、隔离验收 PASS、只读预检 |
| 已定边界 | 在内：只读 v39—v46、总览 v2、核定件、并行窗、写本包与子草案；在外：改冻结包/正式三源/正式 schema/样例位、应用/content/法/总表/P-200—P-204、升正式、接链路、部署打包、联网 |
| 对齐声明 | 用户 2027-01-02「用户已确认『可』，继续第81棒」；4 子智能体并行只写草案、主对话集成终裁；build 85 断言、verify 872/872；与总览 v2 数字 144/845/38、932/43 全一致；未升正式、未接正式链路、未部署未打包 |
