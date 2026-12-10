# -*- coding: utf-8 -*-
"""生成交互看板：读取 data_used.json，用 plotly 出可交互图，并嵌入六张静态图。"""
import json
from pathlib import Path

import plotly.graph_objects as go
import plotly.io as pio

OUT = Path(r"E:/高中系统工程/数据收集/可视化试验_20261125")
d = json.loads((OUT / "data_used.json").read_text(encoding="utf-8"))

COLORS = {"数学": "#4C6EF5", "物理": "#E8590C", "化学": "#0CA678", "生物": "#7048E8"}
GRAY = "#ADB5BD"
FONT = dict(family="Microsoft YaHei, PingFang SC, sans-serif", size=12)

# 图A：13 学科域件数
doms = sorted(d["学科域"], key=lambda x: x["件数"])
figA = go.Figure(go.Bar(
    x=[x["件数"] for x in doms], y=[x["域"] for x in doms], orientation="h",
    marker_color=[COLORS.get(x["域"], GRAY) for x in doms],
    text=[f"{x['件数']} 件（{x['占比']:.0f}%）" for x in doms], textposition="outside",
    hovertemplate="%{y}：%{x} 件<extra></extra>",
))
figA.update_layout(title="13 个学科域的资料卡件数（84 件）", height=560, margin=dict(l=90, r=90, t=60, b=40),
                   font=FONT, plot_bgcolor="white", xaxis_title="件数", yaxis_title="",
                   xaxis=dict(range=[0, 23], gridcolor="#E9ECEF"))

# 图B：四科板块结构对比
BLOCK = d["四科板块"]
metrics = ["结构条目", "判错", "来源"]
order = ["数学", "物理", "化学", "生物"]
figB = go.Figure()
for s in order:
    figB.add_trace(go.Bar(name=f"{s}（{BLOCK[s]['编号']}）", x=metrics,
                          y=[BLOCK[s][m] for m in metrics], marker_color=COLORS[s],
                          hovertemplate=f"{s}｜{BLOCK[s]['板块']}<br>%{{x}}：%{{y}} 条<extra></extra>"))
figB.update_layout(title="四科板块结构对比（条）", barmode="group", height=460, font=FONT,
                   plot_bgcolor="white", legend=dict(orientation="h", y=-0.22),
                   margin=dict(l=60, r=40, t=60, b=80), yaxis=dict(gridcolor="#E9ECEF"))

# 图C：四科资料卡字节
items = []
for s in order:
    for it in d["理科资料卡"][s]:
        items.append((s, it["板块"], it["字节"]))
items.sort(key=lambda t: t[2])
figC = go.Figure(go.Bar(
    x=[i[2] for i in items], y=[f"{i[0]}｜{i[1][:20]}" for i in items], orientation="h",
    marker_color=[COLORS[i[0]] for i in items],
    hovertemplate="%{y}<br>%{x:,} 字节<extra></extra>",
))
figC.update_layout(title="四科 29 件资料卡的板块清单（字节）", height=760, font=FONT,
                   plot_bgcolor="white", margin=dict(l=200, r=40, t=60, b=50),
                   xaxis=dict(title="字节", gridcolor="#E9ECEF"))

html_a = pio.to_html(figA, include_plotlyjs="inline", full_html=False)
html_b = pio.to_html(figB, include_plotlyjs=False, full_html=False)
html_c = pio.to_html(figC, include_plotlyjs=False, full_html=False)

rows = "".join(
    f"<tr><td>{s}</td><td>{BLOCK[s]['编号']}</td><td class='t'>{BLOCK[s]['板块']}</td>"
    f"<td>{BLOCK[s]['结构条目']}</td><td>{BLOCK[s]['判错']}</td><td>{BLOCK[s]['来源']}</td></tr>"
    for s in order)

imgs = [
    ("02_数学_微积分依赖拓扑.png", "数学｜微积分推导链与定理依赖拓扑（KJ-20261120-94）"),
    ("03_物理_四次加工谱系.png", "物理｜从牛顿第二定律到运动学公式的四次加工（KJ-20261120-98）"),
    ("04_化学_约束势判据矩阵.png", "化学｜约束决定势，势决定判据（KJ-20261120-99）"),
    ("05_生物_假设失效矩阵.png", "生物｜五假设失效矩阵：偏离的两个语义（KJ-20261120-100）"),
    ("01_资料库存总览.png", "总览｜理科资料库存与板块清单"),
    ("06_四科板块结构对比.png", "对比｜四科板块的结构条目 / 判错条目 / 证据来源"),
]
gallery = "".join(
    f"<figure><figcaption>{cap}</figcaption><img src='{fn}' alt='{cap}'></figure>" for fn, cap in imgs)

html = f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<title>数据收集目录 · 理科四科板块可视化试验</title>
<style>
body{{font-family:"Microsoft YaHei","PingFang SC",sans-serif;margin:0;background:#F8F9FA;color:#212529}}
.wrap{{max-width:1180px;margin:0 auto;padding:28px 20px 60px}}
h1{{font-size:26px;margin:6px 0 4px}}
.sub{{color:#495057;font-size:13px;line-height:1.8;margin-bottom:22px}}
.card{{background:#fff;border:1px solid #DEE2E6;border-radius:10px;padding:16px 18px;margin-bottom:22px}}
h2{{font-size:18px;margin:0 0 10px}}
table{{border-collapse:collapse;width:100%;font-size:13px}}
th,td{{border-bottom:1px solid #E9ECEF;padding:8px 6px;text-align:left}}
th{{background:#F1F3F5;font-weight:600;font-size:12.5px}}
td.t{{max-width:520px}}
.note{{font-size:12.5px;color:#495057;line-height:1.9}}
figure{{margin:0 0 26px;background:#fff;border:1px solid #DEE2E6;border-radius:10px;padding:12px}}
figure img{{width:100%;height:auto;display:block}}
figcaption{{font-size:13px;color:#343A40;font-weight:600;margin-bottom:8px}}
</style></head><body><div class="wrap">
<h1>数据收集目录 · 理科四科板块可视化试验</h1>
<div class="sub">数据源：<code>E:\\高中系统工程\\数据收集</code>（只读）｜数学 / 物理 / 化学 / 生物各取 1 个板块<br>
量化口径：板块内容为「推导链型」文本，量化指标为源文件条目计数（结构表行数 / 编号条目数 / 来源条目数），由脚本解析，非实验实测值。</div>

<div class="card"><h2>一、交互图：库存与结构对比</h2>{html_a}</div>
<div class="card">{html_b}</div>
<div class="card">{html_c}</div>

<div class="card"><h2>二、四科板块一览</h2>
<table><thead><tr><th>学科</th><th>编号</th><th>选定板块</th><th>结构条目</th><th>判错条目</th><th>证据来源</th></tr></thead>
<tbody>{rows}</tbody></table>
<div class="note" style="margin-top:10px">「结构条目」：数学＝逐步增量表行数（6）｜物理＝四种加工表行数（4）｜化学＝约束—势—判据主表行数（4）｜生物＝五假设失效表行数（5）。</div></div>

<div class="card"><h2>三、图形选型理由</h2>
<div class="note">
· 数学：定理之间是「依赖」关系，用分层 DAG 才能看清「削条件／加变换」的顺序，条形图会丢掉拓扑。<br>
· 物理：一个种子裂变出公式族，用树状谱系＋条件标注，可直接看出加工二（红）为何最脆。<br>
· 化学：判据由约束决定，约束×判据×势的矩阵比折线更贴合「条件化结论」的结构。<br>
· 生物：五假设×两类影响，热力矩阵能一眼区分「改比例」与「只移频率」两类失效语义。
</div></div>

<div class="card"><h2>四、静态图（200 dpi，可直接引用）</h2>
<div class="note">以下图片与本目录下 PNG 文件同源，可用相对路径直接打开。</div></div>
{gallery}
</div></body></html>"""

(OUT / "看板.html").write_text(html, encoding="utf-8")
print("看板.html", len(html), "chars")