import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const pkgPath = path.join(here, '20261230-P200-P209做题方法论接口包.json');

function readPackage() {
  if (!fs.existsSync(pkgPath)) {
    console.error(`缺少接口包：${pkgPath}；先运行 build-p200-p209-method-interop.mjs`);
    process.exit(2);
  }
  return JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      out[key] = val;
    } else {
      out._.push(a);
    }
  }
  return out;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const pkg = readPackage();
  const records = pkg.p206MethodIndex || [];

  if (args.help || args.h || args._.includes('help')) {
    console.log([
      '用法（只读，不写盘）：',
      '  node lookup-p200-p209-method.mjs --stats',
      '  node lookup-p200-p209-method.mjs --cardId SX-GN-030',
      '  node lookup-p200-p209-method.mjs --subject 数学 --keyword 交集 [--limit 5]',
      '  node lookup-p200-p209-method.mjs --question GK2026-SX-03'
    ].join('\n'));
    return;
  }

  if (args.stats) {
    console.log(JSON.stringify({
      schema: pkg.schema,
      date: pkg.date,
      summary: pkg.summary,
      boundary: pkg.boundary
    }, null, 2));
    return;
  }

  if (args.cardId) {
    const cardId = String(args.cardId).trim().toUpperCase();
    const hit = records.find((r) => String(r.cardId).toUpperCase() === cardId);
    if (!hit) {
      console.error(`未找到 cardId=${cardId}`);
      process.exit(1);
    }
    console.log(JSON.stringify({ query: { cardId }, found: true, record: hit }, null, 2));
    return;
  }

  if (args.question) {
    const qid = String(args.question).trim().toUpperCase();
    const q = (pkg.questionProbe || []).find((x) => String(x.questionId).toUpperCase() === qid);
    if (!q) {
      console.error(`题级探针中未找到 questionId=${qid}（仅探针 9 道 v6 数学题有数据）`);
      process.exit(1);
    }
    console.log(JSON.stringify({
      query: { questionId: qid },
      accepted: false,
      note: '题级探针只用于证伪/候选提示；verifiedSkillRefs=[]，候选均未确认，不自动挂载',
      question: q
    }, null, 2));
    return;
  }

  if (args.keyword) {
    const keyword = String(args.keyword).trim().toLowerCase();
    const subject = args.subject ? String(args.subject).trim() : null;
    const limit = Math.max(1, Math.min(50, Number(args.limit) || 5));
    const hay = (r) => [
      r.cardId, r.name, r.subject, r.boardId,
      ...(r.angles || []), ...(r.steps || []), r.template || '',
      ...(r.pitfalls || []), ...(r.motherQuestions || []), ...(r.examples || [])
    ].join('\n').toLowerCase();
    const all = records.filter((r) => (!subject || r.subject === subject) && hay(r).includes(keyword));
    console.log(JSON.stringify({
      query: { subject, keyword: args.keyword, limit },
      total: all.length,
      returned: Math.min(all.length, limit),
      results: all.slice(0, limit)
    }, null, 2));
    return;
  }

  console.error('缺少参数：用 --stats / --cardId / --subject+--keyword / --question；--help 查看用法');
  process.exit(2);
}

main();
