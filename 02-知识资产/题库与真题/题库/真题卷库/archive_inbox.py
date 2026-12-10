# -*- coding: utf-8 -*-
"""
真卷拖放归档助手（习题负责人专用）
用法：把从夸克/网盘下载好的试卷(PDF/图片/Word/txt)丢进 __inbox__/，
      然后运行：python archive_inbox.py
脚本会：① 按文件名关键词自动归类到 数学/语文/英语/物理/化学/生物/武汉卷/教辅
        ② 移动文件（不删除，可回滚）
        ③ 向 01-已落盘登记.md 追加一条归档批次记录
"""
import shutil
from datetime import datetime
from pathlib import Path

BASE = Path(r"E:/高中系统工程/工作空间/习题负责人/题库/真题卷库")
INBOX = BASE / "__inbox__"
REG = BASE / "01-已落盘登记.md"

SUBJECTS = ["数学", "语文", "英语", "物理", "化学", "生物"]
STAGES = ["高一", "高二", "高三", "高考"]


def classify(name: str) -> str:
    """按文件名判定目标子目录。含'武汉'且无法定科→武汉卷；否则按科；其余→教辅。"""
    for s in SUBJECTS:
        if s in name:
            return s
    if "武汉" in name:
        return "武汉卷"
    return "教辅"


def main():
    files = [p for p in INBOX.iterdir() if p.is_file()]
    if not files:
        print("[inbox] 收件箱为空，无可归档文件。")
        return

    ts = datetime.now().strftime("%Y-%m-%d %H:%M")
    rows = []
    counts = {}
    for p in files:
        sub = classify(p.name)
        dest_dir = BASE / sub
        dest_dir.mkdir(parents=True, exist_ok=True)
        target = dest_dir / p.name
        if target.exists():
            target = dest_dir / f"{p.stem}_{p.stat().st_mtime_ns}{p.suffix}"
        shutil.move(str(p), str(target))
        stage = next((s for s in STAGES if s in p.name), "待定")
        rows.append(f"| {p.name} | {sub} | {stage} | B | 待核对 |")
        counts[sub] = counts.get(sub, 0) + 1
        print(f"[move] {p.name}  →  {sub}/")

    header = (
        f"\n## 归档批次 {ts}\n\n"
        f"共 {len(files)} 份，分布：{', '.join(f'{k}×{v}' for k, v in counts.items())}\n\n"
        "| 文件名 | 归类 | 学段 | 级别 | 状态 |\n"
        "| --- | --- | --- | --- | --- |\n"
    )
    with open(REG, "a", encoding="utf-8") as f:
        f.write(header + "\n".join(rows) + "\n")
    print(f"\n[done] 已归档 {len(files)} 份，记录写入 {REG.name}")


if __name__ == "__main__":
    main()
