# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
P='E:/高中系统工程/规划/02-派单与交接/交接报-学科负责人-工作交接-2026-11-28.md'
s=open(P,encoding='utf-8').read()
old='page_text_dec2.json（键 `rel|页码`）、sentbank_dec.jsonl（78,514 句）、corpus_blocks.jsonl（182,881 块）'
new='page_text_dec2.json（键 rel｜页码）、sentbank_dec.jsonl（78,514 句）、corpus_blocks.jsonl（182,881 块）'
assert old in s, 'miss'
s=s.replace(old,new)
open(P,'w',encoding='utf-8').write(s)
print('ok',len(s))