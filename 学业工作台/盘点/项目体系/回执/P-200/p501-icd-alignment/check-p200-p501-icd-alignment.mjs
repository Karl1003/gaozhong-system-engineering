import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const jsonPath = path.join(here, '20261230-P200-P501接口总表对齐.json');
const mdPath = path.join(here, '20261230-P200-P501接口总表对齐.md');
const j = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const md = fs.readFileSync(mdPath, 'utf8');
let pass = 0;
let fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) {
    pass += 1;
    console.log(`PASS ${name}`);
  } else {
    fail += 1;
    console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`);
  }
};
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex');
const readText = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));

check('schema v0.1 + generatedAt ISO', j.schema === 'shouzhong/p200/p501-icd-alignment/v0.1' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/.test(j.generatedAt || ''), j.schema);
check('边界：只读对照、不改 P-501/专题、提案只是提案', /只读对照/.test(j.boundary) && /不改 P-501/.test(j.boundary) && /只是提案/.test(j.boundary));
check('源哈希 live 一致（P-501 / 矩阵 / 查询台 v0.3）', j.sources.p501.sha256 === sha('回执/P-501/20261230-P501-架构总图与接口总表-v0.3.md') && j.sources.matrix.sha256 === sha('回执/P-200/topic-interop-matrix/20261230-P200专题数据信息能力互通矩阵.json') && j.sources.consoleV03.sha256 === sha('回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json'));
check('P-501 v0.3 解析 14 条 ICD，编号 ICD-01..ICD-14', j.icds.length === 14 && j.icds.map((x) => x.id).join(',') === 'ICD-01,ICD-02,ICD-03,ICD-04,ICD-05,ICD-06,ICD-07,ICD-08,ICD-09,ICD-10,ICD-11,ICD-12,ICD-13,ICD-14', j.icds.map((x) => x.id).join(','));
check('ICD-01/02/03/04 当前消费方均未列 P-210；ICD-01/02/04 明列 P-209', j.icds.find((x) => x.id === 'ICD-01').mentionsP210 === false && j.icds.find((x) => x.id === 'ICD-02').mentionsP210 === false && j.icds.find((x) => x.id === 'ICD-03').mentionsP210 === false && j.icds.find((x) => x.id === 'ICD-04').mentionsP210 === false && j.icds.find((x) => x.id === 'ICD-01').mentionsP209 === true && j.icds.find((x) => x.id === 'ICD-02').mentionsP209 === true && j.icds.find((x) => x.id === 'ICD-04').mentionsP209 === true);
check('13 条路由全来自矩阵，编号 R01..R13', j.routes.length === 13 && j.routes.map((x) => x.id).join(',') === 'R01,R02,R03,R04,R05,R06,R07,R08,R09,R10,R11,R12,R13', j.routes.map((x) => x.id).join(','));
check('覆盖计数 3 covered / 5 partial / 5 missing，端到端 Ready 0/13', j.summary.covered === 3 && j.summary.partial === 5 && j.summary.missing === 5 && j.summary.routesReady === 0 && j.routes.every((r) => r.matrixEndToEndReady === false), JSON.stringify(j.summary));
check('covered 路由 = R01/R03/R05，partial = R02/R04/R06/R10/R11，missing = R07/R08/R09/R12/R13', j.routes.filter((r) => r.coverage === 'covered').map((r) => r.id).join(',') === 'R01,R03,R05' && j.routes.filter((r) => r.coverage === 'partial').map((r) => r.id).join(',') === 'R02,R04,R06,R10,R11' && j.routes.filter((r) => r.coverage === 'missing').map((r) => r.id).join(',') === 'R07,R08,R09,R12,R13');
check('covered 路由有 primaryIcds；partial 有 amendment 或 proposedIcd；missing 有 proposedIcd', j.routes.filter((r) => r.coverage === 'covered').every((r) => r.primaryIcds.length > 0) && j.routes.filter((r) => r.coverage === 'partial').every((r) => r.amendment || r.proposedIcd) && j.routes.filter((r) => r.coverage === 'missing').every((r) => r.proposedIcd));
check('4 条提案 ICD-P1..P4 覆盖关系：P1=R08/R13、P2=R02/R09、P3=R07、P4=R12', j.proposals.map((x) => x.id).join(',') === 'ICD-P1,ICD-P2,ICD-P3,ICD-P4' && j.proposals.find((x) => x.id === 'ICD-P1').coversRoutes.join(',') === 'R08,R13' && j.proposals.find((x) => x.id === 'ICD-P2').coversRoutes.join(',') === 'R02,R09' && j.proposals.find((x) => x.id === 'ICD-P3').coversRoutes.join(',') === 'R07' && j.proposals.find((x) => x.id === 'ICD-P4').coversRoutes.join(',') === 'R12');
check('4 条修订建议：ICD-01/02/03/04 各含 P-210 或 P-300/P-401', j.amendments.length === 4 && j.amendments.filter((a) => ['ICD-01', 'ICD-02', 'ICD-03'].includes(a.icd)).every((a) => /P-210/.test(a.change)) && /P-300/.test(j.amendments.find((a) => a.icd === 'ICD-04').change) && /P-401/.test(j.amendments.find((a) => a.icd === 'ICD-04').change));
check('关键口径：P-203 只接 auto/self 不计掌握/P-401 关系；P-204 due=today；题卡全 proposed；P-200 不验收 P-209', /evidenceMode=auto/.test(j.proposals.find((x) => x.id === 'ICD-P1').hardRules.join(' ')) && /self 不得计掌握/.test(j.proposals.find((x) => x.id === 'ICD-P1').hardRules.join(' ')) && /E_QUESTION_RELATION/.test(j.proposals.find((x) => x.id === 'ICD-P1').hardRules.join(' ')) && /due 取任务出现当天 context\.today/.test(j.proposals.find((x) => x.id === 'ICD-P2').hardRules.join(' ')) && /全 proposed/.test(j.proposals.find((x) => x.id === 'ICD-P3').contractShape) && /P-200 不给 P-209 验收/.test(j.proposals.find((x) => x.id === 'ICD-P4').hardRules.join(' ')));
check('偏差提醒含 ICD-04 P-206 live 59/60、ICD-06 未覆盖 v7/v8、ICD-07 外部 P-316-E09', /59\/60/.test(j.icdNotes.find((x) => x.icd === 'ICD-04').note) && /v7 五步方法教练/.test(j.icdNotes.find((x) => x.icd === 'ICD-06').note) && /v8 整卷/.test(j.icdNotes.find((x) => x.icd === 'ICD-06').note) && /P-316-E09/.test(j.icdNotes.find((x) => x.icd === 'ICD-07').note));
check('JSON 提案状态全部 proposed、不改 P-501 总表', j.proposals.every((x) => /^proposed/.test(x.status)) && j.p501Version === 'v0.3');

for (const phrase of ['路由 → ICD 对齐表', '新 ICD 提案', '既有 ICD 修订建议', '登记口径与偏差提醒', 'P-501 ICD v0.3 现有 14 条', '端到端 Ready 仍', '不是 P-501 正式 ICD', '也不是任何专题的状态/验收']) {
  check(`MD 含关键口径「${phrase}」`, md.includes(phrase));
}
const section5 = md.split('## 5. P-501 ICD v0.3 现有 14 条')[1] || '';
check('MD 路由行 13 条 + 提案 4 节 + ICD 摘录 14 行', (md.match(/^\| R\d{2} \|/gm) || []).length === 13 && (md.match(/^### ICD-P\d /gm) || []).length === 4 && (section5.match(/^\| ICD-\d{2} \|/gm) || []).length === 14, `${(md.match(/^\| R\d{2} \|/gm) || []).length}/${(md.match(/^### ICD-P\d /gm) || []).length}/${(section5.match(/^\| ICD-\d{2} \|/gm) || []).length}`);

const matrix = readJson('回执/P-200/topic-interop-matrix/20261230-P200专题数据信息能力互通矩阵.json');
check('矩阵原文件未改：13 路由/8 专题/0 Ready', matrix.routes.length === 13 && matrix.topics.length === 8 && matrix.summary.routesEndToEndReady === 0);
check('未写 P-501 目录：对齐产物只在 P-200/p501-icd-alignment', fs.existsSync(jsonPath) && fs.existsSync(mdPath) && !fs.existsSync(path.join(root, '回执/P-200/p501-icd-alignment/../P-501')));

console.log(`RESULT ${fail === 0 ? 'PASS' : 'FAIL'} ${pass}/${pass + fail}`);
process.exit(fail === 0 ? 0 : 1);
