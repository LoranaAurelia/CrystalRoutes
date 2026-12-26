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
    <small>${r.uid?'包含四种路点、路点表、逐矿瞄点与路线规格。路线编号 '+r.uid+'。':'包含三种路点、离线预览、逐矿瞄点、路线指标和同厅对照。'}</small>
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
