# -*- coding: utf-8 -*-
import io,sys,json
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/数据自检-实时.js'
t=open(p,encoding='utf-8').read()
D=json.loads(t[t.find('=')+1:].strip().rstrip(';'))
print(json.dumps(D['checks'][0],ensure_ascii=False)[:500])
for c in D['checks']:
    s=json.dumps(c,ensure_ascii=False)
    print(len(s), s[:260])
    print()
