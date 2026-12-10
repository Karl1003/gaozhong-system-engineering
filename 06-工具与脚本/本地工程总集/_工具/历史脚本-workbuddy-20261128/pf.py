# -*- coding: utf-8 -*-
import io,sys,json
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
H=json.load(open('E:/高中系统工程/产出物/台/学业工作台/数据自检-实时.js',encoding='utf-8').read()[0:0] or '{}') if False else None
t=open('E:/高中系统工程/产出物/台/学业工作台/数据自检-实时.js',encoding='utf-8').read()
i=t.find('{'); j=t.rfind('}')
H=json.loads(t[i:j+1])
for c in H['checks']:
    if c.get('n') or c.get('samples'):
        print(c.get('id'),c.get('name'),c.get('n'),len(c.get('samples') or []))
ch=[c for c in H['checks'] if c.get('id')=='H-05' or '对不上' in str(c.get('name'))]
print(ch[0].keys() if ch else 'none')
if ch:
    for s in (ch[0].get('samples') or [])[:70]: print(json.dumps(s,ensure_ascii=False)[:220])