// 低冲突 patch 生成器（2026-12-30 · 第五十四次接力）—— 只读 应用/contracts/，生成两份候选补丁（不写 应用/）。
// 用法：node build-lowrisk-patches.mjs  → 同目录 candidate-patch-product-manifest-counts.json、candidate-patch-contracts-version-owner.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../../'); // E:\高中系统工程
const contractsDir = path.join(root, '学业工作台/应用/contracts');
const OWNER = 'main线（单写者）';
const VERSION_DEFAULT = '1.0.0';
const OWNER_HINT = {
  'build-dag.json': '构建依赖单一清单（build-data 等节点）',
  'curriculum-policy.json': '课程口径（湖北/武汉，新高考全国卷）',
  'engineering-ledger.json': '工程台账（build-engineering-status.mjs 生成；version 6.0.1-M5D178 落后 VERSION，待重生成）',
  'gate-catalog.json': '28 项闸门目录（内容口径：P-404 闸门与自动验收）',
  'lab-modules.json': '实验模块契约（versionSource = zones/lab/plugin.json = 3.3.9）',
  'learning-evidence.json': '学习证据模型与状态派生契约（内容口径：P-404 学习证据契约）',
  'line-integration.json': '四条线产品接入域',
  'module-contract.json': '模块契约 v2（56 模块；version 6.1.0-M5D179 已同步 VERSION）',
  'module-ownership.json': '模块归属（7 包 + 24 共享）',
  'panel-slots.json': '可编排面板组唯一清单',
  'performance-observation.json': '性能观察阈值（只 WARN，不阻断）',
  'product-manifest.json': '产品清单（4 products）',
  'sites.json': '一源多站清单',
  'tri-bridge.json': '三区三桥契约',
};

// 1) product-manifest 计数修正
const pmFile = '学业工作台/应用/contracts/product-manifest.json';
const pmText = fs.readFileSync(path.join(root, pmFile), 'utf8');
const nl = pmText.includes('\r\n') ? '\r\n' : '\n';
const OLD_BLOCK = [
  '      "counts": {',
  '        "views": 16,',
  '        "boards": 43,',
  '        "cards": 1881,',
  '        "visibleCards": 1881,',
  '        "hiddenCards": 0,',
  '        "terms": 656,',
  '        "questions": 1327,',
  '        "models": 88',
  '      },',
].join(nl);
const NEW_BLOCK = [
  '      "counts": {',
  '        "views": 16,',
  '        "boards": 43,',
  '        "cardsInBoards": 1670,',
  '        "cardsTotal": 1947,',
  '        "cards": 1670,',
  '        "visibleCards": 1670,',
  '        "hiddenCards": 0,',
  '        "terms": 656,',
  '        "questions": 2072,',
  '        "models": 88',
  '      },',
].join(nl);
const hits = pmText.split(OLD_BLOCK).length - 1;
const pmPatch = {
  schema: 'shouzhong/candidate-patch/v0.1',
  id: 'P-400-product-manifest-counts-20261230',
  from: 'P-400 法依程式 · 第五十四次接力',
  date: '2026-12-30',
  status: 'candidate（低冲突队列 Q0；本窗未改 应用/，供 main 线单写者合入）',
  basis: '总装验收后调度令（2026-12-30 12:23）第 1 条：product-manifest 计数修正 1670/1947/2072；总装清账裁决 §2.4.5：cardsInBoards=1670、cardsTotal=1947、questions=2072，旧值 1881/1327 作废',
  source: { file: pmFile, currentCounts: { cards: 1881, visibleCards: 1881, questions: 1327 }, targetCounts: { cardsInBoards: 1670, cardsTotal: 1947, cards: 1670, visibleCards: 1670, hiddenCards: 0, questions: 2072 } },
  targets: [{
    id: 'T1', op: 'replace', file: pmFile, function: 'products[knowledge].counts',
    anchor: OLD_BLOCK, replace: NEW_BLOCK, anchorHits: hits,
    why: '旧计数 1881/1327 作废；新值取 content/manifest.json counts（cardsInBoards 1670 / cardsTotal 1947 / quiz 2072），并保留 cards/visibleCards 别名兼容 src/data.js（app.js 读 knowledgeCounts.visibleCards）',
  }],
  expectedAfter: 'knowledge.counts 含 cardsInBoards=1670、cardsTotal=1947、cards=1670、visibleCards=1670、questions=2072；JSON 可解析；build-data.mjs 重生成时 knowledge.counts.cards/visibleCards/questions 取同值',
  acceptanceCommands: [
    'node 学业工作台/盘点/项目体系/回执/P-400/deliverables/低冲突队列-20261230/validate-lowrisk-patches.mjs',
    'node 学业工作台/应用/scripts/check-numbers.mjs',
  ],
  rollback: 'git revert 合入提交；或把该 counts 块恢复为 1881/1881/1327（本文件 OLD_BLOCK）',
};

// 2) 11 份契约补 version + 14 份补 owner
const files = fs.readdirSync(contractsDir).filter((f) => f.endsWith('.json')).sort();
const targets = [];
const table = [];
for (const f of files) {
  const rel = '学业工作台/应用/contracts/' + f;
  const text = fs.readFileSync(path.join(contractsDir, f), 'utf8');
  const obj = JSON.parse(text);
  const hasV = typeof obj.version === 'string' && obj.version.length > 0;
  const hasO = typeof obj.owner === 'string' && obj.owner.length > 0;
  table.push({ file: f, schema: obj.schema || '', version: hasV ? obj.version : null, owner: hasO ? obj.owner : null });
  if (hasV && hasO) continue;
  const nl2 = text.includes('\r\n') ? '\r\n' : '\n';
  const anchor = '{\n  "schema": ' + JSON.stringify(obj.schema) + ',\n';
  const anchorCRLF = anchor.replace(/\n/g, nl2);
  const a = text.startsWith(anchor) ? anchor : (text.startsWith(anchorCRLF) ? anchorCRLF : null);
  if (!a) { console.error('锚点不匹配：' + f + ' 首行=' + JSON.stringify(text.slice(0, 60))); process.exit(1); }
  const ins = [];
  if (!hasV) ins.push('  "version": ' + JSON.stringify(VERSION_DEFAULT) + ',');
  if (!hasO) ins.push('  "owner": ' + JSON.stringify(OWNER) + ',');
  const insert = ins.join(nl2) + nl2;
  targets.push({
    id: 'T' + (targets.length + 1), op: 'insert-after-schema', file: rel, anchor: a, insert,
    why: (hasV ? '' : '缺 version（补 ' + VERSION_DEFAULT + ' 基线，待主人确认）；') + (hasO ? '' : '缺 owner（补统一主人字段 main线（单写者））；') + '口径：' + (OWNER_HINT[f] || ''),
    ownerHint: OWNER_HINT[f] || '',
  });
}
const cpPatch = {
  schema: 'shouzhong/candidate-patch/v0.1',
  id: 'P-400-contracts-version-owner-20261230',
  from: 'P-400 法依程式 · 第五十四次接力',
  date: '2026-12-30',
  status: 'candidate（低冲突队列 Q1b；本窗未改 应用/，供 main 线单写者合入）',
  basis: '总装验收后调度令 12:23 第 1 条：现有 14 份契约中 11 份缺 version/owner 的补齐，新增契约带版本/主人；总装清账裁决 §2.3：统一主人字段 owner',
  owner: OWNER,
  versionDefault: VERSION_DEFAULT,
  versionNote: '已带 version 的 3 份保留原值（module-contract 6.1.0-M5D179、learning-evidence 1.1.1、engineering-ledger 6.0.1-M5D178）；engineering-ledger 版本落后 VERSION，应由 build-engineering-status.mjs 重生成，不手改',
  current: table,
  targets,
  expectedAfter: '14/14 契约顶层含 version 与 owner；JSON 均可解析；check-connect / check-architecture 等既有闸门不受影响（仅新增两个顶层字段）',
  acceptanceCommands: [
    'node 学业工作台/盘点/项目体系/回执/P-400/deliverables/低冲突队列-20261230/validate-lowrisk-patches.mjs',
    'node 学业工作台/应用/scripts/check-architecture.mjs',
    'node 学业工作台/应用/scripts/check-connect.mjs',
  ],
  rollback: 'git revert 合入提交（每份只插入 1—2 行；逐文件可单独回退）',
};

fs.writeFileSync(path.join(here, 'candidate-patch-product-manifest-counts.json'), JSON.stringify(pmPatch, null, 2) + '\n');
fs.writeFileSync(path.join(here, 'candidate-patch-contracts-version-owner.json'), JSON.stringify(cpPatch, null, 2) + '\n');
console.log(JSON.stringify({ ok: true, productManifest: { anchorHits: hits }, contracts: { total: files.length, targets: targets.length, missingVersion: table.filter((t) => !t.version).length, missingOwner: table.filter((t) => !t.owner).length } }));
