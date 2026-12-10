import json, os, sys, re
from docx import Document
OUT='E:/高中系统工程/工作空间/习题负责人/题库/期中资料交付-2026高一上/'
res=json.load(open('E:/高中系统工程/工作空间/习题负责人/题库/_期中构建/_build_result.json',encoding='utf-8'))
qa=[]
for c in res['results']:
    for kind,path in [('试卷',c['paper']),('答案',c['answers'])]:
        d=Document(path)
        txt='\n'.join(p.text for p in d.paragraphs)
        ids=[int(m.group(1)) for m in re.finditer(r'(?m)^(\d+)．',txt)]
        if kind=='答案':
            ok = ids==list(range(1,c['count']+1))
            ansn=len(re.findall(r'【答案】',txt)); soln=len(re.findall(r'【解析】',txt))
        else:
            ok = ids==list(range(1,c['count']+1)); ansn=soln='-'
        bad=re.findall(r'[\\\\{}$$]',txt)[:5]
        qa.append({'sub':c['subject'],'kind':kind,'paras':len(d.paragraphs),'chars':len(txt),
                   'ids_ok':ok,'n_ids':len(ids),'ans':ansn,'sol':soln,'bad':bad,
                   'size':os.path.getsize(path)})
note=Document(res['note'])
qa.append({'sub':'说明','kind':'文档','paras':len(note.paragraphs),'chars':sum(len(p.text) for p in note.paragraphs),'size':os.path.getsize(res['note'])})
open('E:/高中系统工程/_qa_final.json','w',encoding='utf-8').write(json.dumps(qa,ensure_ascii=False,indent=2))
print('QA',len(qa))
