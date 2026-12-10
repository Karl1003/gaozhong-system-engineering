#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""LaTeX -> editable Unicode text. No images, no external deps."""
import re

CMD = {
 'cap':'∩','cup':'∪','complement':'∁','exists':'∃','forall':'∀','ge':'≥','geq':'≥','geqslant':'≥',
 'le':'≤','leq':'≤','leqslant':'≤','ne':'≠','neq':'≠','approx':'≈','sim':'∼','cong':'≅',
 'equiv':'≡','in':'∈','notin':'∉','ni':'∋','varnothing':'∅','emptyset':'∅','subseteq':'⊆',
 'supseteq':'⊇','subset':'⊂','supset':'⊃','infty':'∞','partial':'∂','nabla':'∇',
 'times':'×','div':'÷','cdot':'·','pm':'±','mp':'∓','to':'→','rightarrow':'→','longrightarrow':'⟶',
 'leftarrow':'←','Rightarrow':'⇒','Leftarrow':'⇐','Leftrightarrow':'⇔',
 'uparrow':'↑','downarrow':'↓','Delta':'Δ','delta':'δ','mu':'μ','rho':'ρ',
 'lambda':'λ','theta':'θ','alpha':'α','beta':'β','gamma':'γ','sigma':'σ','omega':'ω',
 'sum':'∑','prod':'∏','int':'∫','sqrt':'√','angle':'∠','perp':'⊥','parallel':'∥',
 'therefore':'∴','because':'∵','cdots':'⋯','ldots':'…','vdots':'⋮','ddots':'⋱',
 'gg':'≫','ll':'≪','circ':'∘','bullet':'•','star':'★','prime':'′',
 'xrightarrow':'⟶','mapsto':'↦','oplus':'⊕','otimes':'⊗','land':'∧','lor':'∨','neg':'¬',
 'lceil':'⌈','rceil':'⌉','lfloor':'⌊','rfloor':'⌋','langle':'⟨','rangle':'⟩',
 'mid':'|','vee':'∨','wedge':'∧','not':'¬',
 'qquad':' ','quad':' ', ',':' ', ';':' ', ':':' ', '!':''
}
SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':'⁺','-':'⁻','=':'⁼','(':'⁽',')':'⁾','n':'ⁿ','i':'ⁱ','m':'ᵐ'}
SUB={'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉','+':'₊','-':'₋','=':'₌','(':'₍',')':'₎','a':'ₐ','e':'ₑ','o':'ₒ','x':'ₓ','h':'ₕ','k':'ₖ','l':'ₗ','m':'ₘ','n':'ₙ','p':'ₚ','s':'ₛ','t':'ₜ'}
FAMILY={'text','mathrm','mathbf','mathit','mathsf','operatorname','mbox','hbox','mathcal','mathbb'}
IGNORE={'left','right','displaystyle','textstyle','limits','nolimits','big','Big','bigg','Bigg'}

def grab(s,i):
    if i>=len(s) or s[i]!='{': return '', i
    d=0
    for j in range(i,len(s)):
        if s[j]=='{': d+=1
        elif s[j]=='}':
            d-=1
            if d==0: return s[i+1:j], j+1
    return s[i+1:], len(s)

def script(t,up):
    mp=SUP if up else SUB
    if t and all(ch in mp for ch in t): return ''.join(mp[ch] for ch in t)
    return t

def conv(s):
    o=[]; i=0; n=len(s)
    while i<n:
        c=s[i]
        if c=='\\':
            if i+1>=n: break
            if s[i+1]=='\\':
                o.append('；'); i+=2; continue
            nx=s[i+1]
            m=re.match(r'[A-Za-z]+',s[i+1:])
            if m:
                cmd=m.group(0); i+=1+len(cmd)
                if cmd.startswith('math') or cmd in FAMILY:
                    if i<n and s[i]=='{':
                        t,i=grab(s,i); o.append(conv(t))
                    else: o.append(cmd)
                    continue
                if cmd in ('frac','dfrac','tfrac','cfrac'):
                    if i<n and s[i]=='{': aa,i=grab(s,i)
                    elif i<n: aa=s[i]; i+=1
                    else: aa=''
                    if i<n and s[i]=='{': bb,i=grab(s,i)
                    elif i<n: bb=s[i]; i+=1
                    else: bb=''
                    o.append('('+conv(aa)+')/('+conv(bb)+')'); continue
                if cmd in IGNORE or cmd=='': continue
                if cmd in ('begin','end'):
                    if i<n and s[i]=='{':
                        env,i=grab(s,i)
                        if env in ('cases','array','matrix','aligned','split','gathered'):
                            o.append('{' if cmd=='begin' else '}')
                        elif cmd=='begin': o.append('')
                    continue
                o.append(CMD.get(cmd,cmd)); continue
            i+=1
            if nx=='{': o.append('{'); i+=1; continue
            elif nx=='}': o.append('}'); i+=1; continue
            else: o.append(CMD.get(nx, '%' if nx=='%' else ('$' if nx=='$' else nx)))
            continue
        if c in '^_' and i+1<n:
            if s[i+1]=='{':
                t,j=grab(s,i+1); o.append(script(conv(t),c=='^')); i=j; continue
            if s[i+1]=='\\':
                m=re.match(r'\\([A-Za-z]+)',s[i+1:])
                if m:
                    val=CMD.get(m.group(1),m.group(1)); o.append(script(val,c=='^')); i+=1+len(m.group(0)); continue
            o.append(script(s[i+1],c=='^')); i+=2; continue
        if c=='{':
            o.append('{'); i+=1; continue
        if c=='}':
            o.append('}'); i+=1; continue
        if c=='&':
            o.append('；'); i+=1; continue
        if c=='$':
            o.append('；'); i+=1; continue
        if c=='~': o.append(' '); i+=1; continue
        o.append(c); i+=1
    return ''.join(o)

def latex_to_text(s):
    if not s: return ''
    out=[]; last=0
    for m in re.finditer(r'\$([^$]*)\$',s,re.S):
        out.append(conv(s[last:m.start()])); out.append(conv(m.group(1))); last=m.end()
    out.append(conv(s[last:]))
    t=''.join(out)
    t=re.sub(r'[ \\t]{2,}',' ',t)
    return t.strip()
