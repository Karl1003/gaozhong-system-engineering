import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import vm from 'node:vm';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const app = path.join(here, '..');
const product = path.join(app, '..');
const src = path.join(product, '子台数据');
const out = path.join(app, 'data', 'subview');

const read = (name) => JSON.parse(fs.readFileSync(path.join(src, name), 'utf8'));

const trim = (v) => (v == null ? '' : String(v).trim());
const uniq = (arr) => [...new Set(arr.filter(Boolean))];

function writeMod(id, payload) {
  const body = `window.__DATA_META__ = window.__DATA_META__ || {};\nwindow.__DATA_META__["subview/${id}"] = {"schema":"workbench/subview/v1","version":"1.0.0"};\nwindow.__SUBVIEW__ = window.__SUBVIEW__ || {};\nwindow.__SUBVIEW__[${JSON.stringify(id)}] = ${JSON.stringify(payload)};\n`;
  fs.writeFileSync(path.join(out, `${id}.js`), body, 'utf8');
  return body.length;
}

function colsOf(obj, fallback) {
  return Array.isArray(obj && obj.cols) && obj.cols.length ? obj.cols : fallback;
}

function rowsOf(obj) {
  return Array.isArray(obj && obj.rows) ? obj.rows : [];
}

function vocabView() {
  const d = read('vocab.json').data || {};
  const high = d['TB-英053'] || {};
  const all = d['L0'] || {};
  const groups = [];
  groups.push({
    id: 'high',
    title: '高频词义项（' + rowsOf(high).length + ' 条）',
    note: '按高考频次排义项优先级；含必背、必懂、易扣分与失效边界。',
    cols: colsOf(high, ['序号', '词条', '音标', '释义', '义项优先级', '必背', '必懂', '易扣分', '常见搭配', '失效边界', '册别']),
    rows: rowsOf(high),
  });
  groups.push({
    id: 'all',
    title: '3500 词表（' + rowsOf(all).length + ' 条）',
    note: 'L0 底表逐条，含词形、音标、释义、词条类型与命中词根族。',
    cols: colsOf(all, ['词条', '规范化词形', '音标', '释义', '词条类型', '命中词根', '命中册名', '所属词根族']),
    rows: rowsOf(all),
  });
  const cover = d['TB-英052'];
  return {
    id: 'vocab',
    title: '词汇',
    subject: ['YY'],
    note: '英语词汇视图：高频词义项优先，底表全量可查；数据源为词汇台底表，已核 9 键行数。',
    stats: [['高频词义项', rowsOf(high).length], ['底表词条', rowsOf(all).length], ['词根族表', rowsOf(cover).length]],
    groups,
  };
}

function grammarView() {
  const d = read('grammar.json').data || {};
  const groups = [];
  const push = (id, title, note, obj, fallbackCols) => {
    const items = Array.isArray(obj && obj.items) ? obj.items : [];
    if (!items.length) return;
    const cols = colsOf(obj, fallbackCols);
    const rows = items.map((it) => cols.map((c) => trim(it[c])));
    groups.push({ id, title: title + '（' + items.length + ' 条）', note, cols, rows });
  };
  push('blanks', '高考语法填空逐空', '2021–2026 六套卷逐空回填；答案与考点均带出处与可信度。', d.gaokaoFillBlanks, ['no', 'year', 'paper', 'q', 'answer', 'point', 'answerSrc', 'pointSrc']);
  push('recur', '高考考点复现', '按考点聚类的高考复现线索，附来源与完整度。', d.examRecurrence, ['id', 'point', 'exams', 'frequency', 'cred', 'takeaway']);
  push('recur94', '考点复现补充表', 'TB94 批次逐条线索。', d.examRecurrence94, ['id', 'cat', 'point', 'exams', 'cred', 'takeaway']);
  push('recur97', '考点复现第三批', 'TB97 批次逐条线索。', d.examRecurrence97, ['id', 'cat', 'point', 'exams', 'cred', 'takeaway']);
  push('anchors', 'G5 结构锚点', '只作题量结构校验，不含维度主张。', d.g5Anchors, ['anchorId', 'range', 'chapter', 'nature', 'quote', 'verdict']);
  push('samples', '学术写作样例', '名词化与书面语样例，仅登记不入壳。', d.academicWritingSamples, ['no', 'point', 'category', 'example', 'genre', 'cre', 'status']);
  push('corpus', '语料特征', '六卷合计语料池计量，含名词化与关系词密度。', d.corpusFeatures, ['序号', '语料池', '来源件', '英文词数', '有效句数(>=8词)', '平均句长(>=8词)', '名词化/千词', '关系词/千词']);
  const dim = d.dimensionArea || {};
  if (Array.isArray(dim.candidates) && dim.candidates.length) {
    groups.push({
      id: 'dim',
      title: '语法维度候选（' + dim.candidates.length + ' 条）',
      note: trim(dim.definition) || '维度区候选，待用户裁定后才升底表。',
      cols: ['id', 'name', 'source', 'note'],
      rows: dim.candidates.map((x) => [trim(x.id), trim(x.name), trim(x.source), trim(x.note)]),
    });
  }
  const g1 = Array.isArray(d.g1Candidates) ? d.g1Candidates : [];
  if (g1.length) {
    groups.push({
      id: 'g1',
      title: '三维语法候选（' + g1.length + ' 条）',
      note: '只登记不采用，待用户裁定。',
      cols: ['name', 'source', 'note'],
      rows: g1.map((x) => [trim(x.name), trim(x.source), trim(x.note)]),
    });
  }
  const g2 = Array.isArray(d.g2Evidence) ? d.g2Evidence : [];
  if (g2.length) {
    groups.push({
      id: 'g2',
      title: '语料证据（' + g2.length + ' 条）',
      note: 'L2 学术语料证据，不可外推高考。',
      cols: ['dim', 'source', 'note'],
      rows: g2.map((x) => [trim(x.dim), trim(x.source), trim(x.note)]),
    });
  }
  const conflicts = Array.isArray(d.conflicts) ? d.conflicts : [];
  if (conflicts.length) {
    groups.push({
      id: 'conflicts',
      title: '冲突登记（' + conflicts.length + ' 条）',
      note: '两表不一致处逐条登记，不覆盖、不裁决。',
      cols: ['year', 'q', '核验表答案', '补充表答案', '核验表考点', '补充表考点', '处理'],
      rows: conflicts.map((x) => [trim(x.year), trim(x.q), trim(x['核验表答案']), trim(x['补充表答案']), trim(x['核验表考点']), trim(x['补充表考点']), trim(x['处理'])]),
    });
  }
  const mounts = Array.isArray(d.knowledgeTableMounts && d.knowledgeTableMounts.items) ? d.knowledgeTableMounts.items : [];
  if (mounts.length) {
    groups.push({
      id: 'mounts',
      title: '知识表挂接（' + mounts.length + ' 张）',
      note: '已挂到本视图的知识表，行数与可信度随表登记。',
      cols: ['tableId', 'name', 'mountZone', 'topic', 'rowCount', 'srcCredibility'],
      rows: mounts.map((x) => [trim(x.tableId), trim(x.name), trim(x.mountZone), trim(x.topic), trim(x.rowCount), trim(x.srcCredibility)]),
    });
  }
  const stats = d.stats || {};
  return {
    id: 'grammar',
    title: '语法',
    subject: ['YY'],
    note: '英语语法视图：高考填空逐空、考点复现、结构锚点、语料计量与冲突登记同页可查。',
    stats: [['语法填空', stats.gaokaoBlanks || 0], ['结构锚点', stats.g5Anchors || 0], ['写作样例', stats.academicWritingSamples || 0], ['冲突', stats.conflicts || 0]],
    groups,
  };
}

function listView(id, file, title, subject, note, spec) {
  const d = read(file).data || {};
  const groups = [];
  for (const g of spec) {
    const items = Array.isArray(d[g.key]) ? d[g.key] : [];
    if (!items.length) continue;
    groups.push({
      id: g.key,
      title: g.title + '（' + items.length + ' 条）',
      note: g.note || '',
      items: items.map((x) => ({
        title: trim(x.title || x.name || x.point || x.no || ''),
        text: trim(x.text || x.quote || x.conclusion || x.example || x.do || ''),
        ans: trim(x.ans || x.answer || ''),
        meta: uniq([trim(x.note), trim(x.src || x.source || ''), trim(x.cred || x.grade || '')]).join(' · '),
      })),
    });
  }
  return {
    id,
    title,
    subject,
    note,
    stats: groups.map((g) => [g.title.replace(/（.*$/, ''), g.items.length]),
    groups,
  };
}

function experimentView() {
  const d = read('experiment.json').data || {};
  const groups = [];
  const terms = Array.isArray(d.terms) ? d.terms : [];
  if (terms.length) {
    groups.push({
      id: 'terms',
      title: '标准用语（' + terms.length + ' 条）',
      note: '仪器名、操作名、现象名与标准表述；反向记录常见错答。',
      items: terms.map((x) => ({ title: trim(x.text), text: trim(x.counter) ? '错答：' + trim(x.counter) : '', ans: '', meta: uniq([trim(x.cat), trim(x.subject), trim(x.grade), trim(x.status)]).join(' · ') })),
    });
  }
  const errors = Array.isArray(d.errors) ? d.errors : [];
  if (errors.length) {
    groups.push({
      id: 'errors',
      title: '误差规则（' + errors.length + ' 条）',
      note: '误差与有效数字的规范表述。',
      items: errors.map((x) => ({ title: trim(x.text), text: trim(x.counter) ? '错答：' + trim(x.counter) : '', ans: '', meta: uniq([trim(x.subject), trim(x.grade), trim(x.status)]).join(' · ') })),
    });
  }
  const chem = Array.isArray(d.chemExperiments) ? d.chemExperiments : [];
  if (chem.length) {
    groups.push({
      id: 'chem',
      title: '化学必做实验（' + chem.length + ' 个）',
      note: '按教材册次与页码定位，含关键变量与考法。',
      items: chem.map((x) => ({ title: trim(x.name), text: uniq([trim(x.book), trim(x.cat), trim(x.keyVar)]).join(' · '), ans: '', meta: uniq([trim(x.page) ? 'p.' + trim(x.page) : '', trim(x.grade), trim(x.status)]).join(' · ') })),
    });
  }
  const bio = Array.isArray(d.bioExperiments) ? d.bioExperiments : [];
  if (bio.length) {
    groups.push({
      id: 'bio',
      title: '生物必做实验（' + bio.length + ' 个）',
      note: '按教材册次与页码定位，含目的与考法。',
      items: bio.map((x) => ({ title: trim(x.name), text: uniq([trim(x.book), trim(x.cat), trim(x.purpose)]).join(' · '), ans: '', meta: uniq([trim(x.page) ? 'p.' + trim(x.page) : '', trim(x.grade), trim(x.status)]).join(' · ') })),
    });
  }
  const safety = Array.isArray(d.safety) ? d.safety : [];
  if (safety.length) {
    groups.push({
      id: 'safety',
      title: '实验安全（' + safety.length + ' 条）',
      note: '事故处置与急救口径，按试卷作答标准写。',
      items: safety.map((x) => ({ title: trim(x.text), text: trim(x.counter) ? '错答：' + trim(x.counter) : '', ans: '', meta: uniq([trim(x.sub), trim(x.subject), trim(x.grade), trim(x.status)]).join(' · ') })),
    });
  }
  const stats = d.stats || {};
  return {
    id: 'experiment',
    title: '实验',
    subject: ['WL', 'HX', 'SW'],
    note: '理化生实验视图：标准用语、误差规则、必做实验目录与安全口径同页可查。',
    stats: [['标准用语', stats.terms || terms.length], ['误差规则', stats.errors || errors.length], ['化学实验', stats.chemExperiments || chem.length], ['生物实验', stats.bioExperiments || bio.length], ['安全', stats.safety || safety.length]],
    groups,
  };
}

function readModelData() {
  const html = fs.readFileSync(path.join(product, '子台', '实验模型台-v1.0.html'), 'utf8');
  const head = 'const DATA = ';
  const start = html.indexOf(head) + head.length;
  let depth = 0, inStr = false, esc = false, end = -1;
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
  }
  return JSON.parse(html.slice(start, end));
}

function modelView() {
  const data = readModelData();
  const lines = [
    { id: 'a', title: 'A 线 · 自建矢量（离线可用）', note: '参数化程序自绘 SVG，离线可看。' },
    { id: 'b', title: 'B 线 · GeoGebra 官方嵌入', note: '外部交互，联网可用；许可已核。' },
    { id: 'c', title: 'C 线 · 外部交互页', note: '外部页面，联网可用；许可逐条待核。' },
  ];
  const groups = lines.map((ln) => {
    const items = (data[ln.id] || []).map((x) => ({
      title: trim(x.name),
      text: trim(x.desc),
      inter: trim(x.inter),
      subject: trim(x.subject),
      kind: trim(x.kind),
      svg: trim(x.svg),
      url: trim(x.url || x.page || ''),
      cred: trim(x.cred),
      concepts: Array.isArray(x.concepts) ? x.concepts : [],
    }));
    return { id: ln.id, title: ln.title + '（' + items.length + ' 个）', note: ln.note, items };
  });
  return {
    id: 'model',
    title: '模型',
    subject: ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'],
    note: ((data.a || []).length + (data.b || []).length + (data.c || []).length) + ' 个可视化模型按 A/B/C 三线归档：A 线自建 SVG 离线可用，B/C 线为外部交互页。',
    stats: [['A 线', (data.a || []).length], ['B 线', (data.b || []).length], ['C 线', (data.c || []).length]],
    groups,
  };
}

function methodView() {
  const d = read('method.json').data || {};
  const items = (Array.isArray(d.methods) ? d.methods : []).map((x) => ({
    title: trim(x.name),
    text: trim(x.when),
    ans: trim(x.fail),
    meta: uniq([trim(x.id), trim(x.s), trim(x.grade)]).join(' · '),
  }));
  const bySubject = new Map();
  (Array.isArray(d.methods) ? d.methods : []).forEach((x) => {
    const k = trim(x.s) || '通用';
    bySubject.set(k, (bySubject.get(k) || 0) + 1);
  });
  return {
    id: 'method',
    title: '方法',
    subject: ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'],
    note: '方法卡按学科归口：什么时候用、失效条件、出处逐条保留；不再单设方法台。',
    stats: [...bySubject.entries()].map(([k, n]) => [k, n]),
    groups: [{ id: 'methods', title: '方法卡（' + items.length + ' 张）', note: '每条给适用场景与失效条件；说不出什么时候不能用，就还不是方法。', items }],
  };
}

function mapView(code) {
  const d = read('curriculum-map.v1.json');
  const book = (d.books || []).find((b) => b.code === code);
  if (!book) return null;
  const groups = (book.chapters || []).map((ch, i) => ({
    id: 'map-' + code + '-' + (i + 1),
    title: ch.title,
    note: (ch.sections || []).length + ' 节',
    items: (ch.sections || []).map((sec) => ({
      title: sec.title,
      text: (sec.outline || []).map((g) => g.nodes.join(' / ')).join('　→　'),
      ans: (sec.pit || []).map((p, n) => (n + 1) + '. ' + p).join(' '),
      meta: uniq([
        (sec.up || []).length ? '上游：' + (sec.up || []).join('；') : '',
        (sec.down || []).length ? '下游：' + (sec.down || []).join('；') : '',
        (sec.path || []).slice(1).join(' / '),
      ]).join(' ｜ '),
    })),
  }));
  return {
    id: 'map-' + code,
    title: '导图',
    subject: [code],
    note: (book.book || '必修一') + '：' + book.sections + ' 节逐节导图，每节给要点链、上游、下游与易错点；节数与人教版目录对齐，未标页码。',
    stats: [['节', book.sections], ['章', (book.chapters || []).length]],
    groups,
  };
}

function deepenView(code) {
  const d = read('deepen-' + code + '.v1.json');
  const items = (d.items || []).map((x) => ({
    title: trim(x.title),
    text: trim(x.text),
    ans: trim(x.ans),
    meta: trim(x.meta),
    figure: Array.isArray(x.figure) ? x.figure.map(trim).filter(Boolean) : trim(x.figure),
  }));
  const cn = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物' }[code] || '';
  const groups = [{ id: 'deepen-' + code, title: (d.subject || '') + '深化条目（' + items.length + ' 条）', note: '按目录顺序；未核页码的条目在出处里带「待核」。板块题组已整体隔离，不在深化视图展示。', items }];
  return {
    id: 'deepen-' + code,
    title: '深化',
    subject: [code],
    note: (d.subject || '') + ' 必修一深化：' + (d.dimension || '') + '；' + items.length + ' 条，逐条给要点、答案或易错与出处。',
    stats: [['条', items.length]],
    groups,
  };
}

function teachView(code) {
  const d = read('teach-' + code + '.v1.json');
  const units = d.units || [];
  if (!units.length) return null;
  const items = units.map((u) => ({
    title: (u.section || '') + '　' + (u.title || ''),
    lesson: {
      why: u.why || '',
      judge: u.judge || '',
      steps: u.steps || [],
      demo: u.demo || null,
      pit: u.pit || [],
    },
    meta: u.src || '',
  }));
  const byCh = new Map();
  for (const u of units) {
    const k = u.chapter || '未分章';
    if (!byCh.has(k)) byCh.set(k, []);
    byCh.get(k).push(u);
  }
  const groups = [...byCh.entries()].map(([ch, us], i) => ({
    id: 'teach-' + code + '-' + (i + 1),
    title: ch,
    note: us.length + ' 节讲义',
    items: us.map((u) => ({
      title: (u.section || '') + '　' + (u.title || ''),
      lesson: { why: u.why || '', judge: u.judge || '', steps: u.steps || [], demo: u.demo || null, pit: u.pit || [] },
      meta: u.src || '',
    })),
  }));
  const nDemo = units.filter((u) => u.demo && u.demo.q).length;
  return {
    id: 'teach-' + code,
    title: '目的',
    subject: [code],
    note: (d.subject || '') + '必修一：' + units.length + ' 节，每节只给一句目的句（这一节为什么要学）。讲义形态已撤除，讲解与例题交给外部名师微课。',
    stats: [['节', units.length], ['目的句', units.filter((u) => u.why).length]],
    groups,
  };
}

function normTitle(s) {
  return trim(s).replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, '');
}

function reciteTemplateTitles() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(app, 'data', 'templates.js'), 'utf8'), ctx);
  let extra = {};
  try { const ectx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(app, 'data', 'recite-extra.js'), 'utf8'), ectx); extra = ectx.window.WB_RECITE_EXTRA || {}; } catch (e) {}
  const list = ((ctx.window.WB_TEMPLATES || {}).list || []).filter((x) => x.s === 'YW' && x.kind === '背诵');
  return list.map((x) => {
    const t = trim(x.title);
    const ex = extra[t];
    const hasText = (Array.isArray(x.text) && x.text.length > 0) || !!(ex && Array.isArray(ex.text) && ex.text.length > 0);
    return { title: t, hasText };
  });
}

function examView(code) {
  const CN = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物' };
  const cn = CN[code];
  if (!cn) return null;
  const groups = [];
  let ywGroup = null;
  const ywExtraGroups = [];
  const policy = JSON.parse(fs.readFileSync(path.join(app, 'contracts', 'curriculum-policy.json'), 'utf8').replace(/^\uFEFF/, ''));
  const recite = policy.chineseRecitation || {};
  const required = Array.isArray(recite.required) ? recite.required : [];
  const recitation = new Set(recite.recitationSection || []);
  const partialSet = new Set((recite.partialTitles || []).map(normTitle));
  const templates = reciteTemplateTitles();
  const normTpl = templates.map((x) => normTitle(x.title));
  const findTemplate = (title) => {
    const n = normTitle(title);
    const idx = normTpl.findIndex((t) => t === n || t.startsWith(n) || n.startsWith(t));
    return idx < 0 ? null : templates[idx];
  };
  const statusOf = (title) => {
    const hit = findTemplate(title);
    if (!hit) return '待补全';
    const h = normTitle(hit.title);
    if (partialSet.has(h) || [...partialSet].some((p) => h.startsWith(p))) return '节选·待补全';
    return hit.hasText ? '已收录' : '原文待补';
  };
  if (code === 'YW') {
    const volumeOrder = Array.isArray(recite.volumeOrder) ? recite.volumeOrder : [];
    const volumeRank = (v) => {
      const i = volumeOrder.indexOf(v);
      return i < 0 ? volumeOrder.length : i;
    };
    const ordered = required.slice().sort((a, b) => volumeRank(a.volume) - volumeRank(b.volume));
    const rows = ordered.map((x) => [x.title, x.kind || '', x.volume || '待核', recitation.has(x.title) ? '古诗词诵读' : '', statusOf(x.title)]);
    const known = rows.filter((r) => r[4] === '已收录').length;
    const partialNames = rows.filter((r) => r[4] === '节选·待补全').map((r) => '《' + r[0] + '》').join('');
    const pendingNames = rows.filter((r) => r[4] === '原文待补').map((r) => '《' + r[0] + '》').join('');
    const wenCount = required.filter((x) => x.kind === '文言文').length;
    const shiCount = required.filter((x) => x.kind === '诗词曲').length;
    const byVolume = volumeOrder.map((v) => v + ' ' + required.filter((x) => x.volume === v).length + ' 篇').join('、');
    ywGroup = {
      id: 'yw-required',
      title: '高考必背考查篇目清单（' + required.length + ' 篇）',
      note: '湖北新高考口径：以课标推荐背诵篇目中的 60 篇必背考查清单为准（覆盖必修上/下、选必上/中/下及课标补充），不以教材是否标注「背诵」为界；教材未标「背诵」但列入本清单的古诗词诵读、课标补充篇目同样按必背对待。文言文 ' + wenCount + ' 篇 + 诗词曲 ' + shiCount + ' 首；古诗词诵读中属于本清单的 ' + recitation.size + ' 首仍属必背（2025 全国一卷已考《鹊桥仙》）；课内拓展《沁园春·长沙》不计入。册次分布：' + byVolume + '。工作台已收全文 ' + known + ' / ' + required.length + ' 篇' + (partialNames ? '，' + partialNames + '为节选待补全' : '') + (pendingNames ? '，' + pendingNames + '原文待补（课标补充，现行教材未收）' : '') + '。',
      cols: ['篇目', '类别', '册次', '诵读栏目', '工作台'],
      rows,
    };
    const sync = Array.isArray(recite.textbookSync) ? recite.textbookSync : [];
    if (sync.length) {
      ywExtraGroups.push({
        id: 'yw-textbook-sync',
        title: '教材同步 / 课标选修篇目（' + sync.length + ' 篇）',
        note: (recite.textbookNote || '') + ' 这些篇目单列作教材同步与选背，不混入必背考查清单，也不按默写进度计数。',
        cols: ['篇目', '类别', '归属', '使用口径'],
        rows: sync.map((x) => [x.title, x.kind || '', x.volume || '', '教材同步 / 选背，不列入必背考查']),
        collapsed: true,
      });
    }
    const otherTextbook = Array.isArray(recite.textbookOther) ? recite.textbookOther : [];
    if (otherTextbook.length) {
      ywExtraGroups.push({
        id: 'yw-textbook-other',
        title: '教材必修其他篇目（' + otherTextbook.length + ' 篇）',
        note: '用户口述必修下册清单中出现、但不在必背考查汇编内的教材篇目；只作教材阅读与同步，不混入默写清单一并计数。其中《谏逐客书》同时属于课标选修篇目。',
        cols: ['篇目', '类别', '册次', '使用口径'],
        rows: otherTextbook.map((x) => [x.title, x.kind || '', x.volume || '', '教材课文，不列入必背考查']),
        collapsed: true,
      });
    }
    const framework = recite.bookFramework || {};
    const frameworkSections = Array.isArray(framework.sections) ? framework.sections : [];
    if (frameworkSections.length) {
      ywExtraGroups.push({
        id: 'yw-book-framework',
        title: (framework.title || '高中必背古诗文') + ' · 目录框架',
        note: (framework.publisher ? framework.publisher + '；' : '') + (framework.status || '') + ' 工作台当前：必背考查全文 ' + known + ' / ' + required.length + ' 篇，教材同步/选修 ' + sync.length + ' 篇已单列；古文视图与深化视图已有虚词、实词、默写自查条目，逐项以实际条目数展示，不在代码里写死数量。',
        items: frameworkSections.map((s) => ({
          title: s.name,
          meta: s.state,
          text: s.note || '',
        })),
        collapsed: true,
      });
    }
  }

  const examDir = path.join(product, 'content', 'exam');
  const readExam = (name) => {
    const file = path.join(examDir, name);
    if (!fs.existsSync(file)) throw new Error('缺少考试事实层 content/exam/' + name + '，先运行 node content/scripts/extract-exam.mjs');
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  };
  const scope = ((policy.examScope || {}).subjects || {})[code] || null;
  const bucket = (kind, id, row) => {
    if (!scope) return 'in';
    const b = scope[kind] || {};
    if ((b.in || []).includes(id)) return 'in';
    if ((b.boundary || []).includes(id)) return 'boundary';
    const safety = (scope.safety && scope.safety[kind]) || [];
    for (const x of safety) {
      if (typeof x === 'string') { if (x === id) return 'safety'; }
      else if (x && x.id === id && (!Array.isArray(x.objects) || (row && x.objects.includes(row.object)))) return 'safety';
    }
    return 'out';
  };
  const formatGroup = (id, title, list, note, collapsed) => ({
    id,
    title,
    note,
    items: list.map((r) => ({
      title: r.type,
      meta: r.status === '已核' ? '已核 · 可直接照此练' : '待核 · 参考模板，以老师/评分细则为准',
      blocks: [
        { tag: '卷面格式', text: r.layout || '' },
        { tag: '答题路径', text: r.path || '' },
        { tag: '逻辑要求', text: r.logic || '' },
        { tag: '评分点', text: r.points || '' },
        { tag: '常见失分', text: r.lose || '' },
        { tag: '依据来源', text: r.basis || '' },
      ].filter((b) => b.text),
    })),
    ...(collapsed ? { collapsed: true } : {}),
  });
  const formatFact = readExam('format.json');
  const formatsAll = (formatFact.items || []).filter((x) => x.code === code);
  const formats = formatsAll.filter((r) => bucket('format', r.id) === 'in');
  const formatsBoundary = formatsAll.filter((r) => bucket('format', r.id) === 'boundary');
  const formatsSafety = formatsAll.filter((r) => bucket('format', r.id) === 'safety');
  const formatsOut = formatsAll.filter((r) => bucket('format', r.id) === 'out');
  if (formats.length) {
    groups.push(formatGroup('exam-format', '答题格式与路径（' + formats.length + ' 类题型）', formats,
      '来自《答题格式与路径库 v3.0》：卷面格式、答题路径、逻辑要求、评分点、常见失分分块给出；标「待核」的只作练习参考' + (formatsOut.length ? '；另有 ' + formatsOut.length + ' 类非必修一题型已隔离另册，不进本页' : '') + '。', false));
  }
  if (formatsBoundary.length) {
    groups.push(formatGroup('exam-format-boundary', '答题格式 · 边界待核（' + formatsBoundary.length + ' 类，不计入必修一范围）', formatsBoundary,
      '来源含人教B版表述、待补必修一真题或跨册混合，按人教A版口径作待核参考，不计入必修一范围、不进入今日推进' + (formatsOut.length ? '；另有 ' + formatsOut.length + ' 类非必修一题型已隔离另册' : '') + '。', true));
  }
  if (formatsSafety.length) {
    groups.push(formatGroup('exam-safety-format', '答题格式 · 安全值（' + formatsSafety.length + ' 类，算考）', formatsSafety,
      '安全值算考（2026-12-25 用户口径「算考，安全空间」）：单列、不计入必修一核心、不参与必修一推送；按基础题型准备。', false));
  }

  const contrastFact = readExam('contrast.json');
  const contrastAll = (contrastFact.rows || []).filter((x) => x.subjectCode === code);
  const contrast = contrastAll.filter((r) => bucket('contrast', r.id, r) === 'in');
  const contrastBoundary = contrastAll.filter((r) => bucket('contrast', r.id, r) === 'boundary');
  const contrastSafety = contrastAll.filter((r) => bucket('contrast', r.id, r) === 'safety');
  const contrastOut = contrastAll.filter((r) => bucket('contrast', r.id, r) === 'out');
  const groupCount = (rows) => new Set(rows.map((r) => r.id)).size;
  const boardIndex = JSON.parse(fs.readFileSync(path.join(product, 'content', 'indexes', 'board-index.json'), 'utf8').replace(/^\uFEFF/, ''));
  const boardById = new Map((boardIndex.boards || []).map((b) => [b.id, b]));
  const contrastBoards = (((policy.examScope || {}).contrastBoards || {}).groups) || {};
  const boardLabel = (id) => {
    const b = boardById.get(id);
    return b ? b.title : '';
  };
  const boardsOf = (id) => (Array.isArray(contrastBoards[id]) ? contrastBoards[id] : []);
  const contrastCols = ['对比对象', '差异维度', '本考点表现', '对比对象表现', '怎么判', '来源', '对应板块'];
  const contrastRow = (r) => [r.object, r.dimension, r.self, r.other, r.judge, r.source, boardsOf(r.id).map(boardLabel).join(' / ') || '—'];
  const contrastScopeNote = scope
    ? '已按人教A版必修一主题闸门收口：只列必修一范围考点组，边界待核单列且不计入必修一，非必修一已隔离' + (contrastSafety.length ? '；安全值单列算考' : '') + '；'
    : '含必修一与后续册次，按来源列区分，当前进度只取必修一者；';
  if (contrast.length) {
    groups.push({
      id: 'exam-contrast',
      title: '考点辨析（' + contrast.length + ' 条）',
      note: '原始表无逐条核验列，整表按待核参考查阅，结论以教材/真题为准；' + contrastScopeNote + '本页必修一 ' + groupCount(contrast) + ' 组' + (contrastBoundary.length ? '，边界待核 ' + groupCount(contrastBoundary) + ' 组另列' : '') + (contrastOut.length ? '，非必修一 ' + groupCount(contrastOut) + ' 组已隔离' : '') + '；末列「对应板块」按考点组挂知识板块（初判，主板块在前），卡级链接后续批次；资料查阅，不进入今日推进。',
      cols: contrastCols,
      rows: contrast.map(contrastRow),
    });
  }
  if (contrastBoundary.length) {
    groups.push({
      id: 'exam-contrast-boundary',
      title: '考点辨析 · 边界待核（' + contrastBoundary.length + ' 条，不计入必修一）',
      note: 'A版必修一章节归属逐条确认前挂待核，不计入必修一范围、不参与必修一推送；资料查阅。',
      cols: contrastCols,
      rows: contrastBoundary.map(contrastRow),
      collapsed: true,
    });
  }
  if (contrastSafety.length) {
    groups.push({
      id: 'exam-safety-contrast',
      title: '考点辨析 · 安全值（' + contrastSafety.length + ' 条，算考）',
      note: '安全值算考（2026-12-25 用户口径「算考，安全空间」）：单列、不计入必修一核心、不参与必修一推送；只收与 00 §1.2 安全值对得上的考点组，按基础模型准备；资料查阅。',
      cols: contrastCols,
      rows: contrastSafety.map(contrastRow),
    });
  }

  const tablesFact = readExam('tables.json');
  const tablesAll = (tablesFact.tables || []).filter((x) => x.code === code);
  const tables = tablesAll.filter((x) => bucket('tables', x.id) === 'in');
  const tablesBoundary = tablesAll.filter((x) => bucket('tables', x.id) === 'boundary');
  const tablesSafety = tablesAll.filter((x) => bucket('tables', x.id) === 'safety');
  const tablesOut = tablesAll.filter((x) => bucket('tables', x.id) === 'out');
  const tableNotes = (policy.examScope || {}).tableNotes || {};
  tables.forEach((j, i) => {
    groups.push({
      id: 'kt-' + (i + 1),
      title: j.name + '（' + j.rows.length + ' 行）',
      note: [j.kind, scope ? '必修一' : j.grade, tableNotes[j.id] || '', j.checkFlag ? '待核 · 以教材/真题为准' : '', '知识表'].filter(Boolean).join(' · '),
      cols: j.cols.map(trim),
      rows: j.rows,
      collapsed: true,
    });
  });
  tablesBoundary.forEach((j, i) => {
    groups.push({
      id: 'kt-b' + (i + 1),
      title: j.name + '（边界待核 · ' + j.rows.length + ' 行）',
      note: [j.kind, '边界待核 · 不计入必修一范围', j.checkFlag ? '待核 · 以教材/真题为准' : '', '知识表'].filter(Boolean).join(' · '),
      cols: j.cols.map(trim),
      rows: j.rows,
      collapsed: true,
    });
  });
  tablesSafety.forEach((j, i) => {
    groups.push({
      id: 'kt-s' + (i + 1),
      title: j.name + '（安全值 · ' + j.rows.length + ' 行）',
      note: [j.kind, '安全值 · 算考（2026-12-25 用户口径）', tableNotes[j.id] || '', j.checkFlag ? '待核 · 以教材/真题为准' : '', '知识表'].filter(Boolean).join(' · '),
      cols: j.cols.map(trim),
      rows: j.rows,
      collapsed: true,
    });
  });
  if (ywGroup) groups.push(ywGroup);
  for (const g of ywExtraGroups) groups.push(g);

  const safetyTotal = formatsSafety.length + contrastSafety.length + tablesSafety.length;
  const stats = [['答题格式', formats.length], ['考点辨析', contrast.length], ['知识表', tables.length]];
  if (code === 'YW') stats.unshift(['必背篇目', required.length]);
  if (safetyTotal) stats.push(['安全值条目', safetyTotal]);
  const total = formats.length + contrast.length + tables.length + formatsBoundary.length + contrastBoundary.length + tablesBoundary.length + safetyTotal;
  if (!total && code !== 'YW') return null;
  const isolated = formatsOut.length + contrastOut.length + tablesOut.length;
  return {
    id: 'exam-' + code,
    title: '考试',
    subject: [code],
    note: cn + '考试资料' + (scope ? '（必修一范围' + (scope.safetyNote ? '＋安全值·算考' : '') + '）' : '') + '：答题格式 ' + formats.length + ' 类 · 考点辨析 ' + contrast.length + ' 条 · 知识表 ' + tables.length + ' 张' + (code === 'YW' ? ' · 高考必背篇目与教材同步清单' : '') + (scope && isolated ? '；非必修一 ' + isolated + ' 项已隔离另册，不进本页' : '') + (scope && scope.safetyNote ? '；' + scope.safetyNote : '') + '；资料查阅，不进入今日推进。',
    stats: stats.slice(0, 5),
    groups,
  };
}

fs.mkdirSync(out, { recursive: true });
const wrote = [];
wrote.push(['vocab', writeMod('vocab', vocabView())]);
wrote.push(['grammar', writeMod('grammar', grammarView())]);
wrote.push(['guwen', writeMod('guwen', listView('guwen', 'guwen.json', '古文', ['YW'], '语文古文视图：十八虚词、翻译规律、意象、词类活用与默写自查。', [
  { key: 'words', title: '虚实词与固定结构', note: '十八虚词为主，逐条给用法、例句与易混。' },
  { key: 'trans', title: '翻译规律', note: '同语历时翻译的定点识别与定点转换。' },
  { key: 'poem', title: '意象与情感', note: '常见意象的义项与典型诗句。' },
  { key: 'device', title: '词类活用与句式', note: '按判定条件识别，不按词表硬背。' },
  { key: 'quizexp', title: '自查', note: '逐条可判是/否，未过不得进入下一步。' },
  { key: 'moxie', title: '默写情境', note: '情境给上句或语义，写出指定句；含易错字与出处。' },
]))]);
wrote.push(['writing', writeMod('writing', listView('writing', 'writing.json', '写作', ['YW'], '语文写作视图：写作逻辑六工序、七方法、素材、论证骨架与自查。', [
  { key: 'logic', title: '写作逻辑', note: '选择—位体—布局—脉注—举要—验效。' },
  { key: 'skill', title: '写作方法', note: '每条方法给依据与操作。' },
  { key: 'mat', title: '素材', note: '分论点、证据、适用面与出处。' },
  { key: 'arg', title: '论证骨架', note: '四段式与六段式的选型判据。' },
  { key: 'skel', title: '整篇骨架', note: '按主题给开头、分论点与结尾。' },
  { key: 'quizexp', title: '自查', note: '逐条可判是/否。' },
]))]);
wrote.push(['experiment', writeMod('experiment', experimentView())]);
wrote.push(['model', writeMod('model', modelView())]);
wrote.push(['method', writeMod('method', methodView())]);
for (const code of ['YW', 'SX', 'YY', 'WL', 'HX', 'SW']) {
  const m = mapView(code);
  if (m) wrote.push(['map-' + code, writeMod('map-' + code, m)]);
}
for (const code of ['YW', 'SX', 'YY', 'WL', 'HX', 'SW']) {
  let t = null;
  try { t = teachView(code); } catch (e) { t = null; }
  if (t) wrote.push(['teach-' + code, writeMod('teach-' + code, t)]);
}
for (const code of ['YW', 'SX', 'YY', 'WL', 'HX', 'SW']) {
  let d = null;
  try { d = deepenView(code); } catch (e) { d = null; }
  if (d) wrote.push(['deepen-' + code, writeMod('deepen-' + code, d)]);
}
for (const code of ['YW', 'SX', 'YY', 'WL', 'HX', 'SW']) {
  let e = null;
  try { e = examView(code); } catch (err) { console.error('exam-' + code + ' 构建失败：' + err.message); e = null; }
  if (e) wrote.push(['exam-' + code, writeMod('exam-' + code, e)]);
}
console.log(wrote.map(([k, n]) => `${k}: ${(n / 1024).toFixed(0)} KB`).join(' | '));
