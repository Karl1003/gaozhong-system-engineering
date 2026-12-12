# -*- coding: utf-8 -*-
import io,sys,json
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
D=json.load(open('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json',encoding='utf-8'))
names=['核糖体','高尔基体','液泡','细胞壁','细胞骨架','细胞质基质','细胞器','生物膜系统','中心粒','染色质','细胞核','细胞膜']
for k,c in D['cards'].items():
    if c.get('c') in names:
        print(k,'|',c['c'],'| tcard',c.get('tcard'),'|',repr((c.get('ex') or '')[:150]))
print('=== 脂肪/血液循环 ===')
for i in ['SW-GN-017','SW-GN-307']:
    print(i, D['cards'][i].get('c'))
P=json.load(open('E:/高中系统工程/.workbuddy/tmp/page_text_dec2.json',encoding='utf-8'))
for key in P:
    if '第3节_细胞中的糖类和脂质.pdf|' in key and key.endswith('|3'):
        print('---',key); print(P[key][:1800])