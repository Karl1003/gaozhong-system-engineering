# -*- coding: utf-8 -*-
"""试卷与习题分类处理引擎 v1.2 — 派生数据，不改正式题库
增量(v1.2)：答题卡说明行识别／听力题号正则放宽／同场次含主办方。
            增量(v1.1)：①板块词表扩高频同义（文学类文本/二项式/工业流程/参考系/核反应/光学等），
            英语听力按对话题干 What/Where/Who/Why/How 判为听力（依据题型而非臆造知识）；
            ②同场次按「考试版/答案卷/解析版」跨行合并，不再按文件名尾缀；
            ③质检增加空试卷检测与待判定率。规则依据见 00-处理规则书.md。"""
import os, json, re, hashlib, collections, concurrent.futures, datetime, csv
BASE = r'E:\高中系统工程\工作空间\习题负责人\题库\真题卷库\题目库\json'
OUT = r'E:\高中系统工程\工作空间\习题负责人\题库\真题卷库\分类处理-2026-11-26'
os.makedirs(OUT, exist_ok=True)

QTYPE_MAP = {
 '单选题':'选择题-单选','多选题':'选择题-多选','选择题':'选择题-未细分',
 '填空题':'填空题','解答题':'解答题','解答/计算题':'解答题','计算题':'解答题',
 '非选择题/其他':'解答题','简答题':'简答题','实验题':'实验题',
 '作文':'作文','作文/读后续写':'作文',
}
QTYPE_GROUP = {
 '选择题-单选':'选择题','选择题-多选':'选择题','选择题-未细分':'选择题',
 '填空题':'填空题','解答题':'解答题','简答题':'简答题','实验题':'实验题',
 '作文':'作文','待判定':'待判定',
}
# 板块判定词表：按学科、按优先级顺序匹配；首中即止，记录命中证据
BOARD_RULES = {
 '语文':[
   ('写作',['作文','写作','续写']),
   ('现代文阅读',['文学类文本','现代文阅读','信息类文本','论述类','实用类']),
   ('文言文阅读',['文言文','文言']),
   ('古代诗歌鉴赏',['诗歌鉴赏','古诗','古代诗歌']),
   ('名篇名句默写',['默写','名篇名句']),
   ('语言文字运用',['语言文字','病句','成语','衔接','修辞','语段']),
   ('整本书阅读',['整本书','名著']),
 ],
 '数学':[
   ('复数',['复数']),('集合与逻辑',['集合','量词','命题','充分','必要']),
   ('函数与导数',['函数','导数','指数','对数','单调','奇偶']),
   ('三角函数与解三角形',['三角函数','解三角形','三角恒等变换','正弦','余弦','扇形']),
   ('数列',['数列','等差','等比']),('平面向量',['向量']),
   ('立体几何',['立体几何','空间几何','球与多面体','二面角','棱柱','棱锥','空间点线面']),
   ('解析几何',['解析几何','圆锥曲线','椭圆','双曲线','抛物线','直线与圆','直线系']),
   ('概率统计',['概率','统计','随机','频率','分布列','排列组合','二项式']),
   ('不等式',['不等式','基本不等式']),
 ],
 '英语':[
   ('听力',['听力']),('阅读理解',['阅读理解','阅读']),('完形填空',['完形']),
   ('七选五',['七选五']),('语法填空',['语法填空']),('短文改错',['改错']),
   ('写作',['作文','写作','续写']),
 ],
 '物理':[
   ('实验',['实验','探究','测定','纸带']),('电场',['电场','电势','电容']),
   ('磁场',['磁场','磁感应','洛伦兹']),('电磁感应',['电磁感应','感应电流','法拉第']),
   ('动量',['动量','冲量']),('功和能',['功','能','动能','势能','机械能']),
   ('力学与牛顿定律',['牛顿','受力','摩擦','弹力','重力','平衡','参考系']),
   ('运动学',['运动','速度','加速度','位移','匀变速']),
   ('热光近代',['热学','光学','近代物理','光电','原子','波粒','核反应','折射','全反射']),
 ],
 '化学':[
   ('化学实验',['实验','装置','操作','检验','滴定']),('有机化学',['有机','烃','醇','醛','酯','苯']),
   ('物质结构',['原子结构','元素周期','分子结构','晶体']),
   ('化学计算',['计算','物质的量','摩尔','守恒']),
   ('氧化还原',['氧化还原','氧化剂','还原剂','电子转移']),
   ('离子反应',['离子反应','离子方程','离子共存','离子检验']),
   ('元素化合物',['钠','氯','铁','铝','硫','氮','元素化合物']),
   ('物质分类与变化',['分类','分散系','胶体','电解质','化学变化','性质与用途','化学与生活']),
   ('化学反应原理',['工业流程','化学平衡','离子平衡','催化剂','反应机理']),
 ],
 '生物学':[
   ('生物实验',['实验','探究','观察','检测']),('生态系统',['生态','种群','群落','环境']),
   ('稳态与调节',['稳态','调节','激素','神经','免疫','生长素']),
   ('遗传与进化',['遗传','基因','DNA','染色体','进化','减数分裂','甲基化']),
   ('细胞代谢',['代谢','酶','ATP','光合','呼吸']),
   ('细胞增殖',['有丝分裂','分裂','细胞周期']),
   ('细胞分子与结构',['细胞','蛋白质','糖类','脂质','膜','细胞器']),
 ],
}

def classify_paper(fn, meta):
    """类别判定按'试卷用途>来源层级'优先级，避免'高三模拟'误判高考真题。"""
    t = fn + ' ' + str(meta.get('paper',''))
    if '答案' in t and '解析' not in t and '听力原文' not in t: v='答案卷'
    elif '解析' in t or '听力原文' in t: v='解析卷'
    elif '高考' in t and ('模拟' not in t and '考前' not in t and '一模' not in t): v='高考真题'
    elif any(k in t for k in ['联考','协作体','联盟','调研','一模','二模','调考','模拟']): v='联考'
    elif '期中' in t: v='期中'
    elif '月考' in t: v='月考'
    else: v='其他'
    if '解析' in t and '答案' in t and '听力原文' not in t: v='解析卷'
    region = '湖北' if any(k in t for k in ['湖北','武汉','东湖','鄂东南','华师一附','襄阳','宜昌','楚天','圆创','金太阳','八校']) else ('外地' if any(k in t for k in ['浙江','江苏','广东','山东','河南','福建','湖南','安徽','重庆','广西','贵州','四川','北京','上海','天津']) else '待判定')
    tier = meta.get('tier','') or 'Tier1-过程'
    status = '正式' if str(tier).startswith('Tier2') else '过程'
    return v, region, status

def norm_qtype(qt):
    return QTYPE_MAP.get(qt, '待判定')

def norm_knowledge(k):
    if not k: return '待判定','待判定'
    s = str(k).strip()
    s = re.sub(r'（(?:多选题|单选题|第[一二三四]节|[^）]{0,30}·[^）]{0,40})）?$', '', s)
    s = re.sub(r'\((?:多选题|第[一二三四]节)[^)]*\)$', '', s)
    primary = re.split(r'[/、；;]', s)[0].strip() or '待判定'
    return s or '待判定', primary

def board_map(subject, text, knowledge):
    """先知识后题干；英语听力题干无'听力'字样时按对话问句判定（依据题型结构，不臆造知识点）。"""
    if re.search(r'(选择题的作答|非选择题作答|非选择题的作答|2B铅笔|黑色签字笔|答题区域|考试结束后|请将本试卷)', str(text)):
        return '非题目内容','答题卡说明行（非试题，已在质检单列）'
    if subject=='英语' and re.match(r'\s*(?:\d+[\.、])?\s*(?:What|Where|Who|Why|How|When)\b', str(text), re.I):
        return '听力','题干对话问句(What/Where/Who/Why/How)'
    for board, kws in BOARD_RULES.get(subject, []):
        for kw in kws:
            if kw in knowledge or kw in text:
                return board, kw
    return '待判定', ''

def stable_id(sf, qid, stem):
    return hashlib.sha1(f'{sf}|{qid}|{stem[:40]}'.encode('utf-8')).hexdigest()[:12]

def process_file(fn):
    path = os.path.join(BASE, fn)
    try:
        d = json.load(open(path, encoding='utf-8'))
    except Exception as e:
        return {'file':fn,'error':f'JSON解析失败:{e}','questions':[],'meta':{},'paper':{}}
    islist = isinstance(d, list)
    meta = {} if islist else (d.get('meta') or {})
    qs = d if islist else (d.get('questions') or [])
    cat, region, status = classify_paper(fn, meta)
    subject = meta.get('subject') or (qs[0].get('subject') if qs else '待判定')
    tier = meta.get('tier') or 'Tier1-过程'
    # 同场次 key：去掉 .json / __尾缀 / 版本词，保留考试名+学科
    m = re.match(r'(.+?)__(.+)\.json$', fn)
    core = m.group(2) if m else fn[:-5]
    core = re.sub(r'(考试版|解析版|答案版|听力听力原文答案解析|听力原文答案解析|听力原文|答案解析|答案|解析)', '', core)
    core = re.sub(r'[_\s]+','',core).strip('- ')
    year_m = re.search(r'20\d{2}', core)
    sem_m = re.search(r'高一|高二|高三', core)
    subj_m = re.search(r'语文|数学|英语|物理|化学|生物|生物学', core)
    org_m = re.search(r'金太阳|楚天协作体|圆创联盟|八校|六校|东湖高新区|武汉调考|华师一附中|5G联合体|鄂东南联盟|武汉外校', core)
    key = '-'.join(x for x in [year_m.group(0) if year_m else '', sem_m.group(0) if sem_m else '', org_m.group(0) if org_m else '', subj_m.group(0) if subj_m else ''] if x)
    if not key: key = core[:30]
    role = '解析卷' if any(k in fn for k in ['解析','听力原文']) else ('答案卷' if '答案' in fn else '考试版')
    paper = {
      'source_file':fn,'paper':meta.get('paper',fn),'subject':subject,
      'grade':meta.get('grade','待判定'),'year':meta.get('year','待判定'),
      'tier':tier,'status':status,'category':cat,'region':region,
      'session_key':key,'version_role':role,
      'qcount':len(qs),'total_score':meta.get('total_score'),'total_pages':meta.get('total_pages'),
      'source_path':meta.get('source_path',''),'entry_count':meta.get('entry_count'),
      'note':('空试卷：题目数组为空，已标记不参与习题归并' if not qs else ''),
    }
    out=[]
    for q in qs:
        if not isinstance(q,dict): continue
        qid=str(q.get('qid',''))
        stem=q.get('stem') or q.get('text') or ''
        qt=q.get('qtype','')
        qstd=norm_qtype(qt)
        kstd,kprimary=norm_knowledge(q.get('knowledge',''))
        board,ev=board_map(subject, str(stem), kstd)
        out.append({
          'uid':stable_id(fn,qid,str(stem)),
          'source_file':fn,'paper':meta.get('paper',''),'subject':subject,'grade':meta.get('grade','待判定'),
          'year':meta.get('year','待判定'),'qid':qid,'qtype_raw':qt,'qtype_std':qstd,'qtype_group':QTYPE_GROUP.get(qstd,'待判定'),
          'knowledge_raw':q.get('knowledge',''),'knowledge_std':kstd,'knowledge_primary':kprimary,
          'board':board,'board_evidence':ev,'score':q.get('score'),'stem':stem,
          'answer':q.get('answer',''),'solution':q.get('solution',''),
          'page':q.get('page'),'source_path':q.get('source_path',meta.get('source_path','')),
          'tier':q.get('tier',tier),'version_role':role,
          'flags':([ '无知识点' if not q.get('knowledge') else '', '无答案' if not q.get('answer') else '', '无解析' if not q.get('solution') else '', '无分值' if not q.get('score') else '' ]),
        })
    out.sort(key=lambda x:(x['qid'].zfill(4)))
    return {'file':fn,'paper':paper,'questions':out}

def main():
    files=sorted([f for f in os.listdir(BASE) if f.endswith('.json')])
    with concurrent.futures.ProcessPoolExecutor(max_workers=4) as ex:
        results=list(ex.map(process_file,files))
    papers=[r['paper'] for r in results if r['paper']]
    questions=[q for r in results for q in r['questions']]
    questions.sort(key=lambda x:(x['source_file'],x['qid'].zfill(4)))
    json.dump(papers,open(os.path.join(OUT,'01-试卷分类台账.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=2)
    json.dump(questions,open(os.path.join(OUT,'02-标准化题目.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=2)
    def refs(q): return {k:q[k] for k in ['uid','source_file','paper','subject','grade','qid','qtype_std','knowledge_primary','board','page','version_role']}
    for name,key in [('03-按知识点归类.json','knowledge_primary'),('04-按题型归类.json','qtype_std'),('05-按板块归类.json','board')]:
        g=collections.defaultdict(list)
        for q in questions: g[q[key] or '待判定'].append(refs(q))
        json.dump(dict(sorted(g.items())),open(os.path.join(OUT,name),'w',encoding='utf-8'),ensure_ascii=False,indent=2)
    # 同场次版本组：按 session_key + 学科，role 合并；空卷单列
    sg=collections.defaultdict(dict)
    for p in papers:
        k=p['session_key']+'|'+p['subject']
        sg[k].setdefault(p['version_role'],[]).append(p)
    groups=[]
    for k,roles in sorted(sg.items()):
        members=[]
        for role,ps in sorted(roles.items()):
            for p in ps:
                members.append({'file':p['source_file'],'role':role,'qcount':p['qcount'],'category':p['category'],'tier':p['tier'],'note':p['note']})
        groups.append({'session_key':k,'members':members,'has_multi_role':len(roles)>1,'is_empty':all(m['qcount']==0 for m in members)})
    json.dump(groups,open(os.path.join(OUT,'01b-同场次版本组.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=2)
    order={'高考真题':0,'联考':1,'期中':2,'月考':3,'其他':4,'答案卷':5,'解析卷':6}
    ps2=sorted(papers,key=lambda p:(order.get(p['category'],9), 0 if p['region']=='湖北' else 1, -int(p['year']) if str(p['year']).isdigit() else 0, p['subject']))
    json.dump(ps2,open(os.path.join(OUT,'01c-试卷排序清单.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=2)
    report={'generated_at':datetime.datetime.now().isoformat(timespec='seconds'),'source_dir':BASE,'papers':len(papers),'questions':len(questions),'engine_version':'v1.2','checks':{}}
    c=report['checks']
    c['tier2_papers']=sum(1 for p in papers if str(p['tier']).startswith('Tier2'))
    c['tier1_papers']=sum(1 for p in papers if not str(p['tier']).startswith('Tier2'))
    c['tier2_questions']=sum(1 for q in questions if str(q['tier']).startswith('Tier2'))
    c['tier1_questions']=sum(1 for q in questions if not str(q['tier']).startswith('Tier2'))
    c['no_knowledge']=sum(1 for q in questions if q['knowledge_primary']=='待判定')
    c['no_answer']=sum(1 for q in questions if not q['answer'])
    c['no_solution']=sum(1 for q in questions if not q['solution'])
    c['no_board']=sum(1 for q in questions if q['board']=='待判定')
    c['unknown_qtype']=sum(1 for q in questions if q['qtype_std']=='待判定')
    dup=collections.Counter(q['uid'] for q in questions)
    c['uid_duplicates']=sum(1 for v in dup.values() if v>1)
    byfile=collections.defaultdict(list)
    for q in questions: byfile[q['source_file']].append(q['qid'])
    gaps={}
    for f,ids in byfile.items():
        nums=sorted(int(x) for x in ids if str(x).isdigit())
        if nums:
            missing=[n for n in range(1,max(nums)+1) if n not in nums]
            if missing: gaps[f]=missing
    c['qid_gap_files']=len(gaps)
    c['empty_papers']=sum(1 for p in papers if p['qcount']==0)
    c['non_question_rows']=sum(1 for q in questions if q['board']=='非题目内容')
    c['hard_gate_pass']=(c['unknown_qtype']==0 and c['uid_duplicates']==0 and c['qid_gap_files']==0)
    c['session_groups_multi_role']=sum(1 for g in groups if g['has_multi_role'])
    report['qid_gaps']=gaps
    report['category']=dict(collections.Counter(p['category'] for p in papers))
    report['region']=dict(collections.Counter(p['region'] for p in papers))
    report['qtype_group']=dict(collections.Counter(q['qtype_group'] for q in questions))
    report['board']=dict(collections.Counter(q['board'] for q in questions))
    report['board_pending_by_subject']=dict(collections.Counter(q['subject'] for q in questions if q['board']=='待判定'))
    json.dump(report,open(os.path.join(OUT,'06-质检报告.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=2)
    with open(os.path.join(OUT,'02-标准化题目.csv'),'w',newline='',encoding='utf-8-sig') as f:
        w=csv.DictWriter(f,fieldnames=list(questions[0].keys()))
        w.writeheader()
        for q in questions:
            row=dict(q); row['flags']=';'.join([x for x in q['flags'] if x]); row['stem']=str(q['stem'])[:300]
            w.writerow(row)
    print(json.dumps(c,ensure_ascii=False))
    print('papers',len(papers),'questions',len(questions),'groups',len(groups))
    print('category',report['category'])
    print('board_pending_by_subject',report['board_pending_by_subject'])

if __name__=='__main__':main()
