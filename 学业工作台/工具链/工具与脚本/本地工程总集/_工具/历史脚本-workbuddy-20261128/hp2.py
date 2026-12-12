# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
t=open('E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs',encoding='utf-8').read()
i=t.find('export function hasPair')
print(t[i+4200:i+6200])
