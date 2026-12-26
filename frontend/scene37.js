const data=window.routeScene37, $=id=>document.getElementById(id), key=Object.keys(data.paths)[0], path=data.paths[key], stats=data.stats[key], V=THREE.Vector3
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(68,1,.025,450),renderer=new THREE.WebGLRenderer({antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setClearColor(0x100e17);$('view').append(renderer.domElement)
scene.add(new THREE.HemisphereLight(0xffffff,0x8899bb,1.05))
const sun=new THREE.DirectionalLight(0xfff3dc,.8);sun.position.set(5,9,3);scene.add(sun)
const center=n=>new V(...data.pads[n]).addScalar(.5), middle=new V(...stats.lo).lerp(new V(...stats.hi),.5)
let index=0,mode='wide',yaw=.4,pitch=.95,zoom=1,group,drag
const cube=new THREE.BoxGeometry(.975,.975,.975)

$('stats').textContent=path.length+' 跳 · '+(data.metal?stats.count+' 秘银 · ':stats.full+' 整块 · '+(stats.count-stats.full)+' 板 · ')+stats.span[0]+' × '+stats.span[2]
$('cool').textContent=''+Object.entries(data.cool).map(([n,p])=>n+' → '+p.join(' ')).join(' ／ ')
path.forEach(n=>$('station').add(new Option(n+'　'+data.pads[n].join('   '),n)))
function rebuild(reset=true){
 const n=path[index],next=path[(index+1)%path.length],step=stats.steps[index]
 $('station').value=n
 $('info').textContent='垫脚 '+data.pads[n].join(' / ')+'。'+data.breakdown[n]+'。本圈新增 '+step[4]+' 格，本站可触及 '+data.access[n].length+' 格。下一跳 '+next+'，瞄准 '+center(next).toArray().join(' / ')
 for(const id of ['wide','mine','warp']){$(id).classList.toggle('active',mode===id);$(id).setAttribute('aria-pressed',String(mode===id))}
 $('cross').hidden=mode==='wide'
 if(group){scene.remove(group);group.traverse(o=>{if(o.geometry&&o.geometry!==cube)o.geometry.dispose();if(o.material)o.material.dispose();if(o.isInstancedMesh)o.dispose()})}
 group=new THREE.Group();scene.add(group)
 const active=new Set(data.access[n].map(String)),gone=new Set(),batches=new Map()
 for(let k=0;k<=Number($('history').value);k++)for(const q of data.access[path[(index-k+path.length)%path.length]])gone.add(String(q))
 function block(color,x,y,z,w=1,h=1,d=1){
  if(!batches.has(color))batches.set(color,[])
  batches.get(color).push(new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
 }
 for(const [x,y,z,kind,mask,gem] of data.vox){
  const id=String([x,y,z])
  if(gone.has(id)||kind!=='ore'&&!$('near').checked)continue
  const tint=new THREE.Color(data.palette[gem]||'#83b8d3')
  const c=kind==='ore'?tint.multiplyScalar(active.has(id)?1:.42).getHex():0x83b8d3
  const a=x+.5,b=y+.5,d=z+.5
  if(mask<0)block(c,a,b,d)
  else{
   block(c,a,b,d,.125,1,.125)
   for(let j=0;j<4;j++)if(mask&(1<<j))block(c,a+[0,.28,0,-.28][j],b,d+[-.28,0,.28,0][j],j%2?.44:.125,1,j%2?.125:.44)
  }
 }
 for(const k of path)block(k===next?0x3af5ce:k===n?0xffffff:0x519ac8,...center(k).toArray())
 for(const q of Object.values(data.cool))block(0xba84ff,...q.map(x=>x+.5))
 for(const [color,ms] of batches){
  const ghost=color===0x83b8d3
  const mesh=new THREE.InstancedMesh(cube,new THREE.MeshLambertMaterial({color,transparent:ghost,opacity:ghost?.12:1,depthWrite:!ghost}),ms.length)
  ms.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.frustumCulled=false;group.add(mesh)
 }
 const frame=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.6,.6,.6)),new THREE.LineBasicMaterial({color:0x57ffce,depthTest:false,transparent:true}))
 frame.position.copy(center(next));frame.renderOrder=5;group.add(frame)
 if(mode==='wide'){
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([...path,path[0]].map(center)),new THREE.LineBasicMaterial({color:0x52dfcf})))
  for(const [n,q] of Object.entries(data.cool)){
   const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([center(n),new V(...q).addScalar(.5)]),new THREE.LineDashedMaterial({color:0xba84ff,dashSize:.8,gapSize:.6}))
   line.computeLineDistances();group.add(line)
  }
 }
 if(reset){
  zoom=1;yaw=.35;pitch=1.13
  if(mode!=='wide'){
   const aim=mode==='warp'?center(next):data.access[n].reduce((s,q)=>s.add(new V(...q).addScalar(.5)),new V()).divideScalar(data.access[n].length)
   const dir=aim.sub(center(n).add(new V(0,1.77,0))).normalize()
   yaw=Math.atan2(dir.x,dir.z);pitch=Math.asin(dir.y)
  }
 }
 draw()
}
function draw(){
 const w=$('view').clientWidth,h=$('view').clientHeight,wide=mode==='wide'
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=wide?48:68/zoom;camera.updateProjectionMatrix()
 const dir=new V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
 if(wide){camera.position.copy(middle).addScaledVector(dir,(1.20*Math.hypot(...stats.span))/zoom*Math.max(1,1/camera.aspect));camera.lookAt(middle)}
 else{camera.position.copy(center(path[index])).add(new V(0,1.77,0));camera.lookAt(camera.position.clone().add(dir))}
 renderer.render(scene,camera);$('labels').replaceChildren()
 if($('labelsOn').checked)for(const n of wide?path:[path[(index+1)%path.length]]){
  const p=center(n).add(new V(0,1,0)).project(camera)
  if(Math.abs(p.z)>1)continue
  const tag=document.createElement('span');tag.textContent=n;tag.style.left=(p.x+1)*w/2+'px';tag.style.top=(1-p.y)*h/2+'px';$('labels').append(tag)
 }
}
function move(k){index=(index+k+path.length)%path.length;rebuild()}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1)
$('station').onchange=e=>{index=path.indexOf(e.target.value);rebuild()}
for(const id of ['wide','mine','warp'])$(id).onclick=()=>{mode=id;$('history').value=id==='warp'?'0':'-1';rebuild()}
for(const id of ['near','history','labelsOn'])$(id).onchange=()=>rebuild(false)
onkeydown=e=>{if(e.target.tagName!=='SELECT'&&['ArrowLeft','ArrowRight'].includes(e.key))move(e.key==='ArrowLeft'?-1:1)}
const canvas=renderer.domElement
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointermove=e=>{if(!drag)return;yaw+=(drag[0]-e.clientX)*.006;pitch=Math.max(-1.56,Math.min(1.56,pitch+(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY];draw()}
canvas.onwheel=e=>{zoom=Math.min(6,Math.max(.62,zoom*Math.exp(-e.deltaY*.001)));draw()}
for(const [id,f] of [['plus',1.2],['minus',1/1.2]])$(id).onclick=()=>{zoom=Math.min(6,Math.max(.62,zoom*f));draw()};onresize=draw;rebuild()
