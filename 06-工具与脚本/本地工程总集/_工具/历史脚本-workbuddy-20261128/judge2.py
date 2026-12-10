# -*- coding: utf-8 -*-
import io,sys,json,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
D=json.load(open('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json',encoding='utf-8'))
H=json.loads(open('E:/高中系统工程/产出物/台/学业工作台/数据自检-实时.js',encoding='utf-8').read().split('=',1)[1].strip().rstrip(';'))
pf=[x['k'] for x in [c for c in H['checks'] if c['id']=='pair-fail'][0]['samples']]
cards=D['cards']
SPEC=re.compile(r'【[^】]*】')
POST=re.compile(r'^[\s　，,．.、（）()“”"\'‘’]{0,8}(称为|叫做|叫作|简称|又称|也称|统称|定义为|是指|指的是|即是)')
PRE =re.compile(r'(称为|叫做|叫作|简称|又称|也称|统称|定义为|是指|指的是)[\s　，,．.、（）()“”"\'‘’]{0,6}$')
hit_post=[];hit_pre=[];miss=[]
for k in pf:
    c=cards[k]; nm=c.get('c')
    ex=SPEC.sub('',c.get('ex') or '')
    ok=False
    for m in re.finditer(re.escape(nm),ex):
        if POST.match(ex[m.end():m.end()+20]): hit_post.append((k,nm)); ok=True; break
        if PRE.search(ex[max(0,m.start()-16):m.start()]): hit_pre.append((k,nm)); ok=True; break
    if not ok: miss.append(k)
print('POST',len(hit_post),'PRE',len(hit_pre),'MISS',len(miss))
print('--- POST sample')
for x in hit_post[:20]: print(' ',x[0],x[1])
print('--- PRE sample')
for x in hit_pre[:20]: print(' ',x[0],x[1])
print('--- MISS')
for k in miss: print(' ',k,cards[k]['c'])
