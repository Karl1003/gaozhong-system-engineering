# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
P='E:/高中系统工程/规划/02-派单与交接/交接包-学科负责人-全职责-致接管大型项目-2026-11-28.md'
t=open(P,encoding='utf-8').read()
reps=[
 ('**依据**：数据件 r61-V3.8.11-20261128（2026-11-28 12:34）','**依据**：数据件 r62-V3.8.11-20261128（2026-11-28 13:45）'),
 ('| 数据修订 | r61-V3.8.11-20261128 |','| 数据修订 | r62-V3.8.11-20261128 |'),
 ('| 对名达标率 | 93.7%（A1 1256 / B1 83 / C1 0） |','| 对名达标率 | 96.0%（A1 1286 / B1 54 / C1 0） |'),
 ('| 自检告警 | pair-fail 89、shared-ex 27、math-sqrt 1、name-frag 1（均 warn 级，无 err 条） |','| 自检告警 | pair-fail 58、shared-ex 24、math-sqrt 0、name-frag 0（均 warn 级，无 err 条） |'),
 ('## 二 · 当前工作状态（r61 实测，勿重测）','## 二 · 当前工作状态（r62 实测，勿重测）'),
 ('| meta.data_rev | r61-V3.8.11-20261128 |','| meta.data_rev | r62-V3.8.11-20261128 |'),
 ('total 1901，rate **93.7%**，A1 1256 / B1 83 / C1 0 / T0 415 / N0 25','total 1901，rate **96.0%**，A1 1286 / B1 54 / C1 0 / T0 415 / N0 25'),
 ('| pair-fail | 89 |','| pair-fail | 58 |'),
 ('| T-01 | pair-fail 89 条定性归档并转口径 | P0 | 89 张卡的正文「提了名没定义」，读卡人会误以为已定义 | 89 条逐条给出 T1/T2/T3/T4 定性；T2 转 tcard 并剔除分母 | 2–3 h |','| T-01 | pair-fail 58 条定性归档并转口径 | P0 | 58 张卡的正文「提了名没定义」，读卡人会误以为已定义 | 58 条逐条给出 T1/T2/T3/T4 定性；T2 转 tcard 并剔除分母 | 2–3 h |'),
 ('| pair-fail 89 | 已定性过一次（旧 205 条时），r61 剩 89 |','| pair-fail 58 | 已定性过一次（旧 205 条时），r62 剩 58 |'),
 ('| 快照补点 | 6 点（r42/r46/r55/r56/r58/r61） | 缺 r47–r54 |','| 快照补点 | 7 点（r42/r46/r55/r56/r58/r61/r62） | 缺 r47–r54 |'),
 ('| 进度快照.json | 3,390 B | r42/r46/r55/r56/r58/r61 |','| 进度快照.json | 3,390 B | r42/r46/r55/r56/r58/r61/r62 |'),
 ('| D3–D4 | T-01 pair-fail 89 定性 |','| D3–D4 | T-01 pair-fail 58 定性 |'),
 ('数字全部取 2026-11-28 r61 实测值','数字全部取 2026-11-28 r62 实测值'),
]
n=0
for a,b in reps:
    if a in t:
        t=t.replace(a,b); n+=1
    else:
        print('MISS:',a[:60])
open(P,'w',encoding='utf-8').write(t)
print('replaced',n,'len',len(t))