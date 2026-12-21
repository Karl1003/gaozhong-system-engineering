import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import vm from 'node:vm';

const app = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const product = path.join(app, '..');
const fails = [];
const norm = (s) => String(s || '').trim().replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, '');

let policy;
try {
  policy = JSON.parse(fs.readFileSync(path.join(app, 'contracts', 'curriculum-policy.json'), 'utf8').replace(/^\uFEFF/, ''));
} catch (e) {
  console.log('FAIL 教材口径文件无法读取：' + e.message);
  process.exit(1);
}

const regionText = [policy.region && policy.region.province, policy.region && policy.region.city].filter(Boolean).join('');
if (!regionText.includes('湖北')) fails.push('region.province 必须为湖北省');
if (!regionText.includes('武汉')) fails.push('region.city 必须为武汉市');
const math = policy.math || {};
if (!String(math.primary || '').includes('人教A版')) fails.push('math.primary 必须是人教A版');
if (!Array.isArray(math.supplementary) || !math.supplementary.some((x) => String(x).includes('B版'))) fails.push('math.supplementary 必须登记人教B版为方法补充＋习题来源');
if (!math.supplementary.some((x) => String(x).includes('B版') && String(x).includes('习题'))) fails.push('math.supplementary 必须写明人教B版教材习题可入题库');
const chapters = Array.isArray(math.chapters) ? math.chapters : [];
if (chapters.length < 5 || !chapters.some((x) => String(x).includes('三角函数'))) fails.push('math.chapters 缺少人教A版必修第一册核心章节');
const bPol = math.bExercisePolicy || {};
if (bPol.sourceId !== 'textbook-b' || bPol.edition !== '人教B版') fails.push('math.bExercisePolicy 必须登记人教B版习题来源 textbook-b / edition=人教B版');
let bQuizCount = 0;
const quizManifestPath = path.join(product, 'content', 'quiz', 'manifest.json');
if (!fs.existsSync(quizManifestPath)) fails.push('缺少真实题库清单 content/quiz/manifest.json');
else {
  const qm = JSON.parse(fs.readFileSync(quizManifestPath, 'utf8').replace(/^\uFEFF/, ''));
  const bSrc = (qm.sources || []).find((s) => s.id === 'textbook-b');
  if (!bSrc) fails.push('题库清单缺少人教B版教材习题来源 textbook-b');
  else {
    if (!String(bSrc.title || '').includes('人教B版')) fails.push('textbook-b 来源标题必须标注「人教B版」');
    if (bSrc.kind !== 'textbook') fails.push('textbook-b 来源 kind 应为 textbook');
    for (const f of bSrc.files || []) {
      const fp = path.join(product, 'content', 'quiz', 'banks', f.file);
      if (!fs.existsSync(fp)) { fails.push('textbook-b 分片缺失：' + f.file); continue; }
      const bank = JSON.parse(fs.readFileSync(fp, 'utf8').replace(/^\uFEFF/, ''));
      for (const it of bank.items || []) {
        if (it.edition !== '人教B版' || !String(it.sourceTitle || '').includes('人教B版') || !String(it.sourceRef || '').includes('人教B版') || !it.volume) fails.push('B版教材题未按口径标注来源：' + it.id);
        bQuizCount++;
      }
    }
    if (!bQuizCount) fails.push('textbook-b 来源没有题目');
  }
}

const rec = policy.chineseRecitation || {};
const required = Array.isArray(rec.required) ? rec.required : [];
const reqTitles = required.map((x) => String(x.title || ''));
const reqNorm = new Set(reqTitles.map(norm));
const wen = required.filter((x) => x.kind === '文言文').length;
const shi = required.filter((x) => x.kind === '诗词曲').length;
const volumeOrder = Array.isArray(rec.volumeOrder) ? rec.volumeOrder : [];
if (!volumeOrder.length) fails.push('chineseRecitation.volumeOrder 不能为空');
if (!required.length) fails.push('chineseRecitation.required 不能为空');
if (reqNorm.size !== required.length) fails.push(`required 去重后 ${reqNorm.size} 篇，共 ${required.length} 条（存在重名或空名）`);
for (const x of required) {
  if (!x.title) fails.push('required 存在空篇名');
  if (!['文言文', '诗词曲'].includes(x.kind)) fails.push('required 类别非法：' + (x.title || '（空）'));
  if (!volumeOrder.includes(x.volume)) fails.push('required 册次非法：' + (x.title || '（空）') + ' → ' + (x.volume || '（空）'));
}
const usedVolumes = new Set(required.map((x) => x.volume));
for (const v of volumeOrder) if (!usedVolumes.has(v)) fails.push('volumeOrder 声明了无篇目的册次：' + v);
if (!wen) fails.push('required 缺少文言文篇目');
if (!shi) fails.push('required 缺少诗词曲篇目');
for (const needle of ['静女', '鹊桥仙', '赤壁赋', '劝学', '师说', '沁园春']) {
  const hit = [...reqNorm].some((x) => x.includes(needle));
  if (needle === '沁园春') { if (hit) fails.push('《沁园春·长沙》不应在必背考查篇目内'); }
  else if (!hit) fails.push('必背考查篇目缺少关键篇目：' + needle);
}
const reciteSection = Array.isArray(rec.recitationSection) ? rec.recitationSection : [];
if (!reciteSection.length) fails.push('古诗词诵读在列篇目不能为空');
for (const t of reciteSection) {
  if (!reqNorm.has(norm(t))) fails.push('古诗词诵读篇目不在必背考查篇目内：' + t);
}
const extra = Array.isArray(rec.schoolExtra) ? rec.schoolExtra : [];
if (!extra.some((x) => norm(x) === norm('沁园春·长沙'))) fails.push('schoolExtra 必须记《沁园春·长沙》为课内拓展');
const sync = Array.isArray(rec.textbookSync) ? rec.textbookSync : [];
const syncNorm = new Set(sync.map((x) => norm(x.title)));
if (!sync.length) fails.push('textbookSync 不能为空');
if (syncNorm.size !== sync.length) fails.push('textbookSync 存在重名或空名');
for (const x of sync) {
  if (!x.title || !x.kind || !x.volume) fails.push('textbookSync 条目字段不全');
  if (reqNorm.has(norm(x.title))) fails.push('textbookSync 与必背考查篇目重叠：' + (x.title || '（空）'));
}
const otherTextbook = Array.isArray(rec.textbookOther) ? rec.textbookOther : [];
const otherTextbookNorm = new Set(otherTextbook.map((x) => norm(x.title)));
if (otherTextbookNorm.size !== otherTextbook.length) fails.push('textbookOther 存在重名或空名');
for (const x of otherTextbook) {
  if (!x.title || !x.kind || !x.volume) fails.push('textbookOther 条目字段不全');
  if (reqNorm.has(norm(x.title))) fails.push('textbookOther 与必背考查篇目重叠：' + (x.title || '（空）'));
}
const bookFramework = rec.bookFramework || {};
if (!bookFramework.title || !Array.isArray(bookFramework.sections) || !bookFramework.sections.length) fails.push('bookFramework 缺少书名或分栏清单');
else for (const s of bookFramework.sections) if (!s.key || !s.name || !s.state) fails.push('bookFramework 分栏字段不全：' + (s.key || '（空）'));

let tplTitles = [];
try {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(app, 'data', 'templates.js'), 'utf8'), ctx);
  tplTitles = ((ctx.window.WB_TEMPLATES || {}).list || []).filter((x) => x.s === 'YW' && x.kind === '背诵').map((x) => String(x.title || ''));
} catch (e) {
  fails.push('无法读取 data/templates.js：' + e.message);
}
const extraNorm = new Set(extra.map(norm));
const partialNorm = new Set((Array.isArray(rec.partialTitles) ? rec.partialTitles : []).map(norm));
const badTpl = [];
let covered = 0;
for (const t of tplTitles) {
  const n = norm(t);
  const hit = [...reqNorm].some((x) => x === n || x.startsWith(n) || n.startsWith(x));
  if (hit) { if (![...partialNorm].some((p) => n === p || n.startsWith(p))) covered++; }
  else if (!extraNorm.has(n) && ![...extraNorm].some((x) => x === n || x.startsWith(n) || n.startsWith(x))) badTpl.push(t);
}
if (partialNorm.size) {
  const seen = new Set(tplTitles.map(norm));
  for (const p of partialNorm) if (![...seen].some((x) => x === p || x.startsWith(p))) fails.push('partialTitles 无对应模板：' + p);
}
if (badTpl.length) fails.push('背诵模板不在必背考查篇目或 schoolExtra 内：' + badTpl.join('、'));

let extraTpl = [];
try {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(app, 'data', 'recite-extra.js'), 'utf8'), ctx);
  extraTpl = Object.keys(ctx.window.WB_RECITE_EXTRA || {});
  for (const t of extraTpl) {
    const n = norm(t);
    const hit = [...reqNorm].some((x) => x === n || x.startsWith(n) || n.startsWith(x)) || [...extraNorm].some((x) => x === n || x.startsWith(n) || n.startsWith(x));
    if (!hit) fails.push('recite-extra 篇目不在口径内：' + t);
  }
} catch (e) {
  fails.push('无法读取 data/recite-extra.js：' + e.message);
}

let bRefs = 0;
let formatCount = 0, contrastCount = 0, tableCount = 0, subjectTables = 0;
let scopeSummary = '';
try {
  const examDir = path.join(product, 'content', 'exam');
  const format = JSON.parse(fs.readFileSync(path.join(examDir, 'format.json'), 'utf8').replace(/^\uFEFF/, ''));
  const contrast = JSON.parse(fs.readFileSync(path.join(examDir, 'contrast.json'), 'utf8').replace(/^\uFEFF/, ''));
  const tables = JSON.parse(fs.readFileSync(path.join(examDir, 'tables.json'), 'utf8').replace(/^\uFEFF/, ''));
  formatCount = (format.items || []).length;
  contrastCount = (contrast.rows || []).length;
  tableCount = (tables.tables || []).length;
  subjectTables = (tables.tables || []).filter((x) => x.code).length;
  bRefs = (format.items || []).filter((x) => /人教B版|B版必修/.test(x.basis || '')).length;
  if (typeof format.count === 'number' && format.count !== formatCount) fails.push('format.json count 与 items 长度不一致：' + format.count + '/' + formatCount);
  if (typeof contrast.count === 'number' && contrast.count !== contrastCount) fails.push('contrast.json count 与 rows 长度不一致：' + contrast.count + '/' + contrastCount);
  if (typeof tables.count === 'number' && tables.count !== tableCount) fails.push('tables.json count 与 tables 长度不一致：' + tables.count + '/' + tableCount);
  if (typeof tables.subjectTables === 'number' && tables.subjectTables !== subjectTables) fails.push('tables.json subjectTables 与学科表数不一致：' + tables.subjectTables + '/' + subjectTables);
  if (typeof tables.crossTables === 'number' && typeof tables.count === 'number' && tables.crossTables !== tables.count - subjectTables) fails.push('tables.json crossTables 与总数差不一致：' + tables.crossTables + '/' + (tables.count - subjectTables));
  if (format.sourceSha256 && !/^[0-9a-f]{64}$/.test(format.sourceSha256)) fails.push('format.json 缺少源哈希');

  const es = policy.examScope || {};
  if (!es.updated || !es.basis) fails.push('examScope 缺少 updated 或 basis');
  const subjects = es.subjects || {};
  const summary = [];
  const boardIndex = JSON.parse(fs.readFileSync(path.join(product, 'content', 'indexes', 'board-index.json'), 'utf8').replace(/^\uFEFF/, ''));
  const boardById = new Map((boardIndex.boards || []).map((b) => [b.id, b]));
  const cbm = es.contrastBoards || {};
  if (!cbm.updated || !cbm.basis || !cbm.rule) fails.push('examScope.contrastBoards 缺少 updated/basis/rule');
  const cbg = cbm.groups || {};
  const SUBJ_CN = { SX: '数学', WL: '物理', HX: '化学', SW: '生物' };
  const mappedGroups = new Set();
  const boardText = (id) => {
    const b = boardById.get(id);
    return b ? b.title : '';
  };
  for (const code of ['SX', 'WL', 'HX', 'SW']) {
    const sc = subjects[code];
    const all = {
      tables: new Set((tables.tables || []).filter((x) => x.code === code).map((x) => x.id)),
      contrast: new Set((contrast.rows || []).filter((x) => x.subjectCode === code).map((x) => x.id)),
      format: new Set((format.items || []).filter((x) => x.code === code).map((x) => x.id)),
    };
    if (!sc) { fails.push('examScope.subjects 缺少 ' + code); continue; }
    const cls = {};
    for (const kind of ['tables', 'contrast', 'format']) {
      const b = sc[kind] || {};
      const seen = new Map();
      for (const bucket of ['in', 'boundary', 'out']) {
        const arr = Array.isArray(b[bucket]) ? b[bucket] : [];
        for (const id of arr) {
          if (seen.has(id)) fails.push(`examScope ${code}.${kind} 重复归类：${id}（${seen.get(id)}/${bucket}）`);
          seen.set(id, bucket);
          if (!all[kind].has(id)) fails.push(`examScope ${code}.${kind} 含事实层不存在的编号：${id}`);
        }
      }
      for (const id of all[kind]) if (!seen.has(id)) fails.push(`examScope ${code}.${kind} 未归类：${id}`);
      cls[kind] = seen;
    }
    const inGroupIds = [...new Set((contrast.rows || []).filter((x) => x.subjectCode === code && cls.contrast.get(x.id) === 'in').map((x) => x.id))];
    const otherGroupIds = [...new Set((contrast.rows || []).filter((x) => x.subjectCode === code && cls.contrast.get(x.id) !== 'in').map((x) => x.id))];
    for (const gid of inGroupIds) {
      mappedGroups.add(gid);
      const arr = cbg[gid];
      if (!Array.isArray(arr) || !arr.length || arr.length > 2) { fails.push(`examScope.contrastBoards ${gid} 应挂 1–2 个板块`); continue; }
      if (new Set(arr).size !== arr.length) fails.push(`examScope.contrastBoards ${gid} 板块重复`);
      for (const bid of arr) {
        const b = boardById.get(bid);
        if (!b) fails.push(`examScope.contrastBoards ${gid} 板块不存在：${bid}`);
        else if (b.subject !== SUBJ_CN[code]) fails.push(`examScope.contrastBoards ${gid} 板块学科不符：${bid}/${b.subject}`);
      }
    }
    for (const gid of otherGroupIds) if (cbg[gid]) fails.push(`examScope.contrastBoards 只挂必修一，不应挂 ${gid}`);
    const file = path.join(app, 'data', 'subview', 'exam-' + code + '.js');
    let mod = null;
    try {
      const line = fs.readFileSync(file, 'utf8').split('\n').find((l) => l.startsWith('window.__SUBVIEW__["exam-' + code + '"] = '));
      if (line) mod = JSON.parse(line.replace(/^window\.__SUBVIEW__\["exam-[A-Z]+"\] = /, '').replace(/;\s*$/, ''));
    } catch (e) {
      fails.push('exam-' + code + ' 生成物不可解析：' + e.message);
    }
    if (!mod) { fails.push('exam-' + code + ' 生成物缺失或格式变化'); continue; }
    const groups = mod.groups || [];
    const byId = new Map(groups.map((g) => [g.id, g]));
    const inFmt = (format.items || []).filter((x) => x.code === code && cls.format.get(x.id) === 'in').map((x) => x.type);
    const bdFmt = (format.items || []).filter((x) => x.code === code && cls.format.get(x.id) === 'boundary').map((x) => x.type);
    const outFmt = (format.items || []).filter((x) => x.code === code && cls.format.get(x.id) === 'out').map((x) => x.type);
    const modFmt = ((byId.get('exam-format') || {}).items || []).map((x) => x.title);
    const modBdFmt = ((byId.get('exam-format-boundary') || {}).items || []).map((x) => x.title);
    if (JSON.stringify(modFmt) !== JSON.stringify(inFmt)) fails.push(`exam-${code} 答题格式主组与 in 分类不一致：${modFmt.length}/${inFmt.length}`);
    if (JSON.stringify(modBdFmt) !== JSON.stringify(bdFmt)) fails.push(`exam-${code} 答题格式边界组与 boundary 分类不一致：${modBdFmt.length}/${bdFmt.length}`);
    for (const t of outFmt) if (modFmt.includes(t) || modBdFmt.includes(t)) fails.push(`exam-${code} 越界答题格式漏进分栏：${t}`);
    const inCon = (contrast.rows || []).filter((x) => x.subjectCode === code && cls.contrast.get(x.id) === 'in');
    const bdCon = (contrast.rows || []).filter((x) => x.subjectCode === code && cls.contrast.get(x.id) === 'boundary');
    const modCon = ((byId.get('exam-contrast') || {}).rows || []).length;
    const modBdCon = ((byId.get('exam-contrast-boundary') || {}).rows || []).length;
    if (modCon !== inCon.length) fails.push(`exam-${code} 考点辨析主组条数不一致：${modCon}/${inCon.length}`);
    if (modBdCon !== bdCon.length) fails.push(`exam-${code} 考点辨析边界组条数不一致：${modBdCon}/${bdCon.length}`);
    const conGroup = byId.get('exam-contrast') || {};
    const conCols = conGroup.cols || [];
    if (inCon.length) {
      if (conCols[conCols.length - 1] !== '对应板块') fails.push(`exam-${code} 考点辨析主组缺「对应板块」列`);
      const conRows = conGroup.rows || [];
      for (let i = 0; i < inCon.length; i++) {
        const r = conRows[i] || [];
        const exp = (cbg[inCon[i].id] || []).map(boardText).join(' / ') || '—';
        if (r.length !== conCols.length) fails.push(`exam-${code} 考点辨析第 ${i + 1} 行列数与表头不一致：${r.length}/${conCols.length}`);
        if (r[r.length - 1] !== exp) fails.push(`exam-${code} 考点辨析第 ${i + 1} 行对应板块不一致：${r[r.length - 1] || '空'}/${exp}`);
      }
    }
    if (bdCon.length) {
      const bdGroup = byId.get('exam-contrast-boundary') || {};
      const bdCols = bdGroup.cols || [];
      if (bdCols[bdCols.length - 1] !== '对应板块') fails.push(`exam-${code} 考点辨析边界组缺「对应板块」列`);
      for (const r of (bdGroup.rows || [])) {
        if (r.length !== bdCols.length) fails.push(`exam-${code} 考点辨析边界组列数与表头不一致：${r.length}/${bdCols.length}`);
        if (r[r.length - 1] !== '—') fails.push(`exam-${code} 考点辨析边界组不应挂板块`);
      }
    }
    const inTab = (tables.tables || []).filter((x) => x.code === code && cls.tables.get(x.id) === 'in');
    const bdTab = (tables.tables || []).filter((x) => x.code === code && cls.tables.get(x.id) === 'boundary');
    const outTab = (tables.tables || []).filter((x) => x.code === code && cls.tables.get(x.id) === 'out');
    const ktTitles = groups.filter((g) => String(g.id).startsWith('kt-')).map((g) => g.title);
    for (const t of inTab) if (!ktTitles.some((s) => s.startsWith(t.name + '（'))) fails.push(`exam-${code} 缺必修一知识表：${t.name}`);
    for (const t of bdTab) if (!ktTitles.includes(t.name + '（边界待核 · ' + t.rows.length + ' 行）')) fails.push(`exam-${code} 缺边界待核知识表：${t.name}`);
    for (const t of outTab) if (ktTitles.some((s) => s.startsWith(t.name + '（'))) fails.push(`exam-${code} 越界知识表漏进分栏：${t.name}`);
    const expectStats = JSON.stringify([['答题格式', inFmt.length], ['考点辨析', inCon.length], ['知识表', inTab.length]]);
    if (JSON.stringify(mod.stats || []) !== expectStats) fails.push(`exam-${code} stats 与闸门口径不一致：${JSON.stringify(mod.stats || [])}/${expectStats}`);
    summary.push(`${code} 答题格式${inFmt.length}/边界${bdFmt.length} 考点${inCon.length}/边界${bdCon.length} 知识表${inTab.length}/边界${bdTab.length}`);
  }
  for (const gid of Object.keys(cbg)) if (!mappedGroups.has(gid)) fails.push(`examScope.contrastBoards 含非必修一或不存在的考点组：${gid}`);
  summary.push(`板块映射${mappedGroups.size}组`);
  scopeSummary = summary.join('；');
} catch (e) {
  fails.push('考试事实层不可读：' + e.message + '（先跑 node content/scripts/extract-exam.mjs）');
}

let cardScopeSummary = '';
try {
  const cs = policy.examScope && policy.examScope.cards;
  if (!cs || !cs.updated || !cs.rule || !cs.subjects) fails.push('examScope.cards 缺少 updated/rule/subjects');
  else if (!String(cs.sourceNote || '').includes('base/bpath') || !cs.sourceNote.includes('不参与') || !cs.sourceNote.includes('习题')) fails.push('examScope.cards.sourceNote 必须注明 B版 base/bpath 只作来源、人教B版为方法补充＋习题来源、不参与范围判定');
  if (cs && cs.updated && cs.rule && cs.subjects) {
    const scol = cs.subjects.SX;
    if (!scol || !Array.isArray(scol.in) || !Array.isArray(scol.out) || !scol.archiveFile) fails.push('examScope.cards.SX 缺少 in/out/archiveFile');
    else {
      const inSet = new Set(scol.in);
      const outSet = new Set(scol.out);
      if (inSet.size !== scol.in.length) fails.push('examScope.cards.SX.in 有重复');
      if (outSet.size !== scol.out.length) fails.push('examScope.cards.SX.out 有重复');
      for (const id of inSet) if (outSet.has(id)) fails.push('examScope.cards.SX 重复归类：' + id);
      const bdir = path.join(product, 'content', 'knowledge', 'boards');
      const active = new Map();
      for (const f of fs.readdirSync(bdir).filter((x) => /^SX-B\d+\.json$/.test(x))) {
        const b = JSON.parse(fs.readFileSync(path.join(bdir, f), 'utf8').replace(/^\uFEFF/, ''));
        for (const c of b.cards || []) active.set(c.id, b.board.id);
      }
      const archFile = path.join(product, scol.archiveFile);
      if (!fs.existsSync(archFile)) fails.push('数学另册文件缺失：' + scol.archiveFile);
      else {
        const archDoc = JSON.parse(fs.readFileSync(archFile, 'utf8').replace(/^\uFEFF/, ''));
        if (archDoc.kind !== 'knowledge-out-of-scope') fails.push('数学另册 kind 非法：' + archDoc.kind);
        const archived = new Map((archDoc.cards || []).map((c) => [c.id, c]));
        if (archDoc.count !== archived.size) fails.push('数学另册 count 与 cards 不一致：' + archDoc.count + '/' + archived.size);
        for (const id of active.keys()) if (!inSet.has(id)) fails.push('活动板块含判据外卡片：' + id);
        for (const id of inSet) if (!active.has(id)) fails.push('in 卡片不在活动板块：' + id);
        for (const id of archived.keys()) if (!outSet.has(id)) fails.push('另册含判据外卡片：' + id);
        for (const id of outSet) if (!archived.has(id)) fails.push('out 卡片未入另册：' + id);
        for (const id of outSet) if (active.has(id)) fails.push('out 卡片仍在活动板块：' + id);
        for (const id of inSet) if (archived.has(id)) fails.push('in 卡片误入另册：' + id);
        cardScopeSummary = `数学卡片活动${active.size}/另册${archived.size}`;
      }
    }
  }
} catch (e) {
  fails.push('卡片范围判据不可读：' + e.message);
}

for (const f of fails) console.log('FAIL ' + f);
if (bRefs) console.log(`WARN 答题格式来源含人教B版表述 ${bRefs} 条（按A版口径标待核复核，不阻断）`);
console.log(`check-policy：FAIL ${fails.length}`);
if (!fails.length) console.log(`PASS 教材口径：${regionText} · 数学${math.primary} · 人教B版习题${bQuizCount}题 · 语文必背${required.length}篇（文言${wen}/诗词${shi}，古诗词诵读${reciteSection.length}在列）· 工作台已收全文${covered}/${required.length}篇 · 课内拓展${extra.length}篇 · 教材同步${sync.length}篇 · 教材其他${otherTextbook.length}篇 · 事实层：答题格式${formatCount}/考点${contrastCount}/知识表${tableCount}（学科${subjectTables}）· 考试分栏闸门：${scopeSummary}${cardScopeSummary ? ' · 卡片范围闸门：' + cardScopeSummary : ''}`);
process.exit(fails.length ? 1 : 0);