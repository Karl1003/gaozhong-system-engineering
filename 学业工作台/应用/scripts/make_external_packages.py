#!/usr/bin/env python3
"""Build self-contained handoff packages for external AI clients.

External chat clients (Qwen, Yuanbao, Zhipu Qingyan) cannot read the local
workspace, so every package contains the task brief, only the relevant input
files or snippets, an output contract, and an acceptance checklist.

Usage:
    python make_external_packages.py
    python make_external_packages.py --out "<产品根>/交接/外派包-20261209"
    python make_external_packages.py --task P1-2 --task M3-status
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / "应用"
HANDOFF = ROOT / "交接" / "GLM-全量交接-20261209"
DEFAULT_OUT = ROOT / "交接" / "外派包-20261209"

FORBIDDEN_PARTS = {
    "网页版",
    "src/data.js",
    "data.js",
    "node_modules",
    ".git",
    "__pycache__",
}


def ensure_out(path: Path) -> None:
    path.mkdir(parents=True, exist_ok=True)


def rel(path: Path) -> str:
    return str(path.relative_to(ROOT)).replace("\\", "/")


def copy_input(src: Path, dest: Path, label: str | None = None) -> dict:
    if not src.is_file():
        raise FileNotFoundError(f"输入不存在：{src}")
    if rel(src).endswith("src/data.js") or "网页版" in src.parts:
        raise ValueError(f"禁止打包：{src}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dest)
    return {
        "name": label or src.name,
        "source": rel(src),
        "bytes": src.stat().st_size,
        "packed": str(dest.relative_to(dest.parents[0])).replace("\\", "/"),
    }


def write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")


def extract_js_function(source: str, name: str) -> str:
    """Extract a top-level function by next top-level function boundary."""
    lines = source.splitlines()
    start = None
    for i, line in enumerate(lines):
        if re.match(rf"^function\s+{re.escape(name)}\s*\(", line):
            start = i
            break
    if start is None:
        return f"// [未找到 function {name}]"
    end = len(lines)
    for j in range(start + 1, len(lines)):
        if re.match(r"^function\s+\w+\s*\(", lines[j]):
            end = j
            break
    return "\n".join(lines[start:end]).rstrip() + "\n"


def extract_md_section(source: str, heading_prefix: str) -> str:
    lines = source.splitlines()
    start = None
    for i, line in enumerate(lines):
        if line.startswith("## ") and line[3:].strip().startswith(heading_prefix):
            start = i
            break
    if start is None:
        return f"<!-- 未找到章节：{heading_prefix} -->\n"
    end = len(lines)
    for j in range(start + 1, len(lines)):
        if lines[j].startswith("## "):
            end = j
            break
    return "\n".join(lines[start:end]).rstrip() + "\n"


def extract_lines(source: str, patterns: list[str], context: int = 4) -> str:
    lines = source.splitlines()
    hits: set[int] = set()
    for i, line in enumerate(lines):
        if any(p in line for p in patterns):
            hits.update(range(max(0, i - context), min(len(lines), i + context + 1)))
    if not hits:
        return "// 未找到匹配片段\n"

    def clip(line: str, line_no: int) -> str:
        # 知识库源里有 10 MB 级单行数据对象，不能整行塞进外派包。
        if len(line) <= 1200:
            return line
        positions = [line.find(p) for p in patterns if p in line]
        pos = min(positions) if positions else 0
        start = max(0, pos - 300)
        end = min(len(line), pos + 700)
        return f"...[行内截取 {start}:{end}]..." + line[start:end] + "..."

    out: list[str] = []
    last = -2
    for i in sorted(hits):
        if i != last + 1:
            out.append("// ----")
        out.append(f"{i + 1:>6}: {clip(lines[i], i)}")
        last = i
    return "\n".join(out) + "\n"


def make_task_md(task: dict, inputs: list[dict]) -> str:
    input_lines = "\n".join(
        f"- `INPUT/{item['packed']}` ← `{item['source']}`（{item['bytes']} B）"
        for item in inputs
    )
    do_lines = "\n".join(f"{i}. {x}" for i, x in enumerate(task["do"], 1))
    dont_lines = "\n".join(f"- {x}" for x in task["dont"])
    deliver_lines = "\n".join(f"- {x}" for x in task["deliver"])
    return f"""# 外派任务 · {task['title']}

- 任务编号：`{task['id']}`
- 推荐客户端：**{task['client']}**
- 备选：{task.get('backup', '腾讯元宝 / 智谱清言')}
- 产品版本：`3.7.4-M5D17`
- 生成日期：2026-12-09

## 背景

{task['background']}

## 输入文件

{input_lines}

> 所有路径都在本包的 `INPUT/` 下。不要假设你能访问 `<产品根>`，也不要要求更多仓库文件；缺什么就在交付里写“需要补充”。

## 要做什么

{do_lines}

## 不要做

{dont_lines}

## 交付格式

{deliver_lines}

## 完成标准

{task['acceptance']}

## 重要提醒

- 这是“初稿/补丁”任务，不是最终交付。主助手会落盘、合并、跑构建和浏览器验收。
- 不要声称“已完成”而不给完整文件或可应用 diff。
- 不要编造教材定义、题目答案、来源或计数。
- 如果输入不足，先列出缺口，不要猜。
"""


def make_acceptance(task: dict) -> str:
    checks = "\n".join(f"- [ ] {x}" for x in task["checks"])
    return f"""# 验收清单 · {task['title']}

{checks}

## 统一门禁（由主助手执行，不要求客户端执行）

- `node --check` 目标 JS 文件。
- `python 应用/scripts/check-engineering-contract.py` ≥ `PASS 60 / FAIL 0`。
- `node 应用/scripts/check-contrast.js` 20/20 PASS。
- `node 应用/scripts/check-paths.mjs` 零盘符。
- `node 应用/scripts/check-modules.mjs` PASS。
- `build-web.ps1` 成功；不部署、不改 `网页版/`。
"""


def make_output_readme(task: dict) -> str:
    return f"""# 输出目录 · {task['title']}

把交付物写在本目录，文件名按 `TASK.md` 的要求。建议：

- 代码：完整文件，或 `.diff` / `.patch`；不要只贴片段。
- 说明：`交付说明.md`，写改动点、假设、未做项、风险。
- 测试：`测试用例.md`，写输入、期望、实际（如无法执行就写静态用例）。
- 不要修改 `INPUT/` 下的原文件。

主助手会把这个目录的产出合并回 `<产品根>/应用`。
"""


def package_task(task: dict, out_root: Path) -> Path:
    task_dir = out_root / task["id"]
    task_dir.mkdir(parents=True, exist_ok=True)
    (task_dir / "INPUT").mkdir(parents=True, exist_ok=True)
    (task_dir / "OUTPUT").mkdir(parents=True, exist_ok=True)

    inputs: list[dict] = []

    for item in task.get("inputs", []):
        src = ROOT / item["src"]
        dest = task_dir / "INPUT" / item.get("as", src.name)
        inputs.append(copy_input(src, dest, item.get("as")))

    for item in task.get("extracts", []):
        src = ROOT / item["src"]
        text = src.read_text(encoding="utf-8", errors="replace")
        parts = [f"// 摘自 {rel(src)}；仅作聚焦参考，完整文件见 INPUT/。\n"]
        for fn in item["functions"]:
            parts.append(f"\n// ===== function {fn} =====\n")
            parts.append(extract_js_function(text, fn))
        dest = task_dir / "INPUT" / item["as"]
        write_text(dest, "\n".join(parts))
        inputs.append({
            "name": item["as"],
            "source": rel(src) + "（函数摘录）",
            "bytes": dest.stat().st_size,
            "packed": item["as"],
        })

    for item in task.get("md_sections", []):
        src = ROOT / item["src"]
        text = src.read_text(encoding="utf-8", errors="replace")
        dest = task_dir / "INPUT" / item["as"]
        write_text(dest, extract_md_section(text, item["heading"]))
        inputs.append({
            "name": item["as"],
            "source": rel(src) + f"（章节：{item['heading']}）",
            "bytes": dest.stat().st_size,
            "packed": item["as"],
        })

    for item in task.get("line_extracts", []):
        src = ROOT / item["src"]
        text = src.read_text(encoding="utf-8", errors="replace")
        dest = task_dir / "INPUT" / item["as"]
        write_text(dest, extract_lines(text, item["patterns"], item.get("context", 4)))
        inputs.append({
            "name": item["as"],
            "source": rel(src) + "（关键字上下文）",
            "bytes": dest.stat().st_size,
            "packed": item["as"],
        })

    write_text(task_dir / "TASK.md", make_task_md(task, inputs))
    write_text(task_dir / "ACCEPTANCE.md", make_acceptance(task))
    write_text(task_dir / "OUTPUT" / "README.md", make_output_readme(task))

    manifest = {
        "schema": "external-task-package/v1",
        "task": task["id"],
        "title": task["title"],
        "client": task["client"],
        "backup": task.get("backup"),
        "product": "守中致通 · 学业工作台",
        "version": "3.7.4-M5D17",
        "created": "2026-12-09",
        "inputs": inputs,
        "outputs": task["deliver"],
        "acceptance": task["checks"],
        "constraints": task["dont"],
    }
    write_text(task_dir / "manifest.json", json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")

    zip_path = out_root / f"{task['id']}.zip"
    if zip_path.exists():
        zip_path.unlink()
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in sorted(task_dir.rglob("*")):
            if p.is_file():
                zf.write(p, p.relative_to(task_dir))
    return zip_path


TASKS: list[dict] = [
    {
        "id": "01-P1-2-progress-merge",
        "title": "P1-2 旧库与新应用进度合并",
        "client": "通义千问",
        "backup": "腾讯元宝",
        "background": "主应用使用 xy-v2-tasks-v1、xy-v2-quiz-v1、xy-v2-card-review-v1；旧知识库使用 dsh-wrong-quiz、v4prose。需要在同一 origin 下把旧错题/旧说明状态合并到新应用，旧键不删除，迁移只做一次。",
        "do": [
            "阅读 INPUT/app.js 中的 loadQuiz/saveQuiz/loadTasks/loadReview/loadPins，确认新键的数据结构。",
            "阅读 INPUT/legacy-storage-snippets.txt，确认旧键 dsh-wrong-quiz、v4prose 的实际结构。",
            "阅读 INPUT/legacy-quiz-map.js：旧 key 与新题号不同，必须用 map 转换，不能直接拿旧 key 当新题号。",
            "写一个独立函数 migrateLegacyProgress(storage = localStorage, options = {})，返回 {migrated, wrongAdded, skipped, unmapped, reason} 报告。",
            "错题按新题号去重；复习卡按卡片 ID 去重；任务按 ID 去重；只加不覆盖新键已有数据。",
            "写 xy-migrated-v1 标记；重复调用不得重复累加；旧键保留只读，不删除。",
            "输出完整 JS 文件和测试用例；测试用例至少覆盖：空旧键、重复迁移、新旧同 ID、坏 JSON、无 localStorage、映射缺失。",
        ],
        "dont": [
            "不要改 app.js、today.js 或任何现有文件。",
            "不要删除 dsh-wrong-quiz / v4prose / 任何新键。",
            "不要编造题目 ID 或卡片 ID。",
            "不要执行部署、构建或浏览器操作。",
        ],
        "deliver": [
            "OUTPUT/migrateLegacyProgress.js（完整文件，带少量必要注释）。",
            "OUTPUT/测试用例.md（输入、期望、边界）。",
            "OUTPUT/交付说明.md（假设、未做项、风险）。",
        ],
        "acceptance": "函数可直接粘入浏览器控制台或 state.js；重复执行不重复累加；旧键不动；坏 JSON 不抛异常。",
        "checks": [
            "migrateLegacyProgress 是纯函数式入口，storage 可注入，便于测试。",
            "迁移报告包含 migrated / wrongAdded / skipped / reason。",
            "重复调用第二次 wrongAdded 为 0。",
            "坏 JSON 回退为空对象，不抛异常。",
            "没有删除任何旧键。",
        ],
        "inputs": [
            {"src": "应用/src/app.js", "as": "app.js"},
            {"src": "应用/src/modules/today.js", "as": "today.js"},
            {"src": "应用/src/legacy-quiz-map.js", "as": "legacy-quiz-map.js"},
        ],
        "extracts": [
            {"src": "应用/src/app.js", "as": "聚焦片段-存储.js", "functions": ["loadQuiz", "saveQuiz", "loadTasks", "loadReview", "loadPins"]},
        ],
        "line_extracts": [
            {"src": "源/知识库/index.html", "as": "legacy-storage-snippets.txt", "patterns": ["dsh-wrong-quiz", "v4prose"], "context": 5},
        ],
        "md_sections": [
            {"src": "交接/GLM-全量交接-20261209/03-全量任务清单.md", "as": "任务原文-P1-2.md", "heading": "P1-2"},
        ],
    },
    {
        "id": "02-M3-status-module",
        "title": "M3 status 模块初稿",
        "client": "通义千问",
        "backup": "腾讯元宝",
        "background": "M1/M2 已建立 WB.register 运行时，today 是第一个模块。现在把状态页迁成独立 status 模块，保留诊断与内容债数字，学习面不出现维护词。",
        "do": [
            "阅读 INPUT/app.js 的 viewStatus/moduleCtx/render 段，阅读 registry.js、router.js、modules.index.js、today.js。",
            "新增 src/modules/status.js：manifest id=status、route=#status、kind=view、styleSlot=K2；mount/unmount 参考 today.js。",
            "只读 ctx.data.manifest、ctx.data.contentDebt；不要直接读 DATA。",
            "根节点写 data-wb-module='status'、data-wb-slot='K2'；事件只绑在 root 内。",
            "给出 modules.index.js 的最小登记 diff；不要改 app.js 的其他视图。",
        ],
        "dont": [
            "不要动 today.js 的行为。",
            "不要把 1.35 MB 的 src/data.js 复制进包或输出。",
            "不要改导航结构；主导航仍是 4 项。",
            "不要删除 app.js 里的旧 viewStatus fallback，等主助手验收后再删。",
        ],
        "deliver": [
            "OUTPUT/status.js（完整文件）。",
            "OUTPUT/modules.index.diff（只加 status 登记）。",
            "OUTPUT/交付说明.md（ctx 依赖、未做项）。",
        ],
        "acceptance": "#status 的 [data-wb-module] 为 1；状态页数字与现页一致；其他视图仍走 fallback；控制台无 error。",
        "checks": [
            "manifest 字段完整：id/title/route/kind/styleSlot/data/version。",
            "mount 设置 root.dataset.wbModule 和 wbSlot，unmount 清理。",
            "不直接访问 DATA / localStorage。",
            "modules.index.diff 只增加一行登记，不改 today。",
        ],
        "inputs": [
            {"src": "应用/src/app.js", "as": "app.js"},
            {"src": "应用/src/registry.js", "as": "registry.js"},
            {"src": "应用/src/router.js", "as": "router.js"},
            {"src": "应用/src/modules.index.js", "as": "modules.index.js"},
            {"src": "应用/src/modules/today.js", "as": "today.js"},
            {"src": "应用/index.html", "as": "index.html"},
        ],
        "extracts": [
            {"src": "应用/src/app.js", "as": "聚焦片段-运行时.js", "functions": ["viewStatus", "moduleCtx", "render", "navigate"]},
        ],
        "md_sections": [
            {"src": "交接/GLM-全量交接-20261209/03-全量任务清单.md", "as": "任务原文-M3.md", "heading": "M3"},
        ],
    },
    {
        "id": "03-M3-settings-mount",
        "title": "M3 settings 挂载点调整",
        "client": "智谱清言",
        "backup": "腾讯元宝",
        "background": "settings 是全局弹层，不做路由模块。现在要保留 WBSettings，把挂载点从 app.js 移到 config/settings.js 自身，并修 #settings 直达。",
        "do": [
            "阅读 INPUT/settings.js、app.js 的 openStyleSettings / 启动段、index.html。",
            "给出 config/settings.js 的最小 diff：初始化/打开不依赖 app.js；保留 WBSettings 公共 API。",
            "给出 app.js 的最小 diff：移除重复挂载点；启动时若 hash 为 #settings，等 WBSettings 可用后打开。",
            "确认导航“更多 → 外观设置”、Ctrl/Cmd+,、#settings 三条路径都打开同一个弹层。",
            "列出保存/取消/Esc 的回滚路径与风险。",
        ],
        "dont": [
            "不要重写 settings.js 的七个栏目。",
            "不要改导航四项。",
            "不要删除 #status 侧栏入口。",
            "不要动网页版/或部署。",
        ],
        "deliver": [
            "OUTPUT/settings.diff（config/settings.js）。",
            "OUTPUT/app.diff（src/app.js）。",
            "OUTPUT/验收说明.md（三条入口、保存/取消/Esc）。",
        ],
        "acceptance": "三条设置入口都可用；保存刷新仍生效；取消回滚；Esc 关闭；控制台无错误。",
        "checks": [
            "WBSettings 仍暴露 open/close/save/cancel 等现有 API。",
            "#settings 直达有等待 WBSettings 的兜底，不白屏。",
            "input[type=color] 初始值不是非法的 auto。",
            "diff 只动挂载点与启动段，不改栏目 UI。",
        ],
        "inputs": [
            {"src": "应用/config/settings.js", "as": "settings.js"},
            {"src": "应用/src/app.js", "as": "app.js"},
            {"src": "应用/index.html", "as": "index.html"},
        ],
        "extracts": [
            {"src": "应用/src/app.js", "as": "聚焦片段-设置.js", "functions": ["openStyleSettings", "navigate", "render", "moduleCtx"]},
        ],
    },
    {
        "id": "04-M4-methods-module",
        "title": "M4 methods 模块初稿",
        "client": "通义千问",
        "backup": "腾讯元宝",
        "background": "methods 是认知元层页面，依赖 ctx.data.methods。它比知识页小，适合作为 M4 的第一个模块。",
        "do": [
            "阅读 INPUT/app.js 的 viewMethods、moduleCtx、render，阅读 today.js 的模块写法。",
            "新增 src/modules/methods.js：manifest id=methods、route=#methods、kind=view、styleSlot=K1。",
            "保留方法卡展开、三动作筛选、换一个、JSON 方法数据读取。",
            "事件只绑在模块 root；不使用 document 全局事件。",
            "给出 modules.index.js 的最小登记 diff。",
        ],
        "dont": [
            "不要迁 practice/knowledge。",
            "不要改导航四项。",
            "不要复制 data.js 整包。",
            "不要改方法数据内容。",
        ],
        "deliver": [
            "OUTPUT/methods.js（完整文件）。",
            "OUTPUT/modules.index.diff。",
            "OUTPUT/交付说明.md（ctx 依赖、未做项）。",
        ],
        "acceptance": "#methods 的 [data-wb-module] 为 1；展开/筛选/换一个与现页一致；其他视图 fallback 正常。",
        "checks": [
            "manifest 字段完整，styleSlot=K1。",
            "只读 ctx.data.methods，不直接读 DATA。",
            "展开、筛选、换一个三个行为都有处理函数。",
            "unmount 清理 root 与 dataset。",
        ],
        "inputs": [
            {"src": "应用/src/app.js", "as": "app.js"},
            {"src": "应用/src/registry.js", "as": "registry.js"},
            {"src": "应用/src/router.js", "as": "router.js"},
            {"src": "应用/src/modules.index.js", "as": "modules.index.js"},
            {"src": "应用/src/modules/today.js", "as": "today.js"},
            {"src": "应用/index.html", "as": "index.html"},
        ],
        "extracts": [
            {"src": "应用/src/app.js", "as": "聚焦片段-methods.js", "functions": ["viewMethods", "moduleCtx", "render", "openMethod", "navigate"]},
        ],
    },
    {
        "id": "05-P1-5-build-data",
        "title": "P1-5 / M7 数据管线骨架",
        "client": "通义千问",
        "backup": "腾讯元宝",
        "background": "content/ 是事实源，src/data.js 是旧快照。需要从 content/ 生成 src/data/core.js、题库、card-content 等，目标是不再维护 1.35 MB 整包。",
        "do": [
            "阅读 INPUT/content-manifest.json、content-README.md、tool-index.json、board-index.json、gates.json、sample-card.js。",
            "写 scripts/build-data.mjs 骨架：读 content/，校验 schema（至少 id/subject/board/status/source），生成 core.js 与按板块 card-content。",
            "输出必须幂等：同一输入重复运行字节一致；生成物不含盘符路径。",
            "先写最小可运行版本，不要一次实现所有题型；把未实现项列为 TODO。",
            "给出 src/data.js 删除前的兼容读取方案（只写方案，不删文件）。",
        ],
        "dont": [
            "不要读或复制 1.35 MB 的 src/data.js 全文。",
            "不要直接删 src/data.js。",
            "不要改 app.js 的业务逻辑。",
            "不要生成无来源的知识定义。",
        ],
        "deliver": [
            "OUTPUT/build-data.mjs（完整脚本骨架）。",
            "OUTPUT/schema.md（字段、校验、幂等策略）。",
            "OUTPUT/TODO.md（未实现项与风险）。",
        ],
        "acceptance": "脚本骨架能在 Node 下解析参数并给出清晰报错；schema 与 content 样本一致；幂等方案可验证。",
        "checks": [
            "有 --check / --out 至少两个参数或等价开关。",
            "schema 校验失败时指出文件与字段。",
            "生成物路径不写死盘符。",
            "明确不覆盖 src/data.js，先并存。",
        ],
        "inputs": [
            {"src": "content/manifest.json", "as": "content-manifest.json"},
            {"src": "content/README.md", "as": "content-README.md"},
            {"src": "content/indexes/tool-index.json", "as": "tool-index.json"},
            {"src": "content/indexes/board-index.json", "as": "board-index.json"},
            {"src": "content/indexes/gates.json", "as": "gates.json"},
            {"src": "应用/data/card-content/HX-B04.js", "as": "sample-card.js"},
        ],
        "md_sections": [
            {"src": "交接/GLM-全量交接-20261209/03-全量任务清单.md", "as": "任务原文-P1-5.md", "heading": "P1-5"},
        ],
    },
    {
        "id": "06-M5-board-module",
        "title": "M5 board 模块初稿",
        "client": "通义千问",
        "backup": "腾讯元宝",
        "background": "知识面模块化先做 board 单页，避免一次迁 knowledge/card/periodic。board 依赖板块索引和单板块卡片数据。",
        "do": [
            "阅读 INPUT/app.js 的 viewBoard、openBoard、moduleCtx、render，阅读 today.js。",
            "新增 src/modules/board.js：manifest id=board、route 按现有 viewBoard 实际路由、kind=view、styleSlot=K1。",
            "只读 ctx.data.boards 与单板块 cards；不要整包加载 data.js。",
            "保留板块标题、卡片列表、卡片点击、返回知识页。",
            "给出 modules.index.js 的最小登记 diff。",
        ],
        "dont": [
            "不要迁 knowledge/card/periodic。",
            "不要改 43 板块数据。",
            "不要改导航四项。",
            "不要引入新路由格式；先兼容现有路由。",
        ],
        "deliver": [
            "OUTPUT/board.js（完整文件）。",
            "OUTPUT/modules.index.diff。",
            "OUTPUT/交付说明.md（路由、ctx 依赖、未做项）。",
        ],
        "acceptance": "现有板块路由可达；[data-wb-module] 为 1；卡片列表与点击正常；其他视图 fallback 不白屏。",
        "checks": [
            "manifest 字段完整，styleSlot=K1。",
            "不直接读 DATA 整包。",
            "保留返回知识页与卡片点击。",
            "卸载后 root 清空。",
        ],
        "inputs": [
            {"src": "应用/src/app.js", "as": "app.js"},
            {"src": "应用/src/registry.js", "as": "registry.js"},
            {"src": "应用/src/router.js", "as": "router.js"},
            {"src": "应用/src/modules.index.js", "as": "modules.index.js"},
            {"src": "应用/src/modules/today.js", "as": "today.js"},
            {"src": "应用/index.html", "as": "index.html"},
            {"src": "content/indexes/board-index.json", "as": "board-index.json"},
            {"src": "应用/data/card-content/HX-B04.js", "as": "sample-card.js"},
        ],
        "extracts": [
            {"src": "应用/src/app.js", "as": "聚焦片段-board.js", "functions": ["viewBoard", "openBoard", "openCardPage", "moduleCtx", "render"]},
        ],
    },
    {
        "id": "07-M6-toolbox-module",
        "title": "M6 toolbox 模块初稿",
        "client": "智谱清言",
        "backup": "通义千问",
        "background": "工具箱有 17 个工具卡、分组、固定、悬浮和 ?embed=1 iframe。M6 先迁 toolbox 单页，build 建设区后续再做。",
        "do": [
            "阅读 INPUT/app.js 的 viewToolbox、openTool、openFloatTool、moduleCtx、render。",
            "新增 src/modules/toolbox.js：manifest id=toolbox、route=#toolbox、kind=view、styleSlot=K2。",
            "只读 ctx.data.tools 或等价索引；保留 17 工具计数、分组、固定、悬浮、?embed=1 iframe。",
            "给出 modules.index.js 的最小登记 diff。",
            "列出 iframe 加载失败时的降级提示。",
        ],
        "dont": [
            "不要改 17 个工具的数据。",
            "不要把 iframe 改成新窗口唯一入口。",
            "不要迁 build 建设区。",
            "不要改导航四项。",
        ],
        "deliver": [
            "OUTPUT/toolbox.js（完整文件）。",
            "OUTPUT/modules.index.diff。",
            "OUTPUT/交付说明.md（iframe 参数、未做项）。",
        ],
        "acceptance": "17 工具卡可达；?embed=1 iframe 正常；固定/悬浮不丢；其他视图 fallback 正常。",
        "checks": [
            "manifest 字段完整，styleSlot=K2。",
            "工具计数来自索引/ctx，不手写 18。",
            "iframe URL 带 ?embed=1。",
            "有加载失败提示。",
        ],
        "inputs": [
            {"src": "应用/src/app.js", "as": "app.js"},
            {"src": "应用/src/registry.js", "as": "registry.js"},
            {"src": "应用/src/router.js", "as": "router.js"},
            {"src": "应用/src/modules.index.js", "as": "modules.index.js"},
            {"src": "应用/src/modules/today.js", "as": "today.js"},
            {"src": "应用/index.html", "as": "index.html"},
            {"src": "content/indexes/tool-index.json", "as": "tool-index.json"},
            {"src": "content/toolbox/registry.json", "as": "toolbox-registry.json"},
        ],
        "extracts": [
            {"src": "应用/src/app.js", "as": "聚焦片段-toolbox.js", "functions": ["viewToolbox", "openTool", "openFloatTool", "moduleCtx", "render"]},
        ],
    },
    {
        "id": "08-M8-css-split",
        "title": "M8 CSS 按模块拆分",
        "client": "通义千问",
        "backup": "智谱清言",
        "background": "app-inline.css 仍是 138 KB 单文件。M8 要把模块样式拆到 styles/modules/<id>.css，只保留全局壳、导航、弹层，并保持 10 基底换肤与对比度不变。",
        "do": [
            "阅读 INPUT/app-inline.css、bases.css、depth.css、07-风格与模块契约.md。",
            "按模块选择器拆出 today/methods/practice/status/toolbox 的样式，输出 styles/modules/<id>.css。",
            "保留全局壳、导航、弹层、设置、响应式；不要改 token 值。",
            "每个模块 CSS 选择器限定在 [data-wb-module=\"<id>\"] 下。",
            "列出未拆的公共样式与风险，不要硬拆。",
        ],
        "dont": [
            "不要改色相、明度、圆角、字号。",
            "不要改 bases.css 的 10 基底。",
            "不要把全局导航样式塞进模块。",
            "不要一次重写 138 KB；按段拆并标注来源。",
        ],
        "deliver": [
            "OUTPUT/styles-modules/ 下的模块 CSS 文件。",
            "OUTPUT/拆分清单.md（选择器、来源行、未拆原因）。",
            "OUTPUT/交付说明.md（视觉风险）。",
        ],
        "acceptance": "模块 CSS 作用域正确；全局样式仍完整；对比度 20/20 不变；页面视觉无明显变化。",
        "checks": [
            "模块选择器都有 [data-wb-module] 前缀。",
            "未改 token 原值。",
            "全局壳/导航/弹层仍保留。",
            "列出未拆公共样式。",
        ],
        "inputs": [
            {"src": "应用/styles/app-inline.css", "as": "app-inline.css"},
            {"src": "应用/styles/bases.css", "as": "bases.css"},
            {"src": "应用/styles/depth.css", "as": "depth.css"},
        ],
        "md_sections": [
            {"src": "交接/GLM-全量交接-20261209/07-风格与模块契约.md", "as": "风格契约.md", "heading": "三、模块默认外观"},
        ],
    },
    {
        "id": "09-P2-1-content-notes",
        "title": "P2-1 有原文内容整理模板",
        "client": "腾讯元宝",
        "backup": "通义千问",
        "background": "内容债不能用模型编造。客户端只做“有原文的摘要、术语对齐、格式统一”，不做来源判定。先做一张样本卡的整理模板，供后续批量使用。",
        "do": [
            "阅读 INPUT/sample-card.js 与 content-manifest.json。",
            "为样本卡输出一份结构化摘要：概念、定义、要点、术语、来源字段、缺失字段。",
            "写一个可复用的整理模板，明确“有来源/无来源/待核”三种状态。",
            "给出 5 条人工核验规则，防止把模型摘要当教材定义。",
        ],
        "dont": [
            "不要给样本卡补写没有原文依据的定义。",
            "不要生成 620 条术语。",
            "不要改 card-content 文件。",
            "不要声称任何内容“已官方核对”。",
        ],
        "deliver": [
            "OUTPUT/样本卡摘要.md。",
            "OUTPUT/内容整理模板.md。",
            "OUTPUT/人工核验规则.md。",
        ],
        "acceptance": "模板能区分有来源/无来源/待核；样本摘要只使用输入原文；没有编造定义。",
        "checks": [
            "每个结论都能指回样本字段或原文。",
            "无来源内容明确标“待核”。",
            "模板包含来源、术语、缺失字段三栏。",
            "没有批量生成 620 条。",
        ],
        "inputs": [
            {"src": "content/manifest.json", "as": "content-manifest.json"},
            {"src": "应用/data/card-content/HX-B04.js", "as": "sample-card.js"},
        ],
        "md_sections": [
            {"src": "交接/GLM-全量交接-20261209/03-全量任务清单.md", "as": "任务原文-P2-1.md", "heading": "P2-1"},
        ],
    },
]


MASTER_README = """# 学业工作台 · 外派包总览

- 生成日期：2026-12-09
- 产品版本：`3.7.4-M5D17`
- 用途：把“客户端模型无法访问本机文件”这件事变成可上传/可粘贴的自包含任务包。

## 怎么用

### 元宝 / 通义千问 / 智谱清言

1. 打开对应客户端。
2. 上传对应任务的 `.zip`（或解压后上传 `TASK.md` + `INPUT/`）。
3. 先发一句：`请先读 TASK.md，只做本任务，按 OUTPUT 要求交付。`
4. 把产出放回 `OUTPUT/` 或直接复制给主助手。
5. 不要让客户端直接改仓库；它没有本机权限。

### 百度搭子 DuMate（本地代理位）

DuMate 是桌面智能体，能在授权后读取本地文件夹。用它时不要上传 zip，直接把 `LOCAL-AGENT.md` 的内容贴给它，并把工作目录授权到：

`<产品根>`

它只负责“按 TASK.md 出文件/补丁”，落盘后的构建、浏览器验收仍由主助手做。

### DeepSeek V4.1 Flash

如果豆包工作台允许切换模型，优先选它跑本地代理；当前主助手会话不能替你切模型。若用 API，Key 只放本机环境变量，不写进包、不写进脚本。

## 包清单

| 包 | 任务 | 推荐客户端 | 说明 |
|---|---|---|---|
| `01-P1-2-progress-merge.zip` | P1-2 进度合并 | 通义千问 | 迁移函数 + 去重测试 |
| `02-M3-status-module.zip` | M3 status 模块 | 通义千问 | status.js + 登记 diff |
| `03-M3-settings-mount.zip` | M3 settings 挂载 | 智谱清言 | settings/app 最小 diff |
| `04-M4-methods-module.zip` | M4 methods 模块 | 通义千问 | methods.js + 登记 diff |
| `05-P1-5-build-data.zip` | P1-5 数据管线 | 通义千问 | build-data.mjs 骨架 |
| `06-M5-board-module.zip` | M5 board 模块 | 通义千问 | board.js 初稿 |
| `07-M6-toolbox-module.zip` | M6 toolbox 模块 | 智谱清言 | toolbox.js 初稿 |
| `08-M8-css-split.zip` | M8 CSS 拆分 | 通义千问 | 模块 CSS + 清单 |
| `09-P2-1-content-notes.zip` | P2-1 内容整理 | 腾讯元宝 | 模板 + 样本摘要 |

## 统一规则

- 一个包只做一件事。
- 不把 `src/data.js`、`网页版/`、`源/知识库/index.html` 全量塞进客户端。
- 客户端产出必须给完整文件或可应用 diff；主助手负责落盘和门禁。
- 不部署、不改手机版、不改 `网页版/`。
- 不编造教材定义、题目答案、来源或计数。
"""


LOCAL_AGENT = """# 本地代理执行说明（百度搭子 DuMate / 其他能读本机的代理）

## 工作目录

`<产品根>`

只改 `应用/` 下的源文件；不要改 `网页版/`；不要部署；不要动手机版。

## 任务顺序

1. `02-M3-status-module`：新增 `应用/src/modules/status.js`，登记 `modules.index.js`。
2. `03-M3-settings-mount`：最小 diff 调整 `config/settings.js` 与 `src/app.js`。
3. `01-P1-2-progress-merge`：新增迁移函数，主助手合并到 `state.js` 或 `app.js`。
4. `04-M4-methods-module`：新增 `methods.js`。
5. 后续按 `09-执行时间表.md`。

## 每次执行前

- 先读对应包的 `TASK.md` 和 `ACCEPTANCE.md`。
- 只读该包 `INPUT/` 里的文件；需要更多上下文时先在仓库里用 `rg` 定位，不要整包读 `src/data.js`。
- 改前把目标文件复制到 `交接/_快照-20261209/`。

## 每次执行后

```powershell
cd '<产品根>/应用'
node --check src\\app.js
node scripts\\check-modules.mjs
node scripts\\check-contrast.js
node scripts\\check-paths.mjs
python scripts\\check-engineering-contract.py
```

再用 8772 构建版做浏览器巡检：

- `#today` 模块节点 1；
- `#status` 模块节点 1；
- 设置三条入口；
- 主导航 4 项；
- 控制台 0 error / 0 warn。

## 禁止

- 不要自动部署。
- 不要改 `网页版/`。
- 不要一次迁 M3–M6 全站。
- 不要把模型摘要当教材事实。
"""


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default=str(DEFAULT_OUT))
    parser.add_argument("--task", action="append", default=[])
    parser.add_argument("--no-zip", action="store_true")
    args = parser.parse_args()

    out_root = Path(args.out)
    ensure_out(out_root)

    selected = TASKS
    if args.task:
        keys = {x.lower() for x in args.task}
        selected = [
            t for t in TASKS
            if t["id"].lower() in keys
            or t["id"].split("-", 1)[1].lower() in keys
            or t["id"].split("-")[0].lower() in keys
        ]
        if not selected:
            raise SystemExit(f"没有匹配任务：{args.task}")

    for task in selected:
        zip_path = package_task(task, out_root)
        print(f"OK  {task['id']}  {zip_path.name}  {zip_path.stat().st_size} B")

    write_text(out_root / "README.md", MASTER_README)
    write_text(out_root / "LOCAL-AGENT.md", LOCAL_AGENT)
    print(f"OK  总览：{out_root / 'README.md'}")
    print(f"OK  本地代理说明：{out_root / 'LOCAL-AGENT.md'}")


if __name__ == "__main__":
    main()
