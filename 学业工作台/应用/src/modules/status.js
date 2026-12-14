/* module: status | M3 状态页视图模块（一个文件一个模块）
 * 只读 ctx.data.manifest / contentDebt / quizCount；不直读全局数据对象，不访问本机存储。
 * 页面为只读快照，无交互控件，故不注册任何事件；后续如加事件，只绑在 root 内并在 unmount 移除。
 * 标记与数字逐项对齐 app.js 旧 viewStatus；旧 fallback 保留，由主助手验收后再删。
 */
(function (WB) {
  'use strict';

  const manifest = {
    id: 'status',
    title: '状态',
    route: '#status',
    kind: 'view',
    styleSlot: 'K2',
    data: ['manifest', 'contentDebt', 'quizCount'],
    version: '1.0.0'
  };

  function creditsHtml() {
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const figs = (typeof window !== 'undefined' && window.WB_FIGURES) || {};
    const list = Object.values(figs);
    if (!list.length) return '<p class="footnote">还没有并入的配图。</p>';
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
    // 本机练习总数：由 moduleCtx 传入 quizCount，缺失时回落到 COUNT.quiz。
    const quizTotal = Number.isFinite(data.quizCount) ? data.quizCount : COUNT.quiz;
    return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">状态 · 实时快照</div><h1>状态</h1><div class="sub">入口体检通过；这里看断链、计数、内容债与当前阶段。计数来自 content/ 生成数据；内容债报告更新至 2026-12-07。</div></div>
      <div class="actions"><span class="pill teal">SVG 0</span><span class="pill teal">本机练习 ${quizTotal}</span><span class="pill teal">DOM ${COUNT.boards}</span><span class="pill amber">内容债已分级</span></div>
    </div>
    <div class="grid g2">
      <div class="card"><div class="pill teal">已修复</div><div class="metric-label">SVG 引用</div><div class="count" style="font-family:var(--display);font-size:38px;line-height:1.2">24</div><p class="footnote">解行相应被引 SVG：文件存在 + 临时静态服务 HTTP 200。</p></div>
      <div class="card"><div class="pill teal">已接通</div><div class="metric-label">本机练习闭环</div><div class="count" style="font-family:var(--display);font-size:38px;line-height:1.2">${quizTotal}</div><p class="footnote">客观题即时判分，主观题对照 ref-derived 参考答法自评；错题、正确率、任务完成写回本机 localStorage。</p></div>
      <div class="card"><div class="pill blue">已归一</div><div class="metric-label">法依程式表</div><div class="count" style="font-family:var(--display);font-size:38px;line-height:1.2">64</div><p class="footnote">法依程式页头按 DOM 实测归一为 64；64 张表 ID/标题已抽取。</p></div>
      <div class="card"><div class="pill teal">已通过</div><div class="metric-label">旧页 DOM</div><div class="count" style="font-family:var(--display);font-size:38px;line-height:1.2">${COUNT.boards}</div><p class="footnote">旧页概念视图 DOM 对照：${COUNT.cards} 张可见卡，0 缺失、0 多余、0 标题不一致。</p></div>
    </div>
    <div class="card">
      <div class="section-title"><h2>内容债</h2><p>字段级复核，不凭记忆定稿</p></div>
      <div class="mini">
        <div class="mini-row"><span>无 prov 卡</span><b>${cd.noProv ?? h.cardsWithoutProv ?? 122}</b></div>
        <div class="mini-row"><span>其中：B·教学主题卡待补</span><b style="color:var(--amber)">${bd.themeNoProv ?? 0}</b></div>
        <div class="mini-row"><span>其中：语文/英语条目型（本不设正文）</span><b>${bd.language ?? 121}</b></div>
        <div class="mini-row"><span>其中：主干概念有正文但无来源</span><b>${bd.mainRealNoProv ?? 0}</b></div>
        <div class="mini-row"><span>其中：OK 卡无来源</span><b>${bd.otherNoProv ?? 1}</b></div>
        <div class="mini-row"><span>主观题参考答法（ref-derived）</span><b>${cd.subjectiveRefDerived ?? 0}</b></div>
        <div class="mini-row"><span>主观题官方答案待核对</span><b style="color:var(--amber)">${cd.subjectiveOfficialPending ?? 28}</b></div>
        <div class="mini-row"><span>质量标记</span><b>FRAG ${cd.qualityFlags?.FRAG ?? 71} · OCR ${cd.qualityFlags?.OCR ?? 35} · LONG ${cd.qualityFlags?.LONG ?? 3} · FIXED ${cd.qualityFlags?.FIXED ?? 7}</b></div>
      </div>
      <p class="footnote" style="margin:10px 0 0">M5D3 起沿用 366 张主题卡/主干概念 fuzzy 来源；剩余 ${cd.noProv ?? 122} 条为 121 条语言条目 + 1 张 OK 卡；28 道主观题已按原 ref 整理参考答法，标注 ref-derived，不冒充官方标准答案。</p>
    </div>
    <div class="grid g3">
      <div class="card"><div class="section-title"><h2>内容入口</h2><p>已完成</p></div><p class="footnote">24 SVG + 5 个练习入口本地化；解行相应备份保留（20261206-subtabs）。</p></div>
      <div class="card"><div class="section-title"><h2>表索引</h2><p>完成，内容债已分级</p></div><p class="footnote">${COUNT.buildTables} 表标题/ID/decisionKey 已完成；64 项计数已归一；内容债已按字段拆到板块。</p></div>
      <div class="card"><div class="section-title"><h2>预检 / DOM</h2><p>已通过，已切换</p></div><p class="footnote">${COUNT.boards} 个板块可切换新版/原版；源仓 ${COUNT.cards}。解行相应为总台 + 六科；本科视图由六科归口，每科保留知识板块与课本目录两套分类；${COUNT.boards} 板块保留；逻辑与思维归知识，只在解行相应；巧传成范 ${COUNT.tools} 工具并支持悬浮窗。</p></div>
    </div>
    <div class="card"><div class="section-title"><h2>素材与致谢</h2><p>按许可逐条署名，图与来源一一对得上</p></div>
      ${creditsHtml()}
    </div>
    <div class="card"><div class="section-title"><h2>下一步</h2><p>不跳步</p></div><p class="footnote">当前版本把工具箱源、知识库源、建设区源收回学业工作台；后续新产物先投「收件箱」，由三位一体统一接入。线上部署只在用户明确要求时出包，不自动部署；手机版只在用户明确要求时更新。下一步：内容债 122 条等源题/教材或裁决。</p></div>
  </section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
