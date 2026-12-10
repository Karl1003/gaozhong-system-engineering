# -*- coding: utf-8 -*-
import io,sys,json,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
P=json.load(open('E:/高中系统工程/.workbuddy/tmp/page_text_dec2.json',encoding='utf-8'))
keys=[k for k in P if '03_第3章_细胞的基本结构/第2节_细胞器之间的分工合作.pdf' in k]
print('keys',keys)
for k in keys:
    t=P[k].replace('\n',' ')
    print('----',k)
    print(t[:3000])