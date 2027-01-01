import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(__dirname, 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const args = process.argv.slice(2);
const cmd = args[0];
const usage = 'usage: node lookup-v3.mjs stats|unit <unitId>|question <qid>|deeplink <unitId>|stage|card <unitId>|target <targetType:targetId>|proposals [--to X]|contract|channels|notconnectable';

function out(obj) {
  console.log(JSON.stringify(obj, null, 2));
}

function idx() { return read('互通扩展索引-v3.json'); }

switch (cmd) {
  case 'stats': {
    const i = idx();
    out({ packageId: i.packageId, generatedAt: i.generatedAt, joinKey: i.joinKey, summary: i.summary, notConnectable: i.notConnectable });
    break;
  }
  case 'unit': {
    const id = args[1];
    const i = idx();
    const u = i.byUnitId[id];
    if (!u) { console.error('E_UNKNOWN_UNIT: ' + id); process.exit(2); }
    out(u);
    break;
  }
  case 'question': {
    const q = args[1];
    const i = idx();
    const r = i.byQuestionId[q];
    if (!r) { console.error('E_UNKNOWN_QUESTION: ' + q); process.exit(2); }
    out({ ...r, unit: r.unitId ? i.byUnitId[r.unitId] : null });
    break;
  }
  case 'deeplink': {
    const id = args[1];
    const b = read('深链接口桥-v3.json');
    const u = b.byUnitId[id];
    if (!u) { console.error('E_UNKNOWN_UNIT: ' + id + '（P-205 覆盖: ' + b.summary.coveredUnits.join(',') + '）'); process.exit(2); }
    out({ unitId: id, ...u, degradeCopy: b.degradeCopy, consumeRules: b.consumeRules });
    break;
  }
  case 'stage': {
    const b = read('阶段包接口桥-v3.json');
    out({ schemaInfo: b.schemaInfo, example: { stageId: b.example.stageId, name: b.example.name, version: b.example.version, window: b.example.window, examDate: b.example.examDate, scopeUnits: b.example.scopeUnits, passLine: b.example.passLine, slice: b.example.slice, units: b.example.units, nextUnit: b.example.nextUnit }, summary: b.summary });
    break;
  }
  case 'card': {
    const id = args[1];
    const b = read('六科运行桥-v3.json');
    const c = b.byUnitId[id];
    if (!c) { console.error('E_UNKNOWN_CARD: ' + id + '（卡: ' + b.summary.units.join(',') + '）'); process.exit(2); }
    out(c);
    break;
  }
  case 'target': {
    const key = args[1];
    const b = read('工具实验桥-v3.json');
    const hit = b.targets.find((t) => t.targetType + ':' + t.targetId === key || t.targetId === key);
    if (!hit) { console.error('E_UNKNOWN_TARGET: ' + key); process.exit(2); }
    out({ target: hit, summary: b.summary });
    break;
  }
  case 'proposals': {
    const p = read('提案-其他项目-v3.json');
    let list = p.proposals;
    const ti = args.indexOf('--to');
    if (ti >= 0) list = list.filter((x) => x.to === args[ti + 1]);
    out({ summary: p.summary, count: list.length, proposals: list });
    break;
  }
  case 'contract': {
    out(read('接口契约-v3.json'));
    break;
  }
  case 'channels': {
    const r = JSON.parse(fs.readFileSync(path.join(__dirname, 'reports/build-report.json'), 'utf8'));
    out({ channels: r.channels, proposals: r.proposals, outputCount: r.outputs.length });
    break;
  }
  case 'notconnectable': {
    out(idx().notConnectable);
    break;
  }
  default:
    console.error(usage);
    process.exit(64);
}
