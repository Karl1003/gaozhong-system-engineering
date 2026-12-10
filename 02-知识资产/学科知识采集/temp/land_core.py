# -*- coding: utf-8 -*-
"""493-502 轮落盘通用骨架：资料卡、证据、导出包三件生成。"""
import os, io, sys

ROOT = r"D:\学科知识采集"
DIR_CARD = os.path.join(ROOT, "资料卡")
DIR_EVID = os.path.join(ROOT, "证据")
DIR_EXP = os.path.join(ROOT, "导出包")

AIGC_BLOCK = [
    "> AIGC 元数据",
    "> - Label：AIGC",
    "> - ContentProducer：Marvis 静默学科知识采集器",
    "> - ProduceID：{pid}",
    "> - ReservedCode1：三层判据分层体例·静默采集",
    "> - ContentPropagator：Marvis 静默学科知识采集器",
    "> - PropagateID：{pid}-PRE",
    "> - ReservedCode2：只增不改·口径留痕",
]


def w(path, text):
    with io.open(path, "w", encoding="utf-8", newline="\r\n") as f:
        f.write(text)


def guard(path):
    if os.path.exists(path):
        raise SystemExit("ABORT exists: " + path)


def card_text(c):
    L = []
    L.append("# " + c["title"])
    L.append("")
    for ln in AIGC_BLOCK:
        L.append(ln.format(pid=c["id"]))
    L.append("")
    L.append("> 采集轮次：第%d轮（2026-12-07）｜编号 %s｜学科域「%s」｜范围「%s」" % (c["round"], c["id"], c["domain"], c["scope"]))
    L.append("")
    L.append("## 与既建卡的界分")
    L.append("")
    for ln in c["boundary"]:
        L.append("- " + ln)
    L.append("")
    L.append("## 零·定位与一句话")
    L.append("")
    for ln in c["zero"]:
        L.append(ln)
    L.append("")
    L.append("## 一·三层被压成一句话")
    L.append("")
    for i, ln in enumerate(c["oneline"], 1):
        L.append("%d. %s" % (i, ln))
    L.append("")
    for idx, name in [(1, "第一层"), (2, "第二层"), (3, "第三层")]:
        key = "layer%d" % idx
        L.append("## %s·%s" % (["", "二", "三", "四"][idx], c[key + "_name"]))
        L.append("")
        for ln in c[key]:
            L.append(ln)
        L.append("")
    L.append("## 五·三层互不替代对照表")
    L.append("")
    L.append("| 层次 | 回答的问题 | 判据形态 | 单独使用时失效的方式 |")
    L.append("| --- | --- | --- | --- |")
    for row in c["table"]:
        L.append("| " + " | ".join(row) + " |")
    L.append("")
    L.append("## 六·越界十类")
    L.append("")
    for i, ln in enumerate(c["over"], 1):
        L.append("%d. %s" % (i, ln))
    L.append("")
    L.append("## 七·成立前提六条")
    L.append("")
    for i, ln in enumerate(c["premise"], 1):
        L.append("%d. %s" % (i, ln))
    L.append("")
    L.append("## 八·BIB 回指与邻卡分工")
    L.append("")
    for ln in c["bib"]:
        L.append("- " + ln)
    L.append("")
    L.append("## 九·数值自证")
    L.append("")
    L.append("实现口径：纯 math 实现，未使用 numpy 与 scipy；下列八项均为本轮实算，非引述。")
    L.append("")
    L.append("| 序 | 检验项 | 输入与算式 | 实算输出 | 判据 |")
    L.append("| --- | --- | --- | --- | --- |")
    for i, r in enumerate(c["calc"], 1):
        L.append("| %d | %s | %s | %s | %s |" % (i, r[0], r[1], r[2], r[3]))
    L.append("")
    L.append("## 十·证据清单")
    L.append("")
    L.append("| 序 | 等级 | 来源 | 用途 |")
    L.append("| --- | --- | --- | --- |")
    for i, r in enumerate(c["evid"], 1):
        L.append("| %d | %s | %s | %s |" % (i, r[0], r[1], r[2]))
    L.append("")
    L.append("## 十一·缺口（登记待补）")
    L.append("")
    for ln in c["gap"]:
        L.append("- " + ln)
    L.append("")
    L.append("## 十二·一句话结论")
    L.append("")
    L.append(c["concl"])
    L.append("")
    return "\n".join(L)


def evid_text(c):
    L = []
    L.append("# " + c["id"] + " 证据")
    L.append("")
    L.append("> 对应资料卡：" + c["title"])
    L.append("> 采集轮次：第%d轮（2026-12-07）｜检索式：%s" % (c["round"], c["query"]))
    L.append("> 采集口径：web_search 单轮一次十命中，去重后逐条定级；A 为可核正文原文，A− 为书目与机构摘要可核而正文未取得，B+ 为成体系二手转述或教材正文摘述，B 为词条与教学笔记。")
    L.append("")
    L.append("## 一·检索记录")
    L.append("")
    L.append("- 检索式：" + c["query"])
    L.append("- 命中：10 条；纳入：" + str(len(c["evid"])) + " 条；等级分布：" + c["grade_dist"])
    L.append("- PDF 正文说明：web_fetch 对 PDF 返回 WF_UNSUPPORTED_CONTENT_TYPE，本轮不对 PDF 作正文抓取，凡仅有摘要者按 A− 或 B+ 登记并计入缺口。")
    L.append("")
    L.append("## 二·逐条定级")
    L.append("")
    for i, r in enumerate(c["evid"], 1):
        L.append("### E%d　%s" % (i, r[1]))
        L.append("")
        L.append("- 等级：" + r[0])
        L.append("- 用途：" + r[2])
        L.append("")
    L.append("## 三·支撑映射")
    L.append("")
    for ln in c["mapping"]:
        L.append("- " + ln)
    L.append("")
    L.append("## 四·反证与冲突")
    L.append("")
    for ln in c["conflict"]:
        L.append("- " + ln)
    L.append("")
    L.append("## 五·缺口")
    L.append("")
    for ln in c["egap"]:
        L.append("- " + ln)
    L.append("")
    return "\n".join(L)


def exp_text(c):
    L = []
    L.append("# " + c["id"] + "　" + c["exp_title"])
    L.append("")
    L.append("> 导出包（三层判据速查）｜学科域：%s｜范围：%s" % (c["domain"], c["scope"]))
    L.append("> 采集轮次：第%d轮（2026-12-07）" % c["round"])
    L.append("")
    L.append("## 一·三层速查")
    L.append("")
    for i, ln in enumerate(c["oneline"], 1):
        L.append("%d. %s" % (i, ln))
    L.append("")
    L.append("## 二·判据清单")
    L.append("")
    for ln in c["exp_check"]:
        L.append("- " + ln)
    L.append("")
    L.append("## 三·常见误用")
    L.append("")
    for ln in c["exp_err"]:
        L.append("- " + ln)
    L.append("")
    L.append("## 四·数值锚点")
    L.append("")
    for r in c["calc"][:5]:
        L.append("- %s：%s" % (r[0], r[2]))
    L.append("")
    L.append("## 五·回指")
    L.append("")
    L.append("- 资料卡：%s" % c["title"])
    L.append("- 证据：%s_证据.md" % c["id"])
    L.append("")
    return "\n".join(L)


def land(c):
    card_name = c["id"] + "_" + c["domain"] + "_" + c["card_suffix"] + ".md"
    evid_name = c["id"] + "_" + c["domain"] + "_" + c["card_suffix"] + "_证据.md"
    exp_name = c["id"] + "_" + c["exp_title"] + ".md"
    p1 = os.path.join(DIR_CARD, card_name)
    p2 = os.path.join(DIR_EVID, evid_name)
    p3 = os.path.join(DIR_EXP, exp_name)
    for p in (p1, p2, p3):
        guard(p)
    t1 = card_text(c)
    t2 = evid_text(c)
    t3 = exp_text(c)
    for t, p in ((t1, p1), (t2, p2), (t3, p3)):
        if '"' in t:
            raise SystemExit("ABORT bare double quote in " + p)
    w(p1, t1)
    w(p2, t2)
    w(p3, t3)
    for t, p in ((t1, p1), (t2, p2), (t3, p3)):
        print("OK %s %d B %d 行" % (os.path.basename(p), len(t.encode("utf-8")), t.count("\n") + 1))
