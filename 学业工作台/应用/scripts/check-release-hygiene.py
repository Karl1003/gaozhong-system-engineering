#!/usr/bin/env python3
"""Hard gate for a static release tree: privacy residue, junk files, broken local refs.

Exits non-zero on any FAIL so build-web.ps1 cannot ship a dirty package.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path
from urllib.parse import unquote

TEXT_EXT = {'.html', '.htm', '.js', '.json', '.css', '.md', '.txt', '.csv', '.xml', '.svg'}
HTML_EXT = {'.html', '.htm'}
JUNK_SUFFIX = ('.bak', '.tmp', '.log', '.swp', '.swo', '.orig', '.rej', '.old', '.save', '~')
JUNK_NAMES = {'Thumbs.db', '.DS_Store', 'desktop.ini', '.env', '.npmrc'}
JUNK_DIRS = {'node_modules', '.git', '__pycache__', '.venv', 'venv', '.idea', '.vscode', '.next', '.turbo'}
DRIVE = re.compile(r'(?<![A-Za-z/])[A-Za-z]:(?:\\{1,4}(?:[^\s"\'\\]|\\(?!["\']))*|/(?:[^\s"\'\\/]+/)+[^\s"\'\\]*)')
HOME = re.compile(r'AppData|[Uu]sers[\\/]|[/\\]home[/\\]|21724|file:///[A-Za-z]:|[A-Za-z]:[\\/]{1,2}[Pp]rogram')
URL = re.compile(r'https?://[^\s"\'<>)\]]+')
REF = re.compile(r'(?<![\w-])(?:href|src|data-src|action)\s*=\s*"(?P<u>[^"#]+)"', re.I)
DYN = re.compile(r'''['"`$(){}+*<>\s\\]''')
SKIP_PREFIX = ('http://', 'https://', 'mailto:', 'tel:', 'data:', 'blob:', '//', 'javascript:')
ZERO_OK = {'.nojekyll', 'favicon.ico'}


def rel(p: Path, root: Path) -> str:
    return str(p.relative_to(root)).replace('\\', '/')


def read(p: Path) -> str | None:
    try:
        return p.read_text(encoding='utf-8')
    except (UnicodeDecodeError, OSError):
        return None


def main() -> int:
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    verbose = '--verbose' in sys.argv
    root = Path(args[0] if args else '.').resolve()
    files = [p for p in root.rglob('*') if p.is_file()]
    fails: list[str] = []
    notes: list[str] = []

    for name in ('index.html', 'VERSION', 'SHA256SUMS.txt'):
        if not (root / name).is_file():
            fails.append(f'站点根缺少 {name}')

    drive_hits: list[tuple[str, int]] = []
    home_hits: list[tuple[str, int]] = []
    ctx: list[str] = []
    for p in files:
        if p.suffix.lower() not in TEXT_EXT:
            continue
        s = read(p)
        if s is None:
            continue
        n = len(DRIVE.findall(s))
        if n:
            drive_hits.append((rel(p, root), n))
        masked = URL.sub(' ', s)
        hits = HOME.findall(masked)
        if hits:
            home_hits.append((rel(p, root), len(hits)))
            for m in list(HOME.finditer(masked))[:3]:
                a = max(0, m.start() - 70)
                ctx.append(f'{rel(p, root)}: [{m.group(0)}] ...{re.sub(chr(10) + "|" + chr(13), " ", s[a:m.end() + 70])}...')

    if verbose:
        for line in ctx[:25]:
            print('CTX ' + line)

    if drive_hits:
        fails.append('本机盘符路径残留：' + '; '.join(f'{a}×{b}' for a, b in drive_hits[:8]))
    if home_hits:
        fails.append('本机家目录/用户名残留：' + '; '.join(f'{a}×{b}' for a, b in home_hits[:8]))

    junk = [p for p in files if p.name.lower().endswith(JUNK_SUFFIX) or p.name in JUNK_NAMES or p.suffix.lower() in {'.bak', '.tmp', '.log'}]
    if junk:
        fails.append('临时/备份文件残留：' + '; '.join(rel(p, root) for p in junk[:8]))

    bad_dirs = sorted({rel(a, root) for d in root.rglob('*') if d.is_dir() and d.name in JUNK_DIRS for a in [d]})
    if bad_dirs:
        fails.append('不应进入发布包目录：' + '; '.join(bad_dirs[:8]))

    empty = [p for p in files if p.stat().st_size == 0 and p.name not in ZERO_OK]
    if empty:
        fails.append('0 字节文件：' + '; '.join(rel(p, root) for p in empty[:8]))

    empty_dirs = [d for d in root.rglob('*') if d.is_dir() and not any(d.iterdir())]
    if empty_dirs:
        notes.append('空目录：' + '; '.join(rel(d, root) for d in empty_dirs[:8]))

    broken: list[str] = []
    for p in files:
        if p.suffix.lower() not in HTML_EXT:
            continue
        s = read(p)
        if s is None:
            continue
        for m in REF.finditer(s):
            raw = m.group('u').strip()
            if not raw or raw.lower().startswith(SKIP_PREFIX):
                continue
            u = unquote(raw.split('#')[0].split('?')[0]).strip()
            if not u or DYN.search(u):
                continue
            target = (root / u.lstrip('/')) if u.startswith('/') else (p.parent / u)
            target = target.resolve()
            if not str(target).startswith(str(root)):
                continue
            if u.endswith('/'):
                target = target / 'index.html'
            if not target.exists():
                broken.append(f'{rel(p, root)} -> {rel(target, root)}')
    broken = sorted(set(broken))
    if broken:
        fails.append(f'本地引用断链 {len(broken)} 条：' + '; '.join(broken[:8]))

    total = len(files)
    size = sum(p.stat().st_size for p in files)
    print(f'release hygiene | root={root.name} files={total} size={size / 1048576:.2f} MB')
    print(f'PASS 盘符残留扫描（{len(files)} 个文本文件）' if not drive_hits else 'FAIL 盘符')
    print('PASS 家目录/用户名扫描' if not home_hits else 'FAIL 家目录')
    print('PASS 临时/备份文件' if not junk else 'FAIL 临时文件')
    print('PASS 目录黑名单' if not bad_dirs else 'FAIL 目录黑名单')
    print('PASS 0 字节文件' if not empty else 'FAIL 0 字节')
    print('PASS 入口文件齐全' if all((root / n).is_file() for n in ('index.html', 'VERSION', 'SHA256SUMS.txt')) else 'FAIL 入口文件')
    print(f'PASS 本地引用无断链（HTML {sum(1 for p in files if p.suffix.lower() in HTML_EXT)} 个）' if not broken else 'FAIL 断链')
    for n in notes:
        print('NOTE ' + n)
    for f in fails:
        print('  ✗ ' + f)
    return 1 if fails else 0


if __name__ == '__main__':
    raise SystemExit(main())
