#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
回填答案 —— 只动 answer / solution，其余字段一字不改

用法：
  python 回填答案.py --template           # 输出 patch 模板（不写文件）
  python 回填答案.py --dry-run patch.json # 预演，不写盘
  python 回填答案.py patch.json           # 实跑（暂存区 + 正式库同步，改前各存 .bak）

patch.json 格式（数组，每项一条）：
  [
    {"file": "2026高考湖北新高考I卷-物理.json", "qid": "7",
     "answer": "B", "solution": "由动量定理..."}
  ]
  - file 只能是文件名（basename），禁止路径穿越
  - answer / solution 按需提供；未提供者不改
  - 其他键一律忽略并告警

安全边界：
  1. 只覆盖 answer / solution 两个键，题目数、字段数、其余字段值不变
  2. qid 必须精确匹配且唯一，否则拒绝该条
  3. 暂存区 __外包录入__/ 与正式库 ../json/ 同步更新
  4. 两处改前各备份到 _校验/backup/<文件名>.<时间戳>.bak
"""
import os
import sys
import json
import shutil
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
DROP = os.path.normpath(os.path.join(HERE, ".."))                    # __外包录入__/
FORMAL = os.path.normpath(os.path.join(DROP, "..", "json"))          # 题目库/json/
BACKUP = os.path.join(HERE, "backup")
TEMPLATE = [
    {"file": "2026高考湖北新高考I卷-物理.json", "qid": "7",
     "answer": "B", "solution": "（在这里写解析/给分点）"}
]


def fail(msg):
    print("[ERROR] " + msg, file=sys.stderr)


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def questions_of(data):
    return data["questions"] if isinstance(data, dict) and "questions" in data else data


def targets_for(filename):
    """返回 (标签, 绝对路径) 列表；只允许 basename。"""
    if os.path.basename(filename) != filename or filename in (".", ".."):
        raise ValueError("file 只能是文件名，禁止路径: %s" % filename)
    out = []
    for label, root in (("暂存区", DROP), ("正式库", FORMAL)):
        p = os.path.join(root, filename)
        if os.path.isfile(p):
            out.append((label, p))
    if not out:
        raise ValueError("找不到目标文件（暂存区/正式库都没有）: %s" % filename)
    return out


def patch_target(path, qid, newvals, dry):
    data = load_json(path)
    qs = questions_of(data)
    if not isinstance(qs, list):
        raise ValueError("questions 非数组: %s" % path)
    matched = [q for q in qs if str(q.get("qid", "")) == str(qid)]
    if len(matched) != 1:
        raise ValueError("qid=%s 匹配 %d 条（应为 1）: %s" % (qid, len(matched), path))
    q = matched[0]
    before = dict(q)
    for k, v in newvals.items():
        q[k] = v
    # 字段不变性断言：除 answer/solution 外，所有原有键值必须与改前一致
    for k, v in before.items():
        if k not in ("answer", "solution") and q.get(k) != v:
            raise ValueError("字段 %s 被意外改动，回滚该条" % k)
    if len(q) != len(before):
        # 仅当 patch 提供了原文件没有的键才可能；answer/solution 属既有键，正常不会新增
        raise ValueError("字段数变化 %d→%d，拒绝写入" % (len(before), len(q)))

    if dry:
        return None
    os.makedirs(BACKUP, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    bak = os.path.join(BACKUP, "%s.%s.bak" % (os.path.basename(path), stamp))
    shutil.copy2(path, bak)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    return bak


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    dry = "--dry-run" in sys.argv
    if "--template" in sys.argv:
        print(json.dumps(TEMPLATE, ensure_ascii=False, indent=2))
        return 0
    if not args:
        fail("用法: python 回填答案.py [--dry-run] patch.json")
        return 2
    patch = load_json(args[0])
    if not isinstance(patch, list):
        fail("patch.json 顶层必须是数组")
        return 1

    ok = bad = 0
    for i, item in enumerate(patch, 1):
        if not isinstance(item, dict) or "file" not in item or "qid" not in item:
            fail("第%d条缺 file/qid，跳过" % i); bad += 1; continue
        newvals = {k: item[k] for k in ("answer", "solution") if k in item}
        if not newvals:
            fail("第%d条未提供 answer/solution，跳过" % i); bad += 1; continue
        extra = set(item) - {"file", "qid", "answer", "solution"}
        if extra:
            print("[WARN] 第%d条忽略额外键: %s" % (i, ",".join(sorted(extra))))
        try:
            tgs = targets_for(item["file"])
        except ValueError as e:
            fail("第%d条: %s" % (i, e)); bad += 1; continue
        done = []
        for label, path in tgs:
            try:
                bak = patch_target(path, item["qid"], newvals, dry)
                done.append("%s%s" % (label, ("(备份 " + os.path.basename(bak) + ")") if bak else ""))
            except Exception as e:
                fail("第%d条 %s: %s" % (i, label, e)); bad += 1
                done = []
                break
        if done:
            ok += 1
            print("[ OK ] %s Q%s ← %s ｜ %s" % (
                item["file"], item["qid"], ",".join(newvals.keys()), " / ".join(done)))

    print("\n=== 回填汇总 ===")
    print("成功 %d 条 ｜ 失败 %d 条 ｜ 模式 %s" % (ok, bad, "预演(dry-run)" if dry else "实写"))
    if not dry:
        print("备份目录: %s" % BACKUP)
        print("下一步: python check.py 确认该卷由 [WARN] 转 [ OK ]")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
