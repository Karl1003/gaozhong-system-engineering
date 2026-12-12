# -*- coding: utf-8 -*-
import io,sys,json,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
L=json.load(open('E:/高中系统工程/产出物/台/学业工作台/数据自检-实时.js',encoding='utf-8').read().split('window.HYGIENE_LIVE=',1)[1].rsplit(';',1)[0]) if False else None
t=open('E:/高中系统工程/产出物/台/学业工作台/数据自检-实时.js',encoding='utf-8').read()
i=t.find('='); js=t[i+1:].strip().rstrip(';')
D=json.loads(js)
ch=[c for c in D['checks'] if c['id']=='pair-fail'][0]
print('count',ch['count'],'samples',len(ch['samples']))
C=json.load(open('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json',encoding='utf-8'))['cards']
noName=[];withName=[]
for s in ch['samples']:
    k=s['k']; c=C[k]; ex=re.sub(r'^【[^】]*】','',str(c.get('ex') or '')).strip()
    if s['note'].startswith('正文不含卡名'): noName.append((k,c['c'],ex[:90]))
    else: withName.append((k,c['c'],ex[:110]))
print('--- 不含卡名',len(noName))
for x in noName: print('  ',x[0],'|',x[1],'|',x[2])
print('--- 含卡名无定义',len(withName))
for x in withName: print('  ',x[0],'|',x[1],'|',x[2])