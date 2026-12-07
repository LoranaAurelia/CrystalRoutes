'use strict';
window.RouteFit=(()=>{
const strength=g=>g==='Ruby'?2500:g==='Topaz'?3500:3000;
function ticksAt(g,ms){
  const h=strength(g);
  if(ms>60*h)return 1;
  return Math.max(4,Math.floor((60*h+ms)/(2*ms)));
}
const skillDefaults={boostOn:true,core:true,blue:true,tank:'10',hunt:'10',sky:true,flow:false,professional:false,lapidary:false,gemzie:false};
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
 // Skill uptime is averaged over the mining portion of the lap. Each warp
 // takes wall time, even if it happens during the boost. Keep K fixed when
 // solving for a smaller ore count with the same composition.
 const transfer=normal*d*r.hops/r.count;
 const lap=ideal+transfer,period=Math.max(lap,window);
 const required=seconds=>Math.max(1,Math.floor(r.count*seconds/ideal+1e-9)+1);
 const minimum=required(window-transfer),zeroMinimum=required(window);
 const ok=r.count>=minimum,zeroOK=r.count>=zeroMinimum;
 return {lap,period,wait:period-lap,capacity:lap/window,ideal,margin:lap-window,ok,normal,boost,transfer,
  window,zeroMinimum,zeroOK,zeroMargin:ideal-window,criticalHop:Math.max(0,(window-ideal)/r.hops),
  u:a.u,high:a.high,cycle:a.cycle,spread:s.spread||0,minimum,mixed:colors.length>1};
}
const legacyKeys=['delay','boostMS','realCD','flatMS','gemSpread'];
function legacyFrom(q){
 const old=Object.fromEntries(legacyKeys.map(k=>[k,Number(q.get(k)||0)]));
 return Object.values(old).some(v=>v!==0)?old:null;
}
function skillFrom(raw,old=null){
 const pro=!old&&raw.professional?(raw.blue?755:750):0;
 const flat=pro+(!old&&raw.lapidary?100:0);
 const bonus=flat+(!old&&raw.flow?600:0);
 const s={...referenceSkill,...raw,bonus,level:raw.boostOn?1+Number(raw.core)+Number(raw.blue):0,
  flatMS:flat,spread:raw.gemzie?2.5:0};
 if(old){
  s.spread=old.gemSpread;
  if(s.level)Object.assign(s,old,{flatMS:old.boostMS?0:old.flatMS});
 }
 return s;
}
// Descend through intervals where every normal and boosted tick count is fixed.
// The refresh guard changes at tick boundaries too. Do not assume monotonicity.
function intervalStart(g,ms){
 const t=ticksAt(g,ms),h=60*strength(g);
 return t===1?h+1:Math.floor(h/(2*t+1))+1;
}
function limitMS(r,s,d=0){
 const colors=Object.keys(r.amounts).filter(g=>r.amounts[g]>0);
 const floor=Math.max(1,s.flatMS||0);
 const ceiling=s.boostMS||Math.max(floor,...colors.map(g=>60*strength(g)+1));
 const k=[2,6,7,8][s.level]; // twice the speed multiplier
 for(let m=ceiling;m>=floor;){
  const a=computeCycle(r,m,d,s);
  if(a.ok)return m===ceiling&&!s.boostMS?Infinity:m;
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
function limitText(r,s,d=0){
 const m=limitMS(r,s,d);
 if(!m)return '当前参数下无合格矿速';
 if(!Number.isFinite(m))return '换站已覆盖刷新，无矿速上限';
 const label=m===s.boostMS?'实测范围至 ':'有效上限 ';
 return label+m.toLocaleString('en-US')+' MS';
}
function gap(n){return (n<0?'缺 ':'余 ')+Math.abs(n).toLocaleString('en-US')+' 格'}
function marginText(r,a){
 return (!a.ok?'容量不足':a.zeroOK?'零换站也够':'计入换站可用')+' · '+gap(r.count-a.minimum);
}
function zeroText(r,a){return '零换站'+gap(r.count-a.zeroMinimum)}
function paceText(a){
 return a.zeroOK?'无需依赖换站时间':('换站临界约 '+a.criticalHop.toFixed(4)+' 秒/次');
}
function fromQuery(q){
 const raw=Object.fromEntries(Object.entries(skillDefaults).map(([k,v])=>[k,typeof v==='boolean'?(q.has(k)?q.get(k)==='1':v):Number(q.get(k)??v)]));
 return skillFrom(raw,legacyFrom(q));
}
return {strength,ticksAt,skillDefaults,referenceSkill,skillFrom,ability,validSkill,needFor,computeCycle,limitMS,limitText,marginText,zeroText,paceText,legacyFrom,fromQuery};
})();
