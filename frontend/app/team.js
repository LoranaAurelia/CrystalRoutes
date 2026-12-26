function teamRender(prices,valid){
 const out=$('teamResult'),p=mineProfile(prices),fields=guests(),players=[p];
 myTeamCode='';
 if(valid&&Duo.active.valid)try{myTeamCode=encodeTeam(p)}catch{}
 $('copyProfile').disabled=!myTeamCode;
 $('myCode').textContent=myTeamCode||'请先填好面板矿速和个人条件';
 $('selfSpeed').textContent='本页配置'+(myTeamCode?' · '+fmt(p.ms)+' MS':'');
 let pending=!myTeamCode;
 for(const x of fields){
  const raw=x.value.trim(),hint=x.parentNode.querySelector('small'),clone=x.parentNode.querySelector('[data-clone]');
  clone.hidden=!!raw;clone.disabled=!myTeamCode;
  let bad=false;
  try{
   const a=decodeTeam(raw);players.push(a);
   hint.textContent=fmt(a.ms)+' MS · 让利 '+a.tol+'%'+(raw===myTeamCode?' · 同 01':'');
  }catch{pending=true;bad=!!raw;hint.textContent=bad?'配置码无效。请粘贴完整的 P2- 或 P1- 码，注意大小写。六位路线码填在同厅避让。':'等待配置码。「同 01」复制当前设置，之后独立。'}
  x.setAttribute('aria-invalid',String(bad));hint.classList.toggle('warn',bad);
 }
 if(!fields.length||pending){partyCache=null;syncPartyURL();out.replaceChildren();return}
 const cap=+$('lossCap').value,signature=JSON.stringify([players,cap]);
 if(partyCache?.key!==signature)partyCache={key:signature,data:partySearch(players,cap),active:initialAssignment};initialAssignment=0;
 partyCache.players=players;
 const {empty,solo,joint,split}=partyCache.data;
 if(empty.length){out.innerHTML=`<p class="partyNotice caution" role="status">${empty.map(seat).join('、')} 号单独也没有可用的 MF 路线。请先检查这些玩家的矿速、矿种、容量和避让，再更新配置码。分厅也无法解决。</p>`;return}
 const key=x=>Duo.ids.get(x.r.id).key,over=x=>x.keep<1-cap/100-1e-12;
 const menus=[],seen=new Set();
 function add(label,rooms){
  const id=rooms.map(a=>a.items.map(key).join(' ')).join('/');
  if(!seen.has(id)){seen.add(id);menus.push({label,rooms})}
 }
 if(split)add('分厅推荐',split.rooms.map(g=>g.fair));
 if(joint.fair){
  if(!split)add('同厅推荐',[joint.recommended]);
  add('保住最低收益',[joint.fair]);add('收益优先',[joint.best]);add('兼顾占地',[joint.pick]);
  let alt=1;for(const a of joint.ranked)if(menus.length<8){const n=menus.length;add('备选 '+alt,[a]);if(menus.length>n)alt++}
 }
 if(!Number.isInteger(partyCache.active)||!menus[partyCache.active])partyCache.active=0;syncPartyURL();
 const {label,rooms}=menus[partyCache.active],xs=rooms.flatMap(a=>a.items).sort((a,b)=>a.seat-b.seat);
 const hall=i=>rooms.findIndex(a=>a.items.some(x=>x.seat===i))+1;
 const worst=xs.reduce((a,b)=>a.keep<=b.keep?a:b),avg=xs.reduce((s,x)=>s+x.keep,0)/xs.length;
 const warning=split?(joint.fair?'同厅不划算。即使优先照顾损失最大的人，仍至少有一人损失 '+pct(1-joint.fair.floor)+'，超过 '+cap+'% 上限。':'没有全员互不冲突的同厅分配。'+(joint.counts.includes(0)?'合并避让后，'+joint.counts.flatMap((n,i)=>n?[]:[seat(i)]).join('、')+' 号无候选。':''))+' 建议分 '+split.rooms.length+' 个大厅，每人至少保留 '+pct(split.floor)+'。':joint.pick.floor<1-cap/100-1e-12?'已换线。原占地方案有人损失 '+pct(1-joint.pick.floor)+'。换线后每人至少保留 '+pct(joint.recommended.floor)+'，均在上限内。'+(joint.recommended===joint.fair?'优先保底，可能超出个人空间让利。':''):'同厅可行。推荐方案每人至少保留 '+pct(joint.recommended.floor)+' 的单挖收益。';
 const side=x=>{
  const r=x.r,i=x.seat;
  return `<section data-player="${i}"><small>${rooms.length>1?'大厅 '+hall(i)+' / ':''}${seat(i)} · ${fmt(players[i].ms)} MS</small><strong class="${over(x)?'cautionText':''}">${pct(x.keep)} <small>保留</small></strong>${composition(r)}<span>${limitText(r,players[i].skill,players[i].d)} · ${marginText(r,x)} · ${zeroText(r,x)}</span><span>${fmt(r.count)} 格 · ${r.hops} 跳 · ${fmt(area(r))} 格²</span><span>换站 ${(x.transfer/r.hops).toFixed(2)} 秒/次 · 每圈 ${x.period.toFixed(1)} 秒${x.ok?'':' · ⚠ 容量需复核'}</span>${Duo.badge(r.id)}<div><a href="preview/${r.id}.html">逐站预览 ↗</a>　<a download href="downloads/${r.id}.zip">完整包 ↓</a></div>${routeFormats(r.id)}<small>单挖最高 <a href="preview/${solo[i][0].r.id}.html">${key(solo[i][0])} ↗</a> · 同厅候选 ${joint.counts[i]} 条</small>${playerInfo(players[i])}</section>`;
 };
 const map=(a,j)=>{
  const q=new URLSearchParams({route:a.items[0].r.id,tab:'safe'});
  a.items.slice(1).forEach(x=>q.append('with',x.r.id));
  return `<div class="hallLinks"><a href="lobby.html?${q}">${rooms.length>1?'大厅 '+(j+1):'同厅'}地图与冲突明细 ↗</a><button class="link" data-keycopy="${a.items.map(key).join(' ')}">复制本厅路线码</button></div>`;
 };
 out.innerHTML=`<div class="partyNotice ${split?'caution':''}" role="status">${warning}</div>
 <div class="partySwitch"><label for="partyPlan">查看方案</label><select id="partyPlan">${menus.map((m,i)=>'<option value="'+i+'" '+(partyCache.active===i?'selected':'')+'>'+m.label+' · 最低 '+pct(Math.min(...m.rooms.map(a=>a.floor)))+'</option>').join('')}</select></div>
 <div class="duoPair"><h3>${label} · ${players.length} 人 / ${rooms.length} 厅</h3>
 <div class="partyTable"><b>厅 / 玩家</b><b>路线码</b><b>保留</b><b>损失</b>${xs.map(x=>`<span>${hall(x.seat)} / ${seat(x.seat)}</span><a data-player="${x.seat}" href="preview/${x.r.id}.html">${key(x)}</a><span>${pct(x.keep)}</span><span class="${over(x)?'cautionText':''}">${over(x)?'! ':''}${pct(1-x.keep)}</span>`).join('')}</div>
 <p>平均保留 ${pct(avg)} · 损失最大 ${seat(worst.seat)} 号，${pct(1-worst.keep)}${over(worst)?' <b class="cautionText">超过上限</b>':''}</p>
 ${xs.some(x=>!x.ok)?'<p class="cautionText">包含容量需复核的路线，实跑可能要等刷新。</p>':''}
 <div class="partyActions"><button id="copySeats">复制分配表</button><button id="copyParty" title="链接包含全员配置，01 固定为本页配置">复制全队链接</button></div>
 <small>链接包含全员配置，按编号认领。保留率相对各自单挖最高值，平均值按人等权。检查共矿、共用垫脚和互相挡路。</small>
 ${rooms.map(map).join('')}
 <div class="duoSides">${xs.map(side).join('')}</div>
 <small>全员同厅合并避让 ${joint.avoid.length} 条。分厅后各厅只合并本组避让，不同厅可重复用线。矿速越高，收益权重越高，同速等权。<a href="math.html#duo">计算方法 ↗</a></small></div>`;
 $('partyPlan').oninput=e=>{e.stopPropagation();partyCache.active=+e.target.value;syncPartyURL();teamRender(prices,valid);drawGems();$('partyPlan').focus({preventScroll:true})};
 $('copySeats').onclick=e=>Duo.copy(xs.map(x=>'大厅 '+hall(x.seat)+' · '+seat(x.seat)+' ('+players[x.seat].ms+' MS) · '+key(x)+' · 保留 '+pct(x.keep)).join('\n'),e.currentTarget,'分配表');
 $('copyParty').onclick=e=>Duo.copy(location.href,e.currentTarget,'全队链接');
}
function syncPartyURL(){
 if(location.protocol==='file:')return;
 const u=new URL(location.href);u.searchParams.delete('assignment');
 if(partyCache?.active)u.searchParams.set('assignment',partyCache.active);
 if(u.href!==location.href)history.replaceState(history.state,'',u);
}

// Keep input state independent from the currently visible mode.
let teamMode=false,activePanel='',pendingRest=[],restLimit=12,quotaSignature='';
const narrow=matchMedia('(max-width:900px)');
$('gearPanel').open=!narrow.matches;
function panel(name){
 activePanel=['marketPanel','pacePanel','limitPanel'].includes(name)?name:'';
 for(const b of document.querySelectorAll('[data-panel]')){
  const on=b.dataset.panel===activePanel;
  b.setAttribute('aria-expanded',String(on));$(b.dataset.panel).hidden=!on;
 }
}
for(const b of document.querySelectorAll('[data-panel]'))b.onclick=()=>{panel(activePanel===b.dataset.panel?'':b.dataset.panel);update()};
function mode(next){
 teamMode=next==='team';planning=next!=='normal';panel('');update();
 if(planning&&!speed()&&!narrow.matches)$('speed').focus({preventScroll:true});
}
$('normalMode').onclick=()=>mode('normal');
$('bestMode').onclick=()=>mode('best');
$('teamMode').onclick=()=>mode('team');
$('jumpList').onclick=()=>$(teamMode&&guests().some(x=>x.value.trim())?'teamResult':'results').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
function syncSummary(){
 for(const id of ['travel','gearTravel','tradeoff']){
  const x=$(id);x.style.setProperty('--fill',100*(x.value-x.min)/(x.max-x.min)+'%');
 }
 const a=ability(speed(),skillInput()),gear=skillOK?(a.duration?pct(a.u)+' 覆盖':'不开技能'):'检查输入';
 $('gearTag').textContent=(skillInput().level?pct(a.u):'关闭')+' · ×'+hopCost();
 $('avoidTag').textContent=!Duo.active.valid?'码无效':Duo.active.ids.length?'避开 '+Duo.active.ids.length+' 条':'粘贴路线码';
 const n=gems.filter(g=>$('p'+g).value.trim()&&!$('no'+g).checked).length;
 const off=gems.filter(g=>$('no'+g).checked).length;
 const warnings=gems.filter(g=>$('note'+g).classList.contains('warn')).length;
 if(!skillOK)$('gearPanel').open=true;
 if(!Duo.active.valid)$('avoidPanel').open=true;
 $('marketTag').textContent=warnings?'! '+warnings:n+off||'';
 $('paceTag').textContent=hopCost()!==4||+$('tradeoff').value!==5?'•':'';
 $('limitTag').textContent=['maxArea','maxHops','minBP'].filter(k=>$(k).value).length+Number($('kind').value!=='all')+Number($('relax').checked)||'';
 $('planLine').title='换站 ×'+hopCost()+' 表示每次换站耗时为常态单格采时的 '+hopCost()+' 倍';
 $('planLine').textContent=[n?n+' 种手填价':'NPC 价',off?'排除 '+off+' 种':'',n?($('taxMode').value==='derpy'?'Derpy ':'BZ ')+selectedTax()+'%':'','换站 ×'+hopCost(),'让利 '+$('tradeoff').value+'%',warnings?'请查看价格提示':''].filter(Boolean).join(' · ');
 const invalid=rawSpeed()&&!speed();
 $('promptLine').textContent=invalid?'请输入正整数矿速':!skillOK?'请检查技能与装备':!Duo.active.valid?'请核对同厅路线码':!planning&&!selectedGem()?'选择宝石，或切换到收益计算':!speed()?(planning?'输入面板矿速开始计算':'未填矿速 · 显示全部路线'):fmt(speed())+' 有效 MS · '+gear;
 $('jumpList').hidden=($('results').hidden&&!(teamMode&&guests().some(x=>x.value.trim())))||!!invalid||!skillOK||!Duo.active.valid;
 $('jumpList').textContent=teamMode?'查看配线 ↑':'查看结果 ↓';
 $('quotaPanel').hidden=!speed()||!skillOK;
}
function restPage(){
 if(!$('others').open)return;
 const expanded=[...$('rest').querySelectorAll('details[open][id]')].map(el=>el.id);
 $('rest').innerHTML=pendingRest.slice(0,restLimit).map(r=>card(r,'')).join('');
 for(const id of expanded)if($(id))$(id).open=true;
 $('restMore').hidden=restLimit>=pendingRest.length;
 drawGems();
}
function setRest(rows){
 pendingRest=rows;restLimit=12;
 $('others').open=false;$('others').hidden=!rows.length;
 $('others').querySelector('summary').textContent='其他路线与需复核项（'+rows.length+'）';
 $('rest').replaceChildren();$('restMore').hidden=true;
}
$('others').insertAdjacentHTML('beforeend','<button class="link" id="restMore" hidden>显示更多其他路线</button>');
$('others').addEventListener('toggle',restPage);
$('restMore').onclick=()=>{restLimit+=12;restPage()};
$('quotaPanel').addEventListener('toggle',()=>{if($('quotaPanel').open)hints()});
function render(){
 flow.listCount=0;flow.choice=null;flow.canRelax=false;
 const keep=new Set([...document.querySelectorAll('details[data-route-detail][open]')].map(x=>x.id));
 skillCache=null;cycleCache.clear();limitCache.clear(); skillOK=refreshSkill();
 const signature=JSON.stringify([speed(),skillInput(),skillOK,hopCost(),Duo.active.keys]);
 if(signature!==quotaSignature){quotaSignature=signature;$('capacityHints').replaceChildren();if($('quotaPanel').open)hints()}
 $('teamMode').setAttribute('aria-pressed',String(teamMode));
 document.querySelector('.teamBox').hidden=!teamMode;
 setRest([]);
 if(!skillOK||rawSpeed()&&!speed()||!Duo.active.valid||!dataReady){
  // Still run the mode switch so the user can correct inputs in either tab.
  renderSelection();
  $('cards').replaceChildren();$('comparison').replaceChildren();setRest([]);
  $('powder').hidden=$('more').hidden=true;
  $('summary').textContent='';
  $('advice').textContent=!dataReady?'请检查部署包中的路线与冲突索引。':!Duo.active.valid?'请核对同厅避让码。':!skillOK?'请检查面板矿速与装备设置。':'矿速应为正整数。';
 }else renderSelection();
 for(const id of keep)if($(id))$(id).open=true;
 syncSummary();refreshFlow();window.config37?.();
 skillCache=null;
}
