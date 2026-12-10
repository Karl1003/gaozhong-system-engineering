# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
t=open('E:/高中系统工程/产出物/台/学业工作台/gen_hygiene.mjs',encoding='utf-8').read()
i=t.find('定义句与卡名对不上')
print(t[max(0,i-1200):i+400])
print('=== imports ===')
print(t[:800])