import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACK = path.dirname(__dirname);
const REPO = path.resolve(__dirname, '../../../../../../../..');

const P20 = path.join(REPO, '学业工作台/盘点/项目体系/回执/P-209/数据采集/20270101-课标2025对2020变化-v1/原始件/文本');
const P25 = path.join(REPO, '学业工作台/盘点/项目体系/回执/P-209/数据采集/20270101-课标2025与考情数据补采-v1/原始件/课程标准2025修订/文本');
const OUT_RAW = path.join(PACK, '原始摘录');
const OUT_DATA = path.join(PACK, 'data');
const OUT_REPORTS = path.join(PACK, 'reports');

const SUBJECTS = [
  { code: 'YW', subject: '语文' },
  { code: 'SX', subject: '数学' },
  { code: 'YY', subject: '英语' },
  { code: 'WL', subject: '物理' },
  { code: 'HX', subject: '化学' },
  { code: 'SW', subject: '生物' },
];

const HIGHLIGHTS = {
  语文: [
    { claim: '结构改为「考试设计理念—考试要素—试卷结构—命题蓝图—试题命制要求」，从原则宣示转为可操作的考试设计流程。', evidence2025: '1.考试设计理念', evidence2020: '2.命题思路和框架' },
    { claim: '明确考试范围：合格性考必修，普通高校招生考试考必修和选择性必修；古诗文背诵不超过课标推荐篇目。', evidence2025: '古诗文背诵不超过课程标准推荐篇目的范围', evidence2020: '减少针对单一知识点或能力点的简单、碎片化的试题数量' },
    { claim: '主观题比例上升：合格性须有一定比例主观题，普通高校招生考试应适当增加主观题比例。', evidence2025: '普通高校招生考试应适当增加主观题的比例' },
    { claim: '难度结构明确：合格性主要依据学业质量水平一，普通高校招生考试主要依据水平二。', evidence2025: '普通高校招生考试主要依据学业质量水平二确定难度结构' },
    { claim: '新增分级赋分与作答样例要求；2020 的「阅卷人资格制度」等表述未再保留。', evidence2025: '探索分级赋分', evidence2020: '逐步建立语文学科学业水平考试和高考阅卷人资格制度' },
  ],
  数学: [
    { claim: '结构重构为「考试理念—考试设计—试题命制」，考试理念先列育人导向、素养发展、数学本质、思维考查。', evidence2025: '坚持育人导向，推动教学改革', evidence2020: '命题原则' },
    { claim: '新增硬口径：学业水平考试解答题分值占比不少于 40%。', evidence2025: '学业水平考试的解答题分值占比不少于４０％' },
    { claim: '明确学业水平考试一般闭卷笔试、条件具备可计算机化考试；高考采用闭卷笔试。', evidence2025: '高考采用闭卷笔试形式' },
    { claim: '新增「分析报告」：命题结束后提交命题分析报告，阅卷后提交学业质量分析报告。', evidence2025: '命题分析报告' },
    { claim: '命题指向明确为情境与问题解决、知识与体系构建、思维与交流表达、态度与价值判断四个方面。', evidence2025: '情境与问题解决、知识与体系构建、思维与交流表达、态度与价值判断' },
    { claim: '延续「减少选择填空题量、增加思维量」方向，并写进试卷结构总要求。', evidence2025: '逐步减少选择题、填空题的题量', evidence2020: '逐步减少选择题、填空题的题量' },
  ],
  英语: [
    { claim: '结构重构为「考试性质和目的—考试基本原则—考试设计—试题命制」，2020 的大量例题与「考查内容」章节退出。', evidence2025: '3.考试设计', evidence2020: '例1.Readthepassageandanswer' },
    { claim: '明确高考范围与水平参照：必修+选择性必修，水平要求可参照水平一和水平二；合格性参照水平一。', evidence2025: '考试水平要求可参照英语学业质量要求的水平一和水平二' },
    { claim: '口试可选：高考一般笔试，条件允许可根据需要组织口试；笔试闭卷且包括听力。', evidence2025: '在条件允许的情况下可以根据需要组织口试' },
    { claim: '新增题型设计与评分标准章节，分列选择题、填空题、简答题、口头和书面表达题。', evidence2025: '（3）题型设计' },
    { claim: '提出减少死记硬背和机械刷题，增强基础性、应用性、综合性、创新性、开放性。', evidence2025: '引导教学减少死记硬背和机械刷题等现象' },
    { claim: '2025 版本删去 2020 的例1—例4及听力例题等大段样例，章节由约 1.39 万字压缩到约 0.39 万字。', evidence2025: '4.试题命制', evidence2020: 'ImportanteventsinRonaldReagan' },
  ],
  物理: [
    { claim: '结构改为「考试设计要求（考试内容、试卷结构）—命题建议」，删除 2020 的两道试题案例（蹦极、密封盒）。', evidence2025: '1.考试设计要求', evidence2020: '例1：研究“蹦极”运动时' },
    { claim: '明确必做实验数：合格性对应必修 12 个，等级性对应必修+选择性必修 21 个（2020 考试建议未写数量）。', evidence2025: '相关的12个学生必做实验' },
    { claim: '命题建议新增「建设高素质、高水平、结构合理的命题队伍，加强命题人员遴选与培训」。', evidence2025: '建设高素质、高水平、结构合理的命题队伍' },
    { claim: '强调精心创设真实、有一定复杂性或开放性的任务情境，取代 2020 仅列情境要求的写法。', evidence2025: '精心创设试题任务情境' },
    { claim: '评分标准要求从「知识性描述」转为「基于物理学科核心素养的等级描述」。', evidence2025: '研制基于物理学科核心素养的等级描述' },
  ],
  化学: [
    { claim: '结构新增「考试理念—考试规划—试卷结构—命题蓝图—试题命制」，2020 的「命题框架」「典型试题（青蒿素）」不再保留。', evidence2025: '2.考试规划', evidence2020: '青蒿素' },
    { claim: '明确必做实验数：合格性 9 个，等级性 18 个；合格性含纸笔+实验操作考查，等级性为纸笔考试。', evidence2025: '包括9个学生必做实验' },
    { claim: '题型分值上限：合格性选择题不超过 60%，等级性不超过 50%。', evidence2025: '学业水平合格性考试选择题的分值比例不超过60%，等级性考试选择题的分值比例不超过50%' },
    { claim: '难度依据明确：合格性依据水平 1、2，等级性主要依据水平 3、4。', evidence2025: '学业水平合格性考试依据学业质量水平1、水平2命题，学业水平等级性考试主要依据学业质量水平3、水平4命题' },
    { claim: '新增情境四要求（教育性、真实性、适切性、调控复杂度）与问题任务五要求（关键能力、结构化、综合性、开放性、实践性）。', evidence2025: '一是体现教育性', evidence2020: '以真实情境为测试载体' },
    { claim: '新增命题蓝图要素（核心素养、学业质量、核心知识、学业要求、问题任务类型、情境材料类型、题型、分值、预设难度）。', evidence2025: '命题蓝图主要包括化学学科核心素养、学业质量、核心知识、学业要求、问题任务类型、情境材料类型' },
  ],
  生物: [
    { claim: '由 2020 的「考试目的+命题原则+命题程序」扩写为「考试设计—测试结构—命题蓝图—试题命制—评分要求」完整链条。', evidence2025: '1.考试设计', evidence2020: '2.1命题原则' },
    { claim: '合格性范围明确为「分子与细胞」「遗传与进化」两个必修模块，实验操作考查范围为教学提示中的学生实验活动。', evidence2025: '其中实验操作考查范围为“教学提示”中要求的学生实验活动' },
    { claim: '题型结构新增硬口径：等级性考试非选择题分值应大于选择题分值；纸笔测试须有一定量实验相关试题。', evidence2025: '等级性考试设置的非选择题的分值应大于选择题的分值' },
    { claim: '2020 的「合格性难度不超过学业质量二级、等级性不超过四级」表述改为依据学业质量水平并结合学生群体特征确定难度结构。', evidence2025: '依据课程标准学业质量水平，结合学生群体特征，确定难度结构', evidence2020: '难度不超过学业质量四级水平的要求' },
    { claim: '情境设置列四性（价值引领性、关联性、真实性、多样性）；任务设计列科学性、综合性、开放性。', evidence2025: '第一，具有价值引领性' },
    { claim: '新增选择题可探索分级赋分，非选择题与实验操作题分别列评分要求。', evidence2025: '可探索分级赋分' },
  ],
};

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function findFile(dir, keyword, year) {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.txt'));
  const file = files.find((f) => f.includes(`普通高中${keyword}课程标准`) && f.includes(year));
  if (!file) throw new Error(`missing source: ${keyword} ${year}`);
  return path.join(dir, file);
}

function extractSection(raw) {
  const text = raw.replace(/\r\n?/g, '\n');
  const heads = [...text.matchAll(/学业水平考试(?:[与和](?:高考)?)?(?:命题)?建议/g)]
    .filter((m) => m.index > 2200);
  if (!heads.length) throw new Error('exam advice heading not found');
  const head = heads[heads.length - 1];
  const rest = text.slice(head.index);
  const next = rest.slice(20).match(/\n\s*(?:（[一二三四五六七八九十]+）)?(?:教材编写建议|教学与评价建议|实施建议)/);
  if (!next) throw new Error('next section boundary not found');
  const end = 20 + next.index;
  const rawSec = rest.slice(0, end);
  const heading = text.slice(head.index).split('\n')[0].trim();
  const clean = rawSec
    .split('\n')
    .filter((line) => {
      const s = line.trim();
      if (/^===== 第\d+页 =====$/.test(s)) return false;
      if (/^\d+[\s\u2002\u2003]*$/.test(s)) return false;
      if (/^普通高中.*课程标准(（2017年版20(?:20|25)年修订）)?$/.test(s)) return false;
      if (/^（2017年版20(?:20|25)年修订）$/.test(s)) return false;
      return true;
    })
    .join('')
    .replace(/[│|]?[六七八]、实施建议[│|]?[０-９0-9]*/g, '')
    .replace(/\s+/g, '');
  return { heading, clean, rawStart: head.index, rawEnd: head.index + end };
}

function splitSentences(s) {
  return s
    .split(/(?<=[。！？])/)
    .map((p) => p.replace(/[（(]\d+[）)]/g, '').trim())
    .filter((p) => [...p].length >= 8);
}

function bigrams(s) {
  const chars = [...s];
  const set = new Set();
  for (let i = 0; i < chars.length - 1; i += 1) set.add(chars[i] + chars[i + 1]);
  return set;
}

function similarity(a, b) {
  if (a === b) return 1;
  const A = bigrams(a);
  const B = bigrams(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter += 1;
  return (2 * inter) / (A.size + B.size);
}

function sentenceDiff(s20, s25, threshold = 0.72) {
  const a = splitSentences(s20);
  const b = splitSentences(s25);
  const newOrRewritten = [];
  const best2025 = [];
  for (const x of b) {
    let best = 0;
    for (const y of a) {
      const r = similarity(x, y);
      if (r > best) best = r;
    }
    best2025.push(Number(best.toFixed(3)));
    if (best < threshold) newOrRewritten.push({ text: x, bestSimilarity: Number(best.toFixed(3)) });
  }
  const removedOrRewritten = [];
  for (const y of a) {
    let best = 0;
    for (const x of b) {
      const r = similarity(x, y);
      if (r > best) best = r;
    }
    if (best < threshold) removedOrRewritten.push({ text: y, bestSimilarity: Number(best.toFixed(3)) });
  }
  return {
    threshold,
    sentences2020: a.length,
    sentences2025: b.length,
    retainedOrCloseCount: b.length - newOrRewritten.length,
    newOrRewrittenCount: newOrRewritten.length,
    removedOrRewrittenCount: removedOrRewritten.length,
    newOrRewritten,
    removedOrRewritten,
  };
}

function main() {
  fs.mkdirSync(OUT_RAW, { recursive: true });
  fs.mkdirSync(OUT_DATA, { recursive: true });
  fs.mkdirSync(OUT_REPORTS, { recursive: true });

  const subjects = [];
  for (const { code, subject } of SUBJECTS) {
    const f20 = findFile(P20, subject, '2020');
    const f25 = findFile(P25, subject, '2025');
    const raw20 = fs.readFileSync(f20, 'utf8');
    const raw25 = fs.readFileSync(f25, 'utf8');
    const sec20 = extractSection(raw20);
    const sec25 = extractSection(raw25);
    const out20 = path.join(OUT_RAW, `2020-${subject}.txt`);
    const out25 = path.join(OUT_RAW, `2025-${subject}.txt`);
    fs.writeFileSync(out20, sec20.clean, 'utf8');
    fs.writeFileSync(out25, sec25.clean, 'utf8');

    const highlights = HIGHLIGHTS[subject].map((h) => {
      const ok25 = sec25.clean.includes(h.evidence2025);
      const ok20 = h.evidence2020 ? sec20.clean.includes(h.evidence2020) : null;
      if (!ok25) throw new Error(`${subject} 2025 evidence missing: ${h.evidence2025}`);
      if (h.evidence2020 && !ok20) throw new Error(`${subject} 2020 evidence missing: ${h.evidence2020}`);
      return { ...h, evidenceIn2025: ok25, evidenceIn2020: ok20 };
    });

    const diff = sentenceDiff(sec20.clean, sec25.clean);
    subjects.push({
      code,
      subject,
      sources: {
        file2020: path.relative(REPO, f20).replace(/\\/g, '/'),
        file2025: path.relative(REPO, f25).replace(/\\/g, '/'),
        rawStart2020: sec20.rawStart,
        rawStart2025: sec25.rawStart,
        txt2020: `原始摘录/2020-${subject}.txt`,
        txt2025: `原始摘录/2025-${subject}.txt`,
      },
      headings: { y2020: sec20.heading, y2025: sec25.heading },
      counts: {
        chars2020: [...sec20.clean].length,
        chars2025: [...sec25.clean].length,
        deltaChars: [...sec25.clean].length - [...sec20.clean].length,
        ratio2025To2020: Number(([...sec25.clean].length / [...sec20.clean].length).toFixed(3)),
        sentences2020: diff.sentences2020,
        sentences2025: diff.sentences2025,
        newOrRewrittenCount: diff.newOrRewrittenCount,
        removedOrRewrittenCount: diff.removedOrRewrittenCount,
        retainedOrCloseCount: diff.retainedOrCloseCount,
      },
      highlights,
      sentenceDiff: diff,
    });
  }

  const payload = {
    schema: 'p209/curriculum-exam-advice-diff/v1',
    version: 'v1.0',
    generatedAt: '2027-01-01',
    title: '2025 日常修订版 × 2020 修订版：六科课标「考试建议」章节实质变化',
    status: 'evidence-pack',
    scope: '六科课标「学业水平考试建议／学业水平考试与高考建议」整节；不做全书逐句 diff。',
    method: {
      extraction: '取正文中最后一处「学业水平考试…建议」标题至「教材编写建议／教学与评价建议／实施建议」前的整节；去页码标记与全部空白。',
      sentenceSplit: '按句号、叹号、问号切句；去掉句首（数字）编号；保留 8 个字符以上句子。',
      matching: '句级二元字串 Dice 相似度；阈值 0.72。低于阈值列入「新增或实质改写」/「删除或实质改写」，不等同于逐字新增/删除。',
      caveats: [
        'G1：本包只做考试建议整节，不是六科课标全文逐句 diff（全文仍挂互通 v1 G-08）。',
        'G2：2020 英语含例题与长语篇，2025 英语删去大段例题，句级差异条数受版式影响，需结合 highlights 阅读。',
        'G3：文本来自 PDF 提取纯文本去空白，页码、图表标题、页眉页脚可能残留为文字；本包不引用模糊残句作结论。',
        'G4：所有 highlights 的 2025 证据串已机检为原节子串；2020 证据串仅用于对照，缺省表示该条为新增或未列旧证据。',
      ],
    },
    subjects,
  };
  const dataPath = path.join(OUT_DATA, '考试建议变化-v1.json');
  const dataText = JSON.stringify(payload, null, 2) + '\n';
  fs.writeFileSync(dataPath, dataText, 'utf8');

  const rawFiles = SUBJECTS.flatMap((s) => [`2020-${s.subject}.txt`, `2025-${s.subject}.txt`]);
  const report = {
    generatedAt: '2027-01-01',
    schema: payload.schema,
    files: [
      path.relative(PACK, dataPath).replace(/\\/g, '/'),
      ...rawFiles.map((f) => `原始摘录/${f}`),
    ].map((rel) => {
      const abs = path.join(PACK, rel);
      const buf = fs.readFileSync(abs);
      return { file: rel, bytes: buf.length, sha256: sha256(buf) };
    }),
    summary: subjects.map((s) => ({
      subject: s.subject,
      chars2020: s.counts.chars2020,
      chars2025: s.counts.chars2025,
      sentences2020: s.counts.sentences2020,
      sentences2025: s.counts.sentences2025,
      newOrRewrittenCount: s.counts.newOrRewrittenCount,
      removedOrRewrittenCount: s.counts.removedOrRewrittenCount,
      highlights: s.highlights.length,
    })),
  };
  fs.writeFileSync(path.join(OUT_REPORTS, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log('P209_EXAM_ADVICE_BUILD_OK', subjects.map((s) => `${s.subject}:${s.counts.chars2020}->${s.counts.chars2025}`).join(' '));
}

main();
