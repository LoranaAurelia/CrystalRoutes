'use strict';
// Load the expanded per-cell evidence only on the dedicated lobby comparison page.
window.LobbyPair37=(()=>{
 const order=new Map(window.CRIndex.map(([id],i)=>[id,i])),cells=new Map(),membership=new Map();
 const text=i=>'M'+String(i+1).padStart(2,'0');
 const names=['Ruby','Topaz','Jade','Amber','Sapphire','Amethyst'];
 const key=([x,y,z])=>(x*224+y)*1024+z;
 function blocks(r){
  if(!cells.has(r.id)){
    const s=atob(Lobby48[order.get(r.id)][0]),data=new Uint32Array(s.length/4);
    for(let i=0;i<data.length;i++){const j=i*4;data[i]=(s.charCodeAt(j)|s.charCodeAt(j+1)<<8|s.charCodeAt(j+2)<<16|s.charCodeAt(j+3)<<24)>>>0}
    cells.set(r.id,data);
  }
  return cells.get(r.id);
 }
 window.oreCoords37=r=>Array.from(blocks(r),v=>v>>>4);
 function member(r){
  if(!membership.has(r.id)){
    const ore=new Map(),pads=new Set(r.points.map(key)),q=blocks(r);
    let j=0;
    for(let i=0;i<r.gains.length;i++)for(let k=0;k<r.gains[i];k++)ore.set(q[j++]>>>4,i);
    membership.set(r.id,{ore,pads});
    if(membership.size>12)membership.delete(membership.keys().next().value);
  }
  return membership.get(r.id);
 }
 const set37=x=>[...x].sort((a,b)=>a-b).map(text);
 function interferes(r,other,main){
   const map=Lobby48[order.get(r.id)][main?1:2],h=new Set(),pts=main||!r.uid?other.points:Object.values(other.cool||{});
   for(const pt of pts){const i=map[key(pt)];if(Number.isInteger(i))h.add(i)}
   return set37(h);
 }
 return (a,b,extra)=>{
  const {ore,pads}=member(a);
  const data=blocks(b),ax=new Set(),bx=new Set(),amounts={};
  let full=0,count=0,t=0;
  for(let i=0;i<b.gains.length;i++)for(let j=0;j<b.gains[i];j++){
    const code=data[t++],s=ore.get(code>>>4);
    if(s!==undefined){
     count++;if(!(code&1))full++;
     const g=names[((code&15)>>1)-1]||'其他';amounts[g]=(amounts[g]||0)+1;
     ax.add(s);bx.add(i);
    }
  }
  const common=b.points.filter(p=>pads.has(key(p))).length;
  const same={count,full,amounts,veins:0,pads:common};
  const left={...same,stops:set37(ax),blocked:interferes(a,b,true),cooling:interferes(a,b,false)};
  const right={...same,stops:set37(bx),blocked:interferes(b,a,true),cooling:interferes(b,a,false)};
  const blocked=left.blocked.length+right.blocked.length+(extra?left.cooling.length+right.cooling.length:0);
  return {a,b,left,right,blocked,safe:!count&&!common&&!blocked&&!Duo.conflict(a.id,b.id)};
 };
})();
