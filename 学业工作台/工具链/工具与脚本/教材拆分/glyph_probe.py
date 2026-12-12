import sys, json, re
from pathlib import Path
sys.path.insert(0, r'D:\高中系统工程\python-libs')
import fitz
from PIL import Image, ImageDraw

PDF_ROOT = Path(__file__).resolve().parents[3] / "料" / "教材资产" / "教材PDF完整版"
WORK = Path(__file__).resolve().parent
TARGETS = [c for c in '槡烄烅烆烌烍烎瓓']


def find_and_crop():
    crops = {}
    books = list((PDF_ROOT / '数学').glob('*.pdf')) + list((PDF_ROOT / '物理').glob('*.pdf')) + list((PDF_ROOT / '化学').glob('*.pdf'))
    for pdf in books:
        if len(crops) == len(TARGETS):
            break
        doc = fitz.open(pdf)
        for page in doc:
            txt = page.get_text('text')
            if not any(t in txt for t in TARGETS if t not in crops):
                continue
            for t in TARGETS:
                if t in crops or t not in txt:
                    continue
                hits = page.search_for(t)
                if not hits:
                    continue
                r = hits[0]
                pad = 1
                clip = fitz.Rect(r.x0 - pad, r.y0 - pad, r.x1 + pad, r.y1 + pad)
                pix = page.get_pixmap(matrix=fitz.Matrix(8, 8), clip=clip)
                img = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
                crops[t] = (img, f'{pdf.stem} p{page.number + 1}')
                break
        doc.close()
    return crops


def contact_sheet(crops):
    cell = 220
    cols = 4
    rows = (len(crops) + cols - 1) // cols
    sheet = Image.new('RGB', (cell * cols, cell * rows), 'white')
    d = ImageDraw.Draw(sheet)
    for i, (t, (img, src)) in enumerate(crops.items()):
        img.thumbnail((cell - 20, cell - 60))
        cx = (i % cols) * cell
        cy = (i // cols) * cell
        sheet.paste(img, (cx + 10, cy + 40))
        d.rectangle([cx, cy, cx + cell - 1, cy + cell - 1], outline='black')
        d.text((cx + 8, cy + 8), f'{i+1}. {t} U+{ord(t):04X}', fill='black')
        d.text((cx + 8, cy + 22), src[:40], fill='gray')
    out = WORK / '_glyph_sheet.png'
    sheet.save(out)
    return out


if __name__ == '__main__':
    crops = find_and_crop()
    print('found', len(crops), list(crops))
    print(contact_sheet(crops))
