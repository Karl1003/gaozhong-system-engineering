#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import argparse, csv, json, sys
from pathlib import Path

def find_root(start):
    for p in [start, *start.parents]:
        if (p / "数据收集" / "技能库" / "技能索引.json").exists():
            return p
    return Path(__file__).resolve().parents[4]

ROOT = find_root(Path(__file__).resolve().parent)
DC = ROOT / "数据收集"

def load_json(p):
    try:
        return json.loads(p.read_text(encoding="utf-8-sig"))
    except Exception:
        return []

def load_csv(p):
    try:
        with p.open(encoding="utf-8-sig", newline="") as f:
            return list(csv.DictReader(f))
    except Exception:
        return []

def norm(s):
    return (s or "").lower()

def collect():
    rows = []
    for x in load_json(DC / "技能库" / "技能索引.json"):
        rows.append({"type": "skill", "platform": x.get("platform", ""), "sub": x.get("sub", ""),
                     "name": x.get("name", ""), "text": " ".join([x.get("name", ""), x.get("display", ""), x.get("desc", "")]),
                     "desc": x.get("desc", ""), "path": "数据收集/技能库/" + x.get("path", ""), "entry": x.get("path", "")})
    q = DC / "平台资源库" / "千问办公" / "_整理"
    for x in load_json(q / "接入预设.json"):
        rows.append({"type": "qwen-package", "platform": "千问办公", "sub": x.get("动作", ""),
                     "name": x.get("包", ""), "text": " ".join([x.get("包", ""), x.get("目标任务", ""), x.get("类别", ""), " ".join(x.get("步骤", []))]),
                     "desc": f"{x.get('类别','')} / {x.get('动作','')} → {x.get('目标任务','')}",
                     "path": "数据收集/平台资源库/千问办公/" + x.get("路径", ""), "entry": x.get("落点", "")})
    d = DC / "平台资源库" / "豆包工作" / "09-工作台专项资料"
    for r in load_csv(d / "工作台全目录.csv"):
        rows.append({"type": "workbench", "platform": "豆包工作", "sub": "工作台",
                     "name": r.get("工作台名称", ""),
                     "text": " ".join([r.get("工作台名称", ""), r.get("面向人群", ""), r.get("官方简介/定位", ""), r.get("核心功能与入口", ""), r.get("预置技能/插件或工具", ""), r.get("对学业工作台的借鉴点", "")]),
                     "desc": (r.get("官方简介/定位", "") + " | 借鉴：" + r.get("对学业工作台的借鉴点", ""))[:220],
                     "path": "数据收集/平台资源库/豆包工作/09-工作台专项资料/工作台全目录.csv", "entry": "09-工作台专项资料/重点拆解/"})
    for r in load_csv(d / "学业工作台可用资源索引.csv"):
        rows.append({"type": "mapping", "platform": "豆包工作", "sub": "可用资源",
                     "name": r.get("资源名称", ""),
                     "text": " ".join([r.get("场景", ""), r.get("能力", ""), r.get("资源名称", ""), r.get("用途与说明", "")]),
                     "desc": f"[{r.get('场景','')}/{r.get('能力','')}] {r.get('用途与说明','')}"[:220],
                     "path": "数据收集/平台资源库/豆包工作/" + r.get("库内路径（相对资源库根）", ""), "entry": r.get("调用/使用方式", "")})
    return rows

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("query", nargs="?", default="")
    ap.add_argument("--type", default="all")
    ap.add_argument("--limit", type=int, default=15)
    ap.add_argument("--stats", action="store_true")
    a = ap.parse_args()
    rows = collect()
    if a.stats or not a.query:
        from collections import Counter
        print("total", len(rows))
        for k, v in Counter((r["type"], r["platform"]) for r in rows).most_common():
            print(f"{k[0]:14s} {k[1]:6s} {v}")
        return
    terms = [t for t in a.query.lower().split() if t]
    scored = []
    for r in rows:
        if a.type != "all" and r["type"] != a.type:
            continue
        text = norm(r["text"]); name = norm(r["name"])
        score = 0
        for t in terms:
            if t in name: score += 10
            if t in text: score += 1
        if score:
            scored.append((score, r))
    scored.sort(key=lambda x: (-x[0], x[1]["type"], x[1]["name"]))
    print(f"query={a.query!r} hits={len(scored)} showing={min(len(scored), a.limit)}")
    for score, r in scored[:a.limit]:
        print(f"[{score}] {r['type']} | {r['platform']} | {r['name']}")
        print(f"    {r['desc'][:180]}")
        print(f"    path: {r['path']}")
        if r["entry"]:
            print(f"    entry: {r['entry']}")

if __name__ == "__main__":
    main()
