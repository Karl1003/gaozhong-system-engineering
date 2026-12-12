"""页面级 Markdown/LaTeX 渲染：按坐标重建分式、根号、上下标。"""
from __future__ import annotations

import re
import sys
import unicodedata

sys.path.insert(0, r'D:\高中系统工程\python-libs')

MATH_FONT_PREFIX = (
    'E-BX9', 'E-BZ9', 'E-HZ9', 'E-HX9', 'E-XT9', 'E-FZ9', 'E-HY9',
    'O9-', 'O9P', 'Symbol', 'MT-Extra', 'CambriaMath', 'STIX',
    'TimesNewRomanPS-Italic', 'Times-Italic', 'Palatino-Italic',
    'Arial-Italic', 'Helvetica-Oblique', 'Georgia-Italic',
)

GLYPH_MAP = {
    '槡': '√', '瓓': '∁',
    '烄': '{', '烅': '{', '烆': '{', '烌': '}', '烍': '}', '烎': ')',
    '犃': 'A', '犅': 'B', '犆': 'C', '犇': 'D', '犈': 'E', '犉': 'F',
    '犌': 'G', '犎': 'H', '犐': 'I', '犑': 'J', '犓': 'K', '犔': 'L',
    '犕': 'M', '犖': 'N', '犗': 'O', '犘': 'P', '犙': 'Q', '犚': 'R',
    '犛': 'S', '犜': 'T', '犝': 'U', '犞': 'V', '犠': 'W', '犡': 'X',
    '犢': 'Y', '犣': 'Z',
    '犪': 'a', '犫': 'b', '犮': 'c', '犱': 'd', '犲': 'e', '犳': 'f',
    '犵': 'g', '犺': 'h', '犻': 'i', '犼': 'j', '犽': 'k', '犾': 'l',
    '犿': 'm', '狀': 'n', '狆': 'p', '狇': 'q', '狓': 'x', '狔': 'y', '狕': 'z',
}

GREEK = {
    'α': r'\alpha', 'β': r'\beta', 'γ': r'\gamma', 'δ': r'\delta',
    'ε': r'\varepsilon', 'θ': r'\theta', 'λ': r'\lambda', 'μ': r'\mu',
    'π': r'\pi', 'ρ': r'\rho', 'σ': r'\sigma', 'φ': r'\varphi', 'ω': r'\omega',
    'Δ': r'\Delta', 'Ω': r'\Omega', 'Σ': r'\Sigma', 'Φ': r'\Phi',
}

PUNCT_TAIL = ',.;:，。；：、'

MATH_WORDS = {'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'log', 'ln', 'lg',
              'max', 'min', 'lim', 'exp', 'mod', 'arc'}


def is_math_font(font: str) -> bool:
    return font.startswith(MATH_FONT_PREFIX)


def norm_char(ch: str) -> str:
    if ch in GLYPH_MAP:
        return GLYPH_MAP[ch]
    o = ord(ch)
    if ch == '\ue010':
        return '.'
    if ch == '\ue011':
        return '、'
    if ch == '\ue012':
        return ' '
    if ch == '\ue5c6':
        return ''
    if 0xFF01 <= o <= 0xFF5E:
        return chr(o - 0xFEE0)
    if o in (0x3000, 0x00A0):
        return ' '
    if 0xE000 <= o <= 0xF8FF:
        return ''
    if 0x1200 <= o <= 0x139F or 0x2D80 <= o <= 0x2DDF or 0x0530 <= o <= 0x058F:
        return ''
    if 0x02B0 <= o <= 0x02FF:
        return ''
    if ch in '−–—':
        return '-'
    return ch


def math_sym(ch: str) -> str:
    if ch == '×':
        return r'\times'
    if ch == '÷':
        return r'\div'
    if ch == '·':
        return r'\cdot'
    if ch in GREEK:
        return GREEK[ch]
    return ch


def clean_text(s: str) -> str:
    return ''.join(norm_char(c) for c in s)


class Span:
    kind = 'span'
    __slots__ = ('x0', 'y0', 'x1', 'y1', 'base', 'size', 'font', 'text', 'math', 'col')

    def __init__(self, raw):
        self.x0, self.y0, self.x1, self.y1 = raw['bbox']
        self.base = raw['origin'][1]
        self.size = raw['size']
        self.font = raw['font']
        self.text = clean_text(raw['text'])
        self.math = is_math_font(self.font) and not re.fullmatch(r'[\d.,]+', self.text)
        self.col = raw.get('col', 0)


class Frac:
    kind = 'frac'

    def __init__(self, num, den, bbox, col=0):
        self.num, self.den = num, den
        self.x0, self.y0, self.x1, self.y1 = bbox
        self.base = (min(s.base for s in num) + max(s.base for s in den)) / 2
        self.size = max(s.size for s in num + den)
        self.col = col


class Rad:
    kind = 'rad'

    def __init__(self, glyph, inner, bbox):
        self.glyph, self.inner = glyph, inner
        self.x0, self.y0, self.x1, self.y1 = bbox
        self.base = glyph.base
        self.size = glyph.size
        self.col = glyph.col


def collect_chars(page):
    chars = []
    for b in page.get_text('rawdict')['blocks']:
        if b['type'] != 0:
            continue
        for line in b['lines']:
            for s in line['spans']:
                for c in s['chars']:
                    if c['c'].strip() == '':
                        continue
                    chars.append({'bbox': c['bbox'], 'base': c['origin'][1],
                                  'size': s['size'], 'font': s['font'], 'ch': c['c']})
    return chars


def find_gutter(page):
    width = page.rect.width
    if width <= 0:
        return None
    narrow = []
    for b in page.get_text('dict')['blocks']:
        if b['type'] != 0:
            continue
        for line in b['lines']:
            x0, _, x1, _ = line['bbox']
            w = x1 - x0
            if 4 < w < width * 0.55:
                narrow.append((x0, x1))
    if len(narrow) < 8:
        return None
    lo, hi = int(width * 0.30), int(width * 0.72)
    bins = [0] * (int(width) + 2)
    for x0, x1 in narrow:
        for x in range(max(0, int(x0)), min(len(bins), int(x1) + 1)):
            bins[x] += 1
    best, run, start = None, 0, lo
    for x in range(lo, hi):
        if bins[x] <= 1:
            if run == 0:
                start = x
            run += 1
        else:
            if run >= 8 and (best is None or run > best[1] - best[0]):
                best = (start, x)
            run = 0
    if run >= 8 and (best is None or run > best[1] - best[0]):
        best = (start, hi)
    if not best:
        return None
    need = max(3, len(narrow) * 0.2)
    real = [(x0, x1) for x0, x1 in narrow if x1 - x0 > width * 0.15]
    left = sum(1 for x0, x1 in real if x1 <= best[0] + 2)
    right = sum(1 for x0, x1 in real if x0 >= best[1] - 2)
    if left < need or right < need:
        return None
    return (best[0] + best[1]) / 2


def guess_gutter(page):
    width = page.rect.width
    if width <= 0:
        return None
    mid = width / 2
    lines = []
    for b in page.get_text('dict')['blocks']:
        if b['type'] != 0:
            continue
        for line in b['lines']:
            x0, y0, x1, y1 = line['bbox']
            if 0.12 * width < x1 - x0 < 0.55 * width:
                lines.append((x0, y0, x1, y1))
    if len(lines) < 16:
        return None
    left = [l for l in lines if l[2] <= mid + 6]
    right = [l for l in lines if l[0] >= mid - 6]
    if len(left) < 8 or len(right) < 8:
        return None
    if (len(left) + len(right)) / len(lines) < 0.55:
        return None
    ly = (min(l[1] for l in left), max(l[3] for l in left))
    ry = (min(l[1] for l in right), max(l[3] for l in right))
    if ry[0] > ly[1] - 20 or ly[0] > ry[1] - 20:
        return None
    return mid


def assign_col(bbox, gutter):
    x0, x1 = bbox[0], bbox[2]
    if x0 < gutter - 1 and x1 > gutter + 1:
        return 2
    return 0 if x1 <= gutter + 2 else 1


def collect(page):
    gutter = find_gutter(page)
    if gutter is None:
        gutter = guess_gutter(page)
    width = page.rect.width
    spans, rules = [], []
    chars = []
    for b in page.get_text('rawdict')['blocks']:
        if b['type'] != 0:
            continue
        for line in b['lines']:
            lx0, _, lx1, _ = line['bbox']
            if gutter is None:
                col = 0
            elif lx1 - lx0 > width * 0.55:
                col = 2
            else:
                col = 0 if (lx0 + lx1) / 2 < gutter else 1
            for s in line['spans']:
                for c in s['chars']:
                    if c['c'].strip() == '':
                        continue
                    chars.append({'bbox': c['bbox'], 'base': c['origin'][1],
                                  'size': s['size'], 'font': s['font'],
                                  'ch': c['c'], 'col': col})
    if not chars:
        return [], []
    chars.sort(key=lambda c: (c['col'], round(c['base'], 1), c['bbox'][0]))
    cur = None
    for c in chars:
        bbox, base, size, font, ch = c['bbox'], c['base'], c['size'], c['font'], c['ch']
        col = c['col']
        cjk = '\u4e00' <= ch <= '\u9fff'
        if cur and cur['col'] == col and cur['font'] == font and abs(cur['origin'][1] - base) < 0.8 and cjk \
                and '\u4e00' <= cur['text'][-1] <= '\u9fff' \
                and cur['bbox'][2] - size * 0.1 <= bbox[0] <= cur['bbox'][2] + size * 0.25:
            cur['bbox'] = (cur['bbox'][0], min(cur['bbox'][1], bbox[1]),
                           max(cur['bbox'][2], bbox[2]), max(cur['bbox'][3], bbox[3]))
            cur['text'] += ch
            continue
        if cur:
            spans.append(cur)
        cur = {'bbox': bbox, 'origin': (bbox[0], base), 'size': size,
               'font': font, 'text': ch, 'col': col}
    if cur:
        spans.append(cur)
    spans = [Span(s) for s in spans]
    spans = [s for s in spans if s.text]
    for d in page.get_drawings():
        for it in d['items']:
            seg = None
            if it[0] == 'l':
                p1, p2 = it[1], it[2]
                if abs(p1.y - p2.y) <= 0.5 and abs(p1.x - p2.x) > 5:
                    seg = (min(p1.x, p2.x), max(p1.x, p2.x), (p1.y + p2.y) / 2)
            elif it[0] == 're':
                r = it[1]
                if r.height <= 1.2 and r.width > 5:
                    seg = (r.x0, r.x1, (r.y0 + r.y1) / 2)
            if seg is None:
                continue
            col = 0
            if gutter is not None:
                col = assign_col((seg[0], 0, seg[1], 0), gutter)
            rules.append((seg[0], seg[1], seg[2], col))
    return spans, rules


def find_figure_zones(page):
    """识别插图区域：由矢量线簇构成的小块图区，排除栏目装饰边框与整栏大图"""
    W, H = page.rect.width, page.rect.height
    max_w, max_h = W * 0.40, H * 0.30
    rects = []
    for d in page.get_drawings():
        r = d['rect']
        x0, y0 = max(0.0, r.x0), max(0.0, r.y0)
        x1, y1 = min(W, r.x1), min(H, r.y1)
        if x1 - x0 <= 2 or y1 - y0 <= 2:
            continue
        if x1 - x0 > max_w or y1 - y0 > max_h:
            continue
        rects.append([x0, y0, x1, y1])
    changed = True
    while changed:
        changed = False
        for i in range(len(rects)):
            for j in range(i + 1, len(rects)):
                a, b = rects[i], rects[j]
                if not (a[2] < b[0] - 6 or b[2] < a[0] - 6 or a[3] < b[1] - 6 or b[3] < a[1] - 6):
                    rects[i] = [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])]
                    rects.pop(j)
                    changed = True
                    break
            if changed:
                break
    zones = []
    for x0, y0, x1, y1 in rects:
        w, h = x1 - x0, y1 - y0
        if w > max_w or h > max_h or w * h < 2500:
            continue
        zones.append((x0, y0, x1, y1))
    return zones


def drop_figure_labels(spans, zones):
    """剔除图内标注：落在图区、紧邻无文字、且不含汉字的短串"""
    if not zones:
        return [s for s in spans if set(s.text) != {'~'}]
    cjk = [s for s in spans if re.search(r'[\u4e00-\u9fff]', s.text)]
    keep = []
    for s in spans:
        txt = s.text.strip()
        if not txt or set(txt) == {'~'}:
            continue
        cx, cy = (s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2
        inzone = any(z[0] - 14 <= cx <= z[2] + 14 and z[1] - 14 <= cy <= z[3] + 14 for z in zones)
        if inzone and len(txt) <= 4 and not re.search(r'[\u4e00-\u9fff]', txt):
            near = min([1e9] + [min(o.x0 - s.x1, s.x0 - o.x1)
                                for o in cjk if abs(o.base - s.base) <= 3])
            if near > 4:
                continue
        keep.append(s)
    return keep


def find_fractions(spans, rules):
    used, out = set(), []
    spans_sorted = sorted(spans, key=lambda s: s.base)
    sizes = sorted(s.size for s in spans) or [10]
    body = sizes[len(sizes) // 2]
    for rx0, rx1, ry, rcol in rules:
        if rx1 - rx0 < 7 or rx1 - rx0 > 130:
            continue
        num = [s for s in spans_sorted
               if s.col == rcol
               and ry - 20 <= s.base <= ry - 1 and s.x0 >= rx0 - 7 and s.x1 <= rx1 + 7
               and s.size <= body * 1.15]
        den = [s for s in spans_sorted
               if s.col == rcol
               and ry + 1 <= s.base <= ry + 20 and s.x0 >= rx0 - 7 and s.x1 <= rx1 + 7
               and s.size <= body * 1.15]
        if not num or not den:
            continue
        ntxt = ''.join(s.text for s in num)
        dtxt = ''.join(s.text for s in den)
        if not ntxt.strip(PUNCT_TAIL + ' ') or not dtxt.strip(PUNCT_TAIL + ' '):
            continue
        if re.search(r'[\u4e00-\u9fff]', ntxt + dtxt):
            continue
        if '√' in ntxt or '√' in dtxt:
            continue
        if len({round(s.base) for s in num}) > 2 or len({round(s.base) for s in den}) > 2:
            continue
        nx0 = min(s.x0 for s in num + den)
        nx1 = max(s.x1 for s in num + den)
        if nx1 - nx0 > (rx1 - rx0) + 12:
            continue
        # 线必须居中于内容，避免把表格行/正文下划线误判成分式
        if abs((nx0 + nx1) / 2 - (rx0 + rx1) / 2) > 3.5:
            continue
        ytop = min(s.y0 for s in num)
        ybot = max(s.y1 for s in den)
        ids = {id(x) for x in num + den}
        out.append(Frac(num, den, (min(nx0, rx0), ytop, max(nx1, rx1), ybot), rcol))
        used.update(ids)
    return out, used


def find_radicals(spans, rules, used):
    out = []
    for rs in [s for s in spans if '√' in s.text and id(s) not in used]:
        target = rs.y0 + rs.size * 0.18
        bar = None
        best = 1e9
        for rx0, rx1, ry, rcol in rules:
            if rx1 - rx0 <= 6:
                continue
            if rcol != rs.col:
                continue
            if not (rs.x1 - 10 <= rx0 <= rs.x1 + 14):
                continue
            d = abs(ry - target)
            if d < rs.size * 0.45 and d < best:
                best, bar = d, (rx0, rx1, ry)
        if not bar:
            out.append(Rad(rs, [], (rs.x0, rs.y0, rs.x1, rs.y1)))
            used.add(id(rs))
            continue
        inner = [s for s in spans if id(s) not in used and id(s) != id(rs)
                 and bar[0] - 4 <= s.x0 and s.x1 <= bar[1] + 5
                 and s.y0 >= rs.y0 - 2
                 and rs.base - rs.size * 0.35 <= s.base <= rs.base + rs.size * 0.3]
        used.update(id(s) for s in inner)
        used.add(id(rs))
        out.append(Rad(rs, inner,
                       (rs.x0, min([rs.y0] + [s.y0 for s in inner]),
                        max([rs.x1] + [s.x1 for s in inner]),
                        max([rs.y1] + [s.y1 for s in inner]))))
    return out


def group_rows(atoms):
    rows = []  # [base, atoms]
    for s in sorted(atoms, key=lambda s: s.base):
        best, bd = None, 6.5
        for r in rows:
            d = abs(r[0] - s.base)
            if d <= bd:
                best, bd = r, d
        if best is None:
            rows.append([s.base, [s]])
        else:
            best[1].append(s)
    rows.sort(key=lambda r: r[0])
    return [r[1] for r in rows]


def base_of(row):
    body = [a for a in row if a.kind == 'span' and a.size >= max(x.size for x in row) * 0.85]
    if not body:
        body = [a for a in row if a.kind == 'span'] or row
    vals = sorted(a.base for a in body)
    return vals[len(vals) // 2]


def main_size(row):
    sizes = sorted(a.size for a in row if a.kind == 'span' for _ in getattr(a, 'text', '') or 'x')
    if not sizes:
        sizes = sorted(a.size for a in row)
    return sizes[len(sizes) // 2] if sizes else 10.0


def atom_text(a, base, main):
    """把原子（含内部多 span）转成数学串"""
    if a.kind == 'frac':
        return r'\frac{%s}{%s}' % (row_math(a.num, a.base, main), row_math(a.den, a.base, main))
    if a.kind == 'rad':
        return r'\sqrt{%s}' % (row_math(a.inner, a.base, main) if a.inner else '')
    txt = a.text.strip()
    up = base - a.base
    if a.size < main * 0.78 and up > main * 0.18:
        return '^{%s}' % txt
    if a.size < main * 0.78 and up < -main * 0.12:
        return '_{%s}' % txt
    return ''.join(math_sym(c) for c in txt)


def row_math(atoms, base, main):
    atoms = sorted(atoms, key=lambda s: s.x0)
    if not atoms:
        return ''
    bases = sorted(a.base for a in atoms)
    local_base = bases[len(bases) // 2]
    sizes = sorted(a.size for a in atoms)
    local_main = sizes[len(sizes) // 2]
    parts, prev = [], None
    for a in atoms:
        t = atom_text(a, local_base, local_main)
        if prev is not None and a.x0 - prev.x1 > local_main * 0.25 and not t.startswith(('^', '_')):
            parts.append(' ')
        parts.append(t)
        prev = a
    return ''.join(parts)


def render_row(row):
    if not row:
        return '', False
    base = base_of(row)
    main = main_size(row)
    out, in_math, prev = [], False, None
    math_chars = sum(len(getattr(a, 'text', '') or '') for a in row if a.kind == 'span' and a.math)
    total_chars = math_chars + sum(len(a.text) for a in row if a.kind == 'span' and not a.math)

    def close():
        nonlocal in_math
        if in_math:
            out.append('$')
            in_math = False

    for a in sorted(row, key=lambda s: s.x0):
        if a.kind in ('frac', 'rad'):
            if not in_math:
                out.append('$')
                in_math = True
            out.append(atom_text(a, base, main))
            prev = a
            math_chars += 3
            total_chars += 3
            continue
        txt = a.text.strip()
        up = base - a.base
        small = a.size < main * 0.72
        if small and up > main * 0.06:
            if in_math:
                out.append('^{%s}' % ''.join(math_sym(c) for c in txt))
            else:
                out.append('$^{%s}$' % ''.join(math_sym(c) for c in txt))
            prev = a
            continue
        if small and up < -main * 0.1:
            if in_math:
                out.append('_{%s}' % ''.join(math_sym(c) for c in txt))
            else:
                out.append('$_{%s}$' % ''.join(math_sym(c) for c in txt))
            prev = a
            continue
        if not a.math:
            if in_math and re.fullmatch(r'[\d.,;:]+', txt) and prev is not None and a.x0 - prev.x1 < main * 0.12:
                out.append(txt)
                prev = a
                continue
            close()
            if prev is not None and a.x0 - prev.x1 > 0.5 and out and not out[-1].endswith(' '):
                out.append(' ')
            out.append(txt)
            prev = a
            continue
        if re.fullmatch(r'[a-z]{3,}', txt) and txt not in MATH_WORDS:
            close()
            if prev is not None and a.x0 - prev.x1 > 0.5 and out and not out[-1].endswith(' '):
                out.append(' ')
            out.append(txt)
            prev = a
            continue
        up = base - a.base
        if a.size < main * 0.72 and up < -main * 0.1:
            if in_math:
                out.append('_{%s}' % ''.join(math_sym(c) for c in txt))
            else:
                out.append('$_{%s}$' % ''.join(math_sym(c) for c in txt))
            prev = a
            continue
        if not in_math:
            out.append('$')
            in_math = True
        if prev is not None and a.x0 - prev.x1 > main * 0.28 and not out[-1].endswith(' '):
            out.append(' ')
        out.append(''.join(math_sym(c) for c in txt))
        prev = a
    close()
    text = re.sub(r'\s+', ' ', ''.join(out)).strip()
    text = fix_punct(text)
    display = bool(total_chars) and math_chars / total_chars > 0.6 and not re.search(r'[\u4e00-\u9fff]', text)
    return text, display


def fix_punct(text):
    # 空根号吸收紧随的单个字母
    text = re.sub(r'\\sqrt\{\}(\\?[A-Za-z])', r'\\sqrt{\1}', text)
    # 数学环境内首尾空白
    text = re.sub(r'\$\s+', '$', text)
    text = re.sub(r'\s+\$', '$', text)
    # 公式尾部的标点移出数学环境
    text = re.sub(r'\$([,.;:，。；：])\$', r'\1', text)
    text = re.sub(r'([,.;:，。；：])\$', r'$\1', text)
    text = re.sub(r'([,，;；])\s*[,，;；]+', r'\1', text)
    text = re.sub(r'\s+([，。；：、])', r'\1', text)
    if text.count('$') % 2:
        text += '$'
    return text


def merge_orphans(rows, page_size):
    """把只有小字号（上下标）的孤立行并入最近的整行"""
    keep, orphans = [], []
    for row in rows:
        spans = [a for a in row if a.kind == 'span']
        small = spans and all(a.size < page_size * 0.72 for a in spans)
        if small and len(row) <= 3:
            orphans.append(row)
        else:
            keep.append(row)
    for row in orphans:
        base = row[0].base
        x0 = min(a.x0 for a in row)
        x1 = max(a.x1 if hasattr(a, 'x1') else a.x0 for a in row)
        best, bd = None, 14.0
        for k in keep:
            kx0 = min(a.x0 for a in k)
            kx1 = max(a.x1 if hasattr(a, 'x1') else a.x0 for a in k)
            if x1 < kx0 - 6 or x0 > kx1 + 6:
                continue
            d = min(abs(base - a.base) for a in k)
            if d < bd:
                best, bd = k, d
        if best is None:
            keep.append(row)
        else:
            best.extend(row)
    keep.sort(key=lambda r: min(a.base for a in r))
    return keep


def render_page(page) -> list[str]:
    spans, rules = collect(page)
    if not spans:
        return []
    spans = drop_figure_labels(spans, find_figure_zones(page))
    fracs, used = find_fractions(spans, rules)
    rads = find_radicals(spans, rules, used)
    alive = [s for s in spans if id(s) not in used]
    atoms = alive + fracs + rads
    sizes = sorted(s.size for s in spans)
    page_size = sizes[len(sizes) // 2]
    by_col = {}
    for a in atoms:
        by_col.setdefault(getattr(a, 'col', 0), []).append(a)
    rows = []
    for col, items in by_col.items():
        for row in merge_orphans(group_rows(items), page_size):
            rows.append((col, base_of(row), row))
    full = sorted(b for col, b, _ in rows if col == 2)
    def key(item):
        col, b, _ = item
        band = sum(1 for f in full if f < b - 0.5)
        if col == 2:
            band += 0.5
        return (band, 1 if col == 1 else 0, b)
    lines = []
    for col, b, row in sorted(rows, key=key):
        text, display = render_row(row)
        text = text.strip()
        if not text:
            continue
        if display:
            core = text.rstrip('.,;:，。；：')
            tail = text[len(core):]
            core = core.strip().strip('$').strip()
            core = core.replace('$', '')
            if not core:
                continue
            lines.append('$$' + core + '$$' + tail)
        else:
            lines.append(text)
    return lines


if __name__ == '__main__':
    import fitz
    pdf, pno = sys.argv[1], int(sys.argv[2])
    doc = fitz.open(pdf)
    for line in render_page(doc[pno - 1]):
        print(line)
