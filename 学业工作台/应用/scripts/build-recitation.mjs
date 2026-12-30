import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const policyPath = path.join(APP, 'contracts', 'curriculum-policy.json');
const outPath = path.join(APP, 'data', 'recitation-policy.js');
const policy = JSON.parse(fs.readFileSync(policyPath, 'utf8').replace(/^\uFEFF/, ''));
const rec = policy.chineseRecitation || {};
const required = Array.isArray(rec.required) ? rec.required : [];
if (required.length !== 60) throw new Error('语文必背考查篇目应为 60 篇，当前 ' + required.length);
const payload = {
  standard: rec.standard || '',
  examScope: rec.examScope || '',
  note: rec.note || '',
  requiredTotal: 60,
  required: required.map((x) => ({ title: String(x.title || ''), kind: String(x.kind || ''), volume: String(x.volume || '') })),
  recitationSection: Array.isArray(rec.recitationSection) ? rec.recitationSection : [],
  schoolExtra: Array.isArray(rec.schoolExtra) ? rec.schoolExtra : [],
  textbookSync: (Array.isArray(rec.textbookSync) ? rec.textbookSync : []).map((x) => ({ title: String(x.title || ''), kind: String(x.kind || ''), volume: String(x.volume || '') })),
  textbookOther: (Array.isArray(rec.textbookOther) ? rec.textbookOther : []).map((x) => ({ title: String(x.title || ''), kind: String(x.kind || ''), volume: String(x.volume || '') }))
};
const content = '/* 守中致通 · 学业工作台 · 自动生成，勿手改\n   源：contracts/curriculum-policy.json → chineseRecitation\n   生成：scripts/build-recitation.mjs\n*/\nwindow.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["recitation-policy"]={"schema":"workbench/recitation-policy/v1","version":"1.0.0"};\nwindow.WB_RECITATION_POLICY = ' + JSON.stringify(payload, null, 2) + ';\n';
fs.writeFileSync(outPath, content, 'utf8');
console.log('build-recitation：60 篇必背考查清单已同步 ' + outPath);