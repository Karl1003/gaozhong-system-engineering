#!/usr/bin/env python3
# 中文资源路由：用中文口语查「该找哪条任务路由 / 哪个技能 / 哪个开源候选 / 哪个数据库」。
# 用法：
#   python 本地AGENTS/工具/中文资源路由.py 搜 "做实验"
#   python 本地AGENTS/工具/中文资源路由.py 搜 "错题复习 开源" --type open-source --json
#   python 本地AGENTS/工具/中文资源路由.py 路由 "我想给英语加个错题本"
import json, os, sys, re

ROOT = r'E:\高中系统工程'
IDX = os.path.join(ROOT, '本地AGENTS', '中文资源导航索引.json')

def load():
    with open(IDX, 'r', encoding='utf-8') as f:
        return json.load(f)

def norm(s):
    return re.sub(r'[\s,，。、;；:：/\\()（）“”"\'-]+', ' ', str(s or '').lower())

def tokens(q):
    q = norm(q)
    words = [w for w in q.split(' ') if w]
    # 中文长句补充 2-4 字切片，命中别名/描述
    out = set(words)
    for w in words:
        if re.search(r'[\u4e00-\u9fa5]', w):
            for n in (2, 3, 4):
                for i in range(max(0, len(w) - n + 1)):
                    out.add(w[i:i+n])
    return [w for w in out if len(w) >= 2]

def score(item, q, terms):
    hay_title = norm(' '.join(str(item.get(k, '')) for k in ('name', 'id', 'title', 'intent')))
    hay_alias = norm(' '.join(item.get('aliases', []) if isinstance(item.get('aliases'), list) else [item.get('aliases', '')]))
    hay_body = norm(' '.join(str(v) for k, v in item.items() if k not in ('rawCells', 'aliases')))
    s = 0
    if norm(q) and norm(q) in hay_title:
        s += 30
    for t in terms:
        if t in hay_title: s += 8 + len(t)
        if t in hay_alias: s += 6 + len(t)
        if t in hay_body: s += 2 + min(len(t), 4)
    return s

def main():
    args = sys.argv[1:]
    as_json = '--json' in args
    typ = ''
    if '--type' in args:
        i = args.index('--type')
        typ = args[i+1] if i+1 < len(args) else ''
        del args[i:i+2]
    if args and args[0] in ('搜', '搜索', '找', '路由', '查', 'search'):
        args = args[1:]
    q = ' '.join(args).strip()
    if not q:
        print(__doc__ or '用法：python 中文资源路由.py 搜 "中文需求"'); return
    data = load()
    items = []
    for r in data.get('taskRoutes', []):
        items.append({'type': 'task-route', 'title': r.get('intent', ''), 'id': r.get('id', ''),
                      'aliases': r.get('aliases', []), 'desc': '；'.join(r.get('paths', [])),
                      'call': r.get('call', ''), 'paths': r.get('paths', []), 'skills': r.get('skills', []),
                      '_raw': r})
    for s in data.get('skills', []):
        items.append({'type': 'project-skill', 'title': s.get('name', ''), 'id': s.get('id', ''),
                      'aliases': s.get('aliases', []), 'desc': s.get('desc', ''),
                      'call': s.get('call', ''), 'path': s.get('path', '')})
    for s in data.get('platformSkills', []):
        items.append({'type': 'platform-skill', 'title': s.get('name', ''), 'id': s.get('id', ''),
                      'aliases': [s.get('platform', ''), s.get('sub', '')], 'desc': s.get('desc', ''),
                      'call': s.get('call', ''), 'path': s.get('path', '')})
    for o in data.get('openSource', []):
        items.append({'type': 'open-source', 'title': o.get('name', ''), 'id': o.get('name', ''),
                      'aliases': [o.get('section', ''), o.get('stars', ''), o.get('license', '')],
                      'desc': o.get('desc', ''), 'call': o.get('call', ''), 'url': o.get('url', ''),
                      'path': o.get('path', '')})
    for b in data.get('dataBanks', []):
        items.append({'type': 'data-bank', 'title': b.get('name', ''), 'id': b.get('name', ''),
                      'aliases': b.get('tags', []), 'desc': b.get('desc', '') + ' ' + b.get('count', ''),
                      'call': '先看路径：' + b.get('path', ''), 'path': b.get('path', '')})
    terms = tokens(q)
    hits = []
    for it in items:
        if typ and it['type'] != typ:
            continue
        sc = score(it, q, terms)
        if sc > 0:
            hits.append((sc, it))
    hits.sort(key=lambda x: (-x[0], x[1]['type'], x[1]['title']))
    hits = hits[:12]
    if as_json:
        print(json.dumps([{'score': s, **{k: v for k, v in it.items() if k != '_raw'}} for s, it in hits], ensure_ascii=False, indent=1))
        return
    label = {'task-route': '任务路由', 'project-skill': '项目技能', 'platform-skill': '平台技能', 'open-source': '开源候选', 'data-bank': '数据/资料库'}
    print(f'查询：「{q}」 → 命中 {len(hits)} 条（按相关度）')
    if not hits:
        print('没有命中。可换更口语的词，或直接读 资源导航-中文总入口.md。')
        return
    for i, (sc, it) in enumerate(hits, 1):
        print(f'\n{i}. [{label.get(it["type"], it["type"])}] {it["title"]}' + (f'（{it["id"]}）' if it['id'] and it['id'] != it['title'] else ''))
        if it.get('aliases'):
            print('   别名：' + '、'.join(str(a) for a in it['aliases'][:8]))
        if it.get('desc'):
            print('   说明：' + str(it['desc'])[:220])
        if it.get('call'):
            print('   怎么用：' + str(it['call'])[:260])
        if it.get('url'):
            print('   链接：' + str(it['url']))
        if it.get('path'):
            print('   位置：' + str(it['path']))

if __name__ == '__main__':
    main()