(function(){
'use strict';
var $=function(s){return document.querySelector(s)};
var labs=((window.LAB_CATALOG&&window.LAB_CATALOG.labs)||[]).concat(window.DEMO_EXTRA_LABS||[]);
var SUBJ={WL:{name:'物理',cls:'phy'},HX:{name:'化学',cls:'chem'},SW:{name:'生物',cls:'bio'}};
var VIS_KEY={incline:1,spring:1,projectile:1,circuit:1,bench:1,co2:1,prep:1,titration:1,balance:1,limit:1,microscope:1,plasmolysis:1,respiration:1,pigments:1};
var el={list:$('#demoList'),search:$('#demoSearch'),filters:$('#demoFilters'),canvas:$('#demoCanvas'),title:$('#demoTitle'),meta:$('#demoMeta'),badges:$('#demoBadges'),play:$('#demoPlay'),prev:$('#demoPrev'),next:$('#demoNext'),reset:$('#demoReset'),speed:$('#demoSpeed'),stepCount:$('#demoStepCount'),progress:$('#demoProgress'),dots:$('#demoDots'),stepNo:$('#demoStepNo'),stepTitle:$('#demoStepTitle'),stepOne:$('#demoStepOne'),stepText:$('#demoStepText'),save:$('#demoSave'),copy:$('#demoCopy'),special:$('#demoSpecial'),rx:$('#demoRx'),see:$('#demoSee'),whyNow:$('#demoWhyNow'),trapNow:$('#demoTrapNow'),pointNow:$('#demoPointNow'),why:$('#demoWhy'),purpose:$('#demoPurpose'),essence:$('#demoEssence'),equip:$('#demoEquip'),materials:$('#demoMaterials'),points:$('#demoPoints'),traps:$('#demoTraps'),foot:$('#demoFoot'),random:$('#demoRandom'),countAll:$('#demoCountAll'),hint:$('#demoStageHint'),lens:$('#demoLens'),lensCanvas:$('#demoLensCanvas'),lensTag:$('#demoLensTag'),lensToggle:$('#demoLensToggle'),sticky:$('#demoSticky'),stickyTag:$('#demoStickyTag'),stickyLabel:$('#demoStickyLabel'),stickyRead:$('#demoStickyRead'),stickyTip:$('#demoStickyTip'),stickyTrap:$('#demoStickyTrap'),notes:$('#demoNotes')};
var ctx=el.canvas?el.canvas.getContext('2d'):null;
var lensCtx=el.lensCanvas?el.lensCanvas.getContext('2d'):null;
var LENS=176;
var state={lab:null,step:0,phase:0,time:0,playing:false,done:false,filter:'ALL',q:'',pal:null,savedStep:-1,lens:false,lensZoom:2.4,lensX:480,lensY:260,lensAuto:true,knobs:{},dragKey:null,suppressClick:false};
var notes=null;
var lastTs=0,wheelAcc=0,lastWheel=0,zoomAcc=0;
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function subjOf(l){return SUBJ[l.s]||{name:'实验',cls:'gen'}}
function envOf(){
  var ph=Math.max(0,Math.min(1,state.phase));
  return {step:state.step+1,total:(state.lab&&state.lab.steps||[]).length,phase:ph,p:ph,time:state.time,pal:state.pal||{},playing:state.playing,k:state.knobs||{}};
}
function canInteract(){return !!(state.lab&&window.DemoInteract&&window.DemoInteract.supports(state.lab))}
function resetKnobs(){state.knobs=canInteract()?window.DemoInteract.init(state.lab):{};state.dragKey=null;state.suppressClick=false}
function hintText(){
  var drag=canInteract()?'拖动手柄调参数 · ':'';
  return state.lens?'放大镜：移动鼠标看局部 · 滚轮调倍率 · 点击播放 / 暂停 · Z 关闭':'画布：'+drag+'点击播放 / 暂停 · 滚轮切步 · Z 细节放大';
}
function updateNotes(){
  if(!notes||!state.lab)return;
  var d=detailOf(),e=envOf(),live=null;
  if(window.DemoInteract&&window.DemoInteract.live)live=window.DemoInteract.live(state.lab,state.knobs,e);
  var rows,curve=null;
  if(live){rows=live.rows;curve=live.curve}
  else{var st=stepInfo();rows=[{k:'当前步骤',v:e.step+' / '+e.total},{k:'观察对象',v:d.label||'—'},{k:'读数 / 结论',v:d.read||'—'},{k:'易错提醒',v:st.trap||'—'}]}
  var methods=window.LabMethodData?window.LabMethodData.forLab(state.lab):[];
  notes.update({rows:rows,curve:curve,methods:methods});
}
function detailOf(){
  if(!state.lab||!window.DemoStage||!window.DemoStage.detail)return {scene:'',focus:[480,260],label:'细节与读数',read:'—',tip:'—'};
  return window.DemoStage.detail(state.lab,envOf());
}
function canvasPos(ev){var r=el.canvas.getBoundingClientRect();if(!r.width)return {x:0,y:0};return {x:(ev.clientX-r.left)/r.width*960,y:(ev.clientY-r.top)/r.height*520}}
function applyDrag(ev){if(!state.dragKey||!state.lab||!window.DemoInteract)return;var pos=canvasPos(ev);window.DemoInteract.apply(state.lab,state.knobs,state.dragKey,pos.x,pos.y);draw()}
function visualHref(v){
  if(!v)return '';
  if(window.LabTools&&window.LabTools.visualHref)return window.LabTools.visualHref(v);
  if(v.type==='model')return '模型演示.html#'+v.key;
  if(v.key==='microscope'||v.key==='plasmolysis'||v.key==='respiration'||v.key==='blood'||v.key==='pigments')return '生物演示.html#'+v.key;
  if(v.key==='bench'||v.key==='co2'||v.key==='prep'||v.key==='titration'||v.key==='balance'||v.key==='limit')return '化学演示.html#'+v.key;
  return '物理演示.html#'+v.key;
}
function visualLabel(v){
  if(v.type==='demo')return '打开分步演示：'+(v.label||v.key||'');
  if(v.type==='model')return '打开模型演示：'+v.label;
  return '打开专属交互演示：'+v.label;
}
function procKeyOf(l){
  var v=l&&l.visual;
  if(!v||v.type!=='bench'||!window.LabProcedures)return '';
  var g=l.s==='WL'?'phy':l.s==='HX'?'chem':l.s==='SW'?'bio':'';
  var k=g?g+':'+v.key:'';
  return k&&window.LabProcedures[k]?k:'';
}
function procOf(l){
  var key=procKeyOf(l);
  var map=window.LabStepMap&&window.LabStepMap[l.id];
  if(!key||!map||!window.LabProcedures[key])return null;
  var idx=map[state.step];
  if(idx==null||idx<0)return null;
  return {proc:window.LabProcedures[key],idx:idx};
}
function stepInfo(){
  var l=state.lab;
  if(!l)return {title:'本步操作',op:'—',see:'—',why:'—',trap:'—',point:'—',proc:false};
  var steps=l.steps||[],st=state.step,traps=l.traps||[],points=l.points||[];
  var out={title:'本步操作',op:steps[st]||'—',see:l.see||'—',why:l.why||'—',trap:traps.length?traps[st%traps.length]:'按实验卡要求规范操作',point:points.length?points[st%points.length]:'—',proc:false};
  var hit=procOf(l);
  if(hit&&hit.idx>=0){
    var ps=hit.proc.steps[hit.idx];
    if(ps&&typeof ps==='object'){
      out.title=ps.t||out.title;out.op=ps.do||out.op;out.why=ps.why||out.why;out.trap=ps.trap||out.trap;out.proc=true;
    }
  }
  return out;
}
function filtered(){
  var q=state.q.trim().toLowerCase();
  return labs.filter(function(l){
    if(state.filter!=='ALL'&&l.s!==state.filter)return false;
    if(!q)return true;
    var hay=[l.id,l.title,l.book,l.ch,l.type,l.see,l.why,l.essence,(l.equip||[]).join(' '),(l.materials||[]).join(' '),(l.points||[]).join(' ')].join(' ').toLowerCase();
    return hay.indexOf(q)>=0;
  });
}
function renderList(){
  if(!el.list)return;
  var arr=filtered();
  if(!arr.length){el.list.innerHTML='<div class="demo-empty">没有匹配的实验演示，换个关键词或切换学科。</div>';return}
  var html='';
  arr.forEach(function(l){
    var s=subjOf(l);
    var meta=s.name+' · '+(l.book||'')+' · '+(l.steps||[]).length+' 步';
    var tag=l.visual?(l.visual.type==='model'?'模型':'专属'):'分步';
    html+='<button type="button" class="demo-item'+(state.lab&&state.lab.id===l.id?' on':'')+'" data-id="'+esc(l.id)+'" aria-current="'+(state.lab&&state.lab.id===l.id?'true':'false')+'"><span class="demo-item-id">'+esc(l.id.replace('HX-',''))+'</span><span><span class="demo-item-title">'+esc(l.title)+'</span><span class="demo-item-meta">'+esc(meta)+' · '+tag+'</span></span></button>';
  });
  el.list.innerHTML=html;
}
function renderListActive(){
  if(!el.list)return;
  Array.prototype.forEach.call(el.list.querySelectorAll('.demo-item'),function(b){
    var on=b.getAttribute('data-id')===state.lab.id;
    b.classList.toggle('on',on);
    b.setAttribute('aria-current',on?'true':'false');
    if(on){try{var br=b.getBoundingClientRect(),lr=el.list.getBoundingClientRect();if(br.top<lr.top||br.bottom>lr.bottom)el.list.scrollTop+=br.top-lr.top-(lr.height-br.height)/2}catch(e){}}
  });
}
function setBullets(node,items){
  if(!node)return;
  var a=items||[];
  node.innerHTML=a.length?a.map(function(x){return '<li>'+esc(x)+'</li>'}).join(''):'<li>—</li>';
}
function setChips(node,items){
  if(!node)return;
  var a=items||[];
  node.innerHTML=a.length?a.map(function(x){return '<span class="demo-chip">'+esc(x)+'</span>'}).join(''):'<span class="demo-chip">—</span>';
}
function renderInfo(){
  var l=state.lab;if(!l)return;
  var s=subjOf(l),n=(l.steps||[]).length,sc=window.DemoStage&&window.DemoStage.sceneOf?window.DemoStage.sceneOf(l).name:'';
  el.title.textContent=l.id+' · '+l.title;
  el.meta.textContent=[l.book,l.ch,l.type].filter(Boolean).join(' · ')+' · '+n+' 步 · 场景：'+sc;
  var bd=[];
  bd.push('<span class="pill '+(s.cls==='phy'?'accent':s.cls==='chem'?'amber':'ok')+'">'+esc(s.name)+'</span>');
  if(l.type)bd.push('<span class="pill">'+esc(l.type)+'</span>');
  if(l.rtype)bd.push('<span class="pill">'+esc(l.rtype)+'</span>');
  bd.push('<span class="pill">'+(n)+' 步分步演示</span>');
  bd.push('<span class="pill '+(l.visual?'accent':'')+'">'+(l.visual?'有专属交互演示':'原理示意演示')+'</span>');
  el.badges.innerHTML=bd.join('');
  setBullets(el.purpose,l.purpose);
  el.essence.textContent=(l.essence||l.why||'—');
  setChips(el.equip,l.equip);
  setChips(el.materials,l.materials);
  setBullets(el.points,l.points);
  setBullets(el.traps,l.traps);
  if(el.special){
    if(l.visual){el.special.hidden=false;el.special.href=visualHref(l.visual);el.special.textContent=visualLabel(l.visual)+' →'}
    else el.special.hidden=true;
  }
  if(el.rx){
    if(l.rx){el.rx.hidden=false;el.rx.href='模型演示.html#reaction-'+encodeURIComponent(l.rx);el.rx.textContent='看反应微观演示 →'}
    else el.rx.hidden=true;
  }
  if(el.foot)el.foot.textContent='分步演示由实验卡数据驱动；步骤、现象与原理均来自实验卡原文，画布为原理示意（'+sc+'），不按真实比例。';
  renderStep();
}
function renderStep(){
  var l=state.lab;if(!l)return;
  var steps=l.steps||[],n=steps.length,st=state.step,info=stepInfo();
  el.stepNo.textContent='步骤 '+(st+1)+' / '+n;
  el.stepTitle.textContent=info.title;
  el.stepText.textContent=steps[st]||'—';
  if(el.stepOne)el.stepOne.textContent=info.op;
  var d=detailOf();
  if(el.stickyTag)el.stickyTag.textContent='步骤 '+(st+1)+' / '+n+(info.proc?' · 标准流程':'');
  if(el.stickyLabel)el.stickyLabel.textContent=d.label||'—';
  if(el.stickyRead)el.stickyRead.textContent=d.read||'—';
  if(el.stickyTip)el.stickyTip.textContent=d.tip||'—';
  if(el.stickyTrap)el.stickyTrap.textContent=info.trap;
  if(el.sticky)el.sticky.dataset.scene=d.scene||'';
  el.see.textContent=info.see;
  if(el.whyNow)el.whyNow.textContent=info.why;
  if(el.trapNow)el.trapNow.textContent=info.trap;
  if(el.pointNow)el.pointNow.textContent=info.point;
  el.why.textContent=l.why||'—';
  el.stepCount.textContent=(st+1)+' / '+n;
  el.prev.disabled=st<=0;
  el.next.disabled=st>=n-1;
  if(el.dots){
    var dh='';
    for(var i=0;i<n;i++){
      var cls='demo-dot'+(i===st?' on':(i<st?' done':''));
      dh+='<button type="button" class="'+cls+'" role="tab" aria-selected="'+(i===st?'true':'false')+'" data-step="'+i+'"><b>'+String(i+1).padStart(2,'0')+'</b>步骤 '+(i+1)+'</button>';
    }
    el.dots.innerHTML=dh;
  }
  state.savedStep=-1;
  if(el.save)el.save.textContent='保存到记录本';
  updatePlay();
  updateProgress();
  draw();
}
function updatePlay(){
  if(!el.play)return;
  var l=state.lab,n=l?(l.steps||[]).length:0;
  if(state.done){el.play.textContent='↻ 重播';el.play.title='从第 1 步重新播放'}
  else if(state.playing){el.play.textContent='⏸ 暂停';el.play.title='暂停播放（空格）'}
  else {el.play.textContent='▶ 播放';el.play.title='播放当前步骤（空格）'}
  el.play.setAttribute('aria-pressed',state.playing?'true':'false');
}
function updateProgress(){
  if(!state.lab)return;
  var n=(state.lab.steps||[]).length||1;
  var pct=Math.min(100,((state.step+state.phase)/n)*100);
  if(el.progress)el.progress.style.width=pct.toFixed(2)+'%';
  if(el.stepCount)el.stepCount.textContent=(state.step+1)+' / '+n;
}
function resizeCanvas(){
  if(!el.canvas||!ctx)return;
  var r=el.canvas.getBoundingClientRect();
  if(!r.width)return;
  var dpr=Math.min(2,window.devicePixelRatio||1);
  var w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
  if(el.canvas.width!==w||el.canvas.height!==h){el.canvas.width=w;el.canvas.height=h}
  draw();
}
function placeLens(){
  if(!state.lens||!el.lens||!el.canvas)return;
  var rect=el.canvas.getBoundingClientRect(),wrap=el.canvas.parentElement.getBoundingClientRect();
  if(!rect.width||!wrap.width)return;
  var f=state.lensAuto?detailOf().focus:[state.lensX,state.lensY];
  var ox=el.canvas.offsetLeft||0,oy=el.canvas.offsetTop||0;
  var px=ox+f[0]/960*rect.width;
  var py=oy+f[1]/520*rect.height;
  var r=(el.lens.offsetWidth||LENS)/2;
  px=Math.max(ox+r,Math.min(ox+rect.width-r,px));
  py=Math.max(oy+r,Math.min(oy+rect.height-r,py));
  el.lens.style.left=px.toFixed(1)+'px';
  el.lens.style.top=py.toFixed(1)+'px';
}
function drawLens(){
  if(!state.lens||!el.canvas||!lensCtx||!el.lens||!state.lab)return;
  var cw=el.canvas.width,ch=el.canvas.height;
  if(!cw||!ch)return;
  var d=detailOf(),f=state.lensAuto?d.focus:[state.lensX,state.lensY];
  var wc=el.canvas.getBoundingClientRect().width||960;
  var srcW=(LENS/state.lensZoom)*(cw/wc);
  if(srcW>cw)srcW=cw;
  var cx=f[0]/960*cw,cy=f[1]/520*ch;
  var sx=Math.max(0,Math.min(cw-srcW,cx-srcW/2));
  var sy=Math.max(0,Math.min(ch-srcW,cy-srcW/2));
  lensCtx.clearRect(0,0,LENS,LENS);
  lensCtx.drawImage(el.canvas,sx,sy,srcW,srcW,0,0,LENS,LENS);
  var pal=state.pal||{},cxL=LENS/2,cyL=LENS/2,soviet=document.documentElement.getAttribute('data-base')==='soviet';
  lensCtx.save();
  if(soviet){
    lensCtx.strokeStyle=pal.acc||'';
    lensCtx.lineWidth=2.4;
    lensCtx.beginPath();
    lensCtx.moveTo(cxL-44,cyL);lensCtx.lineTo(cxL-12,cyL);
    lensCtx.moveTo(cxL+12,cyL);lensCtx.lineTo(cxL+44,cyL);
    lensCtx.moveTo(cxL,cyL-44);lensCtx.lineTo(cxL,cyL-12);
    lensCtx.moveTo(cxL,cyL+12);lensCtx.lineTo(cxL,cyL+44);
    lensCtx.stroke();
    lensCtx.strokeStyle=pal.text||'';
    lensCtx.lineWidth=2;
    lensCtx.strokeRect(cxL-7,cyL-7,14,14);
    lensCtx.beginPath();
    for(var si=0;si<4;si++){var sa=Math.PI/4+si*Math.PI/2;lensCtx.moveTo(cxL+Math.cos(sa)*46,cyL+Math.sin(sa)*46);lensCtx.lineTo(cxL+Math.cos(sa)*58,cyL+Math.sin(sa)*58)}
    lensCtx.stroke();
    lensCtx.fillStyle=pal.acc||'';
    lensCtx.fillRect(cxL-2.5,cyL-2.5,5,5);
  }else{
    lensCtx.strokeStyle=pal.acc||'';
    lensCtx.lineWidth=1.4;
    lensCtx.beginPath();
    lensCtx.moveTo(cxL-20,cyL);lensCtx.lineTo(cxL-7,cyL);
    lensCtx.moveTo(cxL+7,cyL);lensCtx.lineTo(cxL+20,cyL);
    lensCtx.moveTo(cxL,cyL-20);lensCtx.lineTo(cxL,cyL-7);
    lensCtx.moveTo(cxL,cyL+7);lensCtx.lineTo(cxL,cyL+20);
    lensCtx.stroke();
    lensCtx.beginPath();lensCtx.arc(cxL,cyL,6,0,Math.PI*2);lensCtx.stroke();
    lensCtx.strokeStyle=pal.acc2||'';
    lensCtx.lineWidth=1.8;
    for(var ci=0;ci<4;ci++){var ca=Math.PI/4+ci*Math.PI/2;lensCtx.beginPath();lensCtx.arc(cxL,cyL,52,ca-0.2,ca+0.2);lensCtx.stroke()}
    lensCtx.fillStyle=pal.acc||'';
    lensCtx.fillRect(cxL-1,cyL-1,2,2);
  }
  lensCtx.restore();
  if(el.lensTag)el.lensTag.textContent=state.lensZoom.toFixed(1)+'×';
  el.lens.title=d.label+'：'+d.read;
  placeLens();
}
function setLens(on){
  state.lens=!!on;
  if(el.lens)el.lens.hidden=!state.lens;
  if(el.lensToggle){el.lensToggle.setAttribute('aria-pressed',state.lens?'true':'false');el.lensToggle.classList.toggle('on',state.lens)}
  if(el.hint)el.hint.textContent=hintText();
  if(state.lens){state.lensAuto=true;draw()}
}
function setZoom(z){
  state.lensZoom=Math.max(1.5,Math.min(4,Math.round(z*10)/10));
  if(el.lensTag)el.lensTag.textContent=state.lensZoom.toFixed(1)+'×';
  if(state.lens)drawLens();
}
function draw(){
  if(!state.lab||!ctx||!el.canvas)return;
  if(!state.pal&&window.DemoStage)state.pal=window.DemoStage.palette();
  var ctx2=ctx,cw=el.canvas.width,ch=el.canvas.height;
  if(!cw||!ch)return;
  ctx2.save();
  ctx2.setTransform(cw/960,0,0,ch/520,0,0);
  if(window.DemoStage)window.DemoStage.draw(ctx2,state.lab,envOf());
  if(window.DemoInteract)window.DemoInteract.draw(ctx2,state.lab,state.knobs,envOf());
  ctx2.restore();
  updateNotes();
  if(state.lens)drawLens();
}
function stepKey(id){return 'wb-demo-step:'+id}
function loadStep(id,n){try{var v=parseInt(sessionStorage.getItem(stepKey(id)),10);if(isFinite(v))return Math.max(0,Math.min(Math.max(0,n-1),v))}catch(e){}return 0}
function saveStep(){if(!state.lab)return;try{sessionStorage.setItem(stepKey(state.lab.id),String(state.step))}catch(e){}}
function open(id,opt){
  var l=null;
  for(var i=0;i<labs.length;i++)if(labs[i].id===id){l=labs[i];break}
  if(!l)return false;
  var total=(l.steps||[]).length;
  state.lab=l;state.step=loadStep(l.id,total);state.phase=0;state.time=0;state.done=false;state.playing=opt&&opt.paused?false:true;state.savedStep=-1;state.lensAuto=true;resetKnobs();
  if(el.hint)el.hint.textContent=hintText();
  if(!(opt&&opt.fromHash)){var h='#'+l.id;if(location.hash!==h){try{history.pushState(null,'',h)}catch(e){try{location.hash=l.id}catch(e2){}}}}
  renderInfo();
  renderListActive();
  try{localStorage.setItem('wb-demo-last-id',l.id)}catch(e3){}
  return true;
}
function jump(step,keepPlay){
  var l=state.lab;if(!l)return;
  var n=(l.steps||[]).length;
  step=Math.max(0,Math.min(n-1,step));
  if(step===state.step&&keepPlay)return;
  state.step=step;state.phase=0;state.done=false;state.playing=keepPlay?true:false;
  saveStep();
  renderStep();
}
function togglePlay(){
  var l=state.lab;if(!l)return;
  if(state.done){state.step=0;state.phase=0;state.done=false;state.playing=true;saveStep();renderStep();return}
  state.playing=!state.playing;
  updatePlay();
}
function copyText(s){
  if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(s).catch(function(){fallbackCopy(s)});
  return Promise.resolve(fallbackCopy(s));
}
function fallbackCopy(s){
  try{var ta=document.createElement('textarea');ta.value=s;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta)}catch(e){}
}
function currentText(){
  var l=state.lab;if(!l)return '';
  var info=stepInfo();
  return '【'+l.id+'】'+l.title+'\n步骤 '+(state.step+1)+'/'+(l.steps||[]).length+'：'+info.op+'\n看什么：'+info.see+'\n为什么：'+info.why+'\n易错：'+info.trap+'\n考点：'+info.point+'\n本质：'+(l.essence||'');
}
function frame(ts){
  var dt=Math.min(0.06,lastTs?Math.max(0,(ts-lastTs)/1000):0);
  lastTs=ts;
  if(state.lab&&state.playing){
    var speed=parseFloat(el.speed?el.speed.value:'1')||1;
    var n=(state.lab.steps||[]).length||1;
    var dur=state.lab.id.indexOf('SW-')===0?4.2:3.6;
    state.phase+=dt*speed/dur;
    state.time+=dt*speed;
    if(state.phase>=1){
      if(state.step<n-1){state.step++;state.phase=0;saveStep();renderStep();}
      else{state.phase=1;state.playing=false;state.done=true;updatePlay();draw();}
    }else{draw();updateProgress();}
  }
  requestAnimationFrame(frame);
}
function syncHash(){
  var h=decodeURIComponent((location.hash||'').replace(/^#/,''));
  if(!h)return;
  if(/^(WL|HX|SW)-/.test(h)||h==='HX-LAB-1'||h==='HX-LAB-2'||h==='HX-LAB-3'||h==='HX-LAB-4'||h==='HX-LAB-11'){
    if(!state.lab||state.lab.id!==h)open(h,{fromHash:true});
  }
}
function init(){
  if(!el.list||!el.canvas)return;
  state.pal=window.DemoStage?window.DemoStage.palette():null;
  if(el.notes&&window.LabLiveNotes)notes=window.LabLiveNotes.mount(el.notes,{collapsed:false});
  el.countAll.textContent=String(labs.length);
  try{var sp=new URLSearchParams(location.search).get('s');if(sp&&SUBJ[sp])state.filter=sp}catch(e){}
  if(state.filter!=='ALL'){
    Array.prototype.forEach.call(el.filters.querySelectorAll('.demo-filter'),function(b){b.classList.toggle('on',b.getAttribute('data-sub')===state.filter)});
  }
  el.list.addEventListener('click',function(ev){
    var b=ev.target.closest?ev.target.closest('.demo-item'):null;
    if(!b)return;
    open(b.getAttribute('data-id'));
  });
  el.search.addEventListener('input',function(){state.q=el.search.value||'';renderList()});
  el.filters.addEventListener('click',function(ev){
    var b=ev.target.closest?ev.target.closest('.demo-filter'):null;if(!b)return;
    state.filter=b.getAttribute('data-sub')||'ALL';
    Array.prototype.forEach.call(el.filters.querySelectorAll('.demo-filter'),function(x){x.classList.toggle('on',x===b)});
    renderList();
  });
  el.play.addEventListener('click',togglePlay);
  el.prev.addEventListener('click',function(){jump(state.step-1,true)});
  el.next.addEventListener('click',function(){jump(state.step+1,true)});
  el.reset.addEventListener('click',function(){state.step=0;state.phase=0;state.time=0;state.done=false;state.playing=true;resetKnobs();renderStep()});
  el.dots.addEventListener('click',function(ev){
    var b=ev.target.closest?ev.target.closest('[data-step]'):null;if(!b)return;
    jump(parseInt(b.getAttribute('data-step'),10),true);
  });
  el.canvas.addEventListener('click',function(ev){if(state.suppressClick){state.suppressClick=false;return}togglePlay()});
  var sh=document.createElement('div'); sh.className='demo-stage-help'; sh.id='demoStageHelp'; sh.setAttribute('role','dialog'); sh.setAttribute('aria-label','当前步骤与器材'); document.body.appendChild(sh);
  function hideStageHelp(){ sh.classList.remove('show'); }
  function showStageHelp(x,y){
    var l=state.lab; if(!l) return;
    var st=stepInfo(), n=(l.steps||[]).length;
    var eq=(l.equip||[]).map(function(v){return typeof v==='string'?v:(v.name||v.title||'')}).filter(Boolean).join('、');
    var mat=(l.materials||[]).map(function(v){return typeof v==='string'?v:(v.name||v.title||'')}).filter(Boolean).join('、');
    sh.innerHTML='<button type="button" class="dsh-close" aria-label="关闭说明">×</button><div class="dsh-kicker">分步演示 · 右键查看</div><b>'+esc(l.title)+'</b>'+
      '<p>'+esc('第 '+(state.step+1)+' / '+Math.max(1,n)+' 步：'+(st.op||'—'))+'</p>'+
      (eq?'<div class="dsh-row"><span>器材</span>'+esc(eq)+'</div>':'')+
      (mat?'<div class="dsh-row"><span>药品</span>'+esc(mat)+'</div>':'')+
      (st.trap?'<div class="dsh-row dsh-trap"><span>易错</span>'+esc(st.trap)+'</div>':'')+
      '<p class="dsh-tip">点击播放 / 暂停 · 滚轮切步 · Z 放大细节；手机可左右滑动查看完整画布。</p>';
    sh.classList.add('show');
    var w=sh.offsetWidth, ht=sh.offsetHeight, vw=window.innerWidth, vh=window.innerHeight;
    var left=Math.max(10,Math.min(vw-w-10,x+12)), top=y-ht-12;
    if(top<10) top=y+16; if(top+ht>vh-10) top=Math.max(10,vh-ht-10);
    sh.style.left=left+'px'; sh.style.top=top+'px';
    clearTimeout(sh._t); sh._t=setTimeout(hideStageHelp,14000);
    var cb=sh.querySelector('.dsh-close'); if(cb) cb.addEventListener('click',hideStageHelp);
  }
  el.canvas.addEventListener('contextmenu',function(ev){ ev.preventDefault(); showStageHelp(ev.clientX,ev.clientY); });
  document.addEventListener('click',function(ev){ if(sh.classList.contains('show') && !(ev.target.closest && ev.target.closest('#demoStageHelp'))) hideStageHelp(); });
  if(el.lensToggle)el.lensToggle.addEventListener('click',function(){setLens(!state.lens)});
  el.canvas.addEventListener('pointerdown',function(ev){
    if(!canInteract())return;
    var pos=canvasPos(ev),key=window.DemoInteract.hit(state.lab,state.knobs,pos.x,pos.y,envOf());
    if(!key)return;
    state.dragKey=key;state.suppressClick=true;state.playing=false;state.done=false;state.lensAuto=true;
    updatePlay();
    try{el.canvas.setPointerCapture(ev.pointerId)}catch(e){}
    el.canvas.style.touchAction='none';
    el.canvas.style.cursor='grabbing';
    applyDrag(ev);
    ev.preventDefault();
  });
  el.canvas.addEventListener('pointermove',function(ev){
    if(state.dragKey){applyDrag(ev);ev.preventDefault();return}
    if(canInteract()){
      var pos=canvasPos(ev),hit=window.DemoInteract.hit(state.lab,state.knobs,pos.x,pos.y,envOf());
      el.canvas.style.cursor=hit?'grab':'pointer';
    }
    if(!state.lens||ev.pointerType==='touch')return;
    var r=el.canvas.getBoundingClientRect();
    if(!r.width)return;
    state.lensX=Math.max(0,Math.min(960,(ev.clientX-r.left)/r.width*960));
    state.lensY=Math.max(0,Math.min(520,(ev.clientY-r.top)/r.height*520));
    state.lensAuto=false;
    drawLens();
  });
  function endDrag(ev){
    if(!state.dragKey)return;
    state.dragKey=null;
    el.canvas.style.touchAction='';
    el.canvas.style.cursor='';
    if(ev){try{el.canvas.releasePointerCapture(ev.pointerId)}catch(e){}}
    setTimeout(function(){state.suppressClick=false},90);
  }
  el.canvas.addEventListener('pointerup',endDrag);
  el.canvas.addEventListener('pointercancel',endDrag);
  el.canvas.addEventListener('pointerleave',function(){
    if(!state.dragKey)el.canvas.style.cursor='';
    if(!state.lens)return;
    state.lensAuto=true;
    drawLens();
  });
  el.canvas.addEventListener('wheel',function(ev){
    ev.preventDefault();
    if(state.lens||ev.shiftKey){
      if(!state.lens)setLens(true);
      zoomAcc+=ev.deltaY;
      if(Math.abs(zoomAcc)>=60){setZoom(state.lensZoom+(zoomAcc<0?0.2:-0.2));zoomAcc=0}
      return;
    }
    var now=Date.now();
    wheelAcc+=ev.deltaY;
    if(Math.abs(wheelAcc)>=70&&now-lastWheel>220){var dir=wheelAcc>0?1:-1;wheelAcc=0;lastWheel=now;jump(state.step+dir,true)}
  },{passive:false});
  if(el.save)el.save.addEventListener('click',function(){
    var l=state.lab;if(!l)return;
    if(state.savedStep===state.step)return;
    var sum=((l.steps||[])[state.step]||'').slice(0,120);
    if(window.LabNotebook&&window.LabNotebook.add){window.LabNotebook.add({lab:subjOf(l).name+'·分步演示',experiment:l.title,summary:'步骤 '+(state.step+1)+'/'+(l.steps||[]).length+'：'+sum});state.savedStep=state.step;el.save.textContent='已保存到记录本 ✓'}
  });
  if(el.copy)el.copy.addEventListener('click',function(){copyText(currentText()).then(function(){var old=el.copy.textContent;el.copy.textContent='已复制 ✓';setTimeout(function(){el.copy.textContent=old},1400)});});
  if(el.random)el.random.addEventListener('click',function(){
    var arr=filtered();if(!arr.length)arr=labs;
    var pick=arr[Math.floor(Math.random()*arr.length)];
    if(pick)open(pick.id);
  });
  window.addEventListener('keydown',function(ev){
    var tag=(ev.target&&ev.target.tagName)||'';
    if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||ev.metaKey||ev.ctrlKey||ev.altKey)return;
    if(ev.key==='Escape'){hideStageHelp();return}
    if(ev.code==='Space'||ev.key===' '){ev.preventDefault();togglePlay()}
    else if(ev.key==='ArrowRight'){ev.preventDefault();jump(state.step+1,true)}
    else if(ev.key==='ArrowLeft'){ev.preventDefault();jump(state.step-1,true)}
    else if(ev.key==='r'||ev.key==='R'){ev.preventDefault();state.step=0;state.phase=0;state.time=0;state.done=false;state.playing=true;state.lensAuto=true;resetKnobs();renderStep()}
    else if(ev.key==='z'||ev.key==='Z'){ev.preventDefault();setLens(!state.lens)}
    else if(ev.key==='+'||ev.key==='='){ev.preventDefault();if(!state.lens)setLens(true);setZoom(state.lensZoom+0.2)}
    else if(ev.key==='-'||ev.key==='_'){ev.preventDefault();if(!state.lens)setLens(true);setZoom(state.lensZoom-0.2)}
    else if(ev.key==='0'&&state.lens){ev.preventDefault();setZoom(2.4)}
  });
  window.addEventListener('hashchange',syncHash);
  window.addEventListener('resize',function(){resizeCanvas()});
  if(window.ResizeObserver){try{new ResizeObserver(function(){resizeCanvas()}).observe(el.canvas)}catch(e){}}
  window.addEventListener('lab-base-change',function(){state.pal=window.DemoStage?window.DemoStage.palette():null;draw()});
  renderList();
  var initial=decodeURIComponent((location.hash||'').replace(/^#/,''));
  var ok=false;
  if(initial){for(var i=0;i<labs.length;i++)if(labs[i].id===initial){ok=true;break}}
  if(ok)open(initial,{fromHash:true});
  else{
    var arr=filtered();
    var last='';try{last=localStorage.getItem('wb-demo-last-id')||''}catch(e){}
    var pick=arr.length?arr[0]:labs[0];
    if(last){for(var j=0;j<arr.length;j++)if(arr[j].id===last)pick=arr[j]}
    if(pick)open(pick.id,{fromHash:true});
  }
  resizeCanvas();
  requestAnimationFrame(frame);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.DemoPlayer={open:open,jump:jump,toggle:togglePlay,next:function(){jump(state.step+1,true)},prev:function(){jump(state.step-1,true)},reset:function(){state.step=0;state.phase=0;state.time=0;state.done=false;state.playing=true;state.lensAuto=true;resetKnobs();saveStep();renderStep()},state:function(){return {id:state.lab&&state.lab.id,step:state.step,phase:state.phase,playing:state.playing,done:state.done,knobs:state.knobs,drag:state.dragKey}},interact:function(){return {supported:canInteract(),knobs:state.knobs,drag:state.dragKey}},scene:function(){return state.lab&&window.DemoStage?window.DemoStage.sceneOf(state.lab).name:''},detail:function(){return detailOf()},stepInfo:stepInfo,procKey:function(){return state.lab?procKeyOf(state.lab):''},lens:function(on){if(typeof on==='undefined')return state.lens;setLens(on);return state.lens},zoom:function(z){if(typeof z==='undefined')return state.lensZoom;setZoom(z);return state.lensZoom},lensState:function(){return {on:state.lens,zoom:state.lensZoom,auto:state.lensAuto,x:state.lensX,y:state.lensY}}};
})();