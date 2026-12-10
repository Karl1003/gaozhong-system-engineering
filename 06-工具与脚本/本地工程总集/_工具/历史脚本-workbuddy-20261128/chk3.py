# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
d='E:/高中系统工程/产出物/台/学业工作台/'
for f in ['全局索引-实时.js','体检-实时.js','卡片调整-实时.js']:
    t=open(d+f,encoding='utf-8').read()
    print('==',f,len(t))
    print(t[:300].replace(chr(10),' '))
    print('vars:',re.findall(r'window\.([A-Za-z_0-9]+)',t)[:5])