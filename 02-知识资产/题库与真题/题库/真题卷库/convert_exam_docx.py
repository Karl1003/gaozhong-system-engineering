# -*- coding: utf-8 -*-
import zipfile, os, re

BASE = "E:/高中系统工程/工作空间/习题负责人/题库/真题卷库"
DEST = os.path.join(BASE, "武汉卷")
os.makedirs(DEST, exist_ok=True)

def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

def inline_runs(text):
    # 支持 **加粗**
    parts = re.split(r"(\*\*.+?\*\*)", text)
    runs = []
    for p in parts:
        if not p:
            continue
        if p.startswith("**") and p.endswith("**"):
            runs.append('<w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">' + esc(p[2:-2]) + '</w:t></w:r>')
        else:
            runs.append('<w:r><w:t xml:space="preserve">' + esc(p) + '</w:t></w:r>')
    return "".join(runs)

def para(text, bold=False, size=21, color=None, align=None):
    rpr = '<w:rPr>'
    if bold:
        rpr += '<w:b/>'
    rpr += '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="\u5b8b\u4f53"/>'
    rpr += '<w:sz w:val="%d"/><w:szCs w:val="%d"/>' % (size, size)
    if color:
        rpr += '<w:color w:val="%s"/>' % color
    rpr += '</w:rPr>'
    al = '<w:jc w:val="%s"/>' % align if align else ''
    sp = '<w:spacing w:line="288" w:lineRule="auto"/>'
    return ('<w:p><w:pPr>%s%s</w:pPr><w:r>%s<w:t xml:space="preserve">%s</w:t></w:r></w:p>'
            % (al, sp, rpr, esc(text)))

def para_rich(text, size=21):
    sp = '<w:spacing w:line="288" w:lineRule="auto"/>'
    return '<w:p><w:pPr>%s</w:pPr>%s</w:p>' % (sp, inline_runs(text))

def heading(text, size=26):
    return para(text, bold=True, size=size)

def build(out_path, title, blocks):
    # blocks: list of (kind, text)  kind in h1/h2/p/quote/spacer
    body = [para("【" + title + "】", bold=True, size=24, color="1F4E79")]
    body.append(para("", size=10))
    for kind, t in blocks:
        if kind == "spacer":
            body.append('<w:p/>')
        elif kind == "h1":
            body.append(heading(t, 24))
        elif kind == "h2":
            body.append(heading(t, 22))
        elif kind == "quote":
            body.append(para_rich(t, size=19))
        else:
            body.append(para_rich(t))
    document = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">\n'
        '<w:body>\n' + "\n".join(body) +
        '\n<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>'
        '<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>\n'
        '</w:body>\n</w:document>'
    )
    with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml",
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            '<Default Extension="xml" ContentType="application/xml"/>'
            '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
            '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
            '</Types>')
        z.writestr("_rels/.rels",
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
            '</Relationships>')
        z.writestr("word/document.xml", document)
        z.writestr("word/_rels/document.xml.rels",
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
            '</Relationships>')
        z.writestr("word/styles.xml",
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
            '<w:docDefaults><w:rPrDefault><w:rPr>'
            '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="\u5b8b\u4f53"/>'
            '<w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr></w:rPrDefault></w:docDefaults>'
            '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'
            '</w:styles>')
    print("WROTE", out_path, os.path.getsize(out_path), "bytes")

def md_blocks(md_text):
    blocks = []
    for line in md_text.split("\n"):
        s = line.rstrip()
        if s.strip() == "":
            blocks.append(("spacer", ""))
        elif s.strip() == "---":
            blocks.append(("spacer", ""))
        elif s.startswith("### "):
            blocks.append(("h2", s[4:]))
        elif s.startswith("## "):
            blocks.append(("h2", s[3:]))
        elif s.startswith("# "):
            blocks.append(("h1", s[2:]))
        elif s.startswith("> "):
            blocks.append(("quote", s[2:]))
        else:
            blocks.append(("p", s))
    return blocks

def txt_blocks(txt):
    blocks = []
    for line in txt.split("\n"):
        s = line.rstrip()
        blocks.append(("spacer", "") if s.strip() == "" else ("p", s))
    return blocks

# ---------- 1. 化学 汉铁 自生成解析（Markdown）----------
md = open(os.path.join(BASE, "化学/武汉2026-2027高一上期中化学-汉铁高中(自生成解析).md"), encoding="utf-8").read()
build(os.path.join(DEST, "武汉2026-2027高一上期中化学-汉铁高中(解析·自生成).docx"),
      "武汉2026-2027高一上期中化学·汉铁高中(解析·自生成)", md_blocks(md))

# ---------- 2. 数学 洪山区（试卷 + 答案，来自 .txt）----------
m = open(os.path.join(BASE, "数学/武汉2026-2027高一上期中数学-洪山区(含答案).txt"), encoding="utf-8").read()
i = m.find("==================== 标准答案")
build(os.path.join(DEST, "武汉2026-2027高一上期中数学-洪山区(试卷).docx"),
      "武汉2026-2027高一上期中数学·洪山区(试卷)", txt_blocks(m[:i].rstrip()))
build(os.path.join(DEST, "武汉2026-2027高一上期中数学-洪山区(答案).docx"),
      "武汉2026-2027高一上期中数学·洪山区(答案)", txt_blocks(m[i:].strip()))

# ---------- 3. 物理 华师一（试卷 来自 .txt）----------
p = open(os.path.join(BASE, "物理/武汉2026-2027高一上期中物理-华师一(题).txt"), encoding="utf-8").read()
i = p.find("【答案与解析】")
build(os.path.join(DEST, "武汉2026-2027高一上期中物理-华师一(试卷).docx"),
      "武汉2026-2027高一上期中物理·华师一(试卷)", txt_blocks(p[:i].rstrip() if i != -1 else p))

# ---------- 4. 物理 华师一（答案，来自网络公开检索全文）----------
ans_text = """答案来源：网络公开检索（微信公众号「大鹏物理/物理大棚」全文 + 武汉教育资源网 whjyzy.com 所列 PDF 含答案）。
说明：以下为公开渠道提取，选择题答案可靠；非选择题部分步骤因 OCR 提取可能略有偏差，请以原卷/官方答案为准。

一、选择题（1~7 单选，8~10 多选）
1.D  2.A  3.D  4.C  5.D  6.C  7.D  8.BC  9.AC  10.AC

二、非选择题
11.（6分）(1)不必；(2)AD；(3)120°

12.（9分）(1)相邻相等时间内通过的位移之差为定值。
(2)0.614；1.19
(3) a = d·tanθ / (2T²)   【OCR 原文有歧义，此为标准表达式，请核对原卷】

13.（12分）(1)沿绳 a 方向：Ta = 3mg；垂直绳 a 方向：Tb = mg。
(2)对小球2：m2 = m（与小球1质量相等）。

14.（15分）(1)a = 8 m/s²；(2)v = 12 m/s（落回时速度大小）；(3)H = 7.2 m。

15.（18分）(1)μ = 0.75；(2)F = 32(√3−3)/(4√3+3) · mg ≈ 32(√3−3)/... 【公式较长，请核对原卷】；
(3)地面对斜面体摩擦力 f 随 α 变化，最大值 fmax = 9.6 N（α=0 时取得）。"""
build(os.path.join(DEST, "武汉2026-2027高一上期中物理-华师一(答案).docx"),
      "武汉2026-2027高一上期中物理·华师一(答案·网络提取)", txt_blocks(ans_text))

# ---------- 5. 化学 汉铁（试卷 来自 .txt）----------
c = open(os.path.join(BASE, "化学/武汉2026-2027高一上期中化学-汉铁高中(题目).txt"), encoding="utf-8").read()
i = c.find("------ 答案与解析 ------")
build(os.path.join(DEST, "武汉2026-2027高一上期中化学-汉铁高中(试卷).docx"),
      "武汉2026-2027高一上期中化学·汉铁高中(试卷)", txt_blocks(c[:i].rstrip() if i != -1 else c))

print("ALL DONE")
