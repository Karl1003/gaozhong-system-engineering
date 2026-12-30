import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const reviewDir = path.resolve(here, '..');
const projectSystem = path.resolve(here, '../../../../..');
const appRoot = path.resolve(projectSystem, '../..');
const args = process.argv.slice(2);
const only = (args.find((a) => a.startsWith('--only=')) || '').slice(7);
const read = (p) => fs.readFileSync(p, 'utf8');
const readJson = (p) => JSON.parse(read(p));

const EXPECT = {
  'YW-1-1': { proj: 'P-211', code: 'YW', name: '语文', gapItem: 'E04', links: 4, dist: { 可用: 1, 待修: 0, 待接: 0, 无配套: 3 } },
  'YY-0-2': { proj: 'P-213', code: 'YY', name: '英语', gapItem: 'E04', links: 4, dist: { 可用: 0, 待修: 0, 待接: 0, 无配套: 4 } },
  'SX-4-4': { proj: 'P-212', code: 'SX', name: '数学', gapItem: 'E05', links: 5, dist: { 可用: 2, 待修: 2, 待接: 1, 无配套: 0 } },
  'WL-3-4': { proj: 'P-214', code: 'WL', name: '物理', gapItem: 'E05', links: 10, dist: { 可用: 3, 待修: 4, 待接: 0, 无配套: 3 } },
  'HX-1-2': { proj: 'P-215', code: 'HX', name: '化学', gapItem: 'E05', links: 16, dist: { 可用: 9, 待修: 6, 待接: 0, 无配套: 1 } },
  'SW-1-2': { proj: 'P-216', code: 'SW', name: '生物', gapItem: 'E05', links: 13, dist: { 可用: 6, 待修: 5, 待接: 0, 无配套: 2 } }
};
const STATUS = ['可用', '待修', '待接', '无配套'];
if (only && !EXPECT[only]) {
  console.error(`FAIL: --only=${only} 不是六节之一`);
  process.exit(1);
}
const keys = only ? [only] : Object.keys(EXPECT);
const errors = [];
const must = (c, m) => { if (!c) errors.push(m); };

const targetsDoc = readJson(path.join(here, 'target-paths.json'));
const targetBySec = {};
for (const t of targetsDoc.targets || []) targetBySec[t.sectionId] = t;

const v11 = readJson(path.join(projectSystem, '回执/P-205/unitId-targetId-map.v1.1.json'));
const stateDir = path.join(projectSystem, '状态');
const stateIds = new Set(fs.readdirSync(stateDir).filter((f) => /^P-\d{3}\.json$/.test(f)).map((f) => f.slice(0, -5)));
const resCtx = { window: {} };
vm.createContext(resCtx);
vm.runInContext(read(path.join(appRoot, '应用/data/resources.js')), resCtx);
const RES = resCtx.window.WB_RESOURCES || {};
const toolIds = new Set((readJson(path.join(appRoot, 'content/indexes/tool-index.json')).tools || []).map((t) => t.id));
const secLabs = readJson(path.join(appRoot, 'content/learning/section-labs.json')).links || [];

function parseSections(text) {
  const lines = text.split(/\r?\n/);
  const out = {};
  let cur = null;
  for (const line of lines) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) { cur = m[1]; out[cur] = []; continue; }
    if (cur) out[cur].push(line);
  }
  return out;
}
function parseTable(lines) {
  const rows = (lines || []).filter((l) => l.trim().startsWith('|'));
  if (rows.length < 2) return { header: [], body: [] };
  const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  return { header: cells(rows[0]), body: rows.slice(2).map(cells) };
}
const strip = (s) => String(s ?? '').trim().replace(/^`|`$/g, '').trim();

function parsePatchBlocks(md) {
  const blocks = [];
  const re = /===PATCH target=([^\s]+) mode=(replace|create)===\r?\n---OLD\r?\n([\s\S]*?)\r?\n---NEW\r?\n([\s\S]*?)\r?\n===END===/g;
  let m;
  while ((m = re.exec(md))) blocks.push({ target: m[1], mode: m[2], old: m[3], new: m[4] });
  return blocks;
}

let cardCount = 0;
let linkTotal = 0;
const grandDist = { 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
let patchPending = 0;
let patchApplied = 0;
let targetsPending = 0;
let targetsLanded = 0;
const perSubject = [];

for (const sec of keys) {
  const exp = EXPECT[sec];
  const cardName = `${sec}-学习节运行卡.md`;
  const cardPath = path.join(here, 'cards', cardName);
  must(fs.existsSync(cardPath), `${sec} 缺派工卡 cards/${cardName}`);
  if (!fs.existsSync(cardPath)) continue;
  cardCount += 1;
  const text = read(cardPath);

  must(text.startsWith('# 学习节运行卡 v1.0 · '), `${sec} 标题不是正式 v1.0：${text.split(/\r?\n/)[0]}`);
  must(text.includes('- 交付性质：'), `${sec} 缺交付性质行`);
  must(/\|\s*cardStatus\s*\|\s*v1\.0（/.test(text), `${sec} 标识 cardStatus 不是 v1.0`);
  must(!text.includes('草案 v0.1'), `${sec} 正式卡仍含「草案 v0.1」`);

  const sections = parseSections(text);
  for (const s of ['标识', 'nodes', 'types', 'links', 'evidence', 'gaps', '运行路径', 'sourceRefs', '待补清单']) must(!!sections[s], `${sec} 缺节 ## ${s}`);
  const idMap = {};
  for (const r of parseTable(sections['标识']).body) idMap[r[0]] = r[1] || '';
  must(idMap.schema === 'shouzhong/learning-run-card/v1', `${sec} schema 不符`);
  must(idMap.subject === exp.code, `${sec} subject=${idMap.subject} 期望 ${exp.code}`);
  must(idMap.sectionId === sec, `${sec} sectionId 不符`);
  must((idMap.runner || '').includes(exp.proj), `${sec} 标识 runner 未写 ${exp.proj}`);

  const linksRows = parseTable(sections['links']).body;
  const vLinks = v11.links.filter((r) => r.unitId === sec);
  const dist = { 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
  for (const r of vLinks) dist[r.status] += 1;
  must(vLinks.length === exp.links, `${sec} v1.1 links=${vLinks.length} 期望 ${exp.links}`);
  for (const k of STATUS) {
    must(dist[k] === exp.dist[k], `${sec} v1.1 分布 ${k}=${dist[k]} 期望 ${exp.dist[k]}`);
    grandDist[k] += dist[k];
  }
  linkTotal += vLinks.length;
  must(linksRows.length === vLinks.length, `${sec} 卡片 links 行数 ${linksRows.length} ≠ v1.1 ${vLinks.length}`);

  const canon = (o) => JSON.stringify(o);
  const key = (tt, tid, params, st) => [tt, tid, canon(JSON.parse(params)), st].join('|');
  const expKeys = vLinks.map((r) => key(r.targetType, r.targetId === null || r.targetId === undefined ? 'null' : String(r.targetId), JSON.stringify(r.params || {}), r.status));
  const cardKeys = [];
  for (const r of linksRows) {
    const tt = strip(r[1]);
    const tid = strip(r[2]);
    const pstr = strip(r[3]);
    const st = strip(r[4]);
    let p;
    try { p = JSON.stringify(JSON.parse(pstr)); } catch { errors.push(`${sec} links params 非法 JSON: ${pstr}`); continue; }
    must(STATUS.includes(st), `${sec} links status 非法: ${st}`);
    cardKeys.push([tt, tid, p, st].join('|'));
    if (tid !== 'null') {
      if (tt === 'resource') must(Object.prototype.hasOwnProperty.call(RES, tid), `${sec} resource id ${tid} 不在 resources.js（编造）`);
      if (tt === 'lab') must(secLabs.some((x) => x.labId === tid), `${sec} lab id ${tid} 不在 section-labs（编造）`);
      if (tt === 'tool') must(toolIds.has(tid), `${sec} tool id ${tid} 不在 tool-index（编造）`);
    }
  }
  const miss = expKeys.filter((k) => !cardKeys.includes(k));
  const extra = cardKeys.filter((k) => !expKeys.includes(k));
  must(miss.length === 0 && extra.length === 0, `${sec} links 与 v1.1 不一致；缺 ${JSON.stringify(miss)} 多 ${JSON.stringify(extra)}`);

  for (const t of new Set(text.match(/P-\d{3}/g) || [])) must(stateIds.has(t), `${sec} 引用不存在项目 ${t}（编造）`);
  const refLines = (sections['sourceRefs'] || []).filter((l) => l.trim().startsWith('-'));
  for (const l of refLines) {
    const m = l.match(/`([^`]+)`/);
    must(!!m, `${sec} sourceRefs 行无路径`);
    if (m) must(fs.existsSync(path.join(appRoot, m[1])), `${sec} sourceRefs 路径不存在: ${m[1]}`);
  }

  const t = targetBySec[sec];
  must(!!t, `${sec} target-paths.json 缺目标记录`);
  let targetState = '未落盘';
  if (t) {
    must(t.projectId === exp.proj, `${sec} target projectId=${t.projectId} 期望 ${exp.proj}`);
    must(t.targetPath === `回执/${exp.proj}/${cardName}`, `${sec} 目标路径不符: ${t.targetPath}`);
    must(t.cardSource === `cards/${cardName}`, `${sec} cardSource 不符`);
    must(t.statePath === `状态/${exp.proj}.json`, `${sec} statePath 不符`);
    must(JSON.stringify(t.workItems) === JSON.stringify([`${exp.proj}-E01`, `${exp.proj}-${exp.gapItem}`]), `${sec} workItems 不符`);
    const targetAbs = path.join(projectSystem, t.targetPath);
    const dirAbs = path.dirname(targetAbs);
    must(fs.existsSync(dirAbs), `${sec} 目标回执目录不存在: ${path.dirname(t.targetPath)}`);
    if (fs.existsSync(targetAbs)) {
      if (read(targetAbs) === text) { targetState = '已落盘同文'; targetsLanded += 1; }
      else { targetState = '已落盘异文'; errors.push(`${sec} 目标文件已存在但内容与派工卡不一致: ${t.targetPath}`); }
    } else targetsPending += 1;

    const patchPath = path.join(here, t.statePatch);
    must(fs.existsSync(patchPath), `${sec} 缺状态补丁 ${t.statePatch}`);
    if (fs.existsSync(patchPath)) {
      const pmd = read(patchPath);
      must(pmd.includes('验后回读命令') && pmd.includes('node -e'), `${sec} 状态补丁缺验后回读命令`);
      const blocks = parsePatchBlocks(pmd);
      must(blocks.length === 4, `${sec} 状态补丁应 4 块，实得 ${blocks.length}`);
      must(blocks.every((b) => b.target === `状态/${exp.proj}.json` && b.mode === 'replace'), `${sec} 状态补丁 target/mode 不符`);
      const roles = { nextAction: 0, updatedAt: 0, e01: 0, gap: 0 };
      let stateText = read(path.join(projectSystem, t.statePath)).replace(/\r\n/g, '\n');
      const appliedFlags = [];
      for (const b of blocks) {
        const occOld = stateText.split(b.old).length - 1;
        const occNew = stateText.split(b.new).length - 1;
        let applied = false;
        if (occOld === 1 && occNew === 0) {
          stateText = stateText.replace(b.old, b.new);
          applied = false;
        } else if (occOld === 0 && occNew === 1) {
          applied = true;
        } else {
          errors.push(`${sec} 状态补丁块 OLD/NEW 命中异常（old=${occOld}, new=${occNew}）：${b.old.split(/\r?\n/)[0].slice(0, 60)}`);
          continue;
        }
        appliedFlags.push(applied);
        if (b.old.includes('"nextAction"')) roles.nextAction += 1;
        else if (b.old.includes('"updatedAt"')) roles.updatedAt += 1;
        else if (b.old.includes(`"id": "${exp.proj}-E01"`)) roles.e01 += 1;
        else if (b.old.includes(`"id": "${exp.proj}-${exp.gapItem}"`)) roles.gap += 1;
        else errors.push(`${sec} 状态补丁出现未知块：${b.old.slice(0, 60)}`);
      }
      must(roles.nextAction === 1 && roles.updatedAt === 1 && roles.e01 === 1 && roles.gap === 1, `${sec} 状态补丁四类块不齐: ${JSON.stringify(roles)}`);
      let sim;
      try { sim = JSON.parse(stateText); } catch (e) { errors.push(`${sec} 模拟应用状态补丁后 JSON 非法: ${e.message}`); }
      if (sim) {
        must(sim.updatedAt === '2026-12-30', `${sec} 模拟后 updatedAt=${sim.updatedAt}`);
        must((sim.nextAction || '').includes(cardName), `${sec} 模拟后 nextAction 未含 ${cardName}`);
        must((sim.nextAction || '').includes('P-210 验收'), `${sec} 模拟后 nextAction 未含 P-210 验收`);
        for (const wid of [`${exp.proj}-E01`, `${exp.proj}-${exp.gapItem}`]) {
          const wi = (sim.workItems || []).find((x) => x.id === wid);
          must(wi && wi.status === '进行中', `${sec} 模拟后 ${wid} 状态不是进行中`);
        }
      }
      const appCnt = appliedFlags.filter(Boolean).length;
      patchApplied += appCnt;
      patchPending += (appliedFlags.length - appCnt);
      perSubject.push({ sec, exp, cardOk: true, dist, targetState, statePatch: appCnt === 4 ? '已应用' : appCnt === 0 ? '待应用' : `部分已应用(${appCnt}/4)` });
    }
  }
}

must(targetsDoc.targets.length === 6, `target-paths.json 应 6 条，实得 ${targetsDoc.targets.length}`);
if (!only) {
  // 复用已验收的字段/节点/题型/gaps/运行路径/sourceRefs 深度校验（跑在派工卡目录）
  try {
    const out = execFileSync(process.execPath, [path.join(reviewDir, 'run-cards-draft/check-run-cards.mjs'), path.join(here, 'cards')], { encoding: 'utf8' });
    must(out.includes('check-run-cards: PASS 运行卡 6/6'), `深度卡片校验未 PASS: ${out.trim().split(/\r?\n/)[0]}`);
  } catch (e) {
    errors.push(`深度卡片校验失败: ${String(e.message).slice(0, 300)}`);
  }
  must(linkTotal === 52 && grandDist.可用 === 21 && grandDist.待修 === 17 && grandDist.待接 === 1 && grandDist.无配套 === 13, `六节 links 合计不符: ${linkTotal} ${JSON.stringify(grandDist)}`);
}

if (errors.length) {
  console.error('FAIL');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log(`check-dispatch-pack: PASS 六科派工包 ${cardCount}/${keys.length}${only ? `（--only=${only}）` : ''}`);
console.log(` - 六张正式运行卡 v1.0 存在｜字段齐全（标识/nodes/types/links/evidence/gaps/运行路径/sourceRefs/待补清单）｜links 与 v1.1 一致（六节合计 ${linkTotal}＝${grandDist.可用}/${grandDist.待修}/${grandDist.待接}/${grandDist.无配套}）｜无编造 id（P-xxx/resources/tool/lab/sourceRefs 全存在）`);
console.log(` - 目标路径表 ${keys.length}/6 有效（尚未落盘 ${targetsPending}｜已落盘同文 ${targetsLanded}｜冲突 0）；正式文件未被本包修改（本脚本只读）`);
console.log(` - 状态补丁 ${keys.length} 科×4 块（nextAction/updatedAt/E01+E04或E05）：待应用 ${patchPending} / 已应用 ${patchApplied} / 冲突 0；模拟应用后 JSON 合法、updatedAt=2026-12-30、E01 与缺口项=进行中`);
for (const p of perSubject) {
  console.log(` - ${p.sec} → ${p.exp.proj}（${p.exp.name}）：卡正式 v1.0｜links ${p.exp.links}=${p.dist.可用}/${p.dist.待修}/${p.dist.待接}/${p.dist.无配套}｜状态补丁 4 块 ${p.statePatch}｜目标 回执/${p.exp.proj}/${p.sec}-学习节运行卡.md ${p.targetState}`);
}