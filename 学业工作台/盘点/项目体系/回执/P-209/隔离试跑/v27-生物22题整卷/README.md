# v27 生物 22 题整卷（2026 湖北卷 · 第四卷候选）

## 一句话

把 2026 湖北高考生物 22 题（18 单选 + 4 非选择，100 分，75 分钟）做成与 v25 化学同规格的整卷数据包：原卷图内嵌、判断卡/方法卡/模型卡/自评细则齐全，供正式 `prototype/v2-split` 第四卷 `SW` 接入使用。

## 入包内容

| 项 | 数量 | 来源 |
| --- | --- | --- |
| 题目 | 22（1—18 单选，19—22 自评） | `隔离试跑/v11-生物22题整卷闭环/questions.json` |
| 分数 | 100＝36＋64 | v11，单选每题 2 分，主观每题 16 分 |
| 自评细则 | 18 条（5/4/4/5） | v11 rubric 归一化为字符串 |
| 方法卡 | 22 张（全 draft） | v11 题内 `method`，与 v10 22 张 id 对齐 |
| 真题判断卡 | 22 张（全 draft） | v19 生物 22 |
| 题型判断卡 | 3 张 | v19 生物单选/实验/填空 |
| 复合考法卡 | 14 张（14 题挂接） | v19 生物 |
| 模型卡 | 22 张（全 draft） | 统一题目模型层 v2.0（164 张）内生物 22 张切片 |
| 图依赖题 | 9 题 12 图 | 高考直通车 2026 湖北生物原卷扫描 PDF（27 页含答案）裁切 |

## 原卷图处理

- 原卷 PDF：`source/gk2026-hb-SW.pdf`，SHA-256 `1390a3931b05d38a37546f819f1e51b1a7c1b1212dfd7b0faf3ee97cd04d9583`，来源 `https://app.gaokaozhitongche.com/newsexam/h/aDBvqV5D` 的 PDF 地址。
- `extract-figures.py` 以 200dpi 渲染第 1—9 张原卷页，按版面裁切 12 张材料图；灰度白点 200 提清纸张底纹与水印，保留原卷线条与表格。
- 覆盖题目：
  - 原 7 道图依赖题：Q10、Q14、Q15、Q18、Q19（图 1/2/3）、Q21、Q22（图 1/2）
  - 另把 Q7、Q15、Q17 的 Markdown 表格改为原卷表格图（Q15 连同嫁接示意图整块入图）
- 题干删除 `（见图：…）` 文字占位与 Markdown 表格行；不改编官方题面，不改官方答案。Q10 的图注随柱形图一起入图，题干只留「结果如下图」。
- 这是带高考直通车底纹的扫描原卷版，不冒充考试院无底纹 PDF；来源与页码在 `sourceAudit` 和 `figures/manifest.json` 全留痕。

## 文件

- `build.mjs`：锁定 5 个源哈希，生成 `data/biology-exam-pack.json` 与 `build-report.json`
- `verify.mjs`：36 条断言（结构/分值/答案/图/细则/方法卡/判断卡/模型卡/判分/独立存储），输出 `verify-report.json`
- `figures/`：12 张 JPG + `manifest.json`
- `source/gk2026-hb-SW.pdf`：原卷扫描 PDF（9 页原卷 + 答案页）

## 验收命令

```powershell
python 学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v27-生物22题整卷\extract-figures.py
node 学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v27-生物22题整卷\build.mjs
node 学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v27-生物22题整卷\verify.mjs
```

当前结果：`BIOLOGY_EXAM_VERIFY_PASS 36/36`（生物源无 `$...$` LaTeX 公式，temml=0）。

## 正式接入

`v27-生物22题整卷/data/biology-exam-pack.json` 已作为 `packs[3] = SW` 接入 `prototype/v2-split` v1.11，沿用统一题目模型层（164 张，含生物 22 张）与 v19 生物四层判断卡（22 真题 / 3 题型 / 14 复合）；`sourceAudit.modelsPath` 指向 v26 统一题目模型层。
