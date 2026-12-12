#!/usr/bin/env python3
"""向项目决策台账追加一条决策；只追加，不修改旧条目。"""
from __future__ import annotations

import argparse
import datetime
import sys
from pathlib import Path

DEFAULT_LEDGER = Path(__file__).resolve().parents[3] / "决策台账.md"


def main() -> int:
    parser = argparse.ArgumentParser(description="追加项目决策台账")
    parser.add_argument("--title", required=True)
    parser.add_argument("--decision", required=True)
    parser.add_argument("--reason", required=True)
    parser.add_argument("--files", required=True)
    parser.add_argument("--status", default="生效")
    parser.add_argument("--date", default=datetime.date.today().isoformat())
    parser.add_argument("--ledger", default=str(DEFAULT_LEDGER))
    args = parser.parse_args()

    ledger = Path(args.ledger)
    if not ledger.exists():
        print(f"台账不存在：{ledger}", file=sys.stderr)
        return 1

    text = ledger.read_text(encoding="utf-8")
    heading = f"## {args.date} · {args.title}"
    if heading in text:
        print(f"已存在同标题条目，请手工核对：{heading}", file=sys.stderr)
        return 2

    block = (
        f"{heading}\n\n"
        f"- 决策：{args.decision}\n"
        f"- 原因：{args.reason}\n"
        f"- 影响：{args.files}\n"
        f"- 状态：{args.status}\n\n"
    )

    marker = "\n## "
    pos = text.find(marker)
    if pos < 0:
        new_text = text.rstrip() + "\n\n" + block
    else:
        new_text = text[: pos + 1] + block + text[pos + 1 :]

    ledger.write_text(new_text, encoding="utf-8")
    print(f"已追加：{heading}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
