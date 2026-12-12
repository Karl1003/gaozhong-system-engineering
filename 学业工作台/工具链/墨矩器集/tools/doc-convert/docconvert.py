#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Local document -> Markdown converter used by the MoJu toolbox.

Why this exists (and what it borrows):
- PyMuPDF4LLM's useful idea: page-aware PDF extraction. We keep page anchors and
  export a full-page image for every PDF page, so figures/formulas never vanish.
- anydoc's useful idea: one router for many input formats. We route PDF / DOCX /
  PPTX / EPUB / HTML / CSV / TSV / MD / TXT / images to dedicated converters.
- MinerU's useful idea: OCR is a fallback, not the default. Digital text wins;
  scanned pages use RapidOCR; every OCR page keeps its original image.
- Pandoc's useful idea: preserve headings, tables and lists instead of dumping
  plain text. DOCX/PPTX use their native structure; OMML equations are flagged
  rather than silently flattened.

CLI:
  python docconvert.py --input "a.pdf" --outdir "out" --anchor both --ocr auto
Writes <stem>.md, assets/<stem>/, <stem>.zip, and result.json in --outdir.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import re
import shutil
import sys
import time
import zipfile
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from ocr_engine import clean_markdown, classify_page, ocr_page_lines, text_layer_markdown  # noqa: E402

import fitz  # PyMuPDF


SOURCE_LABEL = ""


def q(value: Any) -> str:
    return json.dumps("" if value is None else str(value), ensure_ascii=False)


def safe_stem(name: str) -> str:
    stem = Path(name).stem.strip() or "document"
    return re.sub(r"[^\w\u4e00-\u9fff.\-]+", "_", stem).strip("_") or "document"


def anchor_block(number: int, mode: str) -> list[str]:
    if mode == "html":
        return [f'<a id="p{number}"></a>']
    if mode == "comment":
        return [f"<!-- page: {number} -->"]
    return [f"<!-- page: {number} -->", f'<a id="p{number}"></a>']


def md_table(rows: list[list[str]], header: bool = True) -> str:
    if not rows:
        return ""
    width = max(len(row) for row in rows)
    rows = [row + [""] * (width - len(row)) for row in rows]
    def cell(value: str) -> str:
        return str(value or "").replace("|", "\\|").replace("\n", "<br>").strip()
    lines = []
    for index, row in enumerate(rows):
        lines.append("| " + " | ".join(cell(value) for value in row) + " |")
        if index == 0 and header:
            lines.append("| " + " | ".join("---" for _ in range(width)) + " |")
    return "\n".join(lines)


def read_text(path: Path) -> str:
    for encoding in ("utf-8-sig", "utf-8", "gb18030", "gbk"):
        try:
            return path.read_text(encoding=encoding)
        except UnicodeDecodeError:
            continue
    return path.read_text(encoding="utf-8", errors="replace")


def bundle(outdir: Path, stem: str, md_path: Path, assets_dir: Path) -> Path:
    zip_path = outdir / f"{stem}.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.write(md_path, md_path.name)
        if assets_dir.exists():
            for file in sorted(assets_dir.rglob("*")):
                if file.is_file():
                    zf.write(file, file.relative_to(outdir).as_posix())
    return zip_path


def frontmatter(title: str, source: Path, pages: int | None, engine: str, extra: dict[str, Any] | None = None) -> str:
    display_source = SOURCE_LABEL or source.resolve().as_posix()
    lines = [
        "---",
        f"title: {q(title)}",
        f"source_file: {q(display_source)}",
        f"source_pages: {pages if pages is not None else 'null'}",
        f"converted_at: \"{time.strftime('%Y-%m-%d')}\"",
        f"converter: {q(engine)}",
        'status: "draft"',
    ]
    for key, value in (extra or {}).items():
        if isinstance(value, bool):
            lines.append(f"{key}: {'true' if value else 'false'}")
        elif isinstance(value, (int, float)):
            lines.append(f"{key}: {value}")
        elif isinstance(value, list):
            lines.append(f"{key}: {json.dumps(value, ensure_ascii=False)}")
        else:
            lines.append(f"{key}: {q(value)}")
    lines += ["---", ""]
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# PDF
# ---------------------------------------------------------------------------

def pdf_toc_markdown(doc, page_count: int) -> str:
    """Render the PDF outline as a small, clickable TOC when the file has one.

    Exam scans usually have no outline, so this returns "" and adds no noise.
    Comment-only anchors have no HTML id, so a clickable TOC is skipped there.
    """
    try:
        toc = doc.get_toc(simple=True) or []
    except Exception:  # noqa: BLE001
        return ""
    entries = []
    for level, title, page in toc:
        clean = str(title or "").strip()
        if not clean or not isinstance(page, int) or not (1 <= page <= page_count):
            continue
        depth = min(3, max(0, int(level) - 1))
        label = clean.replace("[", "\\[").replace("]", "\\]")
        entries.append("  " * depth + f"- [{label}](#p{page})")
    if not entries:
        return ""
    return "## 目录\n\n" + "\n".join(entries) + "\n\n"


def convert_pdf(path: Path, outdir: Path, stem: str, args) -> dict[str, Any]:
    doc = fitz.open(str(path))
    if doc.needs_pass:
        raise RuntimeError("PDF 已加密，请先解密再转换")
    pages = doc.page_count
    assets_dir = outdir / "assets" / stem
    assets_dir.mkdir(parents=True, exist_ok=True)
    warnings: list[str] = []
    page_texts: list[str] = []
    kinds: list[str] = []

    for index, page in enumerate(doc):
        raw = page.get_text("text") or ""
        kind = classify_page(len(raw.strip()))
        kinds.append(kind)
        if kind == "text":
            text = text_layer_markdown(page)
        elif args.ocr == "off":
            text = text_layer_markdown(page)
            if not text:
                warnings.append(f"第 {index + 1} 页无文字层，且 OCR 已关闭")
                text = "> 本页为扫描页，OCR 已关闭；请对照上方原页图或重新开启 OCR。"
        else:
            lines = ocr_page_lines(page, dpi=120)
            text = "\n".join(lines) or text_layer_markdown(page)
            if not text:
                warnings.append(f"第 {index + 1} 页没有识别出文字")
                text = "> 本页未识别出文字，请对照上方原页图。"
        page_texts.append(clean_markdown(text, exam=False))

    short_lines = {}
    for text in page_texts:
        for line in text.split("\n"):
            if 0 < len(line) <= 30:
                short_lines[line] = short_lines.get(line, 0) + 1
    repeated = {line for line, count in short_lines.items() if count >= max(3, pages // 2)}
    for i in range(1, len(page_texts)):
        page_texts[i] = "\n".join(line for line in page_texts[i].split("\n") if line.strip() not in repeated).strip()

    body: list[str] = []
    for index, page in enumerate(doc):
        number = index + 1
        body += anchor_block(number, args.anchor)
        if args.page_images:
            image_path = assets_dir / f"p{number:03d}-page.png"
            pix = page.get_pixmap(matrix=fitz.Matrix(144 / 72.0, 144 / 72.0), alpha=False)
            pix.save(str(image_path))
            body += ["", f"![第 {number} 页原页]({image_path.relative_to(outdir).as_posix()})"]
        body += ["", page_texts[index], "", "---", ""]
    toc_md = pdf_toc_markdown(doc, pages) if args.anchor != "comment" else ""
    doc.close()

    title = args.title.strip() or stem.replace("_", " ")
    md = frontmatter(title, path, pages, "PyMuPDF 2.1 + RapidOCR 1.4.4", {
        "ocr": args.ocr != "off" and any(kind in {"scan", "mixed"} for kind in kinds),
        "ocr_engine": "RapidOCR 1.4.4 (120dpi) / PyMuPDF text layer",
        "anchor_style": args.anchor,
    })
    md += f"# {title}\n\n"
    md += "> 本文件由本地转换器生成：数字页保留文字层，扫描/混合页使用 OCR；每页保留原页图，公式、图表和题号请对照原图校对。\n\n"
    if toc_md:
        md += toc_md
    md += "\n".join(body)
    return {
        "markdown": md,
        "pages": pages,
        "anchors": sum(1 for _ in re.finditer(r"<!--\s*page:\s*\d+\s*-->", md)) if args.anchor != "html" else sum(1 for _ in re.finditer(r'<a id="p\d+"></a>', md)),
        "kinds": kinds,
        "warnings": warnings,
        "assets_dir": assets_dir,
    }


# ---------------------------------------------------------------------------
# DOCX
# ---------------------------------------------------------------------------

M_NS = "http://schemas.openxmlformats.org/officeDocument/2006/math"


def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1] if "}" in tag else tag


def _m_child(el, name: str):
    for child in el.iterchildren():
        if _local(child.tag) == name:
            return child
    return None


def omml_latex(el) -> str:
    """Small, conservative OMML -> LaTeX renderer.

    It covers the structures common in high-school math papers: runs, fractions,
    superscripts/subscripts, radicals, delimiters and n-ary operators. Unknown
    structures fall back to their text content instead of disappearing.
    """
    if el is None:
        return ""
    tag = _local(el.tag)
    if tag in {"oMath", "oMathPara", "e", "num", "den", "sup", "sub", "deg", "fName"}:
        return "".join(omml_latex(child) for child in el.iterchildren())
    if tag == "r":
        return "".join((node.text or "") for node in el.iter() if _local(node.tag) == "t")
    if tag == "t":
        return el.text or ""
    if tag == "f":
        return "\\frac{" + omml_latex(_m_child(el, "num")) + "}{" + omml_latex(_m_child(el, "den")) + "}"
    if tag == "sSup":
        return "{" + omml_latex(_m_child(el, "e")) + "}^{" + omml_latex(_m_child(el, "sup")) + "}"
    if tag == "sSub":
        return "{" + omml_latex(_m_child(el, "e")) + "}_{" + omml_latex(_m_child(el, "sub")) + "}"
    if tag == "rad":
        degree = omml_latex(_m_child(el, "deg"))
        body = omml_latex(_m_child(el, "e"))
        return ("\\sqrt[" + degree + "]{" + body + "}") if degree else ("\\sqrt{" + body + "}")
    if tag == "d":
        beg = "("
        end = ")"
        for child in el.iterchildren():
            if _local(child.tag) == "begChr":
                beg = child.get("{%s}val" % M_NS) or child.get("val") or beg
            elif _local(child.tag) == "endChr":
                end = child.get("{%s}val" % M_NS) or child.get("val") or end
        inner = "".join(omml_latex(child) for child in el.iterchildren() if _local(child.tag) == "e")
        return "\\left" + beg + inner + "\\right" + end
    if tag == "nary":
        op = "\\sum"
        for child in el.iterchildren():
            if _local(child.tag) == "naryPr":
                chr_el = _m_child(child, "chr")
                if chr_el is not None:
                    value = chr_el.get("{%s}val" % M_NS) or chr_el.get("val")
                    if value:
                        op = value
        sub = omml_latex(_m_child(el, "sub"))
        sup = omml_latex(_m_child(el, "sup"))
        body = omml_latex(_m_child(el, "e"))
        return op + ("_{" + sub + "}" if sub else "") + ("^{" + sup + "}" if sup else "") + "{" + body + "}"
    if tag == "eqArr":
        return " \\\\ ".join(omml_latex(child) for child in el.iterchildren() if _local(child.tag) == "e")
    # Fallback: concatenate all m:t descendants, preserving visible content.
    return "".join((node.text or "") for node in el.iter() if _local(node.tag) == "t")


def paragraph_text_with_math(paragraph) -> str:
    from docx.oxml.ns import qn
    parts: list[str] = []
    for child in paragraph._element.iterchildren():
        local = _local(child.tag)
        if local == "r":
            for node in child.iter():
                if _local(node.tag) == "t":
                    parts.append(node.text or "")
                elif _local(node.tag) == "tab":
                    parts.append("\t")
                elif _local(node.tag) == "br":
                    parts.append("\n")
        elif local in {"oMath", "oMathPara"}:
            latex = omml_latex(child).strip()
            if latex:
                parts.append("$" + latex.replace("$", "") + "$")
        elif local == "hyperlink":
            for node in child.iter():
                if _local(node.tag) == "t":
                    parts.append(node.text or "")
    return "".join(parts).strip()


def docx_image(paragraph, doc, outdir: Path, assets_dir: Path, counter: list[int]) -> list[str]:
    from docx.oxml.ns import qn
    result: list[str] = []
    for blip in paragraph._element.xpath(".//a:blip"):
        rid = blip.get(qn("r:embed"))
        if not rid:
            continue
        part = doc.part.related_parts.get(rid)
        if part is None:
            continue
        ext = Path(str(part.partname)).suffix or ".png"
        counter[0] += 1
        target = assets_dir / f"img{counter[0]:03d}{ext}"
        target.write_bytes(part.blob)
        result.append(f"![]({target.relative_to(outdir).as_posix()})")
    return result


def docx_footnotes(path: Path) -> list[tuple[str, str]]:
    """Return [(id, text)] from word/footnotes.xml, if present.

    python-docx does not expose footnotes; reading the package part directly is
    enough for a Markdown draft. Definitions are placed at the end and inline
    references are appended at the end of their paragraph (not mid-sentence).
    """
    try:
        with zipfile.ZipFile(path) as zf:
            if "word/footnotes.xml" not in zf.namelist():
                return []
            raw = zf.read("word/footnotes.xml")
        from lxml import etree
        ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
        root = etree.fromstring(raw)
        out = []
        for node in root.findall(ns + "footnote"):
            fid = str(node.get(ns + "id") or "").strip()
            if not fid or fid.startswith("-"):
                continue
            text = " ".join(
                (item.text or "").strip()
                for item in node.iter(ns + "t")
                if (item.text or "").strip()
            )
            if text:
                out.append((fid, text))
        return out
    except Exception:  # noqa: BLE001
        return []


def convert_docx(path: Path, outdir: Path, stem: str, args) -> dict[str, Any]:
    from docx import Document
    from docx.oxml.ns import qn
    from docx.table import Table
    from docx.text.paragraph import Paragraph

    doc = Document(str(path))
    assets_dir = outdir / "assets" / stem
    assets_dir.mkdir(parents=True, exist_ok=True)
    warnings: list[str] = []
    blocks: list[str] = []
    counter = [0]

    def add_table(table: Table) -> None:
        rows = []
        for row in table.rows:
            values = []
            for cell in row.cells:
                cell_text = "\n".join(paragraph_text_with_math(p) for p in cell.paragraphs).strip()
                values.append(cell_text)
            rows.append(values)
        if rows:
            blocks.append(md_table(rows))

    for child in doc.element.body.iterchildren():
        if child.tag == qn("w:p"):
            paragraph = Paragraph(child, doc)
            text = paragraph_text_with_math(paragraph)
            refs = []
            for ref in paragraph._element.xpath(".//w:footnoteReference"):
                ref_id = str(ref.get(qn("w:id")) or "").strip()
                if ref_id and ref_id not in refs:
                    refs.append(ref_id)
            if refs:
                text = (text.rstrip() + " " + "".join(f"[^{ref_id}]" for ref_id in refs)).strip()
            style = (paragraph.style.name if paragraph.style is not None else "") or ""
            images = docx_image(paragraph, doc, outdir, assets_dir, counter)
            if text:
                if style.lower() in {"title", "标题"}:
                    blocks.append(f"# {text}")
                elif style.lower().startswith("heading 1") or style == "标题 1":
                    blocks.append(f"## {text}")
                elif style.lower().startswith("heading 2") or style == "标题 2":
                    blocks.append(f"### {text}")
                elif style.lower().startswith("heading 3") or style == "标题 3":
                    blocks.append(f"#### {text}")
                elif style.lower().startswith("list"):
                    blocks.append(f"- {text}")
                else:
                    blocks.append(text)
            for image in images:
                blocks.append(image)
            # OMML is rendered inline as $...$; flag only if it produced no text.
            if paragraph._element.xpath(".//m:oMath") and "$" not in text:
                warnings.append(f"OMML 公式未能转成文本（段落：{text[:24] or '无文字'}）")
        elif child.tag == qn("w:tbl"):
            add_table(Table(child, doc))

    footnotes = docx_footnotes(path)
    if footnotes:
        blocks.append("## 脚注")
        blocks.extend(f"[^{fid}]: {text}" for fid, text in footnotes)
        warnings.append("检测到 " + str(len(footnotes)) + " 条脚注：已集中列在文末，行内标记追加在引用段落末尾")

    title = args.title.strip() or stem.replace("_", " ")
    md = frontmatter(title, path, None, "python-docx 1.2.0", {
        "ocr": False,
        "anchor_style": "none",
    })
    md += f"# {title}\n\n"
    md += "> 本文件由 DOCX 结构抽取生成：保留标题层级、列表、表格与图片；OMML 公式不会静默丢失，会在文末列出待校对位置。\n\n"
    md += "\n\n".join(block for block in blocks if block.strip())
    if warnings:
        md += "\n\n## 转换提示\n\n" + "\n".join(f"- {item}" for item in warnings)
    return {
        "markdown": md,
        "pages": None,
        "anchors": 0,
        "kinds": [],
        "warnings": warnings,
        "assets_dir": assets_dir,
    }


# ---------------------------------------------------------------------------
# PPTX
# ---------------------------------------------------------------------------

def convert_pptx(path: Path, outdir: Path, stem: str, args) -> dict[str, Any]:
    from pptx import Presentation
    from pptx.enum.shapes import MSO_SHAPE_TYPE

    prs = Presentation(str(path))
    assets_dir = outdir / "assets" / stem
    assets_dir.mkdir(parents=True, exist_ok=True)
    warnings: list[str] = []
    blocks: list[str] = []
    counter = 0

    for index, slide in enumerate(prs.slides, start=1):
        blocks += anchor_block(index, args.anchor)
        title = ""
        for shape in slide.shapes:
            if getattr(shape, "has_text_frame", False) and shape.has_text_frame:
                text = "\n".join(p.text for p in shape.text_frame.paragraphs if p.text.strip()).strip()
                if text and not title:
                    title = text.split("\n")[0]
        blocks.append(f"## 第 {index} 页：{title or '未命名页'}")
        for shape in slide.shapes:
            if getattr(shape, "has_text_frame", False) and shape.has_text_frame:
                text = "\n".join(p.text for p in shape.text_frame.paragraphs if p.text.strip()).strip()
                if text and text != title:
                    blocks.append(text)
            if getattr(shape, "has_table", False) and shape.has_table:
                rows = []
                for row in shape.table.rows:
                    rows.append([cell.text.strip() for cell in row.cells])
                blocks.append(md_table(rows))
            if getattr(shape, "shape_type", None) == MSO_SHAPE_TYPE.PICTURE:
                try:
                    image = shape.image
                    counter += 1
                    target = assets_dir / f"slide{index:03d}-img{counter:03d}{image.ext}"
                    target.write_bytes(image.blob)
                    blocks.append(f"![]({target.relative_to(outdir).as_posix()})")
                except Exception as exc:  # noqa: BLE001
                    warnings.append(f"第 {index} 页图片导出失败：{exc}")
        notes = ""
        try:
            if slide.has_notes_slide:
                notes = slide.notes_slide.notes_text_frame.text.strip()
        except Exception:
            notes = ""
        if notes:
            blocks.append("> 备注：" + notes.replace("\n", "\n> "))
        blocks.append("---")

    title = args.title.strip() or stem.replace("_", " ")
    md = frontmatter(title, path, len(prs.slides), "python-pptx 1.0.2", {
        "ocr": False,
        "anchor_style": args.anchor,
    })
    md += f"# {title}\n\n"
    md += "> 本文件按 slide 分节；讲者备注放在 `> 备注：` 引用块；图片导出到 `assets/`。\n\n"
    md += "\n\n".join(blocks)
    return {
        "markdown": md,
        "pages": len(prs.slides),
        "anchors": len(prs.slides),
        "kinds": ["slide"] * len(prs.slides),
        "warnings": warnings,
        "assets_dir": assets_dir,
    }


# ---------------------------------------------------------------------------
# EPUB / HTML
# ---------------------------------------------------------------------------

def html_to_markdown(html: str, base_dir: Path | None, assets_dir: Path | None, asset_prefix: str = "", image_resolver=None) -> str:
    from bs4 import BeautifulSoup

    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "noscript"]):
        tag.decompose()
    blocks: list[str] = []

    def inline(node) -> str:
        text = node.get_text(" ", strip=True) if hasattr(node, "get_text") else str(node)
        text = re.sub(r"\s+", " ", text).strip()
        text = re.sub(r"\s+([，。；：、！？])", r"\1", text)
        return text

    for element in soup.find_all(["h1", "h2", "h3", "h4", "p", "li", "blockquote", "pre", "table", "img"]):
        name = element.name
        if name in {"h1", "h2", "h3", "h4"}:
            blocks.append("#" * int(name[1]) + " " + inline(element))
        elif name == "p":
            text = inline(element)
            if text:
                blocks.append(text)
        elif name == "li":
            text = inline(element)
            if text:
                blocks.append("- " + text)
        elif name == "blockquote":
            text = inline(element)
            if text:
                blocks.append("> " + text)
        elif name == "pre":
            blocks.append("```\n" + element.get_text("\n", strip=False).strip() + "\n```")
        elif name == "table":
            rows = []
            for tr in element.find_all("tr"):
                rows.append([inline(cell) for cell in tr.find_all(["th", "td"])])
            if rows:
                blocks.append(md_table(rows))
        elif name == "img":
            src = element.get("src") or ""
            if not src:
                continue
            if assets_dir and not re.match(r"^(?:https?:|data:)", src, re.I):
                source = None
                if image_resolver is not None:
                    try:
                        source = image_resolver(src)
                    except Exception:
                        source = None
                if source is None and base_dir is not None:
                    candidate = (base_dir / src).resolve()
                    if candidate.exists() and candidate.is_file():
                        source = candidate
                if source is not None and Path(source).exists():
                    source = Path(source)
                    target = assets_dir / f"img{len(list(assets_dir.glob('img*'))) + 1:03d}{source.suffix or '.png'}"
                    if source.resolve() != target.resolve():
                        shutil.copy2(source, target)
                    blocks.append(f"![]({asset_prefix}{target.name})")
                    continue
            blocks.append(f"![]({src})")
    return "\n\n".join(block for block in blocks if block.strip())


def convert_html(path: Path, outdir: Path, stem: str, args) -> dict[str, Any]:
    from bs4 import BeautifulSoup

    assets_dir = outdir / "assets" / stem
    assets_dir.mkdir(parents=True, exist_ok=True)
    raw = read_text(path)
    body = html_to_markdown(raw, path.parent, assets_dir, f"assets/{stem}/")
    soup = BeautifulSoup(raw, "html.parser")
    html_title = soup.title.get_text(strip=True) if soup.title else ""
    title = args.title.strip() or html_title or stem.replace("_", " ")
    md = frontmatter(title, path, None, "BeautifulSoup 4.15", {"ocr": False, "anchor_style": "none"})
    md += f"# {title}\n\n" + body
    return {"markdown": md, "pages": None, "anchors": 0, "kinds": [], "warnings": [], "assets_dir": assets_dir}


def convert_epub(path: Path, outdir: Path, stem: str, args) -> dict[str, Any]:
    import ebooklib
    from ebooklib import epub
    from urllib.parse import unquote

    book = epub.read_epub(str(path))
    assets_dir = outdir / "assets" / stem
    assets_dir.mkdir(parents=True, exist_ok=True)
    temp_dir = assets_dir / "_epub_src"
    temp_dir.mkdir(parents=True, exist_ok=True)
    image_items = {}
    for item in book.get_items_of_type(ebooklib.ITEM_IMAGE):
        image_items[item.get_name()] = item

    def resolve_epub_image(src: str):
        key = unquote(str(src).split("#")[0]).lstrip("./")
        item = image_items.get(key)
        if item is None:
            base = Path(key).name
            for name, candidate in image_items.items():
                if Path(name).name == base:
                    item = candidate
                    break
        if item is None:
            return None
        target = temp_dir / (Path(key).name or "image.png")
        target.write_bytes(item.get_content())
        return target

    blocks: list[str] = []
    warnings: list[str] = []
    chapter = 0
    for item in book.get_items():
        if item.get_type() != ebooklib.ITEM_DOCUMENT:
            continue
        chapter += 1
        blocks += anchor_block(chapter, args.anchor)
        title = item.get_name() or f"章节 {chapter}"
        blocks.append(f"## 章节 {chapter}：{title}")
        body = item.get_body_content().decode("utf-8", errors="replace")
        blocks.append(html_to_markdown(body, None, assets_dir, f"assets/{stem}/", resolve_epub_image))
    shutil.rmtree(temp_dir, ignore_errors=True)
    title = args.title.strip() or stem.replace("_", " ")
    md = frontmatter(title, path, chapter, "ebooklib 0.21 + BeautifulSoup", {"ocr": False, "anchor_style": args.anchor})
    md += f"# {title}\n\n" + "\n\n".join(blocks)
    return {"markdown": md, "pages": chapter, "anchors": chapter, "kinds": ["chapter"] * chapter, "warnings": warnings, "assets_dir": assets_dir}


# ---------------------------------------------------------------------------
# CSV / text / image
# ---------------------------------------------------------------------------

def convert_csv(path: Path, outdir: Path, stem: str, args) -> dict[str, Any]:
    text = read_text(path)
    delimiter = "\t" if path.suffix.lower() == ".tsv" else ","
    rows = list(csv.reader(io.StringIO(text), delimiter=delimiter))
    title = args.title.strip() or stem.replace("_", " ")
    md = frontmatter(title, path, None, "csv (stdlib)", {"ocr": False, "anchor_style": "none"})
    md += f"# {title}\n\n" + md_table(rows, header=True)
    return {"markdown": md, "pages": None, "anchors": 0, "kinds": [], "warnings": [], "assets_dir": outdir / "assets" / stem}


def convert_text(path: Path, outdir: Path, stem: str, args) -> dict[str, Any]:
    text = read_text(path)
    title = args.title.strip() or stem.replace("_", " ")
    if path.suffix.lower() in {".md", ".markdown"}:
        body = text
    else:
        body = "```text\n" + text.replace("```", "``\u200b`") + "\n```"
    md = frontmatter(title, path, None, "text (stdlib)", {"ocr": False, "anchor_style": "none"})
    md += f"# {title}\n\n" + body
    return {"markdown": md, "pages": None, "anchors": 0, "kinds": [], "warnings": [], "assets_dir": outdir / "assets" / stem}


def convert_image(path: Path, outdir: Path, stem: str, args) -> dict[str, Any]:
    from PIL import Image
    import numpy as np
    from ocr_engine import get_ocr_engine, normalize_ocr_line

    engine = get_ocr_engine()
    image = Image.open(path).convert("RGB")
    result, _ = engine(np.array(image))
    lines = []
    for item in result or []:
        line = normalize_ocr_line(item[1])
        if line and float(item[2]) >= 0.45:
            lines.append(line)
    assets_dir = outdir / "assets" / stem
    assets_dir.mkdir(parents=True, exist_ok=True)
    target = assets_dir / f"p001-page{path.suffix.lower() or '.png'}"
    shutil.copy2(path, target)
    title = args.title.strip() or stem.replace("_", " ")
    md = frontmatter(title, path, 1, "RapidOCR 1.4.4", {"ocr": True, "ocr_engine": "RapidOCR 1.4.4", "anchor_style": args.anchor})
    md += f"# {title}\n\n"
    md += "\n".join(anchor_block(1, args.anchor)) + "\n\n"
    md += f"![原图]({target.relative_to(outdir).as_posix()})\n\n"
    md += "\n".join(lines) or "> 未识别出文字，请查看原图。"
    return {"markdown": md, "pages": 1, "anchors": 1, "kinds": ["scan"], "warnings": [], "assets_dir": assets_dir}


# ---------------------------------------------------------------------------
# Router
# ---------------------------------------------------------------------------

def route(path: Path, outdir: Path, stem: str, args) -> dict[str, Any]:
    ext = path.suffix.lower()
    if ext == ".pdf":
        return convert_pdf(path, outdir, stem, args)
    if ext == ".docx":
        return convert_docx(path, outdir, stem, args)
    if ext == ".pptx":
        return convert_pptx(path, outdir, stem, args)
    if ext == ".epub":
        return convert_epub(path, outdir, stem, args)
    if ext in {".html", ".htm"}:
        return convert_html(path, outdir, stem, args)
    if ext in {".csv", ".tsv"}:
        return convert_csv(path, outdir, stem, args)
    if ext in {".md", ".markdown", ".txt"}:
        return convert_text(path, outdir, stem, args)
    if ext in {".png", ".jpg", ".jpeg", ".webp", ".bmp"}:
        return convert_image(path, outdir, stem, args)
    if ext == ".doc":
        raise RuntimeError("旧版 .doc 不能直接解析；请先另存为 .docx")
    raise RuntimeError(f"暂不支持 {ext or '无扩展名'}；当前支持 PDF / DOCX / PPTX / EPUB / HTML / CSV / TSV / MD / TXT / 图片")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--outdir", required=True)
    parser.add_argument("--title", default="")
    parser.add_argument("--source-label", default="")
    parser.add_argument("--anchor", choices=["both", "comment", "html"], default="both")
    parser.add_argument("--ocr", choices=["auto", "off"], default="auto")
    parser.add_argument("--page-images", action="store_true", default=True)
    parser.add_argument("--no-page-images", dest="page_images", action="store_false")
    parser.add_argument("--zip", action="store_true", default=True)
    parser.add_argument("--no-zip", dest="zip", action="store_false")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    global SOURCE_LABEL
    SOURCE_LABEL = args.source_label.strip()

    source = Path(args.input)
    outdir = Path(args.outdir)
    started = time.time()
    if not source.exists():
        print(json.dumps({"status": "error", "error": f"文件不存在：{source}"}, ensure_ascii=False))
        return 2
    outdir.mkdir(parents=True, exist_ok=True)
    stem = safe_stem(source.name)
    md_path = outdir / f"{stem}.md"
    if md_path.exists() and not args.force:
        print(json.dumps({"status": "error", "error": f"输出已存在：{md_path}（加 --force 覆盖）"}, ensure_ascii=False))
        return 3

    try:
        result = route(source, outdir, stem, args)
    except Exception as exc:  # noqa: BLE001
        payload = {"status": "error", "input": str(source), "error": str(exc), "elapsed_sec": round(time.time() - started, 1)}
        print(json.dumps(payload, ensure_ascii=False))
        return 4

    md_path.write_text(result["markdown"], encoding="utf-8", newline="\n")
    assets_dir = result.get("assets_dir") or (outdir / "assets" / stem)
    zip_path = bundle(outdir, stem, md_path, assets_dir) if args.zip else None
    payload = {
        "status": "ok",
        "input": str(source),
        "output_md": str(md_path),
        "zip": str(zip_path) if zip_path else "",
        "stem": stem,
        "pages": result.get("pages"),
        "anchors": result.get("anchors", 0),
        "kinds": result.get("kinds", []),
        "warnings": result.get("warnings", []),
        "chars": len(result["markdown"]),
        "assets": sum(1 for file in assets_dir.rglob("*") if file.is_file()) if assets_dir.exists() else 0,
        "elapsed_sec": round(time.time() - started, 1),
    }
    (outdir / "result.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(payload, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
