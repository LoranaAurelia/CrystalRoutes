function evaluateMF(r,ms,prices,d,skill){
 const cycle=computeCycle(r,ms,d,skill);
 const value=Object.entries(r.amounts).reduce((v,[g,n])=>v+n*prices[g],0);
 
 const space=Math.log(Math.max(area(r)/2806,r.H))+.001*Math.log(r.hops);
 return {r,...cycle,rate:value*RouteFit.rateFactor(r,ms,d,skill,cycle.period),space};
}
$('prices').innerHTML=gems.map(g=>`<div class="quote"><div><label for="p${g}">${icon(g,18)} ${g}</label><label class="omit"><input type="checkbox" id="no${g}">排除</label></div><div class="money"><input type="text" inputmode="decimal" autocomplete="off" maxlength="18" id="p${g}" placeholder="${npc[g]}" aria-describedby="note${g}"><span>M</span></div><small id="note${g}"></small></div>`).join('');
let legacyGear=null;
function skillInput(){
 if(skillCache)return skillCache; const raw=Object.fromEntries(Object.keys(skillDefaults).map(k=>[k,typeof skillDefaults[k]==='boolean'?$(k).checked:(['tank','hunt'].includes(k)?+$(k).value:$(k).value)]));
 return skillCache=skillFrom(raw,legacyGear);
}
function refreshSkill(){
 const ms=speed(),s=skillInput(),a=ability(ms,s),d=hopCost();
 for(const k of ['core','tank','hunt'])$(k).disabled=!s.level;
 for(const k of ['flow','professional','lapidary','gemzie'])$(k).disabled=!!legacyGear;
 $('legacyGear').hidden=!legacyGear;
 if(legacyGear)$('legacyInfo').textContent='旧链接保留手填值。按已含加成的矿速计算，连锁 '+s.spread+'%，专属 '+s.flatMS+' MS，冷却 '+a.cooldown.toFixed(2)+' 秒，迟开 '+s.delay+' 秒。';
 $('proGain').textContent='+'+($('blue').checked?@{ mining.blue_pro }@:@{ mining.pro }@)+' MS';
 const ok=validSkill(s,ms)&&ms<=9999999999;
 const bonuses=[s.flow&&!legacyGear?'Flowstate +@{ mining.flowstate }@':'',s.professional&&!legacyGear?'Professional +'+(s.blue?@{ mining.blue_pro }@:@{ mining.pro }@):'',s.lapidary&&!legacyGear?'Lapidary V +@{ mining.lapidary }@':'',s.spread?'宝石连锁 +'+s.spread+'':''].filter(Boolean);
 showTicks(ms,s,a,ok,bonuses);
 const peak=RouteFit.pressure(ms,s);
 $('peak37').textContent=ms?'余量按 '+fmt(peak.ms)+' MS · 落石 +@{ mining.rockfall }@ · Front Loaded +@{ mining.front_loaded }@ · '+(s.level?'冷却 '+peak.cooldown.toFixed(2)+'s':'未开技能'):'';
  $('gearTravel').value=d;$('gearTravelOut').textContent=d?'单格采时 × '+d:'零换站';
 $('gearTravel').setAttribute('aria-valuetext',$('gearTravelOut').textContent);
 $('gearExamples').textContent=ms?['Ruby','Topaz','Jade'].map(g=>(g==='Jade'?'BP7':g)+' '+(ticksAt(g,ms)*d/20).toFixed(2)).join(' · ')+' 秒/次':'输入面板矿速后显示各矿种的换站秒数。';
 $('boostStats').innerHTML=!ok?'请核对矿速与装备设置。':!s.level?'<strong>不开技能</strong>':'<strong>持续 '+a.duration+' 秒 · 冷却 '+a.cooldown.toFixed(2)+' 秒</strong><small>覆盖 '+pct(a.u)+(ms?' · 爆发 '+fmt(a.high)+' MS':'')+' · <a href="math.html#skill">推导 ↗</a></small>';
 return ok;
}
function whyCycle(a){
 const note=(a.margin>=0?'压力余量 '+a.margin.toFixed(2):'压力缺口 '+(-a.margin).toFixed(2))+' 秒。'+(a.proof===false?'未达到极限回放门槛。':a.proof!=null?'回放最低 '+a.proof.toFixed(2)+' 秒。':'');
 return '峰值 '+fmt(a.peak)+' MS，按原配比至少 '+fmt(a.minimum)+' 格。'+note+' 零换站需要 '+fmt(a.zeroMinimum)+' 格。'+paceText(a)+'。';
}
let skillOK=true;
function configure37(e){
 if(e.target.id==='gearTravel')$('travel').value=e.target.value;
 update();
}
$('boostBox').oninput=configure37;
$('compact37').onchange=configure37;
$('find37').onsubmit=e=>{
 e.preventDefault();const raw=$('key37').value.trim(),v=raw.toUpperCase();
 const r=CH48.ids.get(v)||byId.get(Duo.codes.get(v)?.id)||byId.get(raw);
 $('findNote').textContent=r?'':'未找到宝石路线，检查六位码或十位 ID。';
 if(r)showDownloads(r);
};
$('clearLegacy').onclick=()=>{legacyGear=null;update()};
for(let n=0;n<=10;n++)$('hunt').add(new Option(n+'%',n,n===10,n===10));
$('maxGear').onclick=()=>{
 legacyGear=null;
 for(const k of ['boostOn','core','blue','flow','professional','lapidary','gemzie','sky'])$(k).checked=true;
 $('tank').value='10';$('hunt').value='10';
 update();
};
function variant(core,blue,tank,hunt,sky){
 const current=skillInput(),pro=legacyGear?current.flatMS:skillFrom({...current,blue}).flatMS;
 return {...current,level:1+Number(core)+Number(blue),tank,hunt,sky,flatMS:pro,spread:current.spread,
  effective:speed()+pro-current.flatMS};
}
function hints(){
 const ms=speed(),s=skillInput(),d=hopCost(),box=$('capacityHints');
 if(!ms||!skillOK){box.innerHTML='';return}
 const gs=['Ruby','Topaz','Jade','Amber','Sapphire','Amethyst'];
 const row=(title,c)=>{
  const m=c.effective||ms,a=ability(m,c);
  return `<tr><td>${title}</td><td>${fmt(m)}</td><td>${pct(a.u)}</td>${gs.slice(0,3).map(g=>'<td>'+needFor(g,m,0,c)+'</td>').join('')}</tr>`;
 };
 const scenarios=[];
 for(const blue of [true,false])for(const tank of [10,0])for(const hunt of [10,0])for(const sky of [s.sky])
  scenarios.push(row((blue?'有':'无')+' / '+tank+' / '+hunt+' / '+(sky?'有':'无'),variant(true,blue,tank,hunt,sky)));
 const opened=box.querySelector('details')?.open;
 box.innerHTML='<strong>计入换站后，最小可用 MF 单矿线</strong><div class="quotaGrid">'+gs.map(g=>{
  const r=single.filter(r=>r.zone==='MF'&&CH48.allowed(r,s)&&r.gem===g&&Duo.allows(r.id)&&computeCycle(r,ms,d,s).ok).sort((a,b)=>a.count-b.count||area(a)-area(b))[0];
  return `<div>${g}<strong>${r?fmt(r.count)+' 格':'暂无'}</strong>${r?'<small>'+r.hops+' 跳 · 需 '+computeCycle(r,ms,d,s).minimum+' 格</small>':''}<small>零换站需 ${needFor(g,ms,0,s)} 格</small></div>`;
 }).join('')+'</div><small>不同路线跳数不同，计入换站后逐条验算。这里只应用同厅避让。</small>'+
 '<details'+(opened?' open':'')+'><summary>满落石 · 零换站对照 · 8 种装备与不开技能</summary><small>表中是连续挖掘的保守需求。首列为蓝蛋、油箱 %、Hunting 减冷却 %、Sky Mall。对照组有 Core II，沿用选中的 Flowstate、Professional、Lapidary 和连锁，切换蓝蛋时联动专精。CSV 另列计入换站后的实际可用路线。</small><div class="gearScroll"><table><thead><tr><th>装备</th><th>有效 MS</th><th>覆盖</th><th>红</th><th>黄</th><th>BP7</th></tr></thead><tbody>'+row('当前',s)+scenarios.join('')+row('不开技能',{...s,level:0})+'</tbody></table></div><p><button class="link" id="gearCSV">下载 440 种装备对照 · CSV ↓</button></p></details>';
}

function recommendTier(group,map,ms){
 if(!ms||!skillOK)return;
 const families=new Map();
 for(const r of group){
  const key=r.zone+'|'+r.gem;
  if(!families.has(key))families.set(key,[]);
  families.get(key).push({r,a:computeCycle(r,ms,hopCost(),skillInput())});
 }
 for(const rows of families.values()){
  const passes=rows.filter(x=>x.a.ok);
  const ok=passes.sort((x,y)=>x.r.count-y.r.count||area(x.r)-area(y.r))[0];
  for(const {r,a} of rows){
   if(!a.ok)map.delete(r.id);
   if(a.ok)map.set(r.id,(ok.r===r?'本组合最低可用容量 · ':'')+whyCycle(a));
  }
 }
}
function gearMetric(r){
 if(!speed()||!skillOK)return '';
 const a=computeCycle(r,speed(),hopCost(),skillInput());
 return `<div class="estimate"><b>${a.ok?'容量适合':'需复核'}</b> · 预计每圈 ${a.period.toFixed(1)} 秒<br>压力圈时 ${a.lap.toFixed(2)} 秒 · 容量比 ${pct(a.capacity)}<br>${whyCycle(a)}</div>`;
}


const defaults={...skillDefaults,travel:'4',tradeoff:'5',taxMode:'normal',flipper:'0',maxArea:'',maxHops:'',minBP:'',kind:'all',relax:false};
for(const g of gems){defaults['p'+g]='';defaults['no'+g]=false}
// BZ sales only. Flipper removes 0.125 percentage points per level before the multiplier.
function bzTaxPercent(mode,level){
 const normal=[1.25,1.125,1][Number(level)]??1.25;
 return normal*(mode==='derpy'?4:1);
}
function bzSale(g,price,percent){
 const floor=npc[g];
 if(price===null)return {net:null,effective:floor,source:'npc'};
 const net=price*(100000-Math.round(percent*1000))/100000;
 const tie=Math.abs(net-floor)<1e-12;
 return {net,effective:tie?floor:Math.max(net,floor),source:tie?'tie':net<floor?'floor':'bz'};
}

const selectedTax=()=>bzTaxPercent($('taxMode').value,$('flipper').value);
function restoreOldTax(q){
 if(!q.has('tax')||q.has('taxMode')||q.has('flipper'))return;
 const t=Number(q.get('tax'));
 for(const mode of ['normal','derpy'])for(const level of [0,1,2]){
  if(t===bzTaxPercent(mode,level)){
   $('taxMode').value=mode;$('flipper').value=String(level);return;
  }
 }
 $('taxLegacy').textContent='此链接的手填税率已停用，当前按常规未升级计算。请核对税率模式与税前卖价。';
 $('taxLegacy').hidden=false;
}
function savePlan(q){
 q.delete('library');
 if(legacyGear)for(const [k,v] of Object.entries(legacyGear))if(v)q.set(k,v);
 Duo.save(q);
 if(teamMode){if(partyCache?.active)q.set('assignment',partyCache.active);for(const x of guests())q.append('peer',x.value.trim());if($('lossCap').value!=='10')q.set('cap',$('lossCap').value)}
 if(planning)q.set('mode',teamMode?'team':'best');
 if(planning&&activePanel)q.set('panel',activePanel);
 for(const [k,v] of Object.entries(defaults)){
  const x=typeof v==='boolean'?$(k).checked:$(k).value;
  if(x!==v)q.set(k,typeof v==='boolean'?(x?'1':'0'):x);
 }
}
function loadPlan(q){
 legacyGear=legacyFrom(q);
 Duo.load(q);
 $('guests').replaceChildren();$('lossCap').value='10';partyCache=null;initialAssignment=Number(q.get('assignment'))||0;
 const incoming=q.getAll('peer');
 for(const raw of incoming.length?incoming.slice(0,3):[''])addGuest(raw);
 if(incoming.length>3){guests()[2].value=incoming.slice(2).join(' ');$('partyHint').textContent='超过四人，请检查最后一席。'}
 if([...$('lossCap').options].some(o=>o.value===q.get('cap')))$('lossCap').value=q.get('cap');
 teamMode=q.get('mode')==='team'||(q.get('mode')==='best'&&q.has('peer'));planning=teamMode||q.get('mode')==='best';panel(q.get('panel'));
 for(const [k,v] of Object.entries(defaults)){
  if(typeof v==='boolean')$(k).checked=q.has(k)?q.get(k)==='1':v;
  else {$(k).value=q.get(k)??v;if($(k).tagName==='SELECT'&&!$(k).value)$(k).value=v}
 }
  restoreOldTax(q);
}
function planMode(){
 $('normalMode').setAttribute('aria-pressed',String(!planning));
 $('bestMode').setAttribute('aria-pressed',String(planning&&!teamMode));
 $('planner').hidden=!planning;$('comparison').hidden=!planning;
 document.querySelector('.gemField').hidden=planning;
 document.querySelector('.fields').classList.toggle('planning',planning);
 $('speed').placeholder=planning?'输入矿速，例如 8715':'例如 8715，留空查看全部路线';
 if(!planning){$('comparison').replaceChildren();return false;}
 for(const id of ['mix','filters','others','powder'])$(id).hidden=true;
 $('results').hidden=false;$('heading').textContent=teamMode?'你的单人对照':'MF 收益对比';
 $('travelOut').textContent='常态单格采时 × '+hopCost();
 $('travelExamples').textContent=$('gearExamples').textContent;
 $('travel').setAttribute('aria-valuetext','常态单格采时的 '+hopCost()+' 倍。'+$('travelExamples').textContent);
 $('tradeOut').textContent=$('tradeoff').value+'%';
 const ms=speed(),prices={},errors=[],tax=selectedTax();
 $('taxRate').textContent='BZ 税率 '+tax+'%';
 $('speed').setAttribute('aria-invalid',String(!!rawSpeed()&&!ms));
 for(const id of ['maxArea','maxHops','minBP'])if(!$(id).validity.valid)errors.push('请检查'+$(id).dataset.name+'的范围。');
 for(const g of gems){
  const input=$('p'+g),note=$('note'+g),off=$('no'+g).checked;
  const p=parseM(input.value),sale=bzSale(g,p,tax),bad=!off&&Number.isNaN(p);
  input.disabled=off;input.setAttribute('aria-invalid',String(bad));
  prices[g]=off||bad?npc[g]:sale.effective;
  input.placeholder=String(npc[g]);note.classList.toggle('warn',!off&&(bad||sale.source==='floor'));
  note.textContent=off?'已排除含此矿的所有路线':bad?'请输入价格，例如 2.65m':p===null?'NPC '+npc[g]+'M':sale.source==='floor'?'税后 '+Number(sale.net.toFixed(6))+'M，低于 NPC，按 '+npc[g]+'M 卖店':sale.source==='tie'?'税后与 NPC 同价 · '+npc[g]+'M':'BZ 到手 '+Number(sale.net.toFixed(6))+'M';
  if(bad)errors.push(g+' 价格无效。');
 }
 if(!catalogue.every(r=>Duo.ids.has(r.id)))errors.push('冲突索引不完整，请刷新页面。');
 if(!skillOK)errors.push('请检查技能与装备。');
 const valid=!!ms&&dataReady&&!errors.length&&Duo.active.valid&&catalogue.every(r=>Duo.ids.has(r.id));
 if(teamMode){
   teamRender(prices,valid);drawGems();
   if(errors.length)$('teamResult').textContent=errors.join(' ');
   $('cards').replaceChildren();$('comparison').replaceChildren();planRows.clear();
   return true;
 }
 const profile=mineProfile(prices);
 const all=valid?optionsFor(profile,profile.avoid):[];
 const eligible=all.filter(a=>a.ok);
 const list=$('relax').checked?all:eligible;
 list.sort((a,b)=>b.rate-a.rate||a.space-b.space);
 planBest=list[0]?.rate||0;
 const near=a=>a.rate>=planBest*(1-+$('tradeoff').value/100);
 const pick=CH48.pick(list,+$('tradeoff').value,prices,npc);
 flow.choice=pick;flow.listCount=list.length;flow.canRelax=all.length>eligible.length;
 planRows=new Map(list.map(a=>[a.r.id,a]));
 const leader=list[0];
 const smaller=list.filter(a=>a.ok&&near(a)).sort((a,b)=>area(a.r)-area(b.r)||b.rate-a.rate)[0];
 const bestButton=(name,a)=>a?`<button data-open="${a.r.id}"><small>${name}</small><strong>${a.r.isMixed?'混矿配比':a.r.gem}</strong><span>${fmt(a.r.count)} 格 · ${a.r.hops} 跳 · ${fmt(area(a.r))} 格²</span><b>${pct(a.rate/planBest)}${a.zeroOK?'':a.ok?' · 依赖换站':' · 需复核'}</b>${a.r.isMixed?RouteCards.composition(a.r,true):''}</button>`:'';
 const pure=list.find(a=>!a.r.isMixed),mix=list.find(a=>a.r.isMixed);
 const leaders=new Map();
 for(const a of list)if(!leaders.has(a.r.gem))leaders.set(a.r.gem,a);
 const breakdown='<details'+($('comparison').querySelector('details[open]')?' open':'')+'><summary>逐矿种对比 · 各组合最高收益</summary>'+[...leaders.values()].map(a=>`<button class="marketLine" data-open="${a.r.id}"><span>${Object.keys(a.r.amounts).join(' + ')} · ${a.r.count} 格</span><b>${pct(a.rate/planBest)}</b></button>`).join('')+'</details>';
 const delta=pure&&mix&&Math.abs(pure.rate-mix.rate)<1e-10?'纯矿与混矿的最高估算收益持平。':pure&&mix?''+(mix.rate>=pure.rate?'混矿比纯矿':'纯矿比混矿')+'高 '+pct(Math.max(pure.rate,mix.rate)/Math.min(pure.rate,mix.rate)-1)+'。':'';
 $('comparison').innerHTML=leader?`<div class="verdict"><small>MF　 /　 ${fmt(ms)} MS　 ·　 换站用时为单格采时的 ${hopCost()} 倍</small><h3>${delta||'当前条件下的路线推荐'}</h3><p>${pick===leader?'推荐路线同时达到最高估算收益。':'推荐线比收益第一低 '+pct(1-pick.rate/planBest)+'，水平占地 '+fmt(area(pick.r))+' 格²，收益第一为 '+fmt(area(leader.r))+' 格²。'}</p><div class="rule37">让利上限 ${$('tradeoff').value}% · 余量固定按满落石计算</div><div class="winners">${bestButton(pick===leader?(pick.r.isMixed?'推荐 · 混矿最高':'推荐 · 纯矿最高'):'综合推荐',pick)}${pure===pick?'':bestButton('纯矿最高',pure)}${mix===pick?'':bestButton('混矿最高',mix)}${[pure,mix,pick].includes(smaller)?'':bestButton('让利内最小',smaller)}</div>${breakdown}<small>最高收益为 100%，假设各色每格平均产量相同。需复核路线的等待时间可能偏低。<a href="math.html#planner">计算方法 ↗</a></small></div>`:'';
 $('summary').textContent=list.length+' 条';
 $('advice').textContent=errors.join(' ')||(!ms?'输入正整数 Mining Speed，自动比较所有 MF 纯矿和混矿。':!dataReady?'请检查路线数据。':!Duo.active.valid?'请核对同厅避让码。':!all.length?'没有符合条件的路线。试试取消排除或放宽限制。':!list.length?'没有同时满足容量和刷新要求的路线。可在更多条件中显示需复核的路线。':(ms<6522?'矿速低于收录起点，建议先挖粉提升装备。 ':ms>13636?'已超出装备参考区间，请实测回访。 ':'')+eligible.length+' 条通过当前换站回访检查，'+(all.length-eligible.length)+' 条需复核。推荐置顶，其余按收益排列。');
 const ordered=pick?[pick,...list.filter(a=>a!==pick)]:[];
 $('cards').innerHTML=ordered.slice(0,limit).map(a=>card(a.r,a===pick?'综合推荐':a===leader?'收益最高':'')).join('');
 $('more').hidden=list.length<=limit;$('rest').replaceChildren();drawCards();return true;
}
function planMetric(r){
 const a=planRows.get(r.id);if(!a)return '';
 return `<div class="estimate"><b>相对收益 ${pct(a.rate/planBest)}</b> · ${fmt(area(r))} 格²<br>每圈 ${a.period.toFixed(1)} 秒 · 压力容量比 ${pct(a.capacity)}<br>${whyCycle(a)}</div>`;
}
$('planner').oninput=e=>{
 if(['taxMode','flipper'].includes(e.target.id))$('taxLegacy').hidden=true;
 update();
};
$('resetPlan').onclick=()=>{
 $('taxLegacy').hidden=true;
 flow.undo={};
 for(const [k,v] of Object.entries(defaults))if(!(k in skillDefaults)){
  const field=typeof v==='boolean'?'checked':'value';
  flow.undo[k]=[$(k)[field],field];$(k)[field]=v;
 }
 $('undoPlan').hidden=false;$('resetPlan').hidden=true;update();$('undoPlan').focus({preventScroll:true});
};
$('undoPlan').onclick=()=>{
 if(flow.undo)for(const [k,[v,field]] of Object.entries(flow.undo))$(k)[field]=v;
 flow.undo=null;$('undoPlan').hidden=true;$('resetPlan').hidden=false;update();$('resetPlan').focus({preventScroll:true});
};
$('planner').addEventListener('input',()=>{flow.undo=null;$('undoPlan').hidden=true;$('resetPlan').hidden=false});
// P1 is a self-contained URL-safe profile. CRC catches typing errors, not forgery.
function crc16(bytes){
 let c=65535;for(const n of bytes){c^=n<<8;for(let i=0;i<8;i++)c=((c<<1)^((c&32768)?4129:0))&65535}return c;
}
const teamFields=['Topaz','Ruby','Jade','Amber','Sapphire','Amethyst'];
function floatBytes(n){const a=new Uint8Array(8);new DataView(a.buffer).setFloat64(0,n,true);return a}
