# -*- coding: utf-8 -*-
"""检索层总验收：计数、FTS 命中、卡片文件、命令回环。"""
import json, os, re, sqlite3, subprocess, sys

PY = r"D:\Tools\Python312\python.exe"
KB = r"E:\高中系统工程\产出物\AI检索层\kb.py"
SIYI = r"E:\高中系统工程\产出物\思想方法导引-AI阅读版\_结构化\siyi.sqlite"
MDD = r"E:\高中系统工程\产出物\思想方法导引-AI阅读版\_结构化\方法卡"
ok = True


def chk(cond, msg):
    global ok
    print(("PASS  " if cond else "FAIL  ") + msg)
    if not cond:
        ok = False


c = sqlite3.connect(f"file:{SIYI}?mode=ro", uri=True)
n_m = c.execute("SELECT COUNT(*) FROM methods").fetchone()[0]
n_e = c.execute("SELECT COUNT(*) FROM examples").fetchone()[0]
n_p = c.execute("SELECT COUNT(*) FROM pages").fetchone()[0]
chk((n_m, n_e, n_p) == (284, 919, 1369), f"计数 方法{n_m} 例题{n_e} 页{n_p}")
for subj, m_, e_, p_ in [("数学", 72, 213, 330), ("英语", 68, 201, 348), ("化学", 72, 275, 347), ("物理", 72, 230, 344)]:
    a = c.execute("SELECT COUNT(*) FROM methods WHERE subject=?", (subj,)).fetchone()[0]
    b = c.execute("SELECT COUNT(*) FROM examples WHERE subject=?", (subj,)).fetchone()[0]
    d = c.execute("SELECT COUNT(*) FROM pages WHERE book=?", ({"数学": "math", "英语": "english", "化学": "chemistry", "物理": "physics"}[subj],)).fetchone()[0]
    chk((a, b, d) == (m_, e_, p_), f"{subj} {a}法/{b}例/{d}页")

# FTS 命中
def hit(sql, args):
    return c.execute(sql, args).fetchone()[0]

chk(hit("SELECT COUNT(*) FROM fts_methods WHERE fts_methods MATCH ?", ('"数形" AND "形结" AND "结合"',)) >= 1, "方法全文索引命中 数形结合")
chk(hit("SELECT COUNT(*) FROM fts_methods WHERE fts_methods MATCH ?", ('"公式"',)) >= 1, "方法名索引命中 公式")
chk(hit("SELECT COUNT(*) FROM fts_examples WHERE fts_examples MATCH ?", ('"离心"',)) >= 1, "例题索引命中 离心")
chk(hit("SELECT COUNT(*) FROM fts_pages WHERE fts_pages MATCH ?", ('"苯"',)) >= 1, "页索引命中 苯")

# 空页/空讲解
blank = c.execute("SELECT COUNT(*) FROM pages WHERE text=''").fetchone()[0]
chk(blank == 35, f"空页 {blank}（预期 35）")
bad = c.execute("SELECT COUNT(*) FROM methods WHERE explanation='' OR guide=''").fetchone()[0]
chk(bad == 0, "无空讲解/空首句")
c.close()

# 卡片文件
files = [f for f in os.listdir(MDD) if f.endswith(".md")]
chk(len(files) == 284, f"方法卡文件 {len(files)}")
miss = [f for f in files if "原书方法讲解" not in open(os.path.join(MDD, f), encoding="utf-8").read()]
chk(not miss, f"每个卡片都有方法讲解（缺 {len(miss)}）")
nvar = sum(1 for f in files if "变式导航" in open(os.path.join(MDD, f), encoding="utf-8").read())
chk(nvar == 284, f"每张卡都有变式导航段（{nvar}）")
nex = sum(open(os.path.join(MDD, f), encoding="utf-8").read().count("\n### 例") for f in files)
chk(nex == 919, f"例题层共 919 例（{nex}）")
badfm = [f for f in files if not open(os.path.join(MDD, f), encoding="utf-8").readline().startswith("---")]
chk(not badfm, f"front-matter 完整（异常 {len(badfm)}）")


def run(args):
    r = subprocess.run([PY, KB] + args, capture_output=True, text=True, encoding="utf-8")
    return r.returncode, r.stdout


for args, kw in [
    (["search", "数形结合", "--scope", "siyi", "--json"], "数形结合"),
    (["search", "家庭", "--scope", "ebooks", "--json"], "家庭"),
    (["search", "异化劳动", "--scope", "ebooks", "--json"], "异化劳动"),
    (["search", "公式法", "--scope", "siyi", "--json"], "公式法"),
]:
    code, out = run(args)
    try:
        d = json.loads(out)
        chk(code == 0 and d["count"] >= 1, f"CLI {args[1]} 命中 {d['count']}")
    except Exception as ex:
        chk(False, f"CLI {args[1]} 输出异常 {ex}")

for args in (["method", "math-26", "--json"], ["method", "公式法", "--json"],
             ["page", "math", "13", "--json"], ["chunk", "linin-01-00012", "--json"],
             ["formulas", "math", "27", "--json"]):
    code, out = run(args)
    try:
        d = json.loads(out)
        chk(code == 0 and isinstance(d, dict) and not d.get("error"), f"CLI {args[0]} {args[1]} 可读")
    except Exception as ex:
        chk(False, f"CLI {args[0]} {args[1]} 输出异常 {ex}")

# 公式层：数量、分级、归一文本确实改过符号
code, out = run(["formulas", "math", "27", "--json"])
try:
    d = json.loads(out)
    fs = d["formulas"]
    chk(len(fs) >= 5, f"公式区 math p27 有 {len(fs)} 区")
    chk(any(f["norm"] != f["ocr"] for f in fs), "归一文本与旧 OCR 存在差异（符号已修）")
    chk(any(f.get("grade") for f in fs), "公式区带 LaTeX 分级")
except Exception as ex:
    chk(False, f"公式层校验异常 {ex}")

con = sqlite3.connect(SIYI)
n_f = con.execute("select count(*) from formulas").fetchone()[0]
n_a = con.execute("select count(*) from formulas where grade='A'").fetchone()[0]
n_v = con.execute("select count(*) from formulas where valid=1").fetchone()[0]
con.close()
chk(n_f == n_v and n_f > 3000, f"公式入库 {n_f}（全部 valid）")
chk(n_a >= 15, f"LaTeX 甲级 {n_a} 条")
n_fr = sqlite3.connect(SIYI).execute("select count(*) from formulas where grade='F'").fetchone()[0]
chk(n_fr >= 300, f"分式还原 {n_fr} 处")

print("\n==>", "全部通过" if ok else "有失败项")
sys.exit(0 if ok else 1)

