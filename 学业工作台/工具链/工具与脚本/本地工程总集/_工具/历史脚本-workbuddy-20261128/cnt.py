# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
for p in ['E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs','E:/高中系统工程/产出物/台/学业工作台/gen_hygiene.mjs']:
    t=open(p,encoding='utf-8').read()
    i=t.find('function hasPair'); j=t.find('return false;',t.rfind('new RegExp(\'—{1,2}',0,i+6000) if False else i)
    print('==',p,len(t))
    for kw in ['FOOT','normPair','LAT_BEG','LAT_END','PAIRCUE','PBOUND']:
        print('  ',kw,t.count(kw))
    print('   head:',t[:260].replace(chr(10),' | '))