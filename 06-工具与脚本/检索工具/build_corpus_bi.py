# -*- coding: utf-8 -*-
"""为 125 本语料建「中文二元组」FTS 索引，解决 trigram 无法检索 2 字词的问题。

输出 corpus_bi.sqlite（只存 cid + 二元组串，正文仍留在 corpus.sqlite）。
用法：python build_corpus_bi.py [--limit N]   # limit 用于试跑
"""
import argparse, os, re, sqlite3, sys, time

ROOT = r"E:\高中系统工程\产出物"
CORPUS = os.path.join(ROOT, "电子书库-统一底稿-2026-11-29", "ai", "corpus.sqlite")
OUT = os.path.join(ROOT, "电子书库-统一底稿-2026-11-29", "ai", "corpus_bi.sqlite")
CJK = re.compile(r"[\u3400-\u9fff\uf900-\ufaff]+")
ASCII_W = re.compile(r"[A-Za-z][A-Za-z0-9'\-]*")


def bigrams(text):
    out = []
    for m in CJK.finditer(text or ""):
        s = m.group(0)
        if len(s) > 1:
            out.extend(s[i:i + 2] for i in range(len(s) - 1))
        else:
            out.append(s)
    for w in ASCII_W.findall(text or ""):
        if len(w) >= 2:
            out.append(w.lower())
    return " ".join(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    a = ap.parse_args()
    if os.path.exists(OUT) and not a.limit:
        os.remove(OUT)
    elif os.path.exists(OUT):
        OUT2 = OUT.replace(".sqlite", "_trial.sqlite")
        globals()["OUT"] = OUT2
        if os.path.exists(OUT2):
            os.remove(OUT2)
    src = sqlite3.connect(f"file:{CORPUS}?mode=ro", uri=True)
    con = sqlite3.connect(OUT)
    c = con.cursor()
    c.executescript("""
    PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF;
    CREATE VIRTUAL TABLE chunks_bi USING fts5(cid UNINDEXED, body, tokenize='unicode61');
    """)
    t0 = time.time()
    n = 0
    batch = []
    sql = "SELECT id,text FROM chunks ORDER BY id"
    if a.limit:
        sql += f" LIMIT {a.limit}"
    for cid, text in src.execute(sql):
        batch.append((cid, bigrams(text)))
        n += 1
        if len(batch) >= 2000:
            c.executemany("INSERT INTO chunks_bi VALUES(?,?)", batch)
            batch = []
            print(f"  {n} ... {time.time()-t0:.0f}s", flush=True)
    if batch:
        c.executemany("INSERT INTO chunks_bi VALUES(?,?)", batch)
    con.commit()
    c.execute("INSERT INTO chunks_bi(chunks_bi) VALUES('optimize')")
    con.commit()
    con.close()
    print(f"done {n} chunks -> {OUT} {os.path.getsize(OUT)/1048576:.0f} MB {time.time()-t0:.0f}s")


if __name__ == "__main__":
    main()
