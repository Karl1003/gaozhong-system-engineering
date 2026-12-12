# -*- coding: utf-8 -*-
import io,sys,json,shutil
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json'
shutil.copy(p,'E:/高中系统工程/.workbuddy/tmp/_bak_r62.json')
D=json.load(open(p,encoding='utf-8'))
C=D['cards']
log=[]
# 1) SX-GN-270 槡→∛ + x３→x³
c=C['SX-GN-270']
old=c['ex']
new=old.replace('如果x３＝a','如果x³＝a').replace('记作３槡a','记作∛a')
assert new!=old and '槡' not in new
c['ex']=new
c['prov']={'st':'exact','cov':1.0,'defHit':True,'rev':'r62-glyph','note':'教材抽取把根号映射为「槡」，按语义还原为 ∛／³'}
log.append(['SX-GN-270','ex-glyph',old[:40]+' -> '+new[:40]])
# 2) HX-GN-217/218 拆句
a=C['HX-GN-217']; b=C['HX-GN-218']
a['ex']='在反应时，所含元素的化合价降低，即得到电子（或电子对偏向）的物质是氧化剂。'
b['ex']='在反应时，所含元素的化合价升高，即失去电子（或电子对偏离）的物质是还原剂。'
a['prov']={'st':'exact','cov':1.0,'defHit':True,'rev':'r62-split','note':'原为氧化剂/还原剂共用同一整句，按本卡所在分句拆分'}
b['prov']=dict(a['prov'])
log.append(['HX-GN-217/218','split-ex','一句定义两张卡，各截本卡分句'])
# 3) meta
D['meta']['data_rev']='r62-V3.8.11-20261128'
D['meta']['generated']='2026-11-28 13:40'
D['meta']['r62']={'hasPair_rules':2,'a1_added':7,'glyph_fix':1,'ex_split':2,'why_tag':True}
json.dump(D,open(p,'w',encoding='utf-8'),ensure_ascii=False)
for r in log: print(r[0],'|',r[1],'|',r[2])
print('cards',len(C))