import { createPaths } from './路径.mjs';
import { loadSources } from './数据/读取.mjs';
import { summarizeCoverage, summarizeQuality } from './数据/统计.mjs';
import { renderNineFaces } from './内容/九面.mjs';
import { renderMethodLibrary } from './内容/考法.mjs';
import { renderPlan } from './内容/计划.mjs';
import { renderCoverage } from './内容/覆盖.mjs';
import { renderPageStyles } from './样式/页面.mjs';
import { renderClientScript } from './浏览器/组合.mjs';
import { renderDocument } from './模板/文档.mjs';
import { buildQualityReview, renderQualityReview } from '../quality-review.mjs';
import { levelOf, summarizeEssence, summarizeLectures, LEVEL_QUIZ } from '../essence.mjs';
import { loadJudgment, loadPhysicsJudgment, loadChemistryJudgment, loadBiologyJudgment, loadEnglishJudgment, loadChineseJudgment } from './应试/判断.mjs';

const EXAM_SOURCE = '盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';

function paperIdOf(pack) {
  if (!pack) return 'SX';
  if (pack.subject === 'WL' || pack.subjectName === '物理') return 'WL';
  if (pack.subject === 'HX' || pack.subjectName === '化学') return 'HX';
  if (pack.subject === 'SW' || pack.subjectName === '生物') return 'SW';
  if (pack.subject === 'YY' || pack.subjectName === '英语') return 'YY';
  if (pack.subject === 'YW' || pack.subjectName === '语文') return 'YW';
  return 'SX';
}

function summarizeJudgment(judgment) {
  const value = judgment || {};
  return {
    enabled: Boolean(value.enabled),
    ok: value.ok !== false,
    reason: value.reason == null ? 'unavailable' : value.reason,
    source: value.source || '',
    sourceSha256: value.sourceSha256 || '',
    schema: value.schema || '',
    version: value.version || '',
    count: value.count || 0,
    typeCount: value.typeCount || 0,
    compositeCount: value.compositeCount || 0,
    linkedCompositeQuestions: value.linkedCompositeQuestions || 0,
    reviewStatus: value.reviewStatus || '',
    modelCount: value.modelCount || 0,
    modelSource: value.modelSource || '',
    modelSourceSha256: value.modelSourceSha256 || '',
    modelSchema: value.modelSchema || '',
    modelVersion: value.modelVersion || '',
    modelLayerCount: value.modelLayerCount || 0,
    modelFamilyCount: value.modelFamilyCount || 0,
    ids: Array.isArray(value.ids) ? value.ids : []
  };
}

async function optionalImport(specifier) {
  try {
    return await import(specifier);
  } catch (error) {
    return null;
  }
}

function summarizeHb016(sample) {
  const value = sample || {};
  return {
    enabled: true,
    ok: value.ok === true,
    reason: value.reason || '',
    formalStatus: value.formalStatus || '',
    sampleId: value.sampleId || '',
    title: value.title || '',
    stage: value.stage || '',
    scope: value.scope || '',
    manifestPath: value.manifestPath || '',
    manifestSha256: value.manifestSha256 || '',
    entry: value.entry || '',
    questionCount: value.questionCount || 0,
    objectiveCount: value.objectiveCount || 0,
    subjectiveCount: value.subjectiveCount || 0,
    totalScore: value.totalScore || 0,
    objectiveScore: value.objectiveScore || 0,
    subjectiveScore: value.subjectiveScore || 0,
    timeLimitSeconds: value.timeLimitSeconds || 0,
    timedMock: value.timedMock === true,
    relearn: value.relearn || null,
    sampleHtmlSha256: value.sampleHtmlSha256 || '',
    assetCount: value.assetCount || 0,
    checks: Object.keys(value.checks || {}).length
  };
}

async function loadExamModule(workspace) {
  const [dataModule, gradeModule, storageModule, viewModule] = await Promise.all([
    optionalImport('./应试/数据.mjs'),
    optionalImport('./应试/判分.mjs'),
    optionalImport('./应试/存储.mjs'),
    optionalImport('./应试/界面.mjs')
  ]);
  const modules = {
    data: Boolean(dataModule),
    grade: Boolean(gradeModule),
    storage: Boolean(storageModule),
    interface: Boolean(viewModule)
  };
  const makeReport = (ok, reason, packs) => {
    const loaded = Array.isArray(packs) ? packs.filter((item) => item && item.ok) : [];
    const primary = loaded[0] || null;
    return {
      enabled: modules.interface,
      ok: Boolean(ok),
      reason: reason || '',
      version: viewModule && viewModule.EXAM_VERSION ? viewModule.EXAM_VERSION : '',
      modules,
      source: EXAM_SOURCE,
      paperCount: loaded.length,
      papers: loaded.map((pack) => ({
        id: paperIdOf(pack),
        subject: pack.subjectName || '',
        source: pack.source,
        questionCount: pack.questionCount,
        objectiveCount: pack.objectiveCount,
        subjectiveCount: pack.subjectiveCount,
        objectiveScore: pack.objectiveScore,
        subjectiveScore: pack.subjectiveScore,
        totalScore: pack.totalScore,
        methodCardCount: pack.methodCardCount || 0,
        materialGroupCount: pack.materialGroupCount || 0,
        checks: Object.keys(pack.checks || {}).length,
        sourceHashes: pack.sourceHashes || {}
      })),
      questionCount: primary ? primary.questionCount : 0,
      objectiveCount: primary ? primary.objectiveCount : 0,
      subjectiveCount: primary ? primary.subjectiveCount : 0,
      objectiveScore: primary ? primary.objectiveScore : 0,
      subjectiveScore: primary ? primary.subjectiveScore : 0,
      totalScore: primary ? primary.totalScore : 0,
      methodCardCount: primary ? primary.methodCardCount : 0,
      sourceHashes: primary ? primary.sourceHashes : {},
      physics: loaded[1] ? {
        source: loaded[1].source,
        questionCount: loaded[1].questionCount,
        objectiveCount: loaded[1].objectiveCount,
        subjectiveCount: loaded[1].subjectiveCount,
        objectiveScore: loaded[1].objectiveScore,
        subjectiveScore: loaded[1].subjectiveScore,
        totalScore: loaded[1].totalScore,
        methodCardCount: loaded[1].methodCardCount || 0,
        checks: Object.keys(loaded[1].checks || {}).length,
        sourceHashes: loaded[1].sourceHashes || {}
      } : null,
      chemistry: loaded[2] ? {
        source: loaded[2].source,
        questionCount: loaded[2].questionCount,
        objectiveCount: loaded[2].objectiveCount,
        subjectiveCount: loaded[2].subjectiveCount,
        objectiveScore: loaded[2].objectiveScore,
        subjectiveScore: loaded[2].subjectiveScore,
        totalScore: loaded[2].totalScore,
        methodCardCount: loaded[2].methodCardCount || 0,
        figureDependentCount: loaded[2].figureDependentCount || 0,
        figureImageCount: loaded[2].figureImageCount || 0,
        checks: Object.keys(loaded[2].checks || {}).length,
        sourceHashes: loaded[2].sourceHashes || {}
      } : null,
      biology: loaded[3] ? {
        source: loaded[3].source,
        questionCount: loaded[3].questionCount,
        objectiveCount: loaded[3].objectiveCount,
        subjectiveCount: loaded[3].subjectiveCount,
        objectiveScore: loaded[3].objectiveScore,
        subjectiveScore: loaded[3].subjectiveScore,
        totalScore: loaded[3].totalScore,
        methodCardCount: loaded[3].methodCardCount || 0,
        figureDependentCount: loaded[3].figureDependentCount || 0,
        figureImageCount: loaded[3].figureImageCount || 0,
        checks: Object.keys(loaded[3].checks || {}).length,
        sourceHashes: loaded[3].sourceHashes || {}
      } : null,
      english: loaded[4] ? {
        source: loaded[4].source,
        questionCount: loaded[4].questionCount,
        objectiveCount: loaded[4].objectiveCount,
        subjectiveCount: loaded[4].subjectiveCount,
        objectiveScore: loaded[4].objectiveScore,
        subjectiveScore: loaded[4].subjectiveScore,
        totalScore: loaded[4].totalScore,
        methodCardCount: loaded[4].methodCardCount || 0,
        materialGroupCount: loaded[4].materialGroupCount || 0,
        checks: Object.keys(loaded[4].checks || {}).length,
        sourceHashes: loaded[4].sourceHashes || {}
      } : null,
      chinese: loaded[5] ? {
        source: loaded[5].source,
        questionCount: loaded[5].questionCount,
        objectiveCount: loaded[5].objectiveCount,
        subjectiveCount: loaded[5].subjectiveCount,
        objectiveScore: loaded[5].objectiveScore,
        subjectiveScore: loaded[5].subjectiveScore,
        totalScore: loaded[5].totalScore,
        methodCardCount: loaded[5].methodCardCount || 0,
        materialGroupCount: loaded[5].materialGroupCount || 0,
        checks: Object.keys(loaded[5].checks || {}).length,
        sourceHashes: loaded[5].sourceHashes || {}
      } : null
    };
  };
  if (!viewModule) {
    return { enabled: false, ok: false, reason: 'M4 界面模块未接入', cardHtml: '', clientHtml: '', css: '', report: makeReport(false, 'M4 界面模块未接入', []) };
  }
  const { renderExamCard, renderExamClient, renderExamStyles } = viewModule;
  const css = typeof renderExamStyles === 'function' ? renderExamStyles() : '';
  const degraded = (reason, packs) => ({
    enabled: true,
    ok: false,
    reason,
    cardHtml: renderExamCard({ packs: [{ ok: false, reason }] }),
    clientHtml: '',
    css,
    report: makeReport(false, reason, packs || [])
  });
  if (!dataModule) return degraded('M1 数据模块未接入');
  let loadedPacks;
  try {
    loadedPacks = typeof dataModule.loadExamPacks === 'function'
      ? dataModule.loadExamPacks(workspace)
      : { ok: false, reason: 'M1 数据模块缺少多卷加载入口', packs: [] };
  } catch (error) {
    loadedPacks = { ok: false, reason: 'M1 读数据异常：' + error.message, packs: [] };
  }
  if (!loadedPacks || !loadedPacks.ok) {
    return degraded(loadedPacks && loadedPacks.reason ? loadedPacks.reason : 'M1 数据闸门未过', loadedPacks && loadedPacks.packs ? loadedPacks.packs : []);
  }
  const packs = loadedPacks.packs;
  const missing = [];
  if (!gradeModule) missing.push('判分');
  if (!storageModule) missing.push('存储');
  if (missing.length) return degraded('缺少模块：' + missing.join('、'), packs);
  try {
    const judgment = loadJudgment(workspace, packs[0]);
    const physicsJudgment = loadPhysicsJudgment(workspace, packs[1]);
    const chemistryJudgment = loadChemistryJudgment(workspace, packs[2]);
    const biologyJudgment = loadBiologyJudgment(workspace, packs[3]);
    const englishJudgment = loadEnglishJudgment(workspace, packs[4]);
    const chineseJudgment = loadChineseJudgment(workspace, packs[5]);
    const judgments = [judgment, physicsJudgment, chemistryJudgment, biologyJudgment, englishJudgment, chineseJudgment];
    let hb016Sample;
    try {
      hb016Sample = typeof dataModule.loadHb016Sample === 'function'
        ? dataModule.loadHb016Sample(workspace)
        : { ok: false, reason: 'M1 数据模块缺少 HB-016 正式样板加载入口' };
    } catch (error) {
      hb016Sample = { ok: false, reason: 'M1 HB-016 正式样板读取异常：' + error.message };
    }
    const clientHtml = renderExamClient({
      packs: packs.map((pack, index) => ({ pack, judgment: judgments[index] || judgment })),
      grade: gradeModule,
      storage: storageModule
    });
    const cardHtml = renderExamCard({ packs, hb016Sample });
    const report = makeReport(true, '', packs);
    report.hb016Sample = summarizeHb016(hb016Sample);
    return { enabled: true, ok: true, reason: '', cardHtml, clientHtml, css, judgment, physicsJudgment, chemistryJudgment, biologyJudgment, englishJudgment, chineseJudgment, hb016Sample, report };
  } catch (error) {
    return degraded('M4 渲染异常：' + error.message, packs);
  }
}

export async function buildPreview(metaUrl) {
  const paths = createPaths(metaUrl);
  const data = await loadSources(paths);
  const coverageStats = summarizeCoverage(data.records);
  const qualityStats = summarizeQuality(data.records);
  const essenceStats = summarizeEssence(data.records);
  const lectureStats = summarizeLectures(data.records);
  const qualityReview = buildQualityReview(data.records, levelOf);
  const qualityReviewHtml = renderQualityReview(qualityReview, data.escapeHtml);
  const plan = renderPlan(data);
  const nineFaces = renderNineFaces(data);
  const methods = renderMethodLibrary({ ...data, coverageStats });
  const coverageHtml = renderCoverage({ coverageStats, qualityStats, qualityReview });
  const examPatch = await loadExamModule(paths.workspace);
  const judgmentReport = summarizeJudgment(examPatch.judgment);
  const physicsJudgmentReport = summarizeJudgment(examPatch.physicsJudgment);
  const chemistryJudgmentReport = summarizeJudgment(examPatch.chemistryJudgment);
  const biologyJudgmentReport = summarizeJudgment(examPatch.biologyJudgment);
  const englishJudgmentReport = summarizeJudgment(examPatch.englishJudgment);
  const chineseJudgmentReport = summarizeJudgment(examPatch.chineseJudgment);
  const cssPage = renderPageStyles() + (examPatch.css || '');
  const js = renderClientScript(LEVEL_QUIZ) + (examPatch.clientHtml || '');
  const context = {
    paths,
    ...data,
    ...plan,
    ...nineFaces,
    ...methods,
    coverageStats,
    qualityStats,
    essenceStats,
    lectureStats,
    qualityReview,
    qualityReviewHtml,
    coverageHtml,
    cssPage,
    js,
    LEVEL_QUIZ,
    examPatch,
    judgmentReport,
    physicsJudgmentReport,
    chemistryJudgmentReport,
    biologyJudgmentReport,
    englishJudgmentReport,
    chineseJudgmentReport,
    examCardHtml: examPatch.cardHtml || ''
  };
  const html = renderDocument(context);
  return { ...context, html };
}
