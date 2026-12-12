import re, sys, json, io
from pathlib import Path

sys.path.insert(0, r'D:\高中系统工程\python-libs')
import fitz

PDF_ROOT = Path(__file__).resolve().parents[3] / "料" / "教材资产" / "教材PDF完整版"
OUT = Path(__file__).resolve().parent / "字体映射原始.json"

BFRANGE = re.compile(rb'<([0-9a-fA-F]{4})> <([0-9a-fA-F]{4})> <([0-9a-fA-F]{4,8})>')
BFCHAR = re.compile(rb'<([0-9a-fA-F]{4})> <([0-9a-fA-F]{4,8})>')


def parse_cmap(data):
    codes = {}
    if b'beginbfchar' in data:
        for chunk in re.split(rb'endbfchar', data):
            for m in BFCHAR.finditer(chunk):
                codes[int(m.group(1), 16)] = int(m.group(2), 16)
    if b'beginbfrange' in data:
        for chunk in re.split(rb'endbfrange', data):
            for m in BFRANGE.finditer(chunk):
                lo, hi, dst = (int(m.group(i), 16) for i in (1, 2, 3))
                if hi - lo > 255:
                    continue
                for k, code in enumerate(range(lo, hi + 1)):
                    codes.setdefault(code, dst + k)
    return codes


def font_cmaps(doc):
    out = {}
    for page in doc:
        for f in page.get_fonts(full=True):
            xref, ext, ftype, basefont = f[0], f[1], f[2], f[3]
            if xref in out:
                continue
            obj = doc.xref_object(xref)
            m = re.search(r'/ToUnicode (\d+) 0 R', obj)
            if not m:
                out[xref] = None
                continue
            out[xref] = {'basefont': basefont, 'codes': parse_cmap(doc.xref_stream(int(m.group(1))))}
    return out


def main():
    all_fonts = {}
    for sub in ['数学', '物理', '化学', '生物学', '英语', '语文']:
        d = PDF_ROOT / sub
        if not d.is_dir():
            continue
        for pdf in sorted(d.glob('*.pdf')):
            try:
                doc = fitz.open(pdf)
            except Exception as e:
                print('OPEN FAIL', pdf.name, e)
                continue
            fonts = font_cmaps(doc)
            for xref, info in fonts.items():
                if not info or not info['codes']:
                    continue
                key = info['basefont'].split('+')[-1].rsplit('-Identity', 1)[0]
                key = re.sub(r'\d{4,}$', '', key)
                slot = all_fonts.setdefault(key, {'books': {}, 'codes': {}})
                slot['books'].setdefault(pdf.stem, 0)
                for code, uni in info['codes'].items():
                    slot['codes'].setdefault(str(code), set()).add(uni)
            doc.close()
            print('scanned', sub, pdf.name)
    ser = {}
    for key, v in all_fonts.items():
        ser[key] = {
            'books': list(v['books']),
            'codes': {c: sorted(u) for c, u in v['codes'].items()},
        }
    OUT.write_text(json.dumps(ser, ensure_ascii=False, indent=1), encoding='utf-8')
    print('fonts', len(ser), '->', OUT)


if __name__ == '__main__':
    main()
