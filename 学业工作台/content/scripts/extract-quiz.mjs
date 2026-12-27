import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = path.resolve(HERE, '..');
const WB = path.resolve(CONTENT, '..');
const LIAO = path.join(WB, '料');
const OUT = path.join(CONTENT, 'quiz');
const BANKS = path.join(OUT, 'banks');

const SUBJECTS = {
  SX: '数学',
  WL: '物理',
  HX: '化学',
  SW: '生物',
  YY: '英语',
  YW: '语文'
};

function decode(s) {
  return s
    .replace(/&nbsp;/gi, ' ')
    .replace(/&gt;/gi, '>')
    .replace(/&lt;/gi, '<')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#x27;|&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function stripHtml(s) {
  return decode(s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, ''))
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function splitOptions(stem) {
  const marks = ['A', 'B', 'C', 'D'];
  const re = /(^|\n|[ \t\u3000]+)([A-D])[.．、]\s*/g;
  const found = [];
  let m;
  while ((m = re.exec(stem))) {
    const label = m[2];
    const expected = marks[found.length];
    if (label !== expected) continue;
    found.push({ label, start: m.index + m[1].length, textStart: m.index + m[0].length });
  }
  if (found.length < 2 || found[0].label !== 'A') return null;
  const prefix = stem.slice(0, found[0].start).trim();
  const options = found.map((f, i) => ({
    key: f.label,
    text: stem.slice(f.textStart, i + 1 < found.length ? found[i + 1].start : stem.length).trim()
  }));
  if (options.some((o) => !o.text)) return null;
  return { prefix, options };
}

function splitPassage(stem) {
  const markers = [
    ['\n\n[题目]\n', 'after'],
    ['\n【题目】\n', 'after'],
    ['\n\n【阅读材料】\n', 'before'],
    ['\n【阅读材料】\n', 'before']
  ];
  for (const [mark, side] of markers) {
    const i = stem.indexOf(mark);
    if (i < 0) continue;
    if (side === 'after') {
      return { passage: stem.slice(0, i).trim(), question: stem.slice(i + mark.length).trim() };
    }
    const firstBreak = stem.indexOf('\n', i + mark.length);
    if (firstBreak < 0) continue;
    const head = stem.slice(0, i).trim();
    const body = stem.slice(firstBreak + 1);
    const qStart = body.search(/\n+(?:\(\d+\)|\d+[.．]|\d+\s)/);
    return { passage: `${head}\n${body.slice(0, qStart > 0 ? qStart : body.length).trim()}`.trim(), question: body.slice(qStart > 0 ? qStart : body.length).trim() || head };
  }
  return { passage: '', question: stem };
}

function classifyExamKind(type, stem, knowledge) {
  const t = type || '';
  const blanks = (String(stem || '').match(/_{2,}/g) || []).length;
  if (/填空/.test(t) && !/七选五/.test(knowledge || '')) return 'fill';
  if (/实验题|解答题/.test(t) && blanks >= 3) return 'fill';
  if (/简答/.test(t) && /默写/.test(knowledge || '') && blanks >= 2) return 'fill';
  return 'subjective';
}

function parseExam() {
  const dir = path.join(LIAO, '题库', '2026湖北新高考I卷-A级打印版');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.html')) : [];
  const out = [];
  const sourceId = 'gk2026-hb';
  const sourceTitle = '2026年湖北高考（新高考 I 卷）';
  for (const file of files) {
    const mName = file.match(/-(数学|物理|化学|生物|英语|语文)-/);
    if (!mName) continue;
    const subjectName = mName[1];
    const subject = Object.keys(SUBJECTS).find((k) => SUBJECTS[k] === subjectName);
    const html = fs.readFileSync(path.join(dir, file), 'utf8');
    const qRe = /<div class="q"><div class="stem">([\s\S]*?)<\/div><div class="tag">([\s\S]*?)<\/div><\/div>/g;
    const ansRe = /<div class="q ans"><div class="stem">([\s\S]*?)<\/div><div class="sol">([\s\S]*?)<\/div><\/div>/g;
    const qs = [];
    let m;
    while ((m = qRe.exec(html))) qs.push({ stem: stripHtml(m[1]), tag: stripHtml(m[2]) });
    const ansMap = new Map();
    while ((m = ansRe.exec(html))) {
      const head = stripHtml(m[1]);
      const sol = stripHtml(m[2]);
      const hm = head.match(/^(\d+)\s*[．.]\s*([^\s　]+)\s*[　\s]*答案\s*[:：]\s*([\s\S]*)$/);
      if (!hm) continue;
      ansMap.set(Number(hm[1]), { type: hm[2], answer: hm[3].trim(), solution: sol });
    }
    for (const q of qs) {
      const tm = q.tag.match(/^(\d+)\s*·\s*([^·]+?)\s*·\s*([^·]*?)\s*·\s*(.*)$/);
      const n = tm ? Number(tm[1]) : qs.indexOf(q) + 1;
      const a = ansMap.get(n) || {};
      const rawStem = q.stem.replace(/^\s*\d+\s*[.．、]\s*/, '');
      const sp = splitPassage(rawStem);
      const qOnly = sp.question.replace(/^\s*\d+\s*[.．、]\s*/, '');
      const opt = splitOptions(qOnly);
      const qtext = opt ? (opt.prefix || '根据材料选择正确选项。') : sp.question;
      const answer = (a.answer || '').trim();
      const isChoice = /单选|多选|单项选择|多项选择/.test(a.type || '') || (opt && /^[A-G]+$/.test(answer));
      const knowledge = tm ? tm[4].trim() : undefined;
      const kind = isChoice ? (answer.length > 1 ? 'multi' : 'choice') : classifyExamKind(a.type, qtext, knowledge);
      if (!answer || !a.solution || /待补/.test(answer)) continue;
      if (isChoice && (!opt || !/^[A-G]+$/.test(answer))) continue;
      const id = `GK2026-${subject}-${String(n).padStart(2, '0')}`;
      out.push({
        id,
        source: sourceId,
        subject,
        n,
        kind,
        type: a.type || (kind === 'choice' ? '单选题' : '主观题'),
        stem: qtext,
        passage: sp.passage || undefined,
        options: opt ? opt.options : undefined,
        answer: answer || undefined,
        solution: a.solution || undefined,
        score: tm ? tm[2].trim() : undefined,
        page: tm ? tm[3].trim() : undefined,
        knowledge,
        hasAnswer: Boolean(answer),
        hasSolution: Boolean(a.solution),
        ocr: false,
        quality: '真题原卷解析版',
        sourceTitle,
        sourceFile: file
      });
    }
  }
  return out;
}

function buildExamSourceAudit(examItems) {
  const dir = path.join(LIAO, '题库', '2026湖北新高考I卷-A级打印版');
  const order = ['SX', 'WL', 'HX', 'SW', 'YY', 'YW'];
  const bySubject = [];
  let combined = '';
  const filesAll = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.html')).sort() : [];
  for (const subject of order) {
    const subjectName = SUBJECTS[subject];
    for (const file of filesAll.filter((f) => f.includes(`-${subjectName}-`))) {
      const buf = fs.readFileSync(path.join(dir, file));
      const sha = crypto.createHash('sha256').update(buf).digest('hex');
      combined += `${subject}:${sha}\n`;
      const html = buf.toString('utf8');
      const qNums = [];
      for (const m of html.matchAll(/<div class="q"><div class="stem">([\s\S]*?)<\/div><div class="tag">([\s\S]*?)<\/div><\/div>/g)) {
        const tm = stripHtml(m[2]).match(/^(\d+)\s*·/);
        qNums.push(tm ? Number(tm[1]) : null);
      }
      const extractedSet = new Set(examItems.filter((x) => x.source === 'gk2026-hb' && x.subject === subject).map((x) => x.n));
      const ansByNum = new Map();
      for (const m of html.matchAll(/<div class="q ans"><div class="stem">([\s\S]*?)<\/div><div class="sol">([\s\S]*?)<\/div><\/div>/g)) {
        const head = stripHtml(m[1]);
        const hm = head.match(/^(\d+)\s*[．.]/);
        if (hm) ansByNum.set(Number(hm[1]), { head, sol: stripHtml(m[2]) });
      }
      const unextracted = [];
      qNums.forEach((n, idx) => {
        const no = n === null ? idx + 1 : n;
        if (extractedSet.has(no)) return;
        const a = ansByNum.get(no);
        const reason = !a ? 'missing-answer-block' : /待补/.test(a.head) ? 'source-answer-pending' : !a.sol ? 'source-solution-empty' : 'answer-or-option-rule';
        unextracted.push({ n: no, id: `GK2026-${subject}-${String(no).padStart(2, '0')}`, reason, sourceAnswerHead: a ? a.head.slice(0, 120) : '' });
      });
      bySubject.push({ subject, file, sha256: `sha256:${sha}`, sourceBlocks: qNums.length, extracted: extractedSet.size, unextracted });
    }
  }
  return {
    sourceDir: '料/题库/2026湖北新高考I卷-A级打印版',
    combinedSha256: 'sha256:' + crypto.createHash('sha256').update(combined).digest('hex'),
    sourceBlocksTotal: bySubject.reduce((s, x) => s + x.sourceBlocks, 0),
    extractedTotal: bySubject.reduce((s, x) => s + x.extracted, 0),
    unextractedTotal: bySubject.reduce((s, x) => s + x.unextracted.length, 0),
    bySubject
  };
}

function cleanMd(s) {
  return s
    .replace(/\r/g, '')
    .replace(/<a id="[^"]*"><\/a>/g, '')
    .replace(/\[原页图\]\([^)]*\)/g, '')
    .replace(/<!--.*?-->/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseGuide() {
  const base = path.join(LIAO, '电子书域', '思想方法导引-AI阅读版');
  const map = { math: 'SX', physics: 'WL', chemistry: 'HX', english: 'YY' };
  const files = [
    ['math', '数学思想方法导引-例题集.md'],
    ['physics', '物理思想方法导引-例题集.md'],
    ['chemistry', '化学思想方法导引-例题集.md'],
    ['english', '英语思想方法导引-例题集.md']
  ];
  const out = [];
  for (const [dir, file] of files) {
    const fp = path.join(base, dir, file);
    if (!fs.existsSync(fp)) continue;
    const lines = fs.readFileSync(fp, 'utf8').split(/\r?\n/);
    const subject = map[dir];
    const subjectName = SUBJECTS[subject];
    const sourceId = 'guide';
    const sourceTitle = '《高中思想方法导引》例题集';
    let methodNo = '';
    let methodName = '';
    let methodPages = '';
    let cur = null;
    let buf = [];
    const flush = () => {
      if (!cur) return;
      const block = cleanMd(buf.join('\n'));
      const pages = [];
      for (const pm of cur.rawPages || []) pages.push(pm);
      let prompt = '';
      let idea = '';
      let solution = '';
      let reflection = '';
      let mode = 'prompt';
      const labels = dir === 'english'
        ? [['【思路点拨】', 'solution']]
        : [['思路', 'idea'], ['解答', 'solution'], ['解析', 'solution'], ['反思', 'reflection'], ['感悟', 'reflection'], ['点评', 'reflection']];
      for (const rawLine of block.split('\n')) {
        const line = rawLine.trim();
        if (!line) {
          if (mode === 'prompt') prompt += '\n';
          else if (mode === 'idea') idea += '\n';
          else if (mode === 'solution') solution += '\n';
          else if (mode === 'reflection') reflection += '\n';
          continue;
        }
        let hit = null;
        for (const [lab, target] of labels) {
          if (line.startsWith(lab)) {
            hit = { lab, target, rest: line.slice(lab.length).replace(/^[:：\s]+/, '') };
            break;
          }
        }
        if (hit) {
          mode = hit.target;
          if (mode === 'idea') idea += (idea ? '\n' : '') + hit.rest;
          else if (mode === 'solution') solution += (solution ? '\n' : '') + hit.rest;
          else if (mode === 'reflection') reflection += (reflection ? '\n' : '') + hit.rest;
          continue;
        }
        if (mode === 'prompt') prompt += (prompt ? '\n' : '') + line;
        else if (mode === 'idea') idea += (idea ? '\n' : '') + line;
        else if (mode === 'solution') solution += (solution ? '\n' : '') + line;
        else if (mode === 'reflection') reflection += (reflection ? '\n' : '') + line;
      }
      prompt = prompt.trim() || '（题干 OCR 残缺，见原页图）';
      const pageRefs = pages.length ? [...new Set(pages)].join('、') : methodPages;
      prompt = prompt.trim(); idea = idea.trim(); solution = solution.trim(); reflection = reflection.trim();
      out.push({
        id: `GUIDE-${subject}-M${methodNo}-E${cur.exNo}`,
        source: sourceId,
        subject,
        n: out.filter((x) => x.source === sourceId && x.subject === subject).length + 1,
        kind: 'example',
        type: '方法例题',
        stem: prompt,
        idea: (idea || undefined),
        solution: (solution || undefined),
        reflection: (reflection || undefined),
        hasAnswer: false,
        hasSolution: Boolean(solution || idea || reflection),
        ocr: true,
        quality: '导引原题（OCR 转录）',
        methodNo,
        methodName,
        page: pageRefs,
        knowledge: methodName,
        sourceTitle,
        sourceFile: `${dir}/${file}`,
        note: '题干、公式与图形为 OCR 转录，可能有损；以原页图/原书为准。'
      });
      cur = null;
      buf = [];
    };
    for (const line of lines) {
      const mm = line.match(/^##\s*(\d+)\s+(.+?)（(p[0-9]+[–\-]p?[0-9]+)）/);
      if (mm) {
        flush();
        methodNo = mm[1];
        methodName = mm[2].trim();
        methodPages = mm[3];
        continue;
      }
      if (/^##\s+第\s*\d+\s*页/.test(line) || /^##\s+例题索引/.test(line)) continue;
      const em = line.match(/^###\s*例(\d+)/);
      if (em) {
        flush();
        cur = { exNo: String(em[1]).padStart(2, '0'), rawPages: [] };
        continue;
      }
      if (!cur) continue;
      const pm = line.match(/^原页：(.+)$/);
      if (pm) {
        for (const x of pm[1].matchAll(/p(\d+)/g)) cur.rawPages.push(`p${Number(x[1])}`);
        continue;
      }
      if (/^\[原页图\]/.test(line) || /^<a id="p\d+"/.test(line) || /^##\s+第\s*\d+\s*页/.test(line)) continue;
      buf.push(line);
    }
    flush();
  }
  return out;
}

function parseTextbook() {
  const base = path.join(LIAO, '知识资产', '教材Markdown拆分-v1', '01-按教材');
  const map = [
    ['数学', 'SX', '数学-必修第一册（人教A版）'],
    ['物理', 'WL', '物理-必修第一册'],
    ['化学', 'HX', '化学-必修第一册'],
    ['生物', 'SW', '生物学-必修1-分子与细胞']
  ];
  const out = [];
  for (const [dir, subject, book] of map) {
    const root = path.join(base, dir, book);
    if (!fs.existsSync(root)) continue;
    const walk = (d) => {
      for (const name of fs.readdirSync(d)) {
        const fp = path.join(d, name);
        const st = fs.statSync(fp);
        if (st.isDirectory()) walk(fp);
        else if (name === '02-例题与习题.md') parseFile(fp, subject, dir);
      }
    };
    const parseFile = (fp, subj, dirName) => {
      const raw = fs.readFileSync(fp, 'utf8').replace(/\r/g, '');
      const head = raw.match(/^#\s*(.+)$/m);
      const title = head ? head[1].trim().replace(/\s*·\s*例题与习题.*$/, '') : '';
      const parts = title.split(/\s*\/\s*/);
      const chapter = parts[0] || '';
      const section = parts[1] || title;
      let start = -1;
      const markerRe = /(?:^|\n)(?:练习与应用|习题\s*\d+(?:\.\d+)*|复习与提高|复习题\s*\d*|单元学习任务)/g;
      let mm;
      while ((mm = markerRe.exec(raw))) start = mm.index + (mm[0].startsWith('\n') ? 1 : 0);
      if (start < 0) return;
      const body = raw.slice(start);
      let page = '';
      const lines = body.split('\n');
      const blocks = [];
      let cur = null;
      for (const line0 of lines) {
        const line = line0.trim();
        const pm = line.match(/^##\s*PDF\s*p(\d+)/);
        if (pm) { page = `PDF p${pm[1]}`; continue; }
        if (/^<!--\s*page_src/.test(line) || /^>/.test(line) || /^\[原页图\]/.test(line)) continue;
        if (/^(第[一二三四五六七八九十\d]+章|第[一二三四五六七八九十\d]+节|高中.*必修|\d+\s+高中)/.test(line)) continue;
        const qm = line.match(/^(\d{1,2})[.．]\s*(?=\S)(.*)$/);
        if (qm) {
          const num = Number(qm[1]);
          if (num >= 1 && num <= 40 && (cur === null || num === cur.last + 1 || num === 1)) {
            if (cur) blocks.push(cur);
            cur = { num, lines: [qm[2]], page, last: num };
            continue;
          }
        }
        if (cur && line) cur.lines.push(line);
      }
      if (cur) blocks.push(cur);
      for (const b of blocks) {
        let stem = cleanMd(b.lines.join('\n'));
        stem = stem.replace(/练习与应用|复习与提高|习题\s*\d+(?:\.\d+)*/g, '').trim();
        if (stem.length < 8) continue;
        if ((stem.match(/[A-Za-z0-9\u4e00-\u9fff]/g) || []).length < 6) continue;
        out.push({
          id: `TEXTBOOK-${subj}-${out.length + 1}`,
          source: 'textbook',
          subject: subj,
          n: out.filter((x) => x.source === 'textbook' && x.subject === subj).length + 1,
          kind: 'exercise',
          type: '教材习题',
          stem,
          hasAnswer: false,
          hasSolution: false,
          ocr: true,
          quality: '教材原题（OCR 摘录）',
          chapter,
          section,
          page: b.page || undefined,
          knowledge: section,
          sourceTitle: `${dirName}·${book}`,
          sourceFile: path.relative(path.join(LIAO, '知识资产', '教材Markdown拆分-v1'), fp),
          note: '教材原题按 OCR 摘录，公式、图形与顺序可能不全；请对照课本，答案以课本或教师为准。'
        });
      }
    };
    walk(root);
  }
  return out;
}

function parseTextbookB() {
  const base = path.join(LIAO, '电子书域', '电子书库-AI阅读版-MD-2026-11-30', 'books', '高中教材', '数学B版');
  const books = [
    { file: '数学B版必修第一册.md', volume: '必修第一册', chapters: ['第一章', '第二章', '第三章'], extraSections: [] },
    { file: '数学B版必修第二册.md', volume: '必修第二册', chapters: ['第四章'], extraSections: [] },
    { file: '数学B版必修第三册.md', volume: '必修第三册', chapters: ['第七章'], extraSections: ['8.2'] }
  ];
  const stripPua = (s) => String(s || '').replace(/[\uE000-\uF8FF\u0000-\u001F]/g, '');
  const normB = (s) => stripPua(s)
    .replace(/[\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/［/g, '[')
    .replace(/］/g, ']')
    .replace(/｛/g, '{')
    .replace(/｝/g, '}')
    .replace(/｜/g, '|')
    .replace(/槡/g, '√')
    .replace(/瓓/g, '∁');
  const markerOf = (line) => {
    if (line.includes('ܭ˸ᮥA组')) return '复习题A组';
    if (line.includes('ጷ˸"')) return '练习A';
    if (line.includes('ጷ˸#')) return '练习B';
    if (line.includes('˸ᮥ"')) return '习题A';
    if (line.includes('˸ᮥ#')) return '习题B';
    if (line.includes('˸ᮥ$')) return '习题C';
    if (/(^|\s)B组/.test(line)) return '复习题B组';
    if (/(^|\s)C组/.test(line)) return '复习题C组';
    return '';
  };
  const isJunkB = (line) => {
    if (!line) return true;
    if (/^<!--/.test(line) || /^<a id=/.test(line)) return true;
    if (/^-\s*\[/.test(line)) return true;
    if (/^\d+[．.]\d+\s*[\u4e00-\u9fff]*\d*$/.test(line)) return true;
    if (/^第[一二三四五六七八九十]+章/.test(line) || /^\d+\s*第[一二三四五六七八九十]+章/.test(line)) return true;
    if (/^数学B版/.test(line) || /^本章小结/.test(line)) return true;
    if (/^[①②③④⑤⑥]/.test(line)) return true;
    return false;
  };
  const out = [];
  for (const def of books) {
    const fp = path.join(base, def.file);
    if (!fs.existsSync(fp)) continue;
    const lines = fs.readFileSync(fp, 'utf8').replace(/\r/g, '').split('\n');
    const sourceTitle = `数学·${def.file.replace(/\.md$/, '')}（人教B版）`;
    let chapter = '';
    let section = '';
    let page = '';
    let inScope = false;
    let inReview = false;
    let block = '';
    let blockQ = 0;
    let cur = null;

    const flush = () => {
      if (!cur) return;
      const rawStem = cur.lines.filter((l) => !/^[①②③④⑤⑥]/.test(l)).join('\n');
      let stem = normB(rawStem).replace(/\n{2,}/g, '\n').trim();
      stem = stem.replace(/(?:ጷ˸["#]|ܭ˸ᮥA组|˸ᮥ["#$])$/g, '').trim();
      const garble = stem.search(/[\u0700-\u074F\u1200-\u137F\u1760-\u177F]/);
      if (garble >= 0) stem = stem.slice(0, garble).trim();
      stem = stem.replace(/[\s，；：、]+$/, '').trim();
      const chinese = (stem.match(/[\u4e00-\u9fff]/g) || []).length;
      if (stem.length >= 8 && chinese >= 2) {
        const n = out.filter((x) => x.subject === 'SX').length + 1;
        out.push({
          id: `TEXTBOOK-B-SX-${n}`,
          source: 'textbook-b',
          subject: 'SX',
          n,
          kind: 'exercise',
          type: '教材习题（人教B版）',
          edition: '人教B版',
          volume: cur.volume,
          stem,
          hasAnswer: false,
          hasSolution: false,
          ocr: true,
          quality: '教材原题（人教B版 · OCR 摘录）',
          chapter: cur.chapter,
          section: cur.section,
          block: cur.block,
          qNo: cur.q,
          page: cur.page || undefined,
          knowledge: cur.section,
          sourceTitle,
          sourceFile: path.relative(LIAO, fp),
          sourceRef: `人教B版${cur.volume} ${cur.chapter} ${cur.section} ${cur.block} 第${cur.q}题`,
          note: '人教B版教材原题，由 AI 阅读版电子书 OCR 摘录；符号、公式与图形可能缺失或失真，请对照课本原题核对，答案以课本或教师为准。'
        });
      }
      cur = null;
    };

    const startReview = (text, vol, chap, sec) => {
      const t = stripPua(text).trim();
      const rest = t.replace(/^.*?(?:ܭ˸ᮥA组|A组|B组|C组)\s*/, '');
      const m = rest.match(/^(\d{1,2})[．.]?\s*([《C\s]*[\u4e00-\u9fff].*)$/);
      if (!m) return;
      lastReviewNo = Number(m[1]);
      cur = { volume: vol, chapter: chap, section: sec, block, q: lastReviewNo, page, lines: [m[2]] };
    };
    let lastReviewNo = 0;

    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      const line = stripPua(rawLine).trim();
      const pm = line.match(/^<!--\s*p=(\d+)\s*-->/);
      if (pm) { page = `PDF p${Number(pm[1])}`; continue; }

      if (line.startsWith('## ')) {
        flush();
        block = '';
        blockQ = 0;
        inReview = false;
        inScope = false;
        section = '';
        chapter = line.slice(3).trim();
        continue;
      }
      if (line.startsWith('### ')) {
        flush();
        block = '';
        blockQ = 0;
        const head = line.slice(4).trim();
        const target = def.chapters.some((c) => chapter.startsWith(c));
        if (/本章小结与复习题/.test(head)) {
          inReview = true;
          section = target ? `${chapter} 复习题` : '';
          inScope = target;
        } else {
          inReview = false;
          section = head;
          inScope = target || def.extraSections.some((x) => head.startsWith(x + ' '));
        }
        continue;
      }
      if (!inScope) continue;
      if (!line) continue;
      if (/^补遗：/.test(line)) { flush(); inScope = false; continue; }

      const puaLead = rawLine.length > 0 && rawLine.charCodeAt(0) >= 0xE000 && rawLine.charCodeAt(0) <= 0xF8FF;
      if (puaLead) {
        flush();
        const mk = markerOf(rawLine);
        block = mk;
        blockQ = 0;
        lastReviewNo = 0;
        if (mk && inReview) startReview(rawLine, def.volume, chapter, section);
        continue;
      }

      const mk = markerOf(line);
      if (mk) {
        flush();
        block = mk;
        blockQ = 0;
        lastReviewNo = 0;
        if (inReview) startReview(line, def.volume, chapter, section);
        continue;
      }
      if (isJunkB(line)) continue;

      if (inReview) {
        if (!block) continue;
        const qm = line.match(/^(\d{1,2})[．.]?\s*([《C\s]*[\u4e00-\u9fff].*)$/);
        if (qm) {
          const num = Number(qm[1]);
          if (num >= 1 && num <= 40) {
            flush();
            lastReviewNo = num;
            cur = { volume: def.volume, chapter, section, block, q: num, page, lines: [qm[2]] };
            continue;
          }
        }
        if (cur) cur.lines.push(line);
        continue;
      }

      if (line.startsWith('? ')) {
        flush();
        blockQ += 1;
        cur = { volume: def.volume, chapter, section, block: block || '练习', q: blockQ, page, lines: [line.slice(2).trim()] };
        continue;
      }
      if (/^[﹣−]/.test(line) && block) {
        flush();
        blockQ += 1;
        cur = { volume: def.volume, chapter, section, block, q: blockQ, page, lines: [line.replace(/^[﹣−]\s*/, '')] };
        continue;
      }
      if (cur) cur.lines.push(line);
    }
    flush();
  }
  return out;
}

function writeBanks(groups, sourceMeta) {
  fs.mkdirSync(BANKS, { recursive: true });
  for (const f of fs.readdirSync(BANKS)) fs.unlinkSync(path.join(BANKS, f));
  const files = [];
  for (const [key, items] of Object.entries(groups)) {
    if (!items.length) continue;
    const [source, subject] = key.split('|');
    const fileName = `${source}-${subject}.json`;
    const doc = {
      schema: 'quiz-bank/v1',
      source,
      subject,
      subjectName: SUBJECTS[subject] || subject,
      sourceTitle: sourceMeta[source].title,
      count: items.length,
      items
    };
    fs.writeFileSync(path.join(BANKS, fileName), `${JSON.stringify(doc, null, 2)}\n`);
    files.push({ source, subject, file: fileName, count: items.length });
  }
  return files;
}

function loadCuratedExam() {
  const fp = path.join(CONTENT, 'quiz', 'fixtures', 'gk2025-hb.json');
  if (!fs.existsSync(fp)) return { items: [], meta: null };
  const doc = JSON.parse(fs.readFileSync(fp, 'utf8'));
  return { items: Array.isArray(doc.items) ? doc.items : [], meta: doc };
}

function main() {
  const exam = parseExam();
  const past = loadCuratedExam();
  const guide = parseGuide();
  const textbook = parseTextbook();
  const textbookB = parseTextbookB();
  const all = [...exam, ...past.items, ...guide, ...textbook, ...textbookB];
  const sourceMeta = {
    'gk2026-hb': { title: '2026年湖北高考（新高考 I 卷）', kind: 'exam', authority: 'A', note: '官方真题原卷与解析（网页打印版）' },
    'gk2025-hb': { title: (past.meta && past.meta.title) || '2025年湖北高考（新高考 I 卷）', kind: 'exam', authority: 'A', note: (past.meta && past.meta.sourceNote) || '原卷网页正文人工整理' },
    guide: { title: '《高中思想方法导引》例题集', kind: 'example', authority: 'B', note: '数学/物理/化学/英语方法例题；OCR 转录，公式/图形以原页为准' },
    textbook: { title: '教材例题与习题（人教A版 · 必修一/必修上）', kind: 'textbook', authority: 'A', note: '人教A版教材习题 OCR 摘录，无答案；语文/英语教材活动题以课本任务为准' },
    'textbook-b': { title: '人教B版教材习题（数学 · 必修一对应主题）', kind: 'textbook', authority: 'A', note: '人教B版必修第一册、必修第二册第四章、必修第三册第七章与8.2的教材习题；来源标注「人教B版」并保留原书册/章/节/题号定位；B版题可融进题库、按知识点挂接人教A版节、参与练习与过关判定；教材目录与学校教学范围仍以人教A版为准；OCR 摘录，以原书为准' }
  };
  const groups = {};
  for (const it of all) {
    const k = `${it.source}|${it.subject}`;
    if (!groups[k]) groups[k] = [];
    groups[k].push(it);
  }
  const files = writeBanks(groups, sourceMeta);
  const bySource = {};
  const bySubject = {};
  const byKind = {};
  for (const it of all) {
    bySource[it.source] = (bySource[it.source] || 0) + 1;
    bySubject[it.subject] = (bySubject[it.subject] || 0) + 1;
    byKind[it.kind] = (byKind[it.kind] || 0) + 1;
  }
  const manifest = {
    schema: 'quiz/manifest/v1',
    version: '1.0.0',
    policy: {
      rule: '只收真实来源题目：高考真题、正式联考/期中真题、教材原题、教辅原题；禁止自造题与自产题库回流。',
      defaultSource: 'gk2026-hb',
      textbookEditionRule: '教材习题按版本分源入库并标注：人教A版=textbook，人教B版=textbook-b（题目标注 edition=人教B版、sourceTitle 含「人教B版」及册/章/节/题号）；B版题可融进题库、按知识点挂接人教A版节、参与练习与过关判定；教材目录与学校教学范围仍以人教A版为准。',
      notice: '题目均标明来源与质量口径；教材习题须标注版本（人教A版／人教B版）；OCR 摘录件以原书/原页为准。'
    },
    sources: Object.entries(sourceMeta).map(([id, m]) => ({
      id,
      title: m.title,
      kind: m.kind,
      authority: m.authority,
      note: m.note,
      ...(id === 'gk2026-hb' ? { sourceAudit: buildExamSourceAudit(exam) } : {}),
      count: bySource[id] || 0,
      files: files.filter((f) => f.source === id)
    })),
    counts: { total: all.length, bySource, bySubject, byKind },
    files
  };
  fs.writeFileSync(path.join(OUT, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(JSON.stringify(manifest.counts, null, 2));
  console.log('files:', files.length);
}

main();