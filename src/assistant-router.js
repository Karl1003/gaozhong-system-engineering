(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var INTENTS = [
    { id: 'I01', name: 'find_entry', label: '找入口/搜内容', write: false },
    { id: 'I02', name: 'open_route', label: '打开页面/直达', write: false },
    { id: 'I03', name: 'start_learning', label: '下一步/开始学习块', write: 'conditional' },
    { id: 'I04', name: 'practice', label: '练题/题库', write: false },
    { id: 'I05', name: 'wrong_review', label: '错题回炉', write: false },
    { id: 'I06', name: 'plan_today', label: '排计划/今日推荐', write: true },
    { id: 'I07', name: 'quick_note', label: '记速记', write: true },
    { id: 'I08', name: 'memory_set', label: '记忆约定', write: true },
    { id: 'I09', name: 'explain_term', label: '术语/知识卡解释', write: false },
    { id: 'I10', name: 'take_asset', label: '取用模块/知识卡', write: true },
    { id: 'I11', name: 'check_health', label: '检查自检', write: false },
    { id: 'I12', name: 'help_undo', label: '帮助/返回撤销', write: 'conditional' }
  ];
  var MODIFIERS = ['的功能', '的作用', '怎么学', '怎么理解', '怎么用', '是什么', '是啥', '怎么样', '的', '一下', '帮我', '请', '我想'];

  function normalize(raw) {
    var text = String(raw || '').trim();
    var decimals = [];
    var protectedText = text.replace(/\d+(?:\.\d+)+/g, function (m) {
      decimals.push(m);
      return '__DEC' + (decimals.length - 1) + '__';
    });
    var cleaned = protectedText
      .replace(/[\s，。！？、,.!?；;：:\u3000]/g, '')
      .replace(/^(?:嗯|啊|哎|那个|就是|请|麻烦|帮我|帮忙|给我|我想|我要|能不能|可以|现在|然后)+/, '');
    decimals.forEach(function (d, i) { cleaned = cleaned.split('__DEC' + i + '__').join(d); });
    return cleaned;
  }
  function extractDecimals(raw) {
    return String(raw || '').match(/\d+(?:\.\d+)+/g) || [];
  }
  function classify(raw, ctx) {
    var t = normalize(raw);
    var decimals = extractDecimals(raw);
    var route = 'I01';
    var confidence = 0.6;
    if (/^(返回|回去|撤销|退回去|退回|上一个|上一页|后退|帮助|help|你是谁|怎么用|能干什么|你会什么)$/i.test(t)) {
      route = 'I12'; confidence = 0.95;
    } else if (/^(记住|记牢|以后|从今以后|每次|我习惯|我喜欢|我不喜欢|别再|别忘|提醒我|约定)/.test(t)) {
      route = 'I08'; confidence = 0.92;
    } else if (/^(快速记一笔|记一笔|打开速记|记速记|记笔记|记一条|记个速记|速记一下|速记)/.test(t)) {
      route = 'I07'; confidence = 0.92;
    } else if (/(检查|自检|有没有问题|坏了|报错|打不开|白屏|没反应|出问题)/.test(t)) {
      route = 'I11'; confidence = 0.9;
    } else if (/(错题|回炉)/.test(t) && !/(记|写)/.test(t)) {
      route = 'I05'; confidence = 0.9;
    } else if (/(下一步|开始下一步|继续下一步|换一个|换一条|今天先不做|先不做)/.test(t)) {
      route = 'I03'; confidence = 0.95;
    } else if (/(计划|规划|安排|今晚|明天|这周|本周|周末|该干什么|推荐|先做|下一步做什么)/.test(t)) {
      route = 'I06'; confidence = 0.85;
    } else if (/(什么是|啥是|解释一下|解释|讲讲|说说)/.test(t)) {
      route = 'I09'; confidence = 0.88;
    } else if (/(取走|取用|带走|导出|模块零件)/.test(t)) {
      route = 'I10'; confidence = 0.9;
    } else if (/(练题|做题|刷题|题库|来几道|练习题|真题)/.test(t)) {
      route = 'I04'; confidence = 0.88;
    } else if (/^(打开|去|进入|跳转|到|总览|首页|地图|配图库|方法|工具箱|状态)/.test(t)) {
      route = 'I02'; confidence = 0.9;
    } else if (decimals.length || /(哪有|哪里|在哪|找|搜|查|有没有)/.test(t)) {
      route = 'I01'; confidence = 0.82;
    }
    var intent = {
      id: 'int_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      raw: String(raw || ''),
      normalized: t,
      route: route,
      confidence: confidence,
      context: ctx && ctx.sourceRefs ? ctx.sourceRefs.slice() : [],
      sourceRefs: [],
      ambiguity: [],
      decimals: decimals
    };
    var def = INTENTS.filter(function (x) { return x.id === route; })[0];
    intent.intentName = def ? def.name : 'find_entry';
    return intent;
  }
  function stripModifiers(q) {
    var out = q;
    MODIFIERS.forEach(function (m) { out = out.split(m).join(''); });
    return out.trim();
  }
  function fallbackHits(query, allHits) {
    if (!Array.isArray(allHits) || allHits.length === 0) return [];
    var q = String(query || '').trim();
    var stages = [q, stripModifiers(q)];
    var tokens = stripModifiers(q).match(/[\u4e00-\u9fa5]{2,}|[A-Za-z0-9.]+/g) || [];
    if (tokens.length > 1) stages.push(tokens[0]);
    for (var s = 0; s < stages.length; s += 1) {
      var needle = stages[s];
      if (!needle) continue;
      var hits = allHits.filter(function (h) {
        var text = String((h && (h.title || h.label || h.text)) || '');
        return text.indexOf(needle) >= 0;
      });
      if (hits.length) return hits.slice(0, 8).map(function (h) {
        return Object.assign({}, h, { fallbackFrom: needle });
      });
    }
    return [];
  }
  function routeDecision(intent, deps) {
    var d = deps || {};
    var allHits = typeof d.allHits === 'function' ? d.allHits : (d.allHits || []);
    var resolver = typeof d.resolve === 'function' ? d.resolve : (WB.router && WB.router.resolve);
    var query = intent.decimals.length ? intent.decimals[0] : stripModifiers(intent.normalized);
    var hits = [];
    if (typeof allHits === 'function') {
      try { hits = allHits(query, intent) || []; } catch (e) { hits = []; }
    } else if (Array.isArray(allHits)) {
      hits = fallbackHits(query, allHits);
    }
    if (intent.route === 'I01' && intent.decimals.length) {
      var dec = intent.decimals[0];
      hits = hits.filter(function (h) {
        var text = [h && h.title, h && h.label, h && h.text, h && h.meta, h && h.ref].map(function (x) {
          return String(x || '');
        }).join(' ');
        if (text.indexOf(dec) >= 0) return true;
        return !/铌|Nb|41\s*号/i.test(text);
      });
    }
    if (hits.length === 0) {
      return {
        status: 'REFUSE_NO_SOURCE',
        intent: intent,
        reason: '小数节号过滤后无可核来源，不编答案',
        text: '没找到「' + intent.raw + '」的可核来源，不编答案；可以试试更短的关键词或下面的入口。',
        suggestions: (d.suggestions || ['#today', '#map', '#practice']).slice(0, 3),
        sourceRefs: []
      };
    }
    if (hits.length >= 2 && hits.length <= 3) {
      intent.ambiguity = hits.slice(0, 3).map(function (h, i) {
        return { index: i + 1, label: h.title || h.label || h.text, ref: h.ref || h.hash || '' };
      });
      return {
        status: 'AMBIGUOUS',
        intent: intent,
        reason: '命中 ' + hits.length + ' 个相近入口，请选择一个再继续',
        choices: intent.ambiguity,
        sourceRefs: hits.map(function (h) { return h.ref || ''; })
      };
    }
    if (hits.length > 3) {
      var sections = hits.filter(function (h) { return h.kind === 'section' || h.kind === 'action'; });
      hits = sections.length
        ? sections.concat(hits.filter(function (h) { return sections.indexOf(h) < 0; })).slice(0, 8)
        : hits.slice(0, 8);
    }
    if (hits.length === 0) {
      return {
        status: 'REFUSE_NO_SOURCE',
        intent: intent,
        reason: '统一检索无命中，不编答案',
        text: '没找到「' + intent.raw + '」的可核来源，不编答案；可以试试更短的关键词或下面的入口。',
        suggestions: (d.suggestions || ['#today', '#map', '#practice']).slice(0, 3),
        sourceRefs: []
      };
    }
    var reason = intent.decimals.length
      ? '按小数节号「' + intent.decimals[0] + '」精确匹配课程节，已排除整数误命中'
      : (hits[0] && hits[0].fallbackFrom
        ? '按「' + hits[0].fallbackFrom + '」短语降级命中'
        : '按统一入口索引与当前学习状态命中 ' + hits.length + ' 项');
    return {
      status: 'OK',
      intent: intent,
      reason: reason,
      hits: hits,
      sourceRefs: hits.map(function (h) { return h.ref || ''; })
    };
  }
  WB.assistantRouter = {
    INTENTS: INTENTS,
    normalize: normalize,
    extractDecimals: extractDecimals,
    classify: classify,
    fallbackHits: fallbackHits,
    routeDecision: routeDecision
  };
})(typeof window !== 'undefined' ? window : globalThis);
