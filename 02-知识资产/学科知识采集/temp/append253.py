# -*- coding: utf-8 -*-
"""第 253 轮待决.md 加注（只增不改，CRLF）。"""
import io

P = r"D:\学科知识采集\待决.md"

L = []
L.append("")
L.append("## 第 253 轮加注（2026-12-07）")
L.append("")
L.append("- 主线状态：第 251 轮（KJ-20261207-503）与第 252 轮（KJ-20261207-504）的门禁与缺口处置已登记在案，本轮起从 251 轮续接主线，推进第 253 轮。")
L.append("- 本轮编号：KJ-20261207-505，数学·泛函分析·半群理论，范围「强连续半群与 Hille-Yosida 生成定理」。")
L.append("- 占号：occupy4.py --round 253 --num 505 --require-zero，六关键词（算子半群、强连续半群、Hille-Yosida、压缩半群、耗散算子、谱映射定理）全库零命中；占号留痕时三目录件数资料卡 500／证据 492／导出包 501（全量 503），最大号 504。")
L.append("- 占号门禁：gate.py --round 253 --stage occupy --expect-cards 1，终态 PASS。")
L.append("- 落盘：三件合计 20046 B（资料卡 12251 B／129 行，证据 5296 B／79 行，导出包 2499 B／44 行）。")
L.append("- 落盘门禁：gate.py --round 253 --stage landed --expect-cards 1 --with-selftest，终态 PASS（selftest2 10/10、selftest3 5/5、dupcheck 8 用例 0 失败）。")
L.append("- 目录现状：资料卡 501／证据 493／导出包 504（全量 501／493／504），最大号 505。")
L.append("- 证据：web_search 单轮一次十命中；web_fetch 4 次，jovanaeducation 两页与 alphabetamath 正文取得，Grokipedia 返回 WF_BROWSER_START_FAILED、Bohrium 返回 WF_EMPTY_CONTENT；证据 8 条，等级 A 0／A− 2／B+ 3／B 3。")
L.append("- 数值自证八项（纯 math 实现，无 numpy/scipy）：λ1=9.851211269437（连续值 π² 相对误差 1.864e-03）；t=1 半群范数 5.268334063177e-05；谱映射差 0.000e+00；resolvent ‖R(2)‖=0.084379560643、λ‖R‖=0.168759121286；Laplace 表示最大误差 3.318e-06；耗散量 −882.000000000000（差 0.000e+00）；半群律误差 3.388e-21；Yosida 逼近 4.888687／0.883435／0.096100 单调下降。")
L.append("- W-505-01 无 A 级一手文献（Hille 1948、Yosida 1948、Phillips 1953 原文未取）。")
L.append("- W-505-02 两份讲义 PDF（IISER TVM、IMPA）正文未取，误差码 WF_UNSUPPORTED_CONTENT_TYPE，仅摘要与片段可核。")
L.append("- W-505-03 Grokipedia 抓取失败、Bohrium 空内容，两处仅得摘要。")
L.append("- W-505-04 缺英文教材段落级正文（Pazy 1983、Engel-Nagel 2000、Goldstein 1985）。")
L.append("- W-505-05 数值验证只做自伴离散 Laplacian 一例，非自伴与非收缩情形无实算。")
L.append("- W-505-06 Lumer-Phillips 耗散加值域判据与 Hille-Yosida 判据的等价性只有文献层面，未做数值对照。")
L.append("- W-505-07 解析半群扇区条件与 C0 判据的界分未做实算，仅列入越界条目。")
L.append("- W-505-G1 质检工具缺陷并已修复：qa_card.py v1 有四类硬编码导致第 252 轮之外全部误判——三层关键词写死为紧性层／谱分解层／Fredholm 层；数值自证正则写死表格首列 § 前缀；轮次校验为 or True 恒真；文本未归一 CRLF 致区间正则失配。v2 改为通用规则：轮次按「采集轮次：第 N 轮（YYYY-MM-DD）」正则校验且须恰好 1 处；三层按层标题 3 个与对照表数据行 3 行计数；数值自证按第九节区间内编号行计数；AIGC 字段兼容全角与半角冒号，证据与导出包的历史 UUID 形态跳过编号匹配；读取后统一 CRLF 归一。复检第 253 轮 36 项全 PASS、FAIL 0。")
L.append("- W-505-G2 域裁决存量 BLOCK，不属本轮件：domjudge.py --since 253 终态 BLOCK，A4 命中 20 张早期纯书目卡（KJ-258 至 KJ-290 书志类），A3 命中 20 张缺 BIB 回指的早期卡（KJ-254 至 KJ-294）。本轮 KJ-20261207-505 不在名单内。按只增不改原则不回改既有卡，仅登记待裁定；另注意 A3／A4 清单按简号呈现，与全号映射见 W-503-G2。")
L.append("- 口径说明：qa_card.py v2 对第 503 轮与第 504 轮历史件仍报 FAIL（bareLF 11 行、裸双引号 2 处、AIGC 的 KJ-KJ 双前缀），与第 252 轮已登记的存量 11 件属同一批历史体例问题，本轮不回改，新骨架已从第 253 轮起不再产生该缺陷。")
L.append("")

text = "\n".join(L)
with io.open(P, "a", encoding="utf-8", newline="\r\n") as f:
    f.write(text)

raw = open(P, "rb").read()
print("追加 %d 行，总行 %d，字节 %d，BOM %s，裸LF %d 行" % (
    len(L), raw.decode("utf-8").count("\n"), len(raw), raw.startswith(b"\xef\xbb\xbf"),
    raw.decode("utf-8").count("\n") - raw.decode("utf-8").count("\r\n")))
