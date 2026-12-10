# -*- coding: utf-8 -*-
import io,sys,json,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
t=open('E:/高中系统工程/产出物/台/学业工作台/正文质检-实时.js',encoding='utf-8').read()
D=json.loads(t.split('=',1)[1].strip().rstrip(';'))
items=D['items']
def norm(x): return re.sub(r'[\u2460-\u2473\u24EA-\u24FF]','',x or '').replace(' ','').replace('\u3000','')
CUES=re.compile(r'(是|为|指|称|叫|即|定义|构成|形成|包括|表示|描述)')
POST=re.compile(r'^[\s\u3000“”"\'‘’（(]{0,4}(是|为|指|即|称为|叫做|叫作|简称|又称|也称|统称|是指|指的是|定义为)')
PRE=re.compile(r'(称为|叫做|叫作|简称|又称|也称|统称|定义为|是指|指的是)[\s\u3000“”"\'‘’]{0,4}$')
def newrule(body,name):
    b=norm(body); nm=norm(name)
    if not b or not nm: return False
    for seg in re.split(r'[。；！？．]',b):
        i=seg.find(nm)
        if i<0: continue
        rest=seg[i+len(nm):]
        if POST.match(rest): return True
        if len(rest)<=14 and CUES.search(seg): return True
    idx=-1
    while True:
        idx=b.find(nm,idx+1)
        if idx<0: break
        if PRE.search(b[max(0,idx-12):idx]): return True
    return False
add=[]
for x in items:
    if x['pair']: continue
    if newrule(x['body'],x['c']): add.append(x)
print('baseline',sum(1 for x in items if x['pair']),'adds',len(add))
for x in add:
    print(x['k'],'|',x['c'],'|',x['t'],'|',x['body'][:95])
