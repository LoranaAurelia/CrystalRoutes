'use strict';
window.RouteFit=(()=>{
const strength=g=>g==='Ruby'?@{ mining.ruby }@:g==='Topaz'?@{ mining.topaz }@:@{ mining.bp7 }@;
const ticksAt=(g,ms)=>ms>60*strength(g)?1:Math.max(4,30*strength(g)/Math.max(1,ms));
const tickText=(g,ms)=>ticksAt(g,ms).toFixed(2);

const skillDefaults={boostOn:true,core:true,blue:true,tank:'10',hunt:'10',sky:true,flow:true,professional:true,lapidary:true,gemzie:true,compact37:false,strict37:false};
const referenceSkill={level:3,tank:10,hunt:10,sky:true,delay:0,boostMS:0,realCD:0,flatMS:0,spread:0};
const legacyKeys=['delay','boostMS','realCD','flatMS','gemSpread'];
function legacyFrom(q){
 const old=Object.fromEntries(legacyKeys.map(k=>[k,Number(q.get(k)||0)]));
 return Object.values(old).some(v=>v!==0)?old:null;
}

function skillFrom(raw,old=null){
 const pro=!old&&raw.professional?(raw.blue?@{ mining.blue_pro }@:@{ mining.pro }@):0;
 const flat=pro+(!old&&raw.lapidary?@{ mining.lapidary }@:0);
 const s={...referenceSkill,...raw,level:raw.boostOn?1+Number(raw.core)+Number(raw.blue):0,
  flatMS:flat,spread:raw.gemzie?@{ mining.spread }@:0};

 if(old){
  s.spread=old.gemSpread;
  if(s.level)Object.assign(s,old,{realCD:s.sky?0:old.realCD,flatMS:old.boostMS?0:old.flatMS});
 }
 s.bonus=flat+(!old&&raw.flow?@{ mining.flowstate }@:0);
 return s;
}
function ability(ms,s){
 const duration=[0,10,15,20][s.level],cooldown=(!s.sky&&s.realCD)||@{ mining.cooldown }@*(1-s.tank/100)*(1-s.hunt/100)*(s.sky ? .8 : 1);
 const cycle=cooldown+(s.delay||0);
 return {duration,cooldown,cycle,u:duration/cycle,high:duration?(s.boostMS||ms+(ms-(s.flatMS||0))*[0,2,2.5,3][s.level]):ms};
}
function validSkill(s,ms){
 return [0,1,2,3].includes(s.level)&&[0,2,4,6,10].includes(s.tank)&&Number.isInteger(s.hunt)&&s.hunt>=0&&s.hunt<=10&&
 Number.isSafeInteger(s.flatMS)&&s.flatMS>=0&&(!ms||s.flatMS<=ms)&&s.spread>=0&&s.spread<=10000&&s.delay>=0&&s.delay<=3600&&Number.isSafeInteger(s.boostMS)&&s.boostMS>=0&&s.boostMS<=9999999999&&(!s.boostMS||s.boostMS>=ms)&&
 (!s.realCD||s.realCD>=20&&s.realCD<=3600);
}
// Derive peak conditions from the non-weather panel once. Front Loaded is additive gemstone speed.
function pressure(ms,s){
 const peak=ms+@{ mining.rockfall }@+@{ mining.front_loaded }@;
 const forced={...s,flatMS:(s.flatMS||0)+@{ mining.front_loaded }@,realCD:0,boostMS:0,delay:0};
 return {ms:peak,...ability(peak,forced)};
}
function cycle(r,ms,d,s,a){
 let normal=0,boost=0,longest=0;
 for(const g in r.amounts){
  const n=r.amounts[g];if(!n)continue;
  const t=ticksAt(g,ms);
  normal+=n*t/20;boost+=n*ticksAt(g,a.high)/20;longest=Math.max(longest,t);
 }
 const window=@{ mining.respawn }@+Math.ceil(longest-1e-10)/20;
 const ideal=1/((1+(s.spread||0)/100)*((1-a.u)/normal+a.u/boost));
 const transfer=normal*d*r.hops/r.count;
 const lap=ideal+transfer,period=Math.max(lap,window);
 return {window,ideal,normal,boost,transfer,lap,period};
}
function needFor(g,ms,_d,s){
 const a=pressure(ms,s),t=ticksAt(g,a.ms),f=ticksAt(g,a.high);
 return Math.floor((@{ mining.respawn*20 }@+Math.ceil(t-1e-10))*((1-a.u)/t+a.u/f)*(1+(s.spread||0)/100)+1e-9)+1;
}
function tested(r,ms,s){
 if(r.zone==='CH'||s.boostMS||s.realCD||s.delay||!r.proof||!s.strict37||s.tank!==10||s.hunt!==10||s.spread!==@{ mining.spread }@)return null;
 const base=ms-s.flatMS-@{ mining.flowstate }@;
 if(s.level===3&&s.flatMS===@{ mining.blue_pro + mining.lapidary }@){
  if(base===8715)return r.proof[s.sky?'high':'blue']??false;
  if(!s.sky)return null;
  const t=window.speedChecks48?.[base];
  if(t)return t[r.uid]??false;
 }
 if(s.level===2&&s.flatMS===@{ mining.pro + mining.lapidary }@&&base===8715)return r.proof[s.sky?'s2mall':'base']??false;
 return null;
}
function computeCycle(r,ms,d,s){
 const a=ability(ms,s),p=pressure(ms,s);
 const current=cycle(r,ms,d,s,a),stress=cycle(r,p.ms,d,s,p);
 const {window:win,ideal,lap,transfer}=stress;
 const required=seconds=>Math.max(1,Math.floor(r.count*seconds/ideal+1e-9)+1);
 const minimum=required(win-transfer),zeroMinimum=required(win);
 const proof=tested(r,ms,s);
 return {lap,period:current.period,wait:Math.max(0,win-lap),capacity:lap/win,ideal,margin:lap-win,ok:r.count>=minimum&&proof!==false,
  normal:current.normal,boost:current.boost,transfer:current.transfer,stressTransfer:transfer,currentLap:current.lap,
  window:win,zeroMinimum,zeroOK:r.count>=zeroMinimum,zeroMargin:ideal-win,criticalHop:Math.max(0,(win-ideal)/r.hops),
  u:a.u,high:a.high,cycle:a.cycle,spread:s.spread||0,minimum,mixed:Object.keys(r.amounts).length>1,peak:p.ms,proof};
}
function rateFactor(r,ms,d,s,period){

 const fortune=ms-s.flatMS>=@{ 8715+mining.flowstate }@?2167:ms-s.flatMS>=@{ 6950+mining.flowstate }@?1650:1250;
 let v=6/period;
 for(const [speed,mf,n]of [[230,32.5,2],[@{ mining.rockfall }@,65,1]]){
   const b=ms+speed;
   v+=n*(1+mf/(100+fortune+194))/cycle(r,b,d,s,ability(b,s)).period;
 }
 return v/9;
}
// Search on each smooth tick interval separately. At the 4-tick floor, instant mine,
// or an integer refresh guard change the feasibility predicate can jump.
function limitMS(r,s,d=0){
 const colors=Object.keys(r.amounts).filter(g=>r.amounts[g]>0);
 const floor=Math.max(1,(s.flatMS||0)+1),hi=210001;
 const ok=m=>{const p=pressure(m,s),c=cycle(r,p.ms,d,s,p);return c.lap>c.window+1e-9};
 if(ok(hi))return Infinity;
 const checkpoints=new Set([hi,floor]);
 const offset=@{ mining.rockfall + mining.front_loaded }@;
 const mult=[1,3,3.5,4][s.level],flat=(s.flatMS||0)+@{ mining.front_loaded }@;
 for(const g of colors){
  const h=strength(g);
  const edge=x=>{if(x>floor&&x<=hi)checkpoints.add(x)};
  edge(60*h+1-offset);edge(Math.floor((60*h-flat)/mult+flat-offset)+1);
  for(let t=4;t<=35;t++)edge(Math.ceil(30*h/t)-offset);
 }
 let top=hi;
 for(const m of [...checkpoints].sort((a,b)=>b-a)){
  if(m>top)continue;
  if(ok(top))return top;
  if(ok(m)){let low=m,high=top;while(low<high){let mid=Math.ceil((low+high)/2);if(ok(mid))low=mid;else high=mid-1}return low}
  top=m-1;
 }
 return 0;
}
function limitText(r,s,d=0){
 const m=limitMS(r,s,d);
 if(!m)return '当前参数下无合格矿速';
 if(!Number.isFinite(m))return '换站已覆盖刷新';
 return '压力均值上限 · 日常有效 '+m.toLocaleString('en-US')+' MS';
}
function gap(n){return (n<0?'缺 ':'余 ')+Math.abs(n).toLocaleString('en-US')+' 格'}
function marginText(r,a){
 if(a.proof===false)return '极限回放未过 · 仅供复核';
 return (!a.ok?'压力容量不足':a.zeroOK?'压力下零换站也够':'压力下计入换站可用')+' · '+gap(r.count-a.minimum);
}
function zeroText(r,a){return '零换站'+gap(r.count-a.zeroMinimum)}
function paceText(a){return a.zeroOK?'无需依赖换站时间':'换站临界约 '+a.criticalHop.toFixed(3)+' 秒/次'}
function fromQuery(q){
 const raw=Object.fromEntries(Object.entries(skillDefaults).map(([k,v])=>[k,typeof v==='boolean'?(q.has(k)?q.get(k)==='1':v):(q.get(k)||v)]));
 raw.tank=Number(raw.tank);raw.hunt=Number(raw.hunt);
 return skillFrom(raw,legacyFrom(q));
}
return {strength,ticksAt,tickText,pressure,rateFactor,skillDefaults,referenceSkill,skillFrom,ability,validSkill,needFor,computeCycle,limitMS,limitText,marginText,zeroText,paceText,legacyFrom,fromQuery};
})();
