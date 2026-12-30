(function (WB) {
  'use strict';

  const manifest = {
    id: 'build',
    title: '法依程式',
    route: '#build',
    kind: 'view',
    styleSlot: 'K2',
    data: ['build'],
    version: '1.1.0'
  };

  function mount(root, ctx) {
    rootRef = root;
    ctxRef = ctx || null;
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
    ensureTri();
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

  function rolesPanel(esc) {
    return `<div class="card build-roles" data-build-roles aria-label="三台定位">
      <div class="build-roles-head"><span class="kicker">三台各管一件事</span><b>解行相应学 · 巧传成范用 · 法依程式依</b><span>三台并列，共用一套底座；点入口直接去干活。</span></div>
      <div class="build-role-grid">
        <button type="button" class="build-role" data-nav="knowledge"><span class="pill teal">学</span><b>解行相应 · 学习运行</b><small>选节、看卡、复习，学完接着练</small><em>去学 →</em></button>
        <button type="button" class="build-role" data-nav="toolbox"><span class="pill blue">用</span><b>巧传成范 · 工具执行</b><small>打开工具与实验，直接动手做</small><em>去用 →</em></button>
        <div class="build-role is-here"><span class="pill amber">依</span><b>法依程式 · 治理控制</b><small>规则、待办、闸门、决策；不摆展柜</small><em>你在这</em></div>
      </div>
    </div>`;
  }

  function contentFactoryPanel() {
    return (WB.ContentFactory && typeof WB.ContentFactory.renderPanel === 'function') ? WB.ContentFactory.renderPanel() : '';
  }

  function opsPanel(esc, eng) {
    const e = eng || {};
    const gateList = toArray(e.gates);
    const pending = toArray(e.pending);
    const failed = gateList.filter((g) => g.ok === false).length;
    const rows = pending.slice(0, 4).map((p) => `<li>
      <span>${esc(p.title || '')}</span>
      <button type="button" class="btn ghost small" data-action="pending-add-task" data-id="${esc(p.id || '')}" data-title="${esc(p.title || '')}" title="把这条未完成项排进今日任务">排进今日</button>
    </li>`).join('');
    return `<div class="card build-ops" data-build-ops>
      <div class="build-ops-head">
        <div><span class="kicker">现在能做什么</span><h2>先做下一步，再看说明</h2><p>待办、闸门和台账是拿来推进的；工程面貌、三区三桥与架构图收在页尾「工程说明」，需要时再展开。</p></div>
        <div class="build-ops-actions">
          
        </div>
      </div>
      <div class="build-ops-grid">
        <div class="build-ops-cell build-ops-pending"><span>未完成 ${pending.length} 条 · 先挑一条推进</span>
          ${rows ? `<ul class="build-ops-list">${rows}</ul>` : '<small>未完成清单为空，本轮没有挂起的建设项。</small>'}
        </div>
        <div class="build-ops-cell"><span>全量闸门 ${gateList.length} 项</span><b>${failed ? '失败 ' + failed + ' 项' : '当前无失败'}</b><small>${failed ? '先处理失败项再收口' : '构建期实测看下方工程推进；本页不代跑命令'}</small></div>
      </div>
    </div>`;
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
    return `<div class="card build-tri"><div class="section-title"><h2>三区三桥</h2><p data-ex>六条桥只读展示：知识—工具、知识—治理、工具—治理及其反向；数据在各区唯一源修改，构建期生成投影。</p></div><div class="build-tri-grid">${cards || '<p class="footnote">暂无桥数据。</p>'}</div></div>`;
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
    return `<div class="card build-human"><div class="section-title"><h2>人的系统</h2><p data-ex>只读台账投影：状态从工作台账构建期生成，浏览器不写台账、不造样本。</p></div>
      <div class="build-human-grid">
        <div class="build-human-item"><span>学习记录</span><b>${esc(recVal)}</b><small>${esc(recSub)}</small></div>
        <div class="build-human-item"><span>工作流运行</span><b>${esc(wfVal)}</b><small>${esc(wfSub)}</small></div>
        <div class="build-human-item"><span>未完成任务</span><b>${esc(String(tasks.open != null ? tasks.open : 'n/a'))}</b><small>已关闭 ${esc(String(tasks.closed != null ? tasks.closed : 'n/a'))} · 来自未完成清单</small></div>
      </div>
      <p class="footnote" data-ex>学习记录只经 study-backfill / append-note 写入；工作流运行只追加；时间与数字取自台账快照。</p>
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
        ? `<li data-dom="${esc(dom)}"><b>${title}</b></li>`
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
    <div class="hero-actions" style="margin-top:10px;align-items:center"><button class="btn ghost small" data-action="toggle-pin" data-pin="d:${esc(id)}" data-pin-short="1">${pinned ? '取消总览' : '固定总览'}</button></div>
  </div>`;
  }

  function decisionRow(esc, t) {
    return `<div class="table-row">
          <b title="${esc(t.title || '')}">${esc(t.title || '')}</b>
          <span class="pill ${t.priority === 'P0' ? 'amber' : 'blue'}">${esc(t.priority || '')}</span>
          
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
    const shown = pending.slice(0, 6).map((p) => `<li><b>${esc(p.title || '')}</b>${p.checkedAt ? `<span>${esc(String(p.checkedAt).replace(/（.*$/, ''))}</span>` : ''}</li>`).join('');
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

  
  function faceBlock(esc, f) {
    if (!f) return '';
    const purpose = f.purpose || {};
    const c = f.contradiction || {};
    const plan = f.plan || {};
    const m = f.method || {};
    const cx = f.context || {};
    const dims = toArray(m.dimensions).map((d) => `<div class="face-dim">
      <div class="face-dim-head"><b>${esc(d.name || '')}</b><span>${esc(d.metric || '')}</span></div>
      <p>${esc(d.how || '')}</p>
      ${d.example ? `<p class="face-eg">例：${esc(d.example)}</p>` : ''}
    </div>`).join('');
    const psy = toArray(m.psychology).map((p) => `<li><b>${esc(p.name || '')}</b>${esc(p.mechanism || '')}<span class="face-use">${esc(p.use || '')}</span></li>`).join('');
    const life = toArray(m.life).map((x) => `<li>${esc(x)}</li>`).join('');
    const queue = toArray(plan.queue).map((q) => `<span class="pill blue">${esc(q.title || '')}</span>`).join('');
    const nots = toArray(purpose.not).map((x) => `<li>${esc(x)}</li>`).join('');
    const signals = toArray(c.signals).map((x) => `<li>${esc(x)}</li>`).join('');
    const where = toArray(cx.where).map((x) => `<li>${esc(x)}</li>`).join('');
    const forbid = toArray(cx.forbid).map((x) => `<li>${esc(x)}</li>`).join('');
    return `
    <div class="section-title"><h2>工程面貌</h2><p data-ex>目的、矛盾、方法、规划与交接口径；会变的数字看下面「工程推进」，这里只写不变的规则</p></div>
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
      .map((g) => `${g.name} ${g.count}`)
      .join(' + ');

    const cards = boardDefs.map((b) => {
      const secs = sections.filter((s) => s.boardId === b.id).length;
      const mine = tables.filter((t) => t.boardId === b.id);
      const pinned = pins.indexOf('d:' + b.id) !== -1;
      return boardCard(esc, b.id, b.name, secs, mine.length, pinned, mine);
    }).join('');

    const rows = decisionTables.map((t) => decisionRow(esc, t)).join('');

    return `
  <section class="page build-page">
    <div class="card build-bar">
      <div class="build-bar-lead"><div class="kicker">法依程式 · 治理控制机</div><b>管规则、待办、闸门与决策，不摆展柜</b><span>三台并列，共用一套底座；这一页只留能推进的事，说明与架构收在页尾按需展开。</span></div>
      <div class="actions"><button type="button" class="btn ghost small" data-nav="status">系统状态</button><select class="btn ghost small" data-build-table-select aria-label="选建设区参考表" title="选一张参考表再点打开表">${tables.map((t) => `<option value="${esc(t.domSectionId || '')}">${esc((t.title || t.name || t.id || '').slice(0, 18))}</option>`).join('')}</select><button type="button" class="btn ghost small" data-action="open-table" data-dom="">打开表</button><button type="button" class="btn ghost small" data-action="copy-check-cmd">复制全检命令</button><a class="btn ghost small" href="全景图.html" target="_blank" rel="noopener">工程面貌总图 ↗</a><a class="btn ghost small" href="内容健康度看板.html" target="_blank" rel="noopener">内容健康度看板 ↗</a><span class="pill violet">${boardCount} 板块</span><span class="pill blue">${sectionCount} 节</span><span class="pill amber">${tableCount} 表</span><span class="pill teal">${decisionCount} 决策表</span></div>
    </div>
    ${rolesPanel(esc)}
    ${contentFactoryPanel()}
    ${opsPanel(esc, build.engineering)}
    ${engineeringPanel(esc, build.engineering)}
    <div class="grid g4">
      ${cards}
    </div>
    <div class="card">
      <div class="section-title"><h2>决策关键表</h2><p>${esc(groupText)}</p></div>
      <div class="build-dec-grid">
        ${rows}
      </div>
    </div>
    <details class="card build-doc" data-build-doc>
      <summary><b>工程说明 · 需要再查</b><span>工程面貌、三区三桥、六维方法、五项原则、内部架构、工程方法库；只读参考，不再占工作台首屏</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="build-doc-body">
        ${faceBlock(esc, build.face)}
        ${triBridgePanel(esc, tri)}
        ${humanPanel(esc, tri)}
        <div data-build-principles></div>
        <div data-build-arch></div>
        <div data-build-lib></div>
      </div>
    </details>
  </section>`;
  }

  WB.modules = WB.modules || {};
  WB.modules.build = { manifest: manifest, mount: mount, unmount: unmount };
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});

