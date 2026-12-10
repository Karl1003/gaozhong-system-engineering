# -*- coding: utf-8 -*-
import io,sys,json,re,os
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
d='E:/高中系统工程/产出物/台/学业工作台/'
H=open(d+'学业工作台-v3.8.11.html',encoding='utf-8').read()
print('html bytes',os.path.getsize(d+'学业工作台-v3.8.11.html'))
print('has r62 inline:', '"r62-V3.8.11-20261128"' in H)
T=open(d+'趋势-实时.js',encoding='utf-8').read()
pts=re.findall(r'"rev": "(r\d+)',T)
print('trend points',pts)
Q=open(d+'正文质检-实时.js',encoding='utf-8').read(400)
print('quality head:',Q[:200])
print('quality rate 96 in file:', '"rate":96' in open(d+'正文质检-实时.js',encoding='utf-8').read(2000))