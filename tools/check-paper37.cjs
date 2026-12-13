// Run with Node.js 18+ on the site or from the extracted audit kit.
// Exercise the same functions as the browser. No price service and no DOM are needed.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const root = fs.existsSync(path.join(__dirname, 'capacity.js')) ? __dirname : path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const ctx = {window:{}, document:{addEventListener(){}}, URLSearchParams, atob, btoa, TextEncoder, TextDecoder};
vm.createContext(ctx);
for (const f of ['routes.js','routes37.js','ch37.js','speed37.js','capacity.js','duo-data.js','duo.js'])
  vm.runInContext(read(f),ctx,{filename:f});
const {RouteFit:F,CH37:C,Duo} = ctx.window;
const lines = read('app.js');
const part = (a,b) => {
  const i=lines.indexOf(a), j=lines.indexOf(b,i+1);
  assert(i>=0 && j>i,'update source markers '+a);
  return lines.slice(i,j);
};
Object.assign(ctx,{CH37:C,Duo,RouteFit:F,computeCycle:F.computeCycle,catalogue:[...C.index.values()]});
vm.runInContext([
  'const area=r=>r.width*r.depth,volume=r=>area(r)*r.height;',
  part('const bpCount=', 'const pctBP='),
  part('function contact(', 'function exposureLabel('),
  part('const npc=', 'const gems='),
  part('function evaluateMF(', "$('prices').innerHTML"),
  part('function bzTaxPercent(', 'const selectedTax='),
  part('function crc16(', 'function decodeTeam('),
  part('function optionsFor(', 'let initialAssignment='),
  'Object.assign(window,{optionsFor,partySearch,npc,bzSale,bzTaxPercent});'
].join('\n'),ctx);
const {optionsFor,partySearch,npc,bzSale,bzTaxPercent}=ctx.window;
const skill=F.fromQuery(new URLSearchParams()), ms=8715+skill.bonus;
const profile={ms,skill,prices:npc,d:4,kind:'all',relax:false,tol:5,exclude:0,maxArea:0,maxHops:0,minBP:0,tax:0,avoid:[]};
const near=(v,w,e=1e-6)=>assert(Math.abs(v-w)<=e,[v,w].join(' vs '));
const all=ctx.catalogue, main=all.filter(r=>C.allowed(r,skill));
assert.equal(main.length,2005);
assert.equal(all.filter(r=>r.whole).length,2048);
assert.equal(all.reduce((x,r)=>x+r.count,0),2331601);
assert.equal(all.reduce((x,r)=>x+r.hops,0),76950);
assert.equal(Math.min(...all.flatMap(r=>r.gains)),12);
let far=0;
for (const r of all) {
  assert.equal(r.gains.reduce((a,b)=>a+b,0),r.count);
  assert.equal(new Set(r.points.map(String)).size,r.hops);
  let d2=0;
  r.points.forEach(([x,y,z],i)=>{
    const [a,b,c]=r.points[(i+1)%r.hops];
    assert(y>=31&&y<=63);
    for (const e of [227,254]) d2=Math.max(d2,
      (Math.abs(100*(a-x))+30)**2+(Math.abs(100*(b-y)+50-e)+30)**2+(Math.abs(100*(c-z))+30)**2);
  });
  assert(d2<=5500**2);
  near(Math.sqrt(d2)/100,r.maxWarp,0.0000051);
  far=Math.max(far,Math.sqrt(d2)/100);
}
near(far,54.99069,.0000051);
console.log('All edges including closure:',far,'blocks max');
const doc=read('math.html');
const examples=JSON.parse(doc.split('<script id="vectors37" type="application/json">')[1].split('</script>')[0]);
for(const t of examples) {
  const r=C.ids.get(t.uid);
  for (const [k,v] of Object.entries(t)) assert.deepEqual(v,JSON.parse(JSON.stringify(r[k])),t.uid+' '+k);
}
const counts = [[0,710,186],[1,897,232],[2,1098,304],[3,1192,333],[4,1352,370],[6,1729,515],[8,1880,575]];
for(const [d,n,small] of counts) {
  const filter=(strict37,compact37)=>main.filter(r=>C.allowed(r,{...skill,compact37})&&F.computeCycle(r,ms,d,{...skill,strict37}).ok);
  assert.equal(filter(false,false).length,n); assert.equal(filter(false,true).length,small);
  assert.equal(filter(true,false).length,407); assert.equal(filter(true,true).length,102);
  console.log('transfer',d,'ordinary / compact / replay / compact replay',n,small,407,102);
}
const example=C.ids.get('5065569C3B'), ref=C.ref;
const a=F.computeCycle(example,ms,4,skill);
near(a.ideal,312.684161);near(a.margin,68.518165);near(a.period,384.364746);
assert.equal(a.minimum,758);assert.equal(a.zeroMinimum,933);
assert.equal(F.limitMS(example,skill,4)-skill.bonus,12624);
const v=r=>F.rateFactor(r,ms,4,skill,F.computeCycle(r,ms,4,skill).period);
const price=(v(ref)*926*2.56/v(example)-300*2.2-466*2.56)/204;
near(price,2.445835);
console.log('Two-route net Sapphire intersection',price);
near(bzSale('Topaz',2.55,bzTaxPercent('normal',0)).effective,2.56);
near(bzSale('Sapphire',3,bzTaxPercent('derpy',2)).effective,2.88);
const list=p=>optionsFor(p,p.avoid).filter(x=>x.ok).sort((a,b)=>b.rate-a.rate||a.space-b.space);
for(const [prices,ids] of [[npc,['36E96F7597','E623B63F83','2CC0E6BB31']],
  [{...npc,Ruby:2.2,Sapphire:3},['33EEB8E711','C7DA8D1295','74D07170B9']]]) {
  const rows=list({...profile,prices});
  for(const [j,t] of [0,3,5].entries()){
    const p=C.pick(rows,t,prices,npc);
    assert.equal(p.r.uid,ids[j]);
    console.log('tol',t,p.r.uid,(p.rate/rows[0].rate*100).toFixed(4),p.r.width*p.r.depth,p.r.H);
  }
}
// Exhaustive comparison of the 2-seat primary and maximin objectives on a real subgraph.
const base={...profile,skill:{...skill,strict37:true,compact37:true}};
const seats=[base,{...base,ms:8815+skill.bonus}];
const room=partySearch(seats,10).joint;
const [l,r]=seats.map(list);
let loss=Infinity, floor=-Infinity, legal=0;
for(const x of l) for(const y of r){
  if(Duo.conflict(x.r.id,y.r.id))continue;
  legal++;
  const i=x.rate/l[0].rate,j=y.rate/r[0].rate;
  loss=Math.min(loss,.4*(1-i)+.6*(1-j)+.5*(1-Math.min(i,j)));
  floor=Math.max(floor,Math.min(i,j));
}
assert.equal(l.length,102); assert.equal(r.length,77); assert.equal(legal,6288);
near(loss,.020026183206); near(floor,.977748685327);
near(loss,room.best.loss,1e-11); near(floor,room.fair.floor,1e-11);
console.log('Party brute force',l.length,r.length,legal,'loss',loss,'floor',floor);
console.log('PASS paper37');
