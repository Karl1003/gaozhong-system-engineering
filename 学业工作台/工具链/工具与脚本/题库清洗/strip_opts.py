import json, re, pathlib
p = pathlib.Path(r"E:\高中系统工程\学业工作台\content\knowledge\quiz.json")
d = json.loads(p.read_text(encoding="utf-8"))
WHO = r"(?:小张|小王|小李|小明|小赵|小陈|小刘|小红|小周|小林|小杨|小孙)"
SAY = r"(?:说|认为|提出|觉得|写道|读到|问)"
pat1 = re.compile(r"^" + WHO + r"(?:同学|老师)?\s*" + SAY + r"\s*[:：]?\s*[「“\"](.+)[」”\"]\s*[。.]?$")
pat2 = re.compile(WHO + r"(?:同学|老师)?\s*" + SAY + r"\s*[:：]?\s*[「“\"]")
n = 0
for it in d["questions"]:
    opts = it.get("opts")
    if isinstance(opts, list):
        new = []
        for o in opts:
            if isinstance(o, str) and re.search(WHO, o):
                m = pat1.match(o.strip())
                s = m.group(1) if m else pat2.sub("", o).replace("」", "").replace("「", "")
                s = s.strip()
                if s and s[-1] not in "。？！?”」":
                    s += "。"
                new.append(s); n += 1
            else:
                new.append(o)
        it["opts"] = new
p.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
s = p.read_text(encoding="utf-8")
print(json.dumps({"opts_fixed": n, "left": s.count("小张")}, ensure_ascii=False))
