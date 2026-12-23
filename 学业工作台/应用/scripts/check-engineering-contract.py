#!/usr/bin/env python3
"""学业工作台 · 工程契约检查。只读检查，不改任何文件。"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

APP = Path(__file__).resolve().parents[1]
ROOT = APP.parent
FAILS: list[str] = []
PASSES: list[str] = []



def web_runtime_plus_subview(web):
    parts = []
    for rel in ("index.html", "src/app.js"):
        f = web / rel
        if f.exists():
            parts.append(read(f))
    return "\n".join(parts)

def ok(cond: bool, label: str, detail: str = "") -> None:
    if cond:
        PASSES.append(label)
    else:
        FAILS.append(f"{label}{('：' + detail) if detail else ''}")


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="ignore")


def main() -> int:
    version = read(APP / "VERSION").strip()
    cfg = json.loads(read(APP / "config" / "workbench.json"))
    ok(cfg["product"]["version"] == version, "版本单一源", f"VERSION={version}，workbench.json={cfg['product']['version']}")

    ledger = json.loads(read(APP / "contracts" / "engineering-ledger.json"))
    for item in ledger["topLevel"]:
        p = ROOT / item["name"]
        if item["status"] == "active":
            ok(p.exists(), f"活动目录存在：{item['name']}")
        elif item["status"] == "retired":
            ok(not p.exists(), f"退场目录已移除：{item['name']}")
    for item in ledger.get("retired", []):
        p = ROOT / item["name"]
        ok(not p.exists(), f"退场对象已移除：{item['name']}")

    required = [
        APP / "index.html",
        APP / "config" / "theme.css",
        APP / "config" / "workbench.json",
        ROOT / "源" / "知识库" / "index.html",
        ROOT / "源" / "建设区" / "建设区.html",
        ROOT / "子台" / "模型台.html",
        ROOT / "子台数据" / "model.json",
        ROOT / "工具链" / "巧传成范" / "site" / "index.html",
        ROOT / "工具链" / "巧传成范" / "server" / "server.js",
    ]
    for p in required:
        ok(p.exists(), f"关键文件存在：{p.relative_to(ROOT)}")

    index = read(APP / "index.html")
    # P0-1 拆分后：DATA 在 src/data.js，主逻辑在 src/app.js；检查对象等严同步，不放宽
    src_data = read(APP / "src" / "data.js") if (APP / "src" / "data.js").exists() else ""
    src_app = read(APP / "src" / "app.js") if (APP / "src" / "app.js").exists() else ""
    index_all = index + "\n" + src_data + "\n" + src_app
    ok((APP / "src" / "data.js").exists() and (APP / "src" / "app.js").exists() and (APP / "src" / "app-boot.js").exists(), "拆分产物存在：src/data.js、src/app.js、src/app-boot.js")
    ok("config/theme.css" in index, "主应用加载 theme.css")
    ok(":root{" not in index, "主应用不再内联 :root 令牌")
    ok("syncToolFrame" in index_all and "?embed=1" in index_all, "工具箱内嵌与主题桥接代码存在")
    ok("../可视化模型/" not in index_all, "主应用无 可视化模型 死引用")
    ok("../子台数据/" not in index_all, "主应用不再声明子台数据源")

    theme = read(APP / "config" / "theme.css")
    ok(":root" in theme and 'body[data-theme="dark"]' in theme and 'body[data-theme="light"]' in theme, "theme.css 含日/夜令牌")

    contrast = subprocess.run(
        ["node", "scripts/check-contrast.js"],
        cwd=APP,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="ignore",
        timeout=30,
    )
    contrast_tail = (contrast.stdout or contrast.stderr or "").strip().splitlines()
    contrast_summary = contrast_tail[-1] if contrast_tail else "无输出"
    ok(contrast.returncode == 0 and "PASS" in contrast.stdout, "P0-2 静态 token 对比度", contrast_summary)

    build = read(APP / "scripts" / "build-web.ps1")
    ok("$subtabDir" not in build and "$subtabDataDir" not in build, "构建脚本不再复制子台单体与子台数据")
    ok("$subtabRedirects" in build and "$oldPaths['子台/'" in build, "构建脚本为旧子台书签写过渡页")
    ok(
        "$srcDir" in build
        and "src\\data.js" in build
        and "src\\app.js" in build
        and "$mainRuntimeFiles" in build
        and "foreach ($mainFile in $mainRuntimeFiles)" in build,
        "构建脚本复制并等严重写 src 拆分产物",
    )

    knowledge = read(ROOT / "源" / "知识库" / "index.html")
    ok("../../子台/" in knowledge, "知识库源指向 子台/")
    ok("../可视化模型/" not in knowledge, "知识库源无 可视化模型 死引用")
    ok("总档案/01-规划/40-草案与历史/分支草案" not in knowledge, "知识库源无旧档案壳引用")

    for p in (ROOT / "content" / "indexes").glob("*.json"):
        ok("legacy/" not in read(p), f"索引无 legacy：{p.name}")

    sites_path = APP / "contracts" / "sites.json"
    ok(sites_path.exists(), "一源多站清单存在")
    sites_src = {}
    if sites_path.exists():
        sites_src = json.loads(read(sites_path))
        ok(sites_src.get("schema") == "workbench/sites/v1", "一源多站清单 schema")
        src_sites = sites_src.get("sites", [])
        src_ids = [s.get("id") for s in src_sites]
        ok(len(src_sites) >= 2 and len(src_ids) == len(set(src_ids)), "一源多站 id 唯一且至少 2 个子站", str(src_ids))
        ok({"workbench", "lab", "tools"} <= set(src_ids), "一源多站含 workbench/lab/tools", str(src_ids))
        src_bad = []
        for s in src_sites:
            sp = s.get("path", "")
            en = s.get("entry", "")
            if not sp.endswith("/") or not en.startswith(sp) or not (APP / s.get("source", "")).resolve().exists():
                src_bad.append(f"{s.get('id')}:{sp}|{en}|{s.get('source')}")
        ok(not src_bad, "一源多站路径与源目录可定位", "; ".join(src_bad[:5]))
        ok(bool(sites_src.get("portal", {}).get("id")), "一源多站总站声明存在")
    ok("sites.json" in build and "一源多站" in build, "构建脚本读取一源多站清单")

    portal = ROOT / "网页版"
    web = portal / "workbench"
    ok((portal / "index.html").exists(), "网页版总站已生成")
    ok((portal / "VERSION").exists() and (portal / "sites.json").exists(), "总站含 VERSION 与 sites.json")
    portal_map = {}
    if (portal / "sites.json").exists():
        portal_map = json.loads(read(portal / "sites.json"))
        ok(portal_map.get("schema") == "workbench/sites-build/v1", "发布站点清单 schema")
    runtime_version = version
    built_bad = []
    back_bad = []
    for s in sites_src.get("sites", []):
        sroot = portal / str(s.get("path", "")).rstrip("/")
        sid = s.get("id")
        if not (sroot / "index.html").is_file() or not (sroot / "VERSION").is_file() or not (sroot / "site.json").is_file():
            built_bad.append(f"{sid}:entry/version/site.json")
            continue
        if read(sroot / "VERSION").strip() != runtime_version:
            built_bad.append(f"{sid}:version")
        try:
            sm = json.loads(read(sroot / "site.json"))
            if sm.get("id") != sid or sm.get("version") != runtime_version:
                built_bad.append(f"{sid}:site.json")
            pb = sm.get("portalBack") or {}
            if pb.get("href") != "../index.html" or not pb.get("label"):
                back_bad.append(f"{sid}:portalBack")
        except Exception:
            built_bad.append(f"{sid}:site.json-json")
    ok(not built_bad, "各子站入口/VERSION/site.json 与版本同源", "; ".join(built_bad[:5]))
    ok(not back_bad, "各子站 site.json 记录返回总站配置", "; ".join(back_bad[:5]))
    built_ids = [s.get("id") for s in portal_map.get("sites", [])]
    ok(["workbench", "lab", "tools"] == built_ids or {"workbench", "lab", "tools"} <= set(built_ids), "发布清单覆盖全部子站", str(built_ids))
    portal_html = read(portal / "index.html") if (portal / "index.html").exists() else ""
    ok("守中致通 · 运营总站" in portal_html and "workbench/index.html" in portal_html and "lab/index.html" in portal_html and "tools/index.html" in portal_html, "总站含子站入口")
    ok("location.replace('workbench/index.html'" in portal_html, "总站兼容旧根 hash 转交")
    built_at = str(portal_map.get("builtAt", ""))
    ok(bool(built_at) and f"版本 {version}" in portal_html and f"构建于 {built_at}" in portal_html, "总站页脚显示版本与构建时间且与 sites.json 同源")
    changelog = portal_map.get("changelog") or []
    ok(bool(changelog) and changelog[0].get("version") == runtime_version and len(changelog[0].get("items") or []) >= 1, "发布清单含 changelog 且最新条对应当前版本")
    ok((portal_map.get("checksums") or {}).get("file") == "SHA256SUMS.txt" and (portal / "SHA256SUMS.txt").exists(), "发布清单登记 SHA256SUMS.txt 且校验文件存在")
    shim_retire = portal_map.get("shimRetire") or {}
    ok(shim_retire.get("file") == "sw.js" and len(shim_retire.get("criteria") or []) >= 3, "发布清单登记根 sw.js 垫片退场判据")
    ok('id="verOpen"' in portal_html and '__CHANGELOG_HTML__' not in portal_html and 'SHA256SUMS.txt' in portal_html, "总站页脚提供变更记录入口与校验文件链接")
    root_sw_path = portal / "sw.js"
    root_sw = read(root_sw_path) if root_sw_path.exists() else ""
    ok(root_sw_path.exists() and "self.registration.unregister()" in root_sw and "caches.delete" in root_sw and "szt-shell-" in root_sw and "workbench/" in root_sw, "根目录旧 PWA 注销垫片存在且只清理根作用域缓存")
    wb_sw_path = web / "sw.js"
    wb_sw = read(wb_sw_path) if wb_sw_path.exists() else ""
    ok(wb_sw_path.exists() and "self.registration.unregister()" not in wb_sw and "clients.claim" in wb_sw, "工作台 Service Worker 独立保留且不注销")
    legacy_page = read(portal / "legacy" / "解行相应.html") if (portal / "legacy" / "解行相应.html").exists() else ""
    ok('<link rel="canonical" href="../workbench/index.html#knowledge">' in legacy_page and 'name="robots"' in legacy_page, "旧地址过渡页含 canonical 指向新入口")
    subtab_vocab = read(portal / "子台" / "词汇台.html") if (portal / "子台" / "词汇台.html").exists() else ""
    zone_toolbox = read(portal / "zones" / "toolbox" / "index.html") if (portal / "zones" / "toolbox" / "index.html").exists() else ""
    ok('<link rel="canonical" href="../workbench/index.html#/subject/YY/vocab">' in subtab_vocab, "旧子台过渡页 canonical 指向对应视图")
    ok('<link rel="canonical" href="../../workbench/index.html#toolbox">' in zone_toolbox, "旧 zones 过渡页 canonical 指向对应视图")
    lab_index = read(portal / "lab" / "index.html") if (portal / "lab" / "index.html").exists() else ""
    ok("../index.html" in lab_index and "守中致通" in lab_index, "实验室子站含返回总站入口")
    tools_index = read(portal / "tools" / "index.html") if (portal / "tools" / "index.html").exists() else ""
    ok("../index.html" in tools_index, "工具子站含返回总站入口")

    ok((web / "index.html").exists(), "工作台子站已生成")
    ok((web / "config" / "theme.css").exists(), "工作台子站含 theme.css")
    ok(not (web / "zones" / "子台").exists(), "工作台子站无子台单体目录")
    ok(not (web / "zones" / "子台数据").exists(), "工作台子站无子台数据整包")
    ok(not (web / "shadow").exists(), "工作台子站无影子副本")
    subview_files = list((web / "data" / "subview").glob("*.js")) if (web / "data" / "subview").exists() else []
    ok(len(subview_files) >= 6, "本科视图数据齐全", f"当前 {len(subview_files)}")
    legacy_tabs = [portal / "子台" / n for n in ("词汇台.html", "概念台.html", "实验模型台-v1.0.html")]
    ok(all(x.exists() and "workbench/index.html#/subject/" in read(x) for x in legacy_tabs), "旧子台地址均有页内过渡页")
    ok(len(list((web / "zones" / "model-svg").glob("*.svg"))) >= 20, "模型 SVG 随包")
    web_index = read(web / "index.html") if (web / "index.html").exists() else ""
    web_src_data = read(web / "src" / "data.js") if (web / "src" / "data.js").exists() else ""
    web_src_app = read(web / "src" / "app.js") if (web / "src" / "app.js").exists() else ""
    web_runtime = web_index + "\n" + web_src_data + "\n" + web_src_app
    ok("zones/子台/" not in web_runtime and "zones/子台数据/" not in web_runtime, "网页版主应用不再指向子台单体")
    subview_js = read(web / "src" / "subview.js") if (web / "src" / "subview.js").exists() else ""
    ok("src/subview.js" in web_index and "data/subview/" in subview_js, "网页版主应用按需加载本科视图数据")
    ok("返回总站" in web_index and "portal-back" in web_index, "工作台子站含返回总站入口")
    ok((web / "zones" / "lab" / "index.html").exists() or (web / "zones" / "lab" / "演示总台.html").exists(), "工作台内嵌实验室副本齐全")

    modules = json.loads(read(APP / "contracts" / "module-contract.json"))["modules"]
    missing = []
    for m in modules:
        for key in ("source", "data"):
            raw = m.get(key, "")
            raw = raw.split("#", 1)[0].strip()
            if not raw or raw.startswith("自有") or raw.startswith("继承"):
                continue
            if not (ROOT / raw).exists():
                missing.append(f"{m['id']}.{key}={raw}")
    ok(not missing, "模块契约 source/data 均存在", "; ".join(missing[:5]))

    residue = list((ROOT / "工具链" / "巧传成范" / "server" / "data").rglob("moju-test.md")) if (ROOT / "工具链" / "巧传成范" / "server" / "data").exists() else []
    ok(not residue, "转换测试残留已清", str(residue[:2]))
    ok(not (ROOT / ".git").exists(), "空 .git 已移除")

    lines_path = APP / "contracts" / "line-integration.json"
    ok(lines_path.exists(), "线路接入契约存在")
    if lines_path.exists():
        li = json.loads(read(lines_path))
        ok(li.get("schema") == "line-integration/v1", "线路接入契约 schema")
        line_ids = {x.get("id") for x in li.get("lines", [])}
        ok({"content", "human", "resource", "architecture"} <= line_ids, "四条线接入声明完整", str(sorted(line_ids)))
        bad = []
        for ln in li.get("lines", []):
            if not ln.get("gates") or not ln.get("surface"):
                bad.append(f"{ln.get('id')}:missing-surface-or-gate")
            for raw in ln.get("entry", []):
                probe = raw.split("*", 1)[0].rstrip("/")
                if not probe or not (ROOT / probe).exists():
                    bad.append(f"{ln.get('id')}:{raw}")
            for d in ln.get("deliverables", []):
                if d.get("archived"):
                    continue
                if not (ROOT / "收件箱" / str(d.get("id", ""))).exists():
                    bad.append(f"{ln.get('id')}:inbox/{d.get('id')}")
        ok(not bad, "线路入口与交付包均可定位", "; ".join(bad[:5]))

    tool_index = json.loads(read(ROOT / "content" / "indexes" / "tool-index.json"))
    tool_count = len(tool_index.get("tools", []))
    ok(tool_count == tool_index.get("total") and tool_count > 0, "工具 canonical 计数与 total 一致", f"tool-index={tool_count} total={tool_index.get('total')}")
    lab_tools = [t for t in tool_index.get("tools", []) if t.get("group") == "lab"]
    lab_bad = []
    for t in lab_tools:
        embed = t.get("embed")
        if not embed or not (APP / embed).exists():
            lab_bad.append(str(t.get("id", "?")))
    if len(lab_tools) < 5:
        lab_bad.append(f"lab_tools={len(lab_tools)}")
    if not (APP / "zones" / "lab" / "LICENSE").exists():
        lab_bad.append("zones/lab/LICENSE")
    ok(not lab_bad, "实验室与模型静态资源与许可可定位", "; ".join(lab_bad))

    zone_bad = []
    zone_refs = 0
    for src_file in sorted((APP / "src").rglob("*.js")):
        for ref in re.findall(r"zones/[A-Za-z0-9_\-./\u4e00-\u9fff]+\.html", read(src_file)):
            zone_refs += 1
            if not (APP / ref).exists():
                zone_bad.append(f"{src_file.relative_to(APP)}->{ref}")
    ok(not zone_bad, "模块内嵌静态页引用均可定位", f"N={zone_refs}; " + "; ".join(zone_bad[:5]))

    project = ROOT.parent
    skills_dir = project / "本地AGENTS" / ".skills"
    packs_path = project / "本地AGENTS" / "skill-packs.json"
    if skills_dir.exists() and packs_path.exists():
        real_skills = {p.name for p in skills_dir.iterdir() if p.is_dir() and not p.name.startswith(".")}
        packs = json.loads(read(packs_path)).get("packs", [])
        packed_skills = {s for pk in packs for s in pk.get("skills", [])}
        ok(not (real_skills - packed_skills), "项目技能均已归入分包", ",".join(sorted(real_skills - packed_skills)))
        ok(not (packed_skills - real_skills), "技能分包条目均存在", ",".join(sorted(packed_skills - real_skills)))

    print(f"学业工作台工程契约检查 | version={version} | 模块={len(modules)}")
    for p in PASSES:
        print("PASS", p)
    for f in FAILS:
        print("FAIL", f)
    print(f"结果：PASS {len(PASSES)} / FAIL {len(FAILS)}")
    return 1 if FAILS else 0


if __name__ == "__main__":
    sys.exit(main())
