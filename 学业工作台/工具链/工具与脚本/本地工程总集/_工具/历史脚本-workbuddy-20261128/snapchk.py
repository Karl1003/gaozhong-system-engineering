# -*- coding: utf-8 -*-
import io,sys,json,datetime
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
P='E:/高中系统工程/产出物/台/学业工作台/进度快照.json'
S=json.load(open(P,encoding='utf-8'))
print(type(S), list(S)[:6] if isinstance(S,dict) else len(S))
pts=S['points'] if isinstance(S,dict) else S
print('points',len(pts),[p['rev'][:4] for p in pts])
# 用现有 r62 点补齐 r47-r54 的占位不可行（无实测数据），改为标注缺失区间
print('keys of point0:',list(pts[0].keys()))