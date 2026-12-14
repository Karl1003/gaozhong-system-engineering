# -*- coding: utf-8 -*-
"""化学「节点—边」试点数据表机检闸门。
用法：python check-nodes.py
退出码 0 = 无 FAIL；否则列出 FAIL 项与真实计数。
"""
import sys, re, json, os
from collections import Counter

sys.stdout.reconfigure(encoding='utf-8')
BASE = os.path.dirname(os.path.abspath(__file__))
SUB = {'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9'}
def norm(s):
    if s is None: return ''
    for k,v in SUB.items(): s = s.replace(k,v)
    return re.sub(r'\s+','',s)

def load(name):
    with open(os.path.join(BASE, name), encoding='utf-8') as f:
        return json.load(f)

points = load('points.json')['points']
edges = load('edges.json')['edges']
verifies = load('verifies.json')['verifies']
cards = load('cards.json')['cards']

point_ids = {p['id'] for p in points}
fn2id = {norm(p['attrs']['formula']): p['id'] for p in points}
species_fns = {norm(p['attrs']['formula']) for p in points if p['attrs']['origin'] == 'species'}

fails = []
warns = []

# 1. 每个 point 有 type 与 container
no_type = [p['id'] for p in points if not p.get('type')]
no_container = [p['id'] for p in points if not p.get('container')]
if no_type: fails.append(f'节点缺 type：{len(no_type)} 个 {no_type[:5]}')
if no_container: fails.append(f'节点缺 container：{len(no_container)} 个 {no_container[:5]}')

# 2. 边两端存在（全节点集 = N2 口径；from/to 为节点 id）
def edge_missing(e, fn_set):
    miss = [f for f in e.get('fromFn', []) + e.get('toFn', []) if f not in fn_set]
    return miss

n1_edges = n1_end = 0
for e in edges:
    m = edge_missing(e, species_fns)
    if m: n1_edges += 1; n1_end += len(m)
n2_edges = sum(1 for e in edges if edge_missing(e, fn2id))
if n2_edges: fails.append(f'补衍生态后仍有悬空边：{n2_edges} 条')
bad_id_ref = [e['id'] for e in edges
              if any(i not in point_ids for i in e.get('from', []) + e.get('to', []))]
if bad_id_ref: fails.append(f'边 from/to 指向不存在节点：{bad_id_ref[:5]}')

# 3. 每个 experiment 有 verifies 且指向存在对象
bad_verify = []
for v in verifies:
    if v.get('kind') != 'experiment': continue
    vs = v.get('verifies') or []
    if not vs:
        bad_verify.append((v['id'], '空 verifies')); continue
    for x in vs:
        if x['type'] == 'edge' and x['id'] not in {e['id'] for e in edges}:
            bad_verify.append((v['id'], f"边不存在 {x['id']}"))
        if x['type'] == 'point' and x['id'] not in point_ids:
            bad_verify.append((v['id'], f"节点不存在 {x['id']}"))
if bad_verify: fails.append(f'验证空壳/指向不存在：{bad_verify[:5]}')

# 4. 每张卡可回指 pointId 或 edgeId
bad_card = []
for c in cards:
    pid, eid = c.get('pointId'), c.get('edgeId')
    if not pid and not eid:
        bad_card.append((c['id'], '无 pointId/edgeId')); continue
    if pid and pid not in point_ids: bad_card.append((c['id'], f'pointId 不存在 {pid}'))
    if eid and eid not in {e['id'] for e in edges}: bad_card.append((c['id'], f'edgeId 不存在 {eid}'))
if bad_card: fails.append(f'卡片回指失效：{bad_card[:5]}')

# 5. 孤儿节点（未被任何卡 pointId 引用）
referenced = {c['pointId'] for c in cards if c['pointId']}
orphans = [p['id'] for p in points if p['id'] not in referenced]

# 6. 节点 formula 不重名
name_counter = Counter(norm(p['attrs']['formula']) for p in points)
dup_names = {k: v for k, v in name_counter.items() if v > 1}
if dup_names: fails.append(f'节点 formula 重名：{dup_names}')

# 边 kind / from / to 检查
bad_kind = [e['id'] for e in edges if e.get('kind') != 'reaction']
if bad_kind: fails.append(f'边 kind 非 reaction：{bad_kind[:5]}')
bad_end = [e['id'] for e in edges if not e.get('from') or not e.get('to') or not e.get('fromFn') or not e.get('toFn')]
if bad_end: fails.append(f'边缺 from/to：{bad_end[:5]}')
bad_raw = [e['id'] for e in edges if not e.get('fromRaw') or not e.get('toRaw')]
if bad_raw: fails.append(f'边缺 fromRaw/toRaw 原文：{bad_raw[:5]}')

print('=== 化学节点—边表 机检 ===')
print(f'节点 points: {len(points)}（species {sum(1 for p in points if p["attrs"]["origin"]=="species")}，方程衍生 {sum(1 for p in points if p["attrs"]["origin"]=="equation")}）')
print(f'边 edges: {len(edges)}')
print(f'验证 verifies: {len(verifies)}（experiment {sum(1 for v in verifies if v["kind"]=="experiment")}）')
print(f'卡片 cards: {len(cards)}')
print(f'container 覆盖: {len(points)-len(no_container)}/{len(points)}')
print(f'悬空边 N1（species 节点集）: {n1_edges} 条 / {n1_end} 端点')
print(f'悬空边 N2（补衍生态后）: {n2_edges} 条')
print(f'孤儿节点（未被卡引用）: {len(orphans)}')
print(f'重名 formula: {len(dup_names)}')
if warns:
    print('WARN:')
    for w in warns: print(' -', w)

if fails:
    print('\nFAIL:')
    for f in fails: print(' -', f)
    sys.exit(1)
print('\nPASS：无 FAIL。')
sys.exit(0)
