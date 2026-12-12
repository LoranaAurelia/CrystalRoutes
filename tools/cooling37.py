"""Add optional historical cooling pads to cross-edition lobby checks."""
from assets37 import *
def add_optional():
 oldRoutes=json.loads((site/'routes.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))
 byID={r['id']:r for r in oldRoutes};base=json.loads((site/'lobby37.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))
 assert all(len(v)==2 for v in base)
 new=z('catalog')['routes'];cp=np.zeros((640,224,640),np.uint8);rp=np.zeros_like(cp)
 for t in oldRoutes:
  for x,y,q in t['cool'].values():cp[x-192,y,q-192]=1
 for r in new:
  for x,y,q in r['pads']:rp[x-192,y,q-192]=1
 for i,(id,*_)in enumerate(old):
  blocked={}
  t=byID.get(id)
  if t:
   for label,v in t['cool'].items():
    j=int(label[1:])-1
    a=t['points'][j];ps=[a,v]
    for coord in protections(ps,[[],[]],rp,{}):blocked[coord]=j
  base[i].append(blocked)
 for i,r in enumerate(new,len(old)):
  ps=r['pads']
  if not np.any(cp[r['bounds'][0][0]-193:r['bounds'][0][1]-190,:,r['bounds'][2][0]-193:r['bounds'][2][1]-190]):
   base[i].append({});continue
  rays=[[v[4:]for v in seq] for seq in record(r)['witness']]
  prot=protections(ps,rays,cp,{})
  base[i].append({k:v for k,v in prot.items() if cp[dec(k)[0]-192,dec(k)[1],dec(k)[2]-192]})
 emit(stage/'lobbyWithCooling.js','window.Lobby37='+js(base)+';')
 print('optional hits',sum(len(row[2])for row in base))
if __name__=='__main__':add_optional()

