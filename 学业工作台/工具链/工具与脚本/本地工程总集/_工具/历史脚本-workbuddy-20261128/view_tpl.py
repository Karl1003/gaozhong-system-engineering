# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/学业工作台-v3.8.11.html'
t=open(p,encoding='utf-8').read()
# 找一个简单视图的完整定义：v-trend
for vid in ['v-trend','v-progress']:
    i=t.find('id="'+vid+'"')
    print('=====',vid,'at',i)
    print(t[max(0,i-200):i+700])
    print()
