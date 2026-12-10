# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs'
t=open(p,encoding='utf-8').read()
i=t.find("const PAIRCUE")
print(t[i-400:i+700])
print('=====PAIRBOUND')
j=t.find('const PBOUND')
print(t[j-300:j+400])
