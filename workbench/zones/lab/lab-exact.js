(function(){
'use strict';
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){var t=a%b;a=b;b=t}return a||1}
function lcm(a,b){return Math.abs(a*b)/gcd(a,b)}
function Frac(n,d){if(d==null)d=1;if(d<0){n=-n;d=-d}if(!n)return {n:0,d:1};var g=gcd(n,d);return {n:n/g,d:d/g}}
function fAdd(a,b){return Frac(a.n*b.d+b.n*a.d,a.d*b.d)}
function fSub(a,b){return Frac(a.n*b.d-b.n*a.d,a.d*b.d)}
function fMul(a,b){return Frac(a.n*b.n,a.d*b.d)}
function fDiv(a,b){return Frac(a.n*b.d,a.d*b.n)}
function fNeg(a){return {n:-a.n,d:a.d}}
function fIsZero(a){return a.n===0}
function fEq(a,b){return a.n===b.n&&a.d===b.d}
function splitSq(n){
  if(n<=0)return {k:1,r:1};
  var k=1,r=n,p=2;
  while(p*p<=r){while(r%(p*p)===0){r/=p*p;k*=p}p++}
  return {k:k,r:r};
}
function norm(map){
  var clean={};
  for(var key in map){
    var f=map[key];
    if(!f||f.n==null||f.n===0)continue;
    var g=gcd(f.n,f.d);
    clean[key]={n:f.n/g,d:f.d/g};
  }
  return clean;
}
function mk(map){return {terms:norm(map||{})}}
function int(n){return mk({'1':Frac(n,1)})}
function rat(n,d){return mk({'1':Frac(n,d)})}
function term(rad,n,d){var o={};o[String(rad)]=Frac(n,d);return mk(o)}
function fromExact(x){return x&&x.terms?x:int(0)}
function add(x,y){x=fromExact(x);y=fromExact(y);var m={};for(var k in x.terms)m[k]=x.terms[k];for(var j in y.terms)m[j]=m[j]?fAdd(m[j],y.terms[j]):y.terms[j];return mk(m)}
function neg(x){x=fromExact(x);var m={};for(var k in x.terms)m[k]=fNeg(x.terms[k]);return mk(m)}
function sub(x,y){return add(x,neg(y))}
function scale(x,f){x=fromExact(x);var m={};for(var k in x.terms)m[k]=fMul(x.terms[k],f);return mk(m)}
function mul(x,y){
  x=fromExact(x);y=fromExact(y);var m={};
  for(var ka in x.terms){
    for(var kb in y.terms){
      var a=x.terms[ka],b=y.terms[kb],pa=parseInt(ka,10)||1,pb=parseInt(kb,10)||1;
      var ss=splitSq(pa*pb),rad=String(ss.r);
      var f=fMul(fMul(a,b),Frac(ss.k,1));
      m[rad]=m[rad]?fAdd(m[rad],f):f;
    }
  }
  return mk(m);
}
function div(x,y){
  x=fromExact(x);y=fromExact(y);
  var ks=Object.keys(y.terms);
  if(!ks.length)return null;
  if(ks.length===1&&(parseInt(ks[0],10)||1)===1)return scale(x,fDiv(Frac(1,1),y.terms[ks[0]]));
  if(ks.length===1){
    var r=parseInt(ks[0],10),c=y.terms[ks[0]];
    return scale(mul(x,term(r,1,1)),fDiv(Frac(1,1),fMul(c,Frac(r,1))));
  }
  var rads={};
  ks.forEach(function(k){var p=parseInt(k,10)||1;if(p>1)rads[p]=1});
  var rr=Object.keys(rads);
  if(rr.length===1){
    var r2=parseInt(rr[0],10),A=y.terms['1']||Frac(0,1),B=y.terms[rr[0]]||Frac(0,1);
    var cm={};cm['1']=A;cm[rr[0]]=fNeg(B);
    var conj=mk(cm);
    var den=sub(fMul(A,A),fMul(Frac(r2,1),fMul(B,B)));
    return scale(mul(x,conj),fDiv(Frac(1,1),den));
  }
  return null;
}
function pow(x,n){var r=int(1);for(var i=0;i<n;i++)r=mul(r,x);return r}
function sqrt(x){
  x=fromExact(x);var ks=Object.keys(x.terms);
  if(!ks.length)return int(0);
  if(ks.length===1&&(parseInt(ks[0],10)||1)===1){
    var f=x.terms['1'];
    if(f.n<0)return null;
    var n=f.n*f.d,ss=splitSq(n);
    return term(ss.r,ss.k,f.d);
  }
  return null;
}
function isZero(x){x=fromExact(x);return Object.keys(x.terms).length===0}
function toNumber(x){
  x=fromExact(x);var s=0;
  for(var k in x.terms){var f=x.terms[k],rad=parseInt(k,10)||1;s+=(f.n/f.d)*Math.sqrt(rad)}
  return s;
}
function format(x){
  x=fromExact(x);
  var ks=Object.keys(x.terms);
  if(!ks.length)return '0';
  ks.sort(function(a,b){return (parseInt(a,10)||1)-(parseInt(b,10)||1)});
  if(ks.length===1&&(parseInt(ks[0],10)||1)===1){
    var f0=x.terms[ks[0]];
    return (f0.d===1?String(f0.n):f0.n+'/'+f0.d).replace('-','−');
  }
  if(ks.length===1){
    var r=parseInt(ks[0],10),f=x.terms[ks[0]],an=Math.abs(f.n);
    if(f.d===1){
      if(an===1)return (f.n<0?'−':'')+'√'+r;
      return (f.n<0?'−':'')+an+'√'+r;
    }
    if(an===1)return (f.n<0?'−':'')+'√'+r+'/'+f.d;
    return (f.n<0?'−':'')+an+'√'+r+'/'+f.d;
  }
  var L=1;
  ks.forEach(function(k){L=lcm(L,x.terms[k].d)});
  var parts=[];
  ks.forEach(function(k){
    var rad=parseInt(k,10)||1,f=x.terms[k],num=f.n*(L/f.d),sign=num<0?'−':(parts.length?'+ ':'');
    var an=Math.abs(num);
    if(rad===1){parts.push(sign+an)}
    else{parts.push(sign+(an===1?'√'+rad:an+'√'+rad))}
  });
  var body=parts.join(' ').replace(/\+\s+/g,'+ ').replace(/−\s+/g,'− ');
  return L===1?body:'('+body+')/'+L;
}
function parseDec(v){
  if(typeof v==='number')v=String(Math.round(v*1e12)/1e12);
  var s=String(v).trim();
  if(/^[−-]/.test(s)){
    var negv=parseDec(s.slice(1));return neg(negv);
  }
  if(s.indexOf('/')>=0){
    var p=s.split('/');return rat(parseInt(p[0],10),parseInt(p[1],10));
  }
  if(s.indexOf('.')<0)return int(parseInt(s,10)||0);
  var parts=s.split('.'),ip=parseInt(parts[0]||'0',10),fp=parts[1]||'',den=Math.pow(10,fp.length),num=parseInt((parts[0]||'0')+fp,10);
  return rat(num,den);
}
function fromNumber(v,maxDen){
  if(!isFinite(v))return null;
  maxDen=maxDen||64;
  var sign=v<0?-1:1;v=Math.abs(v);
  var ip=Math.floor(v),x=v-ip;
  if(x<1e-10)return rat(sign*ip,1);
  var h1=1,h0=0,k1=0,k0=1,b=v,best=null;
  for(var i=0;i<40;i++){
    var a=Math.floor(b);
    var h=a*h1+h0,k=a*k1+k0;
    if(k>maxDen)break;
    h0=h1;h1=h;k0=k1;k1=k;
    if(Math.abs(v-h/k)<1e-9){best={n:sign*h,d:k};break}
    if(Math.abs(b-a)<1e-12)break;
    b=1/(b-a);
  }
  if(best){var f=Frac(best.n,best.d);return rat(f.n,f.d)}
  return null;
}
function value(v,maxDen){
  if(typeof v==='object'&&v&&v.terms)return v;
  var ex=fromNumber(v,maxDen||64);
  return ex||null;
}
var TBL={};
function put(deg,s,c){var t={};if(s)t.sin=s;if(c)t.cos=c;if(s&&c&&! (c.terms['1']&&c.terms['1'].n===0&&Object.keys(c.terms).length===1)){var q=div(s,c);if(q)t.tan=q}TBL[String(((deg%360)+360)%360)]=t}
put(0,int(0),int(1));
put(30,rat(1,2),term(3,1,2));
put(45,term(2,1,2),term(2,1,2));
put(60,term(3,1,2),rat(1,2));
put(90,int(1),int(0));
put(120,term(3,1,2),rat(-1,2));
put(135,term(2,1,2),term(2,-1,2));
put(150,rat(1,2),term(3,-1,2));
put(180,int(0),int(-1));
put(210,rat(-1,2),term(3,-1,2));
put(225,term(2,-1,2),term(2,-1,2));
put(240,term(3,-1,2),rat(-1,2));
put(270,int(-1),int(0));
put(300,term(3,-1,2),rat(1,2));
put(315,term(2,-1,2),term(2,1,2));
put(330,rat(-1,2),term(3,1,2));
put(37,rat(3,5),rat(4,5));
put(53,rat(4,5),rat(3,5));
put(127,rat(4,5),rat(-3,5));
put(143,rat(3,5),rat(-4,5));
put(217,rat(-3,5),rat(-4,5));
put(233,rat(-4,5),rat(-3,5));
put(307,rat(-4,5),rat(3,5));
put(323,rat(-3,5),rat(4,5));
function normDeg(d){var x=((Number(d)%360)+360)%360;return Math.round(x*1e9)/1e9}
function trigExact(deg,name){
  var k=String(normDeg(deg)),t=TBL[k];
  if(!t||!t[name])return null;
  return t[name];
}
function trigNumber(deg,name){
  var e=trigExact(deg,name);
  if(e)return toNumber(e);
  var r=Number(deg)*Math.PI/180;
  if(name==='sin')return Math.sin(r);
  if(name==='cos')return Math.cos(r);
  return Math.tan(r);
}
function trigStr(deg,name,varname){
  if(varname)return name+' '+varname;
  var e=trigExact(deg,name);
  if(e)return format(e);
  return name+' '+trimNum(deg)+'°';
}
function trimNum(v){
  if(typeof v!=='number')v=Number(v);
  if(!isFinite(v))return String(v);
  if(Math.abs(v-Math.round(v))<1e-9)return String(Math.round(v));
  return String(Math.round(v*1000)/1000).replace(/\.?0+$/,'');
}
function fracOf(v){
  var ex=fromNumber(v,100);
  if(!ex)return trimNum(v);
  var ks=Object.keys(ex.terms);
  if(ks.length===1&&(parseInt(ks[0],10)||1)===1)return format(ex);
  return trimNum(v);
}
function sqrtWrap(x){
  var q=sqrt(x);
  return q?format(q):'√('+format(x)+')';
}
function expr(name,body){return name+' = '+body}
function lcmNum(a,b){return lcm(a,b)}
function simplifyRad(n){return splitSq(n)}
window.LabExact={
  version:'1.0.0',
  int:int,
  rat:rat,
  term:term,
  add:add,
  sub:sub,
  mul:mul,
  div:div,
  pow:pow,
  neg:neg,
  scale:scale,
  sqrt:sqrt,
  sqrtWrap:sqrtWrap,
  isZero:isZero,
  toNumber:toNumber,
  format:format,
  parseDec:parseDec,
  fromNumber:fromNumber,
  value:value,
  fracOf:fracOf,
  trigExact:trigExact,
  trigNumber:trigNumber,
  trigStr:trigStr,
  trimNum:trimNum,
  table:function(){return Object.keys(TBL)},
  simplifyRad:simplifyRad
};
})();