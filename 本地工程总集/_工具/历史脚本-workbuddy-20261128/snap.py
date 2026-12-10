# -*- coding: utf-8 -*-
"""snap.py v2：落盘后自动记一个进度点，并生成 趋势-实时.js（供主台画改进趋势）。
用法：python snap.py [note]
所有数字都从实时件现取，不手写；同 rev 覆盖。"""
import json,io,sys,os,time
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8',errors='replace')
TA='E:/高中系统工程/产出物/台/学业工作台/'
def rd(p):
    s=open(p,encoding='utf-8').read(); i=s.find('{'); return json.loads(s[i:].rstrip().rstrip(';'))
q=rd(TA+'正文质检-实时.js'); h=rd(TA+'数据自检-实时.js'); g=rd(TA+'缺口总账-实时.js'); b=rd(TA+'回填登记-实时.js')
D=json.loads(open(TA+'学业工作台-数据-v3.8.11.json',encoding='utf-8').read())
hi={c['id']:c['count'] for c in h['checks']}
note=sys.argv[1] if len(sys.argv)>1 else ''
snap={
 'rev':D['meta']['data_rev'],'ts':D['meta'].get('generated') or time.strftime('%Y-%m-%d %H:%M'),
 'cards':len(D['cards']),
 'real':g['stats']['real'],'pairRate':q['pairRate'],'rate':q['rate'],
 'A1':q['stats'].get('A1',0),'B1':q['stats'].get('B1',0),'C1':q['stats'].get('C1',0),
 'I0':q['stats'].get('I0',0),'T0':q['stats'].get('T0',0),'N0':q['stats'].get('N0',0),
 'pairFail':hi.get('pair-fail'),'nameFrag':hi.get('name-frag'),'sharedEx':hi.get('shared-ex'),
 'shortEx':hi.get('short-ex'),'garble':hi.get('symbol-garble'),'mathSqrt':hi.get('math-sqrt'),
 'dangling':hi.get('dangling-ref'),
 'needFill':g['stats']['needFill'],'done':b['stats']['done'],
 'hygErr':h['summary']['err'],'hygWarn':h['summary']['warn'],'note':note,
}
p=TA+'进度快照.json'
hist=[]
if os.path.exists(p):
    try: hist=json.load(open(p,encoding='utf-8'))
    except Exception: hist=[]
if not isinstance(hist,list): hist=[]
hist=[x for x in hist if x.get('rev')!=snap['rev']]
hist.append(snap)
def key(x):
    r=str(x.get('rev','')); 
    try: return int(''.join(ch for ch in r.split('-')[0] if ch.isdigit()) or 0)
    except Exception: return 0
hist.sort(key=key)
json.dump(hist,open(p,'w',encoding='utf-8'),ensure_ascii=False,indent=1)

SER=[('pairRate','定义句对名率','%'),('A1','A1 达标卡',''),('pairFail','对不上名',''),('needFill','教学主题卡',''),('done','已回填条数','')]
series={}
for k,_,u in SER: series[k]={'label':_,'unit':u,'pts':[x.get(k) for x in hist]}
out={'rev':'t1-进度趋势','ts':time.strftime('%Y-%m-%d %H:%M'),
 'note':'每个数据版本落盘后由 snap.py 自动记点。数字全部从实时件现取，不手写。',
 'points':[{k:x.get(k) for k in ('rev','ts','cards','real','pairRate','rate','A1','B1','C1','I0','T0','N0','pairFail','nameFrag','sharedEx','shortEx','garble','mathSqrt','needFill','done','hygErr','hygWarn','note')} for x in hist],
 'series':series}
open(TA+'趋势-实时.js','w',encoding='utf-8').write('window.TREND_LIVE='+json.dumps(out,ensure_ascii=False)+';\n')
print('snapshot points',len(hist))
for x in hist: print(' ',x['rev'],'cards',x['cards'],'real',x['real'],'pairRate',x['pairRate'],'A1',x['A1'],'pairFail',x['pairFail'],'done',x['done'])
