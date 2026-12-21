#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从数学、语文教材 Markdown 抽取中文单语术语候选，只留来源与原文摘录，不补释义。"""
import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
MARKDOWN_ROOT = ROOT / "学业工作台" / "料" / "教材资产" / "markdown"
ASSET_DIR = Path(__file__).resolve().parents[1] / "assets"
OUT = ASSET_DIR / "zh-candidates.json"

PAT_AFTER = re.compile(r"(?:叫做|称为|称作|统称为|简称(?:为|成)?)([\u4e00-\u9fa5]{2,10})")
PAT_BEFORE = re.compile(r"([\u4e00-\u9fa5]{2,10})(?:是指|定义为)")
MATH_BAD = re.compile(r"^(?:为|做|作|这|那|我|它|其|的|是|和|与|或|把|被|将|就|也|都|能|可|会|有|没有|什么|这样|这种|上述|下列|一个|一种)|(?:的|了|呢|吧|吗|就|也|都|又|再|才|便|即|则|而|且|并|及|等)$")
MATH_EXACT_REJECT = {"一元", "函数", "分别", "多面", "全称量", "不放回简", "指数增", "斐波那", "机关通常", "并把随机事件", "相应于焦点", "过点", "造父", "正数", "曲线", "直线", "平面", "平均高温"}
ZH_SUFFIX = re.compile(r"(?:法|义|学|说|体|论|度|性|式|观|手法|方式|结构|风格|主义|现象|特征|意象|体裁|修辞|引申|更替|分野|意象)$")
ZH_BAD = re.compile(r"^(?:这|那|它|其|我|你|他|她|我们|你们|他们|一个|一种|这样|这种|上述|下列|什么|例如|如果|因为|所以|但是|不过|而且|并且|以及|或者|还是|就是|也是|都是|只是|不是|没有|可以|能够|应该|必须|已经|曾经|正在|将要|这个|那个|这些|那些|有人|人们|大家|自己|彼此)")
PHOTO_PREFIX = ("![", "<!--", "subject:", "book:", "section:", "pdfPage", "pdfPageStart", "pdfPageEnd", "sourcePdf", "extractedAt", "|", "[^", "---")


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


def accept(subject: str, term: str) -> bool:
    if not (2 <= len(term) <= 8):
        return False
    if subject == "数学":
        return term not in MATH_EXACT_REJECT and not MATH_BAD.search(term) and "的" not in term
    if term in {"访谈法", "词义的引申", "词义的更替", "浑天说"}:
        return True
    return bool(ZH_SUFFIX.search(term)) and not ZH_BAD.search(term) and "的" not in term


def excerpt(line: str, start: int, end: int) -> str:
    left = max(0, start - 28)
    right = min(len(line), end + 28)
    return line[left:right].strip()


def scan() -> list[dict]:
    entries: dict[str, dict] = {}
    for subject in ("数学", "语文"):
        base = MARKDOWN_ROOT / subject
        if not base.exists():
            continue
        for md in sorted(base.rglob("*.md")):
            text = md.read_text(encoding="utf-8")
            if frontmatter_subject(text) != subject:
                continue
            page = 0
            for lineno, line in enumerate(text.splitlines(), 1):
                if line.startswith("<!-- p."):
                    m = re.search(r"p\.(\d+)", line)
                    if m:
                        page = int(m.group(1))
                    continue
                if line.startswith(PHOTO_PREFIX):
                    continue
                for pat in (PAT_AFTER, PAT_BEFORE):
                    for m in pat.finditer(line):
                        term = m.group(1).strip("为成")
                        if not accept(subject, term):
                            continue
                        key = f"{subject}|{term}"
                        source = {
                            "file": rel(md),
                            "line": lineno,
                            "page": page,
                            "excerpt": excerpt(line, m.start(), m.end()),
                        }
                        if key not in entries:
                            entries[key] = {
                                "subject": subject,
                                "term": term,
                                "status": "candidate-source",
                                "confidence": "C",
                                "sources": [source],
                            }
                        elif len(entries[key]["sources"]) < 3 and source not in entries[key]["sources"]:
                            entries[key]["sources"].append(source)
    return sorted(entries.values(), key=lambda x: (x["subject"], x["term"]))


def main() -> None:
    items = scan()
    by_subject: dict[str, int] = {}
    for item in items:
        by_subject[item["subject"]] = by_subject.get(item["subject"], 0) + 1
    payload = {
        "schema": "workbench/academic-zh-candidates/v1",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "note": "仅抽取教材定义句中的中文单语术语候选；confidence=C，未逐条回看原页，不并入 terms.json 终稿。",
        "stats": {"entries": len(items), "bySubject": by_subject},
        "entries": items,
    }
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"zh candidates: {len(items)}", by_subject)


if __name__ == "__main__":
    main()