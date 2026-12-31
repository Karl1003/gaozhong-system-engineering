export function renderCoverage({ coverageStats, qualityStats, qualityReview }) {
  const coveragePct = coverageStats.authored / coverageStats.total * 100;

  const order = ['语文', '数学', '英语', '物理', '化学', '生物', '未分科'];
  const chips = order.map((s) => {
    const b = coverageStats.bySubject[s] || { total: 0, authored: 0, mustTotal: 0, mustAuthored: 0 };
    if (b.authored === b.total) return `<span class="p2-coverchip is-full">${s} ${b.authored}/${b.total} 全覆盖</span>`;
    const must = b.mustTotal ? `<em>必掌握 ${b.mustAuthored}/${b.mustTotal}</em>` : '';
    return `<span class="p2-coverchip is-must">${s} ${b.authored}/${b.total}${must}</span>`;
  }).join('');
  const coverTail = coverageStats.remaining === 0 ? '七科整科覆盖 · 全库无缺口' : `其余 ${coverageStats.remaining} 条掌握/了解/应用/拓展层由后续接力补齐`;
  const coverageHtml = `<div class="p2-coverbar" id="p2-coverbar" data-cover-total="${coverageStats.total}" data-cover-authored="${coverageStats.authored}" data-must-total="${coverageStats.mustTotal}" data-must-authored="${coverageStats.mustAuthored}">
      <div class="p2-coverbar-head"><b>名师本质句覆盖</b><span><strong>${coverageStats.authored}</strong> / ${coverageStats.total} 条（${coveragePct.toFixed(1)}%）· 必掌握层 <strong>${coverageStats.mustAuthored} / ${coverageStats.mustTotal}</strong> 全覆盖 · ${coverTail}</span></div>
      <div class="p2-coverbar-track"><i style="width:${coveragePct.toFixed(1)}%"></i></div>
      <div class="p2-coverchips">${chips}</div>
      <div class="p2-coverbar-qual" id="p2-qualbar" data-qual-total="${qualityStats.total}" data-qual-unique="${qualityStats.unique}" data-qual-placeholder="${qualityStats.placeholders}" data-qual-unbalanced="${qualityStats.unbalanced}"><b>名师句质量体检</b><span>全检 <strong>${qualityStats.withCore}</strong> / ${qualityStats.total} · 去重 <strong>${qualityStats.unique}</strong> / ${qualityStats.total} · 引号括号配平 <strong>${qualityStats.total - qualityStats.unbalanced}</strong> / ${qualityStats.total} · 占位 <strong>${qualityStats.placeholders}</strong> · ${qualityStats.minLen}–${qualityStats.maxLen} 字（中位 ${qualityStats.medianLen}，均值 ${qualityStats.avgLen}）</span><span class="p2-qual-review">人工审校 <strong>${qualityReview.summary.factChecked}</strong> 条 · 缺陷 <strong>${qualityReview.summary.defects}</strong></span></div>
    </div>`;

  return coverageHtml;
}
