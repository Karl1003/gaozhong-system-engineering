import fs from 'node:fs';import path from 'node:path';import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));const LAB=path.resolve(here,'../../../../../../应用/zones/lab');
const t=fs.readFileSync(path.join(LAB,'数学演示.html'),'utf8');const p=JSON.parse(fs.readFileSync(path.join(here,'candidate-patch-math-hash.json'),'utf8'));
const out=[];const ok=(c,m)=>out.push((c?'✓ ':'✗ ')+m);
ok(!t.includes('hashchange'),'当前页面无 hashchange 监听（补丁未合入）');
ok(/subtab/.test(t),'页面存在专题按钮（subtab）');
const js=p.steps[0].text.split('<script>')[1].split('</script>')[0];let parsed=true;try{new Function(js);}catch(e){parsed=false;}ok(parsed,'插入脚本可解析');
ok(t.includes('导数与单调性'),'页面含专题名「导数与单调性」（可作深链示例）');
console.log(out.join('\n'));process.exit(out.some(x=>x.startsWith('✗'))?1:0);
