# -*- coding: utf-8 -*-
"""按教材目录对齐：抽取目录条目，在正文中定位每个条目的 PDF 页。"""
from __future__ import annotations

import csv
import re
import sys
from pathlib import Path

LIB_DIR = Path(r"D:\高中系统工程\python-libs")
if LIB_DIR.exists():
    sys.path.insert(0, str(LIB_DIR))
import fitz  # type: ignore

import columns as COLS

BASE = Path(r"E:\高中系统工程\学业工作台\料\教材资产\教材PDF完整版")
OUT = Path(r"E:\高中系统工程\学业工作台\料\知识资产\教材Markdown拆分-v1\99-校验")

TARGETS = [
    ("数学", "数学", "数学-必修第一册（人教A版）.pdf"),
    ("物理", "物理", "物理-必修第一册.pdf"),
    ("化学", "化学", "化学-必修第一册.pdf"),
    ("生物", "生物学", "生物学-必修1-分子与细胞.pdf"),
    ("语文", "语文", "语文-必修上册.pdf"),
    ("英语", "英语", "英语-必修第一册.pdf"),
]

HEAD_PAT = re.compile(
    r"^(第[一二三四五六七八九十0-9]+章|第[一二三四五六七八九十0-9]+节|第[一二三四五六七八九十0-9]+单元"
    r"|绪言|小结|复习参考题|整理与提升|单元学习任务|课题研究|学生实验|索引|附录"
    r"|[0-9]+(\.[0-9]+)*\s*\S|\*)"
)
PAGE_ONLY = re.compile(r"^[0-9]{1,3}$")
DOTS = re.compile(r"[.…·]{2,}")


def norm(s: str) -> str:
    out = []
    for c in s:
        o = ord(c)
        if c == "\ue010":
            out.append(".")
        elif c == "\ue011":
            out.append("、")
        elif c == "\ue012":
            out.append(" ")
        elif o in (0xE000, 0xE5C6):
            continue
        elif 0xE000 <= o <= 0xF8FF:
            continue
        elif 0xFF01 <= o <= 0xFF5E:
            out.append(chr(o - 0xFEE0))
        elif o in (0x3000, 0x00A0, 0x2002, 0x2003):
            out.append(" ")
        else:
            out.append(c)
    return "".join(out)


def squash(s: str) -> str:
    return re.sub(r"[\s　]+", "", norm(s))


def toc_pages(doc) -> list[int]:
    picks = []
    for i in range(min(12, len(doc))):
        t = norm(doc[i].get_text("text"))
        score = t.count("…") + t.count("....") * 2
        head = squash(t)[:40]
        if "目录" in head or "CONTENTS" in t[:200].upper():
            score += 6
        chapters = len(re.findall(r"^第[一二三四五六七八九十0-9]+章", t, re.M))
        if chapters >= 2:
            score += chapters * 2
        if score >= 5:
            picks.append(i)
    if picks:
        lo, hi = picks[0], picks[-1]
        picks = list(range(lo, hi + 1))
        for extra in (hi + 1, hi + 2):
            if extra >= len(doc) or extra > 11:
                break
            t = norm(doc[extra].get_text("text"))
            lines = [x.strip() for x in t.splitlines() if x.strip()]
            if not lines:
                break
            numbered = sum(1 for line in lines if re.search(r"[^\d\s].*[0-9]{1,3}$", line))
            digits_only = sum(1 for line in lines if re.fullmatch(r"[0-9]{1,4}", line))
            cjk = sum(1 for c in t if "一" <= c <= "龥")
            if cjk < 100 or (numbered + digits_only) / len(lines) < 0.2:
                break
            picks.append(extra)
    return picks


BLOCK_CTX = {
    "方法导引", "研究与实践", "化学与职业", "实验活动", "资料卡片", "科学史话",
    "科学·技术·社会", "科学技术社会", "科学漫步", "思考与讨论", "探究", "练习与应用",
    "复习与提高", "复习参考题", "章小结", "小结", "整理与提升", "课题研究", "学生实验",
    "单元学习任务", "索引", "附录", "阅读与思考", "探究与发现", "信息技术应用",
    "数学建模", "生物科技进展", "与生物学有关的职业", "STSE", "探究与实践", "实验",
}


def is_junk(s: str) -> bool:
    for c in s:
        o = ord(c)
        if o in (0xE000, 0xE5C6) or 0xE000 <= o <= 0xF8FF:
            return True
    if "仅供个人学习" in s or "未经授权" in s or "ISBN" in s.upper() or "定价" in s:
        return True
    if re.fullmatch(r"[0-9#\s.%]+", s):
        return True
    return False


def entries_from_lines(lines: list[str]) -> list[tuple[str, str, str]]:
    items: list[tuple[str, str, str]] = []
    ctx = ""
    for i, raw in enumerate(lines):
        line = norm(raw).strip()
        if not line or set(line) <= set(".…· "):
            continue
        if is_junk(line):
            continue
        line = DOTS.sub(" ", line).strip()
        if not line:
            continue
        if line.startswith("●"):
            name = line.lstrip("● ").strip()
            num = ""
            m = re.match(r"^(.*?)\s*([0-9]{1,3})$", name)
            if m and len(m.group(1)) >= 2:
                name, num = m.group(1).strip(), m.group(2)
            if len(squash(name)) >= 2:
                items.append((name, num, ctx))
            continue
        m = re.match(r"^(.*?)\s+([0-9]{1,3})$", line)
        if m and len(m.group(1)) >= 2 and not re.search(r"[0-9]$", m.group(1)):
            head = m.group(1).strip()
            if squash(head) in BLOCK_CTX:
                ctx = squash(head)
                items.append((head, m.group(2), ctx))
            else:
                items.append((head, m.group(2), ""))
            continue
        if squash(line) in BLOCK_CTX:
            ctx = squash(line)
            nxt = ""
            for j in range(i + 1, min(i + 4, len(lines))):
                cand = DOTS.sub("", norm(lines[j])).strip()
                if not cand:
                    continue
                if PAGE_ONLY.match(cand):
                    nxt = cand
                break
            items.append((line, nxt, ctx))
            continue
        if line[0] in "（(—" and items:
            t, p, c = items[-1]
            items[-1] = (t + line, p, c)
            continue
        is_head = bool(HEAD_PAT.match(line))
        has_cjk = bool(re.search(r"[一-龥]", line))
        if is_head or (has_cjk and 2 <= len(line) <= 40):
            nxt = ""
            for j in range(i + 1, min(i + 4, len(lines))):
                cand = DOTS.sub("", norm(lines[j])).strip()
                if not cand:
                    continue
                if PAGE_ONLY.match(cand):
                    nxt = cand
                break
            if is_head:
                ctx = ""
                line2 = line
                m = re.match(r"^(.*?)([0-9]{1,3})$", line2)
                if m and m.group(2) and len(m.group(1)) >= 2 and not re.search(r"[0-9]$", m.group(1)):
                    items.append((m.group(1).strip(), m.group(2), ""))
                    continue
                items.append((line2, nxt, ""))
            elif nxt:
                items.append((line, nxt, ctx))
    return items


def parse_physics_block(lines: list[str]) -> list[tuple[str, str]]:
    titles, pages = [], []
    for raw in lines:
        line = norm(raw).strip()
        if not line or set(line) <= set(".…· "):
            continue
        if PAGE_ONLY.match(line):
            pages.append(line)
            continue
        if HEAD_PAT.match(line):
            titles.append(DOTS.sub(" ", line).strip())
    if titles and len(titles) == len(pages):
        return list(zip(titles, pages))
    return [(t, "") for t in titles]


def collect(doc, subject: str) -> tuple[list[tuple[str, str, str]], list[int]]:
    pages = toc_pages(doc)
    if not pages:
        return [], []
    lines: list[str] = []
    for i in pages:
        lines.extend(doc[i].get_text("text").splitlines())
    if subject == "物理":
        items = [(t, p, "") for t, p in parse_physics_block(lines)]
    else:
        items = entries_from_lines(lines)
    seen, out = set(), []
    for title, page, ctx in items:
        key = squash(title)
        if not key or (key, page) in seen:
            continue
        if PAGE_ONLY.match(key):
            continue
        if not HEAD_PAT.match(title) and not re.search(r"[一-龥]", title):
            continue
        if len(key) < 2:
            continue
        if key in ("目录", "CONTENTS") or re.fullmatch(r"[0-9]*目录", key):
            continue
        seen.add((key, page))
        out.append((title, page, ctx))
    return out, pages


def locate(doc, title: str, start: int) -> tuple[int, str]:
    key = squash(title)
    if len(key) < 2:
        return 0, ""
    for i in range(start, len(doc)):
        for line in doc[i].get_text("text").splitlines():
            s = squash(line)
            if not s:
                continue
            if s == key:
                return i + 1, "整行相等"
            if len(s) <= len(key) + 8 and s.startswith(key):
                return i + 1, "行首匹配"
    for i in range(start, len(doc)):
        if key in squash(doc[i].get_text("text")):
            return i + 1, "页内包含"
    return 0, "未找到"


def folio_offset(doc) -> tuple[int, int]:
    from collections import Counter
    offs = []
    for i in range(len(doc)):
        lines = [norm(x).strip() for x in doc[i].get_text("text").splitlines() if x.strip()]
        if not lines:
            continue
        cand = None
        for line in (lines[0], lines[-1]):
            m = re.match(r"^([0-9]{1,3})$", line)
            if m:
                cand = int(m.group(1))
                break
            m = re.search(r"([0-9]{1,3})$", line)
            if m and len(line) < 40:
                cand = int(m.group(1))
                break
        if cand is None:
            continue
        offs.append((i + 1) - cand)
    votes = Counter(offs)
    if not votes:
        return 0, 0
    off, n = votes.most_common(1)[0]
    return off, n


def infer_offset(pairs: list[tuple[int, int]]) -> tuple[int, int]:
    from collections import Counter
    votes = Counter(pdf - printed for printed, pdf in pairs if printed and pdf)
    if not votes:
        return 0, 0
    off, n = votes.most_common(1)[0]
    return off, n


def main() -> None:
    rows = []
    summary = []
    for subject, folder, name in TARGETS:
        pdf = BASE / folder / name
        if not pdf.exists():
            continue
        doc = fitz.open(pdf)
        items, pages = collect(doc, subject)
        start = (max(pages) + 1) if pages else 1
        cursor = start
        located = []
        for title, page, ctx in items:
            found, how = locate(doc, title, cursor)
            if found:
                cursor = found
            located.append((title, page, found, how, ctx))
        off_f, agree_f = folio_offset(doc)
        off_t, agree_t = infer_offset([(int(p), f) for _, p, f, _, _ in located if p and f])
        if agree_f >= 10:
            off = off_f
        elif agree_t >= 3:
            off = off_t
        else:
            off = off_f or off_t
        rows_local = []
        for idx, (title, page, found, how, ctx) in enumerate(located, start=1):
            if not found and page and off:
                found = int(page) + off
                how = "按页差推算"
            check = ""
            if found and 1 <= found <= len(doc):
                check = "含标题" if squash(title) in squash(doc[found - 1].get_text("text")) else "不含"
            typ, word = COLS.classify(subject, title)
            label = title
            if ctx and typ == "knowledge":
                t2, w2 = COLS.classify(subject, ctx)
                if t2 != "knowledge":
                    typ, word = t2, w2
                    label = f"{ctx}·{title}"
            rows_local.append({
                "学科": subject,
                "教材": pdf.stem,
                "序号": idx,
                "目录标题": label,
                "栏目": word,
                "六类": COLS.TYPES[typ],
                "目录页码": page,
                "PDF页": found or "",
                "命中方式": how,
                "页校验": check,
            })
        rows.extend(rows_local)
        hit = sum(1 for r in rows_local if r["页校验"] == "含标题")
        total = len(rows_local)
        summary.append((subject, pdf.name, pages, total, hit, off, agree_f, agree_t))
        print(f"{subject:4s} {pdf.name[:26]:28s} 目录页={pages} 条目={total} 有页={hit} 页差={off} 页眉一致={agree_f} 标题一致={agree_t}")
        doc.close()
    OUT.mkdir(parents=True, exist_ok=True)
    fields = ["学科", "教材", "序号", "目录标题", "栏目", "六类", "目录页码", "PDF页", "命中方式", "页校验"]
    with (OUT / "目录对齐.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)
    write_coverage(rows)
    print(f"写出 {OUT / '目录对齐.csv'}（{len(rows)} 行）")


def write_coverage(rows: list[dict]) -> None:
    books = []
    for r in rows:
        if r["教材"] not in books:
            books.append(r["教材"])
    lines = [
        "# 栏目覆盖 · 必修一",
        "",
        "> 目录条目按 `columns.py` 词表归类；页校验=该 PDF 页正文是否含条目标题原文。",
        "",
        "| 教材 | 知识正文 | 例题与习题 | 探究实践 | 方法与资料 | 小结复习 | 附录 | 合计 |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ]
    cov_rows = []
    for b in books:
        sub = [r for r in rows if r["教材"] == b]
        counts = {t: sum(1 for r in sub if r["六类"] == t) for t in COLS.TYPES.values()}
        lines.append(
            f"| {b} | {counts['知识正文']} | {counts['例题与习题']} | {counts['探究实践']} | "
            f"{counts['方法与资料']} | {counts['小结复习']} | {counts['附录']} | {len(sub)} |"
        )
        for t in COLS.TYPES.values():
            pages = [r["PDF页"] for r in sub if r["六类"] == t and r["PDF页"]]
            cov_rows.append({
                "教材": b,
                "六类": t,
                "条数": counts[t],
                "首个PDF页": pages[0] if pages else "",
                "有页数": len(pages),
            })
    (OUT / "栏目覆盖.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    with (OUT / "栏目覆盖.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["教材", "六类", "条数", "首个PDF页", "有页数"])
        w.writeheader()
        w.writerows(cov_rows)


def refresh_column_index() -> None:
    """目录一变，栏目索引必须跟着重算，否则索引用的是上一轮的页区间。"""
    try:
        import column_index
    except Exception as exc:
        print(f"[warn] column_index 未执行：{exc}")
        return
    column_index.main()


if __name__ == "__main__":
    main()
    refresh_column_index()

