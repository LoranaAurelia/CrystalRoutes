function compactCard(r,reason){
 const ms=speed(),a=planning?planRows.get(r.id):ms&&skillOK?computeCycle(r,ms,hopCost(),skillInput()):null;
 const flag=a&&!a.ok?'需复核':planning?reason:reason?.startsWith('本组合最低')?'最低可用档':'';
 const names=Object.keys(r.amounts);

 const rate=planning?'<em>最高收益的 '+pct(a.rate/planBest)+'</em> · ':'';
 const preview='preview/'+r.id+'.html';
 return `<article class="card">
  <div class="lineTitle"><span>${region(r)} / ${speedBand(r)} ${flag?'<small class="'+(a&&!a.ok?'caution':'flag')+'">'+flag+'</small>':''}</span>${pinButton(r)}</div>
  <h3 class="srOnly">${routeName(r)}</h3>
  <div class="lineMeta">${r.uid?'<span class="stamp37">'+r.uid+(r.zone==='MF'?' · H '+r.H.toFixed(2):' · 非 MF')+'</span>':''}${rate}${fmt(r.count)} 格 · ${r.hops} 跳 · ${a?a.period.toFixed(0)+' 秒/圈 · 换站 '+(a.transfer/r.hops).toFixed(2)+' 秒/次':fmt(area(r))+' 格²'}</div>
  ${a?`<small class="fitStatus ${a.zeroOK?'pass':a.ok?'paced':'fail'}">${marginText(r,a)} · 需 ${fmt(a.minimum)} 格<span class="zeroNote">压力 ${a.peak.toLocaleString('en-US')} MS · ${zeroText(r,a)} · ${paceText(a)}</span></small>`:' '}
  ${composition(r)}
  ${RouteCards.thumb(r.id,r.padBounds[1][1]-r.padBounds[1][0])}
  <div class="metrics"><div><small>每跳矿量</small><b>${r.perHop}</b></div><div><small>水平占地</small><b>${r.width} × ${r.depth}</b></div><div><small>${r.isMixed?'BP7 占比':'高度跨度'}</small><b>${r.isMixed?(pctBP(r)*100).toFixed(1)+'%':r.height+' 格'}</b></div></div>
  <small class="where">${r.uid?(r.whole?'整脉完整 · ':'计量完整 · '):''}${locationText(r)} · 脚底 Y ${feet(r)}</small>
  <div class="lineTools">${Duo.badge(r.id)}${Duo.lmt(r.id)}<a class="compare" href="lobby.html?route=${r.id}">同厅对照 · ${r.overlapCount} 条共矿 ↗</a></div>
  <details id="detail-${r.id}" data-route-detail><summary>坐标、密度与计算依据</summary>
   ${planning?planMetric(r):gearMetric(r)+bpInfo(r)}
   ${exposureLabel(r)}<small class="coords">整脉与平台 · ${coordinates(r.bounds)}</small>
   <small class="density">${fmt(area(r))} 格² · 每千格面积可采 ${r.density} 格 · 每百格 ${r.per100} 跳</small>
   <div class="speed">${limitText(r,skillInput(),hopCost())}。已按满天气与已选冷却复核平均回访。${ms?' · '+names.map(g=>g+' '+RouteFit.tickText(g,ms)+' tick').join(' · '):''} · ${r.version}</div>
   ${reason&&!reason.startsWith('本组合最低')?'<small>'+reason+'</small>':''}
  </details>
  <div class="actions"><a class="outline" href="${preview}">三维预览 ↗</a><button class="primary" data-open="${r.id}">↓ 下载路线</button></div>
 </article>`;
}


// Interaction state stays local to the current history entry.
const flow={
 pins:[],pending:null,undo:null,listCount:0,choice:null,mixedTouched:false
};
const routeName=r=>Object.keys(r.amounts).join(' + ');
const shortName=r=>routeName(r)+' · '+fmt(r.count)+' 格';
const validMS=()=>speed()>0&&skillOK&&dataReady&&Duo.active.valid;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function moveTo(el,focus=el){
 if(!el||el.hidden)return;
 if(focus){
  if(!focus.matches('input,button,select,a,summary,[tabindex]'))focus.tabIndex=-1;
  focus.focus({preventScroll:true});
 }
 el.scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'});
}
function goResults(){
 const target=teamMode?$('teamResult'):$('results');
 moveTo(target);
}
function goFilters(){
 moveTo(document.querySelector('.planModes'),$(teamMode?'teamMode':planning?'bestMode':'normalMode'));
}
function setAvoid(keys){
 const input=$('avoidKeys');input.value=keys.join(' ');
 input.dispatchEvent(new Event('input',{bubbles:true}));
}
function keyFor(id){return Duo.ids.get(id)?.key||''}
function note(text){
 $('flowNotice').textContent=text;
}
function pinButton(r){
 const on=flow.pins.includes(r.id);
 return `<button type="button" class="pin" data-pin="${r.id}" aria-pressed="${on}" aria-label="对比 ${shortName(r)} ${keyFor(r.id)}">${on?'✓ 已选':'+ 对比'}</button>`;
}
function syncPins(){
 document.querySelectorAll('[data-pin]').forEach(b=>{
  const on=flow.pins.includes(b.dataset.pin);
  b.setAttribute('aria-pressed',String(on));b.textContent=on?'✓ 已选':'+ 对比';
 });
 $('trayCompare').textContent=flow.pins.length===2?'并排对比 2/2':flow.pins.length?'已选 '+fmt(byId.get(flow.pins[0]).count)+' 格 · 1/2':'查看对比';
 $('trayCompare').hidden=!flow.pins.length;
 $('trayClear').hidden=!flow.pins.length;
 updateTray();
}
function setPins(ids){
 flow.pins=[...new Set(ids.filter(id=>byId.has(id)))].slice(0,2);
 flow.pending=null;syncPins();
 note(flow.pins.length===1?'已选 '+shortName(byId.get(flow.pins[0]))+'，可再选一条':flow.pins.length===2?'已选两条，可并排对比':'已清空对比');
}
function togglePin(id){
 if(!byId.has(id))return;
 if(flow.pins.includes(id))setPins(flow.pins.filter(i=>i!==id));
 else if(flow.pins.length<2)setPins([...flow.pins,id]);
 else {flow.pending=id;compareDialog()}
}
function compareDialog(){
 const dialog=$('compareDialog'),rs=flow.pins.map(id=>byId.get(id));
 if(!rs.length){if(dialog.open)dialog.close();return}
 const cycle=rs.map(r=>validMS()?computeCycle(r,speed(),hopCost(),skillInput()):null);
 const ids=rs.map(r=>r.id);
 const both=rs.length===2,conflict=both&&Duo.conflict(...ids);
 const canRate=both&&validMS()&&rs[0].zone===rs[1].zone&&(!planning||(!teamMode&&ids.every(id=>planRows.has(id))));
 const rates=canRate?rs.map(r=>planning?planRows.get(r.id).rate:valueRate(r)):[];
 const ratio=r=>pct(r/Math.max(...rates));
 const row=(name,fn)=>'<tr><th scope="row">'+name+'</th>'+rs.map((r,i)=>'<td>'+fn(r,i)+'</td>').join('')+'</tr>';
 const diff=both?area(rs[1])-area(rs[0]):0;
 const context=both?(diff?(diff>0?'A':'B')+' 少占 '+fmt(Math.abs(diff))+' 格²':'两条水平占地相同')+' · '+(rs[0].hops===rs[1].hops?'跳数相同':(rs[0].hops<rs[1].hops?'A':'B')+' 少 '+Math.abs(rs[0].hops-rs[1].hops)+' 跳'):'可返回列表再选一条。切换矿种和筛选条件会保留已选路线。';
 const comparison=canRate?(planning?'按当前有效卖价':'按示例价（@{ example_prices }@）')+'，两条中较高者为 100%。':'收益比较需要有效矿速和相同区域。收益计算中，两条都须在当前结果内。';
 const replacing=flow.pending&&byId.get(flow.pending);
 $('compareBody').innerHTML=`
  <p>${context}</p>
  ${both?`<p class="pairStatus ${conflict?'warn':''}">${conflict?'主环冲突，建议分开使用':'未发现主环冲突'} · <a href="lobby.html?route=${ids[0]}&with=${ids[1]}">查看同厅地图 ↗</a></p>`:''}
  ${replacing?'<div class="replacePrompt">已选满两条。用 '+shortName(replacing)+' 替换哪条？<div><button data-replace="0">替换 A</button><button data-replace="1">替换 B</button><button data-cancel-replace>取消</button></div></div>':''}
  <table class="sideTable"><thead><tr><th scope="col">路线</th>${rs.map((r,i)=>`<th scope="col"><small>${i?'B':'A'} / ${keyFor(r.id)}</small>${routeName(r)}<a href="preview/${r.id}.html"><img src="thumbs/${r.id}-iso.webp" alt="">逐站预览 ↗</a></th>`).join('')}</tr></thead><tbody>
  ${row('区域',r=>region(r)+(Duo.allows(r.id)?'':'<br><small>已被避让</small>'))}
  ${row('可挖',r=>fmt(r.count)+' 格')}
  ${row('换站',r=>r.hops+' 跳')}
  ${row('每跳可采',r=>r.perHop+' 格')}
  ${row('占地',r=>fmt(area(r))+' 格²<br><small>'+r.width+' × '+r.depth+'</small>')}
  ${row('体积',r=>fmt(volume(r))+' 格³')}
  ${row('接触指数',r=>(100*contact(r)[0]).toFixed(1))}
  ${row('历史最低',r=>pct(Math.min(...r.history.split('/').map(Number))/r.count))}
  ${row('回访',(_,i)=>cycle[i]?(cycle[i].zeroOK?'零换站也够':cycle[i].ok?'计入换站可用':'需复核')+'<br>'+cycle[i].period.toFixed(1)+' 秒/圈':'未计算')}
  ${canRate?row('两线收益',(_,i)=>ratio(rates[i])):''}
  ${row('配比',r=>RouteCards.composition(r,true))}
  ${row('操作',r=>`<button class="primary" data-take="${r.id}">下载路线</button>${Duo.lmt(r.id)}<button data-remove-pin="${r.id}">移除</button>`)}
  </tbody></table>
  <small>平面接触指数越小，结构可能接触的位置越少。历史最低为三份样本中同色矿的最低保留比例。${both?comparison:''}</small>
`;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
 if(replacing)dialog.querySelector('[data-cancel-replace]').focus({preventScroll:true});
}
$('compareDialog').addEventListener('close',()=>{flow.pending=null});
$('compareBody').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.take){showDownloads(byId.get(b.dataset.take));return}
 if(b.dataset.removePin)togglePin(b.dataset.removePin);
 if(b.hasAttribute('data-replace'))setPins(flow.pins.map((x,i)=>i===+b.dataset.replace?flow.pending:x));
 if(b.hasAttribute('data-cancel-replace'))flow.pending=null;
 compareDialog();
 $('compareDialog').querySelector('.close').focus({preventScroll:true});
};
document.addEventListener('click',e=>{
 const p=e.target.closest('[data-pin]');if(p)togglePin(p.dataset.pin);
});
$('trayCompare').onclick=compareDialog;
$('trayClear').onclick=()=>{setPins([]);$('trayUp').focus({preventScroll:true})};
$('trayUp').onclick=goFilters;
$('trayResults').onclick=goResults;
$('jumpList').onclick=goResults;
function updateTray(){
 const past=document.querySelector('.planModes').getBoundingClientRect().bottom<0;
 const keyboard=matchMedia('(max-width:900px)').matches&&document.activeElement?.matches('input:not([type=range]):not([type=checkbox]),textarea');
 const visible=!keyboard&&(past||flow.pins.length>0);
 $('actionTray').hidden=!visible;
 $('trayUp').hidden=!past;
 $('trayResults').hidden=$('jumpList').hidden||!past||(!teamMode&&$('results').getBoundingClientRect().top<80)||teamMode&&$('teamResult').getBoundingClientRect().top<80;
 $('trayResults').textContent=teamMode?'配线 ↓':'结果 ↓';
 // Reuse the mobile action bar while editing gear below the speed field.
 const context=$('trayContext'),gear=$('gearPanel');
 const show=!!(visible&&narrow.matches&&!flow.pins.length&&trayTicks&&gear.open&&
  $('tickReadout').getBoundingClientRect().bottom<0&&gear.getBoundingClientRect().bottom>0&&
  gear.getBoundingClientRect().top<innerHeight-$('actionTray').offsetHeight);
 context.classList.toggle('showTicks',show);
 if(show){
  if(context.dataset.ticks!==trayTicks){context.innerHTML=trayTicks;context.dataset.ticks=trayTicks}
  context.setAttribute('aria-label',$('tickSpoken').textContent);
 }else{
  delete context.dataset.ticks;context.removeAttribute('aria-label');
  const label=flow.pins.length?flow.pins.map(x=>shortName(byId.get(x))).join('  /  '):$('promptLine').textContent;
  if(context.textContent!==label)context.textContent=label;
 }
 document.body.classList.toggle('hasTray',visible);
}
let trayFrame=0;
function queueTray(){
 if(!trayFrame)trayFrame=requestAnimationFrame(()=>{trayFrame=0;updateTray()});
}
for(const type of ['scroll','resize','focusin','focusout'])window.addEventListener(type,queueTray,{passive:true});
$('speed').addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.isComposing)return;
 if(!$('jumpList').hidden)goResults();
 else if(!planning&&!selectedGem())$('minerals').querySelector('button')?.focus();
});
$('planner').addEventListener('keydown',e=>{
 if(e.key==='Escape'&&activePanel&&!e.isComposing){
  const btn=document.querySelector('[data-panel="'+activePanel+'"]');panel('');update();btn.focus();
 }
});
function gemControls(){
 const mix=mixedMode.checked,manual=!mix||!$('preset').value;
 $('minerals').hidden=!manual;
 $('gemClear').hidden=!mix;
 $('gemLabel').textContent=mix?'目标宝石 · 多选':'目标宝石';
 for(const b of $('minerals').querySelectorAll('button')){
  const g=b.dataset.mineral,on=mix?wanted.has(g):$('gem').value===g;
  b.setAttribute('aria-pressed',String(on));
 }
}
$('minerals').innerHTML=gems.map(g=>`<button type="button" data-mineral="${g}" aria-pressed="false">${icon(g,17)}${g}</button>`).join('');
drawGems();
$('minerals').onclick=e=>{
 const g=e.target.closest('[data-mineral]')?.dataset.mineral;
 if(!g)return;
 if(!mixedMode.checked){$('gem').value=g;$('gem').onchange();return}
 if(wanted.has(g))wanted.delete(g);else wanted.add(g);
 flow.mixedTouched=true;update();
};
$('gemClear').onclick=()=>{wanted.clear();$('preset').value='';$('flexible').checked=true;$('bp20').checked=false;flow.mixedTouched=true;update()};
function activeFilters(){
 const items=[];
 const add=(id,label)=>items.push([id,label]);
 if(planning){
  for(const g of gems)if($('no'+g).checked)add('no'+g,'排除 '+g);
  if($('kind').value!=='all')add('kind',$('kind').selectedOptions[0].text);
  for(const [id,name,suffix] of [['maxArea','占地 ≤ ',''],['maxHops','跳数 ≤ ',''],['minBP','BP7 ≥ ','%']])if($(id).value)add(id,name+$(id).value+suffix);
  if($('relax').checked)add('relax','含需复核路线');
 }else if(!mixedMode.checked&&$('zone').value&&!['Ruby','Topaz'].includes(selectedGem()))add('zone',$('zone').selectedOptions[0].text);
 for(const key of Duo.active.keys)add('avoid:'+key,'避让 '+key);
 const target=$('activeFilters');
 if(target.dataset.state===JSON.stringify(items))return;
 target.dataset.state=JSON.stringify(items);target.replaceChildren();
 for(const [id,label] of items){
  const b=document.createElement('button');b.type='button';b.textContent=label+' ×';b.setAttribute('aria-label','取消'+label);
  b.onclick=()=>{
   if(id.startsWith('avoid:'))setAvoid(Duo.active.keys.filter(k=>k!==id.slice(6)));
   else {const x=$(id);if(x.type==='checkbox')x.checked=false;else x.value=id==='kind'?'all':'';update()}
   (target.querySelector('button')||$(planning?teamMode?'teamMode':'bestMode':'normalMode')).focus({preventScroll:true});
  };
  target.append(b);
 }
}
function refreshFlow(){
 gemControls();activeFilters();syncPins();syncRail(!skillOK?'gearPanel':!Duo.active.valid?'avoidPanel':null);quickChoice();
 const count=flow.listCount,ready=!$('results').hidden&&!$('jumpList').hidden;
 if(ready){
  $('jumpList').textContent=count?'查看 '+count+' 条 ↓':'查看原因 ↓';
  if(planning&&flow.choice){
   const share=document.createElement('b');
   share.className='promptShare';share.textContent='最高收益的 '+pct(flow.choice.rate/planBest);
   $('promptLine').replaceChildren('推荐 '+shortName(flow.choice.r)+' · ',share);
  }
  else if(!count)$('promptLine').textContent='当前无匹配路线';
 }
 $('flowFix').replaceChildren();
 const fix=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;$('flowFix').append(b)};
 if(!count&&!teamMode&&!$('results').hidden){
  if(pendingRest.length)fix('查看其他路线',()=>{$('others').open=true;moveTo($('others'),$('others').querySelector('summary'))});
  if(planning&&flow.canRelax&&!$('relax').checked)fix('纳入需复核路线',()=>{$('relax').checked=true;update()});
  if(!planning&&mixedMode.checked){
   if(!$('preset').value&&!$('flexible').checked)fix('允许额外矿种',()=>{$('flexible').checked=true;update()});
   if($('bp20').checked)fix('取消两成限制',()=>{$('bp20').checked=false;update()});
   fix('查看全部混矿',()=>$('gemClear').click());
  }
  for(const key of Duo.active.keys.filter(k=>Duo.codes.has(k)))fix('取消避让 '+key,()=>setAvoid(Duo.active.keys.filter(k=>k!==key)));
  if(Duo.active.keys.length)fix('修改避让',()=>{$('avoidPanel').open=true;moveTo($('avoidPanel'),$('avoidKeys'))});
 }
 const bad=document.querySelector('.toolPane input[aria-invalid=true]:not(:disabled),.toolPane input:invalid');
 if(planning&&bad&&!teamMode)fix('修正输入',()=>{panel(bad.closest('.toolPane').id);moveTo(bad)});
 queueTray();
}


// On small screens the same settings live behind a single row of disclosure buttons.
const railIds=['gearPanel','avoidPanel','quotaPanel'];
function syncRail(prefer){
 const visible=railIds.filter(id=>!$(id).hidden);
 const open=visible.filter(id=>$(id).open);
 const chosen=open.includes(prefer)?prefer:open[0];
 for(const id of railIds){
  if(narrow.matches&&id!==chosen)$(id).open=false;
  const button=$('toggle-'+id);
  button.hidden=$(id).hidden;
  button.setAttribute('aria-expanded',String($(id).open));
 }
 $('miniGear').textContent=skillOK?(skillInput().level?pct(ability(speed(),skillInput()).u):'未开'):'检查';
 $('miniAvoid').textContent=Duo.active.valid?(Duo.active.ids.length?Duo.active.ids.length+' 条':'未设置'):'检查';
}
for(const id of railIds){
 $('toggle-'+id).onclick=()=>{
  $(id).open=!$(id).open;syncRail(id);
  if($(id).open&&id==='avoidPanel')$('avoidKeys').focus({preventScroll:true});
 };
 $(id).addEventListener('toggle',()=>{syncRail($(id).open?id:null);queueTray()});
}
narrow.addEventListener('change',()=>syncRail());
function quickChoice(){
 const r=flow.choice?.r;
 $('quickChoice').hidden=!planning||teamMode||!activePanel||!validMS();
 if(!$('quickChoice').hidden){
  $('quickChoice').innerHTML=r?'<span>推荐 '+shortName(r)+'</span><small>最高收益的 '+pct(flow.choice.rate/planBest)+' ↗</small>':'暂无匹配 · 查看原因 ↓';
  $('quickChoice').onclick=r?()=>showDownloads(r):goResults;
 }
}


Duo.mount(update);
loadPlan(requested);
document.addEventListener('click',e=>{
 if(!e.target.closest('#normalMode,#bestMode,[data-mineral],#more')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 $('cards').animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});
});


drawTitle();
render();
if(linked&&dataReady)showDownloads(linked);

// Enumerate every discrete gear choice. The comparison assumes immediate activation.
function gearCSV(){
 const ms=speed(),d=hopCost();if(!ms||!skillOK)return;
 const types=['Ruby','Topaz','Jade','Amber','Sapphire','Amethyst'];
 const pools=types.map(g=>single.filter(r=>r.zone==='MF'&&r.gem===g&&CH48.allowed(r,skillInput())&&Duo.allows(r.id)).sort((a,b)=>a.count-b.count||area(a)-area(b)));
 const lines=[['情景','有效MS','换站用时倍数（相对常态单格采时）','Core II','蓝蛋','油箱%','Hunting%','Sky Mall','持续秒','启动间隔秒','覆盖%','技能MS','不吃倍率MS','有效宝石连锁%','Ruby零换站需求','Topaz零换站需求','BP7零换站需求',...types.flatMap(g=>[g+'当前上限MS（最低可用线）',g+'实际格数',g+'含换站需求',g+'路线码'])]];
 function add(label,s,core,blue){
  const ms=s.effective||speed();
  const a=ability(ms,s);
  const picks=pools.map(pool=>pool.find(r=>computeCycle(r,ms,d,s).ok));
  lines.push([label,ms,d,+core,+blue,s.tank,s.hunt,+s.sky,a.duration,a.duration?a.cycle.toFixed(3):0,(100*a.u).toFixed(4),a.high,s.flatMS,s.spread,
   ...types.slice(0,3).map(g=>needFor(g,ms,d,s)),...picks.flatMap(r=>r?[limitMS(r,s,d),r.count,computeCycle(r,ms,d,s).minimum,Duo.ids.get(r.id).key]:['无','','',''])]);
 }
 add('当前设置',skillInput(),$('core').checked,$('blue').checked);
 add('不开技能',{...skillInput(),level:0},false,$('blue').checked);
 for(const core of [1,0])for(const blue of [1,0])for(const tank of [10,6,4,2,0])for(let hunt=10;hunt>=0;hunt--)for(const sky of [true,false])
  add('装备对照',variant(core,blue,tank,hunt,sky),core,blue);
 const blob=new Blob(['\ufeff'+lines.map(row=>row.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='MF-'+ms+'MS-'+d+'hop.csv';link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
$('capacityHints').addEventListener('click',e=>{if(e.target.closest('#gearCSV'))gearCSV()});
