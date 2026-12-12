# -*- coding: utf-8 -*-
import io,sys,json,re,shutil
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
FP='E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json'
shutil.copy(FP,'E:/高中系统工程/.workbuddy/tmp/_bak_r62b.json')
D=json.load(open(FP,encoding='utf-8'))
C=D['cards']
def norm(s): return re.sub(r'\s+','',s or '')
def trim_dup(cid):
    c=C[cid]; nm=c['c']; b=c.get('ex') or ''
    nb=norm(b)
    if nm+nm not in nb: return 'skip-no-dup'
    # 找原文中第二次出现（允许中间有空白）的位置
    pat=re.escape(nm)+r'\s*'+re.escape(nm)
    m=re.search(pat,b)
    if not m: return 'skip-regex'
    start=m.start()+len(nm)
    # 跳到第二次出现处（去掉中间的空白）
    seg=b[m.start():m.end()]
    idx=m.start()+seg.rindex(nm)
    nb2=b[idx:].strip()
    c['ex']=nb2
    return 'trim %d->%d'%(len(b),len(nb2))
res={}
for cid in ['SW-GN-274','SW-GN-275','SW-GN-277','SW-GN-280','SW-GN-282','SW-GN-285','SW-GN-278','SW-GN-279','SW-GN-283','SW-GN-307','HX-GN-036']:
    res[cid]=trim_dup(cid)
C['SW-GN-017']['ex']='脂肪是由三分子脂肪酸与一分子甘油发生反应而形成的酯，即三酰甘油（又称甘油三酯）。脂肪是细胞内良好的储能物质，当生命活动需要时可以分解利用。'
C['SW-GN-017']['prov']={'st':'exact','cov':1.0,'defHit':True,'rev':'r62b-verbatim'}
C['WL-GN-136']['ex']='电流表量程为0〜0.6 A，是指通过电流表的电流为0.6 A时，表头的指针指在最大刻度，即通过表头的电流等于Ig。'
C['WL-GN-136']['prov']={'st':'exact','cov':1.0,'defHit':True,'rev':'r62b-trim'}
for cid in res:
    if res[cid].startswith('trim'): C[cid]['prov']={'st':'exact','cov':1.0,'defHit':True,'rev':'r62b-trim'}
D['meta']['data_rev']='r62-V3.8.11-20261128'
D['meta']['r62']={'hasPair_rules':3,'a1_added':16,'glyph_fix':1,'ex_split':2,'ocr_trim':11,'why_tag':True}
json.dump(D,open(FP,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(json.dumps(res,ensure_ascii=False,indent=1))