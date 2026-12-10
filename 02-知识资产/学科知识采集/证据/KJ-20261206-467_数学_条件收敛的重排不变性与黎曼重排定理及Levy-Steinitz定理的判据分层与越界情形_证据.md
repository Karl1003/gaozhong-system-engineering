---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: 0c5d7e7ee5d240a794f09b43f5b18572_92f33b05f11e11f189f7525400f8a581
    ReservedCode1: Gy8TEKcCMkFZzvnrcz8RVB2DN3A+qxKi6raXS22CW9Bc5o5NcD8O/PGBAhyOLFOb9fsq1oQkHZ38v7S6Zbxp6Hpojque+Asf2fQVNnBR6EASuO1J64rADI2whekTZPRzcQbWaHZG5ipUsd8SVA4l0R1bQNf/p2/68Hxf6xbLdCX3E18S7rUDOV5odm4=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: 0c5d7e7ee5d240a794f09b43f5b18572_92f33b05f11e11f189f7525400f8a581
    ReservedCode2: Gy8TEKcCMkFZzvnrcz8RVB2DN3A+qxKi6raXS22CW9Bc5o5NcD8O/PGBAhyOLFOb9fsq1oQkHZ38v7S6Zbxp6Hpojque+Asf2fQVNnBR6EASuO1J64rADI2whekTZPRzcQbWaHZG5ipUsd8SVA4l0R1bQNf/p2/68Hxf6xbLdCX3E18S7rUDOV5odm4=
---

# 证据件：KJ-20261206-467 条件收敛的重排不变性与黎曼重排定理及 Levy-Steinitz 定理

- 关联资料卡：KJ-20261206-467
- 取证日期：2026-12-06
- 取证方式：web_search 关键词检索 + web_fetch 正文抓取（httpx 后端）。维基百科主站与 wikiwand 多路径请求超时（WF_NETWORK_TIMEOUT），atozwiki 返回 HTTP 403，三处均按受阻如实登记，未使用任何绕行手段。

## 一、来源清单与等级判读

### 来源一（A-）：Rosenthal, The remarkable theorem of Levy and Steinitz

- 载体：American Mathematical Monthly, Volume 94, Issue 4, Pages 342-351, 1987 年 4 月；DOI 10.2307/2323094。
- 取得方式：书目经检索命中 ACM 数字图书馆条目（https://dl.acm.org/doi/10.2307/2323094），页面无摘要（Abstract no abstract available）。
- 可采信内容：题名、作者、刊名卷期页码、DOI、出版月份。
- 局限：正文为付费墙，未取得逐字表述。资料卡第四节所引「空集或线性子空间平移」的表述，实际来自维基百科 Levy-Steinitz 条目对该文的转述，不是原文转引。此项在资料卡第十节缺口三条中已登记。

### 来源二（A-）：Levy 1905 与 Steinitz 1913 原始论文书目

- Levy, Paul (1905), Sur les series semi-convergentes, Nouvelles Annales de Mathematiques, 64: 506-511。
- Steinitz, Ernst (1913), Bedingt konvergente Reihen und konvexe Systeme, Journal fur die reine und angewandte Mathematik。
- 取得方式：维基百科 Levy-Steinitz 条目的参考文献列表，经检索摘要返回。
- 可采信内容：作者、年份、题名、刊物、卷次页码（Levy 条）、历史归属叙述（Levy 19 岁首篇论文、Steinitz 1913 补缺口并另给一法）。
- 局限：两篇原文均未取得，无法逐字核对定理表述与证明细节。

### 来源三（B+）：国立阳明交通大学数学讲义「相加的顺序为何要紧：绝对收敛、条件收敛与黎曼重排定理」

- 载体：https://nycu.uedu.tw/math/a/sequences-series-adv，抓取成功，正文完整。
- 可采信内容：
  - 绝对收敛与条件收敛的定义对照，以及绝对收敛推出收敛、反之不成立；交错调和级数 1 - 1/2 + 1/3 - 1/4 + ... 收敛到 ln2 而绝对值级数发散，作为反例。
  - 黎曼重排定理表述：条件收敛级数可被重排成收敛到任意实数、发散或无极限振荡。
  - 证明构造：正项池与负项池交替累加、每次跨越目标值后转向，跨越幅度不超过刚加入的项，通项趋于零故夹向目标值；文中称此为贪婪夹挤论证。
  - 前提来源：对条件收敛级数，正项（奇数倒数之和）与负项（偶数倒数之和）均发散。
  - 闭式样本：把交错调和级数重排为两个正项配一个负项的固定模式，部分和 S(3k) 经调和数渐近展开后趋于 (3/2)ln2，约 1.0397。
  - 绝对收敛免疫重排的证明骨架：若 sum |a_n| = M 有限，则尾部可任意小，任意重排的部分和与原和之差趋于零。
  - 哲学结论：无穷级数的和不是只由项集决定的量，而是依赖排列顺序的量；自由交换加法顺序背后默认了绝对收敛。
- 局限：教学讲义，非正式出版物；其渐近展开过程在抓取文本中有排版残缺（如对数底数与指数位置残缺），(3/2)ln2 一项已用独立途径核算：S(3k) = H(4k) - (1/2)H(2k) 的极限为 ln4 - (1/2)ln2 = (3/2)ln2，与讲义结论一致，故采信。

### 来源四（B）：维基百科黎曼级数定理条目（中文版，经 wikiwand 与检索摘要）

- 载体：维基百科条目「黎曼级数定理」，经 wikiwand 镜像（http://www.wikiwand.com/zh-my/articles/黎曼级数定理）检索摘要取得；直接抓取镜像页超时。
- 可采信内容：性质一，若级数条件收敛，则其正项级数（全取非负项）与负项级数均发散到正无穷（证明路径：若其一收敛则绝对值级数收敛，与条件收敛矛盾）；性质二，条件收敛级数通项趋于零；在此两性质之上，用交替累加算法可构造收敛到任意实数、或发散的重排。
- 局限：镜像摘要，非完整条目；未取得该条目的编辑版本号与参考书目。

### 来源五（B）：维基百科 Levy-Steinitz theorem 条目（英文版，经检索摘要）

- 载体：http://wikipedia.com/w/index.php?printable=yes&title=Levy–Steinitz_theorem，检索摘要；直接抓取超时。
- 可采信内容：定理用途为刻画 R^n 中向量级数各种重排之和可收敛到的值的集合；由 Paul Levy 19 岁首篇论文证明，1913 年 Ernst Steinitz 补缺口并另给方法；Peter Rosenthal 在综述文章中的表述为：有限维实欧氏空间中给定向量级数的全部重排之和构成的集合，或为空集，或为一个线性子空间的平移（形如 v + M）。
- 局限：未取得该条目关于部分和聚点等价表述与定量版本（多边形受限形式）的内容。

### 来源六（B）：百度百科「德窖特茨基-罗杰斯定理」条目

- 载体：https://baike.baidu.com/item/德窖特茨基-罗杰斯定理/23119816，检索摘要；标注由科普中国科学百科词条编写与应用工作项目审核，时间戳 2025/09/28。
- 可采信内容：设 X 为巴拿赫空间，若对任何重排 π 级数均收敛则称无条件收敛；绝对收敛蕴含无条件收敛；巴拿赫空间中无条件收敛级数为绝对收敛的充分必要条件是该空间为有限维，此即 Dvoretzky-Rogers 定理；对数值级数，无条件收敛等价于绝对收敛。
- 局限：百科条目，未回到 Dvoretzky 与 Rogers 原文；原文书目未取。

### 来源七（B+）：维基百科柯西乘积条目（中文版，经 wikiwand 检索摘要）

- 载体：https://www.wikiwand.com/zh/articles/柯西乘积 与 zh-tw 版本，检索摘要。
- 可采信内容：Mertens 定理——若一数列级数收敛到 Y、另一级数绝对收敛到 X，则其柯西乘积收敛到 XY；两侧均为条件收敛时结论不成立；反例取两交错级数 a_n = b_n = (-1)^n / sqrt(n+1)，其柯西乘积第 n 项满足 |c_n| ≥ (n+1)/(n+1) = 1，故通项不趋于零，乘积级数发散。
- 局限：摘要中不等式的中间推导有排版残缺，结论与标准反例一致，采信结论；推导细节以标准论证补足，属推理补足而非来源直述，已在资料卡中按结论口径使用。

## 二、核算与交叉验证

- (3/2)ln2 一项：由调和数渐近 H(m) = ln m + gamma + o(1) 独立核算，S(3k) = H(4k) - H(2k) - (1/2)H(2k) + O(1/k) 趋于 ln4 - ln2 = ln2 加上一项 (1/2)ln2 的修正，最终为 (3/2)ln2，与讲义结论吻合。
- 「正负部俱发散」与「通项趋于零」两条前提：讲义与维基两条来源独立给出，互为验证。
- 「非空即为仿射子空间」的表述：仅维基条目转述 Rosenthal，单一来源，未获原文核实，资料卡已按转述口径标注并未升级为原文结论。
- Dvoretzky-Rogers 的「当且仅当有限维」：百科条目单一来源，与通行表述一致，按 B 级采信。

## 三、受阻记录

一，https://en.wikipedia.org/wiki/Riemann_series_theorem 请求超时（WF_NETWORK_TIMEOUT，15 秒）。
二，https://en.wikipedia.org/wiki/Levy–Steinitz_theorem 请求超时（同上）。
三，https://en.wikipedia.org/wiki/Unconditional_convergence 请求超时（同上）。
四，https://en.wikipedia.org/wiki/Dvoretzky–Rogers_theorem 请求超时（同上）。
五，http://wikipedia.com 镜像的 page 打印视图（Levy–Steinitz 与 Riemann series theorem 两页）请求超时。
六，https://www.wikiwand.com/en/articles/Levy–Steinitz_theorem 与 http://www.wikiwand.com/zh-my/articles/黎曼级数定理 请求超时。
七，https://atozwiki.com/Levy_Steinitz_Theorem 返回 HTTP 403（反爬拦截）。

以上七处受阻均未重试同一地址，改用检索摘要与可达站点取证，未使用任何绕行手段。

## 四、证据等级汇总

- A-：来源一、来源二（书目级，正文缺失）。
- B+：来源三、来源七。
- B：来源四、来源五、来源六。
- 无法定级（仅作背景）：无。

结论：本卡属数学结构性主题，核心结论可由定义与标准证明骨架自洽核验，证据以 B+ 讲义全文与 B 级条目交叉支撑为主，关键原始文献（Levy 1905、Steinitz 1913、Rosenthal 1987、Dvoretzky-Rogers 原文）均未取得全文，已列为六条缺口中的前三条与第五条。
*（内容由AI生成，仅供参考）*
