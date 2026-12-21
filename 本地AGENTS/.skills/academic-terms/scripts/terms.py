#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import argparse
import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
MARKDOWN_ROOT = ROOT / "学业工作台" / "料" / "教材资产" / "markdown"
ASSET_DIR = Path(__file__).resolve().parents[1] / "assets"
TERMS_JSON = ASSET_DIR / "terms.json"

ZH_PAREN = re.compile(r"([\u4e00-\u9fa5]{2,16})\s*[（(]\s*([A-Za-z][A-Za-z0-9 /·\-×()%²³₀-₉.]*?)\s*[）)]")
PLAIN_GLOSSARY = re.compile(r"^([\u4e00-\u9fa5]{2,8})\s+([A-Za-z][A-Za-z /\-]+?)\s*$")
FORMULA = re.compile(r"^(?:[A-Z][a-z]?[0-9₀-₉]*){2,}(?:·[A-Za-z0-9₀-₉]+)?$|^(?:[A-Z][a-z]?[0-9₀-₉]+)(?:·[A-Za-z0-9₀-₉]+)?$")
ABBR = re.compile(r"^(?:[A-Z][A-Z0-9/·+-]{1,}|mRNA|tRNA|rRNA|NADH|NAD\+|GDP|AMP|ADP|ATP|DNA|RNA|pH|PCR)$")
UNIT = re.compile(r"^(?:mol|kg|mg|g|cm|mm|mL|min|h|km|m|s|t|N|V|W|A|C|mol/L|m/s|N/kg|eV|pF|mA|mH|kW|Hz|Wb|cm³|mL|mU/L)$")
BAD_TERM_PARTS = ["那", "这", "它", "由", "进行", "通过", "研究", "从", "如", "画", "作", "即", "构成", "形成", "包括", "主要", "位于", "申请", "谓语", "失踪", "在", "求职", "和", "与", "提出", "实现", "一种", "豌豆", "纯合子", "异常", "碱基", "记载", "实验室", "生成", "可用", "热水", "燃气", "损失", "让", "听说", "海拉", "可以", "改用", "氧化成", "二世", "利马", "马丘比丘", "喀喀湖", "培根", "长隆", "大草原", "阿西莫夫", "威尔斯", "格里尔", "赛达伯格", "华蛩蠊"]
BAD_EXACT_TERMS = {"环境", "活性", "浓度", "异型", "同型", "疾病", "氢化物", "二糖"}
BAD_CODES = {"be", "not", "is there", "to do", "to be doing", "to have done"}
BAD_PARTS = [
    "比利时", "德国", "英国", "美国", "法国", "学者", "科学家", "植物学家", "讲演",
    "威尔逊", "维萨里", "马尔比基", "魏尔肖", "格伦德尔", "丹尼利", "戴维森",
    "罗伯特森", "尼科尔森", "阿格雷", "麦金农", "希尔", "鲁宾", "卡门", "阿尔农", "欧文顿",
]
BAD_TOKENS = re.compile(r"做|这个|一个|为|方程|集合|值域|不等式|对数|周期|曲线|向量|线段|全集|补集|条件|量词|根式|指数|反函数|零点|二分法|弧度|象限角|正角|正弦|余弦|正切|三角|有向|零|平行|相等|共线|制造|磁性|合金|稀土|元素|还包括|玻尔|得知|氧气|臭氧|二氧化氯|人们|制得|石膏|再利用|平衡|常数|金属|质子|质量数|子数|金刚石|腺嘌呤|胞嘧啶|下降趋势|大会|确定|技术|常用|镍|镝|钫|砹|镧|质荷比|范德华|辛烷|硫酸铜|黄铜矿|水合碳酸钠|次氯酸|氢化钠|高铁酸钠|过氧化钠|氧化亚铁|氧化铁|四氧化三铁|对抗|南瓜|果实|白色|正常|红眼|浅色|基因|条锈病|溶液|我们|熟悉|油酸|了解|选择性催化还原|替代|胸腺嘧啶|鸟嘌呤|尿嘧啶|硼|苯乙烯|阿尔德|投影|实部|棱柱|棱锥|球体|平面|属于|增函数|减函数|大师|直线|斜率|椭圆|焦点|符号|必然|均值|物体|弹簧|劲度|滑动|摩擦|作用力|深层|闪锌矿|方铅矿|酸钠|对于|强碱|弱酸|甲酸|碘化钾|硫氰化钾|甲醛|聚氯乙烯|三硝基甲苯|梯恩梯|乙醛|氰化氢|核糖|脱氧|年我国|国内生产总值|表面涂覆|有机光导体|像素|调幅|调频|把|是|中|边界|含量|结构|方式|现象|代谢|酶|呼吸|化学反应|分为|分子内|原子间|共价|反应后|反应前|体系|温度|计算|混合|气体|烧瓶|能层|能级|电子|排布|事实|定名|命名|一位|名叫|理论|下列|关于|遵循|最高|平均|单位|计量|距离|之比|作用时间|装置|位置|状态|规律|方法|系统|形式|方向")
PLAIN_BAD_PARTS = ["被", "则", "未", "除去", "鉴定", "阴极", "阳极", "出来", "还原", "反应的", "子有", "否还有", "多肽链"]
PLAIN_BAD_CODES = re.compile(r"^(Fe|OH|Ag|Cu|Na|Cl|K|Ca|Mg|Al|Zn|Hg|Pb|Au|Pt|NH4|SO4|NO3|CO3|PO4|HCO3|H|O|N|C|S|P|Si)\d*[+-]?$|^p[A-Z]")
SKIP_PREFIX = ("![", "<!--", "subject:", "book:", "section:", "pdfPage", "sourcePdf", "extractedAt")

VERIFIED = {
    ("化学", "可燃冰"): {"code": "CH₄·8H₂O", "note": "已按教材PDF p.65核实：原文作 CH₄·8H₂O，源 Markdown 的 8H2O 缺数字下标"},
    ("化学", "氮气"): {"code": "N₂", "note": "已按教材PDF p.81核实：原文作 N₂ 下标，源 Markdown 写作普通数字"},
    ("化学", "白磷"): {"code": "P₄", "note": "已按教材PDF p.81核实：原文作 P₄ 下标，源 Markdown 写作普通数字"},
    ("物理", "米每二次方秒"): {"code": "m/s²", "note": "已按教材PDF p.100核实：原文作 m/s²，源 Markdown 缺平方上标"},
    ("生物学", "秋水仙素"): {"code": "C₂₂H₂₅O₆N", "note": "已按教材PDF p.97核实：原文作 C₂₂H₂₅O₆N，源 Markdown 为普通数字"},
    ("生物学", "苏云金杆菌"): {"note": "已按教材PDF p.85核实：原文为拉丁学名 Bacillus thuringiensis（斜体），非普通英文词汇"},
    ("英语", "表语"): {"note": "已按教材PDF p.106核实：教材原文即 the predicative（带冠词）"},
    ("英语", "状语"): {"note": "已按教材PDF p.106核实：教材原文即 the adverbial（带冠词）"},
    ("英语", "急救电话"): {"note": "已按教材PDF p.110核实：教材原文即 an emergency call（带冠词）"},
}


def apply_verified(entries: dict) -> None:
    for entry in entries.values():
        fix = VERIFIED.get((entry["subject"], entry["term"]))
        if not fix:
            continue
        if "code" in fix:
            if entry["category"] == "standard-bilingual":
                entry["english"] = fix["code"]
            else:
                entry["code"] = fix["code"]
        entry["note"] = fix["note"]
        entry["status"] = "verified-source"
        entry["confidence"] = "A"


def rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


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


def clean_term(zh: str) -> str:
    parts = re.split(r"叫作|称为|简称|称作|名为|称|叫|是|做", zh)
    out = parts[-1].strip("与和跟及或的中上下内，。；：、 ")
    return out


def valid_plain_term(term: str, code: str) -> bool:
    if not (2 <= len(term) <= 8):
        return False
    if term in BAD_EXACT_TERMS or "的" in term:
        return False
    if not re.search(r"[aeiouAEIOU]", code) or re.search(r"\d", code):
        return False
    if code in BAD_CODES or any(part in term for part in BAD_TERM_PARTS):
        return False
    if any(part in term for part in BAD_PARTS) or BAD_TOKENS.search(term):
        return False
    if any(part in term for part in PLAIN_BAD_PARTS) or PLAIN_BAD_CODES.match(code):
        return False
    tokens = re.findall(r"[A-Za-z]+", code)
    if len(tokens) > 1 and any(token.isupper() for token in tokens):
        return False
    return True


def classify(code: str) -> str:
    if len(code) == 1 and code.isalpha():
        return "standard-symbol"
    if ABBR.match(code) and not re.search(r"\d", code):
        return "standard-abbreviation"
    if FORMULA.match(code):
        return "formula"
    if UNIT.match(code):
        return "standard-symbol"
    return "standard-bilingual"


def add_entry(entries: dict, key: str, entry: dict) -> None:
    if key in entries:
        source = entry["source"]
        if source not in entries[key]["sources"]:
            entries[key]["sources"].append(source)
    else:
        entry["sources"] = [entry.pop("source")]
        entries[key] = entry


def scan_markdown(entries: dict) -> None:
    if not MARKDOWN_ROOT.exists():
        return
    for md in sorted(MARKDOWN_ROOT.rglob("*.md")):
        text = md.read_text(encoding="utf-8")
        subject = frontmatter_subject(text) or md.parent.name
        page = 0
        for idx, line in enumerate(text.splitlines(), 1):
            if line.startswith("<!-- p."):
                page = int(re.search(r"p\.(\d+)", line).group(1))
                continue
            if line.startswith(SKIP_PREFIX):
                continue
            for match in ZH_PAREN.finditer(line):
                zh, code = match.group(1), match.group(2).strip()
                if not zh or not code or len(code) == 1:
                    continue
                if "." in code or re.match(r"^[A-Z]\.", code):
                    continue
                term = clean_term(zh)
                if not (2 <= len(term) <= 10):
                    continue
                if term in BAD_EXACT_TERMS or "的" in term or any(part in term for part in BAD_TERM_PARTS):
                    continue
                code_lower = code.lower().strip()
                if code_lower in BAD_CODES or re.match(r"^to\s", code_lower):
                    continue
                if any(part in term for part in BAD_PARTS) or BAD_TOKENS.search(term):
                    continue
                category = classify(code)
                if category == "standard-bilingual" and (re.search(r"\d", code) or (" " not in code and len(code) > 6)):
                    continue
                note = ""
                if category == "formula" and re.search(r"[A-Za-z][0-9]|[0-9][A-Za-z]", code):
                    note = "源文本数字/下标形态待按原页复核；规范下标可能需还原"
                elif term == "米每二次方秒":
                    note = "源文本缺平方上标；规范单位应为 m/s²，待按原页复核"
                elif code == "Bacillus thuringiensis":
                    note = "拉丁学名，不属于普通英文词汇"
                elif category == "standard-bilingual" and re.match(r"^(the|an|a)\s+", code):
                    note = "英文含句子冠词；规范词形待按语法术语复核"
                key = f"{subject}|{category}|{term}|{code}"
                entry = {
                    "schema": "workbench/academic-terms/v1",
                    "subject": subject,
                    "category": category,
                    "term": term,
                    "english": code if category == "standard-bilingual" else "",
                    "code": code if category != "standard-bilingual" else "",
                    "meaning": "",
                    "phonetic": "",
                    "status": "candidate-source",
                    "confidence": "B",
                    "note": note,
                    "source": {"file": rel(md), "line": idx, "page": page},
                }
                add_entry(entries, key, entry)
            for match in PLAIN_GLOSSARY.finditer(line):
                zh, code = match.group(1), match.group(2).strip()
                term = clean_term(zh)
                if not valid_plain_term(term, code):
                    continue
                category = classify(code)
                if category != "standard-bilingual":
                    continue
                note = ""
                if category == "formula" and re.search(r"[A-Za-z][0-9]|[0-9][A-Za-z]", code):
                    note = "源文本数字/下标形态待按原页复核；规范下标可能需还原"
                elif term == "米每二次方秒":
                    note = "源文本缺平方上标；规范单位应为 m/s²，待按原页复核"
                elif code == "Bacillus thuringiensis":
                    note = "拉丁学名，不属于普通英文词汇"
                elif category == "standard-bilingual" and re.match(r"^(the|an|a)\s+", code):
                    note = "英文含句子冠词；规范词形待按语法术语复核"
                key = f"{subject}|{category}|{term}|{code}"
                entry = {
                    "schema": "workbench/academic-terms/v1",
                    "subject": subject,
                    "category": category,
                    "term": term,
                    "english": code if category == "standard-bilingual" else "",
                    "code": code if category != "standard-bilingual" else "",
                    "meaning": "",
                    "phonetic": "",
                    "status": "candidate-source",
                    "confidence": "B",
                    "note": note,
                    "source": {"file": rel(md), "line": idx, "page": page},
                }
                add_entry(entries, key, entry)


def build() -> dict:
    entries: dict = {}
    scan_markdown(entries)
    apply_verified(entries)
    items = list(entries.values())
    by_category: dict[str, int] = {}
    by_subject: dict[str, int] = {}
    for item in items:
        by_category[item["category"]] = by_category.get(item["category"], 0) + 1
        by_subject[item["subject"]] = by_subject.get(item["subject"], 0) + 1
    payload = {
        "schema": "workbench/academic-terms/v1",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "stats": {"entries": len(items), "byCategory": by_category, "bySubject": by_subject},
        "entries": items,
    }
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    TERMS_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return payload


def load_payload() -> dict:
    if not TERMS_JSON.exists():
        return build()
    return json.loads(TERMS_JSON.read_text(encoding="utf-8"))


def lookup(query: str, subject: str, category: str) -> list[dict]:
    payload = load_payload()
    q = query.lower()
    result = []
    for item in payload["entries"]:
        if subject and item["subject"] != subject:
            continue
        if category and item["category"] != category:
            continue
        hay = " ".join(str(item.get(k, "")) for k in ("term", "english", "code", "meaning", "note")).lower()
        if q in hay:
            result.append(item)
    return result


def main() -> None:
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("build")
    lookup_parser = sub.add_parser("lookup")
    lookup_parser.add_argument("query")
    lookup_parser.add_argument("--subject", default="")
    lookup_parser.add_argument("--category", default="")
    args = parser.parse_args()

    if args.command == "build":
        payload = build()
        print(f"terms: {payload['stats']['entries']} entries")
        print(json.dumps(payload["stats"], ensure_ascii=False, indent=2))
    else:
        rows = lookup(args.query, args.subject, args.category)
        for row in rows:
            source = row["sources"][0]
            print(f"[{row['subject']}/{row['category']}] {row['term']} {row['english']} {row['code']}")
            if row["meaning"]:
                print(f"  释义：{row['meaning']}")
            if row["phonetic"]:
                print(f"  音标：{row['phonetic']}")
            print(f"  来源：{source['file']}:{source['line']}")
        print(f"matched: {len(rows)}")


if __name__ == "__main__":
    main()
