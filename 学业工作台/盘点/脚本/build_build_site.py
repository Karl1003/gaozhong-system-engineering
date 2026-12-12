

from __future__ import annotations

import json
import re
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REG = ROOT / "content/indexes/three-domain-architecture.v2.json"
TBL = ROOT / "content/indexes/build-table-index.json"
WB = ROOT / "应用/config/workbench.json"
HEALTH = ROOT / "应用/runtime/health.json"
OUT_JSON = ROOT / "content/indexes/status.json"
OUT_HTML = ROOT / "源/建设区/建设区.html"

NOW = datetime.now().strftime("%Y-%m-%d %H:%M")

def load(p: Path) -> dict:
    return json.loads(p.read_text(encoding="utf-8"))

def collect() -> dict:
    reg, tbl, wb, health = load(REG), load(TBL), load(WB), load(HEALTH)

    mods = []
    for dom in reg["domains"]:
        items = dom.get("modules") or dom.get("panes") or []
        for m in items:
            mods.append({
                "domain": dom["id"], "moduleId": m["moduleId"], "name": m.get("name", ""),
                "status": m.get("status", ""), "maturity": m.get("maturity", ""),
                "group": m.get("group", ""),
            })
    for extra in (reg.get("assembly"), reg.get("substrate")):
        if not extra:
            continue
        for m in extra.get("modules", []):
            mods.append({
                "domain": extra["id"], "moduleId": m["moduleId"], "name": m.get("name", ""),
                "status": m.get("status", ""), "maturity": m.get("maturity", ""),
                "group": m.get("group", ""),
            })

    tables = tbl["tables"]
    debt = {
        "tables": len(tables),
        "verified": sum(1 for t in tables if t.get("verifiedAt")),
        "decisionKey": sum(1 for t in tables if t.get("decisionKey")),
        "volatility": {
            "high": sum(1 for t in tables if t.get("volatility") == "high"),
            "mid": sum(1 for t in tables if t.get("volatility") in ("mid", "medium")),
            "unknown": sum(1 for t in tables if t.get("volatility") not in ("high", "mid", "medium")),
        },
        "priority": {
            "P0": sum(1 for t in tables if t.get("priority") == "P0"),
            "P1": sum(1 for t in tables if t.get("priority") == "P1"),
            "P2": sum(1 for t in tables if t.get("priority") == "P2"),
        },
    }

    maturity: dict[str, int] = {}
    for m in mods:
        maturity[m["maturity"] or "L0"] = maturity.get(m["maturity"] or "L0", 0) + 1

    stage = {z["id"]: z for z in wb["zones"]}

    return {
        "generatedAt": NOW,
        "version": {
            "source": "build_build_site.py",
            "report": reg.get("revision", {}).get("version", "2.1"),
            "index": reg.get("generatedAt", ""),
            "product": wb["product"]["version"],
            "productDisplay": "v" + wb["product"]["version"].split("-")[0],
            "probe": "ok" if health.get("ok") else "fail",
            "probeAt": health.get("checkedAt", ""),
        },
        "moduleHealth": [{"source": "build_build_site.py", **m} for m in mods],
        "contentDebt": {"source": "build_build_site.py", **debt},
        "nextSteps": [
            {"source": "manual", "type": "milestone", "id": "M3", "owner": "assistant",
             "title": "建设区加壳（本页）", "due": ""},
            {"source": "manual", "type": "milestone", "id": "M3b", "owner": "用户",
             "title": "确认外观后切 workbench.json 的 B 入口", "due": ""},
            {"source": "manual", "type": "milestone", "id": "M4", "owner": "assistant",
             "title": "K 净卡与八台重排（公式拆正文）", "due": ""},
        ],
        "zones": {k: {"name": v["name"], "displayName": v["displayName"], "version": v["version"],
                      "entry": v["entry"], "stats": v.get("stats", [])} for k, v in stage.items()},
        "counts": {
            "modules": len(mods),
            "domains": {d["id"]: len(d.get("modules") or d.get("panes") or []) for d in reg["domains"]},
            "maturity": dict(sorted(maturity.items())),
        },
    }

CSS = """
:root{
  --bg:#F5F2E9;--bg-2:#EFEAE0;--surface:#FFFDF8;--surface-2:#F6F2E9;--surface-3:#EDE7DB;
  --ink:#22303A;--ink-2:#5E7080;--ink-3:#66757F;--line:rgba(34,48,58,.12);--line-strong:rgba(34,48,58,.22);
  --kb:#1F6FEB;--kb-soft:#E8F0FE;--tool:#1F766E;--tool-soft:#E3EFEB;--build:#5B4BC4;--build-soft:#EDEAFF;
  --brand:#2F5D62;--ok:#0F766E;--amber:#8A5E28;--warn:var(--amber);--danger:#B91C1C;
  --shadow:0 16px 40px rgba(33,48,60,.08);--shadow-sm:0 6px 18px rgba(33,48,60,.06);
  --radius:18px;--radius-sm:12px;--radius-xs:9px;--top-h:56px;
  --font:"Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC",sans-serif;
  --font-brand:"STXingkai","华文行楷","KaiTi",serif;
  --font-mono:"Cascadia Code","Consolas",monospace;color-scheme:light;
}
html[data-theme="dark"]{
  --bg:#12181D;--bg-2:#0F1418;--surface:#1A2229;--surface-2:#202A32;--surface-3:#27323B;
  --ink:#E8EEF2;--ink-2:#B4C2CC;--ink-3:#8294A0;--line:rgba(232,238,242,.12);--line-strong:rgba(232,238,242,.22);
  --kb:#79C0FF;--kb-soft:rgba(121,192,255,.12);--tool:#76B7AE;--tool-soft:rgba(118,183,174,.14);
  --build:#B9A8FF;--build-soft:rgba(185,168,255,.14);--brand:#8FD6CE;--ok:#5EEAD4;--amber:#E5C08A;--warn:var(--amber);--danger:#FCA5A5;
  --shadow:0 18px 44px rgba(0,0,0,.28);--shadow-sm:0 8px 20px rgba(0,0,0,.22);color-scheme:dark;
}
*{box-sizing:border-box}
html,body{margin:0;min-height:100%}
body{
  overflow-x:hidden;font-family:var(--font);color:var(--ink);background:
    radial-gradient(900px 520px at 2% -10%,color-mix(in srgb,var(--build) 12%,transparent),transparent 62%),
    radial-gradient(820px 520px at 98% -8%,color-mix(in srgb,var(--tool) 10%,transparent),transparent 60%),
    var(--bg);
  -webkit-font-smoothing:antialiased;line-height:1.6;
}
a{color:inherit;text-decoration:none}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.top{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:12px;flex-wrap:wrap;
  min-height:var(--top-h);padding:10px 18px;border-bottom:1px solid var(--line);
  background:color-mix(in srgb,var(--surface) 82%,transparent);backdrop-filter:blur(14px)}
.brand{display:flex;align-items:center;gap:9px;font-family:var(--font-brand);font-size:21px;letter-spacing:.5px}
.brand i{width:9px;height:9px;border-radius:3px;background:var(--build);box-shadow:0 0 0 4px var(--build-soft)}
.brand .sub{font-family:var(--font);font-size:12px;color:var(--ink-3);letter-spacing:0}
.top-right{margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.chip{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;font-size:12px;
  border:1px solid var(--line);background:var(--surface);color:var(--ink-2);white-space:nowrap}
.chip.ghost:hover{border-color:var(--line-strong);color:var(--ink)}
.chip.tag{background:var(--build-soft);border-color:transparent;color:var(--build);font-weight:600}
.wrap{max-width:1180px;margin:0 auto;padding:18px 18px 56px}
.status{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:16px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);
  box-shadow:var(--shadow-sm);padding:14px 15px;min-width:0}
.k{font-size:11px;color:var(--ink-3);letter-spacing:.4px;margin-bottom:6px}
.v{font-size:23px;font-weight:700;line-height:1.2;word-break:break-word}
.v small{font-size:12px;font-weight:500;color:var(--ink-2);margin-left:4px}
.meta{font-size:11.5px;color:var(--ink-3);margin-top:6px;word-break:break-word}
.v.ok{color:var(--ok)} .v.warn{color:var(--warn)} .v.bad{color:var(--danger)}
.tabs{display:flex;gap:6px;padding:6px;background:var(--surface-2);border:1px solid var(--line);
  border-radius:999px;width:max-content;max-width:100%;margin-bottom:12px;overflow:auto}
.tabs button{padding:7px 20px;border-radius:999px;font-size:14px;color:var(--ink-2);white-space:nowrap}
.tabs button[aria-selected="true"]{background:var(--surface);color:var(--ink);font-weight:600;box-shadow:var(--shadow-sm)}
.panes{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}
.panes button{padding:5px 13px;border-radius:999px;font-size:12.5px;color:var(--ink-2);
  border:1px solid transparent;background:transparent}
.panes button[aria-selected="true"]{border-color:var(--line-strong);background:var(--surface);color:var(--ink)}
section.tab{display:none}
section.tab.active{display:block}
article.pane{display:none;animation:fade .18s ease}
article.pane.active{display:block}
@keyframes fade{from{opacity:.4;transform:translateY(4px)}to{opacity:1;transform:none}}
.grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
h2{font-size:15px;margin:18px 0 8px}
h2:first-child{margin-top:0}
p.lead{color:var(--ink-2);font-size:13px;margin:0 0 10px}
table{width:100%;border-collapse:collapse;font-size:12.5px;background:var(--surface);
  border:1px solid var(--line);border-radius:var(--radius-sm);overflow:hidden}
th,td{padding:8px 10px;text-align:left;border-bottom:1px solid var(--line);vertical-align:top;overflow-wrap:anywhere}
th{font-weight:600;color:var(--ink-2);background:var(--surface-2);font-size:11.5px;white-space:nowrap}
tr:last-child td{border-bottom:0}
td.num{font-family:var(--font-mono);white-space:nowrap}
.pill{display:inline-block;padding:1px 8px;border-radius:999px;font-size:11px;border:1px solid var(--line)}
.pill.ok{color:var(--ok);border-color:color-mix(in srgb,var(--ok) 35%,transparent);background:color-mix(in srgb,var(--ok) 8%,transparent)}
.pill.warn{color:var(--warn);border-color:color-mix(in srgb,var(--warn) 35%,transparent);background:color-mix(in srgb,var(--warn) 8%,transparent)}
.pill.bad{color:var(--danger);border-color:color-mix(in srgb,var(--danger) 35%,transparent);background:color-mix(in srgb,var(--danger) 8%,transparent)}
.pill.mute{color:var(--ink-3)}
.list{margin:0;padding-left:18px;font-size:13px;color:var(--ink-2)}
.list li{margin:4px 0}
.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px}
.kpi{background:var(--surface-2);border-radius:var(--radius-sm);padding:10px 12px}
.kpi b{display:block;font-size:19px}
.kpi span{font-size:11.5px;color:var(--ink-3)}
.refbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--line);
  border-radius:var(--radius-sm);background:var(--surface);margin-bottom:10px;font-size:12.5px;color:var(--ink-2)}
.note{border-left:3px solid var(--build);background:var(--build-soft);padding:9px 12px;border-radius:0 var(--radius-xs) var(--radius-xs) 0;
  font-size:12.5px;color:var(--ink-2);margin:10px 0}
.note.warn{border-left-color:var(--warn);background:color-mix(in srgb,var(--warn) 10%,transparent)}
.road{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 14px}
.road span{padding:4px 11px;border-radius:999px;font-size:12px;border:1px solid var(--line);background:var(--surface);color:var(--ink-2)}
.road span.done{color:var(--ok);border-color:color-mix(in srgb,var(--ok) 30%,transparent)}
.road span.now{color:var(--build);border-color:var(--build);background:var(--build-soft);font-weight:600}
.foot{margin-top:26px;padding-top:12px;border-top:1px solid var(--line);font-size:11.5px;color:var(--ink-3);
  display:flex;gap:14px;flex-wrap:wrap}
@media (max-width:900px){.status,.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.grid2{grid-template-columns:1fr}}
@media (max-width:520px){
  .wrap{padding:12px 12px 44px}.status,.kpis{grid-template-columns:1fr 1fr}
  .v{font-size:19px}.brand{font-size:18px}.brand .sub{display:none}
  th,td{padding:7px 8px;font-size:12px}th{white-space:normal}
  .tabs{width:100%}.tabs button{flex:1;padding:7px 10px;text-align:center}
  .chip.long{display:none}.top{padding:8px 12px}.wrap{padding:12px 10px 44px}
  .v small{display:block;margin-left:0;margin-top:2px}
}
body{font-size:14px;line-height:1.68}
.k{font-size:12px}
.meta{font-size:12px;line-height:1.6}
.v{font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.chip{font-size:12.5px;padding:5px 12px}
.tabs button{font-size:14.5px}
.panes button{font-size:13px;padding:6px 14px}
p.lead{font-size:13.5px;line-height:1.7}
h2{font-size:16px}
table{font-size:13.5px}
th,td{padding:13px 12px;line-height:1.7}
th{font-size:12.5px}
tbody tr:nth-child(even){background:color-mix(in srgb,var(--surface-2) 62%,transparent)}
html[data-theme="dark"] tbody tr:nth-child(even){background:rgba(255,255,255,.055)}
.pill{font-size:12px;padding:2px 9px;border-radius:6px}
.note{font-size:13px;line-height:1.7}
.list{font-size:13.5px}
.kpi b{font-size:20px;font-variant-numeric:tabular-nums}
.kpi span{font-size:12px}
.foot{font-size:12px}
.brand svg.brand-mark{width:26px;height:26px;flex:none;color:var(--brand)}
.brand-mark circle,.brand-mark rect,.brand-mark path{fill:none;stroke:currentColor}
.brand-mark>circle{stroke-width:2.2}
.brand-mark rect{stroke-width:2;stroke-linejoin:miter}
.brand-mark path{stroke-width:2;stroke-linecap:butt}
.brand-mark .mark-pin{fill:var(--warn);stroke:none}
.brand-mark-sm>circle{stroke-width:2.8}
.brand-mark-sm rect,.brand-mark-sm path{stroke-width:2.6}
.brand-mark-sm .mark-pin{r:3}
.path{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:0 0 12px;font-size:12.5px;color:var(--ink-3)}
.path b{color:var(--ink);font-weight:600}
.path i{font-style:normal;color:var(--line-strong)}
.path a{color:var(--ink-2)}
.path a:hover{color:var(--ink)}
.void{display:grid;gap:8px;padding:20px;border:1px dashed var(--line-strong);border-radius:var(--radius-sm);background:var(--surface);margin:12px 0}
.void>b{font-size:15px;color:var(--ink)}
.void p{margin:0;color:var(--ink-2);font-size:13px;line-height:1.7}
.void .acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:2px}
:focus-visible{outline:2px solid var(--build);outline-offset:2px;border-radius:4px}
html[data-theme="dark"] :focus-visible{outline-color:var(--build)}
article.pane{animation:fade .15s ease}
.status .card{display:flex;flex-direction:column}
.status .meta{margin-top:auto;padding-top:6px}
@media (max-width:900px){.status{gap:10px}}
@media (max-width:520px){
  .status .card{padding:12px;min-height:106px}
  .status .k{font-size:11.5px;margin-bottom:4px}
  .status .v{font-size:18px;line-height:1.2}
  .status .v small{display:block;margin:2px 0 0}
  .status .meta{font-size:11.5px}
  .void{padding:15px}
  table{display:block;border:0;border-radius:0;background:transparent}
  thead{display:none}
  tbody,tr,td{display:block;width:auto}
  tr{border:1px solid var(--line);border-radius:12px;background:var(--surface);margin:0 0 8px;padding:5px 0;overflow:hidden}
  tr:nth-child(even){background:var(--surface)}
  td{border:0;padding:5px 11px;display:grid;grid-template-columns:86px minmax(0,1fr);gap:8px;font-size:13px}
  td:before{content:attr(data-label);color:var(--ink-3);font-size:11.5px;line-height:1.7}
  td:first-child{display:block;font-weight:700;color:var(--ink);padding:8px 11px 4px;font-size:14.5px}
  td:first-child:before{display:none}
  td.num{white-space:normal}
}
"""

JS = """
(function(){
  var root=document.documentElement;
  var saved=localStorage.getItem('jst-theme');
  if(saved) root.setAttribute('data-theme',saved);
  var qs=new URLSearchParams(location.search), qt=qs.get('theme');
  if(qt==='dark'||qt==='light'){root.setAttribute('data-theme',qt);localStorage.setItem('jst-theme',qt);}
  document.getElementById('themeBtn').addEventListener('click',function(){
    var next=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',next);localStorage.setItem('jst-theme',next);
    this.textContent=next==='dark'?'日间':'夜间';
  });
  document.getElementById('themeBtn').textContent=root.getAttribute('data-theme')==='dark'?'日间':'夜间';
  function pick(bar,attr,val){
    bar.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-selected',String(b.dataset[attr]===val));});
  }
  function setPath(){
    var tb=document.querySelector('.tabs button[aria-selected="true"]');
    var bar=document.querySelector('.panes:not([hidden])');
    var pb=bar?bar.querySelector('button[aria-selected="true"]'):null;
    var a=document.getElementById('pathTab'), b=document.getElementById('pathPane');
    if(a) a.textContent=tb?tb.textContent:'';
    if(b) b.textContent=pb?pb.textContent:'';
  }
  function labelTables(){
    document.querySelectorAll('table').forEach(function(t){
      var hs=[].map.call(t.querySelectorAll('thead th'),function(h){return h.textContent.trim();});
      if(!hs.length) return;
      t.querySelectorAll('tbody tr').forEach(function(r){
        [].forEach.call(r.children,function(c,i){if(hs[i]) c.setAttribute('data-label',hs[i]);});
      });
    });
  }
  document.querySelectorAll('.tabs button').forEach(function(btn){
    btn.addEventListener('click',function(){
      var t=btn.dataset.tab;
      pick(btn.parentElement,'tab',t);
      document.querySelectorAll('section.tab').forEach(function(s){s.classList.toggle('active',s.dataset.tab===t);});
      document.querySelectorAll('.panes').forEach(function(p){p.hidden = p.dataset.for!==t;});
      var bar=document.querySelector('.panes[data-for="'+t+'"]');
      if(bar){var first=bar.querySelector('button');first.click();}
      setPath();
    });
  });
  function go(tab,pane){
    var tb=document.querySelector('.tabs button[data-tab="'+tab+'"]');
    if(!tb) return; tb.click();
    var pb=document.querySelector('.panes[data-for="'+tab+'"] button[data-pane="'+pane+'"]');
    if(pb) pb.click();
  }
  document.querySelectorAll('.panes').forEach(function(bar){
    bar.querySelectorAll('button').forEach(function(btn){
      btn.addEventListener('click',function(){
        var t=bar.dataset.for,p=btn.dataset.pane;
        pick(bar,'pane',p);
        document.querySelectorAll('section.tab[data-tab="'+t+'"] article.pane').forEach(function(a){
          a.classList.toggle('active',a.dataset.pane===p);
        });
        setPath();
      });
    });
  });
  function bootHash(){
    var h=(location.hash||'').replace('#','').split('/');
    if(h[0]) go(h[0],h[1]||'');
  }
  bootHash();
  labelTables();
  setPath();
  window.scrollTo(0,0);
  window.addEventListener('hashchange',bootHash);
})();
"""

def esc(s: str) -> str:
    return (str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))

def render(d: dict) -> str:
    v, debt, counts = d["version"], d["contentDebt"], d["counts"]
    mods = d["moduleHealth"]
    zones = d["zones"]

    dom_rows = []
    for key, label in (("K", "解行相应 · 知识"), ("T", "巧传成范 · 工具"), ("B", "法依程式 · 建设"),
                       ("X", "守中致通 · 总装"), ("S", "底座 · 源与构建")):
        ms = [m for m in mods if m["domain"] == key]
        lv = {}
        for m in ms:
            lv[m["maturity"] or "L0"] = lv.get(m["maturity"] or "L0", 0) + 1
        lv_txt = " ".join(f"{k}×{n}" for k, n in sorted(lv.items()))
        dom_rows.append(f"<tr><td>{label}</td><td class='num'>{len(ms)}</td><td class='num'>{lv_txt}</td></tr>")

    gates = [
        ("F1", "正文不跨域复制（owner 白名单）", "构建时", "待跑", "需 owner 白名单脚本", "mute"),
        ("F2", "ID 唯一 / 字段齐全 / 模块契约", "构建时", "待跑", "依赖 validate 脚本", "mute"),
        ("F3", "跨域 ref 可解析", "构建时", "待跑", "依赖 S-INDEX", "mute"),
        ("F4", "UI 顺序 == registry order", "构建时", "待跑", "建设区已按 registry 排序", "mute"),
        ("F5", "workbench 统计 == registry 统计", "构建时", "未通过", "workbench 仍写题库归 K、工具 18 旧注", "bad"),
        ("F6", "390px 无溢出 / P4 / 探针", "构建时", "部分", f"探针 ok（{v['probeAt']}）；390px 待实测", "warn"),
        ("F7", "password/ledger 不进 AI 清单", "构建时", "待跑", "需查工具 manifest", "mute"),
        ("F8", "64 表有 verifiedAt 或 debt", "持续", "未通过", f"{debt['verified']}/{debt['tables']} 已核验", "bad"),
    ]
    pass_n = sum(1 for g in gates if g[5] == "ok")
    gate_rows = "".join(
        f"<tr><td class='num'>{g}</td><td>{esc(name)}</td><td>{typ}</td>"
        f"<td><span class='pill {cls}'>{st}</span></td><td>{esc(ev)}</td></tr>"
        for g, name, typ, st, ev, cls in gates)

    risks = [
        ("R1", "已收口", "三份 registry 口径漂移（工具 18 / 题库归 K / K-FORMULA 挂载不同）",
         "v1 与 boundaries 已标 superseded-frozen，v2 JSON 唯一 canonical", "ok"),
        ("R2", "高", "status.json 若靠手填，一周内必失真",
         "本页数据由 build_build_site.py 生成；手填只留 nextSteps 与 owner", "warn"),
        ("R3", "高", "moduleId 变更会让跨域 ref 断链（M4 要退役 T-LOGIC）",
         "moduleId 只增不改；退役用 status=retired，不删 ID", "warn"),
        ("R4", "高", "64 张建设表全部只有标题，无正文核验",
         "P0 14 张先核；未核验一律标 debt，不冒充 verified", "warn"),
        ("R5", "中", "970 题中 886 题无板块归属，掌握度按板块聚合会空",
         "M6 前补 knowledgeRefs，或先按学科聚合（Q11）", "mute"),
    ]
    risk_rows = "".join(
        f"<tr><td class='num'>{i}</td><td><span class='pill {c}'>{esc(lv)}</span></td>"
        f"<td>{esc(desc)}</td><td>{esc(fix)}</td></tr>" for i, lv, desc, fix, c in risks)

    adr = [
        ("ADR-001", "X 不是第四位业务，只做总装面 + 练习闭环"),
        ("ADR-002", "一个对象一个 canonical owner"),
        ("ADR-004", "T 的 canonical 工具数是 17，logic 退役归 K-METHOD"),
        ("ADR-006", "建设区 3×3 面板，不用 17 个子模块"),
        ("ADR-007", "registry 是唯一排序源"),
        ("ADR-010", "建设区先加壳，不搬书；旧页保留回滚"),
    ]
    adr_rows = "".join(f"<tr><td class='num'>{a}</td><td>{esc(t)}</td></tr>" for a, t in adr)

    road = [("M0", "done"), ("M1", "done"), ("M2", "done"), ("M3", "now"), ("M4", ""), ("M5", ""), ("M6", ""), ("M7", "")]
    road_html = "".join(f"<span class='{c}'>{m}</span>" for m, c in road)

    backups = sorted((ROOT / "应用").glob("index.html.bak-*"))
    bak_txt = "、".join(b.name for b in backups[-3:]) if backups else "（无）"

    idx = sorted((ROOT / "content/indexes").glob("*.json"))
    idx_rows = "".join(
        f"<tr><td>{esc(p.name)}</td><td class='num'>{p.stat().st_size/1024:.0f} KB</td></tr>" for p in idx)

    tool_groups = [("计算", "计算器 / 单位换算 / 公式计算 / 模型画布"),
                   ("学习", "解题台 / 词句镜 / 反应查询"),
                   ("文本", "格式处理 / 文本处理"),
                   ("效率", "待办 / 番茄钟 / 密码 / 记账"),
                   ("AI", "AI 工坊"),
                   ("悬浮", "工具卡悬浮窗 / 置顶小窗")]
    tool_rows = "".join(f"<tr><td>{esc(n)}</td><td>{esc(desc)}</td></tr>" for n, desc in tool_groups)

    # 现行法版本表：唯一源是 下位法/法治总览.md，本页不复制数字
    law_total, law_rows = "", ""
    zl = ROOT / "法/下位法/法治总览.md"
    if zl.exists():
        ztxt = zl.read_text(encoding="utf-8")
        m_total = re.search(r"现行\s*7\s*法（(\d+)\s*条）", ztxt)
        law_total = m_total.group(1) if m_total else ""
        rows = re.findall(r"^\|\s*([^|]+?)\s*\|\s*(v[\d.]+)\s*\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*$", ztxt, re.M)
        rank = {"基本法": "基本法", "专项": "专项"}
        law_rows = "".join(
            f"<tr><td>{esc(n)}</td><td class='num'>{esc(v)}</td><td class='num'>{c}</td>"
            f"<td>{rank.get(k, esc(k))}</td></tr>"
            for n, v, c, k in rows)

    return f"""<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>建设区 · 法依程式</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Ccircle cx='24' cy='24' r='19' fill='none' stroke='%232F5D62' stroke-width='4'/%3E%3Crect x='12' y='12' width='24' height='24' fill='%232F5D62'/%3E%3Ccircle cx='24' cy='24' r='4.4' fill='%23FFFDF8'/%3E%3Ccircle cx='24' cy='24' r='2.6' fill='%23A9773C'/%3E%3C/svg%3E">
<style>{CSS}</style>
</head>
<body>
<header class="top">
  <div class="brand"><svg class="brand-mark brand-mark-sm" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19"/><rect x="11.35" y="11.35" width="25.3" height="25.3"/><path d="M24 0.8V9.15M24 13.55V19.2M24 28.8V34.45M24 38.85V47.2"/><circle class="mark-pin" cx="24" cy="24" r="2.6"/></svg>建设区<span class="sub">法依程式 · 4×3 · M5D18</span></div>
  <div class="top-right">
    <span class="chip tag">架构 v{v['report']}</span>
    <span class="chip long">产品 {esc(v['productDisplay'])}</span>
    <a class="chip ghost" href="../应用/index.html">回守中致通</a>
    <button class="chip ghost" id="themeBtn">夜间</button>
  </div>
</header>

<main class="wrap">
  <nav class="path" aria-label="位置"><a href="../应用/index.html">守中致通</a><i>/</i><a href="#build">建设区</a><i>/</i><b id="pathTab">营造</b><i>/</i><b id="pathPane">现状</b></nav>
  <section class="status">
    <div class="card"><div class="k">当前版本</div>
      <div class="v">{esc(v['productDisplay'])}<small>架构 v{v['report']}</small></div>
      <div class="meta">索引 {esc(v['index'])} · 生成 {esc(d['generatedAt'])}</div></div>
    <div class="card"><div class="k">门禁</div>
      <div class="v warn">{pass_n} / {len(gates)}<small>通过</small></div>
      <div class="meta">状态见 F1–F8 表；只认脚本证据</div></div>
    <div class="card"><div class="k">风险</div>
      <div class="v bad">{sum(1 for r in risks if r[4] == 'warn')}<small>高</small></div>
      <div class="meta">{' · '.join(r[0] for r in risks if r[4] == 'warn') or '无高等级'}</div></div>
    <div class="card"><div class="k">下一步</div>
      <div class="v">看未完成清单</div>
      <div class="meta">排期以 学业工作台/工作台账/未完成.md 为准</div></div>
  </section>

  <nav class="tabs" role="tablist">
    <button role="tab" data-tab="build" aria-selected="true">营造</button>
    <button role="tab" data-tab="rule" aria-selected="false">法式</button>
    <button role="tab" data-tab="law" aria-selected="false">法治</button>
    <button role="tab" data-tab="asset" aria-selected="false">器用</button>
  </nav>

  <section class="tab active" data-tab="build">
    <nav class="panes" data-for="build">
      <button data-pane="now" aria-selected="true">现状</button>
      <button data-pane="change" aria-selected="false">变更</button>
      <button data-pane="gate" aria-selected="false">验收</button>
    </nav>

    <article class="pane active" data-pane="now">
      <h2>一屏看现状</h2>
      <div class="kpis">
        <div class="kpi"><b>{counts['modules']}</b><span>登记模块</span></div>
        <div class="kpi"><b>{debt['tables']}</b><span>建设表</span></div>
        <div class="kpi"><b>{debt['verified']}</b><span>已核验表</span></div>
        <div class="kpi"><b>{debt['decisionKey']}</b><span>决策关键表</span></div>
      </div>
      <table>
        <thead><tr><th>域</th><th>模块</th><th>成熟度分布</th></tr></thead>
        <tbody>{''.join(dom_rows)}</tbody>
      </table>
      <div class="note">本页数字来自 <code>content/indexes/three-domain-architecture.v2.json</code> 与
        <code>build-table-index.json</code>，由 <code>盘点/脚本/build_build_site.py</code> 生成；
        不读、不写 <code>应用/index.html</code>。</div>
    </article>

    <article class="pane" data-pane="change">
      <h2>风险台账</h2>
      <table>
        <thead><tr><th>#</th><th>等级</th><th>风险</th><th>缓解</th></tr></thead>
        <tbody>{risk_rows}</tbody>
      </table>
      <h2>既定决策</h2>
      <table>
        <thead><tr><th>ADR</th><th>结论</th></tr></thead>
        <tbody>{adr_rows}</tbody>
      </table>
      <h2>路线</h2>
      <div class="road">{road_html}</div>
      <p class="lead">M0–M2 已完成；M3 为本页；M4 起才动内容。顺序不跳，跳了就回滚。</p>
    </article>

    <article class="pane" data-pane="gate">
      <h2>F1–F8 单表门禁</h2>
      <p class="lead">G1–G8 已并入本表，旧编号见架构 v2.1 §15。状态只认脚本证据，不认口头。</p>
      <table>
        <thead><tr><th>编号</th><th>检查</th><th>类型</th><th>状态</th><th>证据 / 缺口</th></tr></thead>
        <tbody>{gate_rows}</tbody>
      </table>
      <div class="note warn">回滚点：<code>{esc(bak_txt)}</code>。发布前先留新版备份，失败按波次回滚。</div>
    </article>
  </section>

  <section class="tab" data-tab="rule">
    <nav class="panes" data-for="rule" hidden>
      <button data-pane="std" aria-selected="true">标准</button>
      <button data-pane="ref" aria-selected="false">参考</button>
      <button data-pane="term" aria-selected="false">词典</button>
    </nav>

    <article class="pane active" data-pane="std">
      <h2>六条原则</h2>
      <ol class="list">
        <li>一个对象一个 canonical owner；其他域只存 ID + 摘要。</li>
        <li>域是视图，模块是 owner，对象是本体。</li>
        <li>页面可以重排，对象不能复制。</li>
        <li>没有 ADR 不做结构性变更。</li>
        <li>没有门禁不发布；没有复盘不算完成。</li>
        <li>moduleId 只增不改，退役用状态不用删除。</li>
      </ol>
      <h2>命名与契约</h2>
      <table>
        <thead><tr><th>对象</th><th>规则</th></tr></thead>
        <tbody>
          <tr><td>模块 ID</td><td>K/T/B/X/S-大写名；只增不改；退役标 retired</td></tr>
          <tr><td>记录 ID</td><td>ADR-0001 / RISK-0003 / GATE-P4</td></tr>
          <tr><td>引用</td><td>只存 id + title + summary + ref，不复制 body</td></tr>
          <tr><td>版本</td><td>registry 升版用 v2.x；报告文件名保持稳定</td></tr>
        </tbody>
      </table>
      <div class="note">标准一旦改，先改 registry 与 ADR，再改页面；不许页面先行。</div>
    </article>

    <article class="pane" data-pane="ref">
      <h2>参考层：旧版全景</h2>
      <div class="refbar">
        <span class="pill warn">未按面板重组</span>
        <span>旧页仍是 7 板块 / 52 节 / 64 表 / 370 术语的原结构</span>
        <a class="chip tag" href="AI主题全景.html" target="_blank" rel="noopener">打开旧版全景 ↗</a>
      </div>
      <p class="lead">这里只放对照表和入口，不内嵌：旧页自带固定导航和滚动记忆，内嵌会出现双层导航。
        拆面板之前，正文一律以旧页为准，本页不复制。</p>
      <table>
        <thead><tr><th>旧板块</th><th>节/表</th><th>新归属</th></tr></thead>
        <tbody>
          <tr><td>B0 一屏速览</td><td class="num">2 表</td><td>营造 · 现状</td></tr>
          <tr><td>B1 平台与生态</td><td class="num">12 / 20</td><td>法式 · 参考</td></tr>
          <tr><td>B2 对比与融合</td><td class="num">7 / 8</td><td>法式 · 标准 + 参考</td></tr>
          <tr><td>B3 术语词典</td><td class="num">1 / 0</td><td>法式 · 词典</td></tr>
          <tr><td>B4 工具与模型接入</td><td class="num">10 / 13</td><td>器用 · 工具册 / 模型册 / 数据册</td></tr>
          <tr><td>B5 模型对照分析</td><td class="num">8 / 7</td><td>法式 · 参考 + 器用 · 模型册</td></tr>
          <tr><td>B6 决策与执行工具箱</td><td class="num">6 / 4</td><td>营造 · 变更</td></tr>
          <tr><td>B7 用户洞察与平台改进</td><td class="num">8 / 10</td><td>营造 · 变更 + 验收</td></tr>
        </tbody>
      </table>
      <div class="note warn">B2/B5 是一对多：一个旧板块落到两个面板。真正拆开排在 M4 之后，不与 M3 混做。</div>
    </article>

    <article class="pane" data-pane="term">
      <h2>词典</h2>
      <div class="kpis">
        <div class="kpi"><b>370</b><span>AI / 工程术语</span></div>
        <div class="kpi"><b>12</b><span>词类</span></div>
        <div class="kpi"><b>616</b><span>学科术语（K 侧）</span></div>
        <div class="kpi"><b>0</b><span>已迁入本页</span></div>
      </div>
      <div class="void"><b>词条还没迁进本页</b><p>370 条 AI／工程术语仍在旧页「法式 · 参考」的词典段，12 个词类尚未拆成词条卡。先挑高频 40 条，按词类落成第一批，和 K 的 616 学科术语分账。</p><div class="acts"><a class="chip tag" href="#rule/reference">去参考页看现有词表 ↗</a><a class="chip ghost" href="AI主题全景.html" target="_blank" rel="noopener">打开旧页词表 ↗</a></div></div>
    </article>
  </section>

  <section class="tab" data-tab="law">
    <nav class="panes" data-for="law" hidden>
      <button data-pane="now" aria-selected="true">现行法</button>
      <button data-pane="ledger" aria-selected="false">台账</button>
      <button data-pane="exec" aria-selected="false">执行器</button>
    </nav>

    <article class="pane active" data-pane="now">
      <h2>位阶：宪法一层，工程法七部</h2>
      <p class="lead">宪法管「怎么想、权归谁、违反了怎么办、规矩怎么改」；工程法管「怎么做」；制度件管单一职能的流程与判据。三层不同，不构成双源。</p>
      <table>
        <thead><tr><th>层</th><th>件</th><th>管什么</th><th>状态</th></tr></thead>
        <tbody>
          <tr><td class="num">L0</td><td>工程宪法</td><td>定义、权责、底线、位阶、审查、修宪</td><td><span class="pill ok">标题 v3.0</span></td></tr>
          <tr><td class="num">L1</td><td>项目指令</td><td>做什么、边界、编号</td><td><span class="pill ok">v3.2 对齐</span></td></tr>
          <tr><td class="num">L2-A</td><td>工程法 7 部</td><td>跨域原则、程序、接口、责任、救济</td><td><span class="pill ok">{law_total or "—"} 条在盘</span></td></tr>
          <tr><td class="num">L2-B</td><td>制度件</td><td>单一职能的流程与判据</td><td><span class="pill mute">清单见总索引</span></td></tr>
          <tr><td class="num">L3</td><td>工具件</td><td>任务卡、派单、提示词</td><td><span class="pill mute">这一轮怎么做</span></td></tr>
        </tbody>
      </table>
      <h2>现行 7 法</h2>
      <table>
        <thead><tr><th>法</th><th>版本</th><th>条</th><th>位阶</th></tr></thead>
        <tbody>
{law_rows}
        </tbody>
      </table>
      <div class="note">版本身份只认《工程法登记表》，本页只作导航。文本在 <code>学业工作台/法/下位法/</code>，接读入口 <code>下位法/法治总览.md</code>；新会话读总览即可，不逐件读法。</div>
    </article>

    <article class="pane" data-pane="ledger">
      <h2>配套与台账（9 件）</h2>
      <div class="kpis">
        <div class="kpi"><b>23</b><span>术语</span></div>
        <div class="kpi"><b>5</b><span>参数 T-01～05</span></div>
        <div class="kpi"><b>14</b><span>数据域</span></div>
        <div class="kpi"><b>3</b><span>本台账</span></div>
      </div>
      <table>
        <thead><tr><th>件</th><th>管什么</th><th>作判据</th></tr></thead>
        <tbody>
          <tr><td>工程术语表</td><td>一个词只一个意思（用户／执行者／接读者）</td><td><span class="pill ok">是</span></td></tr>
          <tr><td>工程参数表</td><td>阈值集中处，正文不写数字</td><td><span class="pill ok">是</span></td></tr>
          <tr><td>数据地图</td><td>14 域正式位 + 14 件关键件哈希</td><td><span class="pill ok">是</span></td></tr>
          <tr><td>裁定台账</td><td>谁裁的、依据哪条、被推翻几次</td><td><span class="pill warn">否</span></td></tr>
          <tr><td>法条空转案例台账</td><td>哪条法没接执行器、空转多久</td><td><span class="pill warn">否</span></td></tr>
          <tr><td>数据冲突登记</td><td>先登记，再改图</td><td><span class="pill warn">否</span></td></tr>
          <tr><td>转交台账</td><td>四态；无台账不算转交</td><td><span class="pill warn">否</span></td></tr>
        </tbody>
      </table>
      <div class="note">台账只留痕，不作判据——判据在法条与执行器里。同一事实只写一处：版本→登记表，哈希→数据地图件级。</div>
    </article>

    <article class="pane" data-pane="exec">
      <h2>三件套：开工先跑</h2>
      <div class="kpis">
        <div class="kpi"><b>62</b><span>首复审审计项</span></div>
        <div class="kpi"><b>238</b><span>法治测试项</span></div>
        <div class="kpi"><b>5</b><span>合宪自检项</span></div>
        <div class="kpi"><b>0</b><span>失败（2026-12-11）</span></div>
      </div>
      <table>
        <thead><tr><th>组</th><th>路径（相对 法/执行器）</th><th>查什么</th></tr></thead>
        <tbody>
          <tr><td>首复审审计</td><td class="num">首复审-20261208/首复审审计.py</td><td>版本／位阶／判据入口／引用新鲜度</td></tr>
          <tr><td>法治测试</td><td class="num">法治测试-20261207/*.py</td><td>九组：立法／守宪／裁定／测试／数据／外包／更新／验收</td></tr>
          <tr><td>合宪自检</td><td class="num">合宪自检.mjs</td><td>宪法结构性标志、开工三件、任务卡、启动器</td></tr>
        </tbody>
      </table>
      <div class="note">在 <code>学业工作台/法/执行器</code> 下跑：<code>python 首复审-20261208/首复审审计.py</code>；<code>node 合宪自检.mjs</code>；<code>python 法治测试-20261207/test_*.py</code>。全绿才算可开工；有一条失败，产出不算完成。</div>
      <div class="note warn">执行器已改为从脚本自身位置推导路径，工程搬家不必再改脚本。别再把绝对路径写回代码里。</div>
    </article>
  </section>

  <section class="tab" data-tab="asset">
    <nav class="panes" data-for="asset" hidden>
      <button data-pane="tool" aria-selected="true">工具册</button>
      <button data-pane="model" aria-selected="false">模型册</button>
      <button data-pane="data" aria-selected="false">数据册</button>
    </nav>

    <article class="pane active" data-pane="tool">
      <h2>工具册</h2>
      <div class="kpis">
        <div class="kpi"><b>17</b><span>canonical 工具</span></div>
        <div class="kpi"><b>6</b><span>动作组</span></div>
        <div class="kpi"><b>0</b><span>许可已登记</span></div>
        <div class="kpi"><b>0</b><span>成本已登记</span></div>
      </div>
      <table>
        <thead><tr><th>动作组</th><th>工具</th></tr></thead>
        <tbody>{tool_rows}</tbody>
      </table>
      <div class="note">工具本体在 <code>巧传成范/index.html</code>；这里只登记许可、成本、评测、部署方式。
        登记表待 M5 建，运行归 T，不在这里跑。</div>
    </article>

    <article class="pane" data-pane="model">
      <h2>模型册</h2>
      <div class="kpis">
        <div class="kpi"><b>44</b><span>模型（只读引用）</span></div>
        <div class="kpi"><b>12</b><span>编程产品</span></div>
        <div class="kpi"><b>8</b><span>办公产品</span></div>
        <div class="kpi"><b>0</b><span>选型已定</span></div>
      </div>
      <div class="void"><b>模型只登记了数量，还没有选型结论</b><p>44 条模型都是只读引用，评测证据与价格日期都还空着。下一步先给 8 个常用模型补齐这两列，再谈推荐。</p><div class="acts"><a class="chip tag" href="#rule/reference">去参考页看模型段 ↗</a><a class="chip ghost" href="model-landscape.html">打开模型全景 ↗</a></div></div>
    </article>

    <article class="pane" data-pane="data">
      <h2>数据册</h2>
      <p class="lead">源仓结构：<code>content/</code> 是唯一事实，索引可重建，页面是产物。</p>
      <table>
        <thead><tr><th>目录</th><th>放什么</th></tr></thead>
        <tbody>
          <tr><td>knowledge / methods</td><td>知识卡、方法卡、公式、模型（K 正文）</td></tr>
          <tr><td>build</td><td>64 张建设表正文</td></tr>
          <tr><td>indexes</td><td>搜索、板块、工具、建设表、架构总账（可重建）</td></tr>
          <tr><td>boundaries</td><td>边界登记（已冻结，只读）</td></tr>
          <tr><td>schemas / scripts</td><td>契约与生成脚本</td></tr>
          <tr><td>toolbox</td><td>工具 manifest</td></tr>
        </tbody>
      </table>
      <h2>索引现状</h2>
      <table><thead><tr><th>文件</th><th>大小</th></tr></thead><tbody>{idx_rows}</tbody></table>
    </article>
  </section>

  <div class="foot">
    <span>生成：{esc(d['generatedAt'])}</span>
    <span>脚本：盘点/脚本/build_build_site.py</span>
    <span>口径：架构 v{v['report']} · registry 唯一</span>
    <span>生产未改：应用/index.html</span>
  </div>
</main>
<script>{JS}</script>
</body>
</html>
"""

def main() -> None:
    data = collect()
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    OUT_HTML.parent.mkdir(parents=True, exist_ok=True)
    OUT_HTML.write_text(render(data), encoding="utf-8")
    print(f"WROTE {OUT_JSON} ({OUT_JSON.stat().st_size} B)")
    print(f"WROTE {OUT_HTML} ({OUT_HTML.stat().st_size} B)")
    print("modules", data["counts"]["modules"], "| debt", data["contentDebt"])

if __name__ == "__main__":
    main()
