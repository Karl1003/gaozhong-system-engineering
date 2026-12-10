# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
t=open('E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs',encoding='utf-8').read()
i=t.find('function tierOf(c)')
print(t[i:i+1400])
