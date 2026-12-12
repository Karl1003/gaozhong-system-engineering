# -*- coding: utf-8 -*-
import io,sys,re
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
P='E:/高中系统工程/产出物/台/学业工作台/学业工作台-v3.8.11.html'
H=open(P,encoding='utf-8').read()
print('len',len(H))
# nav 结构
i=H.find('v-home')
print('v-home at',i)
for m in re.finditer(r'<a[^>]*data-v="([^"]+)"[^>]*>([^<]{0,20})',H):
    print(m.group(1),m.group(2))
    if m.start()>60000: break