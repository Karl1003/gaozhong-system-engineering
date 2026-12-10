# -*- coding: utf-8 -*-
import io,sys,json,datetime
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
P='E:/高中系统工程/产出物/台/学业工作台/控制台清单-实时.json'
m=json.load(open(P,encoding='utf-8'))
now='2026-11-28 13:45'
m['generated']=now
if 'currentState' in m:
    m['currentState']['asOf']=now
    m['currentState']['dataRev']='r62'
    m['currentState']['cards']=1901
json.dump(m,open(P,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('generated',m.get('generated'),'| cs',m.get('currentState'))