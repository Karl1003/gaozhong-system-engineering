#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""资源库入库报告与接入预设生成器。
用法: python preset_resources.py <资源根目录>
输出: <资源根目录>/_整理/{包清单.csv,包索引.json,逐包报告.md,接入预设.md,接入预设.json}
"""
import csv, json, re, sys
from collections import Counter
from pathlib import Path

PLATFORM_KWS = [("qwenwork_", "qwenwork_* 平台工具"), ("qw-pages", "QW Pages"), ("QW Pages", "QW Pages"),
                ("钉钉", "钉钉"), ("宜搭", "宜搭"), ("Supabase", "Supabase"), ("mcp", "MCP 连接器")]

CURATED = {
    "echarts-master": ("直接改造", "U-88 学情页（#progress）", "应用/src/modules/progress.js；离线 assets/echarts.min.js",
                   ["取 assets/echarts-base-template.html 与 echarts.min.js 做本地离线图表，不依赖 CDN",
                    "图表数据源接 工作台账/学习记录/记录.jsonl 与周报三指标", "先做空数据兜底，再按项目主题令牌配色"], "库内为 ECharts 5 离线文件，可直接复用；注意 payload 体积闸门"),
    "echart": ("直接改造", "U-88 学情页（#progress）", "应用/src/modules/progress.js（图表选型规则）",
               ["只取「图表类型选择/多指标对比决策」规则，不引入 CDN 输出流程"], "无可执行脚本，纯规范"),
    "data-report": ("借鉴", "U-88 学情页与周报导出", "应用/src/modules/progress.js；报告模板",
                    ["借鉴 KPI 卡片 + 洞察文字 + 自包含 HTML 的结构", "去除钉钉/MCP 连接器依赖，改为本地 JSON 输入"], "平台绑定：钉钉、MCP 连接器，需本地替换"),
    "data-auto-analyzer": ("直接改造", "U-88 学情页数据分析", "应用/scripts 或独立分析脚本",
                           ["复用 Excel/CSV 读取与指标汇总逻辑，输入改为本地 记录.jsonl 汇总 JSON"], "需确认依赖库（pandas/openpyxl）本机可用"),
    "excel-data-quality": ("借鉴", "台账数据质量检查", "本地数据校验脚本",
                           ["借其 20+ 扫描项做 记录.jsonl / 台账字段完整性检查"], "仅作规则参考，不直接跑其平台流程"),
    "xiaomolong-excel-tool": ("借鉴", "成绩/台账 Excel 读写", "本地脚本或人工导出流程",
                              ["需要处理 .xlsx 时参考其 openpyxl 安全写法与校验步骤"], "不接平台 QWOffice"),
    "local-data-ai": ("借鉴", "本地离线数据处理", "本地脚本",
                      ["参考纯离线处理与数据不出域的做法"], "体量较大，先读 SKILL.md 再取用"),
    "ai-table-multi-data-insights": ("借鉴", "多源数据合并", "本地脚本",
                                     ["只借多表合并/校验思路，钉钉 AI 表格链路跳过"], "平台绑定：钉钉"),
    "aitable-report-ppt": ("借鉴", "报告/PPT 式页面", "学情报告布局",
                           ["借 16:9 报告分页、下钻与导出 PDF 的版式"], "平台绑定：钉钉"),
    "hr-workforce-dashboard": ("借鉴", "看板版式", "学情看板布局参考",
                               ["借 5 类固定看板的布局层级与图表组合"], "领域是 HR，只借版式不借业务口径"),
    "qw-app": ("跳过", "不接入", "—",
               ["平台发布工具，与本地工作台不兼容"], "平台绑定：QW Pages/宜搭/Supabase"),
    "universal-workbench": ("借鉴", "工作台骨架参考", "应用/ 结构参考",
                            ["借其多工作台导航/卡片组织思路；不引入 server 发布链路"], "平台绑定：qwenwork_*、QW Pages、Supabase"),
    "design-md": ("借鉴", "workbench-fx 外观线", "应用/src/styles/（设计令牌与配色）",
                  ["读其 DESIGN.md 模板与设计系统清单，提炼 2-3 套适配学业工作台的主题令牌", "与 docs/风格契约.md 对齐后再落样式"], "体量大（1.1MB），只取 tokens/规范，不整包复制"),
    "color-sense": ("借鉴", "workbench-fx 外观线", "应用/src/styles/ 令牌",
                    ["用其配色系统生成/校验明暗主题对比度"], "需过现有对比度检查"),
    "web-animation-design": ("借鉴", "workbench-fx 外观线", "应用/src/styles/ 动效",
                             ["借动效节奏与降级规则，补页面转场与悬浮反馈"], "遵守 prefers-reduced-motion 与现有动效降级"),
    "docx": ("借鉴", "文档生产", "报告/导出脚本",
             ["需要生成 .docx 时参考其 OOXML 读写与模板流程"], "输出仅限任务要求文档，不做讲义"),
    "pptx": ("借鉴", "文档生产", "报告/PPT",
             ["需要生成 .pptx 时参考其结构校验与模板"], "不自动部署"),
    "xlsx": ("借鉴", "文档生产", "成绩/台账表格",
             ["处理 xlsx 时参考其公式重算与校验要求"], "注意中文字体与路径"),
    "pdf": ("借鉴", "文档生产", "PDF 导出",
            ["PDF 合并/表单/渲染时参考"], "无"),
    "physics-inquiry-experiment": ("仅参考", "物理学科解释", "学科页/教具参考",
                                   ["借控制变量实验的交互结构，内容只做必修一物理"], "内容边界：只做必修一；教具不作为题库"),
    "fun-mathclass": ("仅参考", "数学解释与交互", "学科页参考",
                      ["借数学概念可视化/游戏化反馈思路，匹配人教A版必修一"], "内容边界：只做必修一"),
    "interactive-learning-cards": ("借鉴", "知识点卡片交互", "知识库/卡片视图参考",
                                   ["借闪卡/测验/浏览三模式的信息结构；不引入新题库"], "活动区 0 题，不得把自产题接入"),
    "yuwen-immersive-courseware": ("仅参考", "语文古诗文讲解", "语文必背/课文参考",
                                   ["借古诗文分镜讲解结构；内容以必修上 60 篇口径为准"], "内容边界：必修上；不外扩到选必"),
    "class-score-analysis": ("仅参考", "成绩分析", "学情参考",
                             ["借成绩分析指标与报告结构；不接钉钉成绩单"], "只读方法，不导入外部成绩"),
    "成绩分析看板": ("借鉴", "成绩看板版式", "学情看板参考",
                     ["借得分率表 + 细目表聚合看板的版式与指标"], "不接钉钉在线表格；无成绩数据时不造样本"),
    "出题组卷助手": ("仅参考", "不接入题库", "—",
                     ["只读细目表/组卷校验方法；不得把生成题回流活动区"], "题库隔离：活动区 0 题"),
    "create-skill": ("参考", "写项目 Skill", "本地AGENTS/.skills/",
                     ["写/改项目 Skill 时对照其 frontmatter 与目录规范"], "平台专有字段不照搬"),
    "plugin-creator": ("参考", "写项目 Skill", "本地AGENTS/.skills/",
                       ["参考插件/工具声明结构"], "平台绑定：钉钉/MCP"),
}

def parse_fm(text):
    if not text.startswith("---"):
        return {}
    end = text.find("\n---", 3)
    if end < 0:
        return {}
    fm = {}
    for line in text[3:end].splitlines():
        if ":" in line and not line.startswith(" "):
            k, v = line.split(":", 1)
            fm[k.strip()] = v.strip().strip('"').strip("'")
    return fm

def headings(text):
    hs = []
    for line in text.splitlines():
        if re.match(r"^#{2,3}\s+", line):
            h = re.sub(r"^#{2,3}\s+", "", line).strip()
            if h and h not in hs:
                hs.append(h)
        if len(hs) >= 12:
            break
    return hs

def deps_of(text):
    out = []
    for kw, label in PLATFORM_KWS:
        if kw.lower() in text.lower() and label not in out:
            out.append(label)
    return out

def classify(name, desc, vol):
    n = name.lower()
    blob = (name + " " + desc).lower()
    if vol.startswith("10"):
        return "文档与课件生产", "P1"
    if vol.startswith("07"):
        return "学科教具与学习法", "P1"
    if vol.startswith("08"):
        return "考试学习类（方法参考）", "P1"
    if vol.startswith("04"):
        return "技能编写与平台工具", "P2"
    if vol.startswith("03"):
        return "工作台/应用骨架", "P1"
    if vol.startswith("06"):
        return "数据看板与报告", "P0"
    if vol.startswith("09") or vol.startswith("02"):
        if any(k in n for k in ("data-report", "local-data-ai", "xiaomolong", "excel", "echart", "data-quality", "data-auto", "insight")):
            return "数据看板与报告", "P0"
        return "数据看板与报告", "P1"
    if n == "echart":
        return "数据看板与报告", "P0"
    if any(k in n for k in ("workbench", "qw-app", "qw-pages", "magic-app")):
        return "工作台/应用骨架", "P1"
    if any(k in n for k in ("designkit", "lesson", "ppt", "slides")):
        return "文档与课件生产", "P1"
    if any(k in n for k in ("math", "learning-cards", "physics", "geo", "yuwen", "tutor", "classboard", "english", "formula", "study", "quiz", "exam", "grading", "score", "cuoti", "science", "knowledge")):
        return "学科教具与学习法", "P1"
    if any(k in n for k in ("media", "tapnow", "visual-forge", "creative")):
        return "技能编写与平台工具", "P2"
    if any(k in n for k in ("design", "frontend", "color", "animation", "ux", "ui", "page", "prototype", "awwwards", "impeccable")):
        return "前端外观与动效", "P1"
    if any(k in blob for k in ("工作台", "看板", "图表", "dashboard", "数据可视")):
        return "数据看板与报告", "P1"
    if any(k in blob for k in ("课件", "教案", "文档", "word", "excel", "pdf", "ppt")):
        return "文档与课件生产", "P1"
    if any(k in blob for k in ("物理", "地理", "语文", "数学", "英语", "教学", "教具", "学习")):
        return "学科教具与学习法", "P1"
    return "通用参考", "P2"

def preset_for(name, cat, prio, deps, desc):
    if name in CURATED:
        action, task, target, steps, risk = CURATED[name]
        return {"action": action, "task": task, "target": target, "steps": steps, "risk": risk}
    bound = "、".join(deps)
    if cat == "数据看板与报告":
        return {"action": "借鉴" if deps else "直接改造", "task": "U-88 学情页（#progress）",
                "target": "应用/src/modules/progress.js；本地分析脚本",
                "steps": ["先读 SKILL.md 确认输入输出，再接 工作台账/学习记录/记录.jsonl", "图表/报告结构可复用，平台调用改本地实现"],
                "risk": (f"平台绑定：{bound}，需本地替换" if deps else "注意 payload 体积与空数据兜底")}
    if cat == "前端外观与动效":
        return {"action": "借鉴", "task": "workbench-fx 外观线", "target": "应用/src/styles/",
                "steps": ["提取设计令牌/动效规范，对齐 docs/风格契约.md", "落样式前先跑外观检查"],
                "risk": "不整包引入外部框架；保持主题令牌单一源"}
    if cat == "文档与课件生产":
        return {"action": "借鉴", "task": "文档/报告导出", "target": "按任务输出",
                "steps": ["需要该格式时读对应脚本与模板", "注意中文字体与本地路径"],
                "risk": "不做讲义/题海；不自动部署"}
    if cat == "学科教具与学习法":
        return {"action": "仅参考", "task": "学科解释/交互参考", "target": "学科页参考",
                "steps": ["借交互/讲解结构，内容裁剪到必修一/必修上"], "risk": "内容边界：只做必修一/必修上；不造题"}
    if cat == "考试学习类（方法参考）":
        return {"action": "仅参考", "task": "方法参考", "target": "—",
                "steps": ["只读方法，不接自产题库，不回流活动区"], "risk": "题库隔离：活动区 0 题"}
    if cat == "工作台/应用骨架":
        d2 = bound or "无"
        return {"action": "借鉴" if not deps else "跳过", "task": "工作台结构参考" if not deps else "不接入",
                "target": "应用/ 结构参考" if not deps else "—",
                "steps": (["借结构/交互组织，走本地应用服务"] if not deps else ["平台发布链路与本地产品不兼容"]),
                "risk": f"平台绑定：{d2}"}
    if cat == "技能编写与平台工具":
        return {"action": "参考", "task": "写项目 Skill", "target": "本地AGENTS/.skills/",
                "steps": ["对照其规范写 SKILL.md；平台专有字段不照搬"], "risk": (f"平台绑定：{bound}" if deps else "无")}
    return {"action": "暂存", "task": "按需查阅", "target": "—", "steps": ["先读 SKILL.md 判断是否相关"], "risk": "无"}

def discover(root):
    mf = root / "manifest.json"
    if mf.exists():
        try:
            m = json.loads(mf.read_text(encoding="utf-8"))
            pkgs = []
            if isinstance(m.get("volumes"), list):
                for v in m["volumes"]:
                    for p in v.get("packages", []):
                        pkgs.append({"volume": v.get("name", ""), "name": p["name"], "kind": p.get("kind", "skill"),
                                     "path": p.get("path", ""), "desc": p.get("description", ""),
                                     "files": p.get("files", 0), "bytes": p.get("bytes", 0),
                                     "keyFiles": p.get("keyFiles", [])})
                if pkgs:
                    return pkgs, m.get("stats", {})
        except Exception:
            pass
    pkgs = []
    for sk in sorted(root.rglob("SKILL.md")):
        if any(part in ("_整理", "node_modules") for part in sk.parts):
            continue
        d = sk.parent
        try:
            rel = str(d.relative_to(root)).replace("\\", "/")
        except ValueError:
            rel = d.name
        texts = sk.read_text(encoding="utf-8", errors="ignore")
        fm = parse_fm(texts)
        files = [f for f in d.rglob("*") if f.is_file()]
        pkgs.append({"volume": rel.split("/")[0] if "/" in rel else "", "name": d.name, "kind": "skill",
                     "path": rel, "desc": fm.get("description", ""), "files": len(files),
                     "bytes": sum(f.stat().st_size for f in files), "keyFiles": ["SKILL.md"]})
    if not pkgs:
        files = [f for f in root.rglob("*") if f.is_file() and "_整理" not in f.parts]
        pkgs.append({"volume": "未分卷", "name": root.name, "kind": "data", "path": ".", "desc": "通用文件集合",
                     "files": len(files), "bytes": sum(f.stat().st_size for f in files), "keyFiles": []})
    return pkgs, {"files": sum(p["files"] for p in pkgs), "bytes": sum(p["bytes"] for p in pkgs)}

def main():
    if len(sys.argv) < 2:
        print("usage: preset_resources.py <root>"); sys.exit(1)
    root = Path(sys.argv[1]).resolve()
    out = root / "_整理"; out.mkdir(exist_ok=True)
    raw, stats = discover(root)
    pkgs = []
    for p in raw:
        pdir = root / p["path"]
        skills = sorted(pdir.rglob("SKILL.md")) if pdir.exists() else []
        skill = skills[0] if skills else None
        text = skill.read_text(encoding="utf-8", errors="ignore") if skill else ""
        fm = parse_fm(text)
        md = re.sub(r"\s+", " ", p.get("desc", "")).strip()
        fdesc = fm.get("description_zh") or fm.get("summary") or fm.get("description") or ""
        desc = md if (not fdesc or fdesc.strip() == "|" or len(fdesc.strip()) < 8 or fdesc.startswith("|")) else (fdesc if len(fdesc) >= len(md) * 0.6 else md)
        files = [f for f in pdir.rglob("*") if f.is_file()] if pdir.exists() else []
        rel_files = [str(f.relative_to(pdir)).replace("\\", "/") for f in files]
        top_dirs = sorted({r.split("/")[0] + "/" for r in rel_files if "/" in r})
        scripts = [r for r in rel_files if r.endswith((".py", ".js", ".mjs", ".sh", ".ps1"))][:10]
        deps = deps_of(text)
        cat, prio = classify(p["name"], desc, p["volume"])
        preset = preset_for(p["name"], cat, prio, deps, desc)
        pkgs.append({
            "volume": p["volume"], "name": p["name"], "kind": p.get("kind", "skill"), "path": p["path"],
            "files": p.get("files", len(files)), "kb": round(p.get("bytes", 0) / 1024, 1),
            "display": fm.get("displayName") or fm.get("display_name") or fm.get("name_zh") or p["name"],
            "version": fm.get("version", ""), "source": fm.get("install_source", ""),
            "desc": re.sub(r"\s+", " ", desc)[:300],
            "keyFiles": p.get("keyFiles", []), "headings": headings(text) if text else [],
            "top_dirs": top_dirs, "scripts": scripts, "deps": deps, "cat": cat, "prio": prio,
            "preset": preset,
        })
    (out / "包索引.json").write_text(json.dumps(pkgs, ensure_ascii=False, indent=2), encoding="utf-8")
    (out / "接入预设.json").write_text(json.dumps(
        [{"卷": x["volume"], "包": x["name"], "类别": x["cat"], "优先级": x["prio"],
          "动作": x["preset"]["action"], "目标任务": x["preset"]["task"], "落点": x["preset"]["target"],
          "步骤": x["preset"]["steps"], "风险": x["preset"]["risk"], "平台绑定": x["deps"], "路径": x["path"]} for x in pkgs],
        ensure_ascii=False, indent=2), encoding="utf-8")
    with (out / "包清单.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["分卷", "包名", "中文名", "类型", "类别", "优先级", "动作", "目标任务", "文件数", "KB", "平台绑定", "版本", "入口文件", "描述", "路径"])
        for x in pkgs:
            w.writerow([x["volume"], x["name"], x["display"], x["kind"], x["cat"], x["prio"], x["preset"]["action"], x["preset"]["task"],
                        x["files"], x["kb"], "、".join(x["deps"]) or "无", x["version"], "、".join(x["keyFiles"][:2]), x["desc"], x["path"]])
    rep = ["# 资源库 · 逐包报告（自动生成）", "",
           f"根目录：`{root.name}`　规模：{len(pkgs)} 包 / {stats.get('files', '')} 文件 / {round(stats.get('bytes', 0) / 1048576, 1)} MB。",
           "配套：`包清单.csv`、`包索引.json`、`接入预设.md`、`接入预设.json`。", "",
           "## 一、总览", "", "| 优先级 | 类别 | 包数 |", "| --- | --- | ---: |"]
    for (prio, cat), n in sorted(Counter((x["prio"], x["cat"]) for x in pkgs).items()):
        rep.append(f"| {prio} | {cat} | {n} |")
    rep += ["", "| 分卷 | 包 | 类型 | 类别 | 优先级 | 动作 | KB | 平台绑定 |", "| --- | --- | --- | --- | --- | --- | ---: | --- |"]
    for x in pkgs:
        rep.append(f"| {x['volume'][:2]} | `{x['name']}` | {x['kind']} | {x['cat']} | {x['prio']} | {x['preset']['action']} | {x['kb']} | {'、'.join(x['deps']) or '无'} |")
    rep += ["", "## 二、逐包报告", ""]
    cur_vol = None
    for x in pkgs:
        if x["volume"] != cur_vol:
            cur_vol = x["volume"]; rep += [f"### {cur_vol or '未分卷'}", ""]
        rep += [f"#### {x['name']}（{x['display']}）", "",
                f"- **定位**：{x['cat']} · {x['prio']} · {x['kind']} · 版本 {x['version'] or '未标注'} · 来源 {x['source'] or '未标注'}",
                f"- **是什么**：{x['desc']}",
                f"- **文件构成**：{x['files']} 个文件 / {x['kb']} KB" + (f"；顶层：{'、'.join(x['top_dirs'])}" if x["top_dirs"] else "") + (f"；脚本：{'、'.join(x['scripts'])}" if x["scripts"] else ""),
                f"- **入口**：{'、'.join(x['keyFiles'][:4]) or '见目录'}",
                f"- **平台依赖**：{'、'.join(x['deps']) or '无（可纯本地运行/阅读）'}"]
        if x["headings"]:
            rep.append(f"- **章节**：{' / '.join(x['headings'])}")
        rep += [f"- **预设**：动作「{x['preset']['action']}」→ 任务「{x['preset']['task']}」；落点 {x['preset']['target']}；风险 {x['preset']['risk']}", ""]
    (out / "逐包报告.md").write_text("\n".join(rep) + "\n", encoding="utf-8")
    pre = ["# 资源库 · 接入预设（自动生成）", "",
           "对每个资源包给出：动作（直接改造／借鉴／仅参考／参考／跳过／暂存）、目标任务、落点、步骤、风险。预设只是方案，不改产品源码。", "",
           "## 总表", "", "| 卷 | 包 | 类别 | 优先级 | 动作 | 目标任务 | 落点 |", "| --- | --- | --- | --- | --- | --- | --- |"]
    for x in pkgs:
        pre.append(f"| {x['volume'][:2]} | `{x['name']}` | {x['cat']} | {x['prio']} | {x['preset']['action']} | {x['preset']['task']} | {x['preset']['target']} |")
    pre += ["", "## 逐包预设", ""]
    by_action = {}
    for x in pkgs:
        by_action.setdefault(x["preset"]["action"], []).append(x)
    for action in ["直接改造", "借鉴", "参考", "仅参考", "暂存", "跳过"]:
        items = by_action.get(action, [])
        if not items:
            continue
        pre += [f"### {action}（{len(items)}）", ""]
        for x in items:
            pre += [f"#### {x['name']} → {x['preset']['task']}", "",
                    f"- **落点**：{x['preset']['target']}",
                    f"- **步骤**：" + "；".join(x["preset"]["steps"]),
                    f"- **风险/边界**：{x['preset']['risk']}"]
            if x["deps"]:
                pre.append(f"- **平台绑定**：{'、'.join(x['deps'])}")
            pre.append("")
    pre += ["## 执行顺序", "",
            "1. 直接改造：echarts-master / echart（离线 ECharts）→ U-88 学情页，输入 = 记录.jsonl 汇总。",
            "2. 借鉴：data-report 的 KPI 报告结构、成绩看板版式、设计令牌与文档脚本。",
            "3. 仅参考：学科教具与考试类，严格执行必修一/必修上边界与题库隔离。",
            "4. 跳过：平台发布/平台工具绑定包，除非先做本地替换。"]
    (out / "接入预设.md").write_text("\n".join(pre) + "\n", encoding="utf-8")
    print(f"packages={len(pkgs)} actions={dict(Counter(x['preset']['action'] for x in pkgs))}")

if __name__ == "__main__":
    main()
