# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
P='E:/高中系统工程/规划/02-派单与交接/交接包-学科负责人-全职责-致接管大型项目-2026-11-28.md'
t=open(P,encoding='utf-8').read()
print(len(t.encode('utf-8')),'bytes',t.count(chr(10))+1,'lines')
print(t[:600])