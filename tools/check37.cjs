'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const base=fs.existsSync(path.join(__dirname,'../capacity.js'))?path.join(__dirname,'..'):__dirname;
const ctx={window:{}};vm.createContext(ctx);
for(const f of ['routes.js','routes37.js','ch37.js','speed37.js','capacity.js'])vm.runInContext(fs.readFileSync(path.join(base,f),'utf8'),ctx,{filename:f});
const {RouteFit:F,CH37:C}=ctx.window;assert(C.loaded);
const s=F.fromQuery(new URLSearchParams()),m=8715+s.bonus;
assert.equal(m,10170);assert.equal(F.tickText('Ruby',m),'7.37');assert.equal(F.tickText('Topaz',m),'10.32');assert.equal(F.tickText('Jade',m),'8.85');
assert.equal(F.pressure(m,s).ms,10845);assert(Math.abs(F.pressure(m,s).cooldown-77.76)<1e-8);
assert(Math.abs(F.pressure(m,{...s,sky:false}).cooldown-97.2)<1e-8);
const v=[...C.index.values()].filter(r=>C.allowed(r,s));
assert.equal(v.length,2005);
const eligible=(v,s,d,ms=m)=>v.filter(r=>F.computeCycle(r,ms,d,s).ok);
const strict={...s,strict37:true},high=eligible(v,strict,4);
assert.equal(high.length,407);assert.equal(eligible(v,strict,4,m+100).length,322);
const ordinary=eligible(v,s,4);assert.equal(ordinary.length,1352);
assert.equal(eligible(v,{...strict,sky:false},4).length,681);
for(const r of v){
 const a=F.computeCycle(r,m,4,s),no=F.computeCycle(r,m,0,s);
 assert(Math.abs(no.margin+4*Object.entries(r.amounts).reduce((t,[g,n])=>t+n*30*F.strength(g)/10845/20,0)*r.hops/r.count-a.margin)<1e-8);
 assert(a.minimum<=no.minimum);
 assert(a.ok===(a.margin>1e-8));
 const limit=F.limitMS(r,s,4);
 assert(F.computeCycle(r,limit,4,s).ok);
 assert(!F.computeCycle(r,limit+1,4,s).ok);
}
const floors={Topaz:2.56,Ruby:1.536,Jade:2.048,Amber:2.048,Amethyst:2.048,Sapphire:2.048};
const ns={J:'Jade',A:'Amber',S:'Sapphire',V:'Amethyst'};
const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'expected37.json')));
for(const [cap,targets,red,net,old,newID] of expected){
 const pr={...floors,Ruby:red};
 for(const key of targets)pr[ns[key]]=net;
 const list=high.filter(r=>C.allowed(r,{...s,compact37:cap===1})).map(r=>{
  const [x,y]=C.reference(r);
  const space=.13*Math.log(r.width*r.depth/3096)+.04*Math.log(r.height/33)+.30*Math.log(x)+.10*Math.log(y);
  const rate=Object.entries(r.amounts).reduce((sum,[g,n])=>sum+n*pr[g],0)*F.rateFactor(r,m,4,s,F.computeCycle(r,m,4,s).period);
  return {r,space,rate};
 }).sort((a,b)=>b.rate-a.rate||a.space-b.space);
 const a=C.pick(list,3,pr,floors),b=C.pick(list,5,pr,floors);
 assert.equal(a.r.uid,old);assert.equal(b.r.uid,newID);
 assert(b.rate>=.95*list[0].rate-1e-9&&b.r.H<=a.r.H&&b.r.width*b.r.depth<=a.r.width*a.r.depth);
}
console.log('CH37 PASS',ordinary.length,'ordinary,',high.length,'with replay,',expected.length,'paired pricing cases');
