'use strict';
window.RouteFit=(()=>{
const strength=g=>g==='Ruby'?2500:g==='Topaz'?3500:3000;
function ticksAt(g,ms){
  const h=strength(g);
  if(ms>60*h)return 1;
  return Math.max(4,Math.floor((60*h+ms)/(2*ms)));
}
const skillDefaults={boostOn:true,core:true,blue:true,tank:'10',hunt:'10',sky:true,delay:'',boostMS:'',realCD:'',flatMS:'',gemSpread:''};
const referenceSkill={level:3,tank:10,hunt:10,sky:true,delay:0,boostMS:0,realCD:0,flatMS:0,spread:0};
function ability(ms,s){
 const duration=[0,10,15,20][s.level];
 const cooldown=s.realCD||120*(1-s.tank/100)*(1-s.hunt/100)*(s.sky ? .8 : 1);
 const cycle=cooldown+s.delay;
 return {duration,cooldown,cycle,u:duration/cycle,high:duration?(s.boostMS||Math.floor(ms+(ms-(s.flatMS||0))*[0,2,2.5,3][s.level])):ms};
}
function validSkill(s,ms){
 return [0,1,2,3].includes(s.level)&&[0,2,4,6,10].includes(s.tank)&&Number.isInteger(s.hunt)&&s.hunt>=0&&s.hunt<=10&&
 Number.isSafeInteger(s.flatMS)&&s.flatMS>=0&&(!ms||s.flatMS<=ms)&&s.spread>=0&&s.spread<=10000&&s.delay>=0&&s.delay<=3600&&Number.isSafeInteger(s.boostMS)&&s.boostMS<=9999999999&&(!s.boostMS||s.boostMS>=ms)&&
 (!s.realCD||s.realCD>=20&&s.realCD<=3600);
}
function needFor(g,ms,_d,s){
 const a=ability(ms,s),t=ticksAt(g,ms),f=ticksAt(g,a.high);
 const target=(6000+t)*((1-a.u)/t+a.u/f)*(1+(s.spread||0)/100);
 return Math.floor(target+1e-9)+1;
}
function computeCycle(r,ms,d,s){
 const a=ability(ms,s),factor=1+(s.spread||0)/100;
 let normal=0,boost=0,longest=0;
 const colors=Object.entries(r.amounts).filter(([,n])=>n>0);
 for(const [g,n] of colors){
  const t=ticksAt(g,ms);
  normal+=n*t/20;boost+=n*ticksAt(g,a.high)/20;
  longest=Math.max(longest,t);
 }
 const window=300+longest/20;
 const slow=normal/factor,fast=boost/factor;
 const ideal=1/((1-a.u)/slow+a.u/fast);
 const capacity=ideal/window,minimum=Math.floor(r.count/capacity+1e-9)+1;
 const ok=r.count>=minimum;
 // A warp costs d normal manual hits. Extra breaks shorten mining only.
 const transfer=normal*d*r.hops/r.count;
 const lap=1/((1-a.u)/(slow+transfer)+a.u/(fast+transfer));
 const period=Math.max(lap,window);
 return {lap,period,wait:period-lap,capacity,ideal,margin:ideal-window,ok,normal,boost,transfer,
  u:a.u,high:a.high,cycle:a.cycle,spread:s.spread||0,
  minimum,mixed:colors.length>1};
}
function skillFrom(raw){
 const spread=raw.gemSpread;
 return raw.boostOn?{...raw,spread,flatMS:raw.boostMS?0:raw.flatMS,level:1+Number(raw.core)+Number(raw.blue)}:{...referenceSkill,level:0,spread};
}
// Descend through intervals where every normal and boosted tick count is fixed.
// The refresh guard changes at tick boundaries too. Do not assume monotonicity.
function intervalStart(g,ms){
 const t=ticksAt(g,ms),h=60*strength(g);
 return t===1?h+1:Math.floor(h/(2*t+1))+1;
}
function limitMS(r,s){
 const colors=Object.keys(r.amounts).filter(g=>r.amounts[g]>0);
 const floor=Math.max(1,s.flatMS||0);
 const ceiling=s.boostMS||Math.max(floor,...colors.map(g=>60*strength(g)+1));
 const k=[2,6,7,8][s.level]; // twice the speed multiplier
 for(let m=ceiling;m>=floor;){
  const a=computeCycle(r,m,0,s);
  if(a.ok)return m;
  let first=floor;
  for(const g of colors){
   first=Math.max(first,intervalStart(g,m));
   if(s.level&&!s.boostMS){
    const b=intervalStart(g,a.high);
    first=Math.max(first,Math.ceil((2*b+(k-2)*(s.flatMS||0))/k));
   }
  }
  m=first-1;
 }
 return 0;
}
function limitText(r,s){
 const m=limitMS(r,s);
 if(!m)return '当前参数下无合格矿速';
 return m===s.boostMS?'通过至 '+m.toLocaleString('en-US')+' MS（实测爆发边界）':'矿速上限 '+m.toLocaleString('en-US')+' MS';
}
function marginText(r,a){
 const n=r.count-a.minimum;
 return (a.ok?'容量通过 · 余 ':'容量不足 · 缺 ')+Math.abs(n).toLocaleString('en-US')+' 格';
}
function fromQuery(q){
 const raw=Object.fromEntries(Object.entries(skillDefaults).map(([k,v])=>[k,typeof v==='boolean'?(q.has(k)?q.get(k)==='1':v):Number(q.get(k)??v)]));
 return skillFrom(raw);
}
return {strength,ticksAt,skillDefaults,referenceSkill,skillFrom,ability,validSkill,needFor,computeCycle,limitMS,limitText,marginText,fromQuery};
})();
