'use strict';
function routeFormats(id){
 return `<div class="formats" role="group" aria-label="选择路点格式" data-route="${id}">
 ${Duo.lmt(id,true)}
 <button type="button" data-format="Melody"><b>Melody</b><span>↓ 下载 TXT</span></button>
 <button type="button" data-format="SCT"><b>SCT</b><span>↓ 下载 JSON</span></button>
 <button type="button" data-format="Waypointer"><b>Waypointer</b><span>复制导入码</span></button></div>`;
}
function importGuide(id,format){
 const wp=format==='Waypointer',mel=format==='Melody';
 const file=id+(wp?'.wp.txt':mel?'.txt':'.json');
 const first=id.startsWith('CH_Mithril_')?'M001':'M01';
 const cmd='.ar load '+id;
 const instructions=wp?`<ol><li>保留剪贴板里的导入码，在游戏中手打 <code>/wp import</code>。不要加 relative。</li><li>在 Crystal Hollows 启用这条路线，从 ${first} 开始。</li><li>连续跑圈可打开 <strong>Restart route after last waypoint</strong>。</li></ol>`:
 mel?`<ol><li>把下载的 TXT 放进当前游戏实例的 <code>MelodySky/ARWayPoints/</code> 文件夹，保留原文件名。</li><li>在游戏聊天框执行下面的加载命令。</li></ol><div class="importCommand"><code>${cmd}</code><button type="button" class="outline" data-copy>复制命令</button></div><p>从 ${first} 开始，末站回第一站。</p>`:
 `<ol><li>确认你的 SCT 支持 Crystal Hollows 自定义路点。原版 SCT 2.8.1 需要兼容扩展。</li><li>在扩展的自定义路点功能中导入下载的 JSON。如果要求粘贴内容，打开文件并复制全文。</li><li>进入水晶矿洞，启用同名路线，从 ${first} 开始。</li></ol><p>导入入口和文件目录取决于扩展。若没有 CH 导入功能，可返回选择 Melody 或 Waypointer。</p>`;
 const modal=document.createElement('dialog');
 modal.className='importGuide';modal.setAttribute('aria-labelledby','importHeading');
 modal.innerHTML=`<button class="close" aria-label="关闭说明" autofocus>×</button><div class="eyebrow">CRYSTAL ROUTES　 /　 IMPORT</div><h2 id="importHeading">${format} 加载说明</h2>
 <div class="notice" role="status" aria-live="polite"></div><small class="filename">${file}</small>
 <textarea hidden readonly aria-label="手动复制内容"></textarea>${instructions}
 <div class="importFoot"><a href="downloads/${file}" download="${file}">${wp?'下载导入码 TXT':'重新下载'}</a>${wp?'<button class="outline" data-copy>重新复制</button>':''}<button class="primary" data-done>知道了</button></div>`;
 document.body.append(modal);
 modal.addEventListener('close',()=>modal.remove(),{once:true});
 modal.onclick=e=>{
  const b=modal.getBoundingClientRect();
  if(e.target.closest('.close,[data-done]')||e.target===modal&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))modal.close();
 };
 if(location.protocol==='file:'){
  const a=modal.querySelector('[download]');a.target='_blank';a.rel='noopener';
 }
 modal.showModal();
 const status=modal.querySelector('.notice'),field=modal.querySelector('textarea');
 function tell(msg,kind=''){status.textContent=msg;status.dataset.kind=kind}
 async function write(){
  if(wp&&id.startsWith('CH37_')&&!window.wpRoutes?.[id]){try{await Ore37.get(id)}catch{}}
  const value=wp?window.wpRoutes?.[id]:cmd;
  if(!value){tell('导入码未加载。请下载 TXT，打开后复制全文。','warn');return}
  const btn=modal.querySelector('[data-copy]');btn.disabled=true;
  tell('正在复制…');field.hidden=true;
  try{
   let ok=false;
   try{await navigator.clipboard.writeText(value);ok=true}catch{
    if(!modal.open)return;
    field.value=value;field.hidden=false;field.focus();field.select();field.setSelectionRange(0,value.length);
    try{ok=document.execCommand('copy')}catch{}
   }
   if(ok){
    field.hidden=true;
    tell(wp?'✓ 导入码已复制，可以回游戏了。':'✓ 加载命令已复制，可粘贴到游戏聊天框。','ok');
    btn.textContent='再次复制';
   }else{
    tell('未能自动复制。请选中下方全文，长按复制或按 Ctrl+C。','warn');
    modal.scrollTop=0;
   }
  }finally{btn.disabled=false}
 }
 modal.querySelector('[data-copy]')?.addEventListener('click',write);
 if(wp)write();
 else{
  tell(location.protocol==='file:'?'若浏览器直接打开文件，请另存并保留原文件名。':'已请求下载 '+(mel?'TXT':'JSON')+'。请在浏览器下载记录中查看。');
  modal.querySelector('[download]').click();
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('.formats [data-format]');
 if(btn)importGuide(btn.closest('[data-route]').dataset.route,btn.dataset.format);
});
