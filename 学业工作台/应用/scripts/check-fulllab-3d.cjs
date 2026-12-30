/* check-fulllab-3d.cjs · suite lab-fulllab-3d：透传执行 3d/fulllab-3d-test.cjs */
const { spawnSync } = require('child_process');
const path = require('path');
const app = path.resolve(__dirname, '..');
const test = path.join(app, 'zones', 'lab', '3d', 'fulllab-3d-test.cjs');
const r = spawnSync(process.execPath, [test, path.join(app, 'zones', 'lab')], { stdio: 'inherit' });
process.exit(r.status == null ? 1 : r.status);