# -*- coding: utf-8 -*-
import io,sys,re,os,glob
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
d='E:/高中系统工程/产出物/台/学业工作台'
H=open(d+'/学业工作台-v3.8.11.html',encoding='utf-8').read()
srcs=re.findall(r'<script[^>]+src="([^"]+)"',H)
print('HTML script srcs:',len(srcs))
for s in srcs: print('  ',s)
print('--- 目录内 *实时.js ---')
for f in sorted(os.listdir(d)):
    if f.endswith('实时.js') or f.endswith('-实时.js'):
        print('  ',f, os.path.getsize(d+'/'+f))
print('--- window.XXX_LIVE 定义 ---')
print(sorted(set(re.findall(r'window\.([A-Z_0-9]+)_LIVE',H))))