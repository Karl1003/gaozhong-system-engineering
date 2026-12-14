import json, os, re, sys

ROOT = r"E:\高中系统工程\学业工作台\收件箱\20261214-必修一讲义-补"
SUBJ = {"语文": "YW", "数学": "SX", "物理": "WL", "化学": "HX", "生物": "SW"}
TOP = ["id", "version", "updated", "subject", "note", "units"]
UNIT = ["id", "section", "chapter", "title", "why", "judge", "steps", "demo", "pit", "quiz", "src"]
BAD_WORDS = ["见上节", "见上文", "见前节", "自行补充", "根据教材", "待补", "TODO", "此处略", "从略"]
VAGUE = ["理解", "掌握", "了解", "体会"]
fails = []


def chk(cond, msg):
    if not cond:
        fails.append(msg)


def scan(t, where):
    for w in BAD_WORDS:
        if w in t:
            fails.append(f"{where}: 占位词「{w}」")
    if "**" in t or "##" in t:
        fails.append(f"{where}: 含 Markdown 标记")
    if re.search(r"(?m)^\s*[-*]\s", t):
        fails.append(f"{where}: 含 Markdown 列表符")


total_q = 0
for subj, code in SUBJ.items():
    p = os.path.join(ROOT, subj, f"讲义-{subj}.json")
    if not os.path.exists(p):
        fails.append(f"{subj}: 文件缺失")
        continue
    try:
        d = json.loads(open(p, encoding="utf-8-sig").read())
    except Exception as e:
        fails.append(f"{subj}: JSON 解析失败 {e}")
        continue
    for k in TOP:
        chk(k in d, f"{subj}: 顶层缺 {k}")
    chk(d.get("id") == f"teach-{code}", f"{subj}: id 应为 teach-{code}")
    chk(d.get("subject") == subj, f"{subj}: subject 不符")
    units = d.get("units") or []
    ids = set()
    for i, u in enumerate(units):
        tag = f"{subj}#{u.get('id','?')}"
        for k in UNIT:
            chk(k in u, f"{tag}: 缺字段 {k}")
        uid = u.get("id", "")
        chk(uid.startswith(code + "-JY-"), f"{tag}: id 前缀不对")
        chk(uid not in ids, f"{tag}: id 重复")
        ids.add(uid)
        for k in ["section", "chapter", "title", "why", "judge", "src"]:
            v = u.get(k)
            chk(isinstance(v, str) and v.strip(), f"{tag}: {k} 为空")
            if isinstance(v, str):
                scan(v, f"{tag}.{k}")
        chk("人教版" in u.get("src", "") or "统编版" in u.get("src", ""), f"{tag}: src 未标教材版本")
        steps = u.get("steps") or []
        chk(3 <= len(steps) <= 6, f"{tag}: steps {len(steps)} 不在 3-6")
        for s in steps:
            chk(isinstance(s, str) and len(s) >= 12, f"{tag}: step 过短")
            scan(s, f"{tag}.step")
            for w in VAGUE:
                if re.search(w + r"[，。；]?$", s.strip()):
                    fails.append(f"{tag}.step 以空话收尾「{w}」: {s}")
        demo = u.get("demo") or {}
        chk(isinstance(demo.get("q"), str) and len(demo["q"]) >= 5, f"{tag}: demo.q 缺失")
        chk(isinstance(demo.get("a"), str) and len(demo["a"]) >= 50, f"{tag}: demo.a 过短")
        for k in ("q", "a"):
            if isinstance(demo.get(k), str):
                scan(demo[k], f"{tag}.demo.{k}")
        pit = u.get("pit") or []
        chk(2 <= len(pit) <= 4, f"{tag}: pit {len(pit)} 不在 2-4")
        for s in pit:
            chk(isinstance(s, str) and len(s) >= 12, f"{tag}: pit 过短")
            scan(s, f"{tag}.pit")
        quiz = u.get("quiz") or []
        chk(len(quiz) == 2, f"{tag}: quiz {len(quiz)} ≠ 2")
        for j, q in enumerate(quiz):
            qt = f"{tag}.quiz{j+1}"
            chk(isinstance(q.get("q"), str) and q["q"].strip(), f"{qt}: q 缺失")
            chk(isinstance(q.get("exp"), str) and q["exp"].strip(), f"{qt}: exp 缺失")
            scan(str(q.get("q", "")) + str(q.get("exp", "")), qt)
            if "opts" in q:
                o = q["opts"]
                chk(isinstance(o, list) and len(o) == 4, f"{qt}: opts 不是 4 项")
                if isinstance(o, list):
                    chk(len(set(o)) == len(o), f"{qt}: opts 重复")
                    chk(all(str(x)[:1] in "ABCD" for x in o), f"{qt}: opts 缺字母前缀")
                    chk(q.get("a") in [str(x)[:1] for x in o], f"{qt}: 答案不在选项内")
            else:
                chk(isinstance(q.get("a"), str) and q["a"].strip(), f"{qt}: 无 opts 时 a 须为答案")
        total_q += len(quiz)
    tk = os.path.join(ROOT, subj, f"待核-{subj}.md")
    chk(os.path.exists(tk), f"{subj}: 缺 待核-{subj}.md")

print(f"自测合计 {total_q}")
for f in fails:
    print("FAIL", f)
print(f"RESULT: {len(fails)} FAIL")
sys.exit(1 if fails else 0)