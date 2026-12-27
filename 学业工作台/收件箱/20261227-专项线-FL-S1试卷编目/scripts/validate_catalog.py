from pathlib import Path
import argparse
import hashlib
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
WORKSPACE = ROOT.parents[2]

REQUIRED_PAPER = ["schema", "paperId", "title", "subjectCode", "source", "pages", "structure", "expectedItemCount", "catalog"]
REQUIRED_ITEM = ["schema", "itemId", "paperId", "questionNo", "pdfPage", "kind", "score", "locator", "topicTags", "unitRefs", "unitRefStatus", "hasFigure", "stemStatus", "answer", "contentState", "issues"]
KINDS = {"single_choice", "multiple_choice", "fill_blank", "solution"}
STATES = {"raw", "drafted", "needs-repair", "active", "quarantined", "retired"}


def load(path):
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def fail(errors, condition, message):
    if not condition:
        errors.append(message)


def main():
    parser = argparse.ArgumentParser(description="Validate one exam catalog without changing project data.")
    parser.add_argument("--batch", default="sample", help="Batch directory containing paper.json and items.jsonl")
    parser.add_argument("--verify-source", action="store_true", help="Verify the source PDF size and SHA-256; requires local project files")
    args = parser.parse_args()
    batch = (ROOT / args.batch).resolve()
    fail([], ROOT in batch.parents or batch == ROOT, "batch must stay in delivery root")
    errors = []
    paper_path = batch / "paper.json"
    items_path = batch / "items.jsonl"
    fail(errors, paper_path.is_file(), "missing paper.json")
    fail(errors, items_path.is_file(), "missing items.jsonl")
    if errors:
        report(errors, 0)
    paper = load(paper_path)
    with items_path.open("r", encoding="utf-8-sig") as f:
        items = [json.loads(line) for line in f if line.strip()]
    for key in REQUIRED_PAPER:
        fail(errors, key in paper, f"paper missing {key}")
    fail(errors, paper.get("schema") == "workbench/exam-catalog/v1", "paper schema mismatch")
    fail(errors, paper.get("expectedItemCount") == len(items), "item count != expectedItemCount")
    ids = [x.get("itemId") for x in items]
    fail(errors, len(ids) == len(set(ids)), "duplicate itemId")
    numbers = [x.get("questionNo") for x in items]
    fail(errors, numbers == list(range(1, len(items) + 1)), "questionNo must be continuous and ordered")
    fail(errors, all(x.get("paperId") == paper.get("paperId") for x in items), "paperId mismatch")
    for i, item in enumerate(items, 1):
        for key in REQUIRED_ITEM:
            fail(errors, key in item, f"line {i} missing {key}")
        fail(errors, item.get("schema") == "workbench/exam-item/v1", f"line {i} schema mismatch")
        fail(errors, item.get("kind") in KINDS, f"line {i} invalid kind")
        fail(errors, item.get("contentState") in STATES, f"line {i} invalid contentState")
        fail(errors, item.get("contentState") == "raw", f"line {i}: catalog output must remain raw")
        fail(errors, isinstance(item.get("topicTags"), list) and bool(item.get("topicTags")), f"line {i} topicTags empty")
        fail(errors, isinstance(item.get("unitRefs"), list), f"line {i} unitRefs must be array")
        fail(errors, bool(re.fullmatch(re.escape(paper["paperId"]) + r"-q\d{2}", item.get("itemId", ""))), f"line {i} itemId format")
        answer = item.get("answer", {})
        fail(errors, answer.get("value") not in [None, "", []], f"line {i} answer missing")
        fail(errors, answer.get("independentReview") is False, f"line {i} must not claim independentReview")
        fail(errors, 1 <= item.get("pdfPage", 0) <= paper["pages"]["pdfTotal"], f"line {i} pdfPage out of range")
        if item.get("kind") == "multiple_choice":
            fail(errors, isinstance(answer.get("value"), list) and len(answer["value"]) >= 2, f"line {i} multiple-choice answer must be array")
    score_total = sum(x.get("score", 0) for x in items)
    fail(errors, score_total == paper["exam"]["totalScore"], f"score sum {score_total} != totalScore")
    catalog = paper.get("catalog", {})
    fail(errors, catalog.get("independentReview") is False and catalog.get("activeEligible") is False, "catalog cannot be activeEligible")
    if args.verify_source:
        source = WORKSPACE / paper["source"]["relativePath"]
        fail(errors, source.is_file(), f"source missing: {source}")
        if source.is_file():
            data = source.read_bytes()
            fail(errors, len(data) == paper["source"]["bytes"], "source bytes mismatch")
            fail(errors, hashlib.sha256(data).hexdigest() == paper["source"]["sha256"], "source sha256 mismatch")
    report(errors, len(items), score_total)


def report(errors, count, score_total=None):
    result = {"status": "PASS" if not errors else "FAIL", "items": count, "scoreTotal": score_total, "errors": errors}
    print(json.dumps(result, ensure_ascii=False, indent=2))
    sys.exit(0 if not errors else 1)


if __name__ == "__main__":
    main()
