'use strict';

/**
 * 文档转 Markdown（本地服务）
 * 只负责：选文件 → 上传到本机 /api/convert/document → 展示预览与统计 → 下载 ZIP。
 * 解析在 tools/doc-convert/docconvert.py 中完成，前端不读取文件内容。
 */
(function initDocConvert() {
  var fileInput = document.getElementById('docFile');
  var drop = document.getElementById('docDrop');
  var chip = document.getElementById('docFileChip');
  var anchor = document.getElementById('docAnchor');
  var ocr = document.getElementById('docOcr');
  var pageImages = document.getElementById('docPageImages');
  var runBtn = document.getElementById('docRun');
  var downloadBtn = document.getElementById('docDownload');
  var copyBtn = document.getElementById('docCopy');
  var clearBtn = document.getElementById('docClear');
  var status = document.getElementById('docStatus');
  var error = document.getElementById('docError');
  var stats = document.getElementById('docStats');
  var preview = document.getElementById('docPreview');
  var warnings = document.getElementById('docWarnings');
  var badge = document.getElementById('docBadge');
  if (!fileInput || !runBtn || !preview) return;

  var apiBase = window.DOC_CONVERT_API || ((location.protocol === 'file:' || location.port === '8772') ? 'http://127.0.0.1:8090' : '');
  var selected = null;
  var markdown = '';
  var downloadUrl = '';
  var downloadName = '';
  var busy = false;

  function setStatus(text, isError) {
    status.textContent = text;
    status.classList.toggle('warn', !!isError);
  }

  function setError(text) {
    error.textContent = text || '';
    error.hidden = !text;
  }

  function setBadge(text, isError) {
    badge.textContent = text;
    badge.classList.toggle('warn', !!isError);
  }

  function humanSize(bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  }

  function renderChip() {
    if (!selected) {
      chip.hidden = true;
      chip.textContent = '';
      return;
    }
    chip.hidden = false;
    chip.textContent = '';
    var name = document.createElement('b');
    name.textContent = selected.name;
    var meta = document.createElement('span');
    meta.textContent = humanSize(selected.size);
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'doc-chip-remove';
    remove.textContent = '×';
    remove.setAttribute('aria-label', '移除文件');
    remove.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      selected = null;
      fileInput.value = '';
      renderChip();
      setStatus('已移除文件。');
    });
    chip.appendChild(name);
    chip.appendChild(meta);
    chip.appendChild(remove);
  }

  function choose(file) {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      setError('文件超过 50 MB；请先压缩或拆分。');
      return;
    }
    selected = file;
    setError('');
    renderChip();
    setStatus('已选择 ' + file.name + '；点「开始转换」。');
    setBadge('就绪', false);
  }

  fileInput.addEventListener('change', function () {
    choose(fileInput.files && fileInput.files[0]);
  });

  if (drop) {
    ['dragenter', 'dragover'].forEach(function (name) {
      drop.addEventListener(name, function (event) {
        event.preventDefault();
        drop.classList.add('is-over');
      });
    });
    ['dragleave', 'drop'].forEach(function (name) {
      drop.addEventListener(name, function (event) {
        event.preventDefault();
        drop.classList.remove('is-over');
      });
    });
    drop.addEventListener('drop', function (event) {
      var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      choose(file);
    });
  }

  function setBusy(value) {
    busy = value;
    runBtn.disabled = value;
    fileInput.disabled = value;
    runBtn.textContent = value ? '转换中…' : '开始转换';
  }

  function resetResult() {
    markdown = '';
    downloadUrl = '';
    downloadName = '';
    preview.value = '';
    stats.hidden = true;
    downloadBtn.disabled = true;
    copyBtn.disabled = true;
    warnings.hidden = true;
    warnings.textContent = '';
  }

  function renderStats(data) {
    var s = data.stats || {};
    document.getElementById('docPages').textContent = s.pages == null ? '—' : s.pages;
    document.getElementById('docAnchors').textContent = s.anchors == null ? '—' : s.anchors;
    document.getElementById('docChars').textContent = s.chars == null ? '—' : s.chars;
    document.getElementById('docAssets').textContent = s.assets == null ? '—' : s.assets;
    document.getElementById('docTime').textContent = s.elapsedSec == null ? '—' : s.elapsedSec + 's';
    stats.hidden = false;
    var list = s.warnings || [];
    if (list.length) {
      warnings.textContent = '转换提示：' + list.slice(0, 6).join('；') + (list.length > 6 ? '；等 ' + list.length + ' 条' : '');
      warnings.hidden = false;
    } else {
      warnings.hidden = true;
    }
  }

  function run() {
    if (busy) return;
    if (!selected) {
      setError('先选择一个文件。');
      return;
    }
    setError('');
    resetResult();
    setBusy(true);
    setBadge('转换中', false);
    setStatus('正在本地解析 ' + selected.name + '；扫描页会调用 OCR，可能需要几十秒。');

    var form = new FormData();
    form.append('file', selected);
    form.append('anchor', anchor.value);
    form.append('ocr', ocr.value);
    form.append('pageImages', pageImages.checked ? 'true' : 'false');

    fetch(apiBase + '/api/convert/document', { method: 'POST', body: form })
      .then(function (response) {
        return response.json().catch(function () { return null; }).then(function (payload) {
          if (!response.ok || !payload || !payload.ok) {
            var message = payload && payload.error && payload.error.message ? payload.error.message : ('HTTP ' + response.status);
            throw new Error(message);
          }
          return payload.data;
        });
      })
      .then(function (data) {
        markdown = data.markdown || '';
        downloadUrl = data.downloadUrl ? (data.downloadUrl.indexOf('http') === 0 ? data.downloadUrl : apiBase + data.downloadUrl) : '';
        downloadName = data.downloadName || ((data.name || 'document').replace(/\.[^.]+$/, '') + '.zip');
        preview.value = markdown;
        renderStats(data);
        downloadBtn.disabled = !downloadUrl;
        copyBtn.disabled = !markdown;
        setBadge('完成', false);
        setStatus('转换完成：' + (data.name || '文件') + (data.truncated ? '；预览已截断，请下载完整 ZIP。' : '。'));
        if (data.truncated) {
          warnings.hidden = false;
          warnings.textContent = '预览超过 30 万字符，已截断；完整内容在 ZIP 中。';
        }
      })
      .catch(function (err) {
        setBadge('失败', true);
        setStatus('转换失败。', true);
        var message = err && err.message ? err.message : '转换失败';
        if (/Failed to fetch|NetworkError|Load failed/i.test(message)) {
          message = '连接不到本地服务；请先在项目目录运行 npm start，并确认端口 8090 可访问。';
        }
        setError(message);
      })
      .finally(function () {
        setBusy(false);
      });
  }

  runBtn.addEventListener('click', run);

  downloadBtn.addEventListener('click', function () {
    if (!downloadUrl) return;
    var link = document.createElement('a');
    link.href = downloadUrl;
    link.download = downloadName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  });

  copyBtn.addEventListener('click', function () {
    if (!markdown) return;
    function done() { setStatus('Markdown 已复制到剪贴板。'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(markdown).then(done).catch(function () {
        preview.focus();
        preview.select();
        document.execCommand('copy');
        done();
      });
    } else {
      preview.focus();
      preview.select();
      document.execCommand('copy');
      done();
    }
  });

  clearBtn.addEventListener('click', function () {
    if (busy) return;
    selected = null;
    fileInput.value = '';
    renderChip();
    resetResult();
    setError('');
    setBadge('就绪', false);
    setStatus('已清空；选择文件后开始转换。');
  });

  renderChip();
})();
