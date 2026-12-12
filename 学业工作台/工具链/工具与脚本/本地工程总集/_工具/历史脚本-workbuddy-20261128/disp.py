# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/学业工作台-v3.8.11.html'
t=open(p,encoding='utf-8').read()
for kw in ['function render','R.trend =','R.trend=','case \'trend\'','body-trend']:
    print('###',kw)
    for m in list(re.finditer(re.escape(kw),t))[:4]:
        ln=t[:m.start()].count('\n')+1
        print('  L',ln,':',t[max(0,m.start()-140):m.start()+200].replace('\n','⏎'))
    print()
