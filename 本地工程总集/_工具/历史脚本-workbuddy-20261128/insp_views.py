# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/学业工作台-v3.8.11.html'
t=open(p,encoding='utf-8').read()
print('len',len(t))
# find nav items
for m in re.finditer(r'data-v="([A-Za-z0-9_.]+)"',t):
    pass
vs=sorted(set(re.findall(r'data-v="([A-Za-z0-9_.]+)"',t)))
print('views',len(vs)); print(vs)
print('--- scripts')
for m in re.finditer(r'<script src="([^"]+)"',t):
    print(m.group(1))
