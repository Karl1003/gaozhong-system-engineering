# -*- coding: utf-8 -*-
import io,sys,json,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
P=json.load(open('E:/高中系统工程/.workbuddy/tmp/page_text_dec2.json',encoding='utf-8'))
def show(sub,needle,n=420):
    for k in P:
        if sub in k and needle in P[k]:
            t=P[k].replace('\n','')
            i=t.find(needle)
            print('###',k)
            print(t[max(0,i-120):i+n])
            print()
show('第3节_细胞中的糖类和脂质.pdf','脂肪是由')
show('第一节_硫及其化合物.pdf','化学实验设计是指')
show('第4节_串联电路和并联电路.pdf','量程')