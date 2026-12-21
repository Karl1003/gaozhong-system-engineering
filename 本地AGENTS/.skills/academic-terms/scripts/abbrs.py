#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import argparse
import bisect
import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
MARKDOWN_ROOT = ROOT / "学业工作台" / "料" / "教材资产" / "markdown"
TERMS_SRC = ROOT / "学业工作台" / "content" / "knowledge" / "terms.json"
UNIT_TABLE = ROOT / "学业工作台" / "料" / "知识表" / "物理-物理量单位与量纲表-物012.json"
ASSET_DIR = Path(__file__).resolve().parents[1] / "assets"
ABBR_JSON = ASSET_DIR / "abbreviations.json"

ELEMENTS = set(
    "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn "
    "Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce "
    "Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn "
    "Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rg Cn Nh Fl Mc Lv Ts Og".split()
)
UNIT_TERMS = {
    "焦耳", "瓦特", "库仑", "安培", "特斯拉", "韦伯", "伏特", "法拉", "亨利", "开尔文",
    "赫兹", "牛顿", "帕斯卡", "摩尔", "千克", "米", "秒", "坎德拉", "欧姆", "弧度",
    "电子伏特", "千瓦", "毫安", "毫亨", "微亨", "皮法", "千瓦时",
}
UNIT_CODES = {"J", "W", "C", "A", "Wb", "V", "F", "H", "K", "Hz", "N", "Pa", "mol", "kg", "m", "s", "Ω", "T", "cd", "rad", "eV", "kW", "mA", "mH", "μH", "pF", "pF", "kPa", "MPa"}
MATH_SYMBOLS = set("∩∪⊆∈∀∃∞∑∫≥≤≠∥⊥Δ")

SUBJECT_NORM = {"生物": "生物学"}

SKIP_PREFIX = ("![", "<!--", "subject:", "book:", "section:", "pdfPage", "sourcePdf", "extractedAt")

ZH_PAREN_ACRONYM = re.compile(r"([\u4e00-\u9fa5]{2,20})\s*[（(]\s*([A-Za-z][A-Za-z0-9+\-]{1,9})\s*[）)]")
JIANCHENG = re.compile(r"(?:简称|缩写为|缩写是|英文简称)\s*([A-Za-z][A-Za-z0-9+\-]{0,12})")
NOTE_WORDS = {"法文", "英文", "中文", "拉丁语", "简称", "俗称", "又名", "即", "下同"}
EN_ABBR_COLON = re.compile(r"英文缩写\s*[:：为是]?\s*([A-Za-z][A-Za-z0-9\-]{1,10})")
WORD_IS_ABBR = re.compile(
    r"([A-Za-z][A-Za-z0-9\-]{1,10})\s*是\s*(?:英文\s*)?([\u4e00-\u9fa5A-Za-z ()（）]{2,40}?)\s*的\s*(?:英文名称|英文|字头)?\s*缩写"
)
PAREN_IS_ABBR = re.compile(r"([A-Za-z][A-Za-z0-9\-]{1,10})\s*[（(]\s*([\u4e00-\u9fa5A-Za-z ]{2,30}?)\s*的\s*(?:英文名称|英文)?\s*缩写\s*[）)]")
UNIT_DEF = re.compile(
    r"单位[是为]([\u4e00-\u9fa5]{1,6})(?:\s*[（(]\s*([A-Za-z][A-Za-z ]+?)\s*[）)])?[^。]{0,24}?简称[^，。；]{0,4}[，,]\s*符号(?:是|为|用)?\s*([A-Za-zμΩ]+)"
)
UNIT_DEF2 = re.compile(r"([\u4e00-\u9fa5]{2,10})[，,]?\s*简称[\u4e00-\u9fa5]{1,4}\s*[，,]\s*符号(?:是|为)\s*([A-Za-z]+)")
EN_ABBR_LINE = re.compile(
    r"^\s*[△\s]*([A-Za-z][A-Za-z.\-]*(?:\s+[A-Za-z][A-Za-z.\-]*){0,3})\s*(?:/[^/\n]*/\s*)?abbr\.\s*(.*)$"
)
EN_ABBR_PAREN = re.compile(
    r"([A-Za-z][A-Za-z\- ]{1,30}?)\s*(?:/[^/\n]*/\s*)?(?:n\.\s*)?\(abbr\.\s*([A-Za-z][A-Za-z\-]{1,8})\)"
)
GENOTYPE = {"DDTT", "DDtt", "YyRr", "Yy", "Rr", "Dd", "ZZ", "ZW", "Zb", "Xb", "XW"}
BAD_TERM_PARTS = ["那", "这", "它", "由", "进行", "通过", "研究", "如", "画", "作", "即", "构成", "形成", "包括", "主要", "位于", "在", "和", "与", "提出", "实现", "一种", "豌豆", "纯合子", "异常", "碱基", "记载", "实验室", "生成", "可用", "热水", "可以", "改用", "氧化成", "如铅", "如"]


def rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def norm_subject(subject: str) -> str:
    return SUBJECT_NORM.get(subject, subject)


def frontmatter_subject(text: str) -> str:
    if not text.startswith("---"):
        return ""
    end = text.find("\n---", 3)
    if end < 0:
        return ""
    for line in text[3:end].splitlines():
        if line.startswith("subject:"):
            return line.split(":", 1)[1].strip()
    return ""


def is_element_formula(tok: str) -> bool:
    i, n, parts = 0, len(tok), 0
    while i < n:
        if i + 1 < n and tok[i].isupper() and tok[i + 1].islower() and tok[i:i + 2] in ELEMENTS:
            i += 2
        elif tok[i].isupper() and tok[i] in ELEMENTS:
            i += 1
        else:
            return False
        while i < n and tok[i].isdigit():
            i += 1
        parts += 1
    return parts >= 2


def is_acronym_like(code: str) -> bool:
    if len(code) < 2 or len(code) > 10:
        return False
    if code in GENOTYPE:
        return False
    if re.fullmatch(r"[A-Z][A-Z0-9+\-]{1,9}", code):
        if len(code) <= 2 and code in ELEMENTS:
            return False
        return True
    if re.fullmatch(r"[a-z]{1,2}[A-Z][A-Za-z0-9]*", code):
        return True
    return False


def clean_zh(s: str) -> str:
    s = re.sub(r"《|》|“|”|‘|’|\"", "", s)
    s = re.sub(r"的$", "", s)
    return s.strip(" ，。；：、（）()《》与和及或")


def english_from_inside(inside: str) -> str:
    m = re.match(r"\s*([A-Za-z][A-Za-z \-]+)", inside)
    if m:
        val = m.group(1).strip()
        if val.lower() in {"images", "image", "png", "jpg"}:
            return ""
        return val
    return ""


class Doc:
    def __init__(self, md: Path):
        self.md = md
        self.text = md.read_text(encoding="utf-8")
        self.lines = self.text.splitlines()
        self.subject = norm_subject(frontmatter_subject(self.text) or md.parent.name)
        self.page_of = []
        self.line_starts = []
        pos = 0
        page = 0
        for line in self.lines:
            self.line_starts.append(pos)
            if line.startswith("<!-- p."):
                mm = re.search(r"p\.(\d+)", line)
                if mm:
                    page = int(mm.group(1))
            self.page_of.append(page)
            pos += len(line) + 1

    def line_index(self, pos: int) -> int:
        i = bisect.bisect_right(self.line_starts, pos) - 1
        return max(0, min(i, len(self.lines) - 1))


def tidy_term(term: str) -> str:
    t = clean_zh(term)
    t = re.sub(r"^年+(?=[\u4e00-\u9fa5])", "", t)
    t = re.sub(r"^.*?单位(?:为|是)", "", t)
    t = re.sub(r"^(?:单位为?|单位是|英文名称为?|中文名为?|学名为?|俗称|又称|又称为)", "", t)
    t = re.sub(r"^(?:上述|该|此|其|这些|那些|一种|一类|片段|一段|部分)(?:的)?", "", t) if re.match(r"^(?:上述|该|此|其|这些|那些|一种|一类|片段|一段|部分)", t) else t
    verb = re.compile(
        r"(?:称之为|称为|叫作|叫做|又名|又称|也叫|分为|属于|包括|含有|缺乏|分泌|了解|使用|利用|采用|制成|生成|成为|宣布|对于|关于|通过|研究|还有|另有|是|称|叫|有)([\u4e00-\u9fa5]{2,12})$"
    )
    for _ in range(4):
        m = verb.search(t)
        if not m or m.group(1) == t:
            break
        vtext = t[m.start():m.end() - len(m.group(1))]
        if len(vtext) == 1 and m.start() == 0:
            break
        t = m.group(1)
    if len(t) > 6:
        u = re.sub(r"^.{0,10}?(?:常用|常常使用|经常使用|常使用|常作为|用作|作为|使用|采用|用)", "", t)
        if len(u) >= 2:
            t = u
    t = re.sub(r"^(?:的|和|与|及|或|如|以及|还有|等)+", "", t)
    t = re.sub(r"(?:根据其?英文名|的?英文名|的?英文缩写)$", "", t)
    marker = ("是", "某", "年", "我国", "该", "此", "能", "会", "使", "基于", "由于", "通过", "某市")
    if "的" in t:
        head, tail = t.rsplit("的", 1)
        if len(tail) >= 2 and (any(mk in head for mk in marker) or (len(head) <= 5 and head[-1] in "中内上里下")):
            t = tail
    return clean_zh(t)


LEAD_BAD = (
    "那", "这", "它", "其", "该", "此", "每", "各", "通过", "研究", "如", "即", "构成", "形成", "包括", "主要",
    "位于", "在", "提出", "实现", "一种", "一类", "分为", "属于", "对于", "关于", "随着", "根据", "表明", "说明",
    "例如", "比如", "其中", "它们", "另一", "其他", "另外", "同时", "然后", "科学家", "技术", "常用", "定性",
    "定量", "若", "如果", "当", "把", "被", "使", "让", "由", "可", "能", "保护", "增加", "异常", "的", "是", "有",
    "和", "与", "或", "及",
)
INNER_BAD = ("称为", "叫做", "叫作", "属于", "分为", "包括", "含有", "简称", "缩写", "序列", "总是")


def looks_valid_term(t: str) -> bool:
    if not t or len(t) < 2 or len(t) > 16:
        return False
    if t.startswith(LEAD_BAD):
        return False
    if any(b in t for b in INNER_BAD):
        return False
    if not re.search(r"[\u4e00-\u9fa5]", t):
        return False
    return True


def term_before(doc: Doc, idx: int, pos_in_line: int, window: int = 2):
    pre = " ".join(doc.lines[max(0, idx - window):idx]) + " " + doc.lines[idx][:pos_in_line]
    k = max(pre.rfind("（"), pre.rfind("("))
    if k >= 0:
        before = pre[:k]
        inside = pre[k + 1:]
        bzh = re.findall(r"[\u4e00-\u9fa5]{2,}", before)
        izh = re.findall(r"[\u4e00-\u9fa5]{2,}", inside)
        before_term = clean_zh(bzh[-1]) if bzh else ""
        inside_term = clean_zh(izh[-1]) if izh else ""
        if inside_term and inside_term not in NOTE_WORDS and len(inside_term) >= 4:
            term = inside_term
        else:
            term = before_term or inside_term
        return tidy_term(term) if term else "", english_from_inside(inside)
    zh = re.findall(r"[\u4e00-\u9fa5]{2,}", pre)
    return (tidy_term(clean_zh(zh[-1])) if zh else ""), ""


def clean_abbr(code: str) -> str:
    return code.strip().strip("（()）.,;:，。")


def add_entry(entries: dict, subject: str, abbr: str, term: str, kind: str, source: dict, english: str = "", confidence: str = "B", note: str = "", status: str = "candidate-source") -> None:
    abbr = clean_abbr(abbr)
    term = clean_zh(term) if term else ""
    english = re.sub(r"\s+", " ", english or "").strip()
    if english.strip(". ") == abbr:
        english = ""
    if not abbr:
        return
    key = f"{subject}|{abbr}|{term}"
    if key in entries:
        e = entries[key]
        if source not in e["sources"]:
            e["sources"].append(source)
        if english and not e["english"]:
            e["english"] = english
        if confidence == "A":
            e["confidence"] = "A"
        if note and note not in e["note"]:
            e["note"] = (e["note"] + "；" + note).strip("；")
    else:
        entries[key] = {
            "schema": "workbench/academic-abbreviations/v1",
            "subject": subject,
            "abbr": abbr,
            "term": term,
            "english": english,
            "kind": kind,
            "status": status,
            "confidence": confidence,
            "note": note,
            "sources": [source],
        }


def consolidate(items: list[dict]) -> list[dict]:
    merged: list[dict] = []
    for e in items:
        target = None
        for m in merged:
            if m["subject"] != e["subject"] or m["abbr"] != e["abbr"]:
                continue
            a, b = m["term"], e["term"]
            if a == b or not a or not b or a in b or b in a:
                target = m
                break
        if target is None:
            merged.append(dict(e))
            continue
        for s in e["sources"]:
            if s not in target["sources"]:
                target["sources"].append(s)
        if e["confidence"] == "A":
            target["confidence"] = "A"
        if len(e.get("english", "")) > len(target.get("english", "")):
            target["english"] = e["english"]
        if (
            len(e["term"]) > len(target["term"])
            and (not target["term"] or target["term"] in e["term"])
            and not (target["confidence"] == "A" and e["confidence"] != "A")
        ):
            target["term"] = e["term"]
        if e["note"] and e["note"] not in target["note"]:
            target["note"] = (target["note"] + "；" + e["note"]).strip("；")
        if target["kind"] == "abbreviation" and e["kind"] not in ("abbreviation", ""):
            target["kind"] = e["kind"]
    return merged


def guess_kind(subject: str, term: str, abbr: str) -> str:
    if any(ch in MATH_SYMBOLS for ch in abbr):
        return "math-notation"
    if "—" in abbr or abbr.startswith("-") or (subject == "化学" and "=" in abbr):
        return "chem-group"
    if subject == "物理":
        if term in UNIT_TERMS or abbr in UNIT_CODES:
            return "unit-symbol"
        if re.fullmatch(r"[A-Z]?[a-zμωρφλΦΔn]?", abbr) or abbr in {"T₁/₂", "I_v"}:
            return "quantity-symbol"
        return "abbreviation"
    if subject == "数学":
        return "math-notation"
    if subject == "化学":
        if abbr in ELEMENTS or (len(abbr) <= 2 and abbr[:1].isupper() and abbr[1:].islower() and abbr in ELEMENTS):
            return "element-symbol"
        if len(abbr) >= 2 and abbr.isupper():
            return "abbreviation"
        if abbr in {"K"}:
            return "quantity-symbol"
        return "abbreviation"
    if subject == "生物学":
        return "abbreviation"
    if subject == "英语":
        return "abbreviation"
    return "abbreviation"


def scan_knowledge_terms(entries: dict) -> int:
    if not TERMS_SRC.exists():
        return 0
    data = json.loads(TERMS_SRC.read_text(encoding="utf-8"))
    count = 0
    for key, val in data.get("terms", {}).items():
        abbr = str(val.get("abbr", "")).strip()
        if not abbr or abbr in ("无通用简写", "无", "—"):
            continue
        if "|" not in key:
            continue
        subject, term = key.split("|", 1)
        subject = norm_subject(subject.strip())
        term = term.strip()
        kind = guess_kind(subject, term, abbr)
        add_entry(
            entries,
            subject,
            abbr,
            term,
            kind,
            {"type": "knowledge-terms", "file": rel(TERMS_SRC), "key": key},
            english=str(val.get("en", "")).strip(),
            confidence=str(val.get("lv", "B") or "B"),
        )
        count += 1
    return count


def scan_unit_table(entries: dict) -> int:
    if not UNIT_TABLE.exists():
        return 0
    data = json.loads(UNIT_TABLE.read_text(encoding="utf-8"))
    count = 0
    for idx, row in enumerate(data.get("rows", [])):
        if len(row) < 3:
            continue
        qty, sym, unit = row[0].strip(), row[1].strip(), row[2].strip()
        for s in re.split(r"[、,，/]", sym):
            s = s.strip()
            if not s:
                continue
            add_entry(
                entries,
                "物理",
                s,
                qty,
                "quantity-symbol",
                {"type": "unit-table", "file": rel(UNIT_TABLE), "row": idx + 1},
                confidence="B",
            )
            count += 1
        m = re.match(r"^([\u4e00-\u9fa5]+)\s+([A-Za-z/·²³⁰¹⁴⁵⁶⁷⁸⁹]+)$", unit)
        if m:
            add_entry(
                entries,
                "物理",
                m.group(2),
                m.group(1),
                "unit-symbol",
                {"type": "unit-table", "file": rel(UNIT_TABLE), "row": idx + 1},
                confidence="B",
            )
            count += 1
    return count


def prev_chinese_term(doc: Doc, idx: int, lookback: int = 4) -> str:
    for j in range(idx - 1, max(-1, idx - 1 - lookback), -1):
        s = doc.lines[j].strip()
        if not s or s.startswith(("<!--", "![", "（", "(")):
            continue
        if re.fullmatch(r"[\u4e00-\u9fa5]{2,12}", s):
            return s
        m = re.search(r"([\u4e00-\u9fa5]{2,10})$", s)
        if m:
            cand = re.sub(r"^(?:主要用途|主要成分|名称|性能|用途|材料|几种常见塑料的)", "", m.group(1))
            if len(cand) >= 2:
                return cand
        break
    return ""


def scan_textbook(entries: dict) -> int:
    if not MARKDOWN_ROOT.exists():
        return 0
    count = 0
    for md in sorted(MARKDOWN_ROOT.rglob("*.md")):
        doc = Doc(md)
        subj = doc.subject

        def src(idx: int, line_no: int = 0) -> dict:
            return {"type": "textbook", "file": rel(md), "line": idx + 1, "page": doc.page_of[idx]}

        for m in ZH_PAREN_ACRONYM.finditer(doc.text):
            code = m.group(2)
            if not is_acronym_like(code):
                continue
            if is_element_formula(code):
                continue
            if re.match(r"^[A-Z][a-z]?[0-9]", code):
                continue
            idx = doc.line_index(m.start())
            term = tidy_term(m.group(1))
            if not looks_valid_term(term):
                continue
            add_entry(entries, subj, code, term, "abbreviation", src(idx))
            count += 1

        for m in JIANCHENG.finditer(doc.text):
            code = m.group(1).strip()
            if not any(ch.isupper() for ch in code) or len(code) < 2:
                continue
            if code.lower() in {"rugby"}:
                continue
            idx = doc.line_index(m.start())
            pos = m.start() - doc.line_starts[idx]
            term, english = term_before(doc, idx, pos)
            if not looks_valid_term(term):
                continue
            add_entry(entries, subj, code, term, "abbreviation", src(idx), english=english)
            count += 1

        for m in EN_ABBR_COLON.finditer(doc.text):
            code = m.group(1).strip()
            idx = doc.line_index(m.start())
            term = prev_chinese_term(doc, idx)
            if not term:
                continue
            add_entry(entries, subj, code, term, "abbreviation", src(idx))
            count += 1

        for m in WORD_IS_ABBR.finditer(doc.text):
            code = m.group(1).strip()
            content = m.group(2).strip()
            idx = doc.line_index(m.start())
            english = ""
            term = content
            pm = re.match(r"([A-Za-z][A-Za-z ]+?)\s*[（(]([\u4e00-\u9fa5]{2,12})[）)]", content)
            if pm:
                english, term = pm.group(1).strip(), pm.group(2)
            elif re.search(r"[A-Za-z]", content) and not re.search(r"[\u4e00-\u9fa5]", content):
                english, term = content, ""
            term = tidy_term(term) if term else ""
            if term and not looks_valid_term(term):
                term = ""
            add_entry(entries, subj, code, term, "abbreviation", src(idx), english=english)
            count += 1

        for m in PAREN_IS_ABBR.finditer(doc.text):
            code = m.group(1).strip()
            idx = doc.line_index(m.start())
            pos = m.start() - doc.line_starts[idx]
            _, english = term_before(doc, idx, pos)
            term = tidy_term(m.group(2))
            if not looks_valid_term(term):
                continue
            add_entry(entries, subj, code, term, "abbreviation", src(idx), english=english)
            count += 1

        for m in UNIT_DEF.finditer(doc.text):
            term, english, code = m.group(1), m.group(2) or "", m.group(3)
            idx = doc.line_index(m.start())
            add_entry(entries, subj, code, term, "unit-symbol", src(idx), english=english)
            count += 1

        for m in UNIT_DEF2.finditer(doc.text):
            term, code = tidy_term(m.group(1)), m.group(2)
            idx = doc.line_index(m.start())
            if not looks_valid_term(term):
                continue
            add_entry(entries, subj, code, term, "quantity-symbol", src(idx))
            count += 1

        if subj == "英语":
            for i, line in enumerate(doc.lines):
                src = {"type": "english-glossary", "file": rel(md), "line": i + 1, "page": doc.page_of[i]}
                note = "英语教材词表 abbr. 条目，释义为原文片段待核"
                em = EN_ABBR_LINE.match(line)
                if em:
                    word, rest = em.group(1).strip(), em.group(2).strip()
                    if word.lower().startswith("the "):
                        word = word[4:].strip()
                    abbr, meaning = word, rest
                    if re.fullmatch(r"[A-Za-z][A-Za-z.\-]{0,10}", rest):
                        abbr, meaning = rest, word
                    add_entry(entries, "英语", abbr, "", "abbreviation", src, english=meaning, note=note)
                    count += 1
                    continue
                pm = EN_ABBR_PAREN.search(line)
                if pm:
                    word, abbr = pm.group(1).strip(), pm.group(2).strip()
                    add_entry(entries, "英语", abbr, "", "abbreviation", src, english=word, note=note)
                    count += 1
                    continue
                gm = re.search(r"\(abbr\.\s*([A-Za-z][A-Za-z\-]{1,8})\)", line)
                if gm:
                    head = re.match(r"^\s*[△\s]*([A-Za-z][A-Za-z\-]+(?:\s+[A-Za-z][A-Za-z\-]+){0,2})", line)
                    if head:
                        add_entry(entries, "英语", gm.group(1), "", "abbreviation", src, english=head.group(1).strip(), note=note)
                        count += 1
    return count


def build() -> dict:
    entries: dict = {}
    scan_knowledge_terms(entries)
    scan_unit_table(entries)
    scan_textbook(entries)
    items = consolidate(list(entries.values()))
    by_subject: dict[str, int] = {}
    by_kind: dict[str, int] = {}
    by_type: dict[str, int] = {}
    for item in items:
        by_subject[item["subject"]] = by_subject.get(item["subject"], 0) + 1
        by_kind[item["kind"]] = by_kind.get(item["kind"], 0) + 1
        for s in item["sources"]:
            t = s.get("type", "?")
            by_type[t] = by_type.get(t, 0) + 1
    payload = {
        "schema": "workbench/academic-abbreviations/v1",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "stats": {"entries": len(items), "bySubject": by_subject, "byKind": by_kind, "sourceRefs": by_type},
        "entries": items,
    }
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    ABBR_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return payload


def load_payload() -> dict:
    if not ABBR_JSON.exists():
        return build()
    return json.loads(ABBR_JSON.read_text(encoding="utf-8"))


def lookup(query: str, subject: str, kind: str) -> list[dict]:
    payload = load_payload()
    q = query.lower()
    rows = []
    for item in payload["entries"]:
        if subject and item["subject"] != subject:
            continue
        if kind and item["kind"] != kind:
            continue
        hay = " ".join(str(item.get(k, "")) for k in ("abbr", "term", "english", "note")).lower()
        if q in hay:
            rows.append(item)
    return rows


def main() -> None:
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("build")
    lp = sub.add_parser("lookup")
    lp.add_argument("query")
    lp.add_argument("--subject", default="")
    lp.add_argument("--kind", default="")
    args = parser.parse_args()

    if args.command == "build":
        payload = build()
        print(f"abbrs: {payload['stats']['entries']} entries")
        print(json.dumps(payload["stats"], ensure_ascii=False, indent=2))
        return

    rows = lookup(args.query, args.subject, args.kind)
    for row in rows:
        s = row["sources"][0]
        loc = s.get("file", "")
        if "line" in s:
            loc += f":{s['line']}"
        if "key" in s:
            loc += f"#{s['key']}"
        print(f"[{row['subject']}/{row['kind']}] {row['abbr']} = {row['term']} {row['english']}")
        print(f"  来源：{loc}")
    print(f"matched: {len(rows)}")


if __name__ == "__main__":
    main()