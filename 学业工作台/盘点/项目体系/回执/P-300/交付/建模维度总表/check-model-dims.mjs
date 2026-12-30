import fs from 'node:fs';
const t=fs.readFileSync(new URL('./建模维度总表-v1.md',import.meta.url),'utf8');
const dims=['0D','1D','2D','3D'];let ok=0,bad=[];
for(const s of ['化学','物理','生物']){
  const line=t.split('\n').find(l=>l.startsWith('| '+s+' |'));
  if(!line){bad.push(s);continue;}
  const cells=line.split('|').map(x=>x.trim()).slice(2,6);
  cells.forEach((c,i)=>{if(c&&c.length>1)ok++;else bad.push(s+' '+dims[i]);});
}
console.log(`三科×四维 ${ok}/12 非空，缺 ${bad.length}`,bad.join(','));
process.exit(bad.length?1:0);
