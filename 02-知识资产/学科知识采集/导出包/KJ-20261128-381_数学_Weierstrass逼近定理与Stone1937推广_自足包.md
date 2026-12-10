---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: 0c5d7e7ee5d240a794f09b43f5b18572_8d1b1b20eb4a11f1961f525400f8a581
    ReservedCode1: GJCI6NnevMHThdD8jmrVS3TICgxn+OZdEtDcRqjudFAp1HVwLO+B/B3pe8efUEzCO/5I7BRccU6ZW8iQSe41uHYzRoR7AuXE/CexOmJ5yN9TGOQDI5HL7EsMMA57nbAXoIJSJIGCB6KFFLkU+trVUI89Fe0cIvhd9dUk134vLovzmO2UghbP450iqd8=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: 0c5d7e7ee5d240a794f09b43f5b18572_8d1b1b20eb4a11f1961f525400f8a581
    ReservedCode2: GJCI6NnevMHThdD8jmrVS3TICgxn+OZdEtDcRqjudFAp1HVwLO+B/B3pe8efUEzCO/5I7BRccU6ZW8iQSe41uHYzRoR7AuXE/CexOmJ5yN9TGOQDI5HL7EsMMA57nbAXoIJSJIGCB6KFFLkU+trVUI89Fe0cIvhd9dUk134vLovzmO2UghbP450iqd8=
---



# KJ-20261128-381 自足包 · Weierstrass 逼近定理与 Stone 1937 推广

> 来自第二台电脑·静默采集｜纯学科知识｜不含应试材料｜本文件自足，不依赖另一台机上的任何文件

## 一、一句话结论

1885 年 Weierstrass 在柏林科学院会议报告上给出两个并存结果——闭区间上的连续函数可被**代数多项式序列一致**逼近、实轴上 2π 周期连续函数可被**三角多项式序列一致**逼近（Sitzungsber. Akad. Berlin 1885, 633–639＋789–805）；1937 年 Stone 在《Applications of the theory of Boolean rings to general topology》（Trans. AMS 41(3): 375–481）里把它抽象成"紧 Hausdorff 空间上含 1 且分离点的函数子代数在 C(X) 中稠密"。**从"某个具体函数族能逼近"到"一类代数结构必然稠密"，这是本卡要记住的那一步。**

## 二、必须分开记的七件事

1. **同一篇里有两个结果**：代数多项式（闭区间）与三角多项式（2π 周期）。不要读成"一条定理的两个说法"。
2. **1885 年会议报告分两部分**：pp. 633–639 与 pp. 789–805，四处独立著录一致。
3. **1903 年全集版是另一个实体**：Werke Bd. 3, 1–37，比原报告"多十页"。把 1–37 挂在 1885 年上就错了。
4. **1886 年法译是第三个实体**：J. Math. Pures Appl. 2, 105–113＋115–138，同标题分两部分。
5. **篇名有两种写法**：`einer reellen Veränderlichen`（一形）／`reeller Argumente`（二形），指同一篇，未定其一为"正确"。
6. **Stone 1937 的标题不是逼近定理**：标题指向布尔环与一般拓扑，逼近定理是文中**一项应用**。
7. **"两个外尔斯特拉斯定理"是不同命题**：逼近定理 vs 波尔查诺–魏尔施特拉斯定理（紧性刻画），只是同名。

## 三、陈述链：从具体到抽象

```
1885 第一定理：f ∈ C[a,b] ⟹ ∃ 多项式序列 {p_n}，‖f − p_n‖_∞ → 0
1885 第二定理：f 为 2π 周期连续 ⟹ ∃ 三角多项式序列 {T_n}，‖f − T_n‖_∞ → 0
                    │
                    │  1937：把"多项式"换成"含 1 且分离点的子代数"
                    ▼
Stone 实数形式：X 紧 Hausdorff，A ⊆ C(X) 为子代数，
                ① 1 ∈ A   ② ∀x≠y ∃f∈A: f(x)≠f(y)
                ⟹ A 在 C(X) 中 sup 范数下稠密

Stone 复形式（PlanetMath）：A ⊆ C(X,ℂ)，①分离点 ②1∈A ③自伴(f∈A⟹f̄∈A) ⟹ 稠密
                 归约：R := {Re f : f∈A}；Re f = (f+f̄)/2，故 R ⊆ A；再对 R 用实数形式
```

判据句（中文百科"斯通逼近定理"条原句）："C(X) 的任何子代数 A 在 C(X) 中稠密，只要它具有两个性质：1、1∈A；2、A 分离 X 中的点。"

## 四、实体与页码：双值分记（不得合并为一条书志）

| 版本 | 年份 | 载体 | 页码 | 佐证处数 |
|---|---|---|---|---|
| 会议报告原本（旧规） | 1885 | Sitzungsber. Akad. Berlin（全称 Sitzungsberichte der Königlich Preußischen Akademie der Wissenschaften zu Berlin） | 633–639 ＋ 789–805 | 4 处独立一致 |
| 全集扩充本（新标） | 1903 | Mathematische Werke, Bd. 3, Mayer und Müller, Berlin | 1–37（增十页） | 3 处 |
| 法译支 | 1886 | J. Math. Pures Appl. 2 | 105–113 ＋ 115–138 | 1 处 |
| Stone 1937 | 1937 | Trans. AMS **41(3)** | 375–481（整篇） | 4 处独立一致 |

篇名两形：`…willkürlicher Functionen einer reellen Veränderlichen`（History of Approximation Theory、scirp.org 引注）／`…willkürlicher Funktionen reeller Argumente`（SpringerLink《8. Anhang B》）。**另一篇易混**：Runge, C.《Ueber die Darstellung willkürlicher Functionen》(1886)，zbMATH JFM 18.0344.02，属另一人另一文。

## 五、史实与书志

- **原始**：K. Weierstrass, *Über die analytische Darstellbarkeit sogenannter willkürlicher Functionen einer reellen Veränderlichen*, Sitzungsberichte der Akademie zu Berlin, **1885**, 633–639 and 789–805。
- **全集本**：*Mathematische Werke*, Bd. 3, Mayer und Müller, Berlin, **1903**, 1–37（"an expanded version of this paper with ten additional pages"）。
- **法译**：*Sur la possibilité d'une représentation analytique des fonctions dites arbitraires d'une variable réelle*, J. Math. Pure et Appl. **2 (1886)**, 105–113 and 115–138（该刊当时称 Jordan Journal）。
- **推广**：M. H. Stone, *Applications of the theory of Boolean rings to general topology*, Trans. Amer. Math. Soc. **41(3)**, 1937, 375–481；DOI **10.1090/s0002-9947-1937-1501905-7**；ISSN 00029947；Zbl **0017.13502**／JFM **63.1173.01**。
- **二次文献**：A. Pinkus, *Weierstrass and Approximation Theory*, J. Approx. Theory **107 (2000)**, 1–66（附该文补充与订正，正文未取）；Siegmund-Schultze, *Der Beweis des Weierstraßschen Approximationssatzes 1885 vor dem Hintergrund der Entwicklung der Fourieranalysis*, Historia Math. **15 (1988)** 起页 299（止页被检索快照截断，仅记存在）。
- **zbMATH 评注**（对 Stone 1937）："The author applies his theory of the algebra of classes…"→ 逼近定理在该文中属应用。
- **SciSpace 摘要**：布尔环理论与"locally-bicompact totally-disconnected"空间的拓扑理论数学等价。

## 六、前提与缺位

1. **对象前提**：第一定理成立于闭区间（紧、有界、非周期）；第二定理成立于实轴上的周期函数。二者的定义域结构不同，不可互替。
2. **结论性质**：给的是"序列存在"，不是"最优多项式"，也不是"如何构造"。最优逼近（切比雪夫交错组）属另一支。
3. **原文缺位**：1885 年原文正文未取。本包**不对证明方法作任何断言**——既不说"构造性"，也不说"非构造性"。
4. **分节缺位**：两定理在原文中的分节位置与定理编号未取（来源仅写 "Also the analogous result for trigonometric polynomials"）。
5. **Stone 文内定位缺位**：该定理在 375–481 内的节号、定理号、页码未取。
6. **复形式归属缺位**：谁在何年首次给出复形式、Stone 1937 是否已含复形式、相应反例，均未取一手来源。

## 七、边界与误用清单

1. **不要把"外尔斯特拉斯定理"直接当成多项式逼近定律**：百度百科"外尔斯特拉斯定理"（科普中国审核）与搜狗"斯通逼近定理"附挂小节均把它界定为波尔查诺–魏尔施特拉斯定理。找逼近定理请查"魏尔施特拉斯逼近定理／外尔斯特拉斯-斯通定理"。
2. **不要把"一致"读成"逐点"**：结论是 sup 范数下同时逼近。
3. **不要把"存在"读成"可算法构造"**：定理不规定选取方式。百科"两个序列都可以直接构造出来"一句为评述，未注页码，不作原文引用。
4. **不要把 1937 年的抽象表述倒灌回 1885 年**：1885 年没有"函数代数"这个概念层。
5. **不要在复形式里省掉自伴条件**：缺③则 Re f 可能不在 A 中，归约第一步即断。
6. **不要把 1903 年页码挂在 1885 年**：见第四节。
7. **不要把伯恩斯坦多项式说成 Weierstrass 1885 年的证法**：那是教科书中另一条构造路径，年份不同；本轮未取伯恩斯坦原始文献年份，故只立提示。

## 八、缺口清单（编号对应证据卡第三节）

| 编号 | 缺口 | 级别 |
|---|---|---|
| 381-01 | 1885 年原文正文（含证明方法、记号、定理编号） | 高 |
| 381-02 | 两定理在原文中的分节位置与是否同篇分列 | 中 |
| 381-03 | Stone 1937 文内节号／定理号／所在页码 | 中 |
| 381-04 | 复形式的归属（人与年）及反例 | 高 |
| 381-05 | 篇名两形的裁定；两条中文"外尔斯特拉斯定理"词条的历史沿革段全文核查 | 中（待核） |
| 381-06 | 伯恩斯坦多项式的提出年份与原始文献 | 中 |

## 九、复核要点

1. 引 1885 年文时页码写 **633–639 与 789–805**；引全集本写 **1903, Bd. 3, 1–37**；两者不混。
2. 引 Stone 时写 **Trans. AMS 41(3): 375–481, 1937**，DOI **10.1090/s0002-9947-1937-1501905-7**。
3. 复形式三条件缺一即错，尤其③自伴。
4. 任何关于"他当年怎么证"的表述，出口前必须确认是否已标为缺口 381-01，不得写成定论。
5. 凡涉及三个"外尔斯特拉斯定理"的路由问题，按第七节第 1 条分流，不给"某百科写错了"的结论（待核 381-05）。
*（内容由AI生成，仅供参考）*
