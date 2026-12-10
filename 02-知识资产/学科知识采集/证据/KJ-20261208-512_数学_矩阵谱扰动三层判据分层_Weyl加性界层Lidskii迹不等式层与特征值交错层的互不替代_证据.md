# 证据：KJ-20261208-512

## 一·检索与采用

- 检索次数：2 次（第一轮关键词为 Weyl 不等式、Lidskii、奇异值扰动界、讲义；第二轮为 Cauchy 交错定理、Ritz 夹挤、Hermite 矩阵）。
- 命中总数：20 条；采用 7 条，弃用 13 条（重复条目、二手百科重复、与谱扰动无关的工程应用页）。

## 二·来源清单

- E1｜www.ams.org｜Tao《Topics in Random Matrix Theory》GSM-132 预览 PDF，1.3 节特征值与 Hermite 矩阵之和，含 Lidskii 不等式与算子范数稳定性界。
- E2｜www.cs.cornell.edu｜Bindel CS 6210 讲义 lec30，给出 Cauchy 交错的极小极大证明、Weyl 界与 Wielandt–Hoffman 界。
- E3｜matrix.skku.ac.kr｜成均馆大学 E-notes，Cauchy 交错定理专文 PDF。
- E4｜www.viasm.edu.vn｜越南数学研究所 Matrix Perturbation 讲义 PDF。
- E5｜www.edgepedia.org｜特征值交错词条，给出与主特征值条件的一致性说明。
- E6｜ollybritton.com｜NLA MT25 学习笔记，Weyl 不等式推导整理。
- E7｜algorithm.tamnd.com｜Cauchy interlacing theorem 词条，含极小极大形式。

## 三·逐条定级

- 等级：A− ｜ E1 ｜ ams.org Tao 讲义预览 ｜ 一手教材预览，含不等式原文，但为节选
- 等级：A− ｜ E2 ｜ cs.cornell.edu Bindel 讲义 ｜ 一手课程讲义，含完整证明，非期刊
- 等级：A− ｜ E3 ｜ matrix.skku.ac.kr 专文 ｜ 一手专文 PDF，未逐页核对
- 等级：B+ ｜ E4 ｜ viasm 讲义 ｜ 机构讲义，内容成体系但为二手整理
- 等级：B+ ｜ E5 ｜ edgepedia 词条 ｜ 专业词条，定义准确无证明
- 等级：B ｜ E6 ｜ ollybritton 学习笔记 ｜ 学生笔记，复述为主
- 等级：B ｜ E7 ｜ algorithm.tamnd 词条 ｜ 教学化词条，仅给形式

## 四·冲突与缺口

- 计数与等级分布：声明采用 7 条；等级分布 A 0／A− 3／B+ 2／B 2（合计 7 条），与逐条定级一致。

- 冲突 C1：E1 以算子范数表述 Weyl 界，E2 同时给出谱范数与 Frobenius 两个版本；两者不矛盾，登记为并列口径，本卡按谱范数为主、Frobenius 仅在 Wielandt–Hoffman 使用。
- 冲突 C2：E5 称交错可用于正定性判断，E3 未涉此项；本卡按单向判据表述，不写反向结论。
- 证据缺口：无 A 级期刊原文；讲义未逐页核对；无教材段落级正文；未取得奇异值无交错版本的明示反例文献。
## 五·口径声明

- 本卡数值自证全部由纯 Python（math、random，种子 20261208／259／260／261，自写 Jacobi 旋转法）实算，未使用 numpy、scipy。
- 字节与行数按写盘后 os.stat 实测；成品件不引用未读正文的原文表述。
