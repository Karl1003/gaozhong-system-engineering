import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import pagemd, fitz

pdf = sys.argv[1]
pno = int(sys.argv[2])
doc = fitz.open(pdf)
page = doc[pno - 1]
spans, rules = pagemd.collect(page)
fracs, used = pagemd.find_fractions(spans, rules)
rads = pagemd.find_radicals(spans, rules, used)
print('spans', len(spans), 'rules', len(rules), 'fracs', len(fracs), 'rads', len(rads))
for f in fracs:
    print('FRAC', [round(x, 1) for x in (f.x0, f.y0, f.x1, f.y1)], 'base', round(f.base, 1),
          'num=', ''.join(s.text for s in f.num), 'den=', ''.join(s.text for s in f.den))
for r in rads:
    print('RAD', [round(x, 1) for x in (r.x0, r.y0, r.x1, r.y1)], 'inner=',
          ''.join(s.text for s in r.inner))
alive = [s for s in spans if id(s) not in used]
for row in pagemd.group_rows(alive + fracs + rads):
    print('ROW', round(row[0].base, 1), '|', ' + '.join(
        (f'[{a.kind}:{getattr(a, "text", "")}]' if a.kind == 'span' else f'[{a.kind}]') for a in row))
