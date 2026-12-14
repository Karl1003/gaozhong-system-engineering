#!/usr/bin/env python3
"""化学第二层（物质分类与离子方程式）装配与验收：合并 raw/part*.json，校验分类标签与方程式配平，输出成品 JSON 与 Markdown。

判据：
1. 元素集合与 content/knowledge/periodic-table.json 的 focus 元素完全一致，不重不漏。
2. 每个物质有分类标签，且标签与结构自洽（单质/氧化物/酸/碱/盐/其他）。
3. 每条方程式（化学与离子）原子守恒、电荷守恒。
4. 有离子式的记为离子反应；没有离子式的必须写明为什么不是离子反应，不允许静默缺失。
5. 离子式中不得出现可溶强电解质写成分子，也不得出现难溶物写成离子。
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PRODUCT = ROOT.parents[1]
PERIODIC = PRODUCT / "content" / "knowledge" / "periodic-table.json"
SOURCE = ROOT / "物质分类与离子方程式.json"

SUB_WHITELIST = {
    "单质": {"金属单质", "非金属单质", "稀有气体单质"},
    "氧化物": {"酸性氧化物", "碱性氧化物", "两性氧化物", "过氧化物", "不成盐氧化物", "其他氧化物"},
    "酸": {"强酸（无氧酸）", "无氧酸（强酸）", "无氧酸（弱酸）", "强酸（含氧酸）", "弱酸", "弱酸（一元酸）", "中强酸"},
    "碱": {"强碱", "弱碱", "两性氢氧化物"},
    "盐": {"正盐", "酸式盐", "碱式盐", "复盐"},
    "其他": {"氢化物", "有机物", "氯化物"},
}
NOBLE = {"He", "Ne", "Ar", "Kr", "Xe", "Rn"}
METALS = {
    "Li", "Be", "Na", "Mg", "Al", "K", "Ca", "Ti", "Cr", "Mn", "Fe", "Co", "Ni",
    "Cu", "Zn", "Ag", "Ba", "Pt", "Au", "Hg", "Pb", "Sn", "W", "Sb", "Bi",
}
ACIDIC_OK = {"CO₂", "SO₂", "SO₃", "P₂O₅", "SiO₂", "B₂O₃"}
AMPH_OK = {"Al₂O₃", "ZnO", "BeO", "Cr₂O₃"}
PEROX_OK = {"Na₂O₂", "H₂O₂", "K₂O₂", "CaO₂"}
NONSALT_OK = {"CO", "NO"}

SUBSCRIPT = {chr(0x2080 + i): str(i) for i in range(10)}
SUPERSCRIPT = {chr(0x2070): "0", "\u00b9": "1", "\u00b2": "2", "\u00b3": "3"}
SUPERSCRIPT.update({chr(0x2070 + i): str(i) for i in range(4, 10)})
SIGNS = {"⁺": 1, "⁻": -1}

fails = []
warns = []


def fail(msg):
    fails.append(msg)


def digits_to_int(s):
    return "".join(SUBSCRIPT.get(c, c) for c in s)


def parse_formula(body):
    """返回 {元素: 个数}。支持括号、方括号、结晶水（·）与前导系数。"""
    total = {}
    for seg in body.split("·"):
        seg = seg.strip()
        if not seg:
            continue
        lead = re.match(r"^(\d+)", seg)
        mult = int(lead.group(1)) if lead else 1
        rest = seg[lead.end():] if lead else seg
        counts = parse_group_formula(rest)
        for k, v in counts.items():
            total[k] = total.get(k, 0) + v * mult
    return total


def parse_group_formula(s):
    stack = [{}]
    i = 0
    open_to_close = {"(": ")", "[": "]"}
    close_to_open = {")": "(", "]": "["}
    while i < len(s):
        ch = s[i]
        if ch in open_to_close:
            stack.append({})
            i += 1
        elif ch in close_to_open:
            if len(stack) < 2:
                raise ValueError(f"括号不配对：{s}")
            group = stack.pop()
            i += 1
            num = ""
            while i < len(s) and (s[i] in SUBSCRIPT or s[i].isdigit()):
                num += SUBSCRIPT.get(s[i], s[i])
                i += 1
            times = int(num) if num else 1
            for k, v in group.items():
                stack[-1][k] = stack[-1].get(k, 0) + v * times
        elif ch.isupper():
            sym = ch
            i += 1
            if i < len(s) and s[i].islower():
                sym += s[i]
                i += 1
            num = ""
            while i < len(s) and (s[i] in SUBSCRIPT or s[i].isdigit()):
                num += SUBSCRIPT.get(s[i], s[i])
                i += 1
            n = int(num) if num else 1
            stack[-1][sym] = stack[-1].get(sym, 0) + n
        else:
            raise ValueError(f"无法识别的字符 {ch}：{s}")
    if len(stack) != 1:
        raise ValueError(f"括号不配对：{s}")
    return stack[0]


def parse_term(term):
    term = term.strip()
    if not term:
        raise ValueError("空项")
    m = re.match(r"^(\d+)\s*(.+)$", term)
    coef = int(m.group(1)) if m else 1
    body = m.group(2).strip() if m else term
    charge = 0
    cm = re.search(r"([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻])$", body)
    if cm:
        mag = "".join(SUPERSCRIPT.get(c, c) for c in cm.group(1)) or "1"
        charge = int(mag) * SIGNS[cm.group(2)]
        body = body[: cm.start()].strip()
    return coef, parse_formula(body), charge, body


def clean_equation(eq):
    eq = re.sub(r"（[^）]*）", "", eq)
    eq = eq.replace("↑", "").replace("↓", "").replace(" ", "")
    return eq.replace("⇌", "=")


def check_balance(eq, label):
    text = clean_equation(eq)
    sides = [s for s in text.split("=") if s]
    if len(sides) != 2:
        fail(f"{label} 不是一条两边可分的方程式：{eq}")
        return False
    left = [parse_term(t) for t in sides[0].split("+")]
    right = [parse_term(t) for t in sides[1].split("+")]
    atoms = {}
    charge = 0
    for coef, counts, chg, _ in left:
        charge += coef * chg
        for k, v in counts.items():
            atoms[k] = atoms.get(k, 0) + coef * v
    for coef, counts, chg, _ in right:
        charge -= coef * chg
        for k, v in counts.items():
            atoms[k] = atoms.get(k, 0) - coef * v
    bad = {k: v for k, v in atoms.items() if v != 0}
    ok = True
    if bad:
        fail(f"{label} 原子不守恒：{eq} 偏差 {bad}")
        ok = False
    if charge != 0:
        fail(f"{label} 电荷不守恒：{eq} 净电荷 {charge}")
        ok = False
    return ok


def structural_category(formula, atoms):
    elems = set(atoms.keys())
    if len(elems) == 1:
        return "单质"
    if "O" in elems and len(elems) == 2:
        return "氧化物"
    if re.match(r"^H(?![a-z])", formula) and len(elems) >= 2:
        return "酸"
    if "OH" in formula and (elems & METALS):
        return "碱"
    if (elems & METALS) or formula.startswith("NH₄") or "NH₄" in formula:
        return "盐"
    return "其他"


def main():
    if not SOURCE.exists():
        print("FAIL 缺少成品：" + SOURCE.name)
        sys.exit(1)
    doc = json.loads(SOURCE.read_text(encoding="utf-8"))
    corpus = doc["elements"]

    periodic = json.loads(PERIODIC.read_text(encoding="utf-8"))
    focus = [e["symbol"] for e in periodic["elements"] if e.get("focus")]
    focus_z = {e["symbol"]: e["z"] for e in periodic["elements"] if e.get("focus")}

    if len(corpus) != len(focus):
        fail(f"元素条数 {len(corpus)} 与重点元素 {len(focus)} 不一致")
    got = [e["element"] for e in corpus]
    if len(set(got)) != len(got):
        fail("元素重复：" + "、".join(sorted({x for x in got if got.count(x) > 1})))
    missing = sorted(set(focus) - set(got))
    extra = sorted(set(got) - set(focus))
    if missing:
        fail("缺少元素：" + "、".join(missing))
    if extra:
        fail("多余元素：" + "、".join(extra))
    for e in corpus:
        if e["z"] != focus_z.get(e["element"]):
            fail(f"{e['element']} 的原子序数 {e['z']} 与周期表 {focus_z.get(e['element'])} 不一致")

    species_index = {}
    for e in corpus:
        seen = set()
        if not e["species"]:
            fail(f"{e['element']} 没有任何物质")
        for sp in e["species"]:
            formula = sp["formula"]
            if formula in seen:
                fail(f"{e['element']} 物质重复：{formula}")
            seen.add(formula)
            if sp["category"] not in SUB_WHITELIST:
                fail(f"{formula} 分类 {sp['category']} 不在白名单")
                continue
            if sp["subtype"] not in SUB_WHITELIST[sp["category"]]:
                fail(f"{formula} 子类 {sp['subtype']} 不属于 {sp['category']}")
            atoms = parse_formula(formula)
            auto = structural_category(formula, atoms)
            if auto != sp["category"]:
                fail(f"{formula} 标注为 {sp['category']}，按结构应为 {auto}")
            if sp["category"] == "单质":
                if sp["subtype"] == "金属单质" and formula not in METALS:
                    fail(f"{formula} 标为金属单质但不是金属")
                if sp["subtype"] == "稀有气体单质" and formula not in NOBLE:
                    fail(f"{formula} 标为稀有气体单质但不在稀有气体表")
            if sp["category"] == "碱性氧化物" or sp["subtype"] == "碱性氧化物":
                if not (set(atoms) & METALS):
                    fail(f"{formula} 标为碱性氧化物但不含金属")
            if sp["subtype"] == "酸性氧化物" and formula not in ACIDIC_OK:
                fail(f"{formula} 标为酸性氧化物，不在本册酸性氧化物清单")
            if sp["subtype"] == "两性氧化物" and formula not in AMPH_OK:
                fail(f"{formula} 标为两性氧化物，不在两性清单")
            if sp["subtype"] == "过氧化物" and formula not in PEROX_OK:
                fail(f"{formula} 标为过氧化物，不在过氧化物清单")
            if sp["subtype"] == "不成盐氧化物" and formula not in NONSALT_OK:
                fail(f"{formula} 标为不成盐氧化物，不在本册清单")
            if sp["category"] == "酸" and not formula.startswith("H"):
                fail(f"{formula} 标为酸但分子式不以 H 开头")
            if sp["category"] == "碱" and "OH" not in formula:
                fail(f"{formula} 标为碱但不含 OH")
            if sp["category"] == "盐" and not ((set(atoms) & METALS) or "NH₄" in formula):
                fail(f"{formula} 标为盐但既无金属也无铵根")
            species_index.setdefault(formula, sp)

    strong = set()
    insoluble = set()
    for formula, sp in species_index.items():
        sol = sp.get("sol", "—")
        subtype = sp["subtype"]
        if sol in {"易溶", "可溶"} and "弱" not in subtype and "中强" not in subtype:
            if sp["category"] == "盐" or "强酸" in subtype or "强碱" in subtype:
                strong.add(formula)
        if sol == "难溶":
            insoluble.add(formula)

    eq_total = 0
    ionic_total = 0
    molecular_total = 0
    for e in corpus:
        ionic_here = 0
        for eq in e["equations"]:
            eq_total += 1
            label = f"{e['element']} 方程式"
            check_balance(eq["eq"], label)
            if eq.get("ionic"):
                ionic_total += 1
                ionic_here += 1
                if not check_balance(eq["ionic"], label + "（离子）"):
                    pass
                text = clean_equation(eq["ionic"])
                for side in text.split("="):
                    for term in side.split("+"):
                        _, counts, chg, body = parse_term(term)
                        if body in strong and chg == 0:
                            fail(f"{e['element']} 离子式中可溶强电解质写成分子：{body}（{eq['ionic']}）")
                        if body in insoluble and chg != 0:
                            fail(f"{e['element']} 离子式中难溶物写成离子：{body}（{eq['ionic']}）")
                if "⁺" not in eq["ionic"] and "⁻" not in eq["ionic"]:
                    fail(f"{e['element']} 离子式没有任何电荷：{eq['ionic']}")
                if eq.get("ionicWhy"):
                    warn(f"{e['element']} 已有离子式却还写了 ionicWhy，二者只留一处")
                nature = "离子反应"
            else:
                molecular_total += 1
                if not eq.get("ionicWhy"):
                    fail(f"{e['element']} 无离子式且未写明理由：{eq['eq']}")
                nature = "分子反应"
            if eq.get("nature") != nature:
                fail(f"{e['element']} {eq['eq']} 的 nature={eq.get('nature')} 与推导 {nature} 不一致")
        if e["species"] and not e["equations"] and e["element"] not in NOBLE and e["element"] not in {"Ti", "Pt", "Au"}:
            warn(f"{e['element']} 有物质但没有方程式")

    by_category = {}
    for e in corpus:
        for sp in e["species"]:
            by_category[sp["category"]] = by_category.get(sp["category"], 0) + 1
    species_total = sum(by_category.values())

    print(f"元素 {len(corpus)} / 重点元素 {len(focus)}")
    print(f"物质 {species_total}：单质 {by_category.get('单质',0)} · 氧化物 {by_category.get('氧化物',0)} · 酸 {by_category.get('酸',0)} · 碱 {by_category.get('碱',0)} · 盐 {by_category.get('盐',0)} · 其他 {by_category.get('其他',0)}")
    print(f"方程式 {eq_total}：离子反应 {ionic_total} · 分子反应 {molecular_total}")
    for w in warns:
        print("WARN " + w)
    for f in fails:
        print("FAIL " + f)
    print(f"FAIL {len(fails)} / WARN {len(warns)}")

    if fails:
        sys.exit(1)

    (ROOT / "物质分类与离子方程式.md").write_text(render_md(doc, focus_z), encoding="utf-8")
    print("已重绘 物质分类与离子方程式.md")


def warn(msg):
    warns.append(msg)


def render_md(doc, focus_z):
    lines = [
        "# 化学必修一第二层：物质分类与离子方程式",
        "",
        "> 状态块：36 个重点元素的常见物质与溶液反应。物质按树状分类法给主类；离子反应配离子式，分子反应写明理由。",
        "> 生成方式：`build-chem-layer2.py` 校验成品 JSON 的每一条物质与方程式，并按同一份数据重绘本文件，不手改。",
        "",
        f"物质共 {sum(len(e['species']) for e in doc['elements'])} 条，方程式共 {sum(len(e['equations']) for e in doc['elements'])} 条（离子反应 {sum(1 for e in doc['elements'] for q in e['equations'] if q.get('ionic'))} 条）。",
        "",
    ]
    for e in doc["elements"]:
        lines.append(f"## {e['z']} · {e['name']} {e['element']}")
        lines.append("")
        if e["note"]:
            lines.append(f"> {e['note']}")
            lines.append("")
        lines.append("| 化学式 | 名称 | 类别 | 子类 | 溶解性 | 易错点 |")
        lines.append("| --- | --- | --- | --- | --- | --- |")
        for sp in e["species"]:
            pit = sp.get("pit", "") or "—"
            lines.append(f"| {sp['formula']} | {sp['name']} | {sp['category']} | {sp['subtype']} | {sp.get('sol','—')} | {pit} |")
        lines.append("")
        if e["equations"]:
            lines.append("| 化学方程式 | 条件 | 介质 | 类型 | 离子方程式 | 易错点 |")
            lines.append("| --- | --- | --- | --- | --- | --- |")
            for q in e["equations"]:
                ionic = q.get("ionic") or "—（" + q.get("ionicWhy", "") + "）"
                lines.append(f"| {q['eq']} | {q.get('cond','') or '—'} | {q['medium']} | {q['type']} | {ionic} | {q.get('pit','') or '—'} |")
        else:
            lines.append("本元素不要求方程式。")
        lines.append("")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    main()


