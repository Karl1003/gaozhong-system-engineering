# -*- coding: utf-8 -*-
"""周巡检基线扫描：统计 E:\\高中系统工程 各存储区数据构成、六科分布、近 7 天新增。
只读扫描，结果写入 数据收集/周巡检_2026/scan/inventory.json 与控制台摘要。
"""
import json
import os
import re
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

ROOT = Path(r"E:/高中系统工程")
OUT = Path(r"E:/高中系统工程/数据收集/周巡检_2026/scan")
OUT.mkdir(parents=True, exist_ok=True)

SUBJ = {
    "语文": ["语文", "汉语", "古代诗歌", "文言", "诗歌", "散文", "信息类文本", "作文"],
    "数学": ["数学", "微积分", "函数", "导数", "概率", "向量", "向量空间", "集合", "数列", "不等式", "几何", "群论", "泰勒"],
    "英语": ["英语", "词汇", "语法", "读后续写", "音系", "义项", "语篇"],
    "物理": ["物理", "力学", "热学", "光学", "电磁", "相对论", "动量", "牛顿", "振动", "波动"],
    "化学": ["化学", "氧化还原", "酸碱", "电离", "热力学", "熵", "吉布斯", "化学键", "元素周期", "反应机理", "结构化学"],
    "生物": ["生物", "遗传", "分离定律", "哈代", "群体遗传", "细胞", "代谢", "生态", "免疫", "基因", "蛋白"],
}
TYPE_DIRS = {"资料卡": "资料卡", "自足包": "导出包", "证据": "证据"}


def classify(name: str):
    hits = [s for s, kws in SUBJ.items() if any(k in name for k in kws)]
    return hits


def stat_dir(path: Path, depth=0, max_depth=2):
    files = 0
    size = 0
    md = 0
    jpg = 0
    recent = 0
    now = datetime.now().timestamp()
    for dirpath, dirnames, filenames in os.walk(path):
        d = len(Path(dirpath).relative_to(path).parts)
        if d >= max_depth:
            dirnames[:] = []
        for f in filenames:
            fp = Path(dirpath) / f
            try:
                st = fp.stat()
            except OSError:
                continue
            files += 1
            size += st.st_size
            low = f.lower()
            if low.endswith(".md"):
                md += 1
            if low.endswith((".jpg", ".jpeg", ".png")):
                jpg += 1
            if now - st.st_mtime < 7 * 86400:
                recent += 1
    return {"文件数": files, "字节": size, "md": md, "图片": jpg, "近7天修改": recent}


targets = ["数据收集", "信息库存", "产出物", "外包交付", "工作空间", "规划", "整理马维斯数据-每日检索目录.py"]
result = {"扫描时间": datetime.now().strftime("%Y-%m-%d %H:%M"), "根目录": str(ROOT), "存储区": {}, "数据收集二级": {},
          "六科分布": defaultdict(lambda: {"文件数": 0, "目录": Counter()}), "类型统计": {}}

for t in targets:
    p = ROOT / t
    if not p.exists():
        continue
    if p.is_file():
        result["存储区"][t] = {"文件数": 1, "字节": p.stat().st_size, "md": 0, "图片": 0, "近7天修改": 0}
        continue
    result["存储区"][t] = stat_dir(p, max_depth=10)

dc = ROOT / "数据收集"
for d in sorted([x for x in dc.iterdir() if x.is_dir()]):
    result["数据收集二级"][d.name] = stat_dir(d, max_depth=6)

# 六科分布：数据收集 + 信息库存 + 产出物 + 外包交付 的文件名命中
ext_counter = Counter()
for base in [dc, ROOT / "信息库存", ROOT / "产出物", ROOT / "外包交付"]:
    if not base.exists():
        continue
    for dirpath, dirnames, filenames in os.walk(base):
        for f in filenames:
            low = f.lower()
            ext_counter[low.rsplit(".", 1)[-1] if "." in low else "(无)"] += 1
            hits = classify(f)
            for h in hits:
                result["六科分布"][h]["文件数"] += 1
                rel = str(Path(dirpath).relative_to(base)).split(os.sep)[0]
                result["六科分布"][h]["目录"][rel] += 1

result["六科分布"] = {k: {"文件数": v["文件数"], "目录": dict(v["目录"].most_common(12))}
                     for k, v in result["六科分布"].items()}
result["类型统计"] = dict(ext_counter.most_common(15))

(OUT / "inventory.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

print("== 存储区（文件数 / 字节 / 图片 / 近7天）==")
for k, v in result["存储区"].items():
    print(f"{k:12s} {v['文件数']:6d}  {v['字节']/1e6:8.1f}MB  img {v['图片']:5d}  近7天 {v['近7天修改']:5d}")
print("\n== 数据收集二级（文件数 / 图片 / 近7天）==")
for k, v in sorted(result["数据收集二级"].items(), key=lambda kv: -kv[1]["文件数"]):
    print(f"{k:24s} {v['文件数']:6d}  img {v['图片']:5d}  近7天 {v['近7天修改']:4d}")
print("\n== 六科分布（文件名命中）==")
for k, v in sorted(result["六科分布"].items(), key=lambda kv: -kv[1]["文件数"]):
    print(f"{k}: {v['文件数']}  {v['目录']}")
print("\n== 类型 ==")
print(result["类型统计"])