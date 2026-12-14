# -*- coding: utf-8 -*-
"""化学「节点—边」试点数据表生成脚本（只读输入；产物落本目录）。

容器证据优先级（取不到不编）：
  1) labs.js 卡片 ch（卡内反应直证）
  2) 逻辑地图化学节 md（教材切分的 curated 文本）
  3) textbook-HX.js 节文本（OCR 佐证）
  4) 均无 -> 化学/非必修一/待归册
"""
import sys, re, json, os
from collections import Counter, defaultdict

sys.stdout.reconfigure(encoding='utf-8')

ROOT = r'E:\高中系统工程\学业工作台'
PT = os.path.join(ROOT, r'content\knowledge\periodic-table.json')
TEXTBOOK = os.path.join(ROOT, r'应用\data\subview\textbook-HX.js')
LABS = os.path.join(ROOT, r'应用\data\labs.js')
MAPDIR = os.path.join(ROOT, r'收件箱\20261214-必修一逻辑地图\化学')
OUT = os.path.dirname(os.path.abspath(__file__))

SUB = {'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9'}
def norm(s):
    if s is None: return ''
    for k,v in SUB.items(): s = s.replace(k,v)
    return re.sub(r'\s+', '', s)

# ---------- 载入节点源 ----------
pt = json.load(open(PT, encoding='utf-8'))
elements = pt['elements']
raw_species, raw_equations = [], []
for e in elements:
    for s in e.get('species', []):
        raw_species.append((e['symbol'], s))
    for q in e.get('equations', []):
        raw_equations.append((e['symbol'], q))

# ---------- 教材节文本 ----------
def load_textbook():
    t = open(TEXTBOOK, encoding='utf-8').read()
    i = t.find('{"id"')
    depth=0; j=i
    for k,ch in enumerate(t[i:], start=i):
        if ch=='{': depth+=1
        elif ch=='}':
            depth-=1
            if depth==0: j=k; break
    obj = json.loads(t[i:j+1])
    return [{'title': it['title'], 'text': it.get('text','')} for it in obj['groups'][0]['items']]

textbook_items = load_textbook()
mp = json.load(open(os.path.join(MAPDIR, '目录-化学.json'), encoding='utf-8'))
sections = []
for ch in mp['book']['chapters']:
    for sec in ch['sections']:
        sections.append({'chapter': ch['title'], 'section': sec['title'],
                          'path': '/'.join(sec['path']), 'title': sec['title'].split(' ',1)[-1],
                          'tb': '', 'md': ''})
for it in textbook_items:
    nt = norm(it['title'])
    for s in sections:
        if nt and (nt == norm(s['title']) or norm(s['title']) in nt):
            s['tb'] += '\n' + it['text']

# 逻辑地图节 md
for s in sections:
    for fn in os.listdir(MAPDIR):
        if fn.startswith('节-') and fn.endswith('.md') and norm(s['title']) in norm(fn):
            s['md'] = open(os.path.join(MAPDIR, fn), encoding='utf-8').read()
            break

def section_for_formula(fn):
    """返回 (sec, evidence)；优先 md，其次教材 OCR。"""
    if not fn: return None, None
    for s in sections:
        if fn in norm(s['md']): return s, 'logic-map'
    for s in sections:
        if fn in norm(s['tb']): return s, 'textbook'
    return None, None

# ---------- 实验卡 ----------
def load_labs():
    t = open(LABS, encoding='utf-8').read()
    cards = []
    for m in re.finditer(r"\{ id: '(HX-[^']+)', s: 'HX'([\s\S]*?)\},", t):
        cid = m.group(1); body = m.group(2)
        def grab(name):
            mm = re.search(name + r":\s*'([^']*)'", body)
            return mm.group(1) if mm else ''
        cards.append({'id': cid, 'ch': grab('ch'), 'title': grab('title'),
                      'see': grab('see'), 'why': grab('why'), 'steps': grab('steps')})
    i = t.find('concat('); b = t.find('[', i)
    depth=0; e=b
    for k,ch in enumerate(t[b:], start=b):
        if ch=='[': depth+=1
        elif ch==']':
            depth-=1
            if depth==0: e=k; break
    for x in json.loads(t[b:e+1]):
        cards.append({'id': x['id'], 'ch': x.get('ch',''), 'title': x.get('title',''),
                      'see': x.get('see',''), 'why': x.get('why',''),
                      'steps': ' '.join(x.get('steps', []))})
    return cards

lab_cards = load_labs()
lab_ids = Counter(c['id'] for c in lab_cards)
lab_dup = {k:v for k,v in lab_ids.items() if v>1}

ION_CH = re.compile(r'[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻²³⁴⁵⁶⁷⁸⁹]')
def body_tokens(body_n):
    toks = re.split(r'[^A-Za-z0-9₀-₉²³⁴⁵⁶⁷⁸⁹⁺⁻·()\[\]]+', body_n)
    out = set()
    for tok in toks:
        fn = COEF.sub('', tok)
        if fn and not ION_CH.search(fn): out.add(fn)
    return out

def lab_section_for_formula(fn):
    for c in lab_cards:
        toks = body_tokens(norm(c['ch']+c['title']+c['see']+c['why']+c['steps']))
        if fn and fn in toks:
            mm = re.search(r'第[一二三四]章\s*第[一二三四]节\s*([^·]+)', c['ch'])
            if mm:
                title = mm.group(1).strip()
                for s in sections:
                    if norm(title) in norm(s['title']):
                        return s, c
    return None, None

# ---------- 解析方程 ----------
COEF = re.compile(r'^\d+')
QUAL = re.compile(r'[（(](?:浓|稀|溶液|胶体)[）)]')
def parse_eq(eq):
    s = eq.replace('⇌', '=').strip()
    if '=' not in s: return None
    left, right = s.split('=', 1)
    def side(expr):
        out = []
        for tok in re.split(r'\+', expr):
            if not tok.strip(): continue
            raw = tok.strip().replace('↑','').replace('↓','').strip()
            fn = norm(QUAL.sub('', raw))
            fn = COEF.sub('', fn)
            out.append({'raw': raw, 'fn': fn})
        return out
    return side(left), side(right)

# ---------- 节点去重合并 ----------
draft = {}
species_dup = []
for sym, s in raw_species:
    fn = norm(s['formula'])
    if fn in draft:
        draft[fn]['attrs']['parents'].append(sym)
        species_dup.append({'formula': s['formula'], 'extraParent': sym})
    else:
        draft[fn] = {
            'id': '', 'subject': '化学', 'type': 'substance', 'container': '',
            'name': s['name'], 'def': '',
            'attrs': {'formula': s['formula'], 'category': s.get('category',''),
                      'subtype': s.get('subtype',''), 'sol': s.get('sol',''),
                      'pit': s.get('pit',''), 'parents': [sym], 'origin': 'species'},
            'path': {'up': [], 'down': []},
        }

# ---------- 边解析 ----------
edges_draft = []
eq_dup = []
seen = set()
for sym, q in raw_equations:
    key = norm(q['eq'])
    if key in seen:
        eq_dup.append({'statement': q['eq'], 'extraParent': sym}); continue
    seen.add(key)
    parsed = parse_eq(q['eq'])
    if parsed is None:
        edges_draft.append({'ok': False, 'symbol': sym, 'raw': q, 'fromFn': [], 'toFn': [],
                            'from_raw': [], 'to_raw': []})
        continue
    left, right = parsed
    edges_draft.append({'ok': True, 'symbol': sym, 'raw': q,
                        'fromFn': [x['fn'] for x in left], 'toFn': [x['fn'] for x in right],
                        'from_raw': [x['raw'] for x in left], 'to_raw': [x['raw'] for x in right]})

# ---------- 补方程衍生态（中性分子）----------
node_fns = set(draft.keys())
extra_fns = set()
for e in edges_draft:
    if not e['ok']: continue
    for fn in e['fromFn'] + e['toFn']:
        if fn and fn not in node_fns: extra_fns.add(fn)
for fn in sorted(extra_fns):
    draft[fn] = {
        'id': '', 'subject': '化学', 'type': 'substance', 'container': '',
        'name': fn, 'def': '',
        'attrs': {'formula': fn, 'category': '方程衍生态', 'subtype': '', 'sol': '—',
                  'pit': '', 'parents': [], 'origin': 'equation'},
        'path': {'up': [], 'down': []},
    }

points = list(draft.values())
for i, p in enumerate(points, 1):
    p['id'] = f'P-{i:03d}'
    p['def'] = f"{p['attrs']['category']}·{p['attrs']['subtype']}；{p['attrs']['pit']}".strip('；')
fn2id = {norm(p['attrs']['formula']): p['id'] for p in points}
id2p = {p['id']: p for p in points}

# ---------- 实验卡命中（先算匹配，再定容器）----------
def card_section(card):
    mm = re.search(r'第[一二三四]章\s*第[一二三四]节\s*([^·]+)', card['ch'])
    if not mm: return None
    title = mm.group(1).strip()
    for s in sections:
        if norm(title) in norm(s['title']): return s
    return None

def card_formula_ids(card):
    toks = body_tokens(norm(card['ch']+card['title']+card['see']+card['why']+card['steps']))
    ids = [p['id'] for p in points if norm(p['attrs']['formula']) in toks]
    ids.sort(key=lambda i: len(id2p[i]['attrs']['formula']) <= 1)
    return ids

edges = []
for i, e in enumerate(edges_draft, 1):
    eid = f'E-{i:03d}'
    q = e['raw']
    from_ids = [fn2id[f] for f in e['fromFn'] if f in fn2id]
    to_ids = [fn2id[f] for f in e['toFn'] if f in fn2id]
    edges.append({
        'id': eid, 'subject': '化学', 'kind': 'reaction',
        'from': from_ids, 'to': to_ids,
        'fromRaw': e['from_raw'], 'toRaw': e['to_raw'],
        'fromFn': e['fromFn'], 'toFn': e['toFn'],
        'statement': q['eq'],
        'conditions': {'cond': q.get('cond',''), 'medium': q.get('medium',''),
                       'type': q.get('type',''), 'nature': q.get('nature',''),
                       'pit': q.get('pit','')},
        'attrs': {'ionic': q.get('ionic'), 'ionicWhy': q.get('ionicWhy',''),
                  'originElement': e['symbol'], 'parseOk': e['ok']},
        'path': {'up': from_ids, 'down': to_ids},
        'container': '',
    })

verify_rows = []
pending = []
edge_section, point_section = {}, {}
for c in lab_cards:
    hits = card_formula_ids(c)
    hit_fns = {norm(id2p[h]['attrs']['formula']) for h in hits}
    body = norm(c['why']+c['see']+c['steps'])
    matched_edge, best = None, 0
    for e in edges:
        if not e['attrs']['parseOk']: continue
        score = 0
        ionic = norm(e['attrs']['ionic'])
        if ionic and ionic in body: score += 3
        subset = (e['from'] and e['to'] and set(e['from']) <= set(hits)
                  and set(e['to']) <= set(hits))
        if subset:
            score += 1
            if norm(e['attrs']['originElement']) in hit_fns: score += 1
        if score > best:
            best, matched_edge = score, e['id']
    if best < 1: matched_edge = None
    matched_point = hits[0] if (matched_edge is None and hits) else None
    if matched_edge is None and matched_point is None:
        pending.append({'id': c['id'], 'title': c['title'], 'ch': c['ch'],
                        'why': c['why'], 'see': c['see']})
        continue
    sec = card_section(c)
    if matched_edge and sec: edge_section[matched_edge] = sec['path']
    if matched_point and sec: point_section[matched_point] = sec['path']
    verify_rows.append({'card': c, 'matched_edge': matched_edge, 'matched_point': matched_point})

# ---------- 边 / 节点容器归属 ----------
def textbook_section_for(fns):
    agg = Counter()
    for f in fns:
        for s in sections:
            if f in norm(s['md']): agg[s['path']] += 1
    if agg and agg.most_common(1)[0][1] >= 2:
        return next(s for s in sections if s['path'] == agg.most_common(1)[0][0])
    return None

for e in edges:
    if e['id'] in edge_section:
        e['container'] = edge_section[e['id']]
        e['attrs']['containerEvidence'] = 'labs'
    else:
        e['container'] = '化学/非必修一/待归册'
        e['attrs']['containerEvidence'] = 'none'

for p in points:
    fn = norm(p['attrs']['formula'])
    if p['id'] in point_section:
        p['container'] = point_section[p['id']]
        p['attrs']['containerEvidence'] = 'labs'
    else:
        sec = next((s for s in sections if fn in norm(s['md'])), None)
        p['container'] = sec['path'] if sec else '化学/非必修一/待归册'
        p['attrs']['containerEvidence'] = 'logic-map' if sec else 'none'

# ---------- path 推链 ----------
for e in edges:
    for fid in e['from']:
        for tid in e['to']:
            id2p[fid]['path']['down'].append({'formula': id2p[tid]['attrs']['formula'], 'edgeId': e['id']})
            id2p[tid]['path']['up'].append({'formula': id2p[fid]['attrs']['formula'], 'edgeId': e['id']})
for p in points:
    for side in ('up','down'):
        seen=set(); ded=[]
        for x in p['path'][side]:
            k=(x['formula'],x['edgeId'])
            if k not in seen: seen.add(k); ded.append(x)
        p['path'][side]=ded

verifies, cards = [], []
for vno, row in enumerate(verify_rows, 1):
    c, matched_edge, matched_point = row['card'], row['matched_edge'], row['matched_point']
    vid = f'V-{vno:03d}'
    verifies.append({'id': vid, 'kind': 'experiment',
        'verifies': ([{'type':'edge','id':matched_edge,'basis':'卡片 why/see 与该反应离子式或两端物质一致'}]
                     if matched_edge else
                     [{'type':'point','id':matched_point,'basis':'卡片文本检验该物质的性质或检验方法'}]),
        'result': c['title'], 'source': c['id']})
    cards.append({'id': f'C-{vno:03d}', 'verifyId': vid,
                  'pointId': matched_point, 'edgeId': matched_edge})

# ---------- 统计 ----------
species_pts = [p for p in points if p['attrs']['origin']=='species']
equation_pts = [p for p in points if p['attrs']['origin']=='equation']
species_fns = {norm(p['attrs']['formula']) for p in species_pts}

N1_edges = N1_end = 0
for e in edges:
    if not e['attrs']['parseOk']: continue
    miss = [f for f in e['fromFn']+e['toFn'] if f not in species_fns]
    if miss: N1_edges += 1; N1_end += len(miss)
N2_edges = 0
for e in edges:
    if not e['attrs']['parseOk']: continue
    miss = [f for f in e['fromFn']+e['toFn'] if f not in fn2id]
    if miss: N2_edges += 1

referenced = {c['pointId'] for c in cards if c['pointId']}
orphans = [p['id'] for p in points if p['id'] not in referenced]
orphan_by_edge = [p['id'] for p in points if not any(p['id'] in (e['from']+e['to']) for e in edges)]

cont_dist = Counter(p['container'] for p in points)
cont_non = sorted(p['attrs']['formula'] for p in points if p['container']=='化学/非必修一/待归册')
edge_cont = Counter(e['container'] for e in edges)
name_counter = Counter(norm(p['attrs']['formula']) for p in points)
dup_names = {k:v for k,v in name_counter.items() if v>1}

stats = {
    'raw_species': len(raw_species),
    'raw_equations': len(raw_equations),
    'points_total': len(points),
    'points_species': len(species_pts),
    'points_equation_origin': len(equation_pts),
    'species_dup_groups': len(species_dup),
    'equation_dup_groups': len(eq_dup),
    'edges_total': len(edges),
    'edges_parse_fail': sum(1 for e in edges if not e['attrs']['parseOk']),
    'N1_dangling_edges': N1_edges,
    'N1_dangling_endpoints': N1_end,
    'N2_dangling_edges': N2_edges,
    'orphan_points_card': len(orphans),
    'orphan_points_unreferenced_by_edge': len(orphan_by_edge),
    'verify_attached': len(verifies),
    'verify_pending': len(pending),
    'lab_cards_total': len(lab_cards),
    'lab_dup_ids': lab_dup,
    'duplicate_formula_names': dup_names,
    'container_distribution': dict(cont_dist),
    'edge_container_distribution': dict(edge_cont),
    'non_required_formulas': cont_non,
    'species_dup_detail': species_dup,
    'equation_dup_detail': eq_dup,
}

def dump(name, obj):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)

dump('points.json', {'schema':'workbench/node-edge/v1','subject':'化学','points':points})
dump('edges.json', {'schema':'workbench/node-edge/v1','subject':'化学','edges':edges})
dump('verifies.json', {'schema':'workbench/node-edge/v1','subject':'化学','verifies':verifies})
dump('cards.json', {'schema':'workbench/node-edge/v1','subject':'化学','cards':cards})
with open(os.path.join(OUT,'_stats.json'),'w',encoding='utf-8') as f:
    json.dump(stats, f, ensure_ascii=False, indent=2)

manifest = {
    'schema': 'workbench/intake-manifest/v1',
    'target': 'knowledge',
    'title': '化学「节点—边」试点数据表（必修一口径）',
    'generated': '2026-12-14',
    'basis': '规划/学科知识分级与最小单元-v1.0.md §1、§4、§5、§6',
    'inputs': [
        r'E:\高中系统工程\学业工作台\content\knowledge\periodic-table.json',
        r'E:\高中系统工程\学业工作台\应用\data\sections-content.js',
        r'E:\高中系统工程\学业工作台\应用\data\curriculum.js',
        r'E:\高中系统工程\学业工作台\应用\data\labs.js',
        r'E:\高中系统工程\学业工作台\应用\data\subview\textbook-HX.js',
        r'E:\高中系统工程\学业工作台\收件箱\20261214-必修一逻辑地图\化学\目录-化学.json',
    ],
    'stats': {
        'raw_species': stats['raw_species'],
        'raw_equations': stats['raw_equations'],
        'points_total': stats['points_total'],
        'points_species': stats['points_species'],
        'points_equation_origin': stats['points_equation_origin'],
        'species_dup_groups': stats['species_dup_groups'],
        'equation_dup_groups': stats['equation_dup_groups'],
        'edges_total': stats['edges_total'],
        'N1_dangling_edges': stats['N1_dangling_edges'],
        'N1_dangling_endpoints': stats['N1_dangling_endpoints'],
        'N2_dangling_edges': stats['N2_dangling_edges'],
        'orphan_points_card': stats['orphan_points_card'],
        'orphan_points_unreferenced_by_edge': stats['orphan_points_unreferenced_by_edge'],
        'verify_attached': stats['verify_attached'],
        'verify_pending': stats['verify_pending'],
        'lab_cards_total': stats['lab_cards_total'],
    },
}
dump('manifest.json', manifest)

if pending:
    with open(os.path.join(OUT,'待定验证对象.md'),'w',encoding='utf-8') as f:
        f.write('# 待定验证对象（挂不上节点/边的实验卡）\n\n')
        f.write('依据：卡片 why/see/steps 未匹配到现有节点公式或边离子式；不硬挂、不编引用。\n\n')
        for x in pending:
            f.write(f"## {x['id']} {x['title']}\n\n- 出处：{x['ch']}\n- 现象：{x['see']}\n- 结论：{x['why']}\n\n")

print(json.dumps(stats, ensure_ascii=False, indent=2))
