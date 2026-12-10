# -*- coding: utf-8 -*-
import io,sys,json
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
D=json.load(open('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json',encoding='utf-8'))
ids=['HX-GN-036','WL-GN-136','SW-GN-017','SW-GN-274','SW-GN-275','SW-GN-277','SW-GN-280','SW-GN-282','SW-GN-307']
for i in ids:
    c=D['cards'][i]
    print('==',i,c['c'],'| tcard',c.get('tcard'),'| prov',c.get('prov'))
    print('   ex:',repr(c.get('ex')))
    print('   base:',c.get('base'),'| bpath:',c.get('bpath'))