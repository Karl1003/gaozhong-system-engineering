// P-206 · 抽取器 v0.2 候选 全量 825 条只读复演（只写本目录 v02-report.json；不落全量数据）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EXTRACTOR_VERSION, SCHEMA_ID, LONG_SLICE_THRESHOLD, listPopulation, hashSourceFiles,
  extractFieldsV02, extractRawV02, splitLongText, validateFields, listSourceFiles
} from './pipeline-v0.2.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = path.resolve(HERE, '../../../../../..');
const REPORT_PATH = path.join(HERE, 'v02-report.json');
const PREV_REPORT = path.resolve(HERE, '../P206-825全量预演/rehearsal-report.json');
const PILOT_V01 = path.resolve(HERE, '../P206首棒-100卡试点/pilot-100.draft.json');
const SLICE_FIELDS = ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples'];
const FIELD_LABELS = { angles: '考察角度', steps: '解题步骤', template: '模板', pitfalls: '易错', motherQuestions: '母题', examples: '示例' };

function main() {
  const before = hashSourceFiles(WS);
  const pop = listPopulation(WS);
  const stats = { stepsMissing: 0, stepsSingle: 0, pitfallsMissing: 0, motherMissing: 0, examplesMissing: 0, noKeyStepPhrase: 0, noCommonPitfallPhrase: 0, noQuote: 0, longSlice: 0 };
  const bySubject = {};
  const gateFailures = [];
  const extractionFailures = [];
  const emptyWithoutReason = [];
  const templateAnomalies = [];
  const templateHist = {};
  const stepsHist = {};
  const fieldStats = {};
  for (const f of SLICE_FIELDS) fieldStats[f] = { count: 0, maxLen: 0, over120: 0 };
  const longSliceSlices = [];
  const resplitItems = [];
  const missingIds = { steps: [], pitfalls: [], mother: [], examples: [] };
  let gatePass = 0;
  let maxSlice = null;
  const allSlices = [];

  for (const x of pop) {
    const c = x.card;
    const g = c.gsrc || {};
    const ga = String(g.gaokao ?? '');
    bySubject[x.subject] = (bySubject[x.subject] || 0) + 1;
    let fields;
    try {
      fields = extractFieldsV02(ga);
    } catch (e) {
      extractionFailures.push({ cardId: c.id, error: String(e && e.message || e) });
      continue;
    }
    const raw = extractRawV02(ga);
    for (const k of SLICE_FIELDS) {
      for (const s of raw[k] || []) {
        if (s.text.length > LONG_SLICE_THRESHOLD) {
          const pieces = splitLongText(s.text, LONG_SLICE_THRESHOLD);
          resplitItems.push({
            cardId: c.id, subject: x.subject, field: k, beforeLen: s.text.length,
            beforePreview: s.text.slice(0, 60),
            after: pieces.map((p) => ({ len: p.text.length, longSlice: p.longSlice === true })),
            afterMaxLen: Math.max(...pieces.map((p) => p.text.length))
          });
        }
      }
    }
    const noKey = !ga.includes('关键一步是');
    const noPit = !ga.includes('常见易错是');
    const noQuote = !ga.includes('「') && !ga.includes('“');
    if (noKey) stats.noKeyStepPhrase += 1;
    if (noPit) stats.noCommonPitfallPhrase += 1;
    if (noQuote) stats.noQuote += 1;
    if (!fields.steps.length) { stats.stepsMissing += 1; missingIds.steps.push(c.id); }
    if (fields.steps.length === 1) stats.stepsSingle += 1;
    if (!fields.pitfalls.length) { stats.pitfallsMissing += 1; missingIds.pitfalls.push(c.id); }
    if (!fields.motherQuestions.length) { stats.motherMissing += 1; missingIds.mother.push(c.id); }
    if (!fields.examples.length) { stats.examplesMissing += 1; missingIds.examples.push(c.id); }
    stepsHist[fields.steps.length] = (stepsHist[fields.steps.length] || 0) + 1;
    if (!fields.steps.length) templateHist['null'] = (templateHist['null'] || 0) + 1;
    else templateHist[fields.template.parts.length] = (templateHist[fields.template.parts.length] || 0) + 1;

    const fails = validateFields(fields, ga, g, LONG_SLICE_THRESHOLD);
    if (fields.template && Array.isArray(fields.template.parts)) {
      if (fields.template.parts.length !== fields.steps.length || fields.template.parts.length === 0) {
        templateAnomalies.push({ cardId: c.id, parts: fields.template.parts.length, steps: fields.steps.length });
      }
    }
    if (fails.length) gateFailures.push({ cardId: c.id, subject: x.subject, boardId: x.boardId, fails });
    else gatePass += 1;

    for (const k of SLICE_FIELDS) {
      for (const s of fields[k] || []) {
        const len = s.text.length;
        fieldStats[k].count += 1;
        if (len > fieldStats[k].maxLen) fieldStats[k].maxLen = len;
        if (len > LONG_SLICE_THRESHOLD) fieldStats[k].over120 += 1;
        if (s.longSlice) { stats.longSlice += 1; longSliceSlices.push({ cardId: c.id, field: k, length: len }); }
        if (!maxSlice || len > maxSlice.length) maxSlice = { cardId: c.id, subject: x.subject, field: FIELD_LABELS[k], fieldKey: k, length: len, preview: s.text.slice(0, 80) };
        allSlices.push({ cardId: c.id, field: k, len });
      }
    }
    // 空字段无 reason 检查
    for (const [k, reasonKey] of [['steps', 'stepsMissingReason'], ['pitfalls', 'pitfallsMissingReason'], ['motherQuestions', 'motherQuestionsMissingReason'], ['examples', 'examplesMissingReason']]) {
      if (!(fields[k] || []).length && !(typeof fields[reasonKey] === 'string' && fields[reasonKey].length >= 4)) {
        emptyWithoutReason.push({ cardId: c.id, field: k });
      }
    }
  }
  const after = hashSourceFiles(WS);
  const unchanged = JSON.stringify(before) === JSON.stringify(after);
  let matchesPilotSnapshot = null;
  try {
    const pv1 = JSON.parse(fs.readFileSync(PILOT_V01, 'utf8'));
    matchesPilotSnapshot = JSON.stringify(pv1.meta?.sourceHashesBefore) === JSON.stringify(before);
  } catch { matchesPilotSnapshot = null; }
  let v01Baseline = null;
  try {
    const r1 = JSON.parse(fs.readFileSync(PREV_REPORT, 'utf8'));
    v01Baseline = {
      gatePass: r1.totals.gatePass, gateFail: r1.totals.gateFail,
      over120SliceCount: r1.slices.over120.sliceCount, over120CardCount: r1.slices.over120.cardCount,
      maxSliceLen: r1.slices.maxSlice?.length ?? null, templateAnomalies: r1.exceptions.templateAnomalies.length,
      stats: r1.totals.stats
    };
  } catch { v01Baseline = null; }

  const over120Cards = new Set(allSlices.filter((s) => s.len > LONG_SLICE_THRESHOLD).map((s) => s.cardId));
  const allPass = gatePass === pop.length && gateFailures.length === 0 && extractionFailures.length === 0 && emptyWithoutReason.length === 0 && templateAnomalies.length === 0 && stats.longSlice === 0;

  const report = {
    schema: 'shouzhong/p206/rehearsal-v02/v0.1',
    meta: {
      project: 'P-206',
      title: '825 条 gsrc.gaokao 抽取器 v0.2 候选 全量只读复演报告',
      date: '2026-12-29',
      extractorVersion: EXTRACTOR_VERSION,
      schemaId: SCHEMA_ID,
      rules: [
        '规则①：splitTop 仅当括号/引号在当前串内成对配平时计入深度（修 SX-GN-023 `(0,1]`）',
        '规则②：抽取后 >120 字切片按顶层「，；」切、仍超再按顶层「、」切（每片原文逐字子串）；仍超 120 才标 longSlice:true，不硬截'
      ],
      sourceFiles: listSourceFiles(WS).length,
      sourceHashesBefore: before,
      sourceHashesAfter: after,
      sourceHashesUnchanged: unchanged,
      matchesPilotSnapshot,
      threshold: LONG_SLICE_THRESHOLD,
      v01Baseline,
      selfCheck: {
        pilotV02ItemsDiffVsV01: (() => {
          try {
            const p1 = JSON.parse(fs.readFileSync(PILOT_V01, 'utf8'));
            const p2 = JSON.parse(fs.readFileSync(path.join(HERE, 'pilot-100.v0.2.draft.json'), 'utf8'));
            if (p1.items.length !== p2.items.length) return -1;
            let d = 0;
            for (let i = 0; i < p1.items.length; i++) if (JSON.stringify(p1.items[i]) !== JSON.stringify(p2.items[i])) d += 1;
            return d;
          } catch { return null; }
        })()
      }
    },
    totals: {
      gaokaoOver150: pop.length,
      bySubject,
      gatePass,
      gateFail: gateFailures.length,
      extractionFailures: extractionFailures.length,
      emptyWithoutReason: emptyWithoutReason.length,
      stats
    },
    slices: {
      totalSlices: allSlices.length,
      fieldStats,
      maxSlice,
      threshold: LONG_SLICE_THRESHOLD,
      over120: { sliceCount: allSlices.filter((s) => s.len > LONG_SLICE_THRESHOLD).length, cardCount: over120Cards.size, byField: Object.fromEntries(Object.entries(fieldStats).map(([k, v]) => [k, v.over120])) },
      resplit: {
        rule: '抽取层对 >120 字切片按顶层「，,；;」切分；仍 >120 再按顶层「、」切分；每片为原文逐字子串；仍超才标 longSlice:true（不硬截）',
        rawSlicesOver120: resplitItems.length,
        cardCount: new Set(resplitItems.map((i) => i.cardId)).size,
        afterMaxLen: resplitItems.length ? Math.max(...resplitItems.map((i) => i.afterMaxLen)) : 0,
        afterOver120: resplitItems.reduce((n, i) => n + i.after.filter((a) => a.len > LONG_SLICE_THRESHOLD).length, 0),
        items: resplitItems
      },
      longSlice: { count: stats.longSlice, list: longSliceSlices }
    },
    templates: { histogram: templateHist, anomalies: templateAnomalies, stepsHistogram: stepsHist },
    exceptions: {
      extractionFailures,
      gateFailures,
      emptyWithoutReason,
      templateAnomalies,
      longSliceSlices,
      missingFields: {
        steps: missingIds.steps.length,
        pitfalls: missingIds.pitfalls.length,
        motherQuestions: missingIds.mother.length,
        examples: missingIds.examples.length,
        stepsIds: missingIds.steps,
        pitfallsIds: missingIds.pitfalls,
        motherQuestionsIds: missingIds.mother,
        examplesIdsSample: missingIds.examples.slice(0, 20)
      }
    },
    verdict: {
      all825PassGate: allPass,
      canExpandToAll825: allPass,
      summary: allPass
        ? `v0.2 候选 825/825 全过门禁：gateFail=0、超 120 切片=0、longSlice=0、模板异常=0、缺失字段均有 reason；最大切片 ${maxSlice ? maxSlice.length : '-'} 字（${maxSlice ? maxSlice.cardId : '-'}）`
        : `未全过：gateFail=${gateFailures.length}，需修正`
    }
  };
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log('rehearse-v02: total=' + pop.length + ' gatePass=' + gatePass + ' gateFail=' + gateFailures.length + ' emptyWithoutReason=' + emptyWithoutReason.length + ' extractionFailures=' + extractionFailures.length);
  console.log('bySubject=' + JSON.stringify(bySubject));
  console.log('stats=' + JSON.stringify(stats));
  console.log('slices total=' + allSlices.length + ' max=' + (maxSlice ? maxSlice.length + ' (' + maxSlice.cardId + '/' + maxSlice.fieldKey + ')' : 'n/a') + ' over120=' + report.slices.over120.sliceCount + ' longSlice=' + stats.longSlice);
  console.log('templateHistogram=' + JSON.stringify(templateHist) + ' anomalies=' + templateAnomalies.length);
  console.log('sourceHashesUnchanged=' + unchanged + ' matchesPilotSnapshot=' + matchesPilotSnapshot + ' sourceFiles=' + Object.keys(before).length);
  console.log('wrote ' + path.basename(REPORT_PATH) + ' bytes=' + fs.statSync(REPORT_PATH).size);
}

main();