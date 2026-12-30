(function(){
  'use strict';
  var C={g:9.8,hcEVnm:1240,textbook:'教材取值'};
  function getG(){ return C.g; }
  function fmtG(v){ return Number(v==null?C.g:v).toFixed(2); }
  function tag(){ return C.textbook; }
  function getHc(){ return C.hcEVnm; }
  window.FullLabPhysics={version:'2.0.0',constants:C,getG:getG,fmtG:fmtG,tag:tag,getHc:getHc};
})();