import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validateJsonSchema } from './schema-lite.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SCHEMA_PATH = path.resolve(HERE, '../schema/question-sample-v2.schema.json');
export const DEFAULT_DATA_PATH = path.resolve(HERE, '../../v37-化学2024整卷schema统一/data/question-sample-v2.json');
export const DEFAULT_ASSETS_DIR = path.resolve(HERE, '../../v37-化学2024整卷schema统一/assets');

export const CANONICAL_QUESTION_KEYS = [
  'question', 'type', 'score', 'stemBlocks', 'options', 'subQuestions',
  'answer', 'selectedChoice', 'answerKind', 'answerBlocks', 'analysisBlocks',
  'answerItems', 'analysisItems', 'missingAnalysisItems', 'analysisGapNote',
  'counts', 'sourceRefs', 'sourceDefects', 'needsHumanReview'
];

export const CANONICAL_SUBQUESTION_KEYS = [
  'no', 'label', 'stemBlocks', 'answerBlocks', 'analysisBlocks',
  'answerMissing', 'analysisMissing', 'counts'
];

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const normText = (s) => s.replace(/\s+/g, ' ').trim();
const stable = (value) => {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stable(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
};
const same = (a, b) => stable(a) === stable(b);
const countImages = (blocks) => (blocks || []).filter((b) => b.type === 'image').length;
const fileNumber = (file) => Number(file.slice(0, 3));

function extractedImages(q) {
  const records = [];
  const addBlock = (b, section, option) => {
    if (b.type === 'image') {
      const rec = {
        question: q.question, file: b.file, width: b.width, height: b.height,
        alt: b.alt, role: b.role, srcLine: b.srcLine, section, source: 'block'
      };
      if (option !== undefined) rec.option = option;
      records.push(rec);
    }
  };
  const walk = (blocks, section, option) => (blocks || []).forEach((b) => addBlock(b, section, option));
  walk(q.stemBlocks, 'stem');
  if (q.options && q.options.kind === 'inline-options') {
    for (const it of q.options.items) walk(it.blocks, 'options', it.label);
  }
  if (q.options && q.options.kind === 'image-table') {
    records.push({
      question: q.question, file: q.options.image, width: q.options.width,
      height: q.options.height, alt: q.options.alt, role: q.options.role,
      srcLine: q.options.srcLine, section: 'options', source: 'options-table'
    });
  }
  walk(q.answerBlocks, 'answer');
  walk(q.analysisBlocks, 'analysis');
  for (const s of q.subQuestions) {
    walk(s.stemBlocks, 'stem');
    walk(s.answerBlocks, 'answer');
    walk(s.analysisBlocks, 'analysis');
  }
  return records;
}

function runSemantic(d, opts, errors, applied) {
  const check = (code, cond, at, msg) => {
    applied.add(code);
    if (!cond) errors.push({ code, path: at, message: msg });
  };

  check('SEM_SCHEMA_SPEC', same(d.schemaSpec.unifiedQuestionKeys, CANONICAL_QUESTION_KEYS), '/schemaSpec/unifiedQuestionKeys', 'unifiedQuestionKeys differs from canonical 19 keys');
  check('SEM_SCHEMA_SPEC', same(d.schemaSpec.subQuestionKeys, CANONICAL_SUBQUESTION_KEYS), '/schemaSpec/subQuestionKeys', 'subQuestionKeys differs from canonical 8 keys');

  const qs = d.questions;
  qs.forEach((q, i) => {
    const at = `/questions/${i}`;
    check('SEM_QUESTION_SEQUENCE', q.question === i + 1, `${at}/question`, `expected question ${i + 1}, got ${q.question}`);
    check('SEM_QUESTION_KEYS', qs.every((x) => same(Object.keys(x), CANONICAL_QUESTION_KEYS)), `${at}`, 'question keys or key order differ from canonical 19 keys');
    const isSingle = q.type === '单选题';
    const isFree = q.type === '简答题';
    check('SEM_QUESTION_TYPE', isSingle || isFree, `${at}/type`, `unexpected type ${q.type}`);
    check('SEM_QUESTION_SCORE', typeof q.score === 'number' && q.score > 0, `${at}/score`, `score must be > 0`);

    if (isSingle) {
      check('SEM_CHOICE_ANSWER_KIND', q.answerKind === 'single-choice', `${at}/answerKind`, 'single-choice question must use answerKind single-choice');
      check('SEM_CHOICE_OPTIONS', q.options !== null, `${at}/options`, 'single-choice question must have options');
      check('SEM_CHOICE_SUBQ_EMPTY', q.subQuestions.length === 0, `${at}/subQuestions`, 'single-choice question must have empty subQuestions');
      check('SEM_CHOICE_ANSWER', typeof q.answer === 'string' && /^[A-D]$/.test(q.answer), `${at}/answer`, `single-choice answer must be A-D, got ${String(q.answer)}`);
      check('SEM_CHOICE_SELECTED', q.selectedChoice === q.answer, `${at}/selectedChoice`, 'selectedChoice must equal answer');
      const ab = q.answerBlocks || [];
      check('SEM_CHOICE_ANSWER_BLOCK', ab.length === 1 && ab[0].type === 'text' && ab[0].text === q.answer, `${at}/answerBlocks`, 'single-choice answerBlocks must be exactly one text block equal to answer');
      check('SEM_CHOICE_ANALYSIS', q.analysisBlocks.length > 0, `${at}/analysisBlocks`, 'single-choice analysisBlocks must not be empty');
      check('SEM_CHOICE_ITEM_LISTS', q.answerItems.length === 0 && q.analysisItems.length === 0 && q.missingAnalysisItems.length === 0, `${at}/answerItems`, 'single-choice item lists must be empty');
      check('SEM_CHOICE_GAP_NOTE', q.analysisGapNote === null, `${at}/analysisGapNote`, 'single-choice analysisGapNote must be null');
      if (q.options && q.options.kind === 'inline-options') {
        const labels = q.options.items.map((it) => it.label);
        check('SEM_CHOICE_INLINE_LABELS', labels.join('') === 'ABCD', `${at}/options/items`, `inline-options labels must be A,B,C,D in order; got ${labels.join('')}`);
        check('SEM_CHOICE_INLINE_BLOCKS', q.options.items.every((it) => it.blocks.length > 0), `${at}/options/items`, 'each inline-option must have at least one block');
      }
    }
    if (isFree) {
      check('SEM_FREE_ANSWER_KIND', q.answerKind === 'reference-answer', `${at}/answerKind`, 'free-response question must use answerKind reference-answer');
      check('SEM_FREE_OPTIONS_NULL', q.options === null, `${at}/options`, 'free-response question must have options null');
      check('SEM_FREE_ANSWER_NULL', q.answer === null && q.selectedChoice === null, `${at}/answer`, 'free-response question must have answer and selectedChoice null');
      check('SEM_FREE_TOP_BLOCKS', q.answerBlocks.length === 0 && q.analysisBlocks.length === 0, `${at}/answerBlocks`, 'free-response top answerBlocks/analysisBlocks must be empty');
      check('SEM_FREE_SUBQ', q.subQuestions.length > 0, `${at}/subQuestions`, 'free-response question must have at least one subQuestion');
      const nos = q.subQuestions.map((s) => s.no);
      const expectedAnswerItems = q.subQuestions.filter((s) => !s.answerMissing).map((s) => s.no);
      const expectedAnalysisItems = q.subQuestions.filter((s) => !s.analysisMissing).map((s) => s.no);
      const expectedMissing = q.subQuestions.filter((s) => s.analysisMissing).map((s) => s.no);
      check('SEM_FREE_ITEM_LISTS', same(q.answerItems, expectedAnswerItems), `${at}/answerItems`, `answerItems ${JSON.stringify(q.answerItems)} != ${JSON.stringify(expectedAnswerItems)}`);
      check('SEM_FREE_ITEM_LISTS', same(q.analysisItems, expectedAnalysisItems), `${at}/analysisItems`, `analysisItems ${JSON.stringify(q.analysisItems)} != ${JSON.stringify(expectedAnalysisItems)}`);
      check('SEM_MISSING_ANALYSIS_ITEMS', same(q.missingAnalysisItems, expectedMissing), `${at}/missingAnalysisItems`, `missingAnalysisItems ${JSON.stringify(q.missingAnalysisItems)} != ${JSON.stringify(expectedMissing)}`);
      check('SEM_SUBQ_NO_SEQUENCE', same(nos, q.subQuestions.map((_, idx) => idx + 1)), `${at}/subQuestions`, `subQuestion nos must be 1..N; got ${nos.join(',')}`);
      q.subQuestions.forEach((s, si) => {
        const sat = `${at}/subQuestions/${si}`;
        check('SEM_SUBQ_KEYS', same(Object.keys(s), CANONICAL_SUBQUESTION_KEYS), `${sat}`, 'subQuestion keys or key order differ from canonical 8 keys');
        check('SEM_SUBQ_LABEL', s.label === `（${s.no}）`, `${sat}/label`, `label must be （${s.no}）, got ${JSON.stringify(s.label)}`);
        check('SEM_SUBQ_ANSWER_FLAG', s.answerMissing === (s.answerBlocks.length === 0), `${sat}/answerMissing`, 'answerMissing must equal (answerBlocks.length === 0)');
        check('SEM_SUBQ_ANALYSIS_FLAG', s.analysisMissing === (s.analysisBlocks.length === 0), `${sat}/analysisMissing`, 'analysisMissing must equal (analysisBlocks.length === 0)');
        check('SEM_SUBQ_STEM', s.stemBlocks.length > 0, `${sat}/stemBlocks`, 'subQuestion stemBlocks must not be empty');
        const exp = {
          stem: countImages(s.stemBlocks),
          answer: countImages(s.answerBlocks),
          analysis: countImages(s.analysisBlocks)
        };
        exp.total = exp.stem + exp.answer + exp.analysis;
        check('SEM_SUBQ_COUNTS', same(s.counts, exp), `${sat}/counts`, `stored ${JSON.stringify(s.counts)} != recomputed ${JSON.stringify(exp)}`);
      });
    }

    const subStem = q.subQuestions.reduce((a, s) => a + countImages(s.stemBlocks), 0);
    const subAnswer = q.subQuestions.reduce((a, s) => a + countImages(s.answerBlocks), 0);
    const subAnalysis = q.subQuestions.reduce((a, s) => a + countImages(s.analysisBlocks), 0);
    const optionImages = q.options === null ? 0
      : q.options.kind === 'image-table' ? 1
        : q.options.items.reduce((a, it) => a + countImages(it.blocks), 0);
    const expTop = {
      stem: countImages(q.stemBlocks) + subStem,
      options: optionImages,
      answer: countImages(q.answerBlocks) + subAnswer,
      analysis: countImages(q.analysisBlocks) + subAnalysis
    };
    expTop.total = expTop.stem + expTop.options + expTop.answer + expTop.analysis;
    check('SEM_COUNTS_MISMATCH', same(q.counts, expTop), `${at}/counts`, `stored ${JSON.stringify(q.counts)} != recomputed ${JSON.stringify(expTop)}`);
  });

  const singles = qs.filter((q) => q.type === '单选题');
  const frees = qs.filter((q) => q.type === '简答题');
  check('SEM_PAPER_COUNTS', d.paper.questionCount === qs.length, '/paper/questionCount', `paper.questionCount ${d.paper.questionCount} != ${qs.length}`);
  check('SEM_PAPER_COUNTS', d.paper.choiceCount === singles.length, '/paper/choiceCount', `choiceCount ${d.paper.choiceCount} != ${singles.length}`);
  check('SEM_PAPER_COUNTS', d.paper.freeCount === frees.length, '/paper/freeCount', `freeCount ${d.paper.freeCount} != ${frees.length}`);
  check('SEM_PAPER_SCORE', d.paper.totalScore === qs.reduce((a, q) => a + q.score, 0), '/paper/totalScore', 'paper.totalScore != sum of question scores');
  check('SEM_PAPER_SCORE', d.paper.scoreBreakdown.choice === singles.reduce((a, q) => a + q.score, 0), '/paper/scoreBreakdown/choice', 'scoreBreakdown.choice mismatch');
  check('SEM_PAPER_SCORE', d.paper.scoreBreakdown.free === frees.reduce((a, q) => a + q.score, 0), '/paper/scoreBreakdown/free', 'scoreBreakdown.free mismatch');
  const byQ = Object.fromEntries(qs.map((q) => [`Q${q.question}`, q.score]));
  check('SEM_PAPER_SCORE', same(d.paper.scoreBreakdown.byQuestion, byQ), '/paper/scoreBreakdown/byQuestion', 'scoreBreakdown.byQuestion mismatch');
  check('SEM_SOURCE_QUESTIONS', same(d.source.questionNumbers, qs.map((q) => q.question)), '/source/questionNumbers', 'source.questionNumbers mismatch');

  const sections = d.paperSections;
  check('SEM_PAPER_SECTIONS', sections.every((s, i) => s.afterQuestion >= 0 && s.beforeQuestion <= qs.length && s.afterQuestion < s.beforeQuestion && (i === 0 || sections[i - 1].afterQuestion < s.afterQuestion)), '/paperSections', 'paperSections boundaries must be ordered and within question range');

  const mergeQuestionNos = [];
  for (let i = 0; i < d.mergeSources.length; i += 1) mergeQuestionNos.push(...d.mergeSources[i].questions);
  check('SEM_MERGE_SOURCES', same([...mergeQuestionNos].sort((a, b) => a - b), qs.map((q) => q.question)), '/mergeSources', 'mergeSources.questions must be disjoint and cover all questions');
  check('SEM_MERGE_SOURCES', d.mergeSources.reduce((a, m) => a + m.images, 0) === d.imageInventory.length, '/mergeSources', 'mergeSources images sum != imageInventory length');

  const inv = d.imageInventory;
  const invByFile = new Map();
  let invOrderOk = true;
  inv.forEach((item, i) => {
    const at = `/imageInventory/${i}`;
    if (invByFile.has(item.file)) check('SEM_IMAGE_INVENTORY_DUPLICATE', false, at, `duplicate inventory file ${item.file}`);
    invByFile.set(item.file, item);
    if (fileNumber(item.file) !== i + 1) invOrderOk = false;
  });
  check('SEM_IMAGE_INVENTORY_DUPLICATE', invByFile.size === inv.length, '/imageInventory', 'imageInventory files must be unique');
  check('SEM_IMAGE_INVENTORY_ORDER', invOrderOk, '/imageInventory', 'imageInventory files must be ordered 001..N without gaps');

  const allExtracted = [];
  qs.forEach((q, qi) => {
    const recs = extractedImages(q);
    allExtracted.push(...recs);
    const at = `/questions/${qi}`;
    const files = recs.map((r) => r.file).sort();
    const refFiles = q.sourceRefs.images.map((r) => r.file).sort();
    check('SEM_SOURCE_REFS_IMAGES', same(files, refFiles), `${at}/sourceRefs/images`, 'sourceRefs.images file set differs from question image blocks');
    check('SEM_SOURCE_REFS_IMAGES', q.sourceRefs.images.length === q.counts.total, `${at}/sourceRefs/images`, `sourceRefs.images length ${q.sourceRefs.images.length} != counts.total ${q.counts.total}`);
    for (const ref of q.sourceRefs.images) {
      const found = invByFile.get(ref.file);
      check('SEM_SOURCE_REFS_IMAGES', !!found, `${at}/sourceRefs/images`, `unknown sourceRefs image ${ref.file}`);
      if (!found) continue;
      const refMatched = found.question === q.question && found.section === ref.section && found.srcLine === ref.line
        && (ref.option === undefined || ref.option === found.option);
      check('SEM_SOURCE_REFS_IMAGES', refMatched, `${at}/sourceRefs/images`, `sourceRefs metadata differs from inventory for ${ref.file}`);
    }
    for (const rec of recs) {
      const found = invByFile.get(rec.file);
      check('SEM_IMAGE_INVENTORY_REF', !!found, `${at}`, `image ${rec.file} missing in imageInventory`);
      if (!found) continue;
      const matched = found.question === rec.question && found.width === rec.width && found.height === rec.height
        && found.alt === rec.alt && found.role === rec.role && found.srcLine === rec.srcLine
        && found.option === rec.option;
      check('SEM_IMAGE_INVENTORY_REF', matched, `${at}`, `image ${rec.file} metadata differs from imageInventory`);
    }
  });
  check('SEM_IMAGE_INVENTORY_REF', allExtracted.length === inv.length, '/imageInventory', `question image references ${allExtracted.length} != imageInventory ${inv.length}`);
  check('SEM_IMAGE_INVENTORY_REF', new Set(allExtracted.map((r) => r.file)).size === allExtracted.length, '/imageInventory', 'an image file is referenced more than once by questions');

  const texts = { blocks: 0, chars: 0, labels: 0, labelChars: 0 };
  const addText = (blocks) => {
    for (const b of blocks || []) {
      if (b.type === 'text') {
        texts.blocks += 1;
        texts.chars += normText(b.text).length;
      }
    }
  };
  for (const q of qs) {
    addText(q.stemBlocks);
    if (q.options && q.options.kind === 'inline-options') q.options.items.forEach((it) => addText(it.blocks));
    addText(q.answerBlocks);
    addText(q.analysisBlocks);
    for (const s of q.subQuestions) {
      texts.labels += 1;
      texts.labelChars += normText(s.label).length;
      addText(s.stemBlocks);
      addText(s.answerBlocks);
      addText(s.analysisBlocks);
    }
  }
  const statsFails = [];
  const statCheck = (key, cond, detail) => { applied.add('SEM_STATS_MISMATCH'); if (!cond) statsFails.push(`${key}: ${detail}`); };
  statCheck('questions', d.stats.questions === qs.length, `${d.stats.questions} != ${qs.length}`);
  statCheck('images', d.stats.images === inv.length, `${d.stats.images} != ${inv.length}`);
  statCheck('imageBytes', d.stats.imageBytes === inv.reduce((a, x) => a + x.bytes, 0), 'sum bytes mismatch');
  statCheck('jpgImages', d.stats.jpgImages === inv.filter((x) => /\.jpg$/.test(x.file)).length, 'jpg count mismatch');
  statCheck('gifImages', d.stats.gifImages === inv.filter((x) => /\.gif$/.test(x.file)).length, 'gif count mismatch');
  const subTotal = qs.reduce((a, q) => a + q.subQuestions.length, 0);
  const withSub = Object.fromEntries(qs.filter((q) => q.subQuestions.length > 0).map((q) => [`Q${q.question}`, q.subQuestions.length]));
  statCheck('subQuestionsTotal', d.stats.subQuestionsTotal === subTotal, `${d.stats.subQuestionsTotal} != ${subTotal}`);
  statCheck('questionsWithSubQuestions', d.stats.questionsWithSubQuestions === Object.keys(withSub).length, 'count mismatch');
  statCheck('subQuestionsByQuestion', same(d.stats.subQuestionsByQuestion, withSub), 'map mismatch');
  statCheck('textBlocks', d.stats.textBlocks === texts.blocks, `${d.stats.textBlocks} != ${texts.blocks}`);
  statCheck('textLabels', d.stats.textLabels === texts.labels, `${d.stats.textLabels} != ${texts.labels}`);
  statCheck('textCharsBlocks', d.stats.textCharsBlocks === texts.chars, `${d.stats.textCharsBlocks} != ${texts.chars}`);
  statCheck('textLabelChars', d.stats.textLabelChars === texts.labelChars, `${d.stats.textLabelChars} != ${texts.labelChars}`);
  statCheck('textChars', d.stats.textChars === texts.chars + texts.labelChars, 'textChars != blocks+labels');
  statCheck('textCharsDeltaFromLegacy', d.stats.textCharsDeltaFromLegacy === d.stats.textChars - d.stats.legacyV36TextChars, 'delta mismatch');
  const roleCounts = {};
  for (const x of inv) roleCounts[x.role] = (roleCounts[x.role] || 0) + 1;
  statCheck('roleCounts', same(d.stats.roleCounts, roleCounts), 'roleCounts mismatch');
  for (const f of statsFails) errors.push({ code: 'SEM_STATS_MISMATCH', path: '/stats', message: f });

  const allDefects = [...d.sourceDefects, ...qs.flatMap((q) => q.sourceDefects)];
  check('SEM_DEFECT_ID_DUPLICATE', new Set(allDefects.map((x) => x.id)).size === allDefects.length, '/sourceDefects', 'defect IDs must be globally unique');
  check('SEM_STATS_MISMATCH', d.stats.sourceDefectsTotal === allDefects.length, '/stats/sourceDefectsTotal', 'sourceDefectsTotal mismatch');
  check('SEM_STATS_MISMATCH', d.stats.sourceDefectsPaperLevel === d.sourceDefects.length, '/stats/sourceDefectsPaperLevel', 'sourceDefectsPaperLevel mismatch');
  check('SEM_STATS_MISMATCH', d.stats.sourceDefectsQuestionLevel === qs.reduce((a, q) => a + q.sourceDefects.length, 0), '/stats/sourceDefectsQuestionLevel', 'sourceDefectsQuestionLevel mismatch');

  const reviews = [];
  qs.forEach((q, qi) => q.needsHumanReview.forEach((r, ri) => reviews.push({ q, qi, ri, r })));
  const singlesR = reviews.filter((x) => !x.r.files);
  const groupsR = reviews.filter((x) => x.r.files);
  const covered = new Set();
  const reviewSeen = new Set();
  for (const { q, r } of reviews) {
    if (r.files) {
      check('SEM_REVIEW_COUNT', r.count === r.files.length, `/questions/${q.question}/needsHumanReview`, `review group count ${r.count} != files ${r.files.length}`);
      for (const f of r.files) {
        check('SEM_REVIEW_FILE', invByFile.has(f) && invByFile.get(f).question === q.question, `/questions/${q.question}/needsHumanReview`, `review group file ${f} missing or belongs to another question`);
        check('SEM_REVIEW_DUPLICATE', !reviewSeen.has(f), `/questions/${q.question}/needsHumanReview`, `review file ${f} listed more than once`);
        reviewSeen.add(f);
        covered.add(f);
      }
    } else {
      check('SEM_REVIEW_FILE', invByFile.has(r.file) && invByFile.get(r.file).question === q.question, `/questions/${q.question}/needsHumanReview`, `review file ${r.file} missing or belongs to another question`);
      check('SEM_REVIEW_DUPLICATE', !reviewSeen.has(r.file), `/questions/${q.question}/needsHumanReview`, `review file ${r.file} listed more than once`);
      reviewSeen.add(r.file);
      covered.add(r.file);
    }
  }
  const uncovered = inv.map((x) => x.file).filter((f) => !covered.has(f));
  check('SEM_STATS_MISMATCH', d.stats.needsHumanReviewEntries === reviews.length, '/stats/needsHumanReviewEntries', 'review entries mismatch');
  check('SEM_STATS_MISMATCH', d.stats.needsHumanReviewSingles === singlesR.length, '/stats/needsHumanReviewSingles', 'review singles mismatch');
  check('SEM_STATS_MISMATCH', d.stats.needsHumanReviewGroups === groupsR.length, '/stats/needsHumanReviewGroups', 'review groups mismatch');
  check('SEM_STATS_MISMATCH', d.stats.needsHumanReviewGroupFiles === groupsR.reduce((a, x) => a + x.r.files.length, 0), '/stats/needsHumanReviewGroupFiles', 'review group files mismatch');
  check('SEM_STATS_MISMATCH', d.stats.needsHumanReviewCoveredImages === covered.size, '/stats/needsHumanReviewCoveredImages', 'covered images mismatch');
  check('SEM_STATS_MISMATCH', same(d.stats.needsHumanReviewUncoveredImages, uncovered), '/stats/needsHumanReviewUncoveredImages', 'uncovered images mismatch');

  if (opts.assetsDir) {
    const dir = opts.assetsDir;
    let assetSetOk = true;
    let assetExists = true;
    let assetBytes = true;
    let assetHash = true;
    if (!fs.existsSync(dir)) {
      errors.push({ code: 'SEM_ASSET_MISSING', path: dir, message: 'assetsDir does not exist' });
      applied.add('SEM_ASSET_MISSING');
      return;
    }
    const diskFiles = fs.readdirSync(dir).filter((f) => fs.statSync(path.join(dir, f)).isFile()).sort();
    const invFiles = inv.map((x) => x.file).sort();
    if (!same(diskFiles, invFiles)) {
      assetSetOk = false;
      const missing = invFiles.filter((f) => !diskFiles.includes(f));
      const extra = diskFiles.filter((f) => !invFiles.includes(f));
      errors.push({ code: 'SEM_ASSET_SET', path: dir, message: `asset file set mismatch; missing=${missing.join(',') || '-'} extra=${extra.join(',') || '-'}` });
    }
    applied.add('SEM_ASSET_SET');
    if (!assetSetOk) return;
    for (const item of inv) {
      const buf = fs.readFileSync(path.join(dir, item.file));
      if (buf.length !== item.bytes) {
        assetBytes = false;
        errors.push({ code: 'SEM_ASSET_BYTES', path: `/imageInventory/${item.file}`, message: `bytes ${buf.length} != ${item.bytes}` });
      }
      if (sha256(buf) !== item.sha256) {
        assetHash = false;
        errors.push({ code: 'SEM_ASSET_SHA256', path: `/imageInventory/${item.file}`, message: 'sha256 mismatch' });
      }
    }
    applied.add('SEM_ASSET_BYTES');
    applied.add('SEM_ASSET_SHA256');
    if (assetBytes && assetHash && assetSetOk) {
      // all assets verified
    }
  }
}

export function validateSample(data, opts = {}) {
  const schema = opts.schema || JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  const structural = validateJsonSchema(schema, data);
  const errors = [...structural];
  const applied = new Set(structural.length === 0 ? [] : []);
  let semanticRan = false;
  if (structural.length === 0) {
    semanticRan = true;
    runSemantic(data, opts, errors, applied);
  }
  return {
    ok: errors.length === 0,
    schemaPath: opts.schema ? null : path.relative(process.cwd(), SCHEMA_PATH).replaceAll('\\', '/'),
    structuralErrorCount: structural.length,
    semanticErrorCount: errors.length - structural.length,
    errorCount: errors.length,
    errors,
    semanticRan,
    rulesApplied: [...applied].sort(),
    summary: structural.length === 0 ? {
      questions: data.questions.length,
      singleChoice: data.questions.filter((q) => q.type === '单选题').length,
      freeResponse: data.questions.filter((q) => q.type === '简答题').length,
      subQuestions: data.questions.reduce((a, q) => a + q.subQuestions.length, 0),
      images: data.imageInventory.length,
      totalScore: data.paper.totalScore,
      countsTotal: data.questions.reduce((a, q) => a + q.counts.total, 0),
      defects: data.stats.sourceDefectsTotal,
      reviewEntries: data.stats.needsHumanReviewEntries,
      reviewCoveredImages: data.stats.needsHumanReviewCoveredImages,
      uncoveredImages: data.stats.needsHumanReviewUncoveredImages.length
    } : null
  };
}

function main() {
  const args = process.argv.slice(2);
  let dataPath = DEFAULT_DATA_PATH;
  let assetsDir = null;
  let asJson = false;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--data') dataPath = path.resolve(args[++i]);
    else if (args[i] === '--assets') assetsDir = path.resolve(args[++i]);
    else if (args[i] === '--json') asJson = true;
  }
  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  const result = validateSample(data, { assetsDir });
  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`P209_QUESTION_SAMPLE_VALIDATE ${result.ok ? 'PASS' : 'FAIL'} errors=${result.errorCount} structural=${result.structuralErrorCount} semantic=${result.semanticErrorCount}`);
    if (result.summary) console.log(`summary questions=${result.summary.questions} subQuestions=${result.summary.subQuestions} images=${result.summary.images} score=${result.summary.totalScore} defects=${result.summary.defects} review=${result.summary.reviewEntries}/${result.summary.reviewCoveredImages}`);
    for (const e of result.errors.slice(0, 30)) console.log(`[${e.code}] ${e.path} ${e.message}`);
    if (result.errors.length > 30) console.log(`... ${result.errors.length - 30} more`);
  }
  process.exit(result.ok ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
