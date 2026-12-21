#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""selfcheck.py — 系统工程目录包 交付前自检（五道机检，退出码 0 为通过）
用法（在包根目录执行）：
    python scripts/selfcheck.py .

五道：
    1. YAML 头可解析，name / description / trigger 齐全
    2. 包内无本机绝对路径
    3. 无历史与生成目录（backups/、prints/）与备份后缀（.bak / .orig / ~）
    4. 编号无悬空（调 scripts/lint_refs.py，退出码 0 为通过）
    5. 文献索引条目表四栏齐，且无「约在第」型估算页码
"""

import os
import re
import subprocess
import sys

ABS_PATH = re.compile(r"(?<![A-Za-z0-9_\\])[A-Za-z]:[\\/](?=[A-Za-z0-9\u4e00-\u9fff~.])")
SCAN_EXT = {".md", ".py", ".html", ".txt", ".json", ".yml", ".yaml", ".css", ".js"}
SKIP_DIRS = {".git", "__pycache__", "node_modules"}
HISTORY_DIRS = ("backups", "prints")
JUNK_SUFFIX = (".bak", ".orig", ".rej", "~")
REQUIRED = ("name", "description", "trigger")


def read(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        return fh.read()


def iter_files(root):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS)
        for name in sorted(filenames):
            yield os.path.join(dirpath, name)


def front_matter(text):
    """最小 YAML 子集解析：分隔线、key: value、key: | 块标量、key: 后接 '- item' 列表。"""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        raise ValueError("首行不是 YAML 分隔线")
    end = next((i for i, l in enumerate(lines[1:], 1) if l.strip() == "---"), None)
    if end is None:
        raise ValueError("找不到结束分隔线")

    data = {}
    key = None
    for raw in lines[1:end]:
        if not raw.strip():
            continue
        line = raw.rstrip()
        if line.lstrip().startswith("- "):
            if key is None:
                raise ValueError("列表项无所属键：%r" % line)
            if data.get(key) in (None, ""):
                data[key] = []
            if not isinstance(data[key], list):
                raise ValueError("键 %s 标量与列表混用" % key)
            data[key].append(line.lstrip()[2:].strip())
            continue
        if line[0] in " \t":
            if key is None:
                raise ValueError("缩进续行无所属键：%r" % line)
            if isinstance(data.get(key), list):
                raise ValueError("键 %s 标量与列表混用" % key)
            data[key] = (data.get(key) or "") + " " + line.strip()
            continue
        if ":" not in line:
            raise ValueError("无法解析的行：%r" % line)
        key, _, val = line.partition(":")
        key = key.strip()
        val = val.strip()
        if key.startswith("\\") or val.startswith("\\"):
            raise ValueError("键或值以反斜杠开头（转义污染）：%r" % line)
        data[key] = "" if val in ("|", ">", "") else val.strip("\"'")
    return data


def check_yaml(root):
    path = os.path.join(root, "SKILL.md")
    if not os.path.exists(path):
        return False, "SKILL.md 缺失"
    try:
        fm = front_matter(read(path))
    except ValueError as exc:
        return False, str(exc)
    missing = [k for k in REQUIRED if not fm.get(k)]
    if missing:
        return False, "缺必填字段：" + ", ".join(missing)
    if not isinstance(fm["trigger"], list):
        return False, "trigger 不是列表"
    return True, "name=%s version=%s trigger=%d 条" % (
        fm["name"], fm.get("version", "?"), len(fm["trigger"]))


def check_abs_path(root):
    hits = []
    for path in iter_files(root):
        if os.path.splitext(path)[1].lower() not in SCAN_EXT:
            continue
        for no, line in enumerate(read(path).splitlines(), 1):
            if ABS_PATH.search(line):
                hits.append("%s:%d" % (os.path.relpath(path, root).replace("\\", "/"), no))
    if hits:
        return False, "%d 处本机绝对路径：%s" % (len(hits), ", ".join(hits[:8]))
    return True, "0 命中"


def check_history(root):
    bad = [d for d in HISTORY_DIRS if os.path.isdir(os.path.join(root, d))]
    for path in iter_files(root):
        if path.lower().endswith(JUNK_SUFFIX):
            bad.append(os.path.relpath(path, root).replace("\\", "/"))
    if bad:
        return False, "包内存在历史/生成件：%s" % ", ".join(bad[:8])
    return True, "0 命中"


def check_refs(root):
    script = os.path.join(root, "scripts", "lint_refs.py")
    if not os.path.exists(script):
        return False, "scripts/lint_refs.py 缺失"
    proc = subprocess.run([sys.executable, script, root],
                          capture_output=True, text=True,
                          encoding="utf-8", errors="replace")
    lines = [l.strip() for l in (proc.stdout or "").splitlines() if l.strip()]
    tail = lines[-1] if lines else ("退出码 %d" % proc.returncode)
    return proc.returncode == 0, tail


def check_cite(root):
    path = os.path.join(root, "references", "08-文献索引.md")
    if not os.path.exists(path):
        return False, "references/08-文献索引.md 缺失"
    lines = read(path).splitlines()
    start = next((i for i, l in enumerate(lines) if "全部条目状态一览" in l), None)
    if start is None:
        return False, "找不到「全部条目状态一览」"
    rows, bad = 0, []
    for no in range(start + 1, len(lines)):
        line = lines[no].strip()
        if line.startswith("## "):
            break
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip("|").split("|")]
        if len(cells) < 4 or set("".join(cells)) <= set("-: "):
            continue
        if cells[0] == "册":
            continue
        rows += 1
        if any(not c for c in cells[:4]):
            bad.append(no + 1)
        elif "约在" in line:
            bad.append(no + 1)
    if not rows:
        return False, "条目表未解析到数据行"
    if bad:
        return False, "%d 行四栏不全或写了估算页码：行 %s" % (len(set(bad)), sorted(set(bad)))
    return True, "%d 条四栏齐" % rows


CHECKS = (
    ("YAML 头", check_yaml),
    ("绝对路径", check_abs_path),
    ("历史目录", check_history),
    ("编号悬空", check_refs),
    ("文献四栏", check_cite),
)


def main(argv):
    root = argv[1] if len(argv) > 1 else "."
    root = os.path.abspath(root)
    if not os.path.isdir(root):
        print("不是目录：%s" % root)
        return 2
    total = sum(1 for _ in iter_files(root))
    print("包根目录：%s" % root)
    print("包内文件：%d 件" % total)
    print("-" * 60)
    failed = 0
    for name, fn in CHECKS:
        try:
            ok, detail = fn(root)
        except Exception as exc:                      # 机检自身出错也要算 FAIL
            ok, detail = False, "机检异常：%s: %s" % (type(exc).__name__, exc)
        print("[%s] %-8s %s" % ("PASS" if ok else "FAIL", name, detail))
        failed += 0 if ok else 1
    print("-" * 60)
    print("结论：%s（%d 道通过，%d 道失败）"
          % ("PASS" if failed == 0 else "FAIL", len(CHECKS) - failed, failed))
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except AttributeError:
        pass
    sys.exit(main(sys.argv))