# -*- coding: utf-8 -*-
"""dupcheck.py —— 通道乙审计器（第130轮，对应缺口 299-01）

审计 autolabel.py 的核心假设：同一编号多处出现时，"最大轮次的行为最新状态"。
本脚本把该假设拆成可检验的子命题：
  H1  冲突集中"人工 OPEN / 自动 CLOSED"的编号，其最高轮次行确实含完成式词。
  H2  这些最高轮次行属于"描述性/旁述"语境（叙述他项已闭、或仅提及），而非"该编号自身状态行"。
  H3  因此 autolabel 的误判不是规则粗疏，而是**选行假设本身失效**。
判定口径：H1 与 H2 同时成立 ⇒ 通道乙成立，299-01 可闭。
用法：python _工具\dupcheck.py   退出码 0=通道乙成立 2=不成立 3=数据不足
"""
import io, os, re, sys, json

ROOT = r"D:\学科知识采集"
PEND = os.path.join(ROOT, "台账", "待决.md")
OUT  = os.path.join(ROOT, "台账", ".dupcheck130_result.json")

NUM = re.compile(r"(?<![\d-])(\d{3})-(\d{2})(?![\d])")
RND = re.compile(r"第\s*(\d{1,3})\s*轮")
DONE = ("闭合", "已完成", "已落盘", "结项", "已解决", "已补", "已完成并")
WEAK = ("未闭", "缺口", "待", "部分", "未完成", "尚未", "歧义", "未核")

# 冲突集中"人工 OPEN / 自动 CLOSED"的 28 条（KJ-291 记载）
CONF_OPEN_AUTO_CLOSED = (
    ["271-03"] + ["272-%02d" % i for i in range(1, 5)]
    + ["277-%02d" % i for i in range(1, 5)]
    + ["278-%02d" % i for i in range(1, 5)] + ["279-03"]
    + ["285-%02d" % i for i in range(1, 4)]
    + ["286-%02d" % i for i in range(1, 5)]
    + ["287-%02d" % i for i in range(1, 4)]
    + ["288-%02d" % i for i in range(1, 5)]
)

def load():
    lines = io.open(PEND, encoding="utf-8").read().splitlines()
    # 为每行标注"最近的上文轮次"
    cur, tagged = 0, []
    for i, ln in enumerate(lines, 1):
        m = RND.search(ln)
        if m:
            cur = int(m.group(1))
        tagged.append((i, cur, ln))
    return lines, tagged

def collect(tagged):
    """编号 -> [(行号, 轮次, 行文本)]"""
    d = {}
    for no, rnd, ln in tagged:
        for m in NUM.finditer(ln):
            k = "%s-%s" % (m.group(1), m.group(2))
            d.setdefault(k, []).append((no, rnd, ln))
    return d

def audit(d):
    res = {"multi": 0, "h1_hit": [], "h1_miss": [], "h2_desc": [], "h2_state": [], "detail": {}}
    for k, occ in d.items():
        if len(occ) < 2:
            continue
        res["multi"] += 1
        # autolabel 口径：最大轮次 → 该轮内最后一行
        top = max(o[1] for o in occ)
        cand = [o for o in occ if o[1] == top]
        pick = cand[-1]
        txt = pick[2]
        has_done = any(w in txt for w in DONE)
        weak_win = any(w in txt for w in WEAK)
        # H2：该行是否"描述性"——行首编号不是它自己（即在讲别的编号）
        first = NUM.search(txt)
        first_no = "%s-%s" % (first.group(1), first.group(2)) if first else None
        desc = (first_no is not None and first_no != k)
        if k in CONF_OPEN_AUTO_CLOSED:
            res["detail"][k] = {
                "occ": len(occ), "top_round": top, "picked_line": pick[0],
                "has_done_word": has_done, "weak_window": weak_win,
                "picked_is_other_first": desc, "picked_first": first_no,
                "picked_preview": txt.strip()[:120],
            }
            (res["h1_hit"] if has_done else res["h1_miss"]).append(k)
            (res["h2_desc"] if desc else res["h2_state"]).append(k)
    return res

def main():
    lines, tagged = load()
    d = collect(tagged)
    r = audit(d)
    h1 = len(r["h1_hit"]) >= max(3, int(0.5 * len(CONF_OPEN_AUTO_CLOSED)))
    h2 = len(r["h2_desc"]) >= max(3, int(0.3 * len(CONF_OPEN_AUTO_CLOSED)))
    out = {
        "pend_lines": len(lines),
        "numbers": len(d),
        "multi_occurrence_numbers": r["multi"],
        "conf_open_auto_closed": len(CONF_OPEN_AUTO_CLOSED),
        "H1_top_line_has_done_word": {"hit": len(r["h1_hit"]), "list": r["h1_hit"]},
        "H1_miss": r["h1_miss"],
        "H2_top_line_is_descriptive": {"hit": len(r["h2_desc"]), "list": r["h2_desc"]},
        "H2_is_own_state_line": r["h2_state"],
        "detail": r["detail"],
        "channelB_holds": bool(h1 and h2),
    }
    io.open(OUT, "w", encoding="utf-8").write(json.dumps(out, ensure_ascii=False, indent=1))
    print("dupcheck  待决.md 行数=%d  编号=%d  多处出现编号=%d" % (len(lines), len(d), r["multi"]))
    print("冲突集(人工OPEN/自动CLOSED)总数=%d" % len(CONF_OPEN_AUTO_CLOSED))
    print("H1 最高轮次行含完成式词：%d/%d" % (len(r["h1_hit"]), len(CONF_OPEN_AUTO_CLOSED)))
    print("H1 未命中：%s" % (",".join(r["h1_miss"]) or "无"))
    print("H2 最高轮次行属描述性(行首是别的编号)：%d" % len(r["h2_desc"]))
    print("H2 为自身状态行：%s" % (",".join(r["h2_state"]) or "无"))
    print("通道乙成立=%s" % out["channelB_holds"])
    print("结果已存 %s" % OUT)
    return 0 if out["channelB_holds"] else (3 if not r["detail"] else 2)

if __name__ == "__main__":
    sys.exit(main())
