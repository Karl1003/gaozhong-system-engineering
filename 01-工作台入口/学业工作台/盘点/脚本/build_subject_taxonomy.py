# -*- coding: utf-8 -*-
"""重建知识库双分类：每科一套课本目录，一套知识板块；同时把八台内容归口到各科。
只读旧数据，生成 应用/data/taxonomy/ 与 应用/data/subject-subtables/。
"""
from pathlib import Path
import json, re, glob
from collections import OrderedDict, defaultdict

ROOT = Path(r'E:\高中系统工程\产出物\台\学业工作台')
CARD_DIR = ROOT / '应用' / 'data' / 'card-content'
IDX = ROOT / 'content' / 'indexes'
SUB_DATA = ROOT / '子台数据'
OUT_T = ROOT / '应用' / 'data' / 'taxonomy'
OUT_S = ROOT / '应用' / 'data' / 'subject-subtables'
OUT_T.mkdir(parents=True, exist_ok=True)
OUT_S.mkdir(parents=True, exist_ok=True)

SUBJECTS = [('YW','语文'), ('SX','数学'), ('YY','英语'), ('WL','物理'), ('HX','化学'), ('SW','生物')]
CN_STR = {1:'一',2:'二',3:'三',4:'四',5:'五',6:'六',7:'七',8:'八',9:'九',10:'十'}
CN = {'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,
      '十一':11,'十二':12,'十三':13,'十四':14,'十五':15}

def load_cards():
    cards = []
    for f in glob.glob(str(CARD_DIR / '*.js')):
        s = Path(f).read_text(encoding='utf-8')
        m = re.search(r'window\.__CARD_CONTENT__\[.*?\]\s*=\s*(\[.*\]);?\s*$', s, re.S)
        if not m:
            continue
        try:
            cards.extend(json.loads(m.group(1)))
        except Exception:
            pass
    return cards

def clean(s):
    s = str(s or '').replace('.pdf','').replace('_按节拆分_new','').replace('_按节拆分','').replace('_成品','')
    s = s.replace('\\','/').replace('——',' ').replace('_',' ')
    s = re.sub(r'（P[^）]*）','',s)
    s = re.sub(r'^(?:\d{1,2}\s+)+','',s)
    s = re.sub(r'\s+',' ',s).strip(' /')
    return s

def cn_num(s):
    s = str(s or '')
    m = re.search(r'(十[一二三四五六七八九]?|[一二三四五六七八九])', s)
    if m:
        return CN.get(m.group(1), 0)
    m = re.search(r'(\d+)', s)
    return int(m.group(1)) if m else 0

def canon_book(raw, subject):
    t = clean(raw)
    if subject == '物理':
        if '选择性必修' in t or '选必' in t:
            return f'物理选择性必修第{CN_STR.get(cn_num(t),cn_num(t))}册'
        if '必修' in t:
            return f'物理必修第{CN_STR.get(cn_num(t),cn_num(t))}册'
    if subject == '化学':
        if '选择性必修' in t or '选必' in t:
            n = cn_num(t)
            name = {1:'化学反应原理',2:'物质结构与性质',3:'有机化学基础'}.get(n,'')
            return f'化学选择性必修{n} {name}'.strip()
        if '必修' in t:
            return f'化学必修第{CN_STR.get(cn_num(t),cn_num(t))}册'
    if subject == '生物':
        if '选择性必修' in t or '选必' in t:
            n = cn_num(t)
            name = {1:'稳态与调节',2:'生物与环境',3:'生物技术与工程'}.get(n,'')
            return f'生物选择性必修{n} {name}'.strip()
        if '必修' in t:
            return f'生物必修{cn_num(t)}'
    return ''

def parse_source(tb, subject):
    """从旧库 textbook 字符串取 书 / 章 / 节；返回 (book, chapter, section)。"""
    t = clean(tb)
    parts = [clean(x) for x in re.split(r'[\\/]', str(tb or '')) if clean(x)]
    # 找含有 必修 / 选择性必修 / 选必 的段作为书
    book_i = -1
    for i, p in enumerate(parts):
        if re.search(r'(必修|选择性必修|选必)', p):
            book_i = i
            break
    if book_i < 0:
        # 单串教材定位，如「化学必修一 第一章_物质及其变化（P4，实测）」
        m = re.search(r'((?:化学|物理|生物)(?:选择性必修|选必)?[一二三四五六七八九1-9]?[^ ]*?)(?=\s|第[一二三四五六七八九十]+章|$)', t)
        book = canon_book(m.group(1), subject) if m else ''
        rest = t[len(m.group(1)):] if m else t
        chapter = ''
        section = ''
        cm = re.search(r'第[一二三四五六七八九十\d]+章[^/]*', rest)
        if cm: chapter = clean(cm.group(0))
        sm = re.search(r'第[一二三四五六七八九十\d]+节[^/]*', rest)
        if sm: section = clean(sm.group(0))
        return book, chapter, section
    book = canon_book(parts[book_i], subject)
    rest = parts[book_i+1:]
    chapter = ''
    section = ''
    for p in rest:
        if not chapter and re.search(r'第[一二三四五六七八九十\d]+章', p):
            chapter = p
        elif chapter and not section and (re.search(r'第[一二三四五六七八九十\d]+节', p) or re.match(r'\d+[_\s]+\d+', p) or re.match(r'\d+\.\d+', p)):
            section = p
    if not chapter:
        cm = re.search(r'第[一二三四五六七八九十\d]+章[^/]*', t)
        if cm: chapter = clean(cm.group(0))
    chapter = re.sub(r'^第(\d+)章', lambda m: '第' + CN_STR.get(int(m.group(1)), m.group(1)) + '章', chapter)
    if not section:
        sm = re.search(r'第[一二三四五六七八九十\d]+节[^/]*', t)
        if sm: section = clean(sm.group(0))
    return book, chapter, section

def chapter_key(title):
    if '待建' in title or '待分' in title:
        return (9999, title)
    n = cn_num(title)
    return (n, title)

def add_card(tree, book, chapter, section, cid):
    if not book:
        tree['unmapped'].append(cid); return
    b = tree['books'].setdefault(book, OrderedDict())
    ch = chapter or '教材目录待建'
    sec = section or '章内待分节'
    b.setdefault(ch, OrderedDict()).setdefault(sec, []).append(cid)

# ---------- 数学人教A版目录（章级映射） ----------
A_BOOKS = [
    ('SX-A1','必修第一册',[
        ('SX-A1-C1','第一章 集合与常用逻辑用语'),
        ('SX-A1-C2','第二章 一元二次函数、方程和不等式'),
        ('SX-A1-C3','第三章 函数的概念与性质'),
        ('SX-A1-C4','第四章 指数函数与对数函数'),
        ('SX-A1-C5','第五章 三角函数'),
    ]),
    ('SX-A2','必修第二册',[
        ('SX-A2-C6','第六章 平面向量及其应用'),
        ('SX-A2-C7','第七章 复数'),
        ('SX-A2-C8','第八章 立体几何初步'),
        ('SX-A2-C9','第九章 统计'),
        ('SX-A2-C10','第十章 概率'),
    ]),
    ('SX-A3','选择性必修第一册',[
        ('SX-A3-C1','第一章 空间向量与立体几何'),
        ('SX-A3-C2','第二章 直线和圆的方程'),
        ('SX-A3-C3','第三章 圆锥曲线的方程'),
    ]),
    ('SX-A4','选择性必修第二册',[
        ('SX-A4-C4','第四章 数列'),
        ('SX-A4-C5','第五章 一元函数的导数及其应用'),
    ]),
    ('SX-A5','选择性必修第三册',[
        ('SX-A5-C6','第六章 计数原理'),
        ('SX-A5-C7','第七章 随机变量及其分布'),
        ('SX-A5-C8','第八章 成对数据的统计分析'),
    ]),
]
A_MAP = {cid:(bid,title) for bid,title,chs in A_BOOKS for cid,title in chs}

def math_chapter(c):
    bid = c.get('bid') or ''
    t = c.get('title') or ''
    if bid == 'SX-B01':
        if re.search(r'复数|虚数|共轭|辐角|棣莫弗|复平面|实部|数系扩充', t): return 'SX-A2-C7'
        if re.search(r'取整|狄利克雷|图象法|解析法|线性函数|z的函数', t): return 'SX-A1-C3'
        if re.search(r'不等式|二次|基本不等式|比较大小|等式|绝对值|均值|判别式|根与系数|解集|分析法|综合法|反证法', t): return 'SX-A1-C2'
        return 'SX-A1-C1'
    if bid == 'SX-B02':
        if re.search(r'导数|切线|极值|瞬时|变化率|最优化', t): return 'SX-A4-C5'
        if re.search(r'指数|对数|幂函数|根式|分数指数|换底|自然对数|常用对数|底数', t): return 'SX-A1-C4'
        return 'SX-A1-C3'
    if bid == 'SX-B03':
        return 'SX-A4-C4'
    if bid == 'SX-B04':
        if re.search(r'向量', t): return 'SX-A2-C6'
        return 'SX-A1-C5'
    if bid == 'SX-B05':
        if re.search(r'空间向量|法向量|方向向量', t): return 'SX-A3-C1'
        return 'SX-A2-C8'
    if bid == 'SX-B06':
        if re.search(r'圆锥|椭圆|双曲线|抛物线', t): return 'SX-A3-C3'
        return 'SX-A3-C2'
    if bid == 'SX-B07':
        if re.search(r'相关|回归|列联|独立性检验|散点|观测值|显著性|相关系数|卡方|残差', t): return 'SX-A5-C8'
        if re.search(r'古典概型|古典概率|样本空间|随机事件|互斥|对立事件|相互独立|概率加法|用频率估计概率|随机试验|样本点|生日悖论|定日期|独立重复|伯努利', t): return 'SX-A2-C10'
        if re.search(r'分布|期望|方差|正态|随机变量|二项|超几何|条件概率|全概率|贝叶斯|事件|可靠度', t): return 'SX-A5-C7'
        if re.search(r'概率', t): return 'SX-A2-C10'
        return 'SX-A2-C9'
    if bid == 'SX-B08':
        return 'SX-A1-C2'
    if bid == 'SX-B09':
        if re.search(r'复数|虚数|共轭|辐角|棣莫弗|复平面|实部|复变|四则运算', t): return 'SX-A2-C7'
        return 'SX-A5-C6'
    return ''

def build_math(cards):
    books = OrderedDict()
    for bid,title,chs in A_BOOKS:
        books[bid] = {'id':bid,'title':title,'chapters':OrderedDict((cid, {'id':cid,'title':t,'sections':OrderedDict(),'cards':[]}) for cid,t in chs)}
    unmapped = []
    for c in cards:
        cid = c['id']; ch = math_chapter(c)
        if not ch:
            unmapped.append(cid); continue
        books[ch.split('-C')[0]]['chapters'][ch]['cards'].append(cid)
    out = []
    for bid,title,chs in A_BOOKS:
        chs_out = []
        for cid,t in chs:
            ch = books[bid]['chapters'][cid]
            if ch['cards']:
                chs_out.append({'id':cid,'title':t,'count':len(ch['cards']),'cards':ch['cards'],
                                'sections':[{'id':cid+'-ALL','title':'章内卡片','count':len(ch['cards']),'cards':ch['cards']}]})
        out.append({'id':bid,'title':title,'count':sum(x['count'] for x in chs_out),'chapters':chs_out})
    return {
        'system':'人教A版（2019）',
        'status':'chapter-mapped',
        'note':'现有卡片来自人教B版底表，按知识板块与标题映射到A版章级；节级细分待后续逐卡核。',
        'books':out,
        'unmapped':unmapped,
    }

def build_source_taxonomy(cards, subject):
    tree = {'books': OrderedDict(), 'unmapped': []}
    for c in cards:
        book, ch, sec = parse_source(c.get('textbook',''), subject)
        add_card(tree, book, ch, sec, c['id'])
    order = {
        '物理':['物理必修第一册','物理必修第二册','物理必修第三册','物理选择性必修第一册','物理选择性必修第二册','物理选择性必修第三册'],
        '化学':['化学必修第一册','化学必修第二册','化学选择性必修1 化学反应原理','化学选择性必修2 物质结构与性质','化学选择性必修3 有机化学基础'],
        '生物':['生物必修1','生物必修2','生物选择性必修1 稳态与调节','生物选择性必修2 生物与环境','生物选择性必修3 生物技术与工程'],
    }.get(subject, [])
    books_out = []
    for book in order:
        chs = tree['books'].get(book, OrderedDict())
        chs_out = []
        for ch_title, secs in sorted(chs.items(), key=lambda kv: chapter_key(kv[0])):
            sections = []
            for sec_title, ids in sorted(secs.items(), key=lambda kv: chapter_key(kv[0])):
                sections.append({'id': f'{book}-{ch_title}-{sec_title}', 'title': sec_title, 'count': len(ids), 'cards': ids})
            count = sum(x['count'] for x in sections)
            chs_out.append({'id': f'{book}-{ch_title}', 'title': ch_title, 'count': count, 'sections': sections})
        books_out.append({'id':book,'title':book,'count':sum(x['count'] for x in chs_out),'chapters':chs_out})
    return {'system':'人教版（2019）','status':'source-mapped','note':'按旧库教材定位字段拆书、章、节；无法解析的卡片列入待归。','books':books_out,'unmapped':tree['unmapped']}


YW_TEXTS = [
    # (册序号, 篇目, 作者/出处, 单元, 体裁)
    (0,'劝学','《荀子》','第六单元','诸子散文'),
    (0,'师说','韩愈','第六单元','论说文'),
    (0,'赤壁赋','苏轼','第七单元','赋'),
    (0,'登泰山记','姚鼐','第七单元','游记'),
    (1,'子路、曾皙、冉有、公西华侍坐','《论语》','第一单元','语录/对话'),
    (1,'齐桓晋文之事','《孟子》','第一单元','对话体论辩'),
    (1,'庖丁解牛','《庄子》','第一单元','寓言'),
    (1,'烛之武退秦师','《左传》','第一单元','史传'),
    (1,'鸿门宴','司马迁','第一单元','史传'),
    (1,'谏逐客书','李斯','第五单元','奏议'),
    (1,'与妻书','林觉民','第五单元','书信'),
    (1,'促织','蒲松龄','第六单元','文言小说'),
    (1,'谏太宗十思疏','魏征','第八单元','奏疏'),
    (1,'答司马谏议书','王安石','第八单元','书信/政论'),
    (1,'阿房宫赋','杜牧','第八单元','赋'),
    (1,'六国论','苏洵','第八单元','史论'),
    (2,'《论语》十二章','《论语》','第二单元','语录'),
    (2,'大学之道','《礼记》','第二单元','礼学/论说'),
    (2,'人皆有不忍人之心','《孟子》','第二单元','论辩'),
    (2,'《老子》四章','《老子》','第二单元','道家'),
    (2,'五石之瓠','《庄子》','第二单元','寓言'),
    (2,'兼爱','《墨子》','第二单元','论说'),
    (3,'屈原列传','司马迁','第三单元','史传'),
    (3,'苏武传','班固','第三单元','史传'),
    (3,'过秦论','贾谊','第三单元','史论'),
    (3,'五代史伶官传序','欧阳修','第三单元','史论'),
    (4,'陈情表','李密','第三单元','表'),
    (4,'项脊轩志','归有光','第三单元','记事散文'),
    (4,'兰亭集序','王羲之','第三单元','序'),
    (4,'归去来兮辞并序','陶渊明','第三单元','辞赋'),
    (4,'种树郭橐驼传','柳宗元','第三单元','传记/寓言'),
    (4,'石钟山记','苏轼','第三单元','游记'),
]

def build_chinese_taxonomy():
    titles = ['必修上册','必修下册','选择性必修上册','选择性必修中册','选择性必修下册']
    books_out = []
    for i, btitle in enumerate(titles):
        items = [x for x in YW_TEXTS if x[0] == i]
        sections = []
        for j, (_, title, author, unit, genre) in enumerate(items, 1):
            sections.append({
                'id': f'YW-{i+1}-WY-{j}', 'title': title, 'count': 0,
                'entryCount': 1, 'cards': [],
                'entries': [{
                    'title': title, 'author': author, 'unit': unit, 'genre': genre,
                    'meta': f'{author} · {btitle} {unit}',
                    'note': f'统编版高中语文 {btitle} · {unit}。篇目卡先立篇目与定位；逐句注释、翻译、真题映射待补。'
                }]
            })
        chapters = []
        if sections:
            chapters.append({'id': f'YW-{i+1}-C1', 'title': f'文言文篇目（{len(sections)}篇）',
                             'count': 0, 'entryCount': len(sections), 'sections': sections})
        books_out.append({'id': f'YW-{i+1}', 'title': btitle, 'count': 0,
                          'entryCount': len(sections), 'chapters': chapters})
    return {'system': '统编版（2019）', 'status': 'catalog-ready',
            'note': '按统编版五册建立文言文篇目卡；每篇一张，先给作者、出处、单元定位，注释/翻译/真题待补。',
            'books': books_out, 'unmapped': []}

def build_english_taxonomy(cards):
    by_title = {c.get('title'): c.get('id') for c in cards if c.get('title') and c.get('id')}
    spec = [
        ('记叙文', [
            ('语篇特点', ['记叙文语篇特点', '记叙文情节线']),
            ('开头与衔接', ['悬念与场景式开头', '段落衔接方式']),
        ]),
        ('说明文', [
            ('语篇特点', ['说明文语篇特点', '说明文信息线']),
        ]),
        ('议论文', [
            ('语篇特点与论证', ['议论文语篇特点', '议论文论证线', '态度观点题']),
        ]),
        ('应用文', [
            ('语篇与格式', ['应用文语篇特点', '应用文格式线', '应用文格式规范']),
            ('任务与语言', ['应用文任务点全覆盖', '应用文语言得体']),
            ('常考类型', ['书信类应用文', '通知类应用文', '演讲稿类应用文', '报道类应用文', '征文类应用文', '倡议书类应用文']),
        ]),
        ('读后续写', [
            ('叙事推进', ['读后续写情节推进', '续写首句衔接']),
            ('描写与亮点', ['动作描写', '心理描写', '环境描写', '亮点句设计']),
            ('主题库', ['主题库：人与自我', '主题库：人与社会', '主题库：人与自然']),
        ]),
    ]
    books_out = []
    for i, (bname, chapters) in enumerate(spec, 1):
        chs = []
        for j, (cname, titles) in enumerate(chapters, 1):
            ids = [by_title[t] for t in titles if t in by_title]
            secs = [{'id': f'YY-{i}-C{j}-S{k}', 'title': t, 'count': 1 if by_title.get(t) else 0,
                     'cards': [by_title[t]] if by_title.get(t) else []} for k, t in enumerate(titles, 1)]
            chs.append({'id': f'YY-{i}-C{j}', 'title': cname, 'count': len(ids), 'sections': secs})
        books_out.append({'id': f'YY-{i}', 'title': bname,
                          'count': sum(c['count'] for c in chs), 'chapters': chs})
    return {'system': '文章类型（高考语篇）', 'status': 'mapped',
            'note': '按语篇类型组织；节点挂现有英语卡片，具体单元/真题映射待补。应用文与读后续写单列。',
            'books': books_out, 'unmapped': []}

def build_empty_taxonomy(subject):
    books = {
        '语文':['必修上册','必修下册','选择性必修上册','选择性必修中册','选择性必修下册'],
        '英语':['必修第一册','必修第二册','必修第三册','选择性必修第一册','选择性必修第二册','选择性必修第三册','选择性必修第四册'],
    }[subject]
    return {'system':'统编版' if subject=='语文' else '人教版（2019）','status':'pending','note':'现有卡片是考试技能/题型卡，旧库没有教材定位；先立教材册次骨架，逐卡归位待做。',
            'books':[{'id':f'{subject}-{i+1}','title':b,'count':0,'chapters':[]} for i,b in enumerate(books)],'unmapped':[]}

def build_knowledge(cards, board_index, subject):
    bs = [b for b in board_index['boards'] if b['subject']==subject]
    cards_by_bid = defaultdict(list)
    for c in cards: cards_by_bid[c.get('bid')].append(c['id'])
    return {'boards':[{'id':b['id'],'title':b['title'],'count':len(cards_by_bid[b['id']]),'cards':cards_by_bid[b['id']]} for b in bs]}

def main():
    cards = load_cards()
    board_index = json.loads((IDX/'board-index.json').read_text(encoding='utf-8'))
    by_subj = defaultdict(list)
    for c in cards:
        by_subj[c.get('subject')].append(c)

    index = {'schema':'subject-taxonomy/v1','generatedAt':'2026-12-09','subjects':{}}
    for code,name in SUBJECTS:
        sc = by_subj[name]
        if name=='数学':
            tb = build_math(sc)
        elif name == '语文':
            tb = build_chinese_taxonomy()
        elif name == '英语':
            tb = build_english_taxonomy(sc)
        else:
            tb = build_source_taxonomy(sc, name)
        tx = {'schema':'subject-taxonomy/v1','code':code,'subject':name,'textbook':tb,'knowledge':build_knowledge(sc, board_index, name)}
        (OUT_T/f'{code}.js').write_text('window.__TAXONOMY__=window.__TAXONOMY__||{};window.__TAXONOMY__['+json.dumps(code)+']='+json.dumps(tx,ensure_ascii=False,separators=(',',':'))+';',encoding='utf-8')
        mapped = sum(b['count'] for b in tb['books'])
        index['subjects'][code] = {'subject':name,'system':tb['system'],'status':tb['status'],'books':len(tb['books']),'mapped':mapped,'unmapped':len(tb['unmapped']),'boards':len(tx['knowledge']['boards'])}
    (OUT_T/'index.json').write_text(json.dumps(index,ensure_ascii=False,indent=1),encoding='utf-8')
    (OUT_T/'index.js').write_text('window.__TAXONOMY_INDEX__='+json.dumps(index,ensure_ascii=False,separators=(',',':'))+';',encoding='utf-8')

    # ---------- 子台归口 ----------
    def read(name): return json.loads((SUB_DATA/f'{name}.json').read_text(encoding='utf-8'))['data']
    method, exp, guwen, writing, grammar, vocab = read('method'), read('experiment'), read('guwen'), read('writing'), read('grammar'), read('vocab')
    concept_counts = {name:len(by_subj[name]) for _,name in SUBJECTS}

    def rec(type_, title, text='', meta=''):
        return {'type':type_,'title':str(title or '')[:80],'text':str(text or '')[:1200],'meta':str(meta or '')[:200]}

    def method_items(subject):
        out=[]
        for x in method.get('methods',[]):
            if x.get('s')==subject: out.append(rec('方法卡',x.get('name'),x.get('when','')+'；失败：'+x.get('fail',''),x.get('id','')))
        for x in method.get('secondary',[]):
            if x.get('s')==subject: out.append(rec('二级结论',' · '.join(x.get('cards') or []) or x.get('mod',''),x.get('text',''),x.get('mod','')))
        for x in method.get('errorTags',[]):
            if x.get('subject')==subject: out.append(rec('错因',x.get('tag'),x.get('scene',''),x.get('grade','')))
        for x in method.get('examRefs',[]):
            if x.get('s')==subject: out.append(rec('真题映射',x.get('ref'),'方法：'+'、'.join(x.get('methods') or []),f"{x.get('year','')} 第{x.get('no','')}题"))
        return out

    def exp_items(subject):
        out=[]
        for key,label in [('terms','标准用语'),('errors','误差与规范'),('safety','安全与急救')]:
            for x in exp.get(key,[]):
                if x.get('subject')==subject:
                    out.append(rec(label, x.get('text','')[:36], x.get('text','')+' '+(x.get('counter','') or ''), x.get('cat','')))
        if subject=='化学':
            for x in exp.get('chemExperiments',[]):
                out.append(rec('教材实验',x.get('name'),f"{x.get('book','')} · 第{x.get('page','')}页 · {x.get('keyVar','')}",x.get('cat','')))
        if subject=='生物':
            for x in exp.get('bioExperiments',[]):
                out.append(rec('教材实验',x.get('name'),f"{x.get('book','')} · 第{x.get('page','')}页 · {x.get('keyVar','')}",x.get('cat','')))
        return out

    def guwen_items():
        out=[]
        for key,label in [('words','字词'),('trans','翻译'),('poem','诗歌情感'),('device','表达手法'),('moxie','默写')]:
            for x in guwen.get(key,[]):
                out.append(rec(label,x.get('title'),x.get('text','') or x.get('ans',''),''))
        return out

    def writing_items():
        out=[]
        for key,label in [('logic','写作逻辑'),('skill','写作技巧'),('mat','素材'),('arg','论证'),('skel','作文骨架')]:
            for x in writing.get(key,[]):
                out.append(rec(label,x.get('title'),x.get('text',''),''))
        return out

    def grammar_items():
        out=[]
        for key,v in grammar.items():
            if isinstance(v,dict) and isinstance(v.get('items'),list):
                for x in v['items']:
                    if isinstance(x,dict):
                        title=x.get('name') or x.get('point') or x.get('title') or x.get('q') or x.get('考点') or key
                        text=x.get('note') or x.get('text') or x.get('desc') or x.get('content') or x.get('answer') or json.dumps(x,ensure_ascii=False)
                        out.append(rec('语法证据',title,text,key))
            elif isinstance(v,list):
                for x in v:
                    if isinstance(x,dict):
                        out.append(rec('语法条目',x.get('name') or x.get('dim') or key,x.get('note') or x.get('source') or json.dumps(x,ensure_ascii=False),key))
        return out

    def vocab_items():
        rows=vocab.get('L0',{}).get('rows',[])
        return [rec('词条',r[0] if len(r)>0 else '', (r[3] if len(r)>3 else '')+' · '+(r[2] if len(r)>2 else ''), (r[5] if len(r)>5 else '')+' '+(r[7] if len(r)>7 else '')) for r in rows]

    m_all, e_all, g_all, w_all, gr_all, v_all = method_items('数学'), exp_items('物理'), guwen_items(), writing_items(), grammar_items(), vocab_items()
    # 上面只是先取一次触发；真正按科目重取
    all_method = {name: method_items(name) for _,name in SUBJECTS}
    all_exp = {name: exp_items(name) for _,name in SUBJECTS}
    items_def = {
        'concept': ('概念', '知识卡定义、考法与教材位置', None),
        'method': ('方法', '方法卡、二级结论、错因与真题映射', all_method),
        'experiment': ('实验', '实验用语、误差、安全与教材实验', all_exp),
        'guwen': ('古文', '字词、翻译、诗歌情感、手法与默写', {'语文':guwen_items()}),
        'writing': ('写作', '写作逻辑、技巧、素材、论证与骨架', {'语文':writing_items()}),
        'grammar': ('语法', '语法证据、真题频次与冲突登记', {'英语':grammar_items()}),
        'vocab': ('词汇', '3500 词表与词根族', {'英语':vocab_items()}),
        'model': ('模型', '可视化模型线', {}),
    }
    assign = {
        'YW':['concept','guwen','writing'],
        'SX':['concept','method'],
        'YY':['concept','vocab','grammar'],
        'WL':['concept','method','experiment'],
        'HX':['concept','method','experiment'],
        'SW':['concept','method','experiment'],
    }
    s_index = {'schema':'subject-subtables/v1','generatedAt':'2026-12-09','subjects':{}}
    for code,name in SUBJECTS:
        items=[]
        for key in assign[code]:
            label,desc,data = items_def[key]
            if key=='concept':
                count=concept_counts[name]; recs=[]
            elif key=='model':
                count=80; recs=[]
            else:
                recs=(data or {}).get(name,[]) if isinstance(data,dict) else []
                count=len(recs)
            items.append({'id':key,'name':label,'desc':desc,'count':count,'records':recs})
        s_index['subjects'][code]={'subject':name,'items':[{k:v for k,v in x.items() if k!='records'} for x in items]}
        payload={'schema':'subject-subtables/v1','code':code,'subject':name,'items':items}
        (OUT_S/f'{code}.js').write_text('window.__SUBJECT_SUBTABLES__=window.__SUBJECT_SUBTABLES__||{};window.__SUBJECT_SUBTABLES__['+json.dumps(code)+']='+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';',encoding='utf-8')
    (OUT_S/'index.json').write_text(json.dumps(s_index,ensure_ascii=False,indent=1),encoding='utf-8')
    (OUT_S/'index.js').write_text('window.__SUBJECT_SUBTABLE_INDEX__='+json.dumps(s_index,ensure_ascii=False,separators=(',',':'))+';',encoding='utf-8')
    print('taxonomy index:', json.dumps(index,ensure_ascii=False)[:500])
    for code,name in SUBJECTS:
        print(code,name,'tax',index['subjects'][code],'sub',[(x['id'],x['count']) for x in s_index['subjects'][code]['items']])

if __name__=='__main__':
    main()
