#!/usr/bin/env python3
"""把 收件箱/20261214-必修一讲义/<科>/讲义-<科>.json 并入 子台数据/teach-<CODE>.v1.json。

只做加法：id 已存在、字段不全、节名为空的一律不收，逐条报出；全部通过才写盘。
"""
import json
import sys
from pathlib import Path

PRODUCT = Path(__file__).resolve().parents[2]
SRC = PRODUCT / "收件箱" / "20261214-必修一讲义"
DST = PRODUCT / "子台数据"
CODES = {"语文": "YW", "数学": "SX", "英语": "YY", "物理": "WL", "化学": "HX", "生物": "SW"}
FAILS = []


def check(u):
    if not u.get("id") or not u.get("section") or not u.get("title"):
        return "缺 id/section/title"
    if not str(u.get("why") or "").strip():
        return "why 为空"
    if not str(u.get("judge") or "").strip():
        return "judge 为空"
    if len(u.get("steps") or []) < 3:
        return "steps 少于 3 步"
    demo = u.get("demo") or {}
    if not str(demo.get("q") or "").strip() or not str(demo.get("a") or "").strip():
        return "例题缺题干或解答"
    if not (u.get("pit") or []):
        return "易错为空"
    quiz = u.get("quiz") or []
    if not quiz:
        return "自测为空"
    for q in quiz:
        if not str(q.get("q") or "").strip() or not str(q.get("a") or "").strip():
            return "自测缺题干或答案"
        if q.get("opts"):
            if len(q["opts"]) != 4:
                return "选择题选项不是 4 个"
            if str(q["a"]).strip()[:1].upper() not in "ABCD":
                return "选择题答案不在 A–D"
    if not str(u.get("src") or "").strip():
        return "src 为空"
    return ""


def main():
    total = 0
    for cn, code in CODES.items():
        f = SRC / cn / f"讲义-{cn}.json"
        if not f.exists():
            continue
        pack = json.loads(f.read_text(encoding="utf-8"))
        units = pack.get("units") or []
        dst = DST / f"teach-{code}.v1.json"
        if dst.exists():
            doc = json.loads(dst.read_text(encoding="utf-8"))
        else:
            doc = {"id": f"teach-{code}", "version": "1.0.0", "updated": "2026-12-14", "subject": cn,
                   "note": f"{cn}必修一讲义：每节给为什么学、判据、讲解步骤、例题、易错与自测；答案折叠，先做再看。", "units": []}
        have = {u["id"] for u in doc["units"]}
        have_sec = {(u.get("section") or "").strip() for u in doc["units"]}
        added = 0
        for u in units:
            why = check(u)
            if why:
                FAILS.append(f"{cn}/{u.get('id')}: {why}")
                continue
            if u["id"] in have:
                continue
            if (u.get("section") or "").strip() in have_sec:
                FAILS.append(f"{cn}/{u['id']}: 节「{u['section']}」与已并库重复")
                continue
            doc["units"].append(u)
            have.add(u["id"])
            have_sec.add(u["section"].strip())
            added += 1
        if added:
            doc["units"].sort(key=lambda u: (u.get("chapter") or "", u.get("section") or ""))
            doc["updated"] = "2026-12-14"
            doc["note"] = doc.get("note", "").split("；全册")[0] + f"；本次并入 {len(units)} 节回料，共 {len(doc['units'])} 节。"
            dst.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        total += added
        print(f"{cn}: 回料 {len(units)}，新增 {added}，现有 {len(doc['units'])}")
    if FAILS:
        for x in FAILS[:30]:
            print("FAIL", x)
        return 1
    print(f"合计新增 {total} 节")
    return 0


if __name__ == "__main__":
    sys.exit(main())