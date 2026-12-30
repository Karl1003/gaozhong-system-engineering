import fs from 'node:fs';import path from 'node:path';import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));const root=path.resolve(here,'../../../../../../..');
const f=path.join(root,'学业工作台/应用/zones/lab/数学演示.html');const t=fs.readFileSync(f,'utf8');
const old=path.resolve(path.dirname(f),'../toolbox/index.html');const nw=path.resolve(path.dirname(f),'../../../工具链/巧传成范/site/index.html');
const r=[];
if(!t.includes("'../toolbox/index.html?embed=1#graph'"))r.push('原路径未找到（页面已改？）');
if(fs.existsSync(old))r.push('原目标存在（补丁不必要）');
if(!fs.existsSync(nw))r.push('新目标不存在');
console.log('数学演示 toolbox 内嵌 校验：'+(r.length?r.join(';'):'PASS')+'（原目标 不存在 / 新目标 存在）');process.exit(r.length?1:0);
