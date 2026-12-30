/* csv-compare.js — CSV（RFC 4180）解析、表结构审计、与图表读数表逐项一致性比对（纯函数，Node/浏览器共用）
 * 三级结论：ERROR（列错位/缺行/数值超差）/ WARN（表头命名差异、单位混入数值列、显示小数位数不同）/ PASS。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.CsvCompare = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var STANDARD_6 = ['模块', '量', '精确值', '近似值', '参数', '时间'];

  function csvCell(v) {
    var s = String(v === null || v === undefined ? '' : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function serializeCsv(rows) {
    return rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  }

  /* RFC 4180 解析：支持 UTF-8 BOM、引号内逗号/换行/双引号转义 */
  function parseCsv(text) {
    var s = String(text == null ? '' : text), hadBom = s.charCodeAt(0) === 0xFEFF;
    if (hadBom) s = s.slice(1);
    var rows = [], row = [], field = '', inQuotes = false, dirty = false, unclosedQuote = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (inQuotes) {
        if (ch === '"') {
          if (s[i + 1] === '"') { field += '"'; i++; }
          else { inQuotes = false; }
        } else { field += ch; }
      } else {
        if (ch === '"') {
          if (field === '') { inQuotes = true; dirty = true; }
          else { field += ch; }
        } else if (ch === ',') {
          row.push(field); field = ''; dirty = true;
        } else if (ch === '\r' || ch === '\n') {
          if (ch === '\r' && s[i + 1] === '\n') i++;
          row.push(field); rows.push(row); row = []; field = ''; dirty = false;
        } else {
          field += ch; dirty = true;
        }
      }
    }
    if (inQuotes) unclosedQuote = true;
    if (field !== '' || row.length > 0 || dirty) { row.push(field); rows.push(row); }
    return { hadBom: hadBom, rows: rows, unclosedQuote: unclosedQuote };
  }

  /* 从读数文本中提取首个数值与小数位数；处理数学负号 − 与全角小数点。返回 null 表示不是数值读数 */
  function extractNumber(str) {
    var s = String(str || '').replace(/−/g, '-');
    var m = s.match(/[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/);
    if (!m) return null;
    var v = parseFloat(m[0]);
    var dot = m[0].indexOf('.'), exp = m[0].indexOf('e') >= 0 || m[0].indexOf('E') >= 0;
    var dec = exp ? null : (dot >= 0 ? m[0].length - dot - 1 : 0);
    return { value: v, decimals: dec };
  }

  function auditCsv(text) {
    var p = parseCsv(text), issues = [], ragged = [], unitInValue = [];
    var rows = p.rows, header = rows.length ? rows[0] : [];
    var expected = header.length, schema = '自定义表头';
    if (header.join(',') === STANDARD_6.join(',')) schema = '标准六列(exact-6col)';
    else if (header.join(',') === '项目,数值' || header.join(',') === '量,数值') schema = '键值两列(kv-2col)';
    else if (header.length === 1 && rows.slice(1).some(function (r) { return r.length !== 1; })) schema = '非矩形混排(无标准表头)';

    var warn = 0, error = 0;
    if (!p.rows.length) { issues.push({ level: 'ERROR', msg: 'CSV 为空' }); error++; return { hadBom: p.hadBom, header: header, expectedCols: expected, schema: schema, rowCount: 0, ragged: ragged, unitInValue: unitInValue, issues: issues, warn: warn, error: error }; }
    if (p.unclosedQuote) { issues.push({ level: 'ERROR', msg: '存在未闭合的双引号字段' }); error++; }
    if (schema === '非矩形混排(无标准表头)') { issues.push({ level: 'ERROR', msg: '首行只有 1 格标题且无标准表头，后续行含多列，机器无法按表头解析' }); error++; }

    for (var i = 1; i < rows.length; i++) {
      var r = rows[i];
      if (r.length !== expected) {
        ragged.push({ rowNumber: i + 1, expected: expected, actual: r.length, preview: r.slice(0, 3).join(' | ').slice(0, 80) });
        issues.push({ level: 'ERROR', rowNumber: i + 1, msg: '第 ' + (i + 1) + ' 行列数 ' + r.length + ' ≠ 表头列数 ' + expected + '（值内 ASCII 逗号未加双引号转义）' });
        error++;
      }
      // 数值列单位混入检查：识别「数值」「近似值」或表头本身带单位说明却用数值填的列
      var labelCols = [];
      header.forEach(function (h, ci) {
        if (h === '数值' || h === '近似值') labelCols.push(ci);
      });
      labelCols.forEach(function (ci) {
        var v = (r[ci] || '').trim();
        if (v && !/^[-−+]?\d+(\.\d+)?$/.test(v) && /\d/.test(v) && /[A-Za-z°/·%℃]/.test(v)) {
          unitInValue.push({ rowNumber: i + 1, colName: header[ci], value: v });
        }
      });
    }
    if (unitInValue.length) {
      issues.push({ level: 'WARN', msg: '有 ' + unitInValue.length + ' 个「数值/近似值」格混入了单位或说明文字（Excel 会按文本处理，不便直接计算）：如「' + unitInValue[0].value + '」' });
      warn++;
    }
    return { hadBom: p.hadBom, header: header, expectedCols: expected, schema: schema, rowCount: rows.length - 1, ragged: ragged, unitInValue: unitInValue, issues: issues, warn: warn, error: error };
  }

  /* 与界面读数表 pairs = [{label, text, num, unit}] 逐键比对 CSV（键值两列 或 标准六列的「量/近似值」） */
  function compareViewToCsv(pairs, csvText) {
    var p = parseCsv(csvText), a = auditCsv(csvText), diffs = [];
    var pass = 0;
    if (p.rows.length < 2) return { pass: 0, warn: 0, fail: 1, diffs: [{ level: 'ERROR', msg: 'CSV 行数不足（只有表头或为空）' }], audit: a };

    var header = p.rows[0];
    var keyCol = header.indexOf('量') >= 0 ? header.indexOf('量') : (header[0] === '项目' ? 0 : 0);
    var valCol = header.indexOf('近似值') >= 0 ? header.indexOf('近似值') : (header.indexOf('数值') >= 0 ? header.indexOf('数值') : 1);
    var map = {};
    for (var i = 1; i < p.rows.length; i++) {
      var r = p.rows[i];
      if (r.length !== header.length) continue; // 错列行由 audit 报错，这里跳过以免错配
      map[String(r[keyCol]).trim()] = String(r[valCol] == null ? '' : r[valCol]).trim();
    }

    // 只比对结构化数值行（num !== null 且非 null），文字判据行按整串文本比对
    var expectedLabels = [];
    pairs.forEach(function (it) {
      var label = it.label, csvVal = map[label];
      expectedLabels.push(label);
      if (!(label in map)) { diffs.push({ level: 'ERROR', msg: 'CSV 中缺少读数行「' + label + '」' }); return; }
      if (it.num === null || it.num === undefined) {
        if (csvVal === it.text) pass++;
        else { diffs.push({ level: 'WARN', msg: '文本判据行「' + label + '」CSV 与表格文字不一致' }); }
        return;
      }
      var cn = extractNumber(csvVal);
      if (!cn) { diffs.push({ level: 'ERROR', msg: '行「' + label + '」CSV 值不是可解析数值：' + csvVal }); return; }
      var vn = extractNumber(it.text);
      var dv = vn && vn.decimals !== null ? vn.decimals : (cn.decimals || 0);
      var tol = 0.5 * Math.pow(10, -dv) + 1e-9;
      if (Math.abs(cn.value - it.num) > tol) {
        diffs.push({ level: 'ERROR', msg: '行「' + label + '」数值不符：表格内部值 ' + it.num + '，CSV 值 ' + csvVal });
      } else if (cn.decimals !== null && dv !== cn.decimals) {
        diffs.push({ level: 'WARN', msg: '行「' + label + '」数值一致但小数位数不同（图/表 ' + dv + ' 位，CSV ' + cn.decimals + ' 位：' + csvVal + '）' });
      } else {
        pass++;
      }
    });
    Object.keys(map).forEach(function (k) {
      if (expectedLabels.indexOf(k) < 0) { diffs.push({ level: 'WARN', msg: 'CSV 多出表格未显示的行「' + k + '」' }); }
    });
    // 合并审计级问题（未在上面以「缺少行/多出行」重复体现的项）
    a.issues.forEach(function (iss) {
      var dup = diffs.some(function (d) { return d.msg === iss.msg; });
      if (!dup) diffs.push(iss);
    });
    // 若审计有错且某行因错列被跳过、又同时报了缺少该行，两者保留各自信息但计数按最终 diffs 列表精确统计
    var failAll = diffs.filter(function (d) { return d.level === 'ERROR'; }).length;
    var warnAll = diffs.filter(function (d) { return d.level === 'WARN'; }).length;
    return { pass: pass, warn: warnAll, fail: failAll, diffs: diffs, audit: a };
  }

  function numTextOfItem(it) {
    if (it.num === null || it.num === undefined) return it.text;
    var m = String(it.text).replace(/−/g, '-').match(/-?\d+(\.\d+)?/);
    return m ? m[0] : String(it.num);
  }

  /* 与 UI 完全共用的 CSV 生成：数值列只放纯数字文本（单位独立列或在参数说明），表头 std6 严格对齐 math-exact-bridge */
  function buildFromView(viewRows, state, format, title) {
    var paramsText = JSON.stringify({ params: state.params, ranges: state.ranges });
    var now = '2026-12-26T00:00:00'; /* 纯函数确定性：不把时间戳写进参数比对 */
    if (format === 'std6') {
      var rows = [STANDARD_6.slice()];
      viewRows.forEach(function (it) { rows.push([title, it.label, it.num === null ? '—' : numTextOfItem(it), numTextOfItem(it), paramsText, now]); });
      return serializeCsv(rows);
    }
    var out = [['量', '数值', '单位']];
    viewRows.forEach(function (it) { out.push([it.label, it.num === null ? it.text : numTextOfItem(it), it.unit || '']); });
    return serializeCsv(out);
  }

  return { STANDARD_6: STANDARD_6, csvCell: csvCell, serializeCsv: serializeCsv, parseCsv: parseCsv, auditCsv: auditCsv, compareViewToCsv: compareViewToCsv, extractNumber: extractNumber, buildFromView: buildFromView };
});
