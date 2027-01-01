import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX = path.resolve(__dirname, '../data/互通扩展索引-v3.json');
const UNIT_RE = /^[A-Z]{2}-\d+-\d+$/;

let cached = null;
function loadIndex(indexFile) {
  if (indexFile) return JSON.parse(fs.readFileSync(indexFile, 'utf8'));
  if (!cached) cached = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
  return cached;
}

export function resolveUnit(unitId, opts = {}) {
  if (typeof unitId !== 'string' || !UNIT_RE.test(unitId)) {
    return { ok: false, code: 'E_SHAPE', message: 'unitId 必须是形如 SX-4-4 的学习节 id（两字母科目-数字-数字）', got: unitId === undefined ? null : unitId };
  }
  let index;
  try {
    index = loadIndex(opts.indexFile);
  } catch (e) {
    return { ok: false, code: 'E_INDEX', message: '索引不可读: ' + e.message };
  }
  const unit = index.byUnitId && index.byUnitId[unitId];
  if (!unit) {
    return { ok: false, code: 'E_UNKNOWN_UNIT', message: 'unitId 不在 v3 索引（' + Object.keys((index.byUnitId) || {}).length + ' 节）中：既不在 P-205 覆盖、P-210 卡、P-208 scope，也无 P-209 live active 题', got: unitId };
  }
  return {
    ok: true,
    unitId,
    unit,
    availability: unit.availability,
    pointers: {
      deeplinkBridge: '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/深链接口桥-v3.json#byUnitId[' + JSON.stringify(unitId) + ']',
      stageBridge: '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/阶段包接口桥-v3.json#example.scopeUnits',
      sixBridge: '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/六科运行桥-v3.json#byUnitId[' + JSON.stringify(unitId) + ']',
      index: '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/互通扩展索引-v3.json#byUnitId[' + JSON.stringify(unitId) + ']'
    }
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const unitId = args.find((a) => !a.startsWith('--'));
  const r = resolveUnit(unitId);
  if (!r.ok) {
    console.error(r.code + ': ' + r.message);
    process.exit(r.code === 'E_SHAPE' ? 3 : 2);
  }
  console.log(JSON.stringify(r, null, 2));
}
