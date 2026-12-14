/* 顶栏与通用交互：主题、侧栏/右栏密度、返回键、面板折叠。与业务视图无关，独立于 app.js 主循环。 */



/* 顶栏直接调侧栏密度与右栏，不再绕设置面板 */
(function bindQuickToggles(){
  const btnRail = document.getElementById('railDensityBtn');
  const btnRight = document.getElementById('rightRailBtn');
  const sync = () => {
    const s = (window.WBSettings && window.WBSettings.get()) || {};
    if (btnRail) {
      btnRail.textContent = s.railIcon ? '▥' : '▤';
      btnRail.title = s.railIcon ? '侧栏：图标（点击切紧凑）' : '侧栏：紧凑（点击切图标）';
      btnRail.setAttribute('aria-pressed', s.railIcon ? 'true' : 'false');
    }
    if (btnRight) {
      const on = s.rightRail !== false;
      btnRight.textContent = on ? '◫' : '◨';
      btnRight.title = on ? '右栏：显示（点击隐藏）' : '右栏：隐藏（点击显示）';
      btnRight.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  };
  if (btnRail) btnRail.addEventListener('click', () => {
    const s = (window.WBSettings && window.WBSettings.get()) || {};
    if (window.WBSettings) window.WBSettings.set({ railIcon: !s.railIcon });
    sync();
  });
  if (btnRight) btnRight.addEventListener('click', () => {
    const s = (window.WBSettings && window.WBSettings.get()) || {};
    if (window.WBSettings) window.WBSettings.set({ rightRail: s.rightRail === false });
    sync();
  });
  sync();
  setTimeout(sync, 800);
})();

/* 侧栏只有两态：紧凑 176、图标 64；宽度写死，不做水平拖拽 */
(function bindRailWidth(){
  const COMPACT = 176, ICON = 64;
  const root = document.documentElement;
  const paint = () => {
    const on = !!((window.WBSettings && window.WBSettings.get()) || {}).railIcon;
    root.style.setProperty('--rail-w', (on ? ICON : COMPACT) + 'px');
    document.body.classList.toggle('rail-icon', on);
  };
  window.addEventListener('wb:apply', paint);
  if (window.WBSettings && window.WBSettings.ready) paint();
  setTimeout(paint, 300);
})();
/* 顶栏返回：先进浏览器历史；历史走不动时按当前页面回到上一层，任何位置都能退 */
function backFallback(hash){
  const h = String(hash || location.hash || '');
  if (/^#?\/?(subject|board|card|lab)\//.test(h)) return 'knowledge';
  if (/^#?\/?(knowledge|toolbox|build)$/.test(h)) return 'today';
  return 'today';
}
(function bindBack(){
  const btn = document.getElementById('backBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const before = location.hash;
    if (history.length > 1) {
      history.back();
      setTimeout(() => {
        if (location.hash === before) navigate(backFallback(before));
      }, 220);
      return;
    }
    navigate(backFallback(before));
  });
})();

/* 面板折叠：点 section-title 里的标题收起 / 展开，状态按标题记住 */
(function bindCardFold(){
  const KEY = 'wb-fold-titles';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const save = m => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} };
  const titleOf = card => {
    const h = card.querySelector(':scope > .section-title h2, :scope > .section-title .section-title');
    return h ? h.textContent.trim().slice(0, 40) : '';
  };
  const apply = () => {
    const map = read();
    document.querySelectorAll('#view .card, #view .sec-card').forEach(card => {
      if (!card.querySelector(':scope > .section-title')) return;
      const k = titleOf(card);
      if (!k) return;
      card.classList.toggle('is-folded', !!map[k]);
    });
  };
  document.addEventListener('click', e => {
    const h = e.target.closest('#view .section-title h2');
    if (!h) return;
    const card = h.closest('.card, .sec-card');
    if (!card || !card.querySelector(':scope > .section-title')) return;
    const k = titleOf(card);
    if (!k) return;
    const map = read();
    const next = !card.classList.contains('is-folded');
    card.classList.toggle('is-folded', next);
    if (next) map[k] = 1; else delete map[k];
    save(map);
  });
  const view = document.getElementById('view');
  if (view && 'MutationObserver' in window) {
    new MutationObserver(() => requestAnimationFrame(apply)).observe(view, { childList: true, subtree: true });
  }
  apply();
})();
