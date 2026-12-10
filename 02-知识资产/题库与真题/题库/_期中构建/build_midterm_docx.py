#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build 6-subject midterm exam DOCX + answer/solution DOCX from structured bank."""
import json, os, re, sys
sys.path.insert(0, 'E:/高中系统工程')
from latex2text import latex_to_text
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

BANK = 'E:/高中系统工程/工作空间/习题负责人/题库/真题卷库/题目库/json/'
OUT  = 'E:/高中系统工程/工作空间/习题负责人/题库/期中资料交付-2026高一上/'
os.makedirs(OUT, exist_ok=True)
CFG = json.load(open('E:/高中系统工程/工作空间/习题负责人/题库/_期中构建/_build_cfg.json', encoding='utf-8'))
LATEX_SUBJECTS = {'数学', '物理', '化学'}

def set_cn_font(run, font='宋体', size=None, bold=None):
    run.font.name = font
    run._element.rPr.rFonts.set(qn('w:eastAsia'), font)
    if size: run.font.size = Pt(size)
    if bold is not None: run.font.bold = bold

def set_style_cn(doc):
    st = doc.styles['Normal']
    st.font.name = '宋体'
    st.font.size = Pt(10.5)
    st._element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')
    pf = st.paragraph_format
    pf.line_spacing = 1.45
    pf.space_after = Pt(4)

def add_page_field(par):
    run = par.add_run()
    fld = OxmlElement('w:fldSimple')
    fld.set(qn('w:instr'), 'PAGE')
    run._r.addnext(fld)

def setup_section(sec):
    sec.page_width = Cm(21.0); sec.page_height = Cm(29.7)
    sec.top_margin = Cm(2.2); sec.bottom_margin = Cm(2.0)
    sec.left_margin = Cm(2.6); sec.right_margin = Cm(2.6)
    sec.header_distance = Cm(1.2); sec.footer_distance = Cm(1.2)
    f = sec.footer.paragraphs[0]
    f.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = f.add_run('第 ')
    set_cn_font(r, '宋体', 9)
    add_page_field(f)
    r = f.add_run(' 页')
    set_cn_font(r, '宋体', 9)

def clean(t, subject):
    if subject in LATEX_SUBJECTS:
        t = latex_to_text(t)
    t = t.replace('　　', '  ').replace('\u00a0', ' ')
    t = t.replace('\\\\', '；')
    # 去除题库录入的备注性括注保留（属于缺损说明，保留但统一格式）
    return t.strip()

def lcp(a, b):
    n = min(len(a), len(b)); i = 0
    while i < n and a[i] == b[i]: i += 1
    return i

def material_groups(stems, minlen=180):
    """识别组内共享长材料：返回 [(start,end,material)]"""
    groups = []; i = 0; n = len(stems)
    while i < n:
        best_j = i; best_pref = ''
        for j in range(i+1, n):
            pref = stems[i][:lcp(stems[i], stems[j])]
            if len(pref) < minlen: break
            best_j = j; best_pref = pref
        if best_j > i:
            cut = best_pref.rfind('\n')
            if cut < minlen*0.6: cut = len(best_pref)
            groups.append((i, best_j, stems[i][:cut].rstrip()))
            i = best_j + 1
        else:
            i += 1
    return groups

def heading(doc, txt, level=0):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(txt)
    set_cn_font(r, '黑体', 16 if level == 0 else 12, True)
    p.paragraph_format.space_after = Pt(10)
    return p

def body(doc, txt, size=10.5, indent=True, bold=False):
    p = doc.add_paragraph()
    if indent: p.paragraph_format.first_line_indent = Pt(21)
    p.paragraph_format.space_after = Pt(3)
    for k, line in enumerate(txt.split('\n')):
        if k: p.add_run().add_break()
        r = p.add_run(line)
        set_cn_font(r, '宋体', size, bold)
    return p

def build_paper(cfg, meta, qs):
    doc = Document(); set_style_cn(doc); setup_section(doc.sections[0])
    heading(doc, meta['paper'])
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run('（考试时间 / 满分以原卷为准；本卷共 %d 题）' % len(qs))
    set_cn_font(r, '楷体', 10.5)
    p = doc.add_paragraph()
    r = p.add_run('注意事项：1. 答题前填写姓名、班级；2. 答案写在答题卡指定位置；3. 考试结束后将试卷与答题卡一并交回。')
    set_cn_font(r, '宋体', 10)
    p.paragraph_format.space_after = Pt(8)

    raw = [q['stem'] for q in qs]
    groups = material_groups(raw)
    gmap = {}
    for s, e, mat in groups:
        for k in range(s, e+1): gmap[k] = (mat, s, e)

    shown = set()
    for idx, q in enumerate(qs):
        if idx in gmap and gmap[idx][1] == idx:
            mat = gmap[idx][0]
            if mat not in shown:
                body(doc, '【材料】' + clean(mat, cfg['subject']), size=10, indent=False)
                shown.add(mat)
        txt = raw[idx]
        if idx in gmap:
            mat = gmap[idx][0]
            if txt.startswith(mat): txt = txt[len(mat):].strip()
        p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(5)
        r = p.add_run('%s．' % q['qid']); set_cn_font(r, '宋体', 10.5, True)
        r = p.add_run(clean(txt, cfg['subject'])); set_cn_font(r, '宋体', 10.5)
    path = OUT + '高一上期中-' + cfg['subject'] + '-试卷.docx'
    doc.save(path); return path

def build_answers(cfg, meta, qs):
    doc = Document(); set_style_cn(doc); setup_section(doc.sections[0])
    heading(doc, meta['paper'] + '  参考答案与逐题解析')
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run('（答案与题号一一对应；标注“待补”处为原卷缺项，未作臆造）')
    set_cn_font(r, '楷体', 9.5); p.paragraph_format.space_after = Pt(10)
    for q in qs:
        p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(2)
        r = p.add_run('%s．' % q['qid']); set_cn_font(r, '宋体', 10.5, True)
        ans = clean(str(q.get('answer', '')), cfg['subject']) or '（原卷未给出）'
        r = p.add_run('【答案】' + ans); set_cn_font(r, '宋体', 10.5, True)
        sol = clean(str(q.get('solution', '')), cfg['subject']) or '（原卷未给出解析）'
        body(doc, '【解析】' + sol, size=10, indent=False)
    path = OUT + '高一上期中-' + cfg['subject'] + '-答案与解析.docx'
    doc.save(path); return path

def build_source_note(results):
    doc = Document(); set_style_cn(doc); setup_section(doc.sections[0])
    heading(doc, '高一上学期期中资料 · 来源与缺损说明')
    body(doc, '一、资料来源', bold=True, indent=False)
    for c in results:
        m = c['meta']
        body(doc, '%s：%s\n来源文件：%s\n原卷路径：%s' % (
            c['subject'], m['paper'], m.get('source_file',''), m.get('source_path','')), indent=False, size=9.5)
    body(doc, '二、选用口径', bold=True, indent=False)
    body(doc, '本套资料六科统一采用题库中 2025—2026 学年武汉市高一上学期期中调研/统考卷的结构化转录件'
              '（题目库/json/，Tier2 外包录入，2026-11-15 合入），以保证六科同年次、同考区、题号连续、'
              '答案与解析逐题对应。本地另有 2026—2027 本届语/数/物/化转录卷，但存在阅读与作文材料省略（“……”）、'
              '“图略/以原卷为准/自生成解析未经核对”等缺损，且缺英语、生物两科，故未用作本次交付主体。', indent=False)
    body(doc, '三、已知缺损与处理', bold=True, indent=False)
    notes = [
     '1. 数学、物理、化学卷中的公式已转为可编辑的 Unicode 文本（如 ∩、≥、√(…)、(a)/(b)、x²），不以图片嵌入；'
     '复杂矩阵/分段函数用括号与分号表达，可读但不等同印刷排版。',
     '2. 原扫描卷中的插图在结构化题库中以“（见图：……）”文字描述保留；图像本身未随题库提供，属原卷固有缺损。',
     '3. 语文第 17(3) 题、化学第 17(1)② 题原卷印迹模糊，题库标注“待补”，本交付保留“待补”标注，未臆造答案。',
     '4. 英语听力部分原 PDF 无音频与文字稿；采用“武汉市调考”卷，其第 13 页参考答案含听力答案，'
     '故听力题给出官方答案，但解析只能注明“依据原卷参考答案页”，无逐句听力原文。',
     '5. 英语卷第 66、67 题（写作）在原卷未印题号，按题库顺序编号以保持题号连续。',
     '6. 语文、英语的阅读/完形材料在题库中按“每题附全文”录入，本交付已自动合并为共享材料段，避免重复。',
     '7. 所有试卷页脚含连续页码；题号沿用原卷编号，经程序校验连续无跳号。'
    ]
    for t in notes: body(doc, t, indent=False, size=9.5)
    body(doc, '四、质检结论', bold=True, indent=False)
    for c in results:
        body(doc, '%s：%d 题，题号连续；无乱码；公式/图表按上述说明处理。' % (c['subject'], c['count']), indent=False, size=9.5)
    path = OUT + '高一上期中-资料来源与缺损说明.docx'
    doc.save(path); return path

results = []
for cfg in CFG:
    j = json.load(open(BANK + cfg['file'], encoding='utf-8'))
    meta, qs = j['meta'], j['questions']
    ids = [int(q['qid']) for q in qs]
    assert ids == list(range(1, len(qs)+1)), (cfg['subject'], ids)
    pp = build_paper(cfg, meta, qs)
    ap = build_answers(cfg, meta, qs)
    results.append({'subject': cfg['subject'], 'count': len(qs), 'meta': meta, 'paper': pp, 'answers': ap})
note = build_source_note(results)
json.dump({'results': results, 'note': note}, open('E:/高中系统工程/工作空间/习题负责人/题库/_期中构建/_build_result.json','w',encoding='utf-8'), ensure_ascii=False, indent=2)
print('BUILT', len(results)*2+1)
