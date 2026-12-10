/* 墨矩器集 · 反应类型模块
 * 两层分类：上位分类（组成变化 / 氧化还原 / 离子反应 / 有机反应 / 配位反应）
 * → 下位类型（置换、复分解、电化学、取代、加成……）→ 具体反应。
 * 化学分类天然存在交叉归属，因此列表按“主路径 + 交叉标签”展示，不把交叉反应强行塞进单棵树。
 *
 * 2026-11-28 重排：分类范围、类型选择、当前类型、类型索引四层。
 * 主结果始终可见；同类反应、考场落点、同属下位类型用原生 details 折叠。
 */
(function () {
  'use strict';

  var DATA = window.MOJU_SOLVER_DATA;
  if (!DATA || !Array.isArray(DATA.reactions)) return;

  var REACTIONS = DATA.reactions;
  var GROUPS = Array.isArray(DATA.reactionGroups) ? DATA.reactionGroups : [];
  var GROUP_BY_ID = {};
  GROUPS.forEach(function (group) { GROUP_BY_ID[group.id] = group; });

  var state = { group: 'all', sub: 'all', query: '', selected: '' };
  var els = {};
  var ready = false;

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function normal(text) {
    return String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  }
  function pad2(value) {
    return value < 10 ? '0' + value : String(value);
  }
  function currentGroup() {
    return state.group === 'all' ? null : GROUP_BY_ID[state.group] || null;
  }
  function currentSub() {
    var group = currentGroup();
    if (!group || state.sub === 'all') return null;
    for (var i = 0; i < group.subs.length; i += 1) {
      if (group.subs[i].id === state.sub) return group.subs[i];
    }
    return null;
  }
  function groupCount(id) {
    return REACTIONS.filter(function (item) {
      return (item.groups || [item.group]).indexOf(id) !== -1;
    }).length;
  }
  function subCount(group, sub) {
    return REACTIONS.filter(function (item) {
      return (item.groups || [item.group]).indexOf(group.id) !== -1 &&
        (item.subs || [item.sub]).indexOf(sub.id) !== -1;
    }).length;
  }
  function primaryPath(item) {
    if (Array.isArray(item.path) && item.path.length) return item.path.slice();
    var group = GROUP_BY_ID[item.group];
    var sub = group ? group.subs.filter(function (entry) { return entry.id === item.sub; })[0] : null;
    return [group ? group.name : item.family || '未分类', sub ? sub.name : '未细分'];
  }
  function matches(item) {
    if (state.group !== 'all' && (item.groups || [item.group]).indexOf(state.group) === -1) return false;
    if (state.sub !== 'all' && (item.subs || [item.sub]).indexOf(state.sub) === -1) return false;
    if (!state.query) return true;
    var path = primaryPath(item);
    var haystack = [item.name, path.join(' '), (item.crossPaths || []).join(' '), item.short, item.essence, item.ion, item.examTip,
      (item.tags || []).join(' '), (item.triggers || []).join(' ')].join(' ').toLowerCase();
    return haystack.indexOf(state.query.toLowerCase()) !== -1;
  }
  function visibleList() {
    return REACTIONS.filter(matches);
  }
  function selectedItem() {
    for (var i = 0; i < REACTIONS.length; i += 1) {
      if (REACTIONS[i].id === state.selected) return REACTIONS[i];
    }
    return null;
  }
  function firstVisible() {
    var list = visibleList();
    return list.length ? list[0] : null;
  }

  function renderFamilies() {
    if (!els.families) return;
    var entries = [{ id: 'all', name: '全部' }].concat(GROUPS.map(function (group) {
      return { id: group.id, name: group.name, count: groupCount(group.id), note: group.note };
    }));
    els.families.innerHTML = entries.map(function (entry) {
      var active = state.group === entry.id;
      var label = entry.name + (entry.id === 'all' ? '' : ' ' + groupCount(entry.id));
      return '<button class="chip chem-family' + (active ? ' active' : '') + '" type="button" data-group="' +
        esc(entry.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '" title="' + esc(entry.note || '查看全部反应类型') + '">' +
        esc(label) + '</button>';
    }).join('');
  }

  function renderSubfamilies() {
    if (!els.subfamilies) return;
    var group = currentGroup();
    if (!group) {
      els.subfamilies.innerHTML = '';
      return;
    }
    var subs = [{ id: 'all', name: '全部下位', count: REACTIONS.filter(function (item) {
      return (item.groups || [item.group]).indexOf(group.id) !== -1;
    }).length }].concat(group.subs.map(function (sub) {
      return { id: sub.id, name: sub.name, count: subCount(group, sub), note: sub.note };
    }));
    els.subfamilies.innerHTML = subs.map(function (sub) {
      var active = state.sub === sub.id;
      return '<button class="chip chem-subfamily' + (active ? ' active' : '') + '" type="button" data-sub="' +
        esc(sub.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '" title="' + esc(sub.note || '') + '">' +
        esc(sub.name + ' ' + sub.count) + '</button>';
    }).join('');
  }

  function renderPath() {
    if (!els.path) return;
    var group = currentGroup();
    var sub = currentSub();
    var text;
    if (state.query) {
      text = '搜索「' + state.query + '」 · 找到 ' + visibleList().length + ' 类';
    } else if (sub) {
      text = group.name + ' / ' + sub.name + ' · ' + (sub.note || '');
    } else if (group) {
      text = group.name + ' · ' + (group.note || '');
    } else {
      text = '全部反应 · ' + REACTIONS.length + ' 类';
    }
    els.path.textContent = text;
  }

  function renderPickOptions() {
    if (!els.typeSelect) return;
    var list = visibleList();
    var html = '';
    GROUPS.forEach(function (group) {
      var items = list.filter(function (item) {
        return primaryPath(item)[0] === group.name;
      });
      if (!items.length) return;
      html += '<optgroup label="' + esc(group.name + ' ' + items.length) + '">';
      items.forEach(function (item) {
        html += '<option value="' + esc(item.id) + '">' + esc(item.name) + '</option>';
      });
      html += '</optgroup>';
    });
    if (!list.length) {
      html = '<option value="">没有匹配的类型</option>';
    }
    els.typeSelect.innerHTML = html;
    els.typeSelect.disabled = !list.length;
    if (selectedItem()) els.typeSelect.value = state.selected;
    if (els.matchNote) {
      els.matchNote.textContent = state.query
        ? '搜索命中 ' + list.length + ' / ' + REACTIONS.length + ' 类'
        : (state.group === 'all' ? '' : '当前范围 ' + list.length + ' / ' + REACTIONS.length + ' 类');
    }
    if (els.searchClear) els.searchClear.hidden = !state.query;
    if (els.indexCount) els.indexCount.textContent = list.length + ' / ' + REACTIONS.length + ' 类';
    if (els.count) els.count.textContent = list.length + ' / ' + REACTIONS.length + ' 类';
  }

  function renderList() {
    if (!els.list) return;
    var list = visibleList();
    if (!list.length) {
      els.list.innerHTML = '<div class="chem-empty">没有匹配的类型。换一个反应物、离子或分类再试。</div>';
      return;
    }
    els.list.innerHTML = list.map(function (item) {
      var path = primaryPath(item);
      var cross = (item.crossPaths || []).length ? '<span class="chem-item-cross">交叉：' + esc((item.crossPaths || []).join('；')) + '</span>' : '';
      return '<button class="chem-item' + (item.id === state.selected ? ' is-active' : '') + '" type="button" data-reaction="' + esc(item.id) + '" aria-pressed="' +
        (item.id === state.selected ? 'true' : 'false') + '">' +
        '<span class="chem-item-top"><b>' + esc(item.name) + '</b><em>' + esc(path[1]) + '</em></span>' +
        '<span class="chem-item-short">' + esc(item.short) + '</span>' +
        '<span class="chem-item-ion">' + esc(item.ion) + '</span>' +
        cross +
        '</button>';
    }).join('');
  }

  function renderDetail() {
    if (!els.detail) return;
    var item = selectedItem();
    if (!item) {
      els.detail.innerHTML = '<div class="chem-empty chem-detail-empty"><b>选一个反应类型</b><p>先在「选择类型」里选一个，或展开下方「类型索引」后点选。</p></div>';
      return;
    }
    var path = primaryPath(item);
    var group = GROUP_BY_ID[item.group];
    var cross = (item.crossPaths || []).map(function (entry) { return '<span class="chip chem-cross-tag">' + esc(entry) + '</span>'; }).join('');
    var siblings = group ? '<details class="fold-native chem-detail-fold">' +
      '<summary><span class="goal-summary-main">同属下位类型</span>' +
      '<span class="chem-fold-note">' + esc(group.name) + ' · ' + group.subs.length + ' 类</span></summary>' +
      '<div class="chem-fold-body"><div class="chem-siblings"><p>' + group.subs.map(function (sub) {
        return '<span>' + esc(sub.name) + '</span>';
      }).join('') + '</p></div></div></details>' : '';
    var tags = (item.tags || []).map(function (tag) { return '<span class="chip chem-tag">' + esc(tag) + '</span>'; }).join('');
    var examples = (item.examples || []).map(function (example, index) {
      return '<div class="chem-example"><span class="chem-example-no">' + pad2(index + 1) + '</span>' +
        '<div><code>' + esc(example.eq) + '</code><p>' + esc(example.note) + '</p></div></div>';
    }).join('');
    els.detail.innerHTML =
      '<div class="chem-detail-head">' +
        '<div><span class="graph-kicker">REACTION PROFILE</span><h3>' + esc(item.name) + '</h3><p>' + esc(item.short) + '</p></div>' +
        '<span class="pill chem-detail-mark">离子本质</span>' +
      '</div>' +
      '<div class="chem-classify">' +
        '<span>上位分类<b>' + esc(path[0]) + '</b></span>' +
        '<span>下位类型<b>' + esc(path[1]) + '</b></span>' +
        (cross ? '<span class="chem-classify-cross">交叉归属' + cross + '</span>' : '') +
      '</div>' +
      '<p class="chem-essence"><strong>共同本质</strong>' + esc(item.essence) + '</p>' +
      '<div class="chem-equation"><span>离子方程式</span><code>' + esc(item.ion) + '</code></div>' +
      '<details class="fold-native chem-detail-fold">' +
        '<summary><span class="goal-summary-main">同类反应</span>' +
        '<span class="chem-fold-note">同一类型 · 不同方程式</span></summary>' +
        '<div class="chem-fold-body"><div class="chem-examples">' + examples + '</div></div>' +
      '</details>' +
      '<details class="fold-native chem-detail-fold">' +
        '<summary><span class="goal-summary-main">考场落点</span>' +
        '<span class="chem-fold-note">判断与书写</span></summary>' +
        '<div class="chem-fold-body"><div class="chem-tip"><p>' + esc(item.examTip) + '</p></div></div>' +
      '</details>' +
      siblings +
      '<div class="chem-tags">' + tags + '<button class="chip chem-tag chem-tag-link" type="button" data-chem-goto-solve="1">去解题台</button></div>';
  }

  function ensureSelection() {
    var current = selectedItem();
    if (!current || !matches(current)) {
      var next = firstVisible();
      state.selected = next ? next.id : '';
    }
  }

  function render() {
    ensureSelection();
    renderFamilies();
    renderSubfamilies();
    renderPath();
    renderList();
    renderPickOptions();
    renderDetail();
  }

  function select(id) {
    var item = null;
    for (var i = 0; i < REACTIONS.length; i += 1) {
      if (REACTIONS[i].id === id) { item = REACTIONS[i]; break; }
    }
    if (!item) return false;
    state.group = 'all';
    state.sub = 'all';
    state.query = '';
    if (els.search) els.search.value = '';
    state.selected = item.id;
    render();
    return true;
  }

  function bind() {
    if (els.families) {
      els.families.addEventListener('click', function (event) {
        var button = event.target.closest('.chem-family');
        if (!button) return;
        state.group = button.getAttribute('data-group') || 'all';
        state.sub = 'all';
        state.selected = '';
        render();
      });
    }
    if (els.subfamilies) {
      els.subfamilies.addEventListener('click', function (event) {
        var button = event.target.closest('.chem-subfamily');
        if (!button) return;
        state.sub = button.getAttribute('data-sub') || 'all';
        state.selected = '';
        render();
      });
    }
    if (els.typeSelect) {
      els.typeSelect.addEventListener('change', function () {
        state.selected = els.typeSelect.value || '';
        render();
      });
    }
    if (els.list) {
      els.list.addEventListener('click', function (event) {
        var button = event.target.closest('.chem-item');
        if (!button) return;
        state.selected = button.getAttribute('data-reaction');
        render();
      });
    }
    if (els.search) {
      els.search.addEventListener('input', function () {
        state.query = normal(els.search.value);
        state.selected = '';
        render();
      });
    }
    if (els.searchClear) {
      els.searchClear.addEventListener('click', function () {
        state.query = '';
        state.selected = '';
        if (els.search) {
          els.search.value = '';
          els.search.focus();
        }
        render();
      });
    }
    if (els.detail) {
      els.detail.addEventListener('click', function (event) {
        if (!event.target.closest('[data-chem-goto-solve]')) return;
        var item = selectedItem();
        if (window.MOJ_APP && window.MOJ_APP.navigate) {
          window.MOJ_APP.navigate('solve');
          setTimeout(function () {
            if (window.MOJ_SOLVE && window.MOJ_SOLVE.seedReaction) {
              window.MOJ_SOLVE.seedReaction(item ? item.name : '');
            } else if (window.MOJ_SOLVE && window.MOJ_SOLVE.focusInput) {
              window.MOJ_SOLVE.focusInput();
            }
          }, 80);
        }
      });
    }
  }

  function init() {
    if (ready) return;
    var panel = $('#panel-chem');
    if (!panel) return;
    els.count = $('#chemCount', panel);
    els.search = $('#chemSearch', panel);
    els.searchClear = $('#chemSearchClear', panel);
    els.families = $('#chemFamilies', panel);
    els.subfamilies = $('#chemSubfamilies', panel);
    els.path = $('#chemPath', panel);
    els.typeSelect = $('#chemTypeSelect', panel);
    els.pickNote = $('#chemPickNote', panel);
    els.matchNote = $('#chemMatchNote', panel);
    els.list = $('#chemList', panel);
    els.detail = $('#chemDetail', panel);
    els.indexCount = $('#chemIndexCount', panel);
    state.selected = 'metal-water';
    bind();
    render();
    ready = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.MOJ_CHEM = {
    groups: GROUPS.map(function (group) { return group.name; }),
    list: function () { return REACTIONS.map(function (item) { return item; }); },
    current: function () { return selectedItem(); },
    select: select,
    filterGroup: function (id) {
      state.group = GROUP_BY_ID[id] ? id : 'all';
      state.sub = 'all';
      state.selected = '';
      render();
    },
    filterFamily: function (name) {
      var match = GROUPS.filter(function (group) { return group.name === name; })[0];
      state.group = match ? match.id : 'all';
      state.sub = 'all';
      state.selected = '';
      render();
    },
    refresh: render
  };
}());
