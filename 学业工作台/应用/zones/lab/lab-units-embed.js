/* lab-units-embed.js · 把「最小单位与组装工坊」嵌入化学/物理演示页（不改原学科控制器）
   独立监听标签点击：点本标签隐藏原面板；点其它标签隐藏本面板。 */
(function(){
  'use strict';
  var rootId, subject, existingIds, label, hashToken;
  if(document.getElementById('view-chem')){
    rootId='view-chem'; subject='chem'; label='最小单位与组装（化学）'; hashToken='units';
    existingIds=['chem-bench','chem-co2','chem-prep','chem-titration','chem-balance','chem-limit','chem-planar','chem-exam'];
    existingIds=existingIds.concat([]);
  } else if(document.getElementById('view-phy')){
    rootId='view-phy'; subject='phy'; label='最小单位与组装（物理）'; hashToken='units';
    existingIds=['phy-incline','phy-spring','phy-projectile','phy-circuit','phy-pendulum','phy-equilibrium','phy-problem','phy-exam','phy-graph','phy-wl-kinematics','phy-wl-b2','phy-wl-b3','phy-wl-b4','phy-wl-b5','phy-wl-b6','phy-wl-b7','phy-wl-b8'];
  } else { return; }
  var root=document.getElementById(rootId);
  var subtabs=root.querySelector('.subtabs');
  if(!subtabs) return;
  var panelId=subject+'-units';
  var hostId=subject+'-units-host';
  var btnId=subject+'-tab-units';
  if(document.getElementById(panelId)) return; // 避免重复注入
  // 面板
  var panel=document.createElement('div');
  panel.className='card';
  panel.id=panelId;
  panel.style.display='none';
  panel.style.marginTop='12px';
  panel.innerHTML='<div id="'+hostId+'" data-lab-units="'+subject+'"></div>';
  root.appendChild(panel);
  // 标签按钮
  var btn=document.createElement('button');
  btn.className='subtab lu-embed-tab';
  btn.id=btnId;
  btn.type='button';
  btn.setAttribute('role','tab');
  btn.setAttribute('aria-selected','false');
  btn.textContent=label;
  subtabs.appendChild(btn);

  function hideExisting(){
    existingIds.forEach(function(id){ var el=document.getElementById(id); if(el) el.style.display='none'; });
  }
  function setTabState(active){
    var all=subtabs.querySelectorAll('button.subtab');
    for(var i=0;i<all.length;i++){
      if(all[i]===btn) continue;
      all[i].classList.remove('on');
      all[i].setAttribute('aria-selected','false');
    }
    btn.classList.toggle('on',!!active);
    btn.setAttribute('aria-selected',active?'true':'false');
  }
  function activate(){
    if(window.LabUnitsView){
      // 视图脚本若因时序尚未自动挂载，这里补挂
      if(!document.getElementById(hostId).children.length){
        window.LabUnitsView.mountLocked(hostId, subject);
      }
    }
    setTabState(true);
    hideExisting();
    panel.style.display='';
  }
  function deactivate(){
    btn.classList.remove('on');
    btn.setAttribute('aria-selected','false');
    panel.style.display='none';
  }
  btn.addEventListener('click',function(e){ e.preventDefault(); activate(); });
  // 点其它子标签时隐藏本面板（原控制器负责显示它自己的面板）
  subtabs.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('button.subtab'):null;
    if(!t || t===btn) return;
    deactivate();
  });
  // 深链 #units
  function applyHash(){
    var h=(location.hash||'').replace(/^#/,'');
    if(h===hashToken || h===panelId) activate();
  }
  window.addEventListener('hashchange',applyHash);
  setTimeout(applyHash,0);
  window.LabUnitsEmbed={subject:subject,activate:activate,deactivate:deactivate,panelId:panelId,hostId:hostId,buttonId:btnId};
})();
