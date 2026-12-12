# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/学业工作台-v3.8.11.html'
t=open(p,encoding='utf-8').read()
# nav list rendering
i=t.find('id="nav"')
print(t[i-100:i+1200])
