# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
t=open('E:/高中系统工程/产出物/台/学业工作台/gen_hygiene.mjs',encoding='utf-8').read()
for kw in ['math-sqrt','LEGIT','LONG_TERM','name-frag']:
    for m in re.finditer(re.escape(kw),t):
        s=max(0,m.start()-260); print('---',kw,'@',m.start()); print(t[s:m.start()+420]); break