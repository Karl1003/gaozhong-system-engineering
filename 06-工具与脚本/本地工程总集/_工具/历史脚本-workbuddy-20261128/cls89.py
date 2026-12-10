# -*- coding: utf-8 -*-
import io,sys,json,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
D=json.load(open('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json',encoding='utf-8'))
H=json.loads(open('E:/高中系统工程/产出物/台/学业工作台/数据自检-实时.js',encoding='utf-8').read().split('=',1)[1].strip().rstrip(';'))
pf=[x for x in H['checks'] if x['id']=='pair-fail'][0]['samples']
cards=D['cards']
CUE=re.compile(r'[是为指叫称定]|定义|称为|叫做|叫作|简称|又称|也称|即')
SPEC=re.compile(r'【[^】]*】')
res={'A_rev':[],'B_inv':[],'C_nocue':[],'D_noname':[]}
for s in pf:
    k=s['k']; c=cards.get(k,{}); nm=c.get('c') or s['c']
    ex=SPEC.sub('',c.get('ex') or '')
    if nm not in ex:
        res['D_noname'].append((k,nm,ex[:60])); continue
    ok=False; inv=False
    for m in re.finditer(re.escape(nm),ex):
        after=ex[m.end():m.end()+30]
        before=ex[max(0,m.start()-14):m.start()]
        if CUE.search(after): ok=True
        if re.search(r'(是|为|称|叫|指|即)$',before.strip()) or CUE.search(before[-6:]): inv=True
    if ok: res['A_rev'].append((k,nm))
    elif inv: res['B_inv'].append((k,nm,ex[:80]))
    else: res['C_nocue'].append((k,nm,ex[:80]))
for kk in ['A_rev','B_inv','C_nocue','D_noname']:
    print(kk,len(res[kk]))
print('--- C_nocue')
for x in res['C_nocue']: print(x[0],'|',x[1],'|',x[2])
print('--- B_inv')
for x in res['B_inv']: print(x[0],'|',x[1],'|',x[2][:70])
