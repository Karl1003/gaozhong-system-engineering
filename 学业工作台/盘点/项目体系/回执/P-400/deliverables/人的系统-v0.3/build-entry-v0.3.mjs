// 人的系统录入器 v0.3 生成器 —— 读 v0.2 HTML + P-406 数据（02 自查 / 05 方法卡 / 心理卡）→ 写 人的系统录入器-v0.3.html
// 用法：node build-entry-v0.3.mjs  → 同目录 人的系统录入器-v0.3.html（新增「迷茫自查」tab：18 问 → 建议 → 一键记 1 条 method）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const deliv = path.resolve(here, '..');
const v2 = path.join(deliv, '人的系统-v0.2/人的系统录入器-v0.2.html');
const p406 = path.join(deliv, 'P-406-迷茫入口-20261230');
const CLASSES = ['目标缺失', '意义感弱', '受挫', '疲惫', '比较', '信息过载'];
const PRIORITY = ['疲惫', '目标缺失', '信息过载', '受挫', '比较', '意义感弱'];

const md = fs.readFileSync(path.join(p406, '02-迷茫自查6类.md'), 'utf8');
const classes = [];
for (const line of md.split(/\r?\n/)) {
  if (!line.startsWith('|')) continue;
  const cells = line.split('|').map((s) => s.trim());
  const cls = CLASSES.find((c) => line.includes(c));
  const m = line.match(/M-\d{2}/), p = line.match(/PSY-\d{2}/);
  if (!cls || !m || !p) continue;
  const qcell = cells.find((c) => c.includes('？') || c.includes('?'));
  const qs = qcell ? qcell.split(/(?=[①②③])/).map((s) => s.replace(/^[①②③]\s*/, '').trim()).filter(Boolean) : [];
  classes.push({ cls, questions: qs, card: m[0], psych: p[0] });
}
if (classes.length !== 6 || classes.some((c) => c.questions.length !== 3)) { console.error('02 解析失败'); process.exit(1); }
const m05 = JSON.parse(fs.readFileSync(path.join(p406, '05-方法卡数据.json'), 'utf8'));
const cards = {};
for (const c of m05.cards) cards[c.id] = { id: c.id, name: c.name, forClass: c.forClass, when: c.when, steps: c.steps, dose: c.dose, notFor: c.notFor, pitfalls: c.pitfalls, fallback: c.fallback, recordHint: c.recordHint };
const mPsych = JSON.parse(fs.readFileSync(path.join(deliv, '治理信息与按键审计-20261229/04-计划卡与心理卡数据.json'), 'utf8'));
const psychs = {};
for (const p of mPsych.psychCards.cards) psychs[p.id] = { id: p.id, name: p.name, mechanism: p.mechanism, action: p.action };
const DATA = { classes, cards, psychs, priority: PRIORITY, boundary: m05.boundary };

let html = fs.readFileSync(v2, 'utf8');
const rep = (a, b) => { if (!html.includes(a)) { console.error('锚点缺失：' + a.slice(0, 60)); process.exit(1); } html = html.replace(a, b); };

// 1) tab 按钮
rep('    <button data-tab="stats">统计</button>', '    <button data-tab="triage">迷茫自查</button>\n    <button data-tab="stats">统计</button>');

// 2) section
const section = `  <section id="tab-triage" class="hide">
    <div class="card">
      <h3 style="margin:0 0 6px">迷茫时，先看这一句</h3>
      <p class="muted small">选最像现在的你（每类 ≥2 个「是」计 1 票），按编号做一件事（5—20 分钟）。不是诊断，是自我整理。</p>
      <div class="row"><div><label>最近一条 state 的精力（可选）</label><select id="tr-energy"><option value="">没记 / 不想填</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></div></div>
      <div id="tr-qs"></div>
      <button class="primary" id="tr-run">看建议</button> <button class="ghost" id="tr-reset">清空</button>
      <div id="tr-result" style="margin-top:10px"></div>
    </div>
  </section>
`;
rep('  <section id="tab-list" class="hide">', section + '  <section id="tab-list" class="hide">');

// 3) tab 切换数组
rep("['entry','list','stats','settings'].forEach(function(k){ $('tab-'+k).classList.toggle('hide', k!==b.getAttribute('data-tab')); });",
    "['entry','triage','list','stats','settings'].forEach(function(k){ $('tab-'+k).classList.toggle('hide', k!==b.getAttribute('data-tab')); });");

// 3.5) 标题
html = html.replace('人的系统 · 录入器 v0.2', '人的系统 · 录入器 v0.3').replace('<b>人的系统 · 录入器 v0.2</b>', '<b>人的系统 · 录入器 v0.3</b>');

// 4) 页脚
rep('<footer>人的系统录入器 v0.2 · P-400 法依程式 · 2026-12-29 · 本机原型</footer>', '<footer>人的系统录入器 v0.3 · P-400 法依程式 · 2026-12-30 · 本机原型（新增「迷茫自查」）</footer>');

// 5) JS：迷茫自查
const triageJs = `
  // ===== 迷茫自查（v0.3 新增）：18 问 → 建议 → 一键记 1 条 method =====
  var TR = ${JSON.stringify(DATA)};
  TR.classes.forEach(function(c, ci){
    var g = document.createElement('div'); g.style.margin='8px 0';
    var h = document.createElement('div'); h.style.fontWeight='600'; h.textContent = (ci+1)+' · '+c.cls; g.appendChild(h);
    c.questions.forEach(function(q, qi){
      var lab = document.createElement('label'); lab.style.cssText='display:flex;gap:8px;align-items:flex-start;margin:4px 0;font-size:14px;color:var(--tx);cursor:pointer';
      var cb = document.createElement('input'); cb.type='checkbox'; cb.setAttribute('data-tr', c.cls+'-'+(qi+1)); cb.style.cssText='width:auto;flex:0 0 auto;margin:4px 0 0';
      var sp = document.createElement('span'); sp.style.flex='1'; sp.textContent = ['①','②','③'][qi]+' '+q;
      lab.appendChild(cb); lab.appendChild(sp); g.appendChild(lab);
    });
    trBox.appendChild(g);
  });
  function trEsc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]}) }
  function trRecommend(answers, energy, raw){
    var valid = answers.filter(function(a){ return TR.classes.some(function(x){return x.cls===a}) });
    if(!valid.length && (energy==='' || energy==null)){ return {cls:null, card:null, psych:null, fallback:true, reason: raw>0 ? ('只勾了 '+raw+' 句「是」：每类 ≥2 个「是」计 1 票（边缘仍可试，但不强推）') : '先记 1 条 state（情绪/精力/压力 1—5），再选自查句'}; }
    var cls=null, reason='';
    if(energy!=='' && energy!=null && Number(energy)<=2){ cls='疲惫'; reason='最近一条 state 精力 '+energy+' ≤2'; }
    else if(valid.length){ var cnt={}; valid.forEach(function(a){cnt[a]=(cnt[a]||0)+1}); var mx=Math.max.apply(null,Object.values(cnt)); cls=TR.priority.filter(function(c){return cnt[c]===mx})[0]||valid[0]; reason='自查命中 '+valid.length+' 票：'+Object.keys(cnt).map(function(k){return k+'×'+cnt[k]}).join('、'); }
    else { return {cls:null, card:null, psych:null, fallback:true, reason:'精力未见低：再勾几句自查（每类 ≥2 个「是」计 1 票）'}; }
    var hit = TR.classes.filter(function(x){return x.cls===cls})[0];
    return {cls:cls, card:hit?hit.card:null, psych:hit?hit.psych:null, fallback:false, reason:reason};
  }
  function trRender(r){
    var box=$('tr-result'); box.setAttribute('data-card', r.card||''); box.setAttribute('data-psych', r.psych||'');
    if(r.fallback || !r.card){ box.innerHTML='<div class="card"><b>先不出卡</b><p>'+trEsc(r.reason)+'</p></div>'; return; }
    var c=TR.cards[r.card], p=TR.psychs[r.psych];
    box.innerHTML='<div class="card" id="tr-card"><div><span class="tag">分型</span>'+trEsc(r.cls)+' <span class="muted small">· '+trEsc(r.reason)+'</span></div>'+
      '<h3 style="margin:6px 0 2px">'+trEsc(c.id)+' '+trEsc(c.name)+'</h3>'+
      '<p class="muted small">适用：'+trEsc(c.when)+' ｜ 剂量：'+trEsc(c.dose)+'</p>'+
      '<b>按这 '+c.steps.length+' 步做一件事：</b><ol>'+c.steps.map(function(x){return '<li>'+trEsc(x)+'</li>'}).join('')+'</ol>'+
      '<b>常见坑：</b><ul>'+c.pitfalls.map(function(x){return '<li>'+trEsc(x)+'</li>'}).join('')+'</ul>'+
      '<b>做不成时回退：</b>'+trEsc(c.fallback)+'<br>'+
      '<b>不适用：</b>'+trEsc(c.notFor)+'<br>'+
      '<span class="tag">心理卡</span>'+trEsc(p.id)+' '+trEsc(p.name)+' <span class="muted small">— '+trEsc(p.mechanism)+'</span>'+
      '<div style="margin-top:8px"><button class="primary" id="tr-save">把这次记成 1 条 method（' + trEsc(c.name) + '）</button> <span id="tr-msg" class="muted small"></span></div></div>';
    var btn=$('tr-save');
    if(btn) btn.onclick=function(){
      var arr=recs(curUser);
      arr.push({id:'h-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6), ts:new Date().toISOString(), type:'method',
        data:{name:c.id+' '+c.name, when:'迷茫自查：'+r.cls, effect:3, fail:''}, src:'self', conf:'A', note:'迷茫自查推荐 '+c.id+'（'+r.cls+'）· '+(r.reason||''), device:device});
      saveRecs(curUser,arr); $('tr-msg').textContent='已记 1 条 method（记录页可见）'; renderAll();
    };
  }
  $('tr-run').onclick=function(){
    var answers=[]; trBox.querySelectorAll('input[type=checkbox]:checked').forEach(function(cb){ answers.push(cb.getAttribute('data-tr').split('-')[0]) });
    var votes=[]; TR.classes.forEach(function(c){ var n=answers.filter(function(a){return a===c.cls}).length; if(n>=2){ for(var i=0;i<n;i++) votes.push(c.cls); } });
    var r=trRecommend(votes, $('tr-energy').value, answers.length); window.__trLast=r; trRender(r);
  };
  $('tr-reset').onclick=function(){ trBox.querySelectorAll('input[type=checkbox]').forEach(function(cb){cb.checked=false}); $('tr-energy').value=''; var b=$('tr-result'); b.innerHTML=''; b.removeAttribute('data-card'); b.removeAttribute('data-psych'); };
`;
// 注：trBox 需在 var TR 之前定义
const triagePre = `  var trBox = $('tr-qs');\n`;
rep('  renderFields(); renderAll();\n})();', triagePre + triageJs + '  renderFields(); renderAll();\n})();');

fs.writeFileSync(path.join(here, '人的系统录入器-v0.3.html'), html);
console.log(JSON.stringify({ ok: true, out: '人的系统录入器-v0.3.html', bytes: Buffer.byteLength(html), classes: classes.length, questions: classes.reduce((n, c) => n + c.questions.length, 0), cards: Object.keys(cards).length }));
