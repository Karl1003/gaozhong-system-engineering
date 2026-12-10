---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: 0c5d7e7ee5d240a794f09b43f5b18572_08c1da6be63311f1a9b8525400f8a581
    ReservedCode1: Hcuoljh4DLUx1drsovRKG5VD5YVNc1ANd+uBTbaLz6dLpvSrGRcx9Z3c5Ex3TLfLVjM5VcJbKaFpafh360jscBzCi9QJtoQpLcqhEoREF69/4zEDyShenNWeSDaHORxT38AWehGmdsprhXAronOASD80kyZQoPaiwWPZHblqLw5gNqh2fzEAKElwPWo=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: 0c5d7e7ee5d240a794f09b43f5b18572_08c1da6be63311f1a9b8525400f8a581
    ReservedCode2: Hcuoljh4DLUx1drsovRKG5VD5YVNc1ANd+uBTbaLz6dLpvSrGRcx9Z3c5Ex3TLfLVjM5VcJbKaFpafh360jscBzCi9QJtoQpLcqhEoREF69/4zEDyShenNWeSDaHORxT38AWehGmdsprhXAronOASD80kyZQoPaiwWPZHblqLw5gNqh2fzEAKElwPWo=
---

# KJ-20261120-123 证据 | Fisher-Neyman 分解与 Pitman-Koopman-Darmois 条件 | 建立日期 2026-11-22

## 取源清单

### 甲 一级源（期刊条目）
1. R. A. Fisher, On the Mathematical Foundations of Theoretical Statistics, Phil. Trans. R. Soc. Lond. A 222 (1922), 309-368, doi 10.1098/rsta.1922.0009。用途：充分性概念与充分性方向的出处。
2. Neyman 1935。用途：必要性的首次证明，条件受限。经由教学源的文献叙述确认。
3. Halmos 与 Savage 1949。用途：把必要性推广到 sigma 有限控制测度情形。

### 乙 二级源（讲义与百科）
4. Encyclopedia of Mathematics, Factorization theorem。给出控制测度、Radon-Nikodym 密度、充分必要条件与 g、h 的构造，为最严格的可得陈述。
5. 明尼苏达大学统计讲义 Exponential Families。给出 Fisher-Neyman 因子分解判据的表述，并标注所引为 Lehmann 1959 第二章推论一。
6. 伊利诺伊大学芝加哥分校讲义 Neyman-Fisher Theorem。给出时序：Fisher 1922 给充分条件，Neyman 1935 在限制条件下给必要性，Halmos 与 Savage 1949 扩展。
7. 知经 Neyman-Fisher 因子分解定理词条。中文标准表述，含离散与连续两情形及几乎处处成立条款。
8. Tishby 讲义幻灯片。给出现代记号下的因子分解式，与本卡第二节同构。
9. Edgechat 条目 Sufficient statistic。给出维数定理表述：在连续性与固定支撑条件下，独立同分布抽样存在维数不随样本量增长的充分统计量，当且仅当模型为指数族，并标注为 Pitman-Koopman-Darmois 1935 至 1936。
10. arXiv 1709.02647 正文。给出 Fisher-Neyman 因子分解判据的教科书式引用。
11. Varsity Tutors 研究生统计题解。给出 Cauchy 位置族的论证脉络：联合密度无法分离参数依赖，似然比为非平凡有理函数，故除次序统计量外无低维充分统计量。

## 逐条对账表
| 待证命题 | 采纳来源 | 证据等级 | 差异说明 |
| --- | --- | --- | --- |
| 充分性原始定义逐字 | 第 1 条与第 9 类条目的转引 | 一级书目加二级引文 | 原句为英文，含义各方一致 |
| 因子分解充分必要 | 第 4 条 | 百科定理级 | 与第 5、7、8 条同构 |
| 必要性归属 Neyman 1935 | 第 6 条 | 教学叙述 | 条件限制须注明 |
| 一般必要性归属 Halmos-Savage 1949 | 第 6 条 | 教学叙述 | 页码未取 |
| PKD 充要条件与正则条款 | 第 9 条 | 教学叙述 | 支撑固定与连续性为关键 |
| U(0,theta) 为非指数族反例 | 第 9 条与标准教材共识 | 教学级 | 该例用于说明支撑条件不可去 |
| Cauchy 无低维充分统计量 | 第 11 条 | 题解级 | 严格证明待原书 |

## 公式自洽核验
- 因子分解式中令 h 恒为一，则 p 只通过 T 依赖参数，此时充分性显然，说明定理方向正确。
- 指数族的密度可写为 exp 内参数与典范统计量的内积乘基准测度项，恰是 g 乘 h 形式，故典范统计量恒充分，与推论一致。
- Cauchy 族的联合密度为连乘形式，每项含 theta 与 xi 的差，无法写成一维 g 乘 h，故因子分解判据给出否定答案，与 PKD 的判定一致。

## 命名与口径差异
- 该定理在各源中或记 Fisher-Neyman 因子分解判据，或记 Neyman 判据，本卡统一取前者并在正文标注三人贡献次序。
- 维数定理在本卡统一记为 PKD，避免与三级不同作者的年份记法纠缠。
*（内容由AI生成，仅供参考）*
