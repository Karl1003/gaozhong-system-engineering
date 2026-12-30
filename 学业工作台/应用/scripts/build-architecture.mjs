#!/usr/bin/env node
/* 架构单一源构建：contracts/module-contract.json + contracts/panel-slots.json → 运行层注册表与架构总览 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(APP, rel), 'utf8').replace(/^\uFEFF/, ''));
const contract = readJson('contracts/module-contract.json');
const panelSlots = readJson('contracts/panel-slots.json');
const VERSION = fs.readFileSync(path.join(APP, 'VERSION'), 'utf8').trim();

const q = (s) => "'" + String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
const viewOf = (m) => ({
  id: m.id.replace(/^view\./, ''),
  title: m.title || m.name,
  route: m.route || m.entry || '#',
  kind: m.kind,
  styleSlot: m.styleSlot || 'K1',
  version: m.version,
  owner: m.owner,
  layer: m.layer,
  entry: m.entry,
  order: m.order,
  staticRoute: !!m.staticRoute,
  staticOrder: m.staticOrder || 0
});
const views = contract.modules.filter((m) => m.kind === 'view').map(viewOf).sort((a, b) => (a.order || 999) - (b.order || 999));
const staticViews = views.filter((v) => v.staticRoute).sort((a, b) => (a.staticOrder || 999) - (b.staticOrder || 999));

const viewLines = views.map((v) => '      { id: ' + q(v.id) + ', title: ' + q(v.title) + ', route: ' + q(v.route) + ', kind: ' + q(v.kind) + ', styleSlot: ' + q(v.styleSlot) + ', version: ' + q(v.version) + ', owner: ' + q(v.owner) + ', layer: ' + q(v.layer) + ', entry: ' + q(v.entry) + ' }').join(',\n');
const viewRegistry = [
  '/* 生成物：由 scripts/build-architecture.mjs 从 contracts/module-contract.json 生成，不手改。 */',
  '(function (WB) {',
  "  'use strict';",
  '  WB.ARCH = {',
  "    schema: 'workbench/architecture-registry/v1',",
  '    contractSchema: ' + q(contract.schema) + ',',
  '    version: ' + q(VERSION) + ',',
  '    views: [',
  viewLines,
  '    ],',
  '    staticViews: [' + staticViews.map((v) => q(v.id)).join(', ') + ']',
  '  };',
  '})(window.WB = window.WB || {});',
  ''
].join('\n');

const byOwner = {};
const byLayer = {};
const byKind = {};
for (const m of contract.modules) {
  byOwner[m.owner] = (byOwner[m.owner] || 0) + 1;
  byLayer[m.layer] = (byLayer[m.layer] || 0) + 1;
  byKind[m.kind] = (byKind[m.kind] || 0) + 1;
}
const REQUIRED = ['source', 'style', 'data', 'acceptance', 'owner', 'layer', 'slot', 'entry', 'failState', 'retire', 'version'];
const missing = [];
for (const m of contract.modules) for (const f of REQUIRED) if (!m[f] || (Array.isArray(m[f]) && !m[f].length)) missing.push(m.id + ':' + f);
const moduleBrief = contract.modules.map((m) => ({
  id: m.id, kind: m.kind, name: m.name, title: m.title || '', owner: m.owner, layer: m.layer,
  slot: m.slot, version: m.version, entry: m.entry, source: m.source, status: m.status || 'active',
  failState: m.failState, retire: m.retire, acceptance: (m.acceptance || []).length
}));
const overview = {
  schema: 'workbench/architecture-overview/v1',
  version: VERSION,
  contractSchema: contract.schema,
  owners: contract.owners || {},
  layers: contract.layers || {},
  totals: { modules: contract.modules.length, kinds: byKind, owners: byOwner, layers: byLayer },
  completeness: { requiredFields: REQUIRED, missing: missing.length, coverage: contract.modules.length ? Math.round((1 - missing.length / (contract.modules.length * REQUIRED.length)) * 100) + '%' : '0%' },
  registry: { views: views.length, staticViews: staticViews.length, dynamicViews: views.length - staticViews.length, singleSource: true },
  panelSlots: { groups: panelSlots.groups.length, source: 'contracts/panel-slots.json' },
  views,
  modules: moduleBrief
};
const archData = [
  '/* 生成物：由 scripts/build-architecture.mjs 从 contracts/module-contract.json 生成，不手改。 */',
  'window.WB_ARCH_OVERVIEW = ' + JSON.stringify(overview, null, 2) + ';',
  ''
].join('\n');

const slotsData = [
  '/* 生成物：由 scripts/build-architecture.mjs 从 contracts/panel-slots.json 生成，不手改。 */',
  'window.WB_PANEL_SLOTS = ' + JSON.stringify(panelSlots, null, 2) + ';',
  ''
].join('\n');

const outputs = [
  ['src/view-registry.js', viewRegistry],
  ['data/architecture.js', archData],
  ['data/panel-slots.js', slotsData],
  ['data/module-contract.js', '/* generated from contracts/module-contract.json · 模块零件唯一索引（v2，由 build-architecture.mjs 生成） */\nwindow.WB_MODULE_CONTRACT = ' + JSON.stringify(contract) + ';\n']
];
const check = process.argv.includes('--check');
let drift = 0;
for (const [rel, content] of outputs) {
  const full = path.join(APP, rel);
  const old = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
  if (check) {
    if (old !== content) { console.log('DRIFT ' + rel); drift++; }
  } else if (old !== content) {
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
  }
}
if (check) {
  console.log('build-architecture --check：' + (drift ? 'FAIL ' + drift : 'PASS') + '（views ' + views.length + ' / static ' + staticViews.length + ' / panelSlots ' + panelSlots.groups.length + ' / modules ' + contract.modules.length + '）');
  process.exit(drift ? 1 : 0);
}
console.log('build-architecture：views ' + views.length + ' / static ' + staticViews.length + ' / panelSlots ' + panelSlots.groups.length + ' / modules ' + contract.modules.length + ' → ' + outputs.map((o) => o[0]).join('、'));