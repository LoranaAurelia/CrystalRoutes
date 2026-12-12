'use strict';
// CH37 is additive. A public name contains the gem filters required by LMT.
window.CH37=(()=>{
 const tags=['西北 · Jungle','东北 · Mithril Deposits','西南 · Goblin Holdout','东南 · Precursor Remnants'];
 const rows=window.CH37Raw||[],index=new Map(),ids=new Map(),old=routes.length;
 const lib=['whole','all37','old'];
 for(const [id,family,amounts,full,span,length,bounds,oreBounds,points,gains,whole,H,Hwhole,robust,c2,c3,maxWarp,proof,overlapCount]of rows){
  const names=Object.keys(amounts),count=gains.reduce((s,a)=>s+a,0),hops=points.length;
  const padBounds=[0,1,2].map(i=>[Math.min(...points.map(q=>q[i])),Math.max(...points.map(q=>q[i]))]);
  const sectors=tags.filter((_,i)=>(i%2?bounds[0][1]>512:bounds[0][0]<=512)&&(i>1?bounds[2][1]>512:bounds[2][0]<=512));
  const r={id,uid:id.slice(-10),family,whole,H,Hwhole,robust,c2,c3,maxWarp,proof,version:'CH37',amounts,full,count,panes:count-full,hops,width:span[0],height:span[1],depth:span[2],goal:count,
   length,bounds,oreBounds,points,gains,padBounds,start:points[0],zone:'MF',isMixed:names.length>1,gem:names.join(' + '),
   sectors,overlapCount,history:[count,count,count].join(' / '),cool:{},powderMS:5000,perHop:+(count/hops).toFixed(2),per100:+(100*hops/count).toFixed(2),density:+(1000*count/(span[0]*span[2])).toFixed(2)};
  routes.push(r);index.set(id,r);ids.set(r.uid,r);
 }
 window.CH37Raw=null;
 const ref=ids.get('768DDEA2B7');
 const four=['Jade','Amber','Sapphire','Amethyst'];
 const risk=r=>r.H??Infinity;
 function allowed(r,s){
  if(r.zone!=='MF')return true;
  if(!r.uid)return s.library==='old';
  if(s.library==='old')return false;
  if(s.library!=='all37'&&(!r.whole||four.some(k=>r.amounts[k]&&r.amounts[k]*100<8*r.count)&&four.filter(k=>r.amounts[k]).length===2))return false;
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
  return [r.c2/(ref?.c2||1),r.c3/(ref?.c3||1)];
 }
 function flags(s){
  return Math.max(0,lib.indexOf(s.library))+32*Number(!!s.compact37)+64*Number(!!s.strict37);
 }
 function unpack(n){
  if(!Number.isInteger(n)||n<0||n>127||(n&28)!==0||!lib[n%4])throw Error('配置超出范围');
  return {library:lib[n%4],compact37:!!(n&32),strict37:!!(n&64)};
 }
 return {allowed,ref,pick,preserves,reference,index,ids,flags,unpack,old,loaded:rows.length===2661&&index.size===2661&&ids.size===2661&&!!ref};
})();
