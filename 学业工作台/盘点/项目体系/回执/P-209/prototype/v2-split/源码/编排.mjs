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
import { loadJudgment } from './应试/判断.mjs';

const EXAM_SOURCE = '盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';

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
  const makeReport = (ok, reason, pack) => {
    const loaded = pack && pack.ok ? pack : null;
    return {
      enabled: modules.interface,
      ok: Boolean(ok),
      reason: reason || '',
      version: viewModule && viewModule.EXAM_VERSION ? viewModule.EXAM_VERSION : '',
      modules,
      source: EXAM_SOURCE,
      questionCount: loaded ? loaded.questionCount : 0,
      objectiveCount: loaded ? loaded.objectiveCount : 0,
      subjectiveCount: loaded ? loaded.subjectiveCount : 0,
      objectiveScore: loaded ? loaded.objectiveScore : 0,
      subjectiveScore: loaded ? loaded.subjectiveScore : 0,
      totalScore: loaded ? loaded.totalScore : 0,
      methodCardCount: loaded ? loaded.methodCardCount : 0,
      sourceHashes: loaded ? loaded.sourceHashes : {}
    };
  };
  if (!viewModule) {
    return { enabled: false, ok: false, reason: 'M4 界面模块未接入', cardHtml: '', clientHtml: '', css: '', report: makeReport(false, 'M4 界面模块未接入', null) };
  }
  const { renderExamCard, renderExamClient, renderExamStyles } = viewModule;
  const css = typeof renderExamStyles === 'function' ? renderExamStyles() : '';
  const degraded = (reason, pack) => ({
    enabled: true,
    ok: false,
    reason,
    cardHtml: renderExamCard({ pack: { ok: false, reason } }),
    clientHtml: '',
    css,
    report: makeReport(false, reason, pack || null)
  });
  if (!dataModule) return degraded('M1 数据模块未接入');
  let pack;
  try {
    pack = dataModule.loadExamPack(workspace);
  } catch (error) {
    pack = { ok: false, reason: 'M1 读数据异常：' + error.message };
  }
  if (!pack || !pack.ok) return degraded(pack && pack.reason ? pack.reason : 'M1 数据闸门未过');
  const missing = [];
  if (!gradeModule) missing.push('判分');
  if (!storageModule) missing.push('存储');
  if (missing.length) return degraded('缺少模块：' + missing.join('、'), pack);
  try {
    const judgment = loadJudgment(workspace, pack);
    const clientHtml = renderExamClient({ pack, grade: gradeModule, storage: storageModule, judgment });
    const cardHtml = renderExamCard({ pack });
    return { enabled: true, ok: true, reason: '', cardHtml, clientHtml, css, judgment, report: makeReport(true, '', pack) };
  } catch (error) {
    return degraded('M4 渲染异常：' + error.message, pack);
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
    examCardHtml: examPatch.cardHtml || ''
  };
  const html = renderDocument(context);
  return { ...context, html };
}
