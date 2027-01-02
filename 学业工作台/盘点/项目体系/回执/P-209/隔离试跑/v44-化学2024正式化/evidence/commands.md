# v44 门禁命令与真实输出索引（2027-01-02）

> 工作目录：`学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v44-化学2024正式化/`
> 环境：Windows 11 x64；Node `v22.23.2`；npm `10.9.8`；Python `3.13.16`（`python`）；Ajv `8.17.1`；Python `jsonschema` `4.23.0`（安装在候选目录 `vendor/py`，不污染全局）。
> 所有命令只读 v36–v40 与 v38 schema；写入仅限本候选目录。无 git、无部署、无打包。

## 1. 依赖安装（仅候选目录内）

```powershell
npm init -y   # 注：中文目录名导致包名非法，已手写 package.json，此步可跳过
npm install ajv@8.17.1 --no-audit --no-fund
# 退出码 0；added 5 packages；node_modules/ 与 package-lock.json 落在 v44/

python -m pip install --target vendor/py jsonschema==4.23.0 --no-cache-dir --disable-pip-version-check
# 退出码 0；Successfully installed attrs-26.2.0 jsonschema-4.23.0 jsonschema-specifications-2025.9.1 referencing-0.37.0 rpds-py-2026.12.2
```

## 2. 外部 meta-schema + instance 独立复核（Ajv 与 Python 双引擎）

```powershell
node src/external-validate.mjs
# 退出码 0；overallPass=true
```

真实汇总（`external-validation-summary.json`）：

```json
{
  "overallPass": true,
  "gates": {
    "ajvMetaSchema": true,
    "ajvV37Instance": true,
    "ajvV39Instance": true,
    "ajvV40Instance": true,
    "pythonMetaAndInstances": true,
    "examDeepEqualV37": true,
    "artifactPins": true
  },
  "counts": {
    "ajvV37Errors": 0, "ajvV39Errors": 0, "ajvV40Errors": 0,
    "pythonErrors": 0, "pinFailures": 0,
    "deepequalMismatchesV39": 0, "deepequalMismatchesV40": 0,
    "omittedSubQuestionCountsV39": 19, "omittedSubQuestionCountsV40": 19
  }
}
```

- Ajv：`Ajv2020.validateSchema()` 对 v38 schema 与候选 exam schema 做 draft 2020-12 meta 校验，0 错误；编译 v38 schema 校验 v37 实例、编译候选 exam schema 校验 v39/v40 实例，均 0 错误。Ajv 内置 meta：`https://json-schema.org/draft/2020-12/schema`（`node_modules/ajv/dist/refs/json-schema-2020-12/schema.json`，sha256 前缀 `5333c7df76bceee0`）。
- Python：`src/meta_check_jsonschema.py` 用 `Draft202012Validator.check_schema` 做第二实现 meta 校验，并校验 v37/v39/v40 三实例，5 项检查全部 `valid=true, errorCount=0`（见 `python-jsonschema-validation.json`）。
- 深等：v39/v40 各 19 题，题目级 12 个共有键 + 19 个小问 ×7 个共有键（含全部 stem/answer/analysis 块）与 v37 深等；答案序列 `C,D,A,B,C,D,A,B,C,D,A,B,C,D,A` 一致。唯一投影差异：exam-model 小问为 7 键、有意省略 v2 小问 `counts`（每版 19 处，已登记，非块差异）。
- 哈希 pin：v36/v37/v38 schema、v39/v40 的 data/index/build-report/verify-report、三版 assets 聚合（325 文件 / 706475 B / `44cc9a8d…e57f0`）全部与各 README 声明一致（`artifact-pins.json`，pinFailures=0）。

过程修正（如实记录）：首次运行曾把 Ajv 内置 2020-12 meta 当普通 schema 再次 `compile`，触发 `schema with key or id "https://json-schema.org/draft/2020-12/schema" already exists`（工具用法错误，非数据/schema 错误）。改为 `validateSchema()` + Python `check_schema` 双实现后通过；未修改任何被校验输入。

## 3. v1 兼容层负向自测

```powershell
node src/v1-compat-selftest.mjs
# 退出码 0
# P209_V44_V1_COMPAT_SELFTEST PASS cases=11/11
```

11 例：格式识别/未知 schema 拒绝、v1 异构小问归一（Q16–18 label-only、Q19 stem-blocks-only）、原始文档无损、未知小问形态 fail-closed、畸形文档拒绝、真实 v1↔v2 双读通过、篡改 v1 答案被检出、篡改 v2 图片多重集被检出、v2 原生直通、缺口标注转换器被 Ajv 反证为不合规、转换确定性。机器报告：`reports/v1-compat-selftest.json`。

## 4. HB-016 样板构建

```powershell
node src/build-sample.mjs
# 退出码 0；6/6 复制产物哈希与 pin 一致
```

产物：`samples/hb-016-2024-chem/`（manifest.json、v2-validation-record.json、dual-read-record.json、artifacts/ 6 件、compat/v1-read-sample.json）。

## 5. 总门禁

```powershell
node src/verify.mjs
# 退出码 0
# P209_V44_VERIFY PASS gates=3/3
#   [PASS] A_externalMetaAndInstances
#   [PASS] B_v1CompatSelftest
#   [PASS] C_hb016SampleIntegrity
```

机器报告：`reports/verify-report.json`。

## 6. 证据文件清单

| 文件 | 内容 |
| --- | --- |
| `tool-versions.json` | node/npm/python/ajv/jsonschema 版本与平台 |
| `ajv-meta-validation.json` | Ajv 对 v2 schema、exam schema 的 meta 校验 + 内置 meta 指纹 |
| `ajv-v37-instance.json` | Ajv 校验 v37 question-sample-v2.json（0 错误） |
| `ajv-v39-instance.json` / `ajv-v40-instance.json` | Ajv 校验 v39/v40 exam-model（0 错误） |
| `python-jsonschema-validation.json` | Python 双 meta + 三实例复核（0 错误） |
| `exam-deepequal-v37.json` | v39/v40↔v37 逐题/逐小问深等、答案键、省略 counts 登记 |
| `artifact-pins.json` | 全部字节/sha256/assets 聚合 pin 比对 |
| `external-validation-summary.json` | 外部门禁汇总（overallPass=true） |
| `run-external-output.txt` / `run-selftest-output.txt` / `run-verify-output.txt` | 终端真实输出留档 |
| `../reports/v1-compat-selftest.json` / `../reports/verify-report.json` | 自测与总门禁机器报告 |
