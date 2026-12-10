# -*- coding: utf-8 -*-
import io,sys,json
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
P='E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json'
D=json.load(open(P,encoding='utf-8'))
D['meta']['r62']={'hasPair_rules':5,'a1_added':30,'glyph_fix':1,'ex_split':2,'ocr_trim':11,'verbatim_rewrite':10,'why_tag':True}
json.dump(D,open(P,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print('ok')