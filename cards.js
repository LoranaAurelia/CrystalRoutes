'use strict';
// The history entry owns its filters. Browser form restoration can run after
// pageshow, so reconcile the controls and the derived result list together.
const RouteCards=(()=>{
 const el=id=>document.getElementById(id);
 const page=location.pathname.split('/').pop()||'index.html';
 const views=['iso','top','side'],labels=['斜视','俯视','侧视'];
 const modes=new Map();
 const initial=history.state?.cr;
 const incoming=new URLSearchParams(location.search);
 let timer,batch=0,edited=false;
 function thumb(id,height){
  if(batch++===0)queueMicrotask(()=>{batch=0});
  const mode=modes.get(id)||'iso';
  return `<div class="mini" data-id="${id}">
   <a href="preview/${id}.html" aria-label="打开 ${id} 三维预览">${id.startsWith('CH37_')?'<canvas class="mini37" data-view="'+mode+'" width="720" height="438" aria-label="计量矿格与闭环站位"></canvas>':`<img loading="${batch<=4?'eager':'lazy'}" decoding="${batch<=4?'auto':'async'}"  width="720" height="438" src="thumbs/${id}-${mode}.webp" alt="可采矿格与闭环站位">`}<span>逐站预览 ↗</span></a>
   <div class="miniBar"><small>起点 · 高差 ${height} 格</small><div role="group" aria-label="投影视角">${views.map((v,i)=>`<button type="button" data-view="${v}" aria-pressed="${mode===v}">${labels[i]}</button>`).join('')}</div></div></div>`;
 }
 function detailKey(v){
  return v.id||((v.closest('[id]')?.id||'page')+'/'+(v.querySelector('summary')?.textContent||'').slice(0,48));
 }
 function snapshot(){
  const q=new URLSearchParams();window.Duo?.save(q);
  if(page==='mithril.html'){
   for(const k of ['speed','spread','metalMS','metalOn','metalCycle','metalRespawn'])if(el(k)?.value)q.set(k,el(k).value);
   if(el('burst').checked)q.set('burst','1');
  }else if(page==='lobby.html'){
   const u=new URL(shareURL());u.searchParams.forEach((v,k)=>q.append(k,v));
   if(zoom)q.set('zoom','1');
  }else{
   if(typeof savePlan==='function')savePlan(q);
   if(selectedGem())q.set('gem',selectedGem());
   if(el('speed').value)q.set('ms',el('speed').value);
   if(mixedMode.checked){q.set('mix',[...wanted].join(','));if(el('gem').value)q.set('single',el('gem').value)}
   if(el('flexible').checked)q.set('flex','1');
   if(el('preset').value)q.set('preset',el('preset').value);
   if(el('bp20').checked)q.set('bp20','1');
   if(el('zone').value)q.set('zone',el('zone').value);
   q.set('sort',el('sort').value);
   if(limit>12)q.set('limit',limit);
   if(el('others').open)q.set('others','1');
  }
  const open=[...document.querySelectorAll('details[open]')].map(detailKey);
  if(typeof restLimit!=='undefined')q.set('restLimit',restLimit);
  const extra=typeof flow==='undefined'?{}:{
   pins:flow.pins,compare:el('compareDialog').open,download:el('download').open?el('details').querySelector('[data-route]')?.dataset.route:null,
   mixState:{touched:flow.mixedTouched,configured:configuredMix,wanted:[...wanted],flex:el('flexible').checked,preset:el('preset').value,bp20:el('bp20').checked},
   modalY:[el('compareDialog').scrollTop,el('download').scrollTop]
  };
  return {q:q.toString(),y:scrollY,m:[...modes],open,...extra};
 }
 function save(){
  const s=snapshot();
  try{history.replaceState({cr:s},'')}catch{}
  return s;
 }
 function restore(s){
  const q=s?new URLSearchParams(s.q):incoming;
  window.Duo?.load(q);modes.clear();
  for(const pair of s?.m||[])if(Array.isArray(pair)&&views.includes(pair[1]))modes.set(pair[0],pair[1]);
  if(page==='mithril.html'){
   for(const k of ['speed','spread','metalMS','metalOn','metalCycle','metalRespawn'])if(el(k))el(k).value=q.get(k)||'';
   el('burst').checked=q.get('burst')==='1';draw();
  }else if(page==='lobby.html'){
   const ids=[q.get('route'),...q.getAll('with')].filter(id=>byId.has(id));
   if(ids.length)members=[...new Set(ids)].map(id=>byId.get(id));
   if(['safe','all','overlap'].includes(q.get('tab')))tab=q.get('tab');
   if(byId.has(q.get('compare')))focus=q.get('compare');
   zoom=q.get('zoom')==='1';el('gem').value=q.get('gem')||'';el('cool').checked=q.get('cool')==='1';render();
  }else{
   if(typeof loadPlan==='function')loadPlan(q);
   if(s||!linked){
    mixedMode.checked=q.get('gem')==='mix';
    el('gem').value=(mixedMode.checked?q.get('single'):q.get('gem'))||'';
    el('speed').value=q.get('ms')||'';
    el('flexible').checked=q.get('flex')==='1'||(q.get('gem')==='mix'&&!q.has('mix'));
    wanted.clear();
    for(const g of (q.get('mix')??'').split(','))if(Object.hasOwn(colors,g))wanted.add(g);
    configuredMix=mixedMode.checked;
   }
   el('preset').value=q.get('preset')||'';el('bp20').checked=q.get('bp20')==='1';
   el('zone').value=q.get('zone')||'';
   el('sort').value=q.get('sort')||'';
   if(!el('sort').value)el('sort').value='balanced';
   limit=Math.min(300,Math.max(12,Number(q.get('limit'))||12));
   if(typeof flow!=='undefined'){
    flow.pins=Array.isArray(s?.pins)?[...new Set(s.pins.filter(id=>byId.has(id)))].slice(0,2):[];
    const mix=s?.mixState;
    flow.mixedTouched=!!mix?.touched;
    if(mix&&Array.isArray(mix.wanted)){
     configuredMix=!!mix.configured;wanted.clear();
     for(const g of mix.wanted)if(Object.hasOwn(colors,g))wanted.add(g);
     el('flexible').checked=!!mix.flex;el('preset').value=mix.preset||'';el('bp20').checked=!!mix.bp20;
    }
   }
   drawTitle();render();
   if(typeof restPage==='function'){restLimit=Math.min(300,Math.max(12,Number(q.get('restLimit'))||12));el('others').open=q.get('others')==='1';restPage()}
   if(s?.open?.includes('quotaPanel')&&typeof hints==='function')hints();
  }
  if(s?.open)document.querySelectorAll('details').forEach((v,i)=>v.open=s.open.includes(detailKey(v))||s.open.includes(i));
  if(s)window.scrollTo(0,Number(s.y)||0);
  if(s&&typeof flow!=='undefined'){
   if(s.compare&&flow.pins.length)compareDialog();
   if(byId.has(s.download)&&!el('download').open)showDownloads(byId.get(s.download));
   el('compareDialog').scrollTop=Number(s.modalY?.[0])||0;el('download').scrollTop=Number(s.modalY?.[1])||0;
   queueTray();
  }
 }
 let returned;
 if(location.hash.startsWith('#resume=')){
  try{const v=JSON.parse(decodeURIComponent(location.hash.slice(8)));if(typeof v.q==='string'&&Array.isArray(v.m)&&Array.isArray(v.open))returned=v}catch{}
 }
 addEventListener('pageshow',e=>{
  const s=e.persisted?history.state?.cr:(returned||initial);
  setTimeout(()=>{if(edited&&!e.persisted)return;restore(s);if(returned)history.replaceState({cr:s},'',location.href.split('#')[0]);save()},0);
 });
 addEventListener('pagehide',save);
 addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(save,140)},{passive:true});
 for(const type of ['input','change','toggle'])document.addEventListener(type,e=>{if(type!=='toggle'&&e.isTrusted)edited=true;queueMicrotask(save)},true);
 document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-view]');
  if(btn){
   const box=btn.closest('.mini'),id=box.dataset.id,v=btn.dataset.view;
   modes.set(id,v);const mini=box.querySelector('canvas.mini37');if(mini)Ore37.paint(mini,id&&v);else{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)box.querySelector('img').animate([{opacity:.48},{opacity:1}],{duration:200});
   box.querySelector('img').src='thumbs/'+id+'-'+v+'.webp';}
   box.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  }
  queueMicrotask(save);
 });
 function link(e){
  const a=e.target.closest('a[href^="preview/"]');if(!a)return;
  const s=save(),url=new URL(a.href);
  url.searchParams.set('v','fit1');
  const seat=a.closest('[data-player]')?.dataset.player;
  if(seat!==undefined&&typeof partyCache!=='undefined'&&partyCache?.players?.[seat]){
   const {ms,skill,d}=partyCache.players[seat];s.player={ms,skill,d};
  }
  url.hash='from='+encodeURIComponent(JSON.stringify({page,...s}));
  a.href=url.href.replace(new URL('.',location.href).href,'');
 }
 for(const type of ['pointerdown','click','contextmenu'])document.addEventListener(type,link,true);
// The bar spans unique mineable blocks. Use the same ordering for its labels.
const oreColors={Ruby:'#ff748b',Topaz:'#ffc64f',Jade:'#53e1ac',Amber:'#ff8a3f',Sapphire:'#61baff',Amethyst:'#c68afb',灰:'#c8bfd4',绿:'#43daac',蓝:'#80b9ff'};
function composition(r,compact=false){
 const amounts=r.amounts||Object.fromEntries(['灰','绿','蓝'].map((g,i)=>[g,r.counts[i]]));
 const parts=Object.entries(amounts).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
 const bar=parts.map(([g,n])=>`<i style="flex:${n} 0 0;background:${oreColors[g]}"></i>`).join('');
 const rows=parts.map(([g,n])=>{
  const percent=n===r.count?'100':(100*n/r.count).toFixed(1);
  const mark=typeof icon==='function'&&r.amounts&&!compact?icon(g,15):'<i class="oreKey"></i>';
  return `<span class="oreItem" style="--ore:${oreColors[g]}"><span class="oreName">${mark}${g}</span><span class="oreQty">${n.toLocaleString('en-US')} 格</span><span class="orePct">${percent}%</span></span>`;
 }).join('');
 return `<span class="oreMix${compact?' condensed':''}${parts.length===1?' pureOre':''}" role="group" aria-label="每圈可挖矿量占比"><span class="oreBand" aria-hidden="true">${bar}</span><span class="oreRows">${rows}</span></span>`;
}


 return {thumb,composition};
})();
