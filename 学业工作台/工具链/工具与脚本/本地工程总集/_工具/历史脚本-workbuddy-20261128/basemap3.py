# -*- coding: utf-8 -*-
import json,io,sys,re,os,collections
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8',errors='replace')
TA='E:/高中系统工程/产出物/台/学业工作台/'
TMP='E:/高中系统工程/.workbuddy/tmp/'
D=json.loads(open(TA+'学业工作台-数据-v3.8.11.json',encoding='utf-8').read())
C=D['cards']
ROOT='E:/Desktop/高中教材PDF/拆分'
SUBJ={'数学':'数学B版'}
books=[]; chapters=collections.defaultdict(list); pdfs=[]
for sub in sorted(os.listdir(ROOT)):
    sp=os.path.join(ROOT,sub)
    if not os.path.isdir(sp): continue
    for b in sorted(os.listdir(sp)):
        bp=os.path.join(sp,b)
        if not os.path.isdir(bp): continue
        books.append((sub,b))
        for dp,dn,fn in os.walk(bp):
            rel=os.path.relpath(dp,ROOT).replace('\\','/')
            if re.search(r'第\s*[一二三四五六七八九十\d]{1,3}\s*章',os.path.basename(dp)):
                chapters[(sub,b)].append(rel)
            for f in fn:
                if f.lower().endswith('.pdf'): pdfs.append(rel+'/'+f)
S=collections.defaultdict(list)
for line in open(TMP+'sentbank_dec.jsonl',encoding='utf-8'):
    o=json.loads(line); S[o['rel']].append(o['s'])
CN={'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10}
def num(s):
    if not s: return None
    s=s.strip()
    if s.isdigit(): return int(s)
    if s in CN: return CN[s]
    if len(s)==2 and s[0]=='十': return 10+CN.get(s[1],0)
    return None
def lvl_num(txt):
    m=re.search(r'选择性必修\s*([一二三四1-4])',txt) or re.search(r'选必\s*([一二三四1-4])',txt)
    if m: return ('选',num(m.group(1)))
    m=re.search(r'必修\s*第?([一二三四1-4])\s*册?',txt)
    if m: return ('必',num(m.group(1)))
    return (None,None)
BOOKLV={(s,b):lvl_num(b) for s,b in books}
def find_book(subj,txt):
    ds=SUBJ.get(subj,subj)
    lv,n=lvl_num(txt)
    if not lv or not n: return None
    cands=[b for (s,b) in books if s==ds and BOOKLV[(s,b)][0]==lv and BOOKLV[(s,b)][1]==n]
    if not cands: return None
    if len(cands)>1:
        prefer=[c for c in cands if ('选择性必修' in txt)==('选择性必修' in c)]
        if prefer: cands=prefer
    return cands[0]
def find_chapter(subj,bk,txt):
    ds=SUBJ.get(subj,subj)
    m=re.search(r'第\s*([一二三四五六七八九十\d]{1,3})\s*章',txt)
    if not m: return None
    n=num(m.group(1))
    if not n: return None
    cand=[c for c in chapters.get((ds,bk),[]) if re.search(r'第\s*[一二三四五六七八九十\d]{1,3}\s*章',os.path.basename(c))]
    def cnum(c):
        mm=re.search(r'第\s*([一二三四五六七八九十\d]{1,3})\s*章',os.path.basename(c))
        return num(mm.group(1)) if mm else None
    hit=[c for c in cand if cnum(c)==n]
    if not hit: return None
    if len(hit)>1:
        title=re.sub(r'^.*?第\s*[一二三四五六七八九十\d]{1,3}\s*章','',txt)
        key=re.sub(r'[_\s（）()]','',title)[:5]
        if key:
            h2=[c for c in hit if key in re.sub(r'[_\s（）()]','',os.path.basename(c))]
            if h2: return h2[0]
    return hit[0]
CHPART=re.compile(r'(本章小结|章首页|章导语|整理与提升|复习题|章末|小结与复习|回顾与思考|本章回顾)')
stat=collections.Counter(); out={}; lvlo={}; samples=[]
for k,c in C.items():
    base=c.get('base') or ''
    if not base: stat['no_base']+=1; continue
    subj=c['s']
    txt=re.sub(r'[／]','/',base).replace('（','(').replace('）',')')
    txt=re.sub(r'\(P\d+[^)]*\)','',txt)
    seg=[x.strip() for x in re.split(r'[\\/]',txt) if x.strip()]
    leaf=re.sub(r'\.pdf$','',seg[-1]) if seg else ''
    if leaf and not CHPART.search(leaf):
        cand=[p for p in pdfs if os.path.basename(p)[:-4]==leaf]
        if len(cand)==1: stat['sec_exact']+=1; out[k]=cand[0]; lvlo[k]='sec'; continue
        if len(cand)>1:
            bk=find_book(subj,txt)
            c2=[p for p in cand if bk and ('/'+bk+'/') in p]
            if len(c2)==1: stat['sec_exact_bk']+=1; out[k]=c2[0]; lvlo[k]='sec'; continue
            stat['sec_amb']+=1
            out[k]=cand[0]; lvlo[k]='sec_amb'; continue
    bk=find_book(subj,txt)
    if not bk: stat['no_book']+=1; samples.append((k,c['c'],base)); continue
    ch=find_chapter(subj,bk,txt)
    if not ch: stat['book_only']+=1; out[k]=SUBJ.get(subj,subj)+'/'+bk; lvlo[k]='book'; continue
    nm=c['c']; best=None; bestn=0
    for rel,ss in S.items():
        if not rel.startswith(ch+'/'): continue
        n=sum(1 for s in ss if nm and nm in s)
        if n>bestn: bestn=n; best=rel
    if best and bestn>0: stat['chapter_to_sec']+=1; out[k]=best; lvlo[k]='ch2sec'
    else: stat['chapter']+=1; out[k]=ch; lvlo[k]='ch'
print(dict(stat))
print('--- no_book samples ---')
for s in samples[:12]: print(s)
json.dump(out,open(TMP+'basemap3.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
json.dump(lvlo,open(TMP+'basemap3_lvl.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
print('saved',len(out))
