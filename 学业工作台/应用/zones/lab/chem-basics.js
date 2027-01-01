(function(){
  'use strict';
  var T=window.LabTools||{};
  var $=T.$||function(s,r){return (r||document).querySelector(s)};
  var $$=T.$$||function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var downloadCsv=T.downloadCsv, setFlow=T.setFlow;
  var LabNotebook=window.LabNotebook;
  if(document.getElementById('view-chem')){
  
    var chemSteps=[
      {title:'选择反应试剂',desc:'实验室制取 CO₂ 常用哪组试剂？',options:[
        {label:'大理石 + 稀盐酸',ok:true,why:'正确：反应速率适中，便于控制；生成 CO₂。'},
        {label:'大理石 + 稀硫酸',ok:false,why:'错误：生成微溶 CaSO₄ 覆盖在大理石表面，反应很快停止。'},
        {label:'碳酸钠粉末 + 稀盐酸',ok:false,why:'错误：反应过于剧烈，不便于控制和收集。'}
      ]},
      {title:'选择发生装置',desc:'需要便于添加液体且能防止气体逸出。',options:[
        {label:'锥形瓶 + 长颈漏斗 + 双孔塞',ok:true,why:'正确：固液不加热型；长颈漏斗下端伸入液面下形成液封。'},
        {label:'试管 + 单孔塞（无漏斗）',ok:false,why:'错误：无法随时添加液体，收集量受限；不算最合适装置。'},
        {label:'锥形瓶 + 分液漏斗',ok:false,why:'可以制取，但本实验更常用长颈漏斗；原型按“长颈漏斗+液封”判定。'}
      ]},
      {title:'选择收集方法',desc:'CO₂ 密度比空气大，能溶于水。',options:[
        {label:'向上排空气法',ok:true,why:'正确：CO₂ 密度大于空气，且能溶于水，不能用排水法。'},
        {label:'向下排空气法',ok:false,why:'错误：CO₂ 密度比空气大，会沉在瓶底，向下排空气法收集不到。'},
        {label:'排水法',ok:false,why:'错误：CO₂ 能溶于水并与水反应，排水法损失大。'}
      ]},
      {title:'确定导气管位置',desc:'要尽量排尽集气瓶内空气。',options:[
        {label:'导管伸到集气瓶底部',ok:true,why:'正确：把瓶内空气从上方排出，收集更满。'},
        {label:'导管刚过瓶口',ok:false,why:'错误：空气排不干净，收集气体不纯。'}
      ]},
      {title:'选择验满方法',desc:'怎样判断集气瓶已收集满 CO₂？',options:[
        {label:'把燃着的木条放在集气瓶口',ok:true,why:'正确：瓶口木条熄灭，说明瓶口附近已充满 CO₂（不燃烧、不支持燃烧）。'},
        {label:'把燃着的木条伸入瓶内',ok:false,why:'错误：伸入瓶内木条可能熄灭，但不能判断是否已经收集满。'},
        {label:'向瓶中滴入澄清石灰水',ok:false,why:'错误：澄清石灰水用于检验 CO₂，不是验满。'}
      ]}
    ];
    var chem={idx:0, correct:0, picked:[], wrong:null, state:'idle'};
    function renderChemArt(){
      var done=chem.correct, active=chem.idx;
      var bubbles=(done>=2)?'<g class="bubble">'+
        '<circle cx="233" cy="228" r="4" fill="#9fd8ff" opacity=".9"/>'+
        '<circle cx="247" cy="242" r="3" fill="#9fd8ff" opacity=".8" style="animation-delay:-.7s"/>'+
        '<circle cx="226" cy="250" r="2.5" fill="#9fd8ff" opacity=".7" style="animation-delay:-1.3s"/>'+
        '</g>':'';
      var gasLine=done>=3?'stroke="#4ecb8f" stroke-width="4"':'stroke="#33475c" stroke-width="3"';
      var liquid=done>=1?'#5bc0eb':'#31495f';
      var solid=done>=1?'#d8d2c4':'#4d5a68';
      var full=done>=5;
      $('#chemArt').innerHTML='<svg viewBox="0 0 460 340" role="img" aria-label="锥形瓶发生装置与向上排空气收集装置">'+
        '<defs><linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff7ff" stop-opacity=".16"/><stop offset="1" stop-color="#9fd8ff" stop-opacity=".05"/></linearGradient></defs>'+
        
        '<line x1="30" y1="302" x2="430" y2="302" stroke="#33475c" stroke-width="3"/>'+
        
        '<path d="M210 122 L250 122 L266 286 L194 286 Z" fill="url(#glass)" stroke="#9fd8ff" stroke-opacity=".7" stroke-width="2.5"/>'+
        '<rect x="210" y="108" width="40" height="18" rx="4" fill="none" stroke="#9fd8ff" stroke-opacity=".75" stroke-width="2.5"/>'+
        
        '<path d="M200 246 L260 246 L266 286 L194 286 Z" fill="'+liquid+'" opacity=".55"/>'+
        '<path d="M204 276 Q230 264 256 276 L258 286 L202 286 Z" fill="'+solid+'" opacity=".85"/>'+
        bubbles+
        
        '<path d="M230 62 L230 258" stroke="#9fd8ff" stroke-opacity=".7" stroke-width="16" stroke-linecap="round"/>'+
        '<path d="M230 62 L230 258" stroke="#0d1117" stroke-width="11" stroke-linecap="round"/>'+
        '<path d="M214 58 Q230 42 246 58 Z" fill="none" stroke="#9fd8ff" stroke-opacity=".8" stroke-width="2.5"/>'+
        
        '<rect x="207" y="98" width="46" height="14" rx="5" fill="#57677a" stroke="#8b9bb0" stroke-width="1.5"/>'+
        
        '<path d="M244 100 C300 88 320 88 340 128 L340 248" fill="none" '+gasLine+' stroke-linecap="round"/>'+
        
        '<rect x="300" y="150" width="78" height="136" rx="7" fill="url(#glass)" stroke="#9fd8ff" stroke-opacity=".7" stroke-width="2.5"/>'+
        '<line x1="300" y1="152" x2="378" y2="152" stroke="#9fd8ff" stroke-opacity=".75" stroke-width="2.5"/>'+
        
        '<rect x="304" y="'+(full?156:(188-chem.correct*6))+'" width="70" height="'+(full?126:(108+chem.correct*6))+'" rx="5" fill="#9fd8ff" opacity="'+(full?.22:.08+chem.correct*.02)+'"/>'+
        
        '<text x="54" y="82" fill="#e6edf3" font-size="14">发生装置</text>'+
        '<text x="54" y="104" fill="#8b9bb0" font-size="12">固液不加热型</text>'+
        '<text x="305" y="138" fill="#e6edf3" font-size="14">收集装置</text>'+
        '<text x="305" y="320" fill="#8b9bb0" font-size="12">向上排空气法</text>'+
        (full?'<text x="314" y="224" fill="#bff3df" font-size="13">CO₂ 已满</text>':'')+
        '</svg>';
    }
    function renderChem(){
      var host=$('#chemSteps');
      host.innerHTML=chemSteps.map(function(s,i){
        var cls=i<chem.idx?'done':(i===chem.idx?'on':'');
        var picked=i<chem.idx?chem.picked[i]:(chem.wrong&&chem.wrong.i===i?chem.wrong.j:null);
        var choices='';
        if(i<=chem.idx){
          choices='<div class="choices">'+s.options.map(function(o,j){
            var c='';
            if(i<chem.idx && picked===j) c=o.ok?'correct':'wrong';
            if(i===chem.idx && picked===j) c='wrong';
            var dis=(i<chem.idx)?'disabled':'';
            return '<button class="choice '+c+'" data-i="'+i+'" data-j="'+j+'" '+dis+'>'+o.label+'</button>';
          }).join('')+'</div>';
        }
        var why='';
        if(picked!=null){
          var po=s.options[picked];
          why='<small style="color:'+(po.ok?'#bff3df':'#ffc2c2')+'">'+po.why+'</small>';
        }else if(i===chem.idx){
          why='<small>'+s.desc+'</small>';
        }
        return '<div class="step '+cls+'"><span class="step-n">'+(i<chem.idx?'✓':(i+1))+'</span><div class="step-b"><b>'+s.title+'</b>'+choices+why+'</div></div>';
      }).join('');
      $('#chemProgress').textContent='步骤 '+Math.min(chem.idx,chemSteps.length)+' / '+chemSteps.length;
      $('#chemScore').textContent='正确 '+chem.correct+' / '+chemSteps.length;
      $('#chemState').textContent=chem.idx>=chemSteps.length?'已完成':(chem.idx===0&&chem.picked[0]==null?'未开始':'进行中');
      $('#chemResult').style.display=chem.idx>=chemSteps.length?'block':'none';
      renderChemArt();
      renderCo2Quant();
    }
    $('#chemSteps').addEventListener('click',function(e){
      var btn=e.target.closest('.choice'); if(!btn) return;
      var i=+btn.dataset.i, j=+btn.dataset.j;
      if(i!==chem.idx) return;
      if(chemSteps[i].options[j].ok){
        chem.picked[i]=j; chem.correct++; chem.wrong=null; chem.idx++; renderChem(); return;
      }
      chem.wrong={i:i,j:j}; renderChem();
    });
    $('#chemReset').addEventListener('click',function(){
      chem={idx:0,correct:0,picked:[],wrong:null,state:'idle'};
      co2={mass:10,conc:2,vol:100,rows:[]};
      var ms=$('#co2Mass'), cs=$('#co2Conc'), vs=$('#co2Vol');
      if(ms) ms.value='10'; if(cs) cs.value='2'; if(vs) vs.value='100';
      renderChem(); renderCo2Quant();
    });
  
    
    var benchReagents={
      hcl:{name:'稀盐酸',formula:'HCl',look:'无色',color:null,ions:'H⁺、Cl⁻'},
      naoh:{name:'氢氧化钠溶液',formula:'NaOH',look:'无色',color:null,ions:'Na⁺、OH⁻'},
      na2co3:{name:'碳酸钠溶液',formula:'Na₂CO₃',look:'无色',color:null,ions:'Na⁺、CO₃²⁻'},
      cuso4:{name:'硫酸铜溶液',formula:'CuSO₄',look:'蓝色',color:'#2f7fd6',ions:'Cu²⁺、SO₄²⁻'},
      cacl2:{name:'氯化钙溶液',formula:'CaCl₂',look:'无色',color:null,ions:'Ca²⁺、Cl⁻'},
      nacl:{name:'氯化钠溶液',formula:'NaCl',look:'无色',color:null,ions:'Na⁺、Cl⁻'},
      h2o:{name:'蒸馏水',formula:'H₂O',look:'无色',color:null,ions:'—'}
    };
    var benchReactions={
      'hcl+na2co3':{eq:'Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂↑',phen:'产生大量无色气泡，溶液仍为无色（生成 CO₂）',tag:'有气泡',gas:true,ions:'Na⁺、Cl⁻（CO₂ 逸出，H₂O 留在溶液中）'},
      'cuso4+naoh':{eq:'CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄',phen:'产生蓝色絮状沉淀（Cu(OH)₂）',tag:'蓝色沉淀',precip:{color:'#3b8fe6'},look:'蓝色沉淀',liquid:'#86bdf0',ions:'Na⁺、SO₄²⁻（Cu²⁺ 转化为 Cu(OH)₂ 沉淀）'},
      'hcl+naoh':{eq:'HCl + NaOH → NaCl + H₂O',phen:'无明显现象；溶液温度升高，中和反应放热',tag:'温度升高',heat:5.5,look:'无色溶液（温度升高）',liquid:'#b9d9f2',ions:'Na⁺、Cl⁻（H⁺ 与 OH⁻ 结合为 H₂O）'},
      'cacl2+na2co3':{eq:'CaCl₂ + Na₂CO₃ → CaCO₃↓ + 2NaCl',phen:'产生白色沉淀（CaCO₃），溶液仍为无色',tag:'白色沉淀',precip:{color:'#eef4fb'},look:'白色沉淀',liquid:'#c8d9e8',ions:'Na⁺、Cl⁻（Ca²⁺ 转化为 CaCO₃ 沉淀）'}
    };
    var bench={pick:'hcl',vol:10,total:0,temp:25,look:'空',liquid:null,precip:null,gas:false,heat:false,contents:{},rows:[],phen:'从右侧试剂架选择一种试剂，设定体积后加入烧杯。',eq:'',tag:'等待加液',ions:'—'};
    var co2={mass:10,conc:2,vol:100,rows:[]};
    function co2Calc(){
      var n1=co2.mass/100, n2=co2.conc*co2.vol/1000, tag, lim, v;
      if(Math.abs(n2-2*n1)<1e-9){ tag='恰好完全反应'; lim='恰好完全反应（n(HCl)=2n(CaCO₃)）'; v=n1; }
      else if(n2<2*n1){ tag='HCl 不足'; lim='HCl 不足（CaCO₃ 过量）'; v=n2/2; }
      else { tag='CaCO₃ 完全反应'; lim='CaCO₃ 完全反应（HCl 过量）'; v=n1; }
      return {n1:n1,n2:n2,tag:tag,lim:lim,vCO2:v*22.4};
    }
    function fmt3(x){ return (Math.round(x*1000)/1000).toFixed(3); }
    function fmt2(x){ return (Math.round(x*100)/100).toFixed(2); }
    function renderCo2Quant(){
      if(!$('#co2N1')) return;
      var r=co2Calc();
      $('#co2N1').textContent=fmt3(r.n1)+' mol';
      $('#co2N2').textContent=fmt3(r.n2)+' mol';
      $('#co2Lim').textContent=r.lim;
      $('#co2LimTag').textContent=r.tag;
      $('#co2V').textContent=fmt2(r.vCO2)+' L';
      $('#lblCo2Mass').textContent=co2.mass.toFixed(1)+' g';
      $('#lblCo2Conc').textContent=co2.conc.toFixed(1)+' mol/L';
      $('#lblCo2Vol').textContent=co2.vol+' mL';
      $('#co2Count').textContent=co2.rows.length+' 组';
      $('#co2Rows').innerHTML=co2.rows.length?co2.rows.map(function(x){
        return '<tr><td>'+x.n+'</td><td>'+x.mass.toFixed(1)+'</td><td>'+x.conc.toFixed(1)+'</td><td>'+x.vol+'</td><td>'+fmt3(x.n1)+'</td><td>'+fmt3(x.n2)+'</td><td>'+x.tag+'</td><td>'+fmt2(x.vCO2)+'</td></tr>';
      }).join(''):'<tr><td colspan="8" class="note">暂无测算记录：调好参数后点「记录一组」</td></tr>';
    }
    function benchKey(a,b){return [a,b].sort().join('+')}
    function renderBenchReagents(){
      $('#benchReagents').innerHTML=Object.keys(benchReagents).map(function(k){
        var r=benchReagents[k];
        return '<button class="reagent '+(k===bench.pick?'on':'')+'" data-r="'+k+'"><b><i style="background:'+(r.color||'#b9c7d6')+'"></i>'+r.name+'</b><small>'+r.formula+' · '+r.look+'</small></button>';
      }).join('');
      $('#benchPick').textContent=benchReagents[bench.pick]?benchReagents[bench.pick].name+'（'+benchReagents[bench.pick].formula+'）':'未选择';
    }
    function renderBenchHint(){
      var lines=Object.keys(benchReactions).map(function(k){
        var p=k.split('+');
        return benchReagents[p[0]].formula+' + '+benchReagents[p[1]].formula+'：'+benchReactions[k].tag+'（'+benchReactions[k].eq+'）';
      });
      lines.push('CuSO₄ + H₂O：蓝色变浅（稀释，不发生化学反应）');
      $('#benchHint').innerHTML=lines.map(function(s){return '<li>'+s+'</li>'}).join('');
    }
    function renderBenchArt(){
      var level=Math.min(1,bench.total/120), h=Math.round(200*level);
      var liquid=bench.liquid||'rgba(185,217,242,.35)';
      var bubbles='';
      if(bench.gas && h>16){
        for(var i=0;i<9;i++){
          var bx=184+(i*17)%92, by=270-((i*31)%Math.max(20,h-26));
          bubbles+='<circle class="bubble" cx="'+bx+'" cy="'+by+'" r="'+(2.5+(i%3))+'" fill="#bfe8ff" opacity=".85" style="animation-delay:-'+(i*.45).toFixed(2)+'s"/>';
        }
      }
      var precip='';
      if(bench.precip){
        precip='<ellipse cx="230" cy="281" rx="62" ry="8" fill="'+bench.precip.color+'" opacity=".95"/>'+
          '<ellipse cx="212" cy="278" rx="18" ry="4" fill="'+bench.precip.color+'" opacity=".9"/>'+
          '<ellipse cx="248" cy="279" rx="24" ry="5" fill="'+bench.precip.color+'" opacity=".85"/>';
      }
      $('#benchArt').innerHTML='<svg viewBox="30 24 400 316" role="img" aria-label="烧杯与溶液状态">'+
        '<defs><linearGradient id="bglass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff7ff" stop-opacity=".16"/><stop offset="1" stop-color="#9fd8ff" stop-opacity=".05"/></linearGradient>'+
        '<clipPath id="bclip"><path d="M154 76 L154 262 Q154 286 178 286 L282 286 Q306 286 306 262 L306 76 Z"/></clipPath></defs>'+
        '<line x1="40" y1="302" x2="420" y2="302" stroke="#33475c" stroke-width="3"/>'+
        '<text x="42" y="72" fill="#e6edf3" font-size="14">250 mL 烧杯</text>'+
        '<text x="42" y="94" fill="#8b9bb0" font-size="12">溶液混合演示 · 定性演示</text>'+
        '<path d="M146 64 Q146 56 154 56 L306 56 Q314 56 314 64 L314 262 Q314 292 284 292 L176 292 Q146 292 146 262 Z" fill="url(#bglass)" stroke="#9fd8ff" stroke-opacity=".75" stroke-width="2.5"/>'+
        (h>0?'<rect x="154" y="'+(286-h)+'" width="152" height="'+h+'" fill="'+liquid+'" clip-path="url(#bclip)"/>':'')+
        '<line x1="314" y1="96" x2="328" y2="96" stroke="#8b9bb0"/><text x="333" y="100" fill="#8b9bb0" font-size="11">200</text>'+
        '<line x1="314" y1="146" x2="328" y2="146" stroke="#8b9bb0"/><text x="333" y="150" fill="#8b9bb0" font-size="11">150</text>'+
        '<line x1="314" y1="196" x2="328" y2="196" stroke="#8b9bb0"/><text x="333" y="200" fill="#8b9bb0" font-size="11">100</text>'+
        '<line x1="314" y1="246" x2="328" y2="246" stroke="#8b9bb0"/><text x="333" y="250" fill="#8b9bb0" font-size="11">50</text>'+
        precip+bubbles+
        '<text x="42" y="262" fill="'+(bench.heat?'#f5d7a5':'#8b9bb0')+'" font-size="13">'+(bench.total?('T = '+bench.temp.toFixed(1)+' ℃'):'等待加液')+'</text>'+
        (bench.total?'<text x="42" y="284" fill="#bfe9e2" font-size="13">'+bench.tag+'</text>':'')+
        '</svg>';
    }
    function updateBenchFlow(){
      var active=bench.rows.length?2:0;
      setFlow('benchFlow', active, active);
    }
    function renderBenchCylinder(){
      var v=bench.vol, h=Math.round(62*Math.min(1,v/20));
      $('#benchCylinder').innerHTML='<svg width="48" height="88" viewBox="0 0 48 88" role="img" aria-label="量筒量取">'+
        '<path d="M12 10 L36 10 L36 76 Q36 82 30 82 L18 82 Q12 82 12 76 Z" fill="rgba(159,216,255,.06)" stroke="#9fd8ff" stroke-width="1.6"/>'+
        '<rect x="14" y="'+(80-h)+'" width="20" height="'+h+'" fill="rgba(79,156,249,.45)"/>'+
        '<path d="M28 10 L36 10" stroke="#9fd8ff" stroke-width="1.6"/>'+
        '<g stroke="#9fd8ff" stroke-opacity=".7" stroke-width="1"><path d="M28 22 L34 22"/><path d="M30 32 L34 32"/><path d="M28 42 L34 42"/><path d="M30 52 L34 52"/><path d="M28 62 L34 62"/><path d="M30 72 L34 72"/></g>'+
        '</svg>';
      $('#benchCylText').textContent=v+' mL';
    }
    function renderBench(){
      renderBenchReagents();
      renderBenchHint();
      renderBenchArt();
      updateBenchFlow();
      renderBenchCylinder();
      $('#benchVol').textContent=bench.total+' mL';
      $('#benchTemp').textContent=bench.temp.toFixed(1)+' ℃';
      $('#benchLook').textContent=bench.look;
      $('#benchCount').textContent=String(bench.rows.length);
      $('#benchTag').textContent=bench.tag;
      $('#benchPhen').textContent=bench.phen;
      $('#benchIons').textContent='主要微粒：'+bench.ions;
      var eqEl=$('#benchEq');
      if(bench.eq){ eqEl.style.display='block'; eqEl.textContent=bench.eq; } else { eqEl.style.display='none'; eqEl.textContent=''; }
      $('#benchRows').innerHTML=bench.rows.length?bench.rows.map(function(r){
        return '<tr><td>'+r.n+'</td><td>'+r.reagent+'</td><td>'+r.volume+'</td><td>'+r.phen+'</td><td>'+r.eq+'</td></tr>';
      }).join(''):'<tr><td colspan="5" class="note">暂无操作记录</td></tr>';
    }
    function addToBench(){
      var id=bench.pick; if(!id) return;
      var r=benchReagents[id], vol=bench.vol;
      bench.total+=vol;
      bench.contents[id]=(bench.contents[id]||0)+vol;
      var other=Object.keys(bench.contents).filter(function(k){return k!==id && bench.contents[k]>0});
      var rx=null;
      for(var i=0;i<other.length;i++){
        var key=benchKey(id,other[i]);
        if(benchReactions[key]){ rx=benchReactions[key]; break; }
      }
      var phen, eq, tag, ions;
      if(rx){
        phen=rx.phen; eq=rx.eq; tag=rx.tag; ions=rx.ions; bench.gas=!!rx.gas; bench.heat=!!rx.heat;
        if(rx.heat) bench.temp+=rx.heat*(vol/20);
        if(rx.precip){ bench.precip={color:rx.precip.color}; bench.look=rx.look||bench.look; bench.liquid=rx.liquid||bench.liquid; }
        else { bench.look=rx.look||bench.look; bench.liquid=rx.liquid||bench.liquid; }
      } else {
        var distinct=Object.keys(bench.contents).length;
        var hasCu=Object.keys(bench.contents).some(function(k){return k==='cuso4'});
        if(distinct===1){
          bench.look=r.color?'蓝色溶液':'无色溶液'; bench.liquid=r.color||'rgba(185,217,242,.35)';
          phen='加入 '+r.name+'，观察其颜色与状态'; eq='—'; tag=r.look+'溶液'; ions=r.ions;
        } else if(hasCu){
          bench.look='蓝色溶液';
          bench.liquid=id==='h2o'?'rgba(80,150,220,.55)':'#2f7fd6';
          phen=id==='h2o'?'蓝色变浅：加水稀释，无新物质生成':'混合后仍为蓝色溶液，未观察到明显反应现象';
          eq='—'; tag=id==='h2o'?'稀释':'混合';
          ions=id==='h2o'?'Cu²⁺、SO₄²⁻（稀释后离子浓度降低）':'Cu²⁺、SO₄²⁻ 等（未发生明显反应）';
        } else {
          bench.look='无色溶液'; bench.liquid='rgba(185,217,242,.35)';
          phen='混合后为无色溶液，未观察到明显现象'; eq='—'; tag='无明显现象';
          ions=Object.keys(bench.contents).map(function(k){return benchReagents[k].ions}).filter(function(v,i,arr){return v!=='—' && arr.indexOf(v)===i}).join('；')||'—';
        }
      }
      var noEq=eq.indexOf('—')===0;
      bench.phen=phen; bench.eq=noEq?'':eq; bench.tag=tag; bench.ions=ions||'—';
      bench.rows.push({n:bench.rows.length+1,reagent:r.formula+' '+r.name,volume:vol,phen:phen,eq:noEq?'—':eq});
      renderBench();
    }
    $('#benchReagents').addEventListener('click',function(e){
      var b=e.target.closest('.reagent'); if(!b) return;
      bench.pick=b.dataset.r; renderBenchReagents();
    });
    $('#benchVolInput').addEventListener('input',function(e){
      bench.vol=parseInt(e.target.value,10); $('#lblBenchVol').textContent=bench.vol+' mL'; renderBenchCylinder();
    });
    $('#benchAdd').addEventListener('click',addToBench);
    $('#benchReset').addEventListener('click',function(){
      bench={pick:'hcl',vol:10,total:0,temp:25,look:'空',liquid:null,precip:null,gas:false,heat:false,contents:{},rows:[],phen:'从右侧试剂架选择一种试剂，设定体积后加入烧杯。',eq:'',tag:'等待加液',ions:'—'};
      var bv=$('#benchVolInput'); if(bv) bv.value='10'; var bl=$('#lblBenchVol'); if(bl) bl.textContent='10 mL';
      renderBench();
    });
    $('#benchCsv').addEventListener('click',function(){
      if(!bench.rows.length){ $('#benchPhen').textContent='暂无数据：先把一种试剂加入烧杯。'; return; }
      var lines=['步骤,加入试剂,体积/mL,现象,方程式'];
      bench.rows.forEach(function(r){
        lines.push([r.n,r.reagent,r.volume,r.phen,r.eq].map(function(v){return '"'+String(v).replace(/"/g,'""')+'"'}).join(','));
      });
      downloadCsv('溶液混合演示-操作记录.csv',lines);
    });
    $$('.subtab[data-chem]').forEach(function(b){
      b.addEventListener('click',function(){
        var which=b.dataset.chem;
        $$('.subtab[data-chem]').forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('role','tab');x.setAttribute('aria-selected',x===b?'true':'false')});
        $('#chem-bench').style.display=which==='bench'?'':'none';
        $('#chem-co2').style.display=which==='co2'?'':'none';
        if($('#chem-prep')) $('#chem-prep').style.display=which==='prep'?'':'none';
        if($('#chem-titration')) $('#chem-titration').style.display=which==='titration'?'':'none';
        if($('#chem-balance')) $('#chem-balance').style.display=which==='balance'?'':'none';
        if($('#chem-limit')) $('#chem-limit').style.display=which==='limit'?'':'none';
        if($('#chem-electrochem')) $('#chem-electrochem').style.display=which==='electrochem'?'':'none';
        if($('#chem-oxid')) $('#chem-oxid').style.display=which==='oxid'?'':'none';
        if($('#chem-exam')) $('#chem-exam').style.display=which==='chem-exam'?'':'none';
        if($('#chem-planar')) $('#chem-planar').style.display=which==='planar'?'':'none';
        if(which==='planar' && window.LabPlanarHost) window.LabPlanarHost.show('chem');
        if(which==='titration' && window.ChemTitration) window.ChemTitration.draw();
        if(which==='balance' && window.ChemBalance) window.ChemBalance.onShow();
        if(which==='limit' && window.ChemLimit) window.ChemLimit.onShow();
        if(which==='electrochem' && window.ChemElectrochem) window.ChemElectrochem.onShow();
        if(which!=='oxid' && window.ChemOxid && window.ChemOxid.onHide) window.ChemOxid.onHide();
        if(which!=='electrochem' && window.ChemElectrochem && window.ChemElectrochem.onHide) window.ChemElectrochem.onHide();
        if(which==='oxid' && window.ChemOxid) window.ChemOxid.onShow();
        if(which==='chem-exam' && window.ChemExam) window.ChemExam.onShow();
      });
    });
    renderChem();
    renderBench();
    (function(){
      function activateChemHash(){ var k=(location.hash||'').replace(/^#/,'').split('@')[0]; var b=document.querySelector('.subtab[data-chem="'+k+'"]'); if(b) b.click(); }
      window.addEventListener('hashchange',activateChemHash); activateChemHash();
    })();
    if($('#benchSave')) $('#benchSave').addEventListener('click',function(){
      if(!bench.rows.length){ $('#benchPhen').textContent='暂无数据：先加入试剂后再保存。'; return; }
      var last=bench.rows[bench.rows.length-1];
      LabNotebook.add({lab:'化学',experiment:'溶液混合演示',summary:bench.rows.length+' 步；总体积 '+bench.total+' mL；温度 '+bench.temp.toFixed(1)+' ℃；末步 '+last.reagent+' → '+last.phen+'；'+last.eq});
    });
    if($('#co2Save')) $('#co2Save').addEventListener('click',function(){
      var r=co2Calc();
      LabNotebook.add({lab:'化学',experiment:'实验室制取 CO₂',summary:'步骤 '+chem.correct+' / '+chemSteps.length+'；'+(chem.idx>=chemSteps.length?'已完成并生成结论':'进行中')+'；定量：m='+co2.mass.toFixed(1)+' g，c='+co2.conc.toFixed(1)+' mol/L，V='+co2.vol+' mL，'+r.tag+'，理论 V(CO₂)='+fmt2(r.vCO2)+' L'});
    });
    (function(){
      var map={co2Mass:'mass',co2Conc:'conc',co2Vol:'vol'};
      Object.keys(map).forEach(function(id){ var el=$('#'+id); if(el) el.addEventListener('input',function(){ co2[map[id]]=Number(el.value); renderCo2Quant(); }); });
      if($('#co2Rec')) $('#co2Rec').addEventListener('click',function(){ var r=co2Calc(); co2.rows.push({n:co2.rows.length+1,mass:co2.mass,conc:co2.conc,vol:co2.vol,n1:r.n1,n2:r.n2,tag:r.tag,vCO2:r.vCO2}); renderCo2Quant(); });
      if($('#co2Csv')) $('#co2Csv').addEventListener('click',function(){ if(!co2.rows.length){ $('#co2Count').textContent='暂无记录'; return; } var lines=['序号,m(CaCO3)/g,c(HCl)/(mol/L),V(HCl)/mL,n(CaCO3)/mol,n(HCl)/mol,判断,V(CO2)/L']; co2.rows.forEach(function(x){ lines.push([x.n,x.mass.toFixed(1),x.conc.toFixed(1),x.vol,fmt3(x.n1),fmt3(x.n2),x.tag,fmt2(x.vCO2)].join(',')); }); downloadCsv('实验室制取CO2-定量测算.csv',lines); });
    })();
    renderCo2Quant();
    window.ChemBasics={ready:true};
  }
})();
