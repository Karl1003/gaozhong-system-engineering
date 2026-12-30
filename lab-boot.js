(function(){
  'use strict';
  window.LabBoot={ready:false,version:''};
  try{
    if(window.LabNotebook) window.LabNotebook.init();
    if(window.LabBase) window.LabBase.init();
    if(window.LabPalette) window.LabPalette.init();
    var v=(window.LAB_MANIFEST&&window.LAB_MANIFEST.version)||'';
    window.LabBoot={ready:true,version:v};
    if(window.parent!==window) window.parent.postMessage({type:'lab-prototype-ready',version:v},'*');
  }catch(e){ window.LabBoot.error=String(e&&e.message||e); }
})();
