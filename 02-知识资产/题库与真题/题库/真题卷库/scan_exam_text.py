# -*- coding: utf-8 -*-
"""扫描 已下载原卷/高三-高考/ 下所有 PDF，按 pypdf 抽字量判定 文本型/图片型，
并抽取文本型试卷原文到 题目库/raw/ 以便后续拆分。"""
import os, glob, io
from pypdf import PdfReader

ROOT = r"E:/高中系统工程/工作空间/习题负责人/题库/真题卷库/已下载原卷/高三-高考"
OUT  = r"E:/高中系统工程/工作空间/习题负责人/题库/真题卷库/题目库/raw"
os.makedirs(OUT, exist_ok=True)

def extract(pdf):
    try:
        r = PdfReader(pdf)
        txt = []
        for pg in r.pages:
            t = pg.extract_text() or ""
            txt.append(t)
        return "\n".join(txt)
    except Exception as e:
        return f"__ERR__ {e}"

rows = []
for pdf in sorted(glob.glob(os.path.join(ROOT, "**", "*.pdf"), recursive=True)):
    name = os.path.basename(pdf)
    parent = os.path.basename(os.path.dirname(pdf))
    text = extract(pdf)
    n = len(text)
    if text.startswith("__ERR__"):
        kind = "ERROR"
    elif n < 200:
        kind = "图片型(0抽字)"
    else:
        kind = "文本型"
        # 保存文本型原文，文件名带场次前缀
        safe = (parent + "__" + name).replace("/", "_").replace("\\", "_")
        with open(os.path.join(OUT, safe + ".txt"), "w", encoding="utf-8") as f:
            f.write(text)
    rows.append((parent, name, kind, n))

print(f"共扫描 {len(rows)} 个 PDF\n")
print(f"{'场次':<38}{'文件':<40}{'类型':<14}{'字数'}")
print("-"*100)
for parent, name, kind, n in rows:
    print(f"{parent[:36]:<38}{name[:38]:<40}{kind:<14}{n}")
texts = [r for r in rows if r[2]=="文本型"]
print(f"\n文本型(可自动拆分): {len(texts)} 份")
print(f"图片型(需外包OCR): {sum(1 for r in rows if '图片' in r[2])} 份")
print(f"错误: {sum(1 for r in rows if r[2]=='ERROR')} 份")
