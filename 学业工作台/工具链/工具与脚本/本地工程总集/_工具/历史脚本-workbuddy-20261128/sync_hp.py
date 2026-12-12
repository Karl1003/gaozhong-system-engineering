# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
q='E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs'
h='E:/高中系统工程/产出物/台/学业工作台/gen_hygiene.mjs'
tq=open(q,encoding='utf-8').read()
# extract hasPair body from gen_quality
i=tq.find('export function hasPair'); j=tq.find('/* ---- 在途外包包归属')
hp=tq[i:j].rstrip()
th=open(h,encoding='utf-8').read()
i2=th.find('function hasPair')
j2=th.find('/* ---------- 与主台一致的 ex 解析',i2)
old=th[i2:j2].rstrip()
print('quality hasPair len',len(hp),'hygiene hasPair len',len(old))
new=hp.replace('export function hasPair','function hasPair')
th2=th[:i2]+new+chr(10)+chr(10)+th[j2:]
open(h,'w',encoding='utf-8').write(th2)
print('hygiene rewritten',len(th2))