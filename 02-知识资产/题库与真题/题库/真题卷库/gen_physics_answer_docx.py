# -*- coding: utf-8 -*-
import zipfile, html, os

OUT = r"E:/高中系统工程/工作空间/习题负责人/题库/真题卷库/武汉卷/武汉2026-2027高一上期中物理-华师一(答案).docx"

def esc(s):
    return html.escape(s, quote=True)

body = []
def P(text="", bold=False, size=None, color=None):
    rpr = ""
    if bold: rpr += "<w:b/>"
    if size: rpr += '<w:sz w:val="%d"/>' % (size*2)
    if color: rpr += '<w:color w:val="%s"/>' % color
    rpr_xml = "<w:rPr>%s</w:rPr>" % rpr if rpr else ""
    # support manual line break
    runs = text.split("\n")
    inner = ""
    for i, seg in enumerate(runs):
        if i > 0:
            inner += "<w:br/>"
        inner += '<w:t xml:space="preserve">%s</w:t>' % esc(seg)
    body.append("<w:p><w:r>%s%s</w:r></w:p>" % (rpr_xml, inner))

P("武汉2026-2027学年高一上期中物理（华师一附中）参考答案", bold=True, size=14)
P("来源：公众号「大鹏物理」公布的官方解析（已逐题核对）。非选择题公式若与原卷印刷有细微出入，请以原卷为准。", size=9, color="888888")
P("")
P("一、选择题（本题共10小题，每小题4分，共40分）", bold=True)
P("1. D    2. A    3. D    4. C    5. D")
P("6. C    7. D    8. BC   9. AC   10. AC")
P("（第8~10题为多选题：全部选对得4分，选对但不全得2分，有选错得0分）")
P("")
P("二、非选择题（本题包括5小题，共60分）", bold=True)
P("")
P("11.（6分）", bold=True)
P("(1) 不必（结点O不必与桌面圆心重合）            (2分)")
P("(2) AD                                      (2分)")
P("(3) 120°                                     (2分)")
P("")
P("12.（9分）", bold=True)
P("(1) 相邻相等时间内通过的位移之差为定值（即 Δx = aT² 恒定）。   (2分)")
P("(2) v₃ = 0.614 m/s；a = 1.19 m/s²（均保留三位有效数字）。      (2分+2分)")
P("(3) a = d·tanθ /(2T²)   (3分)")
P("    【注：该公式由“剪贴纸带、左上顶点共线”方法导出；原卷转录偶有歧义，建议核对原卷印刷式。】", size=9, color="888888")
P("")
P("13.（12分）", bold=True)
P("(1) 对小球1：垂直于绳a方向  mgsin30° − T_b sin30° = 0")
P("            沿绳a方向      mgcos30° + T_b cos30° − T_a = 0")
P("    解得：T_a = √3 mg ，  T_b = mg。                (各2分)")
P("(2) 对小球2：m₂g − T_b sin30° = 0  ⇒  m₂ = ½ m。    (2分)")
P("")
P("14.（15分）", bold=True)
P("(1) 全过程（向上为正）：½ a t₁² + a t₁ t₂ − ½ g t₂² = 0，代入 t₁=1s、t₂=2s、g=10，")
P("    解得  a = ⅘ g = 8 m/s²。                       (5分)")
P("(2) 全过程速度：v = a t₁ − g t₂ = 8×1 − 10×2 = −12 m/s，")
P("    落回地面时速度大小  v = 12 m/s。                (5分)")
P("(3) 上升过程最大高度：H = ½ a t₁² + (a t₁)²/(2g) = ½×8×1 + 8²/20 = 4 + 3.2 = 7.2 m。  (5分)")
P("")
P("15.（18分）", bold=True)
P("(1) 物块匀速下滑：mgsinθ − μ mgcosθ = 0  ⇒  μ = tanθ = tan37° = 0.75。   (4分)")
P("(2) 匀速上滑受力平衡：")
P("    Fcosα − f − mgsinθ = 0，  N + Fsinα − mgcosθ = 0，  f = μN")
P("    联立得  F = mg(sinθ+μcosθ)/(cosα+μsinα)")
P("    代入 α=30°：F = 32(4√3−3)/13 N ≈ 9.67 N。          (7分)")
P("(3) 对整体（斜面体+物块）水平方向平衡：")
P("    f_地 = F cos(α+θ) = 48(4−3tanα)/[5(4+3tanα)] N")
P("    当 α=0 时取最大值  f_max = 9.6 N。                  (7分)")

xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
xml += '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
xml += '<w:body>' + "".join(body)
xml += '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>'
xml += '</w:body></w:document>'

content_types = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
content_types += '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
content_types += '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
content_types += '<Default Extension="xml" ContentType="application/xml"/>'
content_types += '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
content_types += '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
content_types += '</Types>'

rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
rels += '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
rels += '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
rels += '</Relationships>'

doc_rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
doc_rels += '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
doc_rels += '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
doc_rels += '</Relationships>'

styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
styles += '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
styles += '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:eastAsia="SimSun"/><w:sz w:val="21"/></w:rPr></w:rPrDefault></w:docDefaults>'
styles += '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'
styles += '</w:styles>'

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("[Content_Types].xml", content_types)
    z.writestr("_rels/.rels", rels)
    z.writestr("word/document.xml", xml)
    z.writestr("word/_rels/document.xml.rels", doc_rels)
    z.writestr("word/styles.xml", styles)

# validate
with zipfile.ZipFile(OUT) as z:
    n = z.namelist()
    ok = ("word/document.xml" in n) and (len(n) >= 5)
print("WROTE", OUT, "parts=", len(n), "VALID" if ok else "BAD")
