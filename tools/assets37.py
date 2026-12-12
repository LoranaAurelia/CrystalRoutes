"""Reproducible static-site assets for validated CH37 records, plus cross-version lobby indexing."""
from build37 import *
from collections import defaultdict
GEMS=['Ruby','Topaz','Jade','Amber','Sapphire','Amethyst']
pal=['#ff4665','#ffce35','#55ed92','#ff842c','#4dbbff','#c380ff']
old=json.loads((source/'GitHub/CrystalRoutes/duo-data.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))
used={r[1]for r in old}
def code(r):
 i=0
 while True:
  t=base64.b32encode(hashlib.sha256(('CH37/'+r['id']+'/'+str(i)).encode()).digest())[:6].decode()
  if t not in used:used.add(t);return t
  i+=1
def record(r):
 return json.loads((source/f"CHSolver{r['edition']}"/'results'/r['id']/'record.json').read_text('utf8'))
def legacy(key):
 s=(site/'preview'/(key+'.html')).read_text('utf8')
 return json.JSONDecoder().raw_decode(s.split('const data=',1)[1])[0]
@njit(cache=True)
def test(padmap,rows):
 # rows are origin xyz, origin y extension, target xyz and target radius in blocks.
 out=np.zeros((len(rows),64),np.int32)
 for i in range(len(rows)):
  v=rows[i];a=v[:3];u=v[4:7]-v[7];b=a.copy();b[1]+=v[3];d=v[4:7]+v[7]
  lo=np.floor(np.minimum(a,u)-1e-8).astype(np.int64);hi=np.floor(np.maximum(b,d)+1e-8).astype(np.int64)
  n=0
  for x in range(lo[0],hi[0]+1):
   for y in range(lo[1],hi[1]+1):
    for z0 in range(lo[2],hi[2]+1):
     q=(x,y,z0)
     if not(192<=x<832 and 192<=z0<832 and 0<=y<224)or not padmap[x-192,y,z0-192]:continue
     left=0.;right=1.
     for j in range(3):
      for h,k in ((u[j]-a[j],q[j]+1-a[j]),(b[j]-d[j],b[j]-q[j])):
       if h>0:right=min(right,k/h)
       elif h<0:left=max(left,k/h)
       elif k<-1e-9:left=10.
     if left<=right+1e-8 and (v[7]>0 or left<1-1e-8):
      assert n<64
      out[i,n]=(x*224+y)*1024+z0;n+=1
 return out
def protections(pads,aims,padmap,cool):
 paths=[];labels=[]
 def warp(i,p,n):
  x,y,z=p
  paths.append([x+.5,y+2.27,z+.5,.27,n[0]+.5,n[1]+.5,n[2]+.5,.30]);labels.append(i)
 out={}
 for i,p in enumerate(pads):
  x,y,z=p;warp(i,p,pads[(i+1)%len(pads)])
  for h in (0,1,2):out[enc(x,y+h,z)]=i
  for v in aims[i]:
   paths.append([x+.5,y+2.27,z+.5,0,*v,.0]);labels.append(i)
 hits=test(padmap,np.array(paths,dtype=np.float64))
 a,b=np.nonzero(hits)
 for j,k in zip(a,b):out[int(hits[j,k])]=labels[j]
 return out
def whole_ore(raw,cells,lookup,groups):
 members=set()
 for v in cells:
  if v not in lookup:
   x,y,z0=dec(v);q0=(x-192,y,z0-192);kind=int(raw[q0])//2;assert 1<=kind<=6
   j=len(groups);groups.append([]);lst=[q0];lookup[v]=j
   for a,b,c in lst:
    groups[j].append(enc(a+192,b,c+192))
    for i,k,l in itertools.product(range(a-1,a+2),range(b-1,b+2),range(c-1,c+2)):
     if not(0<=i<640 and 0<=k<224 and 0<=l<640):continue
     if int(raw[i,k,l])//2!=kind:continue
     idx=enc(i+192,k,l+192)
     if idx not in lookup:lookup[idx]=j;lst.append((i,k,l))
  members.add(lookup[v])
 return sorted(u for i in members for u in groups[i])
def voxel(raw,a,body):
 x=np.array(a,np.int32);q=np.column_stack([x//229376-192,x//1024%224,x%1024-192])
 mat=raw[tuple(q.T)]
 idx=(mat//2 if body else np.zeros(len(mat),dtype=np.uint8))
 m=np.zeros(len(x),dtype=np.uint8);panes=(mat%2==1)&(mat>=3)&(mat<=13)
 m[panes]=1
 for i,(dx,dz)in enumerate(((0,-1),(1,0),(0,1),(-1,0))):
  adj=q[panes]+[dx,0,dz];adj[:,0]=adj[:,0].clip(0,639);adj[:,2]=adj[:,2].clip(0,639)
  m[panes]+=(raw[tuple(adj.T)]>0).astype('uint8')*(1<<i)
 t=np.empty((len(x),5),np.uint8);t[:,:4]=x.astype('<u4').view('u1').reshape(-1,4);t[:,4]=(idx<<5)|m
 return b64(t.tobytes())
def nearby(raw,pads,body):
 a=np.array(pads)-[192,0,192];lo=np.maximum(0,a.min(0)-7);hi=np.minimum(a.max(0)+8,raw.shape)
 g=np.zeros(tuple(hi-lo),bool)
 for p in a:
  x,y,z0=p-lo
  g[max(0,x-7):x+8,max(0,y-7):y+8,max(0,z0-7):z0+8]=True
 g&=raw[tuple(slice(x,y)for x,y in zip(lo,hi))]>0
 x,y,z0=(np.argwhere(g)+lo).T
 return np.setdiff1d(((x+192)*224+y)*1024+z0+192,body,assume_unique=True)
def checktxt(id,t,doc,wp,pads):
 assert [list(map(int,k.split(':')))for k in t[:-1].split('%')]==pads and t.endswith('%')
 assert [list(k.values())for k in doc[id].values()]==pads
 assert wp.startswith('WP:')
def output(r,uid,a,w,body,other,wp,raw,olddata):
 pads=r['pads'];md=padnames(r);nms=list(md)
 stats=[];allseen=set();csvout=io.StringIO();writer=csv.writer(csvout);writer.writerow(['站号','X','Y','Z','类型','首次计入','aimX','aimY','aimZ','宝石'])
 breakdown={};access={};flat=[]
 for i,rows in enumerate(w):
  station=nms[i];part=[];new=0;full=0;cn=collections.Counter()
  for x,y,z0,pane,ax,ay,az in rows:
   v=enc(x,y,z0);kind=int(raw[x-192,y,z0-192]);color=GEMS[kind//2-1]
   first=v not in allseen
   writer.writerow([station,x,y,z0,'pane'if pane else 'block',int(first),ax,ay,az,color])
   if first:new+=1;full+=not pane;flat.append(v*16+kind);allseen.add(v)
   cn[color]+=1;part.append(v)
  assert new==sum(r['byStation'][i])
  stats.append([station,*pads[i],new,full,new-full,nms[(i+1)%len(pads)],a['metrics']['warp'][i]])
  access[station]=part;breakdown[station]=' · '.join(k+' '+str(n) for k,n in cn.items())
 assert len(allseen)==r['count']
 data=dict(pads=md,paths={'M':nms},cool={},access=access,breakdown=breakdown,palette=dict(zip(GEMS,pal)),
  stats=dict(M=dict(count=r['count'],full=r['full'],lo=[v[0]for v in r['bounds']],hi=[v[1]for v in r['bounds']],span=r['span'],length=r['length'],steps=stats)),
  body=voxel(raw,body,True),near=voxel(raw,other,False),waypoint=wp)
 emit(site/'assets'/(uid+'.js'),'window.CRData37('+js(data)+');')
 t=melody(r);doc={uid:{k[1:]+' '+k:dict(zip('xyz',v)) for k,v in md.items()}}
 checktxt(uid,t,doc,wp,pads)
 dest=site/'downloads';payload={uid+'.txt':t,uid+'.json':js(doc),uid+'.wp.txt':wp}
 for file,s in payload.items():emit(dest/file,s)
 info=io.StringIO();cw=csv.writer(info);cw.writerow(['站号','X','Y','Z','新增','整块','玻璃板','下一站','最远距离']);cw.writerows(stats)
 with zipfile.ZipFile(dest/(uid+'.zip'),'x',zipfile.ZIP_DEFLATED,compresslevel=4)as arc:
  for file,s in payload.items():arc.writestr(file,s)
  arc.writestr('路点.csv',info.getvalue().encode('utf-8-sig'));arc.writestr('逐矿瞄点.csv',csvout.getvalue().encode('utf-8-sig'))
  arc.writestr('规格.json',js(r));arc.writestr('使用说明.txt','垫脚坐标，居中潜行。本站清完后瞄下一垫脚中心，末站回首站。\nMelody 取 TXT，SCT 取 JSON。Waypointer 请复制 .wp.txt 内的全部内容，在游戏内执行 /wp import。\n在线逐站预览 https://skb-mining-route.xuetao.host/preview/'+uid+'.html')
 return flat
def build():
 st=time.perf_counter();new=z('catalog')['routes'];index=old[:];meta=[];packed=[];overlap=[];masks=[];owners=defaultdict(int);supports=defaultdict(int);protected=[];lookup={};groups=[]
 raw=np.load(maps/'grid.npy',mmap_mode='r');padmap=np.zeros((640,224,640),'u1')
 for r in new:index.append([name(r),code(r),' + '.join(r['gemstones'])+' · '+str(r['count'])+' 格 · '+str(r['hops'])+' 跳',[]])
 padlists=[list(legacy(n[0])['pads'].values()) for n in old]+[r['pads'] for r in new]
 for i,ps in enumerate(padlists):
  for x,y,z0 in ps:
   assert 192<=x<832 and 192<=z0<832 and 0<=y<224
   padmap[x-192,y,z0-192]=1;supports[enc(x,y,z0)]|=1<<i
 for i,(row,pads)in enumerate(zip(index,padlists)):
  uid=row[0];bit=1<<i
  if i<len(old):
   aims=[[]for p in pads];flat=[];seen=set()
   with zipfile.ZipFile(site/'downloads'/(uid+'.zip'))as fp:
    for item in csv.DictReader(io.StringIO(fp.read('逐矿瞄点.csv').decode('utf-8-sig'))):
     j=int(item['站号'][1:])-1;aims[j].append([float(item['aim'+c])for c in 'XYZ'])
     v=enc(*(item[c]for c in 'XYZ'))
     if v in seen:continue
     seen.add(v);x,y,z0=dec(v);kind=int(raw[x-192,y,z0-192]);flat.append(v*16+(kind if kind<16 else 0))
  else:
   r=new[i-len(old)];a=record(r);w=a['witness'];aims=[[v[4:]for v in seq] for seq in w]
   cells={enc(*v[:3])for seq in w for v in seq}
   body=whole_ore(raw,cells,lookup,groups);assert len(body)==r['wholeQ']
   wp=(stage/'wp'/(uid+'.wp.txt')).read_text('utf8')
   flat=output(r,uid,a,w,body,nearby(raw,pads,body),wp,raw,None)
   meta.append([uid,r['family'],r['amounts'],r['full'],r['span'],r['length'],r['bounds'],r['mineBounds'],pads,[sum(g)for g in r['byStation']],r['whole'],round(r['H'],6),round(r['Hwhole'],6),round(r['robust'],6),r['contact2'],r['contact3'],r['maxWarp'],{k:round(min(v['solo'],v['pair']),3)for k,v in r['profiles'].items()}])
  protected.append(protections(pads,aims,padmap,{}))
  packed.append(np.asarray(flat,'<u4'))
  for x in flat:owners[x//16]|=bit
  if i%300==0:print(i,round(time.perf_counter()-st,1),flush=True)
 count=len(index);hits=[0]*count;blocked=[0]*count
 for x,m in owners.items():
  while m:
   a=m&-m;m-=a;hits[a.bit_length()-1]|=owners[x]
 for i,protect in enumerate(protected):
  for k in protect:blocked[i]|=supports[k]
  m=blocked[i]
  while m:
   bit=m&-m;m-=bit;blocked[bit.bit_length()-1]|=1<<i
 lobby=[]
 for i,(row,cells) in enumerate(zip(index,packed)):
  upto=(1<<i)-1
  if i>=len(old):
   row[3]=b64(((blocked[i]|hits[i])&upto).to_bytes((i+7)//8,'little'))
   meta[i-len(old)].append(hits[i].bit_count()-1)
  lobby.append([b64(cells.tobytes()),{str(k):v for k,v in protected[i].items()if supports[k]&~(1<<i)}])
 emit(stage/'new-index.js','window.CRIndex='+js(index)+';')
 emit(site/'routes37.js','window.CH37Raw='+js(meta)+';')
 emit(site/'lobby37.js','window.Lobby37='+js(lobby)+';')
 print('index',len(index),len(owners),len(supports),round(time.perf_counter()-st,1))
if __name__=='__main__':build()
