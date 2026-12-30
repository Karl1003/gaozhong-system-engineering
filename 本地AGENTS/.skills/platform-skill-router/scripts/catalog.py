#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import argparse, csv, sys
from collections import Counter
from pathlib import Path


def find_root(start):
    for p in [start, *start.parents]:
        if (p / "本地AGENTS" / "能力总目录.csv").exists():
            return p
    return Path(__file__).resolve().parents[4]


ROOT = find_root(Path(__file__).resolve().parent)
CATALOG = ROOT / "本地AGENTS" / "能力总目录.csv"
ABSORB = ROOT / "数据收集" / "平台资源库" / "豆包工作" / "09-工作台专项资料" / "技能吸收与分阶段路由" / "高中系统工程-技能吸收总表.csv"


def read_csv(p):
    with p.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def text_of(r):
    return " ".join(str(r.get(k, "")) for k in ("类型", "稳定ID", "中文名", "别名/大白话", "一句话用途", "备注")).lower()


def show(rows, limit, show_body=False):
    for r in rows[:limit]:
        print(f"[{r['类型']}] {r['中文名']} | {r['稳定ID']} | {r.get('备注','')}")
        if r.get("别名/大白话"):
            print(f"  别名: {r['别名/大白话'][:160]}")
        if r.get("一句话用途"):
            print(f"  用途: {r['一句话用途'][:180]}")
        path = ROOT / r["入口/路径"]
        print(f"  入口: {path}")
        if show_body and path.is_file() and path.name == "SKILL.md":
            print("  ---")
            for line in path.read_text(encoding="utf-8", errors="ignore").splitlines()[:40]:
                print("  " + line)
        print()


def main():
    ap = argparse.ArgumentParser(description="统一查项目技能、平台技能、工作流、命令、插件、工作台")
    ap.add_argument("--stats", action="store_true")
    sub = ap.add_subparsers(dest="cmd")

    s = sub.add_parser("search")
    s.add_argument("keyword", nargs="+")
    s.add_argument("--type", dest="typ", default="")
    s.add_argument("--limit", type=int, default=12)
    s.add_argument("--show", action="store_true")

    g = sub.add_parser("get")
    g.add_argument("name")
    g.add_argument("--show", action="store_true")

    st = sub.add_parser("stage")
    st.add_argument("stage")
    st.add_argument("--tier", default="核心采用")
    st.add_argument("--limit", type=int, default=30)

    args = ap.parse_args()
    rows = read_csv(CATALOG)

    if args.cmd == "stage":
        ab = read_csv(ABSORB)
        sel = [r for r in ab if r["对应工程阶段"].startswith(args.stage) and (not args.tier or r["吸收级别"] == args.tier)]
        print(f"stage={args.stage} tier={args.tier} hits={len(sel)}")
        for r in sel[: args.limit]:
            print(f"[{r['吸收级别']}] {r['技能名']} | {r.get('对应工程阶段') or '-'} | {r.get('显示名', '')}")
            print(f"  {r.get('一句话定位', '')[:180]}")
            print(f"  {ROOT / '数据收集' / '平台资源库' / '豆包工作' / r['库内路径'] / 'SKILL.md'}")
        return

    if args.cmd == "get":
        hits = [r for r in rows if r["稳定ID"] == args.name or r["中文名"] == args.name]
        if not hits:
            hits = [r for r in rows if args.name.lower() in r["稳定ID"].lower()]
        if not hits:
            print("not found:", args.name)
            sys.exit(1)
        show(hits, 5, args.show)
        return

    if args.cmd == "search":
        kws = [x.lower() for x in args.keyword]
        hits = []
        for r in rows:
            if args.typ and not (r["类型"].startswith(args.typ) or r["类型"] == args.typ):
                continue
            t = text_of(r)
            score = sum(t.count(k) for k in kws)
            if score:
                hits.append((score, r))
        hits.sort(key=lambda x: (-x[0], x[1]["类型"], x[1]["稳定ID"]))
        print(f"query={' '.join(args.keyword)} type={args.typ or '全部'} hits={len(hits)}")
        show([r for _, r in hits], args.limit, args.show)
        return

    if args.stats or not args.cmd:
        print("total", len(rows))
        for k, v in Counter(r["类型"] for r in rows).most_common():
            print(" ", k, v)
        return


if __name__ == "__main__":
    main()