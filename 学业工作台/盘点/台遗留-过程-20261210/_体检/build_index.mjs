import fs from 'fs';
import path from 'path';
const TAI='E:/高中系统工程/产出物/台';
const BR='E:/高中系统工程/总档案/01-规划/40-草案与历史/分支草案';

function pair(s,start){let p=-1;for(let q=start;q<s.length;q++){if(s[q]==='{'||s[q]==='['){p=q;break;}}if(p<0)return null;let d=0,instr=false,esc=false;for(let q=p;q<s.length;q++){const c=s[q];if(instr){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')instr=false;continue;}if(c==='"'){instr=true;continue;}if(c==='{'||c==='[')d++;else if(c==='}'||c===']'){d--;if(d===0)return JSON.parse(s.slice(p,q+1));}}return null;}
function byVar(s,name){const m=new RegExp('(?:var|const|let)\\s+'+name+'\\s*=').exec(s);if(!m)return null;return pair(s,m.index+m[0].length);}
function byMarker(s,mk){const i=s.indexOf(mk);if(i<0)return null;return pair(s,i+mk.length);}
const cut=(v,n)=>{v=String(v==null?'':v).replace(/\\s+/g,' ').trim();return v.length>n?v.slice(0,n)+'…':v;};
const E=[]; const SEEN=new Set();
/* 短查询键：取名称里自然分隔符前的片段（≤12 字），供壳侧搜索框精确命中；太长整句反而搜不到 */
function qkey(name){
  var v=String(name==null?'':name).trim();
  var m=/^([^：:，,。（(\s]{2,12})/.exec(v);
  return (m?m[1]:v.slice(0,10))||v.slice(0,10);
}
const add=(type,name,subject,tai,view,sum,id)=>{ /* 2026-11-24 去冗余：同台同视图同名同类型去重；子台 Q: 短查询键保留 */ var loc=id?String(id):(tai&&tai!=='master'?('Q:'+qkey(name)):''); var rec=[type,cut(name,60),subject||'',tai,view,cut(sum,60),loc]; var k=type+'|'+rec[1]+'|'+tai+'|'+view; if(SEEN.has(k))return; SEEN.add(k); E.push(rec); };

/* ---------- 主台 ---------- */
const ms=fs.readFileSync(path.join(TAI,'学科控制台','学业知识库.html'),'utf8');
const D=byVar(ms,'D');
for(const k of Object.keys(D.cards)){const c=D.cards[k];if(c.n)continue;add('概念卡',c.c,c.s,'master','cards',(c.d||'')+' '+(c.b||'')+' '+(c.ex||''),k);}
for(const k of Object.keys(D.terms)){const t=D.terms[k];add('术语',k.split('|')[1],k.split('|')[0],'master','terms',(t.en||'')+' '+(t.gaokao||''));}
for(const e of (D.examaxis||[]))add('考点',e.name||e.code,e.subject,'master','exam',(e.how||'')+' '+(e.trap||''));
for(const e of (D.exam_discern||[]))add('考点辨析',e.name||e.code,e.subject,'master','exam',(e.discern||'')+' '+(e.trap||''));
for(const e of (D.secondary||[]))add('二级结论',(e.mod||'')+' · '+cut(e.text,30),e.s,'master','sec',e.text);
for(const e of (D.answer_format||[]))add('答题格式',e['编号']+' '+(e['题型']||''),e['学科'],'master','format',e['卷面格式（现场怎么写）']);
for(const e of ((D.tables&&D.tables.items)||[]))add('知识表',e.name,e.sub,'master','tables',(e.id||'')+' '+(e.kind||'')+' '+(e.grade||''));
for(const e of (D.enrich||[]))add('内容增补',e['概念短名称'],e['学科'],'master','enrich',(e['中性编号']||'')+' '+(e['核心规格']||''));
for(const e of (D.homonym||[]))add('同名异义',e.w,'','master','homo',e.intro);
for(const k of Object.keys(D.quiz||{})){const q=D.quiz[k];add('题库',(q.no||'')+' '+cut(q.q,24),'','master','quiz',q.q,k);}

/* ---------- 词汇台 ---------- */
const vs=fs.readFileSync(path.join(BR,'词汇台','词汇控制台-壳-v0.3.html'),'utf8');
const VD=byVar(vs,'DATA');
const L0=byMarker(vs,'DATA["L0"]=');
const WFL=byMarker(vs,'DATA["V2-WORDFORM-LOC"]=');
for(const r of (VD['TB-英034']||{}).rows||[])add('词根',r[1],'英语','vocab','root',r[2]+' '+r[4]);
for(const r of (VD['TB-英035']||{}).rows||[])add('前缀',r[1],'英语','vocab','prefix',r[2]+' '+r[4]);
for(const r of (VD['TB-英036']||{}).rows||[])add('后缀',r[1],'英语','vocab','suffix',r[2]+' '+r[4]);
for(const r of (VD['TB-英037']||{}).rows||[])add('音变规律',r[1],'英语','vocab','sound',r[2]);
for(const r of (VD['TB-英053']||{}).rows||[])add('高频义项',r[0],'英语','vocab','sense',r[1]);
for(const r of (VD['TB-英054']||{}).rows||[])add('词根族命中',r[0],'英语','vocab','hit',(r[2]||'')+' '+(r[4]||''));
for(const r of (VD['TB-英055']||{}).rows||[])add('词条',r[0],'英语','vocab','hit',(r[2]||'')+' '+(r[3]||''));
for(const r of (L0&&L0.rows)||[])add('3500词',r[0],'英语','vocab','l0',(r[3]||'')+' '+(r[7]||''));
for(const r of (((WFL||{}).rows)||[]))add('构词法栏目',r[6]||r[3],'英语','vocab','locator',(r[1]||'')+' '+(r[2]||'')+' '+(r[4]||'')+' '+(r[5]||''));

/* ---------- 语法台 ---------- */
const gs=fs.readFileSync(path.join(BR,'语法台','语法控制台-壳-v0.2.html'),'utf8');
const GD=byVar(gs,'__GDATA_INLINE')||byVar(gs,'GDATA');
for(const it of ((GD.data.gaokaoFillBlanks||{}).items)||[])add('语法条目',(it.year||'')+' '+(it.paper||'')+' 第'+(it.qRange||''),'英语','grammar','gfb',(it.point||'')+' '+(it.q||''));
for(const it of ((GD.data.g5Anchors||{}).items)||[])add('G5锚点',it.anchorId+' '+(it.chapter||''),'英语','grammar','g5aw',(it.nature||'')+' '+(it.quote||''));
for(const it of ((GD.data.knowledgeTableMounts||{}).items)||[])add('语法知识表',it.name,'英语','grammar','browse',(it.topic||'')+' '+(it.file||''));
for(const it of ((GD.data.examRecurrence||{}).items)||[])add('考点复现证据',it.point,'英语','grammar','recur',(it.exams||'')+' '+(it.frequency||'')+' '+(it.takeaway||''));
for(const it of ((GD.data.examZeroEvidence98||{}).items)||[])add('零星空证据',it.id+' '+(it.cat||''),'英语','grammar','zero',(it.point||'')+' '+(it.exams||'')+' '+(it.takeaway||''));
for(const it of ((GD.data.examSourceRuling||{}).items)||[])add('卷次口径',it.id+' '+(it.cat||''),'英语','grammar','gruling',(it.conclusion||'')+' '+(it.org||'')+' '+(it.takeaway||''));
for(const it of ((GD.data.examRecurrence94||{}).items)||[])add('词类复现',it.id+' '+(it.cat||''),'英语','grammar','evid',(it.point||'')+' '+(it.frequency||'')+' '+(it.takeaway||''));
for(const it of ((GD.data.examRecurrence97||{}).items)||[])add('从句时态复现',it.id+' '+(it.cat||''),'英语','grammar','evid',(it.point||'')+' '+(it.exams||'')+' '+(it.takeaway||''));
for(const it of ((GD.data.examBlankCheck2026||{}).items)||[])add('10空核验',it.id+' '+(it.q||''),'英语','grammar','evid',(it.point||'')+' '+(it.answer||''));
for(const it of ((GD.data.examBlankEvidence||{}).items)||[])add('原卷取证',(it.id||'')+' Q'+(it.q||''),'英语','grammar','evid',(it.sentence||'').slice(0,60)+' '+(it.answer||''));

/* ---------- 结构参考库（外包采集骨架，只登记结构不转正） ---------- */
try {
  const SR = JSON.parse(fs.readFileSync(path.join(TAI,'子台数据','structRef.json'),'utf8')).data;
  for (const p of (SR.packs||[])) add('结构参考包', p.id+' '+cut(p.title||'',30), p.owner||'', 'master', 'structref', (p.use||'')+' '+p.items.length+' 条骨架');
} catch(e){}

/* ---------- 方法台 ---------- */
const mts=fs.readFileSync(path.join(BR,'方法台','方法台-壳-v0.1.html'),'utf8');
const MD=byVar(mts,'MDATA');
for(const m of MD.data.methods||[])add('方法卡',m.name,m.s,'method','cards',(m.when||'')+' '+(m.fail||''));
for(const m of MD.data.errorTags||[])add('错因标签',m.tag,m.subject,'method','errretry',(m.scene||'')+' '+(m.source||''));
for(const m of MD.data.retryLadder||[])add('重试阶梯',m.stage,'','method','errretry',(m.do||'')+' '+(m.source||''));
for(const m of MD.data.examRefs||[])add('真题接口',m.ref+' 第'+(m.no||'')+'题',m.s,'method','exam',(m.year||'')+' '+(m.source||''));
for(const m of (MD.data.m4Matrix||{}).items||[])add('六科矩阵补格',(m[3]||''),(m[1]||''),'method','m4',(m[4]||'')+' '+(m[12]||''));
for(const m of MD.data.thoughtMap||[])add('思维导图',m.point,'','method','map',(m.landing||'')+' '+(m.status||''));
for(const g of (MD.data.gaps||[]).filter(function(x){return x.no;}))add('缺口明细',g.no+' '+(g.type||''),g.target||'','method','gaps',(g.priority||'')+' '+(g.gap||'')+' '+(g.ruling||''));

/* ---------- 实验台 ---------- */
const es=fs.readFileSync(path.join(BR,'实验台','实验台-壳-v0.3.html'),'utf8');
const ED=byVar(es,'EDATA');
for(const t of ED.data.terms||[])add('实验用语',t.text,t.subject,'experiment','terms',(t.cat||'')+' '+(t.counter||''));
for(const t of ED.data.errors||[])add('误差规则',t.text,t.subject,'experiment','err',(t.cat||'')+' '+(t.counter||''));
for(const t of ED.data.safety||[])add('安全用语',t.text,t.subject,'experiment','safe',(t.sub||'')+' '+(t.counter||''));
for(const t of ED.data.chemExperiments||[])add('化学实验',t.name,'化学','experiment','list',(t.book||'')+' '+(t.cat||'')+' p'+(t.page||''));
for(const t of ED.data.bioExperiments||[])add('生物实验',t.name,'生物','experiment','list',(t.book||'')+' '+(t.cat||'')+' p'+(t.page||''));for(const f of ED.data.fourPiece||[])add('实验四件',f.name,(f.name.indexOf('测')>=0||f.name.indexOf('伏安')>=0||f.name.indexOf('加速度')>=0||f.name.indexOf('弹簧')>=0)?'物理':'','experiment','four',(f.status||'')+' 等级'+(f.grade||'')+' '+(f.srcFile||''));


/* ---------- 概念台 ---------- */
const cs=fs.readFileSync(path.join(BR,'概念台','概念控制台-壳-v0.5.html'),'utf8');
const CDraw=byVar(cs,'CDATA');
/* 2026-11-24 修：概念壳内联 CDATA 为 {version,data:{...}} 包裹，字段在 CD.data 下（原写 CD.* 静默丢 105 条） */
const CD=(CDraw&&CDraw.data)||CDraw||{};
for(const h of CD.homonym||[])add('同名词',h.w,'','concept','homo',h.intro);
for(const d of (CD.dgRecheck||{}).items||[])add('定义句重核',d.name,d.subject,'concept','dgrecheck',(d.verdict||'')+' '+(d.book||'')+' '+(d.page||''));
for(const c of (CD.curriculumMap||{}).items||[])add('课标映射',c.name,c.subject,'concept','currmap',(c.module||'')+' '+(c.term||''));
for(const u of CD.definitionUpgrades||[])add('定义句升档',u.name||u.c||u.id||'','','concept','upg',JSON.stringify(u).slice(0,60));


/* ---------- 采集台账（ledger.json · 2026-11-22 DSH 接手新增） ---------- */
try {
  const LJ = JSON.parse(fs.readFileSync(path.join(TAI, '子台数据', 'ledger.json'), 'utf8'));
  const LD = (LJ && LJ.data) || {};
  for (const c of (LD.clusters || [])) add('考点簇', c.id + ' ' + cut(c.title, 40), c.sub, 'master', 'ledger', c.src + ':' + c.line);
  for (const e of (LD.episodes || [])) add('集级簇卡', e.ep + ' · ' + e.n + ' 簇', '物理', 'master', 'ledger', e.ids);
  for (const p2 of (LD.packs || [])) add('待审包', p2.id, '', 'master', 'ledger', p2.n + ' 文件 / ' + Math.round(p2.bytes/1024) + 'K 未转正');
} catch (e) { console.error('ledger 索引失败: ' + e.message); }

/* ---------- ZC-10 新台槽直读（写作台/古文台：直接读 子台数据/*.json，不依赖壳内联） ---------- */
function slotEntries(slotPath, tai, tabs) {
  try {
    const j = JSON.parse(fs.readFileSync(slotPath, 'utf8'));
    if (!j || !j.data || j.placeholder) return;
    for (const k of Object.keys(tabs)) {
      for (const x of (j.data[k] || [])) add(tabs[k], (x.title || x.name || ''), '', tai, k, (x.text || '').slice(0, 60), '');
    }
  } catch (e) { console.error('slot 索引失败 ' + slotPath + ': ' + e.message); }
}
slotEntries(path.join(TAI, '子台数据', 'writing.json'), 'writing', { logic: '写作逻辑', skill: '写作技巧', mat: '写作素材', arg: '论证方法', quizexp: '验习题' });
slotEntries(path.join(TAI, '子台数据', 'guwen.json'), 'guwen', { words: '字词积累', trans: '翻译实践', poem: '诗歌情感', device: '表达手法', quizexp: '验习题' });
// 英语学术语料：结构化节选 72 条（全文留原位，只索引节选）
try {
  const EAJSON = JSON.parse(fs.readFileSync(path.join(TAI, '子台数据', 'engAcademic.json'), 'utf8'));
  for (const x of (EAJSON.items || [])) add('英语语料·' + x.genre, x.title, '', 'writing', 'engacad', (x.text || '').slice(0, 60), 'Q:' + x.title.slice(0, 12));
} catch (e) { console.error('英语学术语料索引失败: ' + e.message); }


const manifest=JSON.parse(fs.readFileSync(path.join(TAI,'学科控制台','控制台清单-实时.json'),'utf8'));
const prevJs=fs.existsSync(path.join(TAI,'学科控制台','全局索引-实时.js'))?fs.readFileSync(path.join(TAI, '学科控制台', '全局索引-实时.js'),'utf8'):'';
const pm=/"rev":"r(\d+)-/.exec(prevJs);
const revN=pm?parseInt(pm[1],10)+1:1;
const _d=new Date(), _ds=''+_d.getFullYear()+String(_d.getMonth()+1).padStart(2,'0')+String(_d.getDate()).padStart(2,'0'); const out={rev:'r'+revN+'-'+manifest.version+'-'+_ds,ts:new Date().toISOString(),version:manifest.version,total:E.length,entries:E};
const js='/* 全站搜索索引（build_index.mjs 生成，勿手改）\n * 由各台内联数据+子台数据槽抽取（ZC-10 扩展）：'+E.length+' 条；版本 '+manifest.version+'\n * 条目格式：[类型, 名称, 学科, 台id, 视图, 摘要, 深链id]\n */\nwindow.GSEARCH='+JSON.stringify(out)+';';
fs.writeFileSync(path.join(TAI,'学科控制台','全局索引-实时.js'),js);
const byTai={};for(const e of E)byTai[e[3]]=(byTai[e[3]]||0)+1;
const byType={};for(const e of E)byType[e[0]]=(byType[e[0]]||0)+1;
console.log('total',E.length,'bytes',Buffer.byteLength(js));
console.log('byTai',JSON.stringify(byTai));
console.log('byType',JSON.stringify(byType));