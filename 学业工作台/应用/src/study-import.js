(function (WB) {
  'use strict';

  function LS() { return WB.learningState; }
  function decodeBytes(buf) {
    var u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    var utf = new TextDecoder('utf-8').decode(u8);
    var bad = (utf.match(/\uFFFD/g) || []).length;
    if (bad > Math.max(2, utf.length * 0.01)) {
      try { return new TextDecoder('gb18030').decode(u8); } catch (e) {}
    }
    return utf.replace(/^\uFEFF/, '');
  }
  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('当前浏览器不支持解压');
    var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function inflateZlib(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('当前浏览器不支持解压');
    var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function unzip(buf) {
    var u8 = new Uint8Array(buf), dv = new DataView(buf);
    var eocd = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('不是可读取的 ZIP/DOCX/XLSX 文件');
    var count = dv.getUint16(eocd + 10, true), off = dv.getUint32(eocd + 16, true);
    var out = {};
    for (var k = 0; k < count; k++) {
      if (dv.getUint32(off, true) !== 0x02014b50) break;
      var method = dv.getUint16(off + 10, true);
      var compSize = dv.getUint32(off + 20, true);
      var nameLen = dv.getUint16(off + 28, true);
      var extraLen = dv.getUint16(off + 30, true);
      var commentLen = dv.getUint16(off + 32, true);
      var localOff = dv.getUint32(off + 42, true);
      var name = new TextDecoder('utf-8').decode(u8.subarray(off + 46, off + 46 + nameLen));
      var lNameLen = dv.getUint16(localOff + 26, true);
      var lExtraLen = dv.getUint16(localOff + 28, true);
      var start = localOff + 30 + lNameLen + lExtraLen;
      var data = u8.subarray(start, start + compSize);
      if (method === 0) out[name] = data;
      else if (method === 8) out[name] = await inflateRaw(data);
      off += 46 + nameLen + extraLen + commentLen;
    }
    return out;
  }
  function xmlDoc(text) { return new DOMParser().parseFromString(text, 'application/xml'); }
  function docxToText(u8) {
    var entries = u8;
    var f = entries['word/document.xml'];
    if (!f) throw new Error('DOCX 缺少正文');
    var doc = xmlDoc(new TextDecoder('utf-8').decode(f));
    var body = doc.getElementsByTagName('w:body')[0] || doc.documentElement;
    var lines = [];
    Array.from(body.childNodes).forEach(function (node) {
      if (node.nodeType !== 1) return;
      if (node.localName === 'p') {
        var t = Array.from(node.getElementsByTagName('w:t')).map(function (x) { return x.textContent || ''; }).join('').trim();
        if (t) lines.push(t);
      } else if (node.localName === 'tbl') {
        Array.from(node.getElementsByTagName('w:tr')).forEach(function (tr) {
          var cells = Array.from(tr.getElementsByTagName('w:tc')).map(function (tc) {
            return Array.from(tc.getElementsByTagName('w:t')).map(function (x) { return x.textContent || ''; }).join('').replace(/\s+/g, ' ').trim();
          });
          if (cells.some(Boolean)) lines.push(cells.join('\t'));
        });
      }
    });
    return lines.join('\n');
  }
  function colIndex(ref) {
    var m = /^([A-Z]+)/i.exec(String(ref || ''));
    if (!m) return -1;
    var n = 0;
    for (var i = 0; i < m[1].length; i++) n = n * 26 + (m[1].toUpperCase().charCodeAt(i) - 64);
    return n - 1;
  }
  function xlsxToText(entries) {
    var shared = [];
    if (entries['xl/sharedStrings.xml']) {
      var sd = xmlDoc(new TextDecoder('utf-8').decode(entries['xl/sharedStrings.xml']));
      shared = Array.from(sd.getElementsByTagName('si')).map(function (si) {
        return Array.from(si.getElementsByTagName('t')).map(function (t) { return t.textContent || ''; }).join('');
      });
    }
    var sheetNames = Object.keys(entries).filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).sort(function (a, b) {
      return Number(a.replace(/\D/g, '')) - Number(b.replace(/\D/g, ''));
    });
    if (!sheetNames.length) throw new Error('XLSX 缺少工作表');
    var out = [];
    sheetNames.forEach(function (sn) {
      var doc = xmlDoc(new TextDecoder('utf-8').decode(entries[sn]));
      Array.from(doc.getElementsByTagName('row')).forEach(function (row) {
        var cells = [];
        Array.from(row.getElementsByTagName('c')).forEach(function (c, idx) {
          var ci = colIndex(c.getAttribute('r'));
          if (ci < 0) ci = idx;
          var t = c.getAttribute('t');
          var v = c.getElementsByTagName('v')[0];
          var val = '';
          if (t === 's' && v) val = shared[Number(v.textContent)] || '';
          else if (t === 'inlineStr') val = Array.from(c.getElementsByTagName('t')).map(function (x) { return x.textContent || ''; }).join('');
          else if (v) val = v.textContent || '';
          cells[ci] = String(val).replace(/\s+/g, ' ').trim();
        });
        for (var j = 0; j < cells.length; j++) if (cells[j] == null) cells[j] = '';
        if (cells.some(Boolean)) out.push(cells.join('\t'));
      });
    });
    return out.join('\n');
  }
  async function pdfToText(buf) {
    var u8 = new Uint8Array(buf);
    var raw = new TextDecoder('latin1').decode(u8);
    var chunks = [];
    var re = /stream\r?\n?/g, m;
    while ((m = re.exec(raw))) {
      var end = raw.indexOf('endstream', m.index + 6);
      if (end < 0) break;
      var start = m.index + m[0].length;
      var dictStart = Math.max(0, raw.lastIndexOf('<<', m.index));
      var dict = raw.slice(dictStart, m.index);
      var bytes = u8.subarray(start, end);
      var text = '';
      try {
        if (/FlateDecode/.test(dict)) text = new TextDecoder('latin1').decode(await inflateZlib(bytes));
        else text = new TextDecoder('latin1').decode(bytes);
      } catch (e) { continue; }
      chunks.push(text);
      re.lastIndex = end + 9;
    }
    var out = [];
    var decodePdfString = function (s) {
      return s.replace(/\\n/g, '\n').replace(/\\r/g, '').replace(/\\t/g, '\t').replace(/\\\(/g, '(').replace(/\\\)/g, ')').replace(/\\\\/g, '\\')
        .replace(/\\([0-7]{1,3})/g, function (_, o) { return String.fromCharCode(parseInt(o, 8)); });
    };
    var decodeHex = function (hex) {
      var h = String(hex || '').replace(/\s+/g, '');
      if (!h || h.length % 4 !== 0) return '';
      var s = '';
      for (var i = 0; i < h.length; i += 4) s += String.fromCharCode(parseInt(h.slice(i, i + 4), 16));
      return s.replace(/^\uFEFF/, '');
    };
    chunks.forEach(function (c) {
      var t, reText = /\(((?:\\.|[^\\)])*)\)\s*Tj|\[((?:[^\]\\]|\\.)*)\]\s*TJ/g;
      while ((t = reText.exec(c))) {
        if (t[1] != null) out.push(decodePdfString(t[1]));
        else {
          var arr = t[2], mm, reStr = /\(((?:\\.|[^\\)])*)\)/g;
          while ((mm = reStr.exec(arr))) out.push(decodePdfString(mm[1]));
          var reArrHex = /<([0-9A-Fa-f\s]+)>/g;
          while ((mm = reArrHex.exec(arr))) out.push(decodeHex(mm[1]));
        }
      }
      var reHex = /<([0-9A-Fa-f\s]+)>\s*Tj/g;
      while ((t = reHex.exec(c))) out.push(decodeHex(t[1]));
    });
    return out.join(' ').replace(/\s+/g, ' ').trim();
  }
  async function extractFile(file) {
    var name = file && file.name ? file.name : '未命名文件';
    var ext = (name.split('.').pop() || '').toLowerCase();
    var info = { name: name, ext: ext, size: file.size || 0, text: '', error: '', binary: false };
    try {
      if (['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac', 'mp4', 'mov', 'webm', 'jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'heic'].indexOf(ext) >= 0) {
        info.binary = true;
        info.error = '这是' + (['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'heic'].indexOf(ext) >= 0 ? '图片' : '音视频') + '文件：工作台不能离线转写音频或识别图片文字。请上传平板的文字转写稿（txt/md/docx/pdf），或把课表另存为 xlsx/csv 再上传。';
        return info;
      }
      if (ext === 'docx') {
        var de = await unzip(await file.arrayBuffer());
        info.text = docxToText(de);
      } else if (ext === 'xlsx') {
        var xe = await unzip(await file.arrayBuffer());
        info.text = xlsxToText(xe);
      } else if (ext === 'pdf') {
        info.text = await pdfToText(await file.arrayBuffer());
        if (info.text.replace(/\s/g, '').length < 12) {
          info.error = '这份 PDF 没有可抽取的文字（可能是扫描件/图片版或特殊字体编码）。请从原软件导出 TXT/DOCX/CSV 后再上传。';
        }
      } else if (ext === 'doc' || ext === 'xls' || ext === 'ppt' || ext === 'zip') {
        var b = new Uint8Array(await file.arrayBuffer());
        var txt = decodeBytes(b);
        var printable = (txt.match(/[\u4e00-\u9fa5A-Za-z0-9]/g) || []).length / Math.max(1, txt.length);
        if (printable > 0.35) info.text = txt;
        else info.error = '旧版 .' + ext + ' 二进制格式读不出文字，请另存为 .' + (ext === 'xls' ? 'xlsx' : ext === 'doc' ? 'docx' : 'txt') + ' 后再上传。';
      } else {
        var buf = await file.arrayBuffer();
        var b2 = new Uint8Array(buf);
        var zero = 0;
        for (var i = 0; i < Math.min(b2.length, 2048); i++) if (b2[i] === 0) zero++;
        if (zero > 8) {
          info.binary = true;
          info.error = '这个文件是二进制格式，暂时读不出文字；请上传文字版（txt/md/docx/xlsx/csv/pdf）或从原软件导出文本。';
        } else {
          info.text = decodeBytes(buf);
        }
      }
      if (!info.error && !info.text.trim()) info.error = '文件里没有读到文字内容。';
    } catch (err) {
      info.error = (err && err.message) ? err.message : '文件读取失败';
    }
    return info;
  }
  function cleanCell(s) { return String(s == null ? '' : s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); }
  function splitCsvLine(line) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (!q && (ch === ',' || ch === '，' || ch === ';' || ch === '；')) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out.map(cleanCell);
  }
  function splitRow(line) {
    if (line.indexOf('\t') >= 0) return line.split('\t').map(cleanCell);
    if (line.indexOf('|') >= 0) return line.split('|').map(cleanCell);
    if (/\S\s{2,}\S/.test(line)) return line.trim().split(/\s{2,}/).map(cleanCell);
    if ((line.match(/[,，;；]/g) || []).length >= 2) return splitCsvLine(line);
    return [cleanCell(line)];
  }
  function parseTime(s) {
    var m = /(\d{1,2})\s*[:：]\s*(\d{2})\s*(?:-|–|—|~|～|至|到)\s*(\d{1,2})\s*[:：]\s*(\d{2})/.exec(String(s || ''));
    if (!m) return null;
    var pad = function (x) { return String(Number(x)).padStart(2, '0'); };
    return { start: pad(m[1]) + ':' + m[2], end: pad(m[3]) + ':' + m[4] };
  }
  function subjectFromText(text) {
    var LSx = LS();
    var code = LSx.detectSubject(text);
    if (code) return code;
    if (/\b(english|unit\s*\d|grammar|reading)\b/i.test(text)) return 'YY';
    return '';
  }
  function slotFromCell(cell, subject, title, time) {
    var code = subject || subjectFromText(cell) || 'ALL';
    var name = (LS().SUBJECT_NAMES || {})[code] || '';
    var cleanTitle = String(title == null ? cell : title).replace(/\s+/g, ' ').trim();
    if (!cleanTitle) cleanTitle = name ? name + '课' : '学习';
    return { start: time.start, end: time.end, subject: code, title: cleanTitle.slice(0, 100) };
  }
  function parseSchedule(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    var rows = lines.map(splitRow).filter(function (r) { return r.some(function (c) { return c && c.length; }); });
    var entries = [], dayEntries = [];
    var headerIdx = -1, colMap = {};
    for (var r = 0; r < rows.length; r++) {
      var map = {}, hits = 0;
      rows[r].forEach(function (cell, ci) {
        var wd = LS().weekdayFromText(cell);
        if (wd && cell.length <= 14) { map[ci] = wd; hits++; }
      });
      if (hits >= 2) { headerIdx = r; colMap = map; break; }
    }
    var periodFallback = function (rowIdx) {
      var rel = rowIdx - headerIdx - 1;
      var t = LS().PERIOD_TIMES[rel];
      return t ? { start: t[0], end: t[1] } : null;
    };
    if (headerIdx >= 0) {
      for (var ri = headerIdx + 1; ri < rows.length; ri++) {
        var cells = rows[ri];
        var rowText = cells.join(' ');
        var rowTime = parseTime(rowText) || LS().periodTime(rowText) || periodFallback(ri);
        if (!rowTime) {
          var tmatch = /(\d{1,2})\s*[:：]\s*(\d{2})/.exec(rowText);
          if (tmatch) {
            var st = String(Number(tmatch[1])).padStart(2, '0') + ':' + tmatch[2];
            rowTime = { start: st, end: String(Number(tmatch[1]) + 1).padStart(2, '0') + ':' + tmatch[2] };
          }
        }
        if (!rowTime) continue;
        Object.keys(colMap).forEach(function (ciStr) {
          var ci = Number(ciStr), cell = cleanCell(cells[ci]);
          if (!cell || LS().weekdayFromText(cell) === colMap[ci]) return;
          var parts = cell.split(/\s*[\n\/、；;]\s*/).filter(Boolean);
          if (!parts.length) parts = [cell];
          parts.forEach(function (part) {
            var p = cleanCell(part);
            if (!p || /^(早读|午休|晚自习|休息|课间|自习)$/.test(p)) return;
            var time = parseTime(p) || rowTime;
            var code = subjectFromText(p);
            if (!code && !/[\u4e00-\u9fa5A-Za-z]/.test(p)) return;
            var name = (LS().SUBJECT_NAMES || {})[code] || '';
            var title = name ? p.replace(name, '').replace(new RegExp('\\d{1,2}[:：]\\d{2}\\s*[-–—~～至到]\\s*\\d{1,2}[:：]\\d{2}'), '').trim() : p;
            if (!title) title = name ? name + '课' : p;
            entries.push({ weekday: colMap[ci], start: time.start, end: time.end, subject: code || 'ALL', title: title.slice(0, 100), raw: p });
          });
        });
      }
    }
    rows.forEach(function (cells) {
      var line = cells.join(' ').trim();
      if (!line) return;
      var wd = LS().weekdayFromText(line);
      var time = parseTime(line) || LS().periodTime(line);
      var code = subjectFromText(line);
      if (!time || !code) return;
      var name = LS().SUBJECT_NAMES[code];
      var clean = line.replace(new RegExp('(周|星期|礼拜)[一二三四五六日天]'), '').replace(/(mon|tue|wed|thu|fri|sat|sun)[a-z]*/ig, '')
        .replace(/(\d{1,2})\s*[:：]\s*(\d{2})\s*(?:-|–|—|~|～|至|到)\s*(\d{1,2})\s*[:：]\s*(\d{2})/, '').replace(/第?\s*\d{1,2}\s*节/, '').replace(new RegExp(name, 'g'), '').trim();
      var title = clean || name + '课';
      if (wd) entries.push({ weekday: wd, start: time.start, end: time.end, subject: code, title: title.slice(0, 100), raw: line });
      else dayEntries.push({ start: time.start, end: time.end, subject: code, title: title.slice(0, 100), raw: line });
    });
    var seen = new Set();
    entries = entries.filter(function (e) {
      var k = [e.weekday, e.start, e.end, e.subject, e.title].join('|');
      if (seen.has(k)) return false; seen.add(k); return true;
    });
    var seenD = new Set();
    dayEntries = dayEntries.filter(function (e) {
      var k = [e.start, e.end, e.subject, e.title].join('|');
      if (seenD.has(k)) return false; seenD.add(k); return true;
    });
    return { scope: entries.length ? 'week' : 'day', entries: entries, dayEntries: dayEntries };
  }
  function classify(text, fileName) {
    var raw = String(text || '').trim();
    var name = String(fileName || '');
    if (!raw) return { kind: 'unknown', message: '文件里没有可读文字' };
    if (/^\s*[\{\[]/.test(raw)) {
      try {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === 'object' && (obj.schema === 'workbench/study-report/v1' || obj.schema === 'workbench/progress-offline-report/v1')) {
          return { kind: 'report', report: obj };
        }
      } catch (e) {}
    }
    var schedule = parseSchedule(raw);
    if (schedule.entries.length >= 2 || (schedule.entries.length === 1 && /课表|课程表|timetable|schedule/i.test(name))) {
      return { kind: 'schedule', scope: 'week', entries: schedule.entries };
    }
    if (schedule.dayEntries.length >= 1) {
      return { kind: 'schedule', scope: 'day', entries: schedule.dayEntries };
    }
    var LSx = LS();
    var subject = LSx.detectSubject(raw);
    var position = subject ? LSx.detectPosition(subject, raw) : null;
    var transcriptWords = /(转写|语音转写|课堂实录|讲课|上课|老师|同学们|这节课|本章|这一节|今天我们|我们来看|板书|笔记|作业)/;
    var longEnough = raw.length >= 100;
    if (longEnough && (subject || transcriptWords.test(raw))) {
      var subj = subject || '';
      var ci = position ? position.ci : 0;
      var si = position ? position.si : 0;
      var title = '';
      if (subj) {
        var desc = LSx.describePos(subj);
        var subjObj = ((window.WB_MAP || {}).subjects || []).find(function (s) { return s.code === subj; });
        var chapTitle = subjObj && subjObj.chapters[ci] ? subjObj.chapters[ci].title : (desc ? desc.chapterTitle : '');
        var secTitle = subjObj && subjObj.chapters[ci] && subjObj.chapters[ci].sections[si] ? subjObj.chapters[ci].sections[si].title : '';
        title = [LSx.SUBJECT_NAMES[subj], chapTitle, secTitle].filter(Boolean).join(' · ');
      }
      if (!title) title = (name || '课堂转写').replace(/\.[^.]+$/, '');
      var excerpt = raw.replace(/\s+/g, ' ').trim().slice(0, 180);
      return { kind: 'transcript', transcript: { subject: subj, ci: ci, si: si, title: title, excerpt: excerpt, chars: raw.length, detectedPos: !!position } };
    }
    var schedLike = /(周一|周二|周三|周四|周五|周六|周日|星期一|星期二|星期三|星期四|星期五|课程表|课表)/.test(raw);
    return { kind: 'unknown', message: schedLike ? '看起来像课表，但没有读到完整的「星期 + 时间 + 科目」，请检查表格是否有表头或按「周一 08:00-08:45 数学」的格式补一行。' : '没有识别出课表、课堂转写或周报 JSON。可在文件里保留「科目 + 第几章/单元」或改为每行「周一 08:00-08:45 数学」。', excerpt: raw.replace(/\s+/g, ' ').slice(0, 240) };
  }
  async function extractAndRecognize(file) {
    var info = await extractFile(file);
    if (info.error) return { ok: false, name: info.name, size: info.size, ext: info.ext, error: info.error };
    var result = classify(info.text, info.name);
    return { ok: result.kind !== 'unknown', name: info.name, size: info.size, ext: info.ext, textLength: info.text.length, result: result };
  }
  WB.studyImport = { extractFile: extractFile, classify: classify, parseSchedule: parseSchedule, extractAndRecognize: extractAndRecognize };
})(window.WB = window.WB || {});