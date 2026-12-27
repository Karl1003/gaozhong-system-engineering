#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 本地AGENTS/能力总目录.csv 与 .md：统一技能、工作流、命令、插件、工作台的名字、别名、入口。"""
import csv, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SKILLS = ROOT / "本地AGENTS" / ".skills"
PLAT = ROOT / "数据收集" / "平台资源库" / "豆包工作"
ABSORB = PLAT / "09-工作台专项资料" / "技能吸收与分阶段路由" / "高中系统工程-技能吸收总表.csv"
SUGGEST = PLAT / "09-工作台专项资料" / "技能吸收与分阶段路由" / "技能吸收建议-39条-20261224.csv"
WB = PLAT / "09-工作台专项资料" / "工作台全目录.csv"
PLUG = PLAT / "03-插件" / "插件清单.csv"
APP = ROOT / "学业工作台" / "应用" / "config"

PROJECT_NAMES = {
    "academic-terms": ("学科术语台账", "术语、缩写、化学式、单位符号"),
    "ai-workflow-engineering": ("AI 工作流工程", "harness、提示词工程、模型选型、长任务"),
    "bilibili-course-notes": ("B站课程整理", "B站转写、课堂整理、course2md、知识包"),
    "dev-quality-kit": ("开发质量工具箱", "截图、视觉回归、a11y、Schema 校验"),
    "engineering-playbook": ("工程经验手册", "工程经验、交付经验、怎么验收"),
    "gaozhong-system-workbench": ("工作台总入口", "学业工作台、守中致通、开发、构建、排障"),
    "gongkai-hexian": ("法治开工自检", "开工、合宪自检、法治三件套"),
    "lab-automation": ("实验室自动化", "实验室打包、巡检、交付"),
    "lab-experiment-design": ("实验设计规范", "实验卡、实验台设计"),
    "lab-source-scout": ("实验室开源侦察", "GitHub、开源实验、许可证"),
    "lab-v3-workflow": ("实验室 V3 工作流", "实验室全链路、V3"),
    "legislation-drafting": ("立法修法", "立法、法条、制度设计、合规"),
    "platform-library-lookup": ("平台资源搜索", "跨平台搜索、找技能、找模板"),
    "platform-resource-archivist": ("平台资源归档", "平台深挖、资源库、源码归档"),
    "platform-skill-craft": ("技能编写规范", "写 Skill、技能规范"),
    "platform-skill-router": ("能力总目录", "找技能、找能力、找插件、找工作流、能力路由"),
    "platform-workbench-blueprint": ("工作台搭建蓝图", "工作台架构、跨平台借鉴"),
    "principle-engineering": ("五项原则·工程化", "单一源、可执行、可重复构建"),
    "principle-integration": ("五项原则·一体化", "集成、统一、同一条路径"),
    "principle-modularity": ("五项原则·模块化", "小型化、拆模块、认知预算"),
    "principle-practicality": ("五项原则·实用性", "省力、真实使用、闭环"),
    "principle-systematic": ("五项原则·体系化", "层级、接口、验证矩阵、ADR"),
    "project-memory-keeper": ("项目记忆保管", "记住、规则、决策台账"),
    "prompt-engineering": ("提示词工程", "提示词、写提示词、给提示词、派单、怎么发"),
    "resource-preset": ("外部资源接入预设", "资源入库、接入改造"),
    "skill-packager": ("技能校验打包", "打包技能、技能校验"),
    "study-backfill": ("学习补录", "记一下、错题、速记"),
    "textbook-figures": ("教材配图抽取", "教材插图、PDF 裁图"),
    "textbook-symbols": ("教材符号清洗", "教材乱码、上下标、OCR 复核"),
    "topic-build": ("专题生产", "专题草案、专题并库"),
    "waibao-dispatch": ("外包派单", "外包、派单、DuMate、GLM"),
    "workbench-bridge": ("工作台内容互连", "桥接、地图跳板块、课表导入"),
    "workbench-content": ("工作台内容源仓", "概念卡、板块、章节边、内容校验"),
    "workbench-evolve": ("工作台自进化复盘", "复盘、下一步、进化扫描、受控变更"),
    "workbench-fx": ("界面视觉动效", "科幻、视差、光标、昼夜主题"),
    "workbench-layout": ("界面布局层深", "三栏、吸顶、z-index、布局"),
    "workbench-usability": ("界面实用性规程", "首屏三问、主操作、可访问性"),
    "workflow-automation": ("工作流与自动化", "跑工作流、run-workflow、自动运行"),
    "workspace-upkeep": ("工程收尾清理", "清理文件、归档旧件、压缩上下文"),
}

WORKFLOW_ALIASES = {
    "workbench-capability-loop": "改工作台、能力包、全量闸门",
    "release-check": "发版、上线前检查、发布前",
    "toolchain-check": "工具箱、课表解析、库同步",
    "content-intake": "新卡、新专题、内容接入",
    "daily-checkin": "每日巡检、每天检查",
    "weekly-evolve": "周复盘、每周、自进化",
    "skill-release": "技能打包、技能校验",
    "web-publish": "网页版、出包检查、脱敏",
    "outsource-first": "能不能外包、派单判断",
    "lab-delivery": "实验室交付、实验室打包",
    "lab-check": "实验室巡检",
    "lab-sync": "实验室同步主线",
    "data-health": "数据体检、收件箱巡检",
    "knowledge-intake": "知识包试跑、课堂知识包接入",
    "transparency-report": "透明度看板、工作流看板",
    "inbox-check": "收件箱巡检、超期",
    "lab-v3": "实验室V3、实验室全链路",
    "ui-interaction-loop": "界面交互、交互整改",
}

PLATFORM_ALIASES = {
    "student-organize-lecture-notes": ("课堂笔记整理", "上课笔记、录音转笔记、课件整理、预习卡、复习清单"),
    "doubao-teaching-materials": ("教学课件", "PPT课件、教案转课件"),
    "doubao-lesson-plan": ("写教案", "教案、教学设计"),
    "doubao-lesson-adaptation": ("二次备课", "改教案、改课件、学情调整"),
    "doubao-teaching-video": ("教学视频", "微课、课程视频"),
    "interactive-teaching": ("互动课件", "交互课件、白板互动"),
    "teaching-illustration": ("教学配图", "板书、思维导图、知识卡、小报"),
    "k12-question-generation": ("出题组卷", "出卷、组卷、练习题"),
    "question-formatting": ("题目排版", "试卷排版、A4练习卷、讲题课件"),
    "doubao-education-grading": ("作业批改", "批作业、作文批改、批改"),
    "doubao-xueqing-manager": ("学情成绩分析", "成绩录入、学情报告、错题统计"),
    "exam-prep-coach": ("考试备考", "备考计划、打卡、复习任务"),
    "exam-interview-training": ("考试面试训练", "模拟面试、面试复盘"),
    "xkw-teaching-resource-search": ("学科网搜资源", "学科网、课件下载、教案下载"),
    "21cnjy-resource": ("21世纪教育网", "21cnjy、二一教育"),
    "yoyoai": ("K12 出卷", "优芽、K12试卷"),
    "doubao-academic-researcher": ("学术文献调研", "文献综述、选题调研、查论文"),
    "doubao-paper-close-reading": ("论文精读", "读论文、精读"),
    "doubao-academic-polish": ("论文写作润色", "写论文、改论文、学术写作"),
    "doubao-academic-evaluator": ("论文评审", "审稿、评审、值不值得做"),
    "verify-and-match-citations": ("引用核验", "查引用、DOI核对、论点找文献"),
    "doubao-reference-audit": ("参考文献审计", "参考文献、引文审计"),
    "technical-research-poc-validation": ("技术调研与方案验证", "选型、方案验证、PoC"),
    "architecture-designer": ("系统架构设计", "架构、架构评审、ADR"),
    "prompt-workflow-design": ("提示词与工作流设计", "提示词、工作流设计"),
    "cost-control": ("API 成本控制", "API费用、缓存、限流"),
    "ai-evaluation-system-design": ("AI 评测体系", "评测、指标、回归、灰度"),
    "doubao-product-manager": ("PRD 与需求管理", "PRD、需求文档、用户故事、验收标准"),
    "product-idea-excavator": ("产品需求挖掘", "需求访谈、挖需求、想法验证"),
    "product-proposal": ("产品立项提案", "立项、提案、项目提案"),
    "interview-me": ("需求访谈", "先问清、访谈、澄清需求"),
    "workbench-creator": ("工作台创建改造", "做工作台、改工作台"),
    "plugin-creator": ("插件创建改造", "做插件、改插件"),
    "skill-creator-for-work": ("技能创建指南", "写技能、做 Skill"),
    "security-threat-review": ("安全威胁评审", "STRIDE、威胁建模、安全评审"),
    "doubao-product-qa": ("QA 系统测试", "QA、测试基线、Bug 清单"),
    "api-testing": ("API 测试", "接口测试、契约测试"),
    "test-result-quality-analysis": ("测试质量分析", "发布就绪度、回归风险、缺陷分布"),
    "doubao-coding-analyze-codebase": ("代码库理解", "读代码、调用链、模块职责"),
    "doubao-coding-design-solution": ("变更方案设计", "接口设计、数据变更、迁移回滚"),
    "doubao-coding-develop-frontend-features": ("前端开发", "页面、组件、交互"),
    "doubao-coding-develop-backend-features": ("后端开发", "服务端、API、数据库"),
    "doubao-coding-diagnose-and-fix-bugs": ("故障诊断修复", "报错、崩溃、构建失败"),
    "doubao-coding-optimize-performance": ("性能优化", "延迟、吞吐、内存、基线"),
    "sql-diagnose-refine": ("SQL 排错", "SQL报错、慢查询、统计口径"),
    "docker-env-troubleshooting": ("Docker 排障", "镜像、容器、端口、挂载"),
    "android-native-build-debug": ("Android 构建排障", "Gradle、WebView、打包"),
    "ros-robotics": ("ROS 机器人排障", "ROS、导航、运动规划"),
    "doubao-coding-review-code": ("代码变更审查", "Code Review、PR审查"),
    "doubao-coding-develop-unit-tests": ("单元测试", "补单测、TDD、回归测试"),
    "doubao-app-builder": ("全栈应用生成", "做网页应用、生成应用"),
    "vibex": ("代码库图解文档", "ERD、C4、API文档"),
    "prompt-workflow-design_": ("", ""),
}

def read_csv(p):
    try:
        with p.open(encoding="utf-8-sig", newline="") as f:
            return list(csv.DictReader(f))
    except Exception:
        return []

def fm(text):
    if not text.startswith("---"):
        return {}
    m = re.match(r"^---\s*\n(.*?)\n---", text, re.S)
    if not m:
        return {}
    out = {}
    for line in m.group(1).splitlines():
        if re.match(r"^[A-Za-z0-9_-]+:", line):
            k, v = line.split(":", 1)
            out[k.strip()] = v.strip().strip('"').strip("'")
    return out

def main():
    rows = []
    # 项目技能
    for d in sorted(SKILLS.iterdir()):
        if not d.is_dir() or not (d / "SKILL.md").exists():
            continue
        meta = fm((d / "SKILL.md").read_text(encoding="utf-8", errors="ignore"))
        zh, alias = PROJECT_NAMES.get(d.name, ("", ""))
        rows.append(["项目技能", d.name, zh, alias, (meta.get("description") or "").split("。")[0][:160],
                     f"本地AGENTS/.skills/{d.name}/SKILL.md", "直接读 SKILL.md 按流程执行"])

    # 平台技能（263）
    sug = {r.get("技能ID"): r.get("中文名", "") for r in read_csv(SUGGEST)}
    for r in read_csv(ABSORB):
        sid = r["技能名"]
        zh, alias = PLATFORM_ALIASES.get(sid, ("", ""))
        if not zh:
            zh = sug.get(sid) or r.get("显示名") or ""
        alias = str(alias or "").strip()
        rows.append(["平台技能", sid, zh or sid, alias, r.get("一句话定位", "")[:170],
                     f"数据收集/平台资源库/豆包工作/{r.get('库内路径', '').replace(chr(92), '/')}/SKILL.md",
                     f"{r.get('吸收级别','')} · {r.get('对应工程阶段','')}".strip(" ·")])

    # 产品工作流
    wf = json.loads((APP / "workflows.json").read_text(encoding="utf-8"))
    for x in wf.get("workflows", []):
        rows.append(["产品工作流", x["id"], x.get("name", ""), WORKFLOW_ALIASES.get(x["id"], ""), (x.get("description") or "")[:170],
                     "学业工作台/应用/config/workflows.json", "run-workflow " + x["id"]])

    # 产品命令/闸门
    sk = json.loads((APP / "skills.json").read_text(encoding="utf-8"))
    for x in sk.get("skills", []):
        rows.append(["产品命令", x["id"], x.get("name", ""), "", (x.get("description") or "")[:170],
                     "学业工作台/应用/config/skills.json", x.get("command") or x.get("run") or "见 config/skills.json"])

    # 插件
    for r in read_csv(PLUG):
        name = r.get("插件名", "")
        sid = r.get("连接器ID/标识") or name
        rows.append(["插件", sid, name, r.get("关联技能", ""), r.get("功能描述", "")[:170],
                     "数据收集/平台资源库/豆包工作/03-插件/插件清单.csv", r.get("授权状态（观测时）", "")])

    # 工作台
    for r in read_csv(WB):
        name = r.get("工作台名称", "")
        rows.append(["工作台", name, name, "", (r.get("官方简介/定位", "") or r.get("核心功能与入口", ""))[:170],
                     "数据收集/平台资源库/豆包工作/09-工作台专项资料/工作台全目录.csv", r.get("定位/类型", "")])

    cols = ["类型", "稳定ID", "中文名", "别名/大白话", "一句话用途", "入口/路径", "备注"]
    out = ROOT / "本地AGENTS" / "能力总目录.csv"
    with out.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f); w.writerow(cols); w.writerows(rows)

    from collections import Counter
    c = Counter(r[0] for r in rows)
    lines = ["# 能力总目录（统一命名与别名）", "",
             "> 生成：`python 本地AGENTS/工具/build_capability_catalog.py`｜查找：`python 本地AGENTS/.skills/platform-skill-router/scripts/catalog.py search <中文或英文>`", "",
             "| 类型 | 数量 | 说明 |", "| --- | ---: | --- |",
             f"| 项目技能 | {c.get('项目技能',0)} | `本地AGENTS/.skills/`，本工程自建工作规程 |",
             f"| 平台技能 | {c.get('平台技能',0)} | 豆包工作升级后归档，按吸收级别标注 |",
             f"| 产品工作流 | {c.get('产品工作流',0)} | `config/workflows.json` 中可一次跑完的命令链 |",
             f"| 产品命令 | {c.get('产品命令',0)} | `config/skills.json` 中的构建/闸门/动作 |",
             f"| 插件 | {c.get('插件',0)} | 连接器/CLI 插件，状态见备注 |",
             f"| 工作台 | {c.get('工作台',0)} | 豆包工作及其他平台工作台 |", ""]
    titles = ["项目技能", "产品工作流", "产品命令", "插件", "平台技能", "工作台"]
    for t in titles:
        sub = [r for r in rows if r[0] == t]
        if not sub: continue
        lines += [f"## {t}（{len(sub)}）", "", "| 中文名 | 稳定 ID | 别名/大白话 | 一句话用途 |", "| --- | --- | --- | --- |"]
        for r in sub:
            lines.append(f"| {r[2]} | `{r[1]}` | {str(r[3]).replace('|','/')[:80]} | {str(r[4]).replace('|','/').replace(chr(10),' ')[:100]} |")
        lines.append("")
    (ROOT / "本地AGENTS" / "能力总目录.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("rows", len(rows), dict(c), "->", out)

if __name__ == "__main__":
    main()