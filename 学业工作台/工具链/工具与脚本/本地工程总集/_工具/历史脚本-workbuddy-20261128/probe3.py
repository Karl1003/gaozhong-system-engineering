# -*- coding: utf-8 -*-
import io,sys,json,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
D=json.load(open('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json',encoding='utf-8'))
H=json.loads(open('E:/高中系统工程/产出物/台/学业工作台/数据自检-实时.js',encoding='utf-8').read().split('=',1)[1].strip().rstrip(';'))
pf=[x['k'] for x in [c for c in H['checks'] if c['id']=='pair-fail'][0]['samples']]
cards=D['cards']
SPEC=re.compile(r'【[^】]*】')
SENT=re.compile(r'[。；！？．]')
POST=re.compile(r'^[\s　“”"\'‘’（(]{0,4}(是|为|指|即|称为|叫做|叫作|简称|又称|也称|统称|是指|指的是|定义为)')
PRE =re.compile(r'(称为|叫做|叫作|简称|又称|也称|统称|定义为|是指|指的是)[\s　“”"\'‘’]{0,4}$')
res={}
for k in pf:
    c=cards[k]; nm=c.get('c'); ex=SPEC.sub('',c.get('ex') or '')
    why=[]
    for m in re.finditer(re.escape(nm),ex):
        if POST.match(ex[m.end():m.end()+8]): why.append('POST')
        if PRE.search(ex[max(0,m.start()-10):m.start()]): why.append('PRE')
    # sentence rule: nm 与句末之间 <=14 字且句中含 cue
    if not why:
        for seg in SENT.split(ex):
            i=seg.find(nm)
            if i>=0 and len(seg)-i-len(nm)<=14 and re.search(r'(是|为|指|称|叫|即|定义)',seg):
                why.append('SENT'); break
    res[k]=set(why)
miss=[k for k in pf if not res[k]]
print('PASS',len(pf)-len(miss),'MISS',len(miss))
print('POST-only',sum(1 for k in pf if res[k]=={'POST'}))
print('PRE-only',sum(1 for k in pf if res[k]=={'PRE'}))
print('SENT-only',sum(1 for k in pf if res[k]=={'SENT'}))
print('--- PRE only cards')
for k in pf:
    if res[k]=={'PRE'}: print(' ',k,cards[k]['c'])
print('--- SENT only cards')
for k in pf:
    if res[k]=={'SENT'}: print(' ',k,cards[k]['c'])
print('--- MISS')
for k in miss: print(' ',k,cards[k]['c'],'|',SPEC.sub('',cards[k].get('ex') or '')[:70])
