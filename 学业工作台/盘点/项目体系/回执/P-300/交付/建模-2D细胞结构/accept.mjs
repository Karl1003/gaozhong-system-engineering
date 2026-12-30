import fs from 'node:fs';const h=fs.readFileSync(new URL('./细胞结构.html',import.meta.url),'utf8');const f=[];
const m=h.match(/const PARTS=\[([\s\S]*?)\n\];/);if(!m)f.push('缺 PARTS');
const parts=eval('['+m[1]+']');
if(parts.length!==10)f.push('结构数应为 10，实为 '+parts.length);
for(const k of ['细胞壁','细胞膜','细胞质基质','细胞核','液泡','叶绿体','线粒体','核糖体','内质网','高尔基体'])if(!parts.some(p=>p.n===k))f.push('缺 '+k);
if(!h.includes('min-height:44px'))f.push('缺 44px 按钮');
if(!h.includes('window.__cell'))f.push('缺句柄');
if(!h.includes('4–6 μm'))f.push('缺叶绿体尺寸');
console.log('2D 细胞结构 校验：'+(f.length?f.join(';'):'PASS')+'（结构 '+parts.length+' 个）');process.exit(f.length?1:0);
