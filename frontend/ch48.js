'use strict';
// All entries are generated from an empty catalogue. The public ID is also an LMT ore filter.
window.CH48=(()=>{
 const tags=['西北 · Jungle','东北 · Mithril Deposits','西南 · Goblin Holdout','东南 · Precursor Remnants'];
 const rows=window.CH48Raw||[],index=new Map(),ids=new Map(),old=routes.length;
 // Preserve the two retired library bits only for validating previously issued P2 codes.
 for(const [id,family,amounts,full,span,length,bounds,oreBounds,points,gains,whole,H,Hwhole,robust,c2,c3,maxWarp,proof,overlapCount]of rows){
  const names=Object.keys(amounts),count=gains.reduce((s,a)=>s+a,0),hops=points.length;
  const padBounds=[0,1,2].map(i=>[Math.min(...points.map(q=>q[i])),Math.max(...points.map(q=>q[i]))]);
  const sectors=tags.filter((_,i)=>(i%2?bounds[0][1]>512:bounds[0][0]<=512)&&(i>1?bounds[2][1]>512:bounds[2][0]<=512));
  const r={id,uid:id.slice(-10),family,whole,H,Hwhole,robust,c2,c3,maxWarp,proof,version:'CH48',amounts,full,count,panes:count-full,hops,width:span[0],height:span[1],depth:span[2],goal:count,
   length,bounds,oreBounds,points,gains,padBounds,start:points[0],zone:id.startsWith('CH48_CH_')?'CH':'MF',isMixed:names.length>1,gem:names.join(' + '),
   sectors,overlapCount,history:[count,count,count].join(' / '),cool:{},powderMS:5000,perHop:+(count/hops).toFixed(2),per100:+(100*hops/count).toFixed(2),density:+(1000*count/(span[0]*span[2])).toFixed(2)};
  routes.push(r);index.set(id,r);ids.set(r.uid,r);
 }
 window.CH48Raw=null;
 const ref=[...index.values()].filter(r=>r.family==='T'&&r.count>=930).sort((a,b)=>a.width*a.depth-b.width*b.depth||a.hops-b.hops)[0];
 const four=['Jade','Amber','Sapphire','Amethyst'];
 const risk=r=>r.H??Infinity;
 function allowed(r,s){
  if(r.zone!=='MF')return true;
  if(r.padBounds[1][1]+1>@{ geometry.mf_feet }@)return false;
  if(s.compact37&&(r.width*r.depth>2806||r.H>1))return false;
  return true;
 }
 function preserves(r,base,prices,floor){
  return r.width*r.depth<=base.width*base.depth&&risk(r)<=risk(base)&&
   four.every(k=>!base.amounts[k]||prices[k]<=floor[k]||r.amounts[k]);
 }
 function pick(list,tol,prices,floor){
  if(!list.length)return null;
  function choose(t,base){
   const min=list[0].rate*(1-t/100);let best=null;
   for(const c of list){
    if(c.rate<min-1e-12)continue;
    if(base&&!preserves(c.r,base.r,prices,floor))continue;
    if(!best||c.space<best.space||c.space===best.space&&c.rate>best.rate)best=c;
   }
   return best;
  }
  const base=choose(Math.min(3,tol));
  return tol<=3?base:choose(tol,base);
 }
 function reference(r){
  return r.zone==='CH'?[r.width*r.depth/2806,r.width*r.height*r.depth/92598]:[r.c2/5349.15,r.c3/191940.4];
 }
 function flags(s){
  return (s.originalBits??0)+32*Number(!!s.compact37)+64*Number(!!s.strict37);
 }
 function unpack(n){
  if(!Number.isInteger(n)||n<0||n>127||(n&28)!==0)throw Error('配置超出范围');
  return {originalBits:n&3,compact37:!!(n&32),strict37:!!(n&64)};
 }
 return {allowed,ref,pick,preserves,reference,index,ids,flags,unpack,old,loaded:rows.length===@{ gems }@&&index.size===rows.length&&ids.size===rows.length&&!!ref};
})();
