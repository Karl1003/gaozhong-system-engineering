#!/usr/bin/env python3
"""Sanitize a static release tree: remove Windows drive paths and local file URLs.

Hard gate: exits non-zero if any drive-letter path remains after rewriting.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

TEXT_EXT = {'.html', '.htm', '.js', '.json', '.css', '.md', '.txt', '.csv', '.xml', '.svg'}
# Windows drive path with backslashes. Keep escaped quotes (\") intact.
DRIVE_BACK = re.compile(r'(?<![A-Za-z])[A-Za-z]:\\{1,4}(?:[^\s"\'\\]|\\(?!["\']))*')
# Forward-slash drive path: require at least one extra directory separator, so
# regex/quick-link tokens such as ^Q:/ are not mistaken for a drive path.
DRIVE_FWD = re.compile(r'(?<![A-Za-z/])[A-Za-z]:/(?:[^\s"\'\\/]+/)+[^\s"\'\\]*')
DRIVE = re.compile(r'(?<![A-Za-z/])[A-Za-z]:(?:\\{1,4}(?:[^\s"\'\\]|\\(?!["\']))*|/(?:[^\s"\'\\/]+/)+[^\s"\'\\]*)')


def basename(token: str) -> str:
    t = token.replace('\\\\', '\\').replace('/', '\\')
    name = t.rstrip('\\/').split('\\')[-1]
    return name if ('.' in name and len(name) <= 120) else ''


def sanitize(text: str) -> str:
    def repl(m: re.Match) -> str:
        name = basename(m.group(0))
        return f'[本地路径]/{name}' if name else '[本地路径已移除]'

    text = DRIVE_FWD.sub(repl, text)
    text = DRIVE_BACK.sub(repl, text)
    return text


def main() -> int:
    root = Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
    changed = 0
    for p in root.rglob('*'):
        if not p.is_file() or p.suffix.lower() not in TEXT_EXT:
            continue
        try:
            s = p.read_text(encoding='utf-8')
        except UnicodeDecodeError:
            continue
        out = sanitize(s)
        if out != s:
            p.write_text(out, encoding='utf-8', newline='')
            changed += 1

    leaks = []
    for p in root.rglob('*'):
        if not p.is_file() or p.suffix.lower() not in TEXT_EXT:
            continue
        try:
            s = p.read_text(encoding='utf-8')
        except UnicodeDecodeError:
            continue
        hits = len(DRIVE.findall(s))
        if hits:
            leaks.append((str(p.relative_to(root)), hits))

    print(f'sanitized files: {changed}; remaining leaks: {sum(n for _, n in leaks)}')
    for rel, n in leaks[:20]:
        print(f'  {n:3d}  {rel}')
    return 1 if leaks else 0


if __name__ == '__main__':
    raise SystemExit(main())
