# -*- coding: utf-8 -*-
"""第251轮：存量瑕疵处置加注（只追加，不改既有段落）。"""
import os, re, io

R = r"D:\学科知识采集"
T = os.path.join(R, "台账", "待决.md")

nums = ["74", "75", "77", "79", "81", "84"]
rows = []
for n in nums:
    full = "0" + n
    card = [f for f in os.listdir(os.path.join(R, "资料卡")) if f.startswith("KJ-20261120-%s_" % full)]
    ev = [f for f in os.listdir(os.path.join(R, "证据")) if f.startswith("KJ-20261120-%s_" % full) or re.match(r"^KJ-20261120-%s\D" % n, f)]
    pk = [f for f in os.listdir(os.path.join(R, "导出包")) if re.match(r"^KJ-20261120-%s\D" % n, f)]
    assert len(card) == 1 and len(ev) == 1 and len(pk) == 1, (n, card, ev, pk)
    theme = card[0][:-3].split("_", 2)[2]
    rows.append((n, full, theme, ev[0], pk[0]))

L = []
L.append("")
L.append("## 存量瑕疵处置加注（第251轮，2026-12-07）")
L.append("")
L.append("### 一、撞号六组复核结论（对 D-20261207-01 的更正）")
L.append("")
L.append("- 复核方法：对 KJ-20261120-74/75/77/79/81/84 六组逐件列举三目录实体件并读取件内自述编号，统计各组件数与主题归属。")
L.append("- 复核实况：六组均不存在「两套不同主题实体并存」。资料卡侧为三位补零号（074/075/077/079/081/084），其证据件与导出包为两位不补零号（74/75/77/79/81/84），每号三件各唯一、主题一一对应。")
L.append("- 更正：此前「两位数字命名与三位补零命名指向不同主题卡」之判断不成立，更正为「同一实体在三目录的编号写法不统一」。原判断所依据的差异来自文件名与件内自述号的比对视角，非实体重复。")
L.append("- 处置：不改名、不合并、不删件（只增不改）。后续引用一律以资料卡三位号为准，跨目录检索须同时匹配两种写法，简号到全号的映射见下表。")
L.append("")
L.append("### 二、简号→全号映射表（W-503-G2 采纳）")
L.append("")
L.append("| 简号（证据／导出包） | 全号（资料卡） | 主题 |")
L.append("| --- | --- | --- |")
for n, full, theme, evn, pkn in rows:
    L.append("| KJ-20261120-%s | KJ-20261120-%s | %s |" % (n, full, theme))
L.append("")
L.append("### 三、缺号 487／488 定性（对 D-20261207-02 的补注）")
L.append("")
L.append("- 487、488 在资料卡目录零实体件，实测命中 0；其号在 台账/索引.md 中以「下一轮起点表述」形式出现（487 八处、488 十八处），均为占号阶段的件数与最大号留痕，非占号实体。")
L.append("- 处置：不代建实体件、不回改既有段落；该两号在缺号全集中标注为「占位表述，非缺件」，不计入缺件数。")
L.append("")
L.append("### 四、件数口径差（对 D-20261207-03 的确认）")
L.append("")
L.append("- 实测（本加注时点）：资料卡 499 件（.md 499）、证据 491 件（.md 491）、导出包 502 件（.md 500），非 .md 两件为 二机_20261121_3600点判读表模板.csv 与 二机_20261121_数学课标关键词命中统计.csv。")
L.append("- 差额恒为 2，来源为两件历史 CSV 计入全量而不计入台账 .md 基准；自第 251 轮起落盘登记并列记两值（全量｜.md），避免再次出现单值口径歧义（W-503-G1 采纳）。")
L.append("")
L.append("### 五、编号前缀日期双写（D-20261207-04 关闭）")
L.append("")
L.append("- 根因：占号脚本 occupy2.py 日期硬编码为 2026-12-06，跨日后占号段前缀与落盘登记前缀不一致。")
L.append("- 处置：已改写为 occupy3.py，--date 参数化（日期／轮次／编号／域／范围／主题／关键词全部由参数传入）。第 251 轮占号段与落盘登记同为 KJ-20261207-503，前缀一致，该项关闭。")
L.append("")
L.append("### 六、工具项裁定汇总（W-503-G1／G2／G3）")
L.append("")
L.append("- W-503-G1 全量／.md 两值并列登记：采纳，本轮登记起执行。")
L.append("- W-503-G2 撞号简号→全号映射表：采纳，见本块第二节。")
L.append("- W-503-G3 占号脚本日期参数化：采纳并已闭环，见第五节。")
L.append("")

body = "\r\n".join(L)

with io.open(T, "a", encoding="utf-8", newline="") as f:
    f.write(body)

print("OK 加注已追加", len(body.encode("utf-8")), "B")
print("映射表行数", len(rows))
for r in rows:
    print("  ", r[0], "->", r[1], r[2][:28])
