import json, re
from collections import defaultdict
from pathlib import Path

D = Path(__file__).resolve().parent
d = json.load(open(D / '字体映射原始.json', encoding='utf-8'))

fam = defaultdict(lambda: defaultdict(set))
for k, v in d.items():
    key = re.sub(r'^[A-Z0-9]+\+', '', k)
    key = re.sub(r'-PK[0-9a-f]+$', '', key)
    for c, us in v['codes'].items():
        for u in us:
            fam[key][int(c)].add(u)

print('families', len(fam))
for k, v in sorted(fam.items(), key=lambda x: -len(x[1])):
    lo = [c for c in v if c < 0x80]
    print(f'{k:32s} codes={len(v):5d} low={len(lo):4d}')

# 检出“字母位移”字体：低区码 + 映射到 CJK
print('\n=== letter-shift 检测 ===')
for k, v in fam.items():
    low = {c: us for c, us in v.items() if 0x40 <= c <= 0x7B}
    cjk = [c for c, us in low.items() if all(0x3400 <= u <= 0x9FFF for u in us)]
    if len(cjk) >= 5:
        ok = sum(1 for c in cjk if all(u == ord(chr(c - 1)) for u in low[c]))
        print(f'{k:32s} low={len(low):3d} cjk={len(cjk):3d} rule_ok={ok:3d}')
        sample = sorted(cjk)[:6]
        print('   ', [(hex(c), chr(c - 1), [chr(u) for u in low[c]]) for c in sample])

# 高区 CIS 到 CJK 的可疑项
print('\n=== 高区可疑（>=0x80 且映射到 CJK/私用区）===')
seen = set()
for k, v in fam.items():
    for c, us in v.items():
        if c < 0x80:
            continue
        if all((0x3400 <= u <= 0x9FFF) or (0xE000 <= u <= 0xF8FF) for u in us):
            key = (k, c)
            if key in seen:
                continue
            seen.add(key)
            print(f'{k:28s} {hex(c):8s} -> ' + ' '.join(hex(u) for u in sorted(us)))
