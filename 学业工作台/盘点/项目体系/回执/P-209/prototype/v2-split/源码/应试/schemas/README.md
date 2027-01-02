# P-209 v2-split 应试正式契约与 HB-016 首个正式样板

> 日期：2027-01-02　身份：正式（formal）　范围：仅化学 HB-016（2024 湖北卷）
> 上级：`回执/P-209/prototype/v2-split/`；用户裁定 D4 正式落地。

## 1. 文件与身份

| 路径 | 身份 | 说明 |
| --- | --- | --- |
| `question-sample-v2.schema.json` | 正式契约 `urn:p209:question-sample:v2:1` | 题卷样例 `p209/question-sample/v2`，锁定 `version=v2-formal-1`、`status=formal`；由 v38 候选 schema 去候选化评审通过后发布，draft 2020-12。 |
| `exam-model-v1.schema.json` | 正式契约 `urn:p209:exam-model:v1:1` | 限时模考 / 回炉复测模型 `p209/exam-model/v1`；覆盖 HB-016 的 v39 限时模考与 v40 回炉复测两份模型。 |
| `v1-compat.mjs` | 兼容层 | 从 v44 候选晋级：v1/v2 自动识别、v1 读取适配、v1↔v2 双读校验、缺口标注草稿；常量已改为正式 `p209/question-sample/v2` / `v2-formal-1` / `formal`。 |
| `hb-016-2024-chem/question-sample-v2.json` | 正式状态提升副本 | v37 冻结候选的状态提升副本：19 题 / 15 单选 / 4 简答 / 100 分（客观 45 + 主观 55）/ 75 分钟；题干、选项、小问、答案、解析、图引用不改写，仅提升 `schema/version/status/schemaSpec` 与 `paper.durationNote`。 |
| `hb-016-2024-chem/v39-exam-model-v1.json` | 正式样板模型 | v39 限时模考（75 分钟 / 交卷即停）；仅提升 `source` 与 `paper.durationNote` 元数据。 |
| `hb-016-2024-chem/v40-exam-model-v1.json` | 正式样板模型 | v40 限时模考 + 回炉复测（`R2_RELEARN`，本地 localStorage，24h，不写 P-204）；仅提升 `source` 与 `paper.durationNote` 元数据。 |
| `hb-016-2024-chem/sample.html` | 正式样板入口页 | 离线自包含（配 `assets/` 325 张原图，706,475 B）；限时模考 + 错题/未答单选回炉复测；记录只写浏览器 localStorage。 |
| `hb-016-2024-chem/manifest.json` | 样板清单 | 锁定 schema、样例、模型、页面、资产与上游候选 provenance 的字节数与 SHA-256。 |

## 2. 入口与同步位置

- 数据加载：`源码/应试/数据.mjs` → `loadHb016Sample(workspace)`，校验 manifest 哈希、schema 身份、样例/模型/页面哈希与 325 张资产聚合哈希，返回正式样板摘要；不替换 `loadChemistryPack` 的 v25 2026 化学整卷，二者双读并存。
- 页面入口：`index.html` 的应试卡内 `data-hb016-open="1"` 链接到 `源码/应试/schemas/hb-016-2024-chem/sample.html`；main 六卷运行态（SX/WL/HX/SW/YY/YW）保持 6 卷不变。
- 报告摘要：`report.json` → `examPatch.hb016Sample`（`formalStatus=formal`、`timedMock=true`、`relearn.rule=R2_RELEARN`、`entry`、`manifestSha256`、`sampleHtmlSha256`、`assetCount=325`、`checks=21`）。
- 门禁：`skill/p209-split-maintain/scripts/重建并校验.mjs` 在 67 项内部检查全绿后额外校验 `HB016_FORMAL_SAMPLE_OK`，并跑满 245/245 应试模块验收。

## 3. 关键哈希（2027-01-02）

| 对象 | 字节 | SHA-256 |
| --- | --- | --- |
| `question-sample-v2.schema.json` | 28,702 | `73388945bb9cb8632fa5351ac26a00abec7f02bb33117962657bd82376601b50` |
| `exam-model-v1.schema.json` | 14,855 | `e0eb42647dc429d5353d5529ccb67186f608784acbe919a47416dd674ee0ed9b` |
| `v1-compat.mjs` | 16,814 | `78019a8cdbbb7d73d111313a234248adbe5260fad3d71925d686a639391f5a6e` |
| `hb-016-2024-chem/question-sample-v2.json` | 422,248 | `1aeb1485c7982d03336c4a49b604836f9f64bcae51cdf2f50b4a0e4c05fa09ec` |
| `hb-016-2024-chem/v39-exam-model-v1.json` | 189,671 | `8c25fb86c5b6686900c825bb30fd8bd81193f02717291a2f942620a5e179fe44` |
| `hb-016-2024-chem/v40-exam-model-v1.json` | 189,984 | `149e3adaab91bb41dbbdd7d82a1b4de36bc5161c216f7babab0277ca1cdb4342` |
| `hb-016-2024-chem/sample.html` | 284,437 | `f510167e291438e1ac18f7f531ff262c53fdd4e1772ebe93ead0c5253b15514b` |
| `hb-016-2024-chem/manifest.json` | 5,405 | `f5d143b5cf8d44c7bdb60b22c2552955f0cfe9e4141c63f70c97d615a66186a1` |
| `hb-016-2024-chem/assets/` | 325 文件 / 706,475 | 聚合 `44cc9a8d015ccfb03cf2d71baa6005c37c953b883d65eb4dd9990ac8431e57f0` |

## 4. 边界

- 仅接入化学 HB-016；不铺开其他科或其他卷。
- 不改 v36–v40 原件与 v44 候选；不写 P-204 回炉事件；不写 `content/`；不部署、不打包。
- v25 2026 化学整卷仍由 `loadChemistryPack` 读取，旧包不删除、不改哈希。
