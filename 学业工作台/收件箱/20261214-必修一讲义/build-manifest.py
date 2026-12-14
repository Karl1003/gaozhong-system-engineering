import json, os, datetime

ROOT = r"E:\高中系统工程\学业工作台\收件箱\20261214-必修一讲义"
BOOKS = {
    "语文": "必修上册（统编版）",
    "数学": "必修第一册（人教A版）",
    "英语": "必修第一册（人教版2019）",
    "物理": "必修第一册（人教版2019）",
    "化学": "必修第一册（人教版2019）",
    "生物": "必修1 分子与细胞（人教版2019）",
}
rows, files, missing, total_u, total_q = [], [], [], 0, 0
for subj, book in BOOKS.items():
    rel = os.path.join(subj, f"讲义-{subj}.json")
    p = os.path.join(ROOT, rel)
    if not os.path.exists(p):
        missing.append(subj)
        continue
    d = json.load(open(p, encoding="utf-8-sig"))
    u = d.get("units", [])
    q = sum(len(x.get("quiz", [])) for x in u)
    rows.append({"subject": subj, "book": book, "file": rel.replace("\\", "/"), "sections": len(u), "quizzes": q})
    files.append(rel.replace("\\", "/"))
    total_u += len(u)
    total_q += q

summary = (
    f"六科必修一讲义（为什么学 + 怎么一步步做）："
    + "、".join(f"{r['subject']}{r['sections']}节" for r in rows)
    + f"，共 {total_u} 节、{total_q} 道自测；每节含 why/judge/steps/demo/pit/quiz/src，格式与子台数据 teach-*.v1.json 一致。"
    "候选包，未合并进 子台数据 与 应用/，未提交 git。"
)

m = {
    "title": "必修一讲义（六科）",
    "created": "2026-12-14",
    "target": "knowledge",
    "source": "内容线：数学/化学/物理/生物/语文各一名子智能体，英语与校验由主线完成",
    "summary": summary,
    "subjects": rows,
    "files": ["manifest.json", "规范.md", "校验.py", "build-manifest.py"] + files,
    "verified": "python 校验.py → 字段齐全、节数达标、id 唯一、选择题答案落在选项内、无 Markdown 标记与占位词；答案正确性由各科作者自查并报验算依据，主线抽查。",
    "constraint": "只写 收件箱/20261214-必修一讲义/，未改 应用/ 与 content/，未提交 git。",
    "status": "待主线验收",
}
if missing:
    m["missing"] = missing

json.dump(m, open(os.path.join(ROOT, "manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"节 {total_u} 题 {total_q} 缺失 {missing}")
for r in rows:
    print(r["subject"], r["sections"], r["quizzes"])