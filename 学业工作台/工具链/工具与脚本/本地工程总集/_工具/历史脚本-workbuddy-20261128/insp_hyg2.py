# -*- coding: utf-8 -*-
import io,sys,json,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/数据自检-实时.js'
t=open(p,encoding='utf-8').read()
js=t[t.find('=')+1:].strip().rstrip(';')
D=json.loads(js)
print(json.dumps(D['summary'],ensure_ascii=False)[:800])
print('checks n',len(D['checks']))
for c in D['checks']:
    if c.get('n'):
        print(json.dumps(c,ensure_ascii=False)[:400])
