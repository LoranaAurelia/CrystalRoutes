// Stable public route keys and a symmetric conflict graph. No network storage.
window.Duo=(()=>{
 const el=id=>document.getElementById(id),rows=window.CRIndex||[],ids=new Map(),codes=new Map();
 for(const [id,key,label] of rows){const r={id,key,label,bad:new Set([id])};ids.set(id,r);codes.set(key,r)}
 const raw=new Map(rows.map(([id,,,edges],i)=>[id,[i,typeof edges==='string'?atob(edges):null]]));
 for(const [id,,,edges] of rows)if(Array.isArray(edges))for(const j of edges){
  const other=rows[j][0];ids.get(id).bad.add(other);ids.get(other).bad.add(id);
 }
 function conflict(a,b){
   if(a===b||!raw.has(a)||!raw.has(b))return true;
   let x=raw.get(a),y=raw.get(b);if(x[0]<y[0])[x,y]=[y,x];
   return x[1]!==null?!!(x[1].charCodeAt(y[0]>>3)&(1<<(y[0]&7))):ids.get(a).bad.has(b);
 }
 const badge=id=>ids.has(id)?`<button type="button" class="routeKey" data-keycopy="${ids.get(id).key}" title="复制路线码" aria-label="复制路线码 ${ids.get(id).key}">⧉ 路线码 ${ids.get(id).key}</button>`:'';
 function lmt(id,format=false){
  const code=ids.get(id)?.key;
  if(!code||!/[A-Z0-9]{6}/.test(code)||code.length!==6)return '';
  const cmd='/loranamt '+code+' self';
  return `<button type="button" class="lmtCopy${format?'':' routeKey'}" data-keycopy="${cmd}" title="${cmd}" aria-label="复制 LMT 导入命令 ${code}">${format?'<b>LMT</b><span>复制命令</span>':'复制 LMT 命令'}</button>`;
 }
 async function copy(text,button,label){
  let ok=false;
  try{await navigator.clipboard.writeText(text);ok=true}catch{
   const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;top:0;left:0;opacity:0';
   (button.closest('dialog')||document.body).append(t);t.select();
   try{ok=document.execCommand('copy')}catch{}t.remove();button.focus({preventScroll:true});
  }
  if(!ok){prompt('请手动复制',text);return}
  let toast=el('duoToast');if(!toast){toast=document.createElement('div');toast.id='duoToast';toast.setAttribute('role','status')}
  (button.closest('dialog')||document.body).append(toast);toast.textContent='已复制 · '+(label||(text.startsWith('P1-')?'玩家配置码':text));
  clearTimeout(copy.timer);copy.timer=setTimeout(()=>toast.remove(),1900);
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-keycopy]');if(b)copy(b.dataset.keycopy,b)});
 function parse(s){
  const keys=[...new Set(s.toUpperCase().split(/[\s,，;；、]+/).filter(Boolean))];
  return {keys,valid:keys.every(k=>codes.has(k)),ids:keys.filter(k=>codes.has(k)).map(k=>codes.get(k).id)};
 }
 let active=parse(''),rerender;
 const allows=id=>active.valid&&active.ids.every(a=>!conflict(a,id));
 function refresh(){
  if(!el('avoidKeys'))return;
  active=parse(el('avoidKeys').value);
  el('avoidKeys').setAttribute('aria-invalid',String(!active.valid));
  el('avoidStatus').textContent=!rows.length?'冲突索引缺失，请刷新或检查部署。':!active.valid?'有路线码无法识别。请核对六位路线码，玩家配置码请填到多人配线。':active.ids.length?'已避开这些路线及与其主环冲突的路线。':'可粘贴多个六位路线码，用空格或逗号隔开。检查共矿、共用垫脚和双向挡路，散热支点另查同厅对照。';
  el('avoidList').innerHTML=active.ids.map(id=>`<div><a href="preview/${id}.html">${ids.get(id).key} · ${ids.get(id).label} ↗</a><button type="button" data-drop="${ids.get(id).key}" aria-label="移除 ${ids.get(id).key}">×</button></div>`).join('');
 }
 function load(q){if(el('avoidKeys')){el('avoidKeys').value=q.get('avoid')||'';refresh()}}
 function save(q){if(el('avoidKeys')?.value.trim())q.set('avoid',el('avoidKeys').value.trim())}
 function mount(fn){
  rerender=fn;
  el('avoidBox').innerHTML='<label for="avoidKeys">同厅避让 <small>选填 · 路线码</small></label><div class="duoRow"><input id="avoidKeys" autocomplete="off" spellcheck="false" placeholder="粘贴已占用的路线码"><button type="button" class="link" id="avoidClear">清空</button></div><small id="avoidStatus" role="status"></small><div id="avoidList"></div>';
  load(new URLSearchParams(location.search));
  const changed=()=>{refresh();rerender()};
  el('avoidKeys').oninput=changed;
  el('avoidClear').onclick=()=>{el('avoidKeys').value='';changed()};
  el('avoidList').onclick=e=>{if(e.target.dataset.drop){el('avoidKeys').value=active.keys.filter(k=>k!==e.target.dataset.drop).join(' ');changed()}};
 }
 function preview(){
  const id=decodeURIComponent(location.pathname.split('/').pop()).replace(/\.html$/,'');
  if(!ids.has(id))return;
  const spot=document.querySelector('aside .hero')||document.querySelector('aside');
  if(!spot)return;
  const page=id.startsWith('CH_Mithril')?'mithril':'index';
  spot.insertAdjacentHTML('beforeend','<div class="previewKey">'+badge(id)+lmt(id)+' <a href="../'+page+'.html?avoid='+ids.get(id).key+'">避开此线选路 ↗</a></div>');
 }
 return {ids,codes,conflict,badge,lmt,copy,parse,allows,load,save,mount,preview,get active(){return active}};
})();
