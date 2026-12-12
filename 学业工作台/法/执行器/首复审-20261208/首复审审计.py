# -*- coding: utf-8 -*-
"""首复审（2026-12-08）机械审计：版本一致、条数一致、跨法条号存在、内嵌版本新鲜度、复审日、失效代行句、活页件头部与状态块引用、补丁登记。
只读；不改任何法条。输出逐项 PASS/FAIL 与汇总。可复用于季度复审。"""
import os, re, sys
from pathlib import Path as _P
_LAWDIR = _P(__file__).resolve().parents[2]

B = str(_LAWDIR / "下位法")

# (简称, 文件名) —— 顺序即登记表顺序
LAWS = [
    ("工程立法法", "工程立法法.md"),
    ("守宪与回执法", "守宪与回执法.md"),
    ("裁定法", "裁定法.md"),
    ("测试与验收法", "测试与验收法.md"),
    ("外包交付法", "外包交付法.md"),
    ("更新与版本演进法", "更新与版本演进法.md"),
    ("数据接口与信息治理法", "数据接口与信息治理法.md"),
]

CN = {'一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9}


def cn2int(s):
    if s == '十':
        return 10
    if '十' in s:
        a, b = s.split('十')
        return (CN[a] if a else 1) * 10 + (CN[b] if b else 0)
    return CN[s]


def load(fn):
    return open(os.path.join(B, fn), encoding="utf8").read()


texts, vers, narts = {}, {}, {}
for name, fn in LAWS:
    t = load(fn)
    texts[name] = t
    m = re.match(r"#\s+\S+?\s*v(\d+\.\d+)", t.splitlines()[0])
    vers[name] = m.group(1) if m else "?"
    arts = [cn2int(x) for x in re.findall(r"\*\*第([一二三四五六七八九十]+)条", t)]
    narts[name] = max(arts) if arts else 0

res = []


def ck(name, ok, detail=""):
    res.append(ok)
    print("[%s] %s %s" % ("PASS" if ok else "FAIL", name, detail))


print("== 一、文件名不带版本号 / 标题版本可读 ==")
for name, fn in LAWS:
    has_ver = bool(re.search(r"-v\d+(?:\.\d+)*(?:\.bak[^\\/]*)?$", fn))
    ck("文件名无版本 " + name, (not has_ver) and vers[name] != "?",
       "文件名 %s / 标题 v%s" % (fn, vers[name]))

print("\n== 二、状态块章条数 vs 正文 ==")
for name, fn in LAWS:
    t = texts[name]
    chaps = len(re.findall(r"^## (第[一二三四五六七八九十]+章)", t, re.M))
    m = re.search(r"已定粒度\s*\|\s*(\d+)\s*章\s*(\d+)\s*条", t)
    if not m:
        ck("状态块粒度 " + name, False, "状态块无「X 章 Y 条」")
        continue
    ck("状态块粒度 " + name, int(m.group(2)) == narts[name] and int(m.group(1)) == chaps,
       "状态块 %s 章 %s 条 / 实测 %d 章 %d 条" % (m.group(1), m.group(2), chaps, narts[name]))

print("\n== 三、条号连续 ==")
for name, fn in LAWS:
    arts = [cn2int(x) for x in re.findall(r"\*\*第([一二三四五六七八九十]+)条", texts[name])]
    miss = [i for i in range(1, narts[name] + 1) if i not in arts]
    dup = sorted({a for a in arts if arts.count(a) > 1})
    ck("编号连续 " + name, not miss and not dup,
       "1–%d，缺 %s，重 %s" % (narts[name], miss or "无", dup or "无"))

print("\n== 四、跨法条号存在性 ==")
total_ref, bad = 0, []
for name, _ in LAWS:
    for m in re.finditer(r"《([^》]+?)(?:\s*v\d+\.\d+)?》第([一二三四五六七八九十]+)条", texts[name]):
        target, num = m.group(1), cn2int(m.group(2))
        if target not in narts:
            continue
        total_ref += 1
        if num > narts[target]:
            bad.append("%s→《%s》第%d条（该法共 %d 条）" % (name, target, num, narts[target]))
ck("跨法引用条号均在范围内", not bad, "共 %d 处；越界 %s" % (total_ref, bad or "无"))

print("\n== 五、内嵌版本新鲜度（专项法引用他法版本） ==")
stale = []
for name, _ in LAWS:
    for m in re.finditer(r"《([^》v]+?)\s*v(\d+\.\d+)》", texts[name]):
        target, v = m.group(1), m.group(2)
        if target in vers and target != name and v != vers[target]:
            stale.append("%s 引《%s v%s》，现行 v%s" % (name, target, v, vers[target]))
ck("无引用旧版本", not stale, "；".join(stale) if stale else "0 处")

print("\n== 六、复审日写法 ==")
for name, _ in LAWS:
    m = re.search(r"复审日\s*\|\s*([^|\n]+)", texts[name])
    d = m.group(1).strip() if m else "无"
    ck("复审日可读 " + name, bool(m), d)

print("\n== 七、失效代行句（只扫条文正文，不扫题注） ==")
for name, _ in LAWS:
    hits = [ln for ln in texts[name].splitlines() if ln.startswith("**第") and "未建前" in ln]
    ck("无失效代行句 " + name, not hits,
       "；".join(h.strip()[:60] for h in hits) if hits else "0 处")

print("\n== 八、判据入口 ==")
for name, _ in LAWS:
    ck("状态块有判据入口 " + name, re.search(r"判据入口\s*\|", texts[name]) is not None)

print("\n== 九、活页件头部版本引用新鲜度（配套件／台账，只扫前 8 行） ==")
AUX = [
    ("工程法登记表", "工程法登记表.md"),
    ("工程参数表", "工程参数表.md"),
    ("工程术语表", "工程术语表.md"),
    ("数据冲突登记", "数据冲突登记.md"),
    ("转交台账", "转交台账.md"),
    ("裁定台账", "裁定台账.md"),
    ("数据地图", "数据地图.md"),
    ("下位法推进顺序", os.path.join("过程", "下位法推进顺序-v1.0.md")),
    ("外包派单包模板", "外包派单包模板.md"),
]
allv = dict(vers)
allv.update({"工程宪法": "3.0", "工程术语表": "1.0", "工程参数表": "1.0"})
for label, fn in AUX:
    p = os.path.join(B, fn)
    head = "\n".join(open(p, encoding="utf8").read().splitlines()[:8])
    bad = ["《%s v%s》应 v%s" % (m.group(1), m.group(2), allv[m.group(1)])
           for m in re.finditer(r"《([^》v]+?)\s*v(\d+\.\d+)》", head)
           if m.group(1) in allv and m.group(2) != allv[m.group(1)]]
    ck("头部引用新鲜 " + label, not bad, "；".join(bad) if bad else "0 处")

print("\n== 十、活页件状态块版本引用新鲜度（配套件／台账，只扫末 15 行） ==")
SHORT = {"守宪法": "守宪与回执法", "数据法": "数据接口与信息治理法", "裁定法": "裁定法",
         "测试法": "测试与验收法", "外包法": "外包交付法", "更新法": "更新与版本演进法",
         "立法法": "工程立法法"}
for label, fn in AUX:
    p = os.path.join(B, fn)
    tail = "\n".join(open(p, encoding="utf8").read().splitlines()[-15:])
    bad = ["《%s v%s》应 v%s" % (m.group(1), m.group(2), allv[m.group(1)])
           for m in re.finditer(r"《([^》v]+?)\s*v(\d+\.\d+)》", tail)
           if m.group(1) in allv and m.group(2) != allv[m.group(1)]]
    for m in re.finditer(r"(守宪法|数据法|裁定法|测试法|外包法|更新法|立法法)\s*v(\d+\.\d+)", tail):
        full = SHORT[m.group(1)]
        if full in allv and m.group(2) != allv[full]:
            bad.append("%s v%s 应 v%s" % (m.group(1), m.group(2), allv[full]))
    ck("状态块引用新鲜 " + label, not bad, "；".join(sorted(set(bad))) if bad else "0 处")

print("\n== 十一、补丁登记（测试法 v2.5 第二十五条落地） ==")
_pb = os.path.join(B, "补丁登记.md")
if not os.path.exists(_pb):
    ck("补丁登记存在", False, "缺 补丁登记.md")
else:
    ck("补丁登记存在", True, "在盘")
    _pbt = open(_pb, encoding="utf8").read()
    _need = ["补在哪", "为什么", "何时转正或拆", "状态"]
    _miss = [x for x in _need if x not in _pbt]
    ck("补丁登记字段齐", not _miss, ("缺 " + "／".join(_miss)) if _miss else "4 字段齐")
    _rows = [ln for ln in _pbt.splitlines() if re.match(r"^\|\s*P-\d+", ln)]
    _bad = []
    for _ln in _rows:
        _cells = [c.strip() for c in _ln.strip().strip("|").split("|")]
        _pid = _cells[0]
        if len(_cells) < 5:
            _bad.append(_pid + " 列不足")
            continue
        _st, _when = _cells[-1], _cells[-2]
        if _st not in ("在册", "已转正", "已拆", "已撤销"):
            _bad.append("%s 状态非枚举：%s" % (_pid, _st))
        elif not re.search(r"\d{4}-\d{2}", _when):
            _bad.append("%s %s 但无到期/完成日" % (_pid, _st))
    ck("补丁行状态与日期可读", not _bad, ("；".join(_bad)) if _bad else "%d 行" % len(_rows))

print("\n合计 %d 项，失败 %d 项" % (len(res), sum(1 for x in res if not x)))
sys.exit(0 if all(res) else 1)
