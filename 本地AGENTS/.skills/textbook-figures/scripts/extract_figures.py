#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import re, sys
from pathlib import Path
import pymupdf

MIN_AREA=4000; DPI=150; MIN_BYTES=4000

def overlap(a,b): return not (a[2]<=b[0] or a[0]>=b[2] or a[3]<=b[1] or a[1]>=b[3])
def merge(rs):
    ch=True
    while ch:
        ch=False; out=[]
        for r in rs:
            for i,o in enumerate(out):
                if overlap(r,o):
                    out[i]=(min(r[0],o[0]),min(r[1],o[1]),max(r[2],o[2]),max(r[3],o[3])); ch=True; break
            else: out.append(r)
        rs=out
    return rs
def rects(page):
    pw,ph=page.rect.width,page.rect.height; rs=[]
    for info in page.get_image_info(xrefs=True):
        b=info["bbox"]; w,h=b[2]-b[0],b[3]-b[1]
        if w*h>=1600 and not (w>=0.9*pw or h>=0.9*ph or b[0]<-2 or b[1]<-2): rs.append(tuple(b))
    cl=[]
    for dr in page.get_drawings():
        r=dr["rect"]
        if r.width<=0 or r.height<=0: continue
        if r.width>=pw*0.95 and r.height>=ph*0.95: continue
        if r.width*r.height>=MIN_AREA: cl.append((r.x0,r.y0,r.x1,r.y1))
    for c in merge(cl):
        if (c[2]-c[0])*(c[3]-c[1])>=MIN_AREA: rs.append(c)
    return sorted([r for r in merge(rs) if (r[2]-r[0])*(r[3]-r[1])>=1600], key=lambda r:(r[1],r[0]))
def run(pdf, subject, root, book):
    root=Path(root)/subject; slug=re.sub(r"[^0-9A-Za-z一-鿿]+","-",book).strip("-")
    figdir=root/"images"/slug; figdir.mkdir(parents=True,exist_ok=True)
    for old in figdir.glob("*.png"): old.unlink()
    doc=pymupdf.open(pdf); figs={}
    for i,page in enumerate(doc):
        pw,ph=page.rect.width,page.rect.height; lst=[]
        for k,r in enumerate(rects(page),1):
            clip=pymupdf.Rect(max(0,r[0]-2),max(0,r[1]-2),min(pw,r[2]+2),min(ph,r[3]+2))
            if clip.width<24 or clip.height<24: continue
            fn=f"{slug}-p{i+1:03d}-{k}.png"; fp=figdir/fn
            page.get_pixmap(clip=clip,dpi=DPI).save(str(fp))
            if fp.stat().st_size<MIN_BYTES: fp.unlink(); continue
            lst.append(f"images/{slug}/{fn}")
        if lst: figs[i]=lst
    for md in sorted(root.glob("*.md")):
        lines=md.read_text(encoding="utf-8").splitlines()
        out=[]; 
        for l in lines:
            if l.startswith("![图 p."): continue
            out.append(l)
            m=re.match(r"<!-- (?:p\.(\d+)|image-page: (\d+)) -->", l.strip())
            if m:
                pg=int(m.group(1) or m.group(2))
                for rel in figs.get(pg-1,[]): out.append(f"![图 p.{pg}]({rel})")
        md.write_text("\n".join(out)+"\n", encoding="utf-8")
    print(f"{subject}: pages={len(figs)} figs={sum(len(v) for v in figs.values())}")
if __name__=="__main__":
    run(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4])
