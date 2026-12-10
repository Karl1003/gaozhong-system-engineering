# -*- coding: utf-8 -*-
"""493-502 批次只读质检：结构、编码、字段、台账、全局连续性。"""
import os, re, glob, json, collections

ROOT = r"D:\学科知识采集"
DIR_CARD = os.path.join(ROOT, "资料卡")
DIR_EVID = os.path.join(ROOT, "证据")
DIR_EXP = os.path.join(ROOT, "导出包")

SECS = ["## 与既建卡的界分", "## 零·定位与一句话", "## 一·三层被压成一句话",
        "## 二·", "## 三·", "## 四·", "## 五·三层互不替代对照表",
        "## 六·越界十类", "## 七·成立前提六条", "## 八·BIB 回指与邻卡分工",
        "## 九·数值自证", "## 十·证据清单", "## 十一·缺口（登记待补）", "## 十二·一句话结论"]
ESECS = ["## 一·检索记录", "## 二·逐条定级", "## 三·支撑映射", "## 四·反证与冲突", "## 五·缺口"]
PSECS = ["## 一·三层速查", "## 二·判据清单", "## 三·常见误用", "## 四·数值锚点", "## 五·回指"]

problems = []
nums = [str(n) for n in range(493, 503)]
rows = []


def enc_ok(p):
    b = open(p, "rb").read()
    if b[:3] == b"\xef\xbb\xbf":
        problems.append(os.path.basename(p) + " 有 BOM")
    bare = b.replace(b"\r\n", b"").count(b"\n")
    if bare:
        problems.append(os.path.basename(p) + " bareLF=" + str(bare))
    return b, len(b), b.count(b"\r\n")


def section(lines, head):
    try:
        i = lines.index(head)
    except ValueError:
        return []
    out = []
    for ln in lines[i + 1:]:
        if ln.startswith("## "):
            break
        out.append(ln)
    return out


for n in nums:
    cards = [p for p in glob.glob(os.path.join(DIR_CARD, "*KJ-20261207-" + n + "_*.md")) if not p.endswith("_证据.md")]
    evids = glob.glob(os.path.join(DIR_EVID, "*KJ-20261207-" + n + "_*_证据.md"))
    exps = glob.glob(os.path.join(DIR_EXP, "*KJ-20261207-" + n + "_*.md"))
    if not (len(cards) == len(evids) == len(exps) == 1):
        problems.append(n + " 三件数异常 " + str((len(cards), len(evids), len(exps))))
        continue
    cp, ep, pp = cards[0], evids[0], exps[0]
    _, cb, cl = enc_ok(cp)
    _, eb, el = enc_ok(ep)
    _, pb, pl = enc_ok(pp)
    ct = open(cp, encoding="utf-8").read()
    et = open(ep, encoding="utf-8").read()
    pt = open(pp, encoding="utf-8").read()
    lines = ct.split("\n")

    miss = []
    for s in SECS:
        if not any(v.startswith(s) for v in lines if v.startswith("## ")):
            miss.append(s)
    if miss:
        problems.append(n + " 资料卡缺节 " + str(miss))
    for s in ESECS:
        if s not in et:
            problems.append(n + " 证据件缺节 " + s)
    for s in PSECS:
        if s not in pt:
            problems.append(n + " 导出包缺节 " + s)

    if "Label：AIGC" not in ct or "ContentProducer" not in ct:
        problems.append(n + " AIGC 块缺失")
    if '"' in ct or '"' in et or '"' in pt:
        problems.append(n + " 存在直双引号")

    oneline = [x for x in section(lines, "## 一·三层被压成一句话") if x.strip()]
    table = [x for x in section(lines, "## 五·三层互不替代对照表") if x.startswith("|") and "---" not in x][1:]
    over = [x for x in section(lines, "## 六·越界十类") if re.match(r"^\d+\. ", x)]
    prem = [x for x in section(lines, "## 七·成立前提六条") if re.match(r"^\d+\. ", x)]
    calc = [x for x in section(lines, "## 九·数值自证") if x.startswith("|") and "---" not in x][1:]
    evid = [x for x in section(lines, "## 十·证据清单") if x.startswith("|") and "---" not in x][1:]
    gap = [x for x in section(lines, "## 十一·缺口（登记待补）") if x.startswith("- ")]
    gaps = re.findall(r"W-" + n + r"-(\d{2})", ct)

    grade = collections.Counter()
    for r in evid:
        cells = [c.strip() for c in r.strip().strip("|").split("|")]
        if len(cells) >= 2:
            grade[cells[1]] += 1
    if len(oneline) != 3:
        problems.append(n + " 一层压缩条数=" + str(len(oneline)))
    if len(table) != 3:
        problems.append(n + " 对照表行数=" + str(len(table)))
    if len(over) != 10:
        problems.append(n + " 越界条数=" + str(len(over)))
    if len(prem) != 6:
        problems.append(n + " 前提条数=" + str(len(prem)))
    if len(calc) != 8:
        problems.append(n + " 自证项数=" + str(len(calc)))
    if len(gap) != 10:
        problems.append(n + " 缺口条数=" + str(len(gap)))
    if sorted(int(x) for x in gaps) != list(range(1, 11)):
        problems.append(n + " 缺口编号不连续 " + str(sorted(set(gaps))))
    if ("对应资料卡：" + ct.split("\n")[0][2:]) not in et:
        problems.append(n + " 证据件回指不一致")

    rows.append({
        "num": n, "card": (cb, cl), "evid": (eb, el), "exp": (pb, pl),
        "total": cb + eb + pb, "evid_n": len(evid),
        "grade": dict(grade), "calc": len(calc), "over": len(over),
        "premise": len(prem), "gap": len(gap),
        "title": ct.split("\n")[0][2:],
    })

# 全局：编号重号/缺号
allc = [os.path.basename(p) for p in glob.glob(os.path.join(DIR_CARD, "*.md"))]
ids = collections.Counter()
for f in allc:
    m = re.search(r"KJ-\d{8}-(\d{3})", f)
    if m:
        ids[int(m.group(1))] += 1
dup = {k: v for k, v in ids.items() if v > 1}
maxnum = max(ids)
missing = [i for i in range(1, maxnum + 1) if i not in ids]

# 台账
idx = open(os.path.join(ROOT, "台账", "索引.md"), encoding="utf-8").read()
blocks = re.findall(r"## 第(\d+)轮落盘登记（([\d-]+)）", idx)
b241 = [b for b in blocks if 241 <= int(b[0]) <= 250]
reg_bytes = {}
for m in re.finditer(r"编号 KJ-(\d{8})-(\d{3})，学科域[^\n]*\n- 已独占新建三件[^\n]*合计 (\d+) B", idx):
    reg_bytes[m.group(2)] = int(m.group(3))

# 域分布
dom = collections.Counter()
for r in rows:
    dom[r["title"].split("_")[1]] += 1

print(json.dumps({
    "rows": rows,
    "问题": problems,
    "重号": dup,
    "最大号": maxnum,
    "缺号": missing,
    "台账块241-250": b241,
    "台账字节核对": {n: (reg_bytes.get(n), next((r["total"] for r in rows if r["num"] == n), None)) for n in nums},
    "域分布": dict(dom),
    "卡件总数": len(allc),
}, ensure_ascii=False, indent=1))
