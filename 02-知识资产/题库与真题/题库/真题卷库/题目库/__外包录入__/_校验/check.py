#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
外包题目 JSON 校验器 —— 四项校验 + 双闸门

四项校验：
  1) 字段完整性：每题必含 subject/grade/paper/year/qid/qtype/score/knowledge/stem/answer/solution/source_path/page
  2) qid 连续性：同卷内正整数题号无重复；跳号/非数字题号告警（作文等可非数字）
  3) 分值合计：各题 score 之和 == meta.total_score（闸门一）
  4) 控制字符 / 定界符：无 NUL/BEL 等控制字符，JSON 可解析、括号闭合

双闸门（入库前硬校验）：
  - total_score：meta.total_score 与题目分值合计一致
  - entry_count：meta.entry_count 与题目条数一致

用法：
  python check.py                       # 默认校验 __外包录入__/ 下全部题目 JSON
  python check.py <file.json>           # 校验单份
  python check.py <dir> [<dir2> ...]    # 校验指定目录（递归）
  python check.py --strict              # 把"待补/空字段"也当错误（默认仅告警）
退出码：0=全过  1=存在 ERROR  2=用法错误
"""
import os
import sys
import glob
import json
import re

HERE = os.path.dirname(os.path.abspath(__file__))
DROP = os.path.normpath(os.path.join(HERE, ".."))          # __外包录入__/
REQUIRED = ("subject", "grade", "paper", "year", "qid", "qtype",
            "score", "knowledge", "stem", "answer", "solution",
            "source_path", "page")
CTRL = {"\x00": "NUL", "\x07": "BEL", "\x08": "BS", "\x0b": "VT", "\x0c": "FF", "\x1a": "SUB"}
QID_NUM = re.compile(r"^(\d+)")
# qtype 词典（与 02-录入规范 六科题型词典一致）；非硬校验，仅告警
QTYPE_BY_SUBJ = {
    "语文": {"单选题", "多选题", "填空题", "简答题", "作文"},
    "数学": {"单选题", "多选题", "填空题", "解答题"},
    "英语": {"单选题", "填空题", "简答题", "作文"},
    "物理": {"单选题", "多选题", "实验题", "计算题", "解答题"},
    "化学": {"单选题", "填空题", "实验题", "简答题", "解答题"},
    "生物学": {"单选题", "填空题", "实验题", "简答题"},
    "生物": {"单选题", "填空题", "实验题", "简答题"},
}
ALL_QTYPE = set().union(*QTYPE_BY_SUBJ.values())
STRICT = "--strict" in sys.argv


def load(path):
    with open(path, "rb") as f:
        raw = f.read()
    text = raw.decode("utf-8")
    try:
        data = json.loads(text)
    except Exception as e:
        raise ValueError("JSON 解析失败: %s" % e)
    return text, data


def check_one(path):
    errors, warns = [], []
    try:
        text, j = load(path)
    except Exception as e:
        return ["读取/解析失败: %s" % e], [], 0, 0

    # 4) 控制字符
    for ch, name in CTRL.items():
        n = text.count(ch)
        if n:
            errors.append("控制字符 %s×%d" % (name, n))

    if isinstance(j, dict):
        meta = j.get("meta", {}) or {}
        qs = j.get("questions", [])
    elif isinstance(j, list):
        meta, qs = {}, j
    else:
        return ["顶层非 dict/list: %s" % type(j).__name__], [], 0, 0

    if not isinstance(qs, list) or not qs:
        return ["questions 为空或非数组"], [], 0, 0

    # 2) qid 连续 / 重复
    nums = []
    for q in qs:
        if not isinstance(q, dict):
            errors.append("存在非对象题目项: %r" % (str(q)[:30],))
            continue
        m = QID_NUM.match(str(q.get("qid", "")))
        if m:
            nums.append(int(m.group(1)))
        else:
            warns.append("qid 非数字: %s" % q.get("qid"))
    if nums:
        dups = len(nums) - len(set(nums))
        if dups:
            errors.append("qid 重复 %d 处" % dups)
        missing = sorted(set(range(min(nums), max(nums) + 1)) - set(nums))
        if missing:
            warns.append("qid 跳号: %s" % missing[:12])
        if min(nums) != 1:
            warns.append("qid 起始非 1: %d" % min(nums))

    # 1) 字段完整性
    empty_keys = {}
    for q in qs:
        if not isinstance(q, dict):
            continue
        qid = q.get("qid", "?")
        miss = [k for k in REQUIRED if k not in q]
        if miss:
            errors.append("Q%s 缺字段: %s" % (qid, ",".join(miss)))
        qt = str(q.get("qtype", "") or "").strip()
        subj = str(q.get("subject", "") or "").strip()
        if qt and "待补" not in qt:
            if qt not in ALL_QTYPE:
                warns.append("Q%s qtype 非 8 种规范值: %s" % (qid, qt))
            elif subj in QTYPE_BY_SUBJ and qt not in QTYPE_BY_SUBJ[subj]:
                warns.append("Q%s qtype「%s」不属 %s 词典" % (qid, qt, subj))
        for k in ("stem", "answer", "solution", "knowledge"):
            v = str(q.get(k, "") or "")
            if "待补" in v or v.strip() in ("", "None"):
                empty_keys[k] = empty_keys.get(k, 0) + 1
    for k, n in sorted(empty_keys.items()):
        msg = "%s 待补/空 ×%d" % (k, n)
        (errors if STRICT else warns).append(msg)

    # 3) 分值合计
    score_sum = 0.0
    nonnum = 0
    for q in qs:
        if not isinstance(q, dict):
            continue
        v = q.get("score")
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            score_sum += v
        else:
            nonnum += 1

    # 双闸门
    ts = meta.get("total_score")
    ec = meta.get("entry_count")
    if ts is None:
        warns.append("meta.total_score 缺失（闸门一失效）")
    elif abs(float(ts) - score_sum) > 0.01:
        errors.append("闸门一 total_score 不符: meta=%s 合计=%g" % (ts, score_sum))
    if ec is None:
        warns.append("meta.entry_count 缺失（闸门二失效）")
    elif ec != len(qs):
        errors.append("闸门二 entry_count 不符: meta=%s 实际=%d" % (ec, len(qs)))
    if nonnum:
        warns.append("%d 题 score 非数值，未计入合计" % nonnum)

    return errors, warns, len(qs), score_sum


def main():
    targets = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not targets:
        targets = [DROP]
    paths = []
    for t in targets:
        if os.path.isfile(t):
            paths.append(t)
        elif os.path.isdir(t):
            paths += [p for p in glob.glob(os.path.join(t, "**", "*.json"), recursive=True)
                      if "manifest" not in os.path.basename(p)
                      and not os.path.basename(p).startswith("_")]
        else:
            print("[WARN] 路径不存在: %s" % t, file=sys.stderr)

    nerr = nwarn = nok = 0
    total_q = 0
    for p in sorted(paths):
        e, w, nq, ss = check_one(p)
        total_q += nq
        if e:
            nerr += 1
            print("[FAIL] %-46s  %d题 %g分" % (os.path.basename(p), nq, ss))
            for x in e:
                print("        ERROR  " + x)
        if w:
            nwarn += 1
            if not e:
                print("[WARN] %-46s  %d题 %g分" % (os.path.basename(p), nq, ss))
            for x in w:
                print("        warn   " + x)
        if not e and not w:
            nok += 1
            print("[ OK ] %-46s  %d题 %g分  双闸门闭合" % (os.path.basename(p), nq, ss))

    print("\n=== 汇总 ===")
    print("校验文件 %d 份 / 题目 %d 道" % (len(paths), total_q))
    print("通过 %d ｜ 仅告警 %d ｜ 有错误 %d" % (nok, nwarn, nerr))
    print("双闸门：total_score（分值合计）+ entry_count（题目条数）")
    print("待补默认仅告警；加 --strict 使待补/空字段升级为 ERROR")
    return 1 if nerr else 0


if __name__ == "__main__":
    sys.exit(main())
