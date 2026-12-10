# -*- coding: utf-8 -*-
import io,sys,json,os
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
P='E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json'
D=json.load(open(P,encoding='utf-8'))
print('rev',D['meta']['data_rev'],'gen',D['meta']['generated'],'cards',len(D['cards']))
print('r62',D['meta'].get('r62'))
q=json.loads(open('E:/高中系统工程/产出物/台/学业工作台/正文质检-实时.js',encoding='utf-8').read().split('window.',1)[0].split('=',1)[-1].strip().rstrip(';')) if False else None