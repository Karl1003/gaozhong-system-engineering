# -*- coding: utf-8 -*-
import io,sys,json,re,subprocess
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/正文质检-实时.js'
t=open(p,encoding='utf-8').read()
D=json.loads(t.split('=',1)[1].strip().rstrip(';'))
it=D['items']
print('items',len(it),'keys',list(it[0].keys()))
base={x['k']:x['pair'] for x in it}
json.dump(base,open('E:/高中系统工程/.workbuddy/tmp/pair_base.json','w'),ensure_ascii=False)
print('pair true',sum(1 for v in base.values() if v))
print('stats',D.get('stats'),'rate',D.get('rate'))
