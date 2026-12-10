# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
t=open('E:/高中系统工程/产出物/台/学业工作台/gen_hygiene.mjs',encoding='utf-8').read()
i=t.find('function hasPair')
print('idx',i)
print(t[i:i+700])
print('...TAIL...')
j=t.find('/* 1.',i)
print(t[max(i,j-1200):j])