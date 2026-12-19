---
name: textbook-symbols
description: 学科教材 Markdown 的符号统一与 OCR/扫描页质量复核（单一入口）：数学公式乱码与全角、物理量下标（v0→v₀）、化学式下标（FeCl3→FeCl₃、Fe(OH)3→Fe(OH)₃）、语文角标注释（短歌行^a→[^p65a] 标准脚注）；并可按页锚审计 PUA 字形、替换字符、疑似字体映射乱码、空页/图片页与表格/脚注缺口。处理教材特殊符号、乱码、角标或复核教材 OCR 质量时使用。
---

# 学科符号统一处理（数学／物理／化学／语文）

四类符号处理合在一个技能里，不再分科建多个 skill；新增符号规则直接加进 `symbols.py` 的对应段。递归处理科目目录下所有 md（含各册子目录），跳过图片行与页标记。

| 科目 | 规则 |
| --- | --- |
| 数学 | 公式字体乱码 犃→A、狓→x、槡→√；`\ue010`→`.`；全角→半角；去 `/Gnn` 乱码 |
| 物理 | 单词边界「单个字母+单数字」→下标：v0→v₀、F1→F₁、x2→x₂、t1→t₁ |
| 化学 | 元素式 `FeCl3`→FeCl₃、`H2SO4`→H₂SO₄；括号式 `Fe(OH)3`→Fe(OH)₃ |
| 语文 | `短歌行^a`→`短歌行[^p65a]`；页底 `a 选自…` 及同段合并的多条注释按字母序拆开 → `[^p65a]: …`，同页同字母唯一 |

## 用法
```powershell
python scripts\\symbols.py <markdown根目录>            # 处理全部四科
python scripts\\symbols.py <markdown根目录> 语文       # 只处理一科
```
幂等；不改 `_stat.json`。已知残留：原书漏抽的角标（定义无引用/引用无定义）不造数据。

## OCR／扫描页质量复核（只读审计）

不新增独立 OCR 技能；复核规则并入本技能，先审计、再人工回看原页、最后才改符号。

```powershell
python scripts\ocr_audit.py <markdown根目录> --out <输出目录> [--subject 数学]
```

- 只读 `<!-- p.N -->`／`<!-- image-page: N -->` 页锚、原 Markdown 与相对图片路径；输出 `ocr-review.md`、`ocr-review.csv`、`ocr-review.json`，所有问题默认「待人工复核」。
- 检查项：PUA 字形（`U+E000–U+F8FF`）、`U+FFFD` 替换字符、疑似字体映射乱码、空页、仅图片页、缺图、表格行列不一致、语文脚注引用/定义缺口。
- 边界：不猜符号、不补空行、不删格补格、不自动替换；PUA/乱码/空页必须回看原 PDF 对应页；原书漏抽的角标保持现状不造数据。修复后重跑 `ocr_audit.py`，再跑 `symbols.py` 与下游构建。
- 表格类审计按 `verify-ocr-table-extraction` 思路保留低置信与结构合计核验；多图映射必须能回指原页，未验证项不得进入计算或台账。

