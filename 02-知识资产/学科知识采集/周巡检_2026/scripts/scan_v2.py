# -*- coding: utf-8 -*-
"""巡检算法 v2：对齐项目既有规范（VIS 契约 / 编号体系 / 角色分层 / 独立复验）。
v1 问题：①只看文件名→六科误命中；②所有文件平等计数→截图淹没信号；③候选靠人工列举→不可复现；
       ④只数数量→无文件级增量；⑤不认项目契约→无法回答「缺什么」。
v2 五项改动：角色分层 → 置信度分类 → 可可视化打分 → 资产契约体检 → 文件级 diff。
只读外部目录；输出写 数据收集/周巡检_2026/scan/v2/。
"""
import hashlib
import json
import os
import re
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

ROOT = Path(r"E:/高中系统工程")
OUT = Path(r"E:/高中系统工程/数据收集/周巡检_2026/scan/v2")
OUT.mkdir(parents=True, exist_ok=True)

SCAN_ROOTS = [
    (ROOT / "数据收集", "数据收集"),
    (ROOT / "信息库存", "信息库存"),
    (ROOT / "产出物", "产出物"),
    (ROOT / "外包交付", "外包交付"),
    (ROOT / "规划", "规划"),
]

# ---------- 1. 角色分层（对齐 规划/01-架构与规格/资料填充与骨架-...-v1.0.md）----------
ROLE_RULES = [
    ("P", re.compile(r"^(数据收集/(可视化试验_\d+|周巡检_\d+)|产出物/台/)")),      # 生产/成品位
    ("C", re.compile(r"^(数据收集/(学科知识采集/(导出包|资料卡)/|资料卡/)|信息库存/(接收信息|产出信息)/)")),  # 候选位：可加工的知识内容
    ("E", re.compile(r"^(数据收集/(原始资料|temp|证据附录|台账|学科知识采集/(证据|台账|temp))/|数据收集/学科知识采集/[^/]+\.md$)")),  # 过程证据/台账/根级散件
    ("S", re.compile(r"^(规划/|外包交付/)")),                                        # 规范/任务包
]


def role_of(rel: str) -> str:
    for tag, pat in ROLE_RULES:
        if pat.search(rel):
            return tag
    return "E"


# ---------- 2. 六科分类（路径先验 + 编号前缀 + 内容抽样，带置信度）----------
SUBJ = {
    "语文": ["语文", "文言", "诗歌", "意象", "散文", "信息类文本", "作文", "修辞"],
    "数学": ["数学", "微积分", "导数", "函数", "概率", "向量", "数列", "不等式", "几何", "群论", "泰勒", "集合"],
    "英语": ["英语", "词汇", "语法", "读后续写", "音系", "义项", "语篇", "词源"],
    "物理": ["物理", "力学", "热学", "光学", "电磁", "相对论", "动量", "牛顿", "振动", "波动", "楞次"],
    "化学": ["化学", "氧化还原", "酸碱", "电离", "熵", "吉布斯", "化学键", "元素周期", "反应机理", "滴定", "平衡"],
    "生物": ["生物", "遗传", "分离定律", "哈代", "群体", "细胞", "代谢", "生态", "免疫", "基因", "光合"],
}
PREFIX = {"SX": "数学", "WL": "物理", "HX": "化学", "SW": "生物", "YW": "语文", "YY": "英语"}
SUBJ_DIR = {"数学": "数学", "物理": "物理", "化学": "化学", "生物": "生物", "语文": "语文", "英语": "英语"}


def classify(rel: str, head: str = ""):
    """返回 (学科, 置信度 high/mid/low, 证据列表)"""
    scores = defaultdict(int)
    ev = defaultdict(list)
    parts = rel.replace("\\", "/").split("/")
    # L1 路径先验（权重 3）
    for p in parts[:-1]:
        for s, kw in SUBJ_DIR.items():
            if kw in p:
                scores[s] += 3
                ev[s].append(f"路径:{p}")
                break
    # L2 文件名与编号前缀（权重 3 / 2）
    name = parts[-1]
    strong = next((s for s in SUBJ if s in name), None)   # 文件名里直接出现学科名 → 强提示
    if strong:
        scores[strong] += 5
        ev[strong].append("文件名含学科名")
    for s, kws in SUBJ.items():
        if any(k in name for k in kws):
            scores[s] += 2 if s == strong else 1   # 非强提示学科只给 1 分，压住「动力学→力学」这类子串误命中
            ev[s].append("文件名")
    m = re.match(r"^(?:二机_)?(SX|WL|HX|SW|YW|YY)[-_]", name)
    if m and m.group(1) in PREFIX:
        s = PREFIX[m.group(1)]
        scores[s] += 3
        ev[s].append(f"编号:{m.group(1)}")
    # L3 内容抽样（权重 1，仅计一次）
    if head:
        for s, kws in SUBJ.items():
            hit = sum(1 for k in kws if k in head)
            if hit >= 2:
                scores[s] += 1
                ev[s].append(f"正文关键词×{hit}")
    if not scores:
        return None, "low", []
    s, top = max(scores.items(), key=lambda kv: kv[1])
    conf = "high" if top >= 5 else ("mid" if top >= 3 else "low")
    return s, conf, ev[s][:3]


# ---------- 3. 可可视化打分（0–100，输出静态/交互建议）----------
ARROW = re.compile(r"[↓→⇒]")
NUMSTEP = re.compile(r"^\s*(?:\d+[.、]|[①②③④⑤⑥⑦⑧⑨⑩]|[-*]\s*\*\*\d)", re.M)
STRUCT = re.compile(r"(失效边界|判错|适用条件|适用边界|假设|边界|不可削|前提)")
FORMULA = re.compile(r"(=|[∫∑Δ∂])")
ANCHOR = re.compile(r"\b(?:SX|WL|HX|SW|YW|YY)-(?:GN|C|K|B)\d+")
COMPUTE = re.compile(r"(滑块|参数|调节|输入|拖动|求解|代入|迭代|曲线|数值|计算)")


def cand_score(text: str):
    """归一化打分（每项按饱和阈值折算到 0–1 再加权），输出形态建议。"""
    arrow = len(ARROW.findall(text))
    steps = len(NUMSTEP.findall(text))
    tables = max((text.count(chr(10) + "|") - text.count("|---") * 2) // 2, 0)
    struct = len(STRUCT.findall(text))
    formula = len(FORMULA.findall(text))
    anchor = len(set(ANCHOR.findall(text)))
    compute = len(COMPUTE.findall(text))
    f = {"推导箭头": arrow, "编号步骤": steps, "表格行": tables,
         "结构段命中": struct, "公式符号": formula, "编号锚点": anchor, "可计算线索": compute}

    def cap(v, full):
        return min(v / full, 1.0)

    score = (20 * cap(arrow, 5) + 15 * cap(steps, 8) + 15 * cap(tables, 12) +
             15 * cap(struct, 4) + 15 * cap(formula, 15) + 10 * cap(anchor, 3) +
             25 * cap(compute, 6))
    score = int(round(score))
    form = "交互" if (compute >= 3 and score >= 55) else ("静态图" if score >= 38 else "仅登记")
    return score, form, f


# ---------- 4. 扫描：指纹 + 分类 + 候选 ----------
def read_head(p: Path, n=60):
    try:
        with open(p, encoding="utf-8", errors="ignore") as fh:
            return "".join(fh.readline() for _ in range(n))
    except OSError:
        return ""


snapshot = {}
role_stat = defaultdict(lambda: {"文件数": 0, "字节": 0})
subj_stat = defaultdict(lambda: {"high": 0, "mid": 0, "low": 0, "未命中": 0})
candidates = []
ext_stat = Counter()

for base, label in SCAN_ROOTS:
    if not base.exists():
        continue
    for dirpath, dirnames, filenames in os.walk(base):
        dirnames[:] = [d for d in dirnames if d not in {".git", "node_modules", "__pycache__"}]
        for fn in filenames:
            fp = Path(dirpath) / fn
            try:
                st = fp.stat()
            except OSError:
                continue
            rel = str(fp.relative_to(ROOT)).replace("\\", "/")
            ext = fn.rsplit(".", 1)[-1].lower() if "." in fn else "(无)"
            ext_stat[ext] += 1
            role = role_of(rel)
            role_stat[role]["文件数"] += 1
            role_stat[role]["字节"] += st.st_size
            snapshot[rel] = f"{st.st_size}:{int(st.st_mtime)}"

            if ext not in {"md", "csv", "json"}:
                continue
            head = read_head(fp) if ext == "md" else ""
            subj, conf, ev = classify(rel, head)
            if subj:
                subj_stat[subj][conf] += 1
            else:
                subj_stat["未命中"]["未命中"] += 1
            NAME_EXCL = re.compile(r"(台账|证据|任务卡|说明|README|索引|清单|待决|留痕|报告|日志|备份|\.bak|指令|规程|模板|判读表|复习提纲)")
            if (ext == "md" and role in {"C", "P"} and conf in {"high", "mid"}
                    and len(head) > 400 and not NAME_EXCL.search(fn)):
                text = read_head(fp, 200)
                score, form, feats = cand_score(text)
                if score >= 38 and subj:
                    candidates.append({"路径": rel, "学科": subj, "置信度": conf,
                                       "分数": score, "形态": form, "特征": feats, "证据": ev})

candidates.sort(key=lambda c: (-c["分数"], c["学科"]))
def family(c):
    n = c["路径"].split("/")[-1]
    n = re.sub(r"(_自足包|_证据|_交接包|_selfpkg|-v\d.*|_\d{8}.*)?\.md$", "", n)
    return re.sub(r"^(二机|KJ|DY|BZ)[_-]\d*[_-]?", "", n)[:18]
per_subj = defaultdict(list)
for c in candidates:
    fams = {family(x) for x in per_subj[c["学科"]]}
    if len(per_subj[c["学科"]]) < 3 and family(c) not in fams:
        per_subj[c["学科"]].append(c)

# ---------- 5. 资产契约体检 ----------
ASSET = ROOT / "产出物" / "台" / "可视化模型"
REQ = ["id", "name", "subject", "boards", "concepts", "type", "source", "asset",
       "description", "interaction", "steps", "see_also", "status"]
assets = {"契约数": 0, "字段完整": 0, "缺字段": [], "交互建议未实现": 0,
          "概念锚点空": 0, "路径缺失": [], "学科分布": Counter(), "状态分布": Counter()}
if ASSET.exists():
    for f in sorted(ASSET.glob("VIS-*.json")):
        try:
            d = json.loads(f.read_text(encoding="utf-8"))
        except Exception:
            assets["缺字段"].append(f"{f.name}:JSON解析失败")
            continue
        assets["契约数"] += 1
        miss = [k for k in REQ if k not in d]
        if miss:
            assets["缺字段"].append(f"{f.name}:{','.join(miss)}")
        else:
            assets["字段完整"] += 1
        if "未实现" in str(d.get("interaction", "")):
            assets["交互建议未实现"] += 1
        if not d.get("concepts"):
            assets["概念锚点空"] += 1
        ap = (d.get("asset") or {}).get("path")
        if ap and not (ASSET / ap).exists():
            assets["路径缺失"].append(f"{d.get('id')}:{ap}")
        assets["学科分布"][d.get("subject", "?")] += 1
        assets["状态分布"][str(d.get("status", "?"))[:10]] += 1

svg_n = len(list((ASSET / "svg").glob("*.svg"))) if (ASSET / "svg").exists() else 0
ggb_n = len(list((ASSET / "资源实物").glob("*/*.ggb"))) if (ASSET / "资源实物").exists() else 0
emb_json = ASSET / "嵌入模型清单-B线-统一契约-v1.json"
emb_n = 0
if emb_json.exists():
    try:
        emb_n = int(json.loads(emb_json.read_text(encoding="utf-8")).get("count", 0))
    except Exception:
        emb_n = 0
inter_html = Path(r"E:/高中系统工程/数据收集/周巡检_2026/理科四科交互实验室.html")

# ---------- 6. diff（与上期 snapshot 对比）----------
snap_path = ROOT / "数据收集" / "周巡检_2026" / "scan" / "snapshot.json"
diff = {"有上期": False, "新增": [], "修改": [], "删除": []}
if snap_path.exists():
    try:
        prev = json.loads(snap_path.read_text(encoding="utf-8"))
        diff["有上期"] = True
        cur = set(snapshot)
        old = set(prev)
        diff["新增"] = sorted(cur - old)[:200]
        diff["删除"] = sorted(old - cur)[:200]
        diff["修改"] = sorted(k for k in cur & old if snapshot[k] != prev[k])[:200]
    except Exception:
        pass
snap_path.write_text(json.dumps(snapshot, ensure_ascii=False), encoding="utf-8")

# ---------- 7. 输出 ----------
summary = {
    "生成时间": datetime.now().strftime("%Y-%m-%d %H:%M"),
    "文件总数": len(snapshot),
    "角色分层": {k: dict(v) for k, v in role_stat.items()},
    "六科置信分布": {k: dict(v) for k, v in subj_stat.items() if k != "未命中"},
    "未命中": subj_stat["未命中"]["未命中"],
    "类型": dict(ext_stat.most_common(12)),
    "候选统计": {
        "总数": len(candidates),
        "交互候选": sum(1 for c in candidates if c["形态"] == "交互"),
        "静态候选": sum(1 for c in candidates if c["形态"] == "静态图"),
    },
    "资产体检": {
        "契约数": assets["契约数"], "字段完整": assets["字段完整"],
        "交互建议未实现": assets["交互建议未实现"], "概念锚点空": assets["概念锚点空"],
        "路径缺失": assets["路径缺失"], "缺字段": assets["缺字段"],
        "学科分布": dict(assets["学科分布"]), "状态分布": dict(assets["状态分布"]),
        "SVG": svg_n, "GeoGebra实物": ggb_n, "B线嵌入": emb_n,
        "本地交互页存在": inter_html.exists(),
    },
    "diff": {"有上期": diff["有上期"], "新增": len(diff["新增"]), "修改": len(diff["修改"]), "删除": len(diff["删除"])},
    "每科Top3": {k: [(c["分数"], c["形态"], c["路径"].split("/")[-1][:40]) for c in v] for k, v in per_subj.items()},
}
(OUT / "candidates.json").write_text(json.dumps({"Top": candidates[:40], "每科Top3": per_subj},
                                                ensure_ascii=False, indent=2), encoding="utf-8")
(OUT / "assets.json").write_text(json.dumps({k: (dict(v) if isinstance(v, Counter) else v)
                                             for k, v in assets.items()}, ensure_ascii=False, indent=2), encoding="utf-8")
(OUT / "diff.json").write_text(json.dumps(diff, ensure_ascii=False, indent=2), encoding="utf-8")
(OUT / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")

print(json.dumps(summary, ensure_ascii=False, indent=1))