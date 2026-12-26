function partySearch(players,cap=10){
 if(players.length<2||players.length>4||!Number.isFinite(cap)||cap<0||cap>100)throw Error('需要 2–4 人和有效的损失上限');
 const target=1-cap/100, all=players.map((_,i)=>i), codes=players.map(encodeTeam);
 const order=(a,b)=>codes[a]<codes[b]?-1:codes[a]>codes[b]?1:a-b;
 const solo=players.map(p=>optionsFor(p,p.avoid).filter(x=>p.relax||x.ok)
   .sort((a,b)=>b.rate-a.rate||a.space-b.space||a.r.id.localeCompare(b.r.id)));
 const empty=all.filter(i=>!solo[i].length);
 if(empty.length)return {empty,solo};
 const meets=c=>c&&c.floor>=target-1e-12;
 function room(seats,full){
  const avoid=[...new Set(seats.flatMap(i=>players[i].avoid))];
  const ids=seats.slice().sort(order),n=ids.length;
  // Midranks spread linearly from 2 to 3, reproducing 40:60 for two.
  const weights=ids.map(i=>n===1?1:(2+ids.reduce((s,j)=>s+(players[i].ms>players[j].ms?1:players[i].ms===players[j].ms&&i!==j ? .5 : 0),0)/(n-1))/(2.5*n));
  const lists=ids.map(i=>{
   const a=solo[i].filter(x=>avoid.every(id=>!Duo.conflict(id,x.r.id)));
   return a.map(x=>({...x,seat:i,ratio:x.rate/a[0].rate,keep:x.rate/solo[i][0].rate}));
  });
  const meta={seats,avoid,counts:seats.map(i=>lists[ids.indexOf(i)].length),weights:seats.map(i=>weights[ids.indexOf(i)])};
  if(lists.some(a=>!a.length))return meta;
  function metrics(xs){
   let loss=0,space=0,min=1,floor=1;
   for(let i=0;i<n;i++){
    const x=xs[i];loss+=weights[i]*(1-x.ratio);space+=weights[i]*x.space;
    min=Math.min(min,x.ratio);floor=Math.min(floor,x.keep);
   }
   return {loss:loss+.5*(1-min),space,floor};
  }
  // For every unassigned player the first remaining route optimizes the
  // primary objective independently. Ignore conflicts between them for a bound.
  function solve(mode,inputs,limit=1){
   const compact=mode==='space',fair=mode==='floor',top=[],chosen=Array(n).fill(null);
   const primary=(a,b)=>compact?a.space-b.space:fair?b.floor-a.floor||a.loss-b.loss:a.loss-b.loss;
   const cmp=(a,b)=>primary(a,b)||a.loss-b.loss||a.space-b.space||a.key.localeCompare(b.key);
   function walk(pool,left){
    if(!left.length){
     const m=metrics(chosen);
     if(top.length===limit&&primary(m,top[limit-1])>0)return;
     const key=chosen.map(x=>x.r.id).join('|');
     // Interchanging identical profiles is not a new alternative.
     const signature=chosen.map((x,i)=>codes[ids[i]]+'='+x.r.id).sort().join('|');
     const c={...m,key,signature,items:seats.map(i=>chosen[ids.indexOf(i)])};
     const k=top.findIndex(t=>t.signature===signature);
     if(k>=0){if(cmp(c,top[k])>=0)return;top.splice(k,1)}
     top.push(c);top.sort(cmp);if(top.length>limit)top.pop();
     return;
    }
    const j=left.reduce((a,b)=>pool[a].length<=pool[b].length?a:b),rest=left.filter(i=>i!==j);
    const optimistic=chosen.slice();for(const i of rest)optimistic[i]=pool[i][0];
    for(const x of pool[j]){
     optimistic[j]=x;
     if(top.length===limit&&primary(metrics(optimistic),top[limit-1])>1e-13)break;
     const next=pool.slice();
     for(const i of rest){
      next[i]=pool[i].filter(y=>!Duo.conflict(x.r.id,y.r.id));
      if(!next[i].length)break;
     }
     if(rest.some(i=>!next[i].length))continue;
     chosen[j]=x;walk(next,rest);chosen[j]=null;
    }
   }
   if(inputs.every(a=>a.length))walk(inputs,ids.map((_,i)=>i));
   return top;
  }
  const fair=solve('floor',lists)[0];
  if(!fair||!full)return {...meta,fair};
  const ranked=solve('loss',lists,6),best=ranked[0];
  function candidates(strict,base){
   return lists.map((a,k)=>{
    const p=players[ids[k]],seatIndex=seats.indexOf(ids[k]),limit=strict?Math.min(p.tol,3):p.tol;
    return a.filter(x=>x.ratio+1e-12>=best.items[seatIndex].ratio*(1-limit/100)&&(!base||CH48.preserves(x.r,base.items[seatIndex].r,p.prices,npc)))
    .sort((a,b)=>a.space-b.space||b.rate-a.rate);
   });
  }
  const seed=solve('space',candidates(true))[0];
  const near=candidates(false,seed);
  const pick=solve('space',near)[0];
  const safe=meets(pick)?pick:solve('space',near.map(a=>a.filter(x=>x.keep>=target-1e-12)))[0];
  return {...meta,fair,best,pick,ranked,recommended:safe||fair};
 }
 const joint=room(all,true),result={empty,solo,joint,cap};
 if(meets(joint.fair))return result;
 // Every partition occurs once by placing the next player in an existing or a new room.
 const cache=new Map(),plans=[];
 function split(groups,i){
  if(i===all.length){
   if(groups.length===1)return;
   const rooms=groups.map(g=>{
    const k=g.join(',');
    if(!cache.has(k))cache.set(k,room(g,false));
    return cache.get(k);
   });
   if(rooms.every(r=>meets(r.fair)))plans.push({rooms,floor:Math.min(...rooms.map(r=>r.fair.floor)),
    sum:rooms.flatMap(r=>r.fair.items).reduce((s,x)=>s+x.keep,0)});
   return;
  }
  for(let j=0;j<groups.length;j++)split(groups.map((g,k)=>j===k?[...g,i]:g),i+1);
  split([...groups,[i]],i+1);
 }
 split([],0);
 result.split=plans.sort((a,b)=>a.rooms.length-b.rooms.length||b.floor-a.floor||b.sum-a.sum)[0];
 return result;
}

let initialAssignment=Number(requested.get('assignment'))||0;
let myTeamCode='',partyCache=null;
const guests=()=>Array.from($('guests').querySelectorAll('input'));
const seat=i=>String(i+1).padStart(2,'0');
const guestHelp='可一次粘贴多个 P2- 或 P1- 码，用空格或换行隔开。相同配置可以重复使用。';
function refreshSeats(){
 const fields=guests();
 fields.forEach((x,i)=>{
  x.id=i?'peer'+(i+1):'peer';
  x.parentNode.querySelector('[data-remove]').textContent=fields.length===1?'清空':'移除';x.setAttribute('aria-label',seat(i+1)+' 号玩家配置码');
  x.parentNode.querySelector('b').textContent=seat(i+1);
  x.parentNode.querySelector('[data-remove]').setAttribute('aria-label','移除 '+seat(i+1)+' 号玩家');
 });
 $('partySize').textContent=(fields.length+1)+' / 4';
 $('addGuest').hidden=fields.length>=3;
 $('partyPolicy').hidden=!fields.length;
 $('partyHint').textContent=fields.length?(fields.length===3?'已满 4 人。可移除任一队友。':guestHelp):'队友复制各自的配置码，由一人汇总。最多 4 人。';
}
function addGuest(value=''){
 if(guests().length>=3)return;
 const box=document.createElement('div');box.className='partyGuest';
 box.innerHTML='<b></b><input placeholder="粘贴 P2- 配置码" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" data-clone title="填入 01 当前配置的副本">同 01</button><button type="button" data-remove>移除</button><small></small>';
 const field=box.querySelector('input');field.value=value;
 $('guests').append(box);refreshSeats();return field;
}
$('addGuest').onclick=()=>{const x=addGuest();update();x?.focus()};
$('guests').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const field=b.parentNode.querySelector('input'),i=guests().indexOf(field);
 if(b.hasAttribute('data-clone'))field.value=myTeamCode;
 else if(guests().length===1)field.value='';else b.parentNode.remove();
 refreshSeats();update();(guests()[i]||$('addGuest')).focus();
};
$('guests').addEventListener('paste',e=>{
 if(!e.target.matches('input'))return;
 const parts=e.clipboardData.getData('text').trim().split(/[\s,，;；、]+/);
 if(parts.length<=1)return;
 e.preventDefault();
 const open=[e.target,...guests().filter(x=>x!==e.target&&!x.value.trim())];
 if(parts.length>open.length+3-guests().length){$('partyHint').textContent='空位不足，未粘贴。最多 3 位队友，已有配置会保留。';return}
 parts.forEach((v,i)=>(open[i]||addGuest()).value=v);
 refreshSeats();update();
});
$('copyProfile').onclick=e=>{if(myTeamCode)Duo.copy(myTeamCode,e.currentTarget)};
function playerInfo(p){
 const excluded=teamFields.filter((g,i)=>p.exclude&(1<<i)),a=ability(p.ms,p.skill);
 return `<details><summary>核对个人条件</summary>技能覆盖 ${pct(a.u)} · 持续 ${a.duration} 秒 · 技能中 ${fmt(a.high)} MS · 连锁 ${p.skill.spread}% · 换站用时为单格采时的 ${p.d} 倍 · 空间让利 ${p.tol}%<br>${({all:'纯矿和混矿',pure:'仅纯矿',mix:'仅混矿'})[p.kind]} · 面积 ${p.maxArea||'不限'} · 跳数 ${p.maxHops||'不限'} · BP7 ≥ ${p.minBP}% · ${p.relax?'含需复核':'仅容量合格'} · 排除 ${excluded.join('、')||'无'} · 避让 ${p.avoid.length} 条<br>有效卖价 ${teamFields.filter(g=>!excluded.includes(g)).map(g=>g+' '+Number(p.prices[g].toFixed(6))+'M').join(' · ')}${p.tax?'（已按 '+p.tax+'% 结算）':''}</details>`;
}
