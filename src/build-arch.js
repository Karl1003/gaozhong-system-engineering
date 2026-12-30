(function () {
  'use strict';

  let lib = null;
  let loading = false;

  function toArray(v) { return Array.isArray(v) ? v : []; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function layerBlock(l) {
    const mods = toArray(l.modules).map((m) => `<li><b>${esc(m.name)}</b><code>${esc(m.path)}</code><span>${esc(m.duty)}</span></li>`).join('');
    const gates = toArray(l.gate).map((g) => `<span class="pill">${esc(g)}</span>`).join('');
    const io = (toArray(l.inputs).length || toArray(l.outputs).length)
      ? `<div class="build-arch-io"><span><b>输入</b>${esc(toArray(l.inputs).join(' · '))}</span><span><b>输出</b>${esc(toArray(l.outputs).join(' · '))}</span></div>`
      : '';
    return `<li class="build-arch-layer"><details open>
      <summary><b>${esc(l.name)}</b>${l.role ? `<em class="build-arch-role">${esc(l.role)}</em>` : ''}<span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="build-arch-layer-body">
        <p class="build-arch-owns">${esc(l.owns || '')}</p>
        ${mods ? `<ul class="build-arch-mods">${mods}</ul>` : ''}
        ${io}
        ${gates ? `<div class="build-arch-gates"><b>层内闸门</b>${gates}</div>` : ''}
        <p class="build-arch-handoff"><b>交接</b>${esc(l.handoff || '')}</p>
      </div>
    </details></li>`;
  }

  function relList(rels, nameOf) {
    return `<ul class="build-arch-rels">${toArray(rels).map((r) => `<li>
      <span class="build-arch-rel-flow"><b>${esc(nameOf[r.from] || r.from)}</b><i aria-hidden="true">→</i><b>${esc(nameOf[r.to] || r.to)}</b><em class="pill">${esc(r.type || '')}</em></span>
      <span class="build-arch-rel-body">传：${esc(r.carries || '')}<br>影响：${esc(r.effect || '')}</span>
    </li>`).join('')}</ul>`;
  }

  function boundaryBlock(bd) {
    if (!bd) return '';
    const env = bd.environment || {};
    return `<div class="build-arch-boundary">
      <div><b>边界内</b>${esc(bd.inside || '')}</div>
      <div><b>边界外</b>${esc(bd.outside || '')}</div>
      <div><b>环境</b><span>提供：${esc(env.provides || '')}</span><span>接收：${esc(env.receives || '')}</span><span>约束：${esc(env.constraints || '')}</span></div>
    </div>`;
  }

  function loopCard(lp) {
    const path = toArray(lp.path).map((p, i) => `${i ? '<i aria-hidden="true">→</i>' : ''}<span>${esc(p)}</span>`).join('');
    const fb = [
      ['传感器', lp.sensor], ['比较基准', lp.reference], ['执行器', lp.effector], ['时滞', lp.delay]
    ].filter((x) => x[1]).map((x) => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('');
    return `<div class="build-arch-loop-card">
      <div class="build-arch-loop-head"><b>${esc(lp.name || '')}</b>${lp.type ? `<em class="pill">${esc(lp.type)}</em>` : ''}<span>触发：${esc(lp.trigger || '')}</span></div>
      <div class="build-arch-chain">${path}</div>
      ${fb ? `<dl class="build-arch-loop-fb">${fb}</dl>` : ''}
      <p class="build-arch-loop-result"><b>结果</b>${esc(lp.result || '')}</p>
      <p class="build-arch-loop-fail"><b>失败路径</b>${esc(lp.fail || '')}</p>
    </div>`;
  }

  function wholeBlock(whole) {
    if (!whole || !whole.name) return '';
    const els = toArray(whole.elements);
    const eMap = {};
    els.forEach((e) => { eMap[e.id] = e.name; });
    const purpose = whole.purpose || {};
    const env = (whole.boundary || {}).environment || {};
    const fn = whole.function || {};
    const cons = whole.constraints || {};
    const ver = whole.verification || {};
    const elHtml = els.map((e) => `<div class="build-arch-wel"><span class="pill blue">${esc(e.class || '')}</span><b>${esc(e.name || '')}</b><p>${esc(e.contribution || '')}</p></div>`).join('');
    const flows = toArray(whole.flows).map((f) => `<li><b>${esc(f.name || '')}</b><span>${esc(f.carrier || '')}</span><em>${esc(f.note || '')}</em></li>`).join('');
    const loops = toArray(whole.loops).map((lp) => `<li><b>${esc(lp.name || '')}</b><span>${esc(lp.cadence || '')} · 归属 ${esc(lp.owner || '')}</span><p>${esc(lp.feedback || '')}；时滞：${esc(lp.delay || '')}</p></li>`).join('');
    const emers = toArray(whole.emergence).map((e) => `<li><b>${esc(e.name || '')}</b>${esc(e.why || '')}<small>检验：${esc(e.test || '')}</small></li>`).join('');
    const trades = toArray(whole.tradeoffs).map((t) => `<li><b>${esc(t.between || '')}</b><span>取舍：${esc(t.choice || '')}</span><span>代价承担：${esc(t.costBearer || '')}</span><span>判据：${esc(t.judge || '')}</span></li>`).join('');
    const resils = toArray(whole.resilience).map((r) => `<li><b>${esc(r.potential || '')}</b><span>${esc(r.carrier || '')}</span><small>检验：${esc(r.check || '')}</small></li>`).join('');
    const cmap = toArray(whole.conceptMap).map((c) => `<span class="build-arch-cmap"><b>${esc(c.concept || '')}</b>${esc(c.landing || '')}</span>`).join('');
    return `<section class="build-arch-whole">
      <div class="build-arch-sys-head"><span class="pill amber">系统总体</span><b>${esc(whole.name)}</b></div>
      <p class="build-arch-def"><b>系统是什么</b>${esc(whole.definition || '')}</p>
      <p class="build-arch-subject"><b>系统主体</b>${esc(whole.subject || '')}</p>
      <p class="build-arch-essence"><b>本质</b>${esc(whole.essence || '')}</p>
      <div class="build-arch-purpose">
        <div><b>为谁</b>${esc(purpose.forWhom || '')}</div>
        <div><b>达成什么</b>${esc(purpose.outcome || '')}</div>
        <div><b>到什么程度算够</b>${esc(purpose.enough || '')}</div>
        <div><b>非目标</b>${esc(purpose.nonGoal || '')}</div>
      </div>
      <p class="build-arch-root"><b>根定义</b>${esc(whole.rootDefinition || '')}</p>
      <div class="build-arch-boundary">
        <div><b>边界内</b>${esc(toArray((whole.boundary || {}).inside).join('；'))}</div>
        <div><b>边界外</b>${esc(toArray((whole.boundary || {}).outside).join('；'))}</div>
        <div><b>环境</b><span>提供：${esc(env.provides || '')}</span><span>接收：${esc(env.receives || '')}</span><span>约束：${esc(env.constraints || '')}</span></div>
      </div>
      <div class="build-arch-wgrid">
        <div><b>结构</b>${esc(whole.structure || '')}</div>
        <div><b>层次</b>${esc(whole.hierarchy || '')}</div>
        <div><b>功能</b>${esc(fn.main || '')}${toArray(fn.sub).length ? `<small>${esc(toArray(fn.sub).join('；'))}</small>` : ''}</div>
        <div><b>行为</b>${esc(whole.behavior || '')}</div>
      </div>
      <div class="build-arch-sub"><b>一级要素</b><div class="build-arch-wels">${elHtml}</div></div>
      <div class="build-arch-sub"><b>要素关系（如何相互影响）</b>${relList(whole.relations, eMap)}</div>
      <div class="build-arch-sub"><b>四类流</b><ul class="build-arch-flows">${flows}</ul></div>
      <div class="build-arch-sub"><b>三层嵌套回路</b><ul class="build-arch-wloops">${loops}</ul></div>
      <div class="build-arch-sub"><b>涌现性质</b><ul class="build-arch-emerge">${emers}</ul></div>
      <div class="build-arch-sub"><b>权衡</b><ul class="build-arch-trades">${trades}</ul></div>
      <div class="build-arch-meta">
        <p><b>瓶颈</b>${esc(whole.bottleneck || '')}</p>
        <p><b>硬约束</b>${esc(toArray(cons.hard).join('；'))}</p>
        <p><b>软约束</b>${esc(toArray(cons.soft).join('；'))}</p>
        <p><b>验证</b>${esc(ver.verification || '')}</p>
        <p><b>确认</b>${esc(ver.validation || '')}</p>
      </div>
      <div class="build-arch-sub"><b>韧性四潜力</b><ul class="build-arch-resil">${resils}</ul></div>
      <p class="build-arch-limit"><b>模型边界与忽略清单</b>${esc(whole.modelLimit || '')}</p>
      <div class="build-arch-sub"><b>系统工程概念落点</b><div class="build-arch-cmaps">${cmap}</div></div>
    </section>`;
  }

  function systemBlock(sys) {
    if (!sys) return '';
    const els = toArray(sys.elements);
    const eMap = {};
    els.forEach((e) => { eMap[e.id] = e.name; });
    const comps = els.map((c) => `<div class="build-arch-comp">
      <div class="build-arch-comp-head"><span class="pill blue">${esc(c.class || '')}</span><b>${esc(c.name || '')}</b></div>
      <p>${esc(c.role || '')}</p>
      <dl class="build-arch-io-list">
        <div><dt>读</dt><dd>${esc(toArray(c.reads).join(' · ') || '—')}</dd></div>
        <div><dt>写</dt><dd>${esc(toArray(c.writes).join(' · ') || '—')}</dd></div>
        ${toArray(c.calls).length ? `<div><dt>调</dt><dd>${esc(toArray(c.calls).join(' · '))}</dd></div>` : ''}
      </dl>
    </div>`).join('');
    const stores = toArray(sys.stores).map((s) => `<li><b>${esc(s.name || '')}</b><span class="pill">${esc(s.mode || '')}</span><em>${esc(s.owner || '')}</em><p>${esc(s.note || '')}</p></li>`).join('');
    const loops = toArray(sys.loops).map(loopCard).join('');
    const sc = sys.scenario || {};
    const steps = toArray(sc.steps).map((s) => `<li>${esc(s)}</li>`).join('');
    const invariants = toArray(sys.invariants).map((r) => `<li>${esc(r)}</li>`).join('');
    const emers = toArray(sys.emergence).map((e) => `<li>${esc(e)}</li>`).join('');
    const trades = toArray(sys.tradeoffs).map((e) => `<li>${esc(e)}</li>`).join('');
    return `<div class="build-arch-system">
      <div class="build-arch-sys-head"><span class="pill amber">子系统</span><b>${esc(sys.kind || '')}</b><span>${esc(sys.metaphor || '')}</span></div>
      <p class="build-arch-what"><b>是什么</b>${esc(sys.what || '')}</p>
      <p class="build-arch-whatsub"><b>本质</b>${esc(sys.essence || '')}</p>
      <div class="build-arch-sys-io"><span><b>功能</b>${esc(sys.function || '')}</span><span><b>输入</b>${esc(sys.input || '')}</span><span><b>输出</b>${esc(sys.output || '')}</span></div>
      ${boundaryBlock(sys.boundary)}
      <div class="build-arch-sub"><b>系统要素 · ${els.length}</b><div class="build-arch-comps">${comps}</div></div>
      ${toArray(sys.relations).length ? `<div class="build-arch-sub"><b>要素关系 · ${toArray(sys.relations).length}（如何相互影响）</b>${relList(sys.relations, eMap)}</div>` : ''}
      <div class="build-arch-sub"><b>状态仓</b><ul class="build-arch-stores">${stores}</ul></div>
      <div class="build-arch-sub"><b>运行回路</b><div class="build-arch-loops">${loops}</div></div>
      ${emers ? `<div class="build-arch-sub"><b>涌现性质</b><ul class="build-arch-emerge">${emers}</ul></div>` : ''}
      ${trades ? `<div class="build-arch-sub"><b>权衡</b><ul class="build-arch-trades">${trades}</ul></div>` : ''}
      <div class="build-arch-scenario"><b>一次运行 · ${esc(sc.title || '')}</b><ol>${steps}</ol><small><b>失败路径</b>${esc(sc.fail || '')}</small></div>
      ${invariants ? `<div class="build-arch-invariants"><b>系统不变量</b><ul>${invariants}</ul></div>` : ''}
    </div>`;
  }

  function integrationBlock(integ) {
    if (!integ || !integ.statement) return '';
    const layers = toArray(integ.layers).map((l) => `<li><b>${esc(l.name)}</b><em>${esc(l.owner || '')}</em><p>${esc(l.what || '')}</p><small>载体：${esc(l.carrier || '')}</small></li>`).join('');
    const dims = toArray(integ.dimensions).map((d) => `<div class="build-arch-int-dim">
      <b>${esc(d.name || '')}</b><p>${esc(d.what || '')}</p>
      <dl><div><dt>载体</dt><dd>${esc(d.carrier || '')}</dd></div><div><dt>机制</dt><dd>${esc(d.mechanism || '')}</dd></div><div><dt>失联表现</dt><dd>${esc(d.failure || '')}</dd></div><div><dt>检验</dt><dd>${esc(d.check || '')}</dd></div></dl>
    </div>`).join('');
    const bridges = toArray(integ.bridges).map((b) => `<div class="build-arch-int-bridge">
      <div class="build-arch-int-head"><span class="pill blue">${esc(b.pair || '')}</span><b>${esc(b.name || '')}</b></div>
      <p><b>载体</b>${esc(b.carrier || '')}</p><p><b>契约</b>${esc(b.contract || '')}</p><p><b>闸门</b>${esc(b.gate || '')}</p><p class="build-arch-hidden"><b>失联</b>${esc(b.failure || '')}</p>
    </div>`).join('');
    const loops = toArray(integ.endToEndLoops).map((lp) => `<div class="build-arch-e2e">
      <div class="build-arch-e2e-head"><b>${esc(lp.name || '')}</b><span>触发：${esc(lp.trigger || '')}</span></div>
      <ol>${toArray(lp.steps).map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      <p><b>输出</b>${esc(lp.output || '')}</p><p><b>不变量</b>${esc(lp.invariant || '')}</p><p class="build-arch-hidden"><b>失败路径</b>${esc(lp.fail || '')}</p>
    </div>`).join('');
    const traces = toArray(integ.traces).map((t) => `<div class="build-arch-trace"><b>${esc(t.title || '')}</b><p class="build-arch-trace-line">${esc(t.oneLine || '')}</p><ol>${toArray(t.steps).map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>`).join('');
    const ids = toArray(integ.identifiers).map((x) => `<li><b>${esc(x.name || '')}</b><span>${esc(x.source || '')}</span><p>${esc(x.rule || '')}</p><small>被用于：${esc(x.usedBy || '')}</small></li>`).join('');
    const anti = toArray(integ.antiPatterns).map((a) => `<li><b>${esc(a.name || '')}</b><span>症状：${esc(a.sign || '')}</span><span>缺环：${esc(a.absence || '')}</span><span>修复：${esc(a.repair || '')}</span></li>`).join('');
    const checks = toArray(integ.checks).map((c) => `<li><b>${esc(c.name || '')}</b><span>${esc(c.how || '')}</span><small>闸门：${esc(c.gate || '')}</small></li>`).join('');
    return `<section class="build-arch-integration">
      <div class="build-arch-sys-head"><span class="pill amber">总系统集成</span><b>三台子系统如何合成一台三位一体的大系统</b></div>
      <p class="build-arch-int-statement">${esc(integ.statement || '')}</p>
      <p class="build-arch-int-whole"><b>整体类型</b>${esc(integ.wholeType || '')}</p>
      <p class="build-arch-int-principle"><b>集成原理</b>${esc(integ.rootPrinciple || '')}</p>
      <div class="build-arch-sub"><b>元架构 · 四层</b><ol class="build-arch-int-layers">${layers}</ol></div>
      <div class="build-arch-sub"><b>七个集成维度（靠什么粘成整体）</b><div class="build-arch-int-dims">${dims}</div></div>
      <div class="build-arch-sub"><b>三对双向桥（接口契约来自 tri-bridge.json）</b><div class="build-arch-int-bridges">${bridges}</div></div>
      <div class="build-arch-sub"><b>三条端到端闭环（跨三台子系统）</b><div class="build-arch-e2es">${loops}</div></div>
      <div class="build-arch-sub"><b>贯穿样例</b>${traces}</div>
      <div class="build-arch-sub"><b>共享身份（同一事物三区同名）</b><ul class="build-arch-int-ids">${ids}</ul></div>
      <div class="build-arch-sub"><b>失联反模式（怎样会退回三张皮）</b><ul class="build-arch-int-anti">${anti}</ul></div>
      <div class="build-arch-sub"><b>整体性检验</b><ul class="build-arch-int-checks">${checks}</ul></div>
      <p class="build-arch-int-summary">${esc(integ.summary || '')}</p>
    </section>`;
  }

  function liveArchBlock(esc) {
    const a = window.WB_ARCH_OVERVIEW;
    if (!a || !a.totals) return '';
    const t = a.totals || {};
    const c = a.completeness || {};
    const r = a.registry || {};
    const p = a.panelSlots || {};
    const ownerNames = a.owners || {};
    const ownerRows = Object.keys(ownerNames).map((k) => {
      const n = ((t.owners || {})[k]) || 0;
      return `<div class="build-arch-live-owner"><b>${esc(ownerNames[k])}</b><span>${n} 项</span><code>${esc(k)}</code></div>`;
    }).join('');
    const kindRows = Object.keys(t.kinds || {}).map((k) => `<span class="pill">${esc(k)} ${t.kinds[k]}</span>`).join('');
    const groups = {};
    toArray(a.modules).forEach((m) => {
      const k = m.owner || 'shared';
      (groups[k] = groups[k] || []).push(m);
    });
    const modList = Object.keys(groups).map((k) => {
      const list = groups[k].map((m) => `<span class="build-arch-live-mod" title="${esc((m.failState || '') + '｜退场：' + (m.retire || ''))}"><b>${esc(m.name || m.id)}</b><code>${esc(m.id)}</code><em>${esc(m.layer || '')} · ${esc(m.version || '')}</em></span>`).join('');
      return `<section class="build-arch-live-group"><h4>${esc(ownerNames[k] || k)} · ${groups[k].length}</h4><div class="build-arch-live-mods">${list}</div></section>`;
    }).join('');
    return `<details class="card build-arch-live" open>
      <summary><b>契约实时架构总览</b><span>${t.modules || 0} 模块 · ${r.views || 0} 视图（静态 ${r.staticViews || 0}）· ${p.groups || 0} 面板槽位 · 契约字段完整度 ${esc(c.coverage || '')}</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="build-arch-live-body">
        <div class="build-arch-live-kpis">
          <div><b>${t.modules || 0}</b><span>契约模块</span></div>
          <div><b>${r.views || 0}</b><span>登记视图</span></div>
          <div><b>${p.groups || 0}</b><span>可编排面板组</span></div>
          <div><b>${c.missing || 0}</b><span>契约字段缺口</span></div>
        </div>
        <div class="build-arch-live-flow">
          <p><b>视图单一源</b><code>contracts/module-contract.json</code><i>→</i><code>build-architecture.mjs</code><i>→</i><code>src/view-registry.js</code><i>→</i><code>modules.index.js · router.js</code></p>
          <p><b>槽位单一源</b><code>contracts/panel-slots.json</code><i>→</i><code>data/panel-slots.js</code><i>→</i><code>dash-layout.js</code></p>
          <p><b>契约结构</b>${kindRows || '<span class="pill">暂无</span>'}</p>
        </div>
        <div class="build-arch-live-owners">${ownerRows}</div>
        <details class="build-arch-live-list">
          <summary>模块契约清单 · ${t.modules || 0} 项（悬停看失败态与退场方式）<span class="fold-hint" aria-hidden="true"></span></summary>
          <div class="build-arch-live-groups">${modList}</div>
        </details>
      </div>
    </details>`;
  }

  function archPanel(esc, data) {
    const arch = data && data.architecture;
    if (!arch) return '';
    const zoneArr = toArray(arch.zones);
    const protocol = arch.protocol || {};
    const pCycle = toArray(protocol.cycle).map((x, i) => `${i ? '<i aria-hidden="true">→</i>' : ''}<span>${esc(x)}</span>`).join('');
    const pRules = toArray(protocol.rules).map((r) => `<li>${esc(r)}</li>`).join('');
    const protocolHtml = (protocol.name || pRules)
      ? `<div class="build-arch-protocol">
          <div class="build-arch-protocol-head"><span class="pill amber">${esc(protocol.name || '运行协议')}</span><span>触发：${esc(protocol.trigger || '')}</span></div>
          ${pCycle ? `<div class="build-arch-chain">${pCycle}</div>` : ''}
          ${pRules ? `<ul>${pRules}</ul>` : ''}
        </div>`
      : '';
    const zones = zoneArr.map((z) => {
      const layers = toArray(z.layers).map(layerBlock).join('');
      const flow = toArray(z.flow).map((f) => `<li><b>${esc(f.step)}</b><span>${esc(f.detail)}</span></li>`).join('');
      const rules = toArray(z.rules).map((r) => `<li>${esc(r)}</li>`).join('');
      const alias = z.alias ? `<span class="pill amber">${esc(z.alias)}</span>` : '';
      const layerCount = toArray(z.layers).length;
      const modCount = toArray(z.layers).reduce((m, l) => m + toArray(l.modules).length, 0);
      const sys = z.system || {};
      const elCount = toArray(sys.elements).length;
      const relCount = toArray(sys.relations).length;
      const loopCount = toArray(sys.loops).length;
      return `<section class="build-arch-zone">
        <div class="build-arch-head"><span class="pill blue">${esc(z.verb || '')}</span><b>${esc(z.name)}</b>${alias}<span class="pill">${elCount} 要素 · ${relCount} 关系 · ${loopCount} 回路 · ${layerCount} 层</span></div>
        <small class="build-arch-question">${esc(z.question || '')}</small>
        <p class="build-arch-mission">${esc(z.mission || z.question || '')}</p>
        ${systemBlock(sys)}
        <details class="build-arch-static">
          <summary><b>静态分层与模块</b><span>${layerCount} 层 · ${modCount} 模块</span><span class="fold-hint" aria-hidden="true"></span></summary>
          <ol class="build-arch-layers">${layers}</ol>
        </details>
        ${flow ? `<div class="build-arch-flow"><b>区内流转</b><ol>${flow}</ol></div>` : ''}
        ${rules ? `<div class="build-arch-rules"><b>区内铁律</b><ul>${rules}</ul></div>` : ''}
      </section>`;
    }).join('');
    const layerCount = zoneArr.reduce((n, z) => n + toArray(z.layers).length, 0);
    const modCount = zoneArr.reduce((n, z) => n + toArray(z.layers).reduce((m, l) => m + toArray(l.modules).length, 0), 0);
    const elCount = zoneArr.reduce((n, z) => n + toArray((z.system || {}).elements).length, 0);
    const relCount = zoneArr.reduce((n, z) => n + toArray((z.system || {}).relations).length, 0);
    const loopCount = zoneArr.reduce((n, z) => n + toArray((z.system || {}).loops).length, 0);
    const shell = arch.shell || {};
    const loop = toArray(arch.loop).map((x) => `<span class="pill">${esc(x)}</span>`).join('');
    const whole = arch.system || {};
    const cmapCount = toArray(whole.conceptMap).length;
    return `<details class="card build-arch">
      <summary><b>三位一体内部架构</b><span>一外壳 + ${zoneArr.length} 台子系统 · ${elCount} 要素 / ${relCount} 关系 / ${loopCount} 回路 / ${layerCount} 层 ${modCount} 模块；${cmapCount} 条系统工程概念落点</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="build-arch-body">
        ${liveArchBlock(esc)}
        <div class="build-arch-shell"><b>${esc(shell.name || '总装壳')}</b><span>${esc(shell.question || '')}</span><p>${esc(toArray(shell.owns).join(' · '))}</p><small>${esc(shell.boundary || '')}</small></div>
        ${wholeBlock(whole)}
        ${integrationBlock(arch.integration)}
        ${protocolHtml}
        <div class="build-arch-grid">${zones}</div>
        <div class="build-arch-loop"><b>闭环</b>${loop}</div>
      </div>
    </details>`;
  }

  function fivePrinciplesPanel(esc, data) {
    const list = data && toArray(data.fivePrinciples);
    if (!list.length) return '';
    const cards = list.map((p) => `<article class="build-principle">
      <div class="build-principle-head"><span class="pill amber">${esc(p.no)}</span><b>${esc(p.name)}</b><em>${esc(p.en)}</em></div>
      <p class="build-principle-goal">${esc(p.goal)}</p>
      <p><b>落点</b>${esc(p.what)}</p>
      <p><b>执行</b>${esc(p.how)}</p>
      <p class="build-principle-fail"><b>失败信号</b>${esc(p.fail)}</p>
      <small>验收：${esc(p.gate)}</small>
    </article>`).join('');
    return `<details class="card build-principles">
      <summary><b>五项原则 · 现行口径</b><span>${list.length} 条 · 目标 → 落点 → 执行 → 失败信号；页面只引用，判据以执行清单与机检为准</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="build-principles-body"><div class="build-principles-grid">${cards}</div></div>
    </details>`;
  }

  function methodLibraryPanel(esc, data) {
    if (!data || !toArray(data.principles).length) return '';
    const path = toArray(data.learningPath).map((s) => `<li><b>${esc(s.step)} · ${esc(s.title)}</b><span>${esc(s.source || '')}</span><em>${esc(s.takeaway || '')}</em></li>`).join('');
    const cards = toArray(data.principles).map((p) => {
      const link = p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.source || '来源')} ↗</a>` : `<span>${esc(p.source || '本工程')}</span>`;
      return `<details class="build-lib-card">
        <summary><span class="pill blue">${esc(p.domain)}</span><b>${esc(p.title)}</b><span class="fold-hint" aria-hidden="true"></span></summary>
        <p>${esc(p.rule || '')}</p>
        <p class="build-lib-apply"><b>本工作台落点：</b>${esc(p.apply || '')}</p>
        <div class="build-lib-foot">${link}<span>验收：${esc(p.gate || '')}</span></div>
      </details>`;
    }).join('');
    return `<details class="card build-lib">
      <summary><b>工程方法库 · ${toArray(data.principles).length} 条原则</b><span>${esc(data.note || '')}</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="build-lib-body">
        <ol class="build-lib-path">${path}</ol>
        <div class="build-lib-grid">${cards}</div>
      </div>
    </details>`;
  }

  function fill() {
    const hostP = document.querySelector('[data-build-principles]');
    const hostA = document.querySelector('[data-build-arch]');
    const hostB = document.querySelector('[data-build-lib]');
    if (!hostP && !hostA && !hostB) return;
    if (!lib) { load(); return; }
    if (hostP) hostP.outerHTML = fivePrinciplesPanel(esc, lib);
    if (hostA) hostA.outerHTML = archPanel(esc, lib);
    if (hostB) hostB.outerHTML = methodLibraryPanel(esc, lib);
  }

  function load() {
    if (lib || loading) return;
    loading = true;
    const s = document.createElement('script');
    s.src = 'data/engineering-library.js?v=' + encodeURIComponent(window.APP_VERSION || '0');
    s.async = true;
    s.onload = function () {
      loading = false;
      lib = window.WB_ENGINEERING_LIBRARY || { architecture: {}, learningPath: [], principles: [], fivePrinciples: [] };
      fill();
    };
    s.onerror = function () { loading = false; };
    document.head.appendChild(s);
  }

  function boot() {
    fill();
    const view = document.getElementById('view');
    if (view && window.MutationObserver) {
      let timer = null;
      new MutationObserver(function () {
        clearTimeout(timer);
        timer = setTimeout(fill, 0);
      }).observe(view, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();