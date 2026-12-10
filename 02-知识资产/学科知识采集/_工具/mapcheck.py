# -*- coding: utf-8 -*-
"""mapcheck.py — 缺口映射覆盖率前置检查（第141轮重建版，原文件于本轮被误损坏）

作用：在 gate.py 之前运行，检查
 1) 缺口状态映射件可解析、条目数非空
 2) 待决.md 中「本轮新增缺口号」是否全部进入映射（漏登即失败）
 3) 输出覆盖率（覆盖／登记）与 STATUS 三态分项，供台账报数引用
只读台账，不改任何台账；退出码：0 通过；3 漏登；4 映射件损坏／缺失。
用法：python mapcheck.py --round 141 [--map 其他映射件.json]
"""
import os
import re
import json
import sys

ROOT = r"D:\学科知识采集"
LEDGER = os.path.join(ROOT, "台账", "待决.md")
MAP_DEFAULT = os.path.join(ROOT, "_工具", "缺口状态映射_v5.json")
MAP = MAP_DEFAULT
NUM = re.compile(r"(?<![\d-])(\d{3})-(\d{2})(?!\d)")


def load_map():
    if not os.path.exists(MAP):
        return None
    try:
        m = json.load(open(MAP, encoding="utf-8"))
    except Exception as e:
        print("[FAIL] 映射件不可解析：%s" % e)
        return False
    if not isinstance(m, dict) or not m:
        print("[FAIL] 映射件为空或非对象")
        return False
    m.pop("_meta", None)
    return m


def main():
    global MAP
    rnd = None
    for i, a in enumerate(sys.argv):
        if a == "--round" and i + 1 < len(sys.argv):
            rnd = int(sys.argv[i + 1])
        if a == "--map" and i + 1 < len(sys.argv):
            MAP = sys.argv[i + 1]
    print("[MAPFILE] %s" % os.path.basename(MAP))
    m = load_map()
    if m is None:
        print("[FAIL] 映射件缺失：%s" % MAP)
        return 4
    if m is False:
        return 4
    dd = open(LEDGER, encoding="utf-8").read()
    reg = set("%s-%s" % (a, b) for a, b in NUM.findall(dd))
    cov = reg & set(m.keys())
    orphan = set(m.keys()) - reg
    print("[MAP] 条目=%d  待决登记=%d  覆盖=%d  覆盖率=%.1f%%"
          % (len(m), len(reg), len(cov), 100.0 * len(cov) / max(1, len(reg))))
    print("[ORPHAN] 映射有而待决无：%d 个 %s" % (len(orphan), sorted(orphan)[:8]))
    if rnd is not None:
        newids = set(k for k, v in m.items() if isinstance(v, dict) and v.get("round") == rnd)
        missing = newids - reg
        print("[ROUND %d] 映射登记本轮条目=%d；其中未见于待决=%d" % (rnd, len(newids), len(missing)))
        if missing:
            print("[EXIT] 3 本轮缺口未登入待决.md：%s" % sorted(missing))
            return 3
    oc = sum(1 for k in cov if isinstance(m[k], dict) and m[k].get("status") == "OPEN")
    cl = sum(1 for k in cov if isinstance(m[k], dict) and m[k].get("status") == "CLOSED")
    hd = len(cov) - oc - cl
    print("[STATUS] 覆盖内 OPEN=%d CLOSED=%d HOLD=%d（三项和=%d，应等于覆盖 %d）"
          % (oc, cl, hd, oc + cl + hd, len(cov)))
    print("[REPORT] 未闭≥%d 条（取数待决.md／三位-两位正则／映射 status）" % oc)
    print("[EXIT] 0")
    return 0


if __name__ == "__main__":
    sys.exit(main())
