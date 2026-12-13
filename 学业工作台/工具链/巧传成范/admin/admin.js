/* 巧传成范 · 管理后台逻辑（无框架，ES5） */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var TOKEN_KEY = 'tc.adminToken';

  var state = { token: '', tools: [], site: null, assets: [], resources: [] };

  /* ---------- 基础工具 ---------- */

  function esc(text) {
    return String(text === undefined || text === null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var toastTimer = null;
  function toast(message) {
    var el = $('#toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2000);
  }

  function showMsg(id, message, isError) {
    var el = $(id);
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    el.classList.toggle('err', Boolean(isError));
  }

  function getToken() {
    try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch (err) { return ''; }
  }

  function setToken(token) {
    state.token = token || '';
    try {
      if (token) sessionStorage.setItem(TOKEN_KEY, token);
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch (err) { /* 隐私模式下忽略 */ }
  }

  /* ---------- 请求封装 ---------- */

  function api(method, path, body) {
    var options = { method: method, headers: { 'Accept': 'application/json' } };
    if (state.token) options.headers['Authorization'] = 'Bearer ' + state.token;

    var isForm = false;
    if (body instanceof FormData) {
      options.body = body;
      isForm = true;
    } else if (body !== undefined && body !== null) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }

    return fetch(path, options).then(function (res) {
      return res.text().then(function (text) {
        var payload = null;
        try { payload = text ? JSON.parse(text) : null; } catch (err) { payload = null; }
        if (res.status === 401) {
          setToken('');
          applyAuthState();
          throw new Error('登录状态已失效，请重新登录');
        }
        if (!res.ok || !payload || payload.ok === false) {
          var message = payload && payload.error ? payload.error.message : ('请求失败（HTTP ' + res.status + '）');
          throw new Error(message);
        }
        return payload.data;
      });
    });
  }

  /* ---------- 登录态 ---------- */

  function applyAuthState() {
    var loggedIn = Boolean(state.token);
    $('#loginPanel').hidden = loggedIn;
    $('#workspace').hidden = !loggedIn;
    $('#logoutBtn').hidden = !loggedIn;
    $('#whoami').textContent = loggedIn ? '已登录，可维护站点内容' : '未登录';
  }

  $('#loginForm').addEventListener('submit', function (event) {
    event.preventDefault();
    var username = $('#loginUser').value.trim();
    var password = $('#loginPass').value;
    if (!username || !password) return;

    api('POST', '/api/auth/login', { username: username, password: password })
      .then(function (data) {
        setToken(data.token);
        applyAuthState();
        $('#loginMsg').hidden = true;
        toast('登录成功');
        loadAll();
      })
      .catch(function (err) { showMsg('#loginMsg', err.message, true); });
  });

  $('#logoutBtn').addEventListener('click', function () {
    api('POST', '/api/auth/logout', {}).catch(function () { /* 令牌已失效时忽略 */ }).then(function () {
      setToken('');
      applyAuthState();
      state.tools = [];
      toast('已退出登录');
    });
  });

  /* ---------- 概览与站点信息 ---------- */

  function loadStats() {
    return api('GET', '/api/stats').then(function (data) {
      $('#statTools').textContent = data.tools;
      $('#statVisible').textContent = data.visibleTools;
      $('#statAssets').textContent = data.assets;
      $('#statResources').textContent = data.resources === undefined ? '–' : data.resources;
      $('#updatedAt').textContent = '最近更新 ' + new Date(data.updatedAt).toLocaleString('zh-CN');
    });
  }

  function loadSite() {
    return api('GET', '/api/site').then(function (data) {
      state.site = data.site;
      $('#siteName').value = data.site.name || '';
      $('#siteBrand').value = data.site.brand || '';
      $('#siteTagline').value = data.site.tagline || '';
      $('#siteAnnouncement').value = data.site.announcement || '';
      $('#siteDescription').value = data.site.description || '';
    });
  }

  $('#siteForm').addEventListener('submit', function (event) {
    event.preventDefault();
    var payload = {
      name: $('#siteName').value.trim(),
      brand: $('#siteBrand').value.trim(),
      tagline: $('#siteTagline').value.trim(),
      announcement: $('#siteAnnouncement').value.trim(),
      description: $('#siteDescription').value.trim()
    };
    if (!payload.name) { showMsg('#siteMsg', '站点名称不能为空', true); return; }

    api('PUT', '/api/site', payload)
      .then(function () {
        showMsg('#siteMsg', '已保存，前台刷新后生效', false);
        toast('站点信息已保存');
        loadStats();
        loadAudit();
      })
      .catch(function (err) { showMsg('#siteMsg', err.message, true); });
  });

  /* ---------- 工具条目 ---------- */

  function renderTools() {
    var keyword = $('#toolSearch').value.trim().toLowerCase();
    var rows = state.tools.filter(function (tool) {
      if (!keyword) return true;
      return (tool.name + ' ' + tool.key + ' ' + (tool.category || '')).toLowerCase().indexOf(keyword) !== -1;
    });

    var tbody = $('#toolTable').querySelector('tbody');
    tbody.innerHTML = '';

    rows.forEach(function (tool, index) {
      var tr = document.createElement('tr');

      tr.innerHTML =
        '<td class="nowrap">' + esc(tool.order) + '</td>' +
        '<td>' + esc(tool.name) + '</td>' +
        '<td class="nowrap"><code>' + esc(tool.key) + '</code></td>' +
        '<td class="nowrap">' + esc(tool.category || '—') + '</td>' +
        '<td class="tagline">' + esc(tool.tagline || '') + '</td>' +
        '<td class="nowrap"><span class="badge ' + (tool.visible ? 'on' : 'off') + '">' + (tool.visible ? '已上架' : '已隐藏') + '</span></td>' +
        '<td class="row-actions">' +
          '<button class="btn ghost tiny" data-act="up" type="button">上移</button>' +
          '<button class="btn ghost tiny" data-act="down" type="button">下移</button>' +
          '<button class="btn ghost tiny" data-act="edit" type="button">编辑</button>' +
          '<button class="btn danger tiny" data-act="del" type="button">删除</button>' +
        '</td>';

      tr.querySelector('[data-act="up"]').addEventListener('click', function () { move(index, -1); });
      tr.querySelector('[data-act="down"]').addEventListener('click', function () { move(index, 1); });
      tr.querySelector('[data-act="edit"]').addEventListener('click', function () { openModal(tool); });
      tr.querySelector('[data-act="del"]').addEventListener('click', function () { removeTool(tool); });

      tbody.appendChild(tr);
    });

    $('#toolEmpty').hidden = rows.length > 0;
  }

  function loadTools() {
    return api('GET', '/api/tools?pageSize=100').then(function (data) {
      state.tools = data.items;
      renderTools();
    });
  }

  function move(index, delta) {
    var target = index + delta;
    if (target < 0 || target >= state.tools.length) return;
    var list = state.tools.slice();
    var tmp = list[index];
    list[index] = list[target];
    list[target] = tmp;

    api('POST', '/api/tools/reorder', { ids: list.map(function (item) { return item.id; }) })
      .then(function (items) {
        state.tools = items;
        renderTools();
        toast('顺序已更新');
      })
      .catch(function (err) { toast(err.message); });
  }

  function removeTool(tool) {
    if (!window.confirm('确定删除「' + tool.name + '」这一条目？删除后前台不再显示该条目。')) return;
    api('DELETE', '/api/tools/' + encodeURIComponent(tool.id))
      .then(function () {
        toast('已删除');
        loadTools();
        loadStats();
        loadAudit();
      })
      .catch(function (err) { toast(err.message); });
  }

  function openModal(tool) {
    $('#modalTitle').textContent = tool ? '编辑条目' : '新增条目';
    $('#toolId').value = tool ? tool.id : '';
    $('#toolName').value = tool ? tool.name : '';
    $('#toolKey').value = tool ? tool.key : '';
    $('#toolCategory').value = tool ? (tool.category || '') : '';
    $('#toolOrder').value = tool ? tool.order : state.tools.length + 1;
    $('#toolTagline').value = tool ? (tool.tagline || '') : '';
    $('#toolVisible').checked = tool ? Boolean(tool.visible) : true;
    $('#toolModal').hidden = false;
  }

  function closeModal() { $('#toolModal').hidden = true; }

  $('#newToolBtn').addEventListener('click', function () { openModal(null); });
  $('#modalCancel').addEventListener('click', closeModal);
  $('#toolModal').addEventListener('click', function (event) {
    if (event.target === $('#toolModal')) closeModal();
  });

  $('#toolForm').addEventListener('submit', function (event) {
    event.preventDefault();
    var id = $('#toolId').value;
    var payload = {
      name: $('#toolName').value.trim(),
      key: $('#toolKey').value.trim(),
      category: $('#toolCategory').value.trim(),
      order: Number($('#toolOrder').value) || undefined,
      tagline: $('#toolTagline').value.trim(),
      visible: $('#toolVisible').checked
    };
    if (!payload.name || !payload.key) { toast('名称与标识不能为空'); return; }

    var request = id
      ? api('PUT', '/api/tools/' + encodeURIComponent(id), payload)
      : api('POST', '/api/tools', payload);

    request.then(function () {
      closeModal();
      toast(id ? '条目已更新' : '条目已新增');
      loadTools();
      loadStats();
      loadAudit();
    }).catch(function (err) { toast(err.message); });
  });

  $('#toolSearch').addEventListener('input', renderTools);

  /* ---------- 资料索引 ---------- */

  function renderResources() {
    var keyword = $('#resSearch').value.trim().toLowerCase();
    var rows = state.resources.filter(function (item) {
      if (!keyword) return true;
      return (item.tag + ' ' + item.title + ' ' + (item.path || '') + ' ' + (item.note || '')).toLowerCase().indexOf(keyword) !== -1;
    });

    var tbody = $('#resTable').querySelector('tbody');
    tbody.innerHTML = '';

    rows.forEach(function (item) {
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td class="nowrap">' + esc(item.order) + '</td>' +
        '<td class="nowrap">' + esc(item.tag || '—') + '</td>' +
        '<td>' + esc(item.title) + '</td>' +
        '<td class="tagline"><code>' + esc(item.path || '') + '</code></td>' +
        '<td class="tagline">' + esc(item.note || '') + '</td>' +
        '<td class="row-actions">' +
          '<button class="btn ghost tiny" data-act="edit" type="button">编辑</button>' +
          '<button class="btn danger tiny" data-act="del" type="button">删除</button>' +
        '</td>';
      tr.querySelector('[data-act="edit"]').addEventListener('click', function () { openResModal(item); });
      tr.querySelector('[data-act="del"]').addEventListener('click', function () { removeResource(item); });
      tbody.appendChild(tr);
    });

    $('#resEmpty').hidden = rows.length > 0;
  }

  function loadResources() {
    return api('GET', '/api/resources').then(function (data) {
      state.resources = data.items || [];
      renderResources();
    });
  }

  function openResModal(item) {
    $('#resModalTitle').textContent = item ? '编辑资料' : '新增资料';
    $('#resId').value = item ? item.id : '';
    $('#resTag').value = item ? (item.tag || '') : '资料';
    $('#resTitle').value = item ? item.title : '';
    $('#resPath').value = item ? (item.path || '') : '';
    $('#resNote').value = item ? (item.note || '') : '';
    $('#resOrder').value = item ? item.order : state.resources.length + 1;
    $('#resModal').hidden = false;
  }

  function closeResModal() { $('#resModal').hidden = true; }

  function removeResource(item) {
    if (!window.confirm('确定删除资料「' + item.title + '」？')) return;
    api('DELETE', '/api/resources/' + encodeURIComponent(item.id))
      .then(function () {
        toast('资料已删除');
        loadResources();
        loadStats();
        loadAudit();
      })
      .catch(function (err) { toast(err.message); });
  }

  $('#newResBtn').addEventListener('click', function () { openResModal(null); });

  $('#scanResBtn').addEventListener('click', function () {
    var raw = window.prompt('要扫描的目录，逗号分隔（每个目录最多向下 3 层，单次最多新增 100 条）', 'E:\\电子书,E:\\高中系统工程');
    if (!raw) return;
    var roots = raw.split(/[,，;；]/).map(function (item) { return item.trim(); }).filter(Boolean);
    if (!roots.length) { toast('没有可扫描的目录'); return; }
    var button = this;
    button.disabled = true;
    button.textContent = '扫描中…';
    api('POST', '/api/resources/scan', { roots: roots, depth: 3, limit: 100 })
      .then(function (result) {
        toast('扫描 ' + result.scanned + ' 个文件 · 新增 ' + result.added + ' 条 · 跳过 ' + result.skipped + ' 条');
        loadResources();
        loadStats();
        loadAudit();
      })
      .catch(function (err) { toast(err.message); })
      .then(function () {
        button.disabled = false;
        button.textContent = '扫描目录';
      });
  });

  $('#resCancel').addEventListener('click', closeResModal);
  $('#resModal').addEventListener('click', function (event) {
    if (event.target === $('#resModal')) closeResModal();
  });

  $('#resForm').addEventListener('submit', function (event) {
    event.preventDefault();
    var id = $('#resId').value;
    var payload = {
      tag: $('#resTag').value.trim(),
      title: $('#resTitle').value.trim(),
      path: $('#resPath').value.trim(),
      note: $('#resNote').value.trim(),
      order: Number($('#resOrder').value) || undefined
    };
    if (!payload.title) { toast('标题不能为空'); return; }

    var request = id
      ? api('PUT', '/api/resources/' + encodeURIComponent(id), payload)
      : api('POST', '/api/resources', payload);

    request.then(function () {
      closeResModal();
      toast(id ? '资料已更新' : '资料已新增');
      loadResources();
      loadStats();
      loadAudit();
    }).catch(function (err) { toast(err.message); });
  });

  $('#resSearch').addEventListener('input', renderResources);

  /* ---------- 素材库 ---------- */

  function renderAssets() {
    var grid = $('#assetGrid');
    grid.innerHTML = '';

    state.assets.forEach(function (asset) {
      var box = document.createElement('div');
      box.className = 'asset';

      var isImage = /image\//.test(asset.mime);
      var thumb = isImage
        ? '<img src="' + esc(asset.url) + '" alt="' + esc(asset.originalName) + '" loading="lazy" />'
        : '<span>' + esc((asset.mime.split('/')[1] || 'file').toUpperCase()) + '</span>';

      box.innerHTML =
        '<div class="thumb">' + thumb + '</div>' +
        '<div class="name">' + esc(asset.title || asset.originalName) + '</div>' +
        '<div class="meta">' + (asset.size / 1024).toFixed(1) + ' KB · ' + esc(new Date(asset.createdAt).toLocaleDateString('zh-CN')) + '</div>' +
        '<div class="ops">' +
          '<a class="btn ghost tiny" href="' + esc(asset.url) + '" target="_blank" rel="noopener">查看</a>' +
          '<button class="btn danger tiny" type="button">删除</button>' +
        '</div>';

      box.querySelector('button').addEventListener('click', function () {
        if (!window.confirm('确定删除素材「' + (asset.title || asset.originalName) + '」？')) return;
        api('DELETE', '/api/assets/' + encodeURIComponent(asset.id))
          .then(function () {
            toast('素材已删除');
            loadAssets();
            loadStats();
            loadAudit();
          })
          .catch(function (err) { toast(err.message); });
      });

      grid.appendChild(box);
    });

    $('#assetEmpty').hidden = state.assets.length > 0;
  }

  function loadAssets() {
    return api('GET', '/api/assets?pageSize=100').then(function (data) {
      state.assets = data.items;
      renderAssets();
    });
  }

  $('#uploadForm').addEventListener('submit', function (event) {
    event.preventDefault();
    var input = $('#uploadFile');
    if (!input.files || !input.files.length) { toast('请先选择文件'); return; }

    var form = new FormData();
    form.append('file', input.files[0]);
    form.append('title', $('#uploadTitle').value.trim());

    var button = $('#uploadForm').querySelector('button');
    button.disabled = true;
    button.textContent = '上传中…';

    api('POST', '/api/assets', form)
      .then(function (asset) {
        toast('已上传 ' + asset.originalName);
        input.value = '';
        $('#uploadTitle').value = '';
        loadAssets();
        loadStats();
        loadAudit();
      })
      .catch(function (err) { toast(err.message); })
      .then(function () {
        button.disabled = false;
        button.textContent = '上传';
      });
  });

  /* ---------- 操作日志 ---------- */

  function loadAudit() {
    return api('GET', '/api/audit?limit=40').then(function (items) {
      var list = $('#auditList');
      list.innerHTML = '';
      if (!items.length) {
        list.innerHTML = '<li><strong>暂无记录</strong></li>';
        return;
      }
      items.forEach(function (item) {
        var li = document.createElement('li');
        li.innerHTML = '<time>' + esc(new Date(item.at).toLocaleString('zh-CN')) + '</time>' +
          '<strong>' + esc(item.action || '') + '</strong>' +
          '<span>' + esc(item.name || item.username || item.id || '') + '</span>';
        list.appendChild(li);
      });
    });
  }

  $('#refreshAudit').addEventListener('click', function () {
    loadAudit().then(function () { toast('日志已刷新'); }).catch(function (err) { toast(err.message); });
  });

  /* ---------- 启动 ---------- */

  function loadAll() {
    if (!state.token) return;
    Promise.all([loadStats(), loadSite(), loadTools(), loadResources(), loadAssets(), loadAudit()])
      .catch(function (err) {
        if (err && err.message) toast(err.message);
      });
  }

  setToken(getToken());
  applyAuthState();
  if (state.token) loadAll();
})();
