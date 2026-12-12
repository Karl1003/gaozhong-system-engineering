# -*- coding: utf-8 -*-
from __future__ import annotations
import re
import csv
import json
from pathlib import Path
from collections import Counter, defaultdict

ROOT = Path(__file__).resolve().parents[3] / "料" / "知识资产" / "教材Markdown拆分-v1"
CANON = ROOT / "01-按教材"
QA = ROOT / "99-校验"
OUT_MD = QA / "Markdown问题审计.md"
OUT_CSV = QA / "Markdown问题审计.csv"

from suspect_chars import ALLOWED_PYNYIN, SUSPICIOUS_RANGES, is_suspicious

def split_fm(text: str):
    if text.startswith("---\n"):
        end = text.find("\n---\n", 4)
        if end != -1:
            return text[:end + 5], text[end + 5:]
    return "", text

def fm_value(text: str, key: str) -> str:
    m = re.search(rf"^{re.escape(key)}:\s*(.*)$", text, re.M)
    return m.group(1).strip().strip('"') if m else ""

def is_english_word(line: str) -> bool:
    return re.search(r"[A-Za-z]{3,}", line) is not None

def is_cjk_line(line: str) -> bool:
    return any(0x4E00 <= ord(ch) <= 0x9FFF for ch in line)

records = []
char_counter = Counter()
examples: dict[str, list[tuple[str, str]]] = defaultdict(list)
link_missing = []
bad_tables = []
unbalanced = []
short_files = []
type_missing = defaultdict(list)
section_rows = []

for p in sorted(CANON.rglob("0[1-6]-*.md")):
    rel = p.relative_to(CANON).as_posix()
    parts = p.relative_to(CANON).parts
    subject, book, chapter, section = parts[:4]
    text = p.read_text(encoding="utf-8")
    fm, body = split_fm(text)
    lines = body.splitlines()
    suspicious_chars = 0
    suspicious_lines = []
    pure_garble_lines = []
    repeated_lines = []
    line_counter = Counter()
    pages = []
    bad_table = False
    for line in lines:
        m = re.match(r"<!-- page_src:\s*(\d+)\s*-->", line)
        if m:
            pages.append(int(m.group(1)))
        chars = [ch for ch in line if is_suspicious(ch)]
        suspicious_chars += len(chars)
        if chars:
            for ch in chars:
                char_counter[ch] += 1
        if len(chars) >= 3:
            suspicious_lines.append(line)
            if not is_cjk_line(line) and not is_english_word(line):
                pure_garble_lines.append(line)
        if len(chars) >= 2 and not is_cjk_line(line) and not is_english_word(line):
            pure_garble_lines.append(line)
        s = line.strip()
        if s:
            line_counter[s] += 1
    for line, n in line_counter.items():
        if n >= 3 and len(line) >= 8:
            repeated_lines.append((line, n))
    # Markdown 结构检查：括号成对计数在数学区间 [0,1)、化学式 (aq)、跨行公式上误报过高，
    # 只留两个真会破坏渲染的判据：代码围栏成对、正文误成链接 `](`。
    if body.count("```") % 2 != 0:
        unbalanced.append((rel, "code fence"))
    if re.search(r"\]\(", body):
        unbalanced.append((rel, "误链接 ]("))
    table_lines = [x for x in lines if x.strip().startswith("|")]
    if table_lines and not any(re.match(r"^\|[\s:|-]+\|$", x.strip()) for x in table_lines):
        bad_tables.append(rel)
        bad_table = True
    body_chars = len(re.sub(r"\s", "", body))
    if body_chars < 300:
        short_files.append((rel, body_chars, book, chapter, section))
    ctype = p.stem.split("-", 1)[1]
    records.append({
        "subject": subject, "book": book, "chapter": chapter, "section": section,
        "file": p.name, "rel": rel, "body_chars": body_chars,
        "suspicious_chars": suspicious_chars, "suspicious_lines": len(suspicious_lines),
        "pure_garble_lines": len(pure_garble_lines), "repeated_lines": len(repeated_lines),
        "first_page": min(pages) if pages else "", "last_page": max(pages) if pages else "",
        "bad_table": bad_table,
        "examples": (pure_garble_lines[:2] or suspicious_lines[:2]),
    })

# 按节汇总四类是否齐全
sec_groups = defaultdict(list)
for r in records:
    sec_groups[(r["subject"], r["book"], r["chapter"], r["section"])].append(r)
for key, rows in sec_groups.items():
    have = {r["file"].split("-", 1)[1] for r in rows}
    for ctype in ["知识正文", "例题与习题", "探究实践", "方法与资料", "小结复习", "附录"]:
        if ctype not in have:
            type_missing[key].append(ctype)

QA.mkdir(exist_ok=True)
with OUT_CSV.open("w", encoding="utf-8-sig", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=list(records[0].keys()))
    writer.writeheader()
    for r in records:
        row = {k: v for k, v in r.items() if k != "examples"}
        writer.writerow(row)

high = [r for r in records if r["suspicious_chars"] >= 20 or r["pure_garble_lines"] >= 2]
high.sort(key=lambda r: (r["suspicious_chars"], r["pure_garble_lines"]), reverse=True)
low = sorted(short_files, key=lambda x: x[1])

lines = [
    "# Markdown 问题审计",
    "",
    f"- 扫描内容文件：{len(records)}",
    f"- 可疑字符总数：{sum(r['suspicious_chars'] for r in records)}",
    f"- 可疑字符集中的文件：{len(high)}",
    f"- 短文本文件（<300 字）：{len(short_files)}",
    f"- 表格缺分隔行：{len(bad_tables)}",
    f"- 括号/代码围栏不平衡：{len(unbalanced)}",
    "",
    "## 高可疑文件",
    "",
    "| 教材 | 章/节 | 可疑字符 | 可疑行 | 纯乱码行 | 字数 | 页码 |",
    "| --- | --- | ---: | ---: | ---: | ---: | --- |",
]
for r in high[:80]:
    sec = f"{r['chapter']} / {r['section']}"
    lines.append(f"| {r['book']} | {sec} | {r['suspicious_chars']} | {r['suspicious_lines']} | {r['pure_garble_lines']} | {r['body_chars']} | p{r['first_page']}—p{r['last_page']} |")

lines += ["", "## 短文本文件", "", "| 文件 | 字数 | 教材 | 章节 |", "| --- | ---: | --- | --- |"]
for rel, n, book, chapter, section in low[:60]:
    lines.append(f"| `{rel}` | {n} | {book} | {chapter}/{section} |")

lines += ["", "## 高频可疑字符", "", "| 字符 | Unicode | 次数 |", "| --- | --- | ---: |"]
for ch, n in char_counter.most_common(50):
    lines.append(f"| {ch} | U+{ord(ch):04X} | {n} |")

if unbalanced:
    lines += ["", "## 结构不平衡", ""]
    for rel, kind in unbalanced[:30]:
        lines.append(f"- `{rel}`：{kind}")
if bad_tables:
    lines += ["", "## 表格缺分隔行", ""]
    for rel in bad_tables[:30]:
        lines.append(f"- `{rel}`")

OUT_MD.write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"records={len(records)} high={len(high)} short={len(short_files)} bad_tables={len(bad_tables)} unbalanced={len(unbalanced)}")
print(f"md={OUT_MD}")
print(f"csv={OUT_CSV}")
