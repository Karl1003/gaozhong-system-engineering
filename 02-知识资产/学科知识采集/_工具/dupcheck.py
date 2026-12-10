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
OUT  = os.path.join(ROOT, "台账", ".dupcheck140_result.json")   # 每轮独立结果文件，不覆盖历史

NUM = re.compile(r"(?<![\d-])(\d{3})-(\d{2})(?![\d])")
RND = re.compile(r"第\s*(\d{1,3})\s*轮")
DONE = ("闭合", "已完成", "已落盘", "结项", "已解决", "已补", "已完成并")
WEAK = ("未闭", "缺口", "待", "部分", "未完成", "尚未", "歧义", "未核")
NEG_CHARS = "未不尚仍没"


def done_hit(text):
    """完成式词命中判定，逐处校验**否定前置**（未/不/尚/仍/没）。
    修 313-01：旧实现 `any(w in txt)` 会把「仍未闭合」判成完成式，导致 H1 假阳性。"""
    for w in DONE:
        i = text.find(w)
        while i != -1:
            if not any(c in NEG_CHARS for c in text[max(0, i - 6):i]):
                return True
            i = text.find(w, i + 1)
    return False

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
    res = {"multi": 0, "h1_hit": [], "h1_miss": [], "h2_desc": [], "h2_state": [],
           "detail": {}, "conf_total": len(CONF_OPEN_AUTO_CLOSED), "conf_seen": 0}
    for k, occ in d.items():
        if len(occ) < 2:
            continue
        res["multi"] += 1
        # autolabel 口径：最大轮次 → 该轮内最后一行
        top = max(o[1] for o in occ)
        cand = [o for o in occ if o[1] == top]
        pick = cand[-1]
        txt = pick[2]
        has_done = done_hit(txt)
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
            res["conf_seen"] += 1
    return res

def _selftest():
    """内置用例自测：只验选行/统计逻辑，不读 待决.md，可离线复跑。"""
    global CONF_OPEN_AUTO_CLOSED
    orig = CONF_OPEN_AUTO_CLOSED
    fails, cases = [], 0

    def check(name, cond, note=''):
        nonlocal cases
        cases += 1
        print('  [%s] %-44s %s' % ('PASS' if cond else 'FAIL', name, note))
        if not cond:
            fails.append(name)

    CONF_OPEN_AUTO_CLOSED = ['901-01']
    r = audit(collect([(1, 120, '901-01 [OPEN] 某缺口')]))
    check('T1 单次出现不进 multi', r['multi'] == 0, 'multi=%d' % r['multi'])

    CONF_OPEN_AUTO_CLOSED = ['902-01']
    r = audit(collect([(1, 120, '902-01 [OPEN]'), (2, 125, '902-01 -> 闭合')]))
    check('T2 高轮次为完成式则H1命中', r['h1_hit'] == ['902-01'], str(r['h1_hit']))

    CONF_OPEN_AUTO_CLOSED = ['903-01']
    r = audit(collect([(1, 120, '903-01 [OPEN]'), (2, 125, '903-01 待核 缺口仍在')]))
    check('T3 高轮次无完成式则H1未命中', r['h1_miss'] == ['903-01'], str(r['h1_miss']))

    CONF_OPEN_AUTO_CLOSED = ['904-01']
    r = audit(collect([(1, 120, '904-01 [OPEN]'), (2, 125, '905-01、904-01 状态见上')]))
    check('T4 行首为他号则计入H2描述性', r['h2_desc'] == ['904-01'], str(r['h2_desc']))

    CONF_OPEN_AUTO_CLOSED = ['906-01']
    r = audit(collect([(1, 120, '906-01 [OPEN]'), (2, 125, '906-01 仍未完成')]))
    check('T5 行首为自身号则计入H2自身状态', r['h2_state'] == ['906-01'], str(r['h2_state']))

    CONF_OPEN_AUTO_CLOSED = ['907-01']
    r = audit(collect([(1, 120, '907-01 [OPEN]'), (2, 125, '907-01 仍未闭合')]))
    check('T6 否定式「仍未闭合」不算完成式', r['h1_miss'] == ['907-01'], str(r['h1_miss']))

    CONF_OPEN_AUTO_CLOSED = ['910-01']
    r = audit(collect([(1, 120, '910-01 [OPEN]'), (2, 125, '910-01 已由 500 卡闭合')]))
    check('T6b 肯定式完成式仍计H1命中', r['h1_hit'] == ['910-01'], str(r['h1_hit']))

    CONF_OPEN_AUTO_CLOSED = ['908-01', '908-02']
    r = audit(collect([(1, 120, '908-01 [OPEN]'), (2, 121, '908-01 x'),
                       (3, 120, '908-02 [OPEN]'), (4, 121, '908-02 y'),
                       (5, 120, '909-01 z')]))
    # 手算：908-01 出现 2 次、908-02 出现 2 次、909-01 出现 1 次 => multi 期望值 = 2
    check('T7 multi=2 分母与实际样本绑定', r['multi'] == 2, 'multi=%d' % r['multi'])

    CONF_OPEN_AUTO_CLOSED = orig
    print('dupcheck --selftest  用例=%d  失败=%d  已知缺陷=0' % (cases, len(fails)))
    return 0 if not fails else 1


def main(argv=None):
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('--selftest', action='store_true', help='只跑内置用例，不读台账')
    a = ap.parse_args(argv)
    if a.selftest:
        return _selftest()

    lines, tagged = load()
    d = collect(tagged)
    r = audit(d)
    seen = max(1, r["conf_seen"])
    h1 = len(r["h1_hit"]) >= max(3, int(0.5 * seen))
    h2 = len(r["h2_desc"]) >= max(3, int(0.3 * seen))
    out = {
        "pend_lines": len(lines),
        "numbers": len(d),
        "multi_occurrence_numbers": r["multi"],
        "conf_open_auto_closed": len(CONF_OPEN_AUTO_CLOSED),
        "conf_admitted": r["conf_seen"],
        "H1_top_line_has_done_word": {"hit": len(r["h1_hit"]), "list": r["h1_hit"]},
        "H1_miss": r["h1_miss"],
        "H2_top_line_is_descriptive": {"hit": len(r["h2_desc"]), "list": r["h2_desc"]},
        "H2_is_own_state_line": r["h2_state"],
        "detail": r["detail"],
        "channelB_holds": bool(h1 and h2),
    }
    io.open(OUT, "w", encoding="utf-8").write(json.dumps(out, ensure_ascii=False, indent=1))
    print("dupcheck  待决.md 行数=%d  编号=%d  多处出现编号=%d" % (len(lines), len(d), r["multi"]))
    print("冲突集(人工OPEN/自动CLOSED)总数=%d  准入样本=%d（仅出现≥2次的编号参与计算，见 C-130-4）"
          % (len(CONF_OPEN_AUTO_CLOSED), r["conf_seen"]))
    print("H1 最高轮次行含完成式词：%d/%d" % (len(r["h1_hit"]), r["conf_seen"]))
    print("H1 未命中：%s" % (",".join(r["h1_miss"]) or "无"))
    print("H2 最高轮次行属描述性(行首是别的编号)：%d/%d" % (len(r["h2_desc"]), r["conf_seen"]))
    print("H2 为自身状态行：%s" % (",".join(r["h2_state"]) or "无"))
    if r["conf_seen"] < 3:
        print("样本不足：准入样本=%d < 3，通道乙不予裁定（不成立，非证伪）" % r["conf_seen"])
    print("通道乙成立=%s" % out["channelB_holds"])
    print("结果已存 %s" % OUT)
    return 0 if out["channelB_holds"] else (3 if not r["detail"] else 2)

if __name__ == "__main__":
    sys.exit(main())
