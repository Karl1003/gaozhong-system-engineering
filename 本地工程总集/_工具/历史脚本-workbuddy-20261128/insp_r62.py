# -*- coding: utf-8 -*-
import io,sys,json
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
D=json.load(open('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json',encoding='utf-8'))
print('meta',D['meta'].get('data_rev'),D['meta'].get('generated'),'cards',len(D['cards']))
H=json.load(open('E:/高中系统工程/产出物/台/学业工作台/数据自检-实时.js',encoding='utf-8')) if False else None
import re,os
p='E:/高中系统工程/产出物/台/学业工作台/数据自检-实时.js'
t=open(p,encoding='utf-8').read()
m=re.search(r'window\.HYGIENE_LIVE\s*=\s*',t)
print('hygiene len',len(t))
