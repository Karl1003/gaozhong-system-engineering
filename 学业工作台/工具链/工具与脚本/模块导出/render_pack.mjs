import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { build } = require(path.join(here, '..', '..', '..', '应用', 'src', 'modules', 'pack-render.js'));

const [, , modelPath, outPath] = process.argv;
const model = JSON.parse(fs.readFileSync(modelPath, 'utf8'));
fs.writeFileSync(outPath, build(model), 'utf8');
