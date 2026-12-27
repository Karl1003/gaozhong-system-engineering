# -*- coding: utf-8 -*-
"""FL-S1 批次生成器（专项线）。

读 flash-batches/_specs/<paperId>.json 的卷级事实，补实测哈希/页数，
写 paper.json / items.jsonl / issues.jsonl / run.json。
只写本包 flash-batches/，不碰应用、content、法、AGENTS。

用法：python scripts/make_batch.py <paperId> [--operator 专项线]
"""
import argparse
import hashlib
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parents[1]
WORKSPACE = ROOT.parents[2]
BATCHES = ROOT / "flash-batches"
SPECS = BATCHES / "_specs"


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def page_count(path):
    d = fitz.open(str(path))
    try:
        return d.page_count
    finally:
        d.close()


def load_spec(paper_id):
    p = SPECS / (paper_id + ".json")
    with p.open("r", encoding="utf-8") as f:
        return json.load(f)


def build(paper_id, operator):
    spec = load_spec(paper_id)
    out = BATCHES / paper_id
    out.mkdir(parents=True, exist_ok=True)
    files = spec["source"]["files"]
    total_pages = 0
    primary = None
    for f in files:
        rel = f["relativePath"]
        ap = WORKSPACE / rel
        if not ap.is_file():
            raise SystemExit("source missing: " + rel)
        f["sha256"] = sha256(ap)
        f["bytes"] = ap.stat().st_size
        f["pdfPages"] = page_count(ap)
        total_pages += f["pdfPages"]
        if f.get("role") == "questions":
            primary = f
    if primary is None:
        primary = files[0]
    src = {
        "site": spec["source"].get("site", ""),
        "pageUrl": spec["source"].get("pageUrl", ""),
        "relativePath": primary["relativePath"],
        "sha256": primary["sha256"],
        "bytes": primary["bytes"],
        "rightsNote": spec["source"].get("rightsNote", ""),
        "files": files,
    }
    pages = dict(spec["pages"])
    pages["pdfTotal"] = total_pages
    paper = {
        "schema": "workbench/exam-catalog/v1",
        "paperId": paper_id,
        "title": spec["title"],
        "subjectCode": spec["subjectCode"],
        "grade": spec.get("grade", "高一上"),
        "academicYear": spec["academicYear"],
        "term": spec.get("term", "第一学期"),
        "region": spec.get("region", ""),
        "paperRole": "期末替代卷",
        "source": src,
        "exam": spec["exam"],
        "pages": pages,
        "structure": spec["structure"],
        "expectedItemCount": len(spec["items"]),
        "catalog": {
            "method": spec.get("method", "local_text_visual_catalog_v1"),
            "contentState": "raw",
            "catalogStatus": spec.get("catalogStatus", "indexed"),
            "independentReview": False,
            "activeEligible": False,
            "notes": spec.get("catalogNotes", ""),
        },
    }
    items = []
    for it in spec["items"]:
        items.append({
            "schema": "workbench/exam-item/v1",
            "itemId": paper_id + "-q%02d" % it["questionNo"],
            "paperId": paper_id,
            "questionNo": it["questionNo"],
            "pdfPage": it["pdfPage"],
            "endPdfPage": it.get("endPdfPage"),
            "kind": it["kind"],
            "score": it["score"],
            "locator": it["locator"],
            "subparts": it.get("subparts", []),
            "topicTags": it["topicTags"],
            "unitRefs": [],
            "unitRefStatus": "unmapped",
            "hasFigure": it.get("hasFigure", False),
            "stemStatus": it.get("stemStatus", "not_transcribed"),
            "answer": it["answer"],
            "contentState": "raw",
            "issues": it.get("issues", []),
        })
    for it in items:
        if it["endPdfPage"] is None:
            it.pop("endPdfPage")
    issues = list(spec.get("issues", []))
    for it in items:
        for i in it["issues"]:
            issues.append(dict(i, questionNo=it["questionNo"], itemId=it["itemId"]))
    with (out / "paper.json").open("w", encoding="utf-8") as f:
        json.dump(paper, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with (out / "items.jsonl").open("w", encoding="utf-8") as f:
        for it in items:
            f.write(json.dumps(it, ensure_ascii=False) + "\n")
    with (out / "issues.jsonl").open("w", encoding="utf-8") as f:
        for i in issues:
            f.write(json.dumps(i, ensure_ascii=False) + "\n")
    run = {
        "schema": "workbench/exam-catalog-run/v1",
        "runId": "fls1-%s-%s" % (paper_id, datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")),
        "paperId": paper_id,
        "operator": operator,
        "startedAt": spec.get("startedAt", ""),
        "finishedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "status": "success" if not spec.get("blocker") else "blocked",
        "pdfCount": len(files),
        "pageCount": total_pages,
        "itemCount": len(items),
        "scoreTotal": sum(i["score"] for i in items),
        "textLayerPages": spec.get("textLayerPages", []),
        "localRenderedPages": spec.get("localRenderedPages", []),
        "ocrEngine": None,
        "ocrVersion": None,
        "validationStatus": spec.get("validationStatus", "pending"),
        "validationErrors": spec.get("validationErrors", []),
        "sourceOnlyAnswerCount": sum(1 for i in items if i["answer"].get("value")),
        "independentlyReviewedCount": 0,
        "crossPageItems": sum(1 for i in items if i.get("endPdfPage")),
        "figureItems": sum(1 for i in items if i.get("hasFigure")),
        "handwritingPages": spec.get("handwritingPages", []),
        "unclearPages": spec.get("unclearPages", []),
        "issues": issues,
        "elapsedSec": None,
        "blocker": spec.get("blocker"),
        "samplePath": "flash-batches/%s/paper.json" % paper_id,
        "nextAction": spec.get("nextAction", "hold"),
    }
    with (out / "run.json").open("w", encoding="utf-8") as f:
        json.dump(run, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(json.dumps({"paperId": paper_id, "items": len(items),
                      "scoreTotal": run["scoreTotal"], "issues": len(issues),
                      "blocker": run["blocker"]}, ensure_ascii=False))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("paperId")
    ap.add_argument("--operator", default="专项线（商汤小浣熊）")
    args = ap.parse_args()
    build(args.paperId, args.operator)


if __name__ == "__main__":
    sys.exit(main())
