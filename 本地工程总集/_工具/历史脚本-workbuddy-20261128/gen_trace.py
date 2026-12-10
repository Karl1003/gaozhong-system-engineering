# -*- coding: utf-8 -*-
"""gen_trace.mjs 的 python 等价：生成 溯源审计-实时.js"""
import json,io,sys,re,collections
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8',errors='replace')
TA='E:/高中系统工程/产出物/台/学业工作台/'
TMP='E:/高中系统工程/.workbuddy/tmp/'
D=json.loads(open(TA+'学业工作台-数据-v3.8.11.json',encoding='utf-8').read()); C=D['cards']
rows=json.load(open(TMP+'trace_rows3.json',encoding='utf-8'))
CRED=re.compile(r'^【([^|】]{0,20})\|([ABC])（(强|中|弱)）】')
items=[]
for r in rows:
    c=C[r['id']]; ex=c.get('ex') or ''
    m=CRED.match(ex)
    items.append({'id':r['id'],'n':r['n'],'s':r['s'],'lvl':r['lvl'],'st':r['st'],
        'cov':r['cov'],'defHit':r['defHit'],
        'cred':(m.group(2)+'（'+m.group(3)+'）') if m else '无标记',
        'bpath':r['bpath'],'base':r['base'] or '',
        'ex':re.sub(r'^【[^】]{0,80}】','',ex)[:200]})
stat=collections.Counter(x['st'] for x in items)
byl=collections.defaultdict(collections.Counter)
for x in items: byl[x['lvl']][x['st']]+=1
bys=collections.defaultdict(collections.Counter)
for x in items: bys[x['s']][x['st']]+=1
byc=collections.defaultdict(collections.Counter)
for x in items: byc[x['cred']][x['st']]+=1
bad=[x for x in items if x['st'] in ('partial','none') or x['defHit'] is False]
data={'rev':'t1-溯源审计-20261128','ts':'2026-11-28 12:10',
 'source':'gentrace2.py v13 8-gram 模糊判据（语料 page_text_dec.json 5088 页）',
 'dataRev':D['meta']['data_rev'],'total':len(items),
 'stats':{k:stat.get(k,0) for k in ('exact','fuzzy','partial','none')},
 'rate':round(stat.get('exact',0)/max(1,len(items))*100,1),
 'needFix':len(bad),
 'bylvl':{k:dict(v) for k,v in byl.items()},
 'bySubject':{k:dict(v) for k,v in bys.items()},
 'byCred':{k:dict(v) for k,v in byc.items()},
 'note':'判据：把正文按句切开，每句取 8-gram 集合，算这些 8-gram 在本节教材语料里出现的比例；加权后 ≥0.9 记 exact。之所以不用逐字匹配：数学 PDF 的公式括号、栏目图标会抽成「烅烄烆」「Γ」这类字形噪声，夹在正确句子中间，逐字判必然判死。',
 'items':items}
js='window.TRACE_LIVE='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n'
open(TA+'溯源审计-实时.js','w',encoding='utf-8').write(js)
print('溯源审计-实时.js',len(js),'B items',len(items))
print('stats',data['stats'],'rate',data['rate'],'needFix',data['needFix'])
print('bylvl',data['bylvl'])
print('byCred',{k:dict(v) for k,v in data['byCred'].items()})
