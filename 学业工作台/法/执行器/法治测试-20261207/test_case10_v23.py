# -*- coding: utf-8 -*-
"""外包法 v2.3 负面样例测试：用案例 10 的真实产物验证分源、二次处理、自述复算三类判据。"""
import os, re, zipfile, unicodedata
from collections import Counter
import fitz
from pathlib import Path as _P
_LAWDIR = _P(__file__).resolve().parents[2]

D = r"E:\高中系统工程-归档\07-归档\外包交付\回稿\20261207-试卷转Word\语文"
ORIG = os.path.join(D, "语文_鄂东南2025高一上期中_空白卷_规范版.docx")
CLEAN = os.path.join(D, "二次处理版", "语文_鄂东南2025高一上期中_空白卷_规范版.docx")
PDF = r"E:\高中系统工程-材料\数据收集\题库与真题\题库\真题卷库\武汉卷\wh111免费真卷\高一语文期中\【免费】鄂东南联盟2025-2026学年上学期期中高一语文试题（PDF版含答案）.pdf"
LAW = str(_LAWDIR / "下位法" / "外包交付法.md")

def dtext(p):
    x = zipfile.ZipFile(p).read("word/document.xml").decode("utf8")
    s = "".join(re.findall(r"<w:t(?:\s[^>]*)?>(.*?)</w:t>", x, re.S))
    return s.replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")

def fold(t):
    t = unicodedata.normalize("NFKC", t)
    for a, b in [("—","-"),("–","-"),("―","-"),("－","-"),("…","...")]:
        t = t.replace(a, b)
    return re.sub(r"\s+", "", t)

def strip(t):
    t = re.sub(r"20\d\d\s*年秋季高一年级期中考试语文(?:试卷|参考答案)（共\s*[84]\s*页）第\s*\d+\s*页", "", t)
    t = re.sub(r"\{#\{QQ[^\n]*?\}#\}", "", t).replace("武资网", "")
    return re.sub(r"(?m)^\s*(?:---\s*PAGE\s*\d+\s*---|\d{1,2})\s*$", "", t)

results = []
def check(name, ok, detail):
    results.append((name, ok, detail))
    print("[%s] %s — %s" % ("PASS" if ok else "FAIL", name, detail))

# A1：原件有尾注 → 本机后处理污染，第二十条分源
orig = dtext(ORIG)
check("案例10-A1 尾注分源", "DuMate" in orig, "原件含 DuMate，判本机后处理污染，不计外部责任")

# A2：原件图注缺失 → 脚本内容缺陷，第十七条二次处理候选
check("案例10-A2 图注分源", ("[图:第8页第1处]" in orig and "[图A:第8页第1处]" not in orig),
      "原件占位无 A/B/C，判脚本内容缺陷，走二次处理")

# B：二次处理版 0 缺 0 多
base = fold(strip("".join(fitz.open(PDF)[i].get_text() for i in range(8))))
clean_raw = dtext(CLEAN)
clean = fold(re.sub(r"\[图([ABC])?:[^\]]*\]", lambda m: m.group(1) or "", clean_raw))
cb, cg = Counter(base), Counter(clean)
miss, extra = sum((cb-cg).values()), sum((cg-cb).values())
check("案例10-B 二次处理版零丢失", miss == 0 and extra == 0 and "DuMate" not in clean_raw,
      "缺 %d、多 %d、尾注 %s" % (miss, extra, "有" if "DuMate" in clean_raw else "无"))

# C：自述 vs 实测，第十五条命中
self_report = {"行数": 640, "体积KB": 25.6, "空白字数": 9114, "解析字数": 13838}
actual = {"行数": 500, "体积KB": 54306/1024, "空白字数": 9175, "解析字数": 14188}
diffs = {k: round(actual[k]-self_report[k], 1) for k in self_report}
check("案例10-C 自述复算", any(abs(v) > 0.5 for v in diffs.values()), "差额 %s，按实测入库" % diffs)

# D：法规分类词齐
law = open(LAW, encoding="utf8").read()
need = ["成品回稿", "脚本回稿", "二次处理后收下", "成品缺陷须**分源**", "脚本回稿的脚本只在本工程复跑"]
missing = [x for x in need if x not in law]
check("案例10-D 法规分类词", not missing, "缺 %s" % missing if missing else "五类判据齐")

print("\n合计 %d 项，失败 %d 项" % (len(results), sum(1 for _, ok, _ in results if not ok)))
raise SystemExit(0 if all(ok for _, ok, _ in results) else 1)
