'use strict';
(()=>{
 const el=id=>document.getElementById(id),sheet=el('settings37'),box=el('boostBox'),mobile=matchMedia('(max-width:900px)');
 const home=el('gearPanel'),popup=el('phoneGear'),status=el('boostStats');
 const speedInput=el('phoneMS');
 let tab='1',entry=null;
 function choose(t){
  tab=t;
  for(const b of box.querySelectorAll('[data-goto]'))b.setAttribute('aria-pressed',String(b.dataset.goto===tab));
  for(const sec of box.querySelectorAll('[data-set]'))sec.hidden=sheet.open&&sec.dataset.set!==tab;
  if(sheet.open)popup.scrollTop=0;
 }
 box.querySelector('.pickTabs37').onclick=e=>{const b=e.target.closest('[data-goto]');if(b)choose(b.dataset.goto)};
 function sync(){
  const s=skillInput(),m=speed(),a=RouteFit.ability(m,s),peak=RouteFit.pressure(m,s);

  el('baseTag37').textContent='+'+s.bonus.toLocaleString('en-US')+' MS';
  el('skillTag37').textContent=s.level?a.duration+'s / '+a.cooldown.toFixed(2)+'s':'已关闭';
  el('hopTag37').textContent='每跳 ×'+hopCost();
  el('phoneTicks').replaceChildren();
  if(m&&skillOK){
   for(const [k,title]of [['Ruby','Ruby'],['Jade','BP7'],['Topaz','Topaz']]){
    const label=document.createElement('span');label.className='mobile'+k;
    label.innerHTML=title+'<b>'+RouteFit.tickText(k,m)+'t</b>'+(s.level?'<small>→ '+RouteFit.tickText(k,a.high)+'t</small>':'');
    el('phoneTicks').append(label);
   }
  }else el('phoneTicks').textContent='填写面板矿速，查看每格用时';
  const hint=el('live37');
  hint.textContent=!m||!skillOK?'可留空查看全部档位':'常态 '+fmt(m)+' · 压力 '+fmt(peak.ms)+' MS';
  if(m&&skillOK){
    const sub=document.createElement('small');
    sub.textContent=(s.level?'技能冷却 '+peak.cooldown.toFixed(2)+'s':'未开技能')+(flow.listCount?' · '+flow.listCount+' 条候选':'');
    hint.append(sub);
  }
 }
 window.config37=sync;
 function openSettings(){
  if(!mobile.matches){home.open=true;home.scrollIntoView({block:'nearest'});return}
  if(sheet.open)return;
  entry={scroll:scrollY,list:el('results').getBoundingClientRect().top,was:document.activeElement};
  speedInput.value=el('speed').value;home.open=false;popup.append(box);
  document.documentElement.classList.add('editing37');sheet.showModal();choose(tab);sync();el('dismiss37').focus({preventScroll:true});
 }
 function dismiss(){if(sheet.open)sheet.close()}
 sheet.addEventListener('close',()=>{
  home.insertBefore(box,status);document.documentElement.classList.remove('editing37');
  choose(tab);home.open=!mobile.matches;
  if(entry){
   entry.was?.focus({preventScroll:true});
   const y=entry.list<0&&!el('results').hidden?scrollY+el('results').getBoundingClientRect().top-entry.list:entry.scroll;
   scrollTo({top:Math.max(0,y),behavior:'instant'});entry=null;
  }
  queueTray();
 });
 speedInput.oninput=()=>{el('speed').value=speedInput.value;update()};
 speedInput.onkeydown=e=>{if(e.key==='Enter')speedInput.blur()};
 el('dismiss37').onclick=dismiss;el('finish37').onclick=dismiss;
 sheet.addEventListener('click',e=>{if(e.target===sheet&&e.clientY<sheet.getBoundingClientRect().top)dismiss()});
 for(const button of document.querySelectorAll('[data-gear37],#toggle-gearPanel'))button.onclick=openSettings;
 mobile.addEventListener('change',()=>{dismiss();home.open=!mobile.matches;choose(tab)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet.open)dismiss()});
 sync();choose(tab);
})();
