# -*- coding: utf-8 -*-
import io,sys,os
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
for p in ['E:/高中系统工程/产出物/台/学业工作台/学业工作台-v3.8.11.html',
          'E:/高中系统工程/规划/02-派单与交接/交接报-学科负责人-工作交接-2026-11-28.md',
          'E:/高中系统工程/规划/02-派单与交接/交接包-学科负责人-全职责-致接管大型项目-2026-11-28.md']:
    print(os.path.getsize(p), p)