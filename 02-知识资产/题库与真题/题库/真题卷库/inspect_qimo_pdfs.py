#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""盘点已下载试卷 PDF：页数、文本量、是否含答案、首页标题。"""
import os, re, json
from pypdf import PdfReader

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "期末-2026-高一上")
rows = []
for dirpath, _, files in os.walk(ROOT):
    for fn in sorted(files):
        if not fn.lower().endswith(".pdf"):
            continue
        p = os.path.join(dirpath, fn)
        rec = {"subj": os.path.basename(dirpath), "file": fn, "kb": round(os.path.getsize(p) / 1024)}
        try:
            r = PdfReader(p)
            rec["pages"] = len(r.pages)
            txt = ""
            for pg in r.pages[:60]:
                try:
                    txt += pg.extract_text() or ""
                except Exception:
                    pass
            rec["chars"] = len(txt)
            rec["has_ans"] = bool(re.search(r"参考答案|答案|评分标准|解析", txt[-4000:] if len(txt) > 4000 else txt))
            head = re.sub(r"\s+", " ", txt[:120]).strip()
            rec["head"] = head
        except Exception as e:
            rec["err"] = str(e)[:80]
        rows.append(rec)

for r in rows:
    print(f"{r['subj']:3s} {r.get('pages','?'):>3} p {r.get('chars',0):>6}字 ans={r.get('has_ans','?')} {r['kb']:>5}KB  {r['file'][:60]}")
json.dump(rows, open(os.path.join(os.path.dirname(ROOT), "wh111_qimo_pdf_inventory.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
