function logicMetaRow(label, value){
  const v = value && String(value).trim() ? String(value).trim() : '';
  if (!v) return '';
  return `<div class="logic-meta-row"><b>${esc(label)}</b><span>${esc(v)}</span></div>`;
}
function logicCardNode(card, kind){
  return `<details class="logic-card-node">
    <summary><b>${esc(card.name || '未命名卡')}</b>${card.tag ? `<span class="logic-tag">${esc(card.tag)}</span>` : ''}<span class="fold-hint" aria-hidden="true"></span></summary>
    <div class="logic-card-body">
      ${logicMetaRow('是什么', card.what)}
      ${logicMetaRow('怎么做', card.how)}
      ${logicMetaRow('题里怎么用', card.exam)}
      ${logicMetaRow('失效条件', card.fail)}
    </div>
  </details>`;
}
function logicFamilyNode(family, kind){
  const cards = family.cards || [];
  return `<details class="logic-family">
    <summary><b>${esc(family.name || '未命名方法族')}</b><span>${cards.length} 张${kind === 'method' ? '方法卡' : '工作卡'}</span><span class="fold-hint" aria-hidden="true"></span></summary>
    ${family.note ? `<p>${esc(family.note)}</p>` : ''}
    ${cards.length ? `<div class="logic-card-list">${cards.map(card => logicCardNode(card, kind)).join('')}</div>` : '<p class="logic-note">本族暂无卡片。</p>'}
  </details>`;
}
function logicPanelNode(panel, open){
  const cards = (panel.families || []).reduce((n, family) => n + (family.cards || []).length, 0);
  return `<details class="logic-panel"${open ? ' open' : ''} data-panel="${esc(panel.index || '')}">
    <summary><span class="logic-panel-index">${esc(panel.index || '')}</span><b>${esc(panel.name)}</b><em>${(panel.families || []).length} 族 · ${cards} 张${panel.kind === 'method' ? '方法卡' : '工作卡'}</em><span class="fold-hint" aria-hidden="true"></span></summary>
    <p class="logic-panel-lead">${esc(panel.tagline || '')}</p>
    <div class="logic-family-list">${(panel.families || []).map(family => logicFamilyNode(family, panel.kind)).join('')}</div>
  </details>`;
}
function logicChainMapHtml(compact){
  return `<details class="logic-chain"${compact ? '' : ' open'}>
    <summary><b>逻辑链条 × 知识地图</b><span>先看全，再验收；一张图看完三个环节</span><span class="fold-hint" aria-hidden="true"></span></summary>
    <div class="logic-chain-grid">
      <div class="logic-chain-node"><span>01 知识地图</span><b>六科的概念与模型</b><p>数学命题、物理模型、化学守恒、生物层级、语文论证、英语语篇，提供可用的概念与关系。</p></div>
      <div class="logic-chain-arrow" aria-hidden="true">→</div>
      <div class="logic-chain-node is-core"><span>02 逻辑链</span><b>概念 → 判断 → 推理 → 论证</b><p>先钉死概念，再判断关系，再查推理形式，最后用证据验收；谬误表负责排错。</p></div>
      <div class="logic-chain-arrow" aria-hidden="true">→</div>
      <div class="logic-chain-node"><span>03 输出</span><b>解题 / 写作 / 研究</b><p>解题走“解码—结构—表征—回检”；写作走“选择—位体—布局—脉注—举要—验效”；研究走“定题—拆解—找证据—做验证—再迭代”。</p></div>
    </div>
    <div class="logic-chain-base"><b>共同底座</b><span>定义清晰 · 证据可查 · 反例可验 · 边界可说</span></div>
  </details>`;
}
function logicFourLevelHtml(mode){
  const M = DATA.logicMethods || {};
  if(!M.panels || !M.panels.length) return `<div class="card logic-card"><p class="footnote">四级目录数据暂未载入；先构建 content/knowledge/logic-methods.json。</p></div>`;
  const counts = M.counts || {};
  const full = mode === 'full';
  const levels = M.levels || [];
  const dirs = (M.panels || []).map(panel => {
    const n = (panel.families || []).reduce((k, family) => k + (family.cards || []).length, 0);
    return `<button class="logic-dir" type="button" data-action="logic-jump" data-panel="${esc(panel.index || '')}">
      <b>${esc(panel.index || '')} ${esc(panel.name)}</b>
      <span>${(panel.families || []).length} 族 · ${n} 张${panel.kind === 'method' ? '方法卡' : '工作卡'}</span>
      <small>打开这一板块 →</small>
    </button>`;
  }).join('');
  const lvbar = levels.map(x => `<span class="logic-lv">L${x.level} ${esc(x.label)} · ${x.count}${x.level === 1 ? ' 板块' : x.level === 2 ? ' 族' : x.level === 3 ? ' 张' : ' 栏'}</span>`).join('');
  const panels = (M.panels || []).map(panel => logicPanelNode(panel, false)).join('');
  const body = `
    ${logicChainMapHtml(mode !== 'full')}
    <div class="logic-dir-grid">${dirs}</div>
    <div class="logic-legend logic-lvbar">${lvbar}<span>上面是目录，点板块名直达；L1–L4 只是层级图例。</span></div>
    <div class="logic-actions">
      <button class="btn ghost small" data-action="toggle-logic-tree" data-open="1">展开全部层级</button>
      <button class="btn ghost small" data-action="toggle-logic-tree" data-open="0">收起全部层级</button>
      ${mode === 'compact' ? '<button class="btn small" data-action="open-logic-full">在解行相应展开</button>' : ''}
    </div>
    <div class="logic-panels">${panels}</div>
    <div class="logic-legend"><span><b>${counts.methodCards || 0}</b> 张方法卡 = 学科 ${counts.subjectCards || 0} + 通用 ${counts.generalCards || 0}</span><span><b>${counts.workspaceCards || 0}</b> 张工作卡另计，不混入 68</span><span>68 张方法卡四栏齐全</span></div>
    <details class="logic-extra">
      <summary>另两套层级：四层资料目录 / 五级研究图谱（备查，不是本页四级）</summary>
      <p class="logic-note">四层资料目录回答“文件放在哪里”：references 规则与理论、applications 学科应用、sources 原始资料、prints 打印速查。五级研究图谱是另一份 86 节点图谱：L1 总根 → L2 逻辑/思维 → L3 学科 → L4 40 条核心方法 → L5 330 条方法清单。它与本页“7 板块 → 方法族 → 方法卡 → 操作与边界”不是同一套，不能互相替代。</p>
    </details>`;
  // embed：标题与收放交给调用方的 details，本身只出内容
  if (mode === 'embed') return `<div class="logic-embed">${body}</div>`;
  const anchor = (full || mode === 'knowledge') ? ' id="logicFourFull"' : '';
  return `<details class="card logic-card logic-four" data-logic-scope="${esc(mode)}"${anchor}${full ? ' data-logic-full="1" open' : ''}>
    <summary class="logic-head">
      <div>
        <div class="kicker">逻辑 · 四级目录</div>
        <h2>${full ? '逻辑与思维 · 四级目录' : '逻辑与思维 · 四级速览'}</h2>
        <p>一级 7 个板块 → 二级 ${counts.families || 0} 个方法族 → 三级 ${counts.methodCards || 0} 张方法卡（学科 ${counts.subjectCards || 0} + 通用 ${counts.generalCards || 0}）→ 四级 4 栏操作与边界。下面第一排板块按钮点一下就展开对应板块，整块随时可以收起。</p>
      </div>
      <div class="actions"><span class="pill teal">${COUNT.logicPanels} 板块</span><span class="pill blue">${counts.families || 0} 方法族</span><span class="pill amber">${counts.methodCards || 0} 方法卡</span><span class="pill">4 栏边界</span><span class="fold-hint" aria-hidden="true"></span></div>
    </summary>
    ${body}
  </details>`;
}

function openLogicDrawer(){
  const M = DATA.logicMethods || {};
  const c = M.counts || {};
  openDrawer(`
    <button class="close" data-action="close-drawer">关闭</button>
    <div class="kicker">工具 · 逻辑</div>
    <h2>逻辑与思维 · 四级目录</h2>
    <div class="hero-meta"><span class="pill teal">${COUNT.logicPanels} 板块</span><span class="pill">${c.families || 0} 方法族</span><span class="pill blue">${c.methodCards || 0} 方法卡</span><span class="pill amber">4 栏边界</span></div>
    ${logicFourLevelHtml('compact')}
    <div class="actions"><button class="btn" data-action="open-logic-full">在解行相应展开</button><button class="btn ghost" data-action="close-drawer">关闭</button></div>
  `);
}
function openLogicFull(){
  closeDrawer();
  navigate('knowledge');
  setTimeout(() => {
    const el = document.getElementById('logicFourFull');
    if (el) {
      el.querySelectorAll('details.logic-chain').forEach(d => { d.open = true; });
      el.querySelectorAll('details.logic-panel').forEach(d => { d.open = true; });
      el.scrollIntoView({behavior:'smooth', block:'start'});
    }
  }, 120);
}
                       

                       
