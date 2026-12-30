// 合入后复核：主线已把 dist 前缀 / labNote 合入应用后的实际状态
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));const LAB=path.resolve(here,'../../../../../应用/zones/lab');
const out=[];const ok=(c,m)=>out.push((c?'✓ ':'✗ ')+m);
const plugin=JSON.parse(fs.readFileSync(path.join(LAB,'plugin.json'),'utf8'));
const ents=[['entry',plugin.entry],...Object.entries(plugin.pages||{})].filter(([,v])=>v&&/\.html/.test(v));
const broken=ents.filter(([,v])=>!fs.existsSync(path.join(LAB,v)));
ok(broken.length===0,'入口 0 断链（'+(ents.length-broken.length)+'/'+ents.length+'）');
ok(ents.every(([,v])=>!v.startsWith('dist/')),'入口不再带 dist/ 前缀');
const sb={window:{}};vm.createContext(sb);vm.runInContext(fs.readFileSync(path.join(LAB,'experiments-data.js'),'utf8'),sb);
const labs=sb.window.LAB_CATALOG.labs;const miss=labs.filter(l=>!l.labNote);
ok(miss.length===0,'labNote 全覆盖（'+labs.length+' 张，缺 '+miss.length+'）');
const mf=fs.readFileSync(path.join(LAB,'数学演示.html'),'utf8');
ok(mf.includes("'../toolbox/index.html?embed=1#graph'"),'数学演示 toolbox 路径仍未合入（预期）');
console.log(out.join('\n'));process.exit(out.some(x=>x.startsWith('✗'))?1:0);
