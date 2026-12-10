# -*- coding: utf-8 -*-
"""gentrace2.py —— 溯源审计 v13（8-gram 模糊判据，可复跑）
为什么不用整段逐字：数学 PDF 的正文里混着「烅烄烆」「Γ」「ᅊA̻」这类字形误映射，
它们夹在句子中间，会让本来完全正确的 ex 永远对不上（狄利克雷函数、取整函数都是这样）。
判据：把 ex 切成句（。；！？．），每句 core 后取 8-gram 集合，
  frac = 该句 8-gram 在「本节语料 8-gram 集合」里的占比；
  frac>=0.92 记 exact，>=0.6 记 fuzzy，>=0.3 记 partial，否则 miss。
卡级：句级全 exact → exact；加权字符覆盖 >=0.9 → exact；>=0.6 → fuzzy；>=0.3 → partial；否则 none。
另判 defHit：含卡名的那句是否命中（这是卡的命门）。
"""
import json,io,sys,re,collections,unicodedata
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8',errors='replace')
TA='E:/高中系统工程/产出物/台/学业工作台/'
TMP='E:/高中系统工程/.workbuddy/tmp/'
D=json.loads(open(TA+'学业工作台-数据-v3.8.11.json',encoding='utf-8').read())
C=D['cards']
PT=json.load(open(TMP+'page_text_dec2.json',encoding='utf-8'))
PAGES=collections.defaultdict(list)
for k,v in PT.items():
    rel,pg=k.rsplit('|',1); PAGES[rel].append(v)
KEEP=re.compile(r'[^\u4e00-\u9fff0-9A-Za-z]')
# 公式排版噪声：大括号抽成「烅烄烆」、根号抽成「槡」、均值上划线抽成「珚珔」。
# 它们不是内容，是字形误映射；两侧同时剥离，判据才对称。
NOISE=str.maketrans('','','烅烄烆槡珚珔獉')
def core(s):
    s=re.sub(r'【[^】]{0,80}】','',s); s=re.sub(r'<!--.*?-->','',s)
    return KEEP.sub('',unicodedata.normalize('NFKC',s).translate(NOISE))
def grams(s,n=8):
    return {s[i:i+n] for i in range(0,max(0,len(s)-n+1))}
def secname(rel):
    s=rel.split('/')[-1]
    s=re.sub(r'\.pdf$','',s); s=s.replace('.old','')
    s=re.sub(r'^[0-9]+[_ ]*[0-9]*[_ ]*','',s)
    s=re.sub(r'^第([0-9]+)章[_ ]*','',s); s=re.sub(r'^第([0-9]+)节[_ ]*','',s)
    s=re.sub(r'^([0-9]+)\.([0-9]+)[_ ]*','',s)
    s=re.sub(r'^(第)?([一二三四五六七八九十])(章|节)','',s)
    return re.sub(r'[_\s]','',s)
def book(rel):
    p=rel.split('/'); b=p[1] if len(p)>1 else ''
    b=b.replace('_按节拆分_new','').replace('_按节拆分','')
    b=re.sub(r'生物选必','生物选择性必修',b)
    return p[0]+'/'+re.sub(r'[_\s]','',b)
CORE={rel:core(''.join(v)) for rel,v in PAGES.items()}
KEY=collections.defaultdict(list)
for rel in CORE: KEY[(book(rel),secname(rel))].append(rel)
GS={}
def gset(rels):
    kk=tuple(sorted(rels))
    if kk not in GS: GS[kk]=grams(''.join(CORE[r] for r in rels))
    return GS[kk]
def scope(bp,lvl):
    if lvl in ('sec','sec_amb'): return KEY.get((book(bp),secname(bp)),[])
    if lvl=='book': return [r for r in CORE if book(r)==book(bp)]
    ch='/'.join(bp.split('/')[:-1]); return [r for r in CORE if r.startswith(ch+'/')]
SENT=re.compile(r'[^。；！？．]+[。；！？．]?')
def frac(s,g):
    gs=grams(s)
    if not gs: return 1.0
    return sum(1 for x in gs if x in g)/len(gs)
rows=[]; stat=collections.Counter(); bylvl=collections.Counter()
for k,c in C.items():
    ex=c.get('ex') or ''
    if c.get('tcard') or ex.startswith('节标题') or not ex: continue
    bp=c.get('bpath'); lvl=c.get('blvl') or 'sec'
    if not bp: stat['nobase']+=1; continue
    sc=scope(bp,lvl)
    if not sc: stat['noscope']+=1; continue
    g=gset(sc)
    sents=[core(x) for x in SENT.findall(ex)]
    sents=[x for x in sents if len(x)>=10]
    if not sents: stat['tiny']+=1; continue
    fr=[frac(x,g) for x in sents]
    tot=sum(len(x) for x in sents)
    cov=sum(len(x)*f for x,f in zip(sents,fr))/max(1,tot)
    nm=core(c['c'])
    dhit=None
    for x,f in zip(sents,fr):
        if nm and nm in x:
            dhit = (f>=0.6) if dhit is None else (dhit or f>=0.6)
    st='exact' if cov>=0.9 else ('fuzzy' if cov>=0.6 else ('partial' if cov>=0.3 else 'none'))
    stat[st]+=1; bylvl[(lvl,st)]+=1
    rows.append({'id':k,'n':c['c'],'s':c['s'],'lvl':lvl,'st':st,'cov':round(cov,3),
                 'minf':round(min(fr),3),'defHit':dhit,'base':c.get('base'),'bpath':bp,
                 'ex':ex[:120]})
print(dict(stat)); print('checked',len(rows))
for lvl in ('sec','sec_amb','ch2sec','ch','book'):
    row={t:bylvl[(lvl,t)] for t in ('exact','fuzzy','partial','none') if bylvl[(lvl,t)]}
    if row: print(f'  {lvl:8s}',row)
print('defHit',dict(collections.Counter(r['defHit'] for r in rows)))
bad=[r for r in rows if r['st'] in ('partial','none') or r['defHit'] is False]
print('需处置',len(bad))
json.dump(rows,open(TMP+'trace_rows3.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
for r in bad:
    if r['st'] in ('none','partial'):
        print(f"  {r['st']:7s} {r['id']} {r['n']} {r['s']} cov={r['cov']} defHit={r['defHit']}")
