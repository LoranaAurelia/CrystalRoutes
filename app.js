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
const dataReady=catalogue.every(r=>Duo.ids.has(r.id))&&window.CH37?.loaded&&byId.size===2903;
$('dataError').hidden=dataReady;
if(!dataReady)$('dataError').textContent='路线库加载不完整，请核对 CH37 资源并刷新缓存。';
if(dataReady&&requested.has('route')&&!linked){
 const note=document.createElement('p');note.className='notice';
 note.textContent='这条路线已下架或链接无效，请重新选线。';
 $('dataError').after(note);
}
const wanted=new Set(linked?.isMixed?Object.keys(linked.amounts):
  (requested.get('mix')??'').split(',').filter(g=>Object.hasOwn(colors,g)));
let limit=12;
$('total').textContent='CrystalRoutes · 2,661 条 CH37 · 242 条历史宝石线';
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
 if(!r.samples)return info+valueLabel(r);
 const pass=r.samples.every(([,c,p])=>c>=100&&p>=20);
 return info+valueLabel(r)+'<details class="m20Info"><summary>'+r.desc+' · '+(pass?'三份样本矿量达标':'有历史样本低于门槛')+'</summary>相对 Topaz 930，水平面积 '+(100*area(r)/3096).toFixed(1)+'%，体积 '+(100*volume(r)/102168).toFixed(1)+'%。<br>'+r.samples.map(([q,c,p],i)=>'样本 '+(i+1)+' · '+q+' 格 · 折算 '+c.toFixed(2)+'% · BP7 '+p.toFixed(2)+'%').join('<br>')+'<br>三种结构盒的三维接触指数为 '+r.hit.join(' / ')+'（930 为 100）。样本只核对矿量。<a href="algorithm.html#m20">计算口径</a></details>';
}

// Fixed comparison scenario. No network requests or price storage.
function valueRate(r){
 const cycle=computeCycle(r,speed()||10170,hopCost(),skillOK?skillInput():referenceSkill);
 return Object.entries(r.amounts).reduce((v,[g,n])=>v+n*Math.max(npc[g],g==='Topaz'||g==='Ruby'?2.5:2.8),0)/cycle.period;
}
function relativeValue(r){return valueRate(r)/valueRate(byId.get('Topaz_R3_930'))}
// Ratios of dilated mine + platform footprints to the R3 930 reference.
function contact(r){
 if(r.uid)return CH37.reference(r); const v=window.exposure?.[r.id];
 if(!v)return [area(r)/3096,volume(r)/102168];
 return [Math.cbrt(v[0]*v[1]*v[2]),Math.cbrt(v[3]*v[4]*v[5])];
}
function exposureLabel(r){
 if(r.uid)return '<small class=coords>CH37 · '+r.uid+' · '+(r.whole?'整脉完整':'计量格完整')+' · H '+r.H.toFixed(3)+' · 最远 '+r.maxWarp.toFixed(2)+' 格</small>'; if(!window.exposure?.[r.id])return '<small>接触范围数据未加载，暂按外包尺寸估算。</small>';
 const [x,y]=contact(r);
 return '<small class="coords">接触指数 · 平面 '+(100*x).toFixed(1)+' / 三维 '+(100*y).toFixed(1)+' · <a href="math.html#balance">930 = 100</a></small>';
}
function balance(r){
 const [x,y]=contact(r),shape=-.13*Math.log(area(r)/3096)-.04*Math.log(r.height/33)-.30*Math.log(x)-.10*Math.log(y);
 const hops=Math.log((r.count/r.hops)/34);
 const keep=Math.log(Math.max(.01,Math.min(...r.history.split('/').map(Number))/r.count));
 if(!r.isMixed)return shape+.30*hops+1.5*keep;
 return shape+.16*hops+1.5*keep+.90*Math.log(relativeValue(r));
}
function valueLabel(r){
 if(r.uid)return '';  const diff=x=>(x>=1?'+':'')+((x-1)*100).toFixed(1)+'%';
  const ruby=byId.get('R4_MF_Ruby_1150');
  const extra=r.amounts.Ruby&&ruby?' · 对纯 Ruby 1150 '+diff(valueRate(r)/valueRate(ruby)):'';
  return '<small class="coords">示例价（黄 2.56、红 2.5、四色 2.8M）· 按技能设置 · '+fmt(speed()||10170)+' MS · 换站用时为单格采时的 '+hopCost()+' 倍<br>对 Topaz 930 '+diff(relativeValue(r))+extra+'</small>';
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
      case 'new':return !!r.uid;
      default:return minerals.every(g=>r.amounts[g])&&($('flexible').checked||n===wanted.size);
    }
  }
  const pool=gem==='mix'?mixed.filter(matches):single.filter(r=>(!gem||r.gem===gem)&&(!zone||zone===r.zone));
  const available=pool.filter(r=>CH37.allowed(r,cfg)&&Duo.allows(r.id));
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
function showDownloads(r){
  const path='downloads/'+r.id;
  const url=new URL(location.href);
  url.search='';url.hash='';url.searchParams.set('route',r.id);
  if(/^\d+$/.test(rawSpeed()))url.searchParams.set('ms',rawSpeed());
  savePlan(url.searchParams);url.searchParams.delete('peer');url.searchParams.delete('assignment');
  $('details').innerHTML=`
    <h2>${title(r)}</h2>
    <p>${teamMode?'个人容量见分配表':speedBand(r)} · ${r.isMixed?'混矿':'单矿'} · ${region(r)} · BP ${r.amounts.Topaz?8:r.gem==='Ruby'?6:7}+ · ${r.version}</p>
    ${r.isMixed?composition(r):''}<div class="routeShortcuts"><a href="preview/${r.id}.html">逐站预览 ↗</a>${Duo.badge(r.id)}<button id="avoidThis" title="筛掉此路线及与它冲突的主环">${Duo.active.ids.includes(r.id)?'取消避让':'避开此线'}</button></div>
    ${routeFormats(r.id)}
    ${planning&&planRows.has(r.id)?"<p>相对收益 "+pct(planRows.get(r.id).rate/planBest)+"</p>":""}${routeTime(r)}
    <p>${locationText(r)}<br>${coordinates(r.bounds)}<br><a href="lobby.html?route=${r.id}">同厅对照 · 查看 ${r.overlapCount} 条共享矿格路线 ↗</a></p>
    <a class="action outline" download href="${path}.zip">↓ 完整路线包 · ZIP</a>
    <small>${r.uid?'包含三种路点、路点表、逐矿瞄点与路线规格。原始编号 '+r.uid+'。':'包含三种路点、离线预览、逐矿瞄点、路线指标和同厅对照。'}</small>
    <dl>
      <dt>起点垫脚 XYZ</dt><dd>${r.start.join(' / ')}</dd>
      <dt>主环脚底 Y</dt><dd>${feet(r)}</dd>
      <dt>整块 / 玻璃板</dt><dd>${r.full} / ${r.panes}</dd>
      <dt>整圈连线</dt><dd>${r.length} 格</dd>
      <dt>每跳可采</dt><dd>${r.perHop} 格</dd>
      <dt>单站新增范围</dt><dd>${Math.min(...r.gains)}–${Math.max(...r.gains)} 格</dd>
      <dt>每百格传送</dt><dd>${r.per100} 跳</dd>
      <dt>每千格水平面积</dt><dd>${r.density} 格</dd>
      <dt>三局保留矿量</dt><dd>${r.history}</dd>
    </dl>
    <button class="link" id="share">复制路线链接</button>`;
  $('avoidThis').onclick=()=>{
   const key=keyFor(r.id);if(!key)return;
   const keys=Duo.active.keys.includes(key)?Duo.active.keys.filter(k=>k!==key):[...Duo.active.keys,key];
   $('download').close();if($('compareDialog').open)$('compareDialog').close();
   setAvoid(keys);
   if(teamMode)moveTo($('teamResult'));
   else if(!$('results').hidden)goResults();
   else goFilters();
  };
  $('share').onclick=e=>copy(url.href,e.currentTarget);
  $('download').showModal();
  drawGems();
  $('download').scrollTop=0;
}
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
const npc={Topaz:2.56,Ruby:1.536,Jade:2.048,Amber:2.048,Sapphire:2.048,Amethyst:2.048};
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
function evaluateMF(r,ms,prices,d,skill){
 const cycle=computeCycle(r,ms,d,skill);
 const value=Object.entries(r.amounts).reduce((v,[g,n])=>v+n*prices[g],0);
 const [x,y]=contact(r),keep=Math.min(...r.history.split('/').map(Number))/r.count;
 const space=.13*Math.log(area(r)/3096)+.04*Math.log(r.height/33)+.30*Math.log(x)+.10*Math.log(y)-1.5*Math.log(Math.max(.01,keep));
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
 $('proGain').textContent='+'+($('blue').checked?755:750)+' MS';
 const ok=validSkill(s,ms)&&ms<=9999999999;
 const bonuses=[s.flow&&!legacyGear?'Flowstate +600':'',s.professional&&!legacyGear?'Professional +'+(s.blue?755:750):'',s.lapidary&&!legacyGear?'Lapidary V +100':'',s.spread?'宝石连锁 +'+s.spread+'':''].filter(Boolean);
 showTicks(ms,s,a,ok,bonuses);
 const peak=RouteFit.pressure(ms,s);
 $('peak37').textContent=ms?'余量按 '+fmt(peak.ms)+' MS · 落石 +425 · Front Loaded +250 · '+(s.level?'冷却 '+peak.cooldown.toFixed(2)+'s':'未开技能'):'';
 $('compact37').disabled=s.library==='old';
  $('gearTravel').value=d;$('gearTravelOut').textContent=d?'单格采时 × '+d:'零换站';
 $('gearTravel').setAttribute('aria-valuetext',$('gearTravelOut').textContent);
 $('gearExamples').textContent=ms?['Ruby','Topaz','Jade'].map(g=>(g==='Jade'?'BP7':g)+' '+(ticksAt(g,ms)*d/20).toFixed(2)).join(' · ')+' 秒/次':'输入面板矿速后显示各矿种的换站秒数。';
 $('boostStats').innerHTML=!ok?'请核对矿速与装备设置。':!s.level?'<strong>不开技能</strong>':'<strong>持续 '+a.duration+' 秒 · 冷却 '+a.cooldown.toFixed(2)+' 秒</strong><small>覆盖 '+pct(a.u)+(ms?' · 爆发 '+fmt(a.high)+' MS':'')+' · <a href="math.html#skill">推导 ↗</a></small>';
 return ok;
}
function whyCycle(a){
 const note=(a.margin>=0?'压力余量 '+a.margin.toFixed(2):'压力缺口 '+(-a.margin).toFixed(2))+' 秒。'+(a.proof===false?'未过对应离线回放。':a.proof!=null?'回放最低 '+a.proof.toFixed(2)+' 秒。':'');
 return '峰值 '+fmt(a.peak)+' MS，按原配比至少 '+fmt(a.minimum)+' 格。'+note+' 零换站需要 '+fmt(a.zeroMinimum)+' 格。'+paceText(a)+'。';
}
let skillOK=true;
function configure37(e){
 if(e.target.id==='gearTravel')$('travel').value=e.target.value;
 if($('library').value==='old')$('compact37').checked=false;
 update();
}
$('boostBox').oninput=configure37;
$('library').onchange=$('compact37').onchange=configure37;
$('find37').onsubmit=e=>{
 e.preventDefault();const raw=$('key37').value.trim(),v=raw.toUpperCase();
 const r=CH37.ids.get(v)||byId.get(Duo.codes.get(v)?.id)||byId.get(raw);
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
  const r=single.filter(r=>r.zone==='MF'&&CH37.allowed(r,s)&&r.gem===g&&Duo.allows(r.id)&&computeCycle(r,ms,d,s).ok).sort((a,b)=>a.count-b.count||area(a)-area(b))[0];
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
 if(!q.has('library')&&linked)$('library').value=linked.uid?(!linked.whole?'all37':'whole'):'old';
 if($('library').value==='old')$('compact37').checked=false;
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
 const pick=CH37.pick(list,+$('tradeoff').value,prices,npc);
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
function encodeTeam(p){
 const bytes=[];
 function put(n){if(!Number.isSafeInteger(n)||n<0)throw Error('数值超出配置码范围');while(n>=128){bytes.push(n%128+128);n=Math.floor(n/128)}bytes.push(n)}
 function number(n){
  const k=Math.round(n*1e6);
  if(Number.isSafeInteger(k+1)&&k/1e6===n)put(k+1);
  else {put(0);bytes.push(...floatBytes(n))}
 }
 put(p.ms);
 const values=[...teamFields.map(g=>p.prices[g]===npc[g]?0:p.prices[g]),p.maxArea,p.maxHops,p.minBP,p.tax,3-p.skill.level,10-p.skill.tank,10-p.skill.hunt,+!p.skill.sky,p.skill.delay,p.skill.boostMS,p.skill.realCD,p.skill.flatMS||0,p.skill.spread||0];
 const flags=values.reduce((v,x,i)=>v+(x?2**i:0),p.d<2?524288:0);
 const settings=(p.d<2?p.d:p.d-2)+8*(['all','pure','mix'].indexOf(p.kind)+4*(+p.relax+2*(p.tol*2)));
 put(settings===386?0:settings+1);
 put(p.exclude);put(flags);
 values.forEach((v,i)=>{if(v){if(Number.isSafeInteger(v)&&v<1e12)put(2*v+1);else {put(0);number(v)}}});
 if(!p.legacy37)put(CH37.flags(p.skill));
 for(const id of p.avoid)bytes.push(...Duo.ids.get(id).key.split('').map(c=>c.charCodeAt(0)));
 const crc=crc16(bytes);bytes.push(crc>>8,crc&255);
 return (p.legacy37?'P1-':'P2-')+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function decodeTeam(text){
 function check(x){if(!x)throw Error('无效配置码')}
 check(/^P[12]-[\w-]{8,3000}$/.test(text));
 const bytes=Uint8Array.from(atob(text.slice(3).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
 const end=bytes.length-2;check(crc16(bytes.slice(0,end))===bytes[end]*256+bytes[end+1]);
 let pos=0;
 function get(){let n=0,m=1;for(;;){check(pos<end&&m<=2**49);const v=bytes[pos++];n+=(v&127)*m;if(v<128){check(Number.isSafeInteger(n));return n}m*=128}}
 function number(){const k=get();if(k)return (k-1)/1e6;check(pos+8<=end);const n=new DataView(bytes.buffer).getFloat64(pos,true);pos+=8;return n}
 const ms=get(),s=get()||387,code=s-1,kind=['all','pure','mix'][Math.floor(code/8)%4],relax=!!(code&32),tol=Math.floor(code/64)/2,exclude=get(),flags=get();
 const d=(flags&524288?0:2)+code%8;
 check(ms>0&&ms<=9999999999&&d<=8&&kind&&tol<=15&&exclude<64&&flags<1048576);
 const values=Array.from({length:19},(_,i)=>{if(!(flags&(1<<i)))return 0;const v=get();return v?(v-1)/2:number()});
 check(values.every(n=>Number.isFinite(n)&&n>=0&&n<=1e12));
 const [maxArea,maxHops,minBP,tax]=values.slice(6);
 check(minBP<=100&&tax<=100);
 const prices=Object.fromEntries(teamFields.map((g,i)=>[g,Math.max(npc[g],values[i])]));
 const ext=text.startsWith('P2-')?CH37.unpack(get()):{library:'old',strict37:false}; const avoid=[];
 while(pos<end){check(pos+6<=end);const k=String.fromCharCode(...bytes.slice(pos,pos+6));pos+=6;check(Duo.codes.has(k));avoid.push(Duo.codes.get(k).id)}
 const skill={...ext,level:3-values[10],tank:10-values[11],hunt:10-values[12],sky:!values[13],delay:values[14],boostMS:values[15],realCD:values[16],flatMS:values[17],spread:values[18]};
 check(validSkill(skill,ms));
 const p={legacy37:text.startsWith('P1-'),ms,d,kind,relax,tol,exclude,maxArea,maxHops,minBP,tax,prices,avoid,skill};
 check(encodeTeam(p)===text);return p;
}
function mineProfile(prices){
 return {ms:speed(),skill:skillInput(),prices,d:hopCost(),kind:$('kind').value,relax:$('relax').checked,tol:+$('tradeoff').value,
 exclude:teamFields.reduce((v,g,i)=>v+($('no'+g).checked?2**i:0),0),maxArea:+$('maxArea').value,maxHops:+$('maxHops').value,minBP:+$('minBP').value,tax:gems.some(g=>!$('no'+g).checked&&$('p'+g).value.trim())?selectedTax():0,avoid:Duo.active.ids};
}
function optionsFor(p,avoid){
 const busy=[...new Set(avoid)];
 return catalogue.filter(r=>r.zone==='MF'&&CH37.allowed(r,p.skill)&&Object.keys(r.amounts).every(g=>!(p.exclude&(1<<teamFields.indexOf(g))))&&
 (p.kind==='all'||(p.kind==='mix')===!!r.isMixed)&&(!p.maxArea||area(r)<=p.maxArea)&&(!p.maxHops||r.hops<=p.maxHops)&&
 100*bpCount(r)>=p.minBP*r.count&&busy.every(id=>!Duo.conflict(id,r.id))).map(r=>evaluateMF(r,p.ms,p.prices,p.d,p.skill));
}
// Exact assignment over the published routes. Never materialize a Cartesian product.
function partySearch(players,cap=10){
 if(players.length<2||players.length>4||!Number.isFinite(cap)||cap<0||cap>100)throw Error('需要 2–4 人和有效的损失上限');
 const target=1-cap/100, all=players.map((_,i)=>i), codes=players.map(encodeTeam);
 const order=(a,b)=>codes[a]<codes[b]?-1:codes[a]>codes[b]?1:a-b;
 const solo=players.map(p=>optionsFor(p,p.avoid).filter(x=>p.relax||x.ok)
   .sort((a,b)=>b.rate-a.rate||a.space-b.space||a.r.id.localeCompare(b.r.id)));
 const empty=all.filter(i=>!solo[i].length);
 if(empty.length)return {empty,solo};
 const meets=c=>c&&c.floor>=target-1e-12;
 function room(seats,full){
  const avoid=[...new Set(seats.flatMap(i=>players[i].avoid))];
  const ids=seats.slice().sort(order),n=ids.length;
  // Midranks spread linearly from 2 to 3, reproducing 40:60 for two.
  const weights=ids.map(i=>n===1?1:(2+ids.reduce((s,j)=>s+(players[i].ms>players[j].ms?1:players[i].ms===players[j].ms&&i!==j ? .5 : 0),0)/(n-1))/(2.5*n));
  const lists=ids.map(i=>{
   const a=solo[i].filter(x=>avoid.every(id=>!Duo.conflict(id,x.r.id)));
   return a.map(x=>({...x,seat:i,ratio:x.rate/a[0].rate,keep:x.rate/solo[i][0].rate}));
  });
  const meta={seats,avoid,counts:seats.map(i=>lists[ids.indexOf(i)].length),weights:seats.map(i=>weights[ids.indexOf(i)])};
  if(lists.some(a=>!a.length))return meta;
  function metrics(xs){
   let loss=0,space=0,min=1,floor=1;
   for(let i=0;i<n;i++){
    const x=xs[i];loss+=weights[i]*(1-x.ratio);space+=weights[i]*x.space;
    min=Math.min(min,x.ratio);floor=Math.min(floor,x.keep);
   }
   return {loss:loss+.5*(1-min),space,floor};
  }
  // For every unassigned player the first remaining route optimizes the
  // primary objective independently. Ignore conflicts between them for a bound.
  function solve(mode,inputs,limit=1){
   const compact=mode==='space',fair=mode==='floor',top=[],chosen=Array(n).fill(null);
   const primary=(a,b)=>compact?a.space-b.space:fair?b.floor-a.floor||a.loss-b.loss:a.loss-b.loss;
   const cmp=(a,b)=>primary(a,b)||a.loss-b.loss||a.space-b.space||a.key.localeCompare(b.key);
   function walk(pool,left){
    if(!left.length){
     const m=metrics(chosen);
     if(top.length===limit&&primary(m,top[limit-1])>0)return;
     const key=chosen.map(x=>x.r.id).join('|');
     // Interchanging identical profiles is not a new alternative.
     const signature=chosen.map((x,i)=>codes[ids[i]]+'='+x.r.id).sort().join('|');
     const c={...m,key,signature,items:seats.map(i=>chosen[ids.indexOf(i)])};
     const k=top.findIndex(t=>t.signature===signature);
     if(k>=0){if(cmp(c,top[k])>=0)return;top.splice(k,1)}
     top.push(c);top.sort(cmp);if(top.length>limit)top.pop();
     return;
    }
    const j=left.reduce((a,b)=>pool[a].length<=pool[b].length?a:b),rest=left.filter(i=>i!==j);
    const optimistic=chosen.slice();for(const i of rest)optimistic[i]=pool[i][0];
    for(const x of pool[j]){
     optimistic[j]=x;
     if(top.length===limit&&primary(metrics(optimistic),top[limit-1])>1e-13)break;
     const next=pool.slice();
     for(const i of rest){
      next[i]=pool[i].filter(y=>!Duo.conflict(x.r.id,y.r.id));
      if(!next[i].length)break;
     }
     if(rest.some(i=>!next[i].length))continue;
     chosen[j]=x;walk(next,rest);chosen[j]=null;
    }
   }
   if(inputs.every(a=>a.length))walk(inputs,ids.map((_,i)=>i));
   return top;
  }
  const fair=solve('floor',lists)[0];
  if(!fair||!full)return {...meta,fair};
  const ranked=solve('loss',lists,6),best=ranked[0];
  function candidates(strict,base){
   return lists.map((a,k)=>{
    const p=players[ids[k]],seatIndex=seats.indexOf(ids[k]),limit=strict?Math.min(p.tol,3):p.tol;
    return a.filter(x=>x.ratio+1e-12>=best.items[seatIndex].ratio*(1-limit/100)&&(!base||CH37.preserves(x.r,base.items[seatIndex].r,p.prices,npc)))
    .sort((a,b)=>a.space-b.space||b.rate-a.rate);
   });
  }
  const seed=solve('space',candidates(true))[0];
  const near=candidates(false,seed);
  const pick=solve('space',near)[0];
  const safe=meets(pick)?pick:solve('space',near.map(a=>a.filter(x=>x.keep>=target-1e-12)))[0];
  return {...meta,fair,best,pick,ranked,recommended:safe||fair};
 }
 const joint=room(all,true),result={empty,solo,joint,cap};
 if(meets(joint.fair))return result;
 // Every partition occurs once by placing the next player in an existing or a new room.
 const cache=new Map(),plans=[];
 function split(groups,i){
  if(i===all.length){
   if(groups.length===1)return;
   const rooms=groups.map(g=>{
    const k=g.join(',');
    if(!cache.has(k))cache.set(k,room(g,false));
    return cache.get(k);
   });
   if(rooms.every(r=>meets(r.fair)))plans.push({rooms,floor:Math.min(...rooms.map(r=>r.fair.floor)),
    sum:rooms.flatMap(r=>r.fair.items).reduce((s,x)=>s+x.keep,0)});
   return;
  }
  for(let j=0;j<groups.length;j++)split(groups.map((g,k)=>j===k?[...g,i]:g),i+1);
  split([...groups,[i]],i+1);
 }
 split([],0);
 result.split=plans.sort((a,b)=>a.rooms.length-b.rooms.length||b.floor-a.floor||b.sum-a.sum)[0];
 return result;
}

let initialAssignment=Number(requested.get('assignment'))||0;
let myTeamCode='',partyCache=null;
const guests=()=>Array.from($('guests').querySelectorAll('input'));
const seat=i=>String(i+1).padStart(2,'0');
const guestHelp='可一次粘贴多个 P2- 或 P1- 码，用空格或换行隔开。相同配置可以重复使用。';
function refreshSeats(){
 const fields=guests();
 fields.forEach((x,i)=>{
  x.id=i?'peer'+(i+1):'peer';
  x.parentNode.querySelector('[data-remove]').textContent=fields.length===1?'清空':'移除';x.setAttribute('aria-label',seat(i+1)+' 号玩家配置码');
  x.parentNode.querySelector('b').textContent=seat(i+1);
  x.parentNode.querySelector('[data-remove]').setAttribute('aria-label','移除 '+seat(i+1)+' 号玩家');
 });
 $('partySize').textContent=(fields.length+1)+' / 4';
 $('addGuest').hidden=fields.length>=3;
 $('partyPolicy').hidden=!fields.length;
 $('partyHint').textContent=fields.length?(fields.length===3?'已满 4 人。可移除任一队友。':guestHelp):'队友复制各自的配置码，由一人汇总。最多 4 人。';
}
function addGuest(value=''){
 if(guests().length>=3)return;
 const box=document.createElement('div');box.className='partyGuest';
 box.innerHTML='<b></b><input placeholder="粘贴 P2- 配置码" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" data-clone title="填入 01 当前配置的副本">同 01</button><button type="button" data-remove>移除</button><small></small>';
 const field=box.querySelector('input');field.value=value;
 $('guests').append(box);refreshSeats();return field;
}
$('addGuest').onclick=()=>{const x=addGuest();update();x?.focus()};
$('guests').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const field=b.parentNode.querySelector('input'),i=guests().indexOf(field);
 if(b.hasAttribute('data-clone'))field.value=myTeamCode;
 else if(guests().length===1)field.value='';else b.parentNode.remove();
 refreshSeats();update();(guests()[i]||$('addGuest')).focus();
};
$('guests').addEventListener('paste',e=>{
 if(!e.target.matches('input'))return;
 const parts=e.clipboardData.getData('text').trim().split(/[\s,，;；、]+/);
 if(parts.length<=1)return;
 e.preventDefault();
 const open=[e.target,...guests().filter(x=>x!==e.target&&!x.value.trim())];
 if(parts.length>open.length+3-guests().length){$('partyHint').textContent='空位不足，未粘贴。最多 3 位队友，已有配置会保留。';return}
 parts.forEach((v,i)=>(open[i]||addGuest()).value=v);
 refreshSeats();update();
});
$('copyProfile').onclick=e=>{if(myTeamCode)Duo.copy(myTeamCode,e.currentTarget)};
function playerInfo(p){
 const excluded=teamFields.filter((g,i)=>p.exclude&(1<<i)),a=ability(p.ms,p.skill);
 return `<details><summary>核对个人条件</summary>技能覆盖 ${pct(a.u)} · 持续 ${a.duration} 秒 · 技能中 ${fmt(a.high)} MS · 连锁 ${p.skill.spread}% · 换站用时为单格采时的 ${p.d} 倍 · 空间让利 ${p.tol}%<br>${({all:'纯矿和混矿',pure:'仅纯矿',mix:'仅混矿'})[p.kind]} · 面积 ${p.maxArea||'不限'} · 跳数 ${p.maxHops||'不限'} · BP7 ≥ ${p.minBP}% · ${p.relax?'含需复核':'仅容量合格'} · 排除 ${excluded.join('、')||'无'} · 避让 ${p.avoid.length} 条<br>有效卖价 ${teamFields.filter(g=>!excluded.includes(g)).map(g=>g+' '+Number(p.prices[g].toFixed(6))+'M').join(' · ')}${p.tax?'（已按 '+p.tax+'% 结算）':''}</details>`;
}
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
 <small>链接包含全员配置，按编号认领。保留率相对各自单挖最高值，平均值按人等权。只检查主环，散热点另查地图。</small>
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
function compactCard(r,reason){
 const ms=speed(),a=planning?planRows.get(r.id):ms&&skillOK?computeCycle(r,ms,hopCost(),skillInput()):null;
 const flag=a&&!a.ok?'需复核':planning?reason:reason?.startsWith('本组合最低')?'最低可用档':'';
 const names=Object.keys(r.amounts);

 const rate=planning?'<em>最高收益的 '+pct(a.rate/planBest)+'</em> · ':'';
 const preview='preview/'+r.id+'.html';
 return `<article class="card">
  <div class="lineTitle"><span>${region(r)} / ${speedBand(r)} ${flag?'<small class="'+(a&&!a.ok?'caution':'flag')+'">'+flag+'</small>':''}</span>${pinButton(r)}</div>
  <h3 class="srOnly">${routeName(r)}</h3>
  <div class="lineMeta">${r.uid?'<span class="stamp37">'+r.uid+' · H '+r.H.toFixed(2)+'</span>':''}${rate}${fmt(r.count)} 格 · ${r.hops} 跳 · ${a?a.period.toFixed(0)+' 秒/圈 · 换站 '+(a.transfer/r.hops).toFixed(2)+' 秒/次':fmt(area(r))+' 格²'}</div>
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
 const comparison=canRate?(planning?'按当前有效卖价':'按示例价（黄 2.56、红 2.5、四色 2.8M）')+'，两条中较高者为 100%。':'收益比较需要有效矿速和相同区域。收益计算中，两条都须在当前结果内。';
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
 const pools=types.map(g=>single.filter(r=>r.zone==='MF'&&r.gem===g&&CH37.allowed(r,skillInput())&&Duo.allows(r.id)).sort((a,b)=>a.count-b.count||area(a)-area(b)));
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
