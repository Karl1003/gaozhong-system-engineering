# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
q='E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs'
h='E:/高中系统工程/产出物/台/学业工作台/gen_hygiene.mjs'
tq=open(q,encoding='utf-8').read()
i=tq.find('function hasPairCore'); j=tq.find('/* ---- 在途外包包归属')
hp=tq[i:j].rstrip()
th=open(h,encoding='utf-8').read()
i2=th.find('function hasPair')
j2=th.find('/* ---------- 与主台一致的 ex 解析',i2)
assert i2>0 and j2>i2
th2=th[:i2]+hp+chr(10)+chr(10)+th[j2:]
open(h,'w',encoding='utf-8').write(th2)
print('hygiene updated',len(th2),'hp len',len(hp))