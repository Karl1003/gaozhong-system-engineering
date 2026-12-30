#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import argparse, csv, json, re, sys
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
    qd = DC / "平台资源库" / "Qoder" / "capabilities.json"
    try:
        qcap = json.loads(qd.read_text(encoding="utf-8-sig"))
        qentries = qcap.get("entries", []) if isinstance(qcap, dict) else qcap
    except Exception:
        qentries = []
    for x in qentries:
        rows.append({"type": "qoder-capability", "platform": "Qoder", "sub": x.get("type", ""),
                     "name": x.get("name", ""),
                     "text": " ".join([x.get("name", ""), x.get("summary", ""), x.get("form", ""), x.get("docs", ""), x.get("entry", ""), x.get("evidence", "")]),
                     "desc": x.get("summary", ""),
                     "path": "数据收集/平台资源库/Qoder/" + (x.get("entry") or x.get("docs") or "capabilities.json"),
                     "entry": x.get("docs") or x.get("entry") or "capabilities.json"})
    try:
        kit = json.loads((DC / "平台资源库" / "_架构模板库" / "manifest.json").read_text(encoding="utf-8-sig"))
        for x in kit.get("entries", []):
            rows.append({"type": "template", "platform": x.get("platform", ""), "sub": x.get("kind", ""),
                         "name": x.get("name", ""),
                         "text": " ".join([x.get("id", ""), x.get("kind", ""), x.get("name", ""), x.get("desc", ""), x.get("use_when", ""), x.get("platform", "")]),
                         "desc": x.get("desc", "") + " | when: " + x.get("use_when", ""),
                         "path": "数据收集/平台资源库/_架构模板库/" + x.get("local_path", ""),
                         "entry": x.get("use_when", "")})
    except Exception:
        pass
    try:
        tj = json.loads((DC / "平台资源库" / "Trae CN" / "capabilities.json").read_text(encoding="utf-8-sig"))
        for key, label in (("domains", "domain"), ("plugins", "plugin"), ("extensions", "extension")):
            for x in tj.get(key, []) or []:
                nm = x.get("name") or x.get("dir") or ""
                ds = x.get("description") or x.get("displayName") or x.get("contributes") or ""
                pth = x.get("path") or x.get("topic") or "capabilities.json"
                rows.append({"type": "trae-capability", "platform": "Trae CN", "sub": label,
                             "name": nm, "text": " ".join([nm, ds, pth]), "desc": ds,
                             "path": "数据收集/平台资源库/Trae CN/" + pth, "entry": pth})
        for x in tj.get("builtin_resources", []) or []:
            rows.append({"type": "trae-capability", "platform": "Trae CN", "sub": "builtin-resources",
                         "name": "Trae 内置资源汇总", "text": "内置技能 插件 扩展 机制文档 证据", "desc": "内置技能 3 / 已装插件 12 / 内置扩展 109 / 机制文档 13",
                         "path": "数据收集/平台资源库/Trae CN/capabilities.json", "entry": "capabilities.json"})
    except Exception:
        pass
    for plat, rel in (("豆包工作", "豆包工作/11-实现原理深挖"), ("百度搭子", "百度搭子/11-实现原理深挖"),
                      ("千问办公", "千问办公/14-实现原理深挖"), ("Trae CN", "Trae CN/11-实现原理深挖"),
                      ("Qoder", "Qoder/11-实现原理深挖")):
        try:
            for f in sorted((DC / "平台资源库" / rel).glob("*.md")):
                txt = f.read_text(encoding="utf-8", errors="ignore")
                lines = [x.strip() for x in txt.splitlines() if x.strip() and not x.strip().startswith("#") and not x.strip().startswith(">") and not x.strip().startswith("|") and not x.strip().startswith("```")]
                ds = re.sub(r"\s+", " ", lines[0])[:180] if lines else f.stem
                rows.append({"type": "principle", "platform": plat, "sub": "实现原理深挖",
                             "name": f.stem, "text": f.stem + " " + ds, "desc": ds,
                             "path": "数据收集/平台资源库/" + rel + "/" + f.name, "entry": "机制文档"})
        except Exception:
            pass
    wb = DC / "平台资源库" / "WorkBuddy"
    for rel, sub in (("04-实现原理", "实现原理深挖"), ("01-架构与运行流程", "实现原理深挖"),
                     ("03-配置-存储-权限", "实现原理深挖")):
        try:
            for f in sorted((wb / rel).glob("*.md")):
                txt = f.read_text(encoding="utf-8", errors="ignore")
                lines = [x.strip() for x in txt.splitlines() if x.strip() and not x.strip().startswith("#") and not x.strip().startswith(">") and not x.strip().startswith("|") and not x.strip().startswith("```")]
                ds = re.sub(r"\s+", " ", lines[0])[:180] if lines else f.stem
                rows.append({"type": "principle", "platform": "WorkBuddy", "sub": sub,
                             "name": f.stem, "text": f.stem + " " + ds, "desc": ds,
                             "path": "数据收集/平台资源库/WorkBuddy/" + rel + "/" + f.name, "entry": "机制文档"})
        except Exception:
            pass
    try:
        for f in sorted((wb / "02-能力清单").glob("*.md")):
            txt = f.read_text(encoding="utf-8", errors="ignore")
            lines = [x.strip() for x in txt.splitlines() if x.strip() and not x.strip().startswith("#") and not x.strip().startswith(">") and not x.strip().startswith("|") and not x.strip().startswith("```")]
            ds = re.sub(r"\s+", " ", lines[0])[:180] if lines else f.stem
            rows.append({"type": "workbuddy-capability", "platform": "WorkBuddy", "sub": "能力清单",
                         "name": f.stem, "text": f.stem + " " + ds, "desc": ds,
                         "path": "数据收集/平台资源库/WorkBuddy/02-能力清单/" + f.name, "entry": "能力文档"})
    except Exception:
        pass
    for rel, name, sub in (("05-可复用能力说明.md", "WorkBuddy 可复用能力说明", "可复用能力"),
                           ("_整理/接入预设.md", "WorkBuddy 工程接入预设", "接入预设")):
        try:
            f = wb / rel
            if f.exists():
                txt = f.read_text(encoding="utf-8", errors="ignore")
                lines = [x.strip() for x in txt.splitlines() if x.strip() and not x.strip().startswith("#") and not x.strip().startswith(">") and not x.strip().startswith("|") and not x.strip().startswith("```")]
                ds = re.sub(r"\s+", " ", lines[0])[:180] if lines else name
                rows.append({"type": "mapping", "platform": "WorkBuddy", "sub": sub,
                             "name": name, "text": name + " " + ds, "desc": ds,
                             "path": "数据收集/平台资源库/WorkBuddy/" + rel, "entry": "接入说明"})
        except Exception:
            pass
    tab = DC / "平台资源库" / "Tabbit"
    try:
        for f in sorted(tab.glob("0*.md")):
            txt = f.read_text(encoding="utf-8", errors="ignore")
            headings = [x.strip().lstrip("#").strip() for x in txt.splitlines() if x.startswith("## ")]
            ds = re.sub(r"\s+", " ", "；".join(headings[:6]))[:220] if headings else f.stem
            rows.append({"type": "tabbit-doc", "platform": "Tabbit", "sub": "平台资源",
                         "name": f.stem, "text": f.stem + " " + txt, "desc": ds,
                         "path": "数据收集/平台资源库/Tabbit/" + f.name, "entry": "平台文档"})
    except Exception:
        pass
    mv = DC / "平台资源库" / "马维斯"
    try:
        for f in sorted(mv.glob("0*.md")):
            txt = f.read_text(encoding="utf-8", errors="ignore")
            headings = [x.strip().lstrip("#").strip() for x in txt.splitlines() if x.startswith("## ")]
            ds = re.sub(r"\s+", " ", "；".join(headings[:6]))[:220] if headings else f.stem
            rows.append({"type": "marvis-doc", "platform": "马维斯", "sub": "平台资源",
                         "name": f.stem, "text": f.stem + " " + txt, "desc": ds,
                         "path": "数据收集/平台资源库/马维斯/" + f.name, "entry": "平台文档"})
    except Exception:
        pass
    st = DC / "平台资源库" / "商汤小浣熊"
    try:
        for f in sorted((st / "11-实现原理深挖").glob("*.md")):
            txt = f.read_text(encoding="utf-8", errors="ignore")
            lines = [x.strip() for x in txt.splitlines() if x.strip() and not x.strip().startswith("#") and not x.strip().startswith(">") and not x.strip().startswith("|") and not x.strip().startswith("```")]
            ds = re.sub(r"\s+", " ", lines[0])[:180] if lines else f.stem
            rows.append({"type": "principle", "platform": "商汤小浣熊", "sub": "实现原理深挖",
                         "name": f.stem, "text": f.stem + " " + ds, "desc": ds,
                         "path": "数据收集/平台资源库/商汤小浣熊/11-实现原理深挖/" + f.name, "entry": "机制文档"})
    except Exception:
        pass
    try:
        for f in sorted((st / "10-可复用模板").glob("*.md")):
            txt = f.read_text(encoding="utf-8", errors="ignore")
            lines = [x.strip() for x in txt.splitlines() if x.strip() and not x.strip().startswith("#") and not x.strip().startswith(">") and not x.strip().startswith("|") and not x.strip().startswith("```")]
            ds = re.sub(r"\s+", " ", lines[0])[:180] if lines else f.stem
            rows.append({"type": "template", "platform": "商汤小浣熊", "sub": "可复用模板",
                         "name": f.stem, "text": f.stem + " " + ds, "desc": ds,
                         "path": "数据收集/平台资源库/商汤小浣熊/10-可复用模板/" + f.name, "entry": "模板"})
    except Exception:
        pass
    try:
        f = st / "09-学业工作台映射" / "能力映射-学业工作台.md"
        if f.exists():
            txt = f.read_text(encoding="utf-8", errors="ignore")
            lines = [x.strip() for x in txt.splitlines() if x.strip() and not x.strip().startswith("#") and not x.strip().startswith(">") and not x.strip().startswith("|") and not x.strip().startswith("```")]
            ds = re.sub(r"\s+", " ", lines[0])[:180] if lines else f.stem
            rows.append({"type": "mapping", "platform": "商汤小浣熊", "sub": "学业工作台映射",
                         "name": "能力映射-学业工作台", "text": "能力映射 学业工作台 " + txt, "desc": ds,
                         "path": "数据收集/平台资源库/商汤小浣熊/09-学业工作台映射/能力映射-学业工作台.md", "entry": "映射说明"})
    except Exception:
        pass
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
