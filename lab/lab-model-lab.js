/* lab-model-lab.js — 切片③「全真实验室」的操作层（台面 / 通风橱 / 危废 / 安全拦截）
 * 责任：把一串实验操作按「区域 + 安全规则 + 危废分类」推进成一次实验会话；纯函数，不碰 DOM、不画场景。
 * 与既有 full-lab-data.js 的关系：区域与危废词表对齐（bench / hood、acid / base / heavy / organic / oxidizer / toxic / general / solid），
 *   本文件只做「判定与状态推进」，不复制场景、器材与 UI。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(require('./lab-model.js')); return; }
  root.LabModelLab = factory(root.LabModel);
})(typeof window !== 'undefined' ? window : this, function (LM) {
  'use strict';

  var ZONES = { bench: '中央实验台', hood: '通风橱' };

  function zoneOf(id) {
    if (!ZONES[id]) throw new Error('未知区域：' + id + '（可选 ' + Object.keys(ZONES).join(' / ') + '）');
    return { id: id, name: ZONES[id] };
  }

  /* ops: [{kind, zone, reagent, order, mouthAway, waste, note}] */
  function session(ops) {
    if (!Array.isArray(ops) || !ops.length) throw new Error('session 需要非空操作数组');
    var steps = [], bins = {}, blockedAt = null;
    ops.forEach(function (op, i) {
      if (!op || !op.kind) throw new Error('第 ' + (i + 1) + ' 步缺 kind');
      var checks = LM.checkOp(op);
      var bad = checks.filter(function (c) { return !c.pass; });
      var zone = op.zone ? zoneOf(op.zone) : null;
      var waste = op.waste ? LM.wasteOf(op.waste) : null;
      if (blockedAt !== null) {
        steps.push({ i: i + 1, kind: op.kind, skipped: true, reason: '前一步被安全拦截，后续步骤未执行' });
        return;
      }
      if (waste) { (bins[waste.key] = bins[waste.key] || []).push(op.note || op.kind); }
      steps.push({
        i: i + 1, kind: op.kind, zone: zone ? zone.name : null,
        checks: checks, pass: bad.length === 0, waste: waste ? waste.label : null
      });
      if (bad.length) { blockedAt = i + 1; }
    });
    return {
      steps: steps,
      ok: blockedAt === null,
      blockedAt: blockedAt,
      wasteBins: Object.keys(bins).map(function (k) { return { key: k, label: LM.wasteOf(k).label, items: bins[k] }; }),
      summary: blockedAt === null
        ? '共 ' + ops.length + ' 步，安全规则全部通过；危废分 ' + Object.keys(bins).length + ' 类。'
        : '第 ' + blockedAt + ' 步被安全规则拦截：' + steps[blockedAt - 1].checks.filter(function (c) { return !c.pass; })[0].why
    };
  }

  /* 只判定不执行：用于课前预检 */
  function plan(ops) {
    if (!Array.isArray(ops)) throw new Error('plan 需要操作数组');
    var issues = [];
    ops.forEach(function (op, i) {
      LM.checkOp(op).forEach(function (c) { if (!c.pass) issues.push({ step: i + 1, rule: c.rule, why: c.why }); });
    });
    return { count: ops.length, issues: issues, pass: issues.length === 0 };
  }

  return { ZONES: ZONES, zoneOf: zoneOf, session: session, plan: plan };
});
