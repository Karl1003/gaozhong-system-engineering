import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
export const SCHEMA = 'shouzhong/p200/p209-v2split-patch-precheck/v0.1';
const FORMAL = '回执/P-209/prototype/v2-split';
const V8_REL = '盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';
const rel = (p) => path.join(root, p);
const readIf = (p) => (fs.existsSync(rel(p)) ? fs.readFileSync(rel(p), 'utf8') : '');
const shaFile = (p) => crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex');
const cstNow = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';

function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out.push(p);
    }
  };
  walk(dir);
  return out.sort();
}

function collectCandidate(candidateRoot) {
  const abs = path.resolve(candidateRoot);
  const files = listFiles(abs);
  const byRel = new Map();
  for (const f of files) {
    const r = path.relative(abs, f).split(path.sep).join('/');
    byRel.set(r, fs.readFileSync(f, 'utf8'));
  }
  return { abs, files, byRel, read: (r) => byRel.get(r) || '', allText: [...byRel.values()].join('\n') };
}

function evaluate(candidateRoot) {
  const c = collectCandidate(candidateRoot);
  const examFiles = [...c.byRel.entries()].filter(([r]) => r.startsWith('源码/应试/')).map(([, v]) => v).join('\n');
  const examExists = [...c.byRel.keys()].some((r) => r.startsWith('源码/应试/'));
  const readMjs = c.read('源码/数据/读取.mjs');
  const opsMjs = c.read('源码/编排.mjs');
  const workbenchMjs = c.read('源码/模板/作战台.mjs');
  const combMjs = c.read('源码/浏览器/组合.mjs');
  const reportMjs = c.read('源码/报告/报告.mjs');
  const readAndExam = [readMjs, opsMjs, examFiles].join('\n');
  const pathOk = readAndExam.includes('盘点/项目体系/回执/P-209') || /--exam-pack|examPack/.test(readAndExam);
  const pathDegrade = /(降级|reason|degrad|ok:\s*false|未能|未接入)/.test(readAndExam);
  const wbSignature = (workbenchMjs.match(/function renderWorkbench\s*\(\s*\{[^}]*\}/s) || [''])[0];
  const checks = [
    {
      id: 'F-PATH-01',
      severity: 'required-fix-before-patch',
      title: 'M1 v8 路径含盘点/项目体系前缀或支持 --exam-pack/只读副本，读不到可降级',
      pass: pathOk && pathDegrade,
      evidence: { hasPathedV8: readAndExam.includes('盘点/项目体系/回执/P-209'), hasExamPackFlag: /--exam-pack|examPack/.test(readAndExam), hasDegradeMarker: pathDegrade }
    },
    {
      id: 'F-V8-02',
      severity: 'required-fix-before-patch',
      title: 'v8 5 道主观 self-eval 不走 P-203 auto，按 scoringMode 分流',
      pass: examExists && /self-eval/.test(examFiles) && /(E_SELF_FALSE|selfEval|self-eval.*(本地|local|只留|自评)|主观.*(不进|不得|不送|auto))/i.test(examFiles),
      evidence: { examExists, hasSelfEval: /self-eval/.test(examFiles), hasLocalRule: /(E_SELF_FALSE|selfEval|self-eval.*(本地|local|只留|自评)|主观.*(不进|不得|不送|auto))/i.test(examFiles) }
    },
    {
      id: 'F-ADAPTER-02',
      severity: 'required-fix-before-patch',
      title: '全量投影读取 P-401 正式题关系，缺关系报 E_QUESTION_RELATION，禁猜 secId/typeId',
      pass: examExists && /(questionRelations|E_QUESTION_RELATION)/.test(examFiles) && /(E_QUESTION_RELATION|缺少.*关系|禁猜|不得.*(猜|伪造))/.test(examFiles),
      evidence: { examExists, hasRelationField: /questionRelations/.test(examFiles), hasRelationError: /E_QUESTION_RELATION/.test(examFiles) }
    },
    {
      id: 'F-ACCEPT-01',
      severity: 'required-fix-before-patch',
      title: '补丁包内含可复跑 验收-补丁包.mjs（或等价）并输出 P209_V2SPLIT_PATCH_PASS',
      pass: [...c.byRel.entries()].some(([r, v]) => /验收.*\.mjs$/.test(path.basename(r)) && v.includes('P209_V2SPLIT_PATCH_PASS')),
      evidence: { scripts: [...c.byRel.keys()].filter((r) => /验收/.test(r)), hasPassMarker: [...c.byRel.values()].some((v) => v.includes('P209_V2SPLIT_PATCH_PASS')) }
    },
    {
      id: 'F-RENDER-02',
      severity: 'required-fix-before-patch',
      title: 'renderWorkbench 解构 examCardHtml 默认空串，并在总览/今日各插一次',
      pass: /examCardHtml\s*=\s*''/.test(wbSignature) && (workbenchMjs.match(/examCardHtml/g) || []).length >= 3,
      evidence: { signatureHasDefault: /examCardHtml\s*=\s*''/.test(wbSignature), occurrences: (workbenchMjs.match(/examCardHtml/g) || []).length }
    },
    {
      id: 'F-ROOT-03',
      severity: 'required-fix-before-patch',
      title: '提供 #p2-exam-root 静态空容器或由 M4 动态创建，拿掉 M4 不塌',
      pass: /p2-exam-root/.test(c.allText) && (/createElement\(['"]div['"]\)/.test(examFiles) || /id=["']p2-exam-root["']/.test(workbenchMjs + combMjs)),
      evidence: { anyMention: /p2-exam-root/.test(c.allText), createsNode: /createElement\(['"]div['"]\)/.test(examFiles), staticId: /id=["']p2-exam-root["']/.test(workbenchMjs + combMjs) }
    },
    {
      id: 'F-EVENT-06',
      severity: 'required-fix-before-patch',
      title: '事件顶层本地生成 id/sessionId/带时区 ts；evidenceMode 只放 refs；题关系从 P-401 注入',
      pass: examExists && /\bid\b/.test(examFiles) && /sessionId/.test(examFiles) && /(toISOString|ts\s*[:=])/.test(examFiles) && /\brefs\b/.test(examFiles) && /evidenceMode\s*:\s*['"]auto['"]/.test(examFiles) && !/顶层\s*evidenceMode|evidenceMode\s*:\s*['"]auto['"]\s*,\s*ts\s*:/.test(examFiles),
      evidence: { examExists, hasId: /\bid\b/.test(examFiles), hasSessionId: /sessionId/.test(examFiles), hasTs: /(toISOString|ts\s*[:=])/.test(examFiles), hasRefsAuto: /\brefs\b/.test(examFiles) && /evidenceMode\s*:\s*['"]auto['"]/.test(examFiles) }
    },
    {
      id: 'F-DUE-07',
      severity: 'required-fix-before-patch',
      title: 'P-204 due=context.today、source=relearn；P-201 reasonCode=R2、source=dueQueue；本地字段只留 localOnly',
      pass: examExists && /context\.today|today/.test(examFiles) && /source\s*:\s*['"]relearn['"]/.test(examFiles) && /reasonCode\s*:\s*['"]R2['"]/.test(examFiles) && /source\s*:\s*['"]dueQueue['"]/.test(examFiles) && /localOnly/.test(examFiles) && !/P-20[14].*['"]p209-v[678]-exam['"]/.test(examFiles),
      evidence: { examExists, hasToday: /context\.today|today/.test(examFiles), hasRelearn: /source\s*:\s*['"]relearn['"]/.test(examFiles), hasR2: /reasonCode\s*:\s*['"]R2['"]/.test(examFiles), hasDueQueue: /source\s*:\s*['"]dueQueue['"]/.test(examFiles), hasLocalOnly: /localOnly/.test(examFiles) }
    },
    {
      id: 'F-REPORT-04',
      severity: 'subagent-advisory',
      title: '报告链增加 examPatch（源码/报告/报告.mjs 的 createReport），不删内部 43 项检查',
      pass: /examPatch/.test(reportMjs) || /examPatch/.test(c.allText),
      evidence: { hasExamPatch: /examPatch/.test(reportMjs) }
    },
    {
      id: 'F-V8FIELDS-05',
      severity: 'subagent-advisory',
      title: 'M1 由 v8 顶层 sourceAudit/每题 sourceHtmlSha256 组装元数据，不假设 meta/sourceHashes 已存在',
      pass: /sourceAudit/.test(readAndExam) || /sourceAudit/.test(c.allText),
      evidence: { hasSourceAudit: /sourceAudit/.test(readAndExam) }
    },
    {
      id: 'F-QTYPE-08',
      severity: 'subagent-advisory',
      title: '按真实题型分流：single-exact(8) / multi-partial-v1(3) / fill-normalized(3) / self-eval(5)',
      pass: ['single-exact', 'multi-partial-v1', 'fill-normalized', 'self-eval'].every((x) => examFiles.includes(x) || c.allText.includes(x)),
      evidence: { modes: ['single-exact', 'multi-partial-v1', 'fill-normalized', 'self-eval'].filter((x) => examFiles.includes(x) || c.allText.includes(x)) }
    }
  ];
  const required = checks.filter((x) => x.severity === 'required-fix-before-patch');
  const advisories = checks.filter((x) => x.severity !== 'required-fix-before-patch');
  const requiredPass = required.filter((x) => x.pass).length;
  const advisoryPass = advisories.filter((x) => x.pass).length;
  return {
    schema: SCHEMA,
    generatedAt: cstNow(),
    title: '2026-12-30 P-200 对 P-209 v2-split 最小补丁包候选只读预检',
    boundary: '只读结构预检：不运行候选脚本、不改候选/P-209/正式 v2-split；关键词命中只作提交前自检，不替代 P-200 patch review 与正式验收',
    candidate: { path: path.resolve(candidateRoot), relative: path.relative(root, c.abs).split(path.sep).join('/'), files: c.files.length, formalBaseline: path.resolve(candidateRoot) === rel(FORMAL) },
    summary: { total: checks.length, requiredTotal: required.length, requiredPass, requiredFail: required.length - requiredPass, advisoryPass, advisoryTotal: advisories.length, verdict: requiredPass === required.length ? 'READY_FOR_REVIEW' : 'NOT_READY', exitCode: requiredPass === required.length ? 0 : 2 },
    checks
  };
}

function writeReport(report, tag) {
  const base = tag === 'baseline' ? '20261230-P200-P209v2split补丁预检-基线' : '20261230-P200-P209v2split补丁预检-候选';
  const jp = rel(path.join('回执/P-200/p209-patch-review', base + '.json'));
  const mp = rel(path.join('回执/P-200/p209-patch-review', base + '.md'));
  fs.writeFileSync(jp, JSON.stringify(report, null, 2) + '\n', 'utf8');
  const lines = [];
  lines.push(`# ${report.title}（${tag}）`);
  lines.push('');
  lines.push(`- 生成：${report.generatedAt}（Asia/Shanghai）；候选：\`${report.candidate.relative}\`（${report.candidate.files} 文件）`);
  lines.push(`- 结论：**${report.summary.verdict}**（required ${report.summary.requiredPass}/${report.summary.requiredTotal}，advisory ${report.summary.advisoryPass}/${report.summary.advisoryTotal}，exit ${report.summary.exitCode}）`);
  lines.push(`- 边界：${report.boundary}`);
  lines.push('');
  lines.push('| 编号 | 级别 | 预检项 | 结果 |');
  lines.push('| --- | --- | --- | --- |');
  for (const x of report.checks) lines.push(`| ${x.id} | ${x.severity} | ${x.title} | ${x.pass ? 'PASS' : 'OPEN'} |`);
  lines.push('');
  for (const x of report.checks) lines.push(`- ${x.id} ${x.pass ? 'PASS' : 'OPEN'}：${JSON.stringify(x.evidence)}`);
  lines.push('');
  fs.writeFileSync(mp, lines.join('\n') + '\n', 'utf8');
  return { jp, mp };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--selftest')) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'p200-p209-v2split-precheck-selftest-'));
    try {
      const w = (r, s) => { const p = path.join(tmp, r); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s, 'utf8'); };
      w('源码/数据/读取.mjs', "const V8='盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json'; const flag='--exam-pack'; const fallback={ok:false,reason:'降级:应试数据未接入'}; const audit=x.sourceAudit.sourceHtmlSha256;");
      w('源码/编排.mjs', "export function run(){ return {source:'p209'}; }");
      w('源码/模板/作战台.mjs', "function renderWorkbench({ coverageHtml, essenceStats, meta, methodChips, levelChips, methodRows, qualityReviewHtml, six, qualityStats, talkOptions, examCardHtml = '' }) { return `<div id=\"p2-ov-card-exam\">${examCardHtml}</div><section id=\"p2-zone-today\">${examCardHtml}</section>`; }");
      w('源码/浏览器/组合.mjs', "export const x='#p2-exam-root';");
      w('源码/报告/报告.mjs', "export function createReport(ctx){ return { examPatch: ctx.examPatch }; }");
      w('源码/应试/数据.mjs', "export const modes=['single-exact','multi-partial-v1','fill-normalized','self-eval']; export const relation='questionRelations'; export const err='E_QUESTION_RELATION'; const id='local'; const sessionId='sid'; const ts=new Date().toISOString(); const refs={evidenceMode:'auto'}; const localOnly={}; const sourceAudit='sourceAudit';");
      w('源码/应试/判分.mjs', "export const self='self-eval'; if (false) throw new Error('E_SELF_FALSE');");
      w('源码/应试/界面.mjs', "export function ui(){ const root=document.createElement('div'); root.id='p2-exam-root'; return root; }");
      w('源码/应试/投影.mjs', "export function p(today, context){ const localOnly={}; const a={source:'relearn', due: context.today, reasonCode:'R2_RELEARN'}; const b={reasonCode:'R2', source:'dueQueue'}; return {localOnly,a,b}; }");
      w('验收-补丁包.mjs', "console.log('P209_V2SPLIT_PATCH_PASS');");
      const r = evaluate(tmp);
      console.log(`SELFTEST ${r.summary.verdict} required=${r.summary.requiredPass}/${r.summary.requiredTotal} advisory=${r.summary.advisoryPass}/${r.summary.advisoryTotal}`);
      const bad = r.checks.filter((x) => !x.pass);
      if (bad.length) console.log('SELFTEST_OPEN ' + bad.map((x) => x.id + ':' + JSON.stringify(x.evidence)).join(' | '));
      process.exit(r.summary.verdict === 'READY_FOR_REVIEW' ? 0 : 1);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  const target = args.find((x) => !x.startsWith('--')) || rel(FORMAL);
  const report = evaluate(target);
  const isFormal = path.resolve(target) === rel(FORMAL);
  const out = writeReport(report, isFormal ? 'baseline' : 'candidate');
  console.log(`PRECHECK ${report.summary.verdict} required=${report.summary.requiredPass}/${report.summary.requiredTotal} advisory=${report.summary.advisoryPass}/${report.summary.advisoryTotal} candidate=${report.candidate.relative}`);
  console.log(`WROTE ${path.basename(out.jp)} / ${path.basename(out.mp)}`);
  process.exit(report.summary.exitCode);
}
