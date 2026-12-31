(function (WB) {
  'use strict';

  const manifest = {
    id: 'labkit',
    title: '实验目录与交互台',
    route: '#labkit',
    kind: 'view',
    styleSlot: 'K2',
    data: ['tools'],
    version: '1.0.0'
  };

  let root = null;
  const PORTAL = 'zones/lab/演示总台.html';
  const PORTAL_EMBED = PORTAL + '?embed=1&labProtocol=1';
  const FULL_LAB = 'zones/lab/全真实验室.html?embed=1';
  const OHM_SLICE = 'zones/lab/欧姆定律闭环.html?embed=1&labProtocol=1';
  const SHULI_MATH = 'zones/lab/数学演示.html?embed=1&labProtocol=1#shuli';
  const SHULI_PHY = 'zones/lab/物理演示.html?embed=1&labProtocol=1#shuli';
  const ADV_MATH = 'zones/lab/数学演示.html?embed=1&labProtocol=1#shuli-adv';
  const ADV_PHY = 'zones/lab/物理演示.html?embed=1&labProtocol=1#shuli-adv';
  const SUBJ = { WL: '物', HX: '化', SW: '生', SX: '数' };
  const SUBJ_FULL = { WL: '物理', HX: '化学', SW: '生物', SX: '数学' };
  const DESC = {
    'lab-catalog': '实验卡与器材药品检索',
    'lab-phy': '斜面、弹簧、平抛、电路、单摆、平衡与教材核心实验台',
    'lab-chem': '气体制取、溶液、滴定、天平与教材核心实验台',
    'lab-bio': '显微镜、质壁分离、细胞呼吸、色素、跨膜运输、血型与教材核心实验台',
    'lab-model': '化学 / 物理 / 生物模型、拼分子、反应组合、周期表与多维对比'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function labTools(ctx) {
    const tools = (ctx && ctx.data && ctx.data.tools && ctx.data.tools.list) || [];
    return tools.filter(function (t) { return t.group === 'lab'; });
  }

  function labData() {
    const d = (typeof window !== 'undefined' && window.WB_LABS) || {};
    const meta = d.meta || {};
    const catalog = Array.isArray(d.catalog) ? d.catalog : [];
    return {
      meta: meta,
      catalog: catalog,
      experiments: meta.experiments || catalog.length,
      bySubject: meta.bySubject || {},
      examModes: meta.examModes || {}
    };
  }

  function render(ctx) {
    const tools = labTools(ctx);
    const d = labData();
    const quick = tools.map(function (t) {
      return `<button type="button" class="lab-quick" data-action="open-tool" data-id="${esc(t.id)}" title="${esc(DESC[t.id] || t.desc || '工作台内直接打开')}">${esc(t.title)}</button>`;
    }).join('');
    const help = tools.map(function (t) { return `${t.title}：${DESC[t.id] || t.desc || '工作台内直接打开'}`; }).join('；') + '。每个入口可在这里打开，也可点旁边 ↗ 单独开新窗口；欧姆定律闭环：先预测再运行与记录三组观测，只发 B 类模拟活动证据、不计掌握；全真实验室：纯 3D 第一人称，三科 19 站真实实验室场景，安全引导、电子终端与器材实操闭环；演示实验室：2.5D 演示用自由台面与 2.5D 第一人称；数理深潜：7 族函数动态参数与运动 x–t / v–t 同屏联动，斜率、面积与函数类型实时互译；数理进阶：A·f(B(x−h))+k 函数变换工坊与 Δx–t 追及相遇实验室';
    const subj = d.bySubject;
    const modes = d.examModes;
    const detail = `${d.experiments} 张实验卡（物理 ${subj.WL || 0} · 化学 ${subj.HX || 0} · 生物 ${subj.SW || 0}），${tools.length + 2} 个入口；欧姆定律闭环按“预测→运行→观测→解释”走通单实验会话，结果可恢复且只记活动回执；物理、化学、生物演示含交互实验台与教材核心实验台（${modes.phy || 0} / ${modes.chem || 0} / ${modes.bio || 0} 模式）；全真实验室提供纯 3D 第一人称（三科 19 站真实实验室场景、PPE 穿戴拦截、危废分类、安全引导与器材实操）；演示实验室保留 2.5D 演示用自由台面与 2.5D 第一人称；模型演示含化学 / 物理 / 生物模型、拼分子、反应组合、元素周期表与多维对比。`;
    return `<section class="page labkit-page">
      <div class="card labkit-bar">
        <div class="labkit-bar-lead"><span class="pill teal">${tools.length + 3} 个入口 · ${d.experiments} 张实验卡</span><b>实验目录与交互台</b><span class="labkit-sub" data-ex id="labkitNow">点入口直达单个演示台；也可按实验名速查。</span></div>
        <div class="labkit-quick-row">${quick}<button type="button" class="lab-quick" id="labkitOhmBtn" title="欧姆定律闭环：预测→运行→三组观测→解释，只记 B 类模拟证据">欧姆定律闭环</button><button type="button" class="lab-quick" id="labkitFullBtn" title="全真实验室：纯 3D 第一人称 · 三科 19 站真实实验室场景">全真实验室（3D）</button><a class="lab-quick" href="zones/lab/演示实验室.html?embed=1" target="_blank" rel="noopener" title="演示实验室（2.5D）：演示用自由台面与 2.5D 第一人称">演示实验室（2.5D）↗</a><button type="button" class="lab-quick" id="labkitShuliBtn" title="数理深潜：7 族函数动态参数 + 运动 x–t / v–t 同屏联动">数理深潜</button><button type="button" class="lab-quick" id="labkitShuliAdvBtn" title="数理进阶：函数变换工坊 + 追及相遇实验室">数理进阶</button><a class="lab-quick" href="zones/lab/三科实验室-3D样板.html" target="_blank" rel="noopener" title="三科 3D 实验室房间样板：WASD 走动，点设备标签进演示">三科 3D 实验室 ↗</a></div>
        <div class="labkit-search"><input id="labkitSearch" type="search" placeholder="按实验名 / 器材 / 考点直达…" aria-label="按实验名、器材或考点搜索实验" aria-controls="labkitResults" autocomplete="off" spellcheck="false"></div>
        <div class="labkit-bar-acts"><button type="button" class="btn ghost small" id="labkitHome" hidden>回到总台</button><a class="btn ghost small" href="zones/lab/实验索引.html" target="_blank" rel="noopener" title="按册 / 章 / 节查 103 个实验，点看卡片或去演示">实验索引（按册章节）↗</a><a class="btn ghost small" href="#toolbox">← 巧传成范</a><a class="btn ghost small" id="labkitOpen" href="${PORTAL}" target="_blank" rel="noopener" title="在当前选择的单个实验台/总台上单独开新窗口">新窗口 ↗</a></div>
      </div>
      <div class="labkit-results" id="labkitResults" role="listbox" aria-label="实验速查结果" hidden></div>
      <p class="labkit-help" data-ex>${esc(help)}。${esc(detail)}每个入口对应一个独立演示台，点开后可返回本页切换；实验卡适合查器材与步骤，交互台适合演示变量变化，模型台适合观察分子与反应式对应关系。交互演示台与实验目录、模型工具接入同一条工具链：从学科页、专题页或本页进入，都在工作台内打开，运行回执回到巧传成范。实验室开源包随应用分发，许可与来源保留在 zones/lab/LICENSE 与 zones/lab/README.md；若嵌入页没有加载，可点“新窗口 ↗”单独打开总台。</p>
      <div class="tool-embed lab-embed lab-embed-main">
        <iframe id="labkitFrame" src="${PORTAL_EMBED}" title="高中虚拟演示 · 总台" loading="eager" allow="clipboard-read; clipboard-write"></iframe>
      </div>
    </section>`;
  }

  function bind() {
    const input = root && root.querySelector('#labkitSearch');
    const box = root && root.querySelector('#labkitResults');
    const frame = root && root.querySelector('#labkitFrame');
    const home = root && root.querySelector('#labkitHome');
    const open = root && root.querySelector('#labkitOpen');
    const now = root && root.querySelector('#labkitNow');
    if (!input || !box || !frame) return;
    const d = labData();
    const items = d.catalog.map(function (it) {
      return {
        id: it.id,
        s: it.s || '',
        title: it.title || it.id,
        sub: [it.book, it.ch, it.type].filter(Boolean).join(' · '),
        kind: it.kind || 'visual',
        href: it.href || it.page || '',
        hay: String(it.hay || [it.title, it.id, it.book, it.ch].join(' ')).toLowerCase()
      };
    }).filter(function (it) { return it.href; });
    items.push({
      id: 'ohm-law',
      s: 'WL',
      title: '欧姆定律闭环 · 预测—观测—解释',
      sub: '物理 · 理想直流 MNA · 三组预测与观测 · B 类模拟证据',
      kind: 'slice',
      href: OHM_SLICE,
      hay: '欧姆定律 电流 电压 电阻 电路 探究 预测 观测 解释 模拟 闭环 物理 欧姆'
    });
    items.push({
      id: 'full-lab',
      s: '',
      title: '全真实验室 · 3D 第一人称',
      sub: '化学 / 生物 / 物理 19 站真 3D 实验室 · 按真实实验室场景布置 · 安全引导 / 电子终端 / 器材实操',
      kind: 'full',
      full: true,
      href: FULL_LAB,
      hay: '全真实验室 3D 第一人称 模拟器 虚拟实验室 真实场景 实验室 化学 生物 物理 器材 安全 终端 便签 批注 读数'
    });
    items.push({
      id: 'shuli-math',
      s: 'SX',
      title: '数理深潜 · 函数动态台',
      sub: '数学 · 7 族函数动态参数 + 运动 x–t / v–t 同屏联动',
      kind: 'visual',
      href: SHULI_MATH,
      hay: '数理深潜 函数 函数家族 一次函数 二次函数 幂函数 指数 对数 三角 运动 图像 斜率 面积 导数 数学'
    });
    items.push({
      id: 'shuli-phy',
      s: 'WL',
      title: '数理深潜 · 运动与函数联动',
      sub: '物理 · 匀速 / 匀变速运动场景 + x–t / v–t 同屏图像',
      kind: 'visual',
      href: SHULI_PHY,
      hay: '数理深潜 运动 函数 图像 x-t v-t 斜率 面积 匀变速 匀速 物理'
    });
    items.push({
      id: 'shuli-adv-math',
      s: 'SX',
      title: '数理进阶 · 函数变换与追及',
      sub: '数学 · A·f(B(x−h))+k 变换工坊 + 追及相遇 Δx–t 零点',
      kind: 'visual',
      href: ADV_MATH,
      hay: '数理进阶 函数变换 伸缩 翻折 平移 母函数 追及 相遇 零点 二次函数 数学'
    });
    items.push({
      id: 'shuli-adv-phy',
      s: 'WL',
      title: '数理进阶 · 追及相遇实验室',
      sub: '物理 · x–t 交点 + Δx–t 零点求相遇时刻与最小间距',
      kind: 'visual',
      href: ADV_PHY,
      hay: '数理进阶 追及 相遇 追不上 两次相遇 x-t 位移 间距 零点 运动学 物理'
    });
    let shown = [];
    let active = 0;
    const defaultNote = now ? now.textContent : '';
    const portalHref = PORTAL_EMBED;
    const safeEmbedHref = function (v) {
      const raw = String(v || '').trim();
      if (!raw || raw.indexOf('zones/lab/') !== 0 || raw.indexOf('..') >= 0 || raw.indexOf('://') >= 0 || raw.indexOf('\\') >= 0) return '';
      return raw;
    };
    const withLabTheme = function (url) {
      const s = String(url || '');
      if (!s || s.indexOf('zones/lab/') < 0 || /[?&](base|theme)=/.test(s)) return s;
      const h = document.documentElement;
      const b = h.getAttribute('data-base') === 'soviet' ? 'soviet' : 'coldlight';
      const t = h.getAttribute('data-theme') === 'night' ? 'night' : 'day';
      const hi = s.indexOf('#');
      const head = hi >= 0 ? s.slice(0, hi) : s;
      const tail = hi >= 0 ? s.slice(hi) : '';
      return head + (head.indexOf('?') >= 0 ? '&' : '?') + 'base=' + b + '&theme=' + t + tail;
    };
    const standaloneHref = function (v) {
      const cleaned = String(v || '').replace(/([?&])embed=1&?/, '$1').replace(/[?&]$/, '');
      return withLabTheme(cleaned);
    };
    const setHash = function (h) {
      try { history.replaceState(null, '', location.pathname + location.search + h); } catch (e) {}
    };

    function score(it, q, tokens) {
      let s = 10;
      if (it.title.toLowerCase() === q) s += 100;
      else if (it.title.toLowerCase().indexOf(q) === 0) s += 70;
      else if (it.title.toLowerCase().indexOf(q) >= 0) s += 45;
      for (let i = 0; i < tokens.length; i++) if (it.hay.indexOf(tokens[i]) < 0) return -1;
      for (let i = 0; i < tokens.length; i++) if (it.title.toLowerCase().indexOf(tokens[i]) >= 0) s += 8;
      return s;
    }

    function paint() {
      if (!shown.length) {
        box.hidden = true;
        box.innerHTML = '';
        input.removeAttribute('aria-activedescendant');
        return;
      }
      box.hidden = false;
      box.innerHTML = shown.map(function (it, i) {
        return `<button type="button" class="labkit-result${i === active ? ' on' : ''}" id="labkitRes${i}" role="option" aria-selected="${i === active}" data-idx="${i}">` +
          `<span class="labkit-res-tag s-${esc(it.s)}">${esc(SUBJ[it.s] || '实')}</span>` +
          `<span class="labkit-res-main"><b>${esc(it.title)}</b><small>${esc(it.sub)}</small></span>` +
          `<span class="labkit-res-go">${it.kind === 'catalog' ? '看实验卡' : (it.kind === 'full' ? '打开实验室' : (it.kind === 'slice' ? '做探究' : '打开演示'))}</span></button>`;
      }).join('');
      input.setAttribute('aria-activedescendant', 'labkitRes' + active);
    }

    function update() {
      const q = String(input.value || '').trim().toLowerCase();
      if (!q) {
        shown = [];
        active = 0;
        paint();
        return;
      }
      const tokens = q.split(/\s+/).filter(Boolean);
      shown = items.map(function (it) {
        return { it: it, s: score(it, q, tokens) };
      }).filter(function (x) { return x.s >= 0; }).sort(function (a, b) {
        return b.s - a.s || a.it.title.localeCompare(b.it.title, 'zh-Hans-CN');
      }).slice(0, 8).map(function (x) { return x.it; });
      active = 0;
      paint();
    }

    function select(it, opts) {
      if (!it) return;
      const o = opts || {};
      const custom = safeEmbedHref(o.href);
      const href = custom || it.href;
      frame.src = href;
      if (open) open.href = standaloneHref(href);
      if (now) now.textContent = '当前：' + it.title + '（' + (it.full ? '化学 / 生物 / 物理' : (SUBJ_FULL[it.s] || '实验')) + '）';
      if (home) home.hidden = false;
      if (root) root.dataset.lab = it.id || '';
      input.value = '';
      shown = [];
      paint();
      if (!o.fromRoute && it.id) setHash(it.full ? '#labkit/full-lab' : '#labkit/' + encodeURIComponent(it.id));
    }

    function backHome() {
      frame.src = portalHref;
      if (open) open.href = PORTAL;
      if (now) now.textContent = defaultNote;
      if (home) home.hidden = true;
      if (root) delete root.dataset.lab;
      input.value = '';
      shown = [];
      paint();
      setHash('#labkit');
    }

    function applyTarget(id, rawHref) {
      if (!id) { backHome(); return; }
      const it = id === 'full-lab' ? items.find(function (x) { return x.full; }) : items.find(function (x) { return x.id === id; });
      if (!it) {
        if (now) now.textContent = '没有这项实验：' + id;
        return;
      }
      select(it, { fromRoute: true, href: rawHref });
    }

    input.addEventListener('input', update);
    input.addEventListener('focus', update);
    input.addEventListener('keydown', function (ev) {
      if (!shown.length) return;
      if (ev.key === 'ArrowDown') { ev.preventDefault(); active = (active + 1) % shown.length; paint(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); active = (active - 1 + shown.length) % shown.length; paint(); }
      else if (ev.key === 'Enter') { ev.preventDefault(); select(shown[active] || shown[0]); }
      else if (ev.key === 'Escape') { ev.preventDefault(); input.value = ''; shown = []; paint(); }
    });
    box.addEventListener('click', function (ev) {
      const el = ev.target && ev.target.closest ? ev.target.closest('.labkit-result') : null;
      if (!el) return;
      select(shown[Number(el.dataset.idx)]);
    });
    if (home) home.addEventListener('click', backHome);
    /* 每个实验入口旁都带一个独立「↗」：主按钮在工作台内打开，↗ 单独开新窗口，不用先点进去再换。 */
    Array.prototype.forEach.call(root.querySelectorAll('.labkit-quick-row .lab-quick[data-id]'), function (btn) {
      if (btn.nextElementSibling && btn.nextElementSibling.classList.contains('lab-quick-new')) return;
      const id = btn.getAttribute('data-id');
      const url = (window.WB && typeof WB.toolWindowUrl === 'function') ? WB.toolWindowUrl(id) : '';
      if (!url) return;
      const a = document.createElement('a');
      a.className = 'lab-quick-new';
      a.href = withLabTheme(url);
      a.target = '_blank';
      a.rel = 'noopener';
      a.title = '单独开新窗口：' + (btn.textContent || '').trim();
      a.setAttribute('aria-label', a.title);
      a.textContent = '↗';
      btn.insertAdjacentElement('afterend', a);
    });
    /* 欧姆定律闭环与全真实验室不是工具表里的工具，各补一个独立「↗」新窗口入口。 */
    [['#labkitOhmBtn', OHM_SLICE], ['#labkitFullBtn', FULL_LAB], ['#labkitShuliBtn', SHULI_MATH], ['#labkitShuliAdvBtn', ADV_MATH]].forEach(function (pair) {
      const btn = root.querySelector(pair[0]);
      if (!btn || (btn.nextElementSibling && btn.nextElementSibling.classList.contains('lab-quick-new'))) return;
      const a = document.createElement('a');
      a.className = 'lab-quick-new';
      a.href = standaloneHref(pair[1]);
      a.target = '_blank';
      a.rel = 'noopener';
      a.title = '单独开新窗口：' + (btn.textContent || '').trim();
      a.setAttribute('aria-label', a.title);
      a.textContent = '↗';
      btn.insertAdjacentElement('afterend', a);
    });
    const fullBtn = root.querySelector('#labkitFullBtn');
    if (fullBtn) fullBtn.addEventListener('click', function () {
      select({ id: 'full-lab', s: '', title: '全真实验室 · 3D 第一人称', kind: 'full', full: true, href: FULL_LAB });
    });
    const ohmBtn = root.querySelector('#labkitOhmBtn');
    if (ohmBtn) ohmBtn.addEventListener('click', function () {
      select(items.find(function (x) { return x.id === 'ohm-law'; }));
    });
    const shuliBtn = root.querySelector('#labkitShuliBtn');
    if (shuliBtn) shuliBtn.addEventListener('click', function () {
      select(items.find(function (x) { return x.id === 'shuli-math'; }));
    });
    const shuliAdvBtn = root.querySelector('#labkitShuliAdvBtn');
    if (shuliAdvBtn) shuliAdvBtn.addEventListener('click', function () {
      select(items.find(function (x) { return x.id === 'shuli-adv-math'; }));
    });
    if (root) root.__labApply = applyTarget;
    const h = String(location.hash || '');
    const route = WB.router ? WB.router.resolve(h) : {};
    if (route && route.lab) {
      const q = h.indexOf('?') >= 0 ? h.slice(h.indexOf('?') + 1) : '';
      let raw = '';
      try { raw = new URLSearchParams(q).get('href') || ''; } catch (e) {}
      applyTarget(route.lab, raw);
    }
  }

  function onLabTarget(ev) {
    if (!root || typeof root.__labApply !== 'function') return;
    const d = (ev && ev.detail) || {};
    root.__labApply(d.lab || '', d.href || '');
  }
  window.addEventListener('wb-labkit-target', onLabTarget);

  function mount(host, ctx) {
    root = host;
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
    bind();
    let navBtn = document.querySelector('#nav [data-nav="labkit"]');
    if (!navBtn) {
      const box = document.querySelector('.rail-sub-tools');
      if (box) { box.insertAdjacentHTML('afterbegin', '<button data-nav="labkit">实验目录与交互台</button>'); navBtn = box.querySelector('[data-nav="labkit"]'); }
    }
    document.querySelectorAll('#nav button, #railSys button').forEach(function (b) { b.classList.toggle('active', b.dataset.nav === 'labkit'); });
    const group = navBtn && navBtn.closest('.rail-group');
    if (group) { group.classList.add('has-active'); group.open = true; }
    const kicker = document.getElementById('crumbKicker');
    const title = document.getElementById('crumbTitle');
    if (kicker) kicker.textContent = '巧传成范 · 实验目录与交互台';
    if (title) title.textContent = '实验目录与交互台';
  }

  function unmount(host) {
    const target = host || root;
    if (target) {
      target.innerHTML = '';
      delete target.dataset.wbModule;
      delete target.dataset.wbSlot;
    }
    root = null;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });

  const hash = (globalThis.location && globalThis.location.hash) || '';
  if (WB.router && typeof globalThis.render === 'function') {
    const d = WB.router.resolve(hash);
    if (d.view === 'labkit') globalThis.render();
  }
})(window.WB = window.WB || {});