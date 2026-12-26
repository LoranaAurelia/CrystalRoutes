'use strict';
(()=>{
 const cache=new Map(),pending=new Map(),tints=['#697395','#fb647e','#ffc957','#54d995','#ff9944','#62baff','#c98eff'];
 function xyz(k){return [Math.floor(k/229376),Math.floor(k/1024)%224,k%1024]}
 function unpack(s,fn){
  const a=atob(s);
  for(let i=0;i<a.length;i+=5){
   const k=a.charCodeAt(i)+a.charCodeAt(i+1)*256+a.charCodeAt(i+2)*65536+a.charCodeAt(i+3)*16777216;
   const t=a.charCodeAt(i+4);fn(k,t>>5,(t&31)-1);
  }
 }
 window.CRData48=d=>{
  if(document.body.dataset.view37){
   const vox=[],names=d.metal?['','Gray','Green','Blue']:['','Ruby','Topaz','Jade','Amber','Sapphire','Amethyst'];
   const add=(k,g,m)=>vox.push([...xyz(k),g?'ore':'other',m,names[g]]);
   unpack(d.body,add);unpack(d.near,add);
   for(const n of d.paths.M)d.access[n]=d.access[n].map(xyz);
   window.routeScene37={...d,vox};return;
  }
  const key=document.currentScript.dataset.route;
  if(!key)return;
  window.wpRoutes??={};window.wpRoutes[key]=d.waypoint;
  cache.set(key,d);
  if(cache.size>48)cache.delete(cache.keys().next().value);
  pending.get(key)?.resolve(d);pending.delete(key);
 };
 function get(id){
  if(cache.has(id))return Promise.resolve(cache.get(id));
  if(pending.has(id))return pending.get(id).promise;
  const job={};job.promise=new Promise((resolve,reject)=>{job.resolve=resolve;job.reject=reject});pending.set(id,job);
  const s=document.createElement('script');s.src='assets/'+id+'.js?v=ch48';s.dataset.route=id;
  s.onload=()=>s.remove();s.onerror=()=>{pending.delete(id);job.reject(Error(id));s.remove()};document.head.append(s);
  return job.promise;
 }
 function draw(c,id,view,data){
  const ctx=c.getContext('2d'),w=c.width,h=c.height,xy=Object.values(data.pads),all=[],used=new Set(Object.values(data.access).flat());
  const proj=([x,y,z])=>view==='top'?[x,z,y]:view==='side'?[x,-y,z]:[.843*x-.538*z,.293*x+.459*z-.839*y,.451*x+.707*z+.545*y];
  unpack(data.body,(k,g)=>{if(used.has(k))all.push([...proj(xyz(k)),g])});
  all.sort((a,b)=>a[2]-b[2]);
  const p=xy.map(proj),range=p.concat(all),u=range.map(a=>a[0]),v=range.map(a=>a[1]);
  const lx=Math.min(...u),ly=Math.min(...v),dx=Math.max(...u)-lx+1,dy=Math.max(...v)-ly+1;
  const s=Math.min((w-72)/dx,(h-74)/dy),X=x=>w/2+(x-lx-(dx-1)*.5)*s,Y=y=>h/2+(y-ly-(dy-1)*.5)*s;
  ctx.fillStyle='#13101d';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#2a2239';ctx.lineWidth=1;ctx.beginPath();
  for(let j=0;j<w;j+=44){ctx.moveTo(j,0);ctx.lineTo(j,h);ctx.moveTo(0,j);ctx.lineTo(w,j)}ctx.stroke();
  const q=Math.max(s*.95,2.2);
  for(const [x,y,z,g]of all){
   const l=X(x)-q/2,t=Y(y)-q/2;
   ctx.globalAlpha=.72;ctx.fillStyle=data.metal?['','#b8afc6','#53d3ad','#65aaee'][g]:tints[g];ctx.fillRect(l,t,q,q);
   ctx.fillStyle='#fff3';ctx.fillRect(l,t,q,q*.24);ctx.fillStyle='#03041455';ctx.fillRect(l,t+q*.74,q,q*.26);
  }
  ctx.globalAlpha=1;ctx.beginPath();for(const [x,y]of p)ctx.lineTo(X(x),Y(y));ctx.closePath();
  for(const [weight,tone]of [[5,'#100d1cdf'],[1.8,'#ded1fb']]){ctx.lineWidth=weight;ctx.strokeStyle=tone;ctx.stroke()}
  for(let i=p.length-1;i>=0;i--){const x=X(p[i][0]),y=Y(p[i][1]);
   ctx.beginPath();ctx.arc(x,y,i?3.3:8,0,7);ctx.fillStyle=i?'#faf4ff':'#6fffd1';ctx.fill();ctx.strokeStyle='#150d21';ctx.lineWidth=2;ctx.stroke();
   if(!i){ctx.beginPath();ctx.arc(x,y,11,0,7);ctx.strokeStyle='#6fffd1';ctx.stroke()}
  }
  c.dataset.rendered=view;
 }
 function paint(c,view){
  const id=c.closest('.mini').dataset.id;c.dataset.view=view;
  get(id).then(d=>{if(c.isConnected&&c.dataset.view===view)draw(c,id,view,d)}).catch(()=>{
   c.getContext('2d').fillStyle='#efaabd';c.getContext('2d').fillText('预览加载失败，点击重试',30,30);
  });
 }
 const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);paint(e.target,e.target.dataset.view)}},{rootMargin:'280px'});
 function scan(){
  observer.disconnect();
  for(const c of document.querySelectorAll('canvas.mini37:not([data-rendered])'))observer.observe(c);
 }
 window.Ore37={scan,paint,get};
})();
