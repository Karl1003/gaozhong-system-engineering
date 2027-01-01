import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveUnit } from './adapters/unit-resolver.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(__dirname, 'data');
const OUT = path.join(__dirname, 'samples');
const rd = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const w = (obj) => JSON.stringify(obj, null, 2) + '\n';

fs.mkdirSync(OUT, { recursive: true });
const files = {};
const idx = rd('互通扩展索引-v3.json');
const stage = rd('阶段包接口桥-v3.json');
const six = rd('六科运行桥-v3.json');
const tools = rd('工具实验桥-v3.json');

for (const u of ['SX-4-4', 'SX-4-2', 'WL-3-4']) {
  files['unit-' + u + '.json'] = w(resolveUnit(u));
}
for (const q of ['GK2026-SX-06', 'GK2026-SX-01']) {
  const row = idx.byQuestionId[q];
  files['question-' + q + '.json'] = w({ ...row, unit: row.unitId ? idx.byUnitId[row.unitId] : null });
}
files['stage-pack-scope.json'] = w({ stageId: stage.example.stageId, version: stage.example.version, scopeUnits: stage.example.scopeUnits, passLine: stage.example.passLine, slice: stage.example.slice, units: stage.example.units, nextUnit: stage.example.nextUnit });
files['six-card-SX-4-4.json'] = w(six.byUnitId['SX-4-4']);
const tResolved = tools.targets.find((t) => t.resolved === true) || tools.targets[0];
files['target-' + tResolved.targetType + '-' + tResolved.targetId + '.json'] = w({ target: tResolved });

const req = { unitId: 'SX-4-4' };
const res = resolveUnit(req.unitId);
files['fixture-unit-request.fixture.json'] = w({ fixtureOnly: true, note: '只读解析器单元测试样例：输入 unitId 只能来自索引 byUnitId；不写任何上游', request: req, response: res });

let n = 0;
const names = Object.keys(files).sort();
for (const name of names) {
  fs.writeFileSync(path.join(OUT, name), files[name]);
  n++;
}
console.log('P209_INTEROP_V3_SAMPLES_OK ' + n + ' files: ' + names.join(', '));
