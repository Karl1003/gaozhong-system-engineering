/* math-function-family.js · 函数家族与层级（MathFunctionFamily）
   按初高中教学顺序梳理：一次函数 → 二次函数 → 反比例函数 → 幂函数 → 指数函数 → 对数函数 → 三角函数。
   纯数据 / 求值 API 可在 Node 中 require；浏览器中挂 window.MathFunctionFamily 并接管 #math-family 面板。 */
(function(root){
  'use strict';
  var VERSION = '1.0.0';

  var COLORS = {
    gold:'#f0b429', blue:'#4aa8ff', red:'#ef5d5d', green:'#39b97c', violet:'#9b7bf0', cyan:'#2ec4c9', ink:'#8fa3b8'
  };

  var CURVE_LINEAR = [
    {label:'y = 2x + 1（k>0, b=1）', expr:'y = 2x + 1', color:COLORS.gold, fn:function(x){ return 2*x+1; }, pts:[[0,1]]},
    {label:'y = 2x（正比例，b=0）', expr:'y = 2x', color:COLORS.blue, fn:function(x){ return 2*x; }, pts:[[0,0]]},
    {label:'y = −x + 2（k<0）', expr:'y = −x + 2', color:COLORS.red, fn:function(x){ return -x+2; }, pts:[[0,2],[2,0]]}
  ];
  var CURVE_QUAD = [
    {label:'y = x²（a>0）', expr:'y = x²', color:COLORS.gold, fn:function(x){ return x*x; }, pts:[[0,0]]},
    {label:'y = −0.5x² + 2（a<0）', expr:'y = −0.5x² + 2', color:COLORS.blue, fn:function(x){ return -0.5*x*x+2; }, pts:[[0,2]]},
    {label:'y = (x − 1)²（平移）', expr:'y = (x − 1)²', color:COLORS.green, fn:function(x){ return (x-1)*(x-1); }, pts:[[1,0]]}
  ];
  var CURVE_INVERSE = [
    {label:'y = 2 / x（k>0）', expr:'y = 2 / x', color:COLORS.gold, fn:function(x){ return x===0?NaN:2/x; }, domain:function(x){ return x!==0; }},
    {label:'y = −1 / x（k<0）', expr:'y = −1 / x', color:COLORS.blue, fn:function(x){ return x===0?NaN:-1/x; }, domain:function(x){ return x!==0; }},
    {label:'y = 4 / x', expr:'y = 4 / x', color:COLORS.green, fn:function(x){ return x===0?NaN:4/x; }, domain:function(x){ return x!==0; }}
  ];
  var CURVE_POWER = [
    {label:'y = x²（α=2）', expr:'y = x²', color:COLORS.gold, fn:function(x){ return x*x; }, pts:[[1,1]]},
    {label:'y = x³（α=3）', expr:'y = x³', color:COLORS.blue, fn:function(x){ return x*x*x; }, pts:[[1,1]]},
    {label:'y = √x（α=1/2）', expr:'y = √x', color:COLORS.green, fn:function(x){ return x<0?NaN:Math.sqrt(x); }, domain:function(x){ return x>=0; }, pts:[[1,1]]},
    {label:'y = 1 / x（α=−1）', expr:'y = 1 / x', color:COLORS.red, fn:function(x){ return x===0?NaN:1/x; }, domain:function(x){ return x!==0; }, pts:[[1,1]]}
  ];
  var CURVE_EXP = [
    {label:'y = 2ˣ（a>1，增）', expr:'y = 2^x', color:COLORS.gold, fn:function(x){ return Math.pow(2,x); }, pts:[[0,1]]},
    {label:'y = (1/2)ˣ（0<a<1，减）', expr:'y = (1/2)^x', color:COLORS.blue, fn:function(x){ return Math.pow(0.5,x); }, pts:[[0,1]]}
  ];
  var CURVE_LOG = [
    {label:'y = log₂x（a>1，增）', expr:'y = log_2 x', color:COLORS.gold, fn:function(x){ return x<=0?NaN:Math.log(x)/Math.LN2; }, domain:function(x){ return x>0; }, pts:[[1,0]]},
    {label:'y = log₁/₂x（0<a<1，减）', expr:'y = log_(1/2) x', color:COLORS.blue, fn:function(x){ return x<=0?NaN:Math.log(x)/Math.log(0.5); }, domain:function(x){ return x>0; }, pts:[[1,0]]}
  ];
  var CURVE_TRIG = [
    {label:'y = sin x（周期 2π，奇）', expr:'y = sin x', color:COLORS.gold, fn:function(x){ return Math.sin(x); }, pts:[[0,0]]},
    {label:'y = cos x（周期 2π，偶）', expr:'y = cos x', color:COLORS.blue, fn:function(x){ return Math.cos(x); }, pts:[[0,1]]},
    {label:'y = tan x（周期 π，奇）', expr:'y = tan x', color:COLORS.red, fn:function(x){ return Math.abs(Math.cos(x))<1e-4?NaN:Math.tan(x); }, domain:function(x){ return Math.abs(Math.cos(x))>=1e-4; }}
  ];

  var ORDER = ['linear','quadratic','inverse','power','exponential','logarithmic','trigonometric'];

  var FAMILIES = {
    linear:{
      id:'linear', order:1, name:'一次函数', en:'linear function', stage:'初中', grade:'八年级下册',
      form:'y = kx + b（k ≠ 0）', pill:'k ≠ 0 · 直线',
      special:'b = 0 时退化为正比例函数 y = kx（图象过原点）；k 是斜率，b 是 y 轴截距。',
      domain:'R（全体实数）', range:'R', monotonic:'k > 0：在 R 上单调递增；k < 0：在 R 上单调递减',
      parity:'b = 0 时是奇函数；b ≠ 0 时非奇非偶', periodic:'无（非周期）',
      keyPoint:'与 y 轴交于 (0, b)；与 x 轴交于 (−b/k, 0)',
      asym:'无渐近线', shape:'图象是一条直线；|k| 越大越陡，b 决定上下平移',
      caution:'k ≠ 0；b 是纵截距不是横截距；平移时“左加右减”只作用于 x',
      curves:CURVE_LINEAR,
      caption:'图 · 一次函数族：三条典型直线展示 k>0、k<0 与正比例（b=0）三种情形；网格每格 1 单位。'
    },
    quadratic:{
      id:'quadratic', order:2, name:'二次函数', en:'quadratic function', stage:'初中', grade:'九年级上册（高中必修一深化）',
      form:'y = ax² + bx + c（a ≠ 0）', pill:'a ≠ 0 · 抛物线',
      special:'配方得顶点式 y = a(x − h)² + k，顶点 (h, k)，对称轴 x = h；a 决定开口方向与开口大小。',
      domain:'R', range:'a > 0：[k, +∞)；a < 0：(−∞, k]', monotonic:'a > 0：在 (−∞, h] 减、[h, +∞) 增；a < 0 相反',
      parity:'无一次项且 c=0（y=ax²）时为偶函数；一般非奇非偶', periodic:'无（非周期）',
      keyPoint:'顶点 (h, k)；与 y 轴交于 (0, c)；判别式 Δ = b² − 4ac 定实数根个数',
      asym:'无渐近线', shape:'抛物线；a>0 开口向上，a<0 开口向下',
      caution:'a ≠ 0；Δ>0 两不等实根、Δ=0 两相等实根、Δ<0 无实根；单调区间不能写成并集',
      curves:CURVE_QUAD,
      caption:'图 · 二次函数族：开口向上、开口向下与顶点平移三种典型抛物线；网格每格 1 单位。'
    },
    inverse:{
      id:'inverse', order:3, name:'反比例函数', en:'inverse proportional function', stage:'初中', grade:'九年级下册',
      form:'y = k / x（k ≠ 0）', pill:'k ≠ 0 · 双曲线',
      special:'也可写成 y = k·x⁻¹，因此它是幂函数 α = −1 的情形，是初中与高中幂函数的直接接口。',
      domain:'{x | x ≠ 0}', range:'{y | y ≠ 0}', monotonic:'k > 0：在每个象限内递减；k < 0：在每个象限内递增',
      parity:'奇函数（图象关于原点中心对称）', periodic:'无（非周期）',
      keyPoint:'图象关于原点对称；不过原点，与坐标轴无交点',
      asym:'渐近线 x = 0（y 轴）与 y = 0（x 轴）', shape:'双曲线，两支分别位于一、三象限（k>0）或二、四象限（k<0）',
      caution:'k ≠ 0；不能说在整个定义域上单调，只能分象限说；渐近线不是图象的一部分',
      curves:CURVE_INVERSE,
      caption:'图 · 反比例函数族：两支双曲线以坐标轴为渐近线；k>0 在一、三象限，k<0 在二、四象限。'
    },
    power:{
      id:'power', order:4, name:'幂函数', en:'power function', stage:'高中', grade:'必修第一册',
      form:'y = x^α（α 为常数）', pill:'α 常数 · 幂函数',
      special:'α = 1、2、3、1/2、−1 时分别对应正比例、二次、三次、算术平方根与反比例（k=1）。',
      domain:'随 α 而变：α>0 时含 0；α<0 时 x≠0；α=1/2 时 x≥0', range:'随 α 而变（如 α=2 为 [0,+∞)，α=3 为 R，α=−1 为 {y|y≠0}）',
      monotonic:'α>0：在 (0,+∞) 上递增；α<0：在 (0,+∞) 上递减', parity:'随 α 而变：α 为整数时看奇偶；α=1/2 非奇非偶',
      periodic:'无（非周期）', keyPoint:'所有幂函数在 (0,+∞) 上都有定义，且都经过定点 (1, 1)',
      asym:'α<0 时有坐标轴渐近线；α>0 时无', shape:'α>1 增长越来越快；0<α<1 增长越来越慢；α<0 为双曲线型',
      caution:'幂函数要求“底数是自变量、指数是常数”，y = 2ˣ 是指数函数不是幂函数；α=0 时 y=1（x≠0）是常数函数',
      curves:CURVE_POWER,
      caption:'图 · 幂函数族：α=2、3、1/2、−1 四种典型图像都过 (1,1)，但定义域、值域与单调性随 α 改变。'
    },
    exponential:{
      id:'exponential', order:5, name:'指数函数', en:'exponential function', stage:'高中', grade:'必修第一册',
      form:'y = aˣ（a > 0，a ≠ 1）', pill:'a>0, a≠1 · 爆炸/衰减',
      special:'a > 1 时增长，0 < a < 1 时衰减；图象都过定点 (0, 1)，且以 x 轴为渐近线。',
      domain:'R', range:'(0, +∞)', monotonic:'a > 1：在 R 上递增；0 < a < 1：在 R 上递减',
      parity:'非奇非偶', periodic:'无（非周期）',
      keyPoint:'过定点 (0, 1)；y 值恒正；x 轴 y=0 是水平渐近线',
      asym:'渐近线 y = 0（x 轴）', shape:'a>1 从左贴近 x 轴、向右爆炸增长；0<a<1 反之',
      caution:'底数 a 必须 >0 且 ≠1；a<0 或 a=1 不算指数函数；注意与幂函数 y=x^α 区分',
      curves:CURVE_EXP,
      caption:'图 · 指数函数族：a>1 与 0<a<1 的两种典型 exponential 曲线，均过 (0,1) 并以 x 轴为渐近线。',
      pairWith:'logarithmic'
    },
    logarithmic:{
      id:'logarithmic', order:6, name:'对数函数', en:'logarithmic function', stage:'高中', grade:'必修第一册',
      form:'y = log_a x（a > 0，a ≠ 1）', pill:'a>0, a≠1 · 反函数',
      special:'指数函数 y = aˣ 的反函数；两者图象关于直线 y = x 对称，定义域与值域互换。',
      domain:'(0, +∞)', range:'R', monotonic:'a > 1：在 (0, +∞) 上递增；0 < a < 1：在 (0, +∞) 上递减',
      parity:'非奇非偶', periodic:'无（非周期）',
      keyPoint:'过定点 (1, 0)；真数 x 必须 > 0；y 轴 x=0 是垂直渐近线',
      asym:'渐近线 x = 0（y 轴）', shape:'a>1 从左下上升、增长越来越慢；0<a<1 从左上下降',
      caution:'定义域 x>0 是易错点；底数 a>0 且 ≠1；log_a 1 = 0，log_a a = 1',
      curves:CURVE_LOG,
      caption:'图 · 对数函数族：a>1 与 0<a<1 的两种典型曲线，均过 (1,0) 并以 y 轴为渐近线。',
      pairWith:'exponential'
    },
    trigonometric:{
      id:'trigonometric', order:7, name:'三角函数', en:'trigonometric functions', stage:'高中', grade:'必修第一册',
      form:'y = sin x，y = cos x，y = tan x', pill:'单位圆 · 周期函数',
      special:'sin x、cos x 的周期为 2π，tan x 的周期为 π；sin 与 cos 图象相差 π/2 的相位（cos x = sin(x + π/2)）。',
      domain:'sin/cos：R；tan：{x | x ≠ π/2 + kπ, k∈Z}', range:'sin/cos：[−1, 1]；tan：R',
      monotonic:'sin/cos 在一个周期内先增后减；tan 在每个区间 (−π/2+kπ, π/2+kπ) 内递增',
      parity:'sin、tan 是奇函数；cos 是偶函数', periodic:'sin/cos：最小正周期 2π；tan：最小正周期 π',
      keyPoint:'sin 过 (0,0)，cos 过 (0,1)；tan 在 x = π/2 + kπ 处无定义',
      asym:'tan 有垂直渐近线 x = π/2 + kπ', shape:'波浪线（正弦型）/ 周期重复；tan 在每个周期内单调上升',
      caution:'三角函数不是单射，所以没有全局反函数；求单调区间要写 k∈Z；tan 的定义域限制',
      curves:CURVE_TRIG,
      caption:'图 · 三角函数族：sin、cos 的 2π 周期波浪线与 tan 的 π 周期分支；网格每格 1 单位。'
    }
  };

  var STAGES = [
    {id:'junior', title:'初中奠基', sub:'从变量关系到直线、抛物线、双曲线', ids:['linear','quadratic','inverse']},
    {id:'senior', title:'高中必修一', sub:'幂函数 → 指数 → 对数 → 三角函数，用性质统一研究', ids:['power','exponential','logarithmic','trigonometric']}
  ];

  var RELATIONS = [
    {id:'r1', from:'linear', to:'quadratic', title:'一次函数 → 二次函数',
      text:'二次函数 y = ax² + bx + c 在 a = 0 时退化为一次函数（或常数函数）；a ≠ 0 才保留二次项。二次函数 y = ax² 是幂函数 y = x² 的伸缩结果。'},
    {id:'r2', from:'quadratic', to:'power', title:'二次函数 ↔ 幂函数',
      text:'二次函数是幂函数 α = 2 经平移、伸缩得到的函数族；幂函数把指数推广到任意常数 α，统一解释 y = x、y = x²、y = x³、y = √x、y = 1/x。'},
    {id:'r3', from:'inverse', to:'power', title:'反比例函数 ↔ 幂函数',
      text:'反比例函数 y = k/x = k·x⁻¹，就是幂函数 α = −1（再乘系数 k）的情形；双曲线两支与坐标轴渐近线是 α<0 幂函数的共同特征。'},
    {id:'r4', from:'power', to:'exponential', title:'幂函数 ↔ 指数函数',
      text:'幂函数底数是自变量、指数是常数（y = x^α）；指数函数底数是常数、指数是自变量（y = aˣ）。a > 1 时，指数增长最终远快于任何正幂增长。'},
    {id:'r5', from:'exponential', to:'logarithmic', title:'指数函数 ↔ 对数函数',
      text:'y = aˣ 与 y = log_a x 互为反函数：图象关于直线 y = x 对称，定义域 (R ↔ (0,+∞)) 与值域 ((0,+∞) ↔ R) 互换，定点 (0,1) ↔ (1,0) 对称。'},
    {id:'r6', from:'trigonometric', to:'trigonometric', title:'三角函数 ↔ 单位圆',
      text:'sin x、cos x 是单位圆上终边与圆交点的纵、横坐标随角 x 的变化；tan x = sin x / cos x。因此三角函数天然带周期性，这与前几类函数最大的不同。'}
  ];

  var TABLE_COLUMNS = ['函数族','解析式','定义域','值域','单调性','奇偶性','周期','图像特征'];
  var TABLE_ROWS = ORDER.map(function(id){
    var f=FAMILIES[id];
    return [f.name, f.form, f.domain, f.range, f.monotonic, f.parity, f.periodic, f.shape];
  });

  function evalFamily(id, curveIndex, x){
    var f=FAMILIES[id]; if(!f) return NaN;
    var c=f.curves[curveIndex||0]; if(!c) return NaN;
    if(c.domain && !c.domain(x)) return NaN;
    return c.fn(x);
  }
  function relationOf(id){
    return RELATIONS.filter(function(r){ return r.from===id || r.to===id; });
  }
  function stageOf(id){
    for(var i=0;i<STAGES.length;i++) if(STAGES[i].ids.indexOf(id)>=0) return STAGES[i];
    return null;
  }
  function orderedFamilies(){ return ORDER.map(function(id){ return FAMILIES[id]; }); }
  function relationText(a,b){
    for(var i=0;i<RELATIONS.length;i++){
      var r=RELATIONS[i];
      if((r.from===a&&r.to===b)||(r.from===b&&r.to===a)) return r;
    }
    return null;
  }

  var API = {
    version:VERSION, FAMILIES:FAMILIES, ORDER:ORDER, STAGES:STAGES, RELATIONS:RELATIONS,
    TABLE_COLUMNS:TABLE_COLUMNS, TABLE_ROWS:TABLE_ROWS,
    evalFamily:evalFamily, relationOf:relationOf, stageOf:stageOf,
    orderedFamilies:orderedFamilies, relationText:relationText
  };
  if(typeof module!=='undefined' && module.exports) module.exports=API;
  if(typeof window!=='undefined') window.MathFunctionFamily=API;
  if(typeof document==='undefined') return;

  /* ---------- 浏览器面板 ---------- */
  var canvas=document.getElementById('mfCanvas');
  if(!canvas) return;
  var ctx=canvas.getContext('2d');
  var section=document.getElementById('math-family');
  var state={current:'linear', pair:false, active:false, loop:false, t:0};

  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }

  function renderRail(){
    var host=$('mfRail'); if(!host) return;
    host.innerHTML=STAGES.map(function(st){
      return '<div class="mf-stage"><div class="mf-stage-head"><b>'+esc(st.title)+'</b><span>'+esc(st.sub)+'</span></div><div class="mf-stage-nodes">'+
        st.ids.map(function(id,idx){
          var f=FAMILIES[id];
          return '<button type="button" class="mf-node'+(id===state.current?' on':'')+'" data-family="'+id+'"><em>'+f.order+'</em><b>'+esc(f.name)+'</b><small>'+esc(f.grade)+'</small></button>'+
            (idx<st.ids.length-1?'<i class="mf-arrow" aria-hidden="true">→</i>':'');
        }).join('')+'</div></div>';
    }).join('');
  }
  function renderLegend(curves){
    var host=$('mfLegend'); if(!host) return;
    host.innerHTML=curves.map(function(c){
      return '<span><i class="mf-dot" style="background:'+c.color+'"></i>'+esc(c.label)+'</span>';
    }).join('');
  }
  function renderDetail(){
    var f=FAMILIES[state.current];
    if($('mfName')) $('mfName').textContent=f.name;
    if($('mfStage')) $('mfStage').textContent=f.stage+' · '+f.grade;
    if($('mfForm')) $('mfForm').textContent=f.form;
    if($('mfSpecial')) $('mfSpecial').textContent=f.special;
    if($('mfGraphTitle')) $('mfGraphTitle').textContent='函数图像 · '+f.name;
    if($('mfGraphPill')) $('mfGraphPill').textContent=f.pill;
    if($('mfCaption')) $('mfCaption').textContent=f.caption;
    var props=[
      ['定义域',f.domain],['值域',f.range],['单调性',f.monotonic],['奇偶性',f.parity],
      ['周期性',f.periodic],['关键点',f.keyPoint],['渐近线',f.asym],['图像特征',f.shape],['易错提醒',f.caution]
    ];
    if($('mfProps')) $('mfProps').innerHTML=props.map(function(p){
      return '<div class="mf-prop"><span>'+p[0]+'</span><b>'+esc(p[1])+'</b></div>';
    }).join('');
    var rels=relationOf(state.current);
    if($('mfRelations')){
      $('mfRelations').innerHTML=rels.map(function(r){
        var other=r.from===state.current?r.to:r.from;
        var chip=other!==state.current?'<button type="button" class="mf-rel-link" data-family="'+other+'">'+esc(FAMILIES[other].name)+' →</button>':'';
        return '<div class="mf-rel-item"><b>'+esc(r.title)+'</b><p>'+esc(r.text)+'</p>'+chip+'</div>';
      }).join('') + (state.current==='linear'?'<div class="mf-rel-item"><b>一次函数 ↔ 反比例函数</b><p>一次函数 y = kx + b 与反比例函数 y = k/x 的乘积、图象交点常结合考查；两者分别代表“均匀变化”与“乘积一定”两类模型。</p></div>':'');
    }
    // pair checkbox
    var pairWrap=$('mfPairWrap'), pairBox=$('mfPair');
    if(pairWrap && pairBox){
      var canPair=!!f.pairWith;
      pairWrap.style.display=canPair?'inline-flex':'none';
      if(!canPair){ state.pair=false; pairBox.checked=false; }
      pairBox.checked=state.pair;
    }
    if($('mfGraphNote')){
      $('mfGraphNote').textContent=state.pair&&f.pairWith?'已叠加 '+FAMILIES[f.pairWith].name+'（主曲线）与 y = x 对称轴':'同屏显示 '+f.curves.length+' 条典型图像；网格每格 1 单位';
    }
  }
  function renderTable(){
    var tb=$('mfTableBody'); if(!tb) return;
    tb.innerHTML=ORDER.map(function(id){
      var f=FAMILIES[id];
      return '<tr data-family="'+id+'" class="'+(id===state.current?'on':'')+'"><td><b>'+esc(f.name)+'</b></td><td>'+esc(f.form)+'</td><td>'+esc(f.domain)+'</td><td>'+esc(f.range)+'</td><td>'+esc(f.monotonic)+'</td><td>'+esc(f.parity)+'</td><td>'+esc(f.periodic)+'</td><td>'+esc(f.shape)+'</td></tr>';
    }).join('');
  }
  function renderRelationCards(){
    var host=$('mfRelationCards'); if(!host) return;
    var picks=['r1','r2','r3','r5'];
    host.innerHTML=picks.map(function(rid){
      var r=RELATIONS.filter(function(x){return x.id===rid;})[0]; if(!r) return '';
      return '<div class="card soft mf-rel-card"><h3>'+esc(r.title)+'</h3><p class="note">'+esc(r.text)+'</p><div class="mf-rel-links">'+
        '<button type="button" class="mf-rel-link" data-family="'+r.from+'">'+esc(FAMILIES[r.from].name)+'</button>'+
        (r.to!==r.from?'<button type="button" class="mf-rel-link" data-family="'+r.to+'">'+esc(FAMILIES[r.to].name)+'</button>':'')+
        '</div></div>';
    }).join('');
  }

  function curveList(){
    var f=FAMILIES[state.current];
    var curves=f.curves.map(function(c){ return {label:c.label,expr:c.expr,color:c.color,fn:c.fn,domain:c.domain,pts:c.pts}; });
    if(state.pair && f.pairWith){
      var g=FAMILIES[f.pairWith];
      curves=[curves[0],g.curves[0],{label:'y = x（对称轴）',expr:'y = x',color:COLORS.ink,dash:true,fn:function(x){return x;},pts:[]}];
    }
    return curves;
  }

  function resize(){
    var rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height) return {w:0,h:0};
    var dpr=Math.min(2,window.devicePixelRatio||1);
    var w=Math.round(rect.width*dpr), h=Math.round(rect.height*dpr);
    if(canvas.width!==w) canvas.width=w;
    if(canvas.height!==h) canvas.height=h;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    return {w:rect.width,h:rect.height};
  }
  function drawAxes(w,h,map){
    var xmax=6,ymax=5;
    ctx.fillStyle='rgba(12,21,33,.035)'; ctx.fillRect(0,0,w,h);
    ctx.lineWidth=1;
    for(var gx=Math.ceil(-xmax);gx<=xmax;gx++){
      ctx.strokeStyle=gx===0?'rgba(140,165,190,.75)':'rgba(125,150,175,.16)';
      ctx.beginPath(); ctx.moveTo(map.x(gx),map.top); ctx.lineTo(map.x(gx),map.bottom); ctx.stroke();
      if(gx!==0){ ctx.fillStyle='rgba(115,140,165,.75)'; ctx.font='11px Consolas,monospace'; ctx.textAlign='center'; ctx.fillText(String(gx),map.x(gx),map.bottom+16); }
    }
    for(var gy=Math.ceil(-ymax);gy<=ymax;gy++){
      ctx.strokeStyle=gy===0?'rgba(140,165,190,.75)':'rgba(125,150,175,.16)';
      ctx.beginPath(); ctx.moveTo(map.left,map.y(gy)); ctx.lineTo(map.right,map.y(gy)); ctx.stroke();
      if(gy!==0){ ctx.fillStyle='rgba(115,140,165,.75)'; ctx.font='11px Consolas,monospace'; ctx.textAlign='right'; ctx.textBaseline='middle'; ctx.fillText(String(gy),map.left-8,map.y(gy)); }
    }
    ctx.strokeStyle='rgba(185,205,225,.85)'; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.moveTo(map.left,map.y(0)); ctx.lineTo(map.right,map.y(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(map.x(0),map.bottom); ctx.lineTo(map.x(0),map.top); ctx.stroke();
    ctx.fillStyle='rgba(150,175,200,.95)'; ctx.font='italic 13px "Cambria Math",serif'; ctx.textAlign='left'; ctx.textBaseline='bottom';
    ctx.fillText('x',map.right-12,map.y(0)-6); ctx.fillText('y',map.x(0)+8,map.top+16);
    ctx.fillStyle='rgba(130,150,175,.8)'; ctx.font='11px Consolas,monospace';
    ctx.fillText('O',map.x(0)+5,map.y(0)+14);
  }
  function drawCurve(c,map,w,h){
    var xmin=-6,xmax=6,step=(xmax-xmin)/900;
    ctx.save();
    ctx.beginPath(); ctx.rect(map.left,map.top,map.right-map.left,map.bottom-map.top); ctx.clip();
    ctx.strokeStyle=c.color; ctx.lineWidth=c.dash?1.6:2.4; ctx.lineJoin='round'; ctx.lineCap='round';
    if(c.dash) ctx.setLineDash([7,6]);
    var started=false,prevY=null;
    for(var x=xmin;x<=xmax+1e-9;x+=step){
      if(c.domain && !c.domain(x)){ started=false; prevY=null; continue; }
      var y=c.fn(x);
      if(!isFinite(y) || Math.abs(y)>40){ started=false; prevY=null; continue; }
      if(prevY!==null && Math.abs(y-prevY)>4.2){ started=false; }
      var px=map.x(x), py=map.y(y);
      if(!started){ ctx.moveTo(px,py); started=true; } else { ctx.lineTo(px,py); }
      prevY=y;
    }
    ctx.stroke(); ctx.setLineDash([]);
    // 关键点
    (c.pts||[]).forEach(function(pt){
      if(pt[0]<-6||pt[0]>6) return;
      ctx.beginPath(); ctx.arc(map.x(pt[0]),map.y(pt[1]),4.2,0,Math.PI*2);
      ctx.fillStyle=c.color; ctx.fill(); ctx.strokeStyle='rgba(8,14,22,.85)'; ctx.lineWidth=1.4; ctx.stroke();
    });
    ctx.restore();
  }
  function draw(){
    if(!state.active) return;
    var size=resize(); if(!size.w||!size.h) return;
    var w=size.w,h=size.h;
    ctx.clearRect(0,0,w,h);
    var pad=34;
    var mapW=w-pad*2, mapH=h-pad*2;
    var scale=Math.min(mapW/12,mapH/10);
    var cx=w/2, cy=h/2;
    var map={
      left:cx-scale*6, right:cx+scale*6, top:cy-scale*5, bottom:cy+scale*5,
      x:function(x){ return cx+x*scale; },
      y:function(y){ return cy-y*scale; }
    };
    drawAxes(w,h,map);
    var curves=curveList();
    curves.forEach(function(c){ drawCurve(c,map,w,h); });
    // 水印说明
    var f=FAMILIES[state.current];
    ctx.fillStyle='rgba(130,155,180,.8)'; ctx.font='12px "Microsoft YaHei"'; ctx.textAlign='left';
    ctx.fillText(f.name+' · '+f.form+' · x∈[−6,6], y∈[−5,5]',map.left+4,h-8);
  }

  function deactivate(){
    state.active=false;
    if(section) section.classList.remove('on');
    var tab=$('mathTabFamily'); if(tab){ tab.classList.remove('on'); tab.setAttribute('aria-selected','false'); }
  }
  function activate(familyId){
    if(familyId && FAMILIES[familyId]) state.current=familyId;
    state.active=true;
    var mods=document.querySelectorAll('.math-module');
    Array.prototype.forEach.call(mods,function(s){ s.classList.toggle('on',s.id==='math-family'); });
    var tabs=document.querySelectorAll('.subtab[data-math]');
    Array.prototype.forEach.call(tabs,function(t){ t.classList.remove('on'); t.setAttribute('aria-selected','false'); });
    var tab=$('mathTabFamily');
    if(tab){ tab.classList.add('on'); tab.setAttribute('aria-selected','true'); }
    if(window.MathLab&&window.MathLab.tour&&window.MathLab.tour.stop) window.MathLab.tour.stop();
    try{ history.replaceState(null,'','#family'); }catch(e){}
    var pos=$('mathPos'); if(pos) pos.textContent='函数家族 · 初高中层级';
    var prog=$('mathProgFill'); if(prog) prog.style.width='100%';
    renderRail(); renderDetail(); renderTable(); renderRelationCards(); renderLegend(curveList());
    draw();
  }
  function selectFamily(id){
    if(!FAMILIES[id]) return;
    state.current=id;
    if(!FAMILIES[id].pairWith) state.pair=false;
    renderRail(); renderDetail(); renderTable(); renderLegend(curveList()); draw();
  }

  function init(){
    renderRail(); renderDetail(); renderTable(); renderRelationCards(); renderLegend(curveList());
    var tab=$('mathTabFamily');
    if(tab) tab.addEventListener('click',function(){ activate(); });
    var tabs=document.querySelectorAll('.subtab[data-math]');
    Array.prototype.forEach.call(tabs,function(t){ t.addEventListener('click',function(){ deactivate(); }); });
    ['mathPrev','mathNext','mathTour'].forEach(function(id){
      var b=$(id); if(b) b.addEventListener('click',function(){ deactivate(); });
    });
    document.addEventListener('click',function(ev){
      var b=ev.target.closest && ev.target.closest('[data-family]');
      if(b && section && section.contains(b)){ selectFamily(b.dataset.family); }
    });
    var pair=$('mfPair');
    if(pair) pair.addEventListener('change',function(){ state.pair=!!pair.checked; renderLegend(curveList()); renderDetail(); draw(); });
    var save=$('mfFamilySave');
    if(save) save.addEventListener('click',function(){
      var f=FAMILIES[state.current];
      if(window.LabNotebook&&window.LabNotebook.add){
        window.LabNotebook.add({lab:'数学演示',experiment:'函数家族 · '+f.name,summary:f.name+'：'+f.form+'；定义域 '+f.domain+'；值域 '+f.range+'；单调性：'+f.monotonic+'；'+f.special});
        if($('mfSaveMsg')) $('mfSaveMsg').textContent='已保存到记录本：'+f.name;
      }else if($('mfSaveMsg')) $('mfSaveMsg').textContent='记录本未加载';
    });
    var reset=$('mfResetView'); if(reset) reset.addEventListener('click',function(){ state.pair=false; if($('mfPair')) $('mfPair').checked=false; renderLegend(curveList()); renderDetail(); draw(); });
    window.addEventListener('resize',function(){ if(state.active) draw(); });
    window.addEventListener('hashchange',function(){
      var h=(location.hash||'').replace('#','');
      if(h==='family') activate();
      else deactivate();
    });
    window.addEventListener('lab-base-change',function(){ if(state.active) draw(); });
    setTimeout(function(){
      if((location.hash||'').replace('#','')==='family') activate();
    },60);
  }

  API.view={activate:activate, deactivate:deactivate, selectFamily:selectFamily, current:function(){ return state.current; }};
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init);
  else init();
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:this));
