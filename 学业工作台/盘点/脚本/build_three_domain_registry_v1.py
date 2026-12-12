
"""三位模块化总账 v1：只读现有数据，生成模块登记表与分拣清单。"""
from pathlib import Path
import json
import csv
import re
import hashlib
from collections import Counter, OrderedDict

ROOT = Path(r"E:\高中系统工程\产出物\台\学业工作台")
OUT_JSON = ROOT / "content" / "indexes" / "three-domain-modules.v1.json"
OUT_CSV = ROOT / "盘点" / "审计" / "三位模块分拣清单-v1.csv"
OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
OUT_CSV.parent.mkdir(parents=True, exist_ok=True)

def load_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))

def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

workbench = load_json(ROOT / "应用" / "config" / "workbench.json")
chain = load_json(ROOT / "content" / "indexes" / "knowledge-chain.v1.json")
subtables = load_json(ROOT / "content" / "indexes" / "subtables.json")
build_sections = load_json(ROOT / "content" / "build" / "sections.json")
build_tables = load_json(ROOT / "content" / "indexes" / "build-table-index.json")
tool_registry = load_json(ROOT / "content" / "toolbox" / "registry.json")
tool_content = load_json(ROOT / "巧传成范" / "content.json")
moju_text = (ROOT / "巧传成范" / "moju-modules.js").read_text(encoding="utf-8")

T_ORDER = [
    "console", "todo", "pomodoro", "calc", "unit", "formula", "graph",
    "solve", "words", "chem", "password", "text", "ledger", "convert",
    "matrix", "ai", "guide",
]
T_GROUP = {
    "calc": "计算表征", "unit": "计算表征", "formula": "计算表征", "graph": "计算表征",
    "words": "语言文字", "text": "语言文字", "convert": "语言文字",
    "solve": "学习解题", "chem": "学习解题",
    "todo": "事务效率", "pomodoro": "事务效率", "ledger": "事务效率", "password": "事务效率",
    "matrix": "决策智能", "ai": "决策智能",
    "console": "入口帮助", "guide": "入口帮助",
}
T_AI = {
    "console": False, "todo": True, "pomodoro": True, "calc": True, "unit": True,
    "formula": True, "graph": True, "solve": True, "words": True, "chem": True,
    "password": False, "text": True, "ledger": False, "convert": True,
    "matrix": True, "ai": True, "guide": True,
}
T_PERM = {
    "password": ["local-only"],
    "ledger": ["private-local"],
    "ai": ["network", "local-model-optional"],
    "solve": ["user-content"],
}
T_REFS = {
    "calc": ["K-FORMULA", "K-MODEL"],
    "unit": ["K-MODEL"],
    "formula": ["K-FORMULA", "K-CONCEPT"],
    "graph": ["K-MODEL", "K-FORMULA"],
    "solve": ["K-METHOD", "K-MODEL", "K-CONCEPT", "X-PRACTICE"],
    "words": ["K-VOCAB", "K-GRAMMAR"],
    "chem": ["K-EXPERIMENT", "K-CONCEPT", "K-MODEL"],
    "text": ["K-WRITING", "K-GUWEN"],
    "convert": ["K-SOURCE"],
    "matrix": ["K-METHOD", "B-BUILD-ADR"],
    "ai": ["B-META", "B-ASSET-MODEL"],
    "todo": ["X-SHELL"],
    "pomodoro": ["X-SHELL"],
    "ledger": ["X-SHELL"],
    "password": ["X-SHELL"],
    "console": ["X-SHELL"],
    "guide": ["X-SHELL"],
}
T_IO = {
    "console": ("today/plan/pins", "dashboard"),
    "todo": ("task[]", "task[]/progress"),
    "pomodoro": ("minutes/mode", "timer/record"),
    "calc": ("expression/mode", "value/steps"),
    "unit": ("value/from/to", "value/steps"),
    "formula": ("query/select", "formula/detail"),
    "graph": ("preset/params", "plot/table"),
    "solve": ("problemText/mode", "analysis/steps/writing"),
    "words": ("word/sentence", "entry/roots/parse"),
    "chem": ("reaction/type", "reaction/ions/notes"),
    "password": ("length/charset", "password/strength"),
    "text": ("text/operation", "text/stats"),
    "ledger": ("entry/month", "ledger/summary"),
    "convert": ("payload/from/to", "payload/result"),
    "matrix": ("criteria/options/scores", "ranking/weights"),
    "ai": ("prompt/model", "answer/artifacts"),
    "guide": ("query", "steps/shortcuts/checks"),
}

moju_defs = {}
for m in re.finditer(
    r"\{\s*id:\s*'([^']+)'\s*,\s*label:\s*'([^']*)'\s*,\s*group:\s*'([^']*)'\s*,\s*summary:\s*'([^']*)'",
    moju_text,
):
    tid, label, group, summary = m.group(1), m.group(2), m.group(3), m.group(4)
    if tid in T_ORDER and tid not in moju_defs:
        moju_defs[tid] = {"label": label, "group": group, "summary": summary}
assert len(moju_defs) == 17, len(moju_defs)

tool_status = {t["id"]: t.get("status", "active") for t in tool_registry["tools"]}

T_MODULES = []
for i, tid in enumerate(T_ORDER, 1):
    d = moju_defs[tid]
    inp, out = T_IO[tid]
    T_MODULES.append({
        "moduleId": "T-" + tid.upper(),
        "domain": "T",
        "name": d["label"],
        "moduleType": "tool",
        "owner": "T",
        "canonical": True,
        "group": T_GROUP[tid],
        "groupOrder": list(dict.fromkeys(T_GROUP[x] for x in T_ORDER)).index(T_GROUP[tid]) + 1,
        "order": i,
        "source": f"巧传成范/moju-modules.js#{tid}",
        "summary": d["summary"],
        "input": inp,
        "output": out,
        "aiCallable": T_AI[tid],
        "permissions": T_PERM.get(tid, []),
        "refs": T_REFS[tid],
        "status": tool_status.get(tid, "active"),
    })

T_SHELL = {
    "moduleId": "T-SHELL",
    "domain": "T",
    "name": "工具外壳",
    "moduleType": "tool-shell",
    "owner": "T",
    "canonical": True,
    "order": 0,
    "source": "巧传成范/index.html + moju-modules.js",
    "capabilities": ["console", "floating-window", "pin", "tool-router"],
    "refs": ["X-SHELL", "T-CONSOLE"],
    "status": "active",
    "note": "悬浮窗、置顶、固定与 AI 工具路由都是外壳能力，不占 17 个工具名额。",
}

K_TARGET_ORDER = ["concept", "vocab", "method", "model", "experiment", "grammar", "writing", "guwen"]
K_CURRENT_ORDER = [s["id"] for s in sorted(subtables["subtables"], key=lambda x: x["order"])]
K_STATIONS = {s["id"]: s for s in chain["stations"]}
K_VIEWS = {
    "concept": ["全貌", "板块", "同名异义", "关系图", "课标映射", "校验"],
    "vocab": ["词族树", "义项地图", "词根词缀", "覆盖缺口", "词表"],
    "method": ["触发条件", "步骤", "边界", "错因", "例题"],
    "model": ["模型卡", "图像/公式", "锚点", "簇", "未锚定"],
    "experiment": ["目的—变量", "步骤", "现象", "结论", "安全/误差", "证据"],
    "grammar": ["形式", "功能", "例句", "错例", "真题证据", "共享规则"],
    "writing": ["任务", "立意", "结构", "论证", "语言", "检查表"],
    "guwen": ["字词", "句法", "意象", "手法", "背诵", "译文"],
}
K_REFS = {
    "concept": ["K-MASTER", "K-METHOD", "K-MODEL", "T-SOLVE", "X-PRACTICE"],
    "vocab": ["K-MASTER", "K-GRAMMAR", "T-WORDS", "X-PRACTICE"],
    "method": ["K-MASTER", "K-CONCEPT", "K-MODEL", "T-SOLVE", "X-PRACTICE"],
    "model": ["K-MASTER", "K-CONCEPT", "K-FORMULA", "T-GRAPH", "X-PRACTICE"],
    "experiment": ["K-MASTER", "K-MODEL", "K-CONCEPT", "T-CHEM", "X-PRACTICE"],
    "grammar": ["K-MASTER", "K-VOCAB", "K-WRITING", "X-PRACTICE"],
    "writing": ["K-MASTER", "K-METHOD", "K-GRAMMAR", "X-PRACTICE"],
    "guwen": ["K-MASTER", "K-VOCAB", "K-WRITING", "X-PRACTICE"],
}
K_CARDTYPES = {
    "concept": ["concept", "evidence"],
    "vocab": ["lexeme", "evidence"],
    "method": ["method", "concept", "evidence"],
    "model": ["model", "concept", "evidence"],
    "experiment": ["experiment", "rule", "model", "evidence"],
    "grammar": ["rule", "evidence", "text"],
    "writing": ["text", "method", "evidence"],
    "guwen": ["text", "lexeme", "evidence"],
}

master = chain["audit"]["master"]
K_MODULES = [{
    "moduleId": "K-MASTER",
    "domain": "K",
    "name": "解行相应·总台",
    "moduleType": "knowledge-map",
    "owner": "K",
    "canonical": True,
    "order": 0,
    "source": "legacy/解行相应.html",
    "counts": master,
    "views": ["知识全景", "八台入口", "43 板块", "知识地图", "学科门类周期表", "缺口"],
    "refs": ["K-CONCEPT", "K-VOCAB", "K-METHOD", "K-MODEL", "K-FORMULA", "K-EXPERIMENT", "K-GRAMMAR", "K-WRITING", "K-GUWEN", "K-PERIODIC", "K-TERM", "X-PRACTICE"],
    "status": "needs-cleanup",
    "note": "总台统计 1,901 是索引卡，不是净概念卡；净概念 1,011。",
}]

for idx, sid in enumerate(K_TARGET_ORDER, 1):
    s = K_STATIONS[sid]
    old_order = K_CURRENT_ORDER.index(sid) + 1
    K_MODULES.append({
        "moduleId": "K-" + sid.upper(),
        "domain": "K",
        "name": s["name"],
        "moduleType": "knowledge-collection",
        "owner": "K",
        "canonical": True,
        "order": idx,
        "currentOrder": old_order,
        "source": s.get("source"),
        "shell": s.get("shell"),
        "cardTypes": K_CARDTYPES[sid],
        "referenceTypes": s.get("referenceTypes", []),
        "views": K_VIEWS[sid],
        "refs": K_REFS[sid],
        "counts": s.get("counts", {}),
        "status": "needs-cleanup",
        "statusNote": s.get("status"),
        "note": f"当前排第 {old_order}，目标排第 {idx}；台是视图，型是本体。",
    })

K_MODULES.extend([
    {
        "moduleId": "K-FORMULA",
        "domain": "K",
        "name": "公式与二级结论",
        "moduleType": "knowledge-collection",
        "owner": "K",
        "canonical": True,
        "order": 12,
        "parentModule": "K-MODEL",
        "source": "巧传成范/moju-formulas.js（暂存，待迁 K）",
        "counts": chain["audit"]["formula"],
        "views": ["公式卡", "推导", "适用条件", "二级结论", "同名重叠", "计算回链"],
        "refs": ["K-MASTER", "K-MODEL", "K-CONCEPT", "T-CALC", "T-FORMULA"],
        "status": "needs-split",
        "note": "289 条公式/二级结论目前实际寄居在 T 的 moju-formulas.js；K 需要拆出正文，T 保留计算器；191 条与概念卡名称重合（66.1%）。",
    },
    {
        "moduleId": "K-PERIODIC",
        "domain": "K",
        "name": "元素周期表",
        "moduleType": "knowledge-view",
        "owner": "K",
        "canonical": True,
        "order": 9,
        "source": "content/knowledge/periodic-table.json",
        "counts": {"elements": 118},
        "views": ["周期表", "族/周期", "元素详情", "搜索"],
        "refs": ["K-MASTER", "K-CONCEPT", "T-GRAPH"],
        "status": "active",
        "note": "数据与知识视图归 K；渲染器归 T；不另立工具。",
    },
    {
        "moduleId": "K-TERM",
        "domain": "K",
        "name": "学科术语子层",
        "moduleType": "knowledge-sublayer",
        "owner": "K",
        "canonical": True,
        "order": 10,
        "source": "content/knowledge/terms.json",
        "counts": chain["audit"]["terms"],
        "views": ["术语索引", "同名对应", "学科筛选", "无卡术语"],
        "refs": ["K-MASTER", "K-CONCEPT", "K-VOCAB"],
        "status": "needs-cleanup",
        "note": "616 条学科术语；不是 B 的 370 条 AI 术语。",
    },
    {
        "moduleId": "K-SOURCE",
        "domain": "K",
        "name": "教材/真题证据层",
        "moduleType": "evidence-layer",
        "owner": "K",
        "canonical": True,
        "order": 11,
        "source": "content/knowledge/card-index.json + content/knowledge/boards/*.json",
        "counts": {"indexCards": 1901, "boardCards": 1891, "unassigned": 10},
        "views": ["来源", "课标映射", "教材页", "真题证据", "引用"],
        "refs": ["K-MASTER", "K-CONCEPT", "K-GRAMMAR", "K-EXPERIMENT"],
        "status": "active",
        "note": "证据层只提供 provenance；题库主体归 X-PRACTICE。",
    },
])

board_sections = Counter(s["boardId"] for s in build_sections["sections"])
board_tables = Counter(t["boardId"] for t in build_tables["tables"])
board_names = {}
for s in build_sections["sections"]:
    board_names[s["boardId"]] = s["boardName"]

TERM_MODULES = [
    "A 平台与工具", "B 提示词工程", "C Agent 与工作流", "D 模型与算力",
    "E 模型子词典", "F 程序员黑话", "G 基础设施与算力", "H 多模态与 AI 工程",
    "I 机器学习工程", "J 国产大模型与厂商", "K 垂直行业应用", "L 芯片产品线",
]

B_EXISTING = [
    ("B1", "B-META-ECO", "平台与生态", "法式"),
    ("B2", "B-META-COMPARE", "对比与融合", "法式"),
    ("B3", "B-META-TERM", "术语词典", "法式"),
    ("B4", "B-ASSET-ACCESS", "工具与模型接入", "器用"),
    ("B5", "B-META-MODEL", "模型对照分析", "法式"),
    ("B6", "B-BUILD-DECISION", "决策与执行工具箱", "营造"),
    ("B7", "B-BUILD-INSIGHT", "用户洞察与平台改进", "营造"),
]

B_CHILDREN = []
for bid, mid, name, layer in B_EXISTING:
    B_CHILDREN.append({
        "moduleId": mid,
        "name": name,
        "currentBoardId": bid,
        "currentBoardName": board_names.get(bid, name),
        "layer": layer,
        "sections": board_sections.get(bid, 0),
        "tables": board_tables.get(bid, 0),
        "terms": 370 if bid == "B3" else 0,
        "termModules": TERM_MODULES if bid == "B3" else [],
        "source": f"法依程式/AI主题全景.html#{bid}",
        "status": "active",
        "action": "keep-as-reference" if layer == "法式" else ("move-to-registry" if mid == "B-ASSET-ACCESS" else "move-to-build"),
    })

B_META = {
    "moduleId": "B-META",
    "domain": "B",
    "name": "法式·标准与元知识",
    "moduleType": "meta-library",
    "owner": "B",
    "canonical": True,
    "order": 2,
    "defaultTab": False,
    "children": [c for c in B_CHILDREN if c["layer"] == "法式"],
    "refs": ["B-BUILD", "B-ASSET", "K-TERM"],
    "status": "active",
    "note": "现有 7 板块中的 4 个参考板块归此；370 条 AI 术语是建设术语，不是 K 的 616 条学科术语。",
}

B_BUILD = {
    "moduleId": "B-BUILD",
    "domain": "B",
    "name": "营造·建设状态",
    "moduleType": "build-cockpit",
    "owner": "B",
    "canonical": True,
    "order": 1,
    "defaultTab": True,
    "children": [
        c for c in B_CHILDREN if c["layer"] == "营造"
    ] + [
        {"moduleId": "B-BUILD-ARCH", "name": "架构与契约", "layer": "营造", "status": "new", "action": "new", "note": "域—模块—数据—视图—接口契约—依赖图。"},
        {"moduleId": "B-BUILD-VERSION", "name": "版本与发布", "layer": "营造", "status": "new", "action": "new", "note": "版本号、变更、发布包、回滚点、部署状态。"},
        {"moduleId": "B-BUILD-GATE", "name": "质量门禁", "layer": "营造", "status": "new", "action": "new", "note": "P4/探针/几何/内容核验；pass/fail/waived。"},
        {"moduleId": "B-BUILD-ADR", "name": "决策记录", "layer": "营造", "status": "new", "action": "new", "note": "背景—备选—结论—后果—状态；ADR 编号。"},
        {"moduleId": "B-BUILD-RISK", "name": "风险与待办", "layer": "营造", "status": "new", "action": "new", "note": "风险等级、owner、缓解、截止；建设待办。"},
        {"moduleId": "B-BUILD-ROADMAP", "name": "路线图", "layer": "营造", "status": "new", "action": "new", "note": "now/next/later；里程碑与验收。"},
        {"moduleId": "B-BUILD-REVIEW", "name": "复盘与指标", "layer": "营造", "status": "new", "action": "new", "note": "每轮复盘、指标、问题清单、下轮输入。"},
    ],
    "recordTypes": ["decision", "gate", "risk", "roadmap", "review", "metric"],
    "views": ["建设总览", "架构", "版本", "门禁", "决策", "风险", "路线图", "复盘"],
    "refs": ["B-META", "B-ASSET", "T-SHELL", "X-SHELL"],
    "status": "new",
    "note": "首屏默认进入此层；回答‘现在建到哪、下一步做什么、凭什么这么定’。",
}

B_ASSET = {
    "moduleId": "B-ASSET",
    "domain": "B",
    "name": "器用·工具/模型/数据资产",
    "moduleType": "asset-registry",
    "owner": "B",
    "canonical": True,
    "order": 3,
    "defaultTab": False,
    "children": [
        c for c in B_CHILDREN if c["layer"] == "器用"
    ] + [
        {"moduleId": "B-ASSET-TOOL", "name": "工具登记", "layer": "器用", "status": "new", "action": "new", "note": "17 个工具的许可、接入、成本、评测、状态；运行归 T。"},
        {"moduleId": "B-ASSET-MODEL", "name": "模型登记", "layer": "器用", "status": "new", "action": "new", "note": "AI 模型/平台的选型、许可、成本、能力、风险；不是高中学科模型。"},
        {"moduleId": "B-ASSET-DATA", "name": "数据源登记", "layer": "器用", "status": "new", "action": "new", "note": "教材/真题/术语/题库/构建数据的来源、许可、更新、owner。"},
    ],
    "recordTypes": ["asset", "license", "evaluation", "access"],
    "views": ["工具册", "模型册", "数据源册", "许可/成本", "评测状态"],
    "refs": ["B-BUILD", "B-META", "T-SHELL", "K-SOURCE"],
    "status": "new",
    "note": "B 只拥有登记、选型、许可与治理；工具执行界面仍在 T。",
}

X_CROSSCUT = [
    {
        "moduleId": "X-SHELL",
        "domain": "X",
        "name": "守中致通·总装面",
        "moduleType": "product-shell",
        "owner": "X",
        "canonical": True,
        "order": 0,
        "source": "应用/index.html",
        "capabilities": ["home", "nav", "theme", "shortcuts", "pins", "search", "export"],
        "refs": ["K-MASTER", "T-SHELL", "B-BUILD"],
        "status": "active",
        "note": "不是第四位业务；只做总装、导航、主题与跨域调度。",
    },
    {
        "moduleId": "X-PRACTICE",
        "domain": "X",
        "name": "守中致通·练习闭环",
        "moduleType": "practice-loop",
        "owner": "X",
        "canonical": True,
        "order": 1,
        "source": "content/knowledge/quiz.json + 应用/index.html",
        "counts": chain["audit"]["quiz"],
        "capabilities": ["quiz", "grading", "wrongbook", "mastery", "progress"],
        "refs": ["K-MASTER", "K-CONCEPT", "K-METHOD", "T-SOLVE"],
        "status": "active",
        "note": "题库/判分/错题/掌握度/进度归 X；K 的‘练’只是入口，不占知识卡。",
    },
]

RETIRED = [{
    "moduleId": "T-LOGIC",
    "domain": "T",
    "name": "逻辑与思维",
    "moduleType": "tool",
    "owner": "K",
    "canonical": False,
    "status": "moved",
    "previousSource": "巧传成范/content.json#logic + content/toolbox/registry.json#logic",
    "currentOwner": "K-METHOD",
    "note": "M5D8 运行时已移出（moju-modules.js 17 个不含 logic）；content.json、toolbox/registry.json、tool-index.json 仍残留 18 的旧账。",
}]

BOUNDARY_RULES = [
    {"id": "R1", "rule": "一个对象一个 canonical owner；其他域只引用 ID，不复制正文。"},
    {"id": "R2", "rule": "知识正文归 K；执行器归 T；建设元知识/状态/资产登记归 B；练习状态归 X。"},
    {"id": "R3", "rule": "台是视图，型是本体；同一张卡可以出现在多台，但只有一个 owner。"},
    {"id": "R4", "rule": "视图不是工具，工具不是知识；只读交互页不占工具名额。"},
    {"id": "R5", "rule": "AI 术语按用途判定：高中信息/AI 课程与考试归 K；建设/选型/接入归 B。"},
    {"id": "R6", "rule": "题库、判分、错题、掌握度、进度归 X；K 只保留只读入口与引用。"},
    {"id": "R7", "rule": "建设区首屏是当前建设状态，不是 AI 百科目录；法式参考退居第二层。"},
    {"id": "R8", "rule": "每个模块必须有 manifest；UI 从 registry 渲染，不在 HTML 里硬编码顺序。"},
]

BOUNDARY_CASES = [
    {"object": "公式/二级结论", "K": "公式模型卡正文、推导、适用条件", "T": "计算器/公式库执行器", "B": "不拥有正文；只登记外部依赖/许可", "X": "练习引用", "rule": "K 正文 + T 执行 + ID 回链"},
    {"object": "图像模型", "K": "学科模型卡、图像解释、锚点", "T": "图像/函数渲染器", "B": "不拥有", "X": "练习引用", "rule": "K 模型卡 + T 渲染器"},
    {"object": "元素周期表", "K": "118 元素数据、知识视图、元素详情", "T": "渲染/交互引擎", "B": "不拥有", "X": "练习引用", "rule": "K 数据/视图 + T 渲染"},
    {"object": "逻辑与思维", "K": "方法卡、86 节点链、68 方法卡、7 板块视图", "T": "最多只读查看器，不占 17 工具名额", "B": "不拥有", "X": "练习引用", "rule": "K 主拥有；T 不重复"},
    {"object": "题库/判分/错题/进度", "K": "只读入口、题目作为证据的引用", "T": "解题台不拥题库主数据", "B": "不拥有", "X": "970 题主数据、判分、错题、掌握度", "rule": "X 主拥有"},
    {"object": "AI/工程术语", "K": "仅高中信息/AI 课程与考试相关", "T": "不拥有", "B": "370 条建设/选型 AI 术语、12 词类", "X": "不拥有", "rule": "按用途判定"},
    {"object": "工具", "K": "不拥有工具本体；可有使用教程", "T": "工具本体、运行结果、悬浮窗", "B": "工具登记、许可、成本、评测、选型", "X": "调用", "rule": "T 运行 + B 治理"},
    {"object": "AI 模型/平台", "K": "学科模型卡，不是 AI 模型", "T": "运行时/AI 工坊", "B": "AI 模型/平台登记、选型、许可", "X": "不拥有", "rule": "B 资产 + T 运行"},
    {"object": "版本/门禁/ADR/风险", "K": "不拥有", "T": "不拥有", "B": "主数据", "X": "不拥有", "rule": "B 主拥有"},
]

AUDIT_FINDINGS = [
    {"id": "F1", "domain": "K", "finding": "workbench 写‘概念卡 1,901’，实际 1,901 是索引卡（1,891 板块卡 + 10 隔离卡）；概念记录 1,913，净概念 1,011。", "fix": "统计拆成‘索引卡/净概念/板块/术语’，入口只读 registry。"},
    {"id": "F2", "domain": "K", "finding": "subtables 仍是旧顺序（词汇→语法→方法→实验→模型→概念→写作→古文），概念排第 6；旧统计‘概念 1,802’。", "fix": "按 义→名→法→型→验→律→文→古 重排；统计改净账。"},
    {"id": "F3", "domain": "T", "finding": "运行时 17 个工具（moju-modules.js 无 logic）；content.json / toolbox/registry.json / tool-index.json 仍是 18 个（含 logic）；workbench 又写 17。", "fix": "以运行时 17 为 canonical；logic 标记 moved 到 K-METHOD；清理三份旧索引。"},
    {"id": "F4", "domain": "T", "finding": "工具分组有三套口径：workbench 6 类（含悬浮）、registry 7 组（含 logic）、moju 13 个内部 group。", "fix": "统一为 6 个动作组：计算表征/语言文字/学习解题/事务效率/决策智能/入口帮助；悬浮归外壳。"},
    {"id": "F5", "domain": "B", "finding": "workbench 写 6 个建设阶段（采集/定义/质检/发布/工具建设/元知识），页面实际是 7 个主题板块；只有工具建设/元知识能对上。", "fix": "6 阶段落到 B-BUILD 的操作记录；7 板块按 法式/器用/营造 重排。"},
    {"id": "F6", "domain": "B", "finding": "workbench 写‘12 个产品模块’，但页面上的 12 是术语词典的 12 个词类模块（A–L）；实际建设板块 7 个、52 节、64 表。", "fix": "统计改为 7 板块/52 节/64 表/370 术语/12 词类；12 不再叫产品模块。"},
    {"id": "F7", "domain": "B", "finding": "64 张表全部 status=title-extracted、verifiedAt 全空；12 张 decisionKey，7 张高波动；页面没有把质量状态当建设状态展示。", "fix": "把 build-table-index 升为‘法式内容质量台账’，在 B-BUILD 显示 verified/decisionKey/volatility。"},
    {"id": "F8", "domain": "B", "finding": "建设区实际是‘AI 主题全景书’：有平台/术语/模型/选型，但没有当前版本、模块 owner、接口契约、门禁、ADR、风险、路线图。", "fix": "拆 法式/营造/器用；首屏默认营造；现有 7 板块降为法式参考层。"},
    {"id": "F9", "domain": "K/T", "finding": "289 条公式/二级结论只在 T 的 moju-formulas.js，K 的公式卡没有独立数据源；191 条与概念卡名称重合（66.1%）。", "fix": "新建 K-FORMULA，从 T 拆出公式正文；T 保留计算器/公式库执行器，只引用 formulaId。"},
]

SUMMARY = {
    "K": {"modules": len(K_MODULES), "tables": 8, "boards": master["boards"], "indexCards": master["cards"], "netConcepts": K_STATIONS["concept"]["counts"]["corePlusRepair"], "terms": master["terms"], "models": master["models"]},
    "T": {"canonicalTools": len(T_MODULES), "shell": 1, "groups": 6, "formulas": chain["audit"]["formula"]["total"], "graphPresets": chain["audit"]["graph"]["presets"]},
    "B": {"boards": 7, "sections": build_sections["total"], "tables": build_tables["total"], "verifiedTables": 0, "decisionTables": sum(1 for t in build_tables["tables"] if t.get("decisionKey")), "highVolatility": sum(1 for t in build_tables["tables"] if t.get("volatility") == "high"), "terms": 370, "termModules": 12},
    "X": {"practiceQuestions": chain["audit"]["quiz"]["total"]},
    "retired": len(RETIRED),
}

registry = OrderedDict([
    ("schemaVersion", "three-domain-modules/v1"),
    ("generatedAt", "2026-12-08"),
    ("status", "design-audit"),
    ("product", {
        "name": workbench["product"]["name"],
        "displayName": workbench["product"]["displayName"],
        "version": workbench["product"]["version"],
        "stage": workbench["product"]["stage"],
        "description": workbench["product"]["description"],
        "principle": workbench["product"]["principle"],
    }),
    ("oneLine", "域是视图，模块是 owner，卡/工具/记录是本体；一个对象一个 canonical owner。"),
    ("layerModel", [
        {"level": 0, "name": "总装面", "meaning": "守中致通：首页、导航、主题、练习闭环；不是第四位业务。"},
        {"level": 1, "name": "域", "meaning": "K 知识库 / T 工具箱 / B 建设区。"},
        {"level": 2, "name": "模块群", "meaning": "K 八阶；T 六动作组；B 法式/营造/器用。"},
        {"level": 3, "name": "模块", "meaning": "台 / 工具 / 记录集；有 manifest、owner、status、version。"},
        {"level": 4, "name": "本体", "meaning": "知识卡 / 工具运行 / 建设记录。"},
    ]),
    ("domains", [
        {"id": "K", "name": "解行相应", "role": "知识库·学什么", "entry": "../legacy/解行相应.html", "modules": K_MODULES},
        {"id": "T", "name": "巧传成范", "role": "工具箱·怎么做", "entry": "../巧传成范/index.html", "shell": T_SHELL, "tools": T_MODULES},
        {"id": "B", "name": "法依程式", "role": "建设区·怎么建", "entry": "../法依程式/AI主题全景.html", "defaultTab": "B-BUILD", "tabs": [B_BUILD, B_META, B_ASSET], "existingBoards": B_CHILDREN},
    ]),
    ("crosscut", X_CROSSCUT),
    ("retired", RETIRED),
    ("stats", SUMMARY),
    ("boundaryRules", BOUNDARY_RULES),
    ("boundaryCases", BOUNDARY_CASES),
    ("auditFindings", AUDIT_FINDINGS),
])

OUT_JSON.write_text(json.dumps(registry, ensure_ascii=False, indent=2), encoding="utf-8")

rows = []
rows.append({"domain": "K", "moduleId": "K-MASTER", "name": "解行相应·总台", "moduleType": "knowledge-map", "currentSource": "legacy/解行相应.html", "currentState": "1,901 索引卡 / 43 板块 / 8 台", "action": "keep", "targetModule": "K-MASTER", "canonicalOwner": "K", "note": "统计口径改为索引卡/净概念分列"})
for sid in K_CURRENT_ORDER:
    s = K_STATIONS[sid]
    target_order = K_TARGET_ORDER.index(sid) + 1
    rows.append({"domain": "K", "moduleId": "K-" + sid.upper(), "name": s["name"], "moduleType": "knowledge-collection", "currentSource": s.get("source", ""), "currentState": s.get("status", ""), "action": {"concept": "clean", "vocab": "cardize", "method": "judge", "experiment": "split", "model": "cluster", "grammar": "cardize", "writing": "cardize", "guwen": "cardize"}[sid], "targetModule": "K-" + sid.upper(), "canonicalOwner": "K", "note": f"当前第 {K_CURRENT_ORDER.index(sid)+1}，目标第 {target_order}"})
rows.append({"domain": "K", "moduleId": "K-FORMULA", "name": "公式与二级结论", "moduleType": "knowledge-collection", "currentSource": "巧传成范/moju-formulas.js（暂存）", "currentState": "289 条；191 条与概念卡同名（66.1%）", "action": "split-from-T", "targetModule": "K-FORMULA", "canonicalOwner": "K", "note": "K 拥有公式正文；T 保留计算器"})
rows.append({"domain": "K", "moduleId": "K-PERIODIC", "name": "元素周期表", "moduleType": "knowledge-view", "currentSource": "content/knowledge/periodic-table.json", "currentState": "118 元素", "action": "keep", "targetModule": "K-PERIODIC", "canonicalOwner": "K", "note": "数据/视图归 K，渲染归 T"})
rows.append({"domain": "K", "moduleId": "K-TERM", "name": "学科术语子层", "moduleType": "knowledge-sublayer", "currentSource": "content/knowledge/terms.json", "currentState": "616 条（326 exact / 10 title-only / 280 unmatched）", "action": "attach", "targetModule": "K-TERM", "canonicalOwner": "K", "note": "不是 B 的 370 条 AI 术语"})
rows.append({"domain": "K", "moduleId": "K-SOURCE", "name": "教材/真题证据层", "moduleType": "evidence-layer", "currentSource": "content/knowledge/card-index.json + boards/*.json", "currentState": "1,901 索引卡 / 10 隔离", "action": "keep", "targetModule": "K-SOURCE", "canonicalOwner": "K", "note": "只提供 provenance；题库归 X"})
rows.append({"domain": "T", "moduleId": "T-SHELL", "name": "工具外壳", "moduleType": "tool-shell", "currentSource": "巧传成范/index.html", "currentState": "控制台/悬浮窗/固定", "action": "keep", "targetModule": "T-SHELL", "canonicalOwner": "T", "note": "悬浮不是功能组"})
for t in T_MODULES:
    rows.append({"domain": "T", "moduleId": t["moduleId"], "name": t["name"], "moduleType": "tool", "currentSource": t["source"], "currentState": t["status"], "action": "wrap", "targetModule": t["moduleId"], "canonicalOwner": "T", "note": f"组：{t['group']}；AI 可调用：{t['aiCallable']}"})
for c in B_CHILDREN:
    rows.append({"domain": "B", "moduleId": c["moduleId"], "name": c["name"], "moduleType": "existing-board", "currentSource": c["source"], "currentState": f"{c['sections']} 节 / {c['tables']} 表" + (f" / {c['terms']} 术语" if c["terms"] else ""), "action": c["action"], "targetModule": c["moduleId"] if c["layer"] != "法式" else "B-META", "canonicalOwner": "B", "note": f"归{c['layer']}"})
for mid, name, typ, action in [
    ("B-META", "法式·标准与元知识", "meta-library", "new"),
    ("B-BUILD", "营造·建设状态", "build-cockpit", "new"),
    ("B-ASSET", "器用·工具/模型/数据资产", "asset-registry", "new"),
    ("B-BUILD-ARCH", "架构与契约", "build-record", "new"),
    ("B-BUILD-VERSION", "版本与发布", "build-record", "new"),
    ("B-BUILD-GATE", "质量门禁", "build-record", "new"),
    ("B-BUILD-ADR", "决策记录", "build-record", "new"),
    ("B-BUILD-RISK", "风险与待办", "build-record", "new"),
    ("B-BUILD-ROADMAP", "路线图", "build-record", "new"),
    ("B-BUILD-REVIEW", "复盘与指标", "build-record", "new"),
    ("B-ASSET-TOOL", "工具登记", "asset-record", "new"),
    ("B-ASSET-MODEL", "模型登记", "asset-record", "new"),
    ("B-ASSET-DATA", "数据源登记", "asset-record", "new"),
]:
    rows.append({"domain": "B", "moduleId": mid, "name": name, "moduleType": typ, "currentSource": "待建", "currentState": "new", "action": action, "targetModule": mid, "canonicalOwner": "B", "note": "建设区重构新增"})
rows.append({"domain": "X", "moduleId": "X-SHELL", "name": "守中致通·总装面", "moduleType": "product-shell", "currentSource": "应用/index.html", "currentState": "active", "action": "keep", "targetModule": "X-SHELL", "canonicalOwner": "X", "note": "不是第四位业务"})
rows.append({"domain": "X", "moduleId": "X-PRACTICE", "name": "守中致通·练习闭环", "moduleType": "practice-loop", "currentSource": "content/knowledge/quiz.json", "currentState": "970 题", "action": "upcollect", "targetModule": "X-PRACTICE", "canonicalOwner": "X", "note": "题库/判分/错题/进度归 X"})
rows.append({"domain": "T", "moduleId": "T-LOGIC", "name": "逻辑与思维", "moduleType": "tool", "currentSource": "巧传成范/content.json#logic + content/toolbox/registry.json#logic", "currentState": "content 18 / 运行时 17", "action": "retire", "targetModule": "K-METHOD", "canonicalOwner": "K", "note": "运行时已移出；旧索引残留"})

fieldnames = ["domain", "moduleId", "name", "moduleType", "currentSource", "currentState", "action", "targetModule", "canonicalOwner", "note"]
with open(OUT_CSV, "w", encoding="utf-8-sig", newline="") as f:
    w = csv.DictWriter(f, fieldnames=fieldnames)
    w.writeheader()
    w.writerows(rows)

print("WROTE", OUT_JSON, OUT_JSON.stat().st_size, sha256(OUT_JSON))
print("WROTE", OUT_CSV, OUT_CSV.stat().st_size, sha256(OUT_CSV))
print("ROWS", len(rows))
print("SUMMARY", json.dumps(SUMMARY, ensure_ascii=False))
