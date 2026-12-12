# -*- coding: utf-8 -*-
"""
修复教材拆分 Markdown 的“可读性”问题：
- 加 Obsidian frontmatter（subject/book/chapter/section/type/page/source）
- 把 `## PDF pN` 改成引用块，避免每页都进大纲
- 删除重复页眉/页脚/书名/章名/节名
- 清理不可见 PUA 字符
- 数学/物理/化学文件加“公式与图需回原 PDF”提示
- 保持 `<!-- page_src: N -->` 便于回链

不试图伪造公式或补图；只修 Markdown 结构和文本噪声。
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3] / "料" / "知识资产" / "教材Markdown拆分-v1"
CANON = ROOT / "01-按教材"
WARN_SUBJECTS = {"数学", "物理", "化学"}

TYPE_NAMES = {
    "01-知识正文.md": "知识正文",
    "02-例题与习题.md": "例题与习题",
    "03-探究实践.md": "探究实践",
    "04-方法与资料.md": "方法与资料",
    "05-小结复习.md": "小结复习",
    "06-附录.md": "附录",
}

PUA_MAP = {
    "\ue010": ".",
    "\ue011": "、",
    "\ue012": "",
    "\ue5c6": "",
}

# PDF 自定义字体把数学斜体字母映射成这些 CJK 字符；只映射高置信度字符
MATH_GLYPH_MAP = {
    "犃": "A", "犅": "B", "犆": "C", "犇": "D", "犈": "E", "犉": "F",
    "犌": "G", "犎": "H", "犐": "I", "犑": "J", "犓": "K", "犔": "L",
    "犕": "M", "犖": "N", "犗": "O", "犘": "P", "犙": "Q", "犚": "R",
    "犛": "S", "犜": "T", "犝": "U", "犞": "V", "犠": "W", "犡": "X",
    "犢": "Y", "犣": "Z",
    "犪": "a", "犫": "b", "犮": "c", "犱": "d", "犲": "e", "犳": "f",
    "犵": "g", "犺": "h", "犻": "i", "犼": "j", "犽": "k", "犾": "l",
    "犿": "m", "狀": "n", "狆": "p", "狇": "q", "狓": "x", "狔": "y", "狕": "z",
}


def strip_num_prefix(name: str) -> str:
    return re.sub(r"^\d+-", "", name)


def yaml_str(s: str) -> str:
    return json.dumps(s, ensure_ascii=False)


def split_frontmatter(text: str) -> tuple[str, str]:
    if text.startswith("---\n"):
        end = text.find("\n---\n", 4)
        if end != -1:
            return text[: end + 5], text[end + 5 :]
    return "", text


def get_meta(lines: list[str]) -> dict:
    meta = {"source": "", "page_start": 0, "page_end": 0}
    for line in lines[:20]:
        m = re.search(r"来源：`([^`]+)`", line)
        if m:
            meta["source"] = m.group(1)
        m = re.search(r"页码：PDF p(\d+)[—\-~至]+p?(\d+)", line)
        if m:
            meta["page_start"], meta["page_end"] = int(m.group(1)), int(m.group(2))
    return meta


def clean_line(line: str) -> str:
    # PDF 字体编码偶尔把控制字符带进正文，Obsidian 会显示成不可见/乱码
    line = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", line)
    for k, v in PUA_MAP.items():
        line = line.replace(k, v)
    for k, v in MATH_GLYPH_MAP.items():
        line = line.replace(k, v)
    # 其余不可见 PUA 直接去掉，避免 Obsidian 里出现豆腐块/空字符
    line = re.sub(r"[\ue000-\uf8ff]", "", line)
    return line.rstrip()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--book", default=None, help="只修书名包含该关键词的教材")
    args = ap.parse_args()

    changed = 0
    removed_headers = 0
    page_headings = 0
    pua_files = 0

    for p in CANON.rglob("*.md"):
        if p.name not in TYPE_NAMES:
            continue
        if args.book and args.book not in str(p):
            continue

        rel = p.relative_to(CANON)
        if len(rel.parts) != 5:
            continue
        subject, book, chapter_dir, section_dir, _ = rel.parts
        chapter = clean_line(strip_num_prefix(chapter_dir))
        section = clean_line(strip_num_prefix(section_dir))
        ctype = TYPE_NAMES[p.name]

        old = p.read_text(encoding="utf-8")
        old_fm, body = split_frontmatter(old)
        lines = body.splitlines()

        # 找正文起点
        start = 0
        for i, line in enumerate(lines):
            if line.startswith("<!-- page_src:") or line.startswith("## PDF p"):
                start = i
                break
        header = lines[:start]
        body_lines = lines[start:]
        meta = get_meta(header)

        # 页眉/页脚候选
        book_core = re.sub(r"（[^）]*）|\([^)]*\)", "", book).strip()
        candidates = {
            book, book_core, chapter, section, ctype,
            re.sub(r"^第[一二三四五六七八九十百零〇0-9]+[章单元]\s*", "", chapter),
            re.sub(r"^第[一二三四五六七八九十百零〇0-9]+节\s*", "", section),
            re.sub(r"\d{1,3}$", "", section).strip(),
        }
        # 常见书名页眉
        for s in list(candidates):
            if s:
                candidates.add(s.replace(" ", ""))
        candidates |= {
            "高中物理必修第一册", "高中物理必修第二册", "高中物理必修第三册",
            "语文 必修上册", "语文 必修下册",
            "英语 必修第一册", "英语 必修第二册", "英语 必修第三册",
            "化学 必修第一册", "化学 必修第二册",
        }
        candidates = {c for c in candidates if c and len(c) >= 3}

        out: list[str] = []
        current_page = 0
        seen_page = False
        for line in body_lines:
            # 页码锚点
            m = re.match(r"<!-- page_src:\s*(\d+)\s*-->", line)
            if m:
                current_page = int(m.group(1))
                out.append(line)
                continue

            # 页标题：改成引用块，不进大纲
            m = re.match(r"^##\s*PDF\s*p(\d+)\s*$", line)
            if m:
                page_headings += 1
                out.append(f"> **PDF p{m.group(1)}**")
                out.append("")
                continue

            s = clean_line(line)
            if not s.strip():
                if out and out[-1] != "":
                    out.append("")
                continue

            # 删除重复页眉/页脚
            norm = re.sub(r"\s+", "", s)
            if norm in {re.sub(r"\s+", "", c) for c in candidates}:
                removed_headers += 1
                continue
            # 只去掉纯章/节/单元名，不动正文
            if re.fullmatch(r"第[一二三四五六七八九十百零〇0-9]+[章单元]", s):
                removed_headers += 1
                continue
            if re.fullmatch(r"第[一二三四五六七八九十百零〇0-9]+节", s):
                removed_headers += 1
                continue
            if re.fullmatch(r"[\d\s\-–—·.]+", s):
                removed_headers += 1
                continue

            out.append(s)

        # 压缩空行
        cleaned: list[str] = []
        for line in out:
            if line == "" and cleaned and cleaned[-1] == "":
                continue
            cleaned.append(line)
        while cleaned and cleaned[0] == "":
            cleaned.pop(0)
        while cleaned and cleaned[-1] == "":
            cleaned.pop()

        if any("\ue000" <= ch <= "\uf8ff" for ch in "".join(cleaned)):
            pua_files += 1

        fm = [
            "---",
            f"title: {yaml_str(f'{chapter} / {section} · {ctype}')}",
            f"subject: {yaml_str(subject)}",
            f"book: {yaml_str(book)}",
            f"chapter: {yaml_str(chapter)}",
            f"section: {yaml_str(section)}",
            f"content_type: {yaml_str(ctype)}",
            f"page_start: {meta['page_start']}",
            f"page_end: {meta['page_end']}",
            f"source_pdf: {yaml_str(meta['source'])}",
            "tags:",
            "  - 教材",
            f"  - {yaml_str(subject)}",
            f"  - {yaml_str(ctype)}",
            "---",
            "",
        ]

        title = f"# {chapter} / {section} · {ctype}"
        warning = []
        if subject in WARN_SUBJECTS:
            warning = [
                "> [!warning] 公式与图",
                f"> 本文件由 PDF 文本层抽取；常见斜体字母已转 ASCII，但分式、上下标、根号、图仍可能失真。请对照 `source_pdf` 的 p{meta['page_start']}—p{meta['page_end']}。",
                "",
            ]

        new_text = "\n".join(fm + [title, ""] + warning + cleaned) + "\n"
        if new_text != old:
            p.write_text(new_text, encoding="utf-8")
            changed += 1

    print(f"修复文件：{changed}")
    print(f"移除重复页眉/页脚：{removed_headers}")
    print(f"转换页标题：{page_headings}")
    print(f"仍含 PUA 的文件：{pua_files}")


if __name__ == "__main__":
    main()
