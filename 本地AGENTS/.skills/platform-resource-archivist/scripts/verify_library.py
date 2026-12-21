# -*- coding: utf-8 -*-
import argparse
import csv
import hashlib
import json
import os
import re
import sys

TEXT_EXTS = {'.md', '.txt', '.json', '.csv', '.py', '.js', '.ts', '.tsx', '.jsx', '.html', '.css', '.yml', '.yaml', '.xml', '.ini', '.toml', '.sh', '.ps1', '.bat', '.sql'}
EXCLUDE_DIRS = {'.git', '__pycache__', 'node_modules', '__MACOSX', '.idea', '.vscode', '.pytest_cache', '.ruff_cache', '.mypy_cache'}
EXCLUDE_FILES = {'.DS_Store', 'Thumbs.db', 'desktop.ini'}
SELF_MANIFEST_FILES = {'manifest.json', '资源清单.csv'}
ROOT_LABELS = {'根目录', '(根文件)', '（根文件）', '(资源库说明)', '（资源库说明）', '(根目录)', ''}
SECRET_PATTERNS = [
    ('openai-key', re.compile(r'sk-[A-Za-z0-9]{20,}')),
    ('github-token', re.compile(r'gh[pousr]_[A-Za-z0-9]{30,}')),
    ('aws-key', re.compile(r'AKIA[0-9A-Z]{16}')),
    ('slack-token', re.compile(r'xox[baprs]-[A-Za-z0-9-]{10,}')),
    ('private-key', re.compile(r'-----BEGIN [A-Z ]*PRIVATE KEY-----\r?\n[A-Za-z0-9+/=]{40,}')),
    ('generic-secret', re.compile(r'(?i)(api[_-]?key|secret|password|token)\s*[:=]\s*["\']([A-Za-z0-9_\-]{20,})["\']')),
]


def sha256(path):
    h = hashlib.sha256()
    with open(win_path(path), 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def norm_rel(v):
    return v.replace('/', os.sep).replace('\\', os.sep)


def win_path(p):
    ap = os.path.abspath(p).replace('/', os.sep)
    if ap.startswith('\\\\?\\'):
        return ap
    return '\\\\?\\' + ap


def resolve_inventory_path(row, root):
    rel = (row.get('相对路径') or row.get('文件相对路径') or '').strip()
    cat = (row.get('分类目录') or row.get('分卷') or '').strip()
    pkg = (row.get('资源包') or '').strip()
    if not rel:
        return None
    if '文件相对路径' in row:
        if cat in ROOT_LABELS:
            return os.path.join(root, norm_rel(rel))
        if rel.startswith(cat + '/') or rel.startswith(cat + '\\'):
            return os.path.join(root, norm_rel(rel))
        return os.path.join(root, norm_rel(cat), norm_rel(pkg), norm_rel(rel))
    if cat in ROOT_LABELS and pkg in ROOT_LABELS:
        return os.path.join(root, norm_rel(rel))
    return os.path.join(root, norm_rel(rel))


def is_excluded_path(path):
    parts = set(os.path.normpath(path).split(os.sep))
    return bool(parts & EXCLUDE_DIRS) or os.path.basename(path) in EXCLUDE_FILES


def main():
    ap = argparse.ArgumentParser(description='Verify a resource library against its manifest.')
    ap.add_argument('root', help='library root directory')
    ap.add_argument('--skip-secrets', action='store_true')
    args = ap.parse_args()
    root = os.path.abspath(args.root)
    issues = []

    manifest_path = os.path.join(root, 'manifest.json')
    manifest = None
    if os.path.isfile(manifest_path):
        try:
            with open(manifest_path, encoding='utf-8') as f:
                manifest = json.load(f)
        except Exception as e:
            issues.append('manifest.json invalid: ' + str(e))
    else:
        issues.append('manifest.json missing')

    csv_path = os.path.join(root, '资源清单.csv')
    checked = 0
    if not os.path.isfile(csv_path):
        issues.append('资源清单.csv missing')
    else:
        with open(csv_path, encoding='utf-8-sig', newline='') as f:
            rows = list(csv.DictReader(f))
        bad_hash = 0
        stale = 0
        for r in rows:
            rel = (r.get('相对路径') or r.get('文件相对路径') or '').strip()
            p = resolve_inventory_path(r, root)
            checked += 1
            if os.path.basename(p) in SELF_MANIFEST_FILES:
                continue
            if not os.path.isfile(win_path(p)):
                if is_excluded_path(p):
                    stale += 1
                else:
                    issues.append('missing file: ' + rel)
                continue
            if str(os.path.getsize(win_path(p))) != str(r.get('字节数', '')).strip():
                bad_hash += 1
                issues.append('size mismatch: ' + rel)
            digest = sha256(p)
            if r.get('SHA256') and digest != r.get('SHA256').strip():
                bad_hash += 1
                issues.append('sha mismatch: ' + rel)
        if manifest is not None:
            c = manifest.get('counts') or manifest.get('stats') or {}
            declared = c.get('listingRows') or c.get('total_files') or c.get('files')
            if declared is not None and int(declared) != len(rows):
                issues.append('manifest files=%s csv rows=%s' % (declared, len(rows)))
        print('hash-check checked=%d bad=%d stale-cache=%d' % (checked, bad_hash, stale))

    if manifest is not None:
        for kf in manifest.get('key_files', []) or []:
            if not os.path.isfile(win_path(os.path.join(root, norm_rel(kf)))):
                issues.append('key_file missing: ' + str(kf))
        for d in manifest.get('directories', []) or []:
            name = d.get('name')
            if name and name != '根目录' and not os.path.isdir(win_path(os.path.join(root, name))):
                issues.append('directory missing: ' + str(name))

    path_checked = 0
    for cur, ds, fs in os.walk(root):
        ds[:] = [d for d in ds if d not in EXCLUDE_DIRS]
        for fn in fs:
            if not fn.lower().endswith('.csv'):
                continue
            cp = os.path.join(cur, fn)
            if os.path.getsize(cp) > 20 * 1024 * 1024:
                continue
            try:
                with open(cp, encoding='utf-8-sig', newline='') as f:
                    reader = csv.DictReader(f)
                    fields = reader.fieldnames or []
                    path_cols = [x for x in fields if x and (x.startswith('库内路径') or x == '本地文件')]
                    if not path_cols:
                        continue
                    for r in reader:
                        for col in path_cols:
                            v = (r.get(col) or '').strip()
                            if not v or v in {'—', '-', '无'} or '*' in v or v.startswith('http'):
                                continue
                            if is_excluded_path(os.path.join(root, norm_rel(v))):
                                continue
                            cand = [
                                os.path.join(cur, norm_rel(v)),
                                os.path.join(cur, 'zh-cn', norm_rel(v)),
                                os.path.join(root, norm_rel(v)),
                            ]
                            path_checked += 1
                            if not any(os.path.exists(win_path(c)) for c in cand):
                                issues.append('index path missing (%s): %s' % (fn, v))
            except Exception as e:
                issues.append('csv read error %s: %s' % (fn, e))
    print('path-check checked=%d' % path_checked)

    secret_hits = []
    if not args.skip_secrets:
        for cur, ds, fs in os.walk(root):
            ds[:] = [d for d in ds if d not in EXCLUDE_DIRS]
            for fn in fs:
                p = os.path.join(cur, fn)
                if os.path.splitext(fn)[1].lower() not in TEXT_EXTS:
                    continue
                try:
                    if os.path.getsize(win_path(p)) > 5 * 1024 * 1024:
                        continue
                    txt = open(win_path(p), encoding='utf-8', errors='ignore').read()
                except OSError:
                    continue
                for name, pat in SECRET_PATTERNS:
                    matched = False
                    for m in pat.finditer(txt):
                        if name == 'aws-key' and 'EXAMPLE' in m.group(0):
                            continue
                        if name == 'generic-secret':
                            val = (m.group(2) if m.lastindex and m.lastindex >= 2 else '') or ''
                            low = val.lower()
                            if any(x in low for x in ('xxx', 'placeholder', 'example', 'your_', 'dummy', 'test', '__', 'changeme')):
                                continue
                            if val.isalpha() or val.isdigit():
                                continue
                            if low.startswith('sdk-'):
                                continue
                            if re.fullmatch(r'[A-Z][A-Z0-9_]{15,}', val):
                                continue
                            if re.fullmatch(r'[a-z][a-z0-9_\-]{15,}', val) and not re.fullmatch(r'[0-9a-f]{24,}', val):
                                continue
                        matched = True
                        break
                    if matched:
                        secret_hits.append((name, os.path.relpath(p, root)))
                        break
        if secret_hits:
            issues.append('secret scan hits: %d' % len(secret_hits))
            for name, rel in secret_hits[:20]:
                print('SECRET-HIT', name, rel)
        print('secret-scan hits=%d' % len(secret_hits))

    if issues:
        print('VERIFY-FAIL', len(issues))
        for x in issues[:50]:
            print(' -', x)
        sys.exit(1)
    print('VERIFY-OK')


if __name__ == '__main__':
    main()