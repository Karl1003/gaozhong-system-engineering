import json, re, pathlib
p = pathlib.Path(r"E:\高中系统工程\学业工作台\content\knowledge\quiz.json")
doc = json.loads(p.read_text(encoding="utf-8"))
WHO = r"(?:小张|小王|小李|小明|小赵|小陈|小刘|小红|小周|小林|小杨|小孙)"
pat = re.compile(WHO + r"(?:同学|老师)?的(?:说法|观点|判断|结论|理解)")
n = 0
for it in doc["questions"]:
    for k in ("exp", "q", "a", "b"):
        v = it.get(k)
        if isinstance(v, str) and pat.search(v):
            it[k] = pat.sub("题干说法", v); n += 1
p.write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
rest = [ (it["no"], k) for it in doc["questions"] for k in ("q","exp") if isinstance(it.get(k),str) and "小张" in it[k] ]
print(json.dumps({"fixed": n, "rest": len(rest)}, ensure_ascii=False))
