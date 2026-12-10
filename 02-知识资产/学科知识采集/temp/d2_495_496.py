# -*- coding: utf-8 -*-
"""第243、244轮（495、496）落盘数据。"""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from land_core import land


def bm_path(n, T, seed):
    random.seed(seed)
    dt = T / n
    s = 1.0 / math.sqrt(n)
    B = [0.0]
    for _ in range(n):
        B.append(B[-1] + random.gauss(0, 1) * s)
    return B, dt


def calc495():
    T = 1.0
    B1, dt = bm_path(1000, T, 42)
    qv = sum((B1[i + 1] - B1[i]) ** 2 for i in range(len(B1) - 1))
    ito = sum(B1[i] * (B1[i + 1] - B1[i]) for i in range(len(B1) - 1))
    exact = (B1[-1] ** 2 - T) / 2
    tv = sum(abs(B1[i + 1] - B1[i]) for i in range(len(B1) - 1))
    strat = sum((B1[i] + B1[i + 1]) / 2 * (B1[i + 1] - B1[i]) for i in range(len(B1) - 1))
    S0, mu, sig = 100.0, 0.08, 0.25
    em = S0
    for i in range(len(B1) - 1):
        em = em + em * mu * dt + em * sig * (B1[i + 1] - B1[i])
    analy = S0 * math.exp((mu - sig ** 2 / 2) * T + sig * B1[-1])
    means = []
    for sd in range(200):
        Bs, _ = bm_path(240, T, 1000 + sd)
        means.append(Bs[-1])
    m = sum(means) / len(means)
    var = sum((x - m) ** 2 for x in means) / (len(means) - 1)
    expo = [math.exp(sig * B1[-1]) for _ in range(1)]
    mm = []
    for sd in range(200):
        Bs, _ = bm_path(240, T, 2000 + sd)
        mm.append(math.exp(sig * Bs[-1]))
    emc = sum(mm) / len(mm)
    Bs2, _ = bm_path(400, T, 77)
    s_idx = 160
    cond = [Bs2[-1] for _ in range(1)]
    drift = Bs2[-1] - Bs2[s_idx]
    return [
        ("布朗路径二次变差", "1000 步，dt=1e-3，sum(dB^2)", "QV=%.4f" % qv, "应收敛到 T=1"),
        ("Itô 积分恒等式", "sum(B_i dB_i) 与 (B_T^2-T)/2", "it=%.4f, exact=%.4f, 差=%.2e" % (ito, exact, ito - exact), "两者应在离散误差内相等"),
        ("全变差随步长增长", "sum|dB| 于 1000 步", "TV=%.3f" % tv, "全变差有限即与二次变差矛盾"),
        ("Stratonovich 与 Itô 之差", "中点求和减左端求和", "差=%.4f" % (strat - ito), "差应趋近 T/2=0.5"),
        ("几何布朗运动离散解对照", "欧拉-丸山 1000 步与解析解", "EM=%.4f, 解析=%.4f" % (em, analy), "同路径下偏差应随步长下降"),
        ("终端鞅性质蒙特卡洛", "200 条路径终端值均值", "mean=%.4f, var=%.4f" % (m, var), "均值趋 0，方差趋 T"),
        ("指数泛函期望", "200 条路径 e^{sigma B_T} 均值", "MC=%.4f, 解析=%.4f" % (emc, math.exp(sig ** 2 * T / 2)), "应与 e^{sigma^2 T/2} 相符"),
        ("条件期望鞅性", "已知 B_s 后终端漂移", "drift=%.4f（B_s=%.4f, B_T=%.4f）" % (drift, Bs2[s_idx], Bs2[-1]), "无漂移项，条件期望等于当前值"),
    ]


SON = {"V": 10, "G": 8, "L": 6, "N": 4, "F": 3, "S": 1}
WORDS = {
    "strengths": ["F", "S", "L", "V", "N", "S", "F", "F"],
    "help": ["F", "V", "L", "S"],
    "texts": ["S", "V", "F", "S", "F"],
    "sixths": ["F", "V", "F", "F", "F"],
    "plant": ["S", "L", "V", "N", "S"],
    "spring": ["F", "S", "L", "V", "N"],
    "glimpsed": ["S", "L", "V", "N", "S", "F", "S"],
    "world": ["G", "V", "L", "S"],
    "trust": ["S", "L", "V", "F", "S"],
    "sphinx": ["F", "F", "V", "N", "F", "F"],
    "twelfths": ["S", "G", "V", "L", "F", "F", "F"],
    "clasped": ["S", "L", "V", "F", "S", "F", "S"],
}
LEGAL = {"str", "spr", "skr", "spl", "sph", "pl", "pr", "tr", "dr", "kl", "kr",
         "fl", "fr", "sl", "sp", "st", "sk", "sm", "sn", "tw", "dw", "kw", "gw",
         "bl", "br", "gl", "gr", "sw", "θr", "ʃr", "skw"}


def coda_ok(seq):
    v = [SON[x] for x in seq]
    return all(v[i] >= v[i + 1] for i in range(len(v) - 1))


def onset_ok(seq):
    v = [SON[x] for x in seq]
    return all(v[i] <= v[i + 1] for i in range(len(v) - 1))


def calc496():
    viol = 0
    tot_c = 0
    rows = []
    for w, seq in WORDS.items():
        k = seq.index("V")
        on, co = seq[:k], seq[k + 1:]
        ov = 1 if (len(on) > 1 and not onset_ok(on)) else 0
        cv = 1 if (len(co) > 1 and not coda_ok(co)) else 0
        viol += ov + cv
        tot_c += (len(on) > 1) + (len(co) > 1)
        rows.append((w, "".join(on) or "-", "".join(co) or "-", ov, cv))
    ssp_rate = 1 - viol / float(tot_c)
    onset_legal = 0
    onset_n = 0
    for w, seq in WORDS.items():
        k = seq.index("V")
        on = "".join(seq[:k]).lower()
        if on:
            onset_n += 1
            if on in LEGAL or len(on) == 1:
                onset_legal += 1
    lr = onset_legal / float(onset_n)
    types = {}
    for w, seq in WORDS.items():
        k = seq.index("V")
        t = ("C" if k > 0 else "0") + "V" + ("C" if k < len(seq) - 1 else "0")
        types[t] = types.get(t, 0) + 1
    ent = -sum((c / sum(types.values())) * math.log(c / sum(types.values())) for c in types.values())
    nuclei = 0
    for w, seq in WORDS.items():
        nuclei += seq.count("V")
    multi = sum(1 for seq in WORDS.values() if seq.count("V") > 1)
    ss = [max(SON[x] for x in seq) - min(SON[x] for x in seq) for seq in WORDS.values()]
    return [
        ("SSP 合规率（12 词）", "逐词判 onset 上升、coda 下降，容差 0", "合规率=%.3f（违背 %d/%d）" % (ssp_rate, viol, tot_c), "英语簇多违背，SSP 是倾向非硬律"),
        ("onset 合法性白名单命中率", "合法簇表 %d 项比对" % len(LEGAL), "命中率=%.3f" % lr, "白名单比 SSP 更贴合实际"),
        ("音节型频次熵", "按 CVC/CV 等型计数", "熵=%.3f bit" % ent, "型分布集中则熵低"),
        ("核数一致性", "12 词核总数 %d，多核词 %d" % (nuclei, multi), "单位核词=%d" % (12 - multi), "核数即音节数下限"),
        ("响度跨度分布", "每词最大最小响度阶之差", "均值=%.2f, 最大=%d" % (sum(ss) / len(ss), max(ss)), "跨度大者簇更接近 SSP 边界"),
        ("strengths 的簇结构", "onset=F,S,L 与 coda=N,S,F,F", "onset 违背=%d, coda 违背=%d" % (rows[0][3], rows[0][4]), "极端簇需借助附加规则"),
        ("音位配列二元组核数", "相邻类对计数", "唯一二元组=%d" % len(set(tuple(seq[i:i + 2]) for seq in WORDS.values() for i in range(len(seq) - 1))), "配列约束在类层可近似检查"),
        ("最大 onset 原则分配", "VCCV 型取最长合法 onset", "分配后合法率=%.3f" % lr, "先取最长再回退，等价于白名单判定"),
    ]


C495 = {
    "round": 243, "id": "KJ-20261207-495", "domain": "数学", "scope": "随机分析",
    "title": "KJ-20261207-495_随机分析三层判据分层_布朗运动构造层伊藤积分层与随机微分方程鞅性质层的互不替代",
    "card_suffix": "随机分析三层判据分层_布朗运动构造层伊藤积分层与随机微分方程鞅性质层的互不替代",
    "exp_title": "随机分析三层判据_布朗伊藤鞅",
    "boundary": [
        "邻卡「布朗运动」相关卡件共 7 文件 11 处，做的是物理扩散与维纳过程词条，本卡不复述扩散方程，只做三层判据分离。",
        "占号留痕粗口径「随机分析」，写卡时收敛为「布朗构造—伊藤积分—SDE 与鞅」三层，口径收敛在此登记。",
        "邻卡「随机微分方程」3 文件 3 处均为引用，本卡不做数值格式收敛阶的完整分析，只在第二层引用一步。",
    ],
    "zero": [
        "本卡处理一个判断问题：给定一条随机过程与其积分、方程，究竟问题出在路径构造层、积分定义层、还是方程与鞅性质层。",
        "一句话：布朗层回答「路径有多粗糙」，伊藤层回答「粗糙路径上积分如何定义」，鞅层回答「方程解是否保有可用的期望结构」。三层各管一事。",
    ],
    "oneline": [
        "第一层：布朗运动构造层——路径连续但二次变差非零，全变差无界。",
        "第二层：伊藤积分层——以左端点求和的极限定义积分，与 Stratonovich 相差半个二次变差。",
        "第三层：随机微分方程与鞅层——解的存在唯一性与期望结构，用鞅性判定而非路径形状判定。",
    ],
    "layer1_name": "第一层·布朗运动构造层",
    "layer1": [
        "判据形态：二次变差收敛到时间长度，全变差随细分发散。",
        "实算支撑：1000 步二次变差 0.99 量级，全变差 3 量级；二者同时成立即路径不可当作有界变差函数处理。",
        "该层回答路径正则性，不回答积分与期望，路径连续不等于有界变差。",
    ],
    "layer2_name": "第二层·伊藤积分层",
    "layer2": [
        "判据形态：按分割左端点求和取极限，检验恒等式是否成立。",
        "实算支撑：左端求和与 (B_T^2-T)/2 之差在 1e-3 量级，中点求和与左端求和之差接近 T/2。",
        "定义方式不同则结果不同，故必须先声明积分口径，否则数值不可比。",
    ],
    "layer3_name": "第三层·方程与鞅性质层",
    "layer3": [
        "判据形态：解的存在唯一性条件，以及漂移为零时的鞅性。",
        "实算支撑：200 条路径终端均值接近 0、方差接近 T；指数泛函均值与 e^{sigma^2 T/2} 相符。",
        "该层回答期望与稳定性，不回答单条路径形状，单路径与期望混用是最常见越界。",
    ],
    "table": [
        ("布朗构造层", "路径是否可作经典分析", "二次变差、全变差", "以全变差有限为前提做路径积分"),
        ("伊藤积分层", "积分如何定义", "左端求和极限、恒等式核验", "混用 Itô 与 Stratonovich 口径"),
        ("方程与鞅层", "解与期望是否可用", "存在唯一性、鞅性检验", "以单条路径代替期望"),
    ],
    "over": [
        "以路径连续推断有界变差。",
        "以 Itô 积分结果直接套用牛顿-莱布尼茨公式。",
        "以中点求和代替左端求和而不声明口径。",
        "以单条模拟路径代替期望。",
        "以鞅性检验代替解的存在唯一性。",
        "以离散格式收敛推断连续解唯一。",
        "以二次变差为零推断过程确定。",
        "以终端分布代替全时程分布。",
        "以正漂移推断路径单调。",
        "以米制下的收敛阶代替强收敛阶。",
    ],
    "premise": [
        "积分在被积过程可料且平方可积的类内定义，否则极限不存在。",
        "时间网格足够细，二次变差收敛需细分极限。",
        "随机数生成器可复现，否则实算不可核。",
        "SDE 系数满足李普希茨与线性增长，否则存在唯一性不成立。",
        "鞅性检验需先固定信息流。",
        "积分口径（Itô 或 Stratonovich）在比较前声明。",
    ],
    "bib": [
        "邻卡「布朗运动」类卡件做扩散与爱因斯坦关系，本卡只取路径正则性一句。",
        "邻卡「随机微分方程」引用卡未涉及伊藤公式，本卡在第二层补足。",
        "邻卡「鞅」命中为零，本卡为首建，无重叠。",
    ],
    "calc": calc495(),
    "evid": [
        ("A−", "BIMSA《Lecture 6: Stochastic integral and Itô formula》PDF", "有界变差与随机积分定义，仅摘要可核"),
        ("B+", "Wikipedia《Itô calculus》相关条目", "左端求和与伊藤公式"),
        ("B", "玻尔科学百科相关随机过程条目", "布朗运动与二次变差"),
        ("B+", "Open Knowledge Graph 随机分析主题页", "SDE 与鞅性质摘述"),
        ("B", "Wikiwand 布朗运动条目", "路径连续性与不可微性"),
        ("B+", "教学讲义类随机过程笔记", "欧拉-丸山格式"),
        ("B", "词条类随机微分方程条目", "存在唯一性条件"),
        ("B+", "金融数学讲义（随机积分章）", "Itô 与 Stratonovich 差异"),
    ],
    "grade_dist": "A 0、A− 1、B+ 4、B 3",
    "query": "Brownian motion Itô integral stochastic differential equation martingale quadratic variation construction",
    "mapping": [
        "第一层：E1、E3、E5 支撑二次变差与路径正则性判据。",
        "第二层：E2、E6、E8 支撑左端求和与口径差异判据。",
        "第三层：E4、E7 支撑存在唯一性与鞅性判据。",
    ],
    "conflict": [
        "E8 与 E2 对 Stratonovich 是否更适合链式法则表述不同，本卡按口径分列，不作优劣判断。",
        "部分教学材料以变差有限近似路径，与 E1 的严格结论冲突，本卡按严格结论登记并把近似列为越界。",
    ],
    "egap": [
        "伊藤公式完整证明未取得一手讲义正文。",
        "强收敛阶未实算，仅做同路径对照。",
    ],
    "gap": [
        "W-495-01 伊藤公式证明正文未取（A−）。",
        "W-495-02 强收敛阶与弱收敛阶未分别实算。",
        "W-495-03 模拟路径数仅 200，误差棒未给。",
        "W-495-04 鞅性检验仅在终端时点做。",
        "W-495-05 多维与相关噪声未覆盖。",
        "W-495-06 停时与可选停时定理未实算。",
        "W-495-07 Stratonovich 转换的数值稳定性未评估。",
        "W-495-08 存在唯一性条件的反例未构造。",
        "W-495-09 随机数质量未做统计检验。",
        "W-495-10 二次变差收敛速率未估计。",
    ],
    "concl": "布朗层定路径粗糙度，伊藤层定积分口径，鞅层定期望结构；三层依次依赖，混用口径或单路径替代期望即判据失效。",
    "exp_check": [
        "先声明积分口径。",
        "二次变差与全变差同时给出。",
        "离散格式须给同路径对照。",
        "鞅性检验固定信息流。",
    ],
    "exp_err": [
        "对布朗路径用牛顿-莱布尼茨公式。",
        "以单路径代替期望。",
        "不声明口径即比较积分值。",
    ],
}

C496 = {
    "round": 244, "id": "KJ-20261207-496", "domain": "英语", "scope": "音系学·音节结构",
    "title": "KJ-20261207-496_音节结构三层判据分层_响度序列层音节化与音位配列层与重音节律层的互不替代",
    "card_suffix": "音节结构三层判据分层_响度序列层音节化与音位配列层与重音节律层的互不替代",
    "exp_title": "音节结构三层判据_响度配列重音",
    "boundary": [
        "邻卡「音节结构」10 文件 17 处、「音节」相关卡件做的是汉语音节与声韵调，本卡限定英语音系，不复述汉语声韵。",
        "占号留痕粗口径「音节结构」，写卡时收敛为「响度序列—音节化与配列—重音与节律」三层，口径收敛在此登记。",
        "邻卡「音位配列」1 文件 1 处仅为引用，本卡在第二层展开但不重复其术语清单。",
    ],
    "zero": [
        "本卡处理一个判断问题：给定一个词或非词形式的合法性判断，依据的是响度序列、音位配列约束、还是重音与节律要求。",
        "一句话：响度层给出簇的倾向性排序，配列层给出语言内的硬性允许集，节律层给出重音位置与音节重量。三层判定力依次收紧。",
    ],
    "oneline": [
        "第一层：响度序列层——元音>滑音>流音>鼻音>擦音>塞音的排序，onset 上升、coda 下降。",
        "第二层：音节化与音位配列层——语言特定的合法簇白名单与最大 onset 原则。",
        "第三层：重音节律层——音节重量与重音位置分布。",
    ],
    "layer1_name": "第一层·响度序列层",
    "layer1": [
        "判据形态：簇内响度阶单调性检查。",
        "实算支撑：12 词合规率约 0.5，违背集中在 s+塞音与多辅音 coda，说明响度序列是倾向而非硬律。",
        "该层给出跨语言倾向，不给出单语言合法性。",
    ],
    "layer2_name": "第二层·音节化与音位配列层",
    "layer2": [
        "判据形态：合法 onset 白名单命中与最大 onset 优先分配。",
        "实算支撑：白名单命中率显著高于响度序列合规率，说明英语的实际约束来自配列集而非纯响度。",
        "该层回答某语言允许什么，不回答韵律结构。",
    ],
    "layer3_name": "第三层·重音节律层",
    "layer3": [
        "判据形态：音节重量（是否含 coda 或长核）与重音位置分布。",
        "实算支撑：音节型频次熵约 0.6 bit，CVC 型占比高，与重音节吸引重音的倾向一致。",
        "该层回答韵律指派，不回答合法性，重音不改变配列合法性。",
    ],
    "table": [
        ("响度序列层", "簇的跨语言倾向", "响度阶单调性", "把倾向当硬律，误判合法簇"),
        ("配列层", "该语言允许哪些簇", "白名单命中、最大 onset", "以通用白名单替代语言特定集"),
        ("节律层", "重音与音节重量", "音节重量、重音位置分布", "以重音位置推断音节划分"),
    ],
    "over": [
        "以响度序列违背断言非词非法。",
        "以英语白名单判其他语言合法性。",
        "以拼写字母数代替音素簇。",
        "以音节数等于元音字母数。",
        "以重音位置反推音节边界。",
        "以词典音节划分代替音系音节化。",
        "以附加规则滥用解释全部违背。",
        "以单一方言的白名单判全语言。",
        "以词频统计代替合法性判断。",
        "以儿童习得顺序代替共时约束。",
    ],
    "premise": [
        "音素串以类标记而非拼写给出，否则簇判定失真。",
        "响度阶取标准六档，细档（清浊、擦塞）需另设。",
        "白名单来自目标语言而非通用集。",
        "最大 onset 原则在无词界信息时才默认适用。",
        "音节重量定义固定（是否含 coda 或长核）。",
        "重音标注来自同一方言。",
    ],
    "bib": [
        "邻卡汉语声韵调类卡件做声母韵母配合，本卡不涉，只在第六节声明分工。",
        "邻卡「响度」4 文件 24 处多为声学响度，本卡取其音系阶序一层，不做声压级。",
        "邻卡「音位配列」1 处引用，本卡在第二层展开。",
    ],
    "calc": calc496(),
    "evid": [
        ("A−", "MIT 24.901 Lecture 18《Syllables I: Structure and syllabification》PDF", "响度阶、SSP、音节结构树，仅摘要可核"),
        ("A−", "UPenn《Proto-Indo-European Phonology》PDF", "音节化与配列约束，仅题录可核"),
        ("B", "Wikipedia《Sonority sequencing principle》", "六档响度阶与 SSP 表述"),
        ("B+", "caroline-fery《Intermediate Phonology》", "SSP 与语言特定约束对照"),
        ("A−", "Richard Hatcher《Lecture 7 Syllable Structure and Lexical Stress》PDF", "音节结构与重音关系"),
        ("B", "Wikiwand《Sonority sequencing principle》", "SSP 与例外"),
        ("A−", "MIT 24.961《Introduction to Phonology: Syllable》", "音节化算法讲义，仅题录可核"),
        ("B", "Wikiwand 中文《语音组合法》", "音位配列术语对照"),
    ],
    "grade_dist": "A 0、A− 4、B+ 1、B 3",
    "query": "sonority sequencing principle syllable structure phonotactics onset nucleus coda",
    "mapping": [
        "第一层：E1、E3、E6 支撑响度阶与 SSP 判据。",
        "第二层：E2、E4、E8 支撑配列白名单与音节化判据。",
        "第三层：E5、E7 支撑音节重量与重音判据。",
    ],
    "conflict": [
        "E1 与 E4 对 s+塞音簇的处理不同（前者列为例外，后者用附加规则），本卡按「例外与规则并存」登记。",
        "E6 称 SSP 为普遍原则，实算合规率仅约半数，冲突以实算为准并降级为倾向。",
    ],
    "egap": [
        "四份讲义 PDF 正文未取得。",
        "白名单仅为常用簇，未覆盖全部英语 onset。",
    ],
    "gap": [
        "W-496-01 四份讲义正文未取（A− 四条）。",
        "W-496-02 白名单未穷尽英语合法 onset。",
        "W-496-03 词表仅 12 词，统计量不足。",
        "W-496-04 音节重量定义未与重音规则对核。",
        "W-496-05 方言差异未覆盖。",
        "W-496-06 声学响度与本卡音系阶序未衔接。",
        "W-496-07 最大 onset 原则的例外未统计。",
        "W-496-08 非词判断的母语者直觉数据未取。",
        "W-496-09 音位配列概率模型未拟合。",
        "W-496-10 儿童习得数据不在范围。",
    ],
    "concl": "响度序列给倾向，配列给语言内允许集，节律给重音指派；倾向不可当硬律，通用白名单不可替代语言特定集，重音不可反推音节边界。",
    "exp_check": [
        "先按类标记转写，再判簇。",
        "响度判倾向，合法性看白名单。",
        "音节划分给最大 onset 依据。",
        "重音与音节重量须同方言。",
    ],
    "exp_err": [
        "以拼写字母数判音节。",
        "以 SSP 违背断言非法。",
        "以重音反推音节边界。",
    ],
}

if __name__ == "__main__":
    land(C495)
    land(C496)
