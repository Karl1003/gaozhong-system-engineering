# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/学业工作台-v3.8.11.html'
t=open(p,encoding='utf-8').read()
ids=re.findall(r"id=['\"]([A-Za-z][A-Za-z0-9_.\-]{1,30})['\"]",t)
from collections import Counter
c=Counter(ids)
# nav-ish
nav=[k for k in c if re.match(r'^(R|v|nav|tab)',k)]
print(sorted(nav)[:80])
print('---')
i=t.find('R.quality')
print('R.quality at',i)
for m in re.finditer(r'R\.([a-z][a-zA-Z0-9_]*)',t):
    pass
rv=sorted(set(re.findall(r'R\.([a-z][a-zA-Z0-9_]{1,20})',t)))
print('R.* keys',len(rv)); print(rv)
