(function(){
  'use strict';
  var Store=window.LabV2.store;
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
      function embedded(){ return window.parent!==window; }
      function currentSubject(){
        var f=pageFile(), h=location.hash||'';
        if(/^物理演示/.test(f)) return 'WL';
        if(/^化学演示/.test(f)) return 'HX';
        if(/^生物演示/.test(f)) return 'SW';
        if(/^数学演示/.test(f)) return 'SX';
        if(/^全真实验室/.test(f)) return h==='#bio'?'SW':(h==='#phy'?'WL':'HX');
        var m=/^#(WL|HX|SW)-/.exec(h)||/^#exp-(WL|HX|SW)-/.exec(h);
        if(m) return m[1];
        var d=document.getElementById('catDialog');
        var t=d&&d.querySelector('.m-meta .sub-tag');
        if(t){ var c=/s-(WL|HX|SW)/.exec(t.className||''); if(c) return c[1]; }
        return '';
      }
      function openWorkbenchConnect(){
        if(!embedded()) return;
        try{ window.parent.postMessage({type:'wb-connect',subject:currentSubject()},'*'); }catch(e){}
      }
      function expCount(){
        var c=window.LAB_MANIFEST&&window.LAB_MANIFEST.counts;
        return (c&&((c.demo&&c.demo.labs)||c.experiments))||'';
      }
      function buildItems(){
        items=[]; byId={};
        function add(it){ items.push(it); byId[it.id]=it; }
        var n=expCount(), nText=n?n+' 个':'全部';
        var pages=[
          ['演示总台.html','演示总台','总台 · 物理 / 化学 / 生物 / 数学 / 模型 / 全真实验 / 实验目录入口','总台 首页 导航 入口 home'],
          ['分步演示.html','分步演示',nText+'高中实验全量分步演示播放器 · 现象 / 原理 / 考点同步','分步演示 播放器 全量 动画 '+n+' 实验'],
          ['物理演示.html','物理演示','斜面小车 · 弹簧形变 · 平抛运动 · 电路欧姆定律 · 题图转模拟','物理 斜面 弹簧 平抛 电路 欧姆定律 题图转模拟 受力分析 力学 题图 动作口令 滑轮 抛体'],
          ['化学演示.html','化学演示','溶液混合演示 · 配制溶液 · 中和滴定 · 制取 CO₂ · 配平天平 · 限量反应','化学 溶液 配制 滴定 二氧化碳 配平 限量'],
          ['生物演示.html','生物演示','高倍显微镜 · 质壁分离与复原 · 细胞呼吸 · 色素提取与分离','生物 显微镜 质壁分离 复原 呼吸 色素 层析'],
          ['数学演示.html','数学演示','函数图像与变换 · 单位圆与三角函数 · 平面向量与数量积 · 椭圆定义与离心率 · 数列与求和 · 导数与单调性 · 二项分布与概率 · 立体几何与 2.5D 投影 · 频率分布直方图与数字特征 · 双曲线与渐近线 · 抛物线与焦点准线 · 正态分布与 3σ 原则 · 线性回归与最小二乘 · 独立性检验与 2×2 列联表 · 解三角形与正余弦定理 · 计数原理与二项式定理 · 排列与组合 · 超几何分布与不放回抽样 · 条件概率与事件独立性 · 全概率公式与贝叶斯公式 · 指数函数与对数函数 · 复数与复平面 · 函数零点与二分法 · 基本不等式与均值链','数学 函数 三角 单位圆 向量 数量积 椭圆 离心率 数列 等差 等比 求和 导数 切线 单调性 极值 概率 二项分布 期望 方差 立体几何 正方体 线面角 投影 2.5D 统计 直方图 频率 组距 均值 中位数 标准差 百分位数 双曲线 渐近线 焦点 焦半径 抛物线 准线 通径 焦准距 正态分布 正态曲线 3σ 对称 标准正态 线性回归 最小二乘 散点图 回归直线 残差 相关系数 决定系数 R² 独立性检验 列联表 卡方 临界值 期望频数 显著性 解三角形 正弦定理 余弦定理 外接圆半径 面积 二项式定理 二项式系数 杨辉三角 通项 组合数 展开式 排列 组合 排列组合 排列数 组合数 阶乘 全排列 超几何分布 不放回抽样 分布列 期望 方差 最可能值 摸球 次品 总体 样本 条件概率 事件独立性 独立性 全概率 全概率公式 贝叶斯 贝叶斯公式 先验 后验 假阳性 真阳性 假阴性 真阴性 灵敏度 似然比 筛查 患病率 指数函数 对数函数 反函数 底数 定点 换底公式 单调性 定义域 复数 复平面 实部 虚部 共轭 共轭复数 模 辐角 虚数单位 旋转 伸缩 复数乘法 复数除法 复数的模 函数零点 零点 二分法 零点存在性定理 区间 精确度 近似解 基本不等式 均值不等式 算术平均 几何平均 调和平均 平方平均 均值链 取等条件 和定积最大 积定和最小 对勾函数'],
                    ['模型演示.html','模型演示','分子、晶体、生物结构与 2.5D 电场 · 拼分子 · 反应组合 · 元素周期表','模型 分子 晶体 电场 周期表 拼分子 反应'],
          ['实验目录.html','实验目录',nText+'高中教材实验卡 · 器材药品库 · 考点与易错','实验目录 实验卡 器材 药品 库'],
          ['全真实验室.html','全真实验室','真 3D 第一人称化学 / 生物 / 物理实验室 · 19 站真实场所 · 器材实操与安全引导','全真 3D 第一人称 实验室 模拟器 化学 生物 物理 真实场景 器材 安全'],
          ['演示实验室.html','演示实验室','2.5D 演示用自由实验台 · 自由选器材与试剂 · 拖拽 · 反应与读数','演示实验室 2.5D 自由 实验室 模拟器 化学 生物 物理 器材 试剂 拖拽 台面 沙盘']
        ];
        pages.forEach(function(p){
          add({ id:'page:'+p[0], cat:'page', catLabel:'页面', badge:'页', title:p[1], sub:p[2], exact:[p[0].toLowerCase(),p[1].toLowerCase()], hay:[p[1],p[2],p[3],p[0]].join(' '), run:function(){
            if(pageFile()===p[0]){ close(); window.scrollTo({top:0,behavior:'smooth'}); return; }
            go(p[0]);
          }});
        });
        if(embedded()) add({ id:'wb:connect', cat:'page', catLabel:'工作台', badge:'连', title:'连接到工作台', sub:'打开学业工作台连接面板：解行相应、专题、题库与其他工具', exact:['连接到工作台','wb-connect','工作台'], hay:'连接到工作台 连接 工作台 解行相应 专题 题库 工具 返回', run:openWorkbenchConnect });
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
        if(embedded() && topIn){
          var cb=document.createElement('button');
          cb.type='button'; cb.id='labConnectBtn'; cb.className='btn small palette-trigger';
          cb.title='打开学业工作台连接面板（Alt+L）'; cb.textContent='连接';
          cb.addEventListener('click',openWorkbenchConnect);
          trigger.parentNode.insertBefore(cb,trigger);
        }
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
          if(e.altKey && !e.ctrlKey && !e.metaKey && String(e.key||'').toLowerCase()==='l' && embedded()){
            var t=e.target;
            if(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||''))) return;
            e.preventDefault(); e.stopPropagation(); openWorkbenchConnect(); return;
          }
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
})();
