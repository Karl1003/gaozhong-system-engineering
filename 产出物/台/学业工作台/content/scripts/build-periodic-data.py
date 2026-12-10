# -*- coding: utf-8 -*-
"""Generate content/knowledge/periodic-table.json.

Basics: PubChem PUG REST periodic table snapshot (downloaded 2026-12-07).
Curation: high-school chemistry notes, common valences, compounds and balanced
equations. Elements without curated reaction cards are intentionally left
basic instead of inventing chemistry.

Usage:
  python build-periodic-data.py <pubchem.json> <out.json>
"""
import json
import sys
from pathlib import Path

NAMES = {
    1: "氢", 2: "氦", 3: "锂", 4: "铍", 5: "硼", 6: "碳", 7: "氮", 8: "氧", 9: "氟", 10: "氖",
    11: "钠", 12: "镁", 13: "铝", 14: "硅", 15: "磷", 16: "硫", 17: "氯", 18: "氩", 19: "钾", 20: "钙",
    21: "钪", 22: "钛", 23: "钒", 24: "铬", 25: "锰", 26: "铁", 27: "钴", 28: "镍", 29: "铜", 30: "锌",
    31: "镓", 32: "锗", 33: "砷", 34: "硒", 35: "溴", 36: "氪", 37: "铷", 38: "锶", 39: "钇", 40: "锆",
    41: "铌", 42: "钼", 43: "锝", 44: "钌", 45: "铑", 46: "钯", 47: "银", 48: "镉", 49: "铟", 50: "锡",
    51: "锑", 52: "碲", 53: "碘", 54: "氙", 55: "铯", 56: "钡", 57: "镧", 58: "铈", 59: "镨", 60: "钕",
    61: "钷", 62: "钐", 63: "铕", 64: "钆", 65: "铽", 66: "镝", 67: "钬", 68: "铒", 69: "铥", 70: "镱",
    71: "镥", 72: "铪", 73: "钽", 74: "钨", 75: "铼", 76: "锇", 77: "铱", 78: "铂", 79: "金", 80: "汞",
    81: "铊", 82: "铅", 83: "铋", 84: "钋", 85: "砹", 86: "氡", 87: "钫", 88: "镭", 89: "锕", 90: "钍",
    91: "镤", 92: "铀", 93: "镎", 94: "钚", 95: "镅", 96: "锔", 97: "锫", 98: "锎", 99: "锿", 100: "镄",
    101: "钔", 102: "锘", 103: "铹", 104: "𬬻", 105: "𬭊", 106: "𬭳", 107: "𬭛", 108: "𬭶", 109: "鿏",
    110: "𫟼", 111: "𬬭", 112: "鿔", 113: "鿭", 114: "𫓧", 115: "镆", 116: "𫟷", 117: "鿬", 118: "鿫",
}

POS = {}
# period 1-3
POS.update({1: (1, 1), 2: (18, 1)})
for z, x in zip(range(3, 11), [1, 2, 13, 14, 15, 16, 17, 18]):
    POS[z] = (x, 2)
for z, x in zip(range(11, 19), [1, 2, 13, 14, 15, 16, 17, 18]):
    POS[z] = (x, 3)
# period 4-5
for z in range(19, 37):
    POS[z] = (1 if z in (19, 37) else 2 if z in (20, 38) else z - 18, 4 if z <= 36 else 5)
for z in range(37, 55):
    POS[z] = (1 if z == 37 else 2 if z == 38 else 13 if z == 49 else z - 36 if z <= 48 else z - 36, 5)
# period 6-7 main table + f-block rows
POS.update({55: (1, 6), 56: (2, 6), 57: (3, 6), 72: (4, 6), 73: (5, 6), 74: (6, 6), 75: (7, 6),
            76: (8, 6), 77: (9, 6), 78: (10, 6), 79: (11, 6), 80: (12, 6), 81: (13, 6), 82: (14, 6),
            83: (15, 6), 84: (16, 6), 85: (17, 6), 86: (18, 6),
            87: (1, 7), 88: (2, 7), 89: (3, 7), 104: (4, 7), 105: (5, 7), 106: (6, 7), 107: (7, 7),
            108: (8, 7), 109: (9, 7), 110: (10, 7), 111: (11, 7), 112: (12, 7), 113: (13, 7),
            114: (14, 7), 115: (15, 7), 116: (16, 7), 117: (17, 7), 118: (18, 7)})
for z in range(58, 72):
    POS[z] = (z - 54, 9)
for z in range(90, 104):
    POS[z] = (z - 86, 10)

SHELLS = {
    1: [1], 2: [2], 3: [2, 1], 4: [2, 2], 5: [2, 3], 6: [2, 4], 7: [2, 5], 8: [2, 6], 9: [2, 7], 10: [2, 8],
    11: [2, 8, 1], 12: [2, 8, 2], 13: [2, 8, 3], 14: [2, 8, 4], 15: [2, 8, 5], 16: [2, 8, 6], 17: [2, 8, 7], 18: [2, 8, 8],
    19: [2, 8, 8, 1], 20: [2, 8, 8, 2], 21: [2, 8, 9, 2], 22: [2, 8, 10, 2], 23: [2, 8, 11, 2], 24: [2, 8, 13, 1],
    25: [2, 8, 13, 2], 26: [2, 8, 14, 2], 27: [2, 8, 15, 2], 28: [2, 8, 16, 2], 29: [2, 8, 18, 1], 30: [2, 8, 18, 2],
    31: [2, 8, 18, 3], 32: [2, 8, 18, 4], 33: [2, 8, 18, 5], 34: [2, 8, 18, 6], 35: [2, 8, 18, 7], 36: [2, 8, 18, 8],
    37: [2, 8, 18, 8, 1], 38: [2, 8, 18, 8, 2], 39: [2, 8, 18, 9, 2], 40: [2, 8, 18, 10, 2], 41: [2, 8, 18, 12, 1],
    42: [2, 8, 18, 13, 1], 43: [2, 8, 18, 13, 2], 44: [2, 8, 18, 15, 1], 45: [2, 8, 18, 16, 1], 46: [2, 8, 18, 18],
    47: [2, 8, 18, 18, 1], 48: [2, 8, 18, 18, 2], 49: [2, 8, 18, 18, 3], 50: [2, 8, 18, 18, 4], 51: [2, 8, 18, 18, 5],
    52: [2, 8, 18, 18, 6], 53: [2, 8, 18, 18, 7], 54: [2, 8, 18, 18, 8],
    55: [2, 8, 18, 18, 8, 1], 56: [2, 8, 18, 18, 8, 2], 57: [2, 8, 18, 18, 9, 2],
    58: [2, 8, 18, 19, 9, 2], 59: [2, 8, 18, 21, 8, 2], 60: [2, 8, 18, 22, 8, 2], 61: [2, 8, 18, 23, 8, 2],
    62: [2, 8, 18, 24, 8, 2], 63: [2, 8, 18, 25, 8, 2], 64: [2, 8, 18, 25, 9, 2], 65: [2, 8, 18, 27, 8, 2],
    66: [2, 8, 18, 28, 8, 2], 67: [2, 8, 18, 29, 8, 2], 68: [2, 8, 18, 30, 8, 2], 69: [2, 8, 18, 31, 8, 2],
    70: [2, 8, 18, 32, 8, 2], 71: [2, 8, 18, 32, 9, 2],
    72: [2, 8, 18, 32, 10, 2], 73: [2, 8, 18, 32, 11, 2], 74: [2, 8, 18, 32, 12, 2], 75: [2, 8, 18, 32, 13, 2],
    76: [2, 8, 18, 32, 14, 2], 77: [2, 8, 18, 32, 15, 2], 78: [2, 8, 18, 32, 17, 1], 79: [2, 8, 18, 32, 18, 1],
    80: [2, 8, 18, 32, 18, 2], 81: [2, 8, 18, 32, 18, 3], 82: [2, 8, 18, 32, 18, 4], 83: [2, 8, 18, 32, 18, 5],
    84: [2, 8, 18, 32, 18, 6], 85: [2, 8, 18, 32, 18, 7], 86: [2, 8, 18, 32, 18, 8],
    87: [2, 8, 18, 32, 18, 8, 1], 88: [2, 8, 18, 32, 18, 8, 2], 89: [2, 8, 18, 32, 18, 9, 2],
    90: [2, 8, 18, 32, 18, 10, 2], 91: [2, 8, 18, 32, 20, 9, 2], 92: [2, 8, 18, 32, 21, 9, 2],
    93: [2, 8, 18, 32, 22, 9, 2], 94: [2, 8, 18, 32, 24, 8, 2], 95: [2, 8, 18, 32, 25, 8, 2],
    96: [2, 8, 18, 32, 25, 9, 2], 97: [2, 8, 18, 32, 27, 8, 2], 98: [2, 8, 18, 32, 28, 8, 2],
    99: [2, 8, 18, 32, 29, 8, 2], 100: [2, 8, 18, 32, 30, 8, 2], 101: [2, 8, 18, 32, 31, 8, 2],
    102: [2, 8, 18, 32, 32, 8, 2], 103: [2, 8, 18, 32, 32, 8, 3],
    104: [2, 8, 18, 32, 32, 10, 2], 105: [2, 8, 18, 32, 32, 11, 2], 106: [2, 8, 18, 32, 32, 12, 2],
    107: [2, 8, 18, 32, 32, 13, 2], 108: [2, 8, 18, 32, 32, 14, 2], 109: [2, 8, 18, 32, 32, 15, 2],
    110: [2, 8, 18, 32, 32, 16, 2], 111: [2, 8, 18, 32, 32, 17, 2], 112: [2, 8, 18, 32, 32, 18, 2],
    113: [2, 8, 18, 32, 32, 18, 3], 114: [2, 8, 18, 32, 32, 18, 4], 115: [2, 8, 18, 32, 32, 18, 5],
    116: [2, 8, 18, 32, 32, 18, 6], 117: [2, 8, 18, 32, 32, 18, 7], 118: [2, 8, 18, 32, 32, 18, 8],
}

CATEGORIES = [
    ("alkali", "碱金属", "#f59e0b"),
    ("alkaline", "碱土金属", "#f97316"),
    ("transition", "过渡金属", "#5b93ff"),
    ("post", "其他金属", "#2dd4bf"),
    ("metalloid", "类金属", "#a78bfa"),
    ("nonmetal", "非金属", "#22c55e"),
    ("halogen", "卤素", "#eab308"),
    ("noble", "稀有气体", "#ec4899"),
    ("lanthanide", "镧系", "#8b5cf6"),
    ("actinide", "锕系", "#ef4444"),
    ("unknown", "性质未知", "#94a3b8"),
]
CAT_LABEL = {k: v[0] for k, v in [(c[0], (c[1],)) for c in CATEGORIES]}
CAT_COLOR = {c[0]: c[2] for c in CATEGORIES}
BLOCK_MAP = {
    "alkali metal": "alkali", "alkaline earth metal": "alkaline", "transition metal": "transition",
    "post-transition metal": "post", "metal": "post", "metalloid": "metalloid", "nonmetal": "nonmetal",
    "halogen": "halogen", "noble gas": "noble", "lanthanide": "lanthanide", "actinide": "actinide",
    "unknown": "unknown",
}
STATE_MAP = {"Gas": "气态", "Liquid": "液态", "Solid": "固态", "Expected to be a Gas": "预测气态",
             "Expected to be a Solid": "预测固态", "Unknown": "未知"}

# Curated high-school cards. Keep equations canonical and balanced.
CURATED = {
    "H": dict(
        summary="宇宙中最丰富的元素，也是高中氧化还原、水的电解与酸碱反应的中心元素。",
        highSchool="重点掌握 H₂ 的还原性、H⁺ 的酸性、水的电解，以及 H₂O₂ 中 −1 价氧的特殊性。",
        valence=["+1", "-1"],
        compounds=[("H₂O", "水"), ("H₂O₂", "过氧化氢"), ("HCl", "盐酸"), ("NH₃", "氨"), ("CH₄", "甲烷")],
        equations=["2H₂ + O₂ →（点燃）2H₂O", "2H₂O →（通电）2H₂↑ + O₂↑", "H₂ + Cl₂ →（点燃）2HCl",
                   "N₂ + 3H₂ ⇌（高温高压、催化剂）2NH₃"],
        relations=["O₂", "Cl₂", "N₂", "C", "Na"]),
    "He": dict(summary="最轻的稀有气体，化学性质极稳定，常用于低温与保护气氛。", highSchool="高中只需掌握稀有气体稳定、难成键；不强行编写反应。", valence=[], compounds=[], equations=[], relations=["Ne", "Ar"]),
    "Li": dict(summary="最轻的碱金属，性质比钠更活泼，是锂离子电池的核心元素。", highSchool="按碱金属通性掌握：与水反应生成碱和氢气，与氧气生成氧化物。", valence=["+1"], compounds=[("Li₂O", "氧化锂"), ("LiOH", "氢氧化锂"), ("Li₂CO₃", "碳酸锂")], equations=["4Li + O₂ → 2Li₂O", "2Li + 2H₂O → 2LiOH + H₂↑"], relations=["Na", "K", "O₂", "H₂O"]),
    "Be": dict(summary="轻而硬的碱土金属，铍及其化合物有毒。", highSchool="了解碱土金属通性与 Be 的特殊毒性；不重点展开反应。", valence=["+2"], compounds=[("BeO", "氧化铍"), ("BeCl₂", "氯化铍")], equations=["2Be + O₂ → 2BeO"], relations=["Mg", "Ca", "O₂"]),
    "B": dict(summary="类金属，硼酸与硼砂是常见含硼化合物。", highSchool="了解 B₂O₃ 与水生成硼酸；高中不作反应重点。", valence=["+3"], compounds=[("B₂O₃", "三氧化二硼"), ("H₃BO₃", "硼酸")], equations=["4B + 3O₂ → 2B₂O₃", "B₂O₃ + 3H₂O → 2H₃BO₃"], relations=["Si", "Al", "O₂"]),
    "C": dict(summary="有机化学的骨架元素，同素异形体与 CO/CO₂ 的转化是高中重点。", highSchool="重点：C 的还原性、CO 的还原性、CO₂ 与碱反应、碳酸盐分解；注意 CO 有毒。", valence=["-4", "+2", "+4"], compounds=[("CO", "一氧化碳"), ("CO₂", "二氧化碳"), ("CH₄", "甲烷"), ("CaCO₃", "碳酸钙"), ("NaHCO₃", "碳酸氢钠")], equations=["C + O₂ →（点燃）CO₂", "2C + O₂ →（点燃）2CO", "CO₂ + C →（高温）2CO", "CaCO₃ →（高温）CaO + CO₂↑"], relations=["O₂", "CO₂", "CaO", "H₂"]),
    "N": dict(summary="空气的主要成分，氮的固定与硝酸工业是高中元素化学主线。", highSchool="重点：N₂ 的稳定性、NH₃ 的碱性、NO 与 NO₂ 的转化、浓硝酸的氧化性。", valence=["-3", "+1", "+2", "+3", "+4", "+5"], compounds=[("NH₃", "氨"), ("NO", "一氧化氮"), ("NO₂", "二氧化氮"), ("HNO₃", "硝酸"), ("NH₄Cl", "氯化铵")], equations=["N₂ + 3H₂ ⇌（高温高压、催化剂）2NH₃", "N₂ + O₂ →（放电）2NO", "2NO + O₂ → 2NO₂", "NH₃ + HCl → NH₄Cl"], relations=["H₂", "O₂", "HNO₃", "NH₃"]),
    "O": dict(summary="地壳中含量最高的元素，氧化还原与燃烧反应的中心。", highSchool="重点：O₂ 的氧化性、H₂O₂ 的分解、Fe 在氧气中燃烧生成 Fe₃O₄；注意 O 在过氧化物中为 −1 价。", valence=["-2", "-1"], compounds=[("H₂O", "水"), ("H₂O₂", "过氧化氢"), ("O₃", "臭氧"), ("Fe₃O₄", "四氧化三铁"), ("CO₂", "二氧化碳")], equations=["2H₂ + O₂ →（点燃）2H₂O", "3Fe + 2O₂ →（点燃）Fe₃O₄", "2H₂O₂ →（MnO₂）2H₂O + O₂↑", "C + O₂ →（点燃）CO₂"], relations=["H₂", "Fe", "C", "S", "Na"]),
    "F": dict(summary="电负性最强的元素，氟化氢与氟化物是高中卤素部分的特殊考点。", highSchool="重点：F₂ 的强氧化性、HF 的弱酸性、SiO₂ 与 HF 的反应；F 没有正化合价。", valence=["-1"], compounds=[("HF", "氟化氢"), ("NaF", "氟化钠"), ("CaF₂", "氟化钙")], equations=["H₂ + F₂ → 2HF", "2F₂ + 2H₂O → 4HF + O₂", "SiO₂ + 4HF → SiF₄↑ + 2H₂O"], relations=["Cl", "H₂", "SiO₂", "Na"]),
    "Ne": dict(summary="稀有气体，化学性质稳定，常用于霓虹灯。", highSchool="高中只需了解稀有气体稳定、难成键。", valence=[], compounds=[], equations=[], relations=["He", "Ar"]),
    "Na": dict(summary="最常用的碱金属，钠及其化合物是高中元素化学的绝对重点。", highSchool="重点：Na 与水/氧气反应、Na₂O₂ 的强氧化性、NaOH 的碱性、Na₂CO₃/NaHCO₃ 的转化与鉴别。", valence=["+1"], compounds=[("Na₂O", "氧化钠"), ("Na₂O₂", "过氧化钠"), ("NaOH", "氢氧化钠"), ("NaCl", "氯化钠"), ("Na₂CO₃", "碳酸钠"), ("NaHCO₃", "碳酸氢钠")], equations=["4Na + O₂ → 2Na₂O", "2Na + 2H₂O → 2NaOH + H₂↑", "2Na₂O₂ + 2H₂O → 4NaOH + O₂↑", "2NaHCO₃ →（加热）Na₂CO₃ + H₂O + CO₂↑"], relations=["O₂", "H₂O", "Cl₂", "CO₂", "Ca(OH)₂"]),
    "Mg": dict(summary="活泼的碱土金属，燃烧发耀眼白光，是合金与耐火材料的重要元素。", highSchool="重点：Mg 与氧气/酸反应、MgO 的碱性、Mg(OH)₂ 的难溶性。", valence=["+2"], compounds=[("MgO", "氧化镁"), ("MgCl₂", "氯化镁"), ("Mg(OH)₂", "氢氧化镁"), ("MgSO₄", "硫酸镁")], equations=["2Mg + O₂ →（点燃）2MgO", "Mg + 2HCl → MgCl₂ + H₂↑", "MgO + 2HCl → MgCl₂ + H₂O"], relations=["O₂", "HCl", "Al", "Ca"]),
    "Al": dict(summary="两性金属，铝热反应、氧化铝与氢氧化铝的两性是高中高频考点。", highSchool="重点：Al 与酸/碱反应、Al₂O₃ 与 Al(OH)₃ 的两性、铝热反应；注意常温下浓硝酸/浓硫酸钝化。", valence=["+3"], compounds=[("Al₂O₃", "氧化铝"), ("AlCl₃", "氯化铝"), ("Al(OH)₃", "氢氧化铝"), ("NaAlO₂", "偏铝酸钠")], equations=["4Al + 3O₂ →（点燃）2Al₂O₃", "2Al + 6HCl → 2AlCl₃ + 3H₂↑", "2Al + 2NaOH + 2H₂O → 2NaAlO₂ + 3H₂↑", "Al(OH)₃ + NaOH → NaAlO₂ + 2H₂O"], relations=["O₂", "HCl", "NaOH", "Fe₂O₃"]),
    "Si": dict(summary="地壳中含量第二的元素，二氧化硅、硅酸盐与半导体材料是高中重点。", highSchool="重点：SiO₂ 的酸性氧化物性质、与 HF 的特殊反应、硅酸钠与硅酸；注意 SiO₂ 不溶于水。", valence=["+4"], compounds=[("SiO₂", "二氧化硅"), ("Na₂SiO₃", "硅酸钠"), ("H₂SiO₃", "硅酸")], equations=["Si + O₂ →（高温）SiO₂", "SiO₂ + 2NaOH → Na₂SiO₃ + H₂O", "SiO₂ + 4HF → SiF₄↑ + 2H₂O", "Na₂SiO₃ + 2HCl → H₂SiO₃↓ + 2NaCl"], relations=["O₂", "NaOH", "HF", "C"]),
    "P": dict(summary="白磷与红磷是同素异形体，磷酸与磷肥是高中元素化学重点。", highSchool="重点：P 与氧气反应、P₂O₅ 与水生成磷酸、白磷的剧毒与自燃；注意 P 在磷酸中为 +5 价。", valence=["-3", "+3", "+5"], compounds=[("P₂O₅", "五氧化二磷"), ("H₃PO₄", "磷酸"), ("PCl₃", "三氯化磷")], equations=["4P + 5O₂ →（点燃）2P₂O₅", "P₂O₅ + 3H₂O → 2H₃PO₄", "PCl₃ + 3H₂O → H₃PO₃ + 3HCl"], relations=["O₂", "H₂O", "Ca(OH)₂"]),
    "S": dict(summary="硫及其化合物是氧化还原与工业制硫酸的主线。", highSchool="重点：S 的燃烧、SO₂ 的还原性与漂白性、SO₃ 与水、浓硫酸的强氧化性；注意浓硫酸与 Cu 的反应。", valence=["-2", "+4", "+6"], compounds=[("SO₂", "二氧化硫"), ("SO₃", "三氧化硫"), ("H₂SO₄", "硫酸"), ("H₂S", "硫化氢"), ("Na₂SO₄", "硫酸钠")], equations=["S + O₂ →（点燃）SO₂", "2SO₂ + O₂ ⇌（催化剂、加热）2SO₃", "SO₃ + H₂O → H₂SO₄", "Cu + 2H₂SO₄（浓） →（加热）CuSO₄ + SO₂↑ + 2H₂O"], relations=["O₂", "H₂O", "Cu", "Fe", "BaCl₂"]),
    "Cl": dict(summary="卤素代表元素，氯气、次氯酸与氯离子的检验是高中必考内容。", highSchool="重点：Cl₂ 的强氧化性、Cl₂ 与水和碱的反应、HClO 的漂白性、Cl⁻ 的检验；注意 Cl₂ 有毒。", valence=["-1", "+1", "+3", "+5", "+7"], compounds=[("HCl", "氯化氢"), ("NaCl", "氯化钠"), ("NaClO", "次氯酸钠"), ("HClO", "次氯酸")], equations=["H₂ + Cl₂ →（点燃）2HCl", "Cl₂ + H₂O ⇌ HCl + HClO", "Cl₂ + 2NaOH → NaCl + NaClO + H₂O", "MnO₂ + 4HCl（浓） →（加热）MnCl₂ + Cl₂↑ + 2H₂O"], relations=["H₂", "NaOH", "NaBr", "KI", "Fe"]),
    "Ar": dict(summary="空气中含量最高的稀有气体，化学性质稳定，常用作保护气。", highSchool="高中只需了解稀有气体稳定、难成键。", valence=[], compounds=[], equations=[], relations=["He", "Ne"]),
    "K": dict(summary="比钠更活泼的碱金属，钾肥与 KClO₃ 分解是高中常见考点。", highSchool="重点：K 与水反应更剧烈、KOH 的强碱性、KClO₃ 受热分解制氧气。", valence=["+1"], compounds=[("K₂O", "氧化钾"), ("KOH", "氢氧化钾"), ("KCl", "氯化钾"), ("KNO₃", "硝酸钾"), ("K₂CO₃", "碳酸钾")], equations=["4K + O₂ → 2K₂O", "2K + 2H₂O → 2KOH + H₂↑", "2KClO₃ →（MnO₂、加热）2KCl + 3O₂↑"], relations=["Na", "H₂O", "O₂", "Cl₂"]),
    "Ca": dict(summary="碱土金属代表，碳酸钙、氢氧化钙与钙离子检验是高中重点。", highSchool="重点：Ca 与水反应、CaO 与水、Ca(OH)₂ 与 CO₂、CaCO₃ 高温分解；注意澄清石灰水检验 CO₂。", valence=["+2"], compounds=[("CaO", "氧化钙"), ("Ca(OH)₂", "氢氧化钙"), ("CaCO₃", "碳酸钙"), ("CaCl₂", "氯化钙"), ("CaSO₄", "硫酸钙")], equations=["2Ca + O₂ → 2CaO", "Ca + 2H₂O → Ca(OH)₂ + H₂↑", "Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O", "CaCO₃ →（高温）CaO + CO₂↑"], relations=["O₂", "H₂O", "CO₂", "Na₂CO₃"]),
    "Ti": dict(summary="轻质高强金属，TiO₂ 是重要白色颜料，钛合金用于航空航天。", highSchool="了解 Ti 的耐腐蚀性与 TiO₂ 的用途；高中反应不是重点。", valence=["+4"], compounds=[("TiO₂", "二氧化钛"), ("TiCl₄", "四氯化钛")], equations=["Ti + O₂ →（高温）TiO₂"], relations=["O₂", "Al", "Fe"]),
    "Cr": dict(summary="过渡金属，铬酸根/重铬酸根的颜色与氧化性是高中氧化还原重点。", highSchool="重点：Cr₂O₇²⁻ 的强氧化性、Cr³⁺ 与 CrO₄²⁻/Cr₂O₇²⁻ 的转化、铝热法冶炼铬。", valence=["+2", "+3", "+6"], compounds=[("Cr₂O₃", "三氧化二铬"), ("K₂Cr₂O₇", "重铬酸钾"), ("K₂CrO₄", "铬酸钾"), ("CrCl₃", "氯化铬")], equations=["4Cr + 3O₂ →（高温）2Cr₂O₃", "Cr₂O₃ + 2Al →（高温）2Cr + Al₂O₃", "K₂Cr₂O₇ + 14HCl（浓） → 2KCl + 2CrCl₃ + 3Cl₂↑ + 7H₂O"], relations=["O₂", "Al", "HCl", "Fe"]),
    "Mn": dict(summary="锰的化合物颜色丰富，MnO₂ 与 KMnO₄ 是高中氧化还原的高频试剂。", highSchool="重点：MnO₂ 催化 H₂O₂ 分解、实验室制氯气、KMnO₄ 的强氧化性与受热分解。", valence=["+2", "+4", "+6", "+7"], compounds=[("MnO₂", "二氧化锰"), ("KMnO₄", "高锰酸钾"), ("MnCl₂", "氯化锰"), ("K₂MnO₄", "锰酸钾")], equations=["Mn + 2HCl → MnCl₂ + H₂↑", "MnO₂ + 4HCl（浓） →（加热）MnCl₂ + Cl₂↑ + 2H₂O", "2KMnO₄ →（加热）K₂MnO₄ + MnO₂ + O₂↑"], relations=["O₂", "HCl", "H₂O₂", "Cl₂"]),
    "Fe": dict(summary="用量最大的金属，铁的变价、Fe²⁺/Fe³⁺ 转化与铁的腐蚀是高中核心。", highSchool="重点：Fe 与氧气/酸/盐反应、Fe²⁺ 的还原性、Fe³⁺ 的氧化性、Fe(OH)₂ 被氧化为 Fe(OH)₃；注意铁在氧气中燃烧生成 Fe₃O₄。", valence=["+2", "+3"], compounds=[("FeO", "氧化亚铁"), ("Fe₂O₃", "氧化铁"), ("Fe₃O₄", "四氧化三铁"), ("FeCl₂", "氯化亚铁"), ("FeCl₃", "氯化铁"), ("FeSO₄", "硫酸亚铁"), ("Fe(OH)₃", "氢氧化铁")], equations=["3Fe + 2O₂ →（点燃）Fe₃O₄", "Fe + 2HCl → FeCl₂ + H₂↑", "2FeCl₃ + Fe → 3FeCl₂", "Fe + CuSO₄ → FeSO₄ + Cu", "4Fe(OH)₂ + O₂ + 2H₂O → 4Fe(OH)₃"], relations=["O₂", "HCl", "CuSO₄", "Cl₂", "H₂O"]),
    "Co": dict(summary="过渡金属，钴盐常呈粉红/蓝色，用于电池与颜料。", highSchool="了解 Co 的 +2/+3 价与常见盐；高中反应不是重点。", valence=["+2", "+3"], compounds=[("CoO", "氧化钴"), ("CoCl₂", "氯化钴")], equations=["Co + 2HCl → CoCl₂ + H₂↑", "2Co + O₂ → 2CoO"], relations=["Fe", "Ni", "O₂"]),
    "Ni": dict(summary="耐腐蚀过渡金属，镍合金与镍盐是常见材料。", highSchool="了解 Ni 的 +2 价、与酸反应和置换反应；高中反应不是重点。", valence=["+2"], compounds=[("NiO", "氧化镍"), ("NiCl₂", "氯化镍"), ("NiSO₄", "硫酸镍")], equations=["Ni + 2HCl → NiCl₂ + H₂↑", "Ni + CuSO₄ → NiSO₄ + Cu"], relations=["Fe", "Cu", "O₂"]),
    "Cu": dict(summary="紫红色金属，铜及其化合物的颜色、浓硫酸/硝酸反应是高中重点。", highSchool="重点：Cu 与 O₂、浓硫酸、浓/稀硝酸的反应；Cu²⁺ 与 OH⁻ 生成蓝色沉淀；注意 Cu 不与非氧化性酸放氢。", valence=["+1", "+2"], compounds=[("CuO", "氧化铜"), ("Cu₂O", "氧化亚铜"), ("CuSO₄", "硫酸铜"), ("Cu(OH)₂", "氢氧化铜"), ("CuCl₂", "氯化铜")], equations=["2Cu + O₂ →（加热）2CuO", "Cu + 2H₂SO₄（浓） →（加热）CuSO₄ + SO₂↑ + 2H₂O", "3Cu + 8HNO₃（稀） → 3Cu(NO₃)₂ + 2NO↑ + 4H₂O", "CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄"], relations=["O₂", "H₂SO₄", "HNO₃", "Fe", "Zn"]),
    "Zn": dict(summary="常见活泼金属，锌锰电池、镀锌与 Zn²⁺ 反应是高中基础。", highSchool="重点：Zn 与酸/盐的置换、ZnO 与 Zn(OH)₂ 的两性；注意 Zn 与酸反应放氢气。", valence=["+2"], compounds=[("ZnO", "氧化锌"), ("ZnCl₂", "氯化锌"), ("ZnSO₄", "硫酸锌"), ("Zn(OH)₂", "氢氧化锌")], equations=["Zn + 2HCl → ZnCl₂ + H₂↑", "Zn + CuSO₄ → ZnSO₄ + Cu", "ZnO + 2HCl → ZnCl₂ + H₂O"], relations=["HCl", "CuSO₄", "Fe", "Cu"]),
    "Br": dict(summary="卤素成员，溴水、溴离子检验与卤素置换是高中重点。", highSchool="重点：Br₂ 的氧化性、Cl₂ 置换 Br₂、Br⁻ 与 AgNO₃ 生成淡黄色沉淀；注意 Br₂ 易挥发且有毒。", valence=["-1", "+1", "+3", "+5", "+7"], compounds=[("HBr", "溴化氢"), ("NaBr", "溴化钠"), ("Br₂", "溴")], equations=["H₂ + Br₂ →（加热）2HBr", "Cl₂ + 2NaBr → 2NaCl + Br₂", "Br₂ + 2NaOH → NaBr + NaBrO + H₂O"], relations=["Cl₂", "NaBr", "KI", "AgNO₃"]),
    "Ag": dict(summary="贵金属，Ag⁺ 的沉淀反应与银镜反应是高中常见考点。", highSchool="重点：AgNO₃ 与 Cl⁻/Br⁻/I⁻ 的沉淀、AgCl 感光分解、银镜反应；注意 Ag⁺ 有氧化性。", valence=["+1"], compounds=[("AgNO₃", "硝酸银"), ("AgCl", "氯化银"), ("AgBr", "溴化银"), ("AgI", "碘化银")], equations=["AgNO₃ + NaCl → AgCl↓ + NaNO₃", "2AgNO₃ →（光照）2Ag + 2NO₂↑ + O₂↑", "2Ag + H₂S + O₂ → Ag₂S + H₂O"], relations=["Cl⁻", "Br⁻", "I⁻", "Cu"]),
    "I": dict(summary="卤素成员，碘遇淀粉变蓝、碘离子检验与卤素置换是高中重点。", highSchool="重点：I₂ 的氧化性较弱、Cl₂ 置换 I₂、I₂ 与淀粉变蓝、AgI 为黄色沉淀；注意 I₂ 易升华。", valence=["-1", "+1", "+3", "+5", "+7"], compounds=[("KI", "碘化钾"), ("I₂", "碘"), ("HI", "碘化氢"), ("AgI", "碘化银")], equations=["Cl₂ + 2KI → 2KCl + I₂", "I₂ + 2NaOH → NaI + NaIO + H₂O", "H₂ + I₂ ⇌（加热）2HI"], relations=["Cl₂", "KI", "淀粉", "AgNO₃"]),
    "Ba": dict(summary="碱土金属，BaSO₄ 的难溶性与 SO₄²⁻ 检验是高中重点。", highSchool="重点：Ba²⁺ 与 SO₄²⁻ 生成不溶于酸的 BaSO₄、Ba(OH)₂ 与 CO₂、Ba 与水反应；注意 Ba²⁺ 有毒。", valence=["+2"], compounds=[("BaO", "氧化钡"), ("Ba(OH)₂", "氢氧化钡"), ("BaSO₄", "硫酸钡"), ("BaCl₂", "氯化钡")], equations=["Ba + 2H₂O → Ba(OH)₂ + H₂↑", "BaCl₂ + Na₂SO₄ → BaSO₄↓ + 2NaCl", "Ba(OH)₂ + H₂SO₄ → BaSO₄↓ + 2H₂O"], relations=["SO₄²⁻", "CO₂", "H₂O", "Ca"]),
    "Hg": dict(summary="常温唯一液态金属，汞蒸气有毒，HgS 难溶。", highSchool="重点：Hg 与硫生成 HgS、HgO 受热分解；注意汞蒸气毒性，实验需通风。", valence=["+1", "+2"], compounds=[("HgO", "氧化汞"), ("HgS", "硫化汞"), ("HgCl₂", "氯化汞")], equations=["2Hg + O₂ →（加热）2HgO", "Hg + S → HgS", "2HgO →（加热）2Hg + O₂↑"], relations=["S", "O₂", "Cl₂"]),
    "Pb": dict(summary="重金属，铅蓄电池与 Pb²⁺ 沉淀反应是高中常见素材。", highSchool="重点：Pb 与氧气、Pb(NO₃)₂ 与 KI 生成黄色 PbI₂、PbO 的两性；注意铅及化合物有毒。", valence=["+2", "+4"], compounds=[("PbO", "氧化铅"), ("PbO₂", "二氧化铅"), ("Pb(NO₃)₂", "硝酸铅"), ("PbI₂", "碘化铅")], equations=["2Pb + O₂ →（加热）2PbO", "Pb(NO₃)₂ + 2KI → PbI₂↓ + 2KNO₃", "PbO + 2HNO₃ → Pb(NO₃)₂ + H₂O"], relations=["O₂", "KI", "HNO₃", "H₂SO₄"]),
    "Au": dict(summary="化学性质极稳定的贵金属，只溶于王水，常用于电子与首饰。", highSchool="了解 Au 的稳定性与王水溶解；高中不展开配合物细节。", valence=["+1", "+3"], compounds=[("AuCl₃", "三氯化金"), ("H[AuCl₄]", "氯金酸")], equations=["Au + HNO₃ + 4HCl → H[AuCl₄] + NO↑ + 2H₂O"], relations=["HCl", "HNO₃", "Ag", "Cu"]),
    "Pt": dict(summary="铂系贵金属，常用作催化剂，化学性质稳定。", highSchool="了解 Pt 的催化作用（如氨氧化制 NO）；不要求复杂配合物。", valence=["+2", "+4"], compounds=[("PtCl₄", "四氯化铂")], equations=["4NH₃ + 5O₂ →（Pt、加热）4NO + 6H₂O"], relations=["NH₃", "O₂", "NO"]),
}


def clean(v):
    if v is None:
        return ""
    s = str(v).strip()
    return "" if s in ("", "—", "-", "N/A", "None") else s


def to_c(v):
    s = clean(v)
    try:
        return round(float(s) - 273.15, 1)
    except Exception:
        return None


def shells_text(shells):
    return ",".join(str(x) for x in shells)


def main():
    src = Path(sys.argv[1])
    out = Path(sys.argv[2])
    raw = json.loads(src.read_text(encoding="utf-8"))
    cols = list(raw["Table"]["Columns"]["Column"])
    rows = []
    for row in raw["Table"]["Row"]:
        d = dict(zip(cols, row["Cell"]))
        z = int(d["AtomicNumber"])
        x, y = POS[z]
        cat = BLOCK_MAP.get(str(d.get("GroupBlock", "")).lower(), "unknown")
        if 58 <= z <= 71:
            cat = "lanthanide"
        if 90 <= z <= 103:
            cat = "actinide"
        if y == 9:
            group_label = "镧系"
        elif y == 10:
            group_label = "锕系"
        elif x in (8, 9, 10):
            group_label = "第Ⅷ族"
        else:
            group_label = f"第{x}族"
        period = 6 if y == 9 else 7 if y == 10 else y
        block = "f" if y in (9, 10) else "s" if x <= 2 or z == 2 else "p" if x >= 13 else "d"
        cur = CURATED.get(d["Symbol"], {})
        valence = cur.get("valence")
        if valence is None:
            valence = [v.strip() for v in str(d.get("OxidationStates", "")).split(",") if v.strip()]
        eqs = cur.get("equations", [])
        compounds = [{"formula": f, "name": n} for f, n in cur.get("compounds", [])]
        item = {
            "z": z, "symbol": d["Symbol"], "name": NAMES[z], "mass": clean(d.get("AtomicWeight")),
            "x": x, "y": y, "period": period, "group": x if y <= 7 else 3, "groupLabel": group_label,
            "cat": cat, "block": block, "config": clean(d.get("ElectronConfiguration")),
            "shells": SHELLS[z], "shellText": shells_text(SHELLS[z]),
            "valence": valence, "state": STATE_MAP.get(d.get("StandardState", ""), clean(d.get("StandardState"))),
            "electronegativity": clean(d.get("Electronegativity")),
            "melting": clean(d.get("MeltingPoint")), "meltingC": to_c(d.get("MeltingPoint")),
            "boiling": clean(d.get("BoilingPoint")), "boilingC": to_c(d.get("BoilingPoint")),
            "density": clean(d.get("Density")), "year": clean(d.get("YearDiscovered")),
            "radioactive": z in (43, 61) or z >= 84,
            "focus": bool(cur),
            "summary": cur.get("summary") or (
                f"{NAMES[z]}（{d['Symbol']}），原子序数 {z}，位于第 {period} 周期{group_label}，属于{CAT_LABEL[cat]}。"
                + ("稀有气体，化学性质稳定。" if cat == "noble" else "高中阶段先掌握符号、位置与类别。")
            ),
            "highSchool": cur.get("highSchool") or ("高中阶段非重点元素；先掌握符号、周期表位置与基本类别，反应卡片待补。" if cat != "noble" else "高中只需了解稀有气体稳定、难成键。"),
            "compounds": compounds, "equations": eqs, "relations": cur.get("relations", []),
        }
        rows.append(item)
    data = {
        "schema": "periodic-table/v1",
        "updated": "2026-12-07",
        "source": "PubChem PUG REST periodic table (basics) + 高中化学人工整理 (curation)",
        "note": "基础数据来自 PubChem；反应方程仅收录高中常见且配平的反应，未收录的元素不生成反应卡片。",
        "categories": [{"id": k, "label": v, "color": c} for k, v, c in CATEGORIES],
        "elements": rows,
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {out} elements={len(rows)} focus={sum(1 for r in rows if r['focus'])} bytes={out.stat().st_size}")


if __name__ == "__main__":
    main()
