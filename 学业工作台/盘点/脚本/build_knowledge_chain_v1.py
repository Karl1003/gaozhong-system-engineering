

import csv
import glob
import json
import os
from collections import Counter, defaultdict

ROOT = r"E:\高中系统工程\产出物\台\学业工作台"
DATA = os.path.join(ROOT, "子台数据")
INDEX = os.path.join(ROOT, "content", "indexes")
AUDIT = os.path.join(ROOT, "盘点", "审计")

def load(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

def write_json(path, obj):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write("\n")

concept = load(os.path.join(DATA, "concept.json"))["data"]["cards"]
card_index = load(os.path.join(ROOT, "content", "knowledge", "card-index.json"))["cards"]
board_cards = {}
for path in glob.glob(os.path.join(ROOT, "content", "knowledge", "boards", "*.json")):
    for card in load(path).get("cards", []):
        board_cards[card["id"]] = card

body_title_pairs = {(c.get("s"), c.get("c")) for c in board_cards.values()}
body_titles = {c.get("c") for c in board_cards.values()}
models = load(os.path.join(ROOT, "content", "knowledge", "models.json"))["models"]
method = load(os.path.join(DATA, "method.json"))["data"]
experiment = load(os.path.join(DATA, "experiment.json"))["data"]
writing = load(os.path.join(DATA, "writing.json"))["data"]
guwen = load(os.path.join(DATA, "guwen.json"))["data"]
vocab = load(os.path.join(DATA, "vocab.json"))["data"]
grammar = load(os.path.join(DATA, "grammar.json"))["data"]
terms = load(os.path.join(ROOT, "content", "knowledge", "terms.json"))["terms"]
quiz = load(os.path.join(ROOT, "content", "knowledge", "quiz.json"))["questions"]
unassigned = load(os.path.join(ROOT, "content", "knowledge", "unassigned.json"))["cards"]
logic_chain = load(os.path.join(ROOT, "content", "knowledge", "logic-chain.json"))
logic_methods = load(os.path.join(ROOT, "content", "knowledge", "logic-methods.json"))

term_exact = 0
term_title_only = 0
term_unmatched = 0
for key in terms:
    subject, title = key.split("|", 1)
    if (subject, title) in body_title_pairs:
        term_exact += 1
    elif title in body_titles:
        term_title_only += 1
    else:
        term_unmatched += 1

cids = {x.get("id") for x in concept}
iids = {x.get("id") for x in card_index}
concept_only = [x for x in concept if x.get("id") not in iids]
index_only = [x for x in card_index if x.get("id") not in cids]
overlap = cids & iids
concept_titles = {x.get("c") for x in concept if x.get("c")}
index_titles = {x.get("title") for x in card_index if x.get("title")}
concept_only_title_in_index = [x for x in concept_only if x.get("c") in index_titles]
index_only_title_in_concept = [x for x in index_only if x.get("title") in concept_titles]

repair_map = {
    "HX-GN-161": "基因",
    "HX-GN-172": "高能磷酸键",
    "SW-GN-050": "有氧呼吸",
    "SW-GN-227": "发酵",
    "WL-GN-045": "瞬时速度",
    "WL-GN-278": "临界体积",
    "WL-GN-289": "必然事件",
    "WL-GN-348": "随机事件",
    "WL-GN-365": "周期",
    "WL-GN-366": "频率",
}

def language_target(card):
    board = card.get("board") or ""
    subject = card.get("s") or ""
    if subject == "英语" and board == "语法填空":
        return "grammar", "英语语法填空题法，归语法台规则/题法层"
    if subject == "英语" and board in ("应用文写作", "读后续写"):
        return "writing", "英语写作题法，归写作台任务/结构层"
    if subject == "语文" and board == "写作":
        return "writing", "语文写作题法，归写作台任务/结构层"
    return "method", "阅读/听力/完形/语用等题法，归方法台语言题法层"

def disposition(card):
    cid = card.get("id")
    layer = card.get("layer")
    has_def = bool(card.get("def"))
    noncon = bool(card.get("noncon"))
    if layer == "lang":
        target, reason = language_target(card)
        return "move", target, reason
    if noncon:
        if cid in repair_map:
            return "repair", "concept-repair", "定义句含真术语，标题为残句；可修复后入概念核心"
        return "triage", "concept-triage", "noncon 标记；残片/题干/表格/OCR，需人工三分类（修复/并入/归档）"
    if layer == "trunk":
        return "outline", "concept-outline", "教材节标题抽取的主干节点，无定义；作索引节点，不作卡"
    if layer == "frag":
        return "fragment", "concept-fragment", "教材段落残片/OCR；需回核原文或并入父概念"
    if has_def:
        return "core", "concept-core", "有定义、无 noncon 标记；概念核心卡"
    return "triage", "concept-triage", "无定义且未归层；待人工判定"

rows = []
for card in concept:
    disp, target, reason = disposition(card)
    rows.append({
        "id": card.get("id", ""),
        "title": card.get("c", ""),
        "subject": card.get("s", ""),
        "board": card.get("board", ""),
        "bid": card.get("bid", ""),
        "layer": card.get("layer", ""),
        "has_def": bool(card.get("def")),
        "noncon": bool(card.get("noncon")),
        "kind": card.get("kind", ""),
        "disposition": disp,
        "target": target,
        "reason": reason,
        "source": "concept.json",
    })
for card in index_only:
    cid = card.get("id", "")
    body = board_cards.get(cid, {})
    body_ex = (body.get("ex") or "").strip()
    body_kind = body.get("kind", "")
    body_def_hit = bool(body.get("prov", {}).get("defHit"))
    if body_kind == "主干概念" or body_ex.startswith("【教材定位"):
        disp, target, reason = "repair", "concept-repair", "总台独有，教学主题卡待补单句定义；补后入核心"
    elif body_def_hit or (body_ex and not body_ex.startswith("【教材定位")):
        disp, target, reason = "core", "concept-core", "总台独有，正文有定义；补入概念核心"
    else:
        disp, target, reason = "triage", "concept-triage", "总台独有但正文无定义；待人工判定"
    rows.append({
        "id": cid,
        "title": card.get("title", ""),
        "subject": card.get("subject", ""),
        "board": card.get("board", ""),
        "bid": card.get("bid", ""),
        "layer": "index-only",
        "has_def": body_def_hit,
        "noncon": False,
        "kind": card.get("kind", ""),
        "disposition": disp,
        "target": target,
        "reason": reason,
        "source": "card-index.json",
    })

disp_counts = Counter(r["disposition"] for r in rows)
target_counts = Counter(r["target"] for r in rows)
lang_counts = Counter(r["target"] for r in rows if r["disposition"] == "move")
noncon_kind = Counter(r["kind"] for r in rows if r["noncon"] and r["source"] == "concept.json")
noncon_layer = Counter(r["layer"] for r in rows if r["noncon"] and r["source"] == "concept.json")
body_only_dispositions = Counter(r["disposition"] for r in rows if r["source"] == "card-index.json")

def samples(pred, n=6):
    out = []
    for r in rows:
        if pred(r):
            out.append({k: r[k] for k in ("id", "title", "subject", "board", "layer", "kind", "disposition", "target")})
            if len(out) >= n:
                break
    return out

csv_path = os.path.join(AUDIT, "概念卡分拣清单-v1.csv")
with open(csv_path, "w", encoding="utf-8-sig", newline="") as f:
    fields = ["id", "title", "subject", "board", "bid", "layer", "has_def", "noncon", "kind", "disposition", "target", "reason", "source"]
    w = csv.DictWriter(f, fieldnames=fields)
    w.writeheader()
    for r in rows:
        w.writerow(r)

concept_disposition = {
    "schemaVersion": "concept-disposition/v1",
    "generatedAt": "2026-12-08",
    "source": {
        "concept": "子台数据/concept.json",
        "cardIndex": "content/knowledge/card-index.json",
        "method": "只读分拣，不改底表；所有处置可回滚",
    },
    "totals": {
        "conceptRecords": len(concept),
        "cardIndexRecords": len(card_index),
        "uniqueIds": len(cids | iids),
        "overlap": len(overlap),
        "conceptOnly": len(concept_only),
        "indexOnly": len(index_only),
        "netDifference": len(concept) - len(card_index),
        "realDivergence": len(concept_only) + len(index_only),
        "conceptOnlyTitleInIndex": len(concept_only_title_in_index),
        "indexOnlyTitleInConcept": len(index_only_title_in_concept),
        "bodyOnlyDispositions": dict(body_only_dispositions),
    },
    "dispositions": dict(disp_counts),
    "targets": dict(target_counts),
    "languageRoutes": dict(lang_counts),
    "repairCandidates": [
        {"id": k, "oldTitle": next((x.get("c") for x in concept if x.get("id") == k), ""), "newTitle": v}
        for k, v in repair_map.items()
    ] + [
        {"id": r["id"], "oldTitle": r["title"], "newTitle": "", "note": "总台独有，教学主题卡待补单句定义"}
        for r in rows if r["disposition"] == "repair" and r["source"] == "card-index.json"
    ],
    "nonconBreakdown": {
        "total": sum(1 for x in concept if x.get("noncon")),
        "byKind": dict(noncon_kind),
        "byLayer": dict(noncon_layer),
        "specialBoard": sum(1 for x in concept if x.get("board") == "★非概念·视图层清除"),
    },
    "samples": {
        "core": samples(lambda r: r["disposition"] == "core"),
        "outline": samples(lambda r: r["disposition"] == "outline"),
        "fragment": samples(lambda r: r["disposition"] == "fragment"),
        "triage": samples(lambda r: r["disposition"] == "triage"),
        "move": samples(lambda r: r["disposition"] == "move"),
        "repair": samples(lambda r: r["disposition"] == "repair"),
    },
    "qualityGate": {
        "rule": "core + repair + outline + fragment + triage + move = uniqueIds",
        "sum": sum(disp_counts.values()),
        "pass": sum(disp_counts.values()) == len(cids | iids),
    },
}
write_json(os.path.join(INDEX, "concept-disposition.v1.json"), concept_disposition)

all_models = models["aLine"] + models["bLine"] + models["cLine"]
line_of = {}
for line, arr in (("A", models["aLine"]), ("B", models["bLine"]), ("C", models["cLine"])):
    for m in arr:
        line_of[m["id"]] = line

resource_ids = {
    "TB-109#109-7", "TB-109#109-8",
    "TB-110#TB110-07", "TB-110#TB110-08",
    "TB-111#111-3", "TB-111#111-4", "TB-111#111-7",
    "TB-112#112-8",
    "TB-113#113-1", "TB-113#113-2", "TB-113#113-4",
    "TB-113#113-5", "TB-113#113-6", "TB-113#113-7", "TB-113#113-8",
}
resource_kind = {
    "TB-109#109-7": "platform", "TB-109#109-8": "platform",
    "TB-110#TB110-07": "platform", "TB-110#TB110-08": "platform",
    "TB-111#111-7": "platform", "TB-112#112-8": "platform",
    "TB-113#113-7": "platform", "TB-113#113-8": "platform",
    "TB-111#111-3": "tool", "TB-111#111-4": "tool",
    "TB-113#113-2": "tool", "TB-113#113-4": "tool",
    "TB-113#113-1": "bank", "TB-113#113-5": "bank", "TB-113#113-6": "bank",
}
candidate_presets = {
    "VIS-SX-101": ["quad", "vertex"],
    "VIS-SX-102": ["sin", "sinParam"],
    "VIS-SX-103": ["cos"],
    "VIS-SX-104": ["exp", "expDecay"],
    "VIS-SX-105": ["log", "logShift", "logAbs"],
    "VIS-SX-106": ["ellipse", "ellipseShift"],
    "VIS-SX-107": ["hyperbola"],
    "VIS-SX-108": ["circle"],
    "VIS-SX-112": ["deriv"],
    "VIS-EMB-01": ["quad", "vertex"],
    "VIS-EMB-02": ["quad", "vertex"],
    "VIS-EMB-03": ["quad", "vertex"],
    "VIS-EMB-08": ["ellipse"],
    "VIS-EMB-09": ["ellipse", "parabolaSide", "parabolaFocus"],
    "VIS-EMB-10": ["ellipse"],
}

clusters = defaultdict(list)
for m in all_models:
    for c in m.get("concepts") or []:
        clusters[c].append(m)
cluster_rows = []
for anchor, arr in sorted(clusters.items(), key=lambda kv: (-len(kv[1]), kv[0])):
    cluster_rows.append({
        "anchor": anchor,
        "modelCount": len(arr),
        "subjects": sorted({x.get("subject", "") for x in arr}),
        "modelIds": [x["id"] for x in arr],
        "names": [x.get("name", "") for x in arr],
        "sourceLines": sorted({line_of.get(x["id"], "?") for x in arr}),
    })

model_assets = []
for m in all_models:
    mid = m["id"]
    is_resource = mid in resource_ids
    model_assets.append({
        "id": mid,
        "name": m.get("name", ""),
        "subject": m.get("subject", ""),
        "sourceLine": line_of.get(mid, ""),
        "assetKind": "platform-resource" if is_resource else "model",
        "resourceKind": resource_kind.get(mid, ""),
        "conceptRefs": m.get("concepts") or [],
        "candidateGraphPresets": candidate_presets.get(mid, []),
        "status": m.get("status", ""),
        "license": m.get("license", ""),
    })

graph_presets = [
    ("linear", "一次函数"), ("quad", "抛物线"), ("vertex", "顶点式"), ("cubic", "三次曲线"),
    ("quartic", "四次曲线"), ("rational", "反比例"), ("recipSquare", "双曲"), ("fraction", "分式函数"),
    ("fractionShift", "分式平移"), ("hook", "对勾函数"), ("quadOverLinear", "二次分式"), ("bellFrac", "钟形分式"),
    ("oddFrac", "奇分式"), ("evenFrac", "偶分式"), ("sqrt", "根式"), ("sqrtShift", "根式平移"),
    ("abs", "绝对值"), ("absQuad", "绝对值二次"), ("absSum", "折线叠加"), ("sin", "正弦"),
    ("cos", "余弦"), ("tan", "正切"), ("sinParam", "参数正弦"), ("exp", "指数"),
    ("expDecay", "指数衰减"), ("log", "对数"), ("logShift", "对数平移"), ("logAbs", "对数绝对值"),
    ("gaussian", "高斯钟形"), ("logistic", "Logistic"), ("inverseTrig", "反三角"), ("hyperbolic", "双曲函数"),
    ("sinc", "sinc"), ("damped", "阻尼振动"), ("circle", "单位圆"), ("ellipse", "椭圆"),
    ("ellipseShift", "平移椭圆"), ("hyperbola", "双曲线"), ("parabolaSide", "横向抛物线"),
    ("parabolaSideShift", "平移横抛物线"), ("parabolaFocus", "抛物线·焦点准线"), ("parabolaChord", "抛物线·焦点弦"),
    ("deriv", "导数切线"), ("integral", "定积分"),
]
preset_rows = []
for key, label in graph_presets:
    preset_rows.append({
        "key": key,
        "label": label,
        "candidateModelIds": [m["id"] for m in model_assets if key in m["candidateGraphPresets"]],
        "role": "viewer-config",
    })

model_tool = {
    "schemaVersion": "model-tool-crosswalk/v1",
    "generatedAt": "2026-12-08",
    "source": {
        "models": "content/knowledge/models.json",
        "graphPresets": "巧传成范/app.js · GRAPH_PRESETS",
        "formulas": "巧传成范/app.js · FORMULAS + moju-formulas.js + moju-secondary.js",
    },
    "summary": {
        "models": len(all_models),
        "aLine": len(models["aLine"]),
        "bLine": len(models["bLine"]),
        "cLine": len(models["cLine"]),
        "anchoredModels": sum(1 for m in all_models if m.get("concepts")),
        "uniqueConceptAnchors": len(clusters),
        "anchorMemberships": sum(len(m.get("concepts") or []) for m in all_models),
        "multiAnchorModels": sum(1 for m in all_models if len(m.get("concepts") or []) > 1),
        "primaryAnchors": len({(m.get("concepts") or [None])[0] for m in all_models if m.get("concepts")}),
        "cUnanchored": sum(1 for m in models["cLine"] if not m.get("concepts")),
        "auditSpecificModels": sum(1 for m in model_assets if m["assetKind"] == "model"),
        "auditPlatformResources": sum(1 for m in model_assets if m["assetKind"] == "platform-resource"),
        "clusters": len(cluster_rows),
        "graphPresets": len(preset_rows),
        "modelsWithGraphCandidate": sum(1 for m in model_assets if m["candidateGraphPresets"]),
        "formulaTotal": 289,
        "formulaBase": 34,
        "formulaExtra": 255,
        "formulaBySubject": {"数学": 126, "物理": 113, "化学": 50},
        "formulaRefOnly": 107,
        "formulaCalc": 182,
        "formulaConceptNameOverlap": 191,
        "formulaConceptOverlapRate": 0.661,
    },
    "assetKindRule": {
        "model": "单件可表征某概念/过程的图像、公式、结构或过程模型",
        "platform-resource": "平台、题库、工具、资源库入口；可作工具/资源层，不作模型卡",
        "auditNote": "按名称与形态人工判定，属审计分类，不是源数据既有字段；最终由用户终判",
    },
    "clusters": cluster_rows,
    "modelAssets": model_assets,
    "graphPresets": preset_rows,
    "formulaBridge": {
        "knowledgeSide": ["id", "cat", "name", "formula", "desc", "vars", "conditions", "derivation", "conceptRefs"],
        "toolSide": ["id", "expr", "calc", "inputUI", "unit", "refOnly"],
        "rule": "同一公式只保留一张 formula 模型卡；计算器条目引用 formulaId，不复制正文。",
        "refOnly": "refOnly=true 只作查阅，不生成计算器。",
    },
    "rules": [
        "A/B/C 线降为 sourceLine 元数据，不再作一级分类。",
        "模型台一级按概念簇（44 簇）组织；簇内主模型 + 变体。",
        "图像模型预设是 viewer config，回链 modelId；不是第二套模型目录。",
        "公式是符号模型卡；calculator 是工具执行器，回链 formulaId。",
        "平台/题库/工具入口移资源池；不占模型卡名额。",
        "C 线无锚点模型先标 status=unanchored，不冒充已接知识。",
    ],
}
write_json(os.path.join(INDEX, "model-tool-crosswalk.v1.json"), model_tool)

stations = [
    {
        "id": "concept", "order": 1, "name": "概念台", "en": "Concept", "glyph": "义",
        "stage": "本体", "stageId": "ontology", "chainNode": "义",
        "question": "它是什么？凭什么这样定义？",
        "role": "定义、分类、关系、辨析；只保留概念与索引，不再收题法。",
        "primaryType": "concept", "referenceTypes": ["evidence", "index"],
        "notOwns": ["语言题法", "方法步骤", "模型正文", "题目判分"],
        "counts": {
            "records": len(concept), "core": disp_counts.get("core", 0), "repair": disp_counts.get("repair", 0),
            "corePlusRepair": disp_counts.get("core", 0) + disp_counts.get("repair", 0),
            "outline": disp_counts.get("outline", 0), "fragment": disp_counts.get("fragment", 0),
            "triage": disp_counts.get("triage", 0), "moveOut": disp_counts.get("move", 0),
            "indexOnly": len(index_only), "uniqueIds": len(cids | iids),
        },
        "source": "子台数据/concept.json", "shell": "子台/概念台.html",
        "status": "需净卡后重建",
    },
    {
        "id": "vocab", "order": 2, "name": "词汇台", "en": "Vocabulary", "glyph": "名",
        "stage": "本体", "stageId": "ontology", "chainNode": "名",
        "question": "它叫什么？词形、词义、词族从哪里来？",
        "role": "词条、词根、词缀、音变、义项、词族；英语词汇主索引。",
        "primaryType": "lexeme", "referenceTypes": ["evidence"],
        "notOwns": ["语法规则", "阅读题法", "写作篇章"],
        "counts": {
            "wordRows": 3876, "roots": 135, "prefixes": 58, "suffixes": 38,
            "soundChanges": 14, "senses": 558, "rootHits": 191,
            "unassigned": 1106, "wordformLocations": 30,
        },
        "source": "子台数据/vocab.json", "shell": "子台/词汇台.html",
        "status": "表多卡少，待卡片化",
    },
    {
        "id": "method", "order": 3, "name": "方法台", "en": "Method", "glyph": "法",
        "stage": "建构", "stageId": "construction", "chainNode": "法",
        "question": "遇到什么触发？按什么步骤？边界在哪里？",
        "role": "方法卡、二级结论、错因与重试；接收语言题法后成为跨科方法库。",
        "primaryType": "method", "referenceTypes": ["concept", "evidence"],
        "notOwns": ["概念定义", "模型正文", "题目判分"],
        "counts": {
            "methods": 62, "allCandidate": True, "secondary": 59,
            "physicsMethods": 7, "m4Records": 323, "languageMethodsIn": 86,
        },
        "source": "子台数据/method.json", "shell": "子台/方法台.html",
        "status": "全部候选，待终判",
    },
    {
        "id": "model", "order": 4, "name": "模型台", "en": "Model", "glyph": "型",
        "stage": "建构", "stageId": "construction", "chainNode": "型",
        "question": "用什么图表征？映射关系是什么？适用条件是什么？",
        "role": "图像、公式、结构、过程模型；按概念簇组织，A/B/C 降为来源线。",
        "primaryType": "model", "referenceTypes": ["concept", "evidence"],
        "notOwns": ["工具执行", "题库", "平台入口"],
        "counts": {
            "records": 80, "aLine": 24, "bLine": 17, "cLine": 39,
            "anchored": 42, "uniqueAnchors": 44, "anchorMemberships": 62,
            "multiAnchorModels": 18, "primaryAnchors": 33, "cUnanchored": 38,
            "specificModels": 65, "platformResources": 15, "clusters": 44,
        },
        "source": "content/knowledge/models.json", "shell": "子台/模型台.html",
        "status": "需并簇、去资源、补锚点",
    },
    {
        "id": "experiment", "order": 5, "name": "实验台", "en": "Experiment", "glyph": "验",
        "stage": "建构", "stageId": "construction", "chainNode": "验",
        "question": "怎么变量、怎么操作、看到什么、能推出什么？",
        "role": "实验卡（目的—变量—步骤—现象—结论）；术语/误差/安全作规则卡，物理模型作引用。",
        "primaryType": "experiment", "referenceTypes": ["rule", "method", "model", "evidence"],
        "notOwns": ["实验操作工具", "题目判分", "概念定义"],
        "counts": {
            "experiments": 74, "chem": 17, "bio": 36, "physics": 21,
            "terms": 315, "errors": 68, "safety": 33,
            "details": 70, "physicsModels": 15, "fourPiece": 4, "ruleCards": 416,
        },
        "source": "子台数据/experiment.json", "shell": "子台/实验台.html",
        "status": "需拆卡",
    },
    {
        "id": "grammar", "order": 6, "name": "语法台", "en": "Grammar", "glyph": "律",
        "stage": "表达", "stageId": "expression", "chainNode": "律",
        "question": "形式怎么变？功能是什么？错在哪里？",
        "role": "语法规则卡 + 真题证据；当前证据多、规则少，需补规则骨架。",
        "primaryType": "rule", "referenceTypes": ["evidence", "text"],
        "notOwns": ["写作篇章", "词汇义项", "阅读题法"],
        "counts": {
            "fillBlanks": 60, "examEvidenceGroups": {"recurrence": 8, "recurrence94": 5, "recurrence97": 8, "blankEvidence": 2, "zeroEvidence98": 8, "blankCheck2026": 10}, "anchors": 12,
            "samples": 20, "tables": 4, "sharedRuleRows": 49,
            "corpusFeatures": 15, "checks2026": 10, "conflicts": 2, "methodsIn": 10,
        },
        "source": "子台数据/grammar.json", "shell": "子台/语法台.html",
        "status": "证据库，待补规则卡",
    },
    {
        "id": "writing", "order": 7, "name": "写作台", "en": "Writing", "glyph": "文",
        "stage": "表达", "stageId": "expression", "chainNode": "文",
        "question": "题眼是什么？怎么立意、结构、论证、修改？",
        "role": "题眼、结构、论证、素材、骨架、自查；接收语言写作题法。",
        "primaryType": "text", "referenceTypes": ["method", "evidence", "rule"],
        "notOwns": ["语法规则正文", "阅读题法", "古文默写"],
        "counts": {
            "blocks": 48, "academicItems": 72, "totalRecords": 120,
            "logic": 8, "skill": 7, "material": 8,
            "argument": 10, "quiz": 6, "designRefs": 4, "skeleton": 5,
            "languageMethodsIn": 25,
        },
        "source": "子台数据/writing.json", "shell": "子台/写作台.html",
        "status": "文本块待卡片化",
    },
    {
        "id": "guwen", "order": 8, "name": "古文台", "en": "Classical Chinese", "glyph": "古",
        "stage": "表达", "stageId": "expression", "chainNode": "古",
        "question": "字词怎么解？句子怎么译？意象与手法怎么读？",
        "role": "实词、虚词、句式、翻译、意象、默写；按篇目组织。",
        "primaryType": "text", "referenceTypes": ["lexeme", "rule", "evidence"],
        "notOwns": ["现代文写作", "英语语法", "阅读题法"],
        "counts": {
            "blocks": 152, "words": 30, "translations": 20, "poems": 15,
            "devices": 10, "quiz": 9, "designRefs": 4, "moxie": 64,
        },
        "source": "子台数据/guwen.json", "shell": "子台/古文台.html",
        "status": "文本块待卡片化",
    },
]

card_types = [
    {"id": "concept", "name": "概念卡", "owner": "concept", "families": ["定义", "分类", "关系", "辨析"],
     "required": ["id", "title", "definition", "subject", "boardId", "provenance", "status"]},
    {"id": "lexeme", "name": "词汇卡", "owner": "vocab", "families": ["词条", "词根", "词缀", "音变", "义项"],
     "required": ["id", "lemma", "pos", "senses", "subject", "provenance", "status"]},
    {"id": "rule", "name": "规则卡", "owner": "grammar|experiment", "families": ["语法规则", "实验规范", "安全", "误差"],
     "required": ["id", "title", "rule", "conditions", "counterexample", "provenance", "status"]},
    {"id": "method", "name": "方法卡", "owner": "method", "families": ["触发", "步骤", "边界", "错因", "例证"],
     "required": ["id", "title", "trigger", "steps", "boundary", "failure", "evidenceRefs", "status"]},
    {"id": "model", "name": "模型卡", "owner": "model", "families": ["图像", "公式", "结构", "过程"],
     "required": ["id", "title", "modelType", "conceptRefs", "assumptions", "representation", "sourceLine", "license", "status"]},
    {"id": "text", "name": "文本卡", "owner": "writing|guwen", "families": ["题眼", "结构", "论证", "素材", "骨架", "自查", "实词", "虚词", "句式", "翻译", "意象", "默写"],
     "required": ["id", "title", "textType", "body", "taskType|textId", "provenance", "status"]},
    {"id": "evidence", "name": "证据卡", "owner": "source-station", "families": ["真题", "语料", "实验数据", "冲突"],
     "required": ["id", "title", "evidenceType", "source", "quote", "credibility", "status"]},
    {"id": "index", "name": "索引节点", "owner": "concept", "families": ["板块", "节", "锚点"], "nonCard": True,
     "required": ["id", "title", "parentId", "source", "status"]},
]

chain = {
    "schemaVersion": "knowledge-chain/v1",
    "generatedAt": "2026-12-08",
    "status": "design-audit",
    "name": "解行相应·八阶知识链",
    "oneLine": "义→名→法→型→验→律→文→古；台是视图，型是本体。",
    "levels": [
        {
            "level": 1, "name": "三阶", "meaning": "认知位置",
            "nodes": [
                {"id": "ontology", "name": "本体", "question": "是什么 / 叫什么", "stations": ["concept", "vocab"]},
                {"id": "construction", "name": "建构", "question": "怎么想 / 怎么证 / 怎么表征", "stations": ["method", "model", "experiment"]},
                {"id": "expression", "name": "表达", "question": "怎么读 / 怎么写 / 怎么说", "stations": ["grammar", "writing", "guwen"]},
            ],
        },
        {
            "level": 2, "name": "八阶", "meaning": "认知环节",
            "nodes": [
                {"glyph": "义", "station": "concept", "stage": "本体"},
                {"glyph": "名", "station": "vocab", "stage": "本体"},
                {"glyph": "法", "station": "method", "stage": "建构"},
                {"glyph": "型", "station": "model", "stage": "建构"},
                {"glyph": "验", "station": "experiment", "stage": "建构"},
                {"glyph": "律", "station": "grammar", "stage": "表达"},
                {"glyph": "文", "station": "writing", "stage": "表达"},
                {"glyph": "古", "station": "guwen", "stage": "表达"},
            ],
        },
        {
            "level": 3, "name": "卡族", "meaning": "每台的学习对象",
            "note": "七型是公共骨架；每台在骨架上长自己的卡族。当前数据只有 layer/def 等粗字段，卡族是迁移时补的目标字段。",
        },
    ],
    "stations": stations,
    "cardTypes": card_types,
    "stationTypeMatrix": [
        {"station": "concept", "primary": "concept", "references": ["evidence", "index"], "notOwns": ["method", "text"]},
        {"station": "vocab", "primary": "lexeme", "references": ["evidence"], "notOwns": ["rule", "text"]},
        {"station": "method", "primary": "method", "references": ["concept", "evidence"], "notOwns": ["model", "text"]},
        {"station": "model", "primary": "model", "references": ["concept", "evidence"], "notOwns": ["tool", "bank"]},
        {"station": "experiment", "primary": "experiment", "references": ["rule", "method", "model", "evidence"], "notOwns": ["tool"]},
        {"station": "grammar", "primary": "rule", "references": ["evidence", "text"], "notOwns": ["text/writing"]},
        {"station": "writing", "primary": "text", "references": ["method", "evidence", "rule"], "notOwns": ["rule/grammar"]},
        {"station": "guwen", "primary": "text", "references": ["lexeme", "rule", "evidence"], "notOwns": ["text/writing"]},
    ],
    "boundaries": [
        {"id": "B1", "rule": "台是视图，型是本体；同一张卡可以出现在多台，但只有一个 canonical owner。"},
        {"id": "B2", "rule": "一个事实一个 owner；其他台只引用，不复制正文。"},
        {"id": "B3", "rule": "模型卡归知识；图像/公式的执行器归工具箱。工具只引用 modelId / formulaId。"},
        {"id": "B4", "rule": "公式是符号模型卡；计算器是工具。refOnly=true 只查阅，不计算。"},
        {"id": "B5", "rule": "实验台是复合台：实验卡拥有目的—变量—步骤—现象—结论；术语/误差/安全是规则卡；物理模型是模型卡引用。"},
        {"id": "B6", "rule": "语言题法归方法台/语法台/写作台；概念台不再收 lang 卡。"},
        {"id": "B7", "rule": "法依程式是 AI 生产力与系统工程元层，不入学科知识链；AI 模型/术语加 AI- 命名空间。"},
        {"id": "B8", "rule": "判分、错题、进度归守中致通；八台只呈现知识，不写判分状态。"},
        {"id": "B9", "rule": "无证据不标 verified；候选方法/规则只能标 candidate，并显示判据缺口。"},
    ],
    "audit": {
        "master": {"boards": 43, "cards": 1901, "boardCards": len(board_cards), "unassigned": len(unassigned), "terms": 616, "quiz": 970, "models": 80, "subtables": 8},
        "terms": {"total": len(terms), "exactLink": term_exact, "titleOnly": term_title_only, "unmatched": term_unmatched,
                  "bySubject": dict(Counter(k.split("|", 1)[0] for k in terms))},
        "quiz": {"total": len(quiz), "byType": dict(Counter(q.get("type") for q in quiz)),
                 "boardLinked": sum(1 for q in quiz if q.get("bid")),
                 "unlinked": sum(1 for q in quiz if not q.get("bid"))},
        "unassigned": {"total": len(unassigned), "special": sum(1 for c in unassigned if c.get("board") == "★非概念·视图层清除")},
        "logic": {"chainNodes": logic_chain["counts"]["nodes"], "chainEdges": logic_chain["counts"]["edges"],
                  "chainLevels": [logic_chain["counts"][f"L{i}"] for i in range(1, 6)],
                  "panels": logic_methods["counts"]["panels"], "families": logic_methods["counts"]["families"],
                  "methodCards": logic_methods["counts"]["methodCards"], "workspaceCards": logic_methods["counts"]["workspaceCards"]},
        "concept": {
            "records": 1913, "nonconFalse": 1802, "defTrue": 1060,
            "coreDef": 958, "bodyOnlyCore": 31, "coreTotal": 989,
            "trunk": 532, "frag": 191, "lang": 121,
            "nonconTrue": 111, "specialBoard": 22,
            "repairCandidates": 22, "repairFromConcept": 10, "repairFromIndexOnly": 12,
            "outlineAfterMerge": 532, "triage": 101, "moveOut": 121,
            "uniqueIds": 1956, "sameTitlePending": 2,
        },
        "dualSource": {
            "conceptRecords": 1913, "cardIndexRecords": 1901, "netDifference": 12,
            "overlap": 1858, "conceptOnly": 55, "indexOnly": 43, "realDivergence": 98,
            "conceptOnlyTitleInIndex": 2, "indexOnlyTitleInConcept": 0,
        },
        "language": {"total": 121, "method": 86, "grammar": 10, "writing": 25},
        "method": {"total": 62, "allCandidate": True, "secondary": 59, "physicsMethods": 7, "m4Records": 323},
        "experiment": {"experiments": 74, "terms": 315, "errors": 68, "safety": 33, "details": 70, "physicsModels": 15, "ruleCards": 416},
        "model": {"total": 80, "a": 24, "b": 17, "c": 39, "anchored": 42, "uniqueAnchors": 44, "anchorMemberships": 62, "multiAnchorModels": 18, "primaryAnchors": 33, "cUnanchored": 38, "specific": 65, "resources": 15},
        "formula": {"total": 289, "base": 34, "extra": 255, "math": 126, "physics": 113, "chem": 50, "refOnly": 107, "calc": 182, "conceptNameOverlap": 191, "overlapRate": 0.661},
        "graph": {"presets": 44, "modelsWithCandidate": 15, "aLineMathSameTopic": 9},
        "writing": {"blocks": 48, "academicItems": 72, "totalRecords": 120},
        "guwen": {"blocks": 152},
    },
    "migration": {
        "principle": "先净卡，再排链；不搞大爆炸，不删内容，只做可回滚的搬运与分层。",
        "waves": [
            {"id": "W0", "name": "冻结与审计", "status": "done", "gate": "账目、链、分拣清单可复算"},
            {"id": "W1", "name": "净概念", "status": "next", "gate": "989 core + 22 repair + 532 outline + 191 fragment + 101 triage + 121 move = 1,956；无重复 ID"},
            {"id": "W1.5", "name": "非知识层归位", "status": "pending", "gate": "616 术语有 owner（326 挂卡 / 10 判 / 280 独立）；970 题全归守中致通（84 有 board、886 待补）；10 隔离卡待分；86 逻辑节点归方法/工具；不占知识卡"},
            {"id": "W2", "name": "移语言题法", "status": "pending", "gate": "86 方法 / 10 语法 / 25 写作；与现有卡去重后无同题双卡"},
            {"id": "W3", "name": "拆实验", "status": "pending", "gate": "74 实验卡 + 416 规则卡 + 15 模型引用 + 70 证据附件；无孤儿术语"},
            {"id": "W4", "name": "并模型", "status": "pending", "gate": "44 簇；65 模型卡 + 15 资源；每个模型有 conceptRefs 或 status=unanchored"},
            {"id": "W5", "name": "卡片化语言台", "status": "pending", "gate": "写作 120 + 古文 152 + 词汇 3,876 + 词族 245 全部有 id/type/title/source/status"},
            {"id": "W6", "name": "重建八台", "status": "pending", "gate": "八台按新顺序；计数与账本一致；390px 无溢出；可回滚"},
        ],
    },
}
write_json(os.path.join(INDEX, "knowledge-chain.v1.json"), chain)

summary = {
    "concept": {
        "records": len(cids | iids),
        "core": disp_counts.get("core", 0),
        "repair": disp_counts.get("repair", 0),
        "corePlusRepair": disp_counts.get("core", 0) + disp_counts.get("repair", 0),
        "outline": disp_counts.get("outline", 0),
        "fragment": disp_counts.get("fragment", 0),
        "triage": disp_counts.get("triage", 0),
        "move": disp_counts.get("move", 0),
        "dispositions": dict(disp_counts),
        "targets": dict(target_counts),
        "languageRoutes": dict(lang_counts),
        "dualSource": concept_disposition["totals"],
        "noncon": concept_disposition["nonconBreakdown"],
        "qualityGate": concept_disposition["qualityGate"],
    },
    "models": model_tool["summary"],
    "nonKnowledge": {
        "terms": chain["audit"]["terms"],
        "quiz": chain["audit"]["quiz"],
        "unassigned": chain["audit"]["unassigned"],
        "logic": chain["audit"]["logic"],
    },
    "stations": {s["id"]: s["counts"] for s in stations},
}
write_json(os.path.join(AUDIT, "审计摘要-v1.json"), summary)

print(json.dumps(summary, ensure_ascii=False, indent=2))
print("CSV:", csv_path)
print("chain:", os.path.join(INDEX, "knowledge-chain.v1.json"))
print("concept-disposition:", os.path.join(INDEX, "concept-disposition.v1.json"))
print("model-tool:", os.path.join(INDEX, "model-tool-crosswalk.v1.json"))
