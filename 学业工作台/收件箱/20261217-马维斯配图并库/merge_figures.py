#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把马维斯数据收集里已核许可的配图并入 figures.json 与收件包 assets。"""
from __future__ import annotations

import csv
import json
import re
import shutil
import sys
from pathlib import Path

from PIL import Image

PRODUCT = Path(r"E:\高中系统工程\学业工作台")
PKG = PRODUCT / "收件箱" / "20261217-马维斯配图并库"
FIG_JSON = PRODUCT / "content" / "knowledge" / "figures.json"
SRC_ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(r"E:\高中系统工程-材料\数据收集\学科知识采集\多媒体素材与开源参考")


def read_csv(path: Path):
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def optimize(src: Path, dst: Path, max_side: int, jpeg_quality: int = 82):
    ext = src.suffix.lower()
    if ext == ".svg":
        shutil.copy2(src, dst)
        return
    img = Image.open(src)
    img.load()
    w, h = img.size
    scale = min(1.0, max_side / max(w, h))
    if scale < 1.0:
        img = img.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.LANCZOS)
    if ext in (".jpg", ".jpeg"):
        if img.mode != "RGB":
            bg = Image.new("RGB", img.size, (255, 255, 255))
            if img.mode in ("RGBA", "LA"):
                bg.paste(img, mask=img.split()[-1])
            else:
                bg.paste(img.convert("RGB"))
            img = bg
        img.save(dst, "JPEG", quality=jpeg_quality, optimize=True)
    elif ext == ".png":
        if img.mode not in ("RGB", "RGBA", "P", "L"):
            img = img.convert("RGBA")
        img.save(dst, "PNG", optimize=True)
    else:
        raise ValueError(f"unsupported image ext: {src}")


def add_item(items, ids, files, it, src_path: Path, out_name: str, max_side: int = 1200):
    if it["id"] in ids:
        print(f"skip existing id {it['id']}")
        return
    if out_name in files:
        raise ValueError(f"duplicate out file {out_name}")
    subj = it["subject"].lower()
    dst = PKG / "assets" / subj / out_name
    dst.parent.mkdir(parents=True, exist_ok=True)
    optimize(src_path, dst, max_side)
    it["file"] = out_name
    it["src"] = f"收件箱/20261217-马维斯配图并库/assets/{subj}"
    items.append(it)
    ids.add(it["id"])
    files.add(out_name)


def main():
    reg = json.loads(FIG_JSON.read_text(encoding="utf-8"))
    items = reg["items"]
    ids = {x["id"] for x in items}
    files = {x["file"] for x in items}

    # 1) 自绘矢量图（MIT）
    self_dir = SRC_ROOT / "自绘矢量图"
    chem_map = {
        "化学-球棍模型-ch4.svg": ("hx-ball-ch4", "甲烷球棍模型", "甲烷：正四面体，碳氢键", "structure", ["甲烷", "正四面体", "球棍模型"]),
        "化学-球棍模型-co2.svg": ("hx-ball-co2", "二氧化碳球棍模型", "二氧化碳：直线形，碳氧双键", "structure", ["二氧化碳", "直线形", "球棍模型"]),
        "化学-球棍模型-diamond.svg": ("hx-ball-diamond", "金刚石球棍模型", "金刚石：空间网状碳原子", "structure", ["金刚石", "晶体", "球棍模型"]),
        "化学-球棍模型-h2o.svg": ("hx-ball-h2o", "水分子球棍模型", "水：V 形，氧氢键", "structure", ["水", "氢键", "球棍模型"]),
        "化学-球棍模型-nacl.svg": ("hx-ball-nacl", "氯化钠晶体模型", "氯化钠：钠离子与氯离子", "structure", ["氯化钠", "离子晶体", "球棍模型"]),
        "化学-球棍模型-nh3.svg": ("hx-ball-nh3", "氨分子球棍模型", "氨：三角锥形，氮氢键", "structure", ["氨", "三角锥", "球棍模型"]),
        "化学-结构式-acetic_acid.svg": ("hx-struct-acetic-acid", "乙酸结构式", "乙酸：羧基与甲基", "structure", ["乙酸", "羧酸", "官能团"]),
        "化学-结构式-benzene.svg": ("hx-struct-benzene", "苯结构式", "苯：六元环与离域大 π 键", "structure", ["苯", "芳香烃", "结构式"]),
        "化学-结构式-ethanol.svg": ("hx-struct-ethanol", "乙醇结构式", "乙醇：羟基与乙基", "structure", ["乙醇", "醇", "官能团"]),
        "化学-结构式-ethyl_acetate.svg": ("hx-struct-ethyl-acetate", "乙酸乙酯结构式", "乙酸乙酯：酯基与乙基", "structure", ["乙酸乙酯", "酯化", "官能团"]),
        "化学-结构式-glucose.svg": ("hx-struct-glucose", "葡萄糖开链结构", "葡萄糖：多羟基醛", "structure", ["葡萄糖", "还原糖", "结构式"]),
        "化学-结构式-glycine.svg": ("hx-struct-glycine", "甘氨酸结构式", "甘氨酸：氨基与羧基", "structure", ["甘氨酸", "氨基酸", "两性"]),
    }
    for fname, (fid, title, shows, kind, tags) in chem_map.items():
        src = self_dir / "化学" / fname
        if not src.exists():
            print("missing self chem", src)
            continue
        add_item(items, ids, files, {
            "id": fid, "title": title, "subject": "HX", "kind": kind, "shows": shows, "tags": tags,
            "source": "资源线自绘矢量图（MIT）", "source_url": "", "license": "MIT", "attribution": "资源线自绘",
        }, src, fid + ".svg", 1200)

    sw_self = [
        ("生物-细胞结构-动物细胞.svg", "sw-self-animal-cell", "动物细胞结构", "动物细胞：细胞膜、细胞质、细胞核", ["动物细胞", "细胞结构"]),
        ("生物-细胞结构-植物细胞.svg", "sw-self-plant-cell", "植物细胞结构", "植物细胞：细胞壁、叶绿体、液泡", ["植物细胞", "细胞结构"]),
    ]
    for fname, fid, title, shows, tags in sw_self:
        src = self_dir / "生物" / fname
        if not src.exists():
            print("missing self sw", src)
            continue
        add_item(items, ids, files, {
            "id": fid, "title": title, "subject": "SW", "kind": "structure", "shows": shows, "tags": tags,
            "source": "资源线自绘矢量图（MIT）", "source_url": "", "license": "MIT", "attribution": "资源线自绘",
        }, src, fid + ".svg", 1200)

    yy_dir = self_dir / "英语"
    for src in sorted(yy_dir.glob("*.svg")):
        m = re.match(r"英语-(元音|辅音)口型-(\d+)-(.+)\.svg$", src.name)
        if not m:
            print("skip yy file", src.name)
            continue
        kind_cn, num, sym = m.groups()
        is_v = kind_cn == "元音"
        fid = f"yy-mouth-{'v' if is_v else 'c'}{num}"
        title = f"{kind_cn}口型 /{sym}/"
        add_item(items, ids, files, {
            "id": fid, "title": title, "subject": "YY", "kind": "concept",
            "shows": f"{kind_cn}音素 /{sym}/：{'舌位与唇形' if is_v else '发音部位'}示意",
            "tags": ["音标", kind_cn, "口型"], "source": "资源线自绘矢量图（MIT）",
            "source_url": "", "license": "MIT", "attribution": "资源线自绘",
        }, src, fid + ".svg", 1200)

    # 2) 语文/英语视觉素材（Commons，许可明确）
    lang_meta = {}
    for sub in ("语文", "英语"):
        for row in read_csv(SRC_ROOT / "语文英语视觉素材" / sub / f"_manifest_{sub}_v0.1.csv"):
            lang_meta[row["本地文件名"]] = row
    # 语文行的许可在总表
    for row in read_csv(SRC_ROOT / "器材与语言素材_入库清单_20261214.csv"):
        if row.get("学科") == "语文":
            lang_meta.setdefault(row["本地文件名"], row)
    yw_sel = [
        ("语文-07-Great_Wall.jpg", "yw-great-wall", "长城雄关", "长城沿山脊延伸的实景", ["长城", "实景"]),
        ("语文-10-Chinese_ink_landscape.jpg", "yw-ink-landscape-1", "水墨山水一", "中国传统水墨山水", ["山水", "水墨"]),
        ("语文-12-Chinese_ink_landscape.jpg", "yw-ink-landscape-2", "水墨山水二", "中国传统山水立轴", ["山水", "水墨"]),
        ("语文-23-plum_blossom_painting.jpg", "yw-plum-blossoms", "墨梅图", "中国传统墨梅图", ["梅花", "水墨"]),
    ]
    for fname, fid, title, shows, tags in yw_sel:
        src = SRC_ROOT / "语文英语视觉素材" / "语文" / fname
        row = lang_meta.get(fname, {})
        if not src.exists():
            print("missing yw", src)
            continue
        author = re.sub(r"\s+", " ", (row.get("作者") or "").strip())[:80] or "Wikimedia Commons"
        add_item(items, ids, files, {
            "id": fid, "title": title, "subject": "YW", "kind": "photo" if "Great_Wall" in fname else "concept",
            "shows": shows, "tags": tags, "source": "Wikimedia Commons（马维斯数据）",
            "source_url": row.get("来源页", ""), "license": row.get("许可", "见来源页"), "attribution": author,
        }, src, fid + ".jpg" if src.suffix.lower() != ".png" else fid + ".png", 1100)
    yy_sel = [
        ("英语-06-IPA_chart_consonants.png", "yy-ipa-consonants", "英语辅音表", "英语国际音标辅音表", ["音标", "辅音", "图表"], "concept"),
        ("英语-08-vowel_diagram_phonetics.png", "yy-vowel-diagram", "元音舌位图", "元音舌位前后高低示意", ["音标", "元音", "舌位"], "concept"),
    ]
    for fname, fid, title, shows, tags, kind in yy_sel:
        src = SRC_ROOT / "语文英语视觉素材" / "英语" / fname
        row = lang_meta.get(fname, {})
        if not src.exists():
            print("missing yy", src)
            continue
        add_item(items, ids, files, {
            "id": fid, "title": title, "subject": "YY", "kind": kind, "shows": shows, "tags": tags,
            "source": "Wikimedia Commons（马维斯数据）", "source_url": row.get("来源页", ""),
            "license": row.get("许可", "见来源页"), "attribution": row.get("作者", "Wikimedia Commons"),
        }, src, fid + src.suffix.lower(), 1100)

    # 3) 模型与示意图
    model_rows = {}
    for csv_path in [SRC_ROOT / "模型与示意图_入库清单_20261215.csv", SRC_ROOT / "化学分子轨道图_入库清单_20261216.csv"]:
        for row in read_csv(csv_path):
            model_rows[row["文件名"]] = row
    model_sel = [
        ("化学-342-crystalstructure.png", "hx-diamond-lattice", "HX", "structure", "金刚石晶格", "金刚石的空间网状晶格", ["金刚石", "晶格"]),
        ("化学-343-crystalstructure.jpg", "hx-diamond-structure", "HX", "structure", "金刚石晶体结构", "金刚石的空间网状晶体结构", ["金刚石", "晶体"]),
        ("化学-344-tetrahedralmolecular.png", "hx-tetrahedral", "HX", "concept", "四面体构型", "四面体分子构型示意", ["构型", "四面体"]),
        ("化学-346-distillationapparatus.svg", "hx-fractional-distillation", "HX", "lab", "分馏装置图", "分馏实验装置与冷凝管连接", ["分馏", "装置"]),
        ("化学-348-periodictable.svg", "hx-orbital-blocks", "HX", "concept", "周期表轨道分区", "元素周期表的轨道区块划分", ["周期表", "分区"]),
        ("化学-349-hydrogenbond.png", "hx-hydrogen-bond", "HX", "concept", "水分子间氢键", "水分子间氢键作用示意", ["氢键", "水"]),
        ("化学-402-877d7bb9d6.png", "hx-diatomic-mo", "HX", "concept", "第二周期分子轨道", "第二周期双原子分子轨道能级", ["分子轨道", "能级"]),
        ("化学-407-a6867e62fd.png", "hx-atomic-orbitals", "HX", "concept", "原子轨道形状", "s、p、d 原子轨道三维形状", ["原子轨道", "电子云"]),
        ("数学-360-parabolagraph.svg", "sx-parabola-pair", "SX", "concept", "两条抛物线", "两条抛物线相交的图象", ["抛物线", "函数图象"]),
        ("数学-372-sinecosinedef.svg", "sx-cosine-period", "SX", "concept", "余弦函数一周期", "余弦函数一个周期的图象", ["余弦", "三角函数"]),
        ("数学-373-ellipseaxes.png", "sx-ellipse-axes", "SX", "concept", "椭圆长短轴", "椭圆的长轴、短轴与焦点", ["椭圆", "解析几何"]),
        ("物理-310-freebody.svg", "wl-freebody-incline", "WL", "concept", "斜面受力分析", "斜面上物体的受力示意图", ["受力分析", "斜面"]),
        ("物理-311-freebody.svg", "wl-freebody-basic", "WL", "concept", "受力示意图", "物体受力分析基本画法", ["受力分析", "力学"]),
        ("物理-312-convexlens.png", "wl-convex-lens-focus", "WL", "concept", "凸透镜聚焦光路", "平行光经凸透镜会聚于焦点", ["凸透镜", "光路"]),
        ("物理-313-convexlens.png", "wl-convex-lens-image", "WL", "concept", "凸透镜成像光路", "凸透镜成倒立实像的光路", ["凸透镜", "成像"]),
        ("物理-314-concavemirror.png", "wl-concave-mirror", "WL", "concept", "凹面镜反射光路", "凹面镜对光线的反射", ["凹面镜", "光路"]),
        ("物理-342-pulleylever.jpg", "wl-pulley-lever", "WL", "apparatus", "杠杆与滑轮", "杠杆、滑轮等简单机械插图", ["杠杆", "滑轮"]),
        ("物理-344-refractionlight.svg", "wl-refraction-surface", "WL", "concept", "水面折射光路", "光在水与空气界面的折射", ["折射", "光路"]),
        ("物理-318-electromagneticinduction.svg", "wl-induction-coil", "WL", "concept", "电磁感应线圈", "线圈进入磁场产生感应电流", ["电磁感应", "线圈"]),
        ("物理-340-standingwave.png", "wl-standing-wave", "WL", "concept", "驻波波节波腹", "驻波的波节与波腹分布", ["驻波", "波节"]),
        ("物理-316-seriesparallel.svg", "wl-series-parallel", "WL", "concept", "串联与并联电路", "串联与并联电路对比", ["电路", "串联", "并联"]),
        ("生物-351-mitosisstages.svg", "sw-mitosis-stages", "SW", "concept", "有丝分裂各时期", "有丝分裂各时期染色体变化", ["有丝分裂", "细胞周期"]),
        ("生物-354-dnadouble.svg", "sw-dna-double", "SW", "structure", "DNA 双螺旋", "DNA 双链双螺旋结构", ["DNA", "双螺旋"]),
        ("生物-357-leafcross.jpg", "sw-leaf-cross", "SW", "structure", "叶片横切结构", "叶片横切面组织结构", ["叶片", "显微结构"]),
        ("生物-360-neuronstructure.svg", "sw-neuron", "SW", "structure", "神经元结构", "神经元细胞体与突起结构", ["神经元", "神经调节"]),
        ("生物-362-mitochondrionstructure.svg", "sw-mitochondrion-diagram", "SW", "structure", "线粒体结构", "线粒体的双层膜与嵴结构", ["线粒体", "细胞器"]),
        ("生物-364-chloroplaststructure.svg", "sw-chloroplast-diagram", "SW", "structure", "叶绿体结构", "叶绿体基粒与类囊体结构", ["叶绿体", "光合作用"]),
        ("生物-366-enzymesubstrate.png", "sw-enzyme-substrate", "SW", "concept", "酶促反应示意", "酶与底物结合降低活化能", ["酶", "催化"]),
        ("生物-368-humandigestive.svg", "sw-digestive-system", "SW", "structure", "人体消化系统", "人体消化道与消化腺组成", ["消化系统", "器官"]),
    ]
    for fname, fid, subj, kind, title, shows, tags in model_sel:
        row = model_rows.get(fname, {})
        src = Path(row.get("路径", "")) if row.get("路径") else None
        if not src or not src.exists() or src.stat().st_size < 100:
            print("missing/empty model", fname, src)
            continue
        src_subj = {"化学": "化学", "数学": "数学", "物理": "物理", "生物": "生物"}[row.get("学科", "")]
        if src_subj:
            src = SRC_ROOT / "模型与示意图" / src_subj / fname
        if not src.exists() or src.stat().st_size < 100:
            print("missing model after path fix", fname)
            continue
        lic = (row.get("许可") or "").strip()
        if "见Commons" in lic:
            print("skip unknown license", fname)
            continue
        add_item(items, ids, files, {
            "id": fid, "title": title, "subject": subj, "kind": kind, "shows": shows, "tags": tags,
            "source": "Wikimedia Commons（马维斯模型与示意图）", "source_url": row.get("原始URL", "").split("?")[0],
            "license": lic, "attribution": row.get("作者", "Wikimedia Commons"),
        }, src, fid + src.suffix.lower(), 1200)

    # 4) 器材实物图
    ap_map = {
        "analytical balance": ("hx-ap-balance", "分析天平", "精密称量仪器"),
        "beaker laboratory": ("hx-ap-beaker", "烧杯", "实验室常用反应与加热容器"),
        "bunsen burner": ("hx-ap-burner", "本生灯", "实验室加热工具"),
        "burette": ("hx-ap-burette", "滴定管", "滴定操作中的精密量器"),
        "crucible tongs laboratory": ("hx-ap-crucible-tongs", "坩埚钳", "夹取坩埚与蒸发皿的工具"),
        "desiccator": ("hx-ap-desiccator", "干燥器", "保持样品干燥的玻璃仪器"),
        "Erlenmeyer flask": ("hx-ap-erlenmeyer", "锥形瓶", "反应与滴定常用容器"),
        "evaporating dish": ("hx-ap-evaporating-dish", "蒸发皿", "蒸发与浓缩溶液的容器"),
        "fume hood": ("hx-ap-fume-hood", "通风橱", "处理挥发性有害气体的设施"),
        "graduated cylinder": ("hx-ap-graduated-cylinder", "量筒", "粗略量取液体体积的仪器"),
        "pipette volumetric": ("hx-ap-pipette", "移液管", "准确移取一定体积液体"),
        "reflux condenser": ("hx-ap-condenser", "冷凝管", "回流冷凝常用仪器"),
        "retort stand": ("hx-ap-retort-stand", "铁架台", "固定与支撑实验装置"),
        "test tube rack": ("hx-ap-test-tube-rack", "试管架", "放置试管的支架"),
        "volumetric flask": ("hx-ap-volumetric-flask", "容量瓶", "配制一定物质的量浓度溶液"),
        "wash bottle": ("hx-ap-wash-bottle", "洗瓶", "盛装蒸馏水冲洗仪器"),
        "dissecting instruments": ("sw-ap-dissecting", "解剖工具", "生物解剖常用工具组合"),
        "electrophoresis tank": ("sw-ap-electrophoresis", "电泳槽", "分离带电生物大分子的装置"),
        "inoculating loop microbiology": ("sw-ap-inoculating-loop", "接种环", "微生物接种与划线工具"),
        "laboratory centrifuge": ("sw-ap-centrifuge", "离心机", "分离密度不同组分的仪器"),
        "microscope slide coverslip": ("sw-ap-slide-coverslip", "载玻片盖玻片", "制作临时装片的耗材"),
        "mortar and pestle porcelain": ("sw-ap-mortar-pestle", "研钵研杵", "研磨固体材料的器皿"),
        "petri dish culture": ("sw-ap-petri-dish", "培养皿", "培养微生物的浅盘"),
        "plant press herbarium": ("sw-ap-plant-press", "植物标本夹", "压制植物标本的工具"),
        "stereo microscope laboratory": ("sw-ap-stereo-microscope", "体视显微镜", "观察立体标本的显微镜"),
        "ammeter": ("wl-ap-ammeter", "电流表", "测量电路电流的仪表"),
        "bar magnet": ("wl-ap-bar-magnet", "条形磁铁", "显示磁极与磁场的磁体"),
        "calorimeter": ("wl-ap-calorimeter", "量热器", "测量热量变化的装置"),
        "convex lens": ("wl-ap-convex-lens", "凸透镜", "会聚光线的透镜"),
        "galvanometer": ("wl-ap-galvanometer", "灵敏电流计", "检测微弱电流的仪表"),
        "glass prism optics": ("wl-ap-prism", "三棱镜", "光的色散与折射实验器材"),
        "inclined plane physics experiment": ("wl-ap-inclined-plane", "斜面实验装置", "研究斜面运动的实验装置"),
        "magnetic compass": ("wl-ap-compass", "指南针", "指示磁场方向的工具"),
        "optical bench": ("wl-ap-optical-bench", "光具座", "光学成像实验的导轨"),
        "pendulum bob physics": ("wl-ap-pendulum", "摆球", "研究单摆运动的摆球"),
        "rheostat": ("wl-ap-rheostat", "滑动变阻器", "调节电路电阻的仪器"),
        "spring scale dynamometer": ("wl-ap-spring-scale", "弹簧测力计", "测量拉力与重力的仪器"),
        "ticker tape timer": ("wl-ap-ticker-timer", "打点计时器", "记录物体运动时间的仪器"),
        "tuning fork": ("wl-ap-tuning-fork", "音叉", "产生固定频率声音的器材"),
        "voltmeter": ("wl-ap-voltmeter", "电压表", "测量电路电压的仪表"),
    }
    for row in read_csv(SRC_ROOT / "器材与语言素材_入库清单_20261214.csv"):
        subj_cn = row.get("学科", "")
        if subj_cn not in ("化学", "物理", "生物"):
            continue
        cat = row.get("类目", "")
        spec = ap_map.get(cat)
        if not spec:
            continue
        fid, title, desc = spec
        if fid in ids:
            continue
        lic = (row.get("许可") or "").strip()
        if not lic:
            continue
        src = Path((row.get("绝对路径") or "").strip())
        if not src.exists():
            print("missing apparatus", src)
            continue
        subj = {"化学": "HX", "物理": "WL", "生物": "SW"}[subj_cn]
        add_item(items, ids, files, {
            "id": fid, "title": title, "subject": subj, "kind": "apparatus", "shows": desc,
            "tags": ["器材", title], "source": "Wikimedia Commons（马维斯器材实物图）",
            "source_url": row.get("来源页", ""), "license": lic, "attribution": row.get("作者", "Wikimedia Commons"),
        }, src, fid + src.suffix.lower(), 900)

    reg["version"] = "v3"
    reg["updated"] = "2026-12-17"
    reg["note"] = (
        "配图唯一源：id/file/src/许可齐全才算并库；2026-12-14/15/16 旧批次见收件箱/20261214-必修一配图-v2 与 v3；"
        "2026-12-17 并入马维斯数据：自绘矢量图（MIT）、语文英语视觉素材与器材/模型示意图（Commons 明确许可），"
        "许可与作者逐条记在每张图 license/attribution/source_url 字段。"
    )
    FIG_JSON.write_text(json.dumps(reg, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    by_subj = {}
    for it in items:
        by_subj[it["subject"]] = by_subj.get(it["subject"], 0) + 1
    print(f"total items={len(items)} by subject={by_subj} added={len(items)-88}")


if __name__ == "__main__":
    main()