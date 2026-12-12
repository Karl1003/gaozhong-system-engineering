import json, re, sys, pathlib

p = pathlib.Path(r"E:\高中系统工程\学业工作台\content\knowledge\quiz.json")
raw = p.read_text(encoding="utf-8")
data = json.loads(raw)

doc = data
qs = doc["questions"]
before = len(qs)
before = len(qs)

WHO = r"(?:小张|小王|小李|小明|小赵|小陈|小刘|小红|小周|小林|小杨|小孙)"
SAY = r"(?:说|认为|提出|觉得|写道|读到|在作业中写|问)"

def clean(q):
    if not isinstance(q, str):
        return q
    s = q
    s = re.sub(r"^" + WHO + r"(?:同学|老师)?\s*" + SAY + r"\s*[:：]?\s*[「“\"](.+)[」”\"]\s*$", r"\1", s)
    s = re.sub(r"^" + WHO + r"(?:同学|老师)?\s*" + SAY + r"\s*[:：]\s*(.+)$", r"\1", s)
    s = re.sub(WHO + r"(?:同学|老师)?\s*" + SAY + r"\s*[:：]?\s*[「“\"]", "", s)
    s = s.replace("」", "").replace("「", "")
    s = re.sub(r"^[，,。；;、\s]+", "", s)
    s = re.sub(r"\s{2,}", " ", s).strip()
    if s and s[-1] not in "。？！?！.”」":
        s += "。"
    return s

changed = 0
for it in qs:
    nq = clean(it.get("q"))
    if nq != it.get("q"):
        it["q"] = nq
        changed += 1
    if isinstance(it.get("exp"), str):
        it["exp"] = re.sub(WHO + r"(?:同学|老师)?\s*" + SAY + r"\s*[:：]?\s*[「“\"]?", "", it["exp"]).replace("」", "")

left = sum(1 for it in qs if isinstance(it.get("q"), str) and "小张" in it["q"])
doc["count"] = len(qs)
p.write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
print(json.dumps({"before": before, "after": len(qs), "changed": changed, "left_zhang": left}, ensure_ascii=False))
