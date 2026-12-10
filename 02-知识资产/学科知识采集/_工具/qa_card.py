# -*- coding: utf-8 -*-
"""通用卡件质检 v1（替代每轮临时 qa 脚本）：按编号对三件做体例、编码、编号引用、判据覆盖四类校验。

用法：
  python qa_card.py --num 504            # 逐项打印，末行给出 OVERALL PASS/FAIL
  python qa_card.py --num 504 --strict   # 任一 WARN 也判 FAIL
退出码：0 全通过；4 存在 FAIL。
"""
import os, re, sys, argparse

ROOT = r"D:\学科知识采集"
DIRS = {"卡": "资料卡", "证": "证据", "包": "导出包"}


def find(num):
    out = {}
    for k, d in DIRS.items():
        p = os.path.join(ROOT, d)
        cand = [f for f in os.listdir(p) if re.match(r"KJ-\d{8}-%s_.*\.md$" % num, f)]
        out[k] = [os.path.join(p, f) for f in cand]
    return out


def heads(t):
    return re.findall(r"^## .+$", t, flags=re.M)


def sect_count(t, pat):
    return len(re.findall(pat, t, flags=re.M))


def main():
    global ROOT
    ap = argparse.ArgumentParser()
    ap.add_argument("--num", required=True)
    ap.add_argument("--root", default=ROOT)
    ap.add_argument("--strict", action="store_true")
    a = ap.parse_args()
    ROOT = a.root
    res = []
    files = find(a.num)

    def add(name, ok, detail, warn=False):
        res.append(("WARN" if (warn and not ok) else ("PASS" if ok else "FAIL"), name, detail))

    # 1 三件唯一
    for k in ("卡", "证", "包"):
        add("件数·" + k, len(files[k]) == 1, "%d 件" % len(files[k]))
    if any(len(files[k]) != 1 for k in files):
        for s, n, d in res:
            print("%-4s %-14s %s" % (s, n, d))
        print("OVERALL FAIL")
        return 4

    p1, p2, p3 = files["卡"][0], files["证"][0], files["包"][0]
    texts = {}
    for k, p in (("卡", p1), ("证", p2), ("包", p3)):
        raw = open(p, "rb").read()
        t = raw.decode("utf-8")
        texts[k] = t.replace("\r\n", "\n")
        add("BOM·" + k, not raw.startswith(b"\xef\xbb\xbf"), "BOM=%s" % raw.startswith(b"\xef\xbb\xbf"))
        lf = t.count("\n")
        crlf = t.count("\r\n")
        add("换行·" + k, lf == crlf, "LF=%d CRLF=%d bareLF=%d" % (lf, crlf, lf - crlf))
        add("裸双引号·" + k, t.count('"') == 0, 'count=%d' % t.count('"'))
        add("空文件·" + k, len(texts[k].encode("utf-8")) > 800, "%d B" % len(texts[k].encode("utf-8")))

    # 2 体例节数
    add("体例·资料卡14节", sect_count(texts["卡"], r"^## ") == 14, "%d 节" % sect_count(texts["卡"], r"^## "))
    add("体例·证据5节", sect_count(texts["证"], r"^## ") == 5, "%d 节" % sect_count(texts["证"], r"^## "))
    add("体例·导出包5节", sect_count(texts["包"], r"^## ") == 5, "%d 节" % sect_count(texts["包"], r"^## "))

    # 3 AIGC 三层字段（资料卡必备；证据与导出包按历史体例非必备，若含则须齐全且编号匹配）
    need = ["Label：AIGC", "ContentProducer", "ProduceID：KJ-", "ReservedCode1", "ContentPropagator", "PropagateID：KJ-", "ReservedCode2"]
    need_re = [r"Label[:：]\s*\S", r"ContentProducer", r"ProduceID[:：]\s*\S", r"ReservedCode1", r"ContentPropagator", r"PropagateID[:：]\s*\S", r"ReservedCode2"]
    for k in ("卡", "证", "包"):
        t = texts[k]
        has = "ContentProducer" in t
        if k == "卡" or has:
            miss = [p for p in need_re if not re.search(p, t)]
            add("AIGC·" + k, not miss, "缺 %s" % miss if miss else "七字段齐全")
        else:
            add("AIGC·" + k, True, "未设 AIGC 块（历史体例允许，跳过）")
        m1 = re.search(r"ProduceID[:：]\s*(KJ-\d{8}-%s)" % a.num, t)
        m2 = re.search(r"PropagateID[:：]\s*(KJ-\d{8}-%s)-PRE" % a.num, t)
        uuid_form = re.search(r"ProduceID[:：]\s*[0-9a-f]{16,}", t) is not None
        if k == "卡" or (has and not uuid_form):
            add("AIGC编号·" + k, bool(m1 and m2), "ProduceID/PropagateID 与编号匹配=%s" % bool(m1 and m2))
        elif has:
            add("AIGC编号·" + k, True, "历史 UUID 形态（不载 KJ 编号，跳过）")
        dbl = t.count("KJ-KJ-")
        add("AIGC双前缀·" + k, dbl == 0, "KJ-KJ 出现 %d 次" % dbl)

    # 4 编号一致性
    for k in ("卡", "证", "包"):
        n = len(re.findall(r"KJ-\d{8}-%s" % a.num, texts[k]))
        add("编号出现·" + k, n >= 1, "%d 处" % n)
    stale = [m for m in set(re.findall(r"KJ-\d{8}-(\d+)", "".join(texts.values()))) if m != a.num]
    bad = [m for m in stale if not any(os.path.exists(os.path.join(ROOT, d, f)) for d in DIRS.values()
                                       for f in os.listdir(os.path.join(ROOT, d)) if re.match(r"KJ-\d{8}-%s_" % m, f))]
    add("邻卡引用可核", not bad, "不可核编号 %s" % bad if bad else "全部回指编号在库内存在")

    # 5 轮次与日期（通用：须含采集轮次标注且日期合法，不再写死具体轮号）
    rounds = re.findall(r"采集轮次：第(\d+)轮（(\d{4}-\d{2}-\d{2})）", texts["卡"])
    add("轮次一致", len(rounds) == 1 and re.match(r"^\d{4}-\d{2}-\d{2}$", rounds[0][1]) is not None,
        "资料卡采集轮次标注 %d 处，轮号 %s 日期 %s" % (len(rounds), rounds[0][0] if rounds else "NA", rounds[0][1] if rounds else "NA"))

    # 6 判据覆盖（通用：三层以 layer 字段生成，卡内三处层标题与对照表三行，包内三层速查三条）
    layer_heads = re.findall(r"^## [二三四]·", texts["卡"], flags=re.M)
    tbl = re.search(r"^## 五·三层互不替代对照表\n(.*?)^## ", texts["卡"], flags=re.M | re.S)
    tbl_rows = len(re.findall(r"^\| (?!层次)(?![\-\s|:]+$)", tbl.group(1), flags=re.M)) if tbl else 0
    add("三层覆盖·卡", len(layer_heads) == 3 and tbl_rows == 3, "层标题 %d 个，对照表 %d 行" % (len(layer_heads), tbl_rows))
    exp_rows = re.findall(r"^[123]\. ", texts["包"], flags=re.M)
    add("三层覆盖·包", "## 一·三层速查" in texts["包"] and len(exp_rows) == 3, "速查条目 %d 条" % len(exp_rows))

    # 7 数值自证八项（通用：截取第九节区间计数，不依赖首列格式）
    sec = re.search(r"^## 九·数值自证\n(.*?)^## ", texts["卡"], flags=re.M | re.S)
    rows = len(re.findall(r"^\| \d+ \|", sec.group(1), flags=re.M)) if sec else 0
    add("数值自证", rows == 8, "%d 项" % rows)

    # 8 证据等级分布自洽
    dist = re.search(r"A (\d+)／A− (\d+)／B\+ (\d+)／B (\d+)", texts["证"])
    ev = re.findall(r"^- 等级：(\S+)", texts["证"], flags=re.M)
    if dist:
        declared = sum(int(x) for x in dist.groups())
        actual = len(ev)
        add("证据计数自洽", declared == actual, "声明 %d 条，逐条定级 %d 条" % (declared, actual))
        from collections import Counter
        c = Counter(ev)
        add("证据等级齐备", all(k in c for k in ("A−", "B+", "B")), "分布 %s" % dict(c))
    else:
        add("证据计数自洽", False, "未找到等级分布声明")

    # 9 缺口编号连续
    gaps = sorted(set(re.findall(r"W-%s-(\d{2})" % a.num, texts["卡"])))
    add("缺口编号", bool(gaps) and gaps == ["%02d" % i for i in range(1, len(gaps) + 1)], "W-%s-%s..%s 共 %d 条" % (a.num, gaps[0], gaps[-1], len(gaps)))

    fails = [r for r in res if r[0] == "FAIL"]
    warns = [r for r in res if r[0] == "WARN"]
    for s, n, d in res:
        print("%-4s %-14s %s" % (s, n, d))
    ok = not fails and (not warns or not a.strict)
    print("PASS=%d WARN=%d FAIL=%d" % (len(res) - len(fails) - len(warns), len(warns), len(fails)))
    print("OVERALL " + ("PASS" if ok else "FAIL"))
    return 0 if ok else 4


if __name__ == "__main__":
    sys.exit(main())
