---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: 0c5d7e7ee5d240a794f09b43f5b18572_09d3698bf2a211f189f7525400f8a581
    ReservedCode1: uKZw1ROHEU3/491Wo1vsAP7lsDfd2HiyM/NmH61zasEIS1xMDZeTlnOErZ0d25/vsR/9wsIgLBicxXXK+NU53mX8uyXO/YWl061ERshMh3b3LHadP3DYDbWw2gDAY2jjGrSXvIWXQHCKVYG5tM66BITxS0fmYw/MY7JjOB/jvJYuh4XKW7qCoZ/MLvA=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: 0c5d7e7ee5d240a794f09b43f5b18572_09d3698bf2a211f189f7525400f8a581
    ReservedCode2: uKZw1ROHEU3/491Wo1vsAP7lsDfd2HiyM/NmH61zasEIS1xMDZeTlnOErZ0d25/vsR/9wsIgLBicxXXK+NU53mX8uyXO/YWl061ERshMh3b3LHadP3DYDbWw2gDAY2jjGrSXvIWXQHCKVYG5tM66BITxS0fmYw/MY7JjOB/jvJYuh4XKW7qCoZ/MLvA=
---

# 证据：KJ-20261208-513

## 一·检索与采用

- 检索次数：1 轮（关键词为 Buckingham Pi theorem、dimensional analysis、similarity、nondimensionalization）。
- 命中总数：10 条；采用 8 条，弃用 2 条（幻灯片聚合页、题库型公式表，无可核证内容）。

## 二·来源清单

- E1｜ocw.mit.edu｜MIT OCW 16.01 F4 讲义 PDF，给出 Π 定理陈述与升力系数的 4 个 Π 推导。
- E2｜web.mit.edu｜Fluids Lecture 4 讲义 PDF，动力相似与 Ma、Re 的引入。
- E3｜engineering.purdue.edu｜Purdue ME30900 量纲分析笔记，Π 项计数与参考变量法。
- E4｜itflab.nd.edu｜Notre Dame 量纲分析 II 讲义 PDF，量纲矩阵与秩的讨论。
- E5｜charnnarong.me.engr.tu.ac.th｜流体力学教材第 7 章 PDF，相似原理与模型律。
- E6｜www.wtamu.edu｜WTAMU PHYS4340 讲义 PDF，Π 定理用于升力系数。
- E7｜www.drdavidnaylor.net｜相似与量纲分析章节页，含部分相似说明。
- E8｜download.cucdc.com.cn｜山西能源学院传热学教案，相似原理与量纲分析中文表述。

## 三·逐条定级

- 等级：A− ｜ E1 ｜ MIT OCW 讲义 ｜ 一手课程讲义，含定理与完整例子，非期刊
- 等级：A− ｜ E2 ｜ web.mit.edu 讲义 ｜ 一手讲义，动力相似表述清晰
- 等级：B+ ｜ E3 ｜ Purdue 笔记 ｜ 机构教学笔记，方法步骤完整
- 等级：B+ ｜ E4 ｜ Notre Dame 讲义 ｜ 机构讲义，秩的讨论到位但未逐页核对
- 等级：B+ ｜ E5 ｜ TU 教材章 ｜ 教材级二手整理，模型律完整
- 等级：B ｜ E6 ｜ WTAMU 讲义 ｜ 单例讲义，覆盖面窄
- 等级：B ｜ E7 ｜ drdavidnaylor 章页 ｜ 教学网页，仅提纲
- 等级：B ｜ E8 ｜ 中文教案 ｜ 二手教学材料，术语对照未逐条核验

## 四·冲突与缺口

- 计数与等级分布：声明采用 8 条；等级分布 A 0／A− 2／B+ 3／B 3（合计 8 条），与逐条定级一致。
- 冲突 C1：E1 用 N−K 表述 Π 数，E4 用 N−r 并指出秩可能小于 K；本卡按 N−r 表述，N−K 视为秩满时的特例。
- 冲突 C2：E5 与 E7 对部分相似的取舍判据表述不同（主导力法 vs 经验修正法），本卡并列两法，不裁定优劣。
- 证据缺口：无 A 级期刊原文；教材与讲义未逐页核对；标度不变的深层来源（重整化群）未取证。
- 口径说明：本卡数值全部按定义式实算，未使用风洞或水槽实测数据。

## 五·口径声明

- 数值自证均由纯 Python（math、fractions）实算，量纲矩阵秩用 Fraction 精确消元，未使用 numpy、scipy。
- 字节与行数按写盘后 os.stat 实测；成品件不引用未读正文的原文表述。
*（内容由AI生成，仅供参考）*
