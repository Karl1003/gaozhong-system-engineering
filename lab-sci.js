(function(){
'use strict';
var paper={
  bg:'#f7f8f6',
  surface:'#ffffff',
  panel:'#eef2f5',
  panel2:'#e2e8ee',
  line:'#20303d',
  soft:'#d5dde5',
  text:'#15212b',
  muted:'#536476',
  axis:'#33475b',
  grid:'#dfe5eb',
  acc:'#0072b2',
  acc2:'#56b4e9',
  amber:'#e69f00',
  red:'#d55e00',
  green:'#009e73',
  violet:'#cc79a7',
  yellow:'#f0e442'
};
var okabeIto={
  black:'#000000',
  orange:'#e69f00',
  sky:'#56b4e9',
  green:'#009e73',
  yellow:'#f0e442',
  blue:'#0072b2',
  vermilion:'#d55e00',
  purple:'#cc79a7'
};
var cpk={
  H:{fill:'#f4f6f8',ink:'#15212b',radius:0.34},
  C:{fill:'#2f343a',ink:'#ffffff',radius:0.42},
  N:{fill:'#3050f8',ink:'#ffffff',radius:0.44},
  O:{fill:'#e03131',ink:'#ffffff',radius:0.44},
  F:{fill:'#67c95c',ink:'#10200d',radius:0.42},
  Na:{fill:'#9b59d0',ink:'#ffffff',radius:0.40},
  Cl:{fill:'#2f9e44',ink:'#06170f',radius:0.44},
  Br:{fill:'#a64b2a',ink:'#ffffff',radius:0.46},
  I:{fill:'#7b3fa0',ink:'#ffffff',radius:0.48},
  S:{fill:'#e0b400',ink:'#1b1600',radius:0.46},
  P:{fill:'#f08c00',ink:'#1b1100',radius:0.46},
  B:{fill:'#f2a6a6',ink:'#2a1111',radius:0.42},
  Si:{fill:'#c9a27e',ink:'#22150b',radius:0.46},
  Fe:{fill:'#d97706',ink:'#1d1000',radius:0.44},
  Cu:{fill:'#b45309',ink:'#ffffff',radius:0.44},
  Zn:{fill:'#7c8a99',ink:'#10151a',radius:0.44}
};
var physics={
  velocity:'#0072b2',
  force:'#d55e00',
  acceleration:'#cc79a7',
  gravity:'#8c6d46',
  field:'#009e73',
  potential:'#64748b',
  energy:'#e69f00',
  chargePositive:'#d55e00',
  chargeNegative:'#0072b2',
  neutral:'#7a8794'
};
var chem={
  glass:'#dbe8f0',
  glassLine:'#40596b',
  water:'#7fb8d9',
  acid:'#e58f86',
  base:'#8fb7e6',
  indicator:'#d95f9a',
  flame:'#f08a24',
  gas:'#cfd8df',
  precipitate:'#f4f1e8'
};
var bio={
  onion:'#8e5bb5',
  vacuole:'#7b3fa0',
  chlorophyll:'#2e9b5f',
  chlorophyllB:'#6fa94a',
  methylene:'#2b6cb0',
  gram:'#6b3fa0',
  iodine:'#a86a2a',
  plasma:'#d9c7ec',
  mitochondria:'#c97a3a',
  membrane:'#3f7fa6',
  tem:'#2a2f33'
};
var viewport={
  bg:'#0f1318',
  bg2:'#151b22',
  panel:'#1a232d',
  panel2:'#222d39',
  line:'#2a3643',
  soft:'#3b4c5d',
  grid:'#1c2731',
  ink:'#e6edf3',
  muted:'#9fb0c0',
  axis:'#8296aa',
  accent:'#56b4e9',
  accent2:'#0072b2',
  warning:'#e69f00',
  danger:'#d55e00',
  ok:'#009e73',
  glass:'#9cc7dc',
  glassLine:'#dbe8f0',
  water:'#7fb8d9',
  metal:'#aab6c2'
};
var math={
  paper:paper.bg,
  surface:paper.surface,
  grid:paper.grid,
  axis:paper.axis,
  ink:paper.text,
  muted:paper.muted,
  fn:okabeIto.blue,
  fnRef:okabeIto.sky,
  feature:okabeIto.vermilion,
  feature2:okabeIto.orange,
  vectorA:okabeIto.blue,
  vectorB:okabeIto.vermilion,
  sum:okabeIto.green,
  diff:okabeIto.orange,
  projection:okabeIto.purple,
  angle:okabeIto.sky,
  ellipse:okabeIto.blue,
  foci:okabeIto.vermilion,
  locus:okabeIto.green,
  fill:okabeIto.sky,
  sequence:okabeIto.blue,
  derivative:okabeIto.vermilion,
  tangent:okabeIto.green,
  critical:okabeIto.orange,
  probability:okabeIto.blue,
  probabilityHi:okabeIto.vermilion,
  solid:okabeIto.blue,
  solidBack:okabeIto.sky,
  solidPlane:okabeIto.green,
  solidAngle:okabeIto.orange,
  hist:okabeIto.blue,
  histHi:okabeIto.vermilion,
  statMean:okabeIto.orange,
  statMedian:okabeIto.green,
  statPct:okabeIto.purple,
  hyperbola:okabeIto.blue,
  hyperbolaRef:okabeIto.sky,
  asymptote:okabeIto.orange,
  parabola:okabeIto.blue,
  directrix:okabeIto.orange,
  normalCurve:okabeIto.blue,
  normalFill:okabeIto.sky,
  normalBound:okabeIto.vermilion,
  normalMean:okabeIto.orange,
  scatter:okabeIto.blue,
  regLine:okabeIto.vermilion,
  residual:okabeIto.orange,
  meanPoint:okabeIto.purple,
  tableA:okabeIto.blue,
  tableB:okabeIto.orange,
  chiHit:okabeIto.vermilion,
  chiCrit:okabeIto.orange,
  triangleSide:okabeIto.blue,
  triangleSideAlt:okabeIto.sky,
  triangleAngle:okabeIto.orange,
  triangleArea:okabeIto.green,
  chooseCoef:okabeIto.blue,
  chooseHi:okabeIto.vermilion,
  pascalHi:okabeIto.orange,
  pascalDim:okabeIto.sky,
  permSlot:okabeIto.blue,
  permRest:okabeIto.sky,
  permOrder:okabeIto.orange,
  permPick:okabeIto.vermilion,
  hyperGood:okabeIto.orange,
  hyperBad:okabeIto.sky,
  hyperHit:okabeIto.vermilion,
  hyperMean:okabeIto.green,
  condA:okabeIto.blue,
  condB:okabeIto.orange,
  condAB:okabeIto.vermilion,
  condOnly:okabeIto.sky,
  condHit:okabeIto.green,
  bayesPrior:okabeIto.blue,
  bayesPost:okabeIto.vermilion,
  bayesFalse:okabeIto.orange,
  bayesNeg:okabeIto.sky,
  explogExp:okabeIto.blue,
  explogLog:okabeIto.vermilion,
  explogMirror:okabeIto.green,
  explogPoint:okabeIto.orange,
  complexZ:okabeIto.blue,
  complexW:okabeIto.orange,
  complexRes:okabeIto.vermilion,
  complexConj:okabeIto.green,
  complexArg:okabeIto.purple,
  complexUnit:okabeIto.sky,
  zeroCurve:okabeIto.blue,
  zeroBracket:okabeIto.orange,
  zeroMid:okabeIto.vermilion,
  zeroRoot:okabeIto.green,
  zeroIter:okabeIto.sky,
  ineqRect:okabeIto.blue,
  ineqSquare:okabeIto.green,
  ineqHarm:okabeIto.sky,
  ineqGeom:okabeIto.orange,
  ineqArith:okabeIto.vermilion,
  ineqQuad:okabeIto.purple
};
var units={
  concentration:'mol·L⁻¹',
  molarMass:'g·mol⁻¹',
  density:'g·mL⁻¹',
  velocity:'m·s⁻¹',
  acceleration:'m·s⁻²',
  length:'m',
  lengthCm:'cm',
  lengthMm:'mm',
  lengthMicro:'μm',
  lengthNano:'nm',
  lengthPico:'pm',
  volume:'mL',
  volumeL:'L',
  time:'s',
  timeMin:'min',
  mass:'g',
  amount:'mol',
  force:'N',
  energy:'J',
  power:'W',
  pressure:'Pa',
  voltage:'V',
  current:'A',
  resistance:'Ω',
  frequency:'Hz',
  temperature:'℃',
  angle:'°',
  radian:'rad',
  dimensionless:'—',
  percent:'%',
  ph:'pH'
};
function finite(v){ return typeof v==='number'&&isFinite(v); }
function fmt(v,d){
  d=d==null?2:d;
  if(!finite(v)) return '—';
  var p=Math.pow(10,d);
  var n=Math.abs(v)<0.5/p?0:v;
  var s=n.toFixed(d).replace(/^-/,'−');
  return /^−0(\.0+)?$/.test(s)?s.slice(1):s;
}
function trim(v,d){
  d=d==null?2:d;
  var s=fmt(v,d);
  if(s==='—'||s.indexOf('.')<0) return s;
  return s.replace(/\.?0+$/,'');
}
function notationDeg(v,d){ return finite(v)?fmt(v,d==null?1:d)+'°':'—'; }
function notationRad(v,d){ return finite(v)?fmt(v,d==null?3:d)+' rad':'—'; }
function notationCoord(x,y,d){ return finite(x)&&finite(y)?'('+fmt(x,d)+', '+fmt(y,d)+')':'—'; }
var notation={minus:'−',times:'×',dot:'·',degree:'°',radian:'rad',pi:'π',sqrt:'√',fmt:fmt,trim:trim,deg:notationDeg,rad:notationRad,coord:notationCoord};
function palette(){ return {
  bg:paper.bg, panel:paper.surface, panel2:paper.panel, line:paper.line, soft:paper.soft,
  text:paper.text, muted:paper.muted, acc:paper.acc, acc2:paper.acc2, amber:paper.amber,
  red:paper.red, green:paper.green, violet:paper.violet, yellow:paper.yellow,
  axis:paper.axis, grid:paper.grid, surface:paper.surface
}; }
function atom(el){ return cpk[el]||{fill:paper.soft,ink:paper.text,radius:0.42}; }
function unit(key){ return units[key]||''; }
function scaleBar(ctx,o){
  if(!ctx||!o||!o.px||!o.label) return;
  var len=o.px, dark=!!o.dark;
  ctx.save();
  ctx.font='600 10.5px "Microsoft YaHei",sans-serif';
  var tw=ctx.measureText(o.label).width, contentW=Math.max(len,tw), pad=6;
  var half=contentW/2+pad, cx=o.cx, y=o.y, end=o.w?o.w-4:cx+half;
  if(o.w){ cx=Math.min(Math.max(cx,half+4),end-half); }
  var bx=cx-half, by=y-20, bw=half*2, bh=30, barX=cx-len/2;
  ctx.globalAlpha=dark?0.86:0.8;
  ctx.fillStyle=dark?paper.bg:viewport.bg;
  ctx.fillRect(bx,by,bw,bh);
  ctx.globalAlpha=1;
  var fg=dark?paper.line:viewport.ink, alt=dark?paper.surface:viewport.bg;
  ctx.fillStyle=fg; ctx.fillRect(barX,y,len/2,5);
  ctx.fillStyle=alt; ctx.fillRect(barX+len/2,y,len-len/2,5);
  ctx.strokeStyle=fg; ctx.lineWidth=1; ctx.strokeRect(barX+0.5,y+0.5,len-1,4);
  ctx.fillStyle=fg; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  ctx.fillText(o.label,cx,by+14);
  ctx.restore();
}
window.LabSci={version:'3.1.0',paper:paper,okabeIto:okabeIto,cpk:cpk,physics:physics,chem:chem,bio:bio,viewport:viewport,math:math,units:units,notation:notation,palette:palette,atom:atom,unit:unit,scaleBar:scaleBar};
})();