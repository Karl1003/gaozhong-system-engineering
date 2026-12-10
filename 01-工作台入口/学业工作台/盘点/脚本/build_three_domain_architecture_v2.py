

from __future__ import annotations

import csv
import json
from datetime import date
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional

BASE = Path(r"E:\高中系统工程\产出物\台\学业工作台")
V1_PATH = BASE / "content" / "indexes" / "three-domain-modules.v1.json"
OUT_JSON = BASE / "content" / "indexes" / "three-domain-architecture.v2.json"
OUT_CSV = BASE / "盘点" / "审计" / "三位架构模块清单-v2.csv"

def load_v1() -> Dict[str, Any]:
    with V1_PATH.open("r", encoding="utf-8") as f:
        return json.load(f)

def load_product() -> Dict[str, Any]:
    workbench = json.loads((BASE / "应用" / "config" / "workbench.json").read_text(encoding="utf-8"))
    version = (BASE / "应用" / "VERSION").read_text(encoding="utf-8").strip()
    return {**workbench["product"], "version": version, "displayVersion": "v" + version.split("-")[0]}

def by_id(items: Iterable[Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
    return {x["moduleId"]: x for x in items}

def pick(src: Dict[str, Any], key: str, default: Any = None) -> Any:
    return src.get(key, default)

def k_module(
    mid: str,
    src: Dict[str, Any],
    group: str,
    order: int,
    platform_order: Optional[int],
    objects: List[str],
    inputs: List[str],
    outputs: List[str],
    interfaces: List[str],
    maturity: str,
) -> Dict[str, Any]:
    return {
        "moduleId": mid,
        "domain": "K",
        "layer": "business",
        "group": group,
        "name": src["name"],
        "moduleType": src["moduleType"],
        "owner": "K",
        "canonical": True,
        "order": order,
        "platformOrder": platform_order,
        "source": src.get("source", ""),
        "objects": objects,
        "inputs": inputs,
        "outputs": outputs,
        "interfaces": interfaces,
        "refs": src.get("refs", []),
        "status": src.get("status", "active"),
        "maturity": maturity,
        "views": src.get("views", []),
        "counts": src.get("counts", {}),
        "note": src.get("note", ""),
    }

def t_module(src: Dict[str, Any], maturity: str) -> Dict[str, Any]:
    return {
        "moduleId": src["moduleId"],
        "domain": "T",
        "layer": "business",
        "group": src.get("group", "未分组"),
        "groupOrder": src.get("groupOrder", 99),
        "name": src["name"],
        "moduleType": src["moduleType"],
        "owner": "T",
        "canonical": True,
        "order": src.get("order", 99),
        "source": src.get("source", ""),
        "summary": src.get("summary", ""),
        "objects": ["T-Tool", "T-Run", "T-Artifact"],
        "inputs": [src.get("input", "")],
        "outputs": [src.get("output", "")],
        "interfaces": ["T.getTool(id)", "T.runTool(id,input,ctx)"],
        "refs": src.get("refs", []),
        "aiCallable": src.get("aiCallable", False),
        "permissions": src.get("permissions", []),
        "status": src.get("status", "active"),
        "maturity": maturity,
    }

def b_pane(
    mid: str,
    tab: str,
    name: str,
    order: int,
    question: str,
    legacy: List[str],
    objects: List[str],
    views: List[str],
    maturity: str,
    note: str,
) -> Dict[str, Any]:
    return {
        "moduleId": mid,
        "domain": "B",
        "layer": "business",
        "group": tab,
        "name": name,
        "moduleType": "build-pane",
        "owner": "B",
        "canonical": True,
        "order": order,
        "question": question,
        "legacyModuleIds": legacy,
        "objects": objects,
        "inputs": ["B-Record", "B-Asset", "T-Run", "K-Card"],
        "outputs": ["B-View", "B-Status", "B-Decision"],
        "interfaces": ["B.listRecords(type)", "B.getRecord(id)", "B.getStatus()"],
        "refs": ["B-BUILD", "B-META", "B-ASSET", "T-SHELL", "K-SOURCE"],
        "status": "new",
        "maturity": maturity,
        "views": views,
        "note": note,
    }

def main() -> None:
    v1 = load_v1()
    k = by_id(v1["domains"][0]["modules"])
    t = by_id(v1["domains"][1]["tools"])
    b_existing = by_id(v1["domains"][2]["existingBoards"])
    t_shell_src = v1["domains"][1]["shell"]

    k_groups = [
        {"id": "K-CORE", "name": "总台", "order": 0, "role": "入口、全貌、导航"},
        {"id": "K-ONT", "name": "本体群", "order": 1, "role": "概念、词汇、术语"},
        {"id": "K-METHOD", "name": "方法群", "order": 2, "role": "方法、模型、公式"},
        {"id": "K-EXP", "name": "实验群", "order": 3, "role": "实验、证据"},
        {"id": "K-LANG", "name": "表达群", "order": 4, "role": "语法、写作、古文"},
        {"id": "K-VIEW", "name": "视图群", "order": 5, "role": "周期表等知识视图"},
    ]

    k_specs = [
        (
            "K-MASTER", "K-CORE", 0, None,
            ["K-View", "K-Index"],
            ["boardId", "query"],
            ["master-view", "platform-list", "gap-report"],
            ["K.getMaster()", "K.listPlatforms()", "K.search(query)"],
            "L3",
        ),
        (
            "K-CONCEPT", "K-ONT", 1, 1,
            ["K-Card:concept", "K-Evidence"],
            ["source", "boardId", "query"],
            ["concept-card", "board-view", "relation-view"],
            ["K.getCard(id)", "K.listCards(boardId)", "K.search(query)"],
            "L3",
        ),
        (
            "K-VOCAB", "K-ONT", 2, 2,
            ["K-Card:lexeme", "K-Evidence"],
            ["word", "root", "query"],
            ["lexeme-card", "word-family-view", "coverage-view"],
            ["K.getLexeme(id)", "K.search(query)"],
            "L3",
        ),
        (
            "K-TERM", "K-ONT", 3, None,
            ["K-Term", "K-Card:concept"],
            ["term", "subject"],
            ["term-index", "term-link-view"],
            ["K.getTerm(id)", "K.searchTerm(query)"],
            "L2",
        ),
        (
            "K-METHOD", "K-METHOD", 1, 3,
            ["K-Card:method", "K-Card:concept", "K-Evidence"],
            ["source", "methodId", "query"],
            ["method-card", "trigger-view", "boundary-view"],
            ["K.getMethod(id)", "K.search(query)"],
            "L3",
        ),
        (
            "K-MODEL", "K-METHOD", 2, 4,
            ["K-Card:model", "K-Card:concept", "K-Evidence"],
            ["modelId", "anchorId"],
            ["model-card", "anchor-view", "cluster-view"],
            ["K.getModel(id)", "K.listModels(anchorId)"],
            "L3",
        ),
        (
            "K-FORMULA", "K-METHOD", 3, None,
            ["K-Card:formula", "K-Card:model"],
            ["formulaId", "subject"],
            ["formula-card", "derivation-view", "applicability-view"],
            ["K.getFormula(id)", "K.searchFormula(query)"],
            "L2",
        ),
        (
            "K-EXPERIMENT", "K-EXP", 1, 5,
            ["K-Card:experiment", "K-Card:rule", "K-Evidence"],
            ["experimentId", "subject"],
            ["experiment-card", "procedure-view", "safety-view"],
            ["K.getExperiment(id)", "K.listExperiments(subject)"],
            "L3",
        ),
        (
            "K-SOURCE", "K-EXP", 2, None,
            ["K-Source", "K-Evidence", "K-Index"],
            ["sourceId", "boardId", "locator"],
            ["source-card", "citation-view", "coverage-view"],
            ["K.getSource(id)", "K.getEvidence(id)"],
            "L3",
        ),
        (
            "K-GRAMMAR", "K-LANG", 1, 6,
            ["K-Card:rule", "K-Card:text", "K-Evidence"],
            ["ruleId", "examId"],
            ["rule-card", "exam-evidence-view", "shared-rule-view"],
            ["K.getRule(id)", "K.listRules()"],
            "L2",
        ),
        (
            "K-WRITING", "K-LANG", 2, 7,
            ["K-Card:text", "K-Card:method", "K-Evidence"],
            ["taskType", "prompt"],
            ["writing-card", "structure-view", "checklist-view"],
            ["K.getWriting(id)", "K.listWriting(taskType)"],
            "L2",
        ),
        (
            "K-GUWEN", "K-LANG", 3, 8,
            ["K-Card:text", "K-Card:lexeme", "K-Evidence"],
            ["textId", "word"],
            ["guwen-card", "lexeme-view", "translation-view"],
            ["K.getGuwen(id)", "K.searchGuwen(query)"],
            "L2",
        ),
        (
            "K-PERIODIC", "K-VIEW", 1, None,
            ["K-View", "K-Index"],
            ["element", "group"],
            ["periodic-view", "element-detail"],
            ["K.getPeriodic(element)"],
            "L4",
        ),
    ]

    k_modules: List[Dict[str, Any]] = []
    for mid, group, order, platform_order, objects, inputs, outputs, interfaces, maturity in k_specs:
        k_modules.append(
            k_module(
                mid, k[mid], group, order, platform_order,
                objects, inputs, outputs, interfaces, maturity,
            )
        )

    t_modules: List[Dict[str, Any]] = []
    t_shell = {
        "moduleId": "T-SHELL",
        "domain": "T",
        "layer": "business",
        "group": "外壳",
        "groupOrder": 0,
        "name": "工具外壳",
        "moduleType": "tool-shell",
        "owner": "T",
        "canonical": True,
        "order": 0,
        "source": t_shell_src.get("source", ""),
        "summary": "面板、悬浮窗、置顶、固定、路由；不占 17 个工具名额。",
        "objects": ["T-Run", "T-Artifact"],
        "inputs": ["intent", "toolId"],
        "outputs": ["tool-panel", "floating-window", "route"],
        "interfaces": ["T.listTools(intent)", "T.getTool(id)"],
        "refs": ["X-SHELL", "T-CONSOLE"],
        "aiCallable": False,
        "permissions": ["ui"],
        "status": "active",
        "maturity": "L4",
    }
    t_modules.append(t_shell)
    for tool in v1["domains"][1]["tools"]:
        maturity = "L4" if tool.get("status") == "active" else "L3"
        t_modules.append(t_module(tool, maturity))

    b_tabs = [
        {
            "moduleId": "B-BUILD",
            "name": "营造",
            "order": 1,
            "defaultTab": True,
            "question": "现在建到哪？下一步做什么？凭什么这么定？",
            "role": "建设状态、变更、验收",
        },
        {
            "moduleId": "B-META",
            "name": "法式",
            "order": 2,
            "defaultTab": False,
            "question": "什么是对的？有什么先例？",
            "role": "标准、参考、术语",
        },
        {
            "moduleId": "B-ASSET",
            "name": "器用",
            "order": 3,
            "defaultTab": False,
            "question": "我们用什么？许可、成本、评测如何？",
            "role": "工具、模型、数据资产",
        },
    ]

    b_panes = [
        b_pane(
            "B-BUILD-STATUS", "B-BUILD", "现状", 1,
            "版本、模块、健康、内容债现在是什么状态？",
            ["B0"],
            ["B-Record:metric", "B-Status"],
            ["建设总览", "版本/门禁", "模块健康", "内容债"],
            "L1",
            "首屏默认面板；先回答‘现在建到哪’。",
        ),
        b_pane(
            "B-BUILD-CHANGE", "B-BUILD", "变更", 2,
            "有哪些决策、风险、路线图和待办？",
            ["B6", "B7"],
            ["B-Record:decision", "B-Record:risk", "B-Record:roadmap", "B-Record:insight"],
            ["决策记录", "风险与待办", "路线图", "用户洞察"],
            "L1",
            "B6 决策表与 B7 洞察重排到此；计算动作仍回 T。",
        ),
        b_pane(
            "B-BUILD-GATE", "B-BUILD", "验收", 3,
            "这一轮凭什么算通过？失败怎么回滚？",
            ["B7"],
            ["B-Record:gate", "B-Record:review", "B-Record:metric"],
            ["质量门禁", "复盘", "指标", "回滚点"],
            "L1",
            "P4/探针/几何/内容核验统一落这里。",
        ),
        b_pane(
            "B-META-STANDARD", "B-META", "标准", 1,
            "我们的原则、契约、模式是什么？",
            ["B2"],
            ["B-Record:standard", "B-Record:pattern"],
            ["原则", "契约", "模式", "命名"],
            "L1",
            "把‘什么是对的’写成可引用标准，不写成长篇散文。",
        ),
        b_pane(
            "B-META-REFERENCE", "B-META", "参考", 2,
            "平台、生态、模型对照有哪些先例？",
            ["B1", "B2", "B5"],
            ["B-Record:reference", "B-Asset:model"],
            ["平台生态", "对比融合", "模型对照", "选型方法"],
            "L2",
            "B1/B2/B5 保留为参考层；价格/状态归器用，方法归法式。",
        ),
        b_pane(
            "B-META-TERM", "B-META", "词典", 3,
            "AI/工程术语怎么统一说法？",
            ["B3"],
            ["B-Record:term", "B-Asset:term"],
            ["370 术语", "12 词类", "术语详情", "引用"],
            "L2",
            "与 K 的 616 条学科术语分开；标题必须带‘AI/工程’限定。",
        ),
        b_pane(
            "B-ASSET-TOOL", "B-ASSET", "工具册", 1,
            "17 个工具谁许可、谁维护、成本多少、评测如何？",
            ["B4"],
            ["B-Asset:tool", "B-Record:evaluation"],
            ["工具登记", "许可/成本", "评测", "健康"],
            "L1",
            "只登记治理信息；运行界面和实现归 T。",
        ),
        b_pane(
            "B-ASSET-MODEL", "B-ASSET", "模型册", 2,
            "AI 模型/平台怎么选、怎么接、风险是什么？",
            ["B4", "B5"],
            ["B-Asset:model", "B-Record:access"],
            ["模型登记", "接入方式", "成本", "风险"],
            "L1",
            "不是 K 的 80 件学科模型；两套命名空间。",
        ),
        b_pane(
            "B-ASSET-DATA", "B-ASSET", "数据册", 3,
            "教材/真题/术语/题库/构建数据从哪来、能不能用？",
            ["B4"],
            ["B-Asset:data", "B-Record:license"],
            ["数据源", "许可", "更新", "owner"],
            "L1",
            "数据源登记；题库主数据仍归 X-PRACTICE。",
        ),
    ]

    b_legacy_map = {
        "B0": ["B-BUILD-STATUS"],
        "B1": ["B-META-REFERENCE"],
        "B2": ["B-META-REFERENCE", "B-META-STANDARD"],
        "B3": ["B-META-TERM"],
        "B4": ["B-ASSET-TOOL", "B-ASSET-MODEL", "B-ASSET-DATA"],
        "B5": ["B-META-REFERENCE", "B-ASSET-MODEL"],
        "B6": ["B-BUILD-CHANGE"],
        "B7": ["B-BUILD-CHANGE", "B-BUILD-GATE"],
    }

    b_stats = {
        "tabs": 3,
        "panes": 9,
        "legacyBoards": 7,
        "sections": 52,
        "tables": 64,
        "terms": 370,
        "termClasses": 12,
        "verifiedTables": 0,
        "decisionKey": 12,
        "highVolatility": 7,
        "mediumVolatility": 14,
        "unknownVolatility": 43,
        "priority": {"P0": 14, "P1": 40, "P2": 10},
        "defaultTab": "B-BUILD",
    }

    b_objects = [
        {
            "objectType": "B-Record",
            "owner": "B",
            "subtypes": ["standard", "decision", "gate", "risk", "roadmap", "review", "metric", "insight", "term", "reference", "pattern"],
            "bodyFields": ["context", "alternatives", "decision", "consequences", "evidence"],
            "idPrefix": "B-",
        },
        {
            "objectType": "B-Asset",
            "owner": "B",
            "subtypes": ["tool", "model", "data", "term"],
            "bodyFields": ["license", "cost", "access", "evaluation", "status"],
            "idPrefix": "BA-",
        },
    ]

    x_modules = [
        {
            "moduleId": "X-SHELL",
            "domain": "X",
            "layer": "experience",
            "group": "总装面",
            "name": "守中致通·壳",
            "moduleType": "assembly-shell",
            "owner": "X",
            "canonical": True,
            "order": 1,
            "source": "应用/config/workbench.json + 应用/index.html",
            "objects": ["X-View"],
            "uiState": ["X-Shortcut", "X-Pin", "X-Theme"],
            "inputs": ["route", "query", "theme"],
            "outputs": ["navigation", "search-result", "shortcut", "health"],
            "interfaces": ["X.navigate(route)", "X.search(query)", "X.pin(objectId)", "X.getHealth()"],
            "refs": ["K-MASTER", "T-SHELL", "B-BUILD", "X-PRACTICE"],
            "status": "active",
            "maturity": "L4",
            "note": "只做导航、搜索、主题、快捷方式、健康；不拥任何正文。",
        },
        {
            "moduleId": "X-PRACTICE",
            "domain": "X",
            "layer": "experience",
            "group": "练习闭环",
            "name": "练习与掌握",
            "moduleType": "practice-loop",
            "owner": "X",
            "canonical": True,
            "order": 2,
            "source": "content/knowledge/quiz + 应用/runtime",
            "objects": ["X-Question", "X-Attempt", "X-WrongItem", "X-Mastery", "X-Progress"],
            "inputs": ["questionId", "answer", "filter"],
            "outputs": ["grade", "wrongbook", "mastery", "progress", "recommendation"],
            "interfaces": ["X.startPractice(filter)", "X.submitAttempt(attempt)", "X.getWrongbook()", "X.getMastery()", "X.getProgress()"],
            "refs": ["K-CONCEPT", "K-METHOD", "K-MODEL", "T-SOLVE"],
            "status": "active",
            "maturity": "L4",
            "note": "970 题主数据、判分、错题、掌握度、进度归此；K 只保留只读入口。",
        },
    ]

    x_stats = {
        "products": 3,
        "shell": 1,
        "practice": 1,
        "questions": 970,
        "singleChoice": 487,
        "judgment": 399,
        "classification": 56,
        "subjective": 28,
        "withBoard": 84,
        "withoutBoard": 886,
    }

    s_modules = [
        {
            "moduleId": "S-STORE",
            "name": "源仓",
            "moduleType": "source-store",
            "role": "content/ 下的 JSON/MD 事实源；唯一可写正文",
            "objects": ["S-Manifest", "K-Card", "T-Run", "B-Record", "X-Attempt"],
            "interfaces": ["S.read(id)", "S.writeViaOwner(id, patch)"],
            "status": "active",
            "maturity": "L3",
        },
        {
            "moduleId": "S-INDEX",
            "name": "索引",
            "moduleType": "index-service",
            "role": "搜索、板块、工具、建设表、题库索引；可重建，不是事实源",
            "objects": ["S-Manifest", "S-Index"],
            "interfaces": ["S.rebuildIndex()", "S.search(query)"],
            "status": "active",
            "maturity": "L2",
        },
        {
            "moduleId": "S-BUILD",
            "name": "构建",
            "moduleType": "build-pipeline",
            "role": "校验 → 打包 → 生成单文件/静态产物 → 门禁",
            "objects": ["S-Manifest", "S-Snapshot"],
            "interfaces": ["S.validate()", "S.build()", "S.gate()"],
            "status": "active",
            "maturity": "L3",
        },
        {
            "moduleId": "S-RUNTIME",
            "name": "运行时",
            "moduleType": "runtime",
            "role": "本地浏览器、悬浮窗、工具执行、离线数据加载",
            "objects": ["S-Event", "T-Run"],
            "interfaces": ["S.runtimeInfo()", "S.dispatch(command)"],
            "status": "active",
            "maturity": "L3",
        },
        {
            "moduleId": "S-OBS",
            "name": "观测",
            "moduleType": "observability",
            "role": "健康探针、门禁结果、错误日志、性能与内容债指标",
            "objects": ["S-Event", "S-Snapshot", "B-Record:metric"],
            "interfaces": ["S.health()", "S.log(event)", "S.snapshot()"],
            "status": "partial",
            "maturity": "L2",
        },
    ]

    for _module in s_modules:
        _module.setdefault("domain", "S")
        _module.setdefault("owner", "S")

    object_types = [
        {
            "objectType": "K-Card",
            "owner": "K",
            "subtypes": ["concept", "lexeme", "rule", "method", "skill", "model", "formula", "experiment", "text", "evidence"],
            "idPrefix": "K-",
            "bodyFields": ["title", "definition", "body", "examples", "counterexamples", "provenance"],
            "otherDomainsMayStore": ["id", "title", "summary", "ref"],
            "lifecycle": ["source", "candidate", "placed", "rendered", "verified", "published", "deprecated"],
        },
        {
            "objectType": "K-Term",
            "owner": "K",
            "subtypes": ["subject-term"],
            "idPrefix": "K-TM-",
            "bodyFields": ["term", "subject", "definition", "aliases", "provenance"],
            "otherDomainsMayStore": ["id", "term", "summary", "ref"],
            "lifecycle": ["unmatched", "linked", "verified", "deprecated"],
        },
        {
            "objectType": "K-Path",
            "owner": "K",
            "subtypes": ["solution-path"],
            "idPrefix": "K-PATH-",
            "bodyFields": ["title", "subject", "questionType", "skills", "boardRefs"],
            "otherDomainsMayStore": ["id", "title", "summary", "ref"],
            "lifecycle": ["draft", "example", "drafted", "verified", "deprecated"],
        },
        {
            "objectType": "T-Tool",
            "owner": "T",
            "subtypes": ["calculator", "converter", "formula", "graph", "solver", "text", "ledger", "ai", "entry"],
            "idPrefix": "T-",
            "bodyFields": ["name", "summary", "inputSchema", "outputSchema", "permissions", "implementation"],
            "otherDomainsMayStore": ["id", "name", "purpose", "summary", "ref"],
            "lifecycle": ["draft", "registered", "active", "degraded", "retired"],
        },
        {
            "objectType": "T-Run",
            "owner": "T",
            "subtypes": ["human-run", "ai-run"],
            "idPrefix": "TR-",
            "bodyFields": ["toolId", "input", "output", "status", "startedAt", "endedAt", "error"],
            "otherDomainsMayStore": ["id", "toolId", "summary", "artifactIds", "ref"],
            "lifecycle": ["queued", "running", "succeeded", "failed", "archived"],
        },
        {
            "objectType": "T-Artifact",
            "owner": "T",
            "subtypes": ["number", "text", "table", "image", "file"],
            "idPrefix": "TA-",
            "bodyFields": ["runId", "kind", "content", "mime", "hash"],
            "otherDomainsMayStore": ["id", "kind", "summary", "ref"],
            "lifecycle": ["created", "cited", "archived"],
        },
        {
            "objectType": "B-Record",
            "owner": "B",
            "subtypes": ["standard", "decision", "gate", "risk", "roadmap", "review", "metric", "insight", "term", "reference", "pattern"],
            "idPrefix": "B-",
            "bodyFields": ["recordType", "title", "status", "owner", "date", "context", "alternatives", "decision", "consequences", "evidence"],
            "otherDomainsMayStore": ["id", "recordType", "title", "status", "summary", "ref"],
            "lifecycle": ["draft", "proposed", "accepted", "active", "superseded", "retired"],
        },
        {
            "objectType": "B-Asset",
            "owner": "B",
            "subtypes": ["tool", "model", "data", "term"],
            "idPrefix": "BA-",
            "bodyFields": ["assetType", "name", "provider", "license", "cost", "access", "evaluation", "status"],
            "otherDomainsMayStore": ["id", "assetType", "name", "summary", "ref"],
            "lifecycle": ["candidate", "registered", "approved", "deprecated", "blocked"],
        },
        {
            "objectType": "X-Question",
            "owner": "X",
            "subtypes": ["single-choice", "judgment", "classification", "subjective"],
            "idPrefix": "XQ-",
            "bodyFields": ["stem", "options", "answer", "explanation", "subject", "knowledgeRefs", "source"],
            "otherDomainsMayStore": ["id", "stemSummary", "knowledgeRefs", "ref"],
            "lifecycle": ["draft", "active", "verified", "retired"],
        },
        {
            "objectType": "X-Intent",
            "owner": "X",
            "subtypes": ["exam-intent"],
            "idPrefix": "X-INTENT-",
            "bodyFields": ["questionId", "testedSkills", "traps", "difficulty", "dim", "note"],
            "otherDomainsMayStore": ["id", "questionId", "summary", "ref"],
            "lifecycle": ["draft", "example", "drafted", "verified", "deprecated"],
        },
        {
            "objectType": "X-Attempt",
            "owner": "X",
            "subtypes": ["practice", "exam", "review"],
            "idPrefix": "XA-",
            "bodyFields": ["questionId", "answer", "correct", "score", "wrongCause", "duration", "createdAt"],
            "otherDomainsMayStore": ["id", "questionId", "summary", "ref"],
            "lifecycle": ["started", "submitted", "graded", "reviewed", "archived"],
        },
        {
            "objectType": "S-Event",
            "owner": "S",
            "subtypes": ["card.published", "run.completed", "gate.passed", "attempt.graded"],
            "idPrefix": "SE-",
            "bodyFields": ["eventType", "actor", "targetId", "payload", "timestamp"],
            "otherDomainsMayStore": ["id", "eventType", "targetId", "summary"],
            "lifecycle": ["emitted", "consumed", "archived"],
        },
    ]

    id_namespaces = [
        {"prefix": "K-C-", "owner": "K", "object": "concept card"},
        {"prefix": "K-V-", "owner": "K", "object": "lexeme card"},
        {"prefix": "K-R-", "owner": "K", "object": "rule card"},
        {"prefix": "K-M-", "owner": "K", "object": "method card"},
        {"prefix": "K-MD-", "owner": "K", "object": "model card"},
        {"prefix": "K-F-", "owner": "K", "object": "formula card"},
        {"prefix": "K-E-", "owner": "K", "object": "experiment card"},
        {"prefix": "K-TX-", "owner": "K", "object": "text card"},
        {"prefix": "K-EV-", "owner": "K", "object": "evidence"},
        {"prefix": "K-TM-", "owner": "K", "object": "subject term"},
        {"prefix": "K-SK-", "owner": "K", "object": "skill card"},
        {"prefix": "K-PATH-", "owner": "K", "object": "solution path"},
        {"prefix": "T-", "owner": "T", "object": "tool"},
        {"prefix": "TR-", "owner": "T", "object": "tool run"},
        {"prefix": "TA-", "owner": "T", "object": "tool artifact"},
        {"prefix": "B-", "owner": "B", "object": "build record"},
        {"prefix": "BA-", "owner": "B", "object": "asset"},
        {"prefix": "XQ-", "owner": "X", "object": "question"},
        {"prefix": "X-INTENT-", "owner": "X", "object": "exam intent"},
        {"prefix": "XA-", "owner": "X", "object": "attempt"},
        {"prefix": "SE-", "owner": "S", "object": "event"},
    ]

    ref_types = [
        {"type": "partOf", "meaning": "子对象属于父对象", "example": "K-CONCEPT partOf K-MASTER"},
        {"type": "dependsOn", "meaning": "运行或内容依赖", "example": "T-CALC dependsOn K-FORMULA"},
        {"type": "renders", "meaning": "执行器渲染知识对象", "example": "T-GRAPH renders K-MODEL"},
        {"type": "evidences", "meaning": "证据支撑结论", "example": "K-EV evidences K-CONCEPT"},
        {"type": "governs", "meaning": "治理规则约束对象", "example": "B-GATE governs T-SHELL"},
        {"type": "practices", "meaning": "练习引用知识", "example": "XQ- practices K-METHOD"},
        {"type": "supersedes", "meaning": "新记录取代旧记录", "example": "B-ADR-0002 supersedes B-ADR-0001"},
        {"type": "relatedTo", "meaning": "弱关联，不拥有", "example": "K-TERM relatedTo K-CONCEPT"},
    ]

    contracts = {
        "moduleManifest": {
            "required": ["moduleId", "domain", "layer", "group", "name", "moduleType", "owner", "canonical", "order", "objects", "interfaces", "status", "version"],
            "optional": ["platformOrder", "source", "inputs", "outputs", "refs", "maturity", "counts", "views", "note"],
            "rule": "registry 是唯一排序源；UI 不硬编码顺序。",
        },
        "KCard": {
            "required": ["id", "cardType", "title", "body", "provenance", "boardId", "status", "version", "refs"],
            "quality": ["definition", "provenance", "duplicateOf", "anchorId", "verifiedAt"],
            "rule": "没有 provenance 不得标 verified；没有锚点不得硬塞核心。",
        },
        "TTool": {
            "required": ["id", "name", "group", "inputSchema", "outputSchema", "aiCallable", "permissions", "version", "status"],
            "rule": "同一运行时，人/AI 两个入口；私有工具默认 aiCallable=false。",
        },
        "TRun": {
            "required": ["id", "toolId", "input", "output", "status", "startedAt", "endedAt", "artifactIds", "error"],
            "rule": "运行结果可回链；不复制 K/B 正文。",
        },
        "BRecord": {
            "required": ["id", "recordType", "title", "status", "owner", "date", "context", "decision", "consequences", "links"],
            "rule": "决策必须有背景、备选、结论、后果；没有证据不得标 accepted。",
        },
        "BAsset": {
            "required": ["id", "assetType", "name", "provider", "license", "cost", "access", "evaluation", "status"],
            "rule": "B 只登记治理信息；运行归 T，知识正文归 K。",
        },
        "XPractice": {
            "required": ["questionId", "answer", "correct", "score", "wrongCause", "duration", "createdAt"],
            "rule": "题库/判分/错题/掌握度/进度归 X；K/T 只读引用。",
        },
    }

    flows = [
        {
            "id": "ROUTER",
            "name": "一个路由器",
            "steps": ["识别输入类型", "判定 canonical owner", "进入对应流水线", "输出对象", "写回引用"],
            "rule": "先判 owner，再谈页面；页面不决定所有权。",
        },
        {
            "id": "K-FLOW",
            "name": "知识流水线",
            "steps": ["入：来源卡", "判：学科/板块/卡型", "位：owner/父卡/锚点", "呈：视图", "验：定义/来源/重复/锚点", "出：搜索/地图/路径/导出/练习回链"],
            "rule": "残片不进核心；同名先查重；无证据不标 verified。",
        },
        {
            "id": "T-FLOW",
            "name": "执行流水线",
            "steps": ["意图", "选具", "调用", "产物", "回链", "归档"],
            "rule": "人/AI 同一运行时；结果必须可复核、可导出、可回链。",
        },
        {
            "id": "B-FLOW",
            "name": "建设流水线",
            "steps": ["提议", "决策", "变更", "门禁", "发布", "复盘"],
            "rule": "没有 ADR 不做结构性变更；没有门禁不发布；没有复盘不算完成。",
        },
        {
            "id": "X-FLOW",
            "name": "练习流水线",
            "steps": ["选题", "作答", "判分", "错题", "掌握度", "推荐"],
            "rule": "练习结果回链知识，但不复制知识正文。",
        },
    ]

    cross_domain = [
        {
            "case": "公式",
            "canonical": "K-FORMULA 拥有公式卡正文",
            "execution": "T-FORMULA/T-CALC 只执行，引用 formulaId",
            "governance": "B-ASSET-DATA 登记外部依赖/许可",
            "anti_pattern": "T 复制定义，K 复制计算逻辑",
        },
        {
            "case": "图像模型",
            "canonical": "K-MODEL 拥有模型卡与图像解释",
            "execution": "T-GRAPH 只渲染，引用 modelId",
            "governance": "B-ASSET-TOOL 登记渲染器许可/成本",
            "anti_pattern": "K 存画布代码，T 存模型定义",
        },
        {
            "case": "元素周期表",
            "canonical": "K-PERIODIC 拥有 118 元素数据与知识视图",
            "execution": "T-GRAPH 提供渲染/交互引擎",
            "governance": "B 不拥有",
            "anti_pattern": "把周期表当第 18 个工具",
        },
        {
            "case": "逻辑与思维",
            "canonical": "K-METHOD 拥有方法卡与 86 节点链",
            "execution": "T 最多只读查看器，不占 17 工具名额",
            "governance": "B 不拥有",
            "anti_pattern": "logic 继续留在 T 的 content.json/registry",
        },
        {
            "case": "题库/判分/错题",
            "canonical": "X-PRACTICE 拥有 970 题、判分、错题、掌握度、进度",
            "execution": "T-SOLVE 只解题，不拥题库",
            "governance": "B 登记数据源/许可",
            "anti_pattern": "K 的‘练’拥有题库主数据",
        },
        {
            "case": "AI 术语",
            "canonical": "B-META-TERM 拥有 370 条 AI/工程术语",
            "execution": "T 不拥有",
            "governance": "B 自拥有",
            "anti_pattern": "与 K 的 616 条学科术语合并",
        },
        {
            "case": "工具",
            "canonical": "T 拥有工具本体与运行结果",
            "execution": "T-SHELL 提供人/AI 入口",
            "governance": "B-ASSET-TOOL 登记许可/成本/评测",
            "anti_pattern": "B 做成第二个工具箱",
        },
        {
            "case": "AI 模型/平台",
            "canonical": "B-ASSET-MODEL 拥有 AI 模型/平台登记",
            "execution": "T-AI 只运行",
            "governance": "B 自拥有",
            "anti_pattern": "与 K 的 80 件学科模型混表",
        },
    ]

    events = [
        {"event": "K.card.published", "producer": "K", "consumers": ["X-SHELL", "B-BUILD-STATUS"]},
        {"event": "K.card.repaired", "producer": "K", "consumers": ["B-BUILD-GATE"]},
        {"event": "T.run.completed", "producer": "T", "consumers": ["X-SHELL", "B-BUILD-STATUS"]},
        {"event": "T.tool.failed", "producer": "T", "consumers": ["B-BUILD-CHANGE", "S-OBS"]},
        {"event": "B.gate.passed", "producer": "B", "consumers": ["B-BUILD-STATUS", "S-OBS"]},
        {"event": "B.decision.accepted", "producer": "B", "consumers": ["B-BUILD-CHANGE", "B-BUILD-STATUS"]},
        {"event": "X.attempt.graded", "producer": "X-PRACTICE", "consumers": ["X-SHELL", "K-MASTER"]},
    ]

    navigation = {
        "top": ["总览", "知识", "工具", "建设"],
        "globalActions": ["搜索", "开始练习", "主题", "固定"],
        "routes": [
            {"label": "总览", "owner": "X-SHELL", "target": "workbench://today"},
            {"label": "知识", "owner": "K", "target": "knowledge://master"},
            {"label": "工具", "owner": "T", "target": "toolbox://shell"},
            {"label": "建设", "owner": "B", "target": "build://B-BUILD"},
            {"label": "练习", "owner": "X-PRACTICE", "target": "workbench://practice"},
        ],
        "rules": [
            "3 次点击内从首页到任意具体对象",
            "10 秒内从建设区首屏读到版本/门禁/风险/下一步",
            "知识库首屏先看 43 板块覆盖与缺口，不先掉进词汇表",
            "工具首屏先看 6 个动作组，不先看 17 张卡片",
        ],
    }

    maturity = {
        "levels": [
            {"level": "L0", "name": "未登记", "meaning": "只存在页面/口述，registry 无记录"},
            {"level": "L1", "name": "已登记", "meaning": "有 moduleId/owner/status"},
            {"level": "L2", "name": "有契约", "meaning": "有输入输出/schema/接口"},
            {"level": "L3", "name": "有数据", "meaning": "有 canonical 数据源，可复算"},
            {"level": "L4", "name": "有视图", "meaning": "有稳定入口与页面"},
            {"level": "L5", "name": "有门禁", "meaning": "有验证/门禁/回滚，可发布"},
        ],
        "scorecard": [
            {"domain": "K", "registered": True, "contract": "partial", "data": "partial", "view": True, "gate": False, "maturity": "L3", "note": "净卡、八台顺序、公式拆分未完成"},
            {"domain": "T", "registered": True, "contract": "partial", "data": True, "view": True, "gate": True, "maturity": "L4", "note": "17/18 旧账、logic 残留、schema 未全"},
            {"domain": "B", "registered": True, "contract": "partial", "data": "64 表未核验", "view": "书", "gate": False, "maturity": "L1", "note": "先加壳，不搬书"},
            {"domain": "X", "registered": True, "contract": "partial", "data": True, "view": True, "gate": True, "maturity": "L4", "note": "练习归属需从 K 上收"},
            {"domain": "S", "registered": True, "contract": "partial", "data": True, "view": "构建", "gate": "partial", "maturity": "L3", "note": "源仓/索引/构建/观测需 manifest 化"},
        ],
    }

    decisions = [
        {"id": "ADR-001", "title": "守中致通不是第四位业务", "status": "accepted", "decision": "X 只做总装面 + 练习闭环，不拥有任何正文", "consequences": ["所有页面导航归 X", "K/T/B 不被 X 吞并"]},
        {"id": "ADR-002", "title": "一个对象一个 canonical owner", "status": "accepted", "decision": "域是视图，模块是 owner，对象是本体；其他域只存 ID + summary", "consequences": ["禁止跨域复制正文", "引用必须可解析"]},
        {"id": "ADR-003", "title": "练习归 X-PRACTICE", "status": "accepted", "decision": "970 题、判分、错题、掌握度、进度归 X；K 只保留只读入口", "consequences": ["K 的 does 需改", "T-SOLVE 不拥题库"]},
        {"id": "ADR-004", "title": "T 的 canonical 工具数是 17", "status": "accepted", "decision": "logic 是已移出旧账，归 K-METHOD；T 最多保留只读查看器", "consequences": ["content.json/registry/tool-index 需同步", "边界 registry 的 18 需改"]},
        {"id": "ADR-005", "title": "公式正文归 K，计算归 T", "status": "accepted", "decision": "K-FORMULA 拥有公式卡；T-FORMULA/T-CALC 只执行并引用 formulaId", "consequences": ["289 条公式需从 moju-formulas.js 拆正文", "T 不复制定义"]},
        {"id": "ADR-006", "title": "建设区用 3×3，不用 17 个子模块", "status": "accepted", "decision": "营造/法式/器用 三 tab，每 tab 三面板；7 板块降为参考/记录来源", "consequences": ["首屏默认营造", "B1-B7 重排", "记录类型替代模块堆叠"]},
        {"id": "ADR-007", "title": "registry 是唯一排序源", "status": "accepted", "decision": "K 八台、T 六组、B 三 tab 的顺序只读 registry", "consequences": ["UI 不硬编码顺序", "重排只改 order"]},
        {"id": "ADR-008", "title": "源仓是事实，页面是产物", "status": "accepted", "decision": "content/ 为源；索引可重建；应用/index.html 为构建产物", "consequences": ["不手改生产 HTML 作为源", "构建需 manifest/hash"]},
        {"id": "ADR-009", "title": "同一运行时，人/AI 两个入口", "status": "accepted", "decision": "T 不复制两套工具；人看面板，AI 看 manifest/schema", "consequences": ["每个工具有 input/output schema", "私有工具 aiCallable=false"]},
        {"id": "ADR-010", "title": "建设区先加壳，不搬书", "status": "accepted", "decision": "新建 法依程式/建设台.html；法式先嵌入旧页；营造/器用逐步上新", "consequences": ["低风险", "旧页保留回滚", "不重写 299KB 长页"]},
    ]

    migration = [
        {"wave": "M0", "name": "冻结与审计", "status": "done", "action": "冻结生产、建立 hash/回滚点、核清 K/T/B 账", "gate": "账可复算", "rollback": "旧文件不动"},
        {"wave": "M1", "name": "三位 registry v1", "status": "done", "action": "模块总账、分拣清单、复算脚本", "gate": "每模块有 domain/type/owner/status/refs", "rollback": "只新增，不改生产"},
        {"wave": "M2", "name": "架构 v2", "status": "this", "action": "四层/对象/契约/路由/迁移路线", "gate": "本报告与 v2 JSON 一致", "rollback": "只新增设计文件"},
        {"wave": "M3", "name": "B 加壳", "status": "next", "action": "新建 法依程式/建设台.html，三 tab，默认营造；法式嵌旧页；器用读 registry", "gate": "10 秒读懂版本/门禁/风险/下一步；旧页可回滚", "rollback": "workbench.json B 入口改回旧页"},
        {"wave": "M4", "name": "K 净卡与重排", "status": "planned", "action": "净概念卡、八台新序、K-FORMULA 拆正文、统计拆四数", "gate": "净概念 1,011；八台新序；公式有正文；统计一致", "rollback": "保留旧卡与旧顺序映射"},
        {"wave": "M5", "name": "T 收口", "status": "planned", "action": "17/18 清账、logic 退役、17 个 manifest/schema、权限矩阵", "gate": "只剩一个 canonical 数；私有工具不可 AI 调用", "rollback": "旧 content.json 保留"},
        {"wave": "M6", "name": "X 练习上收", "status": "planned", "action": "970 题/判分/错题/掌握度/进度归 X；K 改只读入口", "gate": "练习闭环可用；K 不再拥题库", "rollback": "旧入口保留只读"},
        {"wave": "M7", "name": "跨域回链与 UI 重建", "status": "planned", "action": "全局搜索、路由、390px、P4/探针、B 状态接入", "gate": "F1-F8 通过；P4 pass；探针 ok", "rollback": "按波次回滚"},
    ]

    fitness = [
        {"id": "F1", "name": "无跨域正文复制", "check": "同一 body/hash 不在两个域出现", "owner": "K/T/B"},
        {"id": "F2", "name": "模块契约完整", "check": "每个模块有 owner/status/version/objects/interfaces", "owner": "K/T/B"},
        {"id": "F3", "name": "引用可解析", "check": "所有跨域 ref 指向存在的 canonical ID", "owner": "S-INDEX"},
        {"id": "F4", "name": "导航顺序一致", "check": "UI 顺序 == registry order", "owner": "X-SHELL"},
        {"id": "F5", "name": "统计一致", "check": "workbench 统计 == registry 统计", "owner": "X-SHELL"},
        {"id": "F6", "name": "移动端与门禁", "check": "390px 无横向溢出；P4 pass；探针 ok", "owner": "S-BUILD"},
        {"id": "F7", "name": "隐私工具不交给 AI", "check": "password/ledger aiCallable=false", "owner": "T-SHELL"},
        {"id": "F8", "name": "建设表可验收", "check": "64 表每张有 verifiedAt 或明确 debt 状态", "owner": "B-BUILD-GATE"},
    ]

    open_questions = [
        {"id": "Q1", "question": "练习闭环是否应继续放在 X，还是独立成第四面？", "recommendation": "放 X；不设第四位业务。X-PRACTICE 是 X 的内部服务。", "review": "请外部评审判断是否会稀释‘三位’认知。"},
        {"id": "Q2", "question": "公式正文归 K、计算归 T 是否过度拆分？", "recommendation": "保留；这是‘知识/执行’边界最清晰的切法。", "review": "请检查 289 条公式的迁移成本与重复风险。"},
        {"id": "Q3", "question": "B 用 3×3 面板，是否比 9 个独立模块更清楚？", "recommendation": "3×3；面板是视图，记录类型才是对象。", "review": "请检查 7 板块/52 节/64 表能否无损落入 9 面板。"},
        {"id": "Q4", "question": "T 的 17 个工具是否需要再合并？", "recommendation": "暂不合并；先统一 manifest 和分组，再按使用频率决定。", "review": "请检查 6 组是否认知负担过高。"},
        {"id": "Q5", "question": "K 的 8 台是否应该把概念台放第一？", "recommendation": "是；按知识发生顺序 concept→vocab→method→model→experiment→grammar→writing→guwen。", "review": "请检查是否与学习/应试实际路径冲突。"},
        {"id": "Q6", "question": "单文件 HTML 交付是否与源仓架构冲突？", "recommendation": "不冲突；单文件是构建产物，源仓仍是 content/。", "review": "请检查构建/回滚/离线可用性。"},
        {"id": "Q7", "question": "B 的‘法式’先嵌旧页，是否会形成第二套信息架构？", "recommendation": "过渡期允许；旧页只作为 B-META-REFERENCE 的内容源，导航仍由新壳控制。", "review": "请检查过渡期认知负担。"},
        {"id": "Q8", "question": "X-SEARCH 是否应独立成模块？", "recommendation": "暂不；作为 X-SHELL 的能力，避免模块膨胀。", "review": "请检查搜索是否需要独立权限/索引契约。"},
    ]

    arch = {
        "schemaVersion": "three-domain-architecture/v2",
        "generatedAt": date.today().isoformat(),
        "status": "design",
        "product": load_product(),
        "oneLine": "三位一总装，四层一底座；域是视图，模块是 owner，对象是本体。",
        "priorArt": {
            "v1": "content/indexes/three-domain-modules.v1.json",
            "longTerm": "规划/长期架构最优解-一源三面-v1.0.md",
            "relation": "v2 是‘一源三面一枢’的实现架构：源仓是 S-STORE，三面是 K/T/B，枢是 X。",
        },
        "principles": [
            "一个对象一个 canonical owner；其他域只存 ID + summary，不复制正文。",
            "域是视图，模块是 owner，对象是本体；台不是所有权。",
            "源仓是唯一事实，索引可重建，页面是构建产物。",
            "同一运行时，人/AI 两个入口；不复制两套工具。",
            "先登记后搬家，先加壳后换芯；每一波可回滚。",
            "可回滚优先于一次到位；不搞大爆炸。",
        ],
        "layers": [
            {"id": "L1", "name": "体验层", "owner": "X", "role": "总览、导航、搜索、主题、快捷方式、固定、练习入口", "doesNot": "不拥任何正文"},
            {"id": "L2", "name": "业务层", "owner": "K/T/B", "role": "知识、执行、治理三个业务域", "doesNot": "不互相复制正文"},
            {"id": "L3", "name": "对象层", "owner": "K/T/B/X", "role": "卡、工具、运行、产物、记录、资产、题目、作答", "doesNot": "视图不是对象"},
            {"id": "L4", "name": "契约层", "owner": "S", "role": "ID、schema、refs、status、version、permissions", "doesNot": "不写业务正文"},
            {"id": "L5", "name": "底座层", "owner": "S", "role": "源仓、索引、构建、运行时、观测", "doesNot": "不做业务判断"},
        ],
        "domains": [
            {
                "id": "K",
                "order": 1,
                "name": "解行相应",
                "kind": "business",
                "role": "知识库·学什么",
                "entry": "../legacy/解行相应.html",
                "statement": "学科知识、学习与应试知识的 canonical owner；不拥题库主数据、工具运行、建设台账、AI 平台选型。",
                "groups": k_groups,
                "platforms": [
                    {"order": 1, "moduleId": "K-CONCEPT", "name": "概念台", "head": "义"},
                    {"order": 2, "moduleId": "K-VOCAB", "name": "词汇台", "head": "名"},
                    {"order": 3, "moduleId": "K-METHOD", "name": "方法台", "head": "法"},
                    {"order": 4, "moduleId": "K-MODEL", "name": "模型台", "head": "型"},
                    {"order": 5, "moduleId": "K-EXPERIMENT", "name": "实验台", "head": "验"},
                    {"order": 6, "moduleId": "K-GRAMMAR", "name": "语法台", "head": "律"},
                    {"order": 7, "moduleId": "K-WRITING", "name": "写作台", "head": "文"},
                    {"order": 8, "moduleId": "K-GUWEN", "name": "古文台", "head": "古"},
                ],
                "sublayers": [
                    {"moduleId": "K-TERM", "name": "学科术语", "type": "sublayer"},
                    {"moduleId": "K-FORMULA", "name": "公式与二级结论", "type": "sublayer"},
                    {"moduleId": "K-SOURCE", "name": "教材/真题证据", "type": "sublayer"},
                    {"moduleId": "K-PERIODIC", "name": "元素周期表", "type": "view"},
                ],
                "modules": k_modules,
                "objects": ["K-Card", "K-Term"],
                "views": ["K-Index", "K-View"],
                "interfaces": ["K.getMaster()", "K.listPlatforms()", "K.getCard(id)", "K.search(query)", "K.getEvidence(id)", "K.ingest(source)", "K.validate(cardId)"],
                "pipeline": ["入", "判", "位", "呈", "验", "出"],
                "stats": {
                    "platforms": 8,
                    "boards": 43,
                    "indexCards": 1901,
                    "conceptRecords": 1913,
                    "netConcepts": 1011,
                    "terms": 616,
                    "models": 80,
                    "formulas": 289,
                    "experiments": 74,
                    "questions": 970,
                    "modules": 13,
                },
                "doesNot": ["题库主数据/判分/错题/掌握度/进度（X）", "工具运行/画布（T）", "建设日志/契约/版本/门禁（B）", "AI 平台/模型选型（B）", "纯 OCR 残片/无来源摘录（triage）"],
            },
            {
                "id": "T",
                "order": 2,
                "name": "巧传成范",
                "kind": "business",
                "role": "工具箱·怎么做",
                "entry": "../巧传成范/index.html",
                "statement": "人/AI 共用的执行域；同一套运行时、两个入口；不拥知识正文、题库、建设台账、AI 选型。",
                "groups": [
                    {"id": "T-SHELL", "name": "外壳", "order": 0, "role": "面板/悬浮/置顶/固定/路由"},
                    {"id": "T-CALC", "name": "计算表征", "order": 1, "role": "计算器/单位/公式/图像"},
                    {"id": "T-LANG", "name": "语言文字", "order": 2, "role": "词句镜/文本/格式"},
                    {"id": "T-SOLVE", "name": "学习解题", "order": 3, "role": "解题台/反应类型"},
                    {"id": "T-EFF", "name": "事务效率", "order": 4, "role": "待办/番茄/记账/密码"},
                    {"id": "T-DEC", "name": "决策智能", "order": 5, "role": "权衡矩阵/AI 工坊"},
                    {"id": "T-ENTRY", "name": "入口帮助", "order": 6, "role": "控制台/使用说明"},
                ],
                "modules": t_modules,
                "objects": ["T-Tool", "T-Run", "T-Artifact"],
                "interfaces": ["T.listTools(intent)", "T.getTool(id)", "T.runTool(id,input,ctx)", "T.getRun(id)", "T.getArtifact(id)", "T.health()"],
                "pipeline": ["意图", "选具", "调用", "产物", "回链", "归档"],
                "stats": {
                    "tools": 17,
                    "shells": 1,
                    "groups": 6,
                    "retired": 1,
                    "formulaReadOnly": 289,
                    "modelReadOnly": 44,
                },
                "doesNot": ["学科定义/推导（K）", "题库主数据（X）", "建设台账（B）", "模型/平台选型（B）"],
            },
            {
                "id": "B",
                "order": 3,
                "name": "法依程式",
                "kind": "business",
                "role": "建设区·怎么建",
                "entry": "../法依程式/AI主题全景.html",
                "statement": "建设元知识、建设状态、工具/模型/数据资产治理；不拥学科正文、工具运行、题库。",
                "tabs": b_tabs,
                "panes": b_panes,
                "legacyBoards": v1["domains"][2].get("existingBoards", []),
                "legacyMap": b_legacy_map,
                "objects": ["B-Record", "B-Asset"],
                "views": ["B-Status", "B-View"],
                "objectTypes": b_objects,
                "interfaces": ["B.getStatus()", "B.listRecords(type)", "B.getRecord(id)", "B.createDecision(input)", "B.runGate(id)", "B.getAssets(type)"],
                "pipeline": ["提议", "决策", "变更", "门禁", "发布", "复盘"],
                "stats": b_stats,
                "doesNot": ["学科知识正文（K）", "工具运行/实现（T）", "题库/判分（X）"],
            },
        ],
        "assembly": {
            "id": "X",
            "name": "守中致通",
            "kind": "assembly",
            "role": "总装面·练习闭环",
            "statement": "只做导航、搜索、主题、快捷方式、固定、健康与练习闭环；不拥任何产品正文。",
            "modules": x_modules,
            "objects": ["X-Question", "X-Attempt"],
            "views": ["X-WrongItem", "X-Mastery", "X-Progress"],
            "uiState": ["X-Shortcut", "X-Pin", "X-Theme"],
            "interfaces": ["X.navigate(route)", "X.search(query)", "X.pin(objectId)", "X.startPractice(filter)", "X.submitAttempt(attempt)", "X.getWrongbook()", "X.getMastery()", "X.getProgress()", "X.getHealth()"],
            "stats": x_stats,
            "navigation": navigation,
        },
        "substrate": {
            "id": "S",
            "name": "底座",
            "kind": "substrate",
            "role": "源仓、索引、构建、运行时、观测；不执行业务判断。",
            "modules": s_modules,
            "objects": ["S-Event"],
            "views": ["S-Manifest", "S-Snapshot", "S-Index"],
            "interfaces": ["S.read(id)", "S.writeViaOwner(id,patch)", "S.rebuildIndex()", "S.build()", "S.gate()", "S.health()"],
            "rule": "content/ 是源；indexes 可重建；应用/index.html 是构建产物；不手改产物当源。",
        },
        "objectModel": {
            "types": object_types,
            "derivedViews": [
                "K-Index", "K-View",
                "B-Status", "B-View",
                "X-WrongItem", "X-Mastery", "X-Progress",
                "S-Manifest", "S-Snapshot", "S-Index",
            ],
            "idNamespaces": id_namespaces,
            "refTypes": ref_types,
            "bodyRule": "只有 owner 存 body；其他域只存 id + title + summary + ref。",
            "viewRule": "派生视图不单独发 canonical ID；从 owner 对象计算，可丢弃、可重建。",
            "uiStateRule": "快捷键、固定、主题是 X-SHELL 的 UI 状态，不是知识对象；可持久化，但不参与内容所有权。",
        },
        "contracts": contracts,
        "flows": flows,
        "crossDomain": cross_domain,
        "events": events,
        "maturity": maturity,
        "decisions": decisions,
        "migration": migration,
        "fitnessFunctions": fitness,
        "openQuestions": open_questions,
        "stats": {
            "domains": 3,
            "assembly": 1,
            "substrate": 1,
            "K": {"groups": len(k_groups), "modules": len(k_modules), "platforms": 8},
            "T": {"groups": 6, "tools": 17, "shells": 1, "retired": 1},
            "B": {"tabs": 3, "panes": 9, "legacyBoards": 7},
            "X": {"modules": len(x_modules)},
            "S": {"modules": len(s_modules)},
        },
    }

    arch["schemaVersion"] = "three-domain-architecture/v2.1"
    arch["revision"] = {
        "version": "2.1", "date": "2026-12-08", "basis": "外部评审 D1–D6",
        "report": "规划/三位一体架构-v2.0.md（内容 v2.1）",
    }
    _dec = {d["id"]: d for d in arch["decisions"]}
    _dec["ADR-001"]["decision"] = "X 只做总装面 + 练习闭环；不拥有 K/T/B 的正文，题目正文（题干/选项/答案/解析）归 X-PRACTICE"
    _dec["ADR-003"]["decision"] = "970 题/判分/错题/掌握度/进度归 X-PRACTICE，题目正文随 X；K 只保留只读入口"
    _dec["ADR-005"]["decision"] = "K-FORMULA 拥有公式卡；T-FORMULA/T-CALC 只执行并引用 formulaId；过渡期 moju-formulas.js 由构建脚本从 K-FORMULA 单向生成，禁止手改"
    if "过渡期禁止手改 moju-formulas.js，构建时单向生成" not in _dec["ADR-005"]["consequences"]:
        _dec["ADR-005"]["consequences"].append("过渡期禁止手改 moju-formulas.js，构建时单向生成")

    _ff = {f["id"]: f for f in arch["fitnessFunctions"]}
    _patch = {
        "F1": ("同一 body/hash 不落在非 owner 域；按 owner 白名单校验，不做全局查重", "K/T/B/X", "构建时", ["F1"]),
        "F2": ("ID 唯一、不复用、可解析；对象必填字段齐全；模块有 owner/status/version/objects/interfaces", "K/T/B", "构建时", ["G1", "G3", "F2"]),
        "F3": ("所有跨域 ref 指向存在的 canonical ID", "S-INDEX", "构建时", ["G4", "F3"]),
        "F4": (None, None, "构建时", ["F4"]),
        "F5": ("workbench 统计 == registry 统计（含 17 工具、970 题归属）", "X-SHELL", "构建时", ["G2", "F5"]),
        "F6": ("390px 无横向溢出；P4 pass；探针 ok:true", "S-BUILD", "构建时", ["G5", "G7", "F6"]),
        "F7": ("password/ledger aiCallable=false，不进入 AI 可调用清单", "T-SHELL", "构建时", ["G6", "F7"]),
        "F8": (None, None, "持续", ["F8"]),
    }
    for _fid, (_chk, _own, _typ, _legacy) in _patch.items():
        if _chk:
            _ff[_fid]["check"] = _chk
        if _own:
            _ff[_fid]["owner"] = _own
        _ff[_fid].update(type=_typ, legacy=_legacy,
                         registry="content/indexes/three-domain-architecture.v2.json")

    for _m in arch["migration"]:
        if _m["wave"] == "M3":
            _m["gate"] = "10 秒读懂版本/门禁/风险/下一步；法式 tab 标注“未按面板重组”"
            if "法式 tab 以对照表+跳转" not in _m["action"]:
                _m["action"] += "；法式 tab 以对照表+跳转呈现并标注未重组（内嵌会双层导航），面板导航只对营造/器用生效"
        if _m["wave"] == "M4" and "moju-formulas.js 由 K-FORMULA 单向生成" not in _m["gate"]:
            _m["gate"] += "；moju-formulas.js 由 K-FORMULA 单向生成（禁手改）"

    arch["contracts"]["XPractice"]["rule"] = "题库/判分/错题/掌握度/进度归 X；题目正文是 X 的 canonical 本体；K/T 只读引用。"
    arch["contracts"]["BBuildStatus"] = {
        "file": "content/indexes/status.json",
        "sections": ["version", "moduleHealth", "contentDebt", "nextSteps"],
        "autoSections": "version/moduleHealth/contentDebt 由构建脚本生成",
        "manualWhitelist": ["nextSteps", "moduleHealth[].owner"],
        "rule": "面板只读、不写回；source 必填，手填段写 manual",
    }

    _deferred = [
        ("Q11", "掌握度按板块聚合依赖题目回链，970 题中 886 题无板块归属", "M6 前补 knowledgeRefs，或先按学科聚合", "暂缓，属题库数据"),
        ("Q12", "S 五模块是否过重", "S-OBS 并入 S-BUILD；S-RUNTIME 降为运行形态", "暂缓，结构调整影响面大"),
        ("Q13", "refTypes 是否需要 relatedTo 万能兜底", "删除，弱关联走 refs 数组", "暂缓，契约变更"),
        ("Q14", "T-Run/T-Artifact 持久化范围", "仅导出产物持久化", "暂缓，属运行时实现"),
        ("Q15", "“台是视图”与“台=模块”表述并存", "统一为“台是 collection 模块的用户视图”", "暂缓，措辞优化"),
    ]
    _have = {q["id"] for q in arch["openQuestions"]}
    for _qid, _qq, _rec, _rev in _deferred:
        if _qid not in _have:
            arch["openQuestions"].append({"id": _qid, "question": _qq, "recommendation": _rec, "review": _rev})

    def _fix_text(node):
        if isinstance(node, str):
            return (node.replace("不拥任何产品正文", "不拥有 K/T/B 的正文（题目正文归 X）")
                        .replace("不拥任何正文", "不拥有 K/T/B 的正文"))
        if isinstance(node, list):
            return [_fix_text(v) for v in node]
        if isinstance(node, dict):
            return {k: _fix_text(v) for k, v in node.items()}
        return node
    arch = _fix_text(arch)

    ref_alias = {"B-BUILD-ADR": "B-BUILD"}
    for _domain in arch["domains"]:
        for _bucket in ("modules", "panes", "tabs"):
            for _module in _domain.get(_bucket, []):
                if _module.get("refs"):
                    _module["refs"] = [ref_alias.get(_ref, _ref) for _ref in _module["refs"]]

    for _domain in arch["domains"]:
        for _bucket in ("modules", "panes", "tabs"):
            for _module in _domain.get(_bucket, []):
                _module.setdefault("version", "1.0")
                if _module["moduleId"] == "K-METHOD":
                    for _object in ("K-Skill", "K-Path"):
                        if _object not in _module["objects"]:
                            _module["objects"].append(_object)
    for _module in arch["assembly"]["modules"] + arch["substrate"]["modules"]:
        _module.setdefault("version", "1.0")
        if _module["moduleId"] == "X-PRACTICE" and "X-Intent" not in _module["objects"]:
            _module["objects"].append("X-Intent")

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    with OUT_JSON.open("w", encoding="utf-8") as f:
        json.dump(arch, f, ensure_ascii=False, indent=2)
        f.write("\n")

    rows: List[Dict[str, Any]] = []
    for m in k_modules:
        rows.append({
            "moduleId": m["moduleId"], "domain": "K", "group": m["group"],
            "name": m["name"], "moduleType": m["moduleType"], "owner": "K",
            "canonical": "true", "order": m["order"], "platformOrder": m.get("platformOrder") or "",
            "objects": ";".join(m["objects"]), "interfaces": ";".join(m["interfaces"]),
            "status": m["status"], "maturity": m["maturity"], "refs": ";".join(m.get("refs", [])),
            "note": m.get("note", ""),
        })
    for m in t_modules:
        rows.append({
            "moduleId": m["moduleId"], "domain": "T", "group": m["group"],
            "name": m["name"], "moduleType": m["moduleType"], "owner": "T",
            "canonical": "true", "order": m["order"], "platformOrder": "",
            "objects": ";".join(m["objects"]), "interfaces": ";".join(m["interfaces"]),
            "status": m["status"], "maturity": m["maturity"], "refs": ";".join(m.get("refs", [])),
            "note": m.get("summary", ""),
        })
    for m in b_panes:
        rows.append({
            "moduleId": m["moduleId"], "domain": "B", "group": m["group"],
            "name": m["name"], "moduleType": m["moduleType"], "owner": "B",
            "canonical": "true", "order": m["order"], "platformOrder": "",
            "objects": ";".join(m["objects"]), "interfaces": ";".join(m["interfaces"]),
            "status": m["status"], "maturity": m["maturity"], "refs": ";".join(m.get("refs", [])),
            "note": m.get("note", ""),
        })
    for m in x_modules:
        rows.append({
            "moduleId": m["moduleId"], "domain": "X", "group": m["group"],
            "name": m["name"], "moduleType": m["moduleType"], "owner": "X",
            "canonical": "true", "order": m["order"], "platformOrder": "",
            "objects": ";".join(m["objects"]), "interfaces": ";".join(m["interfaces"]),
            "status": m["status"], "maturity": m["maturity"], "refs": ";".join(m.get("refs", [])),
            "note": m.get("note", ""),
        })
    for m in s_modules:
        rows.append({
            "moduleId": m["moduleId"], "domain": "S", "group": "底座",
            "name": m["name"], "moduleType": m["moduleType"], "owner": "S",
            "canonical": "true", "order": 0, "platformOrder": "",
            "objects": ";".join(m["objects"]), "interfaces": ";".join(m["interfaces"]),
            "status": m["status"], "maturity": m["maturity"], "refs": "",
            "note": m["role"],
        })
    rows.append({
        "moduleId": "T-LOGIC", "domain": "T", "group": "retired",
        "name": "逻辑与思维（已移出）", "moduleType": "retired",
        "owner": "K", "canonical": "false", "order": 99, "platformOrder": "",
        "objects": "K-Card:method", "interfaces": "K.getMethod(id)", "status": "retired",
        "maturity": "L0", "refs": "K-METHOD", "note": "M5D8 已移出运行时；T 最多保留只读查看器，不占 17 工具名额。",
    })

    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    with OUT_CSV.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=[
            "moduleId", "domain", "group", "name", "moduleType", "owner",
            "canonical", "order", "platformOrder", "objects", "interfaces",
            "status", "maturity", "refs", "note",
        ])
        writer.writeheader()
        writer.writerows(rows)

    print(f"WROTE {OUT_JSON} ({OUT_JSON.stat().st_size} bytes)")
    print(f"WROTE {OUT_CSV} ({OUT_CSV.stat().st_size} bytes, {len(rows)} rows)")
    print("K modules", len(k_modules), "T modules", len(t_modules), "B panes", len(b_panes), "X", len(x_modules), "S", len(s_modules))

if __name__ == "__main__":
    main()
