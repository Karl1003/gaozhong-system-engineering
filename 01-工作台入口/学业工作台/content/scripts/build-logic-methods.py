# -*- coding: utf-8 -*-
"""Build the four-level logic-methods index for the workbench.

Source of truth:
  E:\\高中系统工程\\产出物\\台\\学业工作台\\巧传成范\\moju-logic.js
  E:\\高中系统工程\\产出物\\台\\学业工作台\\巧传成范\\index.html#panel-logic
"""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path(r"E:\高中系统工程\产出物\台\学业工作台")
SRC_HTML = ROOT / "巧传成范" / "index.html"
SRC_JS = ROOT / "巧传成范" / "moju-logic.js"
OUT = ROOT / "content" / "knowledge" / "logic-methods.json"

PANES = {
    "logicPaneBasics": ("basics", "逻辑基础", "01"),
    "logicPaneFunction": ("function", "函数分析", "02"),
    "logicPaneProposition": ("proposition", "命题逻辑", "03"),
    "logicPaneSubjects": ("subjects", "学科思维", "04"),
    "logicPaneSolve": ("solve", "解题逻辑", "05"),
    "logicPaneWrite": ("write", "写作逻辑", "06"),
    "logicPaneThink": ("think", "思维方法", "07"),
}


def clean(value: str) -> str:
    return re.sub(r"\s+", " ", (value or "")).strip()


def text(el) -> str:
    return clean(el.get_text(" ", strip=True)) if el else ""


def first(el, selectors):
    for selector in selectors:
        node = el.select_one(selector)
        if node:
            value = text(node)
            if value:
                return value
    return ""


def load_method_data():
    code = (
        "global.window={};"
        f"require({json.dumps(str(SRC_JS).replace(chr(92), '/'))});"
        "process.stdout.write(JSON.stringify(window.MOJU_LOGIC_METHODS));"
    )
    raw = subprocess.check_output(["node", "-e", code], cwd=str(ROOT))
    return json.loads(raw.decode("utf-8"))


def card_from_element(el):
    name = first(el, ["h3", "h4", "b", ".logic-ring b"])
    if not name:
        name = text(el)[:48]
    what = first(el, ["p", ".logic-mini"])
    how = first(el, [".logic-mini", "ol", "ul", ".logic-stage-q"])
    exam = first(el, ["em", ".logic-calibrate-src", ".logic-source"])
    fail = first(el, [".logic-fail", ".logic-calibrate-src"])
    # Do not repeat the same sentence in several fields.
    seen = set()
    out = {}
    for key, value in (("what", what), ("how", how), ("exam", exam), ("fail", fail)):
        value = clean(value)
        if value in seen:
            value = ""
        if value:
            seen.add(value)
        out[key] = value
    return {"name": name, "what": out["what"], "how": out["how"], "exam": out["exam"], "fail": out["fail"]}


def dedupe_cards(cards):
    seen = set()
    out = []
    for card in cards:
        key = card["name"]
        if not key or key in seen:
            continue
        seen.add(key)
        out.append(card)
    return out


def extract_panel_families(pane):
    families = []
    folds = pane.select(":scope > .fold")
    if not folds:
        # 函数分析没有 .fold，按三组源卡拆成三个二级方法族。
        groups = [
            (".logic-method-card", "四步读一条分式曲线", "先定定义域，再拆整式与真分式，最后用导数或均值不等式找特殊点。"),
            (".logic-func-card", "常见分式形态", "特殊点不只指极值：渐近线、断点、对称中心同样是读图入口。"),
            (".logic-fact", "对勾函数示例", "以 f(x)=x+1/x 为例，核对定义域、单调性、值域与渐近线。"),
        ]
        for selector, name, note in groups:
            cards = dedupe_cards([card_from_element(el) for el in pane.select(selector)])
            if cards:
                families.append({"name": name, "note": note, "cards": cards})
        return families

    for fold in folds:
        title = fold.get("data-fold-title") or "未命名方法族"
        note = fold.get("data-fold-meta") or ""
        cards = []
        seen_nodes = set()
        for selector in [
            ".logic-ring", ".logic-stage-card", ".logic-genre-card", ".logic-exam-card",
            ".logic-think-card", ".logic-calibrate-card", ".logic-tool", ".logic-note-card",
            ".logic-fact", ".logic-func-card", ".logic-commit", ".logic-law-row",
        ]:
            for el in fold.select(selector):
                # Skip a card nested inside another selected card.
                if any(el is node or el in node.parents for node in seen_nodes):
                    continue
                seen_nodes.add(el)
                cards.append(card_from_element(el))
        # 规则/谬误表的 li 与论证审计五步没有专用卡片类。
        for li in fold.select(".fallacy-list li"):
            name = first(li, ["b"])
            what = first(li, ["span"])
            if name:
                cards.append({"name": name, "what": what, "how": "", "exam": "", "fail": ""})
        for el in fold.select(".logic-audit-grid > div"):
            name = first(el, ["b"])
            what = first(el, ["span"])
            if name:
                cards.append({"name": name, "what": what, "how": "", "exam": "", "fail": ""})
        for tr in fold.select("tbody tr"):
            cells = [text(td) for td in tr.select("td")]
            if not cells:
                continue
            row = {
                "name": cells[0][:64],
                "what": cells[1] if len(cells) > 1 else "",
                "how": cells[2] if len(cells) > 2 else "",
                "exam": cells[3] if len(cells) > 3 else "",
                "fail": cells[-1] if len(cells) > 1 else "",
            }
            # Table row fields often duplicate; keep the first occurrence only.
            seen_values = set()
            for key in ("what", "how", "exam", "fail"):
                if row[key] in seen_values:
                    row[key] = ""
                elif row[key]:
                    seen_values.add(row[key])
            cards.append(row)
        families.append({"name": title, "note": note, "cards": dedupe_cards(cards)})
    return families


def method_families(block, prefix=""):
    families = []
    for family in block.get("families", []):
        name = family.get("name") or "未命名方法族"
        if prefix:
            name = f"{prefix} · {name}"
        cards = []
        for method in family.get("methods", []):
            cards.append({
                "name": method.get("name") or "未命名方法",
                "tag": method.get("tag") or "方法",
                "what": clean(method.get("what")),
                "how": "；".join(clean(x) for x in (method.get("how") or []) if clean(x)),
                "exam": clean(method.get("exam")),
                "fail": clean(method.get("fail")),
            })
        families.append({
            "name": name,
            "note": clean(family.get("note")),
            "kind": "method",
            "cards": cards,
        })
    return families


def main():
    soup = BeautifulSoup(SRC_HTML.read_text(encoding="utf-8"), "html.parser")
    panel = soup.find("section", id="panel-logic")
    if not panel:
        raise SystemExit("panel-logic not found")
    methods = load_method_data()

    by_id = {}
    for pane in panel.select(".logic-pane"):
        raw_id = pane.get("id")
        if raw_id not in PANES:
            continue
        pid, name, index = PANES[raw_id]
        by_id[pid] = {
            "id": pid,
            "name": name,
            "index": index,
            "tagline": text(pane.select_one(".logic-lead")),
            "families": extract_panel_families(pane),
            "kind": "workspace",
        }

    # 学科思维：六个学科 × 两个方法族 = 12 个二级方法族；42 张三级方法卡。
    subject_families = []
    for subject in methods.get("subjects", []):
        subject_families.extend(method_families(subject, subject.get("name", "")))
    by_id["subjects"]["families"] = subject_families
    by_id["subjects"]["kind"] = "method"

    # 思维方法：四个方法族；26 张三级方法卡。
    by_id["think"]["families"] = method_families(methods.get("thinking", {}))
    by_id["think"]["kind"] = "method"

    ordered = [by_id[key] for key in ("basics", "function", "proposition", "subjects", "solve", "write", "think")]

    total_families = sum(len(p["families"]) for p in ordered)
    method_cards = sum(len(f["cards"]) for p in ordered if p["kind"] == "method" for f in p["families"])
    subject_cards = sum(len(f["cards"]) for p in ordered if p["id"] == "subjects" for f in p["families"])
    general_cards = sum(len(f["cards"]) for p in ordered if p["id"] == "think" for f in p["families"])
    workspace_cards = sum(len(f["cards"]) for p in ordered if p["kind"] == "workspace" for f in p["families"])
    panels_with_cards = sum(1 for p in ordered if any(f["cards"] for f in p["families"]))

    payload = {
        "schemaVersion": "logic-methods-four-level/1.0",
        "generatedAt": "2026-12-07",
        "source": {
            "methodData": str(SRC_JS),
            "panel": str(SRC_HTML) + "#panel-logic",
            "note": "一级板块 → 二级方法族 → 三级方法卡 → 四级操作与边界；学科方法 42 张、通用思维方法 26 张。",
        },
        "counts": {
            "panels": len(ordered),
            "panelsWithCards": panels_with_cards,
            "families": total_families,
            "methodCards": method_cards,
            "subjectCards": subject_cards,
            "generalCards": general_cards,
            "workspaceCards": workspace_cards,
            "boundaryFields": 4,
        },
        "levels": [
            {
                "level": 1,
                "label": "板块",
                "count": len(ordered),
                "role": "七个入口",
                "detail": "逻辑基础 / 函数分析 / 命题逻辑 / 学科思维 / 解题逻辑 / 写作逻辑 / 思维方法",
            },
            {
                "level": 2,
                "label": "方法族",
                "count": total_families,
                "role": "按用途分组",
                "detail": "每个板块下按用途分组，不把方法堆成一张清单",
            },
            {
                "level": 3,
                "label": "方法卡",
                "count": method_cards,
                "role": "一个动作一张卡",
                "detail": "学科方法 42 张 + 通用思维方法 26 张；其余板块为工作卡，不混入 68 张方法卡",
            },
            {
                "level": 4,
                "label": "操作与边界",
                "count": 4,
                "role": "四栏验收",
                "detail": "是什么 / 怎么做 / 题里怎么用 / 失效条件",
                "fields": ["是什么", "怎么做", "题里怎么用", "失效条件"],
            },
        ],
        "panels": ordered,
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(payload["counts"], ensure_ascii=False, indent=2))
    for p in ordered:
        print(p["index"], p["name"], "families", len(p["families"]), "cards", sum(len(f["cards"]) for f in p["families"]))


if __name__ == "__main__":
    main()
