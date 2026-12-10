# -*- coding: utf-8 -*-
"""defcheck.py —— 待决.md 体例缺陷检测器（第126轮制度轮新增）

专治缺口 291-01：登记新缺口时在同一段/同一行内叙述前序项已闭合，
导致「行级完成式关键词」与「编号」不同源，进而污染自动补标（autolabel.py）。

判据：
- A 类 F-AMBIG：同一行内出现 >=2 个不同编号，且存在完成式关键词，
  且最近邻编号 != 该行首个编号（即关键词可能被错误绑定）。
- B 类 F-PARSEG：同一段落（以空行分隔）内出现 >=2 个不同编号，
  且该段含完成式关键词但无「编号+完成式」同句（句号为界）的绑定。

输出：三类清单 + 受影响编号集合 + 建议；EXIT 0 无缺陷 / 2 有缺陷。
"""
import io,os,re,sys

PAT = re.compile(r'(?<![\d-])(\d{3})-(\d{2})(?![\d])')
DONE = ['闭合','已闭','完成','落盘','已补标','结项','解消','撤除','已修正','通过']
OPENW = ['未闭','缺口','待','部分']

def scan(path):
    lines = io.open(path,encoding='utf-8').read().split('\n')
    A,B = [],[]
    para_start=0
    paras=[]
    for i,l in enumerate(lines):
        if l.strip()=='' :
            if i>para_start: paras.append((para_start,i))
            para_start=i+1
    if para_start<len(lines): paras.append((para_start,len(lines)))

    for i,l in enumerate(lines):
        ids=[m.group(0) for m in PAT.finditer(l)]
        uniq=sorted(set(ids))
        if len(uniq)<2: continue
        hits=[(m.start(),m.group(0)) for m in PAT.finditer(l)]
        for w in DONE:
            for m in re.finditer(w,l):
                if any(x in l[max(0,m.start()-3):m.start()+len(w)+3] for x in OPENW):
                    continue
                near=min(hits,key=lambda h: abs(h[0]-m.start()))
                if near[1]!=uniq[0]:
                    A.append((i+1,uniq[0],near[1],w,l.strip()[:70]))
                    break
            else:
                continue
            break

    for (s,e) in paras:
        blk='\n'.join(lines[s:e])
        ids=sorted(set(m.group(0) for m in PAT.finditer(blk)))
        if len(ids)<2: continue
        if not any(w in blk for w in DONE): continue
        ok=False
        for sent in re.split(r'[。；;]',blk):
            if any(w in sent for w in DONE) and PAT.search(sent):
                ok=True; break
        if not ok:
            B.append((s+1,ids[:6],blk.strip().split('\n')[0][:60]))
    return lines,A,B

def main():
    root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    p=os.path.join(root,'台账','待决.md')
    if not os.path.exists(p):
        print('未找到',p); return 1
    lines,A,B=scan(p)
    aff=sorted(set([a[1] for a in A]+[a[2] for a in A]))
    print('='*66)
    print('defcheck  待决.md  行数=%d  编号唯一=%d'%(len(lines),len(set(m.group(0) for m in PAT.finditer('\n'.join(lines))))))
    print('-'*66)
    print('[A] 行内跨编号污染 F-AMBIG：%d 处'%len(A))
    for a in A[:12]: print('  行%-5d 首号=%s 关键词邻号=%s 于「%s」 :: %s'%a)
    print('[B] 段内无同句绑定 F-PARSEG：%d 处'%len(B))
    for b in B[:12]: print('  行%-5d 编号=%s :: %s'%b)
    print('[受污染编号] %d 个：%s'%(len(aff),','.join(aff[:20])))
    print('-'*66)
    if A or B:
        print('建议：新登记缺口一律「一编号一行」；叙述前序闭合须另起一行且显式带编号。')
        print('EXIT=2（存在体例缺陷，供 gate 引用）'); return 2
    print('EXIT=0（无体例缺陷）'); return 0

if __name__=='__main__': sys.exit(main())
