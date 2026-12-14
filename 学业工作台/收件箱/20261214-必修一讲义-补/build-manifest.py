import json, os, re

ROOT = r"E:\高中系统工程\学业工作台\收件箱\20261214-必修一讲义-补"
BOOKS = {
    "语文": "必修上册（统编版）",
    "数学": "必修第一册（人教A版）",
    "物理": "必修第一册（人教版2019）",
    "化学": "必修第一册（人教版2019）",
    "生物": "必修1 分子与细胞（人教版2019）",
}
rows, files, total_u, total_q, total_tk = [], [], 0, 0, 0
for subj, book in BOOKS.items():
    rel = f"{subj}/讲义-{subj}.json"
    p = os.path.join(ROOT, rel)
    d = json.load(open(p, encoding="utf-8-sig"))
    u = d["units"]
    q = sum(len(x["quiz"]) for x in u)
    tkp = os.path.join(ROOT, subj, f"待核-{subj}.md")
    txt = open(tkp, encoding="utf-8-sig").read() if os.path.exists(tkp) else ""
    tk = 0 if ("无待核" in txt and len(txt) < 200) else len(re.findall(r"(?m)^\s*[-*|]\s", txt))
    rows.append({"subject": subj, "book": book, "file": rel, "sections": len(u), "quizzes": q, "pending": tk})
    files += [rel, f"{subj}/待核-{subj}.md"]
    total_u += len(u)
    total_q += q
    total_tk += tk

summary = (
    "必修一讲义补缺："
    + "、".join(f"{r['subject']}{r['sections']}节" for r in rows)
    + f"，共 {total_u} 节、{total_q} 道自测、待核 {total_tk} 条；只写上一批（已并库 55 节）未覆盖的节，结构与 teach-*.v1.json 一致。候选包，未改 应用/ 与 子台数据。"
)
m = {
    "title": "必修一讲义补缺（五科）",
    "created": "2026-12-14",
    "target": "knowledge",
    "source": "内容线：数学/物理/生物/语文各一名子智能体，化学与校验由主线完成",
    "summary": summary,
    "subjects": rows,
    "files": ["manifest.json", "规范-补.md", "校验.py", "build-manifest.py", "报告.md"] + files,
    "verified": "python 校验.py → 字段齐全、每节自测恰 2 题、id 唯一、选择题答案在 A–D、无 Markdown 标记与占位词、待核文件齐全；答案正确性由作者自查并报依据，主线抽查。",
    "constraint": "只写 收件箱/20261214-必修一讲义-补/，未改 应用/、content/、子台数据/，未提交 git。",
    "status": "待主线验收",
}
json.dump(m, open(os.path.join(ROOT, "manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"节 {total_u} 题 {total_q} 待核 {total_tk}")
for r in rows:
    print(r["subject"], r["sections"], r["quizzes"], r["pending"])