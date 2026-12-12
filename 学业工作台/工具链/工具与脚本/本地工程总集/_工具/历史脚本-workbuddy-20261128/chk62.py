# -*- coding: utf-8 -*-
import io,sys,json
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
D=json.load(open('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json',encoding='utf-8'))
C=D['cards']
for k in ['SX-C-1189','SX-GN-270','HX-GN-217','HX-GN-218','SX-GN-204']:
    c=C.get(k)
    if not c: print(k,'MISSING'); continue
    print(k,'|',c.get('c'),'| tcard',c.get('tcard'),'| st',c.get('st'),'| kind',c.get('kind'),'| noncon',c.get('noncon'))
    print('   ex:',(c.get('ex') or '')[:260].replace('\n',' '))
    print('   prov:',json.dumps(c.get('prov'),ensure_ascii=False)[:160])
