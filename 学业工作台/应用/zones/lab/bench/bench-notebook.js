
(function (root) {
  'use strict';
  var KEY = 'sz-labbench-notebook-v1', MAX = 120;
  function storeOk() { try { return !!(root.localStorage && typeof root.localStorage.getItem === 'function'); } catch (e) { return false; } }
  function read() {
    if (!storeOk()) return [];
    try { var a = JSON.parse(root.localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function write(a) { if (!storeOk()) return; try { root.localStorage.setItem(KEY, JSON.stringify(a.slice(0, MAX))); } catch (e) { } }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function fmt(iso) {
    var d = new Date(iso); if (isNaN(d.getTime())) d = new Date();
    return {
      date: fmtDate(d),
      time: pad(d.getHours()) + ':' + pad(d.getMinutes()),
      week: '星期' + '日一二三四五六'.charAt(d.getDay()),
      full: d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
    };
  }
  function normSteps(a) { return (a || []).map(function (s) { return { text: String(s.text || ''), done: !!s.done }; }); }
  function normOps(a) { return (a || []).map(function (o) { return { time: String(o.time || ''), text: String(o.text || ''), tone: String(o.tone || '') }; }).filter(function (o) { return o.text; }); }
  function normCat(c) { return c && c.id ? { id: String(c.id), title: String(c.title || ''), relation: String(c.relation || ''), relationLabel: String(c.relationLabel || '') } : null; }
  function add(rec) {
    rec = rec || {};
    var list = read(), now = new Date(), iso = now.toISOString();
    var entry = {
      id: 'p' + now.getTime() + '-' + Math.floor(Math.random() * 1000),
      createdAt: iso, date: fmtDate(now), time: pad(now.getHours()) + ':' + pad(now.getMinutes()),
      subject: rec.subject || '', subjectName: rec.subjectName || '', station: rec.station || '', stationName: rec.stationName || '',
      taskId: rec.taskId || '', title: rec.title || '未命名实验', goal: rec.goal || '', catalog: normCat(rec.catalog),
      steps: normSteps(rec.steps), readouts: (rec.readouts || []).map(function (r) { return { label: String(r.label || ''), value: String(r.value == null ? '' : r.value) }; }),
      phenomena: (rec.phenomena || []).map(String), ops: normOps(rec.ops),
      conclusion: rec.conclusion ? { title: String(rec.conclusion.title || ''), lines: (rec.conclusion.lines || []).map(String) } : null,
      note: rec.note ? String(rec.note) : '', source: rec.source || 'LabBenchWork'
    };
    list.unshift(entry); write(list); return entry;
  }
  function get(id) { var a = read(); for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
  function updateNote(id, text) {
    var a = read();
    for (var i = 0; i < a.length; i++) if (a[i].id === id) { a[i].note = String(text == null ? '' : text); write(a); return a[i]; }
    return null;
  }
  function remove(id) { var a = read().filter(function (e) { return e.id !== id; }); write(a); return a.length; }
  function clear() { write([]); }
  function count() { return read().length; }
  function markdown(entries) {
    var list = entries || read(), out = ['# 全真实验室 · 实验记录本', '', '共 ' + list.length + ' 页 · 导出时间 ' + fmt(new Date().toISOString()).full, ''];
    list.slice().reverse().forEach(function (e, i) {
      out.push('## 第 ' + (i + 1) + ' 页 · ' + e.title);
      out.push('');
      out.push('- 日期：' + e.date + ' ' + e.time + '（' + fmt(e.createdAt).week + '）');
      out.push('- 地点：' + (e.stationName || e.station) + ' · ' + (e.subjectName || e.subject));
      if (e.goal) out.push('- 目的：' + e.goal);
      if (e.catalog && e.catalog.id) out.push('- 实验目录卡：' + e.catalog.id + (e.catalog.title ? ' · ' + e.catalog.title : '') + (e.catalog.relationLabel ? '（' + e.catalog.relationLabel + '）' : ''));
      out.push('');
      if (e.steps && e.steps.length) {
        out.push('### 实验步骤');
        e.steps.forEach(function (s) { out.push('- [' + (s.done ? 'x' : ' ') + '] ' + s.text); });
        out.push('');
      }
      if (e.ops && e.ops.length) {
        out.push('### 操作记录');
        e.ops.forEach(function (o) { out.push('- ' + (o.time ? o.time + ' ' : '') + o.text); });
        out.push('');
      }
      if (e.phenomena && e.phenomena.length) {
        out.push('### 现象与读数');
        e.phenomena.forEach(function (p) { out.push('- 现象：' + p); });
        (e.readouts || []).forEach(function (r) { out.push('- ' + r.label + '：' + r.value); });
        out.push('');
      }
      if (e.conclusion) {
        out.push('### 实验结论');
        if (e.conclusion.title) out.push('**' + e.conclusion.title + '**');
        (e.conclusion.lines || []).forEach(function (l) { out.push('- ' + l); });
        out.push('');
      }
      if (e.note) { out.push('### 我的记录'); out.push(e.note); out.push(''); }
      out.push('---'); out.push('');
    });
    return out.join('\n');
  }
  function csv(entries) {
    var list = entries || read(), rows = [['页码', '日期', '时间', '学科', '工位', '实验', '目录卡', '步骤完成', '现象', '结论', '操作记录', '我的记录']];
    list.slice().reverse().forEach(function (e, i) {
      var done = (e.steps || []).filter(function (s) { return s.done; }).length;
      rows.push([String(i + 1), e.date, e.time, e.subjectName || e.subject, e.stationName || e.station, e.title, e.catalog && e.catalog.id ? (e.catalog.id + (e.catalog.title ? ' ' + e.catalog.title : '')) : '', done + '/' + (e.steps || []).length,
        (e.phenomena || []).join('；'), e.conclusion ? (e.conclusion.title + ' ' + (e.conclusion.lines || []).join(' ')) : '',
        (e.ops || []).map(function (o) { return (o.time ? o.time + ' ' : '') + o.text; }).join(' | '), e.note || '']);
    });
    return rows.map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
  }
  function download(name, text, mime) {
    try {
      var blob = new root.Blob(['\ufeff' + text], { type: mime || 'text/plain;charset=utf-8' });
      var url = root.URL.createObjectURL(blob), a = root.document.createElement('a');
      a.href = url; a.download = name; root.document.body.appendChild(a); a.click();
      setTimeout(function () { try { root.document.body.removeChild(a); root.URL.revokeObjectURL(url); } catch (e) { } }, 60);
      return true;
    } catch (e) { return false; }
  }
  root.LabBenchNotebook = {
    version: '1.1.0', key: KEY,
    list: read, get: get, add: add, updateNote: updateNote, remove: remove, clear: clear, count: count,
    markdown: markdown, csv: csv, download: download, fmt: fmt
  };
})(typeof window !== 'undefined' ? window : globalThis);
