# -*- coding: utf-8 -*-
import io,sys,json
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
D=json.load(open('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json',encoding='utf-8'))
for i in ['SW-GN-274','SW-GN-275','SW-GN-277','SW-GN-280','SW-GN-282','SW-GN-285','SW-GN-278','SW-GN-279','SW-GN-283','SW-GN-307','HX-GN-036','SW-GN-017','WL-GN-136']:
    c=D['cards'][i]; print(i,'|',c['c'],'|',c['ex'][:100])