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

  function layerBlock(l, idx) {
    const mods = toArray(l.modules).map((m) => `<li><b>${esc(m.name)}</b><code>${esc(m.path)}</code><span>${esc(m.duty)}</span></li>`).join('');
    const gates = toArray(l.gate).map((g) => `<span class="pill">${esc(g)}</span>`).join('');
    const io = (toArray(l.inputs).length || toArray(l.outputs).length)
      ? `<div class="build-arch-io"><span><b>输入</b>${esc(toArray(l.inputs).join(' · '))}</span><span><b>输出</b>${esc(toArray(l.outputs).join(' · '))}</span></div>`
      : '';
    return `<li class="build-arch-layer"><details open>
      <summary><span class="build-arch-no">${idx + 1}</span><b>${esc(l.name)}</b>${l.role ? `<em class="build-arch-role">${esc(l.role)}</em>` : ''}<span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="build-arch-layer-body">
        <p class="build-arch-owns">${esc(l.owns || '')}</p>
        ${mods ? `<ul class="build-arch-mods">${mods}</ul>` : ''}
        ${io}
        ${gates ? `<div class="build-arch-gates"><b>层内闸门</b>${gates}</div>` : ''}
        <p class="build-arch-handoff"><b>交接</b>${esc(l.handoff || '')}</p>
      </div>
    </details></li>`;
  }

  function systemBlock(sys) {
    if (!sys) return '';
    const comps = toArray(sys.components).map((c) => `<div class="build-arch-comp">
      <div class="build-arch-comp-head"><span class="pill blue">${esc(c.type || '')}</span><b>${esc(c.name || '')}</b></div>
      <p>${esc(c.role || '')}</p>
      <dl class="build-arch-io-list">
        <div><dt>读</dt><dd>${esc(toArray(c.reads).join(' · ') || '—')}</dd></div>
        <div><dt>写</dt><dd>${esc(toArray(c.writes).join(' · ') || '—')}</dd></div>
        ${toArray(c.calls).length ? `<div><dt>调</dt><dd>${esc(toArray(c.calls).join(' · '))}</dd></div>` : ''}
      </dl>
    </div>`).join('');
    const stores = toArray(sys.stores).map((s) => `<li><b>${esc(s.name || '')}</b><span class="pill">${esc(s.mode || '')}</span><em>${esc(s.owner || '')}</em><p>${esc(s.note || '')}</p></li>`).join('');
    const loops = toArray(sys.loops).map((lp) => {
      const path = toArray(lp.path).map((p, i) => `${i ? '<i aria-hidden="true">→</i>' : ''}<span>${esc(p)}</span>`).join('');
      return `<div class="build-arch-loop-card">
        <div class="build-arch-loop-head"><b>${esc(lp.name || '')}</b><span>触发：${esc(lp.trigger || '')}</span></div>
        <div class="build-arch-chain">${path}</div>
        <p class="build-arch-loop-result"><b>结果</b>${esc(lp.result || '')}</p>
        <p class="build-arch-loop-fail"><b>失败路径</b>${esc(lp.fail || '')}</p>
      </div>`;
    }).join('');
    const sc = sys.scenario || {};
    const steps = toArray(sc.steps).map((s) => `<li>${esc(s)}</li>`).join('');
    const invariants = toArray(sys.invariants).map((r) => `<li>${esc(r)}</li>`).join('');
    return `<div class="build-arch-system">
      <div class="build-arch-sys-head"><span class="pill amber">运行系统</span><b>${esc(sys.kind || '')}</b><span>${esc(sys.metaphor || '')}</span></div>
      <div class="build-arch-sys-io"><span><b>输入</b>${esc(sys.input || '')}</span><span><b>输出</b>${esc(sys.output || '')}</span></div>
      <div class="build-arch-sub"><b>系统组件</b><div class="build-arch-comps">${comps}</div></div>
      <div class="build-arch-sub"><b>状态仓</b><ul class="build-arch-stores">${stores}</ul></div>
      <div class="build-arch-sub"><b>运行回路</b><div class="build-arch-loops">${loops}</div></div>
      <div class="build-arch-scenario"><b>一次运行 · ${esc(sc.title || '')}</b><ol>${steps}</ol><small><b>失败路径</b>${esc(sc.fail || '')}</small></div>
      ${invariants ? `<div class="build-arch-invariants"><b>系统不变量</b><ul>${invariants}</ul></div>` : ''}
    </div>`;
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
      const compCount = toArray(sys.components).length;
      const loopCount = toArray(sys.loops).length;
      return `<section class="build-arch-zone">
        <div class="build-arch-head"><span class="pill blue">${esc(z.verb || '')}</span><b>${esc(z.name)}</b>${alias}<span class="pill">${compCount} 组件 · ${loopCount} 回路 · ${layerCount} 层</span></div>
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
    const compCount = zoneArr.reduce((n, z) => n + toArray((z.system || {}).components).length, 0);
    const loopCount = zoneArr.reduce((n, z) => n + toArray((z.system || {}).loops).length, 0);
    const shell = arch.shell || {};
    const loop = toArray(arch.loop).map((x) => `<span class="pill">${esc(x)}</span>`).join('');
    return `<details class="card build-arch" open>
      <summary><b>三位一体内部架构</b><span>一外壳 + ${zoneArr.length} 区 · ${compCount} 组件 / ${loopCount} 回路 / ${layerCount} 层 ${modCount} 模块；先看每区运行系统（组件、状态仓、回路、一次运行、失败路径），再展开静态分层</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="build-arch-body">
        <div class="build-arch-shell"><b>${esc(shell.name || '总装壳')}</b><span>${esc(shell.question || '')}</span><p>${esc(toArray(shell.owns).join(' · '))}</p><small>${esc(shell.boundary || '')}</small></div>
        ${protocolHtml}
        <div class="build-arch-grid">${zones}</div>
        <div class="build-arch-loop"><b>闭环</b>${loop}</div>
      </div>
    </details>`;
  }

  function methodLibraryPanel(esc, data) {
    if (!data || !toArray(data.principles).length) return '';
    const path = toArray(data.learningPath).map((s) => `<li><b>${esc(s.step)} · ${esc(s.title)}</b><span>${esc(s.source || '')}</span><em>${esc(s.takeaway || '')}</em></li>`).join('');
    const cards = toArray(data.principles).map((p) => {
      const link = p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.source || '来源')} ↗</a>` : `<span>${esc(p.source || '本工程')}</span>`;
      return `<details class="build-lib-card">
        <summary><span class="pill blue">${esc(p.id)} · ${esc(p.domain)}</span><b>${esc(p.title)}</b><span class="fold-hint" aria-hidden="true"></span></summary>
        <p>${esc(p.rule || '')}</p>
        <p class="build-lib-apply"><b>本工作台落点：</b>${esc(p.apply || '')}</p>
        <div class="build-lib-foot">${link}<span>验收：${esc(p.gate || '')}</span></div>
      </details>`;
    }).join('');
    return `<details class="card build-lib" open>
      <summary><b>工程方法库 · ${toArray(data.principles).length} 条原则</b><span>${esc(data.note || '')}</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="build-lib-body">
        <ol class="build-lib-path">${path}</ol>
        <div class="build-lib-grid">${cards}</div>
      </div>
    </details>`;
  }

  function fill() {
    const hostA = document.querySelector('[data-build-arch]');
    const hostB = document.querySelector('[data-build-lib]');
    if (!hostA && !hostB) return;
    if (!lib) { load(); return; }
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
      lib = window.WB_ENGINEERING_LIBRARY || { architecture: {}, learningPath: [], principles: [] };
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