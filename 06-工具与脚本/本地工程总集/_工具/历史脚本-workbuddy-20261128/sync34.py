# -*- coding: utf-8 -*-
import json,io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8',errors='replace')
DP='E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json'
HP='E:/高中系统工程/产出物/台/学业工作台/学业工作台-v3.8.11.html'
raw=open(DP,encoding='utf-8').read()
D=json.loads(raw)
assert json.dumps(D,ensure_ascii=False,separators=(',',':'))==raw, 'roundtrip fail'
h=open(HP,encoding='utf-8').read()
i=h.index('const D'); st=h.index('{',i)
depth=0; end=None; instr=False; esc=False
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
        if depth==0: end=j+1; break
old=h[st:end]
nh=h[:st]+raw+h[end:]
open(HP,'w',encoding='utf-8').write(nh)
print('inline len',len(old),'->',len(raw),'html',len(nh))
h2=open(HP,encoding='utf-8').read()
i2=h2.index('const D'); s2=h2.index('{',i2)
print('EQUAL', h2[s2:s2+len(raw)]==raw)
print('cards',len(D['cards']),'rev',D['meta']['data_rev'])