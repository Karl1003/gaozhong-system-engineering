# -*- coding: utf-8 -*-
"""slicelabel3.py —— 切片复判标签器 v3（第151轮，修 325-01/325-02/325-03；v2 保留不覆盖）

v3 相对 v2 三处修改：
  325-01 标题位剥离：「第N轮登记（…）：」前缀内编号只记 MENTION，不再误判 OWN；
  325-02 [OPEN] 权威收窄：仅行首主体编号享受权威，引用式（行尾缀/形如/引用）不作状态标记，
         非行首编号落入共享表单改为扣留；
  325-03 判定行回溯：最新行无实质归属（缺陷描述行等）时回溯至最近一条含 own 的登记行。

原说明：slicelabel.py —— 切片复判标签器（第140轮，对应缺口 306-01 / 306-02）

背景：autolabel.py 以**整行**为评价单位（judge(line)），而待决.md 的合并登记行常并列
多个编号（单行最多 11 个），导致「行内状态串染」——同一行里某号已闭合的完成式会把
同行其他号一并带成 CLOSED。第130轮实测：28 条冲突编号中仅 1 条存在多处选行空间，
故通道乙（选行错误）证伪，真因为**行级粒度错配**。

本脚本把评价单位由「行」降为「分条」：
  1. 对编号 k，取其出现的最大轮次行（与 autolabel 口径一致，便于比对）；
  2. 该行按 `；` `;` 切分为分条，只保留含 k 的分条；
  3. **归属校验（306-02）**：分条内去重编号数 == 1 记 OWN（该分条只讲 k），
     >= 2 记 SHARED（分条被多号共享，完成式归属不明，一律扣留，不判 CLOSED）；
  4. **否定前置校验（313-01）**：完成式词前 6 字符内出现 未/不/尚/仍/没 视为否定，
     不算完成式（修「仍未闭合」被判 DONE 的缺陷）；
  5. 保守优先：任一 OWN 分条命中未完成式 → OPEN，压过完成式候选。

判定结果三态：CLOSED / OPEN / HOLD（HOLD 含 UNKNOWN 与 全 SHARED 两类，不进统计）。

用法：
  python _工具\slicelabel.py --selftest            只跑内置用例，不读台账
  python _工具\slicelabel.py --report              报告（不写文件）
  python _工具\slicelabel.py --write v3            写 缺口状态映射_v3.json（不覆盖旧版）
"""
import io, os, re, sys, json

ROOT = r"D:\学科知识采集"
PEND = os.path.join(ROOT, "台账", "待决.md")
MAP_IN = os.path.join(ROOT, "_工具", "缺口状态映射_v2.json")

ID_RE = re.compile(r"(?<![\d-])(\d{3})-(\d{2})(?![\d])")
ROUND_RE = re.compile(r"第\s*(\d+)\s*轮")
LEVEL_RE = re.compile(r"[（(｜|]\s*(高|中|低)\s*[）)｜|]")

STRONG_CLOSED_PAT = [r"\[CLOSED\]", r"已(?:由|经)\s*\d{3}\s*卡[^。；\n]{0,20}?闭合", r"实质闭合"]
OPEN_PAT = [r"\[OPEN\]", r"未闭合|保持未闭|仍为未闭|不闭|未闭",
            r"待复|未取|未查实|待查|仍缺|未见", r"部分推进|部分闭合",
            r"歧义|不确定|未定|须逐条判|待判|性质未定", r"进展[：:]"]
NEG_CHARS = "未不尚仍没"

SEG_SPLIT = re.compile(r"[；;]")


def ids_in(text):
    out = []
    for m in ID_RE.finditer(text):
        k = "%s-%s" % (m.group(1), m.group(2))
        if k not in out:
            out.append(k)
    return out


def negated_strong(seg):
    """返回 seg 中未被否定的完成式命中；完成式词前 6 字含否定字则剔除。"""
    hit = False
    for pat in STRONG_CLOSED_PAT:
        for m in re.finditer(pat, seg):
            pre = seg[max(0, m.start() - 6):m.start()]
            if any(c in NEG_CHARS for c in pre):
                continue
            hit = True
    return hit


DONE_WORDS = ("闭合", "已完成", "已落盘", "结项", "已解决", "已补", "已完成并", "已建", "已入卡")


def done_hit(seg):
    """宽完成式词命中，且逐处校验否定前置（未/不/尚/仍/没）——修 313-01。"""
    for w in DONE_WORDS:
        i = seg.find(w)
        while i != -1:
            pre = seg[max(0, i - 6):i]
            if not any(c in NEG_CHARS for c in pre):
                return True
            i = seg.find(w, i + 1)
    return False


LAYER_PAT = re.compile(r"书目层|著录层|卡层|证据层|自足包层|正文层|解释层")


def judge(seg):
    """CLOSED / OPEN / UNKNOWN，作用于**分条**而非整行。
    保守序：未完成式命中 → OPEN（压过完成式）；含「部分」→ OPEN；层限定完成式 → OPEN；
    完成式（否定前置已验）→ CLOSED。"""
    if any(re.search(p, seg) for p in OPEN_PAT):
        return "OPEN"
    if "部分" in seg and done_hit(seg):
        return "OPEN"
    # 324-01-A：「闭合书目层」等层限定完成式＝分层闭合，非条目整体闭合，保守判 OPEN
    if LAYER_PAT.search(seg) and (negated_strong(seg) or done_hit(seg)):
        return "OPEN"
    if negated_strong(seg) or done_hit(seg):
        return "CLOSED"
    return "UNKNOWN"


def load_pend(path=PEND):
    lines = io.open(path, encoding="utf-8").read().splitlines()
    cur, tagged = 0, []
    for i, ln in enumerate(lines, 1):
        m = ROUND_RE.search(ln)
        if m:
            cur = int(m.group(1))
        tagged.append((i, cur, ln))
    return lines, tagged


def collect(tagged):
    d = {}
    for no, rnd, ln in tagged:
        for k in ids_in(ln):
            d.setdefault(k, []).append((no, rnd, ln))
    return d


CLUSTER = re.compile(r"^[\s\-*#>]*((?:\d{3}-\d{2})(?:\s*[（(][^）)]{0,12}[）)])?(?:\s*[、/和及]\s*)?)+")
LIST_DONE = re.compile(r"^[\s\-*>#]*(?:闭合|已完成|已落盘|结项)[^：:；;]{0,12}[：:]")


def head_cluster(seg):
    """分条开头的**并列编号簇**（行首主体编号；`、`/`/`/和/及 连接）。
    返回 [] 表示行首不是编号（如 `**R100-01**`），调用方退化为「分条第一个编号」。"""
    m = CLUSTER.match(seg)
    return ids_in(m.group(0)) if m else []


REF_OPEN = re.compile(r"行尾缀\s*\[OPEN\]|形如[^；;\n]{0,60}\[OPEN\]|引用[^；;\n]{0,20}\[OPEN\]")
TITLE_HEAD = re.compile(r"^[\s\-*#>|]*第\s*\d+\s*轮")


def split_title(seg):
    """剥离「第N轮登记（…）：」标题段，返回 (title, body)。

    325-01：标题位编号是「本轮涉及编号清单」，不是分条判定主体——
    前缀内编号只记 MENTION，主体编号簇另判。
    """
    s = seg.strip()
    if not TITLE_HEAD.match(s):
        return "", s
    m = re.search(r"[：:]", s)
    if m:
        return s[:m.end()], s[m.end():]
    return s, ""


def _scan_line(k, no, ln):
    """单行内按分条归属判定，返回 (own, shared, mention)。"""
    own, shared, mention = [], [], []
    for seg in SEG_SPLIT.split(ln):
        if k not in ids_in(seg):
            continue
        # ① 标题位剥离（325-01）
        title, body = split_title(seg)
        if title and k in ids_in(title) and k not in ids_in(body):
            mention.append("[title]" + title[:80])
            continue
        if body:
            seg = body
        if k not in ids_in(seg):
            continue
        ids = ids_in(seg)
        # ② 显式 [OPEN] 标记：仅对**行首主体编号**权威；引用式（行尾缀/形如/引用）不作状态标记；
        #    非行首编号落入共享表单，扣留不判（325-02）。
        ref_open = bool(REF_OPEN.search(seg))
        if "[OPEN]" in seg and not ref_open:
            cl0 = head_cluster(seg) or [ids[0]]
            if k in cl0:
                own.append((no, seg.strip()))
            else:
                shared.append(seg.strip()[:90])
            continue
        cl = head_cluster(seg) or [ids[0]]
        if k in cl and len(cl) == 1:
            own.append((no, seg.strip()))
            continue
        if k in cl:
            shared.append(seg.strip()[:90])
            continue
        mlist = LIST_DONE.match(seg.strip())
        if mlist and not any(re.search(p, mlist.group(0)) for p in OPEN_PAT):
            own.append((no, seg.strip()))
            continue
        i = seg.find(k)
        pre = seg[max(0, i - 14):i]
        if done_hit(pre) and not any(re.search(p, pre) for p in OPEN_PAT):
            own.append((no, (pre + k).strip()))
            continue
        mention.append(seg.strip()[:90])
    return own, shared, mention


def slice_label(k, occ):
    """返回 (state, detail)。state ∈ CLOSED/OPEN/HOLD。

    选行口径（第140轮修正 + 第151轮 325-03 补正）：待决.md 为纯 append 文件，行号即时间序，
    由新到旧遍历出现行，取**第一条能得出实质归属（own）的行**作为判定行；最新行全为
    标题位/共享/旁述时（如缺陷描述行）不再掩盖此前真实登记，改为回溯。
    """
    ordered = sorted(occ, key=lambda o: -o[0])
    last = None
    for no, rnd, ln in ordered:
        own, shared, mention = _scan_line(k, no, ln)
        base = {"top_round": rnd, "line": no,
                "shared": len(shared), "mention": len(mention), "own": len(own)}
        if not own:
            if last is None:
                last = (base, shared, mention)
            continue
        verdicts = [judge(s) for _, s in own]
        # 324-01-B：同一条目行内相邻分条出现「…层…未闭」→ 分层闭合，整条不得判 CLOSED
        if all(v == "CLOSED" for v in verdicts):
            for s2 in SEG_SPLIT.split(ln):
                if re.search(r"未闭|未完成|尚未", s2) and "层" in s2:
                    verdicts.append("OPEN")
                    break
        fb = False
        if "OPEN" in verdicts:
            st = "OPEN"
        elif "CLOSED" in verdicts:
            st = "CLOSED"
        else:
            st, fb = "OPEN", True
        d = dict(base)
        d["reason"] = "own_segment" + ("_fallback_open" if fb else "")
        if no != ordered[0][0]:
            d["reason"] += "_backtrack"
        d["verdicts"] = verdicts
        d["picked"] = own[0][1][:120]
        return st, d
    base, shared, mention = last if last else (
        {"top_round": 0, "line": 0, "shared": 0, "mention": 0, "own": 0}, [], [])
    d = dict(base)
    d["reason"] = ("no_own_segment_shared" if shared
                   else "no_own_segment_mention_only" if mention
                   else "no_segment")
    return "HOLD", d


def run(pend=PEND, map_in=MAP_IN):
    lines, tagged = load_pend(pend)
    d = collect(tagged)
    v2 = {}
    if map_in and os.path.exists(map_in):
        v2 = json.load(io.open(map_in, encoding="utf-8"))
    out, diff = {}, {"to_CLOSED": [], "to_OPEN": [], "hold": [], "same": 0}
    for k in sorted(d):
        st, det = slice_label(k, d[k])
        level = "未标"
        m = LEVEL_RE.search(det.get("picked", ""))
        if m:
            level = m.group(1)
        out[k] = {"status": st, "round": det["top_round"], "level": level,
                  "basis": "v3:slice/%s" % det["reason"],
                  "own": det["own"], "shared": det["shared"], "line": d[k][0][0]}
        old = (v2.get(k) or {}).get("status")
        if st == "HOLD":
            diff["hold"].append(k)
        elif old == st:
            diff["same"] += 1
        elif st == "CLOSED":
            diff["to_CLOSED"].append((k, old))
        elif st == "OPEN":
            diff["to_OPEN"].append((k, old))
    return lines, d, out, diff


def _selftest():
    fails, cases = [], 0

    def check(name, cond, note=""):
        nonlocal cases
        cases += 1
        print("  [%s] %-46s %s" % ("PASS" if cond else "FAIL", name, note))
        if not cond:
            fails.append(name)

    # T1 单行单号 OPEN
    st, _ = slice_label("901-01", [(1, 120, "901-01（中）：某缺口未取。")])
    check("T1 单号单分条判OPEN", st == "OPEN", st)

    # T2 行内串染：同行 A 闭合、B 未取 → A 应 CLOSED、B 应 OPEN
    ln = "902-01（低）：已由 500 卡闭合；902-02（中）：未取原文。"
    a, _ = slice_label("902-01", [(1, 130, ln)])
    b, _ = slice_label("902-02", [(1, 130, ln)])
    check("T2a 独立分条完成式判CLOSED", a == "CLOSED", a)
    check("T2b 同号行内未取不被串染", b == "OPEN", b)

    # T3 共享分条归属校验（306-02）
    st, det = slice_label("903-01", [(1, 130, "903-01、903-02、903-03 已由 501 卡闭合")])
    check("T3 全SHARED分条一律扣留HOLD", st == "HOLD", "%s own=%d" % (st, det.get("own", -1)))

    # T4 否定前置（313-01）：仍未闭合 不算完成式
    st, _ = slice_label("904-01", [(1, 130, "904-01（中）：仍未闭合，待复。")])
    check("T4 否定式「仍未闭合」判OPEN", st == "OPEN", st)

    # T5 部分闭合必修 OPEN（不因完成式而 CLOSED）
    st, _ = slice_label("905-01", [(1, 130, "905-01（中）：已由 502 卡部分闭合。")])
    check("T5 部分闭合判OPEN", st == "OPEN", st)

    # T6 选行：行号大者为最新
    st, _ = slice_label("906-01", [(1, 120, "906-01：已由 503 卡闭合；"),
                                   (2, 135, "906-01（中）：原文未取。")])
    check("T6 取末行判OPEN", st == "OPEN", st)

    # T8 轮次标记稀疏/倒错时以行号为准（第140轮修正）
    st, det = slice_label("910-01", [(10, 60, "910-01：已由 504 卡闭合；"),
                                     (900, 60, "910-01（中）：原文未取。")])
    check("T8 轮次倒错时行号优先", st == "OPEN" and det["line"] == 900,
          "%s line=%s" % (st, det["line"]))

    # T7 OWN 与 SHARED 混合：有 OWN 分条则以 OWN 为准
    st, det = slice_label("907-01", [(1, 130, "907-01、907-02 已闭合；907-01 未取原文。")])
    check("T7 OWN存在时不被SHARED带偏", st == "OPEN" and det["own"] == 1 and det["shared"] == 1,
          "%s own=%d shared=%d" % (st, det.get("own", -1), det.get("shared", -1)))

    # T9 缺口描述含「闭合」字样但实为 OPEN（假阳性防护，第140轮发现）
    st, _ = slice_label("911-01", [(1, 130, "911-01 高：真缺口条数未定，须逐条判开放/闭合/作废")])
    check("T9 「须逐条判开放/闭合」判OPEN", st == "OPEN", st)
    st, _ = slice_label("912-01", [(1, 130, "| 912-01 | 中 | 190-01 闭合状态歧义，致计数不确定 |")])
    check("T9b 「闭合状态歧义」判OPEN", st == "OPEN", st)

    # T10 名单式完成登记 vs 324-01-A 层限定：口径冲突已裁定（第151轮）
    #   「闭合书目层：A、B」属分层闭合，按 324-01-A 保守判 OPEN；v1 期望 CLOSED 已废止
    st, det = slice_label("913-02", [(1, 130, "闭合书目层：913-01、913-02。")])
    check("T10 层限定名单式判OPEN（324-01-A优先）", st == "OPEN", st)
    # T10b 非层限定的名单式完成登记仍判 CLOSED（保留原能力覆盖）
    st, det = slice_label("914-02", [(1, 130, "闭合：914-01、914-02。")])
    check("T10b 非层限定名单式判CLOSED", st == "CLOSED", st)

    # T11 标题位编号只记 MENTION（325-01）
    ln = "第120轮登记（267-01、271-01；行尾缀[OPEN]）：289-01｜中｜原文未取。"
    st, det = slice_label("267-01", [(1, 120, ln)])
    check("T11 标题位编号不判OWN/CLOSED", st == "HOLD", "%s own=%d" % (st, det.get("own", -1)))
    st, _ = slice_label("271-01", [(1, 120, ln)])
    check("T11b 标题位第二编号同判HOLD", st == "HOLD", st)
    st, _ = slice_label("289-01", [(1, 120, ln)])
    check("T11c 主体编号仍可判（OPEN）", st == "OPEN", st)

    # T12 引用式 [OPEN]（举例/行尾缀）不作权威标记（325-02）
    st, _ = slice_label("271-01", [(1, 118,
        "285-01｜中｜271-01属「接受缺口式闭合」，后续若出现学位论文则四型无位可放｜[OPEN]")])
    check("T12 共享表单非行首号改为扣留", st == "HOLD", st)
    st, _ = slice_label("285-01", [(1, 118,
        "285-01｜中｜271-01属「接受缺口式闭合」，后续若出现学位论文则四型无位可放｜[OPEN]")])
    check("T12b 行首号仍享[OPEN]权威", st == "OPEN", st)

    # T13 最新行无实质归属时回溯到真实登记行（325-03）
    st, det = slice_label("267-01", [
        (1, 109, "新增：267-01高（38件薄证仅完成篇幅分档、未逐件开卷复核）"),
        (9, 120, "第120轮登记（267-01、271-01；行尾缀[OPEN]）：289-01｜中｜原文未取。")])
    check("T13 回溯取实质登记行", det.get("line") == 1 and "backtrack" in det.get("reason", ""),
          "line=%s reason=%s" % (det.get("line"), det.get("reason")))
    check("T13b 回溯后仍不给CLOSED", st == "OPEN", st)

    print("slicelabel3 --selftest  用例=%d  失败=%d" % (cases, len(fails)))
    return 0 if not fails else 1


def report(lines, d, out, diff):
    from collections import Counter
    c = Counter(v["status"] for v in out.values())
    print("slicelabel  待决.md 行数=%d  编号=%d" % (len(lines), len(d)))
    print("切片判定  CLOSED=%d  OPEN=%d  HOLD=%d  合计=%d"
          % (c["CLOSED"], c["OPEN"], c["HOLD"], sum(c.values())))
    print("对 v2 差异  转CLOSED=%d  转OPEN=%d  仍HOLD=%d  同值=%d"
          % (len(diff["to_CLOSED"]), len(diff["to_OPEN"]), len(diff["hold"]), diff["same"]))
    if diff["to_CLOSED"]:
        print("转CLOSED(旧->新)：%s" % ", ".join("%s(%s)" % (k, o) for k, o in diff["to_CLOSED"]))
    if len(diff["to_OPEN"]) <= 40:
        print("转OPEN(旧->新)：%s" % (", ".join("%s(%s)" % (k, o) for k, o in diff["to_OPEN"]) or "无"))
    else:
        print("转OPEN(旧->新) 共 %d 条，前 20：%s"
              % (len(diff["to_OPEN"]), ", ".join("%s(%s)" % (k, o) for k, o in diff["to_OPEN"][:20])))
    if diff["hold"]:
        print("HOLD(扣留,不进统计) %d 条：%s" % (len(diff["hold"]), ", ".join(diff["hold"][:30])))


MAP_V2 = os.path.join(ROOT, "_工具", "缺口状态映射_v2.json")
MAP_V3 = os.path.join(ROOT, "_工具", "缺口状态映射_v3.json")


def _new_path(name):
    p = os.path.join(ROOT, "_工具", name)
    if os.path.exists(p):
        p = p[:-5] + "_2.json"
    return p


HEAD_ROUND = re.compile(r"^#{1,6}\s*第\s*(\d+)\s*轮")


def monotone(tagged):
    """324-04：行号—轮次单调性校验。
    「行号最大行＝最新」的前提是待决.md 纯追加；若后出现的段标题轮次小于更早出现者，
    说明存在回填插入，前提失效，切片选行结论须降级。
    口径收窄：只认 `#…第 N 轮` 形态的**轮次段标题**。正文与标题中对历史轮次的回溯引用
    （如「R50-T02…第 48 轮索引…」）不计入时间轴，否则会把引用误判成时点。"""
    seq = [(no, int(HEAD_ROUND.match(ln.lstrip()).group(1))) for no, rnd, ln in tagged
           if HEAD_ROUND.match(ln.lstrip())]
    inv, mx, bad = 0, 0, []
    for no, rnd in seq:
        if rnd < mx:
            inv += 1
            bad.append((no, rnd, mx))
        else:
            mx = rnd
    print("单调性  段标题行=%d  逆序=%d  最大轮次=%d" % (len(seq), inv, mx))
    if bad:
        print("逆序明细(行号/轮次/前高)：%s" % ", ".join("%d/%d<%d" % b for b in bad[:20]))
    print("注：文中正文出现的『第N轮』多为回溯引用，不参与时间轴（第140轮改行号优先的依据）")
    print("结论：%s" % ("行号与轮次单调，『行号即时间序』前提成立"
                       if inv == 0 else "存在 %d 处逆序，须核是否回填插入，切片选行结论降级" % inv))
    return 0 if inv == 0 else 3


def scan_closed(out, d):
    """324-01：CLOSED 全量假阳性扫描出口——逐条给出行号、basis、原文，供人工复看。"""
    rows = []
    for k, v in sorted(out.items()):
        if v.get("status") != "CLOSED":
            continue
        ln = max(d[k], key=lambda o: o[0])[2]
        rows.append({"id": k, "line": v.get("line"), "basis": v.get("basis"),
                     "own": v.get("own"), "text": ln[:200]})
    p = _new_path("closed325_scan.json")
    io.open(p, "x", encoding="utf-8").write(json.dumps(rows, ensure_ascii=False, indent=1))
    print("假阳性全量扫描：CLOSED=%d 条已导出 → %s" % (len(rows), os.path.basename(p)))
    return rows


def triage(out, d):
    """324-02：HOLD 分级。只出建议，不写 status。
    分级键：SHARED（行内并列编号共享）／MENTION（仅旁述提及）／其他；
    仅出现 1 次的 MENTION 条目列为「可判候选」，供人工开卷优先处理。"""
    from collections import Counter
    cat, cand = Counter(), []
    hold = [k for k, v in out.items() if v.get("status") == "HOLD"]
    for k in hold:
        basis = str(out[k].get("basis", ""))
        if "shared" in basis:
            cat["SHARED"] += 1
        elif "mention" in basis:
            cat["MENTION"] += 1
            if len(d[k]) == 1:
                cand.append({"id": k, "line": out[k].get("line"),
                             "text": max(d[k], key=lambda o: o[0])[2][:200]})
        else:
            cat["OTHER"] += 1
    p = _new_path("hold325_triage.json")
    io.open(p, "x", encoding="utf-8").write(
        json.dumps({"counts": dict(cat), "total": len(hold), "candidates": cand},
                   ensure_ascii=False, indent=1))
    print("HOLD 分级：合计=%d  %s  可判候选=%d  → %s"
          % (len(hold), dict(cat), len(cand), os.path.basename(p)))
    return 0


def diffwrite():
    """324-03：映射版本逐条 diff 留档，替代仅靠屏幕打印。"""
    for p in (MAP_V2, MAP_V3):
        if not os.path.exists(p):
            print("!! 缺件：%s" % p)
            return 4
    a = json.load(io.open(MAP_V2, encoding="utf-8"))
    b = json.load(io.open(MAP_V3, encoding="utf-8"))
    a.pop("_meta", None)
    b.pop("_meta", None)
    rows = []
    for k in sorted(set(a) | set(b)):
        sa = a.get(k, {}).get("status") if isinstance(a.get(k), dict) else None
        sb = b.get(k, {}).get("status") if isinstance(b.get(k), dict) else None
        if sa != sb:
            rows.append({"id": k, "v2": sa, "v3": sb,
                         "v2_basis": a.get(k, {}).get("basis") if isinstance(a.get(k), dict) else None,
                         "v3_basis": b.get(k, {}).get("basis") if isinstance(b.get(k), dict) else None})
    p = _new_path("映射diff_v2_v3.json")
    io.open(p, "x", encoding="utf-8").write(json.dumps(rows, ensure_ascii=False, indent=1))
    print("版本 diff：v2 条目=%d  v3 条目=%d  状态变更=%d → %s"
          % (len(a), len(b), len(rows), os.path.basename(p)))
    return 0


def main(argv=None):
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--selftest", action="store_true")
    ap.add_argument("--report", action="store_true")
    ap.add_argument("--write", default="")
    ap.add_argument("--scan", action="store_true")
    ap.add_argument("--triage", action="store_true")
    ap.add_argument("--monotone", action="store_true")
    ap.add_argument("--diff", action="store_true")
    a = ap.parse_args(argv)
    if a.selftest:
        return _selftest()
    if a.diff:
        return diffwrite()
    if a.monotone:
        _, tagged = load_pend()
        return monotone(tagged)
    lines, d, out, diff = run()
    report(lines, d, out, diff)
    if a.scan:
        scan_closed(out, d)
    if a.triage:
        triage(out, d)
    if a.write:
        p = os.path.join(ROOT, "_工具", "缺口状态映射_%s.json" % a.write)
        if os.path.exists(p):
            print("!! 目标已存在，拒绝覆盖：%s" % p)
            return 4
        io.open(p, "x", encoding="utf-8").write(json.dumps(out, ensure_ascii=False, indent=1))
        print("已写（独占新建）：%s  %d 字节" % (p, os.path.getsize(p)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
