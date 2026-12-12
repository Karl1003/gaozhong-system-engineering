# -*- coding: utf-8 -*-
import io,sys,json
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
D=json.load(open('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json',encoding='utf-8'))
C=D['cards']
ids=['SX-GN-009','WL-GN-147','SW-GN-129','SW-GN-167','SW-GN-225','SW-GN-286','WL-C-1253']
for k in ids:
    c=C[k]; print('==',k,c['c'],'| tcard',c.get('tcard'),'| noncon',c.get('noncon'),'| kind',c.get('kind'))
    print('   ',(c.get('ex') or '').replace('\n',' ')[:300])
print()
ids2=['HX-GN-217','SX-GN-006','SX-GN-095','SX-GN-133','SX-GN-282','SX-GN-290','SX-GN-306','WL-GN-124','WL-GN-245','SW-GN-003','SW-GN-026','SW-GN-032','SX-C-1216','SX-C-1330','WL-C-1117']
for k in ids2:
    c=C[k]; print('==',k,c['c'],'| tcard',c.get('tcard'),'| noncon',c.get('noncon'),'| kind',c.get('kind'))
    print('   ',(c.get('ex') or '').replace('\n',' ')[:300])
