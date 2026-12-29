/* render-exam-method.js · P-206 E04 考法六字段分块渲染原型（独立前端模块，草案）
 * 输入：一条 shouzhong/p206/exam-method/v0.1 记录（pilot-100.draft.json.items[i]）
 * 输出：六字段分块 HTML 字符串（考察角度 / 解题步骤 / 模板 / 易错 / 母题 / 示例）
 * 约束：只读渲染，不改数据、不补写内容；字段为空时用 schema 的 *MissingReason 占位；
 *       reviewStatus 原样保留为可见标识；浏览器挂 window.ExamMethodRenderer，Node 可 import/require。
 * 不依赖 DOM、不发起网络请求、不写存储。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    module.exports.renderExamMethod = api.renderExamMethod;
    module.exports.renderExamMethodList = api.renderExamMethodList;
    module.exports.escapeHtml = api.escapeHtml;
    module.exports.LABELS = api.LABELS;
    module.exports.FIELD_ORDER = api.FIELD_ORDER;
    module.exports.MISSING_REASON_FIELD = api.MISSING_REASON_FIELD;
    module.exports.BLOCK_TEXT_THRESHOLD = api.BLOCK_TEXT_THRESHOLD;
  } else {
    root.ExamMethodRenderer = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var SCHEMA = 'shouzhong/p206/exam-method/v0.1';
  var FIELD_ORDER = ['angles', 'steps', 'template', 'pitfalls', 'motherQuestions', 'examples'];
  var LABELS = {
    angles: '考察角度',
    steps: '解题步骤',
    template: '模板',
    pitfalls: '易错',
    motherQuestions: '母题',
    examples: '示例'
  };
  /* 空字段 → 对应的 schema *MissingReason 键；template 无独立 reason，随 stepsMissingReason */
  var MISSING_REASON_FIELD = {
    angles: null,
    steps: 'stepsMissingReason',
    template: 'stepsMissingReason',
    pitfalls: 'pitfallsMissingReason',
    motherQuestions: 'motherQuestionsMissingReason',
    examples: 'examplesMissingReason'
  };
  /* E05 单段文字阈值（字）：120 字。依据：信息显示与排版规范「阅读段最大行宽约 72 个汉字」，
     120 字≈1.7 行，是可一屏扫读的单段上限；pilot-100 实测字段切片最大 98 字（angles），留 22 字余量。 */
  var BLOCK_TEXT_THRESHOLD = 120;

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function safeIdPart(value) {
    return String(value || 'record').replace(/[^A-Za-z0-9_-]/g, '');
  }

  function reasonText(record, fieldName) {
    var key = MISSING_REASON_FIELD[fieldName];
    var fields = (record && record.fields) || {};
    var raw = key ? fields[key] : '';
    if (typeof raw === 'string' && raw.trim()) return { source: key, text: raw.trim() };
    return {
      source: key || 'none',
      text: '字段为空（schema 未记录 ' + (key || fieldName + 'MissingReason') + '，不得补写）'
    };
  }

  function renderMissing(record, fieldName, extraNote) {
    var r = reasonText(record, fieldName);
    return '' +
      '<div class="em-missing" data-missing="1" data-missing-field="' + escapeHtml(fieldName) + '" data-missing-source="' + escapeHtml(r.source) + '" role="note">' +
        '<span class="em-missing-tag">缺口占位' + (extraNote ? ' · ' + escapeHtml(extraNote) : '') + '</span>' +
        '<span class="em-missing-reason">' + escapeHtml(r.text) + '</span>' +
      '</div>';
  }

  function renderSliceList(items, listTag, listClass, itemClass) {
    var list = asArray(items);
    var inner = list.map(function (item) {
      var text = item && typeof item === 'object' ? item.text : item;
      return '<li class="em-item ' + itemClass + '"><span class="em-item-text">' + escapeHtml(text) + '</span></li>';
    }).join('');
    return '<' + listTag + ' class="em-list ' + listClass + '">' + inner + '</' + listTag + '>';
  }

  function renderTemplate(record) {
    var fields = (record && record.fields) || {};
    var steps = asArray(fields.steps);
    var tpl = fields.template;
    /* 口径：steps 为空时必须为 null；任一为空都按 stepsMissingReason 占位，不显示空白、不补模板 */
    if (!steps.length || !tpl || !asArray(tpl.parts).length) {
      var extra = !steps.length ? '随解题步骤缺失' : '';
      return renderMissing(record, 'template', extra || '模板缺失');
    }
    var parts = asArray(tpl.parts);
    var items = parts.map(function (part, idx) {
      return '<li class="em-flow-step" data-step="' + (idx + 1) + '"><span class="em-flow-idx">' + (idx + 1) + '</span><span class="em-flow-text">' + escapeHtml(part) + '</span></li>';
    }).join('');
    return '<ol class="em-flow" data-template-parts="' + parts.length + '">' + items + '</ol>';
  }

  function blockShell(fieldName, body, countText) {
    var label = LABELS[fieldName];
    return '' +
      '<section class="em-block" data-field="' + fieldName + '" aria-labelledby="__LABEL_ID__">' +
        '<div class="em-block-head">' +
          '<h3 class="em-label" id="__LABEL_ID__">' + escapeHtml(label) + '</h3>' +
          (countText ? '<span class="em-count">' + escapeHtml(countText) + '</span>' : '') +
        '</div>' +
        '<div class="em-block-body">' + body + '</div>' +
      '</section>';
  }

  function renderExamMethod(record, options) {
    var rec = record || {};
    var fields = rec.fields || {};
    var opts = options || {};
    var safe = safeIdPart(rec.id || rec.cardId || 'record');
    var reviewStatus = rec.reviewStatus || '待核';
    var reviewClass = reviewStatus === '已核' ? 'em-pill--ok' : 'em-pill--pending';
    var subject = rec.subject || '未分科';
    var boardId = rec.boardId || 'unassigned';
    var source = rec.source || {};

    var blocks = {};

    var angles = asArray(fields.angles);
    if (angles.length) {
      blocks.angles = blockShell('angles', renderSliceList(angles, 'ul', 'em-list--angles', 'em-item--angle'), angles.length + ' 条');
    } else {
      blocks.angles = blockShell('angles', renderMissing(rec, 'angles'), '');
    }

    var steps = asArray(fields.steps);
    if (steps.length) {
      blocks.steps = blockShell('steps', renderSliceList(steps, 'ol', 'em-list--steps', 'em-item--step'), steps.length + ' 步');
    } else {
      blocks.steps = blockShell('steps', renderMissing(rec, 'steps'), '');
    }

    var tplBody = renderTemplate(rec);
    var tplCount = fields.template && asArray(fields.template.parts).length && steps.length
      ? asArray(fields.template.parts).length + ' 段'
      : '';
    blocks.template = blockShell('template', tplBody, tplCount);

    var pitfalls = asArray(fields.pitfalls);
    if (pitfalls.length) {
      blocks.pitfalls = blockShell('pitfalls', renderSliceList(pitfalls, 'ul', 'em-list--pitfalls', 'em-item--pitfall'), pitfalls.length + ' 条');
    } else {
      blocks.pitfalls = blockShell('pitfalls', renderMissing(rec, 'pitfalls'), '');
    }

    var motherQuestions = asArray(fields.motherQuestions);
    if (motherQuestions.length) {
      blocks.motherQuestions = blockShell('motherQuestions', renderSliceList(motherQuestions, 'ul', 'em-list--mother', 'em-item--mother'), motherQuestions.length + ' 条');
    } else {
      blocks.motherQuestions = blockShell('motherQuestions', renderMissing(rec, 'motherQuestions'), '');
    }

    var examples = asArray(fields.examples);
    if (examples.length) {
      blocks.examples = blockShell('examples', renderSliceList(examples, 'ul', 'em-list--examples', 'em-item--example'), examples.length + ' 条');
    } else {
      blocks.examples = blockShell('examples', renderMissing(rec, 'examples'), '');
    }

    var bodyHtml = FIELD_ORDER.map(function (fieldName) {
      return blocks[fieldName].replace(/__LABEL_ID__/g, 'em-' + safe + '-' + fieldName + '-label');
    }).join('');

    var sourceRows = [
      ['源文件', source.file],
      ['锚点', source.anchor],
      ['定位', source.disp],
      ['来源类型', source.src_type],
      ['来源名', source.src_name],
      ['备注', source.note]
    ].filter(function (pair) { return pair[1] !== undefined && pair[1] !== null && String(pair[1]).trim() !== ''; })
      .map(function (pair) {
        return '<div class="em-source-row"><dt>' + escapeHtml(pair[0]) + '</dt><dd>' + escapeHtml(pair[1]) + '</dd></div>';
      }).join('');

    var foot = '' +
      '<footer class="em-foot">' +
        '<details class="em-source">' +
          '<summary>来源与原文只读说明</summary>' +
          '<dl class="em-source-list">' + sourceRows + '</dl>' +
          '<p class="em-source-note">原文 gsrc.gaokao 只读保留在 original 字段，本渲染不改写、不补写、不以整块长文展示。</p>' +
        '</details>' +
      '</footer>';

    var extraClass = opts.demo === false ? '' : ' em-card--demo';
    return '' +
      '<article class="em-card em-scope' + extraClass + '" data-module="exam-method" data-schema="' + escapeHtml(rec.schema || SCHEMA) + '"' +
        ' data-pilot-id="' + escapeHtml(rec.id || '') + '" data-card-id="' + escapeHtml(rec.cardId || '') + '"' +
        ' data-subject="' + escapeHtml(subject) + '" data-board-id="' + escapeHtml(boardId) + '"' +
        ' data-review-status="' + escapeHtml(reviewStatus) + '" data-field-order="' + FIELD_ORDER.join(',') + '">' +
        '<header class="em-head">' +
          '<div class="em-head-meta">' +
            '<span class="em-badge em-badge--subject">' + escapeHtml(subject) + '</span>' +
            '<span class="em-badge em-badge--board">' + escapeHtml(boardId) + '</span>' +
            '<span class="em-pill ' + reviewClass + '" data-review-status="' + escapeHtml(reviewStatus) + '" title="reviewStatus：' + escapeHtml(reviewStatus) + '（草案未过正式验收）">' + escapeHtml(reviewStatus) + '</span>' +
          '</div>' +
          '<h2 class="em-title">' + escapeHtml(rec.name || '（未命名卡）') + '</h2>' +
          '<p class="em-sub">卡 <code>' + escapeHtml(rec.cardId || '') + '</code> · 记录 <code>' + escapeHtml(rec.id || '') + '</code> · 考法结构化 v0.1 只读草案</p>' +
        '</header>' +
        '<div class="em-grid">' + bodyHtml + '</div>' +
        foot +
      '</article>';
  }

  function renderExamMethodList(records, options) {
    return asArray(records).map(function (record) {
      return renderExamMethod(record, options);
    }).join('\n');
  }

  return {
    SCHEMA: SCHEMA,
    FIELD_ORDER: FIELD_ORDER,
    LABELS: LABELS,
    MISSING_REASON_FIELD: MISSING_REASON_FIELD,
    BLOCK_TEXT_THRESHOLD: BLOCK_TEXT_THRESHOLD,
    escapeHtml: escapeHtml,
    renderExamMethod: renderExamMethod,
    renderExamMethodList: renderExamMethodList
  };
});