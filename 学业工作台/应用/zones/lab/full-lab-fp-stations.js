(function(){
  'use strict';
  var D=window.FullLabData, FD=window.FullLabFPData, V=window.FullLabFPViews;
  var cur=null, api=null, timers=[], actFn=null, inFn=null, chFn=null;
  function $(s,r){ var root=r||window.__fpPanelRoot||document; if(root&&root.matches&&root.matches(s)) return root; return root.querySelector(s); }
  function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
  var PHY=window.FullLabPhysics;
  function gNow(){ return PHY?PHY.getG():9.8; }
  function gFmt(v){ return PHY?PHY.fmtG(v):Number(v).toFixed(2); }
  function gTag(){ return PHY?PHY.tag():'教材取值'; }
  function hcNow(){ return PHY?PHY.getHc():1240; }
  function clearTimers(){ timers.forEach(function(t){ clearTimeout(t); }); timers=[]; }
  function setHead(kicker,title){ var k=$('#fpPanelKicker'), t=$('#fpPanelTitle'); if(k) k.textContent=kicker; if(t) t.textContent=title; }
  function note(html,tone){ return '<div class="fp-note'+(tone?' tone-'+tone:'')+'">'+html+'</div>'; }
  function nextHint(text){ return note('<b>下一步提示</b><p>'+esc(text)+'</p>',''); }
  function metric(k,v){ return '<div class="fp-metric"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>'; }
  function slider(label,key,min,max,step,val,unit){ return '<label class="fp-field"><span>'+esc(label)+'</span><input type="range" data-fp-in="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"><b data-fp-out="'+key+'">'+val+' '+esc(unit||'')+'</b></label>'; }
  function select(label,key,options,val){ return '<label class="fp-field"><span>'+esc(label)+'</span><select data-fp-ch="'+key+'">'+options.map(function(o){ return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(val)?' selected':'')+'>'+esc(o[1])+'</option>'; }).join('')+'</select></label>'; }
  function recBtn(st,exp,sum,disabled){ var done=api.isDone(st.id); return '<button type="button" class="fp-btn fp-primary" data-fp-act="record" data-exp="'+esc(exp)+'" data-sum="'+esc(sum)+'"'+(disabled||done?' disabled':'')+'>'+(done?'已记入记录本':'记入记录本')+'</button>'; }
  function ppeGate(st){
    var miss=api.missingPpe(st.requires), all=api.ppeList();
    var html='<div class="fp-sec"><div class="fp-note tone-warn"><b>安全拦截 · 个人防护未就绪</b><p>进入「'+esc(st.name)+'」前需要穿戴：'+esc(miss.map(function(m){ return m.name; }).join('、'))+'。</p></div>';
    html+='<div class="fp-ppe-row">'+all.map(function(p){ var on=api.hasPpe(p.id); return '<button type="button" class="fp-chip'+(on?' on':'')+'" data-fp-act="ppe-toggle" data-ppe="'+esc(p.id)+'">'+esc(p.name)+(on?' · 已穿戴':' · 未穿戴')+'</button>'; }).join('')+'</div>';
    html+='<div class="fp-row"><button type="button" class="fp-btn fp-primary" data-fp-act="ppe-missing">一键穿戴缺失防护</button></div></div>';
    return {html:html};
  }
  function bPpe(st){
    var all=api.ppeList();
    var html='<div class="fp-sec"><p class="fp-lead">点击切换个人防护装备；穿戴状态与当前实验区门禁同步，进入各功能区会自动核验。</p><div class="fp-ppe-row">'+all.map(function(p){ var on=api.hasPpe(p.id); return '<button type="button" class="fp-chip'+(on?' on':'')+'" data-fp-act="ppe-toggle" data-ppe="'+esc(p.id)+'">'+esc(p.name)+(on?' · 已穿戴':' · 未穿戴')+'</button>'; }).join('')+'</div>';
    html+=note('进入实验区前先穿实验服、戴护目镜与手套；离开前按医疗废物/普通垃圾桶分类脱下。','')+'</div>';
    return {html:html};
  }
  function bChemMixCore(st){
    var mem=api.memory, mx=mem.mix||(mem.mix={a:'',b:'',result:null});
    var reagents=D.subjects.chem.reagents;
    var opts='<option value="">选择试剂</option>'+reagents.map(function(r){ return '<option value="'+r.id+'"'+(mx.a===r.id?' selected':'')+'>'+esc(r.name+' · '+r.formula+(r.conc?' '+r.conc:''))+'</option>'; }).join('');
    var optsB='<option value="">选择试剂</option>'+reagents.map(function(r){ return '<option value="'+r.id+'"'+(mx.b===r.id?' selected':'')+'>'+esc(r.name+' · '+r.formula+(r.conc?' '+r.conc:''))+'</option>'; }).join('');
    var html='<div class="fp-sec">'+(st.kind==='hood'?note('<b>通风柜 · 排风运行中</b><p>视窗保持半开，有毒或挥发性反应在此操作；操作后废液分类收集。</p>','ok'):note('<b>岛式中央实验台</b><p>常规混合与观察；若组合会生成有毒气体，系统会拦截并提示转通风柜。</p>',''))+'</div>';
    var hintTxt;
    if(!mx.a||!mx.b) hintTxt='先选好试剂 A 与试剂 B；不确定时可从常见组合入手：酸碱中和、沉淀生成、碳酸盐遇酸（有毒气体操作请到通风柜）。';
    else if(!mx.result) hintTxt='两种试剂已选好，点击「开始混合」。';
    else if(mx.result.msg) hintTxt='先选两种不同的试剂，再点击「开始混合」。';
    else if(mx.result.blocked) hintTxt='这组反应生成有毒或刺激性气体：带着同样两种试剂到通风柜重新混合。';
    else if(mx.result.ok) hintTxt='已出现明显现象，核对方程式与废液类别后记入记录本。';
    else hintTxt='当前组合没有对应教材常见反应；换一组：HCl + NaOH、CuSO₄ + NaOH 或 Na₂CO₃ + HCl（通风柜）。';
    html+='<div class="fp-sec">'+nextHint(hintTxt)+'</div>';
    html+='<div class="fp-sec"><div class="fp-grid2"><label class="fp-field"><span>试剂 A</span><select data-fp-ch="a">'+opts+'</select></label><label class="fp-field"><span>试剂 B</span><select data-fp-ch="b">'+optsB+'</select></label></div><div class="fp-row"><button type="button" class="fp-btn fp-primary" data-fp-act="mix">开始混合</button><button type="button" class="fp-btn" data-fp-act="mix-clear">清空选择</button></div></div>';
    if(mx.result){
      var r=mx.result;
      if(r.msg){ html+='<div class="fp-sec">'+note('<b>还不能开始</b><p>'+esc(r.msg)+'</p>','warn')+'</div>'; }
      else if(r.blocked){ html+='<div class="fp-sec">'+note('<b>安全拦截 · 必须转通风柜</b><p>「'+esc(r.rec.name)+'」会生成有毒或刺激性气体（'+esc(r.rec.eq)+'）。请离开中央台，到通风柜内重新操作。</p>','bad')+'</div>'; }
      else if(!r.ok){ html+='<div class="fp-sec">'+note('<b>未观察到明显现象</b><p>这组试剂在当前条件下没有匹配到教材常见反应。请检查试剂组合与条件；可尝试酸碱中和、沉淀生成、碳酸盐遇酸或配合物显色。</p>','warn')+'</div>'; }
      else {
        var rc=r.rec, used=[mx.a,mx.b].map(function(id){ for(var i=0;i<reagents.length;i++) if(reagents[i].id===id) return reagents[i]; return null; }).filter(Boolean);
        var wastes=used.map(function(x){ return D.wasteTypes[x.waste]||x.waste; }).filter(function(v,i,a){ return a.indexOf(v)===i; }).join(' / ');
        html+='<div class="fp-sec"><div class="fp-result"><div class="fp-result-eq">'+esc(rc.eq)+'</div><div class="fp-result-obs">'+esc(rc.obs)+'</div><div class="fp-result-tags"><span class="fp-pill">'+esc(rc.name)+'</span>'+(rc.gas?'<span class="fp-pill">气体生成</span>':'')+(rc.precip?'<span class="fp-pill">沉淀 '+esc(rc.precip)+'</span>':'')+'<span class="fp-pill">'+esc(wastes)+'</span></div><div class="fp-bubbles" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div><div class="fp-row">'+recBtn(st,rc.name+' · '+st.name,rc.eq+'；'+rc.obs+'；废液分类：'+wastes)+'</div></div>';
      }
    }
    return {html:html,ch:function(el){ if(el.getAttribute('data-fp-ch')==='a') mx.a=el.value; else mx.b=el.value; }};
  }
  function eqState(){
    var mem=api.memory, eq=mem.equip||(mem.equip={});
    if(!eq.benchMode) eq.benchMode='mix';
    if(!eq.hoodMode) eq.hoodMode='mix';
    if(!eq.prepMode) eq.prepMode='slide';
    if(!eq.electro) eq.electro={pair:'zn_cu',elec:'h2so4',ran:false};
    if(!eq.plating) eq.plating={cathode:'iron',bath:'cuso4',on:false};
    if(!eq.waterbath) eq.waterbath={temp:'37',ran:false};
    if(!eq.ester) eq.ester={step:0,error:'',done:false};
    if(!eq.pcr) eq.pcr={cycles:30,stage:0};
    if(!eq.gel) eq.gel={loaded:false,on:false,ran:false,voltage:100,time:25};
    return eq;
  }
  function eqRec(exp,sum){ return '<button type="button" class="fp-btn fp-primary" data-fp-act="record" data-exp="'+esc(exp)+'" data-sum="'+esc(sum)+'">记入记录本</button>'; }
  function eqTabs(mode,tabs){ return '<div class="fp-sec"><div class="fp-row">'+tabs.map(function(t){ return '<button type="button" class="fp-chip'+(mode===t[0]?' on':'')+'" data-fp-act="'+t[2]+'" data-mode="'+t[0]+'">'+esc(t[1])+'</button>'; }).join('')+'</div></div>'; }
  function eqBtns(act,opts,cur){ return '<div class="fp-row">'+opts.map(function(o){ return '<button type="button" class="fp-chip'+(String(cur)===String(o[0])?' on':'')+'" data-fp-act="'+act+'" data-v="'+esc(o[0])+'">'+esc(o[1])+'</button>'; }).join('')+'</div>'; }
  function eqElectroResult(e){
    if(e.pair==='cu_cu') return {ok:false,exp:'原电池 · Cu–Cu',txt:'电流计指针不偏转：两极材料相同，没有电势差，不能构成原电池。',sum:'Cu–Cu 电极组合，电流计不偏转，不能形成原电池。'};
    if(e.elec==='ethanol') return {ok:false,exp:'原电池 · 乙醇',txt:'电流计指针不偏转：乙醇是非电解质，溶液不导电，不能形成闭合原电池回路。',sum:'乙醇为非电解质，电流计不偏转。'};
    if(e.pair==='zn_cu'&&e.elec==='h2so4') return {ok:true,exp:'原电池 · Zn–Cu 稀硫酸',txt:'电流计指针偏转；Zn 片逐渐溶解，Cu 片表面产生气泡。Zn 为负极：Zn−2e⁻=Zn²⁺；Cu 为正极：2H⁺+2e⁻=H₂↑。',sum:'Zn–Cu 稀硫酸原电池：Zn 为负极，Cu 为正极，电流计偏转，Cu 片表面产生气泡。'};
    if(e.pair==='zn_cu'&&e.elec==='cuso4') return {ok:true,exp:'原电池 · Zn–Cu 硫酸铜',txt:'电流计指针偏转；Zn 片逐渐溶解，Cu 片表面析出红色铜。Zn 为负极：Zn−2e⁻=Zn²⁺；Cu 为正极：Cu²⁺+2e⁻=Cu。',sum:'Zn–Cu 硫酸铜原电池：Zn 为负极，Cu 片表面析出红色铜，电流计偏转。'};
    if(e.pair==='fe_cu'&&e.elec==='h2so4') return {ok:true,exp:'原电池 · Fe–Cu 稀硫酸',txt:'电流计指针偏转；Fe 片逐渐溶解，Cu 片表面产生气泡。Fe 为负极：Fe−2e⁻=Fe²⁺；Cu 为正极：2H⁺+2e⁻=H₂↑。',sum:'Fe–Cu 稀硫酸原电池：Fe 为负极，Cu 片表面产生气泡，电流计偏转。'};
    return {ok:true,exp:'原电池 · Fe–Cu 硫酸铜',txt:'电流计指针偏转；Fe 片逐渐溶解，Cu 片表面析出红色铜。Fe 为负极：Fe−2e⁻=Fe²⁺；Cu 为正极：Cu²⁺+2e⁻=Cu。',sum:'Fe–Cu 硫酸铜原电池：Fe 为负极逐渐溶解，Cu 片表面析出红色铜。'};
  }
  function eqBenchElectro(st,eq){
    var e=eq.electro;
    var html='<div class="fp-sec">'+nextHint('选择电极组合与电解质溶液，用导线连接灵敏电流计，观察指针是否偏转及电极现象。')+'</div>';
    html+='<div class="fp-sec"><p class="fp-lead">电极组合</p>'+eqBtns('eq-electro-pair',[['zn_cu','Zn–Cu'],['fe_cu','Fe–Cu'],['cu_cu','Cu–Cu']],e.pair)+'<p class="fp-lead">电解质溶液</p>'+eqBtns('eq-electro-elec',[['h2so4','稀硫酸'],['cuso4','CuSO₄溶液'],['ethanol','乙醇']],e.elec)+'<div class="fp-row"><button type="button" class="fp-btn fp-primary" data-fp-act="eq-electro-run">连接灵敏电流计</button></div>';
    if(e.ran){ var r=eqElectroResult(e); html+='<div class="fp-sec">'+note('<b>'+(r.ok?'电流计指针偏转':'电流计指针不偏转')+'</b><p>'+esc(r.txt)+'</p>',r.ok?'ok':'warn')+'<div class="fp-row">'+eqRec(r.exp,r.sum)+'</div></div>'; }
    html+='</div>';
    return html;
  }
  function eqPlatingResult(p){
    if(p.bath==='nacl') return {ok:false,exp:'电镀 · NaCl 溶液',txt:'NaCl 溶液中没有镀层金属 Cu²⁺，阴极不析出铜，无法完成镀铜；电镀液必须含镀层金属离子（如 CuSO₄ 溶液）。',sum:'用 NaCl 溶液作电镀液：无 Cu²⁺，不能镀铜。'};
    if(p.cathode==='copper') return {ok:false,exp:'电镀 · 铜片镀铜',txt:'阴极也是铜片，表面析出铜但无明显变化；电镀时铁制镀件作阴极，镀层才有实际意义。',sum:'铜片作阴极：无可见镀层变化。'};
    return {ok:true,exp:'电镀 · 铁钉镀铜',txt:'5–10 min 后，铁钉表面覆盖一层红色铜，铜阳极逐渐溶解；阴极 Cu²⁺+2e⁻=Cu，阳极 Cu−2e⁻=Cu²⁺，电镀液浓度基本不变。',sum:'2–3 V 直流电源，铜片接正极、铁钉接负极，CuSO₄ 电镀液：铁钉表面析出红色铜，铜阳极溶解。'};
  }
  function eqBenchPlating(st,eq){
    var p=eq.plating;
    var html='<div class="fp-sec">'+nextHint('电镀前先把铁制镀件打磨、NaOH 除油、稀盐酸除锈并洗净；铜片接电源正极，待镀件接负极，电镀液含镀层金属离子（如 CuSO₄）。')+'</div>';
    html+='<div class="fp-sec"><p class="fp-lead">阴极待镀件</p>'+eqBtns('eq-plating-cathode',[['iron','铁钉'],['copper','铜片']],p.cathode)+'<p class="fp-lead">电镀液</p>'+eqBtns('eq-plating-bath',[['cuso4','CuSO₄溶液'],['nacl','NaCl 溶液']],p.bath)+'<div class="fp-row"><button type="button" class="fp-btn fp-primary" data-fp-act="eq-plating-toggle">'+(p.on?'断开 2–3 V 低压电源':'接通 2–3 V 低压电源')+'</button></div>';
    if(p.on){ var r=eqPlatingResult(p); html+='<div class="fp-sec">'+note('<b>'+(r.ok?'电镀进行中 · 5–10 min':'未形成有效镀层')+'</b><p>'+esc(r.txt)+'</p>',r.ok?'ok':'warn')+'<div class="fp-row">'+eqRec(r.exp,r.sum)+'</div></div>'; }
    html+='</div>';
    return html;
  }
  function eqWaterResult(w){
    if(w.temp==='37') return {ok:true,exp:'温度对唾液淀粉酶活性的影响 · 37 ℃',txt:'溶液遇碘不变蓝（或很浅）：淀粉在唾液淀粉酶作用下水解为麦芽糖；37 ℃ 接近唾液淀粉酶的最适温度，酶活性高。',sum:'37 ℃ 水浴 5 min 后加碘液：不变蓝，淀粉被唾液淀粉酶水解。'};
    if(w.temp==='0') return {ok:false,exp:'温度对唾液淀粉酶活性的影响 · 0 ℃',txt:'溶液变蓝：0 ℃ 低温抑制唾液淀粉酶活性，淀粉几乎未分解。',sum:'0 ℃ 冰水浴后加碘液：变蓝，低温抑制酶活性。'};
    return {ok:false,exp:'温度对唾液淀粉酶活性的影响 · '+w.temp+' ℃',txt:'溶液变蓝：'+w.temp+' ℃ 高温破坏酶的空间结构，唾液淀粉酶失活，淀粉未被分解。',sum:w.temp+' ℃ 水浴后加碘液：变蓝，高温使酶变性失活。'};
  }
  function eqBenchWater(st,eq){
    var w=eq.waterbath;
    var html='<div class="fp-sec">'+nextHint('探究温度对唾液淀粉酶活性的影响：取等量淀粉溶液与唾液淀粉酶液分别在设定温度水浴中保温 5 min，混合后继续保温，滴加碘液观察颜色。')+'</div>';
    html+='<div class="fp-sec"><p class="fp-lead">恒温水浴温度</p>'+eqBtns('eq-water-temp',[['0','0 ℃ 冰水'],['37','37 ℃ 温水'],['60','60 ℃'],['80','80 ℃'],['100','100 ℃ 沸水']],w.temp)+'<div class="fp-row"><button type="button" class="fp-btn fp-primary" data-fp-act="eq-water-run">水浴保温 5 min 后滴加碘液</button></div>';
    if(w.ran){ var r=eqWaterResult(w); html+='<div class="fp-sec">'+note('<b>碘液检测结果</b><p>'+esc(r.txt)+'</p>',r.ok?'ok':'warn')+'<div class="fp-row">'+eqRec(r.exp,r.sum)+'</div></div>'; }
    html+='</div>';
    return html;
  }
  function eqHoodEster(st,eq){
    var es=eq.ester, order=['乙醇+碎瓷片','缓加浓硫酸并冷却','加乙酸','导管口置于 Na₂CO₃ 液面上方','加热反应'];
    var show=['加乙酸','加热反应','乙醇+碎瓷片','导管口置于 Na₂CO₃ 液面上方','缓加浓硫酸并冷却'];
    var hints=['先加入乙醇和碎瓷片（防暴沸）。','边振荡边缓慢加入浓硫酸，冷却后再进行下一步。','冷却后加入乙酸，混合均匀。','导管口应位于饱和 Na₂CO₃ 溶液液面上方，防止倒吸。','水浴/酒精灯加热，冷凝管回流，收集粗乙酸乙酯。'];
    var html='<div class="fp-sec">'+nextHint('乙酸乙酯制备：乙醇 + 乙酸 在浓硫酸催化、加热下生成乙酸乙酯；注意加料顺序、防倒吸与饱和 Na₂CO₃ 接收。')+'</div>';
    if(es.done){
      html+='<div class="fp-sec">'+note('<b>制备完成 · 乙酸乙酯</b><p>饱和 Na₂CO₃ 溶液表面出现油状液体，可闻到果香味；乙酸乙酯难溶于水、密度比水小，在液面上层。饱和 Na₂CO₃ 中和乙酸、溶解乙醇并降低乙酸乙酯的溶解度。</p>','ok')+'<div class="fp-row"><button type="button" class="fp-btn" data-fp-act="eq-ester-reset">重新制备</button>'+eqRec('乙酸乙酯的制备','乙醇+碎瓷片，缓加浓硫酸并冷却后加乙酸，导管口置于饱和 Na₂CO₃ 液面上方加热；生成有果香味的油状乙酸乙酯。')+'</div></div>';
    } else {
      html+='<div class="fp-sec">'+nextHint('下一步：'+order[es.step]+'——'+hints[es.step])+'<div class="fp-steps">'+show.map(function(step){ var done=order.indexOf(step)<es.step; return '<button type="button" class="fp-step'+(done?' on':'')+'" data-fp-act="eq-ester-step" data-step="'+esc(step)+'">'+(done?'✓ ':'')+esc(step)+'</button>'; }).join('')+'</div>';
      if(es.error) html+=note(esc(es.error),'bad');
      html+='<div class="fp-progress-txt">已完成 '+es.step+' / 5 步</div></div>';
    }
    return html;
  }
  function bChemMix(st){
    var eq=eqState();
    if(st.kind==='hood'){
      var hm=eq.hoodMode==='ester'?'ester':'mix';
      var ht=eqTabs(hm,[['mix','试剂混合','eq-hood-tab'],['ester','乙酸乙酯制备','eq-hood-tab']]);
      if(hm==='ester') return {html:ht+eqHoodEster(st,eq)};
      var rc=bChemMixCore(st); rc.html=ht+rc.html; return rc;
    }
    var bm=eq.benchMode;
    if(bm!=='electro'&&bm!=='plating'&&bm!=='waterbath') bm='mix';
    var bt=eqTabs(bm,[['mix','试剂混合','eq-bench-tab'],['electro','原电池','eq-bench-tab'],['plating','电镀','eq-bench-tab'],['waterbath','恒温水浴','eq-bench-tab']]);
    if(bm==='electro') return {html:bt+eqBenchElectro(st,eq)};
    if(bm==='plating') return {html:bt+eqBenchPlating(st,eq)};
    if(bm==='waterbath') return {html:bt+eqBenchWater(st,eq)};
    var r=bChemMixCore(st); r.html=bt+r.html; return r;
  }
  function bInstrument(st){
    var mem=api.memory, ins=mem.instrument||(mem.instrument={mode:'ph',solution:'hcl',calibrated:false,rinsed:false,ph:null,weighSample:'nacl',leveled:false,tare:false,mass:null});
    if(ins.rinsed==null) ins.rinsed=false;
    if(ins.leveled==null) ins.leveled=false;
    var html='<div class="fp-sec"><div class="fp-row"><button type="button" class="fp-chip'+(ins.mode==='ph'?' on':'')+'" data-fp-act="inst-tab" data-tab="ph">pH 计</button><button type="button" class="fp-chip'+(ins.mode==='balance'?' on':'')+'" data-fp-act="inst-tab" data-tab="balance">电子天平</button></div></div>';
    var instHint=ins.mode==='ph'?(ins.calibrated?(ins.ph!=null?'已读到 pH，可记入记录本；换下一个样品前先冲洗电极。':(ins.rinsed?'第三步：点击「测量 pH」读取稳定数值。':'第二步：用蒸馏水冲洗电极并用滤纸吸干（不能擦拭）。')):'第一步：用 pH 4.00 标准缓冲液校准。'):(ins.leveled?(ins.tare?(ins.mass==null?'第三步：点击「称量」读取稳定质量。':'读数稳定，可记入记录本；更换样品需重新去皮。'):'第二步：放称量纸后点击「调零 / 去皮」。'):'第一步：检查水平泡并调平天平。');
    html+='<div class="fp-sec">'+nextHint(instHint)+'</div>';
    if(ins.mode==='ph'){
      var reagents=D.subjects.chem.reagents.filter(function(r){ return FD.chemPh[r.id]!=null; });
      var sopts=reagents.map(function(r){ return '<option value="'+r.id+'"'+(ins.solution===r.id?' selected':'')+'>'+esc(r.name+'（'+r.formula+'）')+'</option>'; }).join('');
      if(mem.lastReaction){ sopts+='<option value="neutral"'+(ins.solution==='neutral'?' selected':'')+'>中和后的溶液（模拟）</option>'; }
      html+='<div class="fp-sec"><p class="fp-lead">测量前先用 pH 4.00 标准缓冲液校准；每测一个样品后用蒸馏水冲洗电极并用滤纸吸干，不能擦拭电极。</p><label class="fp-field"><span>待测溶液</span><select data-fp-ch="solution">'+sopts+'</select></label><div class="fp-row"><button type="button" class="fp-btn'+(ins.calibrated?' fp-on':'')+'" data-fp-act="inst-cal">'+(ins.calibrated?'已校准 · 重新校准':'用 pH 4.00 缓冲液校准')+'</button><button type="button" class="fp-btn'+(ins.rinsed?' fp-on':'')+'" data-fp-act="inst-rinse">'+(ins.rinsed?'已冲洗并吸干':'蒸馏水冲洗并吸干')+'</button><button type="button" class="fp-btn fp-primary" data-fp-act="inst-measure">测量 pH</button></div>';
      if(ins.ph!=null){ var p=ins.ph, judge=p<6.5?'酸性':(p>7.5?'碱性':'近中性'); html+='<div class="fp-read"><span>pH</span><b>'+p.toFixed(2)+'</b><small>'+judge+'</small></div><div class="fp-row">'+recBtn(st,'pH 测量 · '+api.solutionName(ins.solution),'pH = '+p.toFixed(2)+'（'+judge+'）；仪器已用 pH 4.00 缓冲液校准，测量前冲洗并吸干电极。')+'</div>'; }
      html+='</div>';
    } else {
      var wy=[['paper','称量纸（空白）'],['nacl','NaCl 固体'],['cuso4','CuSO₄·5H₂O 晶体'],['filter','滤纸']];
      html+='<div class="fp-sec"><p class="fp-lead">称量前检查天平水平泡并调平；再通电、放称量纸、调零 / 去皮，最后放入样品读取稳定质量。</p>'+select('称量样品','weighSample',wy,ins.weighSample)+'<div class="fp-row"><button type="button" class="fp-btn'+(ins.leveled?' fp-on':'')+'" data-fp-act="inst-level">'+(ins.leveled?'水平泡已居中':'检查水平泡并调平')+'</button><button type="button" class="fp-btn'+(ins.tare?' fp-on':'')+'" data-fp-act="inst-tare">'+(ins.tare?'已调零 / 去皮':'调零 / 去皮')+'</button><button type="button" class="fp-btn fp-primary" data-fp-act="inst-weigh">称量</button></div>';
      if(ins.mass!=null){ html+='<div class="fp-read"><span>读数</span><b>'+ins.mass.toFixed(2)+' g</b><small>稳定</small></div><div class="fp-row">'+recBtn(st,'电子天平称量 · '+api.weighName(ins.weighSample),'调平、调零后称得 '+ins.mass.toFixed(2)+' g（0.01 g 电子天平模拟读数）。')+'</div>'; }
      html+='</div>';
    }
    return {html:html,ch:function(el){ var k=el.getAttribute('data-fp-ch'); if(k==='solution'){ ins.solution=el.value; ins.ph=null; ins.rinsed=false; } else if(k==='weighSample'){ ins.weighSample=el.value; ins.tare=false; ins.mass=null; } }};
  }
  function bStore(st){
    var mem=api.memory, s=mem.store||(mem.store={idx:0,fixed:0,choice:-1,ok:false});
    var c=FD.wasteCases[s.idx%FD.wasteCases.length];
    var html='<div class="fp-sec">'+nextHint('先判断该废液的主要危险性：含重金属、有毒、强氧化性或有机成分优先于一般酸碱；再点对应分类。')+'<p class="fp-lead">核对危险废物类别：按主要危险性优先，重金属、含毒、氧化性、有机优先于一般酸碱。已正确分类 '+s.fixed+' 条。</p><div class="fp-case"><b>待分类：'+esc(c.name)+'</b></div><div class="fp-waste">'+c.opts.map(function(id){ return '<button type="button" class="fp-chip'+(s.choice===id?' on':'')+'" data-fp-act="store-pick" data-opt="'+id+'">'+esc(D.wasteTypes[id]||id)+'</button>'; }).join('')+'</div>';
    if(s.choice>=0){ html+=note('<b>'+(s.ok?'分类正确':'分类不对')+'</b><p>'+(s.ok?esc(c.why):'再想想：先判断该废液是否含重金属、有机物、强氧化性或感染性成分。')+'</p>',s.ok?'ok':'bad'); }
    if(s.ok){ html+='<div class="fp-row"><button type="button" class="fp-btn" data-fp-act="store-next">下一条</button>'+recBtn(st,'危废分类 · '+c.name,c.name+' → '+D.wasteTypes[c.answer]+'；'+c.why)+'</div>'; }
    html+='</div>'+'<div class="fp-sec">'+note('<b>试剂存放规则</b><p>酸与碱分开、氧化剂与还原剂分开、易燃品远离热源；见光易分解的硝酸银避光保存；所有容器标签清楚。</p>','')+'</div>';
    return {html:html};
  }
  function bSafety(st){
    var mem=api.memory, sf=mem.safety||(mem.safety={choice:-1});
    var sc=FD.safetyScenarios[api.subject], chosen=sf.choice>=0?sc.opts[sf.choice]:null;
    var html='<div class="fp-sec">'+nextHint('先看情境中的危险来源，再按「先保护人、再处理试剂」的原则选择处置方式。')+'<div class="fp-case"><b>'+esc(sc.q)+'</b></div><div class="fp-opts">'+sc.opts.map(function(o,i){ return '<button type="button" class="fp-opt'+(sf.choice===i?(o.ok?' on':' bad'):'')+'" data-fp-act="safety-pick" data-i="'+i+'">'+esc(o.t)+'</button>'; }).join('')+'</div>';
    if(chosen) html+=note('<b>'+(chosen.ok?'处置正确':'需要纠正')+'</b><p>'+esc(chosen.why)+'</p>',chosen.ok?'ok':'bad');
    if(chosen&&chosen.ok) html+='<div class="fp-row">'+recBtn(st,'安全应急 · '+api.subjectName(),sc.q+' → '+chosen.t+'；'+chosen.why)+'</div>';
    html+='</div><div class="fp-sec">'+note('<b>应急设施位置</b><p>洗眼器与应急喷淋位于应急冲淋站；灭火器、急救箱与吸附材料在出口附近；紧急情况先保护人并立即报告。</p>','')+'</div>';
    return {html:html};
  }
  function bPrepCore(st){
    var mem=api.memory, sl=mem.slide||(mem.slide={sample:'onion',stain:'碘液',progress:0,error:'',done:false});
    var samples=Object.keys(FD.bioSamples).map(function(k){ return [k,FD.bioSamples[k].name]; });
    var stains=[['碘液','碘液'],['亚甲基蓝','亚甲基蓝'],['清水','清水']];
    var order=['滴液','取材','展平','盖盖玻片'], showOrder=['取材','盖盖玻片','滴液','展平'];
    var html='<div class="fp-sec"><p class="fp-lead">在准备台完成装片：先选样品与染液，再按正确顺序操作。盖盖玻片时一侧先接触液滴，再缓缓放下以避免气泡。</p><div class="fp-grid2">'+select('样品','sample',samples,sl.sample)+select('染液 / 液体','stain',stains,sl.stain)+'</div>';
    if(sl.done){ var sm=FD.bioSamples[sl.sample]; html+=note('<b>装片完成：'+esc(sm.name)+' · '+esc(sl.stain)+'</b><p>'+esc(sm.hint)+'。可将装片带到显微镜室观察。</p>','ok')+'<div class="fp-row"><button type="button" class="fp-btn" data-fp-act="slide-reset">重新制片</button>'+recBtn(st,'临时装片制作 · '+sm.name,sm.name+'，染液：'+sl.stain+'；按滴液→取材→展平→盖盖玻片顺序完成。')+'</div>'; }
    else { var prepSteps=['在载玻片中央滴一滴清水或染液。','用镊子或牙签取少量材料放入液滴。','用解剖针轻轻展平材料，避免重叠。','用镊子夹住盖盖玻片一侧先接触液滴，再缓缓放下，避免气泡。']; html+='<div class="fp-sec">'+nextHint('下一步：'+order[sl.progress]+'——'+prepSteps[sl.progress])+'</div><div class="fp-steps">'+showOrder.map(function(step){ var done=order.indexOf(step)<sl.progress; return '<button type="button" class="fp-step'+(done?' on':'')+'" data-fp-act="slide-step" data-step="'+esc(step)+'">'+(done?'✓ ':'')+esc(step)+'</button>'; }).join('')+'</div>'; if(sl.error) html+=note(esc(sl.error),'bad'); html+='<div class="fp-progress-txt">已正确完成 '+sl.progress+' / 4 步</div>'; }
    html+='</div>';
    return {html:html,ch:function(el){ var k=el.getAttribute('data-fp-ch'); if(k==='sample'){ sl.sample=el.value; sl.stain=FD.bioSamples[sl.sample].stain; sl.progress=0; sl.done=false; sl.error=''; show(); } else if(k==='stain'){ sl.stain=el.value; } }};
  }
  function eqPcrResult(p){
    var n=Math.pow(2,p.cycles), mult=n>=1e9?(n/1e9).toFixed(2)+'×10⁹':(n/1e6).toFixed(1)+'×10⁶';
    return {exp:'DNA 片段的 PCR 扩增',sum:'PCR 循环程序：94 ℃ 变性 30 s、55 ℃ 退火 30 s、72 ℃ 延伸 1 min，共 '+p.cycles+' 个循环；目标片段约扩增 '+mult+' 倍。'};
  }
  function eqPrepPcr(st,eq){
    var p=eq.pcr, stages=['待运行','94 ℃ 预变性 / 变性','55 ℃ 退火','72 ℃ 延伸','循环完成'];
    var html='<div class="fp-sec">'+nextHint('PCR 仪程序通常为 94 ℃ 变性、55 ℃ 退火、72 ℃ 延伸，循环 30 次左右；先在反应管中加入模板 DNA、引物、耐高温 DNA 聚合酶、dNTP 与缓冲液。')+'</div>';
    html+='<div class="fp-sec"><p class="fp-lead">循环数</p>'+eqBtns('eq-pcr-cycles',[[25,'25 次'],[30,'30 次'],[35,'35 次']],p.cycles)+'<div class="fp-meter"><span>PCR 程序状态</span><b id="fpPcrStage">'+esc(stages[p.stage])+'</b><i><em style="width:'+Math.round(p.stage/4*100)+'%"></em></i></div>';
    if(p.stage===0) html+='<div class="fp-row"><button type="button" class="fp-btn fp-primary" data-fp-act="eq-pcr-start">运行 PCR 循环</button></div>';
    if(p.stage===4){ var r=eqPcrResult(p), n=Math.pow(2,p.cycles), mult=n>=1e9?(n/1e9).toFixed(2)+'×10⁹':(n/1e6).toFixed(1)+'×10⁶'; html+='<div class="fp-sec">'+note('<b>扩增完成</b><p>'+p.cycles+' 个循环后，目标片段约扩增 '+mult+' 倍；取 5 μL 产物与载样缓冲液混合，准备琼脂糖凝胶电泳鉴定。</p>','ok')+'<div class="fp-row">'+eqRec(r.exp,r.sum)+'</div></div>'; }
    html+='</div>';
    return html;
  }
  function eqPrepGel(st,eq){
    var g=eq.gel;
    var html='<div class="fp-sec">'+nextHint('琼脂糖凝胶电泳：DNA 带负电，点样孔靠近负极（黑色端）向正极泳动；电压按极间距 1–5 V/cm 设定，待指示剂前沿接近凝胶边缘停止。')+'</div>';
    html+='<div class="fp-sec"><p class="fp-lead">电泳电压</p>'+eqBtns('eq-gel-voltage',[[80,'80 V'],[100,'100 V'],[120,'120 V']],g.voltage)+'<p class="fp-lead">电泳时间</p>'+eqBtns('eq-gel-time',[[20,'20 min'],[25,'25 min'],[30,'30 min']],g.time);
    html+='<div class="fp-row"><button type="button" class="fp-btn'+(g.loaded?' fp-on':'')+'" data-fp-act="eq-gel-load">'+(g.loaded?'已加样（Marker + PCR 产物）':'加样（点入加样孔）')+'</button><button type="button" class="fp-btn fp-primary" data-fp-act="eq-gel-run">接通电源并电泳</button></div>';
    if(g.ran){ html+='<div class="fp-sec">'+note('<b>电泳完成 · 紫外灯下观察</b><p>Marker 泳道：100、250、500、1000 bp 条带清晰；样品泳道：约 500 bp 处出现单一条带，与 Marker 500 bp 对齐，说明 PCR 扩增产物大小约 500 bp。</p>','ok')+'<div class="fp-row">'+eqRec('琼脂糖凝胶电泳鉴定','PCR 产物经 '+g.voltage+' V、'+g.time+' min 琼脂糖凝胶电泳；Marker 100/250/500/1000 bp，样品在约 500 bp 处呈单一条带。')+'</div></div>'; }
    html+='</div>';
    return html;
  }
  function bPrep(st){
    var eq=eqState();
    var pm=eq.prepMode;
    if(pm!=='pcr'&&pm!=='gel') pm='slide';
    var tabs=eqTabs(pm,[['slide','临时装片','eq-prep-tab'],['pcr','PCR 扩增','eq-prep-tab'],['gel','琼脂糖电泳','eq-prep-tab']]);
    if(pm==='pcr') return {html:tabs+eqPrepPcr(st,eq)};
    if(pm==='gel') return {html:tabs+eqPrepGel(st,eq)};
    var r=bPrepCore(st); r.html=tabs+r.html; return r;
  }
  function bMicro(st){
    var mem=api.memory, sl=mem.slide, mi=mem.micro||(mem.micro={sample:(sl&&sl.done?sl.sample:'onion'),objective:10,focus:28,light:70,lowFound:false});
    if(mi.lowFound==null) mi.lowFound=false;
    var sample=mi.sample, sm=FD.bioSamples[sample]||FD.bioSamples.onion, stain=(sl&&sl.done&&sl.sample===sample)?sl.stain:sm.stain;
    var samples=Object.keys(FD.bioSamples).map(function(k){ return [k,FD.bioSamples[k].name]; });
    var html='<div class="fp-sec">';
    if(sl&&sl.done) html+=note('<b>已取用准备台制片</b><p>'+esc(sl.stain)+' · '+esc(FD.bioSamples[sl.sample].name)+'</p>','ok');
    else html+='<div class="fp-grid2">'+select('示范装片（也可先到准备台制片）','sample',samples,sample)+'<div class="fp-static"><span>染液 / 液体</span><b>'+esc(stain)+'</b></div></div>';
    html+='<div class="fp-row"><button type="button" class="fp-chip'+(mi.objective===10?' on':'')+'" data-fp-act="micro-obj" data-obj="10">低倍镜 10×</button><button type="button" class="fp-chip'+(mi.objective===40?' on':'')+'" data-fp-act="micro-obj" data-obj="40">高倍镜 40×</button></div>';
    html+='<div class="fp-canvas-wrap"><canvas id="fpMicroView" width="360" height="210"></canvas></div>';
    html+='<div class="fp-ctrl-grid">'+slider(mi.objective===10?'粗 / 细准焦螺旋':'细准焦螺旋','focus',0,100,1,mi.focus,'')+slider('视野亮度','light',20,100,5,mi.light,'%')+'</div>';
    html+='<div class="fp-row fp-between"><span class="fp-pill" id="fpMicroClarity">清晰度 —</span><span class="fp-pill" id="fpMicroStatus">调焦中</span></div><div id="fpMicroHint"></div><div class="fp-row"><button type="button" class="fp-btn fp-primary" id="fpMicroSave" data-fp-act="micro-save" disabled>记入记录本</button></div>';
    html+='<p class="fp-lead">'+esc(sm.hint)+'。先低倍找到清晰物像并移到视野中央，再换高倍镜，只用细准焦螺旋调清晰；高倍下禁止用粗准焦螺旋。</p></div>';
    return {html:html,ch:function(el){ if(el.getAttribute('data-fp-ch')==='sample'){ mi.sample=el.value; mi.objective=10; mi.focus=28; mi.lowFound=false; show(); } },in:function(el){ var k=el.getAttribute('data-fp-in'); mi[k]=Number(el.value); refreshMicro(); }};
  }
  function refreshMicro(){
    var mem=api.memory, mi=mem.micro, cv=$('#fpMicroView'); if(!cv||!mi) return;
    var sl=mem.slide, sample=mi.sample, sm=FD.bioSamples[sample]||FD.bioSamples.onion, stain=(sl&&sl.done&&sl.sample===sample)?sl.stain:sm.stain;
    V.micro(cv,sample,stain,mi.focus,mi.light,mi.objective);
    var tol=mi.objective===40?12:22, clarity=clamp(1-Math.abs(mi.focus-72)/tol,0,1), sharp=clarity>=0.84;
    if(mi.objective===10&&sharp) mi.lowFound=true;
    var ce=$('#fpMicroClarity'), se=$('#fpMicroStatus'), sb=$('#fpMicroSave'), fo=$('[data-fp-out="focus"]'), lo=$('[data-fp-out="light"]');
    if(fo) fo.textContent=mi.focus+' ';
    if(lo) lo.textContent=mi.light+' %';
    if(ce) ce.textContent='清晰度 '+(clarity*100).toFixed(0)+'%';
    if(se){ se.textContent=sharp?(mi.objective===10?'低倍物像清晰，可转高倍':'高倍物像清晰'):(mi.focus<72?'继续向清晰区调焦':'略微回调细准焦'); se.className='fp-pill'+(sharp?' on':''); }
    var he=$('#fpMicroHint');
    if(he) he.innerHTML=nextHint(mi.objective===10&&!sharp?'先在 10× 低倍镜下调节准焦螺旋，把清晰度调到 84% 以上。':(mi.objective===10?'低倍已找到清晰物像：点击「高倍镜 40×」，换高倍后只用细准焦螺旋重新调清晰。':(sharp?'高倍物像清晰，可记入记录本。':'高倍下只用细准焦螺旋，把清晰度调到 84% 以上。')));
    if(sb) sb.disabled=!sharp;
  }
  function bCulture(st){
    var mem=api.memory, cu=mem.culture||(mem.culture={sample:'air',medium:'beef',step:0,error:'',done:false});
    var samples=Object.keys(FD.cultureSamples).map(function(k){ return [k,FD.cultureSamples[k].name]; });
    var media=Object.keys(FD.bioMedia).map(function(k){ return [k,FD.bioMedia[k].name]; });
    var expected=['消毒台面','灼烧接种环','接种','倒置培养'], showSteps=['灼烧接种环','倒置培养','消毒台面','接种'];
    var html='<div class="fp-sec"><p class="fp-lead">本区为生物安全柜操作台：先选择样品与培养基，再按无菌操作顺序完成接种与培养。</p><div class="fp-grid2">'+select('样品','sample',samples,cu.sample)+select('培养基','medium',media,cu.medium)+'</div>';
    if(cu.sample==='mouth') html+=note('<b>BSL-2 提示</b><p>口腔样品可能含条件致病菌，必须在生物安全柜内操作，废弃物先灭菌。</p>','warn');
    if(cu.done){ var info=FD.cultureSamples[cu.sample]; html+='<div class="fp-canvas-wrap"><canvas id="fpPlateView" width="360" height="210"></canvas></div>'+note('<b>培养完成 · 37 ℃ 24 h</b><p>'+esc(info.name)+'：'+esc(info.shape)+'，共 '+info.colonies+' 个菌落。'+esc(FD.bioMedia[cu.medium].hint)+'。</p>','ok')+'<div class="fp-row"><button type="button" class="fp-btn" data-fp-act="culture-reset">重新接种</button>'+recBtn(st,'接种与培养 · '+info.name,info.name+'接种于'+FD.bioMedia[cu.medium].name+'，37 ℃ 培养 24 h，观察 '+info.shape+'（'+info.colonies+' 个菌落）。')+'</div>'; }
    else { var cultHints=['消毒台面：用 75% 酒精擦拭并紫外消毒。','灼烧接种环：在酒精灯火焰上灼烧后冷却再取菌。','接种：在酒精灯火焰旁把菌液接种到培养基。','倒置培养：盖好培养皿，倒置放入 37 ℃ 培养箱。']; html+='<div class="fp-sec">'+nextHint('下一步：'+expected[cu.step]+'——'+cultHints[cu.step])+'</div><div class="fp-steps">'+showSteps.map(function(step){ var done=expected.indexOf(step)<cu.step; return '<button type="button" class="fp-step'+(done?' on':'')+'" data-fp-act="culture-step" data-step="'+esc(step)+'">'+(done?'✓ ':'')+esc(step)+'</button>'; }).join('')+'</div>'; if(cu.error) html+=note(esc(cu.error),'bad'); html+='<div class="fp-progress-txt">已正确完成 '+cu.step+' / 4 步</div>'; }
    html+='</div>';
    return {html:html,ch:function(el){ var k=el.getAttribute('data-fp-ch'); if(k==='sample') cu.sample=el.value; else if(k==='medium') cu.medium=el.value; cu.step=0; cu.error=''; cu.done=false; show(); }};
  }
  function bWash(st){
    var mem=api.memory, wa=mem.wash||(mem.wash={stage:0,phase:0,done:false});
    var stages=['未装载','已放入灭菌物','已锁紧舱门','参数已设置（121 ℃ / 20 min）','高压灭菌运行中','压力归零，可开舱','已取出并按生物废弃物处置'];
    var washHints=['放入待灭菌培养物或废弃培养皿。','关闭并锁紧灭菌门，确认密封圈到位。','设置 121 ℃、20 min。','启动高压灭菌；等压力表归零后再开舱。','灭菌进行中，保持舱门锁定。','压力已归零，开舱取出并按要求处置。','灭菌完成，可记入记录本。'];
    var html='<div class="fp-sec">'+nextHint('下一步：'+washHints[wa.stage])+'<p class="fp-lead">高压蒸汽灭菌：培养物先灭菌再处置，玻璃载玻片放入锐器盒。压力未归零前不得开门。</p><div class="fp-meter"><span>程序状态</span><b id="fpWashStage">'+esc(stages[wa.stage]||stages[0])+'</b><i><em style="width:'+Math.round(wa.stage/6*100)+'%"></em></i></div>';
    if(wa.stage<4){ html+='<div class="fp-steps">'+stages.slice(0,4).map(function(s,i){ return '<span class="fp-step'+(i<wa.stage?' on':'')+'">'+(i<wa.stage?'✓ ':'')+esc(s)+'</span>'; }).join('')+'</div>'; }
    if(wa.stage===4){ var phases=['升温升压','121 ℃ 维持 20 min','排压冷却至 0 MPa']; html+=note('<b>灭菌进行中</b><p>'+esc(phases[Math.min(2,wa.phase)])+'；压力表未归零前舱门锁定。</p>','warn')+'<div class="fp-progressbar"><i id="fpWashBar" style="width:'+Math.max(12,wa.phase*33)+'%"></i></div>'; }
    html+='<div class="fp-row">';
    if(wa.stage===0) html+='<button type="button" class="fp-btn" data-fp-act="wash-step" data-next="1">放入'+(mem.cultured?'培养物（'+esc(FD.cultureSamples[mem.cultured.sample].name)+'）':'模拟废弃培养皿')+'</button>';
    else if(wa.stage===1) html+='<button type="button" class="fp-btn" data-fp-act="wash-step" data-next="2">关闭并锁紧灭菌门</button>';
    else if(wa.stage===2) html+='<button type="button" class="fp-btn" data-fp-act="wash-step" data-next="3">设置 121 ℃ / 20 min</button>';
    else if(wa.stage===3) html+='<button type="button" class="fp-btn fp-primary" data-fp-act="wash-start">启动高压灭菌</button>';
    else if(wa.stage===5) html+='<button type="button" class="fp-btn fp-primary" data-fp-act="wash-step" data-next="6">确认压力归零，开舱取出</button>';
    if(wa.stage===6){ html+=recBtn(st,'高压蒸汽灭菌','121 ℃、20 min 完成灭菌，压力归零后取出；培养物按生物废弃物处置。'); }
    html+='</div></div>';
    return {html:html};
  }
  function bMech(st){
    var mem=api.memory, me=mem.mech||(mem.mech={tilt:3,dist:0.5,ran:false});
    var html='<div class="fp-sec"><p class="fp-lead">气垫导轨上小车从静止释放（忽略摩擦与空气阻力），挡光条宽 d₀ = 0.050 m；光电门记录挡光时间 Δt。规则：a = g·sinθ，v = √(2as)，Δt = d₀/v（<span id="fpMechLeadG">g = '+gFmt(gNow())+' m·s⁻²（'+gTag()+'）</span>）。</p><div class="fp-ctrl-grid">'+slider('导轨倾角 θ','tilt',1,6,0.5,me.tilt,'°')+slider('释放点到光电门距离 s','dist',0.30,0.80,0.05,me.dist,'m')+'</div><div class="fp-canvas-wrap"><canvas id="fpMechView" width="360" height="210"></canvas></div><div class="fp-metrics" id="fpMechMetrics"></div><div id="fpMechHint"></div><div class="fp-row"><button type="button" class="fp-btn fp-primary" data-fp-act="mech-run">释放小车并计时</button><button type="button" class="fp-btn fp-primary" id="fpMechSave" data-fp-act="mech-save"'+(me.ran?'':' disabled')+'>记入记录本</button></div></div>';
    return {html:html,in:function(el){
      var k=el.getAttribute('data-fp-in'); me[k]=Number(el.value); me.ran=false; refreshMech();
    }};
  }
  function refreshMech(){
    var me=api.memory.mech, cv=$('#fpMechView'); if(!me||!cv) return;
    var g=gNow(), a=g*Math.sin(me.tilt*Math.PI/180), v=Math.sqrt(2*a*me.dist), dt=0.05/v;
    V.track(cv,me.tilt,me.dist,a,v,dt);
    var fo=$('[data-fp-out="tilt"]'), fd=$('[data-fp-out="dist"]'), lg=$('#fpMechLeadG'); if(fo) fo.textContent=me.tilt.toFixed(1)+' °'; if(fd) fd.textContent=me.dist.toFixed(2)+' m'; if(lg) lg.textContent='g = '+gFmt(g)+' m·s⁻²（'+gTag()+'）';
    var box=$('#fpMechMetrics'); if(box) box.innerHTML=metric('加速度 a',a.toFixed(2)+' m·s⁻²')+metric('经过光电门速度 v',v.toFixed(2)+' m·s⁻¹')+metric('挡光时间 Δt',(dt*1000).toFixed(1)+' ms');
    var he=$('#fpMechHint'); if(he) he.innerHTML=nextHint(me.ran?'已测得速度，可记入记录本；改变参数后需重新释放小车。':'先设定倾角与释放距离，再点击「释放小车并计时」；按标准操作可稳定测得 a、v、Δt。');
    var sb=$('#fpMechSave'); if(sb) sb.disabled=!me.ran;
  }
  function bElec(st){
    var mem=api.memory, el=mem.elec||(mem.elec={u:3,r:10,closed:false});
    var ropts=[[5,'5 Ω'],[10,'10 Ω'],[15,'15 Ω'],[20,'20 Ω']].map(function(o){ return '<option value="'+o[0]+'"'+(Number(el.r)===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join('');
    var html='<div class="fp-sec"><p class="fp-lead">电流表串联、电压表并联；在理想电表与理想电源条件下满足 I = U/R（真实实验还要考虑电表内阻与电源内阻）。连接检查无误后再闭合开关。</p><div class="fp-ctrl-grid">'+slider('电源电压 U','u',0,6,0.1,el.u,'V')+'<label class="fp-field"><span>定值电阻 R</span><select data-fp-ch="r">'+ropts+'</select></label></div><div class="fp-canvas-wrap"><canvas id="fpElecView" width="360" height="210"></canvas></div><div class="fp-metrics" id="fpElecMetrics"></div><div id="fpElecHint"></div><div class="fp-row"><button type="button" class="fp-btn fp-primary" data-fp-act="elec-toggle">'+(el.closed?'断开开关':'闭合开关')+'</button><button type="button" class="fp-btn fp-primary" id="fpElecSave" data-fp-act="elec-save"'+(el.closed&&el.u>0?'':' disabled')+'>记入记录本</button></div></div>';
    return {html:html,ch:function(e){ if(e.getAttribute('data-fp-ch')==='r'){ api.memory.elec.r=Number(e.value); refreshElec(); } },in:function(e){ api.memory.elec.u=Number(e.value); refreshElec(); }};
  }
  function refreshElec(){
    var el=api.memory.elec, cv=$('#fpElecView'); if(!el||!cv) return;
    V.circuit(cv,el.u,el.r,el.closed);
    var fo=$('[data-fp-out="u"]'); if(fo) fo.textContent=el.u.toFixed(1)+' V';
    var I=el.closed?el.u/el.r:0; var box=$('#fpElecMetrics'); if(box) box.innerHTML=metric('电压表读数 U',el.closed?el.u.toFixed(1)+' V':'0.0 V')+metric('电流表读数 I',I.toFixed(2)+' A')+metric('电阻 R',el.r+' Ω');
    var he=$('#fpElecHint'); if(he) he.innerHTML=nextHint(!el.closed?'接线检查无误后点击「闭合开关」，再读取电压表与电流表。':(el.u<=0?'电源电压为 0，电流为 0；升高电压后再读数。':'开关已闭合，读数稳定，可记入记录本；改参数后读数实时更新。'));
    var sb=$('#fpElecSave'); if(sb) sb.disabled=!el.closed||el.u<=0;
  }
  function bOptics(st){
    var mem=api.memory, op=mem.optics||(mem.optics={mode:'double',lambda:632.8,d:0.250,L:0.80,dd:9.5,angle:60});
    var tabs=[['double','双缝干涉'],['michelson','迈克尔逊'],['malus','马吕斯定律']].map(function(t){ return '<button type="button" class="fp-chip'+(op.mode===t[0]?' on':'')+'" data-fp-act="optics-mode" data-mode="'+t[0]+'">'+t[1]+'</button>'; }).join('');
    var html='<div class="fp-sec"><p class="fp-lead">激光实验必须佩戴护目镜，光束保持在视线以下，严禁直视激光器或镜面反射光。</p><div class="fp-row">'+tabs+'</div>';
    if(op.mode==='double') html+='<div class="fp-ctrl-grid">'+slider('波长 λ','lambda',400,700,5,op.lambda,'nm')+slider('双缝间距 d','d',0.10,0.50,0.01,op.d,'mm')+slider('双缝到屏距离 L','L',0.40,1.50,0.05,op.L,'m')+'</div>';
    else if(op.mode==='michelson') html+=slider('反射镜位移 Δd','dd',0,15,0.5,op.dd,'μm');
    else html+=slider('检偏器夹角 θ','angle',0,90,1,op.angle,'°');
    html+='<div class="fp-canvas-wrap"><canvas id="fpOpticsView" width="360" height="210"></canvas></div><div class="fp-metrics" id="fpOpticsMetrics"></div><div id="fpOpticsHint"></div><div class="fp-row"><button type="button" class="fp-btn fp-primary" data-fp-act="optics-save">记入记录本</button></div></div>';
    return {html:html,in:function(el){ var k=el.getAttribute('data-fp-in'); op[k]=Number(el.value); refreshOptics(); }};
  }
  function refreshOptics(){
    var op=api.memory.optics, cv=$('#fpOpticsView'); if(!op||!cv) return;
    V.optics(cv,op.mode,op);
    ['lambda','d','L','dd','angle'].forEach(function(k){ var o=$('[data-fp-out="'+k+'"]'); if(o){ var u={lambda:'nm',d:'mm',L:'m',dd:'μm',angle:'°'}[k]; o.textContent=(k==='d'?op[k].toFixed(3):(k==='lambda'?op[k].toFixed(1):op[k].toFixed(k==='angle'?0:(k==='dd'?1:2))))+' '+u; } });
    var box=$('#fpOpticsMetrics'); if(!box) return;
    if(op.mode==='double'){ var sp=op.lambda*1e-9*op.L/(op.d*1e-3)*1000; box.innerHTML=metric('条纹间距 Δy = λL/d',sp.toFixed(3)+' mm')+metric('波长 / 双缝间距',op.lambda.toFixed(1)+' nm / '+op.d.toFixed(3)+' mm'); }
    else if(op.mode==='michelson'){ var N=2*op.dd*1000/632.8; box.innerHTML=metric('条纹移动数 N = 2Δd/λ',N.toFixed(1)+' 条')+metric('He-Ne 波长 λ',632.8+' nm'); }
    else { var rel=Math.pow(Math.cos(op.angle*Math.PI/180),2); box.innerHTML=metric('相对光强 I/I₀ = cos²θ',rel.toFixed(3))+metric('检偏器夹角 θ',op.angle.toFixed(0)+'°'); }
    var he=$('#fpOpticsHint');
    if(he) he.innerHTML=nextHint(op.mode==='double'?'调好波长、双缝间距与屏距后观察条纹：Δy = λL/d；调整完成可记入记录本。':(op.mode==='michelson'?'移动反射镜并数出条纹移动数：N = 2Δd/λ（He-Ne λ = 632.8 nm）；调整完成可记入记录本。':'转动检偏器夹角 θ，光强按 I/I₀ = cos²θ 变化；调整完成可记入记录本。'));
  }
  function bThermal(st){
    var mem=api.memory, th=mem.thermal||(mem.thermal={m1:100,t1:80,m2:100,t2:20,mixed:false,T:0});
    var html='<div class="fp-sec"><p class="fp-lead">量热器混合法：忽略量热器吸热与散热时，热水放热等于冷水吸热，m₁c(T₁−T) = m₂c(T−T₂)，同种液体比热容 c 约去后 T = (m₁T₁ + m₂T₂)/(m₁ + m₂)。</p><div class="fp-ctrl-grid">'+slider('热水质量 m₁','m1',50,200,5,th.m1,'g')+slider('热水初温 T₁','t1',50,90,1,th.t1,'℃')+slider('冷水质量 m₂','m2',50,200,5,th.m2,'g')+slider('冷水初温 T₂','t2',5,30,1,th.t2,'℃')+'</div><div class="fp-canvas-wrap"><canvas id="fpThermalView" width="360" height="210"></canvas></div><div class="fp-metrics" id="fpThermalMetrics"></div><div id="fpThermalHint"></div><div class="fp-row"><button type="button" class="fp-btn fp-primary" data-fp-act="thermal-mix">混合并测终温</button><button type="button" class="fp-btn fp-primary" id="fpThermalSave" data-fp-act="thermal-save"'+(th.mixed?'':' disabled')+'>记入记录本</button></div></div>';
    return {html:html,in:function(el){ var k=el.getAttribute('data-fp-in'); th[k]=Number(el.value); th.mixed=false; refreshThermal(); }};
  }
  function refreshThermal(){
    var th=api.memory.thermal, cv=$('#fpThermalView'); if(!th||!cv) return;
    var T=(th.m1*th.t1+th.m2*th.t2)/(th.m1+th.m2); th.T=T;
    V.thermal(cv,th.m1,th.t1,th.m2,th.t2,th.mixed,T);
    ['m1','t1','m2','t2'].forEach(function(k){ var o=$('[data-fp-out="'+k+'"]'); if(o) o.textContent=th[k]+(k[0]==='m'?' g':' ℃'); });
    var box=$('#fpThermalMetrics'); if(box) box.innerHTML=metric('热平衡温度 T',(th.mixed?T.toFixed(1):'待混合')+(th.mixed?' ℃':''))+metric('热水放热 / 冷水吸热','m₁(T₁−T) = m₂(T−T₂)');
    var he=$('#fpThermalHint'); if(he) he.innerHTML=nextHint(th.mixed?'已测得热平衡温度，可记入记录本；本模型忽略量热器吸热与散热。':'设好冷热水质量与初温（热水初温高于冷水），点击「混合并测终温」。');
    var sb=$('#fpThermalSave'); if(sb) sb.disabled=!th.mixed;
  }
  function bModern(st){
    var mem=api.memory, mo=mem.modern||(mem.modern={lambda:400,w:2.20,intensity:60,on:false});
    var ropts=[[1.90,'W = 1.90 eV'],[2.20,'W = 2.20 eV'],[2.30,'W = 2.30 eV']].map(function(o){ return '<option value="'+o[0]+'"'+(Number(mo.w)===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join('');
    var html='<div class="fp-sec"><p class="fp-lead">遮光调零后，用单色光照射光电管，调节反向电压使光电流为零，读取截止电压 Uc；规则：E = hc/λ ≈ '+hcNow()+'/λ (eV)，eUc = hc/λ − W。</p><div class="fp-ctrl-grid">'+slider('入射光波长 λ','lambda',380,650,10,mo.lambda,'nm')+'<label class="fp-field"><span>阴极材料逸出功 W</span><select data-fp-ch="w">'+ropts+'</select></label>'+slider('光强','intensity',20,100,5,mo.intensity,'%')+'</div><div class="fp-canvas-wrap"><canvas id="fpModernView" width="360" height="210"></canvas></div><div class="fp-metrics" id="fpModernMetrics"></div><div id="fpModernHint"></div><div class="fp-row"><button type="button" class="fp-btn fp-primary" data-fp-act="modern-toggle">'+(mo.on?'关闭光源':'开启单色光')+'</button><button type="button" class="fp-btn fp-primary" id="fpModernSave" data-fp-act="modern-save"'+(mo.on?'':' disabled')+'>记入记录本</button></div></div>';
    return {html:html,ch:function(e){ if(e.getAttribute('data-fp-ch')==='w'){ api.memory.modern.w=Number(e.value); refreshModern(); } },in:function(e){ var k=e.getAttribute('data-fp-in'); api.memory.modern[k]=Number(e.value); refreshModern(); }};
  }
  function refreshModern(){
    var mo=api.memory.modern, cv=$('#fpModernView'); if(!mo||!cv) return;
    var E=hcNow()/mo.lambda, Uc=Math.max(0,E-mo.w);
    V.modern(cv,mo.lambda,mo.w,mo.on,Uc,mo.intensity);
    ['lambda','intensity'].forEach(function(k){ var o=$('[data-fp-out="'+k+'"]'); if(o) o.textContent=mo[k]+(k==='lambda'?' nm':' %'); });
    var box=$('#fpModernMetrics'); if(box) box.innerHTML=metric('光子能量 hc/λ',E.toFixed(2)+' eV')+metric('截止电压 Uc',(Uc>0?Uc.toFixed(2)+' V':'0 V（未发生光电效应）'))+metric('逸出功 W',mo.w.toFixed(2)+' eV');
    var he=$('#fpModernHint'); if(he) he.innerHTML=nextHint(!mo.on?'遮光调零后点击「开启单色光」。':(Uc>0?'已发生光电效应，截止电压 Uc = (hc/λ − W)/e，可记入记录本。':'光子能量低于逸出功，未发生光电效应：降低波长（提高频率）或换逸出功更小的阴极。'));
    var sb=$('#fpModernSave'); if(sb) sb.disabled=!mo.on;
  }
  var builders={ppe:bPpe,bench:bChemMix,hood:bChemMix,instrument:bInstrument,store:bStore,safety:bSafety,prep:bPrep,micro:bMicro,culture:bCulture,wash:bWash,mech:bMech,elec:bElec,optics:bOptics,thermal:bThermal,modern:bModern};
  function drawDynamic(){
    if(!cur) return;
    if(cur.kind==='micro') refreshMicro();
    else if(cur.kind==='mech') refreshMech();
    else if(cur.kind==='elec') refreshElec();
    else if(cur.kind==='optics') refreshOptics();
    else if(cur.kind==='thermal') refreshThermal();
    else if(cur.kind==='modern') refreshModern();
    else if(cur.kind==='culture'&&api.memory.culture&&api.memory.culture.done){ var cv=$('#fpPlateView'), cu=api.memory.culture; if(cv){ var info=FD.cultureSamples[cu.sample]; V.plate(cv,cu.sample,cu.medium,info.colonies,info.color); } }
  }
  function centralClick(e){
    var b=e.target.closest?e.target.closest('[data-fp-act]'):null; if(!b||!cur) return;
    var act=b.getAttribute('data-fp-act'), mem=api.memory;
    if(act==='record'){ api.record(cur,b.getAttribute('data-exp'),b.getAttribute('data-sum')); b.textContent='已记入记录本'; b.disabled=true; return; }
    if(act==='ppe-toggle'){ api.togglePpe(b.getAttribute('data-ppe')); show(); return; }
    if(act==='ppe-missing'){ api.missingPpe(cur.requires).forEach(function(m){ api.togglePpe(m.id); }); show(); return; }
    if(act==='mix'){
      var mx=mem.mix;
      if(!mx.a||!mx.b){ mx.result={ok:false,msg:'先选择两种试剂'}; show(); return; }
      if(mx.a===mx.b){ mx.result={ok:false,msg:'同一种试剂不能互相混合，请选择两种不同试剂'}; show(); return; }
      var rec=null, rs=D.subjects.chem.reactions;
      for(var i=0;i<rs.length;i++){ var nd=rs[i].need; if(nd.length===2&&nd.indexOf(mx.a)>=0&&nd.indexOf(mx.b)>=0) { rec=rs[i]; break; } }
      if(!rec){ mx.result={ok:false}; }
      else if(rec.hood&&cur.kind!=='hood'){ mx.result={ok:false,blocked:true,rec:rec}; }
      else { mx.result={ok:true,rec:rec}; mem.lastReaction=rec.id; }
      show(); return;
    }
    if(act==='mix-clear'){ mem.mix={a:'',b:'',result:null}; show(); return; }
    if(act==='inst-tab'){ mem.instrument.mode=b.getAttribute('data-tab'); show(); return; }
    if(act==='inst-cal'){ mem.instrument.calibrated=true; mem.instrument.rinsed=false; mem.instrument.ph=null; show(); return; }
    if(act==='inst-rinse'){
      var insr=mem.instrument;
      if(!insr.calibrated){ api.toast('先用 pH 4.00 标准缓冲液校准，再冲洗电极','warn'); show(); return; }
      insr.rinsed=true; show(); return;
    }
    if(act==='inst-level'){ mem.instrument.leveled=true; show(); return; }
    if(act==='inst-measure'){
      var ins=mem.instrument;
      if(!ins.calibrated){ api.toast('安全提示：请先用 pH 4.00 缓冲液校准','warn'); show(); return; }
      if(!ins.rinsed){ api.toast('测量前先用蒸馏水冲洗电极并用滤纸吸干，不能擦拭','warn'); show(); return; }
      var sol=ins.solution; ins.ph=sol==='neutral'?7.0:FD.chemPh[sol]; ins.rinsed=false; show(); return;
    }
    if(act==='inst-tare'){
      var ii0=mem.instrument;
      if(!ii0.leveled){ api.toast('称量前先检查水平泡并调平天平','warn'); show(); return; }
      ii0.tare=true; ii0.mass=null; show(); return;
    }
    if(act==='inst-weigh'){
      var ii=mem.instrument;
      if(!ii.leveled){ api.toast('先检查水平泡并调平天平，再调零称量','warn'); show(); return; }
      if(!ii.tare){ api.toast('请先放称量纸并调零 / 去皮','warn'); show(); return; }
      ii.mass={paper:0.00,nacl:2.35,cuso4:3.12,filter:0.86}[ii.weighSample]||0; show(); return;
    }
    if(act==='store-pick'){
      var st=mem.store, c=FD.wasteCases[st.idx%FD.wasteCases.length], pick=b.getAttribute('data-opt');
      if(st.ok) return;
      st.choice=pick; st.ok=pick===c.answer;
      if(st.ok) st.fixed++;
      show(); return;
    }
    if(act==='store-next'){ mem.store.idx++; mem.store.choice=-1; mem.store.ok=false; show(); return; }
    if(act==='safety-pick'){ mem.safety.choice=Number(b.getAttribute('data-i')); show(); return; }
    if(act==='slide-step'){
      var sl=mem.slide, step=b.getAttribute('data-step'), order=['滴液','取材','展平','盖盖玻片'];
      if(sl.done) return;
      if(step===order[sl.progress]){ sl.progress++; sl.error=''; if(sl.progress===4) sl.done=true; }
      else { sl.error='顺序不对：当前应先完成「'+order[sl.progress]+'」。'+(order[sl.progress]==='滴液'?'先在载玻片中央滴一滴液体。':(order[sl.progress]==='取材'?'用镊子或牙签取少量材料放入液滴。':(order[sl.progress]==='展平'?'用解剖针轻轻展平材料，避免重叠。':'用镊子夹住盖玻片一侧先接触液滴，再缓缓放下。'))); }
      show(); return;
    }
    if(act==='slide-reset'){ mem.slide.done=false; mem.slide.progress=0; mem.slide.error=''; show(); return; }
    if(act==='micro-obj'){
      var mi0=mem.micro, obj=Number(b.getAttribute('data-obj'));
      if(obj===40){
        if(mi0.objective===40) return;
        if(!mi0.lowFound){ api.toast('先用低倍镜找到清晰物像并移至视野中央，再换高倍镜','warn'); return; }
        mi0.objective=40; mi0.focus=50; show(); return;
      }
      if(mi0.objective===10) return;
      mi0.objective=10; mi0.focus=28; show(); return;
    }
    if(act==='micro-save'){
      var mi=mem.micro, sm=FD.bioSamples[mi.sample]||FD.bioSamples.onion, tol=mi.objective===40?12:22, clarity=clamp(1-Math.abs(mi.focus-72)/tol,0,1);
      if(clarity<0.84) return;
      api.record(cur,'显微镜观察 · '+sm.name,'放大 '+mi.objective*10+'×，调焦清晰；观察到：'+sm.hint+'。'); b.disabled=true; b.textContent='已记入记录本'; return;
    }
    if(act==='culture-step'){
      var cu=mem.culture, stp=b.getAttribute('data-step'), exp=['消毒台面','灼烧接种环','接种','倒置培养'];
      if(cu.done) return;
      if(stp===exp[cu.step]){ cu.step++; cu.error=''; if(cu.step===4){ cu.done=true; mem.cultured={sample:cu.sample,medium:cu.medium}; } }
      else { cu.error='无菌操作顺序不对：当前应先完成「'+exp[cu.step]+'」'+(exp[cu.step]==='消毒台面'?'（75% 酒精擦拭并紫外消毒）。':(exp[cu.step]==='灼烧接种环'?'（接种环灼烧后冷却再取菌）。':(exp[cu.step]==='接种'?'（在酒精灯火焰旁接种）。':'（平板倒置放入 37 ℃ 培养箱）。'))); }
      show(); return;
    }
    if(act==='culture-reset'){ mem.culture.step=0; mem.culture.done=false; mem.culture.error=''; show(); return; }
    if(act==='wash-step'){ mem.wash.stage=Number(b.getAttribute('data-next')); if(mem.wash.stage===6) mem.wash.done=true; show(); return; }
    if(act==='wash-start'){
      var wa=mem.wash; wa.stage=4; wa.phase=0; show();
      [380,760,1140].forEach(function(ms,i){ timers.push(setTimeout(function(){ if(!cur||cur.id!=='wash') return; wa.phase=i+1; if(wa.phase>=3){ wa.stage=5; } if(cur&&cur.kind==='wash') show(); },ms)); });
      return;
    }
    if(act==='mech-run'){ mem.mech.ran=true; show(); return; }
    if(act==='mech-save'){
      var me=mem.mech; if(!me.ran) return; var g=gNow(), a=g*Math.sin(me.tilt*Math.PI/180), v=Math.sqrt(2*a*me.dist), dt=0.05/v;
      api.record(cur,'光电门测速度','倾角 θ='+me.tilt.toFixed(1)+'°，s='+me.dist.toFixed(2)+' m；g='+gFmt(g)+' m·s⁻²（'+gTag()+'）；a='+a.toFixed(2)+' m·s⁻²，v='+v.toFixed(2)+' m·s⁻¹，挡光时间 '+(dt*1000).toFixed(1)+' ms。'); b.disabled=true; b.textContent='已记入记录本'; return;
    }
    if(act==='elec-toggle'){ mem.elec.closed=!mem.elec.closed; show(); return; }
    if(act==='elec-save'){
      var el=mem.elec; if(!el.closed||el.u<=0) return; var I=el.u/el.r;
      api.record(cur,'伏安法测电阻','U='+el.u.toFixed(1)+' V，R='+el.r+' Ω；电流表读数 I='+I.toFixed(2)+' A，满足 I=U/R。'); b.disabled=true; b.textContent='已记入记录本'; return;
    }
    if(act==='optics-mode'){ mem.optics.mode=b.getAttribute('data-mode'); show(); return; }
    if(act==='optics-save'){
      var op=mem.optics, exp, sum;
      if(op.mode==='double'){ var sp=op.lambda*1e-9*op.L/(op.d*1e-3)*1000; exp='双缝干涉'; sum='λ='+op.lambda.toFixed(1)+' nm，d='+op.d.toFixed(3)+' mm，L='+op.L.toFixed(2)+' m；条纹间距 Δy='+sp.toFixed(3)+' mm。'; }
      else if(op.mode==='michelson'){ var N=2*op.dd*1000/632.8; exp='迈克尔逊干涉'; sum='Δd='+op.dd.toFixed(1)+' μm，λ=632.8 nm；条纹移动 N≈'+N.toFixed(1)+' 条。'; }
      else { var rel=Math.pow(Math.cos(op.angle*Math.PI/180),2); exp='马吕斯定律'; sum='θ='+op.angle.toFixed(0)+'°；I/I₀=cos²θ='+rel.toFixed(3)+'。'; }
      api.record(cur,exp,sum); b.disabled=true; b.textContent='已记入记录本'; return;
    }
    if(act==='thermal-mix'){ mem.thermal.mixed=true; refreshThermal(); show(); return; }
    if(act==='thermal-save'){
      var th=mem.thermal; if(!th.mixed) return; var T=(th.m1*th.t1+th.m2*th.t2)/(th.m1+th.m2);
      api.record(cur,'量热器混合法','m₁='+th.m1+' g，T₁='+th.t1+' ℃；m₂='+th.m2+' g，T₂='+th.t2+' ℃；热平衡温度 T='+T.toFixed(1)+' ℃。'); b.disabled=true; b.textContent='已记入记录本'; return;
    }
    if(act==='modern-toggle'){ mem.modern.on=!mem.modern.on; show(); return; }
    if(act==='modern-save'){
      var mo=mem.modern; if(!mo.on) return; var E=hcNow()/mo.lambda, Uc=Math.max(0,E-mo.w);
      api.record(cur,'光电效应',Uc>0?('λ='+mo.lambda+' nm，W='+mo.w.toFixed(2)+' eV；Uc='+Uc.toFixed(2)+' V。'):('λ='+mo.lambda+' nm，W='+mo.w.toFixed(2)+' eV；光子能量低于逸出功，未发生光电效应。')); b.disabled=true; b.textContent='已记入记录本'; return;
    }
    var eq=eqState();
    if(act==='eq-bench-tab'){ clearTimers(); eq.benchMode=b.getAttribute('data-mode'); show(); return; }
    if(act==='eq-hood-tab'){ clearTimers(); eq.hoodMode=b.getAttribute('data-mode'); show(); return; }
    if(act==='eq-prep-tab'){ if(eq.prepMode==='pcr'&&eq.pcr.stage>0&&eq.pcr.stage<4) eq.pcr.stage=0; clearTimers(); eq.prepMode=b.getAttribute('data-mode'); show(); return; }
    if(act==='eq-electro-pair'){ eq.electro.pair=b.getAttribute('data-v'); eq.electro.ran=false; show(); return; }
    if(act==='eq-electro-elec'){ eq.electro.elec=b.getAttribute('data-v'); eq.electro.ran=false; show(); return; }
    if(act==='eq-electro-run'){ eq.electro.ran=true; show(); return; }
    if(act==='eq-plating-cathode'){ eq.plating.cathode=b.getAttribute('data-v'); eq.plating.on=false; show(); return; }
    if(act==='eq-plating-bath'){ eq.plating.bath=b.getAttribute('data-v'); eq.plating.on=false; show(); return; }
    if(act==='eq-plating-toggle'){ eq.plating.on=!eq.plating.on; show(); return; }
    if(act==='eq-water-temp'){ eq.waterbath.temp=b.getAttribute('data-v'); eq.waterbath.ran=false; show(); return; }
    if(act==='eq-water-run'){ eq.waterbath.ran=true; show(); return; }
    if(act==='eq-ester-step'){
      var es=eq.ester, estep=b.getAttribute('data-step'), eorder=['乙醇+碎瓷片','缓加浓硫酸并冷却','加乙酸','导管口置于 Na₂CO₃ 液面上方','加热反应'];
      if(es.done) return;
      if(estep===eorder[es.step]){ es.step++; es.error=''; if(es.step===5) es.done=true; }
      else { es.error='操作顺序不对：当前应先完成「'+eorder[es.step]+'」。'+(eorder[es.step]==='乙醇+碎瓷片'?'先加乙醇和碎瓷片防暴沸。':(eorder[es.step]==='缓加浓硫酸并冷却'?'边振荡边缓慢加入浓硫酸，冷却后再加乙酸。':(eorder[es.step]==='加乙酸'?'冷却后加入乙酸。':(eorder[es.step]==='导管口置于 Na₂CO₃ 液面上方'?'导管口不能插入液面下，防止倒吸。':'连接冷凝管后加热反应。')))); }
      show(); return;
    }
    if(act==='eq-ester-reset'){ eq.ester.step=0; eq.ester.error=''; eq.ester.done=false; show(); return; }
    if(act==='eq-pcr-cycles'){
      if(eq.pcr.stage>0&&eq.pcr.stage<4){ api.toast('PCR 循环运行中，待完成后再改循环数','warn'); return; }
      eq.pcr.cycles=Number(b.getAttribute('data-v')); eq.pcr.stage=0; show(); return;
    }
    if(act==='eq-pcr-start'){
      if(eq.pcr.stage>0&&eq.pcr.stage<4) return;
      eq.pcr.stage=1; show();
      [420,840,1260].forEach(function(ms,i){ timers.push(setTimeout(function(){ if(!cur||cur.kind!=='prep') return; var e2=api.memory.equip; if(!e2||e2.prepMode!=='pcr') return; e2.pcr.stage=i+2; show(); },ms)); });
      return;
    }
    if(act==='eq-gel-voltage'){ eq.gel.voltage=Number(b.getAttribute('data-v')); eq.gel.ran=false; eq.gel.on=false; show(); return; }
    if(act==='eq-gel-time'){ eq.gel.time=Number(b.getAttribute('data-v')); eq.gel.ran=false; eq.gel.on=false; show(); return; }
    if(act==='eq-gel-load'){ eq.gel.loaded=true; eq.gel.ran=false; eq.gel.on=false; show(); return; }
    if(act==='eq-gel-run'){
      if(!eq.gel.loaded){ api.toast('先加样：把 PCR 产物与载样缓冲液点入加样孔','warn'); return; }
      eq.gel.on=true; eq.gel.ran=true; show(); return;
    }
  }
  function show(){
    if(!cur||!api) return;
    setHead(cur.kind==='ppe'?'入口缓冲区':cur.tag,cur.name);
    var gate=cur.requires&&cur.requires.length&&api.missingPpe(cur.requires).length;
    var res=gate?ppeGate(cur):(builders[cur.kind]||bPpe)(cur);
    var el=$('#fpPanelBody');
    el.innerHTML=res.html; actFn=res.act||null; inFn=res.in||null; chFn=res.ch||null;
    el.onclick=centralClick;
    el.oninput=function(e){ if(inFn&&e.target&&e.target.hasAttribute('data-fp-in')) inFn(e.target,e); };
    el.onchange=function(e){ if(chFn&&e.target) chFn(e.target,e); };
    drawDynamic();
  }
  function benchOn(st){ return !!(window.LabBenchWork&&st&&window.LabBenchWork.handles(st)); }
  function open(st,a){
    clearTimers(); cur=st; api=a;
    var p=$('#fpPanel');
    if(benchOn(st)){
      if(p){ p.classList.remove('open'); p.setAttribute('aria-hidden','true'); }
      try{ if(window.LabBenchWork.open(st,a)) return; }catch(err){ if(window.console&&window.console.warn) window.console.warn('[LabBenchWork]',err); }
    }
    if(!p) return;
    p.classList.add('open'); p.setAttribute('aria-hidden','false');
    show();
  }
  function close(){
    if(window.LabBenchWork&&window.LabBenchWork.isOpen&&window.LabBenchWork.isOpen()){ try{ window.LabBenchWork.close(); }catch(err){ } }
    clearTimers(); cur=null; actFn=null; inFn=null; chFn=null;
    var p=$('#fpPanel'); if(p){ p.classList.remove('open'); p.setAttribute('aria-hidden','true'); }
    if(api&&api.onPanelClosed) api.onPanelClosed();
  }
  function isOpen(){ return !!cur; }
  function refresh(){ if(cur&&!benchOn(cur)) show(); }
  window.FullLabFPStations={open:open,close:close,isOpen:isOpen,refresh:refresh};
})();