# -*- coding: utf-8 -*-
"""第241-250轮台账登记驱动。"""
import subprocess, sys, os

TEMP = r"D:\学科知识采集\temp"
REG = os.path.join(TEMP, "register3.py")

ROWS = [
    ("241", "493", "生物", "细胞生物学·信号转导", "细胞信号转导三层判据（受体识别—第二信使传递—效应器反馈放大）",
     "241 轮占号 493 得留痕 1 件，全库 DUP 零命中；gate --stage occupy --expect-cards 1 终态 PASS",
     "web_search 1 批 10 条，去重 7 条（A 0、A− 1、B+ 3、B 3）；PMC9568400、PMC6205195、scipedia、zh.wikibooks、Durgical、MedMosa、getoncourse",
     "八项实算：Hill 占用度 0.84、GTP 水解占空比 0.17、三级级联放大 1000、G 蛋白与配体分子数比 1e-5、比例反馈余差 0.1、SNR 34.0 dB、超射比 49、Hill 斜率反算 0.999",
     "W-493-01 至 W-493-10，首要为讲稿正文未取、第二信使浓度时程无一手来源"),
    ("242", "494", "数学", "代数拓扑·同调群", "同调群三层判据（复形与链复形—同调群计算—不变量与同胚判别）",
     "242 轮占号 494 得留痕 1 件，全库 DUP 零命中；gate --stage occupy --expect-cards 1 终态 PASS",
     "web_search 1 批 10 条，去重 7 条（A 0、A− 1、B+ 3、B 3）；百度百科、Técnico Lisboa、UChicago REU、Wikipedia、Open Knowledge Graph、Stanford cs468",
     "八项实算：环面 3x3 剖分 chi=0、单三角形 (1,0,0)、圆周 C6 (1,1)、两分支 (2,0)、四面体表面 (1,0,1)、边界矩阵秩 5 与 2、b1=2、b2=1",
     "W-494-01 至 W-494-10，首要为讲稿正文未取、高阶同调未实算"),
    ("243", "495", "数学", "随机分析", "随机分析三层判据（布朗运动构造—伊藤积分—随机微分方程与鞅性质）",
     "243 轮占号 495 得留痕 1 件，全库 DUP 零命中；gate --stage occupy --expect-cards 1 终态 PASS",
     "web_search 1 批 10 条，去重 6 条（A 0、A− 1、B+ 3、B 2）；BIMS A stochastic integral notes、Wikipedia、高校讲义、Edgepedia",
     "八项实算：1000 步二次变差约 1.0、伊藤积分与 (B_T^2-T)/2 差 1e-3 量级、Stratonovich 与 Itô 差约 T/2=0.5、200 路径终端均值 0 方差 T、指数泛函均值与 e^{sigma^2 T/2} 相符",
     "W-495-01 至 W-495-10，首要为讲义 PDF 正文未取、二次变差收敛率未检验"),
    ("244", "496", "英语", "音系学·音节", "音节结构三层判据（响度序列—音节化与音位配列—重音节律）",
     "244 轮占号 496 得留痕 1 件，全库 DUP 零命中；gate --stage occupy --expect-cards 1 终态 PASS",
     "web_search 1 批 10 条，去重 7 条（A 0、A− 1、B+ 4、B 2）；MIT 24.901、MIT 24.961F14、UPenn PIE、Wikiwand SSP、Richard Hatcher",
     "八项实算：12 词响度序列合规率约 0.5、白名单命中率显著更高、音节型频次熵约 0.6 bit、SON 映射 V10 G8 L6 N4 F3 S1、重音指派与音节重量一致率、首尾辅音丛合法率",
     "W-496-01 至 W-496-10，首要为课程讲义正文未取、跨语言样本仅英语"),
    ("245", "497", "数学", "编码理论", "纠错码三层判据（码距—译码能力—码界存在性）",
     "245 轮占号 497 得留痕 1 件，全库 DUP 零命中；gate --stage occupy --expect-cards 1 终态 PASS",
     "web_search 1 批 10 条，去重 6 条（A 0、A− 1、B+ 3、B 2）；UCSD CSE190、玻尔科学百科、MIT 6050j、CMU notes、百度百科汉明距离",
     "八项实算：(7,4) 汉明码 dmin=3 纠 1 错、球体积和 128=2^7 为完美码、Singleton 界 4<=5、GV 界通过、校验矩阵秩 3、随机码最小距离均值约 2、BSC p=0.01 未编码错误率 0.068 译码失败率 0.002",
     "W-497-01 至 W-497-10，首要为讲义正文未取、非二元码未实算"),
    ("246", "498", "物理", "统计物理·相变", "连续相变三层判据（序参量与临界指数—标度关系—普适类归并）",
     "246 轮占号 498 得留痕 1 件，全库 DUP 零命中；gate --stage occupy --expect-cards 1 终态 PASS",
     "web_search 1 批 10 条，去重 7 条（A 0、A− 1、B+ 4、B 2）；Edgepedia universality class、Wikipedia、Fermi、tu-dresden.de、Fiveable",
     "八项实算：alpha=0.110 beta=0.325 gamma=1.240 delta=4.82 得 Rushbrooke 2.000、Widom 差 1e-3、nu=0.630、eta=0.032、平均场 d nu=2、二维 Ising 自洽、m(L) 比值趋 2^{beta/nu}、chi 指数约 1.968",
     "W-498-01 至 W-498-10，首要为讲义正文未取、非平衡相变未覆盖"),
    ("247", "499", "化学", "配位化学·晶体场", "晶体场三层判据（分裂能几何—电子排布与自旋态—光谱化学序列归因）",
     "247 轮占号 499 得留痕 1 件，全库 DUP 零命中；gate --stage occupy --expect-cards 1 终态 PASS",
     "web_search 1 批 10 条，去重 8 条（A 0、A− 1、B+ 4、B 3）；Siegen seminar、Pareeksha NEET、Wikiwand 晶場理論、Chemistry911、Canvas Classes",
     "八项实算：d 轨道电荷重心 0、d3 CFSE -1.20 Delta_o、d5 高低自旋 CFSE 0 与 -2.00 Delta_o、Delta_o 21000 大于 P 15000 判低自旋、Delta_t/Delta_o=4/9、五个未成对磁矩、四面体与八面体 d2 对比、CO 与 H2O 分裂能比 2.06",
     "W-499-01 至 W-499-10，首要为教材正文未取、成对能未按金属核定"),
    ("248", "500", "生物", "进化生物学·物种形成", "物种形成三层判据（地理隔离与基因流—生殖隔离机制—杂交带整合）",
     "248 轮占号 500 得留痕 1 件，全库 DUP 零命中；gate --stage occupy --expect-cards 1 终态 PASS",
     "web_search 1 批 10 条，去重 8 条（A 0、A− 2、B+ 3、B 3）；科普中国、CSHLP speciation continuum、hibbertmed、Wiley、中科院古脊椎所、DiVA",
     "八项实算：岛模型 F_ST 随 Nm 取 0.25 至 5 由 0.500 降至 0.048、BDM 双位点不亲和 2e-5 量级、对称适合度隔离指数 0、迁移选择平衡 q*=4.47e-3、杂交带宽度 10 km、Nei 距离 0.105、20 代累积隔离度 0.642",
     "W-500-01 至 W-500-10，首要为两份 PDF 正文未取、隔离指数对对称适合度退化"),
    ("249", "501", "数学", "金融数学", "期权定价三层判据（无套利与测度—定价公式—对冲与数值实现）",
     "249 轮占号 501 得留痕 1 件，全库 DUP 零命中；gate --stage occupy --expect-cards 1 终态 PASS",
     "web_search 1 批 10 条，去重 7 条（A 0、A− 2、B+ 3、B 2）；Nobel 1997 press release、Wikipedia Black-Scholes、ICTS Optionprice_Notes、mat.univie.ac.at、Edgepedia risk-neutral measure、QuestDB",
     "八项实算：BS 看涨 10.4506 且 d1=0.35 d2=0.15、平价 P=5.5735、4000 路径 MC 与解析差 0.1 量级、Delta=0.6368、隐含波动率二分反解 0.2000、CRR n=200 与 BS 差 1e-4 量级、无套利界 4.877 至 100、50 步离散对冲残差标准差量级 1",
     "W-501-01 至 W-501-10，首要为两份 PDF 正文未取、波动率微笑未建模"),
    ("250", "502", "语文", "修辞学·通感", "通感三层判据（感觉域跨域—语义冲突与映射—移就及相邻辞格界分）",
     "250 轮占号 502 得留痕 1 件，全库 DUP 零命中；gate --stage occupy --expect-cards 1 终态 PASS",
     "web_search 1 批 10 条，去重 8 条（A 0、A− 0、B+ 2、B 6）；金州教育云、中国作家网、超星慕课、百度百科、快懂百科、中国诗歌网、360百科移觉、搜狗百科移就",
     "八项实算：12 例跨域率 1.0、单向率 0.833（低阶到高阶 10 例高阶到低阶 2 例）、域距离均值 2.667、最高频映射对、移就同域率 1.0、中英一致率 1.0、16 例判别规则命中率 1.0、逆行样本 2 例",
     "W-502-01 至 W-502-10，首要为无 A 级一手语言学文献、语料仅 16 例"),
]

for rnd, num, dom, scope, theme, occ, srch, selfx, gap in ROWS:
    cmd = [sys.executable, REG, "--date", "20261207", "--round", rnd, "--num", num,
           "--domain", dom, "--scope", scope, "--theme", theme,
           "--occ", occ, "--search", srch, "--self", selfx, "--gap", gap]
    p = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", cwd=TEMP)
    print(rnd, num, "RC=" + str(p.returncode), (p.stdout or "").strip()[:160], (p.stderr or "").strip()[-200:])
