(function (WB) {
  'use strict';

  const manifest = {
    id: 'build',
    title: '建设区',
    route: '#build',
    kind: 'view',
    styleSlot: 'K2',
    data: ['build'],
    version: '1.0.0'
  };

  function mount(root, ctx) {
    rootRef = root;
    ctxRef = ctx || null;
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
    ensureTri();
    ensureLibrary();
  }

  function unmount(root) {
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
    rootRef = null;
    ctxRef = null;
  }

  let rootRef = null;
  let ctxRef = null;
  let tri = null;
  let triLoading = false;
  let lib = null;
  let libLoading = false;

  function ensureLibrary() {
    if (lib || libLoading) return;
    if (globalThis.WB_ENGINEERING_LIBRARY) { lib = globalThis.WB_ENGINEERING_LIBRARY; return; }
    libLoading = true;
    const d = globalThis.document;
    const s = d.createElement('script');
    s.src = 'data/engineering-library.js?v=' + encodeURIComponent(globalThis.APP_VERSION || '0');
    s.async = true;
    s.onload = function () {
      libLoading = false;
      lib = globalThis.WB_ENGINEERING_LIBRARY || { architecture: {}, principles: [] };
      if (rootRef && ctxRef) rootRef.innerHTML = render(ctxRef);
    };
    s.onerror = function () { libLoading = false; };
    d.head.appendChild(s);
  }

  function ensureTri() {
    if (tri || triLoading) return;
    if (globalThis.WB_TRI_BRIDGE) { tri = globalThis.WB_TRI_BRIDGE; return; }
    triLoading = true;
    const d = globalThis.document;
    const s = d.createElement('script');
    s.src = 'data/tri-bridge.js?v=' + encodeURIComponent(globalThis.APP_VERSION || '0');
    s.async = true;
    s.onload = function () {
      triLoading = false;
      tri = globalThis.WB_TRI_BRIDGE || { bridges: [], humanSystem: {} };
      if (rootRef && ctxRef) rootRef.innerHTML = render(ctxRef);
    };
    s.onerror = function () { triLoading = false; };
    d.head.appendChild(s);
  }

  function zoneName(id) {
    return { knowledge: '解行相应', toolbox: '巧传成范', governance: '法依程式' }[id] || id;
  }

  function triBridgePanel(esc, data) {
    if (!data) return '<div class="card build-tri"><div class="section-title"><h2>三区三桥</h2><p>正在加载只读投影…</p></div></div>';
    const bridges = toArray(data.bridges);
    const cards = bridges.map((b) => {
      const metrics = toArray(b.metrics).map((m) => `<span class="pill">${esc(m.label)} <b>${m.value == null ? 'n/a' : esc(String(m.value))}</b></span>`).join('');
      return `<div class="build-tri-card">
        <div class="build-tri-head"><b>${esc(b.name)}</b><span class="pill blue">${esc(zoneName(b.from))} → ${esc(zoneName(b.to))}</span></div>
        <p>${esc(b.rule || '')}</p>
        <div class="build-tri-metrics">${metrics}</div>
        <div class="build-tri-foot">${esc(toArray(b.gate).join(' · '))}</div>
      </div>`;
    }).join('');
    return `<div class="card build-tri"><div class="section-title"><h2>三区三桥</h2><p>六条桥只读展示：知识—工具、知识—治理、工具—治理及其反向；数据在各区唯一源修改，构建期生成投影。</p></div><div class="build-tri-grid">${cards || '<p class="footnote">暂无桥数据。</p>'}</div></div>`;
  }

  function humanPanel(esc, data) {
    const h = (data && data.humanSystem) || {};
    const r = h.records || {};
    const wf = h.workflow || {};
    const tasks = h.tasks || {};
    const recVal = r.empty ? 'n/a' : String(r.count);
    const wfVal = wf.count ? String(wf.count) : 'n/a';
    const lastAt = wf.lastAt ? String(wf.lastAt).slice(0, 10) : '—';
    const recSub = r.empty ? '暂无学习记录；空样本不造数' : `${r.v2} 条 v2 · 最近 ${r.lastDate || '—'}`;
    const wfSub = wf.count ? `成功 ${wf.ok} · 失败 ${wf.failed} · 最近 ${lastAt}` : '暂无运行记录';
    return `<div class="card build-human"><div class="section-title"><h2>人的系统</h2><p>只读台账投影：状态从工作台账构建期生成，浏览器不写台账、不造样本。</p></div>
      <div class="build-human-grid">
        <div class="build-human-item"><span>学习记录</span><b>${esc(recVal)}</b><small>${esc(recSub)}</small></div>
        <div class="build-human-item"><span>工作流运行</span><b>${esc(wfVal)}</b><small>${esc(wfSub)}</small></div>
        <div class="build-human-item"><span>未完成任务</span><b>${esc(String(tasks.open != null ? tasks.open : 'n/a'))}</b><small>已关闭 ${esc(String(tasks.closed != null ? tasks.closed : 'n/a'))} · 来自未完成清单</small></div>
      </div>
      <p class="footnote">学习记录只经 study-backfill / append-note 写入；工作流运行只追加；时间与数字取自台账快照。</p>
    </div>`;
  }

  
  function escFn(ctx) {
    return (ctx && ctx.helpers && typeof ctx.helpers.esc === 'function') ? ctx.helpers.esc : String;
  }

  function toArray(v) {
    return Array.isArray(v) ? v : [];
  }

  
  function boardCard(esc, id, name, sections, tables, pinned, list) {
    const rows = toArray(list).map((t) => {
      const title = esc(t.title || t.name || t.id || '');
      const dom = t.domSectionId || '';
      return dom
        ? `<li data-dom="${esc(dom)}"><b>${title}</b><button class="btn ghost small" data-action="open-table" data-dom="${esc(dom)}">打开</button></li>`
        : `<li><b>${title}</b><span class="build-bt-hint">页内查</span></li>`;
    }).join('');
    const body = rows
      ? `<details class="build-bt"><summary>看本板块 ${toArray(list).length} 张表<span class="fold-hint" aria-hidden="true"></span></summary><ul class="build-bt-list">${rows}</ul></details>`
      : '';
    return `<div class="card hover" data-id="${esc(id)}" data-board="${esc(id)}">
    <div class="top"><span class="pill">${sections} 节</span></div>
    <h3 style="font-size:19px;font-weight:700;line-height:1.35;margin:7px 0 3px">${esc(name)}</h3>
    <div class="count" style="font-family:var(--body);font-size:12.5px;line-height:1.5;color:var(--tx2)"><b style="font-weight:600;color:var(--tx2)">${tables}</b> 张表 · ${tables ? '含决策表' : '词典动态'}</div>
    ${body}
    <div class="hero-actions" style="margin-top:10px;align-items:center"><button class="btn ghost small" data-action="toggle-pin" data-pin="d:${esc(id)}" data-pin-short="1">${pinned ? '取消总览' : '固定总览'}</button><span style="margin-left:auto;color:var(--tx3);font-size:11.5px">${esc(id)}</span></div>
  </div>`;
  }

  function decisionRow(esc, t, i) {
    return `<div class="table-row">
          <span class="idx">${String(i + 1).padStart(2, '0')}</span>
          <b title="${esc(t.title || '')}">${esc(t.title || '')}</b>
          <span class="tag">${esc(t.boardId || '')}</span>
          <span class="pill ${t.priority === 'P0' ? 'amber' : 'blue'}">${esc(t.priority || '')}</span>
          <button class="btn ghost small" data-action="open-table" data-dom="${esc(t.domSectionId || '')}">打开</button>
        </div>`;
  }

  function engineeringPanel(esc, eng) {
    if (!eng) return '';
    const gateList = Array.isArray(eng.gates) ? eng.gates : [];
    const liveCount = gateList.filter((g) => g.ok === true || g.ok === false).length;
    const gates = gateList.map((g) => {
      const live = g.ok === true || g.ok === false;
      const detail = g.id === 'contract'
        ? `${g.pass == null ? '—' : g.pass} 过 / ${g.fail == null ? '—' : g.fail} 不过`
        : `${g.fail == null ? '—' : g.fail} 不过 · ${g.warn == null ? 0 : g.warn} 提醒`;
      const cls = g.ok === true ? 'teal' : g.ok === false ? 'rose' : 'blue';
      return `<span class="pill ${cls}" title="${esc(g.purpose || g.cmd || '')}">${esc(g.name)}${live ? ' · ' + esc(detail) : ''}</span>`;
    }).join('');
    const pending = Array.isArray(eng.pending) ? eng.pending : [];
    const shown = pending.slice(0, 6).map((p) => `<li><b>${esc(p.id || '')}</b>${esc(p.title || '')}${p.checkedAt ? `<span>${esc(String(p.checkedAt).replace(/（.*$/, ''))}</span>` : ''}</li>`).join('');
    const decisions = (Array.isArray(eng.decisions) ? eng.decisions : []).map((d) => `<li><b>${esc(d.date || '')}</b>${esc(d.title || '')}</li>`).join('');
    const at = eng.generatedAt ? String(eng.generatedAt).slice(0, 10) : '';
    return `<details class="card build-eng" open>
      <summary><b>工程推进</b><span>${esc(eng.version || '')} · 生成 ${esc(at)} · 全量闸门 ${gateList.length || liveCount} 项（构建期实测 ${liveCount} 项）· 数字取自仓库，不手填</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="build-eng-body">
        <div class="build-eng-gates">${gates}</div>
        <div class="build-eng-cols">
          <div><h3>未完成 ${pending.length} 条${pending.length > 6 ? ' · 列前 6' : ''}</h3><ul class="build-eng-list">${shown || '<li>没有未完成项</li>'}</ul></div>
          <div><h3>最近决策</h3><ul class="build-eng-list">${decisions || '<li>台账暂无记录</li>'}</ul></div>
        </div>
      </div>
    </details>`;
  }

  
  function archPanel(esc, data) {
    const arch = data && data.architecture;
    if (!arch) return '<div class="card build-arch"><div class="section-title"><h2>三位一体内部架构</h2><p>正在加载架构单一源…</p></div></div>';
    const zones = toArray(arch.zones).map((z) => {
      const layers = toArray(z.layers).map((l) => `<li class="build-arch-layer"><b>${esc(l.name)}</b><span>${esc(l.owns || '')}</span><em>${esc(l.handoff || '')}</em></li>`).join('');
      const alias = z.alias ? `<span class="pill amber">${esc(z.alias)}</span>` : '';
      return `<div class="build-arch-zone">
        <div class="build-arch-head"><span class="pill blue">${esc(z.verb || '')}</span><b>${esc(z.name)}</b>${alias}</div>
        <p>${esc(z.question || '')}</p>
        <ol class="build-arch-layers">${layers}</ol>
      </div>`;
    }).join('');
    const shell = arch.shell || {};
    const loop = toArray(arch.loop).map((x) => `<span class="pill">${esc(x)}</span>`).join('');
    return `<details class="card build-arch" open>
      <summary><b>三位一体内部架构</b><span>一外壳 + 三区各四层；依法成事（界面雅号：法依程式）拆成学习治理 / 建设治理 / 工程方法库</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="build-arch-body">
        <div class="build-arch-shell"><b>${esc(shell.name || '总装壳')}</b><span>${esc(shell.question || '')}</span><p>${esc(toArray(shell.owns).join(' · '))}</p><small>${esc(shell.boundary || '')}</small></div>
        <div class="build-arch-grid">${zones}</div>
        <div class="build-arch-loop"><b>闭环</b>${loop}</div>
      </div>
    </details>`;
  }

  function methodLibraryPanel(esc, data) {
    if (!data || !toArray(data.principles).length) return '<div class="card build-lib"><div class="section-title"><h2>工程方法库</h2><p>正在加载原则与案例…</p></div></div>';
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

  function faceBlock(esc, f) {
    if (!f) return '';
    const purpose = f.purpose || {};
    const c = f.contradiction || {};
    const plan = f.plan || {};
    const m = f.method || {};
    const cx = f.context || {};
    const dims = toArray(m.dimensions).map((d) => `<div class="face-dim">
      <div class="face-dim-head"><b>${esc(d.id || '')} ${esc(d.name || '')}</b><span>${esc(d.metric || '')}</span></div>
      <p>${esc(d.how || '')}</p>
      ${d.example ? `<p class="face-eg">例：${esc(d.example)}</p>` : ''}
    </div>`).join('');
    const psy = toArray(m.psychology).map((p) => `<li><b>${esc(p.name || '')}</b>${esc(p.mechanism || '')}<span class="face-use">${esc(p.use || '')}</span></li>`).join('');
    const life = toArray(m.life).map((x) => `<li>${esc(x)}</li>`).join('');
    const queue = toArray(plan.queue).map((q) => `<span class="pill blue">${esc(q.id || '')} ${esc(q.title || '')}</span>`).join('');
    const nots = toArray(purpose.not).map((x) => `<li>${esc(x)}</li>`).join('');
    const signals = toArray(c.signals).map((x) => `<li>${esc(x)}</li>`).join('');
    const where = toArray(cx.where).map((x) => `<li>${esc(x)}</li>`).join('');
    const forbid = toArray(cx.forbid).map((x) => `<li>${esc(x)}</li>`).join('');
    return `
    <div class="section-title"><h2>工程面貌</h2><p>目的、矛盾、方法、规划与交接口径；会变的数字看下面「工程推进」，这里只写不变的规则</p></div>
    <div class="grid g2">
      <div class="card face-card">
        <div class="kicker">根本目的</div><h3>为谁、为什么</h3>
        <p>${esc(purpose.root || '')}</p>
        <p class="face-core">核心：${esc(purpose.core || '')}</p>
        ${nots ? `<details class="face-more"><summary>不是什么</summary><ul class="face-list">${nots}</ul></details>` : ''}
      </div>
      <div class="card face-card">
        <div class="kicker">根本矛盾</div><h3>主要方面与次要方面</h3>
        <p>${esc(c.principal || '')}</p>
        <div class="face-sides">
          <div><b>主要方面</b><span>${esc(c.primary || '')}</span></div>
          <div><b>次要方面</b><span>${esc(c.secondary || '')}</span></div>
        </div>
        ${signals ? `<details class="face-more"><summary>判定信号</summary><ul class="face-list">${signals}</ul></details>` : ''}
      </div>
    </div>
    <div class="card face-card">
      <div class="kicker">现在与规划</div><h3>${esc(plan.horizon || '')}</h3>
      <p>${esc(plan.now || '')}</p>
      <div class="face-queue">${queue}</div>
    </div>
    <details class="card face-card">
      <summary><b>学习方法 · 六维</b><span>老师口径＋可查指标，不靠「今天很努力」的感受判断</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <p class="face-quote">${esc(m.teacher || '')}</p>
      <div class="face-dims">${dims}</div>
      ${psy ? `<h3 class="face-sub">背后的心理机制</h3><ul class="face-list face-psy">${psy}</ul>` : ''}
      ${life ? `<h3 class="face-sub">把学习放进生活</h3><ul class="face-list">${life}</ul>` : ''}
    </details>
    <details class="card face-card face-ctx">
      <summary><b>给下一个模型：一页工程口径</b><span>换会话先读这里，比翻全部规划快</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <p>${esc(cx.what || '')}</p>
      ${where ? `<h3 class="face-sub">在哪</h3><ul class="face-list">${where}</ul>` : ''}
      ${cx.laws ? `<p><b>法：</b>${esc(cx.laws)}</p>` : ''}
      ${cx.gates ? `<p><b>闸门：</b>${esc(cx.gates)}</p>` : ''}
      ${forbid ? `<h3 class="face-sub">禁止</h3><ul class="face-list">${forbid}</ul>` : ''}
    </details>`;
  }

  
  function render(ctx) {
    const esc = escFn(ctx);
    const build = (ctx && ctx.data && ctx.data.build) || {};
    const sections = toArray(build.sections).filter((s) => s && s.boardId);
    const tables = toArray(build.tables).filter((t) => t && t.boardId);
    const pins = toArray(build.pins);

        const boardMap = new Map();
    sections.forEach((s) => {
      if (!boardMap.has(s.boardId)) boardMap.set(s.boardId, { id: s.boardId, name: s.boardName });
    });
    const boardDefs = [...boardMap.values()].sort((a, b) => a.id.localeCompare(b.id));

        const boardCount = boardDefs.length;
    const sectionCount = sections.length;
    const tableCount = tables.length;
    const decisionTables = tables.filter((t) => t.decisionKey);
    const decisionCount = decisionTables.length;

        const groups = new Map();
    decisionTables.forEach((t) => {
      const g = groups.get(t.boardId) || { id: t.boardId, name: (boardMap.get(t.boardId) || {}).name || t.boardId, count: 0 };
      g.count += 1;
      groups.set(t.boardId, g);
    });
    const groupText = [...groups.values()]
      .sort((a, b) => (b.count - a.count) || a.id.localeCompare(b.id))
      .map((g) => `${g.id} ${g.name} ${g.count}`)
      .join(' + ');

    const cards = boardDefs.map((b) => {
      const secs = sections.filter((s) => s.boardId === b.id).length;
      const mine = tables.filter((t) => t.boardId === b.id);
      const pinned = pins.indexOf('d:' + b.id) !== -1;
      return boardCard(esc, b.id, b.name, secs, mine.length, pinned, mine);
    }).join('');

    const rows = decisionTables.map((t, i) => decisionRow(esc, t, i)).join('');

    return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">法依程式</div><h1>法依程式</h1><div class="sub">工程的整张脸：根本目的、根本矛盾、学习方法、现在与规划，以及给下一个模型的一页口径；再往下是建设表与决策表。${boardCount} 板块 / ${sectionCount} 节 / ${tableCount} 表。</div></div>
      <div class="actions"><a class="btn small" href="全景图.html" target="_blank" rel="noopener">工程面貌总图 ↗</a><button class="btn ghost small" data-nav="status">系统状态</button><span class="pill violet">${boardCount} 板块</span><span class="pill blue">${sectionCount} 节</span><span class="pill amber">${tableCount} 表</span><span class="pill teal">${decisionCount} 决策表</span></div>
    </div>
    ${faceBlock(esc, build.face)}
    ${archPanel(esc, lib)}
    ${methodLibraryPanel(esc, lib)}
    ${triBridgePanel(esc, tri)}
    ${humanPanel(esc, tri)}
    ${engineeringPanel(esc, build.engineering)}
    <div class="grid g4">
      ${cards}
    </div>
    <div class="card">
      <div class="section-title"><h2>决策关键表</h2><p>${esc(groupText)}</p></div>
      <div>
        ${rows}
      </div>
    </div>
  </section>`;
  }

  WB.modules = WB.modules || {};
  WB.modules.build = { manifest: manifest, mount: mount, unmount: unmount };
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
