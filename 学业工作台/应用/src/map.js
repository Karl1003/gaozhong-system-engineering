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

function mapWrap(text, per){
  const out = [];
  let s = String(text || '').trim();
  if (!s) return out;
  const max = 2;
  while (s.length > per && out.length < max) {
    let cut = s.lastIndexOf(' ', per);
    if (/[\u4e00-\u9fff]/.test(s.slice(0, per))) cut = per;
    else if (cut < per * 0.6) cut = per;
    out.push(s.slice(0, cut));
    s = s.slice(cut).trim();
  }
  if (s) {
    if (out.length < max - 1) out.push(s);
    else out.push(s.length > per ? s.slice(0, per - 1) + '…' : s);
  }
  return out.slice(0, max);
}

function mapGraph(parentLabel, children, opts){
  const o = opts || {};
  const compact = !!o.compact;
  const kids = children.slice(0, 14);
  const cols = kids.length > 4 ? 2 : 1;
  const W = compact ? (cols === 2 ? 680 : 540) : 1020;
  const boxW = compact ? (cols === 2 ? 190 : 232) : 214;
  const boxH = compact ? 44 : 48, gapY = compact ? 10 : 14;
  const boxWp = compact ? (cols === 2 ? 170 : 190) : boxW;
  const rows = Math.ceil(kids.length / cols);
  const H = Math.max(compact ? 150 : 240, rows * (boxH + gapY) + (compact ? 46 : 56));
  const px = 24, cx0 = px + boxWp + (compact ? (cols === 2 ? 42 : 64) : 96);
  const py = Math.round(H / 2 - boxH / 2);
  const colGap = compact && cols === 2 ? 34 : 56;
  const cx = i => cx0 + (i % cols) * (boxW + colGap);
  const cy = i => 28 + Math.floor(i / cols) * (boxH + gapY);
  const lh = compact ? 16 : 15;
  const per = compact ? 11 : 14;
  let svg = `<svg class="map-svg${compact ? ' map-svg--compact' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${mapMxEsc(parentLabel)}">`;
  svg += `<rect x="${px}" y="${py}" width="${boxWp}" height="${boxH}" rx="6" class="map-box map-box--root"/>`;
  mapWrap(parentLabel, compact ? 11 : 12).forEach((line, i, arr) => {
    svg += `<text x="${px + boxWp / 2}" y="${py + boxH / 2 + (i - (arr.length - 1) / 2) * lh + 4}" class="map-t map-t--root">${mapMxEsc(line)}</text>`;
  });
  kids.forEach((k, i) => {
    const x = cx(i), y = cy(i);
    const mx = (px + boxWp + x) / 2;
    svg += `<path class="map-edge" d="M${px + boxWp} ${py + boxH / 2} H${mx} V${y + boxH / 2} H${x}"/>`;
    const nodeHook = k.card
      ? `data-action="open-card-page" data-id="${mapMxEsc(k.card)}"`
      : `data-action="open-map"`;
    svg += `<g class="map-node" ${nodeHook} data-map-node="1" data-code="${mapMxEsc(o.code || '')}" data-ci="${k.ci != null ? k.ci : ''}" data-si="${k.si != null ? k.si : ''}" role="button" tabindex="0">`;
    svg += `<rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="5" class="map-box"/>`;
    mapWrap(k.label, per).forEach((line, li, arr) => {
      svg += `<text x="${x + boxW / 2}" y="${y + boxH / 2 + (li - (arr.length - 1) / 2) * lh + 4}" class="map-t">${mapMxEsc(line)}</text>`;
    });
    if (k.badge) svg += `<text x="${x + boxW - 8}" y="${y - 4}" class="map-badge" text-anchor="end">${mapMxEsc(k.badge)}</text>`;
    svg += '</g>';
  });
  svg += '</svg>';
  return svg;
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
    lead = `<div class="page-head"><div><div class="kicker">逻辑地图 · 第一层</div><h1>必修一 · 六科逻辑地图</h1><p class="sub" data-ex>点学科依次进册、章、节；结构图只放文字节点与连线，不放配图。</p></div><div class="actions"><span class="pill">${counts.subjects || 0} 学科</span><span class="pill">${counts.chapters || 0} 章</span><span class="pill">${counts.sections || 0} 节</span></div></div>`;
    const kids = (root.subjects || []).map(s => ({ label: `${s.name}｜${s.book || '必修一'}`, code: s.code, badge: s.chapters.length + ' 章' }));
    canvas = mapGraph('必修一', kids, { code: '' });
    extras = '<div class="map-entry-grid">' + (root.subjects || []).map(s => {
      const secN = s.chapters.reduce((n, c) => n + c.sections.length, 0);
      const bN = mapBoards(s.name).length;
      return `<button class="card map-entry" type="button" data-action="open-map" data-code="${mapMxEsc(s.code)}"><span class="map-entry-top"><b>${mapMxEsc(s.name)}</b><i>${mapMxEsc(s.book || '必修一')}</i></span><small>${s.chapters.length} 章 · ${secN} 节${bN ? ' · ' + bN + ' 个板块' : ''}</small><span class="map-entry-go">进入地图 →</span></button>`;
    }).join('') + '</div>';
  } else if (!chap) {
    lead = `<div class="page-head"><div><div class="kicker">逻辑地图 · 第二层 · 册</div><h1>${mapMxEsc(subj.name)}｜${mapMxEsc(subj.book || '必修一')}</h1><p class="sub" data-ex>册图看章；点一章进章图。</p></div><div class="actions"><span class="pill">${subj.chapters.length} 章</span><span class="pill">${subj.chapters.reduce((n, c) => n + c.sections.length, 0)} 节</span></div></div>`;
    canvas = mapGraph(subj.book || (subj.name + ' 必修一'), subj.chapters.map((c, i) => ({ label: c.title, ci: i, badge: c.sections.length + ' 节' })), { code: subj.code, compact: true });
    aside = mapBoardCard(subj.name, subj.code);
  } else if (!sec) {
    lead = `<div class="page-head"><div><div class="kicker">逻辑地图 · 第三层 · 章</div><h1>${mapMxEsc(chap.title)}</h1><p class="sub" data-ex>章图看节；点一节出这一节自己的图。</p></div><div class="actions"><span class="pill">${chap.sections.length} 节</span></div></div>`;
    canvas = mapGraph(chap.title, chap.sections.map((x, i) => ({ label: x.title, ci, si: i, badge: x.nodes.length ? x.nodes.length + ' 点' : '' })), { code: subj.code });
  } else {
    lead = `<div class="page-head"><div><div class="kicker">逻辑地图 · 第四层 · 节</div><h1>${mapMxEsc(sec.title)}</h1><p class="sub" data-ex>这一节怎么串起来；右边是它的来路、去向与易错。</p></div><div class="actions"><a class="btn ghost" href="#subject/${subj.code}">本科板块 · 逻辑 · 视图</a></div></div>`;
    const kids = sec.nodes.length ? sec.nodes.map(n => ({ label: n.k })) : [{ label: '这一节还没有结构节点' }];
    canvas = mapGraph(sec.title, kids, { code: subj.code, compact: true });
    const col = (title, arr) => `<div class="card map-col"><div class="kicker">${title}</div>${arr.length ? '<ul class="map-list">' + arr.map(x => `<li>${mapMxEsc(x)}</li>`).join('') + '</ul>' : '<p class="footnote">这一节没写。</p>'}</div>`;
    aside = `${col('上游：从哪来', sec.up)}${col('下游：到哪去', sec.down)}${col('易错点', sec.errors)}`;
  }

  const stage = `<div class="card map-stage">${canvas}</div>`;
  const body = aside
    ? `<div class="map-layout has-aside">${stage}<div class="map-aside">${aside}</div></div>`
    : (extras ? `${stage}${extras}` : stage);

  return `<section class="page map-page">
  ${lead}
  ${mapCrumb(crumbs)}
  ${body}
  <p class="footnote map-footnote" data-ex>四层：学科 ${counts.subjects || 0}｜章 ${counts.chapters || 0}｜节 ${counts.sections || 0}｜节点 ${counts.nodes || 0}。结构图只用节点与连线。</p>
</section>`;
}