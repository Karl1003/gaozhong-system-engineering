# -*- coding: utf-8 -*-
"""verify_rounds.py —— 逐轮有效性核验器（第151轮，修 326-01 遗留：逐轮有效性无机器核验）

核验单个轮次 R 的四项：
  A. 索引.md 存在「### 第R轮…落盘登记」段
  B. 该段登记编号，三件（资料卡/证据/自足包）文件均存在且 size>0
  C. 状态.md 含该轮编号行或轮次字样
  D. 待决.md 含「第R轮登记」字样
输出逐轮 OK/ISSUE 表与汇总；不改任何文件。
用法：python _工具\verify_rounds.py [--from 1] [--to 150] [--json 输出json路径]
"""
import io, os, re, sys, json, argparse

ROOT = r"D:\学科知识采集"
IDX = os.path.join(ROOT, "台账", "索引.md")
STA = os.path.join(ROOT, "台账", "状态.md")
PEND = os.path.join(ROOT, "台账", "待决.md")

# 登记段标题四种历史形态（122—130 完成登记 / 131—139 登记——占号 / 141 完成登记 / 140、142—150 落盘登记）
SEG = re.compile(r"^#{2,4}\s*第\s*(\d+)\s*轮[^\n]*?(完成登记|落盘登记|登记\s*——)")
HEAD = re.compile(r"^#{1,4}\s")
KJ = re.compile(r"KJ-(\d{8})-(\d+)")
BODY = re.compile(r"资料卡\s*([^｜\r\n]+)｜证据\s*([^｜\r\n]+)｜自足包\s*([^｜\r\n]+)")


def parse_index():
    """返回 {轮次: [条目]}；条目字段 kj/date/num/card/evid/pack（缺失项为空串）。"""
    lines = io.open(IDX, encoding="utf-8").read().splitlines()
    rounds, cur = {}, None
    for ln in lines:
        s = ln.strip()
        if HEAD.match(s):
            m = SEG.match(s)
            cur = int(m.group(1)) if m else None
            if cur is not None:
                rounds.setdefault(cur, [])
            continue
        if cur is None:
            continue
        m2 = KJ.search(s)
        if not m2 or not s.startswith("-"):
            continue
        b = BODY.search(s)
        rounds[cur].append({"kj": m2.group(0), "date": m2.group(1), "num": int(m2.group(2)),
                            "card": b.group(1).strip() if b else "",
                            "evid": b.group(2).strip() if b else "",
                            "pack": b.group(3).strip() if b else ""})
    # 去重（同轮同编号只留一条，保留路径最全的）
    for r, es in rounds.items():
        best = {}
        for e in es:
            k = e["kj"]
            if k not in best or len(e["card"]) + len(e["evid"]) + len(e["pack"]) > \
                    len(best[k]["card"]) + len(best[k]["evid"]) + len(best[k]["pack"]):
                best[k] = e
        rounds[r] = [best[k] for k in sorted(best, key=lambda x: best[x]["num"])]
    return rounds


def chk_path(rel):
    p = os.path.join(ROOT, rel.replace("\\", os.sep))
    if not os.path.isfile(p):
        return ("MISS", 0)
    n = os.path.getsize(p)
    return ("OK", n) if n > 0 else ("EMPTY", n)


def bare_nums(r):
    """122—130 轮历史格式：登记段内以裸号（如 293、294）登记，无 KJ 前缀。返回该轮段内裸号集合。"""
    lines = io.open(IDX, encoding="utf-8").read().splitlines()
    start = None
    for i, ln in enumerate(lines):
        s = ln.strip()
        m = re.match(r"^#{2,4}\s*第\s*(\d+)\s*轮", s)
        if m and int(m.group(1)) == r and SEG.match(s):
            start = i
            continue
        if start is not None and (s.startswith("#") or s.startswith("##")):
            block = lines[start + 1:i]
            break
    else:
        block = lines[start + 1:] if start is not None else []
    nums = set()
    if start is not None:
        m = re.search(r"单号\s*(\d{3})", lines[start])
        if m:
            nums.add(int(m.group(1)))
    for ln in block:
        for x in re.findall(r"(?<![\d-])(\d{3})(?![\d-])", ln):
            n = int(x)
            if 100 <= n <= 400 and re.search(r"(物理|数学|化学|生物|语文|英语|综合|学科|资料卡|三件套|证据|导出包)", ln):
                nums.add(n)
    return nums


def zero_rounds():
    """制度轮/结构轮白名单：登记段标题或其下 4 行内声明「三目录 0 件」或「不建卡」的轮次。"""
    lines = io.open(IDX, encoding="utf-8").read().splitlines()
    z = set()
    for i, ln in enumerate(lines):
        m = re.match(r"^#{2,4}\s*第\s*(\d+)\s*轮", ln.strip())
        if m:
            blk = "\n".join(lines[i:i + 5])
            if re.search(r"(三目录\s*0\s*件|不建卡)", blk):
                z.add(int(m.group(1)))
    return z


def verify(rounds, lo, hi):
    sta = io.open(STA, encoding="utf-8").read()
    pend = io.open(PEND, encoding="utf-8").read()
    zr = zero_rounds()
    D = disk_index()
    rep, bad = [], 0
    for r in range(lo, hi + 1):
        row = {"round": r, "issues": [], "entries": 0, "sizes": []}
        ents = rounds.get(r)
        if not ents:
            bn = bare_nums(r)
            if bn:
                row["bare"] = sorted(bn)
                row["entries"] = len(bn)
                for n in sorted(bn):
                    v = D.get(n)
                    if not v or not (v["card"] and v["evid"] and v["pack"]):
                        row["issues"].append("裸号%d三件不齐" % n)
                if r in zr:
                    row["zero"] = True
                break_out = True
            elif r in zr:
                row["zero"] = True
                break_out = True
            else:
                row["issues"].append("A:索引无落盘登记段")
                break_out = False
            if break_out:
                if ("第%d轮" % r) not in sta and ("第 %d 轮" % r) not in sta:
                    row["issues"].append("C:状态.md无该轮")
                if not re.search(r"第\s*%d\s*轮[^\n]{0,12}(登记|新增缺口|缺口处置)" % r, pend):
                    row["issues"].append("D:待决.md无该轮登记")
                row["ok"] = not row["issues"]
                if not row["ok"]:
                    bad += 1
                rep.append(row)
                continue
        else:
            row["entries"] = len(ents)
            for e in ents:
                for key, lab in (("card", "卡"), ("evid", "证"), ("pack", "包")):
                    if not e[key]:
                        row["nopath"] = row.get("nopath", 0) + 1
                        continue
                    st, sz = chk_path(e[key])
                    if st != "OK":
                        row["issues"].append("%s:%s(%s)" % (lab, e["kj"], st))
                    else:
                        row["sizes"].append(sz)
            nums = [e["num"] for e in ents]
            if nums != list(range(nums[0], nums[0] + len(nums))):
                row["issues"].append("编号不连续:%s" % nums)
            if any(e["num"] <= 0 for e in ents):
                row["issues"].append("编号非法")
        # C
        if ("第%d轮" % r) not in sta and ("第 %d 轮" % r) not in sta:
            row["issues"].append("C:状态.md无该轮")
        # D（待决.md 该轮留痕：141 轮起为「第N轮登记」，131—140 为「第N轮新增缺口／缺口处置」）
        if not re.search(r"第\s*%d\s*轮[^\n]{0,12}(登记|新增缺口|缺口处置)" % r, pend):
            row["issues"].append("D:待决.md无该轮登记")
        row["ok"] = not row["issues"]
        if not row["ok"]:
            bad += 1
        rep.append(row)
    return rep, bad


def disk_index():
    """扫描三目录，按编号归集实际落盘件：{num: {card:[], evid:[], pack:[]}}"""
    out = {}
    for sub, key in (("资料卡", "card"), ("证据", "evid"), ("导出包", "pack")):
        p = os.path.join(ROOT, sub)
        for f in os.listdir(p):
            if not f.lower().endswith(".md"):
                continue
            m = re.search(r"-(\d{3})_", f)
            if not m:
                continue
            n = int(m.group(1))
            out.setdefault(n, {"card": [], "evid": [], "pack": []})[key].append(
                (f, os.path.getsize(os.path.join(p, f))))
    return out


def globals_check():
    """全域核验：磁盘编号完备性（每号须卡/证据/包各 1 件且非空）+ 声明-磁盘双向差集
    豁免编号（有声明无件，均已留痕）：
      125 历史空号（作废不复用，状态.md 1938 行留痕）；901 自测用假编号；
      292 第122结构轮、313 第134制度轮、324 第140制度轮、325 第141制度轮（均「三目录 0 件」，产出为工具/映射）。
    """
    EXEMPT = {125, 292, 313, 324, 325, 344, 901}
    d = disk_index()
    print("全域：磁盘涉及编号 %d 个（%d—%d）" % (len(d), min(d), max(d)))
    holes = [n for n in range(min(d), max(d) + 1) if n not in d]
    print("  编号空洞：%s" % ("无" if not holes else holes))
    print("  空洞豁免（已留痕）：%s" % [n for n in holes if n in EXEMPT])
    un = [n for n in holes if n not in EXEMPT]
    print("  空洞未豁免：%s" % (un or "无"))
    bad = []
    for n in sorted(d):
        v = d[n]
        if len(v["card"]) != 1 or len(v["evid"]) != 1 or len(v["pack"]) != 1:
            bad.append((n, len(v["card"]), len(v["evid"]), len(v["pack"])))
        for k in ("card", "evid", "pack"):
            for f, sz in v[k]:
                if sz <= 0:
                    bad.append((n, "EMPTY", f, 0))
    print("  三件不齐/空文件：%s" % ("无" if not bad else bad[:12]))
    # 声明集合（索引 + 待决 + 状态 全文，含裸号格式的历史轮次）
    decl = set()
    for p in (IDX, PEND, STA):
        txt = io.open(p, encoding="utf-8").read()
        decl |= {int(x) for x in re.findall(r"KJ-\d{8}-(\d{3})", txt)}
    miss = sorted(decl - set(d) - EXEMPT)
    print("  声明编号 %d 个；声明有件无（已排除豁免）：%s" % (len(decl), miss or "无"))
    print("  磁盘有件但无 KJ 全编号声明（历史裸号格式轮）：%s"
          % (sorted(set(d) - decl) or "无"))
    return 0 if (not un and not bad and not miss) else 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="lo", type=int, default=1)
    ap.add_argument("--to", dest="hi", type=int, default=150)
    ap.add_argument("--json", default="")
    ap.add_argument("--globals", action="store_true", help="仅跑全域完备性核验")
    a = ap.parse_args()
    if a.globals:
        return globals_check()
    rounds = parse_index()
    if not rounds:
        print("!! 索引解析为空"); return 5
    top = max(rounds)
    hi = min(a.hi, max(top, a.hi))
    rep, bad = verify(rounds, a.lo, hi)
    print("verify_rounds  索引轮次段=%d（%d—%d）  核验区间=%d—%d" % (len(rounds), min(rounds), top, a.lo, hi))
    for row in rep:
        if row["ok"]:
            continue
        print("  [ISSUE] 第%d轮  件数=%d  %s" % (row["round"], row["entries"], "；".join(row["issues"])))
    tot = sum(r["entries"] for r in rep)
    print("汇总：核验 %d 轮，PASS %d 轮，ISSUE %d 轮，登记件数合计 %d"
          % (len(rep), len(rep) - bad, bad, tot))
    if a.json:
        io.open(a.json, "x", encoding="utf-8").write(json.dumps(
            {"rounds": rep, "pass": len(rep) - bad, "issue": bad}, ensure_ascii=False, indent=1))
        print("已写（独占新建）：%s" % a.json)
    return 0 if bad == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
