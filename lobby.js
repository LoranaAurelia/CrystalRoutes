'use strict';
const $=id=>document.getElementById(id);
const byId=new Map(routes.map(r=>[r.id,r]));
const query=new URLSearchParams(location.search);
let take37=24,filter37='';
const label=r=>r.gem+' · '+(r.zone==='MF'?'MF':'非 MF')+' · '+r.count+' 格 · '+r.hops+' 跳 · '+r.version+(r.uid?' · '+r.uid:'');
const coords=box=>box.map(([lo,hi],i)=>'XYZ'[i]+' '+lo+'–'+hi).join(' · ');
const place=r=>r.sectors.join(' / ')+(r.zone==='MF'?' 下方 MF':'');
const pct=(n,total)=>(100*n/total).toFixed(1)+'%';
const empty={count:0,full:0,veins:0,pads:0,stops:[],blocked:[],cooling:[]};
const sorted=[...routes].sort((a,b)=>a.gem.localeCompare(b.gem)||a.zone.localeCompare(b.zone)||a.count-b.count);
let members=[...new Set([query.get('route'),...query.getAll('with')])].filter(id=>byId.has(id)).map(id=>byId.get(id));
if(query.get('route')&&!byId.has(query.get('route'))){
 const note=document.createElement('p');note.className='notice';
 note.textContent='原路线已下架或链接无效。请核对当前选中的路线。';
 document.querySelector('.lobby').prepend(note);
}
if(!members.length)members=[byId.get('Topaz_R3_930')];
let tab=['safe','all','overlap'].includes(query.get('tab'))?query.get('tab'):(members[0].overlapCount?'overlap':'safe');
let focus=query.get('compare');
let zoom=false;
for(const r of sorted)$('base').add(new Option(label(r),r.id));
$('gem').add(new Option('仅单矿','single'));
$('gem').add(new Option('仅混矿','mix'));
for(const gem of new Set(sorted.flatMap(r=>Object.keys(r.amounts))))$('gem').add(new Option('含 '+gem,gem));
$('gem').value=query.get('gem')||'';
$('cool').checked=query.get('cool')==='1';

function compare(a,b){
  if(a.uid||b.uid){
   if(!Duo.conflict(a.id,b.id)&&!$('cool').checked)return {a,b,left:empty,right:empty,blocked:0,safe:true};
   return LobbyPair37(a,b,$('cool').checked);
  }
  const left=pairs[a.id][b.id]||empty,right=pairs[b.id][a.id]||empty;
  const extra=$('cool').checked;
  const blocked=left.blocked.length+right.blocked.length+(extra?left.cooling.length+right.cooling.length:0);
  return {a,b,left,right,blocked,safe:!left.count&&!left.pads&&!blocked};
}
function locationInfo(r){
  return `<p class="where">${place(r)}</p>
    <small>整脉与平台　${coords(r.bounds)}</small>
    <small>可采矿格　${coords(r.oreBounds)}</small>
    <small>主环垫脚　${coords(r.padBounds)}</small>`;
}
function links(r){
  return `<a href="preview/${r.id}.html" target="_blank" rel="noopener">三维预览 ↗</a>
          <a href="index.html?route=${r.id}">下载路线</a>`;
}
function describe(pair){
  const {a,b,left,right,safe}=pair;
  const n=left.count;
  const lines=[];
  if(n)lines.push(`共享 <b>${n} 格</b>（整块 ${left.full}，板 ${n-left.full}），占厅内这条的 <b>${pct(n,a.count)}</b>，占候选的 <b>${pct(n,b.count)}</b>。`);
  else lines.push('共享矿格 0。');
  if(n&&(a.isMixed||b.isMixed))lines.push('重合矿种 '+Object.entries(left.amounts).map(([g,q])=>g+' '+q).join('、')+'。');
  if(left.veins)lines.push('共同涉及 '+left.veins+' 条矿脉。');
  if(left.pads)lines.push('共用 '+left.pads+' 个主平台。');
  if(pair.blocked)lines.push('存在平台干扰，展开查看站号。');
  const detail=[];
  for(const [side,d] of [['厅内',left],['候选',right]]){
    if(d.stops.length)detail.push(side+'涉及共享矿格的站点　'+d.stops.join('、'));
    if(d.blocked.length)detail.push(side+'受对方主平台影响　'+d.blocked.join('、'));
    if($('cool').checked&&d.cooling.length)detail.push(side+'含散热台时额外受影响　'+d.cooling.join('、'));
  }
  return `<div class="pair"><small>对照厅内 · ${label(a)}</small>
    <p class="${safe?'good':'caution'}">${lines.join(' ')}</p>
    ${detail.length?'<details><summary>查看涉及站点</summary><p>'+detail.join('</p><p>')+'</p></details>':''}</div>`;
}
function drawMap(other){
  const ctx=$('world').getContext('2d');
  $('mapName').textContent=other?'对照 · '+label(other):'仅显示厅内路线';
  $('zoom').textContent=zoom?'查看全图':'放大路线';
  ctx.resetTransform();
  ctx.fillStyle='#14101d';ctx.fillRect(0,0,640,640);
  const visible=other?[...members,other]:members;
  const span=axis=>[Math.min(...visible.map(r=>r.bounds[axis][0])),Math.max(...visible.map(r=>r.bounds[axis][1]))];
  const [x0,x1]=span(0),[z0,z1]=span(2);
  const scale=zoom?Math.max(1,560/Math.max(x1-x0+1,z1-z0+1)):1;
  if(scale>1){
    ctx.translate(320,320);
    ctx.scale(scale,scale);
    ctx.translate(192-(x0+x1+1)/2,192-(z0+z1+1)/2);
  }
  ctx.strokeStyle='#30263f';ctx.lineWidth=1;
  for(let i=0;i<=640;i+=40){
    ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,640);ctx.moveTo(0,i);ctx.lineTo(640,i);ctx.stroke();
  }
  ctx.strokeStyle='#65536e';ctx.beginPath();ctx.moveTo(320,0);ctx.lineTo(320,640);ctx.moveTo(0,320);ctx.lineTo(640,320);ctx.stroke();
  ctx.fillStyle='#342a40';ctx.fillRect(282,282,76,76);
  ctx.fillStyle='#d4c1e0';ctx.font='22px system-ui';ctx.textAlign='center';
  for(const [name,x,z] of [['Jungle',155,170],['Mithril Deposits',480,170],['Goblin Holdout',155,490],['Precursor Remnants',480,490],['核心',320,328]]){
    if(scale===1)ctx.fillText(name,x,z);
  }
  function plot(r,color,dashed){
    const [[x,X],,[z,Z]]=r.bounds;
    ctx.strokeStyle=color;ctx.fillStyle=color+'1c';ctx.lineWidth=2/scale;
    ctx.fillRect(x-192,z-192,X-x+1,Z-z+1);
    ctx.setLineDash([7,6]);ctx.strokeRect(x-192,z-192,X-x+1,Z-z+1);
    ctx.setLineDash(dashed?[5/scale,3/scale]:[]);ctx.lineWidth=3/scale;ctx.beginPath();
    for(const [a,,b] of r.points)ctx.lineTo(a-191.5,b-191.5);
    ctx.closePath();ctx.stroke();ctx.setLineDash([]);
  }
  for(const r of members)plot(r,'#ff9fce',false);
  if(other){
    plot(other,'#71f4dc',true);
    ctx.fillStyle='#ffcc53';
    const target=new Set(oreCoords37(other));
    for(const r of members){
      for(const q of oreCoords37(r)){
        if(target.has(q))ctx.fillRect(Math.floor(q/229376)-192,q%1024-192,1,1);
      }
    }
  }
}
function shareURL(){
  const url=new URL(location.href);
  url.search='';url.hash='';
  url.searchParams.set('route',members[0].id);
  for(const r of members.slice(1))url.searchParams.append('with',r.id);
  url.searchParams.set('tab',tab);
  if(focus)url.searchParams.set('compare',focus);
  if($('gem').value)url.searchParams.set('gem',$('gem').value);
  if($('cool').checked)url.searchParams.set('cool','1');
  Duo.save(url.searchParams);return url.href;
}
function render(){
  $('base').value=members[0].id;
  $('members').innerHTML=members.map((r,i)=>`<section class="member">${i?'<button class="link remove" data-remove="'+r.id+'">移除</button>':''}
    <b>${label(r)}</b>${RouteCards.composition(r,true)}${locationInfo(r)}<div class="rowLinks">${Duo.badge(r.id)}${Duo.lmt(r.id)}${links(r)}</div></section>`).join('');
  for(let i=1;i<members.length;i++){
    for(const a of members.slice(0,i)){
      const pair=compare(a,members[i]);
      if(!pair.safe)$('members').insertAdjacentHTML('beforeend','<strong>厅内路线需协调 · '+label(members[i])+'</strong>'+describe(pair));
    }
  }
  const filter=$('gem').value;
  const candidates=sorted.filter(r=>Duo.allows(r.id)&&!members.includes(r)&&(!filter||(filter==='mix'?!!r.isMixed:filter==='single'?!r.isMixed:!!r.amounts[filter]))).map(r=>{
    const checks=members.map(a=>compare(a,r));
    return {r,checks,safe:checks.every(p=>p.safe),largest:Math.max(...checks.map(p=>p.left.count))};
  });
  const groups={overlap:candidates.filter(c=>c.largest>0),safe:candidates.filter(c=>c.safe),all:candidates};
  const labels={overlap:'共享矿格',safe:'可同挖',all:'全部路线'};
  for(const btn of document.querySelectorAll('[data-tab]')){
    const key=btn.dataset.tab;
    btn.textContent=labels[key]+' '+groups[key].length;
    btn.setAttribute('aria-pressed',String(tab===key));
  }
  const list=groups[tab].sort((a,b)=>b.largest-a.largest);
  if(!list.some(c=>c.r.id===focus))focus=list[0]?.r.id;
  const fresh=[members.map(r=>r.id),filter,tab,Duo.active.keys,$('cool').checked].join('/');
  if(fresh!==filter37){filter37=fresh;take37=24}
  const shown37=list.slice(0,take37);
  if(focus&&!shown37.some(t=>t.r.id===focus)){const m=list.find(t=>t.r.id===focus);if(m)shown37.unshift(m)}

  const other=byId.get(focus);
  drawMap(other);
  $('summary').textContent='厅内 '+members.length+' 条 · '+(other?'地图对照 '+label(other):'当前筛选没有候选，可切换分类或宝石。');
  $('matches').innerHTML=shown37.map(({r,checks,safe})=>`<article class="candidate ${focus===r.id?'focused':''}">
    <h3>${label(r)}</h3>${RouteCards.composition(r,true)}<small>零换站、满技能、无连锁、含 Sky Mall · ${RouteFit.limitText(r,RouteFit.referenceSkill)}</small>
    <details><summary>${place(r)} · 坐标范围</summary>${locationInfo(r)}</details>
    ${checks.map(describe).join('')}
    <div class="rowLinks"><button class="outline" data-map="${r.id}">地图对照 ↑</button>
    ${Duo.badge(r.id)}${Duo.lmt(r.id)}${links(r)}${safe?'<button class="primary" data-add="'+r.id+'">加入大厅</button>':''}</div></article>`).join('');
  if(list.length>take37){
   const more=document.createElement('button');more.className='outline';more.textContent='再看 24 条 · 剩余 '+(list.length-take37);
   more.onclick=()=>{take37+=24;render()};$('matches').append(more);
  }
  if(location.protocol!=='file:')history.replaceState(null,'',shareURL());
}
Duo.mount(render);
$('findKey').onclick=()=>{
 const v=$('baseKey').value.trim().toUpperCase();const r=Duo.codes.get(v)||Duo.ids.get(CH37.ids.get(v)?.id);
 if(!r||!byId.has(r.id)){$('keyNote').textContent='请填有效的宝石路线码。秘银请到秘银页避让。';return}
 $('keyNote').textContent=r.label;$('base').value=r.id;tab='safe';$('base').onchange();
};
$('baseKey').onkeydown=e=>{if(e.key==='Enter')$('findKey').click()};
$('base').onchange=()=>{members=[byId.get($('base').value),...members.slice(1).filter(r=>r.id!==$('base').value)];render()};
$('gem').onchange=render;
$('cool').onchange=render;
$('zoom').onclick=()=>{zoom=!zoom;drawMap(byId.get(focus))};
$('share').onclick=async()=>{
  try{await navigator.clipboard.writeText(shareURL());$('share').textContent='已复制';setTimeout(()=>$('share').textContent='复制大厅选线链接',1800)}
  catch{window.prompt('复制大厅选线链接',shareURL())}
};
document.querySelector('.lobby').onclick=e=>{
  const action=e.target.closest('button')?.dataset;
  if(!action)return;
  if(action.tab)tab=action.tab;
  else if(action.remove)members=members.filter(r=>r.id!==action.remove);
  else if(action.add){members.push(byId.get(action.add));tab='safe'}
  else if(action.map)focus=action.map;
  else return;
  render();
  if(action.map)document.querySelector('figure').scrollIntoView({block:'center'});
  if(action.add)document.querySelector('.lobbyControls').scrollIntoView({block:'start'});
};
render();
