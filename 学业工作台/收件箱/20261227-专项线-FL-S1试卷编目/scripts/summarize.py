# -*- coding: utf-8 -*-
"""汇总 flash-batches/* 为 index.jsonl 与 feedback.jsonl（只读各批次 run.json/paper.json）。"""
import glob
import json
import os

rows, fb = [], []
for d in sorted(glob.glob("flash-batches/wh111-*")):
    pid = os.path.basename(d)
    paper = json.load(open(d + "/paper.json", encoding="utf-8"))
    run = json.load(open(d + "/run.json", encoding="utf-8"))
    missing = sum(1 for line in open(d + "/items.jsonl", encoding="utf-8")
                  if json.loads(line)["answer"]["value"] is None)
    rows.append({"paperId": pid, "title": paper["title"], "subjectCode": paper["subjectCode"],
                 "academicYear": paper["academicYear"], "region": paper["region"],
                 "pdfCount": run["pdfCount"], "pageCount": run["pageCount"],
                 "itemCount": run["itemCount"], "scoreTotal": run["scoreTotal"],
                 "answerMissingCount": missing, "issueCount": len(run["issues"]),
                 "validationStatus": run["validationStatus"], "contentState": "raw",
                 "samplePath": "flash-batches/%s/paper.json" % pid})
    fb.append({"runId": run["runId"], "paperId": pid, "operator": run["operator"],
               "status": run["status"], "pdfCount": run["pdfCount"],
               "pageCount": run["pageCount"], "itemCount": run["itemCount"],
               "scoreTotal": run["scoreTotal"], "textLayerPages": run["textLayerPages"],
               "localRenderedPages": run["localRenderedPages"], "ocrEngine": None,
               "validationStatus": run["validationStatus"],
               "validationErrors": run["validationErrors"],
               "sourceOnlyAnswerCount": run["sourceOnlyAnswerCount"],
               "independentlyReviewedCount": 0,
               "crossPageItems": run["crossPageItems"], "figureItems": run["figureItems"],
               "issues": run["issues"], "elapsedSec": None, "blocker": run["blocker"],
               "samplePath": run["samplePath"], "nextAction": run["nextAction"]})
with open("flash-batches/index.jsonl", "w", encoding="utf-8") as f:
    for r in rows:
        f.write(json.dumps(r, ensure_ascii=False) + "\n")
with open("flash-batches/feedback.jsonl", "w", encoding="utf-8") as f:
    for r in fb:
        f.write(json.dumps(r, ensure_ascii=False) + "\n")
print("batches=%d pass=%d items=%d score=%d" % (
    len(rows), sum(1 for r in rows if r["validationStatus"] == "PASS"),
    sum(r["itemCount"] for r in rows), sum(r["scoreTotal"] for r in rows)))
