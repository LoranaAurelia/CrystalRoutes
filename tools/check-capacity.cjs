// Independent forward sweep. Compare every constant-tick interval with the
// descending search, including boundaries where the refresh guard changes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
global.window={};
require(path.join(root,'capacity.js'));
const F=window.RouteFit;
const rows=JSON.parse(fs.readFileSync(path.join(root,'routes.js'),'utf8').replace(/^const routes\s*=\s*/,'').trim().replace(/;$/,''));
const h={Ruby:2500,Topaz:3500,Jade:3000,Amber:3000,Sapphire:3000,Amethyst:3000};
const ticks=(g,m)=>m>60*h[g]?1:Math.max(4,Math.round(30*h[g]/m));
const sample=rows.find(r=>r.id==='MX_Ruby_Amber_Sapphire_5');
const defaults=F.referenceSkill;
for(const [sky,min,next] of [[true,989,1041],[false,953,1009]]){
 const s={...defaults,sky};
 assert.equal(F.limitMS(sample,s),11538);
 assert.equal(F.computeCycle(sample,11000,0,s).minimum,min);
 assert.equal(F.computeCycle(sample,11539,0,s).minimum,next);
}
const full=F.fromQuery(new URLSearchParams('flow=1&professional=1&gemzie=1'));
assert.equal(full.bonus,1355);
assert.equal(F.ability(11000,full).high,41735);
assert.equal(F.fromQuery(new URLSearchParams('professional=1&blue=0')).bonus,750);
for(const [d,min] of [[0,1014],[1,969],[4,834]]){
 const a=F.computeCycle(sample,11000,d,full);
 assert.equal(a.minimum,min);assert.equal(a.zeroMinimum,1014);
 assert.equal(a.ok,d>0);assert.equal(a.zeroOK,false);
}
assert.equal(F.limitMS(sample,full,4),13636);
const lap=F.fromQuery(new URLSearchParams('flow=1&professional=1&lapidary=1'));
assert.equal(lap.bonus,1455);
assert.equal(lap.flatMS,855);
assert.equal(F.ability(11100,lap).high,41835);
assert.equal(F.ticksAt('Topaz',11100),9);
assert.equal(F.skillFrom({...lap,blue:false}).flatMS,850);
assert.equal(F.fromQuery(new URLSearchParams('lapidary=1')).bonus,100);
assert.equal(F.fromQuery(new URLSearchParams('lapidary=1&flatMS=750')).bonus,0);
const edge={amounts:{Topaz:561},count:561,hops:10};
assert.equal(F.computeCycle(edge,11000,4,{...defaults,level:0}).ok,false); // exactly 300.5 s
const profiles=[{},full, {sky:false},{level:0},{level:1,flatMS:450,spread:5},
 {level:2,tank:6,hunt:4,delay:2.4,flatMS:1820},{boostMS:28000,realCD:92},{boostMS:9000,spread:8}];
let checked=0;
for(const change of profiles){
 const s={...defaults,...change},first=Math.max(1,s.flatMS),last=s.boostMS||210001;
 const high=m=>s.level?(s.boostMS||Math.floor(m+(m-s.flatMS)*[0,2,2.5,3][s.level])):m;
 const u=[0,10,15,20][s.level]/((s.realCD||120*(1-s.tank/100)*(1-s.hunt/100)*(s.sky ? .8 : 1))+s.delay);
 const ends=[];
 let prev='';
 for(let m=first;m<=last;m++){
  const sig=['Ruby','Topaz','Jade'].map(g=>ticks(g,m)+'/'+ticks(g,high(m))).join(',');
  if(m>first&&sig!==prev)ends.push(m-1);
  prev=sig;
 }
 ends.push(last);
 for(const r of rows)for(const d of [0,1,4,8]){
  const parts=Object.entries(r.amounts);
  let max=0;
  for(const m of ends){
   let a=0,b=0,t=0;
   for(const [g,n] of parts){
    const v=ticks(g,m);a+=n*v;b+=n*ticks(g,high(m));t=Math.max(t,v);
   }
   const required=r.count*(6000+t-d*r.hops*a/r.count)*((1-u)/a+u/b)*(1+s.spread/100);
   if(r.count>required+1e-9)max=m;
  }
  assert.equal(F.limitMS(r,s,d),max,r.id+' '+JSON.stringify(change));
  if(max)assert.equal(F.computeCycle(r,max,d,s).ok,true);
  if(max>=first&&max<last)assert.equal(F.computeCycle(r,max+1,d,s).ok,false);
  checked++;
 }
}
console.log('Capacity limits verified:',checked);
