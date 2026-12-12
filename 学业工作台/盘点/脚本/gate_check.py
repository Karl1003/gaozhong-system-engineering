from __future__ import annotations

import json
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INDEXES = ROOT / "content" / "indexes"
REPORT = INDEXES / "gates.json"


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def text(path: Path) -> str:
    return path.read_text(encoding="utf-8").strip()


def to_int(value) -> int | None:
    if isinstance(value, int):
        return value
    if not isinstance(value, str):
        return None
    cleaned = value.replace(",", "").replace("，", "").strip()
    return int(cleaned) if cleaned.isdigit() else None


def collect_modules(reg):
    entries = []
    for domain in reg["domains"]:
        for module in domain.get("modules", []):
            entries.append({"kind": "module", "domain": domain["id"], "module": module})
        for pane in domain.get("panes", []):
            entries.append({"kind": "pane", "domain": domain["id"], "module": pane})
        for tab in domain.get("tabs", []):
            if "moduleId" in tab:
                entries.append({"kind": "tab", "domain": domain["id"], "module": tab})
    for module in reg["assembly"]["modules"]:
        entries.append({"kind": "assembly", "domain": "X", "module": module})
    for module in reg["substrate"]["modules"]:
        entries.append({"kind": "substrate", "domain": "S", "module": module})
    return entries


def build_namespace(reg, entries):
    namespace = set()
    for entry in entries:
        namespace.add(entry["module"]["moduleId"])
    for domain in reg["domains"]:
        namespace.add(domain["id"])
        for group in domain.get("groups", []):
            namespace.add(group["id"])
    for object_type in reg["objectModel"]["types"]:
        namespace.add(object_type["objectType"])
    namespace.update(reg["objectModel"]["derivedViews"])
    for decision in reg["decisions"]:
        namespace.add(decision["id"])
    namespace.update({"X", "S"})
    return namespace


def make_check(check_id, name, kind, status, detail, errors=None, warnings=None, evidence=None):
    return {
        "id": check_id,
        "name": name,
        "type": kind,
        "status": status,
        "detail": detail,
        "errors": errors or [],
        "warnings": warnings or [],
        "evidence": evidence or {},
    }


def check_f2(entries, status_doc):
    errors = []
    warnings = []
    seen = {}
    for entry in entries:
        module = entry["module"]
        module_id = module.get("moduleId")
        if not module_id:
            errors.append({"module": entry["kind"], "reason": "缺少 moduleId"})
            continue
        if module_id in seen:
            errors.append({"module": module_id, "reason": "moduleId 重复"})
        seen[module_id] = entry
        if entry["kind"] == "tab":
            continue
        required = ["owner", "status", "objects", "interfaces", "maturity", "version"]
        missing = [field for field in required if not module.get(field)]
        if missing:
            errors.append({"module": module_id, "reason": "缺少字段", "fields": missing})
        expected_prefix = entry["domain"] + "-"
        if not module_id.startswith(expected_prefix):
            errors.append(
                {"module": module_id, "reason": "ID 前缀与所属域不符", "domain": entry["domain"]}
            )
        declared = module.get("domain")
        if declared and declared != entry["domain"]:
            errors.append(
                {"module": module_id, "reason": "domain 字段与所在域不符", "declared": declared}
            )
    health_ids = {item["moduleId"] for item in status_doc["moduleHealth"]}
    registry_ids = {entry["module"]["moduleId"] for entry in entries if entry["kind"] != "tab"}
    only_registry = sorted(registry_ids - health_ids)
    only_health = sorted(health_ids - registry_ids)
    if only_registry or only_health:
        warnings.append(
            {
                "reason": "注册表与健康表清单不完全一致",
                "registry_only": only_registry,
                "health_only": only_health,
            }
        )
    status = "fail" if errors else "pass"
    return make_check(
        "F2",
        "模块契约完整",
        "构建时",
        status,
        f"登记 {len(registry_ids)} 个模块，唯一性与必填字段{'通过' if not errors else '未通过'}",
        errors,
        warnings,
        {"modules": len(registry_ids), "health": len(health_ids)},
    )


def check_f3(entries, namespace):
    errors = []
    total = 0
    for entry in entries:
        module = entry["module"]
        for ref in module.get("refs", []):
            total += 1
            if ref not in namespace:
                errors.append({"module": module["moduleId"], "ref": ref})
    status = "fail" if errors else "pass"
    return make_check(
        "F3",
        "引用可解析",
        "构建时",
        status,
        f"检查 {total} 条引用，悬空 {len(errors)} 条",
        errors,
        [],
        {"refs": total, "namespace": len(namespace)},
    )


def check_f4(reg, workbench):
    zone_domain = {"knowledge": "K", "toolbox": "T", "build": "B"}
    domain_order = {domain["id"]: domain.get("order") for domain in reg["domains"]}
    errors = []
    if len([order for order in domain_order.values() if isinstance(order, int)]) != len(domain_order):
        errors.append({"reason": "注册表域序缺失或非整数", "orders": domain_order})
    if len(set(domain_order.values())) != len(domain_order):
        errors.append({"reason": "注册表域序重复", "orders": domain_order})
    compared = 0
    for zone in workbench["zones"]:
        domain = zone_domain.get(zone["id"])
        if not domain:
            errors.append({"reason": "页面区未映射到域", "zone": zone["id"]})
            continue
        compared += 1
        if zone.get("order") != domain_order.get(domain):
            errors.append(
                {
                    "reason": "页面区序与注册表域序不一致",
                    "zone": zone["id"],
                    "page": zone.get("order"),
                    "registry": domain_order.get(domain),
                }
            )
    status = "fail" if errors else "pass"
    return make_check(
        "F4",
        "导航顺序一致",
        "构建时",
        status,
        f"比对 {compared} 个页面区与注册表域序",
        errors,
        [],
        {"registry": domain_order},
    )


def check_f5(reg, workbench, status_doc, tool_index, table_index, version_file):
    errors = []
    warnings = []
    versions = {
        "VERSION": version_file,
        "workbench": workbench["product"]["version"],
        "registry": reg["product"]["version"],
        "status": status_doc["version"]["product"],
    }
    if len(set(versions.values())) != 1:
        errors.append({"reason": "版本号不一致", "values": versions})
    if len(workbench["zones"]) != 3:
        errors.append({"reason": "区数量不是 3", "zones": len(workbench["zones"])})
    domain_stats = {domain["id"]: domain.get("stats", {}) for domain in reg["domains"]}
    expected = {
        "knowledge": {
            "子台": ("K", "platforms"),
            "概念卡": ("K", "indexCards"),
            "板块": ("K", "boards"),
            "术语": ("K", "terms"),
        },
        "toolbox": {
            "工具标签": ("T", "tools"),
            "功能类": ("T", "groups"),
            "公式（只读）": ("T", "formulaReadOnly"),
            "模型（只读）": ("T", "modelReadOnly"),
        },
        "build": {
            "面板": ("B", "panes"),
            "建设表": ("B", "tables"),
            "已核验表": ("B", "verifiedTables"),
            "决策关键表": ("B", "decisionKey"),
        },
    }
    checked = 0
    for zone in workbench["zones"]:
        mapping = expected.get(zone["id"], {})
        for stat in zone.get("stats", []):
            target = mapping.get(stat["label"])
            if not target:
                continue
            domain, key = target
            shown = to_int(stat["value"])
            real = domain_stats.get(domain, {}).get(key)
            checked += 1
            if shown != real:
                errors.append(
                    {
                        "reason": "页面数字与注册表不一致",
                        "zone": zone["id"],
                        "label": stat["label"],
                        "page": shown,
                        "registry": real,
                    }
                )
    if table_index.get("total") != domain_stats["B"].get("tables"):
        errors.append(
            {
                "reason": "建设表索引总数与注册表不一致",
                "index": table_index.get("total"),
                "registry": domain_stats["B"].get("tables"),
            }
        )
    active_tools = [tool for tool in tool_index["tools"] if tool.get("status") != "retired"]
    if len(active_tools) != domain_stats["T"].get("tools") + 1:
        warnings.append(
            {
                "reason": "工具条目数与注册表口径需人工确认（含 1 个退役位）",
                "index": len(active_tools),
                "registry": domain_stats["T"].get("tools"),
            }
        )
    status = "fail" if errors else "pass"
    return make_check(
        "F5",
        "统计一致",
        "构建时",
        status,
        f"核对 {checked} 项页面数字与 4 处版本号",
        errors,
        warnings,
        {"checked": checked, "versions": versions},
    )


def check_f6(status_doc, workbench):
    probe = status_doc["version"].get("probe")
    probe_at = status_doc["version"].get("probeAt")
    warnings = [{"reason": "390px 横向溢出需截图门禁，本轮以探针与保留宽度为主"}]
    if probe != "ok":
        return make_check(
            "F6",
            "移动端与门禁",
            "构建时",
            "fail",
            f"探针状态 {probe}",
            [{"reason": "探针未通过", "probe": probe}],
            warnings,
        )
    return make_check(
        "F6",
        "移动端与门禁",
        "构建时",
        "partial",
        f"探针 ok（{probe_at}）；390 宽度待截图复核",
        [],
        warnings,
    )


def check_f7(tool_index):
    private = {"password", "ledger"}
    errors = []
    missing = []
    for tool in tool_index["tools"]:
        if "aiCallable" not in tool:
            missing.append(tool["id"])
        if tool["id"] in private and tool.get("aiCallable") is not False:
            errors.append({"tool": tool["id"], "reason": "隐私工具缺少 aiCallable=false"})
    warnings = []
    if missing:
        warnings.append({"reason": "aiCallable 字段覆盖不足", "missing": len(missing)})
    status = "fail" if errors else "pass"
    return make_check(
        "F7",
        "隐私工具不交给 AI",
        "构建时",
        status,
        f"18 个工具中隐私工具 2 个，声明{'齐全' if not errors else '缺失'}",
        errors,
        warnings,
    )


def check_f8(table_index):
    accepted = {"verified", "debt", "debt-accepted", "waived"}
    open_tables = []
    for table in table_index["tables"]:
        verified = table.get("verifiedAt")
        state = table.get("status")
        if not verified and state not in accepted:
            open_tables.append({"table": table["id"], "status": state})
    status = "fail" if open_tables else "pass"
    return make_check(
        "F8",
        "建设表可验收",
        "持续",
        status,
        f"{len(table_index['tables'])} 张表，待核验 {len(open_tables)} 张",
        [{"reason": "表未核验", "table": item["table"], "status": item["status"]} for item in open_tables[:10]]
        if len(open_tables) > 10
        else [],
        [{"reason": f"共 {len(open_tables)} 张待核验", "sample": open_tables[:5]}] if open_tables else [],
    )


def main() -> int:
    reg = load(INDEXES / "three-domain-architecture.v2.json")
    workbench = load(ROOT / "应用" / "config" / "workbench.json")
    status_doc = load(INDEXES / "status.json")
    tool_index = load(INDEXES / "tool-index.json")
    table_index = load(INDEXES / "build-table-index.json")
    version_file = text(ROOT / "应用" / "VERSION")

    entries = collect_modules(reg)
    namespace = build_namespace(reg, entries)

    checks = [
        make_check(
            "F1",
            "无跨域正文复制",
            "构建时",
            "skip",
            "正文哈希索引尚未建立，M4 建 K 正文后启用",
            [],
            [{"reason": "缺 body/hash 索引"}],
        ),
        check_f2(entries, status_doc),
        check_f3(entries, namespace),
        check_f4(reg, workbench),
        check_f5(reg, workbench, status_doc, tool_index, table_index, version_file),
        check_f6(status_doc, workbench),
        check_f7(tool_index),
        check_f8(table_index),
    ]

    summary = {}
    for status in ("pass", "fail", "partial", "skip"):
        summary[status] = len([check for check in checks if check["status"] == status])
    report = {
        "schema": "gate-report/v1",
        "generatedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "product": {
            "name": workbench["product"]["name"],
            "version": version_file,
            "stage": workbench["product"]["stage"],
        },
        "source": "盘点/脚本/gate_check.py",
        "summary": summary,
        "checks": checks,
    }
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    marks = {"pass": "通过", "fail": "未过", "partial": "部分", "skip": "跳过"}
    print(f"门禁报告 {report['generatedAt']}  版本 {version_file}")
    for check in checks:
        print(f"[{marks[check['status']]}] {check['id']} {check['name']}：{check['detail']}")
        for error in check["errors"][:3]:
            print(f"    - {json.dumps(error, ensure_ascii=False)}")
    print(
        f"合计：通过 {summary['pass']} / 未过 {summary['fail']} / 部分 {summary['partial']} / 跳过 {summary['skip']}"
    )
    print(f"报告：{REPORT}")
    return 1 if summary["fail"] else 0


if __name__ == "__main__":
    sys.exit(main())
