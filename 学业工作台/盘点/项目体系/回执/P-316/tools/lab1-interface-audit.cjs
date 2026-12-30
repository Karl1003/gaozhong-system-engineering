/* P-316 接力只读对账：LabDataBridge 切片键 × Lab-1 切片 {definition, runner, view} × LabKernel v2 校验
 * 用法：node lab1-interface-audit.cjs <应用根> <输出 JSON>
 * 只读，不改应用；只输出审计 JSON。
 */
const fs = require('fs');
const path = require('path');

const app = path.resolve(process.argv[2] || 'E:/高中系统工程/学业工作台/应用');
const outFile = path.resolve(process.argv[3] || path.join(__dirname, '..', '验收证据', 'lab1-interface-audit.json'));
const labDir = path.join(app, 'zones', 'lab');
const K = require(path.join(labDir, 'lab-kernel', 'lab-kernel.js'));
const B = require(path.join(labDir, 'lab-data-bridge.js'));

const rows = [];
const errors = [];
const stations = {};

for (const entry of B.SLICES) {
  const file = path.join(labDir, 'slices', entry.id + '.js');
  const row = { id: entry.id, code: entry.code, subject: entry.subject, station: entry.station, key: entry.key, file: path.basename(file), exists: fs.existsSync(file) };
  if (!row.exists) { row.errors = ['slice file missing']; errors.push(row); rows.push(row); continue; }
  let mod;
  try { mod = require(file); } catch (e) { row.errors = ['require failed: ' + e.message]; errors.push(row); rows.push(row); continue; }
  const keys = Object.keys(mod || {});
  row.hasDefinition = !!(mod && mod.definition);
  row.hasRunner = !!(mod && mod.runner);
  row.hasView = !!(mod && mod.view);
  row.exportKeys = keys;
  const def = mod && mod.definition;
  if (row.hasDefinition) {
    const v = K.validateDefinition(def);
    row.definitionValid = v.ok;
    if (!v.ok) { row.validationErrors = v.errors; errors.push({ id: entry.id, stage: 'definition', errors: v.errors }); }
    row.definitionId = def.id;
    row.schema = def.schema;
    row.persistKey = def.persistence && def.persistence.key;
    row.keyMatches = row.persistKey === entry.key;
    if (!row.keyMatches) errors.push({ id: entry.id, stage: 'persistence-key', bridge: entry.key, definition: row.persistKey });
    const idMatches = def.id === entry.id || def.id === 'demo-' + entry.id;
    row.idMatches = idMatches;
    if (!idMatches) errors.push({ id: entry.id, stage: 'definition-id', definitionId: def.id });
    row.contentStatus = def.contentStatus;
    row.engineVersion = def.engine && def.engine.version;
    row.readings = def.readings ? def.readings.length : 0;
    row.steps = def.steps ? def.steps.length : 0;
  }
  if (row.hasRunner) {
    row.runnerApi = Object.keys(mod.runner).sort();
    row.runnerVersionMatches = mod.runner.VERSION === (def && def.engine && def.engine.version);
    if (!row.runnerVersionMatches) errors.push({ id: entry.id, stage: 'runner-version', runner: mod.runner.VERSION, engine: def && def.engine && def.engine.version });
    row.hasApply = typeof mod.runner.apply === 'function';
    row.hasRun = typeof mod.runner.run === 'function';
  }
  if (row.hasView) {
    row.viewKeys = Object.keys(mod.view);
    row.viewTool = mod.view.tool || null;
  }
  if (!row.hasDefinition || !row.hasRunner || !row.hasView) errors.push({ id: entry.id, stage: 'triad', hasDefinition: row.hasDefinition, hasRunner: row.hasRunner, hasView: row.hasView });
  const st = stations[entry.station] || (stations[entry.station] = { station: entry.station, name: B.STATION_NAMES[entry.station] || entry.station, subject: B.STATION_SUBJECT[entry.station] || '', total: 0, definitionValid: 0, keyMatches: 0, triad: 0 });
  st.total++;
  if (row.definitionValid) st.definitionValid++;
  if (row.keyMatches) st.keyMatches++;
  if (row.hasDefinition && row.hasRunner && row.hasView) st.triad++;
  rows.push(row);
}

/* 仅作参照：slices 目录里未被桥登记的切片（不计入错误） */
const sliceFiles = fs.readdirSync(path.join(labDir, 'slices')).filter(f => f.endsWith('.js') && !/-app\.js$/.test(f) && !/^test-/.test(f)).map(f => f.replace(/\.js$/, ''));
const registered = new Set(B.SLICES.map(s => s.id));
const unregistered = sliceFiles.filter(id => !registered.has(id));

const report = {
  time: new Date().toISOString(),
  kernelVersion: K.VERSION,
  schema: K.SCHEMAS.definition,
  bridgeVersion: B.VERSION,
  bridgeSlices: B.SLICES.length,
  stations: Object.values(stations),
  summary: {
    total: rows.length,
    fileFound: rows.filter(r => r.exists).length,
    hasDefinition: rows.filter(r => r.hasDefinition).length,
    hasRunner: rows.filter(r => r.hasRunner).length,
    hasView: rows.filter(r => r.hasView).length,
    definitionValid: rows.filter(r => r.definitionValid).length,
    keyMatches: rows.filter(r => r.keyMatches).length,
    idMatches: rows.filter(r => r.idMatches).length,
    runnerVersionMatches: rows.filter(r => r.runnerVersionMatches).length,
    triadComplete: rows.filter(r => r.hasDefinition && r.hasRunner && r.hasView).length
  },
  rows,
  unregisteredSliceFiles: unregistered,
  errors
};
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ outFile, kernelVersion: report.kernelVersion, bridgeVersion: report.bridgeVersion, bridgeSlices: report.bridgeSlices, stations: report.stations.map(s => `${s.station}:${s.total}(${s.triad}/${s.definitionValid}/${s.keyMatches})`), summary: report.summary, unregistered, errors: errors.length }, null, 2));
process.exit(errors.length ? 1 : 0);
