// P-403 P0 只读复跑（p403-p0-rerun）——只读校验，不改任何产品/数据文件。
// 用法：node check-p0.mjs   （cwd 任意；路径由脚本自身推导）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../'); // 学业工作台/盘点/项目体系/回执/P-400/subagents/p403-p0-rerun -> 学业工作台
const app = path.join(root, '应用');
const content = path.join(root, 'content');
const rd = (p) => fs.readFileSync(p, 'utf8');
const rj = (p) => JSON.parse(rd(p));

const out = { date: '2026-12-29', cwdNote: 'read-only', items: [] };

// P0-1：64 表 id 唯一 + validate-content 是否有唯一断言
{
  const t = rj(path.join(content, 'build/tables.json'));
  const ids = t.tables.map((x) => x.id);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  const vc = rd(path.join(content, 'scripts/validate-content.mjs'));
  const hasTableUnique = /tables/.test(vc) && /(duplicate|重复|seen)/.test(vc.split('\n').filter((l) => /tables/.test(l)).join('\n'));
  out.items.push({
    id: 'P0-1',
    name: '64 表 id 唯一',
    tables: t.count,
    uniqueIds: new Set(ids).size,
    duplicates: dup,
    validateContentHasTableIdGate: hasTableUnique,
    verdict: dup.length === 0 && !hasTableUnique ? '现状唯一但无闸门（负例不会被拦）' : dup.length ? 'FAIL' : 'PASS',
  });
}

// P0-4：engineering-ledger 版本 vs VERSION + 两份 docs
{
  const ver = rd(path.join(app, 'VERSION')).trim();
  const led = rj(path.join(app, 'contracts/engineering-ledger.json'));
  const docs = ['docs/架构总纲.md', 'docs/目录总账.md'].map((d) => {
    const p = path.join(app, d);
    const txt = fs.existsSync(p) ? rd(p) : '';
    const m = txt.match(/\d+\.\d+\.\d+-M5D\d+/);
    return { file: d, found: m ? m[0] : null, matchesVersion: m ? m[0] === ver : false };
  });
  out.items.push({
    id: 'P0-4',
    name: 'engineering-ledger 版本落后',
    versionFile: ver,
    ledgerVersion: led.version,
    ledgerGeneratedAt: led.generatedAt,
    docs,
    verdict: led.version === ver && docs.every((d) => d.matchesVersion) ? 'PASS' : 'FAIL',
  });
}

// P0-5：product-manifest 计数 vs content/manifest.json
{
  const pm = rj(path.join(app, 'contracts/product-manifest.json'));
  const cm = rj(path.join(content, 'manifest.json'));
  const k = (pm.products || []).find((p) => p.id === 'knowledge') || {};
  const c = k.counts || {};
  const pairs = [
    ['cards', c.cards, cm.counts.cardsInBoards],
    ['questions', c.questions, cm.counts.quiz],
  ];
  out.items.push({
    id: 'P0-5',
    name: 'product-manifest 计数两套',
    manifestUpdated: pm.updated,
    manifestCounts: { cards: c.cards, questions: c.questions },
    contentManifestCounts: { cardsInBoards: cm.counts.cardsInBoards, cardsTotal: cm.counts.cardsTotal, quiz: cm.counts.quiz },
    pairs: pairs.map(([n, a, b]) => ({ name: n, manifest: a, content: b, equal: a === b })),
    verdict: pairs.every(([, a, b]) => a === b) ? 'PASS' : 'FAIL',
  });
}

console.log(JSON.stringify(out, null, 2));
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify(out, null, 2));
