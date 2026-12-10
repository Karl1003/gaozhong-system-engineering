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

  function boardCard(esc, id, name, sections, tables, pinned) {
    return `<div class="card hover" data-id="${esc(id)}" data-board="${esc(id)}">
    <div class="top"><span class="pill">${sections} 节</span></div>
    <h3 style="font-size:19px;font-weight:700;line-height:1.35;margin:7px 0 3px">${esc(name)}</h3>
    <div class="count" style="font-family:var(--body);font-size:12.5px;line-height:1.5;color:var(--tx2)"><b style="font-weight:600;color:var(--tx2)">${tables}</b> 张表 · ${tables ? '含决策表' : '词典动态'}</div>
    <div class="hero-actions" style="margin-top:10px;align-items:center"><button class="btn ghost small" data-action="open-build">打开法依程式</button><button class="btn ghost small" data-action="toggle-pin" data-pin="d:${esc(id)}" data-pin-short="1">${pinned ? '取消总览' : '固定总览'}</button><span style="margin-left:auto;color:var(--tx3);font-size:11.5px">${esc(id)}</span></div>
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
      const tabs = tables.filter((t) => t.boardId === b.id).length;
      const pinned = pins.indexOf('d:' + b.id) !== -1;
      return boardCard(esc, b.id, b.name, secs, tabs, pinned);
    }).join('');

    const rows = decisionTables.map((t, i) => decisionRow(esc, t, i)).join('');

    return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">法依程式</div><h1>法依程式</h1><div class="sub">AI 生产力与系统工程元层：平台/工具/模型接入、决策表、框架优化与用户洞察；不是学科知识正文。${boardCount} 板块 / ${sectionCount} 节 / ${tableCount} 表。</div></div>
      <div class="actions"><span class="pill violet">${boardCount} 板块</span><span class="pill blue">${sectionCount} 节</span><span class="pill amber">${tableCount} 表</span><span class="pill teal">${decisionCount} 决策表</span></div>
    </div>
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
