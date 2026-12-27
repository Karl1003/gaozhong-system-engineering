# -*- coding: utf-8 -*-
"""补齐 3 条候选的 answerParts（429／434／446，均由 repair_ocr_holds.py 新增时漏写）。

只按已有 answer 文本机械拆分，不重算答案；拆分后自检「小问数＝answerParts 数」。
用法：python scripts/fix_answer_parts.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CAND = ROOT / "candidates" / "sx44-candidates.jsonl"
TARGETS = {"TEXTBOOK-B-SX-429", "TEXTBOOK-B-SX-434", "TEXTBOOK-B-SX-446"}


def split_parts(answer):
    """把「（1）…；（2）…」拆成 answerParts。"""
    chunks = re.split(r"(?=[（(][1-9][）)])", answer)
    parts = []
    for c in chunks:
        c = c.strip().strip("；;，,")
        if not c:
            continue
        m = re.match(r"([（(][1-9][）)])", c)
        if not m:
            continue
        parts.append({"part": m.group(1), "answer": c[m.end():].strip().rstrip("；;．.")})
    return parts


def main():
    rows = [json.loads(l) for l in open(CAND, encoding="utf-8") if l.strip()]
    changed = []
    for r in rows:
        if r["id"] not in TARGETS:
            continue
        parts = split_parts(r["answer"])
        n_sub = len(set(re.findall(r"[（(]([1-9])[）)]", r["stem"])))
        assert len(parts) == n_sub, (r["id"], len(parts), n_sub)
        r["answerParts"] = parts
        changed.append({"id": r["id"], "parts": len(parts)})
    with open(CAND, "w", encoding="utf-8", newline="\n") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print(json.dumps({"changed": changed, "candidates": len(rows)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
