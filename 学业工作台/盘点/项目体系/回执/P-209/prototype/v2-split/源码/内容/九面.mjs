export function renderNineFaces({ six, countBySubject, escapeHtml }) {
function gapEssential(s) {
  const gaps = s.gaps || [];
  const answerGap = gaps.find((g) => /answer-solution|empty-node-card/.test(g.kind || ''));
  if ((s.coverage?.gap || 0) > 0) {
    const gapFaces = Object.entries(s.faces).filter(([, f]) => f.status === 'gap').map(([k]) => k);
    return { text: `补九面缺口：${gapFaces.join(' / ')}`, sub: answerGap ? answerGap.detail.slice(0, 56) : `归 ${answerGap?.returnTo || 'P-402'}`, level: 'gap' };
  }
  const qm = s.sectionStats?.questionMap;
  if (s.questionStatus && /隔离区/.test(s.questionStatus)) {
    return { text: '样板题待准入（隔离区）', sub: '归 P-400，本页只读展示，不冒充 active 题', level: 'warn' };
  }
  if (qm && qm.count > 0) {
    const active = qm.byStatus?.active || 0;
    return { text: `本节有题可练：${qm.count} 题（active ${active}）`, sub: '从题目九面卡进入，判卷归 P-203', level: active > 0 ? 'ok' : 'warn' };
  }
  return { text: '九面齐全 · 先用样板题走一遍九面', sub: '无本节题目挂接，待补 question-map', level: 'ok' };
}

const subjectCards = six.subjects.map((s, i) => {
  const ess = gapEssential(s);
  const fc = s.coverage.filled;
  const gc = s.coverage.gap;
  const methodCount = countBySubject[s.subjectName] || 0;
  return `<article class="p2-subject" data-subject="${s.subject}" data-section="${s.sectionId}">
<header class="p2-subject-head"><span class="p2-sname">${escapeHtml(s.subjectName)}</span><span class="p2-code">${escapeHtml(s.sectionId)}</span><span class="p2-coverage ${gc ? 'is-gap' : 'is-ok'}">九面 ${fc}/${fc + gc}</span></header>
<h3 class="p2-stitle">${escapeHtml(s.sectionTitle)}</h3>
<p class="p2-book">${escapeHtml(s.book)} · ${escapeHtml(s.chapter)}</p>
<div class="p2-priority p2-priority--${ess.level}"><span class="p2-priority-k">最该补 1 件事</span><strong>${escapeHtml(ess.text)}</strong><small>${escapeHtml(ess.sub)}</small></div>
<div class="p2-subject-meta"><span>样板题：${escapeHtml(s.questionTitle)}</span><span>考法方法：<b>${methodCount}</b> 条</span></div>
<div class="p2-subject-actions"><button type="button" class="p2-btn p2-btn--primary" data-act="nine" data-subject="${s.subject}">看九面卡</button><button type="button" class="p2-btn" data-act="methods" data-subject="${escapeHtml(s.subjectName)}">刷本节考法</button></div>
</article>`;
}).join('\n');

const ninePanels = six.subjects.map((s) => {
  const active = s.subject === 'SX';
  const faceOrder = six.faceOrder;
  const faceCards = faceOrder.map((name) => {
    const f = s.faces[name] || {};
    if (f.status === 'gap') {
      return `<article class="p2-face is-gap" data-face="${escapeHtml(name)}" data-status="gap"><header><h4>${escapeHtml(name)}</h4><span class="p2-fbadge p2-fbadge--gap">缺口</span></header><p class="p2-fatag">无据不补写</p><p class="p2-fexplain">本面缺来源，按样板数据留空；归 ${escapeHtml((s.gaps || []).find((g) => g.detail && g.detail.includes(name))?.returnTo || 'P-402')}。</p></article>`;
    }
    return `<article class="p2-face" data-face="${escapeHtml(name)}" data-status="${escapeHtml(f.status || 'filled')}"><header><h4>${escapeHtml(name)}</h4><span class="p2-fbadge">${escapeHtml(f.evidenceLevel || 'filled')}</span></header><p class="p2-ftext">${escapeHtml(f.text || '')}</p>${(f.refs || []).length ? `<p class="p2-frefs">来源 ${f.refs.length} 项 · ${escapeHtml(f.refs[0])}</p>` : ''}</article>`;
  }).join('');
  return `<section class="p2-nine-panel" data-nine-panel="${s.subject}"${active ? '' : ' hidden'}>
<div class="p2-nine-head"><div><span class="p2-kicker">${escapeHtml(s.subjectName)} · ${escapeHtml(s.sectionId)}</span><h3>${escapeHtml(s.sectionTitle)}</h3><p class="p2-sub">样板题：${escapeHtml(s.questionTitle)} · 状态：${escapeHtml(s.questionStatus)}</p></div><div class="p2-nine-count"><strong>${s.coverage.filled}/${s.coverage.filled + s.coverage.gap}</strong><span>九面有据</span></div></div>
<div class="p2-face-grid">${faceCards}</div>
<p class="p2-srcline">来源：${escapeHtml(s.questionSource)} · refs ${s.sourceRefs?.length || 0} 项 · ${escapeHtml(s.sourceStatus || '')}</p>
</section>`;
}).join('\n');

const nineTabs = six.subjects.map((s) => `<button type="button" class="p2-tab${s.subject === 'SX' ? ' is-on' : ''}" data-nine-tab="${s.subject}">${escapeHtml(s.subjectName)} <span>${s.sectionId}</span></button>`).join('');
  return { subjectCards, ninePanels, nineTabs };
}
