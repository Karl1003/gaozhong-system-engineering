# -*- coding: utf-8 -*-
"""生成每本书的 00-栏目索引.md：目录条目（来自 目录对齐.csv）× 章节页区间（来自 拆分清单.csv）。"""
from __future__ import annotations

import csv
from collections import defaultdict
from pathlib import Path

import columns as COLS

ROOT = Path(__file__).resolve().parents[4]
OUT = ROOT / "学业工作台" / "料" / "知识资产" / "教材Markdown拆分-v1"
QA = OUT / "99-校验"
CANON = OUT / "01-按教材"

FILE_OF = {
    "knowledge": "01-知识正文.md",
    "exercise": "02-例题与习题.md",
    "inquiry": "03-探究实践.md",
    "resource": "04-方法与资料.md",
    "summary": "05-小结复习.md",
    "appendix": "06-附录.md",
}
TYPE_KEYS = {v: k for k, v in COLS.TYPES.items()}


def read_rows(path: Path) -> list[dict]:
    if not path.exists():
        return []
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def build_sections(rows: list[dict]) -> dict[tuple[str, str], list[dict]]:
    out: dict[tuple[str, str], list[dict]] = defaultdict(list)
    for r in rows:
        try:
            start = int(r["起始PDF页"])
            end = int(r["结束PDF页"])
        except (KeyError, ValueError):
            continue
        out[(r["学科"], r["教材"])].append({
            "chapter": r.get("章", ""),
            "section": r.get("节", ""),
            "start": start,
            "end": end,
        })
    for v in out.values():
        v.sort(key=lambda s: s["start"])
    return out


def section_at(sections: list[dict], page: int) -> dict | None:
    for s in sections:
        if s["start"] <= page <= s["end"]:
            return s
    return None


def book_dir_of(subject: str, book: str) -> Path | None:
    d = CANON / subject / book
    return d if d.exists() else None


def cap(s: str, n: int = 46) -> str:
    s = s.strip()
    return s if len(s) <= n else s[:n] + "…"


def norm(s: str) -> str:
    return "".join(s.split()).replace("　", "")


def section_dirs(bdir: Path) -> dict[tuple[str, str], str]:
    out: dict[tuple[str, str], str] = {}
    for idx in bdir.glob("*/[0-9][0-9]-*/00-章节索引.md"):
        try:
            head = idx.read_text(encoding="utf-8").splitlines()[0]
        except (OSError, IndexError):
            continue
        if not head.startswith("# ") or " / " not in head:
            continue
        chapter, section = head[2:].split(" / ", 1)
        out[(norm(chapter), norm(section))] = idx.relative_to(bdir).as_posix()
    return out


def book_offset(toc_rows: list[dict]) -> int | None:
    diffs = []
    for r in toc_rows:
        p, q = str(r.get("PDF页", "")), str(r.get("目录页码", ""))
        if p.isdigit() and q.isdigit():
            diffs.append(int(p) - int(q))
    if not diffs:
        return None
    diffs.sort()
    return diffs[len(diffs) // 2]


def write_one(
    subject: str,
    book: str,
    sections: list[dict],
    toc_rows: list[dict],
    dirs: dict[tuple[str, str], str] | None = None,
) -> int:
    bdir = book_dir_of(subject, book)
    if bdir is None:
        return 0
    dirs = dirs if dirs is not None else section_dirs(bdir)
    words: dict[str, str] = {}
    for w, t in COLS.words_of(subject):
        words.setdefault(w, t)
    groups: dict[str, list[dict]] = defaultdict(list)
    for r in toc_rows:
        w = (r.get("栏目") or "").strip()
        if not w:
            continue
        typ = TYPE_KEYS.get(r.get("六类", ""), "knowledge")
        groups[w].append({
            "title": r.get("目录标题", ""),
            "page": str(r.get("PDF页", "") or ""),
            "printed": str(r.get("目录页码", "") or ""),
            "type": typ,
        })
    offset = book_offset(toc_rows)
    for items in groups.values():
        for it in items:
            if not it["page"].isdigit() and it["printed"].isdigit() and offset is not None:
                it["page"] = str(int(it["printed"]) + offset)
                it["estimated"] = "1"
    order = {t: i for i, t in enumerate(COLS.TYPES)}
    rows_out = []
    for w, items in groups.items():
        typ = items[0]["type"]
        pts = [it for it in items if str(it["page"]).isdigit()]
        use = pts if pts else items[:1]
        if pts:
            use = [it for it in pts if norm(it["title"]) != norm(w)] or pts
        rows_out.append((w, typ, use))
    rows_out.sort(key=lambda kv: (order.get(kv[1], 99), -len(kv[0])))

    lines = [
        "# 栏目定位",
        "",
        f"> 依据 `columns.py` 的{subject}词表。目录条目取自 `99-校验/目录对齐.csv`，正文位置按 `99-校验/拆分清单.csv` 的章节页区间反查。",
        "> 正文标题是图形、文字层无字的栏目，只能按 PDF 页翻原文，位置列为空。",
        "",
        "| 六类 | 栏目 | 目录条目 | PDF 页 | 正文位置 |",
        "| --- | --- | --- | ---: | --- |",
    ]
    for w, typ, items in rows_out:
        for it in items:
            page = str(it["page"] or "")
            est = "≈" if it.get("estimated") else ""
            where = "—"
            if page.isdigit():
                sec = section_at(sections, int(page))
                if sec:
                    key = (norm(sec["chapter"]), norm(sec["section"]))
                    rel = dirs.get(key)
                    if rel:
                        base = Path(rel).parent
                        fname = FILE_OF.get(it["type"], "01-知识正文.md")
                        target = base / fname
                        note = ""
                        if not (bdir / target).exists():
                            target = base / "01-知识正文.md"
                            note = "（标题为图形，正文并入知识正文）"
                            if not (bdir / target).exists():
                                target = base / "00-章节索引.md"
                                note = "（该节无正文文件）"
                        link = str(target).replace("\\", "/")
                        where = f"[{cap(sec['section'], 24)}](<{link}>){note}"
                    else:
                        where = "章节目录未对上"
                else:
                    where = "页未落入任何节"
            lines.append(f"| {COLS.TYPES[typ]} | {w} | {cap(it['title'])} | {est}{page} | {where} |")
    if not rows_out:
        lines.append("| — | 未命中 | — | — | — |")
    lines += [
        "",
        "## 词表全集",
        "",
        "| 栏目 | 六类 | 本书是否出现 |",
        "| --- | --- | --- |",
    ]
    for w, t in COLS.words_of(subject):
        mark = "有" if w in groups else ""
        lines.append(f"| {w} | {COLS.TYPES[t]} | {mark} |")
    lines.append("")
    (bdir / "00-栏目索引.md").write_text("\n".join(lines), encoding="utf-8")
    return 1


LINK_LINE = "- 栏目定位：[00-栏目索引](<00-栏目索引.md>)"


def sync_toc_link(bdir: Path) -> None:
    toc = bdir / "00-目录.md"
    if not toc.exists():
        return
    text = toc.read_text(encoding="utf-8")
    lines = [l for l in text.split("\n") if not l.startswith("- 栏目定位：")]
    has_index = (bdir / "00-栏目索引.md").exists()
    if has_index:
        try:
            at = lines.index("| 章 | 节 | 起始页 | 结束页 | 文件 |")
        except ValueError:
            at = None
        if at is None:
            lines += ["", LINK_LINE]
        else:
            lines[at:at] = [LINK_LINE, ""]
    toc.write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    toc = read_rows(QA / "目录对齐.csv")
    secs = build_sections(read_rows(QA / "拆分清单.csv"))
    by_book: dict[tuple[str, str], list[dict]] = defaultdict(list)
    for r in toc:
        by_book[(r["学科"], r["教材"])].append(r)
    n = 0
    for (subject, book), rows in by_book.items():
        n += write_one(subject, book, secs.get((subject, book), []), rows)
    for bdir in CANON.glob("*/*"):
        if bdir.is_dir():
            sync_toc_link(bdir)
    print(f"写出 {n} 本书的 00-栏目索引.md，已同步 00-目录.md 入口")


if __name__ == "__main__":
    main()
