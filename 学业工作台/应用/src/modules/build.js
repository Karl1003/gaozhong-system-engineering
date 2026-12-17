/* module: build | M6 建设区视图模块（一个文件一个模块）
 * 从 app.js 的 viewBuild / buildBoardCard 迁出：
 *   - 7 个板块卡、52 节 / 64 表计数、12 张决策表全部由 ctx.data.build 计算
 *   - 保留 data-action="open-build" / "open-table" / "toggle-pin"
 *   - 不读全局 DATA / state / esc，只走 ctx
 */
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
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
  }

  function unmount(root) {
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }

  /* ---------- 小工具 ---------- */

  function escFn(ctx) {
    return (ctx && ctx.helpers && typeof ctx.helpers.esc === 'function') ? ctx.helpers.esc : String;
  }

  function toArray(v) {
    return Array.isArray(v) ? v : [];
  }

  /* ---------- 子视图 ---------- */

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

  /* ---------- 工程面貌 ---------- */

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

  /* ---------- 渲染 ---------- */

  function render(ctx) {
    const esc = escFn(ctx);
    const build = (ctx && ctx.data && ctx.data.build) || {};
    const sections = toArray(build.sections).filter((s) => s && s.boardId);
    const tables = toArray(build.tables).filter((t) => t && t.boardId);
    const pins = toArray(build.pins);

    /* 板块从 sections 去重，按 id 排序（与原 viewBuild 一致） */
    const boardMap = new Map();
    sections.forEach((s) => {
      if (!boardMap.has(s.boardId)) boardMap.set(s.boardId, { id: s.boardId, name: s.boardName });
    });
    const boardDefs = [...boardMap.values()].sort((a, b) => a.id.localeCompare(b.id));

    /* 计数全部现算，不写死 7 / 52 / 64 / 12 */
    const boardCount = boardDefs.length;
    const sectionCount = sections.length;
    const tableCount = tables.length;
    const decisionTables = tables.filter((t) => t.decisionKey);
    const decisionCount = decisionTables.length;

    /* 决策表分布：按 boardId 聚合，数量降序，同数量按 id 升序 */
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
