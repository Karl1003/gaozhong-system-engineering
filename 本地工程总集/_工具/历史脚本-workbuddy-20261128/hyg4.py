# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
t=open('E:/高中系统工程/产出物/台/学业工作台/gen_hygiene.mjs',encoding='utf-8').read()
i=t.find('function hasPair')
j=t.find('/* ---------- 与主台一致的 ex 解析',i)
seg=t[i:j]
print('seg len',len(seg))
print('TAIL>>>')
print(seg[-1400:])