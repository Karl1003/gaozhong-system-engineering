# -*- coding: utf-8 -*-
import io,sys,re,os,json
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
base='E:/高中系统工程/产出物/台/学业工作台/'
h=open(base+'学业工作台-v3.8.11.html',encoding='utf-8').read()
print('HTML bytes',len(h))
srcs=re.findall(r'<script[^>]*src="([^"]+)"',h)
print('script src count',len(srcs))
for s in srcs: print('  ',s)
print('--- live files on disk ---')
for f in sorted(os.listdir(base)):
    if f.endswith('.js'): print('  ',f,os.path.getsize(base+f))
mf=json.load(open(base+'控制台清单-实时.json',encoding='utf-8'))
print('--- manifest ---')
print(json.dumps(mf,ensure_ascii=False)[:1500])
