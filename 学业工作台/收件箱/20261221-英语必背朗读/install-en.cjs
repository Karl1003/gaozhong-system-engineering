const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execFileSync}=require('child_process');
const APP='E:\\高中系统工程\\学业工作台\\应用';
const OUT='E:\\高中系统工程\\学业工作台\\收件箱\\20261221-英语必背朗读';
const plan=JSON.parse(fs.readFileSync(path.join(OUT,'en-recite-plan.json'),'utf8'));
let tpl=fs.readFileSync(path.join(APP,'data/templates.js'),'utf8');
let added=0;
for(const p of plan){
  const re=new RegExp("(\\{ id: '"+p.id+"',[^\\n]*?hook: '[^']*')");
  if(!re.test(tpl)){console.log('MISS',p.id);continue;}
  if(tpl.includes(`id: '${p.id}'`) && new RegExp("id: '"+p.id+"'[^\\n]*audio: 'assets/audio/recite/").test(tpl)) continue;
  tpl=tpl.replace(re,`$1, audio: 'assets/audio/recite/${p.file}'`);
  added++;
}
fs.writeFileSync(path.join(APP,'data/templates.js'),tpl,'utf8');
const licPath=path.join(APP,'assets/audio/LICENSE.json');
const lic=JSON.parse(fs.readFileSync(licPath,'utf8'));
const existing=new Set(lic.items.map(x=>x.installed));
for(const p of plan){
  const installed='recite/'+p.file;
  if(existing.has(installed)) continue;
  const full=path.join(APP,'assets/audio',installed);
  const buf=fs.readFileSync(full);
  const dur=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',full],{encoding:'utf8'}).trim());
  lic.items.push({
    installed,kind:'recite',source_raw:'20261221-英语必背朗读/raw/'+p.file,source:"edge-tts 7.4.2（en-US-AriaNeural，-8% 语速，-2Hz 音高，2026-12-21；英语必背句块示范朗读，统一 -16 LUFS）",license:'AI-generated original',bytes:buf.length,sha256:crypto.createHash('sha256').update(buf).digest('hex'),duration_s:+dur.toFixed(3),gain_db:null,loop:false,transcode:'mp3 44.1k mono 96k, loudnorm -16 LUFS',restrictions:'仅本地使用；公开部署前复核生成平台生成内容条款',display_name:'必背英语｜朗读 · '+p.title,category:'recite-yy-'+String(p.no).padStart(2,'0')
  });
}
lic.updated='2026-12-21';
lic.note=(lic.note||'')+' 2026-12-21 增补英语必背 26 组朗读 MP3。';
fs.writeFileSync(licPath,JSON.stringify(lic,null,2),'utf8');
console.log('templates added',added,'license items',lic.items.length);