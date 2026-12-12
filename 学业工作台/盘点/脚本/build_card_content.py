#!/usr/bin/env python3
"""Build per-board card content for the workbench.

Source: legacy/解行相应.html 内联 D.cards（V5.1.4，只读）
Output: 应用/data/card-content/<BID>.js + index.json

卡页按板块懒加载一个 JS 文件，避免把 2.8 MB 正文塞回主入口；
使用 classic script 而不是 fetch，保证 file:// 双击可用。
"""
from __future__ import annotations

import json
import re
from collections import defaultdict
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LEGACY = ROOT / "legacy" / "解行相应.html"
OUT = ROOT / "应用" / "data" / "card-content"


def extract_data(text: str) -> dict:
    marker = "const D ="
    start = text.index(marker) + len(marker)
    depth = 0
    in_str = False
    esc = False
    end = None
    for i in range(start, len(text)):
        ch = text[i]
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                in_str = False
            continue
        if ch == '"':
            in_str = True
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                end = i + 1
                break
    if end is None:
        raise RuntimeError("无法定位 legacy D 对象结尾")
    return json.loads(text[start:end])


def simplify(card: dict) -> dict:
    gsrc = card.get("gsrc") or {}
    term = card.get("term") or {}
    return {
        "id": card.get("id") or "",
        "title": card.get("disp_name") or card.get("c") or "",
        "subject": card.get("s") or "",
        "board": card.get("board") or "",
        "bid": card.get("bid") or "",
        "oldBig": card.get("old_big") or "",
        "oldMid": card.get("old_mid") or "",
        "definition": card.get("ex") or "",
        "exam": gsrc.get("gaokao") or "",
        "position": gsrc.get("value") or "",
        "textbook": card.get("base") or "",
        "term": {
            "en": term.get("en") or "",
            "abbr": term.get("abbr") or "",
            "src": term.get("src") or "",
        },
        "kind": card.get("kind") or "",
        "level": card.get("glv") or "",
    }


def main() -> int:
    data = extract_data(LEGACY.read_text(encoding="utf-8"))
    cards = data["cards"]
    by_board: dict[str, list[dict]] = defaultdict(list)
    for key, raw in cards.items():
        item = simplify(raw)
        if not item["id"]:
            item["id"] = key
        key_bid = item["bid"] or "UNASSIGNED"
        by_board[key_bid].append(item)

    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.js"):
        old.unlink()

    index = []
    total_bytes = 0
    for bid in sorted(by_board):
        items = sorted(by_board[bid], key=lambda x: x["id"])
        payload = json.dumps(items, ensure_ascii=False, separators=(",", ":"))
        js = (
            "/* 守中致通 · 卡片正文 · 只读迁移自 legacy/解行相应.html V5.1.4 */\n"
            f"/* board={bid} cards={len(items)} generated={datetime.now():%Y-%m-%d %H:%M} */\n"
            "window.__CARD_CONTENT__ = window.__CARD_CONTENT__ || {};\n"
            f"window.__CARD_CONTENT__[{json.dumps(bid)}] = {payload};\n"
        )
        path = OUT / f"{bid}.js"
        path.write_text(js, encoding="utf-8", newline="\n")
        size = path.stat().st_size
        total_bytes += size
        index.append({"board": bid, "cards": len(items), "bytes": size, "file": path.name})

    meta = {
        "schema": "card-content/v1",
        "source": "legacy/解行相应.html",
        "sourceVersion": (data.get("meta") or {}).get("version") or "",
        "generatedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "boards": index,
        "totalCards": sum(x["cards"] for x in index),
        "totalBytes": total_bytes,
    }
    (OUT / "index.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
    )
    print(
        f"WROTE {OUT} boards={len(index)} cards={meta['totalCards']} "
        f"size={total_bytes / 1024 / 1024:.2f} MB"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
