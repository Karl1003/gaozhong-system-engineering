# -*- coding: utf-8 -*-
"""本地知识库检索 CLI（零依赖，仅标准库）。

两个库：
  siyi   四本《高中思想方法导引》：方法卡 / 例题 / 页级原文（二元组索引，2 字词可查）
  ebooks 125 本全集选集（毛选、列宁全集、马恩全集、逻辑学）：段落切片

用法：
  python kb.py stats
  python kb.py books
  python kb.py search "异化劳动" --scope all --limit 8 --json
  python kb.py search "数形结合" --scope siyi --subject 数学
  python kb.py method math-01
  python kb.py page math 13
  python kb.py chunk linin-01-00012
"""
import argparse, json, os, re, sqlite3, sys

ROOT = r"E:\高中系统工程\产出物"
SIYI_DB = os.path.join(ROOT, "思想方法导引-AI阅读版", "_结构化", "siyi.sqlite")
CORPUS_DB = os.path.join(ROOT, "电子书库-统一底稿-2026-11-29", "ai", "corpus.sqlite")
CORPUS_BI = os.path.join(ROOT, "电子书库-统一底稿-2026-11-29", "ai", "corpus_bi.sqlite")

CJK = re.compile(r"[\u3400-\u9fff\uf900-\ufaff]+")
ASCII_W = re.compile(r"[A-Za-z][A-Za-z0-9'\-]*")


def conn(path, ro=True):
    if not os.path.exists(path):
        return None
    if ro:
        return sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    return sqlite3.connect(path)


def bigrams(text):
    out = []
    for m in CJK.finditer(text or ""):
        s = m.group(0)
        if len(s) == 1:
            out.append(s)
        else:
            out.extend(s[i:i + 2] for i in range(len(s) - 1))
    for w in ASCII_W.findall(text or ""):
        if len(w) >= 2:
            out.append(w.lower())
    return out


def fts_and_query(q):
    """把查询拆成二元组 AND 查询；纯 1 字或空则返回 None（改用 LIKE）。"""
    grams = bigrams(q)
    if not grams:
        return None
    if len(re.sub(r"\s", "", q)) < 2:
        return None
    seen, parts = set(), []
    for g in grams:
        if g not in seen:
            seen.add(g)
            parts.append('"%s"' % g.replace('"', '""'))
    return " AND ".join(parts)


def snippet(text, q, width=90):
    if not text:
        return ""
    t = re.sub(r"[ \t]+", " ", text)
    i = t.lower().find(q.lower())
    if i < 0:
        for g in bigrams(q):
            i = t.lower().find(g)
            if i >= 0:
                break
    if i < 0:
        s = t[:width * 2]
    else:
        a = max(0, i - width)
        b = min(len(t), i + len(q) + width)
        s = ("…" if a > 0 else "") + t[a:b] + ("…" if b < len(t) else "")
    return s.replace("\n", " ").strip()


# ---------------- siyi ----------------
def siyi_search(q, subject=None, limit=6):
    con = conn(SIYI_DB)
    if con is None:
        return []
    out = []
    fq = fts_and_query(q)
    subj_sql = " AND m.subject=?" if subject else ""
    subj_arg = (subject,) if subject else ()
    if fq:
        rows = con.execute(
            "SELECT m.id,m.name,m.subject,m.pages,m.guide,m.explanation,m.family,m.module,"
            "bm25(fts_methods,0,8.0,1.0) AS r FROM fts_methods f JOIN methods m ON m.id=f.mid "
            "WHERE fts_methods MATCH ?" + subj_sql + " ORDER BY r LIMIT ?",
            (fq,) + subj_arg + (limit,)).fetchall()
    else:
        rows = con.execute(
            "SELECT m.id,m.name,m.subject,m.pages,m.guide,m.explanation,m.family,m.module,0 FROM methods m "
            "WHERE (m.name LIKE ? OR m.explanation LIKE ?)" + subj_sql + " LIMIT ?",
            (f"%{q}%", f"%{q}%") + subj_arg + (limit,)).fetchall()
    for r in rows:
        out.append(dict(scope="siyi", kind="method", id=r[0], title=f"{r[2]}·{r[1]}",
                        subject=r[2], book=f"高中{r[2]}思想方法导引", pages=r[3],
                        text=snippet(r[5] or r[4], q), family=r[6], module=r[7]))

    if fq:
        rows = con.execute(
            "SELECT e.id,e.mid,m.name,m.subject,m.pages,e.stem,e.jieda,e.jiexi,e.sili,e.dianping,"
            "bm25(fts_examples,0,0,1.0) AS r FROM fts_examples f "
            "JOIN examples e ON e.id=f.eid JOIN methods m ON m.id=e.mid "
            "WHERE fts_examples MATCH ?" + subj_sql.replace("m.subject", "m.subject") + " ORDER BY r LIMIT ?",
            (fq,) + subj_arg + (limit,)).fetchall()
    else:
        rows = con.execute(
            "SELECT e.id,e.mid,m.name,m.subject,m.pages,e.stem,e.jieda,e.jiexi,e.sili,e.dianping,0 "
            "FROM examples e JOIN methods m ON m.id=e.mid WHERE e.stem LIKE ? OR e.jieda LIKE ?" + subj_sql + " LIMIT ?",
            (f"%{q}%", f"%{q}%") + subj_arg + (limit,)).fetchall()
    for r in rows:
        body = "\n".join([x for x in (r[5], r[8], r[6], r[7], r[9]) if x])
        out.append(dict(scope="siyi", kind="example", id=r[0], title=f"{r[3]}·{r[2]}·例题",
                        subject=r[3], book=f"高中{r[3]}思想方法导引", pages=r[4],
                        text=snippet(body, q), method=r[1]))

    if fq:
        rows = con.execute(
            "SELECT p.book,p.page,p.page_pdf,p.text,bm25(fts_pages,0,0,1.0) AS r FROM fts_pages f "
            "JOIN pages p ON p.book=f.book AND p.page=f.page WHERE fts_pages MATCH ? "
            "ORDER BY r LIMIT ?", (fq, limit)).fetchall()
    else:
        rows = con.execute("SELECT book,page,page_pdf,text,0 FROM pages WHERE text LIKE ? LIMIT ?",
                           (f"%{q}%", limit)).fetchall()
    names = {"math": "数学", "english": "英语", "chemistry": "化学", "physics": "物理"}
    for r in rows:
        if subject and names.get(r[0]) != subject:
            continue
        out.append(dict(scope="siyi", kind="page", id=f"{r[0]}-p{r[1]}",
                        title=f"{names.get(r[0], r[0])}·第 {r[1]} 页（原 PDF p{r[2]}）",
                        subject=names.get(r[0], r[0]), book=f"高中{names.get(r[0], '')}思想方法导引",
                        pages=f"p{r[1]}", text=snippet(r[3], q)))
    con.close()
    return out


# ---------------- ebooks ----------------
def ebooks_search(q, limit=6):
    out = []
    qlen = len(re.sub(r"\s", "", q))
    con = conn(CORPUS_BI)
    if con is not None and qlen < 3:
        fq = fts_and_query(q)
        if fq:
            con.execute(f"ATTACH DATABASE ? AS src", (CORPUS_DB,))
            rows = con.execute(
                "SELECT c.id,c.book,c.title,c.chapter,c.p0,c.p1,c.text,bm25(chunks_bi,0,1.0) AS r "
                "FROM chunks_bi f JOIN src.chunks c ON c.id=f.cid WHERE chunks_bi MATCH ? ORDER BY r LIMIT ?",
                (fq, limit)).fetchall()
            con.close()
            for r in rows:
                out.append(dict(scope="ebooks", kind="chunk", id=r[0], title=f"{r[2]}·{r[3] or '（无章）'}",
                                book=r[2], pages=f"p{r[4]}–{r[5]}", text=snippet(r[6], q)))
            return out
        con.close()
    con = conn(CORPUS_DB)
    if con is None:
        return out
    if qlen >= 3:
        rows = con.execute(
            "SELECT c.id,c.book,c.title,c.chapter,c.p0,c.p1,c.text,bm25(chunks_fts) AS r "
            "FROM chunks_fts f JOIN chunks c ON c.id=f.id WHERE chunks_fts MATCH ? ORDER BY r LIMIT ?",
            ('"%s"' % q.replace('"', '""'), limit)).fetchall()
    else:
        rows = con.execute(
            "SELECT id,book,title,chapter,p0,p1,text,0 FROM chunks WHERE text LIKE ? LIMIT ?",
            (f"%{q}%", limit)).fetchall()
    con.close()
    for r in rows:
        out.append(dict(scope="ebooks", kind="chunk", id=r[0], title=f"{r[2]}·{r[3] or '（无章）'}",
                        book=r[2], pages=f"p{r[4]}–{r[5]}", text=snippet(r[6], q)))
    return out


def cmd_search(a):
    q = a.query.strip()
    res = []
    if a.scope in ("all", "siyi"):
        res += siyi_search(q, a.subject, a.limit)
    if a.scope in ("all", "ebooks"):
        res += ebooks_search(q, a.limit)
    if a.kind:
        res = [r for r in res if r["kind"] == a.kind]
    res = res[:a.limit]
    if a.json:
        print(json.dumps({"query": q, "count": len(res), "results": res}, ensure_ascii=False, indent=1))
        return
    if not res:
        print(f"没有命中：{q}")
        return
    for i, r in enumerate(res, 1):
        print(f"[{i}] {r['title']}  ({r['pages']})  <{r['scope']}/{r['kind']}/{r['id']}>")
        print(f"    {r['text'][:220]}")


def cmd_method(a):
    con = conn(SIYI_DB)
    if con is None:
        sys.exit("缺少 siyi.sqlite")
    r = con.execute("SELECT id,subject,name,star,family,module,pages,guide,explanation,n_examples,chars "
                    "FROM methods WHERE id=? OR name=?", (a.id, a.id)).fetchone()
    if not r:
        sys.exit(f"没有这个方法：{a.id}")
    exs = con.execute("SELECT id,ex_no,stem,sili,jieda,jiexi,dianping,fansi,extra,xiaojie FROM examples "
                      "WHERE mid=? ORDER BY ex_no", (r[0],)).fetchall()
    con.close()
    out = dict(id=r[0], subject=r[1], name=r[2], star=bool(r[3]), family=r[4], module=r[5],
               pages=r[6], guide=r[7], explanation=r[8], n_examples=r[9], chars=r[10],
               examples=[dict(id=e[0], no=e[1], stem=e[2], sili=e[3], jieda=e[4], jiexi=e[5],
                              dianping=e[6], fansi=e[7], extra=e[8], xiaojie=e[9]) for e in exs])
    if a.json:
        print(json.dumps(out, ensure_ascii=False, indent=1))
        return
    print(f"# {out['name']}（{out['subject']} · {out['pages']}）")
    meta = f"族：{out['family']}" if out["family"] else ""
    if out["module"]:
        meta += f"    原书模块：{out['module']}"
    print(meta.strip() + f"    例题 {out['n_examples']} 道")
    if out["guide"]:
        print(f"\n先读这一句：{out['guide']}")
    print(f"\n## 方法讲解\n{out['explanation']}")
    for e in out["examples"]:
        print(f"\n## 例{e['no']}\n{e['stem']}")
        for k, lab in (("sili", "思路"), ("jieda", "解答"), ("jiexi", "解析"), ("dianping", "点评"), ("fansi", "反思")):
            if e[k]:
                print(f"**{lab}** {e[k]}")


def cmd_page(a):
    con = conn(SIYI_DB)
    if con is None:
        sys.exit("缺少 siyi.sqlite")
    r = con.execute("SELECT page,page_pdf,text FROM pages WHERE book=? AND page=?", (a.book, a.page)).fetchone()
    con.close()
    if not r:
        sys.exit(f"没有这一页：{a.book} p{a.page}")
    if a.json:
        print(json.dumps({"book": a.book, "page": r[0], "page_pdf": r[1], "text": r[2]}, ensure_ascii=False, indent=1))
    else:
        print(f"[{a.book} 第 {r[0]} 页 / 原 PDF p{r[1]}]\n{r[2] or '（本页无文字，见原页图）'}")


def cmd_chunk(a):
    con = conn(CORPUS_DB)
    r = con.execute("SELECT id,book,title,chapter,p0,p1,text FROM chunks WHERE id=?", (a.id,)).fetchone()
    con.close()
    if not r:
        sys.exit(f"没有这个切片：{a.id}")
    if a.json:
        print(json.dumps(dict(id=r[0], book=r[1], title=r[2], chapter=r[3], p0=r[4], p1=r[5], text=r[6]),
                         ensure_ascii=False, indent=1))
    else:
        print(f"[{r[2]} · {r[3] or '（无章）'} · p{r[4]}–{r[5]} · {r[0]}]\n{r[6]}")


def cmd_formulas(a):
    con = conn(SIYI_DB)
    if con is None:
        sys.exit("缺少 siyi.sqlite")
    rows = con.execute("SELECT id,seq,w,h,ocr,norm,latex,grade,ok,img FROM formulas WHERE book=? AND page=? ORDER BY seq",
                       (a.book, a.page)).fetchall()
    con.close()
    if not rows:
        sys.exit(f"没有公式区：{a.book} p{a.page}")
    out = [dict(id=r[0], seq=r[1], w=r[2], h=r[3], ocr=r[4], norm=r[5], latex=r[6], grade=r[7],
                latex_ok=bool(r[8]), img=r[9]) for r in rows]
    if a.json:
        print(json.dumps({"book": a.book, "page": a.page, "count": len(out), "formulas": out},
                         ensure_ascii=False, indent=1))
        return
    print(f"[{a.book} 第 {a.page} 页 · 公式区 {len(out)} 个]")
    for f in out:
        mark = f["grade"] or ("B" if f["latex_ok"] else "-")
        print(f"[{mark}] {f['id']}  {f['w']}×{f['h']}  {f['ocr'][:60]}")
        if f["norm"] and f["norm"] != f["ocr"]:
            print(f"    归一: {f['norm'][:120]}")
        if f["latex"]:
            print(f"    TeX: {f['latex'][:120]}")
        print(f"    图: {f['img']}")


def cmd_books(a):
    rows = []
    con = conn(SIYI_DB)
    if con:
        for r in con.execute("SELECT key,subject,title,pages,methods,examples,chars FROM books"):
            rows.append(dict(scope="siyi", key=r[0], subject=r[1], title=r[2], pages=r[3],
                             methods=r[4], examples=r[5], pages_chars=r[6]))
        con.close()
    con = conn(CORPUS_DB)
    if con:
        for r in con.execute("SELECT key,title,pages,chunks,chars FROM books ORDER BY key"):
            rows.append(dict(scope="ebooks", key=r[0], title=r[1], pages=r[2], chunks=r[3], chars=r[4]))
        con.close()
    if a.json:
        print(json.dumps(rows, ensure_ascii=False, indent=1))
        return
    for r in rows:
        if r["scope"] == "siyi":
            print(f"siyi   {r['key']:<9} {r['title']}  {r['pages']}页 / {r['methods']}法 / {r['examples']}例")
        else:
            print(f"ebooks {r['key']:<9} {r['title']}  {r['pages']}页 / {r['chunks']}片")


def cmd_stats(a):
    out = {}
    con = conn(SIYI_DB)
    if con:
        out["siyi"] = dict(
            methods=con.execute("SELECT COUNT(*) FROM methods").fetchone()[0],
            examples=con.execute("SELECT COUNT(*) FROM examples").fetchone()[0],
            pages=con.execute("SELECT COUNT(*) FROM pages").fetchone()[0],
            chars=con.execute("SELECT SUM(chars) FROM pages").fetchone()[0])
        con.close()
    con = conn(CORPUS_DB)
    if con:
        out["ebooks"] = dict(
            books=con.execute("SELECT COUNT(*) FROM books").fetchone()[0],
            chunks=con.execute("SELECT COUNT(*) FROM chunks").fetchone()[0],
            chars=con.execute("SELECT SUM(n) FROM chunks").fetchone()[0])
        con.close()
    out["corpus_bi"] = os.path.exists(CORPUS_BI)
    print(json.dumps(out, ensure_ascii=False, indent=1))


def main():
    p = argparse.ArgumentParser(prog="kb", description="本地知识库检索（四书 + 125 本全集选集）")
    sp = p.add_subparsers(dest="cmd", required=True)

    s = sp.add_parser("search", help="全文检索")
    s.add_argument("query")
    s.add_argument("--scope", default="all", choices=["all", "siyi", "ebooks"])
    s.add_argument("--subject", default=None, choices=["数学", "英语", "化学", "物理"])
    s.add_argument("--kind", default=None, choices=["method", "example", "page", "chunk"])
    s.add_argument("--limit", type=int, default=6)
    s.add_argument("--json", action="store_true")
    s.set_defaults(func=cmd_search)

    s = sp.add_parser("method", help="看一张方法卡")
    s.add_argument("id")
    s.add_argument("--json", action="store_true")
    s.set_defaults(func=cmd_method)

    s = sp.add_parser("page", help="看四书某一页原文")
    s.add_argument("book", choices=["math", "english", "chemistry", "physics"])
    s.add_argument("page", type=int)
    s.add_argument("--json", action="store_true")
    s.set_defaults(func=cmd_page)

    s = sp.add_parser("formulas", help="看四书某一页的公式区（裁图 + LaTeX）")
    s.add_argument("book", choices=["math", "english", "chemistry", "physics"])
    s.add_argument("page", type=int)
    s.add_argument("--json", action="store_true")
    s.set_defaults(func=cmd_formulas)

    s = sp.add_parser("chunk", help="看 125 本某个切片")
    s.add_argument("id")
    s.add_argument("--json", action="store_true")
    s.set_defaults(func=cmd_chunk)

    s = sp.add_parser("books", help="书目")
    s.add_argument("--json", action="store_true")
    s.set_defaults(func=cmd_books)

    s = sp.add_parser("stats", help="规模统计")
    s.set_defaults(func=cmd_stats)

    a = p.parse_args()
    a.func(a)


if __name__ == "__main__":
    main()

