#!/usr/bin/env node
// 来源冲突消解 v1.0 · 实体键绑定＋可复现性分级（2026-11-26 · 来源：U类342缺口消解；数据全部取自本机现存证据件，零编造）
// 用法：node 来源冲突消解.mjs [--demo] [--json]
// check_id：
//   SRC-01 实体键未绑定齐（entity_key 四要素缺一）→ 拒绝比较，退出码 2
//   SRC-02 两值已同实体键＋同统计对象＋同口径 → 数值差超 5% 标真实冲突，未超标一致
//   SRC-03 实体键不同（BV/title/owner/统计对象任一不同）→ 不进入同一冲突比较，输出「不可比·分列登记」
//   SRC-04 可复现分级：接口直取(A) > 一手目录/CSV(B) > 百科转述(C)，分级只用于标注可信层级，不做择一裁决
// owner：逻辑与思维负责人（宏观层方法），本脚本为判据执行器，不写任何数据件

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const DEMO = process.argv.includes('--demo');
const ASJSON = process.argv.includes('--json');

// 真实数据：取自本机现存证据件（下列路径均有原文，见方法件 §数据来源）
// 键＝实体标识；四要素：entity_id / title / owner / scope（统计对象）
const OBSERVATIONS = [
  {
    obs_id: 'K1-BILI-STATVIEW',
    source_file: '数据收集/资料卡/老师付费定价证据清单-2026-11-25.md',
    source_loc: '§四 L106–110',
    entity_key: { entity_id: 'BV1f4xtzZE8F', title: '高中物理必修一基础与解法全集|0基础到精通，持续更新！', owner: '一物儿', scope: '单条视频 stat.view' },
    value: 12970735, unit: '次',
    reproducibility: 'A-接口直取',
    evidence: 'x/web-interface/view?bvid=BV1f4xtzZE8F code=0；pubdate 1759579431',
  },
  {
    obs_id: 'K1-TB03-COLLECTION',
    source_file: '外包交付/Tabbit任务包-2026-11-21/交付位/TB-03-B站六科UP主与合集巡检/×(2026-11-21)/TB-03-回稿.csv',
    source_loc: '行 TB-03-10',
    entity_key: { entity_id: 'BV1f4xtzZE8F', title: '物理大合集（TB-03-10 描述语）', owner: '一物儿', scope: '合集播放量（约数）' },
    value: 12808000, unit: '次（约数）',
    reproducibility: 'B-一手CSV',
    evidence: '原文「物理大合集，播放量约1280.8万」；统计对象为合集，非单条视频',
  },
  {
    obs_id: 'K1-BAIKE-SPEED',
    source_file: '数据收集/资料卡/老师资料_11位_画像表-2026-11-23.md',
    source_loc: 'L76（引百科）',
    entity_key: { entity_id: 'BV-未取到（篇名：讲解配速法的视频）', title: '讲解配速法的视频（带电粒子在复合场中复杂运动）', owner: '一物儿', scope: '单条视频播放量（百科转述）' },
    value: 1039000, unit: '次（约数）',
    reproducibility: 'C-百科转述',
    evidence: '原文「B称103.9万」；独立BV全盘未取到（画像表L86「未取到」）',
  },
];

function entityKeyString(k) {
  return [k.entity_id, k.title, k.owner, k.scope].join('｜');
}

function compare(a, b) {
  const ka = entityKeyString(a.entity_key);
  const kb = entityKeyString(b.entity_key);
  if (ka !== kb) {
    const diffs = [];
    for (const field of ['entity_id', 'title', 'owner', 'scope']) {
      if (a.entity_key[field] !== b.entity_key[field]) diffs.push(field);
    }
    return { verdict: '不可比·分列登记', rule: 'SRC-03', a: a.obs_id, b: b.obs_id, diff_fields: diffs, note: '不同实体键，数值差不构成冲突；各自保留原口径与原出处' };
  }
  const rel = Math.abs(a.value - b.value) / Math.max(a.value, b.value);
  return {
    verdict: rel > 0.05 ? '真冲突·并列登记' : '一致',
    rule: 'SRC-02', a: a.obs_id, b: b.obs_id, rel_diff: Number(rel.toFixed(4)), threshold: 0.05,
    note: '同实体键、同口径才可比；>5% 标真冲突并列登记，不择一' ,
  };
}

function main() {
  for (const o of OBSERVATIONS) {
    const k = o.entity_key;
    if (!k.entity_id || !k.title || !k.owner || !k.scope) {
      console.error(`SRC-01 实体键未绑定齐：${o.obs_id}`);
      process.exit(2);
    }
    const abs = path.resolve(ROOT, o.source_file);
    if (!fs.existsSync(abs)) {
      console.error(`SRC-00 证据文件缺失：${o.source_file}`);
      process.exit(2);
    }
  }
  const results = [];
  for (let i = 0; i < OBSERVATIONS.length; i++) {
    for (let j = i + 1; j < OBSERVATIONS.length; j++) results.push(compare(OBSERVATIONS[i], OBSERVATIONS[j]));
  }
  const report = {
    generated: new Date().toISOString(),
    rule_version: 'v1.0',
    observations: OBSERVATIONS.map(o => ({ obs_id: o.obs_id, entity_key: entityKeyString(o.entity_key), value: o.value, unit: o.unit, reproducibility: o.reproducibility, source: `${o.source_file} ${o.source_loc}` })),
    pairwise: results,
    conclusion: '三源实体键互不相同（BV/title/scope 至少一项不同），12,970,735 与 1280.8万、103.9万不构成同一指标的冲突；原「差12.5倍」是把不同实体的数值强行同列造成的伪冲突。对外仍并列登记、不报单一数；SRC-04 可信分级仅供标注，不择一。',
  };
  if (ASJSON) console.log(JSON.stringify(report, null, 2));
  else {
    console.log('=== 来源冲突消解 v1.0 · K1 三源实体键绑定 ===');
    for (const o of report.observations) console.log(`- ${o.obs_id}｜${o.entity_key}｜${o.value}${o.unit}｜${o.reproducibility}｜${o.source}`);
    console.log('--- 成对比较 ---');
    for (const r of results) console.log(`- ${r.a} × ${r.b}：${r.verdict}（${r.rule}）${r.diff_fields ? '差异字段='+r.diff_fields.join(',') : ''}`);
    console.log('--- 结论 ---');
    console.log(report.conclusion);
  }
  if (DEMO && results.some(r => r.verdict === '真冲突·并列登记')) {
    console.error('DEMO 断言失败：应全部为不可比，不应出现真冲突');
    process.exit(1);
  }
  process.exit(0);
}
main();
