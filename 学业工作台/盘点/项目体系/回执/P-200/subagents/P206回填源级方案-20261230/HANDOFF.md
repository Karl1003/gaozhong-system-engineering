# HANDOFF · P-206 回填 29 条源级修复方案（P-200 冻结期只读）

## 交付物（全部在本目录 `回执/P-200/subagents/P206回填源级方案-20261230/`）

| 文件 | 用途 |
|---|---|
| `findings.md` | 调研结论：根因分类、pipeline 修改位置、板源 20 处改动清单、29 条逐条台账、重建/60 项影响 |
| `plan.json` | 机器可读方案：29 条 items、20 处 sourceEdits、R1–R4 pipelineRules（含 R3/R4 源锚点）、rebuildImpact 统计基线 |
| `verify-plan.mjs` | 只读验证脚本；依赖同目录 `lab.mjs`（v0.3 内存模拟提取器） |
| `generate-plan.mjs` + `repro-check.mjs` | 由草案/板源生成 plan.json 的可复跑脚本（只读） |

验证命令与结果：

```powershell
cd E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230
node verify-plan.mjs
# verify-plan: PASS（15/15）
```

## 一句话结论

29 条可源级闭环：**10 个板源文件 20 处改动（14 条 `gsrc.gaokao` 易错项顿号→分号、2 条错引号修正、4 条 `disp_name` 补全）+ P-206 管线 R1–R4 四条规则**；内存模拟重建 29 条达草案目标、其余 796 条零漂移、825 条 validateFields/子串全过。`check-exam-structured` 60 项仅第 105 行（stepsSingle 98→99）与第 203 行（textBlockTotal 40343→40293）两处字面基线需同步更新。

## 解冻后执行顺序（对 P-206 / P-402）

1. 按 `plan.json → sourceEdits`（20 处，10 文件）改板源：
   - `content/knowledge/boards/{HX-B01,HX-B02,SW-B01,SX-B04,WL-B01,WL-B02,WL-B03,WL-B04,WL-B06}.json`（16 处 `gsrc.gaokao`）
   - `content/knowledge/unassigned.json`（4 处 `disp_name`：SW-GN-018/294/298/301）
   - 每处 old 在字段内单次命中；不碰其它字段、不碰 `P-203/P-204/P-205` 归档、不碰 P-209 快照。
2. 按 `plan.json → pipelineRules` 改 `回执/P-206/pipeline-v0.2.mjs`：
   - R1：`splitTopV02` pairs 加 `['[', ']']`（第 68 行附近）；
   - R2：dunhao 分支优先按 `；` 切分（第 161–164 行）；
   - R3：2 条源锚定步骤保护（锚串见 plan，构建时断言存在）；
   - R4：10 条源锚定 examples 修订（目标文本见 plan，构建时断言子串且 ≤120 字）；
   - 建议 `EXTRACTOR_VERSION` 升 `v0.3`，`SCHEMA_ID` 不变。
3. 重建：`node 回执/P-206/build-exam-structured.mjs --write`（825 条 + meta 重算；14 条 pitfalls 卡与 2 条错引号卡的 `original.gaokao` 会同步为改后板源文本）。
4. 更新 `回执/P-206/check-exam-structured.mjs` 两处字面基线：第 105 行 `stepsSingle === 99`、第 203 行 `textBlockTotal === 40293`（第 139 行断言为动态读取，文案中的 17670 可顺手改 17588）。运行期望 `60/60 PASS`。
5. 通知 P-209：撤 `curation.mjs` 三表（FIELD_FIXES 23 / TEXT_REPLACEMENTS 2 / NAME_FIXES 4），重建预览，更新 `check-preview-v2.mjs` 展示层硬编码基线（7934→7896、1802→1796、data-field-fix 25→0 等），跑 `round-gate 8/8`。

## 关键基线（重建后）

- 记录 825；切片 7896（-38）；模板段 1796（-6）；最长切片 118（未改的 P206-EXAM-0759）；over120=0；stepsMissing 13 / stepsSingle 99 / pitfallsMissing 0 / motherMissing 0 / examplesMissing 192；E04 渲染文本块 40293、maxBlock 118、缺占位 218。
- 只读边界已守：未写任何 `content/**`、P-206/P-209 正式文件、状态文件；仅在本目录产出文件。

## 风险/待决

- R3/R4 刻意做成「源锚定断言」而非全局规则（全局 examples 整句化会改 405 条、全局步分规则会改 40+ 条），避免超范围漂移；后续全面升级 P-206 抽取规则需另立单并全量重算基线。
- 板源标点规范化（`、→；`）需 P-402/内容主控解冻后确认；若退回，则只能保留 P-209 的 14 条 pitfalls 展示层覆盖。
- 4 条 `unassigned` 卡仍保留 `noncon=true`，本方案只补 `disp_name`；是否同步 `c` 由 P-402 定（不影响 P-206 的 60 项）。