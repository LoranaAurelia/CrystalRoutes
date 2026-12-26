function update(){
  limit=12;
  const url=new URL(location.href);
  url.search='';
  if(selectedGem())url.searchParams.set('gem',selectedGem());
  if(mixedMode.checked){
    if($('preset').value)url.searchParams.set('preset',$('preset').value);
    if($('bp20').checked)url.searchParams.set('bp20','1');
    url.searchParams.set('mix',[...wanted].join(','));
    if($('flexible').checked)url.searchParams.set('flex','1');
  }
  if($('zone').value)url.searchParams.set('zone',$('zone').value);
  if(mixedMode.checked&&$('gem').value)url.searchParams.set('single',$('gem').value);
  url.searchParams.set('sort',$('sort').value);
  if(rawSpeed())url.searchParams.set('ms',$('speed').value);
  savePlan(url.searchParams);
  if(location.protocol!=='file:')history.replaceState(history.state,'',url);
  render();
}
$('gem').onchange=()=>{if(!flow.mixedTouched)configuredMix=false;$('zone').value='';$('sort').value='balanced';update()};
mixedMode.onchange=()=>{
 if(mixedMode.checked&&!configuredMix){
  wanted.clear();
  if($('gem').value)wanted.add($('gem').value);
  $('flexible').checked=true;
  configuredMix=true;
 }
 $('sort').value='balanced';update();
};
$('flexible').onchange=()=>{flow.mixedTouched=true;update()};
$('more').onclick=()=>{limit+=12;render()};
$('speed').oninput=update;
$('zone').onchange=update;
$('sort').onchange=update;
$('preset').onchange=()=>{flow.mixedTouched=true;update()};
$('bp20').onchange=()=>{flow.mixedTouched=true;update()};
$('results').onclick=e=>{
  const button=e.target.closest('[data-open]');
  if(button)showDownloads(byId.get(button.dataset.open));
};
$('guide').onclick=$('instructions').onclick=()=>$('help').showModal();
$('all').onclick=()=>$('bulk').showModal();
for(const dialog of document.querySelectorAll('dialog:not(#settings37)')){
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.onclick=e=>{
    const box=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))dialog.close();
  };
}
$('speed').value=requested.get('ms')||'';
mixedMode.checked=linked?Boolean(linked.isMixed):requested.get('gem')==='mix';
$('gem').value=mixedMode.checked?'':linked?.gem||requested.get('gem')||'';
$('preset').value=requested.get('preset')||'';
$('bp20').checked=requested.get('bp20')==='1';
$('sort').value='balanced';
// MF planner. User inputs stay in the current URL and history entry.
const npc={{% for name,value in npc.items() %}@{ name }@:@{ value }@{% if not loop.last %},{% endif %}{% endfor %}};
const gems=Object.keys(npc);
let planning=false,planRows=new Map(),planBest=0;
const hopCost=()=>+$('travel').value;
const pct=n=>(100*n).toFixed(2)+'%';
function parseM(raw){
 const input=raw.trim().replaceAll('，',',').replace(/^(\d{1,2}),(\d{1,2})$/,'$1.$2');
 if(input.includes(',')&&!/^\d{1,3}(,\d{3})+(\.\d+)?$/u.test(input))return NaN;
 const s=input.toLowerCase().replace(/[,，]/g,'').replace('。','.').replace(/\s*m$/,'m');
 if(!s)return null;
 if(!/^(?:\d+(?:\.\d*)?|\.\d+)m?$/.test(s))return NaN;
 const n=parseFloat(s);
 return n>1e12?NaN:(!s.endsWith('m')&&n>=10000?n/1e6:n);
}
// Smallest published MF capacity for the same tick. Bridge gaps conservatively.
