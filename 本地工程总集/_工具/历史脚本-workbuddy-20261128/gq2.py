# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs'
t=open(p,encoding='utf-8').read()
for kw in ['hasPair(','tierOf','byT','rows.push']:
    print('###',kw)
    for m in re.finditer(re.escape(kw),t):
        ln=t[:m.start()].count('\n')+1
        print('  line',ln,':',t[max(0,m.start()-90):m.start()+120].replace('\n','⏎'))
    print()
