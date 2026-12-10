# -*- coding: utf-8 -*-
import io,sys,json,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/数据自检-实时.js'
t=open(p,encoding='utf-8').read()
i=t.find('=')
js=t[i+1:].strip()
if js.endswith(';'): js=js[:-1]
D=json.loads(js)
print(list(D.keys())[:20])
it=D.get('items') or []
print('items',len(it))
pf=[x for x in it if x.get('k')=='pair-fail' or x.get('code')=='pair-fail' or 'pair' in str(x.get('k',''))]
print('sample',json.dumps(it[0],ensure_ascii=False)[:300])
