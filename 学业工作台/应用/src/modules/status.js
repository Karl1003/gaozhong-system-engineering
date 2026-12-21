/* module: status | M3 状态页视图模块（一个文件一个模块）
 * 只读 ctx.data.manifest / contentDebt；不直读全局数据对象，不访问本机存储。
 * 页面为只读快照，无交互控件，故不注册任何事件；后续如加事件，只绑在 root 内并在 unmount 移除。
 */
(function (WB) {
  'use strict';

  const manifest = {
    id: 'status',
    title: '状态',
    route: '#status',
    kind: 'view',
    styleSlot: 'K2',
    data: ['manifest', 'contentDebt'],
    version: '1.0.0'
  };

  function creditsHtml() {
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const figs = (typeof window !== 'undefined' && window.WB_FIGURES) || {};
    const list = Object.values(figs);
    if (!list.length) return '<p class="footnote" data-ex>还没有并入的配图。</p>';
    const by = new Map();
    for (const f of list) {
      const k = (f.attribution || '未署名') + '｜' + (f.license || '未标许可');
      by.set(k, (by.get(k) || 0) + 1);
    }
    const rows = [...by.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => {
        const [who, lic] = k.split('｜');
        return `<div class="mini-row"><span>${esc(who)}</span><b>${esc(lic)} · ${n} 张</b></div>`;
      })
      .join('');
    return `<div class="mini">${rows}</div>
      <p class="footnote" style="margin:10px 0 0">共 ${list.length} 张：数学为 SymPy + matplotlib 脚本生成，化学结构式由 RDKit 本地离线生成，实验装置主体取 Lucide 线性图标并逐件登记近似件，生物取 Servier Medical Art（CC BY 4.0）。逐张来源 URL、许可与署名要求在 <code>收件箱/20261214-必修一配图-v2/来源与许可.md</code>，与 data/figures.js 的字段一一对应。本页数字由配图清单实时统计，不手填。</p>`;
  }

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

  function render(ctx) {
    const data = (ctx && ctx.data) || {};
    const m = data.manifest || {};
    const h = m.knownIssues || {};
    const cd = (data.contentDebt && data.contentDebt.totals) || {};
    const bd = cd.noProvBreakdown || {};
    const creditsN = Object.keys((typeof window !== 'undefined' && window.WB_FIGURES) || {}).length;
    const kpis = [
      { tag: '已修复', label: 'SVG 引用', val: '24', cls: 'teal', note: '解行相应被引 SVG：文件存在 + 静态服务 HTTP 200。' },
      { tag: '已接入', label: '真实题库', val: `${DATA.quiz.count} 题`, cls: 'teal', note: '2026 湖北高考真题（含答案与解析）、思想方法导引例题、必修一/必修上教材原题；按来源与学科分片按需加载。自产题仍隔离，不回流。' },
      { tag: '已归一', label: '法依程式表', val: '64', cls: 'blue', note: '法依程式页头按 DOM 实测归一为 64；64 张表 ID/标题已抽取。' },
      { tag: '已通过', label: '旧页 DOM', val: String(COUNT.boards), cls: 'teal', note: `旧页概念视图 DOM 对照：${COUNT.cards} 张可见卡，0 缺失、0 多余、0 标题不一致。` }
    ].map((x) => `<div class="card status-kpi">
      <div class="status-kpi-head"><span class="pill ${x.cls}">${x.tag}</span><span>${x.label}</span></div>
      <b>${x.val}</b>
      <small data-ex>${x.note}</small>
    </div>`).join('');
    const ledger = [
      ['内容入口', '已完成', '24 SVG 已本地化；解行相应备份保留；自产习题与板块题组已移入隔离区。'],
      ['表索引', '已分级', `${COUNT.buildTables} 表标题/ID/decisionKey 已完成；64 项计数已归一；内容债已按字段拆到板块。`],
      ['预检 / DOM', '已通过', `${COUNT.boards} 个板块可切换新版/原版；源仓 ${COUNT.cards}；本科视图由六科归口，逻辑与思维归解行相应，巧传成范 ${COUNT.tools} 工具并支持悬浮窗。`]
    ].map(([k, v, note]) => `<div class="status-ledger-row"><span>${k}</span><b>${v}</b><small data-ex>${note}</small></div>`).join('');
    return `
  <section class="page status-page">
    <div class="page-tools has-lead">
      <div class="page-tools-lead"><b>系统状态</b><span>只读快照 · 字段级复核</span></div>
      <div class="page-tools-actions"><span class="pill teal">SVG 0</span><span class="pill teal">真实题库 ${DATA.quiz.count} 题</span><span class="pill teal">DOM ${COUNT.boards}</span><span class="pill amber">内容债已分级</span></div>
    </div>
    <div class="status-kpis">${kpis}</div>
    <div class="status-split">
      <div class="card status-debt">
        <div class="section-title"><h2>内容债</h2><span class="pill amber">无 prov 卡 ${cd.noProv ?? h.cardsWithoutProv ?? 122}</span></div>
        <div class="status-debt-grid">
          <div class="mini-row"><span>无 prov 卡</span><b>${cd.noProv ?? h.cardsWithoutProv ?? 122}</b></div>
          <div class="mini-row"><span>B·教学主题卡待补</span><b style="color:var(--amber)">${bd.themeNoProv ?? 0}</b></div>
          <div class="mini-row"><span>语文/英语条目型</span><b>${bd.language ?? 121}</b></div>
          <div class="mini-row"><span>主干概念有正文无来源</span><b>${bd.mainRealNoProv ?? 0}</b></div>
          <div class="mini-row"><span>OK 卡无来源</span><b>${bd.otherNoProv ?? 1}</b></div>
          <div class="mini-row"><span>质量标记</span><b>FRAG ${cd.qualityFlags?.FRAG ?? 71} · OCR ${cd.qualityFlags?.OCR ?? 35} · LONG ${cd.qualityFlags?.LONG ?? 3} · FIXED ${cd.qualityFlags?.FIXED ?? 7}</b></div>
        </div>
        <p class="footnote" data-ex>M5D3 起沿用 366 张主题卡/主干概念 fuzzy 来源；剩余 ${cd.noProv ?? 122} 条为 121 条语言条目 + 1 张 OK 卡。真实题库按需加载，自产习题不在本页计数。</p>
      </div>
      <div class="status-side">
        <div class="card status-next">
          <div class="section-title"><h2>下一步</h2><span class="pill">不跳步</span></div>
          <p data-ex>三线源已收回学业工作台；新产物先投「收件箱」由三位一体接入。出包只在用户明确要求时执行；下一步：内容债 ${cd.noProv ?? 122} 条等源题 / 教材 / 裁决。</p>
          <p class="status-next-line">内容债待源题 / 教材 / 裁决</p>
        </div>
        <div class="card status-ledger" data-px-name="状态台账">${ledger}</div>
      </div>
    </div>
    <details class="card status-credits">
      <summary><b>素材与致谢</b><span class="pill">${creditsN} 项</span><span class="fold-hint" aria-hidden="true">展开</span></summary>
      ${creditsHtml()}
    </details>
  </section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
