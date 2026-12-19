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

  function archPanel(esc, data) {
    const arch = data && data.architecture;
    if (!arch) return '';
    const zoneArr = toArray(arch.zones);
    const zones = zoneArr.map((z) => {
      const layers = toArray(z.layers).map(layerBlock).join('');
      const flow = toArray(z.flow).map((f) => `<li><b>${esc(f.step)}</b><span>${esc(f.detail)}</span></li>`).join('');
      const rules = toArray(z.rules).map((r) => `<li>${esc(r)}</li>`).join('');
      const alias = z.alias ? `<span class="pill amber">${esc(z.alias)}</span>` : '';
      const layerCount = toArray(z.layers).length;
      return `<section class="build-arch-zone">
        <div class="build-arch-head"><span class="pill blue">${esc(z.verb || '')}</span><b>${esc(z.name)}</b>${alias}<span class="pill">${layerCount} 层</span></div>
        <small class="build-arch-question">${esc(z.question || '')}</small>
        <p class="build-arch-mission">${esc(z.mission || z.question || '')}</p>
        <ol class="build-arch-layers">${layers}</ol>
        ${flow ? `<div class="build-arch-flow"><b>区内流转</b><ol>${flow}</ol></div>` : ''}
        ${rules ? `<div class="build-arch-rules"><b>区内铁律</b><ul>${rules}</ul></div>` : ''}
      </section>`;
    }).join('');
    const layerCount = zoneArr.reduce((n, z) => n + toArray(z.layers).length, 0);
    const modCount = zoneArr.reduce((n, z) => n + toArray(z.layers).reduce((m, l) => m + toArray(l.modules).length, 0), 0);
    const shell = arch.shell || {};
    const loop = toArray(arch.loop).map((x) => `<span class="pill">${esc(x)}</span>`).join('');
    return `<details class="card build-arch" open>
      <summary><b>三位一体内部架构</b><span>一外壳 + ${zoneArr.length} 区 ${layerCount} 层 ${modCount} 模块；每层列职责、模块路径、输入输出、层内闸门、交接与区内铁律</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="build-arch-body">
        <div class="build-arch-shell"><b>${esc(shell.name || '总装壳')}</b><span>${esc(shell.question || '')}</span><p>${esc(toArray(shell.owns).join(' · '))}</p><small>${esc(shell.boundary || '')}</small></div>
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