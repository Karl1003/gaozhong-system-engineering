# -*- coding: utf-8 -*-
"""扫描教材/题库 PDF 与 DOCX/PPTX，生成 OCR 路径索引包。"""
import os, glob, json, csv, warnings
from collections import Counter
from pypdf import PdfReader

warnings.filterwarnings("ignore")

ROOT = r"E:\高中系统工程"
PKG = os.path.join(ROOT, r"03-学习运营\交接包\OCR路径索引包-2026-12-09")
OUT_OCR = os.path.join(PKG, "01-OCR-待转清单.csv")
OUT_DIRECT = os.path.join(PKG, "02-可直接转Markdown清单.csv")
OUT_JSON = os.path.join(PKG, "06-路径索引.json")

ROOTS = [
    os.path.join(ROOT, r"产出物\教材资产"),
    os.path.join(ROOT, r"数据收集\题库与真题"),
]

SUBJECTS = ["语文", "数学", "英语", "物理", "化学", "生物"]


def subject_of(rel: str) -> str:
    for s in SUBJECTS:
        if s in rel:
            return s
    if "生物学" in rel:
        return "生物"
    return "跨科"


def priority_of(rel: str, needs_ocr: bool) -> str:
    if "期末-2026-高一上" in rel:
        return "P0"
    if "教材PDF完整版" in rel:
        return "P0"
    if "武汉卷" in rel and "高一" in rel and "期中" in rel:
        return "P1"
    if "武汉卷" in rel and "高一" in rel and "月考" in rel:
        return "P2"
    if "思想方法导引" in rel:
        return "P3"
    if "高一-同步" in rel:
        return "P2"
    if "高三" in rel or "高考" in rel:
        return "P3"
    return "P2" if needs_ocr else "P1"


def classify_pdf(path: str):
    try:
        r = PdfReader(path)
        n = len(r.pages)
        idxs = sorted(set([0, min(1, n - 1), n // 2, n - 1]))
        chars = []
        for i in idxs:
            try:
                chars.append(len((r.pages[i].extract_text() or "").strip()))
            except Exception:
                chars.append(0)
        avg = sum(chars) / len(chars) if chars else 0
        if avg >= 150:
            kind = "text"
        elif avg >= 20:
            kind = "mixed"
        else:
            kind = "scan"
        return n, round(avg, 1), kind, ""
    except Exception as e:
        return -1, 0, "error", str(e)[:120]


def target_path(rel: str, subject: str, priority: str, needs_ocr: bool) -> str:
    stem = os.path.splitext(os.path.basename(rel))[0]
    safe = stem.replace("/", "_").replace("\\", "_")
    if needs_ocr:
        return os.path.join(ROOT, "02-知识资产", "OCR-Markdown", subject, priority, safe + ".md")
    return os.path.join(ROOT, "02-知识资产", "Markdown转换", subject, safe + ".md")


rows = []
for root in ROOTS:
    if not os.path.isdir(root):
        continue
    for p in glob.glob(os.path.join(root, "**", "*"), recursive=True):
        if not os.path.isfile(p):
            continue
        ext = os.path.splitext(p)[1].lower()
        rel = os.path.relpath(p, ROOT)
        size_mb = round(os.path.getsize(p) / 1024 / 1024, 2)
        if ext == ".pdf":
            pages, avg, kind, err = classify_pdf(p)
            needs_ocr = kind in ("scan", "mixed", "error")
            subject = subject_of(rel)
            prio = priority_of(rel, needs_ocr)
            if kind == "text":
                action = "不需 OCR；直接抽取文本，公式/图表需人工校对"
            elif kind == "mixed":
                action = "混合件：文字层可用，图片区域补 OCR；公式/图表保留截图"
            elif kind == "scan":
                action = "全页 OCR；保留题号、选项、公式、图"
            else:
                action = "先解密/修复 PDF，再 OCR；当前读取失败"
            rows.append({
                "来源路径": p,
                "相对路径": rel,
                "学科": subject,
                "文件类型": "PDF",
                "页数": pages,
                "大小MB": size_mb,
                "文本层判断": kind,
                "平均字符/页": avg,
                "是否需要OCR": "是" if needs_ocr else "否",
                "优先级": prio,
                "OCR建议": action,
                "错误": err,
                "建议目标路径": target_path(rel, subject, prio, needs_ocr),
                "用途": "教材原文" if "教材PDF完整版" in rel else ("高一上期末真题" if "期末-2026-高一上" in rel else "真题/教辅"),
            })
        elif ext in (".docx", ".pptx", ".doc"):
            subject = subject_of(rel)
            prio = "P0" if "教材PDF完整版" in rel else "P1"
            rows.append({
                "来源路径": p,
                "相对路径": rel,
                "学科": subject,
                "文件类型": ext[1:].upper(),
                "页数": "",
                "大小MB": size_mb,
                "文本层判断": "office",
                "平均字符/页": "",
                "是否需要OCR": "否",
                "优先级": prio,
                "OCR建议": "不需 OCR；直接转换为 Markdown，保留标题层级/表格/图片",
                "错误": "",
                "建议目标路径": target_path(rel, subject, prio, False),
                "用途": "教材配套/课件/教辅",
            })

# 去重（同路径只留一条）
seen = set()
unique = []
for r in rows:
    if r["来源路径"] in seen:
        continue
    seen.add(r["来源路径"])
    unique.append(r)
rows = unique

ocr_rows = [r for r in rows if r["是否需要OCR"] == "是"]
direct_rows = [r for r in rows if r["是否需要OCR"] == "否"]

cols = ["优先级", "学科", "文件类型", "是否需要OCR", "文本层判断", "页数", "大小MB", "相对路径", "来源路径", "建议目标路径", "用途", "OCR建议", "错误"]
def write_csv(path, data):
    with open(path, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        for r in sorted(data, key=lambda x: (x["优先级"], x["学科"], x["相对路径"])):
            w.writerow(r)

write_csv(OUT_OCR, ocr_rows)
write_csv(OUT_DIRECT, direct_rows)

summary = {
    "generatedAt": "2026-12-09",
    "roots": ROOTS,
    "total": len(rows),
    "ocr": len(ocr_rows),
    "direct": len(direct_rows),
    "byPriority": dict(Counter(r["优先级"] for r in ocr_rows)),
    "bySubject": dict(Counter(r["学科"] for r in ocr_rows)),
    "byKind": dict(Counter(r["文本层判断"] for r in ocr_rows)),
    "directByType": dict(Counter(r["文件类型"] for r in direct_rows)),
    "directByPriority": dict(Counter(r["优先级"] for r in direct_rows)),
}
with open(OUT_JSON, "w", encoding="utf-8") as f:
    json.dump({"summary": summary, "rows": rows}, f, ensure_ascii=False, indent=2)

print(json.dumps(summary, ensure_ascii=False, indent=2))
print("OCR CSV:", OUT_OCR)
print("DIRECT CSV:", OUT_DIRECT)
print("JSON:", OUT_JSON)
