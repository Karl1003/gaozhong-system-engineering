(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var DEFAULT_ACTIONS = [
    { id: 'act.open', verb: 'open', scope: 'workbench-internal', risk: 'none', requiresConfirm: false },
    { id: 'act.start', verb: 'start', scope: 'workbench-internal', risk: 'low', requiresConfirm: true },
    { id: 'act.filter', verb: 'filter', scope: 'workbench-internal', risk: 'none', requiresConfirm: false },
    { id: 'act.note', verb: 'note', scope: 'workbench-internal', risk: 'low', requiresConfirm: true },
    { id: 'act.plan', verb: 'plan', scope: 'workbench-internal', risk: 'low', requiresConfirm: true },
    { id: 'act.memory', verb: 'memory', scope: 'workbench-internal', risk: 'low', requiresConfirm: true },
    { id: 'act.take', verb: 'take', scope: 'workbench-internal', risk: 'low', requiresConfirm: true },
    { id: 'act.export', verb: 'export', scope: 'workbench-internal', risk: 'low', requiresConfirm: true },
    { id: 'act.undo', verb: 'undo', scope: 'workbench-internal', risk: 'none', requiresConfirm: false }
  ];
  function boot() {
    var A = WB.assistantActions;
    if (A) DEFAULT_ACTIONS.forEach(function (a) { if (!A.get(a.id)) A.register(a); });
  }
  function delegateNextBest() {
    var nb = WB.nextBest;
    if (!nb) return { alternate: false, dismiss: false };
    return {
      alternate: typeof nb.cycle === 'function',
      dismiss: typeof nb.dismiss === 'function'
    };
  }
  function actionsFor(result) {
    var out = [{ verb: 'open', actionId: 'act.open', primary: true }];
    if (!result || !result.intent) return out;
    var route = result.intent.route;
    if (route === 'I03') out.push({ verb: 'start', actionId: 'act.start', primary: true });
    if (route === 'I04' || route === 'I05') out.push({ verb: 'filter', actionId: 'act.filter' });
    if (route === 'I06') out.push({ verb: 'plan', actionId: 'act.plan', primary: true });
    if (route === 'I07') out.push({ verb: 'note', actionId: 'act.note', primary: true });
    if (route === 'I08') out.push({ verb: 'memory', actionId: 'act.memory', primary: true });
    if (route === 'I10') out.push({ verb: 'take', actionId: 'act.take' });
    if (route === 'I12') out.push({ verb: 'undo', actionId: 'act.undo' });
    var nb = delegateNextBest();
    if (nb.alternate && (route === 'I03' || route === 'I06')) out.push({ verb: 'alternate', actionId: 'act.alternate' });
    if (nb.dismiss && (route === 'I03' || route === 'I06')) out.push({ verb: 'dismiss', actionId: 'act.dismiss' });
    return out;
  }
  function ask(text, deps) {
    boot();
    var ctx = WB.assistantContext ? WB.assistantContext.snapshot() : { sourceRefs: [] };
    var intent = WB.assistantRouter.classify(text, ctx);
    var decision = WB.assistantRouter.routeDecision(intent, deps || {});
    if (WB.assistantEvidence && decision.status === 'OK' && Array.isArray(decision.hits)) {
      var filtered = WB.assistantEvidence.filterHits(decision.hits, deps && deps.admission);
      decision.hits = filtered.allowed;
      decision.blocked = filtered.blocked;
      decision.sourceRefs = filtered.allowed.map(function (h) { return h.ref || ''; });
      if (!decision.hits.length) {
        decision = {
          status: 'REFUSE_NO_SOURCE',
          intent: intent,
          reason: '命中项均为待修或隔离内容，不作为可学入口',
          text: '现有命中均为待修或隔离内容，不作为可学入口展示。',
          suggestions: (deps && deps.suggestions) || ['#today', '#map', '#practice'],
          sourceRefs: []
        };
      }
    }
    decision.html = WB.assistantCards
      ? (decision.status === 'AMBIGUOUS' ? WB.assistantCards.renderChoice(decision) : WB.assistantCards.renderCard(decision, actionsFor(decision)))
      : '';
    return decision;
  }
  WB.assistantCore = {
    version: '0.1.1',
    scope: 'workbench-internal',
    DEFAULT_ACTIONS: DEFAULT_ACTIONS,
    boot: boot,
    delegateNextBest: delegateNextBest,
    actionsFor: actionsFor,
    ask: ask
  };
  boot();
})(typeof window !== 'undefined' ? window : globalThis);
