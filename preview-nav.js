(()=>{
 // Load the shared short-code index only after the scene script. This also
 // works when a downloaded preview is opened directly from the file system.
 const css=document.createElement('link');
 css.rel='stylesheet';css.href='../duo.css?v=lmt22';document.head.append(css);
 for(const name of ['duo-data.js','duo.js']){
  const script=document.createElement('script');
  script.async=false;script.src='../'+name+'?v=lmt22';
  if(name==='duo.js')script.onload=()=>window.Duo?.preview();
  document.head.append(script);
 }
 const brand=document.querySelector('header .brand');
 try{
  const state=JSON.parse(decodeURIComponent(location.hash.slice(6)));
  if(location.hash.startsWith('#from=')&&['index.html','mithril.html','lobby.html'].includes(state.page)){
   const url=new URL('../'+state.page,location.href);
   url.search=new URLSearchParams(state.q).toString();
   url.hash='resume='+encodeURIComponent(JSON.stringify(state));
   brand.href=url.href;
   // Preserve browser forward/back semantics for ordinary same-tab visits.
   if(document.referrer && window.history.length>1){
    const ref=new URL(document.referrer);
    if(ref.origin===location.origin && (ref.pathname.split('/').pop()||'index.html')===state.page)
     brand.addEventListener('click',e=>{
      if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();window.history.back();
     });
   }
   brand.textContent=state.page==='lobby.html'?'← 返回同厅':'← 返回选线';
  }
 }catch{}
 // A restored select must agree with the scene, including on a cold history load.
 const station=document.getElementById('station');
 const restored=window.history.state?.scene;
 function remember(){
  const scene={station:station.value,mode:document.querySelector('.modes .active')?.id,
   history:document.getElementById('history').value,near:document.getElementById('near').checked,
   labels:document.getElementById('labelsOn').checked,scroll:document.querySelector('aside').scrollTop};
  try{window.history.replaceState({scene},'')}catch{}
 }
 addEventListener('pagehide',remember);
 addEventListener('pageshow',e=>setTimeout(()=>{
  const s=e.persisted?window.history.state?.scene:restored;
  if(s){
   station.value=s.station;station.onchange({target:station});
   document.getElementById(s.mode||'wide').click();
   document.getElementById('history').value=s.history;
   document.getElementById('near').checked=s.near;
   document.getElementById('labelsOn').checked=s.labels;
   document.getElementById('history').onchange();
   document.querySelector('aside').scrollTop=s.scroll;
  }else if(!e.persisted)station.onchange({target:station});
  window.dispatchEvent(new Event('resize'));
 },0));
})();

// Shared by the online previews. Leave camera controls and keyboard timing intact.
(()=>{
 const sheet=document.createElement('style');
 sheet.textContent='@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}::view-transition-old(root),::view-transition-new(root){animation-duration:.16s}button,a{transition:background-color .16s,color .16s,border-color .16s}dialog[open]{animation:previewEnter .18s ease-out}dialog[open]::backdrop{animation:previewFade .18s ease-out}@keyframes previewEnter{from{opacity:0;translate:0 6px}}@keyframes previewFade{from{opacity:0}}}';
 document.head.append(sheet);
})();

(()=>{
 const css=document.createElement('link');css.rel='stylesheet';css.href='../duo.css?v=1';document.head.append(css);
 const load=(name,done)=>{const s=document.createElement('script');s.src='../'+name+'.js?v=1';s.onload=done;document.head.append(s)};
 load('duo-data',()=>load('duo',()=>Duo.preview()));
})();

(()=>{const sheet=document.createElement('style');sheet.textContent='\nbody *,body *::before,body *::after{border-radius:0!important}\nbody{font-family:Consolas,"Liberation Mono","Microsoft YaHei UI",monospace}\nbody button,body select,body .download{box-shadow:none}\nbody .modes button.active,body .download{background:#edb9dd;color:#241526}\nbody aside .hero{border-bottom:1px solid #493951}\nbody .previewKey .routeKey{background:transparent;border:1px solid #594163}\n';document.head.append(sheet)})();

// Keep the narrow preview header free for route controls.
(()=>{
 const panel=document.querySelector('aside .hero')||document.querySelector('aside');
 if(!panel)return;
 const link=document.createElement('div');
 link.innerHTML="<a class=\"repoLink\" href=\"https://github.com/LoranaAurelia/CrystalRoutes\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"\u5728 GitHub \u67e5\u770b CrystalRoutes \u4ed3\u5e93\" title=\"\u67e5\u770b GitHub \u4ed3\u5e93\"><svg viewBox=\"0 0 16 16\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" aria-hidden=\"true\"><circle cx=\"4\" cy=\"3\" r=\"1.75\"/><circle cx=\"4\" cy=\"13\" r=\"1.75\"/><circle cx=\"12\" cy=\"3\" r=\"1.75\"/><path d=\"M4 5v6m8-6v1c0 4-8 1-8 5\"/></svg>GitHub <span aria-hidden=\"true\">\u2197</span></a>";
 const a=link.firstElementChild;
 a.style.cssText='display:inline-flex;gap:6px;align-items:center;margin:9px 0 0;padding:6px 9px;border:1px solid #69536f;border-radius:0;color:#f4bddc;background:#1b1624;font:600 13px monospace;text-decoration:none';
 panel.append(a);
})();

// Preview receives the same profile as the card, including old #from links.
(()=>{
 const panel=document.querySelector('[data-fit]');
 if(!panel||!window.RouteFit)return;
 const hero=document.querySelector('aside .hero'),ref=panel.querySelector('[data-reference]');
 if(!hero||!ref)return;
 const summary=document.createElement('div');
 hero.querySelector('#stats').after(summary);
 function refreshFit(){
 summary.replaceChildren();ref.hidden=false;
 try{
  const state=location.hash.startsWith('#from=')?JSON.parse(decodeURIComponent(location.hash.slice(6))):null;
  if(state?.page!=='index.html')return;
  const q=new URLSearchParams(state.q),team=q.get('mode')==='team';
  if(team&&!state.player)return;
  const F=window.RouteFit,s=team?state.player.skill:F.fromQuery(q);
  const input=Number((q.get('ms')||'').replace(/[,，\s]/g,''));
  const ms=team?state.player.ms:input?input+(s.bonus||0):0;
  const d=Number(team?(state.player.d??4):(q.get('travel')??4));
  if(!Number.isInteger(d)||d<0||d>8)return;
  if(!Number.isSafeInteger(ms)||ms<1||ms>9999999999||!F.validSkill(s,ms))return;
  const r=JSON.parse(panel.dataset.fit);
  const a=F.computeCycle(r,ms,d,s);
  const box=document.createElement('div');
  box.style.cssText='border-left:2px solid '+(a.zeroOK?'#64e5ba':'#ffc680')+';padding:5px 9px;margin:8px 0;font-size:13px;line-height:1.6;white-space:pre-line';
  const status=!s.level?'未开技能':s.realCD?'实测冷却':s.sky?'含 Sky Mall −20%':'无 Sky Mall 减免';
  box.textContent=ms.toLocaleString('en-US')+' 有效 MS · '+status+' · 连锁 '+s.spread+'%\n'+F.marginText(r,a)+'（至少 '+a.minimum+'）\n'+F.limitText(r,s,d)+'\n换站 '+(a.transfer/r.hops).toFixed(2)+' 秒/次 · 平均 '+a.lap.toFixed(2)+' 秒/圈\n'+F.zeroText(r,a)+' · '+F.paceText(a);
  ref.hidden=true;summary.append(box);
 }catch{/* A direct or malformed link keeps the labelled reference values. */}
 }
 addEventListener('hashchange',refreshFit);
 refreshFit();
})();
