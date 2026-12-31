# v25 化学 19 题整卷（含官方原图）

## 定位

P-209 应试专项隔离包：2026 湖北高考化学 19 题整卷，供正式 `prototype/v2-split` 第三卷接入使用。不改 `content/`，不部署，不打包。

## 内容

- 题量分值：19 题 / 100 分 = 客观 15 题 45 分（单选，每题 3 分）+ 主观 4 题 55 分（14/14/13/14，只自评）。
- 时长：75 分钟（4500 秒）；官方卷首标注，另有湖北省教育考试院 2026-05 公告同口径。
- 图依赖：14 题 19 张官方原卷图（data URI 内嵌，逐图带 SHA-256 与图名）；Q4、Q13 由 Markdown 表格改为整张原卷表格图。
- 自评细则：23 条（Q16 6、Q17 7、Q18 6、Q19 4）。
- 方法卡：v9 化学 19 张（全 `draft`），按 `questionId` 挂入 `methodCards`。
- 判断卡/模型卡来源：v19 化学 19 真题卡 + 5 题型卡 + 8 复合卡；v26 统一题目模型层化学 19 模型卡；均为 `draft`，不冒充审定。

## 源与锚

| 源 | 路径（相对 `学业工作台/盘点/项目体系`） | SHA-256 |
| --- | --- | --- |
| 题面/答案/解析/细则 | `回执/P-209/隔离试跑/v12-化学19题整卷闭环/questions.json` | `f5ac13609497596d69404db00ab2aa5b4ee4353380b783e251b0a323e9325c5f` |
| 方法卡 | `回执/P-209/隔离试跑/v9-化学19题方法卡/data/method-cards-chem.json` | `fd4b2014dc96c086614c639bda485ef7cb99e01b44fa3891caf2a7878ff061d5` |
| 判断逻辑库 | `回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json` | `75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783` |
| 四科模型卡 | `回执/P-209/隔离试跑/v26-统一题目模型层/data/unified-model-cards.json` | `2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9` |
| 官方 PDF | `回执/P-209/隔离试跑/v25-化学19题整卷/source/gk2026-hb-HX.pdf` | `e7ec049214094c425d3fafbdbe75b998da7743b0692d441bd437b73cb8118681` |

官方 PDF：`https://static-gkcx.gaokao.cn/upload/zhenti/20260812/1786526710_5422.pdf`。

## 原图映射

| 题 | 图 | 来源 |
| --- | --- | --- |
| Q4 | `q04-apparatus.jpg` | p2 页面裁切（实验表格） |
| Q6 | `q06-crystal.jpg` | p2 xref 107 |
| Q7 | `q07-ring.jpg`、`q07-supramolecule.jpg` | p3 xref 138/139 |
| Q9 | `q09-mechanophore.jpg` | p4 xref 182 |
| Q10 | `q10-reaction.jpg` | p4 xref 190 |
| Q11 | `q11-catalytic-cycle.jpg` | p5 xref 225 |
| Q12 | `q12-synthesis.jpg`、`q12-apparatus.jpg` | p5 xref 230/239 |
| Q13 | `q13-table.jpg` | p6 页面裁切（事实与结构因素表） |
| Q14 | `q14-pulse-cell.jpg` | p6 xref 276 |
| Q15 | `q15-distribution.jpg` | p7 xref 325 |
| Q16 | `q16-flow.jpg` | p7 xref 348 |
| Q17 | `q17-route-a.jpg`、`q17-route-b.jpg`、`q17-structure-i.jpg` | p8 xref 409；p9 页面裁切（避开 xref 434 黑块）；p9 xref 438 |
| Q18 | `q18-apparatus.jpg` | p9 xref 457 |
| Q19 | `q19-fig1.jpg`、`q19-fig2.jpg` | p10 xref 528、p11 xref 567 |

## 构建与校验

```powershell
cd "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v25-化学19题整卷"
node build.mjs
node verify.mjs
```

- `build.mjs`：锁 5 份源哈希与 PDF 哈希，抽取/清洗 `（见图：…）` 嵌套括号注记，Q17 行内注记改为「结构简式如图」，Q4/Q13 四选项纯字母化，按题打包 19 图，生成 `data/chemistry-exam-pack.json` 与 `build-report.json`。
- `verify.mjs`：35 条断言，覆盖结构分值、官方答案、19 图哈希与图名、题干/选项清洗、23 条细则、19 方法卡、19+5+8 判断卡、19 模型卡、全对 45 分、错答/未答判分、Temml 167 条唯一 TeX 渲染零失败、存储往返与报告哈希。

## 当前结果（2026-12-31）

- `data/chemistry-exam-pack.json`：1,478,438 B，SHA-256 `430d28c38463a12ad37fa278333971051d774dde8dbf2de2bbdd652e1f7de53e`。
- `build.mjs`：`CHEMISTRY_EXAM_PACK_BUILD_PASS questions=19 objective=15 subjective=4 score=100 figures=19 sha=430d28c38463`。
- `verify.mjs`：`CHEMISTRY_EXAM_VERIFY_PASS 35/35 temml=167`。
- 所有方法卡、判断卡、模型卡仍为 `draft`；正式接入仅展示并标注「规则草案 · 未审定」。
- 正式接入：`prototype/v2-split` `v2split-exam-v1.8` 直接读取本包（`CHEMISTRY_EXAM_REL_PATH` 指向 `data/chemistry-exam-pack.json`，16 项闸门），三卷 index 14,542,031 B / SHA-256 `c618bee4…dc0a`，验收 152/152。
