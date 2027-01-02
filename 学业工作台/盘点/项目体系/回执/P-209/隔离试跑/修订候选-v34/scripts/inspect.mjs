// 只读巡检：从正式 v2.1.3 构建产物提取 v34 候选所需字段（不写正式源）
import fs from 'node:fs';
const LIB = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json';
const lib = JSON.parse(fs.readFileSync(LIB, 'utf8'));

function walk(o, path, out, re) {
  if (typeof o === 'string') { if (re.test(o)) out.push(path + ' = ' + o); }
  else if (Array.isArray(o)) o.forEach((v, i) => walk(v, path + '[' + i + ']', out, re));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, path + '.' + k, out, re);
}

const mode = process.argv[2] || 'routes';
if (mode === 'routes') {
  const ids = ['P206-EXAM-0343', 'P206-EXAM-0344', 'P206-EXAM-0465', 'P206-EXAM-0001', 'P206-EXAM-0007', 'P206-EXAM-0825', 'P206-EXAM-0367'];
  const re = /改走|路由|转「|转“|WL-C|平衡力|受迫|合力|溶液|摩尔体积|惯性参考系/;
  for (const id of ids) {
    const c = lib.knowledgeCards.find((x) => x.id === id);
    console.log('========', id, '| name=', c && c.name, '| subject=', c && c.subject);
    if (!c) continue;
    const out = [];
    walk(c, '', out, re);
    console.log(out.join('\n'));
    console.log('-- top keys:', Object.keys(c).join(','));
  }
  console.log('===== name existence =====');
  for (const kw of ['溶液', '摩尔体积', '受迫振动', '平衡力', '惯性参考系', '惯性系', '合力', '共点力']) {
    const hits = lib.knowledgeCards.filter((c) => (c.name || '').includes(kw)).map((c) => c.id + '《' + c.name + '》');
    console.log(kw, '=>', hits.join(' ; ') || 'NONE');
  }
}
if (mode === 'merge') {
  for (const id of ['P206-EXAM-0276', 'P206-EXAM-0286', 'P206-EXAM-0307']) {
    const c = lib.knowledgeCards.find((x) => x.id === id);
    console.log('========', id, '| name=', c.name, '| subject=', c.subject);
    console.log(JSON.stringify(c, null, 1));
  }
}
if (mode === 'sw09') {
  const c = lib.compositeCards.find((x) => x.id === 'CP-SW-09');
  console.log(JSON.stringify(c, null, 1));
}
if (mode === 'fields') {
  // 知识卡顶层 schema 样例（0286）
  const c = lib.knowledgeCards.find((x) => x.id === 'P206-EXAM-0286');
  console.log('knowledge keys:', Object.keys(c).join(','));
  console.log('basisParts keys:', Object.keys(c.basisParts || {}).join(','));
  console.log('logic keys:', Object.keys(c.logic || {}).join(','));
  console.log('sentenceParts keys:', Object.keys(c.sentenceParts || {}).join(','));
  console.log('board-ish:', JSON.stringify({ boardId: c.boardId, board: c.board, sectionId: c.sectionId, sourceRef: c.sourceRef, refs: c.refs, relatedIds: c.relatedIds, aliases: c.aliases, synonyms: c.synonyms }));
}
