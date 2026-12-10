#!/usr/bin/env python3
"""教材原文定位-v7.py —— 全书连续文本切句（含数学） + 数学宽松判句

v5 -> v6 -> v7 演进：
  v5 全书连续文本（消除跨页/跨块截断）；
  v6 加全角句号 U+FF0E 作句末符（数学B版用「．」断句，v3-v5 只认「。；！？」，
     导致数学整页被当成一句，是数学命中率低的真正原因）；
  v7 对数学启用宽松判句（教材常用「称…为…」「…称为…」且定语长），
     并把「互称/统称/简称」并入定义提示词。

用法: python 教材原文定位-v7.py --jobs jobs.json --out out.json
"""
import sys, json, re, argparse
from collections import defaultdict
sys.stdout.reconfigure(encoding="utf-8")

STRONG = re.compile(r"(叫作|叫做|称为|称作|称之为|是指|指的是|定义为|是一种|统称|简称|互称)")
STRONG_LOOSE = re.compile(r"(叫作|叫做|称为|称作|称之为|是指|指的是|定义为|是一种|统称|简称|互称|称|为)")
PAREN = re.compile(r"[（(][^）)]*[）)]")
BOUND = re.compile(r"[，,；;。、：:！？．\n（）()]")
NOISE = re.compile(r"(图\s*\d+[\-－.]\d+|表\s*\d+[\-－.]\d+|第\s*\d+\s*[章节])")

FW_TBL = {}
for i in range(10):
    FW_TBL[ord(chr(0xFF10 + i))] = ord(str(i))
for i in range(26):
    FW_TBL[ord(chr(0xFF41 + i))] = ord(chr(0x61 + i))
    FW_TBL[ord(chr(0xFF21 + i))] = ord(chr(0x41 + i))
FW_TBL.update({0xFF0B: 0x2B, 0xFF0D: 0x2D, 0xFF1D: 0x3D, 0xFF1C: 0x3C, 0xFF1E: 0x3E})

TERMS = "。；！？．"

def squash(s):
    return re.sub(r"\s+", "", s or "")

def _is_term(p, key, loose=False):
    if not p or not key:
        return False
    if p == key:
        return True
    if not p.endswith(key):
        return False
    h = p[:-len(key)]
    if h.endswith("的") and len(h) <= 8:
        return True
    if loose and len(h) <= 30 and h[-1:] in "是为叫称作即":
        return True
    return False

def judge(clause, name, loose=False):
    cl = squash(PAREN.sub("", clause))
    key = squash(name)
    if not key or key not in cl:
        return "-"
    cues = STRONG_LOOSE if loose else STRONG
    for m in cues.finditer(cl):
        if _is_term(BOUND.split(cl[m.end():])[0], key, loose):
            return "A"
        if _is_term(BOUND.split(cl[:m.start()])[-1], key, loose):
            return "B"
    return "-"

def sentences(text):
    out, start = [], 0
    for i, ch in enumerate(text):
        if ch in TERMS:
            seg = text[start:i + 1].strip()
            if seg:
                out.append(seg)
            start = i + 1
    tail = text[start:].strip()
    if tail:
        out.append(tail)
    return out

def norm_base(base):
    b = (base or "").replace("\\", "/").replace("／", "/")
    b = b.replace("（P1，实测）", "").replace("(P1,实测)", "")
    return re.sub(r"[ \t]{1,}", " ", b).strip()

def load_books(path):
    byf = defaultdict(list)
    f = open(path, encoding="utf-8")
    for line in f:
        line = line.strip()
        if not line:
            continue
        b = json.loads(line)
        byf[b["rel"]].append((b["page"], b["bi"], b["sub"], b["text"]))
    f.close()
    books = []
    for rel, items in byf.items():
        items.sort(key=lambda x: (x[0], x[1]))
        books.append({"rel": rel, "sub": items[0][2],
                      "text": "".join(t for _, _, _, t in items)})
    return books

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--jobs", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--corpus", default=r"E:/高中系统工程/.workbuddy/tmp/corpus_blocks.jsonl")
    a = ap.parse_args()
    books = load_books(a.corpus)
    print("books:", len(books), flush=True)
    jobs = json.load(open(a.jobs, encoding="utf-8"))
    res = []
    for i, j in enumerate(jobs):
        name = j["name"]
        sub = {"数学": "数学B版", "数学B": "数学B版"}.get(j.get("subject") or "", j.get("subject") or "")
        key = squash(name)
        loose = sub == "数学B版"
        base = norm_base(j.get("base") or "")
        rule = base.split("/")[-1].replace(".pdf", "").strip()
        cands = []
        for bk in books:
            if sub and bk["sub"] != sub:
                continue
            txt = bk["text"]
            if key not in squash(txt):
                continue
            parts = bk["rel"].split("/")
            basehit = bool(rule) and rule in bk["rel"]
            for s in sentences(txt):
                if key not in squash(s):
                    continue
                if judge(s, name, loose) in ("A", "B"):
                    cands.append({"raw": s.strip(), "sent": NOISE.sub("", s).translate(FW_TBL).strip(),
                                  "rel": bk["rel"], "page": 0, "sub": bk["sub"],
                                  "book": parts[1] if len(parts) > 1 else "",
                                  "chapter": parts[2] if len(parts) > 2 else "",
                                  "basehit": basehit})
                    break
        seen, uniq = set(), []
        for c in cands:
            kk = squash(c["sent"])
            if kk in seen:
                continue
            seen.add(kk)
            uniq.append(c)
        uniq.sort(key=lambda c: (0 if c["basehit"] else 1, len(c["sent"])))
        res.append({"id": j["id"], "name": name, "subject": j.get("subject"),
                    "base": j.get("base"), "tier": j.get("tier"), "n": len(uniq), "cands": uniq[:3]})
        if (i + 1) % 50 == 0:
            print("done", i + 1, "/", len(jobs), flush=True)
    json.dump(res, open(a.out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("LOCATED", sum(1 for r in res if r["n"]), "/", len(res), flush=True)

if __name__ == "__main__":
    main()