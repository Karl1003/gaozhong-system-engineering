# -*- coding: utf-8 -*-
import io,sys,json
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
TMP='E:/高中系统工程/.workbuddy/tmp/'
P=json.load(open(TMP+'page_text_dec2.json',encoding='utf-8'))
# 找立方根原文
hits=[]
for k,v in P.items():
    if '立方根' in v and '槡' in v:
        hits.append(k)
print('page keys with 立方根+槡:',hits[:5])
for k in hits[:2]:
    v=P[k]
    i=v.find('立方根')
    print('---',k)
    print(v[max(0,i-160):i+200].replace('\n','⏎'))
