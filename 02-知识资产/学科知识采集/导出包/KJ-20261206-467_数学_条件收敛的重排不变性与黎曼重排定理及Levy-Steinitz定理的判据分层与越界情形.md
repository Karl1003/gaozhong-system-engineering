---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: 0c5d7e7ee5d240a794f09b43f5b18572_94482bd9f11e11f189f7525400f8a581
    ReservedCode1: 5eWVGDbbpLpnngOuUVhoKXy+4bc+IduEMLKSZLPRtIqqS1xb1AEmwpMdjOV50mp+7+xltRprhHdqq0wJbv4CjeEAfxhF/vaaoy2vN+xRsiPpU8udNf8RZpgH0iUExxfo58jdAq+a/7PikSyxeyvkBg6mlwP2SiNAN5U7f9qdAJ23hFUbj0Gvohrgj/g=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: 0c5d7e7ee5d240a794f09b43f5b18572_94482bd9f11e11f189f7525400f8a581
    ReservedCode2: 5eWVGDbbpLpnngOuUVhoKXy+4bc+IduEMLKSZLPRtIqqS1xb1AEmwpMdjOV50mp+7+xltRprhHdqq0wJbv4CjeEAfxhF/vaaoy2vN+xRsiPpU8udNf8RZpgH0iUExxfo58jdAq+a/7PikSyxeyvkBg6mlwP2SiNAN5U7f9qdAJ23hFUbj0Gvohrgj/g=
---

# 导出包：KJ-20261206-467

- 卡件：条件收敛的重排不变性与黎曼重排定理及 Levy-Steinitz 定理的判据分层与越界情形
- 学科域：数学（分析学·级数论与有限维线性结构交叉层）
- 日期：2026-12-06

## 一句话结论

级数的「和无条件可换序」不是算术常识，而是一条需要绝对收敛支撑的定理；条件收敛时和是排列的函数，一维可达全体实数，高维只能达到一个仿射子空间。

## 三层判据分离

- 绝对收敛：和只由项集决定，尾项可任意小，重排、分组、换序全部自由。
- 条件收敛（一维）：正部与负部俱发散，通项趋于零，用贪婪夹挤可构造任意目标值或发散；重排偏差为 O(1) 量级。
- 条件收敛（R^n）：可达集或为空集，或为一个线性子空间的平移（Levy-Steinitz）；一维的全空间结论是退化特例。
- 无限维巴拿赫空间：无条件收敛不再等价于绝对收敛（Dvoretzky-Rogers，当且仅当有限维）。

## 关键样本

- 交错调和级数 1 - 1/2 + 1/3 - 1/4 + ... = ln2；重排为两个正项配一个负项后收敛到 (3/2)ln2，偏差约 0.3466，不随项数衰减。
- 两侧条件收敛的柯西乘积可发散：a_n = b_n = (-1)^n / sqrt(n+1)，乘积项 |c_n| ≥ 1，通项不趋于零。

## 使用口径

见到「可重排」「可换序」「可分组」的断言，先查绝对收敛；查不到则降级为某构造排列下的结论，并把排列口径写进结果。

## 缺口

Levy 1905、Steinitz 1913、Rosenthal 1987、Dvoretzky-Rogers 原文均未取得全文；仿射子空间维数与项分布之间的定量刻画未取得；复平面重排可达集样本未取得。
*（内容由AI生成，仅供参考）*
