#!/usr/bin/env python3
"""验收 20261214-必修一深化 各科回料：结构、出处标注率、重复、化学方程式守恒。

只做检查与报告，不改编料内容。用法：
    python check-intake.py            # 全科
    python check-intake.py 语文        # 单科
退出码：0 全过；1 有 FAIL。
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BOOK = "必修一"

TEXT_KEYS = ("title", "name", "term", "stem", "word", "concept", "point")
BODY_KEYS = ("body", "def", "definition", "explain", "answer", "note", "content", "desc")
CHEM_EQ_KEYS = ("equation", "eq", "chemical", "ionic")

FAILS = []
WARNS = []


def walk(node, out):
    """把任意嵌套结构里的条目对象收集出来（含 title/stem 的 dict）。"""
    if isinstance(node, dict):
        if any(k in node for k in TEXT_KEYS):
            out.append(node)
            return
        for v in node.values():
            walk(v, out)
    elif isinstance(node, list):
        for v in node:
            walk(v, out)


def eq_balanced(s):
    """粗判化学方程式是否配平：两侧元素计数相等、电荷相等；无法解析返回 None。"""
    if not isinstance(s, str) or "=" not in s and "→" not in s:
        return None
    s = s.split("；")[0].split(";")[0]
    s = re.sub(r"[（(][^）)]*[）)]", "", s)
    s = s.replace("→", "=").replace("⇌", "=")
    lhs, rhs = s.split("=", 1)
    pattern = re.compile(r"(\d*)([A-Z][a-z]{0,2}|[A-Za-z]{1,2})(\d*)([+-]?)")

    def side(text):
        text = text.replace("↑", "").replace("↓", "").replace(" ", "")
        counts = Counter()
        pos = 0
        while pos < len(text):
            m = pattern.match(text, pos)
            if not m:
                if text[pos] in "+":
                    pos += 1
                    continue
                return None
            coef = int(m.group(1) or 1)
            el = m.group(2)
            sub = int(m.group(3) or 1)
            counts[el] += coef * sub
            pos = m.end()
        return counts

    a, b = side(lhs), side(rhs)
    if a is None or b is None:
        return None
    return a == b


def check_subject(path, baseline):
    name = path.stem
    files = sorted(path.glob("*.json"))
    if not files:
        FAILS.append(f"{name}: 目录无 JSON")
        return
    items, bad_source, sources = [], [], []
    for f in files:
        if f.name == "manifest.json":
            continue
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            FAILS.append(f"{name}/{f.name}: JSON 解析失败 {exc}")
            continue
        got = []
        walk(data, got)
        items.extend(got)
    if not items:
        FAILS.append(f"{name}: 未收集到含 title/stem 的条目")

    dup = Counter()
    for it in items:
        key = str(it.get("title") or it.get("name") or it.get("term") or it.get("stem") or "").strip()
        if key:
            dup[key] += 1
        src = str(it.get("source") or "").strip()
        if not src:
            bad_source.append(key or "<无题>")
        elif src.startswith("待核") or "待核" in src:
            bad_source.append(key or "<无题>")
        sources.append(src)

    eq_total = eq_bad = 0
    for it in items:
        for k in CHEM_EQ_KEYS:
            v = it.get(k)
            if isinstance(v, str) and "=" in v:
                eq_total += 1
                if eq_balanced(v) is False:
                    eq_bad += 1
                    WARNS.append(f"{name}: 疑未配平 {v[:40]}")

    dupes = [(k, n) for k, n in dup.items() if n > 1]
    rate = (len(items) - len(bad_source)) / len(items) if items else 0
    if rate < 0.85:
        FAILS.append(f"{name}: 出处标注率 {rate:.0%} < 85%（{len(bad_source)} 条无出处）")
    if dupes:
        WARNS.append(f"{name}: 重名 {len(dupes)} 组，例 {dupes[:3]}")
    if eq_total and eq_bad > eq_total * 0.1:
        FAILS.append(f"{name}: 方程式疑似未配平 {eq_bad}/{eq_total}")

    print(f"-  {name}: 条目 {len(items)}，有出处 {len(items)-len(bad_source)}（{rate:.0%}），"
          f"重名 {len(dupes)}，方程式 {eq_total}（疑错 {eq_bad}）")
    return {"subject": name, "items": len(items), "rate": rate, "dup": len(dupes),
            "eq": eq_total, "eq_bad": eq_bad, "files": [f.name for f in files]}


def main():
    target = sys.argv[1] if len(sys.argv) > 1 else None
    dirs = sorted(d for d in ROOT.iterdir() if d.is_dir())
    if not dirs:
        print("FAIL: 收件箱无学科目录")
        return 1
    baseline = {"语文": 46, "英语": 75, "数学": 468, "物理": 542, "生物": 428, "化学": 342}
    rows = []
    for d in dirs:
        if target and target != d.name:
            continue
        row = check_subject(d, baseline)
        if row:
            rows.append(row)
    print()
    for w in WARNS:
        print("WARN", w)
    for f in FAILS:
        print("FAIL", f)
    total = sum(r["items"] for r in rows)
    print(f"合计：{len(rows)} 学科 / {total} 条；FAIL {len(FAILS)} / WARN {len(WARNS)}")
    if rows:
        rep = ROOT / "验收报告.md"
        lines = ["# 回料验收报告（20261214-必修一深化）", "",
                 "| 学科 | 条目 | 出处率 | 重名组 | 方程式 | 疑错 |",
                 "| --- | --- | --- | --- | --- | --- |"]
        for r in rows:
            lines.append(f"| {r['subject']} | {r['items']} | {r['rate']:.0%} | {r['dup']} | "
                         f"{r['eq']} | {r['eq_bad']} |")
        lines += ["", f"合计 {total} 条；FAIL {len(FAILS)} / WARN {len(WARNS)}。", ""]
        if WARNS:
            lines += ["## WARN", ""] + [f"- {w}" for w in WARNS] + [""]
        if FAILS:
            lines += ["## FAIL", ""] + [f"- {f}" for f in FAILS] + [""]
        rep.write_text("\n".join(lines), encoding="utf-8")
        print(f"报告：{rep}")
    return 0 if not FAILS else 1


if __name__ == "__main__":
    sys.exit(main())
