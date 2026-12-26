'use strict';
const {strength,ticksAt,skillDefaults,referenceSkill,skillFrom,ability,validSkill,needFor,limitText,marginText,zeroText,paceText,legacyFrom}=window.RouteFit;
const cycleCache=new Map(),limitCache=new Map();
let skillCache=null;
function computeCycle(r,m,d,s){
 if(s!==skillCache)return RouteFit.computeCycle(r,m,d,s);
 if(!cycleCache.has(r.id))cycleCache.set(r.id,RouteFit.computeCycle(r,m,d,s));
 return cycleCache.get(r.id);
}
function limitMS(r,s,d){
 if(s!==skillCache)return RouteFit.limitMS(r,s,d);
 if(!limitCache.has(r.id))limitCache.set(r.id,RouteFit.limitMS(r,s,d));
 return limitCache.get(r.id);
}
const $ = id => document.getElementById(id);
const colors = {
  Topaz:['#794017','#ce7714','#ffb61b','#ffe366','#fff6b8'],
  Ruby:['#731d46','#c82d57','#fc455d','#ff8a93','#ffd7db'],
  Jade:['#125447','#199665','#40db86','#95f8ac','#e4ffe6'],
  Amber:['#813321','#c65318','#ff8623','#ffb962','#ffe8ba'],
  Sapphire:['#193c80','#2269bd','#2caeff','#79e4ff','#defaff'],
  Amethyst:['#53226f','#853dc3','#b471ff','#d6a6ff','#fae0ff']
};
const fmt = n => n.toLocaleString('en-US');
function drawTitle(){
  const letters={
    C:['011111','101700','101700','101700','101700','101700','011111'],
    r:['00000','00000','11011','11100','10170','10170','10170'],
    y:['000000','000000','110011','110011','110011','011111','000011','110011','011110'],
    s:['000000','000000','011111','101700','011110','000011','111110'],
    t:['01100','01100','11111','01100','01100','01100','00111'],
    a:['000000','000000','011110','000011','011111','110011','011111'],
    l:['1110','0110','0110','0110','0110','0110','0011'],
    R:['111110','110011','110011','111110','111100','110110','110011'],
    o:['000000','000000','011110','110011','110011','110011','011110'],
    u:['000000','000000','110011','110011','110011','110011','011111'],
    e:['000000','000000','011110','110011','111111','101700','011111']
  };
  const canvas=$('wordmark'),word='CrystalRoutes';
  canvas.width=Array.from(word,c=>letters[c][0].length+1).reduce((a,b)=>a+b);
  canvas.height=10;
  const ctx=canvas.getContext('2d');
  for(const shade of [true,false]){
    let x=0;
    Array.from(word).forEach((c,i)=>{
      ctx.fillStyle=shade?'#764c89':i<7?'#ffcee9':'#dfc0ff';
      letters[c].forEach((row,y)=>Array.from(row).forEach((bit,j)=>{
        if(bit==='1')ctx.fillRect(x+j+Number(shade),y+Number(shade),1,1);
      }));
      x+=letters[c][0].length+1;
    });
  }
}

const painted=new WeakSet();
function drawGems(){
  const sprite=['......00......','.....0340.....','....034430....','...03443320...','..0344333220..','.034433322210.','03444333222110','02333332221110','.022232221110.','..0122221110..','...01221110...','....011110....','.....0110.....','......00......'];
  for(const canvas of document.querySelectorAll('canvas[data-gem]')){
    const ctx=canvas.getContext('2d'),palette=colors[canvas.dataset.gem];
    sprite.forEach((row,y)=>Array.from(row).forEach((v,x)=>{
      if(v!=='.'){ctx.fillStyle=palette[Number(v)];ctx.fillRect(x,y,1,1)}
    }));
    ctx.fillStyle='#fff';ctx.fillRect(4,4,1,3);ctx.fillRect(3,5,3,1);
    ctx.fillStyle=palette[3];ctx.fillRect(9,8,2,1);ctx.fillRect(8,9,1,1);
  }
}
function icon(g,size){
  return '<canvas class="gem" aria-hidden="true" width="14" height="14" data-gem="'+g+'" style="width:'+size+'px;height:'+size+'px"></canvas>';
}
const catalogue=typeof routes!=='undefined'&&Array.isArray(routes)?routes:[];
const byId=new Map(catalogue.map(r=>[r.id,r]));
const region=r=>r.zone==='CH'?'非 MF · Scatha':'MF · Bal';
function speedBand(r){
 const s=skillInput();
 if(!skillOK||!validSkill(s,speed()))return '请检查技能参数';
 const m=limitMS(r,s,hopCost());
 return s.bonus&&Number.isFinite(m)&&m>s.bonus?'面板上限 '+fmt(m-s.bonus)+' MS':limitText(r,s,hopCost());
}
const area=r=>r.width*r.depth;
const coordinates=box=>box.map(([lo,hi],i)=>'XYZ'[i]+' '+lo+'–'+hi).join(' · ');
const feet=r=>r.padBounds[1].map(y=>y+1).filter((v,i,a)=>!i||a[0]!==v).join('–');
const locationText=r=>r.sectors.join(' / ')+(r.zone==='MF'?' 下方 MF':'');
const title=r=>r.gem+' · '+fmt(r.count)+' 格';
const requested=new URLSearchParams(location.search);
const linked=byId.get(requested.get('route'));
const mixedMode=$('mixedMode');
const selectedGem=()=>mixedMode.checked?'mix':$('gem').value;
let configuredMix=Boolean(linked?.isMixed||requested.has('mix'));
const mixed=catalogue.filter(r=>r.isMixed);
const single=catalogue.filter(r=>!r.isMixed);
const dataReady=catalogue.every(r=>Duo.ids.has(r.id))&&window.CH48?.loaded&&byId.size===@{ gems }@&&Duo.ids.size===@{ total }@;
$('dataError').hidden=dataReady;
if(!dataReady)$('dataError').textContent='路线库加载不完整，请核对 CH48 资源并刷新缓存。';
if(dataReady&&requested.has('route')&&!linked){
 const note=document.createElement('p');note.className='notice';
 note.textContent='这条路线已下架或链接无效，请重新选线。';
 $('dataError').after(note);
}
const wanted=new Set(linked?.isMixed?Object.keys(linked.amounts):
  (requested.get('mix')??'').split(',').filter(g=>Object.hasOwn(colors,g)));
let limit=12;
$('total').textContent='CrystalRoutes · CH48 扩展版 · @{ pretty(gems) }@ 条宝石线 · @{ metals }@ 条秘银线';
$('flexible').checked=requested.get('flex')==='1'||(!linked&&requested.get('gem')==='mix'&&!requested.has('mix'));
const rawSpeed=()=>$('speed').value.trim().replace(/[,，\s]/g,'');
const panelSpeed=()=>/^\d{1,10}$/.test(rawSpeed())?Number(rawSpeed()):0;
const speed=()=>panelSpeed()?panelSpeed()+skillInput().bonus:0;
// All four BP7 gemstones have the same strength. Use the route model's
// effective speeds and tick rounding, independent of filters and prices.
const tickGroups=[
 {gem:'Ruby',label:'Ruby',css:'rubyTick'},
 {gem:'Jade',label:'BP7',css:'bpTick'},
 {gem:'Topaz',label:'Topaz',css:'topazTick'}
];
const tickIcons=tickGroups.map(({gem,css})=>{
 const names=css==='bpTick'?['Amber','Jade','Sapphire','Amethyst']:[gem];
 return '<span class="tickGems" aria-hidden="true">'+names.map(g=>icon(g,names.length===1?13:7)).join('')+'</span>';
});
tickGroups.forEach(({css},i)=>$('tickReadout').querySelector('th.'+css).insertAdjacentHTML('afterbegin',tickIcons[i]));
$('tickToggle').onclick=()=>{
 const open=$('tickNotes').hidden;
 $('tickNotes').hidden=!open;
 $('tickToggle').setAttribute('aria-expanded',String(open));
 $('tickToggle').setAttribute('aria-label',(open?'收起':'显示')+'每格秒数与矿速明细');
 $('tickToggle').querySelector('span').textContent=open?'−':'+';
};
let lastTicks='',trayTicks='';
function showTicks(ms,s,a,ok,bonuses){
 const box=$('tickReadout');
 const key=ok&&ms?[ms,a.high,s.level,bonuses.join('|'),s.spread,s.flatMS,!!legacyGear].join('/'):null;
 if(key===lastTicks)return;
 lastTicks=key;box.hidden=!key;
 if(!key){
  $('tickRows').replaceChildren();$('tickNotes').replaceChildren();
  $('tickSpoken').textContent='';trayTicks='';return;
 }
 const rows=[['常态',ms]];
 if(s.level)rows.push(['技能',a.high]);
 const spoken=[];
 $('tickRows').innerHTML=rows.map(([name,value])=>{
  spoken.push(name+" "+fmt(value)+" MS");
  const cells=tickGroups.map(({gem,label,css})=>{
   const t=ticksAt(gem,value),seconds=(t/20).toFixed(2);
   spoken.push(label+' '+t.toFixed(2)+' tick');
   return `<td class="${css}" title="${seconds} 秒/格"><b>${t.toFixed(2)}</b>t<span class="tickSeconds">${seconds}s</span></td>`;
  });
  return `<tr><th scope="row"><span>${name}</span><b>${fmt(value)}</b></th>${cells.join('')}</tr>`;
 }).join('');
 $('tickSpoken').textContent=spoken.join('，');
 const notes=['BP7 包括 Amber、Jade、Sapphire 和 Amethyst。每格用时按 20 tick/秒计算。'];
 if(bonuses.length)notes.push(bonuses.join(' · '));
 if(!s.level)notes.push('Mining Speed Boost 已关闭。');
 if(s.spread)notes.push('宝石连锁改变每圈消耗，单格 tick 不变。');
 $('tickNotes').textContent=notes.join(' ');
 trayTicks=tickGroups.map(({gem,label,css})=>`<span class="${css}">${label}<b>${RouteFit.tickText(gem,ms)}${s.level?'→'+RouteFit.tickText(gem,a.high):''}t</b></span>`).join('');
}
const bpCount=r=>['Jade','Amethyst','Amber','Sapphire'].reduce((n,g)=>n+(r.amounts[g]||0),0);
const pctBP=r=>bpCount(r)/r.count;
const volume=r=>area(r)*r.height;
const byBP=f=>(a,b)=>f(b)-f(a)||area(a)-area(b)||a.hops-b.hops;
function bpInfo(r){
 if(!r.isMixed)return '';
 const n=bpCount(r);
 const info='<div class="bpInfo">BP7 '+fmt(n)+' 格 · '+(100*pctBP(r)).toFixed(1)+'% · 每跳 '+(n/r.hops).toFixed(1)+' 格<br>每千格占地含 '+(1000*n/area(r)).toFixed(1)+' 格 BP7 · 体积 '+fmt(volume(r))+' 格³</div>';
 return info;
}
function valueRate(r){
 const cycle=computeCycle(r,speed()||10170,hopCost(),skillOK?skillInput():referenceSkill);
 return Object.entries(r.amounts).reduce((v,[g,n])=>v+n*Math.max(npc[g],g==='Topaz'||g==='Ruby'?2.5:2.8),0)/cycle.period;
}
function relativeValue(r){return valueRate(r)/valueRate(CH48.ref)}
function contact(r){return CH48.reference(r)}
function exposureLabel(r){
 return '<small class="coords">CH48 · '+r.uid+' · 三图整脉完整'+(r.zone==='MF'?' · H '+r.H.toFixed(3):'')+' · 最远 '+r.maxWarp.toFixed(2)+' 格</small>';
}
function balance(r){
 const [x,y]=contact(r),shape=-.13*Math.log(area(r)/3096)-.04*Math.log(r.height/33)-.30*Math.log(x)-.10*Math.log(y);
 const hops=Math.log((r.count/r.hops)/34);
 const keep=Math.log(Math.max(.01,Math.min(...r.history.split('/').map(Number))/r.count));
 if(!r.isMixed)return shape+.30*hops+1.5*keep;
 return shape+.16*hops+1.5*keep+.90*Math.log(relativeValue(r));
}
const sorters={
  contact:(a,b)=>contact(a)[0]-contact(b)[0]||a.hops-b.hops,
  balanced:(a,b)=>balance(b)-balance(a)||area(a)-area(b),
  profit:byBP(valueRate),
  bp:byBP(bpCount),share:byBP(pctBP),bpDensity:byBP(r=>bpCount(r)/area(r)),bpJump:byBP(r=>bpCount(r)/r.hops),
  volume:(a,b)=>volume(a)-volume(b)||a.hops-b.hops,
  tier:(a,b)=>skillOK?(limitMS(a,skillInput(),hopCost())-limitMS(b,skillInput(),hopCost())||area(a)-area(b)):area(a)-area(b),
  density:(a,b)=>b.density-a.density,
  yield:(a,b)=>b.perHop-a.perHop,
  hops:(a,b)=>a.hops-b.hops,area:(a,b)=>area(a)-area(b)||a.hops-b.hops,count:(a,b)=>b.count-a.count
};

function composition(r){return RouteCards.composition(r)}
function routeTime(r){
  let timing='';
  if(speed()&&skillOK){
   const a=computeCycle(r,speed(),hopCost(),skillInput());
   const split=Object.keys(r.amounts).map(g=>g+' '+RouteFit.tickText(g,speed())+' → '+RouteFit.tickText(g,a.high)+' tick').join('、');
   timing=gearMetric(r)+'<p>常态 → 技能　'+split+'。覆盖 '+pct(a.u)+'，换站 '+(a.transfer/r.hops).toFixed(2)+' 秒/次，换站合计 '+a.transfer.toFixed(1)+' 秒。</p><small>固定 300 秒刷新。容量与收益都计入换站。零换站另列为保守参考。<a href="math.html#skill">查看推导</a></small>';
  }
  return timing;
}
function card(r,reason){return compactCard(r,reason)}
function drawCards(){
  window.Ore37?.scan();
  drawGems();

}
function renderMixed(ms,below,group){

  const flexible=$('flexible').checked;
  const reasons=new Map(group.map(r=>[r.id,'']));
  recommendTier(group,reasons,ms);
  const shown=group.filter(r=>reasons.has(r.id)).sort(sorters[$('sort').value]);flow.listCount=shown.length;
  $('filters').hidden=false;
  $('zone').hidden=true;
  $('heading').textContent='全 MF 混矿';
  $('summary').textContent=shown.length+' 条'+(ms?' · 已核对容量':'');
  let note='按实际可挖格计量。整脉完整库中双目标 BP7 各占至少 8%。';
  if(!shown.length&&$('bp20').checked&&wanted.size===2&&wanted.has('Ruby')&&wanted.has('Topaz')&&!flexible&&!$('preset').value)note='当前只选了 Ruby 和 Topaz。请在混矿组合里选择 Topaz + 一种或两种 BP7，或允许其他矿种。';else if(!shown.length&&($('bp20').checked||$('preset').value))note='当前组合没有符合条件的路线。可换一个组合，或放宽 BP7 占比。';else if(!shown.length)note='请选择 Topaz 或 Ruby，合计选 2–4 种，其中 BP7 最多两种。也可以勾选允许其他矿种。';
  else if(below)note='低于参考范围，以下入门路线供提前预览。';
  if(!shown.length&&!group.length&&!$('preset').value&&!flexible&&wanted.size<2)note='精确混矿至少选两种宝石。也可允许额外矿种。';
  if(!shown.length&&group.length&&ms)note='没有通过当前换站回访检查的组合。可展开其他路线查看原因。';
  if(!group.length&&!$('preset').value&&!flexible&&wanted.size>=2&&wanted.size<=4&&(wanted.has('Topaz')||wanted.has('Ruby'))&&[...wanted].filter(g=>!['Topaz','Ruby'].includes(g)).length<=2&&!mixed.some(r=>Object.keys(r.amounts).length===wanted.size&&[...wanted].every(g=>r.amounts[g])))
    note='这个组合目前没有保留的路线。请换一种 BP7，或允许加入其他矿种。';
  $('advice').textContent=!group.length&&Duo.active.keys.length&&group.length===0?'没有同时满足矿种、占比和同厅避让的路线。':note;
  $('cards').innerHTML=shown.slice(0,limit).map(r=>card(r,reasons.get(r.id))).join('');
  $('more').hidden=shown.length<=limit;
  setRest(group.filter(r=>!reasons.has(r.id)).sort(sorters[$("sort").value]));
  drawCards();
}
function renderSelection(){
  if(planMode()){ $('results').hidden=teamMode;return; }
  const gem=selectedGem(),ms=speed(),zone=['Ruby','Topaz'].includes(gem)?'':$('zone').value;
  $('results').hidden=!gem;
  $('gem').hidden=true;
  $('mixSummary').hidden=true;
  $('mix').hidden=gem!=='mix';
  const cfg=skillInput();
  $('more').hidden=true;
  $('speed').setAttribute('aria-invalid',String(Boolean(rawSpeed()&&!ms)));
  const preset=$('preset').value;
  $('manualMix').hidden=!!preset;
  document.querySelectorAll('#sort [data-bp]').forEach(o=>o.hidden=gem!=='mix');
  if(!Object.hasOwn(sorters,$('sort').value)||$('sort').selectedOptions[0]?.hidden)$('sort').value='balanced';
  const minerals=[...wanted];
  function matches(r){
    const ruby=!!r.amounts.Ruby,topaz=!!r.amounts.Topaz,n=Object.keys(r.amounts).length;
    switch(preset){
      case 'double':return topaz&&!ruby&&n===2;
      case 'triple':return topaz&&!ruby&&n===3;
      case 'noRuby':return !ruby;
      case 'rubyOne':return ruby&&!topaz&&n===2;
      case 'rubyTwo':return ruby&&!topaz&&n===3;
      case 'bothOne':return ruby&&topaz&&n===3;
      case 'bothTwo':return ruby&&topaz&&n===4;
      case 'rubyBatch':return ruby;
      case 'withRuby':return topaz&&ruby;
      case 'all':return true;
      case 'new':return true;
      default:return minerals.every(g=>r.amounts[g])&&($('flexible').checked||n===wanted.size);
    }
  }
  const pool=gem==='mix'?mixed.filter(matches):single.filter(r=>(!gem||r.gem===gem)&&(!zone||zone===r.zone));
  const available=pool.filter(r=>CH48.allowed(r,cfg)&&Duo.allows(r.id));
  const group=gem==='mix'&&$('bp20').checked?available.filter(r=>5*bpCount(r)>=r.count):available;
  const reference=group;
  const lows=dataReady&&group.length?reference.map(r=>r.uid?5000:r.powderMS):[];
  const minimum=lows.length?Math.min(...lows):null;
  const below=minimum!==null&&ms>0&&(group.some(r=>r.uid)?panelSpeed():ms)<minimum;
  $('powder').hidden=!below;
  if(below){
    const target=gem==='mix'?'混矿路线':gem?gem+' 路线':'本站路线';
    $('powder').innerHTML='<strong>建议先挖粉，升级装备后再回来。</strong><p>当前矿速 '+fmt(group.some(r=>r.uid)?panelSpeed():ms)+'，低于'+target+'的入门参考矿速 '+fmt(minimum)+'。这只是一条收益建议。这个阶段挖粉通常更划算，还能积累粉末提升山之心技能。实际收益会随装备、掉落和行情变化。</p>';
  }
  if(!gem){$('cards').replaceChildren();return;}
  if(!dataReady){
    $('filters').hidden=true;
    $('others').hidden=true;
    $('more').hidden=true;
    $('heading').textContent='路线数据缺失';
    $('summary').textContent='';
    $('advice').textContent='矿速仍可换算为各矿 tick。路线库加载完整后可继续选线。';
    $('cards').replaceChildren();
  
    drawGems();
    return;
  }
  if(gem==='mix'){renderMixed(ms,below,group);return}
  const shown=new Map(group.map(r=>[r.id,'']));
  recommendTier(group,shown,ms);
  const main=group.filter(r=>shown.has(r.id));flow.listCount=main.length;
  const rest=group.filter(r=>!shown.has(r.id));
  $('heading').textContent=gem+' 路线';
  $('summary').textContent=main.length+' 条';
  $('filters').hidden=false;
  $('zone').hidden=['Ruby','Topaz'].includes(gem);
  const note=group.length?'':'当前区域没有这类路线。';
  $('advice').textContent=!group.length?'当前路线库没有该组合，可切换区域、路线库或取消紧凑限制。':'';
  if(ms&&skillOK){
    const picks=main.filter(r=>shown.get(r.id)?.startsWith('本组合最低'));
    if(picks.length)$('advice').textContent='';
    else if(group.length)$('advice').textContent='没有同时通过当前换站回访检查的路线。可展开下方其他路线查看原因。';
  }
  main.sort(sorters[$('sort').value]);$('cards').innerHTML=main.slice(0,limit).map(r=>card(r,shown.get(r.id))).join('');$('more').hidden=main.length<=limit;
  setRest(rest);
  drawCards();
}

async function copy(value,button){
  try{
    await navigator.clipboard.writeText(value);
    const label=button.textContent;
    button.textContent='已复制';
    setTimeout(()=>button.textContent=label,1600);
  }catch{window.prompt('复制以下内容',value)}
}
