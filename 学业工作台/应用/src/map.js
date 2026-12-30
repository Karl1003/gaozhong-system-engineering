function mapRoot(){ return window.WB_MAP || { subjects: [], counts: {} }; }
function mapSubject(code){ return (mapRoot().subjects || []).find(s => s.code === code) || null; }
function mapMxEsc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function mapBoards(name){
  const all = (typeof DATA !== 'undefined' && DATA.boards && DATA.boards.boards) ? DATA.boards.boards : [];
  return all.filter(b => b.subject === name);
}
function mapBoardCard(name, code){
  const bs = mapBoards(name);
  const chips = bs.length
    ? bs.map(b => `<button class="own-chip sm" data-action="open-board-page" data-id="${mapMxEsc(b.id)}">${mapMxEsc(b.title)}<i>${b.count || 0}</i></button>`).join('')
    : '<span class="own-empty">这一科还没有板块</span>';
  return `<div class="card map-col"><div class="kicker">本科板块 · 直接进入</div><div class="own-boards">${chips}</div><p class="footnote">图和板块是同一批内容的两张脸：图看章节结构，板块看考点与卡。<a href="#subject/${mapMxEsc(code)}">本科：板块 · 逻辑 · 视图 →</a></p></div>`;
}

function mapUnits(text){
  let n = 0;
  for (const ch of String(text == null ? '' : text)) {
    if (/[\u2e80-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/.test(ch)) n += 1;
    else if (/\s/.test(ch)) n += 0.42;
    else n += 0.56;
  }
  return n;
}
function mapFitLines(text, maxUnits, maxLines){
  const s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!s) return [''];
  const out = [];
  let cur = '';
  for (const ch of s) {
    if (mapUnits(cur + ch) > maxUnits && cur) {
      out.push(cur);
      cur = ch;
      if (out.length >= maxLines) break;
    } else cur += ch;
  }
  if (out.length < maxLines && cur) out.push(cur);
  else if (out.length >= maxLines && cur) {
    let last = out[maxLines - 1] + cur;
    while (mapUnits(last + '…') > maxUnits && last.length > 1) last = last.slice(0, -1);
    out[maxLines - 1] = last + '…';
  }
  return out.slice(0, maxLines);
}
function mapText(lines, x, cy, lineH, cls, anchor){
  const n = lines.length;
  return lines.map((line, i) => `<text x="${x}" y="${(cy + (i - (n - 1) / 2) * lineH).toFixed(1)}" class="${cls}" text-anchor="${anchor || 'middle'}" dominant-baseline="middle">${mapMxEsc(line)}</text>`).join('');
}
function mapAttrs(o){
  const a = (o && o.attrs) || '';
  return a ? ' ' + a : '';
}

function mapTreeSvg(rootLabel, items, opts){
  const o = opts || {};
  const W = o.width || (o.compact ? 640 : 780);
  const rootW = o.rootW || (o.compact ? 128 : 164);
  const padX = 14, gap = o.gap || (o.compact ? 34 : 44), trunkX = padX + rootW + gap * 0.42;
  const childX = padX + rootW + gap;
  const childW = W - childX - padX;
  const rootMax = o.rootMax || (o.compact ? 8 : 10);
  const titleMax = o.titleMax || (o.compact ? 14 : 20);
  const rootLines = mapFitLines(rootLabel, rootMax, 3);
  const rootH = Math.max(o.compact ? 44 : 50, rootLines.length * 19 + 20);
  const fsT = o.compact ? 14 : 15, fsS = o.compact ? 11.5 : 12;
  const lhT = o.compact ? 19 : 20, lhS = 16;
  const boxes = [];
  let y = 8;
  items.slice(0, o.max || 14).forEach((it, idx) => {
    const titleLines = mapFitLines(it.label, titleMax, 2);
    const subLines = it.sub ? mapFitLines(it.sub, o.compact ? 22 : 34, 2) : [];
    const h = Math.max(o.compact ? 40 : 44, 14 + titleLines.length * lhT + (subLines.length ? 5 + subLines.length * lhS : 0));
    boxes.push({ it, idx, titleLines, subLines, y, h });
    y += h + 10;
  });
  const H = Math.max(rootH + 24, y + 2);
  const rootY = Math.round((H - rootH) / 2);
  let svg = `<svg class="map-svg map-svg--mind${o.compact ? ' map-svg--compact' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${mapMxEsc(rootLabel)}">`;
  boxes.forEach(b => {
    const mid = b.y + b.h / 2;
    const cy = rootY + rootH / 2;
    svg += `<path class="map-edge" d="M${padX + rootW} ${cy} H${trunkX} V${mid} H${childX}"/>`;
  });
  boxes.forEach(b => {
    const cy = b.y + b.h / 2;
    const clickable = !!(b.it.attrs || b.it.card);
    const action = b.it.card ? `data-action="open-card-page" data-id="${mapMxEsc(b.it.card)}"` : '';
    svg += `<g class="map-node mm-child${clickable ? ' is-click' : ''}"${action ? ' ' + action : ''}${mapAttrs(b.it)} role="${clickable ? 'button' : 'img'}" tabindex="${clickable ? '0' : '-1'}">`;
    svg += `<title>${mapMxEsc(b.it.label + (b.it.sub ? ' · ' + b.it.sub : ''))}</title>`;
    svg += `<rect x="${childX}" y="${b.y}" width="${childW}" height="${b.h}" class="map-box"/>`;
    const contentH = b.titleLines.length * lhT + (b.subLines.length ? 5 + b.subLines.length * lhS : 0);
    let ty = cy - contentH / 2;
    svg += mapText(b.titleLines, childX + childW / 2, ty + b.titleLines.length * lhT / 2, lhT, 'map-t mm-title');
    if (b.subLines.length) {
      const sy = ty + b.titleLines.length * lhT + 5 + b.subLines.length * lhS / 2;
      svg += mapText(b.subLines, childX + childW / 2, sy, lhS, 'mm-sub');
    }
    svg += '</g>';
  });
  svg += `<rect x="${padX}" y="${rootY}" width="${rootW}" height="${rootH}" class="map-box map-box--root"/>`;
  svg += `<g class="mm-root"><title>${mapMxEsc(rootLabel)}</title>${mapText(rootLines, padX + rootW / 2, rootY + rootH / 2, 19, 'map-t map-t--root mm-root-title')}</g>`;
  svg += '</svg>';
  return svg;
}

function mapSectionMindSvg(sec, opts){
  const o = opts || {};
  const compact = !!o.compact;
  const W = o.width || (compact ? 640 : 780);
  const rootW = o.rootW || (compact ? 124 : 152);
  const padX = 14, gap = compact ? 30 : 42, trunkX = padX + rootW + gap * 0.42;
  const groupX = padX + rootW + gap;
  const groupW = W - groupX - padX;
  const fsT = compact ? 12 : 13, fsS = compact ? 11.5 : 12.5;
  const lineH = compact ? 16 : 17, lineHSub = compact ? 14.5 : 15.5;
  const rootLines = mapFitLines(sec.title || '', compact ? 8 : 10, 3);
  const rootH = Math.max(compact ? 44 : 50, rootLines.length * 18 + 20);
  const secKey = String(sec.title || '').replace(/^\d+(\.\d+)*\s*/, '').replace(/\s+/g, '');
  const rawCore = (o.nodes || sec.nodes || []).map(n => {
    const label = String(n.k || n.label || '').trim();
    return { label, note: n.v || '', card: n.card || '' };
  }).filter(n => n.label && n.label.replace(/^\d+(\.\d+)*\s*/, '').replace(/\s+/g, '') !== secKey);
  const seen = new Set();
  const core = [];
  rawCore.forEach(n => { if (!seen.has(n.label)) { seen.add(n.label); core.push(n); } });
  const maxCore = compact ? 8 : 10;
  const coreShown = core.slice(0, maxCore);
  const coreExtra = core.length - coreShown.length;
  const groups = [];

  if (coreShown.length) {
    const cols = 2, innerPad = 12, colGap = 8;
    const nodeW = (groupW - innerPad * 2 - colGap) / cols;
    const labelMax = Math.max(6, Math.floor((nodeW - 14) / (fsS * 0.98)));
    const rows = [];
    for (let i = 0; i < coreShown.length; i += cols) {
      const rowItems = coreShown.slice(i, i + cols).map(n => ({ n, lines: mapFitLines(n.label, labelMax, 2) }));
      const rowH = Math.max(...rowItems.map(x => x.lines.length * lineH + 12));
      rows.push({ items: rowItems, h: rowH });
    }
    let h = 30 + 8;
    rows.forEach(r => { h += r.h + 7; });
    if (coreExtra > 0) h += 18;
    h += 4;
    groups.push({ kind: 'core', title: `核心知识 · ${core.length} 点`, x: groupX, w: groupW, h, rows, nodeW, colGap, innerPad, coreExtra });
  }
  const errors = (sec.errors || []).map(x => String(x || '').trim()).filter(Boolean).slice(0, compact ? 3 : 4);
  if (errors.length) {
    const items = errors.map(e => mapFitLines(e, Math.floor((groupW - 30) / (fsS * 0.98)), 2));
    const h = 30 + 8 + items.reduce((n, lines) => n + lines.length * lineHSub + 8, 0);
    groups.push({ kind: 'exam', title: '易错 · 考法', x: groupX, w: groupW, h, items });
  }
  const linkItems = [];
  if ((sec.up || []).length) linkItems.push('来：' + sec.up[0]);
  if ((sec.down || []).length) linkItems.push('去：' + sec.down[0]);
  if (linkItems.length) {
    const items = linkItems.map(e => mapFitLines(e, Math.floor((groupW - 30) / (fsS * 0.98)), 2));
    const h = 30 + 8 + items.reduce((n, lines) => n + lines.length * lineHSub + 8, 0);
    groups.push({ kind: 'link', title: '前后衔接', x: groupX, w: groupW, h, items });
  }

  let gy = 10;
  groups.forEach(g => { g.y = gy; gy += g.h + 10; });
  if (!groups.length) {
    groups.push({ kind: 'link', title: '这一节暂无节点', x: groupX, w: groupW, h: 46, y: 10, items: [['原文与教材正在补齐。']] });
    gy = 66;
  }
  const H = Math.max(rootH + 28, gy + 0);
  const rootY = Math.round((H - rootH) / 2);
  const rootCY = rootY + rootH / 2;
  let svg = `<svg class="map-svg map-svg--mind map-svg--section${compact ? ' map-svg--compact' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${mapMxEsc(sec.title || '')}">`;
  groups.forEach(g => {
    const cy = g.y + g.h / 2;
    svg += `<path class="map-edge" d="M${padX + rootW} ${rootCY} H${trunkX} V${cy} H${g.x}"/>`;
  });
  groups.forEach(g => {
    svg += `<g class="mm-group mm-group--${g.kind}">`;
    svg += `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="4" class="mm-group-box"/>`;
    svg += `<text x="${g.x + 12}" y="${g.y + 18}" class="mm-group-title">${mapMxEsc(g.title)}</text>`;
    svg += `<line x1="${g.x + 12}" y1="${g.y + 27}" x2="${g.x + g.w - 12}" y2="${g.y + 27}" class="mm-group-rule"/>`;
    if (g.kind === 'core') {
      let ry = g.y + 30 + 4;
      g.rows.forEach(row => {
        row.items.forEach((it, i) => {
          const nx = g.x + g.innerPad + i * (g.nodeW + g.colGap);
          const clickable = !!it.n.card;
          svg += `<g class="mm-node${clickable ? ' map-node is-click' : ''}"${clickable ? ` data-action="open-card-page" data-id="${mapMxEsc(it.n.card)}"` : ''} role="${clickable ? 'button' : 'img'}" tabindex="${clickable ? '0' : '-1'}">`;
          svg += `<title>${mapMxEsc(it.n.label + (it.n.note ? '：' + it.n.note : ''))}</title>`;
          svg += `<rect x="${nx}" y="${ry}" width="${g.nodeW}" height="${row.h}" rx="3" class="mm-node-box"/>`;
          svg += mapText(it.lines, nx + g.nodeW / 2, ry + row.h / 2, lineH, 'mm-node-t');
          svg += '</g>';
        });
        ry += row.h + 7;
      });
      if (g.coreExtra > 0) {
        svg += `<text x="${g.x + g.innerPad}" y="${ry + 10}" class="mm-more">另有 ${g.coreExtra} 个节点，去学科页或教材目录查看</text>`;
      }
    } else {
      let iy = g.y + 30 + 6;
      g.items.forEach(lines => {
        svg += `<circle cx="${g.x + 17}" cy="${iy + 7}" r="2.2" class="mm-dot"/>`;
        svg += mapText(lines, g.x + 26, iy + lines.length * lineHSub / 2, lineHSub, 'mm-item-t', 'start');
        iy += lines.length * lineHSub + 8;
      });
    }
    svg += '</g>';
  });
  svg += `<rect x="${padX}" y="${rootY}" width="${rootW}" height="${rootH}" class="map-box map-box--root"/>`;
  svg += `<g class="mm-root"><title>${mapMxEsc(sec.title || '')}</title>${mapText(rootLines, padX + rootW / 2, rootY + rootH / 2, 18, 'map-t map-t--root mm-root-title')}</g>`;
  svg += '</svg>';
  return svg;
}

function mapWrap(text, per){
  return mapFitLines(text, per, 2);
}

function mapGraph(parentLabel, children, opts){
  const o = opts || {};
  const items = (children || []).map(c => ({
    label: c.label,
    sub: c.badge || '',
    card: c.card || '',
    attrs: c.ci != null ? `data-action="open-map" data-code="${mapMxEsc(o.code || '')}" data-ci="${c.ci}"${c.si != null ? ` data-si="${c.si}"` : ''}` : (c.card ? '' : 'data-action="open-map"')
  }));
  return mapTreeSvg(parentLabel, items, { compact: !!o.compact, width: o.compact ? 640 : 780, rootW: o.compact ? 132 : 166 });
}

function mapCrumb(crumbs){
  return `<div class="map-crumb">${crumbs.map((c, i) => {
    const last = i === crumbs.length - 1;
    const node = last || !c.href
      ? `<span class="crumb-here">${mapMxEsc(c.label)}</span>`
      : `<a href="${c.href}">${mapMxEsc(c.label)}</a>`;
    return i ? `<span class="crumb-sep">›</span>${node}` : node;
  }).join('')}</div>`;
}

function viewMap(){
  const st = (window.__mapState || {});
  const root = mapRoot();
  const counts = root.counts || {};
  const code = st.code || '';
  const subj = code ? mapSubject(code) : null;
  const ci = st.ci != null && st.ci !== '' ? Number(st.ci) : null;
  const si = st.si != null && st.si !== '' ? Number(st.si) : null;
  const chap = subj && ci != null ? subj.chapters[ci] : null;
  const sec = chap && si != null ? chap.sections[si] : null;

  const crumbs = [{ label: '解行相应', href: '#knowledge' }, { label: '逻辑地图', href: '#map' }];
  if (subj) crumbs.push({ label: subj.name, href: '#map/' + subj.code });
  if (chap) crumbs.push({ label: chap.title, href: '#map/' + subj.code + '/' + (ci + 1) });
  if (sec) crumbs.push({ label: sec.title });

  let lead = '', canvas = '', aside = '', extras = '';
  if (!subj) {
    lead = `<div class="page-head"><div><div class="kicker">思维导图 · 第一层</div><h1>必修一 · 六科知识树</h1><p class="sub" data-ex>点学科进册，再进章、节；每一节都有「核心知识—易错考法—前后衔接」导图。</p></div><div class="actions"><span class="pill">${counts.subjects || 0} 学科</span><span class="pill">${counts.chapters || 0} 章</span><span class="pill">${counts.sections || 0} 节</span><span class="pill">${counts.nodes || 0} 节点</span></div></div>`;
    const kids = (root.subjects || []).map(s => {
      const secN = s.chapters.reduce((n, c) => n + c.sections.length, 0);
      const nodeN = s.chapters.reduce((n, c) => n + c.sections.reduce((m, x) => m + (x.nodes || []).length, 0), 0);
      const bN = mapBoards(s.name).length;
      return { label: `${s.name}｜${s.book || '必修一'}`, sub: `${s.chapters.length} 章 · ${secN} 节 · ${nodeN} 节点${bN ? ' · ' + bN + ' 个板块' : ''}`, attrs: `data-action="open-map" data-code="${mapMxEsc(s.code)}"` };
    });
    canvas = mapTreeSvg('必修一 · 六科', kids, { width: 780, rootW: 172, titleMax: 22, max: 8 });
    extras = '<div class="map-entry-grid">' + (root.subjects || []).map(s => {
      const secN = s.chapters.reduce((n, c) => n + c.sections.length, 0);
      const bN = mapBoards(s.name).length;
      return `<button class="card map-entry" type="button" data-action="open-map" data-code="${mapMxEsc(s.code)}"><span class="map-entry-top"><b>${mapMxEsc(s.name)}</b><i>${mapMxEsc(s.book || '必修一')}</i></span><small>${s.chapters.length} 章 · ${secN} 节${bN ? ' · ' + bN + ' 个板块' : ''}</small><span class="map-entry-go">进入导图 →</span></button>`;
    }).join('') + '</div>';
  } else if (!chap) {
    lead = `<div class="page-head"><div><div class="kicker">思维导图 · 第二层 · 册</div><h1>${mapMxEsc(subj.name)}｜${mapMxEsc(subj.book || '必修一')}</h1><p class="sub" data-ex>册图看章；点一章进章图，章图里每一节都带核心考点。</p></div><div class="actions"><span class="pill">${subj.chapters.length} 章</span><span class="pill">${subj.chapters.reduce((n, c) => n + c.sections.length, 0)} 节</span></div></div>`;
    const kids = subj.chapters.map((c, i) => {
      const nodeN = c.sections.reduce((n, x) => n + (x.nodes || []).length, 0);
      return { label: c.title, sub: `${c.sections.length} 节 · ${nodeN} 个节点`, attrs: `data-action="open-map" data-code="${mapMxEsc(subj.code)}" data-ci="${i}"` };
    });
    canvas = mapTreeSvg(subj.book || (subj.name + ' 必修一'), kids, { width: 780, rootW: 164, titleMax: 23 });
    aside = mapBoardCard(subj.name, subj.code);
  } else if (!sec) {
    lead = `<div class="page-head"><div><div class="kicker">思维导图 · 第三层 · 章</div><h1>${mapMxEsc(chap.title)}</h1><p class="sub" data-ex>章图先给每节的核心考点与易错数量；点一节出本节完整导图。</p></div><div class="actions"><span class="pill">${chap.sections.length} 节</span></div></div>`;
    const kids = chap.sections.map((x, i) => {
      const points = (x.nodes || []).map(n => String(n.k || '').replace(/^\d+(\.\d+)*\s*/, '')).filter(Boolean).slice(0, 3).join(' · ');
      const sub = points ? `${points} · 易错${(x.errors || []).length}` : `易错${(x.errors || []).length}`;
      return { label: x.title, sub, attrs: `data-action="open-map" data-code="${mapMxEsc(subj.code)}" data-ci="${ci}" data-si="${i}"` };
    });
    canvas = mapTreeSvg(chap.title, kids, { width: 780, rootW: 164, titleMax: 22 });
  } else {
    const RO = window.WB && window.WB.ReadingOnly;
    const ro = RO ? RO.of(sec.id) : null;
    const roRes = ro ? Object.keys(window.WB_RESOURCES || {}).map(k => window.WB_RESOURCES[k]).filter(r => r && r.sectionId === sec.id) : [];
    const roSub = ro ? '本节仅阅读：先读 ' + ro.count + ' 个节点说明；暂无挂节题，不进入学习运行、不计过关。' : '一张图看全：核心知识、易错考法、前后衔接；不用再翻三段文字。';
    lead = `<div class="page-head"><div><div class="kicker">思维导图 · 第四层 · 节</div><h1>${mapMxEsc(sec.title)} ${ro ? RO.badge(sec.id) : ''}</h1>${ro ? `<p class="footnote map-ro-sub">${roSub}</p>` : `<p class="sub" data-ex>${roSub}</p>`}</div><div class="actions"><a class="btn ghost" href="#subject/${mapMxEsc(subj.code)}">本科板块 · 逻辑 · 视图</a></div></div>`;
    canvas = mapSectionMindSvg(sec, { width: 780, rootW: 156 });
    aside = ro ? `<div class="card map-col map-next"><div class="kicker">读这一节</div>
      <div class="map-next-acts">
        <button class="btn small" data-action="open-kn-sec" data-code="${mapMxEsc(subj.code)}" data-ci="${ci}" data-si="${si}">看本节节点</button>
        ${roRes.length ? `<a class="btn ghost small" href="${mapMxEsc(roRes[0].url)}" target="_blank" rel="noopener">看外部讲解</a>` : ''}
        <button class="btn ghost small" data-nav="knowledge">回解行相应</button>
      </div>
      <p class="footnote">本节仅阅读：先读 ${ro.count} 个节点说明；暂无挂节题，不进入学习运行、不计过关。</p>
    </div>` : `<div class="card map-col map-next"><div class="kicker">学完这一节</div>
      <div class="map-next-acts">
        <button class="btn small" data-action="open-subject" data-subject="${mapMxEsc(subj.code)}">回本科板块</button>
        <button class="btn ghost small" data-nav="practice">去真实题库</button>
        <button class="btn ghost small" data-nav="knowledge">回解行相应</button>
      </div>
      <p class="footnote" data-ex>先合上图复述核心节点，再说出易错点，最后去题库验证。</p>
    </div>`;
  }

  const stage = `<div class="card map-stage">${canvas}</div>`;
  const body = aside
    ? `<div class="map-layout has-aside">${stage}<div class="map-aside">${aside}</div></div>`
    : (extras ? `${stage}${extras}` : stage);

  return `<section class="page map-page">
  ${lead}
  ${mapCrumb(crumbs)}
  ${body}
</section>`;
}