# -*- coding: utf-8 -*-
"""测试与验收法 v2.3 验收：结构、参数下沉、引用、附则、抽象度。"""
import os, re
from difflib import SequenceMatcher

B = r"E:\高中系统工程\总档案\01-规划\00-纲领\宪法与纲领\下位法"
LAW = os.path.join(B, "测试与验收法-v2.4.md")
OLD = os.path.join(B, "历史", "测试与验收法-v2.3.md")
PARAM = os.path.join(B, "工程参数表-v1.0.md")

law = open(LAW, encoding="utf8").read()
old = open(OLD, encoding="utf8").read()
param = open(PARAM, encoding="utf8").read()

res = []
def ck(name, ok, detail=""):
    res.append((name, ok, detail))
    print(("[PASS] " if ok else "[FAIL] ") + name + (" " + detail if detail else ""))

cn = {"一":1,"二":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9,"十":10,
      "十一":11,"十二":12,"十三":13,"十四":14,"十五":15,"十六":16,"十七":17,"十八":18,
      "十九":19,"二十":20,"二十一":21,"二十二":22,"二十三":23,"二十四":24,"二十五":25}
arts = [cn.get(x) for x in re.findall(r"\*\*第([一二三四五六七八九十]+)条", law)]
arts = [a for a in arts if a]
ck("25 条", len(arts) == 25, f"实测 {len(arts)} 条")
ck("编号 1–25 连续", arts == list(range(1,26)), str(arts))
ck("7 章", law.count("\n## 第") == 7, f"实测 {law.count(chr(10)+'## 第')} 章")
ck("状态块 7章25条", "7 章 25 条" in law)

# 参数下沉：四条正文引对表号
for art, tid in [("第七", "T-05"), ("第十一", "T-01"), ("第十六", "T-03"), ("第十八", "T-04")]:
    m = re.search(r"\*\*" + art + r"条.*?(?=\n\n\*\*第|\Z)", law, re.S)
    seg = m.group(0) if m else ""
    ck(f"第{art}条引 {tid}", tid in seg and "工程参数表" in seg)

ck("第二十三条引参数表", "具体参数由《工程参数表》规定" in law)
ck("附则不写替代 v2.2", "替代 v2.2" not in law)

# 法条正文不写旧数值：只检查条文段，不检查修订表
body = law.split("## 修订依据对照")[0]
for token in ["21.0", "29.7", "2.0 cm", "10%", "3 条", "20 条", "30 条", "10 处"]:
    ck(f"正文无旧值 {token}", token not in body)

# 参数表值齐
for tid in ["T-01","T-02","T-03","T-04","T-05"]:
    ck(f"参数表有 {tid}", tid in param)
for v in ["210×297", "20 mm", "10.5 pt", "1.5 倍", "20 条", "10%", "3 条", "30 条", "10 处"]:
    ck(f"参数表值 {v}", v in param)

# 新旧相似度：只作记录，不作门槛
ratio = SequenceMatcher(None, old, law).ratio()
print(f"[INFO] v2.2 vs v2.3 相似度 {ratio:.3f}")

# 抽象度：正文含具体阈值的条数（排除退出码语义条）
specific = 0
for a in [7, 11, 16, 18]:
    m = re.search(r"\*\*第" + {7:"七",11:"十一",16:"十六",18:"十八"}[a] + r"条.*?(?=\n\n\*\*第|\Z)", law, re.S)
    if m and re.search(r"\d+(\.\d+)?\s*(cm|mm|pt|%|条|处)", m.group(0)):
        specific += 1
ck("四条正文无具体阈值", specific == 0, f"命中 {specific} 条")

fail = [r for r in res if not r[1]]
print(f"\n合计 {len(res)} 项，失败 {len(fail)} 项")
raise SystemExit(0 if not fail else 1)
