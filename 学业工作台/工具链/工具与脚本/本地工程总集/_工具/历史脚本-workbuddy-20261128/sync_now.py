
# -*- coding: utf-8 -*-
import io,sys,json
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8',errors='replace')
DP=r'E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json'
HP=r'E:/高中系统工程/产出物/台/学业工作台/学业工作台-v3.8.11.html'
raw=io.open(DP,encoding='utf-8').read()
D=json.loads(raw)
h=io.open(HP,encoding='utf-8').read()
i=h.index('const D'); st=h.index('{',i)
depth=0;end=None;instr=False;esc=False
for j in range(st,len(h)):
    ch=h[j]
    if instr:
        if esc: esc=False
        elif ch=='\\': esc=True
        elif ch=='"': instr=False
        continue
    if ch=='"': instr=True
    elif ch=='{': depth+=1
    elif ch=='}':
        depth-=1
        if depth==0: end=j+1;break
old=h[st:end]
nh=h[:st]+raw+h[end:]
io.open(HP,'w',encoding='utf-8').write(nh)
h2=io.open(HP,encoding='utf-8').read()
i2=h2.index('const D'); s2=h2.index('{',i2)
print('EQUAL',h2[s2:s2+len(raw)]==raw)
print('cards',len(D['cards']),'rev',D['meta']['data_rev'],'inline',len(raw))
