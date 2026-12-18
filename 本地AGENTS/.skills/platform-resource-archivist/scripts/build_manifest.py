# -*- coding: utf-8 -*-
import argparse
import csv
import hashlib
import json
import os
import time

DEFAULT_EXCLUDE_DIRS = {'.git', '__pycache__', 'node_modules', '__MACOSX', '.idea', '.vscode'}
DEFAULT_EXCLUDE_FILES = {'.DS_Store', 'Thumbs.db', 'desktop.ini'}
SKIP_TOP = {'资源清单.csv', 'manifest.json'}


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def main():
    ap = argparse.ArgumentParser(description='Rebuild file manifest and basic library index.')
    ap.add_argument('root', help='library root directory')
    ap.add_argument('--name', default='', help='library display name')
    ap.add_argument('--slug', default='', help='library slug')
    ap.add_argument('--exclude-dir', default='', help='extra excluded directory names, comma separated')
    args = ap.parse_args()

    root = os.path.abspath(args.root)
    if not os.path.isdir(root):
        raise SystemExit('not a directory: ' + root)
    exclude_dirs = set(DEFAULT_EXCLUDE_DIRS)
    exclude_dirs.update(x.strip() for x in args.exclude_dir.split(',') if x.strip())
    rows = []
    dirs = {}
    total_bytes = 0
    for cur, ds, fs in os.walk(root):
        ds[:] = sorted(d for d in ds if d not in exclude_dirs)
        fs.sort()
        for fn in fs:
            if fn in DEFAULT_EXCLUDE_FILES:
                continue
            sp = os.path.join(cur, fn)
            rel = os.path.relpath(sp, root).replace('\\', '/')
            if rel in SKIP_TOP:
                continue
            try:
                size = os.path.getsize(sp)
                digest = sha256(sp)
            except OSError:
                continue
            top = rel.split('/')[0] if '/' in rel else '根目录'
            rec = dirs.setdefault(top, {'files': 0, 'bytes': 0})
            rec['files'] += 1
            rec['bytes'] += size
            total_bytes += size
            ext = os.path.splitext(fn)[1].lower().lstrip('.')
            rows.append([top, rel, ext, size, digest])

    csv_path = os.path.join(root, '资源清单.csv')
    with open(csv_path, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f)
        w.writerow(['分类', '相对路径', '扩展名', '字节数', 'SHA256'])
        w.writerows(rows)

    manifest_path = os.path.join(root, 'manifest.json')
    manifest = {}
    if os.path.isfile(manifest_path):
        try:
            with open(manifest_path, encoding='utf-8') as f:
                loaded = json.load(f)
            if isinstance(loaded, dict):
                manifest = loaded
        except Exception:
            manifest = {}
    manifest.setdefault('name', args.name or os.path.basename(root))
    manifest.setdefault('slug', args.slug or os.path.splitext(os.path.basename(root))[0])
    manifest['generated_at'] = time.strftime('%Y-%m-%d %H:%M:%S')
    manifest['counts'] = {
        'total_files': len(rows),
        'total_bytes': total_bytes,
    }
    if 'stats' in manifest and isinstance(manifest['stats'], dict):
        manifest['stats']['files'] = len(rows)
        manifest['stats']['bytes'] = total_bytes
        manifest['stats']['megabytes'] = round(total_bytes / 1048576.0, 2)
    manifest['directories'] = [
        {'name': k, 'files': v['files'], 'bytes': v['bytes']} for k, v in sorted(dirs.items())
    ]
    key_candidates = ['README.md', '平台数据概览.md', '公开资料与延伸阅读.md', 'llms.txt', 'AGENTS.md', '资源库导航.html']
    if 'key_files' not in manifest:
        manifest['key_files'] = [x for x in key_candidates if os.path.isfile(os.path.join(root, x))]
    with open(manifest_path, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print('MANIFEST-OK', len(rows), round(total_bytes / 1048576.0, 2))
    for d in manifest['directories']:
        print(d['name'], d['files'], round(d['bytes'] / 1048576.0, 2))


if __name__ == '__main__':
    main()