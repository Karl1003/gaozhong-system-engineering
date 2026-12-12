#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""OCR / PDF -> Markdown batch converter for the high-school system project.

Design goals:
- one Markdown file per source PDF;
- one page anchor per PDF page (both <!-- page: N --> and <a id="pN"></a>);
- keep a full-page image for every page so figures/formulas/layout are never lost;
- use the PDF text layer on digital pages and RapidOCR at 120 dpi on scan/mixed pages;
- write a machine-readable manifest for later audit.

This is intentionally conservative: OCR output is a draft, never silently "guessed".
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
from collections import Counter
from pathlib import Path
from typing import Any

import fitz  # PyMuPDF
import numpy as np


def q(value: Any) -> str:
    """YAML-safe quoted scalar."""
    return json.dumps("" if value is None else str(value), ensure_ascii=False)


def clean_markdown(text: str, exam: bool = True) -> str:
    text = (text or "").replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"<!--\s*Start of picture text\s*-->", "", text, flags=re.I)
    text = re.sub(r"<!--\s*End of picture text\s*-->", "", text, flags=re.I)
    if exam:
        # PyMuPDF4LLM often emits questions/options as list items. Keep the
        # question number or option letter, remove the decorative bullet.
        text = re.sub(r"^[ \t]*-[ \t]+(\d{1,3})[.、][ \t]*", r"\1. ", text, flags=re.M)
        text = re.sub(r"^[ \t]*-[ \t]+([A-D])[.、][ \t]*", r"\1. ", text, flags=re.M)
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def classify_page(text_len: int) -> str:
    if text_len < 20:
        return "scan"
    if text_len < 150:
        return "mixed"
    return "text"


_OCR_ENGINE = None


def get_ocr_engine():
    global _OCR_ENGINE
    if _OCR_ENGINE is None:
        from rapidocr_onnxruntime import RapidOCR
        _OCR_ENGINE = RapidOCR()
    return _OCR_ENGINE


def normalize_ocr_line(text: str) -> str:
    text = str(text or "").strip()
    text = text.replace("\u00a0", " ")
    # Chinese OCR often inserts spaces between CJK glyphs; remove only between
    # two CJK characters, keeping Fe 56 / 3.5 g style spacing.
    text = re.sub(r"(?<=[\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])", "", text)
    text = re.sub(r"\s*([，。；：、！？（）《》〈〉“”])\s*", r"\1", text)
    text = re.sub(r"^[ \t]*[-•·][ \t]+", "", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    return text.strip()


def ocr_page_lines(page, dpi: int = 120) -> list[str]:
    """RapidOCR at 120 dpi; this resolution keeps full exam lines that the
    200+ dpi detector sometimes drops (observed on the P0 sample)."""
    engine = get_ocr_engine()
    pix = page.get_pixmap(matrix=fitz.Matrix(dpi / 72.0, dpi / 72.0), alpha=False)
    image = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)
    result, _ = engine(image)
    rows: list[tuple[float, float, str]] = []
    for item in result or []:
        box, text, score = item[0], item[1], item[2]
        line = normalize_ocr_line(text)
        if not line:
            continue
        if re.fullmatch(r"[·\s]*\d{1,3}[·\s]*", line):
            continue
        if re.fullmatch(r"第\s*\d+\s*页(?:\s*共\s*\d+\s*页)?", line):
            continue
        if float(score) < 0.45:
            continue
        x = min(float(point[0]) for point in box)
        y = min(float(point[1]) for point in box)
        rows.append((y, x, line))
    # RapidOCR already returns text boxes in reading order; do not re-sort by y,
    # because rows sharing a baseline (A/B/C/D options) can otherwise be
    # reordered by a tiny vertical difference.
    output: list[str] = []
    for _, _, line in rows:
        if output and output[-1] == line:
            continue
        output.append(line)
    return output


def text_layer_markdown(page) -> str:
    text = page.get_text("text") or ""
    lines = [normalize_ocr_line(line) for line in text.replace("\r", "").split("\n")]
    lines = [line for line in lines if line]
    return "\n".join(lines)


def extract_question_numbers(text: str) -> list[int]:
    nums: list[int] = []
    for match in re.finditer(r"(?m)^[ \t]*(\d{1,3})[.、]", text):
        n = int(match.group(1))
        if 1 <= n <= 200:
            nums.append(n)
    return nums


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", required=True)
    parser.add_argument("--subject", required=True)
    parser.add_argument("--priority", default="P0")
    parser.add_argument("--out-root", default=str(Path(__file__).resolve().parents[4] / "料" / "知识资产" / "OCR-Markdown"))
    parser.add_argument("--title", default="")
    parser.add_argument("--date", default="2026-12-09")
    parser.add_argument("--dpi", type=int, default=144)
    parser.add_argument("--manifest", default="")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--no-page-images", action="store_true")
    args = parser.parse_args()

    pdf_path = Path(args.pdf)
    if not pdf_path.exists():
        print(json.dumps({"status": "error", "error": f"source not found: {pdf_path}"}, ensure_ascii=False))
        return 2

    stem = pdf_path.stem
    out_dir = Path(args.out_root) / args.subject / args.priority
    out_dir.mkdir(parents=True, exist_ok=True)
    md_path = out_dir / f"{stem}.md"
    assets_dir = out_dir / "assets" / stem
    assets_dir.mkdir(parents=True, exist_ok=True)

    started = time.time()
    warnings: list[str] = []
    try:
        doc = fitz.open(str(pdf_path))
    except Exception as exc:  # noqa: BLE001
        result = {"status": "error", "source_pdf": str(pdf_path), "error": f"open failed: {exc}"}
        print(json.dumps(result, ensure_ascii=False))
        return 3
    if doc.needs_pass:
        result = {"status": "error", "source_pdf": str(pdf_path), "error": "encrypted PDF; decrypt before OCR"}
        print(json.dumps(result, ensure_ascii=False))
        return 4

    page_count = doc.page_count
    page_meta: list[dict[str, Any]] = []
    for index, page in enumerate(doc):
        raw = page.get_text("text")
        page_meta.append({
            "page": index + 1,
            "text_len": len(raw.strip()),
            "kind": classify_page(len(raw.strip())),
            "embedded_images": len(page.get_images(full=True)),
        })

    # OCR policy:
    # - pages with a real text layer: keep the digital text (exact characters);
    # - scan / mixed pages: RapidOCR at 120 dpi, line by line, reading order;
    # - every page also gets a full-page image so figures and formulas survive.
    page_texts: list[str] = []
    for index, page in enumerate(doc):
        meta = page_meta[index]
        if meta["kind"] == "text":
            text = text_layer_markdown(page)
        else:
            lines = ocr_page_lines(page, dpi=120)
            text = "\n".join(lines)
            if not text:
                text = text_layer_markdown(page)
            if not text:
                warnings.append(f"page {index + 1}: no OCR text returned")
                text = "> 本页未识别出文字，请对照上方原页图。"
        page_texts.append(clean_markdown(text, exam=True))

    # Remove short running headers/footers repeated on most pages, but keep the
    # first page title. This avoids "高一化学试卷" appearing on every page.
    short_lines = Counter(
        line for page_text in page_texts for line in page_text.split("\n")
        if 0 < len(line) <= 30
    )
    repeated = {line for line, count in short_lines.items() if count >= max(3, page_count // 2)}
    for i in range(1, len(page_texts)):
        kept = [line for line in page_texts[i].split("\n") if line.strip() not in repeated]
        page_texts[i] = "\n".join(kept).strip()

    pages_md: list[str] = []
    for index, page in enumerate(doc):
        number = index + 1
        meta = page_meta[index]
        md_text = page_texts[index]
        if not md_text:
            md_text = "> 本页未识别出文字，请对照上方原页图。"
            warnings.append(f"page {number}: empty text after filtering")

        image_md = ""
        if not args.no_page_images:
            image_path = assets_dir / f"p{number:03d}-page.png"
            try:
                pix = page.get_pixmap(matrix=fitz.Matrix(args.dpi / 72.0, args.dpi / 72.0), alpha=False)
                pix.save(str(image_path))
                rel = image_path.relative_to(out_dir).as_posix()
                image_md = f"![第 {number} 页原页]({rel})"
            except Exception as exc:  # noqa: BLE001
                warnings.append(f"page {number}: page image export failed: {exc}")

        block = [f"<!-- page: {number} -->", f'<a id="p{number}"></a>']
        if image_md:
            block += ["", image_md]
        block += ["", md_text, "", "---", ""]
        pages_md.append("\n".join(block))

    doc.close()

    all_text = "\n".join(page_texts)
    question_numbers = extract_question_numbers(all_text)
    unique_numbers = sorted(set(question_numbers))
    if unique_numbers:
        expected = list(range(1, max(unique_numbers) + 1))
        missing = [n for n in expected if n not in unique_numbers]
        if missing and len(missing) <= 12:
            warnings.append("question numbers missing: " + ", ".join(map(str, missing)))
    else:
        warnings.append("no question numbers detected")

    title = args.title.strip() or stem.replace("_", " ")
    source_abs = pdf_path.resolve().as_posix()
    front = [
        "---",
        f"title: {q(title)}",
        f"subject: {q(args.subject)}",
        f"source_pdf: {q(source_abs)}",
        f"source_pages: {page_count}",
        "ocr: true",
        'ocr_engine: "RapidOCR 1.4.4 (120dpi) + PyMuPDF 2.1"',
        f'ocr_date: "{args.date}"',
        f"priority: {q(args.priority)}",
        "board_ids: []",
        "card_ids: []",
        'status: "draft"',
        "---",
        "",
        f"# {title}",
        "",
        "> 转换说明：本文件为自动 OCR/版面抽取草稿，已保留每页原页图；公式、图表、题号与选项需人工核对后再改为 `verified`。",
        f"> 源文件：`{source_abs}`",
        f"> 页数：{page_count}；页锚：{page_count}；OCR 引擎：RapidOCR 1.4.4（120dpi）+ PyMuPDF 2.1。",
        "",
        "## 转换备注",
        "",
        "- 每页均有 `<!-- page: N -->` 与 `<a id=\"pN\"></a>` 两种页锚。",
        "- 原页图在 `assets/<原文件名>/pNNN-page.png`，用于回看图表、公式和版式。",
        "- 自动识别不确定处保留原图，不猜测文字；明显错字可用 `<!-- note: ... -->` 标注。",
        "",
        "---",
        "",
    ]
    body = "\n".join(front) + "\n".join(pages_md)
    md_path.write_text(body, encoding="utf-8", newline="\n")

    anchor_count = len(re.findall(r"<!--\s*page:\s*\d+\s*-->", body))
    html_anchor_count = len(re.findall(r'<a id="p\d+"></a>', body))
    status = "ok"
    if anchor_count != page_count or html_anchor_count != page_count:
        status = "anchor_mismatch"
        warnings.append(f"anchor mismatch: comment={anchor_count}, html={html_anchor_count}, pages={page_count}")

    result = {
        "status": status,
        "source_pdf": str(pdf_path),
        "output_md": str(md_path),
        "assets_dir": str(assets_dir),
        "subject": args.subject,
        "priority": args.priority,
        "pages": page_count,
        "anchors": anchor_count,
        "html_anchors": html_anchor_count,
        "page_kinds": {k: sum(1 for m in page_meta if m["kind"] == k) for k in ("text", "mixed", "scan")},
        "chars": len(body),
        "question_numbers": unique_numbers,
        "warnings": warnings,
        "elapsed_sec": round(time.time() - started, 1),
        "ocr_date": args.date,
    }
    print(json.dumps(result, ensure_ascii=False))
    if args.manifest:
        manifest_path = Path(args.manifest)
        manifest_path.parent.mkdir(parents=True, exist_ok=True)
        with manifest_path.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(result, ensure_ascii=False) + "\n")
    return 0 if status == "ok" else 5


if __name__ == "__main__":
    sys.exit(main())
