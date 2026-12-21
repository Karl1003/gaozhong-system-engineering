(function(){
  'use strict';
  (function(){
    'use strict';
    var $=function(s,r){return (r||document).querySelector(s)};
    var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
    function downloadCsv(name, lines){
      var blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
      var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function(){URL.revokeObjectURL(a.href)},1000);
    }
    function setFlow(id, active, doneCount){
      $$('#'+id+' .flow-step').forEach(function(el,i){
        el.classList.toggle('done', i<doneCount);
        el.classList.toggle('on', i===active);
      });
    }
  
    function fitCanvas(cv){
      var r=cv.getBoundingClientRect(), dpr=Math.min(2,window.devicePixelRatio||1);
      cv.width=Math.max(1,Math.round(r.width*dpr)); cv.height=Math.max(1,Math.round(r.height*dpr));
      var ctx=cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0);
      return {w:r.width,h:r.height};
    }
    function visualHref(v){
      if(!v) return '';
      if(v.type==='model') return '模型演示.html#'+v.key;
      if(['microscope','plasmolysis','respiration','pigments'].indexOf(v.key)>=0) return '生物演示.html#'+v.key;
      if(['bench','co2','prep','titration','balance','limit'].indexOf(v.key)>=0) return '化学演示.html#'+v.key;
      return '物理演示.html#'+v.key;
    }
    window.LabTools={$,$$,downloadCsv,fitCanvas,setFlow,visualHref:visualHref};
    var Store=window.LabV2.store;
    var LabNotebook=(function(){
      function read(){ return Store.getList('notebook'); }
      function write(a){ Store.setList('notebook',a); }
      function render(){
        var n=read();
        if($('#nbCount')) $('#nbCount').textContent=String(n.length);
        if($('#nbList')) $('#nbList').innerHTML=n.length?n.map(function(r){
          return '<tr><td>'+r.time+'</td><td>'+r.lab+'</td><td>'+r.experiment+'</td><td>'+r.summary+'</td></tr>';
        }).join(''):'<tr><td colspan="4" class="note">还没有保存的实验记录</td></tr>';
      }
      function add(entry){
        var a=read();
        a.unshift({time:new Date().toLocaleString('zh-CN'),lab:entry.lab||'',experiment:entry.experiment||'',summary:entry.summary||''});
        if(a.length>100) a.length=100;
        write(a); render(); return a.length;
      }
      function clear(){ write([]); render(); }
      function exportCsv(){
        var a=read(); if(!a.length) return false;
        var lines=['时间,模块,实验,记录摘要'];
        a.forEach(function(r){ lines.push([r.time,r.lab,r.experiment,r.summary].map(function(v){return '"'+String(v).replace(/"/g,'""')+'"'}).join(',')); });
        downloadCsv('实验记录本.csv', lines); return true;
      }
      function init(){
        if($('#nbToggle')) $('#nbToggle').addEventListener('click',function(){ $('#nbDrawer').classList.toggle('open'); render(); });
        if($('#nbClose')) $('#nbClose').addEventListener('click',function(){ $('#nbDrawer').classList.remove('open'); });
        if($('#nbClear')) $('#nbClear').addEventListener('click',function(){ clear(); });
        if($('#nbExport')) $('#nbExport').addEventListener('click',function(){ exportCsv(); });
        render();
      }
      return {add:add,clear:clear,exportCsv:exportCsv,list:read,render:render,init:init};
    })();
    window.LabNotebook=LabNotebook;
    var LabBase=(function(){
      var embedded=/[?&]embed=1\b/.test(location.search)||window.parent!==window;
      var names={coldlight:'轨道控制',soviet:'苏维埃波'};
      function normalize(v){ return v==='soviet'?'soviet':'coldlight'; }
      function get(){ return normalize(document.documentElement.getAttribute('data-base')); }
      function label(b){ return embedded?'基底 · 跟随工作台':'基底 · '+names[b]; }
      function apply(v){
        var b=normalize(v);
        document.documentElement.setAttribute('data-base',b);
        if(!embedded){ try{ Store.setText('base',b); }catch(e){} }
        var btn=document.getElementById('labBaseBtn');
        if(btn){
          btn.textContent=label(b);
          btn.disabled=embedded;
          btn.setAttribute('aria-label',embedded?'基底由工作台统一控制，当前：'+names[b]:'切换设计基底，当前：'+names[b]);
          btn.title=embedded?'嵌入工作台时基底由外壳统一控制':'切换设计基底：轨道控制 / 苏维埃波';
          btn.setAttribute('aria-pressed',b==='soviet'?'true':'false');
        }
        try{ window.dispatchEvent(new CustomEvent('lab-base-change',{detail:{base:b}})); }catch(e){}
      }
      function init(){
        var topIn=document.querySelector('.top-in');
        if(topIn && !document.getElementById('labBaseBtn')){
          var btn=document.createElement('button');
          btn.type='button'; btn.id='labBaseBtn'; btn.className='btn small lab-base-btn';
          btn.addEventListener('click',function(){ if(embedded) return; apply(get()==='soviet'?'coldlight':'soviet'); });
          var ref=document.getElementById('paletteBtn')||document.getElementById('nbToggle');
          if(ref && ref.parentNode) ref.parentNode.insertBefore(btn,ref); else topIn.appendChild(btn);
        }
        apply(get());
      }
      return {get:get,set:apply,init:init,names:names,embedded:embedded};
    })();
    window.LabBase=LabBase;
    var LabPalette=(function(){
      var MAX=40;
      var byId={}, items=[], shown=[], extra=[], active=-1, open=false, prevFocus=null, prevOverflow='', built=false;
      var root,input,list,countEl,trigger;
      function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
      function pageFile(){ var f=location.pathname.split('/').pop()||''; try{ return decodeURIComponent(f); }catch(e){ return f; } }
      function go(href){ location.href=href; }
      function setHashSilent(h){ try{ history.replaceState(null,'',h||(location.pathname+location.search)); }catch(e){} }
      function readRecent(){ var a=Store.getList('recent'); return Array.isArray(a)?a:[]; }
      function remember(id){ try{ var a=readRecent().filter(function(x){ return x!==id; }); a.unshift(id); Store.setList('recent',a.slice(0,5)); }catch(e){} }
      function isModelPage(){ return pageFile()==='模型演示.html'; }
      function openModule(mode){
        if(isModelPage() && window.ModelLab && window.ModelLab.setMode){
          setHashSilent(mode==='view'?'':'#'+mode);
          window.ModelLab.setMode(mode);
          window.scrollTo(0,0);
          return;
        }
        go('模型演示.html'+(mode==='view'?'':'#'+mode));
      }
      function openExperiment(id){
        if(pageFile()==='实验目录.html' && window.ExpCatalog){
          try{ history.replaceState(null,'','#exp-'+encodeURIComponent(id)); }catch(e){}
          window.ExpCatalog.open(id);
          return;
        }
        go('实验目录.html#exp-'+encodeURIComponent(id));
      }
      function buildItems(){
        items=[]; byId={};
        function add(it){ items.push(it); byId[it.id]=it; }
        var pages=[
          ['演示总台.html','演示总台','总台 · 物理 / 化学 / 生物 / 数学 / 模型 / 实验目录入口','总台 首页 导航 入口 home'],
          ['分步演示.html','分步演示','100 个高中实验全量分步演示播放器 · 现象 / 原理 / 考点同步','分步演示 播放器 全量 动画 100 实验'],
          ['物理演示.html','物理演示','斜面小车 · 弹簧形变 · 平抛运动 · 电路欧姆定律 · 题图转模拟','物理 斜面 弹簧 平抛 电路 欧姆定律 题图转模拟 受力分析 力学 题图 动作口令 滑轮 抛体'],
          ['化学演示.html','化学演示','溶液混合演示 · 配制溶液 · 中和滴定 · 制取 CO₂ · 配平天平 · 限量反应','化学 溶液 配制 滴定 二氧化碳 配平 限量'],
          ['生物演示.html','生物演示','高倍显微镜 · 质壁分离与复原 · 细胞呼吸 · 色素提取与分离','生物 显微镜 质壁分离 复原 呼吸 色素 层析'],
          ['数学演示.html','数学演示','函数图像与变换 · 单位圆与三角函数 · 平面向量与数量积 · 椭圆定义与离心率 · 数列与求和 · 导数与单调性 · 二项分布与概率 · 立体几何与 2.5D 投影 · 频率分布直方图与数字特征 · 双曲线与渐近线 · 抛物线与焦点准线 · 正态分布与 3σ 原则 · 线性回归与最小二乘 · 独立性检验与 2×2 列联表 · 解三角形与正余弦定理 · 计数原理与二项式定理 · 排列与组合 · 超几何分布与不放回抽样 · 条件概率与事件独立性 · 全概率公式与贝叶斯公式 · 指数函数与对数函数 · 复数与复平面 · 函数零点与二分法 · 基本不等式与均值链','数学 函数 三角 单位圆 向量 数量积 椭圆 离心率 数列 等差 等比 求和 导数 切线 单调性 极值 概率 二项分布 期望 方差 立体几何 正方体 线面角 投影 2.5D 统计 直方图 频率 组距 均值 中位数 标准差 百分位数 双曲线 渐近线 焦点 焦半径 抛物线 准线 通径 焦准距 正态分布 正态曲线 3σ 对称 标准正态 线性回归 最小二乘 散点图 回归直线 残差 相关系数 决定系数 R² 独立性检验 列联表 卡方 临界值 期望频数 显著性 解三角形 正弦定理 余弦定理 外接圆半径 面积 二项式定理 二项式系数 杨辉三角 通项 组合数 展开式 排列 组合 排列组合 排列数 组合数 阶乘 全排列 超几何分布 不放回抽样 分布列 期望 方差 最可能值 摸球 次品 总体 样本 条件概率 事件独立性 独立性 全概率 全概率公式 贝叶斯 贝叶斯公式 先验 后验 假阳性 真阳性 假阴性 真阴性 灵敏度 似然比 筛查 患病率 指数函数 对数函数 反函数 底数 定点 换底公式 单调性 定义域 复数 复平面 实部 虚部 共轭 共轭复数 模 辐角 虚数单位 旋转 伸缩 复数乘法 复数除法 复数的模 函数零点 零点 二分法 零点存在性定理 区间 精确度 近似解 基本不等式 均值不等式 算术平均 几何平均 调和平均 平方平均 均值链 取等条件 和定积最大 积定和最小 对勾函数'],
          ['模型演示.html','模型演示','分子、晶体、生物结构与 2.5D 电场 · 拼分子 · 反应组合 · 元素周期表','模型 分子 晶体 电场 周期表 拼分子 反应'],
          ['实验目录.html','实验目录','100 个高中教材实验卡 · 器材药品库 · 考点与易错','实验目录 实验卡 器材 药品 库']
        ];
        pages.forEach(function(p){
          add({ id:'page:'+p[0], cat:'page', catLabel:'页面', badge:'页', title:p[1], sub:p[2], exact:[p[0].toLowerCase(),p[1].toLowerCase()], hay:[p[1],p[2],p[3],p[0]].join(' '), run:function(){
            if(pageFile()===p[0]){ close(); window.scrollTo({top:0,behavior:'smooth'}); return; }
            go(p[0]);
          }});
        });
        var mods=[
          ['view','看模型','化学 / 物理 / 生物模型','化学 / 物理 / 生物模型 · 结构与电场 · 联动元素周期表','模'],
          ['build','拼分子工坊','价键拼装与自检','目标分子 · 原子托盘 · 价键自检 · 联动三维模型','拼'],
          ['reaction','反应组合','断键成键与电荷转移','高中高频反应 · 断键成键 · 电子转移 · 能量曲线','反'],
          ['periodic','元素周期表','全表元素与 Bohr 结构','Bohr 原子结构 · 电子排布 · 常见化合物与反应','周']
        ];
        mods.forEach(function(m){
          add({ id:'module:'+m[0], cat:'module', catLabel:'模型演示', badge:m[4], title:m[1], sub:m[2]+' · '+m[3], exact:[m[0].toLowerCase(),m[1].toLowerCase()], hay:[m[1],m[2],m[3],'模型演示','模型',m[0]].join(' '), run:function(){ openModule(m[0]); }});
        });
        if(window.ModelCatalog && window.ModelCatalog.length){
          var gLabel={chem:'化学模型',phys:'物理模型',bio:'生物模型'};
          window.ModelCatalog.forEach(function(m){
            var g=gLabel[m.group]||'模型', b=m.group==='phys'?'物':(m.group==='bio'?'生':'化');
            add({ id:'model:'+m.key, cat:'model', catLabel:'模型', badge:b, title:m.name, sub:g+' · '+(m.kind||'')+(m.formula?' · '+m.formula:''), exact:[m.key.toLowerCase(),(m.formula||'').toLowerCase()].concat((m.aliases||[]).map(function(x){ return String(x).toLowerCase(); })).concat([(m.en||'').toLowerCase()]), hay:[m.name,m.en,m.key,m.kind,g,m.formula,(m.aliases||[]).join(' ')].join(' '), run:function(){
              setHashSilent('#'+m.key);
              if(window.ModelLab && window.ModelLab.openModel) window.ModelLab.openModel(m.key);
              else if(window.ModelSelect) window.ModelSelect(m.key);
              window.scrollTo({top:0,behavior:'smooth'});
            }});
          });
        }
        if(window.REACTION_DATA && window.REACTION_DATA.length){
          window.REACTION_DATA.forEach(function(r){
            add({ id:'rx:'+r.key, cat:'reaction', catLabel:'反应组合', badge:'反', title:r.title, sub:(r.equation||'')+(r.type?' · '+r.type:''), exact:[r.key.toLowerCase(),(r.title||'').toLowerCase()], hay:[r.title,r.equation,r.type,r.typeEn,r.essence,r.graph,r.key].join(' '), run:function(){
              if(isModelPage() && window.ModelLab && window.ModelLab.openReaction){
                setHashSilent('#reaction-'+encodeURIComponent(r.key));
                window.ModelLab.openReaction(r.key);
                return;
              }
              go('模型演示.html#reaction-'+encodeURIComponent(r.key));
            }});
          });
        }
        if(window.PERIODIC_TABLE && window.PERIODIC_TABLE.elements && window.PERIODIC_TABLE.elements.length){
          var cats={};
          (window.PERIODIC_TABLE.categories||[]).forEach(function(c){ cats[c.id]=c.label; });
          window.PERIODIC_TABLE.elements.forEach(function(e){
            add({ id:'el:'+e.s, cat:'element', catLabel:'元素', badge:e.s, title:e.n+' '+e.s, sub:'原子序数 '+e.z+' · '+(e.gl||'')+' · '+(cats[e.c]||e.c||''), exact:[e.s.toLowerCase(),e.n,String(e.z)], hay:[e.n,e.s,e.z,e.gl,cats[e.c]||'','元素 周期表 化学'].join(' '), run:function(){
              if(isModelPage() && window.ModelPeriodic && window.ModelPeriodic.open){
                window.ModelPeriodic.open(e.s);
                return;
              }
              go('模型演示.html#periodic-'+e.s);
            }});
          });
        }
        if(window.LAB_CATALOG && window.LAB_CATALOG.labs && window.LAB_CATALOG.labs.length){
          var subj={WL:'物理',HX:'化学',SW:'生物'};
          window.LAB_CATALOG.labs.forEach(function(l){
            var sj=subj[l.s]||'实验';
            add({ id:'exp:'+l.id, cat:'experiment', catLabel:'实验卡', badge:sj.charAt(0), title:l.title, sub:sj+' · '+l.id+' · '+(l.type||''), exact:[l.id.toLowerCase(),(l.title||'').toLowerCase()], hay:[l.title,l.id,l.book,l.ch,l.type,l.rtype||'',l.see||'',l.why||'',l.essence||'',(l.purpose||[]).join(' '),(l.points||[]).join(' '),(l.traps||[]).join(' '),(l.equip||[]).join(' '),(l.materials||[]).join(' '),'实验卡 实验目录'].join(' '), run:function(){ openExperiment(l.id); }});
          });
        }
        extra.forEach(function(it){ if(it&&it.id&&!byId[it.id]){ items.push(it); byId[it.id]=it; } });
        built=true;
      }
      function register(list){
        (list||[]).forEach(function(it){
          if(!it||!it.id) return;
          if(built){ if(!byId[it.id]){ items.push(it); byId[it.id]=it; } }
          else extra.push(it);
        });
      }
      function scoreItem(it,q,tokens){
        var hay=(it.hay||it.title||'').toLowerCase(), title=(it.title||'').toLowerCase();
        for(var i=0;i<tokens.length;i++) if(hay.indexOf(tokens[i])<0) return -1;
        var s=10;
        if(title===q) s+=100;
        else if(title.indexOf(q)===0) s+=70;
        else if(title.indexOf(q)>=0) s+=50;
        else if(hay.indexOf(q)===0) s+=20;
        tokens.forEach(function(t){ if(title.indexOf(t)>=0) s+=10; });
        return s;
      }
      function computeShown(){
        var q=(input.value||'').trim().toLowerCase();
        if(!q){
          var rec=[], seen={};
          readRecent().forEach(function(id){ var it=byId[id]; if(it && !seen[id]){ seen[id]=1; rec.push({ id:it.id, cat:'recent', catLabel:'最近', badge:it.badge, title:it.title, sub:it.sub, hay:it.hay, run:it.run }); } });
          var base=items.filter(function(it){ return it.cat==='page'||it.cat==='module'; });
          return { list:rec.concat(base), total:rec.length+base.length, q:'' };
        }
        var tokens=q.split(/\s+/).filter(Boolean), scored=[];
        items.forEach(function(it){
          var s=scoreItem(it,q,tokens);
          if(s>=0 && it.exact && it.exact.indexOf(q)>=0) s+=90;
          if(s>=0) scored.push({ it:it, s:s });
        });
        scored.sort(function(a,b){ return b.s-a.s; });
        return { list:scored.map(function(x){ return x.it; }), total:scored.length, q:q };
      }
      function setActive(i,scroll){
        if(!shown.length){ active=-1; input.removeAttribute('aria-activedescendant'); return; }
        active=(i+shown.length)%shown.length;
        Array.prototype.forEach.call(list.children,function(el,j){
          var on=j===active;
          el.classList.toggle('on',on);
          el.setAttribute('aria-selected',on?'true':'false');
          if(on){ input.setAttribute('aria-activedescendant',el.id); if(scroll && el.scrollIntoView) el.scrollIntoView({block:'nearest'}); }
        });
      }
      function render(){
        var r=computeShown();
        shown=r.list.slice(0,MAX); active=shown.length?0:-1;
        if(!shown.length){
          list.innerHTML='<div class="palette-empty">没有匹配项。试试「二氧化碳」「电解水」「量筒」「Fe」或页面名称。</div>';
          input.removeAttribute('aria-activedescendant');
          countEl.textContent='0 项';
          return;
        }
        list.innerHTML=shown.map(function(it,i){
          return '<div class="palette-item'+(i===0?' on':'')+'" id="paletteItem'+i+'" role="option" aria-selected="'+(i===0?'true':'false')+'" data-idx="'+i+'">'+
            '<span class="palette-badge pb-'+it.cat+'">'+esc(it.badge)+'</span>'+
            '<span class="palette-main"><b>'+esc(it.title)+'</b><small>'+esc(it.sub||'')+'</small></span>'+
            '<span class="palette-cat">'+esc(it.catLabel||'')+'</span>'+
          '</div>';
        }).join('');
        if(active>=0) input.setAttribute('aria-activedescendant','paletteItem0');
        countEl.textContent=r.total>shown.length?('匹配 '+r.total+' 项 · 显示前 '+shown.length+' 项'):(r.q?'匹配 '+r.total+' 项':(r.total+' 项快捷入口'));
      }
      function execute(it){
        if(!it) return;
        remember(it.id);
        close();
        if(it.run) it.run();
      }
      function openPalette(){
        if(open) return;
        if(!built) buildItems();
        open=true; prevFocus=document.activeElement; prevOverflow=document.body.style.overflow || '';
        root.classList.add('open'); root.setAttribute('aria-hidden','false');
        document.body.style.overflow='hidden';
        input.value=''; render();
        setTimeout(function(){ try{ input.focus(); input.select(); }catch(e){} },0);
      }
      function close(){
        if(!open) return;
        open=false; root.classList.remove('open'); root.setAttribute('aria-hidden','true');
        document.body.style.overflow=prevOverflow;
        var f=prevFocus; prevFocus=null;
        if(f && f.focus && document.contains(f)){ try{ f.focus(); }catch(e){} }
      }
      function init(){
        if(root) return;
        var topIn=document.querySelector('.top-in');
        trigger=document.createElement('button');
        trigger.type='button'; trigger.id='paletteBtn'; trigger.className='btn small palette-trigger';
        trigger.setAttribute('aria-haspopup','dialog'); trigger.setAttribute('aria-controls','paletteOverlay');
        trigger.title='快捷搜索与跳转（Ctrl+K）';
        trigger.innerHTML='搜索 <kbd>Ctrl K</kbd>';
        var nb=document.getElementById('nbToggle');
        if(nb && nb.parentNode) nb.parentNode.insertBefore(trigger,nb); else if(topIn) topIn.appendChild(trigger);
        root=document.createElement('div');
        root.id='paletteOverlay'; root.className='palette-overlay'; root.setAttribute('aria-hidden','true');
        root.innerHTML='<div class="palette-dialog" role="dialog" aria-modal="true" aria-label="快捷搜索与跳转">'+
          '<div class="palette-head"><span class="palette-ico" aria-hidden="true"></span>'+
          '<input id="paletteInput" class="palette-input" type="text" role="combobox" aria-expanded="true" aria-controls="paletteList" aria-autocomplete="list" aria-label="搜索模型、反应组合、元素、实验卡或页面" placeholder="搜索模型 / 反应组合 / 元素 / 实验卡 / 页面…" autocomplete="off" spellcheck="false">'+
          '<button type="button" class="palette-esc" id="paletteClose" aria-label="关闭快捷搜索">Esc</button></div>'+
          '<div class="palette-list" id="paletteList" role="listbox" aria-label="搜索结果"></div>'+
          '<div class="palette-foot"><span>↑↓ 选择 · Enter 打开 · Esc 关闭</span><span id="paletteCount"></span></div></div>';
        document.body.appendChild(root);
        input=document.getElementById('paletteInput'); list=document.getElementById('paletteList'); countEl=document.getElementById('paletteCount');
        var closeBtn=document.getElementById('paletteClose');
        trigger.addEventListener('click',function(){ openPalette(); });
        root.addEventListener('click',function(e){ if(e.target===root) close(); });
        closeBtn.addEventListener('click',function(){ close(); });
        closeBtn.addEventListener('keydown',function(e){ if(e.key==='Tab'){ e.preventDefault(); input.focus(); } });
        input.addEventListener('input',function(){ render(); });
        input.addEventListener('keydown',function(e){
          if(e.key==='ArrowDown'){ e.preventDefault(); setActive(active+1,true); }
          else if(e.key==='ArrowUp'){ e.preventDefault(); setActive(active-1,true); }
          else if(e.key==='Enter'){ e.preventDefault(); if(active>=0) execute(shown[active]); }
          else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); }
          else if(e.key==='Tab'){ e.preventDefault(); closeBtn.focus(); }
        });
        list.addEventListener('click',function(e){
          var el=e.target.closest('.palette-item'); if(!el) return;
          var idx=Number(el.dataset.idx); if(shown[idx]) execute(shown[idx]);
        });
        list.addEventListener('mousemove',function(e){
          var el=e.target.closest('.palette-item'); if(!el) return;
          var idx=Number(el.dataset.idx); if(idx!==active) setActive(idx,false);
        });
        document.addEventListener('keydown',function(e){
          if((e.ctrlKey||e.metaKey) && !e.altKey && !e.shiftKey && (e.key==='k'||e.key==='K')){
            e.preventDefault(); e.stopPropagation();
            if(open) close(); else openPalette();
            return;
          }
          if(open && e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); }
        },true);
        window.addEventListener('hashchange',function(){ if(open) close(); });
      }
      return { init:init, open:openPalette, close:close, register:register };
    })();
    window.LabPalette=LabPalette;

  if(document.getElementById('view-phy')){
  
    var G=9.8, L=3.2;
    var phy={
      theta:25, mu:0.15, mass:1, t:0, x:0, v:0, running:false, finished:false,
      last:0, nextRecord:0, rows:[]
    };
    var phyCanvas=$('#phyCanvas'), phyCtx=phyCanvas.getContext('2d');
    function phyAccel(){
      var th=phy.theta*Math.PI/180;
      var drive=G*Math.sin(th), friction=phy.mu*G*Math.cos(th);
      return drive>friction ? drive-friction : 0;
    }
    function phyStuck(){ return phyAccel()<=0 && phy.v<=0; }
    function updatePhyUI(){
      $('#lbl-angle').textContent=phy.theta+'°';
      $('#lbl-mu').textContent=phy.mu.toFixed(2);
      $('#lbl-mass').textContent=phy.mass.toFixed(1);
      var a=phyAccel(), th=phy.theta*Math.PI/180;
      $('#m-a').textContent=a.toFixed(2);
      $('#m-v').textContent=phy.v.toFixed(2);
      $('#m-x').textContent=phy.x.toFixed(2);
      $('#m-t').textContent=phy.t.toFixed(2);
      $('#phyFormula').textContent='a = g(sinθ − μcosθ) = 9.8 × (sin'+phy.theta+'° − '+phy.mu.toFixed(2)+' × cos'+phy.theta+'°) = '+a.toFixed(2)+' m·s⁻²';
      var stuck=phyStuck();
      $('#phyState').textContent=phy.finished?'已到终点':(phy.running?'运动中':(stuck?'静止（静摩擦平衡）':'待开始'));
      $('#phyFric').textContent=stuck?'静摩擦力平衡重力沿斜面分量':'滑动摩擦力 f = μmg cosθ = '+(phy.mu*phy.mass*G*Math.cos(th)).toFixed(2)+' N';
      $('#phyStart').textContent=phy.running?'暂停':(phy.finished?'重新开始':'开始');
      var html=phy.rows.length?phy.rows.map(function(r){return '<tr><td>'+r.t.toFixed(2)+'</td><td>'+r.v.toFixed(2)+'</td><td>'+r.x.toFixed(2)+'</td></tr>'}).join(''):'<tr><td colspan="3" class="note">点击“开始”后自动记录</td></tr>';
      $('#phyRows').innerHTML=html;
      updatePhyFlow();
      drawPhyTape();
      drawPhyGraph();
    }
    function updatePhyFlow(){
      var active=phy.rows.length>=2?4:(phy.running||phy.rows.length?3:1);
      setFlow('phyFlow', active, active);
    }
    function drawPhyTape(){
      if(!$('#view-phy').classList.contains('on')) return;
      var cv=$('#phyTape'); if(!cv) return;
      var size=fitCanvas(cv); if(!size.w||!size.h) return;
      var w=size.w,h=size.h,ctx=cv.getContext('2d');
      ctx.clearRect(0,0,w,h);
      var a=phyAccel(), x0=30, tapeW=w-60, cy=h/2+4;
      ctx.fillStyle='#131c27'; ctx.strokeStyle='#2a3644'; ctx.lineWidth=1;
      roundRect(ctx,x0-10,cy-18,tapeW+20,36,6); ctx.fill(); ctx.stroke();
      if(phy.t<=0 || a<=0){
        ctx.fillStyle='#4a5e75'; ctx.fillRect(x0,cy-1,tapeW,2);
        ctx.fillStyle='#8b9bb0'; ctx.font='12px "Microsoft YaHei"';
        ctx.fillText(a<=0?'tanθ ≤ μ：小车不会下滑，纸带上不会产生点迹':'点击“开始”释放小车，打点计时器将每 0.1 s 打一点',x0,cy+30);
        $('#phyTapeInfo').textContent='纸带未开始';
        return;
      }
      var n=Math.min(46,Math.floor(phy.t/0.1)+1);
      var tmax=Math.max(0.5,phy.t);
      var xmax=0.5*a*tmax*tmax;
      var scale=tapeW/Math.max(xmax,0.02);
      ctx.fillStyle='#4a5e75'; ctx.fillRect(x0,cy-1,tapeW,2);
      for(var i=0;i<n;i++){
        var t=i*0.1, px=x0+0.5*a*t*t*scale;
        if(px>w-26) break;
        ctx.fillStyle=i===n-1?'#e0a84f':'#9fd8ff';
        ctx.beginPath(); ctx.arc(px,cy,2.2,0,Math.PI*2); ctx.fill();
      }
      ctx.fillStyle='#8b9bb0'; ctx.font='11px "Microsoft YaHei"';
      ctx.fillText('起点',x0-8,cy+28);
      $('#phyTapeInfo').textContent='已打点 '+n+' 个 · 相邻点距逐渐增大';
    }
    function phyFit(){
      var n=phy.rows.length;
      if(n<2) return null;
      var sx=0,sy=0,sxx=0,sxy=0,syy=0;
      phy.rows.forEach(function(r){sx+=r.t;sy+=r.v;sxx+=r.t*r.t;sxy+=r.t*r.v;syy+=r.v*r.v});
      var den=n*sxx-sx*sx;
      if(Math.abs(den)<1e-9) return null;
      var a=(n*sxy-sx*sy)/den, b=(sy-a*sx)/n;
      var ssTot=0,ssRes=0;
      phy.rows.forEach(function(r){var m=sy/n, f=a*r.t+b; ssTot+=(r.v-m)*(r.v-m); ssRes+=(r.v-f)*(r.v-f)});
      return {a:a,b:b,r2:ssTot>1e-12?1-ssRes/ssTot:1};
    }
    function drawPhyGraph(){
      if(!$('#view-phy').classList.contains('on')) return;
      var cv=$('#phyGraph'), size=fitCanvas(cv);
      if(!size.w || !size.h) return;
      var w=size.w,h=size.h,ctx=cv.getContext('2d');
      ctx.clearRect(0,0,w,h);
      var pl=42,pr=14,pt=14,pb=28, gw=w-pl-pr, gh=h-pt-pb;
      var fit=phyFit();
      var tmax=phy.rows.length?Math.max(1,phy.rows[phy.rows.length-1].t*1.08):1;
      var vmax=phy.rows.length?Math.max(0.5,Math.max.apply(null,phy.rows.map(function(r){return r.v}))*1.15):1;
      ctx.strokeStyle='rgba(139,155,176,.18)'; ctx.lineWidth=1;
      for(var i=0;i<=4;i++){
        var gy=pt+gh*i/4;
        ctx.beginPath(); ctx.moveTo(pl,gy); ctx.lineTo(w-pr,gy); ctx.stroke();
        ctx.fillStyle='#8b9bb0'; ctx.font='11px Consolas,monospace';
        ctx.fillText((vmax*(4-i)/4).toFixed(2), 6, gy+4);
      }
      ctx.strokeStyle='#3a4d64'; ctx.strokeRect(pl,pt,gw,gh);
      ctx.fillStyle='#8b9bb0'; ctx.font='11px "Microsoft YaHei"';
      ctx.fillText('v / (m·s⁻¹)', pl, 10);
      ctx.fillText('t / s', w-pr-30, h-8);
      if(!phy.rows.length){
        ctx.fillStyle='#8b9bb0'; ctx.font='12px "Microsoft YaHei"';
        ctx.fillText('点击“开始”后自动绘制 v-t 图像', pl+14, pt+gh/2);
        $('#phyFit').textContent='至少记录 2 个点后显示线性拟合结果。';
        return;
      }
      function X(t){return pl+t/tmax*gw}
      function Y(v){return pt+gh-v/vmax*gh}
      ctx.strokeStyle='#4f9cf9'; ctx.lineWidth=1.8; ctx.beginPath();
      phy.rows.forEach(function(r,i){if(i===0) ctx.moveTo(X(r.t),Y(r.v)); else ctx.lineTo(X(r.t),Y(r.v));});
      ctx.stroke();
      ctx.fillStyle='#4f9cf9';
      phy.rows.forEach(function(r){ctx.beginPath();ctx.arc(X(r.t),Y(r.v),2.6,0,Math.PI*2);ctx.fill();});
      if(fit){
        ctx.strokeStyle='rgba(224,168,79,.85)'; ctx.lineWidth=1.2; ctx.setLineDash([4,3]);
        ctx.beginPath(); ctx.moveTo(X(phy.rows[0].t),Y(fit.a*phy.rows[0].t+fit.b));
        var last=phy.rows[phy.rows.length-1];
        ctx.lineTo(X(last.t),Y(fit.a*last.t+fit.b)); ctx.stroke(); ctx.setLineDash([]);
        $('#phyFit').textContent='拟合：v = '+fit.a.toFixed(2)+' t + '+fit.b.toFixed(2)+'，a ≈ '+fit.a.toFixed(2)+' m·s⁻²；理论 a = '+phyAccel().toFixed(2)+' m·s⁻²；R² = '+fit.r2.toFixed(4)+'。';
        var thc=phy.theta*Math.PI/180, ath=phyAccel();
        var fnet=phy.mass*G*(Math.sin(thc)-phy.mu*Math.cos(thc));
        var err=ath>0.001?Math.abs(fit.a-ath)/ath*100:0;
        if(ath>0.001){
          $('#phyConclusion').textContent='合外力 F合 = mg(sinθ − μcosθ) = '+fnet.toFixed(2)+' N；v-t 图像斜率得 a ≈ '+fit.a.toFixed(2)+' m·s⁻²，与理论值 '+ath.toFixed(2)+' m·s⁻² 的相对偏差为 '+err.toFixed(2)+'%。改变质量 m 时 a 不变，说明 a 由倾角 θ 与动摩擦因数 μ 决定。';
        } else {
          $('#phyConclusion').textContent='tanθ ≤ μ，重力沿斜面的分力不超过最大静摩擦力，小车保持静止，纸带上没有点迹；增大倾角或减小动摩擦因数后重试。';
        }
      } else {
        $('#phyFit').textContent='至少记录 2 个点后显示线性拟合结果。';
        $('#phyConclusion').textContent=phy.rows.length?'继续采集数据：至少记录 2 个点后生成线性拟合与结论。':'开始采集并记录至少 2 个点后生成结论。';
      }
    }
    function drawPhy(){
      var size=fitCanvas(phyCanvas), w=size.w, h=size.h, ctx=phyCtx;
      if(!w || !h) return;
      ctx.clearRect(0,0,w,h);
      var th=phy.theta*Math.PI/180;
      var left=54, right=w-42, top=42, bottom=h-46;
      var baseW=right-left, baseH=bottom-top;
      var slopeLen=Math.min(baseW, baseH/Math.max(.36,Math.sin(th)));
      var x0=left+16, y0=bottom-8;
      var x1=x0+Math.cos(th)*slopeLen, y1=y0-Math.sin(th)*slopeLen;
      var x2=x0+Math.cos(th)*slopeLen, y2=y0;
      
      ctx.strokeStyle='rgba(139,155,176,.08)'; ctx.lineWidth=1;
      for(var gx=0;gx<w;gx+=36){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,h);ctx.stroke()}
      for(var gy=0;gy<h;gy+=36){ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(w,gy);ctx.stroke()}
      
      ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.lineTo(x2,y2); ctx.closePath();
      var grad=ctx.createLinearGradient(x0,y0,x1,y1);
      grad.addColorStop(0,'rgba(63,182,168,.18)'); grad.addColorStop(1,'rgba(79,156,249,.09)');
      ctx.fillStyle=grad; ctx.fill();
      ctx.strokeStyle='#3a4d64'; ctx.lineWidth=2; ctx.stroke();
      
      ctx.strokeStyle='#2a3644'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(left-10,bottom-8); ctx.lineTo(right+8,bottom-8); ctx.stroke();
      
      ctx.strokeStyle='rgba(224,168,79,.8)'; ctx.beginPath(); ctx.arc(x0,y0,46,-th,0); ctx.stroke();
      ctx.fillStyle='#e0a84f'; ctx.font='12px Consolas,monospace'; ctx.fillText(phy.theta+'°',x0+52,y0-12);
      
      var frac=Math.min(1,phy.x/L);
      var px=x1+(x0-x1)*frac, py=y1+(y0-y1)*frac;
      var bw=44,bh=28;
      var cx=px-Math.sin(th)*bh/2, cy=py-Math.cos(th)*bh/2;
      ctx.save(); ctx.translate(cx,cy); ctx.rotate(-th);
      ctx.fillStyle='#2a6fb7'; ctx.strokeStyle='#8cc4ff'; ctx.lineWidth=1.6;
      roundRect(ctx,-bw/2,-bh/2,bw,bh,6); ctx.fill(); ctx.stroke();
      ctx.fillStyle='#eaf5ff'; ctx.font='bold 12px Consolas,monospace'; ctx.fillText('m',-4,4);
      ctx.restore();
      
      var nx=-Math.sin(th), ny=-Math.cos(th); 
      var ux=Math.cos(th), uy=-Math.sin(th);  
      function arrow(x,y,dx,dy,color,label){
        var len=Math.hypot(dx,dy); if(len<2) return;
        ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=2;
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+dx,y+dy); ctx.stroke();
        var ang=Math.atan2(dy,dx);
        ctx.beginPath(); ctx.moveTo(x+dx,y+dy); ctx.lineTo(x+dx-9*Math.cos(ang-.5),y+dy-9*Math.sin(ang-.5)); ctx.lineTo(x+dx-9*Math.cos(ang+.5),y+dy-9*Math.sin(ang+.5)); ctx.closePath(); ctx.fill();
        if(label){ctx.font='12px "Microsoft YaHei"'; ctx.fillText(label,x+dx+5,y+dy+4)}
      }
      var scale=Math.min(70,26+phy.mass*14);
      arrow(cx,cy,0,scale*0.9,'#4f9cf9','G');
      arrow(cx,cy,nx*scale*0.75,ny*scale*0.55,'#4ecb8f','N');
      var stuck=phyStuck();
      if(!stuck) arrow(cx,cy,ux*scale*0.55,uy*scale*0.55,'#e0a84f','f');
      if(phy.v>0.05) arrow(cx,cy,-ux*Math.min(90,phy.v*22),-uy*Math.min(90,phy.v*22),'#a78bfa','v');
      
      ctx.fillStyle='#8b9bb0'; ctx.font='12px "Microsoft YaHei"';
      ctx.fillText('起点',x1-34,y1-10);
      ctx.fillText('终点',x0-30,y0+16);
      ctx.fillStyle='#e6edf3'; ctx.font='13px Consolas,monospace';
      ctx.fillText('x = '+phy.x.toFixed(2)+' / '+L.toFixed(1)+' m',left+12,30);
      
      if(stuck && !phy.finished){
        ctx.fillStyle='#e0a84f'; ctx.font='13px "Microsoft YaHei"';
        ctx.fillText('tanθ ≤ μ：静摩擦足以平衡，滑块保持静止',left+12,h-16);
      }
    }
    function roundRect(ctx,x,y,w,h,r){
      ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
    }
    function phyStep(ts){
      if(!phy.running) return;
      if(!phy.last) phy.last=ts;
      var dt=Math.min(.05,(ts-phy.last)/1000); phy.last=ts;
      var a=phyAccel();
      if(a<=0 && phy.v<=0){ phy.running=false; updatePhyUI(); drawPhy(); return; }
      phy.v+=a*dt; phy.x+=phy.v*dt; phy.t+=dt;
      while(phy.t>=phy.nextRecord){
        phy.rows.push({t:phy.t,v:phy.v,x:Math.min(L,phy.x)});
        phy.nextRecord+=0.5;
        if(phy.rows.length>14) phy.rows.shift();
      }
      if(phy.x>=L){ phy.x=L; phy.finished=true; phy.running=false; phy.rows.push({t:phy.t,v:phy.v,x:L}); }
      updatePhyUI(); drawPhy();
      if(phy.running) requestAnimationFrame(phyStep);
    }
    function phyToggle(){
      if(phy.finished){ phyReset(); return; }
      if(phy.running){ phy.running=false; updatePhyUI(); return; }
      if(phyStuck()){ updatePhyUI(); drawPhy(); return; }
      phy.running=true; phy.last=0; updatePhyUI(); requestAnimationFrame(phyStep);
    }
    function phyReset(){
      phy.t=0; phy.x=0; phy.v=0; phy.running=false; phy.finished=false; phy.nextRecord=0; phy.rows=[]; phy.last=0;
      updatePhyUI(); drawPhy();
    }
    $('#phyStart').addEventListener('click',phyToggle);
    $('#phyReset').addEventListener('click',phyReset);
    $('#phyCsv').addEventListener('click',function(){
      if(!phy.rows.length){ $('#phyFit').textContent='暂无数据：先点击“开始”记录至少一个点。'; return; }
      var lines=['t/s,v/(m·s^-1),x/m'];
      phy.rows.forEach(function(r){lines.push(r.t.toFixed(3)+','+r.v.toFixed(3)+','+r.x.toFixed(3))});
      downloadCsv('斜面小车-v-t数据.csv',lines);
    });
    ['angle','mu','mass'].forEach(function(id){
      var el=$('#'+id);
      el.addEventListener('input',function(){
        phy[id==='angle'?'theta':id]=parseFloat(el.value);
        phyReset();
      });
    });
    window.addEventListener('resize',function(){
      if($('#view-phy').classList.contains('on')){ drawPhy(); drawPhyGraph(); drawPhyTape(); drawSpring(); drawSpringGraph(); }
      if($('#view-model') && $('#view-model').classList.contains('on')) drawModel();
    });
  
    
    var springs=[{name:'A · 较软',k:12},{name:'B · 较硬',k:22}];
    var spring={idx:0,zeroed:false,n:0,rows:[],msg:'先点击“校零”确定弹簧原长，再逐次加挂钩码并记录数据。'};
    var spCanvas=$('#springCanvas'), spCtx=spCanvas.getContext('2d');
    function springF(){ return spring.n*0.05*G; }
    function springXcm(){ return spring.zeroed ? springF()/springs[spring.idx].k*100 : 0; }
    function updateSpringFlow(){
      var active=spring.rows.length>=2?4:(spring.rows.length===1?3:(spring.zeroed?2:1));
      setFlow('springFlow', active, active);
    }
    function springFit(){
      var n=spring.rows.length; if(n<2) return null;
      var sx=0,sy=0,sxx=0,sxy=0,syy=0;
      spring.rows.forEach(function(r){sx+=r.x;sy+=r.F;sxx+=r.x*r.x;sxy+=r.x*r.F;syy+=r.F*r.F});
      var den=n*sxx-sx*sx; if(Math.abs(den)<1e-9) return null;
      var s=(n*sxy-sx*sy)/den, b=(sy-s*sx)/n;
      var ssTot=0,ssRes=0;
      spring.rows.forEach(function(r){var m=sy/n, f=s*r.x+b; ssTot+=(r.F-m)*(r.F-m); ssRes+=(r.F-f)*(r.F-f)});
      return {s:s,b:b,r2:ssTot>1e-12?1-ssRes/ssTot:1,k:s*100};
    }
    function drawSpring(){
      if(!$('#view-phy').classList.contains('on')) return;
      if($('#phy-spring').style.display==='none') return;
      var size=fitCanvas(spCanvas), w=size.w, h=size.h, ctx=spCtx;
      if(!w||!h) return;
      ctx.clearRect(0,0,w,h);
      var tableY=h-34, standX=Math.max(128,w*0.28);
      ctx.strokeStyle='rgba(139,155,176,.08)'; ctx.lineWidth=1;
      for(var gx=0;gx<w;gx+=36){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,h);ctx.stroke()}
      for(var gy=0;gy<h;gy+=36){ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(w,gy);ctx.stroke()}
      
      ctx.strokeStyle='#2a3644'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(24,tableY); ctx.lineTo(w-24,tableY); ctx.stroke();
      ctx.fillStyle='#2a3644'; roundRect(ctx,standX-52,tableY-10,104,10,3); ctx.fill();
      ctx.strokeStyle='#8b9bb0'; ctx.lineWidth=5; ctx.beginPath(); ctx.moveTo(standX,tableY-10); ctx.lineTo(standX,44); ctx.stroke();
      ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(standX,72); ctx.lineTo(standX+22,72); ctx.stroke();
      ctx.fillStyle='#8b9bb0'; ctx.font='12px "Microsoft YaHei"'; ctx.fillText('铁架台',standX-44,tableY+20);
      
      var natural=86, top=64, stretchPx=springXcm()*9;
      var sTop=top+16, sBot=sTop+natural+stretchPx;
      ctx.strokeStyle='#9fd8ff'; ctx.lineWidth=2.4; ctx.beginPath();
      ctx.moveTo(standX,sTop);
      var coils=16, stepY=(natural+stretchPx)/coils;
      for(var i=1;i<=coils;i++){ ctx.lineTo(standX+(i%2?12:-12), sTop+i*stepY-stepY/2); ctx.lineTo(standX, sTop+i*stepY); }
      ctx.stroke();
      
      var originY=sTop+natural;
      ctx.strokeStyle='rgba(224,168,79,.55)'; ctx.setLineDash([4,4]); ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(standX-34,originY); ctx.lineTo(standX+96,originY); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle='#e0a84f'; ctx.beginPath(); ctx.moveTo(standX,sBot); ctx.lineTo(standX+12,sBot-5); ctx.lineTo(standX+12,sBot+5); ctx.closePath(); ctx.fill();
      ctx.fillStyle='#8b9bb0'; ctx.font='11px "Microsoft YaHei"';
      ctx.fillText('原长位置 x=0',standX+16,originY-6);
      
      var rulerX=standX+102, rulerTop=originY-22, rulerH=244;
      ctx.fillStyle='rgba(16,23,32,.9)'; ctx.strokeStyle='#9fd8ff'; ctx.lineWidth=1.4;
      roundRect(ctx,rulerX,rulerTop,30,rulerH,4); ctx.fill(); ctx.stroke();
      ctx.font='10px Consolas,monospace';
      for(var cm=0;cm<=25;cm++){
        var yy=originY+cm*9; if(yy>rulerTop+rulerH-4) break;
        var major=cm%5===0;
        ctx.strokeStyle='#9fd8ff'; ctx.lineWidth=major?1.4:1;
        ctx.beginPath(); ctx.moveTo(rulerX,yy); ctx.lineTo(rulerX+(major?14:8),yy); ctx.stroke();
        if(major){ ctx.fillStyle='#8b9bb0'; ctx.fillText(String(cm),rulerX+16,yy+3.5); }
      }
      
      var hx=standX, hangTop=sBot;
      ctx.strokeStyle='#c3d2e2'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(hx,hangTop); ctx.lineTo(hx,hangTop+12); ctx.stroke();
      for(var k=0;k<spring.n;k++){
        var wy=hangTop+12+k*17;
        ctx.fillStyle='#3a4b60'; ctx.strokeStyle='#e0a84f'; ctx.lineWidth=1.4;
        roundRect(ctx,hx-24,wy,48,14,3); ctx.fill(); ctx.stroke();
        ctx.fillStyle='#f5d7a5'; ctx.font='10px Consolas,monospace'; ctx.fillText('50 g',hx-13,wy+10.5);
      }
      if(spring.n===0){
        ctx.fillStyle='#4a5e75'; ctx.font='12px "Microsoft YaHei"'; ctx.fillText('未挂钩码',hx-26,hangTop+30);
      }
      
      ctx.fillStyle='#e6edf3'; ctx.font='13px "Microsoft YaHei"';
      ctx.fillText('探究弹簧伸长与弹力关系 · '+springs[spring.idx].name,24,26);
      ctx.fillStyle='#8b9bb0'; ctx.font='12px "Microsoft YaHei"';
      ctx.fillText(spring.zeroed?('当前伸长 x = '+springXcm().toFixed(1)+' cm'):'尚未校零',24,46);
    }
    function drawSpringGraph(){
      if(!$('#view-phy').classList.contains('on')) return;
      if($('#phy-spring').style.display==='none') return;
      var cv=$('#spGraph'), size=fitCanvas(cv);
      if(!size.w||!size.h) return;
      var w=size.w,h=size.h,ctx=cv.getContext('2d');
      ctx.clearRect(0,0,w,h);
      var pl=42,pr=14,pt=14,pb=28,gw=w-pl-pr,gh=h-pt-pb,fit=springFit();
      var xmax=spring.rows.length?Math.max(1,Math.max.apply(null,spring.rows.map(function(r){return r.x}))*1.25):20;
      var fmax=spring.rows.length?Math.max(0.2,Math.max.apply(null,spring.rows.map(function(r){return r.F}))*1.25):2;
      ctx.strokeStyle='rgba(139,155,176,.18)'; ctx.lineWidth=1;
      for(var i=0;i<=4;i++){
        var gy=pt+gh*i/4;
        ctx.beginPath(); ctx.moveTo(pl,gy); ctx.lineTo(w-pr,gy); ctx.stroke();
        ctx.fillStyle='#8b9bb0'; ctx.font='11px Consolas,monospace';
        ctx.fillText((fmax*(4-i)/4).toFixed(2),6,gy+4);
      }
      ctx.strokeStyle='#3a4d64'; ctx.strokeRect(pl,pt,gw,gh);
      ctx.fillStyle='#8b9bb0'; ctx.font='11px "Microsoft YaHei"';
      ctx.fillText('F / N',pl,10); ctx.fillText('x / cm',w-pr-32,h-8);
      if(!spring.rows.length){
        ctx.fillStyle='#8b9bb0'; ctx.font='12px "Microsoft YaHei"';
        ctx.fillText('记录至少 1 组数据后绘制 F-x 图像',pl+12,pt+gh/2);
        $('#spFit').textContent='记录至少 2 组数据后显示拟合结果。';
        return;
      }
      function X(x){return pl+x/xmax*gw}
      function Y(f){return pt+gh-f/fmax*gh}
      ctx.fillStyle='#4ecb8f';
      spring.rows.forEach(function(r){ctx.beginPath();ctx.arc(X(r.x),Y(r.F),3.2,0,Math.PI*2);ctx.fill();});
      if(fit){
        ctx.strokeStyle='rgba(224,168,79,.9)'; ctx.lineWidth=1.4; ctx.setLineDash([4,3]);
        ctx.beginPath(); ctx.moveTo(X(0),Y(fit.b)); ctx.lineTo(X(xmax),Y(fit.s*xmax+fit.b)); ctx.stroke(); ctx.setLineDash([]);
        $('#spFit').textContent='拟合：F = '+fit.s.toFixed(3)+' x + '+fit.b.toFixed(3)+'（x 以 cm 计），劲度系数 k ≈ '+fit.k.toFixed(1)+' N/m；R² = '+fit.r2.toFixed(4)+'。';
      } else {
        $('#spFit').textContent='继续增加不同钩码数并记录至少 2 组数据，才能拟合劲度系数 k。';
      }
    }
    function renderSpring(){
      var sp=springs[spring.idx], F=springF(), x=springXcm(), fit=springFit();
      $('#lbl-sp-spring').textContent=sp.name;
      $('#sp-m').textContent=(spring.n*50)+' g';
      $('#sp-f').textContent=F.toFixed(2)+' N';
      $('#sp-x').textContent=x.toFixed(1)+' cm';
      $('#sp-k').textContent=fit?fit.k.toFixed(1)+' N/m':'—';
      $('#sp-state').textContent=!spring.zeroed?'待校零':(spring.rows.length>=2?'数据可拟合':(spring.n>0?'钩码已挂':(spring.rows.length?'已记录 1 组':'已校零')));
      $('#sp-formula').textContent='F = mg = '+F.toFixed(2)+' N；x = '+x.toFixed(1)+' cm（k = '+sp.k+' N/m 的模型弹簧）';
      $('#spHint').textContent=spring.msg;
      $('#spRows').innerHTML=spring.rows.length?spring.rows.map(function(r){
        return '<tr><td>'+r.n+'</td><td>'+r.m+'</td><td>'+r.F.toFixed(2)+'</td><td>'+r.x.toFixed(1)+'</td></tr>';
      }).join(''):'<tr><td colspan="4" class="note">校零后加挂钩码并点击“记录数据”</td></tr>';
      updateSpringFlow(); drawSpring(); drawSpringGraph();
    }
    $('#spZero').addEventListener('click',function(){
      spring.zeroed=true; spring.n=0; spring.msg='已校零：此时指针位置记为 x=0；逐次加挂 50 g 钩码并记录指针位置。'; renderSpring();
    });
    $('#spAdd').addEventListener('click',function(){
      if(!spring.zeroed){ spring.msg='请先点击“校零”确定弹簧原长，再挂钩码。'; renderSpring(); return; }
      if(spring.n>=4){ spring.msg='已挂 4 个钩码（200 g），达到本原型设定的弹性限度，不再增加。'; renderSpring(); return; }
      spring.n++; spring.msg='已加挂 1 个 50 g 钩码：F = '+springF().toFixed(2)+' N，x = '+springXcm().toFixed(1)+' cm；点击“记录数据”写入表格。'; renderSpring();
    });
    $('#spRemove').addEventListener('click',function(){
      spring.n=0; spring.msg='已取下全部钩码，弹簧恢复原长；可重新加挂不同数量钩码继续实验。'; renderSpring();
    });
    $('#spRecord').addEventListener('click',function(){
      if(!spring.zeroed){ spring.msg='请先点击“校零”确定弹簧原长。'; renderSpring(); return; }
      if(spring.n===0){ spring.msg='还没有挂钩码：先加挂钩码再记录数据。'; renderSpring(); return; }
      if(spring.rows.some(function(r){return r.m===spring.n*50})){ spring.msg='该钩码数对应的数据已记录，请改变钩码数量后再记录。'; renderSpring(); return; }
      var m=spring.n*50, F=springF(), x=springXcm();
      spring.rows.push({n:spring.rows.length+1,m:m,F:F,x:x});
      spring.msg='已记录第 '+spring.rows.length+' 组数据：m = '+m+' g，F = '+F.toFixed(2)+' N，x = '+x.toFixed(1)+' cm。';
      renderSpring();
    });
    $('#spCsv').addEventListener('click',function(){
      if(!spring.rows.length){ spring.msg='暂无数据：先校零、加挂钩码并记录数据。'; renderSpring(); return; }
      var lines=['次数,m/g,F/N,x/cm'];
      spring.rows.forEach(function(r){lines.push([r.n,r.m,r.F.toFixed(3),r.x.toFixed(2)].join(','))});
      downloadCsv('弹簧形变-F-x数据.csv',lines);
    });
    $('#sp-spring').addEventListener('input',function(e){
      spring.idx=parseInt(e.target.value,10); spring.zeroed=false; spring.n=0; spring.rows=[];
      spring.msg='已切换弹簧规格（'+springs[spring.idx].name+'），请重新校零。'; renderSpring();
    });
    $$('.subtab[data-phy]').forEach(function(b){
      b.addEventListener('click',function(){
        var which=b.dataset.phy;
        $$('.subtab[data-phy]').forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('role','tab');x.setAttribute('aria-selected',x===b?'true':'false')});
        $('#phy-incline').style.display=which==='incline'?'':'none';
        $('#phy-spring').style.display=which==='spring'?'':'none';
        if($('#phy-projectile')) $('#phy-projectile').style.display=which==='projectile'?'':'none';
        if($('#phy-circuit')) $('#phy-circuit').style.display=which==='circuit'?'':'none';
        if($('#phy-problem')) $('#phy-problem').style.display=which==='problem'?'':'none';
        if(which!=='problem' && window.PhyProblem && window.PhyProblem.onHide) window.PhyProblem.onHide();
        if(which==='incline'){ drawPhy(); drawPhyGraph(); drawPhyTape(); }
        else if(which==='spring'){ drawSpring(); drawSpringGraph(); }
        else if(which==='projectile' && window.PhyProjectile){ window.PhyProjectile.draw(); }
        else if(which==='circuit' && window.PhyCircuit){ window.PhyCircuit.onShow(); }
        else if(which==='problem' && window.PhyProblem){ window.PhyProblem.onShow(); }
      });
    });
    phyReset();
    renderSpring();
    drawPhy(); drawPhyGraph(); drawPhyTape();
    (function(){
      function activatePhyHash(){ var k=(location.hash||'').replace(/^#/,'').split('@')[0]; var b=document.querySelector('.subtab[data-phy="'+k+'"]'); if(b) b.click(); }
      window.addEventListener('hashchange',activatePhyHash); activatePhyHash();
    })();
    if($('#phySave')) $('#phySave').addEventListener('click',function(){
      var fit=phyFit(); if(!fit){ $('#phyConclusion').textContent='至少记录 2 个点后才能保存实验结论。'; return; }
      var aTh=phyAccel(), th=phy.theta*Math.PI/180;
      LabNotebook.add({lab:'物理',experiment:'斜面小车',summary:'θ='+phy.theta+'°，μ='+phy.mu.toFixed(2)+'，m='+phy.mass.toFixed(1)+' kg；拟合 a='+fit.a.toFixed(2)+' m·s⁻²，理论 a='+aTh.toFixed(2)+' m·s⁻²，R²='+fit.r2.toFixed(4)+'；数据 '+phy.rows.length+' 组'});
    });
    if($('#spSave')) $('#spSave').addEventListener('click',function(){
      var fit=springFit(); if(!fit){ $('#spFit').textContent='至少记录 2 组数据后才能保存实验结论。'; return; }
      LabNotebook.add({lab:'物理',experiment:'探究弹簧形变',summary:springs[spring.idx].name+'；'+spring.rows.length+' 组数据，k≈'+fit.k.toFixed(1)+' N/m，R²='+fit.r2.toFixed(4)});
    });
  }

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
      renderChem();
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
      bench={pick:bench.pick,vol:bench.vol,total:0,temp:25,look:'空',liquid:null,precip:null,gas:false,heat:false,contents:{},rows:[],phen:'从右侧试剂架选择一种试剂，设定体积后加入烧杯。',eq:'',tag:'等待加液',ions:'—'};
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
        if(which==='titration' && window.ChemTitration) window.ChemTitration.draw();
        if(which==='balance' && window.ChemBalance) window.ChemBalance.onShow();
        if(which==='limit' && window.ChemLimit) window.ChemLimit.onShow();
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
      LabNotebook.add({lab:'化学',experiment:'实验室制取 CO₂',summary:'步骤 '+chem.correct+' / '+chemSteps.length+'；'+(chem.idx>=chemSteps.length?'已完成并生成结论':'进行中')});
    });
  }

  if(document.getElementById('view-model')){
  
    var CPK=(window.LabSci&&window.LabSci.cpk)||{};var cpkCol=function(el,fb){return (CPK[el]&&CPK[el].fill)||fb};var ATOM={H:{c:cpkCol('H','#f2f5f8'),r:0.34,label:'H',size:.34},C:{c:cpkCol('C','#6b7380'),r:0.42,label:'C',size:.42},O:{c:cpkCol('O','#ef5b5b'),r:0.44,label:'O',size:.44},N:{c:cpkCol('N','#5b8ef0'),r:0.44,label:'N',size:.44},Na:{c:cpkCol('Na','#a78bfa'),r:0.4,label:'Na⁺',size:.4},Cl:{c:cpkCol('Cl','#4ecb8f'),r:0.56,label:'Cl⁻',size:.56},S:{c:cpkCol('S','#e0b84f'),r:0.46,label:'S',size:.46},F:{c:cpkCol('F','#7ee787'),r:0.32,label:'F',size:.32},B:{c:cpkCol('B','#f08a6c'),r:0.4,label:'B',size:.4}};
    var models={
      h2o:{name:'水分子 H₂O',kind:'共价分子',geometry:'V 形（角形）',polarity:'极性分子',lonePairs:[{atom:0,dir:[-0.42,0.78,0.46]},{atom:0,dir:[0.42,0.78,-0.46]}],domains:{bond:2,lone:2,shape:'四面体电子构型'},note:'O 原子与两个 H 原子形成极性共价键；V 形结构，键角约 104.5°，是极性分子。',watch:'注意孤对电子对成键电子对的排斥，使键角小于 109.5°。',atoms:[{e:'O',pos:[0,.16,0]},{e:'H',pos:[-.759,-.438,0]},{e:'H',pos:[.759,-.438,0]}],bonds:[[0,1,'c'],[0,2,'c']],angle:[1,0,2,'104.5°'],length:'O—H 约 96 pm',legend:['O 红 · H 白','共价键']},
      co2:{name:'二氧化碳 CO₂',kind:'共价分子',geometry:'直线形',polarity:'非极性分子',lonePairs:[],domains:{bond:2,lone:0,shape:'直线电子构型'},note:'直线形分子，C 与两个 O 之间为双键（O=C=O）；键角 180°，结构对称，为非极性分子。',watch:'虽然每个 C=O 键有极性，但键偶极相互抵消，整体非极性。',atoms:[{e:'O',pos:[-1.16,0,0]},{e:'C',pos:[0,0,0]},{e:'O',pos:[1.16,0,0]}],bonds:[[1,0,'d'],[1,2,'d']],angle:[0,1,2,'180°',true],length:'C=O 约 116 pm',legend:['O 红 · C 灰','双键']},
      ch4:{name:'甲烷 CH₄',kind:'共价分子',geometry:'正四面体形',polarity:'非极性分子',lonePairs:[],domains:{bond:4,lone:0,shape:'正四面体电子构型'},note:'正四面体形分子，C 位于中心，四个 H 位于顶点；键角 109.5°。',watch:'四个 C—H 键完全等价，空间对称，为非极性分子。',atoms:[{e:'C',pos:[0,0,0]},{e:'H',pos:[.63,.63,.63]},{e:'H',pos:[.63,-.63,-.63]},{e:'H',pos:[-.63,.63,-.63]},{e:'H',pos:[-.63,-.63,.63]}],bonds:[[0,1,'c'],[0,2,'c'],[0,3,'c'],[0,4,'c']],angle:[1,0,2,'109.5°'],length:'C—H 约 109 pm',legend:['C 灰 · H 白','共价键']},
      nh3:{name:'氨分子 NH₃',kind:'共价分子',geometry:'三角锥形',polarity:'极性分子',lonePairs:[{atom:0,dir:[0,0.92,0.18]}],domains:{bond:3,lone:1,shape:'四面体电子构型'},note:'三角锥形分子，N 上有一对孤对电子；键角约 107°，为极性分子。',watch:'孤对电子压在 N 的一侧，使分子呈三角锥而不是平面三角形。',atoms:[{e:'N',pos:[0,.25,0]},{e:'H',pos:[.82,-.28,0]},{e:'H',pos:[-.41,-.28,.71]},{e:'H',pos:[-.41,-.28,-.71]}],bonds:[[0,1,'c'],[0,2,'c'],[0,3,'c']],angle:[1,0,2,'107°'],length:'N—H 约 101 pm',legend:['N 蓝 · H 白','共价键']},
      c2h4:{name:'乙烯 C₂H₄',kind:'共价分子',geometry:'平面形',polarity:'非极性分子',lonePairs:[],domains:{bond:3,lone:0,shape:'平面三角形电子构型（以 C 为中心）'},note:'乙烯分子中两个 C 原子以双键相连，6 个原子共平面，键角约 120°；C=C 双键不能自由旋转。',watch:'C=C 双键由一个 σ 键和一个 π 键组成；乙烯能使溴水、酸性 KMnO₄ 溶液褪色，发生加成/氧化反应。',atoms:[{e:'C',pos:[-0.67,0,0]},{e:'C',pos:[0.67,0,0]},{e:'H',pos:[-1.25,0.9,0]},{e:'H',pos:[-1.25,-0.9,0]},{e:'H',pos:[1.25,0.9,0]},{e:'H',pos:[1.25,-0.9,0]}],bonds:[[0,1,'d'],[0,2,'c'],[0,3,'c'],[1,4,'c'],[1,5,'c']],angle:[2,0,3,'约 120°'],length:'C=C 约 133 pm',legend:['C 灰 · H 白','双键 C=C']},
      c2h2:{name:'乙炔 C₂H₂',kind:'共价分子',geometry:'直线形',polarity:'非极性分子',lonePairs:[],domains:{bond:2,lone:0,shape:'直线形电子构型'},note:'乙炔分子为直线形：H—C≡C—H，四个原子在同一直线上，键角 180°。',watch:'C≡C 三键由一个 σ 键和两个 π 键组成；乙炔燃烧火焰明亮并伴有浓烟。',atoms:[{e:'C',pos:[-0.6,0,0]},{e:'C',pos:[0.6,0,0]},{e:'H',pos:[-1.66,0,0]},{e:'H',pos:[1.66,0,0]}],bonds:[[0,1,'t'],[0,2,'c'],[1,3,'c']],angle:[2,0,1,'180°'],length:'C≡C 约 120 pm',legend:['C 灰 · H 白','三键 C≡C']},
      c6h6:{name:'苯 C₆H₆',kind:'共价分子',geometry:'平面正六边形',polarity:'非极性分子',lonePairs:[],domains:{bond:3,lone:0,shape:'平面三角形电子构型（以 C 为中心）'},note:'苯环中 6 个 C 原子和 6 个 H 原子共平面，C—C 键长介于单键和双键之间，不是单双键交替。',watch:'苯环上的碳碳键完全相同，键角 120°；苯不能使溴水因加成而褪色（可萃取），但能与液溴在 FeBr₃ 催化下取代。',atoms:[{e:'C',pos:[1.15,0,0]},{e:'C',pos:[0.575,0.996,0]},{e:'C',pos:[-0.575,0.996,0]},{e:'C',pos:[-1.15,0,0]},{e:'C',pos:[-0.575,-0.996,0]},{e:'C',pos:[0.575,-0.996,0]},{e:'H',pos:[2.0,0,0]},{e:'H',pos:[1.0,1.732,0]},{e:'H',pos:[-1.0,1.732,0]},{e:'H',pos:[-2.0,0,0]},{e:'H',pos:[-1.0,-1.732,0]},{e:'H',pos:[1.0,-1.732,0]}],bonds:[[0,1,'d'],[1,2,'c'],[2,3,'d'],[3,4,'c'],[4,5,'d'],[5,0,'c'],[0,6,'c'],[1,7,'c'],[2,8,'c'],[3,9,'c'],[4,10,'c'],[5,11,'c']],angle:[0,1,2,'120°'],length:'C—C 约 140 pm（介于单、双键之间）',legend:['C 灰 · H 白','苯环碳碳键（示意）']},
      so2:{name:'二氧化硫 SO₂',kind:'共价分子',geometry:'V 形（角形）',polarity:'极性分子',lonePairs:[{atom:0,dir:[0,0.9,0.12]}],domains:{bond:2,lone:1,shape:'平面三角形电子构型'},note:'SO₂ 中心 S 原子有 1 对孤对电子，分子呈 V 形，键角约 119°，为极性分子。',watch:'SO₂ 是极性分子；能使品红褪色，加热后恢复红色；可用 NaOH 溶液吸收尾气。',atoms:[{e:'S',pos:[0,0.18,0]},{e:'O',pos:[-0.98,-0.36,0]},{e:'O',pos:[0.98,-0.36,0]}],bonds:[[0,1,'d'],[0,2,'d']],angle:[1,0,2,'约 119°'],length:'S=O 约 143 pm',legend:['S 黄 · O 红','共价键']},
      bf3:{name:'三氟化硼 BF₃',kind:'共价分子',geometry:'平面三角形',polarity:'非极性分子',lonePairs:[],domains:{bond:3,lone:0,shape:'平面三角形电子构型'},note:'BF₃ 中心 B 原子形成 3 个共价键，无孤对电子，分子为平面三角形，键角 120°。',watch:'BF₃ 为平面三角形非极性分子；中心 B 原子最外层只有 6 个电子，是缺电子分子。',atoms:[{e:'B',pos:[0,0,0]},{e:'F',pos:[1.32,0,0]},{e:'F',pos:[-0.66,1.143,0]},{e:'F',pos:[-0.66,-1.143,0]}],bonds:[[0,1,'c'],[0,2,'c'],[0,3,'c']],angle:[1,0,2,'120°'],length:'B—F 约 130 pm',legend:['B 橙 · F 浅绿','共价键']},
      diamond:{name:'金刚石（金刚石型晶胞）',group:'chem',en:'Diamond (diamond cubic unit cell)',kind:'共价晶体',geometry:'金刚石型立方晶胞（配位数 4）',polarity:'共价晶体',bondType:'共价键（空间网状）',lonePairs:[],note:'金刚石中每个 C 原子与相邻 4 个 C 原子以共价键结合，形成正四面体空间网状结构；晶胞中 C 原子按均摊法为 8 个，最小碳环为六元环。',watch:'点击晶格中的 C 原子看位点与均摊贡献（顶点 1/8、面心 1/2、内部 1）；打开“四面体配位”看内部 C 周围 4 个 C 构成的正四面体（键角 109.5°）。',atoms:[],bonds:[],crystal:'diamond',length:'C—C 键长约 154 pm；晶胞边长 a ≈ 357 pm（a = 4d/√3）',legend:['C 灰 · 共价键','晶胞框蓝线 · 四面体青线'],terms:[{zh:'共价晶体',en:'covalent crystal',note:'原子间以共价键相连形成空间网状结构的晶体，如金刚石、晶体硅、二氧化硅。'},{zh:'空间网状结构',en:'covalent network structure',note:'每个原子与周围一定数目的原子以共价键连接，向三维空间无限延伸。'},{zh:'正四面体',en:'regular tetrahedron',note:'金刚石中每个 C 与 4 个 C 成键，4 个 C 位于正四面体四个顶点，中心 C 位于体心，键角 109.5°。'},{zh:'均摊法',en:'shared-particle counting',note:'顶点原子被 8 个晶胞共用计 1/8，面心原子被 2 个共用计 1/2，内部原子完全属于本晶胞计 1；金刚石晶胞含 8 个 C。'},{zh:'六元环',en:'six-membered ring',note:'金刚石中最小的碳环由 6 个 C 原子构成，每个碳环不一定在同一平面；每个 C 参与 12 个六元环。'},{zh:'配位数',en:'coordination number',note:'金刚石中每个 C 周围最近且等距的 C 有 4 个，配位数为 4。'}]},
      nacl:{name:'氯化钠晶体 NaCl',group:'chem',crystal:'nacl',en:'Sodium chloride (NaCl) crystal',kind:'离子晶体',geometry:'面心立方晶胞（配位数 6 : 6）',polarity:'离子晶体',lonePairs:[],note:'Na⁺ 与 Cl⁻ 按一定规律交替排列，每个离子周围最近有 6 个相反电荷的离子；晶胞为面心立方，按均摊法含 4 个 Na⁺ 和 4 个 Cl⁻，最简比 1 : 1，靠离子键结合。',watch:'点击晶格中的任意离子可看它的位置与均摊贡献（顶点 1/8、棱心 1/4、面心 1/2、体心 1）；打开“八面体配位”看体心 Cl⁻ 周围 6 个最近 Na⁺ 构成的正八面体。',atoms:[],bonds:[],lattice:true,length:'Na⁺—Cl⁻ 最近距离约 282 pm；晶胞边长 a ≈ 564 pm',legend:['Na⁺ 紫 · Cl⁻ 绿','离子键虚线 · 晶胞框蓝线 · 八面体青线'],terms:[{zh:'离子晶体',en:'ionic crystal',note:'由阴、阳离子通过离子键按一定规则排列形成的晶体。'},{zh:'配位数',en:'coordination number',note:'一个离子周围最近且等距的相反电荷离子数目；NaCl 中 Na⁺ 与 Cl⁻ 的配位数均为 6（6 : 6）。'},{zh:'晶胞',en:'unit cell',note:'晶体中最小的重复单元；NaCl 晶胞是立方体，边长 a ≈ 564 pm。'},{zh:'均摊法',en:'shared-particle counting',note:'计算晶胞中粒子数的方法：顶点粒子被 8 个晶胞共用计 1/8，棱上粒子被 4 个共用计 1/4，面心粒子被 2 个共用计 1/2，体心粒子完全属于本晶胞计 1。'},{zh:'八面体配位',en:'octahedral coordination',note:'中心离子周围 6 个最近异号离子位于正八面体的六个顶点；NaCl 中 Na⁺、Cl⁻ 均形成八面体配位。'},{zh:'面心立方',en:'face-centred cubic (FCC)',note:'Na⁺ 与 Cl⁻ 各自构成面心立方点阵，两套点阵互相穿插，整体仍为立方晶系。'}]},
      membrane:{name:'细胞膜磷脂双分子层',group:'bio',en:'Phospholipid bilayer of cell membrane',kind:'生物膜结构',geometry:'双层脂膜（镶嵌蛋白）',polarity:'选择透过性膜',bondType:'疏水相互作用（磷脂双分子层）',note:'磷脂分子亲水头部朝向膜两侧水环境，疏水尾部相对排列在双层内部；蛋白质镶嵌或贯穿，糖链分布在外侧。',watch:'糖链只出现在细胞膜外侧；尾部疏水区决定膜对脂溶性物质的透过性。',custom:'membrane',legend:['头部 · 磷脂亲水端','尾部 · 疏水链 · 蛋白 · 糖链'],terms:[{zh:'磷脂双分子层',en:'phospholipid bilayer',note:'磷脂分子两层相对排列构成的膜基本骨架。'},{zh:'亲水头部',en:'hydrophilic head',note:'磷脂分子中朝向水相、极性较强的一端。'},{zh:'疏水尾部',en:'hydrophobic tail',note:'脂肪酸链构成、避开水相的一端。'},{zh:'镶嵌蛋白',en:'integral protein',note:'嵌入或贯穿磷脂双分子层、承担运输或催化等功能的蛋白质。'}]},
      dna:{name:'DNA 双螺旋结构',group:'bio',en:'Double helix of DNA',kind:'生物大分子结构',geometry:'反向平行双螺旋',polarity:'携带遗传信息',bondType:'磷酸二酯键 · 氢键',note:'两条脱氧核苷酸链反向平行盘旋成双螺旋；外侧为脱氧核糖—磷酸骨架，内侧碱基通过氢键互补配对（A—T，G—C）。',watch:'A 与 T 之间形成 2 个氢键，G 与 C 之间形成 3 个氢键；碱基排列顺序储存遗传信息。',custom:'dna',legend:['糖—磷酸骨架','碱基对 · 氢键'],terms:[{zh:'双螺旋',en:'double helix',note:'两条链绕同一轴盘旋形成的螺旋结构。'},{zh:'碱基互补配对',en:'base complementary pairing',note:'A 配 T、G 配 C 的配对规则。'},{zh:'氢键',en:'hydrogen bond',note:'碱基对之间较弱的相互作用，可在复制时断开与重建。'}]},
      enzyme:{name:'酶—底物复合物',group:'bio',en:'Enzyme–substrate complex',kind:'生物催化结构',geometry:'活性中心与底物结合',polarity:'酶促反应',bondType:'肽键 · 非共价相互作用',note:'酶通过活性中心与底物特异性结合，形成酶—底物复合物；酶在反应前后本身不变，作用是降低活化能。',watch:'酶的空间结构决定专一性；底物结合后被转化为产物，再从活性中心解离。',custom:'enzyme',legend:['酶蛋白 · 活性中心','底物 · 产物'],terms:[{zh:'酶',en:'enzyme',note:'活细胞产生、具有催化作用的有机物，绝大多数是蛋白质。'},{zh:'底物',en:'substrate',note:'酶所催化的反应物。'},{zh:'活性中心',en:'active site',note:'酶上与底物结合并催化反应的特定部位。'},{zh:'活化能',en:'activation energy',note:'分子从常态转变为容易发生反应的活跃状态所需能量。'}]},
      protein:{name:'蛋白质与肽链（多肽）',group:'bio',en:'Polypeptide chain of protein',kind:'生物大分子结构',geometry:'氨基酸脱水缩合形成的肽链',polarity:'蛋白质一级结构',bondType:'肽键（—CO—NH—）',note:'氨基酸分子之间通过脱水缩合形成肽键，许多氨基酸残基以肽键相连构成肽链；肽链盘曲折叠形成具有空间结构的蛋白质。',watch:'n 个氨基酸缩合成 1 条肽链：肽键数 = 脱去水分子数 = n − 1；若形成 m 条肽链：肽键数 = n − m；至少含游离氨基和羧基各 m 个。',custom:'protein',legend:['氨基酸残基 · R 基团','肽键（脱水缩合）'],terms:[{zh:'氨基酸',en:'amino acid',note:'组成蛋白质的基本单位，至少含一个氨基和一个羧基，连在同一个碳原子上。'},{zh:'肽键',en:'peptide bond',note:'一个氨基酸的羧基与另一个氨基酸的氨基脱水缩合形成的 —CO—NH— 键。'},{zh:'脱水缩合',en:'dehydration condensation',note:'一个分子脱去羟基、另一个分子脱去氢结合成水，同时连接成更大分子的反应。'},{zh:'多肽',en:'polypeptide',note:'由多个氨基酸残基通过肽键连接而成的链状化合物。'}]},
      atp:{name:'ATP（腺苷三磷酸）',group:'bio',en:'Adenosine triphosphate (ATP)',kind:'生物大分子结构',geometry:'腺苷 + 三个磷酸基团',polarity:'细胞内的直接能源物质',bondType:'高能磷酸键 · 磷酸二酯键',note:'ATP 由一分子腺苷和三个磷酸基团组成，结构简式 A—P～P～P；远离腺苷的高能磷酸键容易水解，释放能量供生命活动利用。',watch:'ATP ⇌ ADP + Pi + 能量：断裂的是远离腺苷的高能磷酸键；ATP 在细胞中含量少但转化极快，是细胞内的直接能源物质。',custom:'atp',legend:['腺苷（A）· 磷酸基团（P）','高能磷酸键（～）'],terms:[{zh:'腺苷三磷酸',en:'adenosine triphosphate (ATP)',note:'由腺苷和三个磷酸基团组成的高能磷酸化合物，是细胞的直接能源物质。'},{zh:'高能磷酸键',en:'high-energy phosphate bond',note:'ATP 中远离腺苷的磷酸基团之间的特殊化学键，水解时释放较多能量。'},{zh:'腺苷二磷酸',en:'adenosine diphosphate (ADP)',note:'ATP 脱去一个磷酸基团后形成的产物，可再接受能量重新合成 ATP。'},{zh:'磷酸基团',en:'phosphate group',note:'ATP 中带负电的 —PO₃²⁻ 基团，三个磷酸基团依次连接在腺苷上。'}]},
      cell:{name:'植物细胞亚显微结构',group:'bio',en:'Ultrastructure of a plant cell',kind:'细胞结构模型',geometry:'细胞壁 · 细胞膜 · 细胞质 · 细胞核 · 细胞器',polarity:'植物细胞（光合作用 + 呼吸作用）',bondType:'磷脂双分子层 · 纤维素细胞壁',note:'植物细胞最外层是细胞壁（主要成分纤维素和果胶），其内是细胞膜；细胞质中有细胞核、液泡、叶绿体、线粒体、内质网、高尔基体、核糖体等。叶绿体等可随胞质环流在细胞内运动。',watch:'细胞壁起支持和保护作用、具有全透性；细胞膜具有选择透过性；叶绿体是光合作用场所，线粒体是有氧呼吸主要场所；成熟植物细胞具有大液泡；细胞核是遗传信息库和代谢控制中心。',custom:'cell',legend:['细胞壁 / 细胞膜 / 细胞质','细胞核 · 叶绿体 · 线粒体 · 液泡 · 内质网 · 高尔基体'],terms:[{zh:'细胞壁',en:'cell wall',note:'植物细胞最外层结构，主要成分是纤维素和果胶，起支持和保护作用，具有全透性。'},{zh:'细胞膜',en:'cell membrane',note:'主要由磷脂双分子层和蛋白质构成，具有选择透过性，控制物质进出。'},{zh:'细胞质基质',en:'cytosol',note:'细胞质中除细胞器外的液体部分，是多种代谢反应的场所，可发生胞质环流。'},{zh:'叶绿体',en:'chloroplast',note:'植物细胞进行光合作用的细胞器，双层膜结构，内含叶绿素和类胡萝卜素。'},{zh:'液泡',en:'vacuole',note:'成熟植物细胞中大的单层膜细胞器，内含细胞液，调节细胞渗透压等。'},{zh:'细胞核',en:'nucleus',note:'遗传信息库和细胞代谢的控制中心，含核膜、核仁、染色质和核孔。'}]},
      animalcell:{name:'动物细胞亚显微结构',group:'bio',en:'Ultrastructure of an animal cell',kind:'细胞结构模型',geometry:'细胞膜 · 细胞质 · 细胞核 · 细胞器',polarity:'动物细胞（无细胞壁、叶绿体和大液泡）',bondType:'磷脂双分子层（无细胞壁）',note:'动物细胞最外层是细胞膜，没有细胞壁；细胞质中有细胞核、线粒体、内质网、高尔基体、核糖体、溶酶体、中心体等。中心体与细胞有丝分裂有关，溶酶体是细胞内的“消化车间”。',watch:'动物细胞无细胞壁、叶绿体和大液泡；溶酶体富含水解酶，能分解衰老、损伤的细胞器；中心体由两个互相垂直的中心粒及周围物质组成，存在于动物和低等植物细胞中。',custom:'animalcell',legend:['细胞膜 · 细胞核 · 线粒体 · 内质网','高尔基体 · 溶酶体 · 中心体 · 核糖体'],terms:[{zh:'细胞膜',en:'cell membrane',note:'主要由磷脂双分子层和蛋白质构成，具有选择透过性，控制物质进出；动物细胞最外层只有细胞膜，没有细胞壁。'},{zh:'溶酶体',en:'lysosome',note:'单层膜细胞器，内含多种水解酶，是细胞的“消化车间”，能分解衰老、损伤的细胞器，吞噬并杀死侵入细胞的病毒或细菌。'},{zh:'中心体',en:'centrosome',note:'由两个互相垂直排列的中心粒及周围物质组成，存在于动物和低等植物细胞中，与细胞的有丝分裂有关。'},{zh:'内质网',en:'endoplasmic reticulum (ER)',note:'由膜连接而成的网状结构，是蛋白质等大分子物质的合成、加工场所和运输通道。'},{zh:'高尔基体',en:'Golgi apparatus',note:'单层膜细胞器，对来自内质网的蛋白质进行加工、分类和包装，在动物细胞中与分泌物的形成有关。'},{zh:'核糖体',en:'ribosome',note:'无膜细胞器，是蛋白质合成的场所，真核细胞与原核细胞共有的细胞器。'}]},
      prokcell:{name:'原核细胞（细菌）结构',group:'bio',en:'Prokaryotic cell (bacterium)',kind:'细胞结构模型',geometry:'荚膜 · 细胞壁 · 细胞膜 · 细胞质 · 拟核 · 质粒 · 鞭毛',polarity:'原核细胞（无核膜包被的细胞核）',bondType:'肽聚糖细胞壁 · 磷脂双分子层',note:'原核细胞没有被核膜包被的细胞核，遗传物质 DNA 集中在拟核区域；只有核糖体一种细胞器，没有内质网、高尔基体、线粒体、叶绿体等。细菌细胞外还有细胞壁，部分细菌具有荚膜和鞭毛。',watch:'拟核是环状 DNA 分子集中分布的区域，无核膜、无核仁；质粒是小型环状 DNA，常与抗生素抗性有关；蓝细菌无叶绿体但含光合色素，能进行光合作用。',custom:'prokcell',legend:['荚膜 · 细胞壁 · 细胞膜 · 鞭毛','拟核（环状 DNA）· 质粒 · 核糖体'],terms:[{zh:'拟核',en:'nucleoid',note:'原核细胞中 DNA 集中的区域，没有核膜包被，也没有核仁和染色质，只含一个环状 DNA 分子。'},{zh:'质粒',en:'plasmid',note:'原核细胞中除拟核之外的小型环状 DNA 分子，能自主复制，常作为基因工程载体，与抗生素抗性等有关。'},{zh:'核糖体',en:'ribosome',note:'原核细胞中唯一的细胞器，无膜结构，是蛋白质合成的场所。'},{zh:'细胞壁',en:'cell wall',note:'细菌细胞壁的主要成分是肽聚糖，起支持和保护作用；与植物细胞壁成分不同。'},{zh:'荚膜',en:'capsule',note:'部分细菌细胞壁外的一层黏液性物质，具有保护、黏附和抵抗吞噬等作用。'},{zh:'鞭毛',en:'flagellum',note:'部分细菌细胞表面的细长运动器官，能旋转推动细菌运动。'}]},
      efield:{name:'点电荷的电场与电势',group:'phys',en:'Electric field and potential of a point charge',kind:'静电场 · 2.5D 空间模型',geometry:'以点电荷为中心的球对称三维电场',polarity:'正电荷向外 / 负电荷向内',bondType:'库仑场（E = kQ/r²，φ = kQ/r）',note:'点电荷的电场沿半径方向、球对称分布：正电荷电场向外、电势为正且随距离降低；负电荷电场向内、电势为负并随距离趋近 0。等势面是以点电荷为球心的球面（投影为同心圆），图中地板网格与 X/Y/Z 轴标出三维空间。',watch:'E = kQ/r²，φ = kQ/r（k = 9.0×10⁹ N·m²/C²）；试探电荷受力 F = q₀E（同号相斥、异号相吸），电势能 Ep = q₀φ。拖动空白处旋转三维视角，滚轮缩放，按住黄色探针拖动读数。',custom:'efield',probe:[0.55,-0.25],srx:0.34,sry:-0.55,params:[{key:'q',label:'场源电荷 Q',min:-6,max:6,step:0.5,value:2,unit:'nC',signed:true},{key:'q0',label:'试探电荷 q₀',min:-2,max:2,step:0.5,value:1,unit:'nC',signed:true},{key:'showEq',label:'显示等势面',type:'check',value:true}],legend:['红：正电荷 · 蓝：负电荷 · 黄：探针与 E','粉：受力 F · 紫虚线：等势面'],terms:[{zh:'电场强度',en:'electric field strength',note:'E=F/q，矢量，方向为正电荷受力方向；点电荷场 E=kQ/r²。'},{zh:'电势',en:'electric potential',note:'φ=Ep/q，标量；点电荷场 φ=kQ/r，正电荷周围为正、负电荷周围为负。'},{zh:'等势面',en:'equipotential surface',note:'电势相等的点构成的面；沿电场线方向电势逐渐降低，等势面与电场线垂直。'},{zh:'电场线',en:'electric field line',note:'为描述电场人为画出的曲线，疏密表示场强大小，切线方向表示场强方向。'},{zh:'电势能',en:'electric potential energy',note:'Ep=qφ，标量；电场力做正功电势能减少，做负功电势能增加。'},{zh:'试探电荷',en:'test charge',note:'电量很小的点电荷，用来探测电场；所受电场力 F=q₀E。'}]},
      cap:{name:'平行板电容器中的匀强电场',group:'phys',en:'Uniform electric field in a parallel-plate capacitor',kind:'匀强电场 · 2.5D 空间模型',geometry:'两平行金属板之间的三维板间区域',polarity:'左板高电势、右板低电势',bondType:'匀强电场（E = U/d）',note:'两平行金属板间形成匀强电场：电场线由带正电的极板指向带负电的极板，等势面与极板平行且等间距（紫色半透明面），板间电势沿电场线方向均匀降低；板外为非匀强区。',watch:'E = U/d：增大电压 U 或减小板间距 d 都会使场强 E 增大；板间某点电势 φ = U·(d−x)/d（以负极板为零势面），板外为非匀强区。拖动空白处旋转三维视角，滚轮缩放，按住黄色探针拖动读数。',custom:'cap',probe:[0.1,-0.08],srx:0.3,sry:-0.62,params:[{key:'u',label:'电压 U',min:2,max:12,step:1,value:6,unit:'V'},{key:'d',label:'板间距 d',min:1,max:4,step:0.5,value:2,unit:'cm'}],legend:['红板 +U · 蓝板 0 V · 紫面：等势面','绿箭头：电场线 · 黄球：探针'],terms:[{zh:'匀强电场',en:'uniform electric field',note:'各点场强大小相等、方向相同的电场，电场线是等间距的平行直线。'},{zh:'电势差',en:'potential difference',note:'U=Ed（匀强电场），沿电场线方向电势降低。'},{zh:'电容',en:'capacitance',note:'C=Q/U，形容电容器容纳电荷的本领；平行板电容器 C=εS/(4πkd)。'},{zh:'电势能',en:'electric potential energy',note:'Ep=qφ；正电荷在电势高处电势能大，负电荷相反。'}]},
      deflect:{name:'带电粒子在匀强电场中的偏转',group:'phys',en:'Deflection of a charged particle in a uniform electric field',kind:'偏转电场 · 2.5D 空间模型',geometry:'两平行极板间的偏转电场与粒子轨迹',polarity:'上板高电势（红）、下板低电势（蓝）',bondType:'类平抛运动（a = eU₂/(md)）',note:'电子经加速电压 U₁ 加速后以 v₀ 垂直进入偏转电场；板间只受竖直方向电场力，做类平抛运动：沿板方向匀速，垂直板方向初速度为 0 的匀加速。纵向位移按比例放大显示。',watch:'qU₁ = ½mv₀²；a = eU₂/(md)；t = L/v₀；偏转位移 y = U₂L²/(4U₁d)；偏转角 tanθ = U₂L/(2U₁d)。增大 U₂ 或减小 U₁、d 都会使偏转增大；若 y > d/2 则打在极板上。',custom:'deflect',srx:0.32,sry:-0.52,params:[{key:'u1',label:'加速电压 U₁',min:200,max:2000,step:100,value:800,unit:'V'},{key:'u2',label:'偏转电压 U₂',min:10,max:200,step:10,value:80,unit:'V'},{key:'len',label:'板长 L',min:2,max:8,step:1,value:4,unit:'cm'},{key:'d',label:'板间距 d',min:1,max:4,step:0.5,value:2,unit:'cm'}],legend:['红板 + · 蓝板 − · 绿箭头：偏转电场','青线：电子轨迹 · 黄虚线：出射方向'],terms:[{zh:'带电粒子的加速',en:'acceleration of a charged particle',note:'qU=½mv²，电场力做功等于动能变化；v₀=√(2qU/m)。'},{zh:'类平抛运动',en:'projectile-like motion in a uniform field',note:'初速度与受力方向垂直：沿初速度方向匀速，沿受力方向匀加速。'},{zh:'偏转位移',en:'deflection displacement',note:'y=qUL²/(2mv₀²d)=U₂L²/(4U₁d)（由 qU₁=½mv₀² 代入）。'},{zh:'偏转角',en:'deflection angle',note:'tanθ=v_y/v₀=qUL/(mv₀²d)=U₂L/(2U₁d)；出射速度反向延长线过板长中点。'}]},
      kinetic:{name:'气体分子动理论 · 压强与温度',group:'phys',en:'Kinetic molecular theory · pressure and temperature (He)',kind:'气体动理论 · 微观统计模型',geometry:'二维投影粒子盒 + 三维 Maxwell–Boltzmann 速率分布',polarity:'理想气体（氦 He，M = 4.00 g·mol⁻¹）',bondType:'弹性碰撞（理想气体，忽略分子间作用力）',note:'理想气体分子做无规则热运动：压强来自分子与器壁的弹性碰撞，平均平动动能与热力学温度成正比。画布显示 He 粒子在正方形视窗内的二维投影与等质量弹性碰撞；速率分布按三维 Maxwell–Boltzmann 解析式绘制。宏观压强按 p = nRT/V 计算，n = N × 5.00×10⁻⁴ mol，N 为视觉采样粒子数。',watch:'升高温度 T：分子平均动能增大，v_rms = √(3RT/M) 增大，速率分布峰值右移并变宽；等温减小体积 V：压强 p 增大、壁碰撞更频繁，但平均速率不变；增加粒子数 N：n 增大，压强正比增大。图中速度按比例缩放，读数使用真实 SI 值。',custom:'kinetic',animated:true,params:[{key:'T',label:'温度 T',min:100,max:900,step:10,value:300,unit:'K'},{key:'V',label:'体积 V',min:1,max:3,step:0.1,value:2,unit:'L'},{key:'N',label:'粒子数 N',min:20,max:100,step:5,value:60,unit:'个',signed:false},{key:'showVec',label:'显示速度矢量',type:'check',value:true},{key:'showDist',label:'显示速率分布',type:'check',value:true}],legend:['浅蓝点：He 代表粒子 · 黄闪：器壁弹性碰撞','箭头：速度矢量（示意）· 曲线：三维速率分布（解析）'],terms:[{zh:'理想气体',en:'ideal gas',note:'分子体积与分子间相互作用可忽略、满足 pV = nRT 的气体模型；低压高温时真实气体近似符合。'},{zh:'分子动理论',en:'kinetic molecular theory',note:'用大量分子的无规则运动与弹性碰撞解释压强、温度等宏观性质的理论。'},{zh:'麦克斯韦-玻尔兹曼速率分布',en:'Maxwell–Boltzmann speed distribution',note:'平衡态理想气体分子速率服从的统计分布；温度升高时峰值右移且分布变宽。'},{zh:'方均根速率',en:'root-mean-square speed',note:'v_rms = √(3RT/M)，描述分子速率平方的平均值的平方根；同温下摩尔质量越小越大。'},{zh:'热力学温度',en:'thermodynamic temperature',note:'以开尔文（K）为单位的绝对温度，T = t + 273.15；理想气体公式中必须使用 K。'},{zh:'弹性碰撞',en:'elastic collision',note:'碰撞前后总动能不变的碰撞；理想气体分子之间及分子与器壁的碰撞按弹性碰撞处理。'}]},
      mito:{name:'线粒体（有氧呼吸场所）',group:'bio',en:'Mitochondrion',kind:'细胞器结构',geometry:'双层膜细胞器（内膜折叠成嵴）',polarity:'有氧呼吸的主要场所',bondType:'磷脂双分子层（外膜 · 内膜）',note:'线粒体由双层膜包被：外膜平整，内膜向内折叠形成嵴，嵴增大了内膜面积；内部为线粒体基质，含有少量 DNA、RNA 和核糖体。',watch:'有氧呼吸第二阶段在线粒体基质进行，第三阶段在线粒体内膜上进行；线粒体普遍存在于真核细胞中。',custom:'mito',legend:['外膜 · 内膜（嵴）· 基质','双层膜细胞器'],terms:[{zh:'线粒体',en:'mitochondrion',note:'真核细胞中进行有氧呼吸的主要场所，双层膜细胞器。'},{zh:'嵴',en:'cristae',note:'线粒体内膜向内折叠形成的褶皱，增大了内膜面积。'},{zh:'线粒体基质',en:'mitochondrial matrix',note:'内膜包围的腔内液体，含与丙酮酸和水反应相关的酶。'},{zh:'有氧呼吸',en:'aerobic respiration',note:'细胞在氧的参与下，通过多种酶的催化，把葡萄糖彻底氧化分解成 CO₂ 和 H₂O 并释放大量能量的过程。'}]}
    };
    
    (function(){
      var step=1.02, base=-step;
      for(var ix=0;ix<3;ix++)for(var iy=0;iy<3;iy++)for(var iz=0;iz<3;iz++){
        var idx=models.nacl.atoms.length;
        var isNa=((ix+iy+iz)%2===0);
        var ext=(ix===0||ix===2?1:0)+(iy===0||iy===2?1:0)+(iz===0||iz===2?1:0);
        var site=ext===3?'corner':ext===2?'edge':ext===1?'face':'body';
        models.nacl.atoms.push({e:isNa?'Na':'Cl',pos:[base+ix*step,base+iy*step,base+iz*step],site:site});
      }
      for(var i=0;i<models.nacl.atoms.length;i++)for(var j=i+1;j<models.nacl.atoms.length;j++){
        var a=models.nacl.atoms[i].pos,b=models.nacl.atoms[j].pos;
        var d=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
        if(Math.abs(d-step)<0.02) models.nacl.bonds.push([i,j,'i']);
      }
      models.nacl.step=step;
      var nb={};
      models.nacl.atoms.forEach(function(a,i){
        var x=a.pos[0],y=a.pos[1],z=a.pos[2];
        if(Math.abs(Math.abs(x)-step)<0.02 && Math.abs(y)<0.02 && Math.abs(z)<0.02) nb[x>0?'x+':'x-']=i;
        if(Math.abs(x)<0.02 && Math.abs(Math.abs(y)-step)<0.02 && Math.abs(z)<0.02) nb[y>0?'y+':'y-']=i;
        if(Math.abs(x)<0.02 && Math.abs(y)<0.02 && Math.abs(Math.abs(z)-step)<0.02) nb[z>0?'z+':'z-']=i;
      });
      models.nacl.octaCenter=models.nacl.atoms.map(function(a,i){
        return {a:a,i:i};
      }).filter(function(o){ return Math.abs(o.a.pos[0])<0.02 && Math.abs(o.a.pos[1])<0.02 && Math.abs(o.a.pos[2])<0.02; })[0].i;
      models.nacl.octaNeighbors=[nb['x+'],nb['x-'],nb['y+'],nb['y-'],nb['z+'],nb['z-']];
    })();
    
    (function(){
      var a=2.16, half=a/2, d=a*Math.sqrt(3)/4;
      function push(u,v,w,site){ models.diamond.atoms.push({e:'C',pos:[(u-0.5)*a,(v-0.5)*a,(w-0.5)*a],site:site}); }
      for(var ix=0;ix<=1;ix++)for(var iy=0;iy<=1;iy++)for(var iz=0;iz<=1;iz++) push(ix,iy,iz,'corner');
      [[.5,.5,0],[.5,.5,1],[.5,0,.5],[.5,1,.5],[0,.5,.5],[1,.5,.5]].forEach(function(p){ push(p[0],p[1],p[2],'face'); });
      [[.25,.25,.25],[.25,.75,.75],[.75,.25,.75],[.75,.75,.25]].forEach(function(p){ push(p[0],p[1],p[2],'inner'); });
      for(var i=0;i<models.diamond.atoms.length;i++)for(var j=i+1;j<models.diamond.atoms.length;j++){
        var p=models.diamond.atoms[i].pos,q=models.diamond.atoms[j].pos;
        var dist=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
        if(Math.abs(dist-d)<0.02) models.diamond.bonds.push([i,j,'c']);
      }
      models.diamond.cellHalf=half;
      models.diamond.crystalCenter=models.diamond.atoms.findIndex(function(at){ return at.site==='inner' && at.pos[0]<0 && at.pos[1]<0 && at.pos[2]<0; });
      models.diamond.crystalNeighbors=models.diamond.bonds.filter(function(b){ return b[0]===models.diamond.crystalCenter||b[1]===models.diamond.crystalCenter; }).map(function(b){ return b[0]===models.diamond.crystalCenter?b[1]:b[0]; });
    })();
    var EN={h2o:'Water (H₂O)',co2:'Carbon dioxide (CO₂)',ch4:'Methane (CH₄)',nh3:'Ammonia (NH₃)',c2h4:'Ethene (C₂H₄)',c2h2:'Ethyne (C₂H₂)',c6h6:'Benzene (C₆H₆)',so2:'Sulfur dioxide (SO₂)',bf3:'Boron trifluoride (BF₃)',diamond:'Diamond (diamond cubic unit cell)'};
    var CHEM_TERMS={
      h2o:[{zh:'极性分子',en:'polar molecule',note:'分子中正、负电荷重心不重合，整体显示极性。'},{zh:'V 形分子',en:'bent (V-shaped) molecule',note:'中心原子连两个原子并带孤对电子，分子呈角形。'},{zh:'孤对电子',en:'lone pair',note:'未成键、仍留在中心原子上的一对电子。'}],
      co2:[{zh:'直线形分子',en:'linear molecule',note:'三个原子共直线，键角 180°。'},{zh:'双键',en:'double bond',note:'两原子间共用两对电子形成的共价键。'},{zh:'非极性分子',en:'nonpolar molecule',note:'结构对称、键偶极相互抵消，整体不显极性。'}],
      ch4:[{zh:'正四面体形',en:'tetrahedral shape',note:'中心原子居内，四个原子位于正四面体四个顶点。'},{zh:'键角',en:'bond angle',note:'相邻两条共价键在中心原子处所成的夹角。'},{zh:'共价键',en:'covalent bond',note:'原子间通过共用电子对形成的化学键。'}],
      nh3:[{zh:'三角锥形',en:'trigonal pyramidal',note:'中心原子连三个原子，一侧受孤对电子挤压呈锥状。'},{zh:'孤对电子',en:'lone pair',note:'未成键、仍留在中心原子上的一对电子。'},{zh:'极性分子',en:'polar molecule',note:'正、负电荷重心不重合，整体显示极性。'}],
      c2h4:[{zh:'平面形分子',en:'planar molecule',note:'分子中各原子共处于同一平面。'},{zh:'σ 键',en:'sigma (σ) bond',note:'沿键轴方向“头碰头”重叠形成、可绕键轴旋转的键。'},{zh:'π 键',en:'pi (π) bond',note:'侧面“肩并肩”重叠形成、不能自由旋转的键，双键含一个 σ 键和一个 π 键。'}],
      c2h2:[{zh:'直线形分子',en:'linear molecule',note:'四个原子共直线，键角 180°。'},{zh:'三键',en:'triple bond',note:'两原子间共用三对电子，含一个 σ 键和两个 π 键。'}],
      c6h6:[{zh:'离域大 π 键',en:'delocalized π bond',note:'六个碳原子共同形成、电子在环上离域的 π 键。'},{zh:'芳香烃',en:'aromatic hydrocarbon',note:'含苯环结构、具有芳香性的一类烃。'},{zh:'平面正六边形',en:'planar regular hexagon',note:'六个碳原子共面，碳碳键完全相同，键角 120°。'}],
      so2:[{zh:'V 形分子',en:'bent (V-shaped) molecule',note:'中心 S 连两个 O 并带孤对电子，分子呈角形。'},{zh:'孤对电子',en:'lone pair',note:'未成键、仍留在中心原子上的一对电子。'},{zh:'极性分子',en:'polar molecule',note:'正、负电荷重心不重合，整体显示极性。'}],
      bf3:[{zh:'平面三角形',en:'trigonal planar',note:'中心原子连三个原子、无孤对电子，三原子共面成三角形。'},{zh:'缺电子分子',en:'electron-deficient molecule',note:'中心原子最外层电子未达 8 电子稳定结构的分子。'}],
      diamond:[{zh:'共价晶体',en:'covalent crystal',note:'原子间以共价键形成空间网状结构的晶体。'},{zh:'共价网状结构',en:'covalent network',note:'原子通过共价键连成三维网状，硬度大、熔点高。'}],
      nacl:[{zh:'离子晶体',en:'ionic crystal',note:'由阴、阳离子通过离子键按一定规则排列形成的晶体。'},{zh:'离子键',en:'ionic bond',note:'阴、阳离子间的静电作用。'},{zh:'配位数',en:'coordination number',note:'一个离子周围最近且等距的相反电荷离子数目。'}]
    };
    Object.keys(models).forEach(function(k){
      var m=models[k];
      if(!m.group) m.group='chem';
      if(!m.en || m.en===m.name) m.en=EN[k]||m.name;
      if(m.group==='chem' && (!m.terms || !m.terms.length)) m.terms=CHEM_TERMS[k]||[];
    });
    var model={
      key:'h2o', rx:-.38, ry:.55, zoom:1, mode:'ball', lewisStyle:'dot', cellFrame:true, octa:false, picked:null, _screen:null, _down:null, showAngle:false, showLone:false, showPolar:false, spin:false, drag:false, lx:0, ly:0, raf:0, t:0, bioRaf:0, _bt:0, group:'all', params:{}, probe:null, pDrag:false, srx:0, sry:0, _w:0, _h:0, scope:'schema', scopeZoom:1, scopePick:null, scopePanX:0, scopePanY:0
    };
    var REP_INFO={
      ball:{short:'球棍模型',title:'球棍模型 · Ball-and-stick',text:'用小球表示原子、短棍表示共价键（双键画两根棍、三键画三根棍）；原子不按真实半径比例绘制。',focus:'原子间连接顺序、键角与空间构型（V 形、直线形、正四面体形、平面三角形等）。',limit:'小球大小不代表真实原子半径，不能据此比较原子大小或分子体积；多个原子重叠时容易遮挡。'},
      space:{short:'比例模型',title:'比例模型 · Space-filling (CPK)',text:'按范德华半径把每个原子画成彼此重叠的球，球与球的交叠反映原子实际占据的空间范围。',focus:'原子相对大小、分子真实占位与整体外形轮廓；比较 H、C、O 等原子在空间中的占比。',limit:'球互相遮挡，化学键和键角不易看清；球半径来自范德华半径（不是电子云边界），颜色只表示元素种类。'},
      stick:{short:'棍状模型',title:'棍状模型 · Stick / licorice',text:'保留共价键骨架：用粗棍表示键，并按两端元素着色；原子只保留小端点与元素符号。',focus:'共价键骨架、成键方向、键角、环与支链的连接方式；适合看有机物的碳骨架。',limit:'不表示原子体积和真实占位，不能用于比较原子大小；H 原子在很多软件中会被省略，本页保留端点符号。'},
      overlay:{short:'叠层模型',title:'叠层模型 · Translucent overlay',text:'外层是半透明的比例模型（按范德华半径的球），内部叠加球棍模型（小球 + 短棍），把“占位”和“成键骨架”放在同一视角下对照。',focus:'外层真实占位与内部共价骨架如何对应；理解“同一个分子，两种表示法各看什么”。',limit:'半透明球只是教学示意，不是电子云或真实边界；内外层重叠处需旋转模型才能看清成键方向。'},
      lewis:{short:'电子式',title:'电子式 / 结构式 · Lewis dot & structural formula',text:'二维视图：电子式用元素符号和黄点表示最外层电子——成键两原子之间画共用电子对，未成键的最外层电子画成孤对；结构式用短线代替共用电子对表示共价键。',focus:'最外层电子数、共用电子对与孤对电子；8 电子稳定结构、缺电子分子（BF₃）与离子化合物（NaCl）的电子式书写。',limit:'只表示电子与成键关系，不表示键角、空间构型和原子真实大小；结构式不标孤对，结构简式进一步省略单键，三种写法不要混用。'}
    };
    var LEWIS={
      h2o:{atoms:[{e:'O',x:0,y:.18},{e:'H',x:-.82,y:-.38},{e:'H',x:.82,y:-.38}],bonds:[[0,1,1],[0,2,1]],lone:[{a:0,ang:58},{a:0,ang:122}]},
      co2:{atoms:[{e:'O',x:-1.15,y:0},{e:'C',x:0,y:0},{e:'O',x:1.15,y:0}],bonds:[[0,1,2],[1,2,2]],lone:[{a:0,ang:120},{a:0,ang:240},{a:2,ang:60},{a:2,ang:300}]},
      ch4:{atoms:[{e:'C',x:0,y:0},{e:'H',x:0,y:.95},{e:'H',x:-.95,y:0},{e:'H',x:.95,y:0},{e:'H',x:0,y:-.95}],bonds:[[0,1,1],[0,2,1],[0,3,1],[0,4,1]],lone:[]},
      nh3:{atoms:[{e:'N',x:0,y:.28},{e:'H',x:-.86,y:-.36},{e:'H',x:.86,y:-.36},{e:'H',x:0,y:-.95}],bonds:[[0,1,1],[0,2,1],[0,3,1]],lone:[{a:0,ang:90}]},
      c2h4:{atoms:[{e:'C',x:-.55,y:0},{e:'C',x:.55,y:0},{e:'H',x:-1.35,y:.72},{e:'H',x:-1.35,y:-.72},{e:'H',x:1.35,y:.72},{e:'H',x:1.35,y:-.72}],bonds:[[0,1,2],[0,2,1],[0,3,1],[1,4,1],[1,5,1]],lone:[]},
      c2h2:{atoms:[{e:'H',x:-1.55,y:0},{e:'C',x:-.55,y:0},{e:'C',x:.55,y:0},{e:'H',x:1.55,y:0}],bonds:[[0,1,1],[1,2,3],[2,3,1]],lone:[]},
      c6h6:(function(){
        var atoms=[],bonds=[],i,rad;
        for(i=0;i<6;i++){ rad=(90-i*60)*Math.PI/180; atoms.push({e:'C',x:Math.cos(rad)*.92,y:Math.sin(rad)*.92}); }
        for(i=0;i<6;i++){ rad=(90-i*60)*Math.PI/180; atoms.push({e:'H',x:Math.cos(rad)*1.62,y:Math.sin(rad)*1.62}); }
        for(i=0;i<6;i++) bonds.push([i,(i+1)%6,i%2===0?2:1]);
        for(i=0;i<6;i++) bonds.push([i,6+i,1]);
        return {atoms:atoms,bonds:bonds,lone:[]};
      })(),
      so2:{atoms:[{e:'S',x:0,y:.2},{e:'O',x:-.95,y:-.34},{e:'O',x:.95,y:-.34}],bonds:[[0,1,2],[0,2,2]],lone:[{a:0,ang:90},{a:1,ang:150},{a:1,ang:270},{a:2,ang:30},{a:2,ang:270}]},
      bf3:{atoms:[{e:'B',x:0,y:0},{e:'F',x:0,y:1.05},{e:'F',x:-.91,y:-.525},{e:'F',x:.91,y:-.525}],bonds:[[0,1,1],[0,2,1],[0,3,1]],lone:[{a:1,ang:30},{a:1,ang:90},{a:1,ang:150},{a:2,ang:150},{a:2,ang:210},{a:2,ang:270},{a:3,ang:30},{a:3,ang:270},{a:3,ang:330}]},
      nacl:{ionic:true,cation:'Na⁺',anion:'Cl',anionLone:4}
    };
    Object.keys(LEWIS).forEach(function(k){ if(models[k]) models[k].lewis=LEWIS[k]; });
    function crystalKind(key){ return key==='nacl'?'nacl':key==='diamond'?'diamond':''; }
    var CRYSTAL_INFO={
      nacl:{pill:'NaCl · 面心立方',stats:[['6 : 6','配位数 Na⁺ : Cl⁻'],['4 : 4','晶胞内 Na⁺ : Cl⁻'],['282 pm','最近 Na⁺—Cl⁻'],['564 pm','晶胞边长 a']],formula:'均摊法：顶点 ×1/8 · 棱心 ×1/4 · 面心 ×1/2 · 体心 ×1 → Na⁺ = 8×1/8 + 6×1/2 = 4；Cl⁻ = 12×1/4 + 1 = 4；最简比 1 : 1 → 化学式 NaCl。<br>八面体配位：以体心 Cl⁻ 为中心，6 个最近 Na⁺ 位于正八面体六个顶点；反之每个 Na⁺ 也被 6 个 Cl⁻ 包围。'},
      diamond:{pill:'金刚石 · 金刚石型立方',stats:[['4','配位数（C）'],['8','晶胞 C 原子'],['154 pm','C—C 键长'],['357 pm','晶胞边长 a']],formula:'均摊法：顶点 ×1/8 · 面心 ×1/2 · 内部 ×1 → C = 8×1/8 + 6×1/2 + 4 = 8。<br>四面体配位：每个 C 与 4 个 C 以共价键结合，键角 109.5°，4 个 C 位于正四面体四个顶点；最小碳环为六元环；1 mol 金刚石含 2 mol C—C 键（每个 C 形成 4 条键，每条键由 2 个 C 共用 → 4 ÷ 2 = 2）。'}
    };
    function updateCrystalPick(){
      var box=$('#crystalPickInfo'); if(!box) return;
      var m=models[model.key], ck=crystalKind(model.key);
      if(!ck || model.picked==null || !m.atoms[model.picked]){
        box.textContent=ck==='diamond'?'点击晶格中的 C 原子，查看它在晶胞中的位置（顶点 / 面心 / 内部）、被几个晶胞共用、对本晶胞贡献多少（均摊法）。':'点击晶格中的任意离子，查看它在晶胞中的位置（顶点 / 棱心 / 面心 / 体心）、被几个晶胞共用、对本晶胞贡献多少（均摊法）。';
        box.classList.remove('on'); box.removeAttribute('data-site'); box.removeAttribute('data-ion'); return;
      }
      var a=m.atoms[model.picked], txt='';
      if(ck==='diamond'){
        var dmap={corner:['顶点','8 个晶胞共用','1/8'],face:['面心','2 个晶胞共用','1/2'],inner:['内部','完全属于本晶胞','1']};
        var di=dmap[a.site]||['晶格位置','—','—'];
        txt='已选：'+di[0]+' C · '+di[1]+' → 本晶胞贡献 '+di[2]+'；在无限晶体中每个 C 与 4 个 C 成键（配位数 4，正四面体）'+(a.site==='inner'?'；这个内部 C 正是正四面体的中心。':'。');
      }else{
        var ion=a.e==='Na'?'Na⁺':'Cl⁻', opp=a.e==='Na'?'Cl⁻':'Na⁺';
        var map={corner:['顶点','8 个晶胞共用','1/8'],edge:['棱心','4 个晶胞共用','1/4'],face:['面心','2 个晶胞共用','1/2'],body:['体心','完全属于本晶胞','1']};
        var info=map[a.site]||['晶格位置','—','—'];
        txt='已选：'+info[0]+' '+ion+' · '+info[1]+' → 本晶胞贡献 '+info[2]+'；在无限晶体中配位数 6（周围最近 6 个 '+opp+'）'+(a.site==='body'?'；这里正是八面体配位的中心。':'。');
      }
      box.textContent=txt;
      box.classList.add('on'); box.setAttribute('data-site',a.site); box.setAttribute('data-ion',a.e);
    }
    function syncCrystalUI(){
      var m=models[model.key], ck=crystalKind(model.key), bar=$('#crystalBar'), card=$('#crystalCard');
      if(card) card.hidden=!ck;
      if(bar) bar.hidden=!ck || model.mode==='lewis';
      if(ck){
        var info=CRYSTAL_INFO[ck];
        if($('#crystalPill')) $('#crystalPill').textContent=info.pill;
        if($('#crystalStats')) $('#crystalStats').innerHTML=info.stats.map(function(s){ return '<div><b>'+s[0]+'</b><span>'+s[1]+'</span></div>'; }).join('');
        if($('#crystalFormula')) $('#crystalFormula').innerHTML=info.formula;
        if($('#crystalBarTip')) $('#crystalBarTip').textContent=ck==='diamond'?'点击晶格中的 C 看均摊法与四面体配位':'点击晶格中的离子看均摊法与八面体配位';
      }
      var cb=$('#naclCellToggle'), ob=$('#naclOctaToggle');
      if(cb){ var onCell=model.cellFrame!==false; cb.classList.toggle('on',onCell); cb.classList.toggle('primary',onCell); cb.setAttribute('aria-pressed',onCell?'true':'false'); }
      if(ob){
        var label=ck==='diamond'?'四面体配位':'八面体配位';
        if(ob.textContent!==label) ob.textContent=label;
        ob.title=ck==='diamond'?'以内部 C 原子为中心显示 4 配位正四面体（键角 109.5°）':'以体心 Cl⁻ 为中心显示 6 配位正八面体（周围 6 个最近 Na⁺）';
        var onOcta=!!model.octa; ob.classList.toggle('on',onOcta); ob.classList.toggle('primary',onOcta); ob.setAttribute('aria-pressed',onOcta?'true':'false');
      }
      updateCrystalPick();
    }
    var SCOPE_MODES=['schema','light','tem'];
    function scopeModelInfo(){ var mk=models[model.key]; return mk&&mk.custom&&window.LabScope&&window.LabScope.has(model.key)?mk:null; }
    function activeScope(){ return !!(scopeModelInfo()&&(model.scope==='light'||model.scope==='tem')); }
    function clampScopePan(){
      var w=model._w||(mCanvas&&mCanvas.clientWidth)||1, h=model._h||(mCanvas&&mCanvas.clientHeight)||1, z=model.scopeZoom||1;
      var mx=Math.max(0,(z-1)*w/2), my=Math.max(0,(z-1)*h/2);
      model.scopePanX=Math.max(-mx,Math.min(mx,model.scopePanX||0));
      model.scopePanY=Math.max(-my,Math.min(my,model.scopePanY||0));
    }
    function syncScopeUI(){
      var mk=scopeModelInfo(), bar=$('#modelScopeBar'), note=$('#modelScopeNote'), pickEl=$('#modelScopePick'), zbtn=$('#modelScopeZoom'), sw=$('#modelScopeSwitch');
      if(bar) bar.hidden=!mk;
      if(!mk){
        if(note){ note.hidden=true; note.innerHTML=''; }
        if(pickEl){ pickEl.hidden=true; pickEl.innerHTML=''; }
        var h0=$('#modelCanvasHint');
        if(h0&&h0.dataset.scopeHint){ if(!h0.dataset.baseHint) h0.dataset.baseHint=h0.innerHTML; h0.innerHTML=h0.dataset.baseHint; delete h0.dataset.scopeHint; }
        return;
      }
      var isScope=model.scope==='light'||model.scope==='tem';
      if(sw) sw.querySelectorAll('.rep-btn').forEach(function(b){ var on=b.dataset.scope===model.scope; b.classList.toggle('on',on); b.classList.toggle('primary',on); b.setAttribute('aria-pressed',on?'true':'false'); });
      var z=model.scopeZoom||1;
      if(zbtn){ zbtn.hidden=!isScope; var zoomed=z>1.01; zbtn.classList.toggle('primary',zoomed); zbtn.setAttribute('aria-pressed',zoomed?'true':'false'); zbtn.textContent=zoomed?'视野 '+z.toFixed(2)+'×':'放大视野'; }
      if(note){
        if(!isScope){ note.hidden=true; note.innerHTML=''; }
        else{ var inf=window.LabScope.info(model.key,model.scope); note.hidden=false; note.innerHTML='<b>'+inf.tag+'</b> · '+inf.sub+'<br><b>可见</b> '+inf.visible+'。<br><b>辨析</b> '+inf.hidden+'。'; }
      }
      if(pickEl){
        if(!isScope||!model.scopePick){ pickEl.hidden=true; pickEl.innerHTML=''; }
        else{ var p=model.scopePick; pickEl.hidden=false; pickEl.innerHTML='<b>'+p.label+'</b> <span class="en">'+p.en+'</span><br>'+p.note; }
      }
      var hc=$('#modelCanvasHint');
      if(hc){
        if(!hc.dataset.baseHint) hc.dataset.baseHint=hc.innerHTML;
        if(isScope){ hc.dataset.scopeHint='1'; hc.innerHTML='<b>'+(model.scope==='light'?'光镜视野':'电镜 · 亚显微结构')+'</b>：点击结构看名称与辨析 · <b>滚轮 / 双指</b> 放大细节 · 放大后拖动平移视野 · <b>V</b> 切换观察方式 · <b>R / 双击</b> 复位'; }
        else if(hc.dataset.scopeHint){ hc.innerHTML=hc.dataset.baseHint; delete hc.dataset.scopeHint; }
      }
      var lgc=$('#modelLegend'); if(lgc) lgc.style.display=isScope?'none':'';
    }
    function setScope(sc){
      if(!scopeModelInfo()||!window.LabScope.info(model.key,sc)) return;
      model.scope=sc; model.scopePick=null; model.scopeZoom=1; model.scopePanX=0; model.scopePanY=0;
      syncScopeUI(); drawModel();
    }
    function cycleScope(){ setScope(SCOPE_MODES[(SCOPE_MODES.indexOf(model.scope)+1)%SCOPE_MODES.length]); }
    function syncRepUI(){
      var m=models[model.key], sw=$('#modelRepSwitch'), card=$('#repExplainCard'), styleSw=$('#lewisStyleSwitch');
      var molecular=!m.custom;
      if(sw) sw.hidden=!molecular;
      if(card) card.hidden=!molecular;
      if(!molecular){
        if(styleSw) styleSw.hidden=true;
        var hc=$('#modelCanvasHint'); if(hc && hc.dataset.baseHint) hc.innerHTML=hc.dataset.baseHint;
        var lgc=$('#modelLegend'); if(lgc) lgc.style.display='';
        syncCrystalUI();
        return;
      }
      if(!REP_INFO[model.mode] || (model.mode==='lewis' && !m.lewis)) model.mode='ball';
      $$('#modelRepSwitch .rep-btn').forEach(function(b){
        if(b.dataset.rep==='lewis') b.hidden=!m.lewis;
        var on=b.dataset.rep===model.mode;
        b.classList.toggle('on',on); b.classList.toggle('primary',on);
        b.setAttribute('aria-pressed',on?'true':'false');
      });
      var is2d=model.mode==='lewis';
      if(styleSw) styleSw.hidden=!(is2d && m.lewis && !m.lewis.ionic);
      $$('#lewisStyleSwitch .btn[data-lewis]').forEach(function(b){
        var on=b.dataset.lewis===model.lewisStyle;
        b.classList.toggle('on',on); b.classList.toggle('primary',on);
        b.setAttribute('aria-pressed',on?'true':'false');
      });
      var angleBtn=$('#modelAngle'), loneBtn=$('#modelLone'), polarBtn=$('#modelPolar'), spinBtn=$('#modelSpin');
      if(angleBtn) angleBtn.disabled=is2d || !!(m.lattice||m.crystal) || !(m.angle||m.length);
      if(loneBtn) loneBtn.disabled=is2d || !(m.lonePairs&&m.lonePairs.length);
      if(polarBtn) polarBtn.disabled=is2d || !!(m.lattice||m.crystal);
      if(spinBtn){
        spinBtn.disabled=is2d;
        if(is2d && model.spin){ model.spin=false; spinBtn.classList.remove('primary'); cancelAnimationFrame(model.raf); }
      }
      var h=$('#modelCanvasHint');
      if(h){
        if(!h.dataset.baseHint) h.dataset.baseHint=h.innerHTML;
        h.innerHTML=is2d?'<b>当前为 2D 电子式 / 结构式</b>：滚轮缩放、双击复位；切换上方球棍/比例/棍状/叠层可看空间构型与原子相对大小。':h.dataset.baseHint;
      }
      var lg=$('#modelLegend'); if(lg) lg.style.display=is2d?'none':'';
      var info=REP_INFO[model.mode];
      if($('#repExplainTitle')) $('#repExplainTitle').textContent=info.title;
      if($('#repExplainText')) $('#repExplainText').textContent=info.text;
      if($('#repFocus')) $('#repFocus').textContent=info.focus;
      if($('#repLimit')) $('#repLimit').textContent=info.limit;
      $$('#repCompare .rep-row[data-rep]').forEach(function(r){ r.classList.toggle('on',r.dataset.rep===model.mode); });
      syncCrystalUI();
    }
    var mCanvas=$('#modelCanvas'), mCtx=mCanvas.getContext('2d');
    function visibleModels(){
      return Object.keys(models).filter(function(k){ return model.group==='all' || models[k].group===model.group; });
    }
    function renderModelChips(){
      var keys=visibleModels();
      $('#modelChips').innerHTML=keys.map(function(k){
        return '<button class="model-chip '+(k===model.key?'on':'')+'" data-key="'+k+'">'+models[k].name+'</button>';
      }).join('');
    }
    function setModel(k){
      model.key=k; model.rx=-.38; model.ry=.55; model.zoom=1; model.showAngle=false; model.showLone=false; model.showPolar=false;
      model.picked=null; model._screen=null; model._down=null;
      model.cellFrame=true; model.octa=false;
      model.scope='schema'; model.scopeZoom=1; model.scopePick=null; model.scopePanX=0; model.scopePanY=0;
      if(!REP_INFO[model.mode]) model.mode='ball';
      model.params={}; model.probe=models[k].probe?models[k].probe.slice():null;
      model.srx=models[k].srx!==undefined?models[k].srx:0; model.sry=models[k].sry!==undefined?models[k].sry:0;
      if(model.spin){ model.spin=false; $('#modelSpin').classList.remove('primary'); cancelAnimationFrame(model.raf); }
      model.t=0; model._bt=0; model._dt=0; model._kin=null;
      if(model.bioRaf){ cancelAnimationFrame(model.bioRaf); model.bioRaf=0; }
      $('#modelZoom').value='1';
      $('#modelAngle').textContent='显示键角/键长';
      $('#modelLone').textContent='显示孤对电子';
      if($('#modelPolar')) $('#modelPolar').textContent='显示电荷偏移';
      renderModelChips(); syncModelInfo(); drawModel();
    }
    function fmtParam(p,v){ return (p.signed&&v>0?'+':'')+v+(p.unit?' '+p.unit:''); }
    var MODEL_EN={H:2.20,C:2.55,N:3.04,O:3.44,F:3.98,Cl:3.16,Br:2.96,I:2.66,S:2.58,P:2.19,B:2.04,Si:1.90,Na:0.93,Fe:1.83,Cu:1.90,Zn:1.65};
    function modelPolarInfo(m){
      if(!m||!m.atoms||!m.atoms.length||!m.bonds||!m.bonds.length||m.lattice||m.custom) return null;
      var score={}, arrows=[];
      m.bonds.forEach(function(b){
        if(b[2]==='i') return;
        var na=m.atoms[b[0]], nb=m.atoms[b[1]];
        if(!na||!nb) return;
        var va=MODEL_EN[na.e], vb=MODEL_EN[nb.e];
        if(va===undefined||vb===undefined||Math.abs(va-vb)<0.35) return;
        var neg=va>vb?b[0]:b[1], pos=va>vb?b[1]:b[0];
        score[neg]=(score[neg]||0)+1; score[pos]=(score[pos]||0)-1;
        arrows.push({pos:pos,neg:neg,diff:Math.abs(va-vb)});
      });
      return {score:score,arrows:arrows};
    }
    var MODEL_ELEMENTS={h2o:['H','O'],co2:['C','O'],ch4:['C','H'],nh3:['N','H'],c2h4:['C','H'],c2h2:['C','H'],c6h6:['C','H'],so2:['S','O'],bf3:['B','F'],diamond:['C'],nacl:['Na','Cl']};
    var MODEL_STRUCT={
      h2o:{formula:'H₂O',mw:'18.02',smiles:'O'},
      co2:{formula:'CO₂',mw:'44.01',smiles:'O=C=O'},
      ch4:{formula:'CH₄',mw:'16.04',smiles:'C'},
      nh3:{formula:'NH₃',mw:'17.03',smiles:'N'},
      c2h4:{formula:'C₂H₄',mw:'28.05',smiles:'C=C'},
      c2h2:{formula:'C₂H₂',mw:'26.04',smiles:'C#C'},
      c6h6:{formula:'C₆H₆',mw:'78.11',smiles:'c1ccccc1'},
      so2:{formula:'SO₂',mw:'64.06',smiles:'O=S=O'},
      bf3:{formula:'BF₃',mw:'67.81',smiles:'FB(F)F'},
      diamond:{formula:'C（金刚石晶胞）',mw:'12.01 / 每个 C',smiles:''},
      nacl:{formula:'NaCl',mw:'58.44',smiles:'[Na+].[Cl-]'}
    };
    var MODEL_ALIASES={
      h2o:['O','H2O','H₂O','[H]O[H]','water','水','水分子'],
      co2:['O=C=O','CO2','CO₂','carbon dioxide','二氧化碳'],
      ch4:['C','CH4','CH₄','methane','甲烷'],
      nh3:['N','NH3','NH₃','ammonia','氨','氨分子'],
      c2h4:['C=C','C2H4','C₂H₄','ethene','ethylene','乙烯'],
      c2h2:['C#C','C2H2','C₂H₂','ethyne','acetylene','乙炔'],
      c6h6:['c1ccccc1','C1=CC=CC=C1','C6H6','C₆H₆','benzene','苯'],
      so2:['O=S=O','SO2','SO₂','sulfur dioxide','二氧化硫'],
      bf3:['FB(F)F','B(F)(F)F','BF3','BF₃','boron trifluoride','三氟化硼'],
      diamond:['diamond','金刚石','金刚石晶体','金刚石（结构片段）','diamond cubic','金刚石晶胞'],
      nacl:['[Na+].[Cl-]','[Na+][Cl-]','NaCl','nacl','sodium chloride','氯化钠','氯化钠晶体'],
      kinetic:['气体分子动理论','气体动理论','气体压强','kinetic theory','kinetic molecular theory','gas properties','ideal gas','理想气体','压强与温度']
    };
    function bindSmilesCopy(root){
      if(!root) return;
      root.querySelectorAll('.smiles-copy').forEach(function(btn){
        if(btn.dataset.copyBound) return;
        btn.dataset.copyBound='1';
        btn.addEventListener('click',function(){
          var val=btn.dataset.smiles;
          function done(){ var old=btn.textContent; btn.textContent='已复制'; setTimeout(function(){ if(btn.isConnected) btn.textContent=old; },1500); }
          if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(val).then(done).catch(function(){ fallback(); }); } else { fallback(); }
          function fallback(){
            var ta=document.createElement('textarea'); ta.value=val; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select();
            try{ document.execCommand('copy'); done(); }catch(err){} ta.remove();
          }
        });
      });
    }
    window.ModelCatalog=Object.keys(models).map(function(k){
      var m=models[k];
      return {key:k,name:m.name,en:m.en||'',kind:m.kind||'',group:m.group||'chem',formula:(MODEL_STRUCT[k]&&MODEL_STRUCT[k].formula)||'',aliases:(MODEL_ALIASES[k]||[]).slice()};
    });
    var modelLookupIndex=(function(){
      var exact={}, lower={};
      function add(tok,key){ if(tok===undefined||tok===null) return; var s=String(tok).trim(); if(!s) return; exact[s]=key; lower[s.toLowerCase()]=key; }
      Object.keys(models).forEach(function(k){
        add(k,k); add(models[k].name,k); add(models[k].en,k);
        (MODEL_ALIASES[k]||[]).forEach(function(t){ add(t,k); });
      });
      return {exact:exact,lower:lower};
    })();
    function findModelKey(raw){
      var s=String(raw||'').trim();
      if(!s) return null;
      if(modelLookupIndex.exact[s]) return modelLookupIndex.exact[s];
      if(modelLookupIndex.lower[s.toLowerCase()]) return modelLookupIndex.lower[s.toLowerCase()];
      return null;
    }
    function handleModelLookup(){
      var inp=$('#modelLookupInput'), msg=$('#modelLookupMsg');
      if(!inp||!msg) return;
      var raw=inp.value.trim();
      if(!raw){ msg.textContent='请输入 SMILES、化学式或名称（例如 O=C=O、c1ccccc1、甲烷）。'; msg.className='note bad'; return; }
      var key=findModelKey(raw);
      if(key){
        var m=models[key], st=MODEL_STRUCT[key];
        msg.textContent='已命中：'+raw+' → '+m.name+(st&&st.formula?'（'+st.formula+(st.smiles?' · SMILES '+st.smiles:'')+'）':'')+'；本地结构表直读，未调用外部解析器。';
        msg.className='note ok';
        if(window.ModelSelect && window.ModelSelect(key)){  }
        else if(window.ModelLab && window.ModelLab.openModel) window.ModelLab.openModel(key);
        else { var chip=document.querySelector('#modelChips .model-chip[data-key="'+key+'"]'); if(chip) chip.click(); }
      }else{
        msg.textContent='本地模型库未收录「'+raw+'」：不会猜测结构。请核对输入，或复制 SMILES 到 RDKit / ChemDraw 校验后再查。';
        msg.className='note bad';
      }
    }
    var lookupForm=$('#modelLookupForm');
    if(lookupForm) lookupForm.addEventListener('submit',function(e){ e.preventDefault(); handleModelLookup(); });
    function syncModelInfo(){
      var m=models[model.key];
      if(m.params) m.params.forEach(function(p){ if(typeof model.params[p.key]==='undefined') model.params[p.key]=p.value; });
      $('#modelTitle').textContent=m.name;
      $('#modelKind').textContent=m.kind;
      $('#modelEn').textContent=m.en;
      $('#modelNote').textContent=m.note;
      $('#modelWatch').textContent=m.watch;
      var info=['<span>对象</span><span>'+m.name+'</span>','<span>英文 / English</span><span>'+m.en+'</span>','<span>类型</span><span>'+m.kind+'</span>'];
      if(m.geometry) info.push('<span>几何构型</span><span>'+m.geometry+'</span>');
      if(m.polarity) info.push('<span>极性/类别</span><span>'+m.polarity+'</span>');
      if(m.lonePairs && m.lonePairs.length) info.push('<span>孤对电子</span><span>'+m.lonePairs.length+' 对（位于中心原子上）</span>');
      if(m.domains) info.push('<span>电子域</span><span>'+(m.domains.bond+m.domains.lone)+'（'+m.domains.bond+' 成键 + '+m.domains.lone+' 孤对）· '+m.domains.shape+'</span>');
      if(m.length) info.push('<span>特征尺度</span><span>'+m.length+'</span>');
      if(m.angle) info.push('<span>键角</span><span>'+m.angle[3]+'</span>');
      info.push('<span>键型</span><span>'+(m.bondType||(m.lattice?'离子键':'共价键'))+'</span>');
      if(!m.custom && m.atoms && m.atoms.length && m.group==='chem'){
        var pInfo=modelPolarInfo(m);
        if(pInfo){
          if(!pInfo.arrows.length){
            info.push('<span>电荷偏移</span><span>非极性键（两端电负性相同或接近），共用电子对不偏移</span>');
          }else{
            var pPos=[],pNeg=[];
            Object.keys(pInfo.score).forEach(function(i){
              var el=m.atoms[Number(i)].e;
              if(pInfo.score[i]>0){ if(pNeg.indexOf(el)<0) pNeg.push(el); }
              else if(pInfo.score[i]<0){ if(pPos.indexOf(el)<0) pPos.push(el); }
            });
            info.push('<span>电荷偏移</span><span>'+pNeg.join(' / ')+' δ− · '+pPos.join(' / ')+' δ+'+(m.polarity==='非极性分子'?'（键有极性，但分子对称、偶极相互抵消 → 整体非极性分子）':'')+'</span>');
          }
        }
      }
      if(MODEL_ELEMENTS[model.key]) info.push('<span>组成元素</span><span class="el-links">'+MODEL_ELEMENTS[model.key].map(function(s){ return '<button type="button" class="el-link" data-el="'+s+'" title="在元素周期表中查看 '+s+'">'+s+' · 周期表 →</button>'; }).join('')+'</span>');
      var st=MODEL_STRUCT[model.key];
      if(st){
        info.push('<span>'+(m.crystal||m.lattice?'化学式 / 式量':'分子式 / 相对分子质量')+'</span><span>'+st.formula+' · '+st.mw+'</span>');
        if(st.smiles) info.push('<span>结构编码（SMILES）</span><span><code>'+st.smiles+'</code> <button type="button" class="smiles-copy" data-smiles="'+st.smiles+'">复制</button> <span class="note">结构输入，不同于名称；可粘贴到 RDKit / ChemDraw 等工具回读结构</span></span>');
      }
      $('#modelInfo').innerHTML=info.join('');
      bindSmilesCopy($('#modelInfo'));
      var ms=$('#modelSummary');
      if(ms){
        var sParts=['<span class="ms-item">'+m.kind+'</span>'];
        if(st){
          sParts.push('<span class="ms-item">'+st.formula+'</span>');
          sParts.push('<span class="ms-item">Mᵣ '+st.mw+'</span>');
          if(st.smiles) sParts.push('<span class="ms-item"><code>'+st.smiles+'</code> <button type="button" class="smiles-copy" data-smiles="'+st.smiles+'" aria-label="复制 SMILES '+st.smiles+'">复制</button></span>');
          else sParts.push('<span class="ms-item">'+(m.crystal||m.lattice?'晶胞模型':'结构片段')+' · 无 SMILES</span>');
        }else{
          if(m.geometry) sParts.push('<span class="ms-item">'+m.geometry+'</span>');
          sParts.push('<span class="ms-item">非分子结构模型</span>');
        }
        ms.innerHTML=sParts.join('');
        bindSmilesCopy(ms);
      }
      $('#modelTerms').innerHTML=(m.terms||[]).map(function(t){
        return '<div class="term-item"><b>'+t.zh+'</b><span class="en">'+t.en+'</span><p>'+t.note+'</p></div>';
      }).join('') || '<p class="note" style="margin:0">通用化学术语见实验速查与术语括号注。</p>';
      $('#modelLegend').innerHTML='<span>'+m.legend[0]+'</span><span>'+m.legend[1]+'</span>'+(m.lonePairs&&m.lonePairs.length?'<span>紫点：孤对电子</span>':'');
      $('#modelAngle').disabled=!!(m.lattice||m.crystal) || !(m.angle||m.length);
      $('#modelLone').disabled=!(m.lonePairs&&m.lonePairs.length);
      $('#modelProjBar').style.display=m.custom?'none':'flex';
      syncRepUI();
      syncScopeUI();
      var hc=$('#modelCanvasHint');
      if(hc){
        if(model.key==='kinetic'){
          if(!hc.dataset.generalHint) hc.dataset.generalHint=hc.innerHTML;
          hc.innerHTML='<b>气体动理论</b>：拖动下方 T / V / N 观察压强、平均速率、壁碰撞与速率分布；勾选可显示速度矢量与分布曲线。';
          var lgk=$('#modelLegend'); if(lgk) lgk.style.display='none';
        }else if(hc.dataset.generalHint){
          hc.innerHTML=hc.dataset.generalHint; delete hc.dataset.generalHint;
        }
      }
      var bc=$('#modelBasisCard');
      if(bc){
        var bh=window.LabBasis?window.LabBasis.renderModel(model.key):'';
        bc.innerHTML=bh; bc.hidden=!bh;
      }
      var ph=$('#modelParams');
      if(m.params&&m.params.length){
        ph.innerHTML=m.params.map(function(p){
          var v=model.params[p.key];
          if(p.type==='check') return '<label class="p-check"><input type="checkbox" data-pkey="'+p.key+'"'+(v?' checked':'')+'>'+p.label+'</label>';
          return '<label>'+p.label+'<input type="range" data-pkey="'+p.key+'" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'" value="'+v+'" aria-label="'+p.label+'"><output data-pout="'+p.key+'">'+fmtParam(p,v)+'</output></label>';
        }).join('');
        ph.hidden=false;
      }else{ ph.hidden=true; ph.innerHTML=''; }
      $('#modelBondNote').innerHTML=m.custom==='kinetic'
        ? '<i class="dot" style="background:#7fd3ff"></i>浅蓝点：He 代表粒子&nbsp;&nbsp;<i class="dot" style="background:#ffd166"></i>黄闪：器壁弹性碰撞&nbsp;&nbsp;曲线：三维 Maxwell–Boltzmann 速率分布（解析）'
        : (m.group==='phys'
        ? '<i class="dot" style="background:#7ee787"></i>实线带箭头：电场线&nbsp;&nbsp;<i class="dot" style="background:#a78bfa"></i>紫色虚线/面：等势面&nbsp;&nbsp;<i class="dot" style="background:#ffd166"></i>黄球：探针（按住拖动）&nbsp;&nbsp;空白处拖动旋转 · 滚轮缩放'
        : (m.group==='bio'?'键型与相互作用见信息卡“键型”一栏（氢键、磷酸二酯键、肽键、高能磷酸键等）。':'<i class="dot" style="background:#8b9bb0"></i>共价键（原子间共用电子对）&nbsp;&nbsp;<i class="dot" style="background:#e0a84f"></i>离子键（阴阳离子间静电作用，示意为虚线感）'));
    }
    function rotPt(p){
      var cy=Math.cos(model.ry), sy=Math.sin(model.ry), cx=Math.cos(model.rx), sx=Math.sin(model.rx);
      var x=p[0]*cy + p[2]*sy;
      var z=-p[0]*sy + p[2]*cy;
      var y=p[1]*cx - z*sx;
      var z2=p[1]*sx + z*cx;
      return [x,y,z2];
    }
    function bioClamp(v){ return Math.max(0,Math.min(1,v)); }
    function bioSmooth(u){ u=bioClamp(u); return u*u*(3-2*u); }
    function bioLerp(a,b,u){ return a+(b-a)*u; }
    function drawMembrane(ctx,w,h){
      var t=model.t||0, left=w*0.09, right=w*0.91, mid=h*0.52, heads=9;
      ctx.save();
      ctx.fillStyle='rgba(91,142,240,.05)'; ctx.fillRect(left,mid-72,right-left,68);
      ctx.fillStyle='rgba(224,184,79,.05)'; ctx.fillRect(left,mid-4,right-left,72);
      ctx.fillStyle='#9fb0c4'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='left';
      ctx.fillText('细胞外侧 extracellular（水环境）',14,22);
      ctx.fillText('细胞内侧 cytoplasm（水环境）',14,h-16);
      var top=mid-38, bot=mid+38;
      for(var i=0;i<heads;i++){
        var bx=left+(right-left)*(i+0.5)/heads;
        var drift=Math.sin(t*0.85+i*1.17)*4.5;
        var x=bx+drift;
        var ty=top+Math.sin(t*0.95+i*.7)*1.8, by=bot+Math.sin(t*0.95+i*.7+1.4)*1.8;
        var sway=Math.sin(t*1.6+i*.85)*2.4;
        ctx.strokeStyle='#e0b84f'; ctx.lineWidth=2; ctx.lineCap='round';
        ctx.beginPath(); ctx.moveTo(x,ty+10); ctx.quadraticCurveTo(x-6+sway,ty+24,x-3+sway*.4,mid-5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x,ty+10); ctx.quadraticCurveTo(x+6+sway,ty+24,x+3+sway*.4,mid-5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x,by-10); ctx.quadraticCurveTo(x-6-sway,by-24,x-3-sway*.4,mid+5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x,by-10); ctx.quadraticCurveTo(x+6-sway,by-24,x+3-sway*.4,mid+5); ctx.stroke();
        var g=ctx.createRadialGradient(x-4,ty-4,1,x,ty,11);
        g.addColorStop(0,'#dbe8ff'); g.addColorStop(.45,'#5b8ef0'); g.addColorStop(1,'#284a9a');
        ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,ty,11,0,Math.PI*2); ctx.fill();
        var gb=ctx.createRadialGradient(x-4,by-4,1,x,by,11);
        gb.addColorStop(0,'#dbe8ff'); gb.addColorStop(.45,'#5b8ef0'); gb.addColorStop(1,'#284a9a');
        ctx.fillStyle=gb; ctx.beginPath(); ctx.arc(x,by,11,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle='rgba(255,255,255,.25)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(x,ty,11,0,Math.PI*2); ctx.stroke(); ctx.beginPath(); ctx.arc(x,by,11,0,Math.PI*2); ctx.stroke();
      }
      var px=w*0.60+Math.sin(t*0.6)*w*0.035, py=mid+Math.sin(t*0.95)*2;
      var pw=Math.max(24,Math.min(34,w*0.035)), ph=Math.min(118,h*0.34);
      var pg=ctx.createLinearGradient(px-pw/2,py-ph/2,px+pw/2,py+ph/2);
      pg.addColorStop(0,'#a68be0'); pg.addColorStop(1,'#6b4fa8');
      ctx.fillStyle=pg; ctx.strokeStyle='#c9b3ff'; ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.roundRect(px-pw/2,py-ph/2,pw,ph,pw*.45); ctx.fill(); ctx.stroke();
      ctx.strokeStyle='rgba(10,14,20,.38)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(px,py-ph/2+10); ctx.lineTo(px,py+ph/2-10); ctx.stroke();
      ctx.fillStyle='#e8e1ff'; ctx.font='10.5px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText('镶嵌蛋白',px,py-ph/2-8);
      ctx.fillStyle='#7fd3ff'; ctx.font='9px Consolas,"Microsoft YaHei"'; ctx.fillText('integral protein',px,py+ph/2+14);
      var gx=w*0.26+Math.sin(t*0.5+1)*3;
      ctx.strokeStyle='#4ecb8f'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(gx,top-11); ctx.lineTo(gx-10,top-26); ctx.lineTo(gx-4,top-40); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx-10,top-26); ctx.lineTo(gx+4+Math.sin(t*1.4)*2,top-35); ctx.stroke();
      ctx.fillStyle='#4ecb8f';
      [[gx-10,top-26,4],[gx-4,top-40,4],[gx+4+Math.sin(t*1.4)*2,top-35,3.5]].forEach(function(p){ ctx.beginPath(); ctx.arc(p[0],p[1],p[2],0,Math.PI*2); ctx.fill(); });
      ctx.fillStyle='#9fe6c8'; ctx.font='10.5px "Microsoft YaHei"'; ctx.textAlign='left';
      ctx.fillText('糖链（只分布在膜外侧）',Math.max(8,gx+12),top-36);
      ctx.fillStyle='rgba(191,243,223,.86)'; ctx.font='10.5px "Microsoft YaHei"'; ctx.textAlign='right';
      ctx.fillText('磷脂分子可侧向扩散 → 膜具有流动性（fluidity）',w-14,h-34);
      ctx.fillStyle='rgba(159,176,196,.82)'; ctx.textAlign='left';
      ctx.fillText('流动镶嵌模型 · 疏水尾部相对排列在双层内部',14,40);
      ctx.restore();
    }
    function drawDna(ctx,w,h){
      var t=model.t||0, cx=w/2, amp=Math.min(w,h)*0.22, turns=2.1, phase=t*1.35;
      var y0=h*0.14, y1=h*0.86;
      ctx.save();
      function sxAt(y,off){ var u=(y-y0)/(y1-y0); return cx+Math.sin(u*Math.PI*2*turns+off+phase)*amp; }
      function depthAt(y,off){ var u=(y-y0)/(y1-y0); return Math.cos(u*Math.PI*2*turns+off+phase); }
      function strand(off,color){
        ctx.strokeStyle=color; ctx.lineWidth=3.4; ctx.lineCap='round'; ctx.beginPath();
        for(var y=y0;y<=y1;y+=4){ var x=sxAt(y,off); if(y===y0) ctx.moveTo(x,y); else ctx.lineTo(x,y); }
        ctx.stroke();
      }
      strand(0,'#5b8ef0'); strand(Math.PI,'#7ee787');
      for(var i=0;i<11;i++){
        var y=y0+h*.035+i*(y1-y0- h*.07)/10;
        var x1=sxAt(y,0), x2=sxAt(y,Math.PI);
        var d=Math.abs(depthAt(y,0));
        ctx.strokeStyle='rgba(224,184,79,'+(0.32+0.58*d)+')'; ctx.lineWidth=1.2+1.1*d; ctx.setLineDash([4,4]);
        ctx.beginPath(); ctx.moveTo(x1,y); ctx.lineTo(x2,y); ctx.stroke(); ctx.setLineDash([]);
        var col=1-d;
        ctx.fillStyle='#5b8ef0'; ctx.beginPath(); ctx.arc(x1,y,4+1.5*col,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='#7ee787'; ctx.beginPath(); ctx.arc(x2,y,4+1.5*col,0,Math.PI*2); ctx.fill();
        if(d>0.35){
          var base=i%2===0?'A—T':'G—C';
          ctx.fillStyle='rgba(232,225,255,'+(0.35+0.6*d)+')'; ctx.font='10px Consolas,monospace'; ctx.textAlign='center';
          ctx.fillText(base,cx,y-4);
        }
      }
      ctx.fillStyle='#9fb0c4'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='left';
      ctx.fillText('外侧：脱氧核糖—磷酸骨架（反向平行）',w*0.08,h*0.10);
      ctx.fillText('内侧：碱基互补配对（A=T 两个氢键，G≡C 三个氢键）',w*0.08,h*0.91);
      ctx.textAlign='right'; ctx.fillStyle='rgba(159,216,255,.8)';
      ctx.fillText('动态：双螺旋旋转示意 · 氢键可断裂与重建',w*0.92,h*0.10);
      ctx.restore();
    }
    function drawEnzyme(ctx,w,h){
      var t=model.t||0, c=(t/4.2)%1, cx=w*0.43, cy=h*0.55, R=Math.min(w,h)*0.28;
      ctx.save();
      var breathe=1+0.02*Math.sin(t*Math.PI*2/2.1);
      ctx.fillStyle='rgba(139,111,192,.22)'; ctx.strokeStyle='#8b6fc0'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.ellipse(cx,cy,R*1.12*breathe,R*0.94*breathe,-.12,0,Math.PI*2); ctx.fill(); ctx.stroke();
      var px=cx+R*0.78, py=cy;
      ctx.fillStyle='rgba(10,14,20,.94)'; ctx.beginPath(); ctx.ellipse(px,py,R*0.32,R*0.38,0,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='rgba(139,111,192,.85)'; ctx.lineWidth=1.5; ctx.setLineDash([4,5]); ctx.stroke(); ctx.setLineDash([]);
      var approach=bioSmooth(bioClamp(c/0.26)), cat=bioSmooth(bioClamp((c-0.42)/0.24)), rel=bioSmooth(bioClamp((c-0.66)/0.22));
      var boundX=px-R*0.06, sx0=w*0.16, sx=boundX;
      if(c<0.26) sx=bioLerp(sx0,boundX,approach);
      else if(c>0.66) sx=bioLerp(boundX,w*0.84,rel);
      var sep=0;
      if(c>=0.42) sep = c<0.66 ? cat*R*0.16 : R*0.16 + rel*R*0.18;
      var fade=1-bioSmooth((c-0.88)/0.12);
      ctx.globalAlpha=fade;
      var ax=sx, ay=cy-sep, bx=sx, by=cy+sep;
      if(c<0.5 && sep<R*0.05){
        ctx.strokeStyle='rgba(224,184,79,.9)'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(ax,ay-12); ctx.lineTo(bx,by+12); ctx.stroke();
      }
      var sr=Math.max(10,Math.min(15,R*0.17));
      ctx.fillStyle='#e0b84f'; ctx.beginPath(); ctx.arc(ax,ay,sr,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#ef6b6b'; ctx.beginPath(); ctx.arc(bx,by,sr,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#101418'; ctx.font='bold 10px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(c<0.5?'底':'产',ax,ay+0.5); ctx.fillText(c<0.5?'物':'物',bx,by+0.5); ctx.textBaseline='alphabetic';
      ctx.globalAlpha=1;
      var phase=c<0.26?'底物接近酶分子':(c<0.42?'诱导契合 · 形成酶—底物复合物':(c<0.66?'催化：降低活化能 · 底物转化为产物':'产物释放 · 酶结构恢复'));
      ctx.fillStyle='#e8e1ff'; ctx.font='12px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText(phase,w/2,22);
      ctx.fillStyle='#9fb0c4'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='left';
      ctx.fillText('酶蛋白 enzyme：反应前后本身不变',w*0.07,h*0.12);
      ctx.fillText('活性中心 active site：与底物特异性结合',w*0.07,h*0.88);
      ctx.textAlign='right'; ctx.fillText('底物 substrate → 产物 product',w*0.93,h*0.88);
      ctx.fillText('降低活化能，不改变化学平衡',w*0.93,h*0.12);
      ctx.restore();
    }
    function drawProtein(ctx,w,h){
      var t=model.t||0, c=(t/5)%1, mid=h*0.52, n=6, x0=w*0.13, x1=w*0.77, gap=(x1-x0)/(n-1);
      var br=Math.min(16,Math.max(9,gap*0.24)), fs=Math.max(9,Math.min(11,gap*0.22));
      ctx.save();
      var attach=bioSmooth((c-0.24)/0.14);
      ctx.strokeStyle='rgba(126,231,135,.75)'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.moveTo(x0,mid); ctx.lineTo(x1,mid); ctx.stroke();
      for(var i=0;i<n;i++){
        var x=x0+gap*i, bob=Math.sin(t*1.6+i*0.8)*1.6;
        ctx.fillStyle='#5b8ef0'; ctx.beginPath(); ctx.arc(x,mid+bob,br,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='#8b6fc0'; ctx.beginPath(); ctx.arc(x,mid-br-12+Math.sin(t*1.4+i)*1.5,6,0,Math.PI*2); ctx.fill();
      }
      var inc=w*0.77+gap*0.85;
      if(c<0.24) inc=bioLerp(w*0.77+gap*0.85,x1,bioSmooth(c/0.24));
      else if(c<0.24) inc=x1;
      else if(c<0.42) inc=x1;
      else inc=x1;
      if(c<0.4){
        var ia=bioClamp(1-(c-.3)/.1);
        ctx.globalAlpha=c>0.3?ia:1;
        ctx.fillStyle='#5b8ef0'; ctx.beginPath(); ctx.arc(inc,mid,br,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='#8b6fc0'; ctx.beginPath(); ctx.arc(inc,mid-br-12,6,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='#9fb0c4'; ctx.font='10px "Microsoft YaHei"'; ctx.textAlign='center';
        ctx.fillText('氨基酸 amino acid',inc,mid+br+18);
        ctx.globalAlpha=1;
      }
      var bondX=(x0+gap*(n-1)+x1)/2;
      var newA=bioSmooth((c-.26)/.14)*(1-bioSmooth((c-.85)/.1));
      if(newA>.02){
        ctx.save(); ctx.globalAlpha=newA; ctx.fillStyle='rgba(13,17,23,.92)';
        ctx.fillRect(x1+gap*0.5-fs*1.35,mid-fs*0.95,fs*2.7,fs*1.9);
        ctx.fillStyle='#7ee787'; ctx.font=fs+'px "Microsoft YaHei"'; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText('肽键',x1+gap*0.5,mid+0.5); ctx.restore();
      }
      var wA=bioSmooth((c-.28)/.10)*(1-bioSmooth((c-.72)/.16));
      if(wA>.02){
        var wy=mid-br-24-42*bioSmooth((c-.28)/.34), wx=x1+gap*0.5+Math.sin(t*2.2)*6;
        ctx.save(); ctx.globalAlpha=wA;
        ctx.fillStyle='#ef6b6b'; ctx.beginPath(); ctx.arc(wx,wy,8,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='#dbe8fa'; ctx.beginPath(); ctx.arc(wx-8,wy+5,4,0,Math.PI*2); ctx.arc(wx+8,wy+5,4,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='#ffd0d0'; ctx.font='10px Consolas,"Microsoft YaHei"'; ctx.textAlign='left';
        ctx.fillText('H₂O（脱水缩合）',wx+13,wy+3); ctx.restore();
      }
      ctx.textAlign='center'; ctx.textBaseline='middle';
      for(var k=1;k<n-1;k++){
        var px0=x0+gap*(k-0.5);
        ctx.fillStyle='rgba(13,17,23,.92)'; ctx.fillRect(px0-fs*1.25,mid-fs*0.9,fs*2.5,fs*1.8);
        ctx.fillStyle='#7ee787'; ctx.font=fs+'px "Microsoft YaHei"';
        ctx.fillText('肽键',px0,mid+0.5);
      }
      ctx.textBaseline='alphabetic';
      ctx.fillStyle='#9fb0c4'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='left';
      ctx.fillText('N 端（氨基端）',w*0.06,h*0.14);
      ctx.textAlign='right'; ctx.fillText('C 端（羧基端）',w*0.94,h*0.14);
      ctx.textAlign='left';
      ctx.fillText('脱水缩合：—COOH + H₂N— → —CO—NH— + H₂O',w*0.06,h*0.80);
      ctx.fillText('1 条肽链：肽键数 = 脱水数 = n − 1',w*0.06,h*0.88);
      ctx.textAlign='right'; ctx.fillStyle='rgba(159,216,255,.8)';
      ctx.fillText('动态：新氨基酸接入 · 肽键形成 · 脱去 H₂O',w*0.94,h*0.14);
      ctx.restore();
    }
    function drawAtp(ctx,w,h){
      var t=model.t||0, c=(t/4.5)%1, cy=h*0.5, aw=Math.min(w*0.24,150), ah=64, g0=Math.min(w*0.07,44), step=Math.min(w*0.17,110);
      var pr=Math.min(24,Math.max(14,w*0.035));
      var p1=aw+g0+pr, p2=p1+step, p3=p2+step, total=p3+pr;
      var sx=Math.max(w*0.04,(w-total)/2);
      var hyd=bioSmooth((c-.22)/.30)*(1-bioSmooth((c-.82)/.16));
      var freeA=bioSmooth((c-.22)/.30), retA=1-bioSmooth((c-.82)/.16);
      var detach=Math.max(0,freeA*(c<.82?1:0));
      var move=bioSmooth((c-.22)/.26)*(1-bioSmooth((c-.80)/.16));
      ctx.save();
      ctx.fillStyle='rgba(91,142,240,.22)'; ctx.strokeStyle='#5b8ef0'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.roundRect(sx,cy-ah/2,aw,ah,14); ctx.fill(); ctx.stroke();
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle='#cfe0ff'; ctx.font='bold 14px "Microsoft YaHei"';
      ctx.fillText('腺苷 A',sx+aw/2,cy-8);
      ctx.fillStyle='#9fb0c4'; ctx.font='10px "Microsoft YaHei"';
      ctx.fillText('adenosine',sx+aw/2,cy+12);
      ctx.strokeStyle='#9fb0c4'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(sx+aw,cy); ctx.lineTo(sx+p1-pr,cy); ctx.stroke();
      var xs=[p1,p2,p3];
      var p3y=cy-move*38, p3x=sx+p3+move*step*.42;
      ctx.fillStyle='#e0b84f'; ctx.beginPath(); ctx.arc(sx+p1,cy,pr,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#1a1206'; ctx.font='bold '+Math.round(pr*0.95)+'px Consolas,monospace';
      ctx.fillText('P',sx+p1,cy+1);
      ctx.fillStyle='#9fb0c4'; ctx.font='10px Consolas,monospace'; ctx.fillText('α',sx+p1,cy+pr+15);
      ctx.fillStyle='#e0b84f'; ctx.beginPath(); ctx.arc(sx+p2,cy,pr,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#1a1206'; ctx.font='bold '+Math.round(pr*0.95)+'px Consolas,monospace'; ctx.fillText('P',sx+p2,cy+1);
      ctx.fillStyle='#9fb0c4'; ctx.font='10px Consolas,monospace'; ctx.fillText('β',sx+p2,cy+pr+15);
      ctx.fillStyle='#e0b84f'; ctx.beginPath(); ctx.arc(p3x,p3y,pr,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#1a1206'; ctx.font='bold '+Math.round(pr*0.95)+'px Consolas,monospace'; ctx.fillText('P',p3x,p3y+1);
      ctx.fillStyle='#9fb0c4'; ctx.font='10px Consolas,monospace'; ctx.fillText(move>.3?'Pi（脱离）':'γ',p3x,p3y+pr+15);
      ctx.strokeStyle='#ef6b6b'; ctx.lineWidth=2.5;
      var bx1=sx+(xs[0]+xs[1])/2;
      ctx.beginPath(); ctx.moveTo(bx1-7,cy-4); ctx.lineTo(bx1+7,cy-4); ctx.moveTo(bx1-7,cy+4); ctx.lineTo(bx1+7,cy+4); ctx.stroke();
      var bondA=1-move;
      if(bondA>.02){
        var bx2=sx+(xs[1]+xs[2])/2, pulse=0.65+0.35*Math.sin(t*4);
        ctx.save(); ctx.globalAlpha=bondA; ctx.strokeStyle='#ffcf7a'; ctx.lineWidth=2.8; ctx.shadowColor='rgba(255,207,122,.8)'; ctx.shadowBlur=7*pulse;
        ctx.beginPath(); ctx.moveTo(bx2-7,cy-4); ctx.lineTo(bx2+7,cy-4); ctx.moveTo(bx2-7,cy+4); ctx.lineTo(bx2+7,cy+4); ctx.stroke(); ctx.restore();
      }else if(move>.02){
        ctx.save(); ctx.globalAlpha=.55*move; ctx.strokeStyle='#ef6b6b'; ctx.lineWidth=1.5; ctx.setLineDash([3,4]);
        ctx.beginPath(); ctx.moveTo(sx+p2+pr+4,cy); ctx.lineTo(p3x-pr-4,p3y); ctx.stroke(); ctx.restore();
      }
      var eA=bioSmooth((c-.34)/.14)*(1-bioSmooth((c-.80)/.16));
      if(eA>.02){
        var ex=(sx+p2+p3)/2+10, ey=cy-12;
        ctx.save(); ctx.globalAlpha=eA;
        for(var r=0;r<8;r++){
          var ang=r*Math.PI/4, r1=18+Math.sin(t*7+r)*3, r2=r1+9;
          ctx.strokeStyle='#ffcf7a'; ctx.lineWidth=1.8;
          ctx.beginPath(); ctx.moveTo(ex+Math.cos(ang)*r1,ey+Math.sin(ang)*r1); ctx.lineTo(ex+Math.cos(ang)*r2,ey+Math.sin(ang)*r2); ctx.stroke();
        }
        ctx.fillStyle='#ffe2b8'; ctx.font='bold 12px "Microsoft YaHei"'; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText('能量（用于生命活动）',ex,ey-34);
        ctx.restore();
      }
      if(c>.78 && c<.98){
        var sA=bioSmooth((c-.78)/.1);
        ctx.fillStyle='rgba(127,211,255,'+(sA*.9)+')'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
        ctx.fillText('吸收能量重新合成 ATP',w/2,h*0.22);
      }
      ctx.textBaseline='alphabetic'; ctx.textAlign='left';
      ctx.fillStyle='#9fb0c4'; ctx.font='11px "Microsoft YaHei"';
      ctx.fillText('高能磷酸键（～）：远离腺苷的一侧容易断裂',sx,h*0.13);
      ctx.fillText('ATP ⇌ ADP + Pi + 能量（水解放能，合成需能）',sx,h*0.82);
      ctx.textAlign='right'; ctx.fillStyle='rgba(159,216,255,.82)';
      ctx.fillText(move>.25?'动态：末端高能磷酸键水解 → ADP + Pi + 能量':'动态：ATP 结构稳定 · 末端高能磷酸键待水解',w-14,h*0.13);
      ctx.restore();
    }
    function drawCell(ctx,w,h){
      var t=model.t||0, cx=w/2, small=w<560, cy=h*(small?0.47:0.50), cw=Math.min(w*0.86,760), ch=Math.min(h*(small?0.50:0.56),280);
      var left=cx-cw/2, top=cy-ch/2, rad=Math.min(cw,ch)*0.12;
      ctx.save();
      ctx.fillStyle='rgba(78,203,143,.07)';
      ctx.strokeStyle='#4ecb8f'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.roundRect(left,top,cw,ch,rad); ctx.fill(); ctx.stroke();
      ctx.strokeStyle='rgba(191,243,223,.85)'; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.roundRect(left+6,top+6,cw-12,ch-12,Math.max(0,rad-4)); ctx.stroke();
      var vx=cx-cw*0.02, vy=cy+ch*0.09, vw=cw*0.28, vh=ch*0.44;
      ctx.fillStyle='rgba(111,183,217,.16)'; ctx.strokeStyle='rgba(111,183,217,.85)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.roundRect(vx-vw/2,vy-vh/2,vw,vh,Math.min(vw,vh)*0.28); ctx.fill(); ctx.stroke();
      ctx.fillStyle='#bfe6f5'; ctx.font='bold 12px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText('液泡',vx,vy-4); ctx.font='10px "Microsoft YaHei"'; ctx.fillStyle='rgba(191,230,245,.8)'; ctx.fillText('vacuole',vx,vy+11);
      var nx=cx-cw*0.26, ny=cy-ch*0.15, nr=Math.min(cw,ch)*0.135;
      ctx.fillStyle='rgba(139,111,192,.24)'; ctx.strokeStyle='#a68be0'; ctx.lineWidth=2.4;
      ctx.beginPath(); ctx.arc(nx,ny,nr,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle='rgba(166,139,224,.65)'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.arc(nx,ny,nr-5,0,Math.PI*2); ctx.stroke();
      ctx.fillStyle='#5b3f9e'; ctx.beginPath(); ctx.arc(nx+nr*0.25,ny-nr*0.15,nr*0.30,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='rgba(232,225,255,.5)'; ctx.lineWidth=1.5;
      for(var n=0;n<5;n++){ var a0=n*Math.PI*2/5+t*.2; ctx.beginPath(); ctx.moveTo(nx+Math.cos(a0)*nr*.35,ny+Math.sin(a0)*nr*.35); ctx.quadraticCurveTo(nx+Math.cos(a0+.4)*nr*.55,ny+Math.sin(a0+.4)*nr*.55,nx+Math.cos(a0+.7)*nr*.5,ny+Math.sin(a0+.7)*nr*.5); ctx.stroke(); }
      ctx.fillStyle='#e8e1ff'; ctx.font='bold 11px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText('细胞核',nx,ny+nr+(small?14:16)); ctx.font='9px "Microsoft YaHei"'; ctx.fillStyle='rgba(232,225,255,.72)'; ctx.fillText(small?'nucleus':'nucleus（核膜·核仁·核孔）',nx,ny+nr+(small?25:29));
      function orbit(rx,ry,ang){ return [cx+Math.cos(ang)*rx, cy+Math.sin(ang)*ry]; }
      var oRx=cw*0.35, oRy=ch*0.29;
      var chloro=[{a:0.4,sc:1.0},{a:2.4,sc:.9},{a:4.3,sc:.95}];
      chloro.forEach(function(chp,ci){
        if(small && ci===2) return;
        var ang=chp.a+t*0.22+ci*0.18, p=orbit(oRx,oRy,ang);
        var px=p[0], py=p[1];
        if(px<cx-cw*0.10 && py>cy-ch*0.05 && px>vx-vw*0.3) py=cy-ch*0.31;
        if(small && px<cx-cw*0.06 && py>cy-ch*0.02) py=cy-ch*0.36;
        ctx.save(); ctx.translate(px,py); ctx.rotate(ang+Math.PI/2); ctx.scale(chp.sc,chp.sc);
        ctx.fillStyle='rgba(78,203,143,.28)'; ctx.strokeStyle='#4ecb8f'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.ellipse(0,0,22,12,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle='rgba(126,231,135,.9)'; ctx.lineWidth=1.6;
        for(var k=-1;k<=1;k++){ ctx.beginPath(); ctx.moveTo(-12+k*7,-6); ctx.lineTo(-12+k*7,6); ctx.stroke(); }
        ctx.restore();
      });
      var mito=[{a:1.4,sc:1.0},{a:3.5,sc:.85}];
      mito.forEach(function(mp,mi){
        var ang=mp.a+t*0.20+mi*0.35, p=orbit(oRx*0.82,oRy*0.78,ang);
        var px=p[0], py=p[1];
        if(px<cx-cw*0.10 && py>cy-ch*0.05) py=cy+ch*0.30;
        ctx.save(); ctx.translate(px,py); ctx.rotate(ang+Math.PI/2); ctx.scale(mp.sc,mp.sc);
        ctx.fillStyle='rgba(239,107,107,.24)'; ctx.strokeStyle='#ef8b6b'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.ellipse(0,0,18,10,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle='rgba(255,207,170,.85)'; ctx.lineWidth=1.4;
        ctx.beginPath(); ctx.moveTo(-10,0); ctx.lineTo(-5,-5); ctx.lineTo(0,4); ctx.lineTo(5,-4); ctx.lineTo(10,0); ctx.stroke();
        ctx.restore();
      });
      var ex=cx+cw*0.16, ey=cy-ch*0.20;
      ctx.strokeStyle='rgba(111,183,217,.75)'; ctx.lineWidth=2;
      for(var e=0;e<3;e++){
        ctx.beginPath(); ctx.moveTo(ex-26+e*8,ey-14); ctx.quadraticCurveTo(ex-8+e*8,ey-8,ex-26+e*8,ey+2); ctx.quadraticCurveTo(ex-8+e*8,ey+10,ex-26+e*8,ey+18); ctx.stroke();
      }
      for(var rr=0;rr<7;rr++){ ctx.fillStyle='#7fd3ff'; ctx.beginPath(); ctx.arc(ex-24+rr*7.5,ey-12+Math.sin(rr*1.7)*24,1.8,0,Math.PI*2); ctx.fill(); }
      ctx.fillStyle='#bfe6f5'; ctx.font='10px "Microsoft YaHei"'; ctx.textAlign='left';
      ctx.fillText(small?'内质网':'内质网 ER',ex+2,ey+26);
      var gx=cx+cw*0.14, gy=cy+ch*0.25;
      ctx.strokeStyle='rgba(224,184,79,.85)'; ctx.lineWidth=2.2;
      for(var g=0;g<3;g++){ ctx.beginPath(); ctx.arc(gx+g*2,gy+g*5,20-g*2,Math.PI*1.08,Math.PI*1.92); ctx.stroke(); }
      ctx.fillStyle='#f0d49a'; ctx.font='10px "Microsoft YaHei"';
      if(small){ ctx.textAlign='center'; ctx.fillText('高尔基体',gx,gy+24); } else { ctx.textAlign='left'; ctx.fillText('高尔基体 Golgi',gx+16,gy+20); }
      for(var p=0;p<18;p++){
        var a=p*2.17+t*0.22, rr2=0.65+((p*7)%5)*0.07;
        var rp=orbit(oRx*rr2,oRy*rr2,a);
        if(rp[0]<left+12||rp[0]>left+cw-12||rp[1]<top+12||rp[1]>top+ch-12) continue;
        ctx.fillStyle='rgba(127,211,255,.65)'; ctx.beginPath(); ctx.arc(rp[0],rp[1],1.7+((p%3)*0.6),0,Math.PI*2); ctx.fill();
      }
      ctx.strokeStyle='rgba(159,216,255,.28)'; ctx.lineWidth=1.4; ctx.setLineDash([5,5]);
      ctx.beginPath(); ctx.ellipse(cx,cy,oRx,oRy,0,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle='#dbe8fa'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='left';
      if(!small){
        ctx.fillText('细胞壁 cell wall（外侧，支持和保护，全透性）',14,26);
        ctx.fillText('细胞膜 cell membrane（内侧，选择透过性）',14,44);
        ctx.fillStyle='rgba(159,196,186,.92)'; ctx.textAlign='right';
        ctx.fillText('叶绿体 chloroplast（光合作用场所）',w-12,26);
        ctx.fillText('线粒体 mitochondrion（有氧呼吸主要场所）',w-12,44);
        ctx.fillStyle='rgba(159,176,196,.86)'; ctx.font='10.5px "Microsoft YaHei"';
        ctx.fillText('动态：胞质环流 · 叶绿体等随细胞质定向流动',w-12,62);
      }else{
        ctx.font='10px "Microsoft YaHei"';
        ctx.fillText('细胞壁（全透性 · 保护支持）',12,22);
        ctx.fillText('细胞膜（选择透过性）',12,38);
        ctx.fillStyle='rgba(159,196,186,.92)'; ctx.textAlign='right';
        ctx.fillText('叶绿体 · 线粒体随胞质环流',w-10,22);
        ctx.fillStyle='rgba(159,176,196,.86)'; ctx.fillText('动态：胞质环流示意',w-10,38);
      }
      ctx.restore();
    }
    function drawAnimalCell(ctx,w,h){
      var t=model.t||0, cx=w/2, small=w<560, cy=h*(small?0.46:0.49), cw=Math.min(w*0.86,760), ch=Math.min(h*(small?0.50:0.56),280);
      var rx=cw*0.45, ry=ch*0.41;
      ctx.save();
      ctx.fillStyle='rgba(111,183,217,.07)'; ctx.strokeStyle='#7fd3ff'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle='rgba(191,230,245,.72)'; ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.ellipse(cx,cy,rx-6,ry-6,0,0,Math.PI*2); ctx.stroke();
      for(var mp=0;mp<20;mp++){
        var ma=mp*Math.PI*2/20+0.1;
        ctx.fillStyle='rgba(191,230,245,.55)'; ctx.beginPath(); ctx.arc(cx+Math.cos(ma)*(rx-3),cy+Math.sin(ma)*(ry-3),1.8,0,Math.PI*2); ctx.fill();
      }
      ctx.save();
      ctx.beginPath(); ctx.ellipse(cx,cy,rx-10,ry-10,0,0,Math.PI*2); ctx.clip();
      for(var rr=0;rr<30;rr++){
        var ra=rr*2.17+t*0.05, rrad=0.25+((rr*7)%11)/15, rxp=cx+Math.cos(ra)*rx*rrad, ryp=cy+Math.sin(ra)*ry*rrad;
        ctx.fillStyle='rgba(127,211,255,.62)'; ctx.beginPath(); ctx.arc(rxp+Math.sin(t*1.1+rr)*1.4,ryp+Math.cos(t*.8+rr)*1.2,1.5+((rr%3)*.5),0,Math.PI*2); ctx.fill();
      }
      ctx.strokeStyle='rgba(159,216,255,.22)'; ctx.lineWidth=1.2; ctx.setLineDash([5,6]);
      ctx.beginPath(); ctx.ellipse(cx,cy,rx*0.58,ry*0.58,0,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
      for(var vv=0;vv<5;vv++){
        var va=vv*1.26+t*0.42, vpx=cx+Math.cos(va)*rx*0.58, vpy=cy+Math.sin(va)*ry*0.58;
        ctx.fillStyle='rgba(127,211,255,.26)'; ctx.strokeStyle='rgba(159,216,255,.85)'; ctx.lineWidth=1.2;
        ctx.beginPath(); ctx.arc(vpx,vpy,4+((vv%2)*1.2),0,Math.PI*2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      var nx=cx-cw*0.24, ny=cy-ch*0.06, nr=Math.min(cw,ch)*0.14;
      ctx.fillStyle='rgba(139,111,192,.24)'; ctx.strokeStyle='#a68be0'; ctx.lineWidth=2.4;
      ctx.beginPath(); ctx.arc(nx,ny,nr,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle='rgba(166,139,224,.65)'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.arc(nx,ny,nr-5,0,Math.PI*2); ctx.stroke();
      ctx.fillStyle='#5b3f9e'; ctx.beginPath(); ctx.arc(nx+nr*0.25,ny-nr*0.15,nr*0.30,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='rgba(232,225,255,.5)'; ctx.lineWidth=1.4;
      for(var n=0;n<5;n++){ var a0=n*Math.PI*2/5+t*.2; ctx.beginPath(); ctx.moveTo(nx+Math.cos(a0)*nr*.35,ny+Math.sin(a0)*nr*.35); ctx.quadraticCurveTo(nx+Math.cos(a0+.4)*nr*.55,ny+Math.sin(a0+.4)*nr*.55,nx+Math.cos(a0+.7)*nr*.5,ny+Math.sin(a0+.7)*nr*.5); ctx.stroke(); }
      ctx.fillStyle='#e8e1ff'; ctx.font='bold 11px "Microsoft YaHei"'; ctx.textAlign='center';
      ctx.fillText('细胞核',nx,ny+nr+15); ctx.font='9px "Microsoft YaHei"'; ctx.fillStyle='rgba(232,225,255,.72)'; ctx.fillText(small?'nucleus':'nucleus（核膜·核仁·核孔）',nx,ny+nr+27);
      var ex=cx+cw*0.04, ey=cy-ch*0.08;
      ctx.strokeStyle='rgba(111,183,217,.78)'; ctx.lineWidth=2;
      for(var e=0;e<4;e++){
        ctx.beginPath(); ctx.moveTo(ex-30+e*7,ey-20); ctx.quadraticCurveTo(ex-10+e*7,ey-12,ex-30+e*7,ey); ctx.quadraticCurveTo(ex-10+e*7,ey+11,ex-30+e*7,ey+20); ctx.stroke();
      }
      for(var er=0;er<8;er++){ ctx.fillStyle='#7fd3ff'; ctx.beginPath(); ctx.arc(ex-26+er*7,ey-18+((er*5)%4)*11,1.6,0,Math.PI*2); ctx.fill(); }
      ctx.fillStyle='#bfe6f5'; ctx.font='10px "Microsoft YaHei"'; ctx.textAlign='left'; ctx.fillText(small?'内质网':'内质网 ER',small?ex+20:ex+3,small?ey-4:ey+32);
      var mito=[{x:-.06,y:.28,ph:0},{x:.31,y:.02,ph:1.7},{x:-.02,y:-.28,ph:3.1}];
      mito.forEach(function(mp,mi){
        var px=cx+cw*mp.x+Math.sin(t*.5+mp.ph)*4, py=cy+ch*mp.y+Math.cos(t*.42+mp.ph)*3;
        ctx.save(); ctx.translate(px,py); ctx.rotate(Math.sin(t*.3+mp.ph)*.3);
        ctx.fillStyle='rgba(239,107,107,.24)'; ctx.strokeStyle='#ef8b6b'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.ellipse(0,0,18,10,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle='rgba(255,207,170,.85)'; ctx.lineWidth=1.4;
        ctx.beginPath(); ctx.moveTo(-10,0); ctx.lineTo(-5,-5); ctx.lineTo(0,4); ctx.lineTo(5,-4); ctx.lineTo(10,0); ctx.stroke();
        ctx.restore();
      });
      var gx=cx+cw*0.15, gy=cy+ch*0.20;
      ctx.strokeStyle='rgba(224,184,79,.85)'; ctx.lineWidth=2.2;
      for(var g=0;g<3;g++){ ctx.beginPath(); ctx.arc(gx+g*2,gy+g*5,19-g*2,Math.PI*1.08,Math.PI*1.92); ctx.stroke(); }
      ctx.fillStyle='#f0d49a'; ctx.font='10px "Microsoft YaHei"'; ctx.textAlign='center'; ctx.fillText(small?'高尔基体':'高尔基体 Golgi',gx,gy+(small?24:26));
      var csx=cx+cw*0.28, csy=cy-ch*0.27;
      ctx.strokeStyle='#7ee787'; ctx.fillStyle='rgba(126,231,135,.24)'; ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.roundRect(csx-9,csy-3,18,6,3); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(csx-3,csy-9,6,18,3); ctx.fill(); ctx.stroke();
      ctx.fillStyle='#bff3ce'; ctx.font='10px "Microsoft YaHei"'; ctx.textAlign='right'; ctx.fillText(small?'中心体':'中心体 centrosome',csx-12,csy+4);
      var lyso=[{x:-.11,y:.12,ph:.4},{x:.33,y:-.10,ph:1.9},{x:.13,y:-.30,ph:3.2}]; if(small) lyso=lyso.slice(0,2);
      lyso.forEach(function(lp,li){
        var px=cx+cw*lp.x+Math.sin(t*.7+lp.ph)*3, py=cy+ch*lp.y+Math.cos(t*.6+lp.ph)*3, lr=(small?5:7)+(li%2);
        ctx.fillStyle='rgba(239,139,181,.26)'; ctx.strokeStyle='#ef8bb5'; ctx.lineWidth=1.8;
        ctx.beginPath(); ctx.arc(px,py,lr,0,Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.fillStyle='rgba(255,214,232,.8)'; ctx.beginPath(); ctx.arc(px-lr*.3,py-lr*.15,lr*.22,0,Math.PI*2); ctx.arc(px+lr*.3,py+lr*.3,lr*.18,0,Math.PI*2); ctx.fill();
      });
      ctx.fillStyle='#dbe8fa'; ctx.font=small?'10px "Microsoft YaHei"':'11px "Microsoft YaHei"'; ctx.textAlign='left';
      if(!small){
        ctx.fillText('细胞膜 cell membrane（选择透过性 · 无细胞壁）',14,26);
        ctx.fillStyle='rgba(159,216,255,.92)'; ctx.textAlign='right'; ctx.fillText('无细胞壁 · 无叶绿体 · 无大液泡',w-12,26);
        ctx.fillStyle='rgba(159,176,196,.86)'; ctx.font='10.5px "Microsoft YaHei"'; ctx.fillText('动态：胞质环流 · 囊泡运输 · 线粒体运动',w-12,44);
      }else{
        ctx.fillText('细胞膜（选择透过性）',12,22);
        ctx.textAlign='right'; ctx.fillStyle='rgba(159,216,255,.92)'; ctx.fillText('无细胞壁 · 无叶绿体 · 无大液泡',w-10,22);
        ctx.fillStyle='rgba(159,176,196,.86)'; ctx.fillText('动态：胞质环流 · 囊泡运输',w-10,38);
      }
      ctx.restore();
    }
    function drawProkCell(ctx,w,h){
      var t=model.t||0, cx=w/2, small=w<560, cy=h*(small?0.47:0.49), cellW=Math.min(w*0.66,680), cellH=Math.min(h*(small?0.34:0.38),170);
      var bx=cx-cellW/2-Math.min(w*0.04,28), by=cy-cellH/2, rad=cellH*0.42;
      ctx.save();
      ctx.fillStyle='rgba(224,184,79,.10)'; ctx.strokeStyle='rgba(224,184,79,.8)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.roundRect(bx-12,by-12,cellW+24,cellH+24,rad+10); ctx.fill(); ctx.stroke();
      ctx.strokeStyle='rgba(224,184,79,.55)'; ctx.lineWidth=1.2;
      for(var pi=0;pi<10;pi++){
        var pu=0.1+pi*0.085, px0=bx+cellW*pu;
        ctx.beginPath(); ctx.moveTo(px0,by-12); ctx.lineTo(px0-3,by-19); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(px0,by+cellH+12); ctx.lineTo(px0+3,by+cellH+19); ctx.stroke();
      }
      ctx.fillStyle='rgba(78,203,143,.08)'; ctx.strokeStyle='#4ecb8f'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.roundRect(bx,by,cellW,cellH,rad); ctx.fill(); ctx.stroke();
      ctx.strokeStyle='rgba(127,211,255,.9)'; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.roundRect(bx+7,by+7,cellW-14,cellH-14,Math.max(0,rad-6)); ctx.stroke();
      var fx=bx+cellW+2, flen=Math.min(w*0.17,160), amp=Math.max(7,Math.min(14,cellH*0.08));
      ctx.strokeStyle='#f0d49a'; ctx.lineWidth=3; ctx.lineCap='round'; ctx.beginPath();
      for(var fi=0;fi<=48;fi++){
        var fu=fi/48, fpx=fx+fu*flen, fpy=cy+Math.sin(fu*Math.PI*3.2-t*5.5)*Math.sin(fu*Math.PI)*amp;
        if(fi===0) ctx.moveTo(fpx,fpy); else ctx.lineTo(fpx,fpy);
      }
      ctx.stroke();
      ctx.fillStyle='#f0d49a'; ctx.beginPath(); ctx.arc(fx,cy,4,0,Math.PI*2); ctx.fill();
      var nx=bx+cellW*0.35, ny=cy;
      ctx.fillStyle='rgba(139,111,192,.14)'; ctx.strokeStyle='rgba(166,139,224,.9)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.ellipse(nx,ny,cellW*0.15,cellH*0.26,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
      for(var k=0;k<3;k++){
        ctx.beginPath();
        for(var j=0;j<=60;j++){
          var u=j/60*Math.PI*2, rr=0.55+0.35*Math.sin(u*3+k*2+t*0.6);
          var qx=nx+Math.cos(u+k*2.1+t*0.16)*cellW*0.12*rr, qy=ny+Math.sin(u+k*2.1+t*0.16)*cellH*0.21*rr;
          if(j===0) ctx.moveTo(qx,qy); else ctx.lineTo(qx,qy);
        }
        ctx.stroke();
      }
      var pls=[{x:.57,y:-.15,ph:.3},{x:.62,y:.16,ph:2.1}];
      pls.forEach(function(pl){
        var px=bx+cellW*pl.x, py=cy+cellH*pl.y+Math.sin(t*.8+pl.ph)*1.5, pr=Math.min(10,cellH*0.07);
        ctx.fillStyle='rgba(239,139,181,.2)'; ctx.strokeStyle='#ef8bb5'; ctx.lineWidth=1.8;
        ctx.beginPath(); ctx.ellipse(px,py,pr+2,pr,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle='rgba(255,214,232,.8)'; ctx.lineWidth=1.1;
        ctx.beginPath(); ctx.ellipse(px,py,pr*0.55,pr*0.42,t*.3,0,Math.PI*2); ctx.stroke();
      });
      for(var r=0;r<32;r++){
        var rxp=bx+cellW*(0.10+((r*37)%80)/100), ryp=by+cellH*(0.14+((r*53)%72)/100);
        var dxn=(rxp-nx)/(cellW*0.18), dyn=(ryp-ny)/(cellH*0.31);
        if(dxn*dxn+dyn*dyn<1) continue;
        if(rxp>bx+cellW*0.50 && rxp<bx+cellW*0.70 && Math.abs(ryp-cy)<cellH*0.26) continue;
        ctx.fillStyle='rgba(127,211,255,.8)'; ctx.beginPath(); ctx.arc(rxp+Math.sin(t*1.1+r)*1.2,ryp+Math.cos(t*.8+r)*1.2,1.5+((r%3)*.5),0,Math.PI*2); ctx.fill();
      }
      ctx.fillStyle='#e8e1ff'; ctx.font='bold 10px "Microsoft YaHei"'; ctx.textAlign='center'; ctx.fillText('拟核 nucleoid',nx,ny+cellH*0.30+12);
      ctx.fillStyle='rgba(255,214,232,.92)'; ctx.font='9px "Microsoft YaHei"'; ctx.textAlign='left'; ctx.fillText('质粒 plasmid',bx+cellW*0.56,cy-cellH*0.34);
      ctx.font=small?'10px "Microsoft YaHei"':'11px "Microsoft YaHei"';
      if(!small){
        ctx.fillStyle='#dbe8fa'; ctx.textAlign='left'; ctx.fillText('荚膜 capsule（最外层 · 保护与黏附）',14,26);
        ctx.fillStyle='rgba(159,216,255,.92)'; ctx.textAlign='right'; ctx.fillText('细胞壁 cell wall（肽聚糖）· 细胞膜（选择透过性）',w-12,26);
        ctx.textAlign='left'; ctx.fillStyle='rgba(159,176,196,.86)'; ctx.font='10.5px "Microsoft YaHei"'; ctx.fillText('动态：鞭毛旋转 · 拟核 DNA 盘绕',14,44);
        ctx.textAlign='right'; ctx.fillText('原核细胞（细菌）结构 · Prokaryotic cell (bacterium)',w-12,44);
      }else{
        ctx.textAlign='left'; ctx.fillStyle='#dbe8fa'; ctx.fillText('荚膜（保护 · 黏附）',12,22);
        ctx.fillStyle='rgba(159,216,255,.92)'; ctx.textAlign='right'; ctx.fillText('细胞壁（肽聚糖）· 细胞膜',w-10,22);
        ctx.textAlign='left'; ctx.fillStyle='rgba(159,176,196,.86)'; ctx.fillText('动态：鞭毛旋转 · 拟核盘绕',12,38);
        ctx.textAlign='right'; ctx.fillText('原核细胞（细菌）',w-10,38);
      }
      ctx.restore();
    }
    function sceneGeom(w,h){
      var R=Math.min(w,h)*0.36, cx=w/2, cy=h*0.53, rx=model.srx||0, ry=model.sry||0, zoom=model.zoom||1, cam=5.2;
      var cr=Math.cos(rx), sr=Math.sin(rx), cw=Math.cos(ry), sw=Math.sin(ry);
      function proj(x,y,z){
        var x1=x*cw+z*sw, z1=-x*sw+z*cw;
        var y2=y*cr-z1*sr, z2=y*sr+z1*cr;
        var f=cam/(cam-z2);
        return {x:cx+x1*R*zoom*f, y:cy-y2*R*zoom*f, z:z2, f:f};
      }
      return {R:R,cx:cx,cy:cy,proj:proj,zoom:zoom};
    }
    function drawFloorGrid(ctx,g,color){
      var y=-0.95, n=5, ext=1.25, col=color||'91,142,240';
      ctx.save(); ctx.lineWidth=1; ctx.strokeStyle='rgba('+col+',.16)';
      for(var i=-n;i<=n;i++){
        var t=i/n*ext;
        var a=g.proj(t,y,-ext), b=g.proj(t,y,ext), c=g.proj(-ext,y,t), d=g.proj(ext,y,t);
        ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(c.x,c.y); ctx.lineTo(d.x,d.y); ctx.stroke();
      }
      ctx.restore();
    }
    function drawAxesHUD(ctx){
      var ox=52, oy=54, L=28;
      var rx=model.srx||0, ry=model.sry||0;
      var cr=Math.cos(rx), sr=Math.sin(rx), cw=Math.cos(ry), sw=Math.sin(ry);
      function h(x,y,z){ var x1=x*cw+z*sw, z1=-x*sw+z*cw; return {x:ox+x1*L, y:oy-(y*cr-z1*sr)*L}; }
      var axes=[['X','#ef5b5b',1,0,0],['Y','#7ee787',0,1,0],['Z','#5b8ef0',0,0,1]];
      ctx.save(); ctx.lineWidth=1.6; ctx.font='bold 11px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
      axes.forEach(function(a){
        var p=h(a[2],a[3],a[4]);
        ctx.strokeStyle=a[1]; ctx.beginPath(); ctx.moveTo(ox,oy); ctx.lineTo(p.x,p.y); ctx.stroke();
        ctx.fillStyle=a[1]; ctx.fillText(a[0], ox+(p.x-ox)*1.3, oy+(p.y-oy)*1.3);
      });
      ctx.restore();
    }
    function drawSphere(ctx,x,y,r,color,hi){
      var gr=ctx.createRadialGradient(x-r*0.35,y-r*0.4,r*0.12,x,y,r);
      gr.addColorStop(0,hi||'#ffffff'); gr.addColorStop(0.28,color); gr.addColorStop(1,'#16202e');
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle=gr; ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.28)'; ctx.lineWidth=1; ctx.stroke();
    }
    function hexA(hex,a){
      var n=parseInt(hex.slice(1),16), r=(n>>16)&255, g=(n>>8)&255, b=n&255;
      return 'rgba('+r+','+g+','+b+','+a+')';
    }
    function drawGhost(ctx,x,y,r,color){
      var gr=ctx.createRadialGradient(x-r*0.35,y-r*0.4,r*0.1,x,y,r);
      gr.addColorStop(0,'rgba(255,255,255,.42)');
      gr.addColorStop(0.36,hexA(color,.3));
      gr.addColorStop(1,hexA(color,.1));
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle=gr; ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.28)'; ctx.lineWidth=1; ctx.stroke();
    }
    function labelInk(hex){
      var n=parseInt(hex.slice(1),16), r=(n>>16)&255, g=(n>>8)&255, b=n&255;
      var lum=0.299*r+0.587*g+0.114*b;
      return lum<128?'rgba(245,250,255,.96)':'rgba(13,17,23,.88)';
    }
    function drawArrow3D(ctx,g,p0,p1,color,width,label,headS,offX,offY){
      var a=g.proj(p0[0],p0[1],p0[2]), b=g.proj(p1[0],p1[1],p1[2]);
      var ox=offX||0, oy=offY||0;
      a={x:a.x+ox,y:a.y+oy}; b={x:b.x+ox,y:b.y+oy};
      var dx=b.x-a.x, dy=b.y-a.y, len=Math.hypot(dx,dy); if(len<1) return;
      var ux=dx/len, uy=dy/len, hs=headS||8;
      ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=width; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x-ux*hs*0.6, b.y-uy*hs*0.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(b.x,b.y);
      ctx.lineTo(b.x-ux*hs-uy*hs*0.55, b.y-uy*hs+ux*hs*0.55);
      ctx.lineTo(b.x-ux*hs+uy*hs*0.55, b.y-uy*hs-ux*hs*0.55);
      ctx.closePath(); ctx.fill();
      if(label){ ctx.font='bold 12px Consolas,monospace'; ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillStyle=color; ctx.fillText(label, b.x+ux*9+5, b.y+uy*9-3); }
    }
    function quad3(ctx,proj,pts,fill,stroke,lw,dash){
      ctx.save(); if(dash) ctx.setLineDash(dash);
      ctx.beginPath();
      pts.forEach(function(p,i){ var s=proj(p[0],p[1],p[2]); if(i===0) ctx.moveTo(s.x,s.y); else ctx.lineTo(s.x,s.y); });
      ctx.closePath();
      if(fill){ ctx.fillStyle=fill; ctx.fill(); }
      if(stroke){ ctx.strokeStyle=stroke; ctx.lineWidth=lw||1.5; ctx.stroke(); }
      ctx.restore();
    }
    function drawFieldReadout(ctx,w,lines){
      ctx.font='12px Consolas,"Microsoft YaHei"'; ctx.textAlign='right'; ctx.textBaseline='middle';
      lines.forEach(function(t,i){
        var tw=ctx.measureText(t).width, tx=w-12, ty=22+i*18;
        ctx.fillStyle='rgba(13,20,32,.72)'; ctx.fillRect(tx-tw-8, ty-9, tw+14, 18);
        ctx.fillStyle='#e8f0fb'; ctx.fillText(t, tx-2, ty);
      });
    }
    function drawTestProbe(ctx,g,p){
      var floor=g.proj(p[0],-0.95,0), pp=g.proj(p[0],p[1],0);
      ctx.save(); ctx.setLineDash([3,4]); ctx.strokeStyle='rgba(255,209,102,.35)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(pp.x,pp.y); ctx.lineTo(floor.x,floor.y); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.ellipse(floor.x,floor.y,9,4,0,0,Math.PI*2); ctx.fillStyle='rgba(0,0,0,.35)'; ctx.fill();
      drawSphere(ctx,pp.x,pp.y,Math.max(5.5,6.5*pp.f),'#ffd166','#fff7d6');
      mCanvas.dataset.probe=Math.round(pp.x)+','+Math.round(pp.y);
      return pp;
    }
    function drawEfield(ctx,w,h){
      var q=model.params.q||0, q0=model.params.q0||0, showEq=model.params.showEq!==false;
      var g=sceneGeom(w,h), proj=g.proj, R=g.R;
      ctx.save();
      drawFloorGrid(ctx,g);
      var o=proj(0,0,0), f0=o.f;
      var pr=model.probe||[0.55,-0.25], d=Math.hypot(pr[0],pr[1])||0.1;
      var E=q===0?0:900*Math.abs(q)/(d*d), phi=90*q/d;
      if(showEq && q!==0){
        [0.32,0.56,0.82].forEach(function(u){
          var rpx=R*u*g.zoom*f0;
          ctx.strokeStyle='rgba(167,139,250,.5)'; ctx.lineWidth=1.1; ctx.setLineDash([5,5]);
          ctx.beginPath(); ctx.arc(o.x,o.y,rpx,0,Math.PI*2); ctx.stroke();
          ctx.fillStyle='rgba(196,181,253,.95)'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='left'; ctx.textBaseline='middle';
          var ph=90*q/u; ctx.fillText((ph>0?'+':'')+Math.round(ph)+' V', o.x+rpx*0.707+4, o.y-rpx*0.707-2);
        });
        ctx.setLineDash([]);
      }
      if(q!==0){
        var aq=Math.abs(q), azN=aq<=1?4:(aq<=3?6:8), elevs=aq<=1?[0]:[-52,0,52];
        var dir=q>0?1:-1, lines=[];
        for(var ei=0;ei<elevs.length;ei++){
          var el=elevs[ei]*Math.PI/180, ce=Math.cos(el), se=Math.sin(el);
          for(var ai=0;ai<azN;ai++){
            var az=ai*Math.PI*2/azN+(ei%2?Math.PI/azN:0), ux=ce*Math.cos(az), uy=se, uz=ce*Math.sin(az);
            var mm=proj(ux*0.55,uy*0.55,uz*0.55);
            lines.push({u:[ux,uy,uz], z:mm.z});
          }
        }
        lines.sort(function(a,b){ return a.z-b.z; });
        var baseA=Math.min(1,0.35+aq/8);
        lines.forEach(function(L){
          var alpha=(L.z<0?0.28:0.72)*baseA;
          ctx.strokeStyle='rgba(126,231,135,'+alpha.toFixed(2)+')'; ctx.fillStyle='rgba(126,231,135,'+Math.min(1,alpha+0.15).toFixed(2)+')';
          ctx.lineWidth=L.z<0?1.1:1.5;
          var s=proj(L.u[0]*0.15,L.u[1]*0.15,L.u[2]*0.15);
          var m1=proj(L.u[0]*0.58,L.u[1]*0.58,L.u[2]*0.58), m2=proj(L.u[0]*0.64,L.u[1]*0.64,L.u[2]*0.64);
          var e=proj(L.u[0]*1.02,L.u[1]*1.02,L.u[2]*1.02);
          ctx.beginPath(); ctx.moveTo(s.x,s.y); ctx.lineTo(e.x,e.y); ctx.stroke();
          var hx=m2.x-m1.x, hy=m2.y-m1.y, hl=Math.hypot(hx,hy)||1; hx=hx/hl*dir; hy=hy/hl*dir;
          var aS=6.5*m1.f;
          ctx.beginPath(); ctx.moveTo(m1.x+hx*aS, m1.y+hy*aS);
          ctx.lineTo(m1.x-hx*aS*0.4-hy*aS*0.55, m1.y-hy*aS*0.4+hx*aS*0.55);
          ctx.lineTo(m1.x-hx*aS*0.4+hy*aS*0.55, m1.y-hy*aS*0.4-hx*aS*0.55);
          ctx.closePath(); ctx.fill();
        });
      }
      var cr=Math.max(13,R*0.085)*f0;
      if(q>0) drawSphere(ctx,o.x,o.y,cr,'#ef5b5b','#ffd9d9');
      else if(q<0) drawSphere(ctx,o.x,o.y,cr,'#5b8ef0','#dbe8ff');
      else drawSphere(ctx,o.x,o.y,cr,'#8b9bb0','#e6edf6');
      ctx.fillStyle='#fff'; ctx.font='bold '+Math.round(cr*1.05)+'px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(q>0?'+':(q<0?'−':'0'), o.x, o.y+1);
      drawTestProbe(ctx,g,pr);
      var r2=Math.hypot(pr[0],pr[1])||0.1;
      if(E>0){
        var dir=q>0?1:-1, ex=pr[0]/r2*dir, ey=pr[1]/r2*dir;
        var lE=0.44*Math.sqrt(E/(E+3000));
        drawArrow3D(ctx,g,[pr[0],pr[1],0],[pr[0]+ex*lE,pr[1]+ey*lE,0],'#ffd166',3,'E',8);
        if(q0!==0){
          var fsign=(q0>0?1:-1)*dir, Fm=Math.abs(q0)*E;
          var fl=0.44*Math.sqrt(Fm/(Fm+3000));
          drawArrow3D(ctx,g,[pr[0],pr[1],0],[pr[0]+pr[0]/r2*fsign*fl,pr[1]+pr[1]/r2*fsign*fl,0],'#f472b6',1.8,'F',6,0,13);
        }
      }
      var linesR=['r = '+(d*10).toFixed(1)+' cm','E = '+Math.round(E)+' V/m','φ = '+(phi>0?'+':'')+Math.round(phi)+' V'];
      if(q0!==0){
        var Fn=Math.abs(q0*E), Ep=q0*phi;
        linesR.push('F = '+Math.round(Fn)+' nN '+((q0*q>0)?'(斥力)':'(引力)'));
        linesR.push('Ep = '+(Ep>0?'+':'')+Math.round(Ep)+' nJ');
      }
      drawFieldReadout(ctx,w,linesR);
      if(q===0){ ctx.font='12px "Microsoft YaHei"'; ctx.textAlign='center'; ctx.fillStyle='#9fb0c8'; ctx.fillText('Q = 0：无电场、无电势差', g.cx, g.cy-R*0.45); }
      drawAxesHUD(ctx);
      ctx.restore();
    }
    function drawCap(ctx,w,h){
      var u=model.params.u||6, dcm=model.params.d||2;
      var g=sceneGeom(w,h), proj=g.proj, R=g.R;
      var gx=0.12*dcm, hy=0.55, hz=0.42, pr=model.probe||[0.1,-0.08];
      ctx.save();
      drawFloorGrid(ctx,g);
      quad3(ctx,proj,[[-gx,-hy,-hz],[-gx,hy,-hz],[-gx,hy,hz],[-gx,-hy,hz]],'rgba(239,91,91,.2)','#ef5b5b',2.4);
      quad3(ctx,proj,[[gx,-hy,-hz],[gx,hy,-hz],[gx,hy,hz],[gx,-hy,hz]],'rgba(91,142,240,.2)','#5b8ef0',2.4);
      var lp=proj(-gx,hy+0.13,0), lp2=proj(gx,hy+0.13,0);
      ctx.font='bold 14px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle='#ef7b7b'; ctx.fillText('+ '+u+' V', lp.x, lp.y);
      ctx.fillStyle='#7ea8ff'; ctx.fillText('0 V', lp2.x, lp2.y);
      [-0.5,0,0.5].forEach(function(xf,idx){
        var px=xf*gx;
        quad3(ctx,proj,[[px,-hy,-hz],[px,hy,-hz],[px,hy,hz],[px,-hy,hz]],'rgba(167,139,250,.08)','rgba(167,139,250,.5)',1.2,[5,5]);
        var pl=proj(px,-hy-0.08,-hz-0.26-idx*0.3), pv=Math.round(u*(1-(px+gx)/(2*gx))*10)/10;
        ctx.fillStyle='rgba(196,181,253,.95)'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText(pv+' V', pl.x, pl.y);
      });
      var ys=[-0.34,0,0.34], zs=[-0.26,0,0.26], fl=[];
      ys.forEach(function(y){ zs.forEach(function(z){ var m0=proj(0,y,z); fl.push({y:y,z:z,zm:m0.z}); }); });
      fl.sort(function(a,b){ return a.zm-b.zm; });
      fl.forEach(function(L){
        var alpha=L.zm<0?0.3:0.75;
        drawArrow3D(ctx,g,[-gx*0.9,L.y,L.z],[gx*0.9,L.y,L.z],'rgba(126,231,135,'+alpha+')',L.zm<0?1.1:1.6,null,6);
      });
      var px=pr[0], py=pr[1], inPlate=px>=-gx&&px<=gx, phi;
      if(inPlate) phi=u*(gx-px)/(2*gx); else if(px<-gx) phi=u; else phi=0;
      drawTestProbe(ctx,g,pr);
      if(inPlate) drawArrow3D(ctx,g,[px,py,0],[px+0.26,py,0],'#ffd166',2.2,'E',7);
      drawFieldReadout(ctx,w,[inPlate?'φ = '+phi.toFixed(1)+' V':'板外（非匀强区）', inPlate?('E = '+(100*u/dcm)+' V/m（'+(u/dcm).toFixed(1)+' V/cm）'):'E = 0（匀强区仅在板间）','E = U/d = '+u+' V ÷ '+dcm+' cm']);
      drawAxesHUD(ctx);
      ctx.restore();
    }
    function drawDeflect(ctx,w,h){
      var e=1.6e-19, me=9.1e-31;
      var U1=model.params.u1||800, U2=model.params.u2||80, Lcm=model.params.len||4, dcm=model.params.d||2;
      var v0=Math.sqrt(2*e*U1/me), a=e*U2/(me*dcm/100), tIn=(Lcm/100)/v0;
      var yFull=0.5*a*tIn*tIn, theta=Math.atan(a*tIn/v0), yHalf=dcm/200;
      var hit=yFull>=yHalf, tExit=hit?Math.sqrt(2*yHalf/a):tIn, tUsed=tExit;
      var ycm=(hit?yHalf:yFull)*100;
      var g=sceneGeom(w,h), proj=g.proj;
      var gy=0.1*dcm, lx=0.11*Lcm, hz=0.22, visPerCm=gy/(dcm/2);
      ctx.save();
      drawFloorGrid(ctx,g,'78,203,143');
      quad3(ctx,proj,[[-lx,gy,-hz],[lx,gy,-hz],[lx,gy,hz],[-lx,gy,hz]],'rgba(239,91,91,.2)','#ef5b5b',2.2);
      quad3(ctx,proj,[[-lx,-gy,-hz],[lx,-gy,-hz],[lx,-gy,hz],[-lx,-gy,hz]],'rgba(91,142,240,.2)','#5b8ef0',2.2);
      var l1=proj(-lx-0.14,gy+0.1,0), l2=proj(lx-0.14,-gy-0.12,0);
      ctx.font='bold 13px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle='#ef7b7b'; ctx.fillText('+ U₂', l1.x, l1.y);
      ctx.fillStyle='#7ea8ff'; ctx.fillText('− 0 V', l2.x, l2.y);
      [-0.02,0.24,0.5,0.76].forEach(function(f){
        var x=-lx+2*lx*f;
        [-0.12,0.12].forEach(function(z){ drawArrow3D(ctx,g,[x,gy*0.88,z],[x,-gy*0.88,z],'rgba(126,231,135,.42)',1.2,null,5); });
      });
      var sHit=hit?tExit/tIn:1, wpts=[], i, N=28;
      wpts.push([-lx-0.36,0,0]);
      for(i=0;i<=N;i++){
        var s=i/N*sHit, yv=ycm*visPerCm*(s*s)/(sHit*sHit);
        wpts.push([-lx+2*lx*s,yv,0]);
      }
      var exitX=-lx+2*lx*sHit, exitY=ycm*visPerCm;
      var tanTheta=Math.tan(theta), slope=tanTheta*visPerCm*(Lcm/(2*lx));
      if(!hit){
        var ext=0.42;
        wpts.push([exitX+ext,exitY+slope*ext,0]);
        drawArrow3D(ctx,g,[exitX,exitY,0],[exitX+ext*0.86,exitY+slope*ext*0.86,0],'rgba(255,209,102,.85)',1.4,null,7);
      }
      var pts=wpts.map(function(p){ return proj(p[0],p[1],p[2]); });
      var shPts=wpts.map(function(p){ return proj(p[0],-0.75,p[2]); });
      ctx.strokeStyle='rgba(0,0,0,.3)'; ctx.lineWidth=2;
      ctx.beginPath(); shPts.forEach(function(p,i){ if(i===0) ctx.moveTo(p.x,p.y); else ctx.lineTo(p.x,p.y); }); ctx.stroke();
      ctx.strokeStyle='rgba(34,211,238,.3)'; ctx.lineWidth=5; ctx.lineJoin='round'; ctx.lineCap='round';
      ctx.beginPath(); pts.forEach(function(p,i){ if(i===0) ctx.moveTo(p.x,p.y); else ctx.lineTo(p.x,p.y); }); ctx.stroke();
      ctx.strokeStyle='#22d3ee'; ctx.lineWidth=2; ctx.stroke();
      for(i=4;i<pts.length-1;i+=5){ var q=pts[i]; ctx.beginPath(); ctx.arc(q.x,q.y,3.2,0,Math.PI*2); ctx.fillStyle='#a5f3fc'; ctx.fill(); }
      var st=pts[0], ep=pts[pts.length-1];
      drawSphere(ctx,st.x,st.y,6,'#22d3ee','#e0fbff'); drawSphere(ctx,ep.x,ep.y,6,'#ffd166','#fff7d6');
      var tHitMsg=hit?('y = '+ycm.toFixed(2)+' cm（已打在极板上）'):('y = '+ycm.toFixed(2)+' cm');
      drawFieldReadout(ctx,w,['v₀ = '+(v0/1e6).toFixed(2)+' ×10⁶ m·s⁻¹','a = '+(a/1e14).toFixed(2)+' ×10¹⁴ m·s⁻²','t = '+(tUsed*1e9).toFixed(2)+' ns',tHitMsg,'tanθ = '+(a*tUsed/v0).toFixed(3)]);
      ctx.fillStyle='#9fd8b8'; ctx.font='10.5px "Microsoft YaHei"'; ctx.textAlign='right'; ctx.textBaseline='middle';
      ctx.fillText(hit ? ('满板长理论 y=U₂L²/(4U₁d)='+(yFull*100).toFixed(2)+' cm > d/2 ⇒ 打在极板上') : ('qU₁=½mv₀² · y=U₂L²/(4U₁d)='+(yFull*100).toFixed(2)+' cm · 纵向位移放大'),w-14,h-16);
      drawAxesHUD(ctx);
      ctx.restore();
    }
    function drawMito(ctx,w,h){
      var t=model.t||0, cx=w/2, cy=h*0.47, rx=Math.min(w*0.33,220), ry=Math.min(h*0.29,118);
      function lerp(a,b,u){ return a+(b-a)*u; }
      ctx.save();
      var wob=Math.sin(t*1.3)*1.3;
      ctx.fillStyle='rgba(78,203,143,.10)'; ctx.strokeStyle='#4ecb8f'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.ellipse(cx,cy,rx+wob,ry+wob*.6,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle='#5b8ef0'; ctx.lineWidth=2.4; ctx.beginPath();
      for(var i=0;i<=72;i++){
        var ang=i*Math.PI*2/72, wb=1+0.045*Math.sin(ang*10+t*.6);
        var x=cx+Math.cos(ang)*rx*0.82*wb, y=cy+Math.sin(ang)*ry*0.8*wb;
        i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
      }
      ctx.closePath(); ctx.stroke();
      ctx.lineWidth=2.2; ctx.strokeStyle='#5b8ef0';
      [-0.45,-0.15,0.15,0.45].forEach(function(f,idx){
        var x=cx+rx*f, he=Math.sqrt(Math.max(0,1-f*f*1.1))*ry*0.8, len=ry*(0.5+0.14*(idx%2));
        [1,-1].forEach(function(sgn){
          var y0=cy+sgn*(he-3), y1=cy+sgn*(he-len);
          ctx.beginPath();
          ctx.moveTo(x-7,y0); ctx.quadraticCurveTo(x-7,y1,x,y1); ctx.quadraticCurveTo(x+7,y1,x+7,y0);
          ctx.stroke();
          var frac=(t*.52+idx*.21+(sgn>0?0:.5))%1;
          var ey=lerp(y0,y1,frac), ex=x+Math.sin(frac*Math.PI)*3*sgn;
          ctx.fillStyle='rgba(127,211,255,'+(0.35+0.6*Math.sin(Math.PI*frac))+')';
          ctx.beginPath(); ctx.arc(ex,ey,3.2,0,Math.PI*2); ctx.fill();
          ctx.fillStyle='rgba(255,207,122,.85)'; ctx.font='8px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
          if(frac<.3) ctx.fillText('e⁻',ex,ey-7);
        });
      });
      for(var k=0;k<4;k++){
        var frac2=(t*.15+k*.27)%1;
        var cxp=cx+rx*(0.12+0.14*Math.sin(k*2.1+t*.4));
        var cyp2=cy+ry*0.28-frac2*ry*1.05;
        var ca=(1-frac2)*0.75;
        ctx.fillStyle='rgba(180,200,220,0.14)'; ctx.strokeStyle='rgba(190,210,230,'+ca+')'; ctx.lineWidth=1.2;
        ctx.beginPath(); ctx.arc(cxp,cyp2,8,0,Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.fillStyle='rgba(220,235,255,'+ca+')'; ctx.font='8px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText('CO₂',cxp,cyp2+.5);
      }
      for(var a=0;a<3;a++){
        var pulse=.3+.65*Math.pow((Math.sin(t*2.6+a*2.1)+1)/2,2);
        var ax=cx+rx*(-.28+a*.28), ay=cy+ry*.58;
        ctx.fillStyle='rgba(224,184,95,'+(0.18+0.35*pulse)+')'; ctx.strokeStyle='rgba(255,207,122,'+(0.45+0.5*pulse)+')'; ctx.lineWidth=1.4;
        ctx.beginPath(); ctx.arc(ax,ay,10,0,Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.fillStyle='rgba(255,226,184,'+(0.5+0.5*pulse)+')'; ctx.font='bold 8.5px Consolas,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText('ATP',ax,ay+.5);
      }
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle='rgba(220,236,255,.85)'; ctx.font='12px "Microsoft YaHei"';
      ctx.fillText('线粒体基质 matrix', cx, cy-2);
      ctx.textAlign='left'; ctx.fillStyle='#8fe6b8'; ctx.font='11.5px "Microsoft YaHei"';
      ctx.fillText('外膜（outer membrane）', 14, 20);
      ctx.fillStyle='#9cc2ff'; ctx.fillText('内膜向内折叠成嵴（cristae）', 14, 37);
      ctx.textAlign='right'; ctx.fillStyle='#dbe8fa'; ctx.font='11.5px "Microsoft YaHei"';
      ctx.fillText('有氧呼吸第二阶段：线粒体基质', w-12, 20);
      ctx.fillText('有氧呼吸第三阶段：线粒体内膜', w-12, 37);
      ctx.textAlign='left'; ctx.fillStyle='rgba(159,176,196,.82)'; ctx.font='10.5px "Microsoft YaHei"';
      ctx.fillText('动态：丙酮酸进入基质 → 分解产生 CO₂ 和 [H]；[H] 沿内膜把电子传给 O₂ 生成 H₂O 并合成大量 ATP',14,h-14);
      ctx.restore();
    }
    function drawLewis(ctx,w,h,m,style){
      var L=m.lewis; if(!L) return;
      var zoom=model.zoom||1, dotR=Math.max(2.6,Math.min(4.4,3.2*Math.sqrt(zoom)));
      ctx.save();
      ctx.textAlign='left'; ctx.textBaseline='alphabetic';
      ctx.font='12px "Microsoft YaHei"';
      ctx.fillStyle='rgba(155,172,194,.92)';
      ctx.fillText(style==='line'?'2D 结构式 · 短线 = 共价键（双键 2 条、三键 3 条）':'2D 电子式（Lewis 点式）· 每个黄点 = 1 个最外层电子',14,20);
      ctx.fillStyle='rgba(139,155,176,.78)';
      ctx.fillText(style==='line'?'结构式不标孤对电子 · 空间构型请切回球棍模型':'共用电子对在两个原子之间 · 孤对电子只属于一个原子 · 2D 不表示空间构型',14,38);
      function chip(p,text,color,r){
        ctx.save();
        ctx.beginPath(); ctx.arc(p.x,p.y,r,0,Math.PI*2);
        ctx.fillStyle='rgba(11,17,26,.95)'; ctx.fill();
        ctx.lineWidth=1.6; ctx.strokeStyle=hexA(color,.45); ctx.stroke();
        ctx.font='700 '+Math.max(13,Math.min(22,r*1.28))+'px "Microsoft YaHei",Consolas,sans-serif';
        ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=color;
        ctx.shadowColor='rgba(0,0,0,.8)'; ctx.shadowBlur=4;
        ctx.fillText(text,p.x,p.y+.5); ctx.restore();
      }
      function dots(list,r){
        ctx.save(); ctx.fillStyle='#ffd166'; ctx.shadowColor='rgba(255,209,102,.4)'; ctx.shadowBlur=4;
        list.forEach(function(p){ ctx.beginPath(); ctx.arc(p.x,p.y,r,0,Math.PI*2); ctx.fill(); });
        ctx.restore();
      }
      if(L.ionic){
        var aw=Math.max(200,w-80), ah=Math.max(130,h-60-54), sc=Math.max(40,Math.min(aw/3.3,ah/1.75)*zoom);
        var iox=w/2+10, ioy=60+ah/2;
        function IP(x,y){ return {x:iox+x*sc,y:ioy-y*sc}; }
        var cat=IP(-1.05,.05), an=IP(.25,0), lx=iox-.52*sc, rx=iox+1.05*sc, bh=.78*sc, tick=.14*sc;
        ctx.save(); ctx.strokeStyle='rgba(159,176,196,.9)'; ctx.lineWidth=2; ctx.lineJoin='round'; ctx.lineCap='round';
        ctx.beginPath(); ctx.moveTo(lx+tick,ioy-bh); ctx.lineTo(lx,ioy-bh); ctx.lineTo(lx,ioy+bh); ctx.lineTo(lx+tick,ioy+bh); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx-tick,ioy-bh); ctx.lineTo(rx,ioy-bh); ctx.lineTo(rx,ioy+bh); ctx.lineTo(rx-tick,ioy+bh); ctx.stroke();
        ctx.fillStyle='#dbe8fa'; ctx.font='700 '+Math.max(18,Math.min(26,sc*.16))+'px "Microsoft YaHei"'; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText('−',rx+.18*sc,ioy-bh-.02*sc);
        var cr=Math.max(20,Math.min(26,sc*.14));
        chip(cat,L.cation,'#b09afc',cr); chip(an,L.anion,'#4ecb8f',cr);
        var ip=[];
        [0,90,180,270].forEach(function(ang){
          var rad=ang*Math.PI/180, c=IP(.25+Math.cos(rad)*.55,Math.sin(rad)*.55);
          var tx=-Math.sin(rad), ty=-Math.cos(rad), g=Math.max(5,Math.min(8,.038*sc));
          ip.push({x:c.x+tx*g,y:c.y+ty*g},{x:c.x-tx*g,y:c.y-ty*g});
        });
        dots(ip,dotR); ctx.restore(); return;
      }
      var lonePts=[];
      (L.lone||[]).forEach(function(lp){
        var a=L.atoms[lp.a], rad=lp.ang*Math.PI/180;
        lonePts.push({x:a.x+Math.cos(rad)*.58,y:a.y+Math.sin(rad)*.58,ang:lp.ang});
      });
      var xs=[], ys=[];
      L.atoms.forEach(function(a){ xs.push(a.x-.28,a.x+.28); ys.push(a.y-.28,a.y+.28); });
      if(style!=='line') lonePts.forEach(function(p){ xs.push(p.x-.16,p.x+.16); ys.push(p.y-.16,p.y+.16); });
      var minX=Math.min.apply(null,xs), maxX=Math.max.apply(null,xs), minY=Math.min.apply(null,ys), maxY=Math.max.apply(null,ys);
      var topPad=64, botPad=50, availW=Math.max(180,w-72), availH=Math.max(120,h-topPad-botPad);
      var s=Math.max(24,Math.min(availW/Math.max(.2,maxX-minX),availH/Math.max(.2,maxY-minY))*zoom);
      var bcx=(minX+maxX)/2, bcy=(minY+maxY)/2, ox=w/2, oy=topPad+availH/2;
      function P(x,y){ return {x:ox+(x-bcx)*s,y:oy-(y-bcy)*s}; }
      if(style==='line'){
        ctx.save(); ctx.strokeStyle='#dbe8fa'; ctx.lineWidth=Math.max(2,Math.min(3.2,s*.025)); ctx.lineCap='round'; ctx.lineJoin='round';
        L.bonds.forEach(function(b){
          var A=L.atoms[b[0]], B=L.atoms[b[1]], p=P(A.x,A.y), q=P(B.x,B.y);
          var dx=q.x-p.x, dy=q.y-p.y, len=Math.hypot(dx,dy)||1, nx=-dy/len, ny=dx/len, o=b[2];
          var offs=o===1?[0]:o===2?[-1,1]:[-1,0,1], sp=o===2?Math.max(8,Math.min(12,.06*s)):Math.max(13,Math.min(18,.09*s));
          offs.forEach(function(k){
            var dv=k*sp;
            ctx.beginPath(); ctx.moveTo(p.x+nx*dv,p.y+ny*dv); ctx.lineTo(q.x+nx*dv,q.y+ny*dv); ctx.stroke();
          });
        });
        ctx.restore();
      }else{
        var bp=[];
        L.bonds.forEach(function(b){
          var A=L.atoms[b[0]], B=L.atoms[b[1]], p=P(A.x,A.y), q=P(B.x,B.y);
          var dx=q.x-p.x, dy=q.y-p.y, len=Math.hypot(dx,dy)||1, ux=dx/len, uy=dy/len, nx=-uy, ny=ux, o=b[2];
          var offs=o===1?[0]:o===2?[-1,1]:[-1,0,1], sp=o===2?Math.max(8,Math.min(12,.06*s)):Math.max(13,Math.min(18,.09*s)), g=Math.max(5,Math.min(8,.038*s));
          offs.forEach(function(k){
            var dv=k*sp, mx=(p.x+q.x)/2+nx*dv, my=(p.y+q.y)/2+ny*dv;
            bp.push({x:mx+ux*g,y:my+uy*g},{x:mx-ux*g,y:my-uy*g});
          });
        });
        lonePts.forEach(function(lp){
          var c=P(lp.x,lp.y), rad=lp.ang*Math.PI/180, tx=-Math.sin(rad), ty=-Math.cos(rad), g=Math.max(5,Math.min(8,.038*s));
          bp.push({x:c.x+tx*g,y:c.y+ty*g},{x:c.x-tx*g,y:c.y-ty*g});
        });
        dots(bp,dotR);
      }
      var ar=Math.max(13,Math.min(20,s*.16));
      L.atoms.forEach(function(a){
        var cfg=ATOM[a.e]||{c:'#9fb0c4'}, color=a.e==='C'?'#c7d0db':cfg.c;
        chip(P(a.x,a.y),a.e,color,ar);
      });
      ctx.restore();
    }
    function kinGauss(){
      var u=0,v=0;
      while(!u) u=Math.random();
      while(!v) v=Math.random();
      return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);
    }
    function kinMB(v,T){
      var M=0.004,R=8.314,a=M/(2*R*T);
      return 4*Math.PI*Math.pow(a/Math.PI,1.5)*v*v*Math.exp(-a*v*v);
    }
    function drawKinChart(ctx,x,y,cw,ch,T,vp,vr,small,showDist){
      ctx.save();
      var bg=ctx.createLinearGradient(x,y,x,y+ch);
      bg.addColorStop(0,'rgba(15,30,48,.86)'); bg.addColorStop(1,'rgba(8,16,27,.9)');
      ctx.fillStyle=bg; ctx.strokeStyle='rgba(127,211,255,.24)'; ctx.lineWidth=1;
      ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x,y,cw,ch,8); else ctx.rect(x,y,cw,ch); ctx.fill(); ctx.stroke();
      ctx.textAlign='left'; ctx.textBaseline='alphabetic'; ctx.fillStyle='#a9c4df';
      ctx.font=(small?'9.5px ':'10.5px ')+'"Microsoft YaHei",sans-serif';
      ctx.fillText(small?'速率分布 f(v)':'速率分布 f(v) · 三维 Maxwell–Boltzmann',x+8,y+14);
      var gx=x+9, gy=y+22, gw=cw-18, gh=ch-(small?33:37);
      if(!showDist){
        ctx.fillStyle='#7f94ad'; ctx.font=(small?'9.5px ':'11px ')+'"Microsoft YaHei",sans-serif'; ctx.textAlign='center';
        ctx.fillText('已隐藏 · 勾选“显示速率分布”恢复',gx+gw/2,gy+gh/2);
        ctx.restore(); return;
      }
      var xMax=4000, i;
      ctx.strokeStyle='rgba(143,176,210,.45)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(gx,gy); ctx.lineTo(gx,gy+gh); ctx.lineTo(gx+gw,gy+gh); ctx.stroke();
      var ticks=small?[0,2000,4000]:[0,1000,2000,3000,4000];
      ctx.font=(small?'8.8px ':'9.5px ')+'"Microsoft YaHei",sans-serif'; ctx.fillStyle='#7f94ad'; ctx.textAlign='center';
      ticks.forEach(function(tk){
        var tx=gx+tk/xMax*gw;
        ctx.strokeStyle='rgba(143,176,210,.16)'; ctx.beginPath(); ctx.moveTo(tx,gy); ctx.lineTo(tx,gy+gh); ctx.stroke();
        ctx.fillText(String(tk),tx,gy+gh+11);
      });
      ctx.save();
      ctx.beginPath(); ctx.rect(gx,gy,gw,gh); ctx.clip();
      var vals=[], fmax=0, samples=110;
      for(i=0;i<=samples;i++){ var vv=xMax*i/samples, ff=kinMB(vv,T); vals.push(ff); if(ff>fmax) fmax=ff; }
      ctx.beginPath();
      for(i=0;i<=samples;i++){
        var vx=gx+xMax*i/samples/xMax*gw, vy=gy+gh-(fmax?vals[i]/fmax:0)*(gh-5);
        if(i===0) ctx.moveTo(vx,vy); else ctx.lineTo(vx,vy);
      }
      var fill=ctx.createLinearGradient(0,gy,0,gy+gh);
      fill.addColorStop(0,'rgba(127,211,255,.28)'); fill.addColorStop(1,'rgba(127,211,255,.02)');
      ctx.lineTo(gx+gw,gy+gh); ctx.lineTo(gx,gy+gh); ctx.closePath(); ctx.fillStyle=fill; ctx.fill();
      ctx.beginPath();
      for(i=0;i<=samples;i++){
        var vx2=gx+xMax*i/samples/xMax*gw, vy2=gy+gh-(fmax?vals[i]/fmax:0)*(gh-5);
        if(i===0) ctx.moveTo(vx2,vy2); else ctx.lineTo(vx2,vy2);
      }
      ctx.strokeStyle='#7fd3ff'; ctx.lineWidth=1.8; ctx.stroke();
      var xp=gx+Math.min(1,vp/xMax)*gw, xr=gx+Math.min(1,vr/xMax)*gw;
      ctx.setLineDash([3,3]); ctx.lineWidth=1.2;
      ctx.strokeStyle='rgba(255,209,102,.9)'; ctx.beginPath(); ctx.moveTo(xp,gy); ctx.lineTo(xp,gy+gh); ctx.stroke();
      ctx.strokeStyle='rgba(255,138,122,.9)'; ctx.beginPath(); ctx.moveTo(xr,gy); ctx.lineTo(xr,gy+gh); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.textAlign='left'; ctx.font=(small?'8.5px ':'9.3px ')+'"Microsoft YaHei",sans-serif';
      ctx.fillStyle='#ffd166'; ctx.fillText('v_p',Math.min(gx+gw-14,xp+3),gy+9);
      ctx.fillStyle='#ff8a7a'; ctx.fillText('v_rms',Math.min(gx+gw-24,xr+3),gy+20);
      ctx.fillStyle='#7f94ad'; ctx.textAlign='right'; ctx.font=(small?'8.5px ':'9.3px ')+'"Microsoft YaHei",sans-serif';
      ctx.fillText('m·s⁻¹',x+cw-8,y+14);
      ctx.restore();
    }
    function drawKinetic(ctx,w,h){
      var T=model.params.T!==undefined?+model.params.T:300;
      var V=model.params.V!==undefined?+model.params.V:2;
      var N=Math.round(model.params.N!==undefined?+model.params.N:60);
      T=Math.max(100,Math.min(900,T)); V=Math.max(1,Math.min(3,V)); N=Math.max(20,Math.min(100,N));
      var showVec=model.params.showVec!==false, showDist=model.params.showDist!==false;
      var st=model._kin;
      if(!st) st=model._kin={p:[],wall:[],T:T,V:V,N:0};
      var sig=0.22*Math.sqrt(T/300);
      if(st.T!==T){
        if(st.p.length){ var sc=Math.sqrt(T/st.T); st.p.forEach(function(q){ q.vx*=sc; q.vy*=sc; }); }
        st.T=T;
      }
      if(st.N!==N){
        if(N<st.N) st.p.length=N;
        while(st.p.length<N){
          var q={x:Math.random(),y:Math.random(),vx:kinGauss()*sig,vy:kinGauss()*sig};
          st.p.push(q);
        }
        st.N=N;
      }
      st.V=V;
      var small=w<540, pad=small?12:20, top=small?34:44, footH=small?30:22;
      var availH=h-top-footH-4;
      var side=Math.max(120,Math.min(w*0.50,availH));
      var bx=pad+(small?2:8), by=top+Math.max(0,(availH-side)/2-2);
      var pr=small?2.0:2.6, rN=pr/side;
      var tnow=model.t||0;
      var dt=Math.min(0.045,model._dt||0.016);
      var i,j,p=st.p;
      for(i=0;i<p.length;i++){
        var a=p[i];
        a.x+=a.vx*dt; a.y+=a.vy*dt;
        if(a.x<rN){ a.x=rN; if(a.vx<0){ a.vx=-a.vx; st.wall.push({s:0,u:a.y,t:tnow}); } }
        else if(a.x>1-rN){ a.x=1-rN; if(a.vx>0){ a.vx=-a.vx; st.wall.push({s:1,u:a.y,t:tnow}); } }
        if(a.y<rN){ a.y=rN; if(a.vy<0){ a.vy=-a.vy; st.wall.push({s:2,u:a.x,t:tnow}); } }
        else if(a.y>1-rN){ a.y=1-rN; if(a.vy>0){ a.vy=-a.vy; st.wall.push({s:3,u:a.x,t:tnow}); } }
      }
      var diam=rN*2;
      for(i=0;i<p.length;i++) for(j=i+1;j<p.length;j++){
        var pa=p[i], pb=p[j], dx=pb.x-pa.x, dy=pb.y-pa.y, d2=dx*dx+dy*dy;
        if(d2>1e-12 && d2<diam*diam){
          var d=Math.sqrt(d2), nx=dx/d, ny=dy/d;
          var vn=(pb.vx-pa.vx)*nx+(pb.vy-pa.vy)*ny;
          if(vn<0){ pa.vx+=vn*nx; pa.vy+=vn*ny; pb.vx-=vn*nx; pb.vy-=vn*ny; }
          var push=(diam-d)*0.5;
          pa.x-=nx*push; pa.y-=ny*push; pb.x+=nx*push; pb.y+=ny*push;
        }
      }
      for(i=0;i<p.length;i++){
        var pc=p[i]; pc.x=Math.max(rN,Math.min(1-rN,pc.x)); pc.y=Math.max(rN,Math.min(1-rN,pc.y));
      }
      while(st.wall.length && tnow-st.wall[0].t>0.45) st.wall.shift();
      var R=8.314, M=0.004, n=N*5e-4;
      var pVal=n*R*T/V, vr=Math.sqrt(3*R*T/M), vmean=Math.sqrt(8*R*T/(Math.PI*M)), vp=Math.sqrt(2*R*T/M);
      var vmeanNorm=0.22*Math.sqrt(T/300)*Math.sqrt(Math.PI/2);
      var rate=Math.round(4*N*vmeanNorm/(Math.PI*Math.sqrt(V/3)));
      ctx.save();
      var bg=ctx.createLinearGradient(0,0,0,h); bg.addColorStop(0,'#0b1420'); bg.addColorStop(1,'#070c13');
      ctx.fillStyle=bg; ctx.fillRect(0,0,w,h);
      ctx.textAlign='left'; ctx.textBaseline='alphabetic';
      ctx.fillStyle='#e8f2ff'; ctx.font=(small?'600 12.5px ':'600 15px ')+'"Microsoft YaHei",sans-serif';
      ctx.fillText('气体分子动理论 · 压强与温度（He，二维投影）',pad,small?17:22);
      ctx.fillStyle='#8fa8c4'; ctx.font=(small?'9.8px ':'11.5px ')+'"Microsoft YaHei",sans-serif';
      ctx.fillText(small?'p = nRT/V · v_rms = √(3RT/M) · 三维 Maxwell–Boltzmann 分布':'p = nRT/V · v_rms = √(3RT/M) · 平均平动动能 ∝ T · 速率分布为三维 Maxwell–Boltzmann 解析曲线',pad,small?31:38);
      var boxBg=ctx.createLinearGradient(bx,by,bx+side,by+side);
      boxBg.addColorStop(0,'rgba(20,44,68,.88)'); boxBg.addColorStop(1,'rgba(8,18,30,.94)');
      ctx.fillStyle=boxBg; ctx.strokeStyle='rgba(127,211,255,.5)'; ctx.lineWidth=1.5;
      ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(bx,by,side,side,8); else ctx.rect(bx,by,side,side); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.strokeStyle='rgba(127,211,255,.07)'; ctx.lineWidth=1;
      for(i=1;i<6;i++){
        ctx.beginPath(); ctx.moveTo(bx+side*i/6,by+1); ctx.lineTo(bx+side*i/6,by+side-1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx+1,by+side*i/6); ctx.lineTo(bx+side-1,by+side*i/6); ctx.stroke();
      }
      ctx.restore();
      for(i=0;i<p.length;i++){
        var q2=p[i], X=bx+q2.x*side, Y=by+q2.y*side;
        ctx.strokeStyle='rgba(127,211,255,.22)'; ctx.lineWidth=1;
        ctx.beginPath(); ctx.moveTo(X-q2.vx*side*0.04,Y-q2.vy*side*0.04); ctx.lineTo(X,Y); ctx.stroke();
        if(showVec){
          var vxPx=q2.vx*side*0.13, vyPx=q2.vy*side*0.13;
          if(vxPx*vxPx+vyPx*vyPx>6){
            var ex=X+vxPx, ey=Y+vyPx, ang=Math.atan2(vyPx,vxPx);
            ctx.strokeStyle='rgba(255,209,102,.56)'; ctx.lineWidth=1;
            ctx.beginPath(); ctx.moveTo(X,Y); ctx.lineTo(ex,ey); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(ex,ey); ctx.lineTo(ex-4*Math.cos(ang-0.5),ey-4*Math.sin(ang-0.5)); ctx.lineTo(ex-4*Math.cos(ang+0.5),ey-4*Math.sin(ang+0.5)); ctx.closePath(); ctx.fillStyle='rgba(255,209,102,.62)'; ctx.fill();
          }
        }
        ctx.beginPath(); ctx.arc(X,Y,pr,0,Math.PI*2); ctx.fillStyle='#7fd3ff'; ctx.fill();
        ctx.strokeStyle='rgba(230,247,255,.76)'; ctx.lineWidth=0.8; ctx.stroke();
      }
      st.wall.forEach(function(wf){
        var age=tnow-wf.t; if(age<0||age>0.45) return;
        var al=Math.max(0,1-age/0.45), len=side*0.055;
        var u=(wf.s===2||wf.s===3)?bx+wf.u*side:by+wf.u*side;
        ctx.strokeStyle='rgba(255,209,102,'+al.toFixed(3)+')'; ctx.lineWidth=3.2; ctx.lineCap='round';
        ctx.beginPath();
        if(wf.s===0){ ctx.moveTo(bx,Math.max(by+4,u-len)); ctx.lineTo(bx,Math.min(by+side-4,u+len)); }
        else if(wf.s===1){ ctx.moveTo(bx+side,Math.max(by+4,u-len)); ctx.lineTo(bx+side,Math.min(by+side-4,u+len)); }
        else if(wf.s===2){ ctx.moveTo(Math.max(bx+4,u-len),by); ctx.lineTo(Math.min(bx+side-4,u+len),by); }
        else { ctx.moveTo(Math.max(bx+4,u-len),by+side); ctx.lineTo(Math.min(bx+side-4,u+len),by+side); }
        ctx.stroke();
      });
      var lf=(small?'9px ':'10px ')+'"Microsoft YaHei",sans-serif';
      ctx.font=lf; ctx.textAlign='left';
      var l1='He · 理想气体', l2='T = '+Math.round(T)+' K', l3='V = '+V.toFixed(1)+' L';
      var lw=Math.max(ctx.measureText(l1).width,ctx.measureText(l2).width)+12;
      ctx.fillStyle='rgba(8,18,30,.78)'; ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(bx+5,by+4,lw,small?27:30,5); else ctx.rect(bx+5,by+4,lw,small?27:30); ctx.fill();
      ctx.fillStyle='rgba(214,234,252,.86)'; ctx.fillText(l1,bx+11,by+15); ctx.fillText(l2,bx+11,by+27);
      var vw=ctx.measureText(l3).width+12;
      ctx.fillStyle='rgba(8,18,30,.78)'; ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(bx+side-vw-5,by+side-22,vw,18,5); else ctx.rect(bx+side-vw-5,by+side-22,vw,18); ctx.fill();
      ctx.fillStyle='rgba(214,234,252,.86)'; ctx.fillText(l3,bx+side-vw+1,by+side-8);
      var rx0=bx+side+(small?12:22), rw=Math.max(96,w-rx0-pad);
      var chartH=small?84:130;
      drawKinChart(ctx,rx0,by,rw,chartH,T,vp,vr,small,showDist);
      var sy0=by+chartH+8, sh=Math.max(small?132:110,h-footH-sy0-2);
      ctx.fillStyle='rgba(10,21,34,.62)'; ctx.strokeStyle='rgba(127,211,255,.18)'; ctx.lineWidth=1;
      ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(rx0,sy0,rw,sh,8); else ctx.rect(rx0,sy0,rw,sh); ctx.fill(); ctx.stroke();
      ctx.textAlign='left'; ctx.fillStyle='#a9c4df'; ctx.font=(small?'9.5px ':'10.5px ')+'"Microsoft YaHei",sans-serif';
      ctx.fillText('状态与读数 · State',rx0+8,sy0+14);
      var rows=small?[['p',pVal.toFixed(2)+' kPa'],['v_rms',Math.round(vr)+' m·s⁻¹'],['v̄',Math.round(vmean)+' m·s⁻¹'],['v_p',Math.round(vp)+' m·s⁻¹'],['n',n.toFixed(4)+' mol'],['pV/nRT',(pVal*V/(n*R*T)).toFixed(3)],['壁碰撞',rate+' 次·s⁻¹*']]:[['p = nRT/V',pVal.toFixed(2)+' kPa'],['v_rms = √(3RT/M)',Math.round(vr)+' m·s⁻¹'],['v̄ = √(8RT/πM)',Math.round(vmean)+' m·s⁻¹'],['v_p = √(2RT/M)',Math.round(vp)+' m·s⁻¹'],['n = N × 5.00×10⁻⁴',n.toFixed(4)+' mol'],['pV/(nRT) 校验',(pVal*V/(n*R*T)).toFixed(3)],['壁碰撞频率（示意）',rate+' 次·s⁻¹']];
      var rowH=Math.min(small?17:25,(sh-28)/rows.length);
      for(i=0;i<rows.length;i++){
        var ry=sy0+28+i*rowH;
        if(i%2===0){ ctx.fillStyle='rgba(127,211,255,.04)'; ctx.fillRect(rx0+5,ry-8,rw-10,rowH-1); }
        ctx.textAlign='left'; ctx.fillStyle='#8fa8c4'; ctx.font=(small?'9.3px ':'10.8px ')+'"Microsoft YaHei",sans-serif';
        ctx.fillText(rows[i][0],rx0+8,ry);
        ctx.textAlign='right'; ctx.fillStyle='#e8f2ff'; ctx.font=(small?'600 9.5px ':'600 11px ')+'"Microsoft YaHei",sans-serif';
        ctx.fillText(rows[i][1],rx0+rw-8,ry);
      }
      ctx.textAlign='left';
      if(small){
        ctx.fillStyle='#7f94ad'; ctx.font='8.8px "Microsoft YaHei",sans-serif';
        ctx.fillText('1 粒子 = 5.00×10⁻⁴ mol He · 画布为二维投影',pad,h-19);
        ctx.fillText('屏幕速度按比例缩放 · 读数按真实 SI 值 · *壁碰撞为示意',pad,h-7);
      }else{
        ctx.fillStyle='#7f94ad'; ctx.font='10px "Microsoft YaHei",sans-serif';
        ctx.fillText('1 粒子 = 5.00×10⁻⁴ mol He · 画布为二维投影 · 屏幕速度按比例缩放；读数按真实 SI 值',pad,h-8);
      }
      ctx.restore();
    }
    function drawModel(){
      if(!$('#view-model').classList.contains('on')) return;
      var m0=models[model.key];
      if(m0 && m0.custom && (m0.group==='bio' || m0.animated)){
        if(!model.bioRaf){ model._bt=0; model.bioRaf=requestAnimationFrame(bioLoop); }
      }else if(model.bioRaf){ cancelAnimationFrame(model.bioRaf); model.bioRaf=0; }
      var size=fitCanvas(mCanvas), w=size.w, h=size.h, ctx=mCtx;
      model._w=w; model._h=h;
      ctx.clearRect(0,0,w,h);
      var m=models[model.key], atoms=m.atoms, bonds=m.bonds;
      if(m.custom&&model.scope!=='schema'&&activeScope()){
        window.LabScope.draw(ctx,w,h,model.key,model.scope,model.t||0,{small:w<560,zoom:model.scopeZoom||1,panX:model.scopePanX||0,panY:model.scopePanY||0,pick:model.scopePick?model.scopePick.id:null});
        return;
      }
      if(m.custom==='kinetic'){ drawKinetic(ctx,w,h); return; }
      if(m.custom==='membrane'){ drawMembrane(ctx,w,h); return; }
      if(m.custom==='dna'){ drawDna(ctx,w,h); return; }
      if(m.custom==='enzyme'){ drawEnzyme(ctx,w,h); return; }
      if(m.custom==='protein'){ drawProtein(ctx,w,h); return; }
      if(m.custom==='atp'){ drawAtp(ctx,w,h); return; }
      if(m.custom==='efield'){ drawEfield(ctx,w,h); return; }
      if(m.custom==='cap'){ drawCap(ctx,w,h); return; }
      if(m.custom==='deflect'){ drawDeflect(ctx,w,h); return; }
      if(m.custom==='mito'){ drawMito(ctx,w,h); return; }
      if(m.custom==='cell'){ drawCell(ctx,w,h); return; }
      if(m.custom==='animalcell'){ drawAnimalCell(ctx,w,h); return; }
      if(m.custom==='prokcell'){ drawProkCell(ctx,w,h); return; }
      var mode=REP_INFO[model.mode]?model.mode:'ball';
      if(mode==='lewis'){
        if(m.lewis){ drawLewis(ctx,w,h,m,(model.lewisStyle==='line'&&!m.lewis.ionic)?'line':'dot'); return; }
        mode='ball';
      }
      var cx=w/2, cy=h/2, d=7.5;
      var scale=Math.min(w,h)/4.4*model.zoom;
      function projXYZ(p){
        var r=rotPt(p), f=d/(d-r[2]*0.45);
        return {x:cx+r[0]*scale*f, y:cy-r[1]*scale*f, z:r[2]};
      }
      var projected=atoms.map(function(a){
        var q=projXYZ(a.pos); q.e=a.e; q.f=d/(d-q.z*0.45);
        return q;
      });
      function frontR(p,cfg){
        if(mode==='space') return Math.max(10,cfg.size*1.35*scale*0.62*p.f);
        if(mode==='stick') return model.key==='nacl'?Math.max(7,cfg.r*scale*0.62*p.f):Math.max(5,7*model.zoom*p.f);
        return Math.max(7,cfg.r*scale*0.62*p.f);
      }
      var isNacl=model.key==='nacl', ck=crystalKind(model.key), isCrystal=!!ck;
      model._screen = isCrystal ? projected.map(function(p){
        var cfg=ATOM[p.e];
        return {x:p.x,y:p.y,z:p.z,r:Math.max(16,frontR(p,cfg)+6)};
      }) : null;
      
      var cellEdgesBack=[], cellEdgesFront=[];
      if(isCrystal && model.cellFrame!==false){
        var st=ck==='nacl'?(m.step||1.02):(m.cellHalf||1.08), cp=[];
        for(var ci=0;ci<8;ci++) cp.push(projXYZ([(ci&1)?st:-st,(ci&2)?st:-st,(ci&4)?st:-st]));
        for(var ca=0;ca<8;ca++)for(var cb=ca+1;cb<8;cb++){
          var xor=ca^cb; if(xor!==1&&xor!==2&&xor!==4) continue;
          var ed={a:cp[ca],b:cp[cb],z:(cp[ca].z+cp[cb].z)/2};
          if(ed.z<0) cellEdgesBack.push(ed); else cellEdgesFront.push(ed);
        }
      }
      if(cellEdgesBack.length){
        ctx.save(); ctx.strokeStyle='rgba(143,190,255,.28)'; ctx.lineWidth=1.2; ctx.setLineDash([4,5]);
        cellEdgesBack.forEach(function(ed){ ctx.beginPath(); ctx.moveTo(ed.a.x,ed.a.y); ctx.lineTo(ed.b.x,ed.b.y); ctx.stroke(); });
        ctx.restore();
      }
      
      var polyNeighbors=ck==='nacl'?m.octaNeighbors:ck==='diamond'?m.crystalNeighbors:null;
      var polyCenter=ck==='nacl'?m.octaCenter:ck==='diamond'?m.crystalCenter:null;
      var showPoly=isCrystal && !!model.octa && !!polyNeighbors && polyCenter!=null && polyNeighbors.length===(ck==='nacl'?6:4);
      var polyFocus={}, polyV=[];
      if(showPoly){
        polyFocus[polyCenter]=1;
        polyNeighbors.forEach(function(i){ polyFocus[i]=1; });
        polyV=polyNeighbors.map(function(i){ return projected[i]; });
        var polyFaces=ck==='nacl'?[[0,2,4],[0,2,5],[0,3,4],[0,3,5],[1,2,4],[1,2,5],[1,3,4],[1,3,5]]:[[0,1,2],[0,1,3],[0,2,3],[1,2,3]];
        polyFaces.sort(function(f1,f2){
          var z1=(polyV[f1[0]].z+polyV[f1[1]].z+polyV[f1[2]].z)/3, z2=(polyV[f2[0]].z+polyV[f2[1]].z+polyV[f2[2]].z)/3;
          return z1-z2;
        });
        polyFaces.forEach(function(fi){
          ctx.beginPath(); ctx.moveTo(polyV[fi[0]].x,polyV[fi[0]].y); ctx.lineTo(polyV[fi[1]].x,polyV[fi[1]].y); ctx.lineTo(polyV[fi[2]].x,polyV[fi[2]].y); ctx.closePath();
          ctx.fillStyle='rgba(125,211,252,.08)'; ctx.fill();
          ctx.strokeStyle='rgba(125,211,252,.24)'; ctx.lineWidth=1; ctx.stroke();
        });
      }
      var pickIdx=(isCrystal && model.picked!=null && projected[model.picked])?model.picked:null;
      
      var order=projected.map(function(p,i){return {p:p,i:i}}).sort(function(a,b){return a.p.z-b.p.z});
      
      if(mode==='overlay'){
        order.forEach(function(o){
          var p=o.p, cfg=ATOM[p.e], rad=Math.max(10,cfg.size*1.35*scale*0.62*p.f);
          drawGhost(ctx,p.x,p.y,rad,cfg.c);
        });
      }
      
      ctx.save(); ctx.globalAlpha=showPoly ? 0.3 : 1;
      bonds.forEach(function(b){
        var p=projected[b[0]], q=projected[b[1]], type=b[2];
        var avgF=(p.f+q.f)/2;
        if(type==='i'){
          ctx.save(); ctx.setLineDash([5,6]); ctx.strokeStyle='rgba(224,168,79,.75)'; ctx.lineWidth=mode==='stick'?2.6:2.2;
          ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke(); ctx.restore();
          return;
        }
        if(mode==='stick'){
          var cp=ATOM[p.e], cq=ATOM[q.e];
          var bw=Math.max(5.5,9.5*model.zoom*avgF);
          var grad=ctx.createLinearGradient(p.x,p.y,q.x,q.y);
          grad.addColorStop(0,shade(cp.c,8)); grad.addColorStop(0.5,shade(cp.c,22));
          grad.addColorStop(0.5,shade(cq.c,22)); grad.addColorStop(1,shade(cq.c,8));
          ctx.save(); ctx.strokeStyle=grad; ctx.lineCap='round';
          if(type==='d'||type==='t'){
            var dx=q.x-p.x, dy=q.y-p.y, len=Math.hypot(dx,dy)||1;
            var ux=-dy/len, uy=dx/len;
            var offs=type==='t'?[-bw*0.42,0,bw*0.42]:[-bw*0.28,bw*0.28];
            var subW=type==='t'?Math.max(2.4,bw*0.4):Math.max(2.8,bw*0.46);
            ctx.lineWidth=subW;
            offs.forEach(function(off){
              var ox=ux*off, oy=uy*off;
              ctx.beginPath(); ctx.moveTo(p.x+ox,p.y+oy); ctx.lineTo(q.x+ox,q.y+oy); ctx.stroke();
            });
          }else{
            ctx.lineWidth=bw;
            ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke();
          }
          ctx.restore();
          return;
        }
        ctx.strokeStyle='rgba(190,205,220,.75)'; ctx.lineWidth=Math.max(4,7*model.zoom*avgF);
        if(mode==='ball'||mode==='overlay'){ ctx.lineWidth=Math.max(3,4.5*model.zoom*avgF); }
        ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke();
        if(type==='d'||type==='t'){
          ctx.strokeStyle='rgba(230,237,243,.9)'; ctx.lineWidth=2;
          var dx=q.x-p.x, dy=q.y-p.y, len=Math.hypot(dx,dy)||1;
          var gap=type==='t'?5.5:4.5;
          var ox=-dy/len*gap, oy=dx/len*gap;
          ctx.beginPath(); ctx.moveTo(p.x+ox,p.y+oy); ctx.lineTo(q.x+ox,q.y+oy);
          ctx.moveTo(p.x-ox,p.y-oy); ctx.lineTo(q.x-ox,q.y-oy); ctx.stroke();
        }
      });
      ctx.restore();
      
      order.forEach(function(o){
        var p=o.p, cfg=ATOM[p.e], rad=frontR(p,cfg);
        var dimmed=showPoly && !polyFocus[o.i] && o.i!==pickIdx;
        ctx.save(); ctx.globalAlpha=dimmed ? 0.26 : 1;
        if(mode==='stick'){
          ctx.beginPath(); ctx.arc(p.x,p.y,rad,0,Math.PI*2);
          ctx.fillStyle=cfg.c; ctx.fill();
          ctx.strokeStyle='rgba(255,255,255,.42)'; ctx.lineWidth=1.2; ctx.stroke();
          ctx.fillStyle=labelInk(cfg.c);
          ctx.font='bold '+Math.max(8,Math.min(11,rad*1.45))+'px Consolas,monospace';
          ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(cfg.label,p.x,p.y+0.5);
          ctx.textAlign='left'; ctx.textBaseline='alphabetic';
          ctx.restore();
          return;
        }
        var g=ctx.createRadialGradient(p.x-rad*.35,p.y-rad*.4,rad*.15,p.x,p.y,rad);
        g.addColorStop(0,'#ffffff'); g.addColorStop(.25,cfg.c); g.addColorStop(1,shade(cfg.c,-42));
        ctx.beginPath(); ctx.arc(p.x,p.y,rad,0,Math.PI*2); ctx.fillStyle=g; ctx.fill();
        ctx.strokeStyle='rgba(0,0,0,.35)'; ctx.lineWidth=1; ctx.stroke();
        if(mode!=='space' || model.key==='nacl'){
          ctx.fillStyle=labelInk(cfg.c); ctx.font='bold '+Math.max(9,Math.min(13,rad*.9))+'px Consolas,monospace';
          ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(cfg.label,p.x,p.y+0.5);
          ctx.textAlign='left'; ctx.textBaseline='alphabetic';
        }
        ctx.restore();
      });
      
      if(showPoly){
        var polyEdges=ck==='nacl'?[[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[2,5],[3,4],[3,5]]:[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
        ctx.save(); ctx.strokeStyle='rgba(125,211,252,.92)'; ctx.lineWidth=1.8;
        polyEdges.forEach(function(ei){ ctx.beginPath(); ctx.moveTo(polyV[ei[0]].x,polyV[ei[0]].y); ctx.lineTo(polyV[ei[1]].x,polyV[ei[1]].y); ctx.stroke(); });
        ctx.restore();
        polyNeighbors.concat([polyCenter]).forEach(function(i){
          var p=projected[i], cfg=ATOM[p.e], rad=frontR(p,cfg);
          ctx.beginPath(); ctx.arc(p.x,p.y,rad+4,0,Math.PI*2);
          ctx.strokeStyle=i===polyCenter?'rgba(167,139,250,.95)':'rgba(125,211,252,.9)'; ctx.lineWidth=2; ctx.stroke();
        });
      }
      
      if(pickIdx!=null){
        var pk=projected[pickIdx], pcfg=ATOM[pk.e], prad=frontR(pk,pcfg);
        ctx.save(); ctx.strokeStyle='#ffd166'; ctx.lineWidth=2.4;
        ctx.beginPath(); ctx.arc(pk.x,pk.y,prad+6,0,Math.PI*2); ctx.stroke();
        ctx.strokeStyle='rgba(255,209,102,.42)'; ctx.lineWidth=1.2; ctx.setLineDash([3,4]);
        ctx.beginPath(); ctx.arc(pk.x,pk.y,prad+11,0,Math.PI*2); ctx.stroke();
        ctx.restore();
      }
      
      if(cellEdgesFront.length){
        ctx.save(); ctx.strokeStyle='rgba(143,190,255,.62)'; ctx.lineWidth=1.5;
        cellEdgesFront.forEach(function(ed){ ctx.beginPath(); ctx.moveTo(ed.a.x,ed.a.y); ctx.lineTo(ed.b.x,ed.b.y); ctx.stroke(); });
        ctx.restore();
      }
      
      if(model.showLone && m.lonePairs && m.lonePairs.length){
        m.lonePairs.forEach(function(lp){
          var ca=atoms[lp.atom], c=projected[lp.atom];
          var dir=lp.dir, len=Math.hypot(dir[0],dir[1],dir[2])||1;
          var q=[ca.pos[0]+dir[0]/len*0.86, ca.pos[1]+dir[1]/len*0.86, ca.pos[2]+dir[2]/len*0.86];
          var rv=rotPt(q), f=d/(d-rv[2]*0.45);
          var lx=cx+rv[0]*scale*f, ly=cy-rv[1]*scale*f;
          var ang=Math.atan2(ly-c.y, lx-c.x);
          ctx.save(); ctx.translate(lx,ly); ctx.rotate(ang);
          ctx.fillStyle='rgba(167,139,250,.26)'; ctx.beginPath(); ctx.ellipse(2,0,20,11,0,0,Math.PI*2); ctx.fill();
          ctx.fillStyle='#d9ccff'; ctx.beginPath(); ctx.arc(-4,-2.2,2.6,0,Math.PI*2); ctx.arc(7,2.2,2.6,0,Math.PI*2); ctx.fill();
          ctx.restore();
        });
      }
      
      if(model.showAngle && m.angle){
        var ia=m.angle[0], ic=m.angle[1], ib=m.angle[2];
        var A=projected[ia], C=projected[ic], B=projected[ib];
        ctx.strokeStyle='rgba(167,139,250,.9)'; ctx.lineWidth=2;
        var r=Math.min(60,Math.max(28,Math.hypot(A.x-C.x,A.y-C.y)*.36));
        var a1=Math.atan2(A.y-C.y,A.x-C.x), a2=Math.atan2(B.y-C.y,B.x-C.x);
        var diff=a2-a1; while(diff>Math.PI)diff-=Math.PI*2; while(diff<-Math.PI)diff+=Math.PI*2;
        ctx.beginPath(); ctx.arc(C.x,C.y,r,a1,a1+diff,diff<0); ctx.stroke();
        var mid=a1+diff/2, lx=C.x+Math.cos(mid)*(r+16), ly=C.y+Math.sin(mid)*(r+16);
        ctx.fillStyle='#e8e1ff'; ctx.font='13px "Microsoft YaHei"'; ctx.textAlign='center';
        ctx.fillText(m.angle[3],lx,ly); ctx.textAlign='left';
        if(m.length){ ctx.fillStyle='#bfe9e2'; ctx.font='12px "Microsoft YaHei"'; ctx.fillText(m.length,14,h-16); }
      }
      
      if(model.showPolar && atoms && atoms.length){
        var pol=modelPolarInfo(m);
        if(pol && pol.arrows.length){
          pol.arrows.forEach(function(ar){
            var p=projected[ar.pos], q=projected[ar.neg];
            var dx=q.x-p.x, dy=q.y-p.y, len=Math.hypot(dx,dy)||1;
            var ux=dx/len, uy=dy/len, nx=-uy*8, ny=ux*8;
            var cfgP=ATOM[p.e], cfgQ=ATOM[q.e];
            var rp=Math.max(4,frontR(p,cfgP)), rq=Math.max(4,frontR(q,cfgQ));
            var sx=p.x+ux*(rp+4)+nx, sy=p.y+uy*(rp+4)+ny, ex=q.x-ux*(rq+6)+nx, ey=q.y-uy*(rq+6)+ny;
            if(Math.hypot(ex-sx,ey-sy)<9) return;
            ctx.strokeStyle='rgba(255,207,122,.92)'; ctx.fillStyle='rgba(255,207,122,.95)'; ctx.lineWidth=1.8;
            ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(ex,ey); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(ex,ey); ctx.lineTo(ex-ux*7-uy*3.6,ey-uy*7+ux*3.6); ctx.lineTo(ex-ux*7+uy*3.6,ey-uy*7-ux*3.6); ctx.closePath(); ctx.fill();
          });
        }
        if(pol){
          Object.keys(pol.score).forEach(function(i){
            var idx=Number(i), s=pol.score[i], p=projected[idx], cfg=ATOM[p.e];
            var rad=frontR(p,cfg);
            var txt=s>0?'δ−':'δ+', ly=p.y-rad-10;
            ctx.font='bold 12px Consolas,"Microsoft YaHei"'; var tw=ctx.measureText(txt).width+9;
            ctx.fillStyle='rgba(10,14,20,.84)'; ctx.beginPath(); ctx.roundRect(p.x-tw/2,ly-11,tw,15,5); ctx.fill();
            ctx.fillStyle=s>0?'#7fd3ff':'#ffb86b'; ctx.textAlign='center'; ctx.fillText(txt,p.x,ly);
          });
          ctx.fillStyle='rgba(255,207,122,.88)'; ctx.font='11px "Microsoft YaHei"'; ctx.textAlign='left';
          ctx.fillText(pol.arrows.length?'δ− 电子对偏向电负性大的原子 · 箭头指向 δ−':'非极性键：共用电子对不偏移',14,38);
        }
      }
      
      ctx.fillStyle='rgba(139,155,176,.8)'; ctx.font='12px "Microsoft YaHei"';
      ctx.fillText('拖动旋转 · 滚轮缩放 · 当前：'+m.name+' · '+REP_INFO[mode].short,14,20);
      if(isCrystal && mode!=='lewis'){
        ctx.fillStyle='rgba(156,222,255,.86)';
        ctx.fillText(ck==='nacl'?'配位数 6 : 6 · 晶胞 a ≈ 564 pm · Na⁺—Cl⁻ d ≈ 282 pm':'配位数 4 · 晶胞 a ≈ 357 pm · C—C d ≈ 154 pm',14,38);
      }
    }
    function shade(hex,p){
      var n=parseInt(hex.slice(1),16), r=(n>>16)+p, g=((n>>8)&255)+p, b=(n&255)+p;
      r=Math.max(0,Math.min(255,r)); g=Math.max(0,Math.min(255,g)); b=Math.max(0,Math.min(255,b));
      return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
    }
    function spinLoop(){
      if(!model.spin) return;
      model.ry+=0.008; drawModel(); model.raf=requestAnimationFrame(spinLoop);
    }
    function bioLoop(ts){
      var mk=models[model.key];
      if(!mk || !mk.custom || (mk.group!=='bio' && !mk.animated) || !$('#view-model').classList.contains('on') || document.hidden){
        model.bioRaf=0; model._bt=0; model._dt=0; return;
      }
      if(!model._bt) model._bt=ts;
      var ms=Math.min(80,Math.max(0,ts-model._bt)); model._bt=ts;
      model._dt=ms/1000;
      model.t=(model.t||0)+model._dt;
      drawModel();
      model.bioRaf=requestAnimationFrame(bioLoop);
    }
    $('#modelGroups').addEventListener('click',function(e){
      var b=e.target.closest('.model-chip'); if(!b) return;
      model.group=b.dataset.group;
      $$('#modelGroups .model-chip').forEach(function(x){x.classList.toggle('on',x===b);});
      var keys=visibleModels();
      if(keys.indexOf(model.key)<0) setModel(keys[0]); else renderModelChips();
    });
    $('#modelChips').addEventListener('click',function(e){
      var b=e.target.closest('.model-chip'); if(!b) return; setModel(b.dataset.key);
    });
    $('#modelRepSwitch').addEventListener('click',function(e){
      var b=e.target.closest('.rep-btn'); if(!b) return;
      var rep=b.dataset.rep, mk=models[model.key];
      if(!REP_INFO[rep] || rep===model.mode) return;
      if(rep==='lewis' && !mk.lewis) return;
      model.mode=rep;
      syncRepUI();
      drawModel();
    });
    if($('#modelScopeSwitch')) $('#modelScopeSwitch').addEventListener('click',function(e){
      var b=e.target.closest('.rep-btn'); if(!b) return;
      if(b.dataset.scope===model.scope) return;
      setScope(b.dataset.scope);
    });
    if($('#modelScopeZoom')) $('#modelScopeZoom').addEventListener('click',function(){
      if(!activeScope()) return;
      model.scopeZoom=(model.scopeZoom||1)>1.01?1:1.6;
      clampScopePan(); syncScopeUI(); drawModel();
    });
    $('#lewisStyleSwitch').addEventListener('click',function(e){
      var b=e.target.closest('.btn[data-lewis]'); if(!b) return;
      model.lewisStyle=b.dataset.lewis==='line'?'line':'dot';
      syncRepUI(); drawModel();
    });
    if($('#naclCellToggle')) $('#naclCellToggle').addEventListener('click',function(){
      model.cellFrame=!(model.cellFrame!==false);
      syncCrystalUI(); drawModel();
    });
    if($('#naclOctaToggle')) $('#naclOctaToggle').addEventListener('click',function(){
      model.octa=!model.octa;
      syncCrystalUI(); drawModel();
    });
    $('#modelAngle').addEventListener('click',function(){
      model.showAngle=!model.showAngle;
      $('#modelAngle').textContent=model.showAngle?'隐藏键角/键长':'显示键角/键长';
      drawModel();
    });
    $('#modelLone').addEventListener('click',function(){
      model.showLone=!model.showLone;
      $('#modelLone').textContent=model.showLone?'隐藏孤对电子':'显示孤对电子';
      drawModel();
    });
    if($('#modelPolar')) $('#modelPolar').addEventListener('click',function(){
      model.showPolar=!model.showPolar;
      $('#modelPolar').textContent=model.showPolar?'隐藏电荷偏移':'显示电荷偏移';
      drawModel();
    });
    $('#modelSpin').addEventListener('click',function(){
      model.spin=!model.spin;
      $('#modelSpin').classList.toggle('primary',model.spin);
      if(model.spin) spinLoop(); else cancelAnimationFrame(model.raf);
    });
    $('#modelZoom').addEventListener('input',function(e){ model.zoom=parseFloat(e.target.value); drawModel(); });
    function resetView(){
      var mk=models[model.key];
      if(activeScope()){
        model.scopeZoom=1; model.scopePick=null; model.scopePanX=0; model.scopePanY=0;
        syncScopeUI(); drawModel(); return;
      }
      if(mk.probe){
        model.srx=mk.srx!==undefined?mk.srx:0; model.sry=mk.sry!==undefined?mk.sry:0;
      }else{
        model.rx=-.38; model.ry=.55;
      }
      model.zoom=1; $('#modelZoom').value='1'; drawModel();
    }
    $('#modelReset').addEventListener('click',function(){
      var mk=models[model.key];
      if(mk.params&&mk.params.length){
        (mk.params||[]).forEach(function(p){ model.params[p.key]=p.value; });
        var phEl=$('#modelParams');
        (mk.params||[]).forEach(function(p){ var el=phEl.querySelector('[data-pkey="'+p.key+'"]'); if(el){ if(p.type==='check') el.checked=!!p.value; else el.value=p.value; var o=phEl.querySelector('[data-pout="'+p.key+'"]'); if(o) o.textContent=fmtParam(p,p.value); } });
        if(mk.probe) model.probe=mk.probe.slice();
        if(mk.custom==='kinetic') model._kin=null;
        resetView(); drawModel(); return;
      }
      resetView();
    });
    mCanvas.addEventListener('dblclick',function(){ resetView(); });
    document.addEventListener('keydown',function(e){
      var tg=e.target&&e.target.tagName?e.target.tagName:'';
      if(/INPUT|TEXTAREA|SELECT/.test(tg)) return;
      if(/BUTTON|A/.test(tg) && !(e.key>='1' && e.key<='5')) return;
      if($('#view-model').style.display==='none' || $('#modelView').style.display==='none') return;
      var mk=models[model.key], step=0.09, handled=true;
      if((e.key==='v'||e.key==='V') && scopeModelInfo()){ cycleScope(); e.preventDefault(); return; }
      if(activeScope()){
        var sp=18;
        if(e.key==='ArrowLeft') model.scopePanX=(model.scopePanX||0)-sp;
        else if(e.key==='ArrowRight') model.scopePanX=(model.scopePanX||0)+sp;
        else if(e.key==='ArrowUp') model.scopePanY=(model.scopePanY||0)-sp;
        else if(e.key==='ArrowDown') model.scopePanY=(model.scopePanY||0)+sp;
        else if(e.key==='+'||e.key==='='){ model.scopeZoom=Math.min(1.8,(model.scopeZoom||1)+.08); syncScopeUI(); }
        else if(e.key==='-'||e.key==='_'){ model.scopeZoom=Math.max(.8,(model.scopeZoom||1)-.08); syncScopeUI(); }
        else if(e.key==='r'||e.key==='R'){ resetView(); e.preventDefault(); return; }
        else if(e.key==='Escape'){ model.scopePick=null; syncScopeUI(); }
        else handled=false;
        if(handled){ clampScopePan(); e.preventDefault(); drawModel(); }
        return;
      }
      if(e.key==='ArrowLeft'){ if(mk.probe||mk.custom) model.sry-=step; else model.ry-=step; }
      else if(e.key==='ArrowRight'){ if(mk.probe||mk.custom) model.sry+=step; else model.ry+=step; }
      else if(e.key==='ArrowUp'){ if(mk.probe||mk.custom) model.srx=Math.max(-1.15,Math.min(1.15,model.srx-step)); else model.rx=Math.max(-1.3,Math.min(1.3,model.rx-step)); }
      else if(e.key==='ArrowDown'){ if(mk.probe||mk.custom) model.srx=Math.max(-1.15,Math.min(1.15,model.srx+step)); else model.rx=Math.max(-1.3,Math.min(1.3,model.rx+step)); }
      else if(e.key==='+'||e.key==='='){ model.zoom=Math.min(1.9,model.zoom+0.08); $('#modelZoom').value=String(model.zoom); }
      else if(e.key==='-'||e.key==='_'){ model.zoom=Math.max(.55,model.zoom-0.08); $('#modelZoom').value=String(model.zoom); }
      else if(e.key===' '){ $('#modelSpin').click(); }
      else if(e.key==='r'||e.key==='R'){ resetView(); }
      else if(e.key>='1' && e.key<='5'){
        if(!mk.custom){
          var reps=['ball','space','stick','overlay','lewis'];
          var nextRep=reps[Number(e.key)-1];
          if(nextRep && nextRep!==model.mode && (nextRep!=='lewis' || mk.lewis)){ model.mode=nextRep; syncRepUI(); }
        }
      }
      else { handled=false; }
      if(handled){ e.preventDefault(); if(e.key!==' ' && e.key!=='r' && e.key!=='R') drawModel(); }
    });
    $('#modelParams').addEventListener('input',function(e){
      var el=e.target, k=el.dataset?el.dataset.pkey:null; if(!k) return;
      var p=(models[model.key].params||[]).filter(function(x){ return x.key===k; })[0]; if(!p) return;
      model.params[k]=p.type==='check'?el.checked:parseFloat(el.value);
      if(p.type!=='check'){ var o=this.querySelector('[data-pout="'+k+'"]'); if(o) o.textContent=fmtParam(p,model.params[k]); }
      drawModel();
    });
    function setProbeFromEvent(e){
      var m=models[model.key]; if(!m.probe) return;
      var w=model._w||mCanvas.clientWidth, h=model._h||mCanvas.clientHeight;
      var rect=mCanvas.getBoundingClientRect();
      var sx=(e.clientX-rect.left)/rect.width*w, sy=(e.clientY-rect.top)/rect.height*h;
      var g=sceneGeom(w,h), p=model.probe, eps=0.02;
      var p0=g.proj(p[0],p[1],0), px1=g.proj(p[0]+eps,p[1],0), py1=g.proj(p[0],p[1]+eps,0);
      var a=(px1.x-p0.x)/eps, b=(py1.x-p0.x)/eps, c=-(px1.y-p0.y)/eps, d=-(py1.y-p0.y)/eps;
      var det=a*d-b*c; if(Math.abs(det)<1e-6) return;
      var dx=sx-p0.x, dy=sy-p0.y;
      var nx=p[0]+(dx*d-b*dy)/det, ny=p[1]+(a*dy-dx*c)/det;
      if(m.custom==='efield'){
        var r=Math.hypot(nx,ny);
        if(r<0.12){ if(r<1e-4){ nx=0.12; ny=0; } else { nx=nx/r*0.12; ny=ny/r*0.12; } }
        else if(r>1.05){ nx=nx/r*1.05; ny=ny/r*1.05; }
      } else {
        nx=Math.max(-1.0,Math.min(1.0,nx)); ny=Math.max(-0.72,Math.min(0.72,ny));
      }
      model.probe=[nx,ny]; drawModel();
    }
    var ptrs={}, pinch=null;
    mCanvas.style.touchAction='none';
    function ptrList(){ return Object.keys(ptrs).map(function(k){ return ptrs[k]; }); }
    function ptrDist(){ var a=ptrList(); return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y); }
    function capture(e){ try{ mCanvas.setPointerCapture(e.pointerId); }catch(err){} }
    mCanvas.addEventListener('pointerdown',function(e){
      ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
      var nPtr=Object.keys(ptrs).length;
      model._down = nPtr===1 ? {x:e.clientX,y:e.clientY,id:e.pointerId} : null;
      if(e.pointerType==='touch' && nPtr===2){
        model.drag=false; model.pDrag=false; mCanvas.classList.remove('drag');
        pinch={d:Math.max(1,ptrDist()),z:activeScope()?(model.scopeZoom||1):model.zoom,cx:(ptrs[Object.keys(ptrs)[0]].x+ptrs[Object.keys(ptrs)[1]].x)/2,cy:(ptrs[Object.keys(ptrs)[0]].y+ptrs[Object.keys(ptrs)[1]].y)/2};
        capture(e); e.preventDefault(); return;
      }
      if(pinch) return;
      var mk=models[model.key];
      if(mk.probe){
        var rect=mCanvas.getBoundingClientRect(), w=model._w||mCanvas.clientWidth, h=model._h||mCanvas.clientHeight;
        var sx=(e.clientX-rect.left)/rect.width*w, sy=(e.clientY-rect.top)/rect.height*h;
        var pp=(mCanvas.dataset.probe||'').split(',').map(Number);
        if(pp.length===2 && isFinite(pp[0]) && Math.hypot(sx-pp[0],sy-pp[1])<24){
          model.pDrag=true; capture(e); setProbeFromEvent(e); return;
        }
      }
      model.drag=true; model.lx=e.clientX; model.ly=e.clientY; mCanvas.classList.add('drag'); capture(e);
    });
    mCanvas.addEventListener('pointermove',function(e){
      if(ptrs[e.pointerId]) ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
      if(pinch && Object.keys(ptrs).length>=2){
        var d=Math.max(1,ptrDist());
        if(activeScope()){
          model.scopeZoom=Math.max(.8,Math.min(1.8,pinch.z*(d/pinch.d)));
          clampScopePan(); syncScopeUI();
        }else{
          model.zoom=Math.max(.55,Math.min(1.9,pinch.z*(d/pinch.d)));
          $('#modelZoom').value=String(model.zoom);
        }
        drawModel(); e.preventDefault(); return;
      }
      if(activeScope()){
        if(model.drag){
          var rectD=mCanvas.getBoundingClientRect(), cwD=model._w||mCanvas.clientWidth, chD=model._h||mCanvas.clientHeight;
          var kx=cwD/(rectD.width||1), ky=chD/(rectD.height||1);
          model.scopePanX=(model.scopePanX||0)+(e.clientX-model.lx)*kx;
          model.scopePanY=(model.scopePanY||0)+(e.clientY-model.ly)*ky;
          model.lx=e.clientX; model.ly=e.clientY; clampScopePan(); drawModel(); return;
        }
        var rectH=mCanvas.getBoundingClientRect(), cwH=model._w||mCanvas.clientWidth, chH=model._h||mCanvas.clientHeight;
        var hx=(e.clientX-rectH.left)/(rectH.width||1)*cwH, hy=(e.clientY-rectH.top)/(rectH.height||1)*chH;
        var hov=window.LabScope.hit(model.scope,hx,hy,cwH,chH,model.scopeZoom||1,model.scopePanX||0,model.scopePanY||0);
        mCanvas.style.cursor=hov?'pointer':'grab';
        return;
      }
      if(model.pDrag){ setProbeFromEvent(e); return; }
      if(!model.drag) return;
      if(models[model.key].probe || models[model.key].custom){
        model.sry+=(e.clientX-model.lx)*0.009;
        model.srx+=(e.clientY-model.ly)*0.009;
        model.srx=Math.max(-1.15,Math.min(1.15,model.srx));
        model.lx=e.clientX; model.ly=e.clientY; drawModel(); return;
      }
      model.ry+=(e.clientX-model.lx)*0.009;
      model.rx+=(e.clientY-model.ly)*0.009;
      model.rx=Math.max(-1.3,Math.min(1.3,model.rx));
      model.lx=e.clientX; model.ly=e.clientY; drawModel();
    });
    function releasePtr(e){
      var wasSingle=Object.keys(ptrs).length===1;
      delete ptrs[e.pointerId];
      if(Object.keys(ptrs).length<2) pinch=null;
      model.drag=false; model.pDrag=false; mCanvas.classList.remove('drag');
      var mk=models[model.key], down=model._down;
      if(wasSingle && e.type==='pointerup' && activeScope() && down && down.id===e.pointerId && !pinch && Math.hypot(e.clientX-down.x,e.clientY-down.y)<6){
        var rectS=mCanvas.getBoundingClientRect(), cwS=model._w||mCanvas.clientWidth, chS=model._h||mCanvas.clientHeight;
        var xs=((e.clientX-rectS.left)/(rectS.width||1))*cwS, ys=((e.clientY-rectS.top)/(rectS.height||1))*chS;
        model.scopePick=window.LabScope.hit(model.scope,xs,ys,cwS,chS,model.scopeZoom||1,model.scopePanX||0,model.scopePanY||0)||null;
        syncScopeUI(); drawModel();
      }
      if(wasSingle && e.type==='pointerup' && crystalKind(model.key) && down && down.id===e.pointerId && !pinch && model._screen && Math.hypot(e.clientX-down.x,e.clientY-down.y)<6){
        var rect=mCanvas.getBoundingClientRect(), cw=model._w||mCanvas.clientWidth, ch=model._h||mCanvas.clientHeight;
        var sx=((e.clientX-rect.left)/rect.width)*cw, sy=((e.clientY-rect.top)/rect.height)*ch;
        var hit=null, bestScore=Infinity, bestZ=-Infinity;
        model._screen.forEach(function(s,i){
          var dd=Math.hypot(sx-s.x,sy-s.y);
          var score=dd/s.r;
          if(dd<=s.r && (score<bestScore-0.002 || (Math.abs(score-bestScore)<=0.002 && s.z>bestZ))){ hit=i; bestScore=score; bestZ=s.z; }
        });
        model.picked=hit;
        updateCrystalPick(); drawModel();
      }
      model._down=null;
    }
    mCanvas.addEventListener('pointerup',releasePtr);
    mCanvas.addEventListener('pointercancel',releasePtr);
    mCanvas.addEventListener('pointerleave',function(){ if(!model.drag && activeScope()) mCanvas.style.cursor=''; });
    mCanvas.addEventListener('wheel',function(e){
      e.preventDefault();
      if(activeScope()){
        model.scopeZoom=Math.max(.8,Math.min(1.8,(model.scopeZoom||1)-e.deltaY*0.0012));
        clampScopePan(); syncScopeUI(); drawModel(); return;
      }
      model.zoom=Math.max(.55,Math.min(1.9,model.zoom - e.deltaY*0.0012));
      $('#modelZoom').value=String(model.zoom); drawModel();
    },{passive:false});
    renderModelChips();
    syncModelInfo();
    drawModel();
    function selectModelFromHash(){
      var k=(location.hash||'').replace(/^#/,'').split('@')[0];
      if(!k || !models[k]) return;
      if(model.group!=='all' && models[k].group!==model.group){
        model.group='all';
        $$('#modelGroups .model-chip').forEach(function(x){ x.classList.toggle('on',x.dataset.group==='all'); });
        renderModelChips();
      }
      if(k!==model.key) setModel(k);
    }
    window.ModelSelect=function(k){
      if(!models[k]) return false;
      if(model.group!=='all' && models[k].group!==model.group){
        model.group='all';
        $$('#modelGroups .model-chip').forEach(function(x){ x.classList.toggle('on',x.dataset.group==='all'); });
      }
      setModel(k);
      return true;
    };
    selectModelFromHash();
    window.addEventListener('hashchange',selectModelFromHash);
    if($('#modelInfo')) $('#modelInfo').addEventListener('click',function(e){
      var b=e.target.closest('.el-link'); if(b && window.ModelPeriodic) window.ModelPeriodic.open(b.dataset.el);
    });
    if($('#modelSave')) $('#modelSave').addEventListener('click',function(){
      var m=models[model.key];
      LabNotebook.add({lab:'模型',experiment:m.name,summary:m.kind+'；'+(m.geometry||'')+'；'+(m.polarity||'')+'；键角 '+(m.angle?m.angle[3]:'—')+'；'+(m.length||'')});
    });
  }

  LabNotebook.init();
  LabBase.init();
  LabPalette.init();
  try{ if(window.parent!==window) window.parent.postMessage({type:'lab-prototype-ready',version:'0.2.0'},'*'); }catch(e){}
})();
})();
