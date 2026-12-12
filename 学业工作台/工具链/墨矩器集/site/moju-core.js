/* 墨矩器集 · 共用数据与符号层
 * 单一职责：
 * 1) 统一公式、单位、数值结果的显示符号；
 * 2) 给各板块提供同一份只读数据视图与面板契约；
 * 3) 保留原始可计算字段（expr / key / factor），只改展示层。
 * 不在这里做具体工具计算，也不重复定义公式或单位数据。
 */
(function () {
  'use strict';

  var C = window.MOJ_CORE = window.MOJ_CORE || {};
  C.version = '2026.11.27';
  C.symbols = {
    minus: '−',
    times: '×',
    dot: '·',
    divide: '÷',
    degree: '°',
    celsius: '°C',
    fahrenheit: '°F',
    micro: 'μ',
    permille: '‰',
    plusMinus: '±',
    approx: '≈',
    notEqual: '≠',
    lessEqual: '≤',
    greaterEqual: '≥',
    rightArrow: '→',
    leftArrow: '←',
    equilibrium: '⇌',
    ellipsis: '…'
  };

  var SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function superscript(n) {
    var s = String(n);
    return s.split('').map(function (ch) {
      if (ch === '-') return '⁻';
      if (ch === '+') return '';
      return SUP[Number(ch)] || ch;
    }).join('');
  }

  /* 数值的原始形式，给表达式输入、变量回填与解析器使用 */
  function rawNumber(value) {
    if (!isFinite(value)) return 'NaN';
    var abs = Math.abs(value);
    if (abs >= 1e12 || (abs < 1e-6 && value !== 0)) return value.toExponential(6);
    return String(Math.round(value * 1e10) / 1e10);
  }

  /* 数值的展示形式：负号统一为 U+2212，科学计数法统一为 ×10ⁿ */
  function formatNumber(value) {
    var raw = rawNumber(value);
    if (/e/i.test(raw)) {
      var bits = raw.split(/e/i);
      var mantissa = bits[0].replace(/0+$/g, '').replace(/\.$/g, '').replace('-', '−');
      var exp = parseInt(bits[1], 10);
      return mantissa + '×10' + superscript(exp);
    }
    return raw.replace('-', '−');
  }
  C.rawNumber = rawNumber;
  C.formatNumber = formatNumber;

  function mathText(text) {
    var s = String(text == null ? '' : text);
    s = s.replace(/<=>/g, '⇌')
      .replace(/<->/g, '⇌')
      .replace(/<=/g, '≤')
      .replace(/>=/g, '≥')
      .replace(/!=/g, '≠')
      .replace(/->/g, '→')
      .replace(/<-/g, '←')
      .replace(/\*\*/g, '^')
      .replace(/\*/g, '×')
      .replace(/-/g, '−')
      .replace(/\.\.\./g, '…');
    return s;
  }

  function unitText(text) {
    var s = String(text == null ? '' : text);
    s = s.replace(/1\s*\/\s*℃/g, '°C⁻¹')
      .replace(/1\s*\/\s*℉/g, '°F⁻¹')
      .replace(/(\d)\s*℃/g, '$1 °C')
      .replace(/(\d)\s*℉/g, '$1 °F')
      .replace(/℃/g, '°C')
      .replace(/℉/g, '°F')
      .replace(/(°C|°F)(?=[\u4e00-\u9fff])/g, '$1 ')
      .replace(/\bum\b/g, 'μm')
      .replace(/\bu\b(?=m|s|g|L)/g, 'μ');
    return s;
  }
  C.mathText = mathText;
  C.unitText = unitText;

  /* 只规范化展示字段；expr、calc、factor、key 保持原样 */
  C.normalizeFormula = function (item) {
    if (!item) return item;
    item.schema = 'formula/1';
    item.formula = unitText(mathText(item.formula));
    item.display = item.formula;
    item.desc = item.desc ? unitText(item.desc) : item.desc;
    item.unit = unitText(item.unit || '');
    item.vars = item.vars || [];
    item.variables = item.vars;
    item.domain = item.cat || item.domain;
    item.title = item.name || item.title;
    item.source = item.source || 'formula';
    return item;
  };

  C.ingestFormulas = function (list, source) {
    if (!Array.isArray(list)) return [];
    list.forEach(function (item) {
      item.source = source || item.source || 'formula';
      C.normalizeFormula(item);
    });
    C.formulaCount = (C.formulaCount || 0) + list.length;
    return list;
  };

  C.ingestUnits = function (table, source) {
    if (!table || typeof table !== 'object') return table;
    Object.keys(table).forEach(function (id) {
      var category = table[id];
      if (!category) return;
      category.schema = 'unit-category/1';
      category.id = id;
      category.displayLabel = unitText(category.label || id);
      (category.units || []).forEach(function (unit) {
        unit.schema = 'unit/1';
        unit.display = unitText(unit.name || unit.key);
        unit.category = id;
        unit.source = source || 'units';
      });
    });
    C.unitTable = table;
    return table;
  };

  /* 面板职责边界：只描述契约，不参与具体实现 */
  C.panelContracts = {
    calculator: {
      role: '数值计算与表达式验证',
      accepts: '可计算表达式、方程、数值导数 / 积分',
      outputs: '数值、分步过程、分数提示',
      excludes: '不负责公式检索、不绘制图像、不做符号证明'
    },
    'function-graph': {
      role: '多模型图像表达与趋势核对',
      accepts: '数学表达式与 x 范围、物理图像（x-t / v-t / a-t、F-x / F-t、U-I）、生物结合水 / 自由水相对值、化学微观示意参数',
      outputs: '函数曲线、运动学图像与位移、功 / 冲量面积、U-I 电动势与内阻、结合水比例图、气体 / 溶液 / 晶格示意、特殊点与参数联动',
      excludes: '不承担高精度计算器职责；数值结果回到计算器核验，微观示意不代表真实尺度'
    },
    formula: {
      role: '公式检索、代入与二级结论',
      accepts: '学科 / 板块 / 关键词、变量值、图像记忆',
      outputs: '公式正文、变量输入、代入过程与单位',
      excludes: '不重复保存单位表；图像记忆只作为条目引用'
    },
    convert: {
      role: '量纲换算',
      accepts: '类别、源单位、目标单位、数值',
      outputs: '换算值、公式与对照',
      excludes: '不解释公式推导；复合单位优先用符号写法'
    }
  };

  C.dataSummary = function () {
    return {
      formulas: C.formulaCount || 0,
      unitCategories: C.unitTable ? Object.keys(C.unitTable).length : 0,
      units: C.unitTable ? Object.keys(C.unitTable).reduce(function (n, k) {
        return n + (C.unitTable[k].units || []).length;
      }, 0) : 0,
      contracts: Object.keys(C.panelContracts).length,
      version: C.version
    };
  };

  /* 统一存储键前缀，避免各板块各写一套本地键名 */
  C.storageKey = function (name) {
    return 'ut.' + String(name || '').replace(/^ut\./, '');
  };
})();
