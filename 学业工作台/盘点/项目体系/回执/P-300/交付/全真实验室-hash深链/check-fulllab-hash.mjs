import fs from 'node:fs';import path from 'node:path';import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));const LAB=path.resolve(here,'../../../../../../应用/zones/lab');
const t=fs.readFileSync(path.join(LAB,'全真实验室.html'),'utf8');const p=JSON.parse(fs.readFileSync(path.join(here,'candidate-patch-fulllab-hash.json'),'utf8'));
const out=[];const ok=(c,m)=>out.push((c?'✓ ':'✗ ')+m);
ok(!t.includes('hashchange'),'当前页面无 hashchange 监听');
ok(/化学/.test(t)&&/生物/.test(t)&&/物理/.test(t),'页面含 化学/生物/物理 实验区文本');
const js=p.steps[0].text.split('<script>')[1].split('</script>')[0];let parsed=true;try{new Function(js);}catch(e){parsed=false;}ok(parsed,'插入脚本可解析');
console.log(out.join('\n'));process.exit(out.some(x=>x.startsWith('✗'))?1:0);
