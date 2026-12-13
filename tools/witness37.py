"""Independent checks of a published export, its spatial metrics and two finite-set certificates.
Run inside the unpacked kit with Python 3.11+. No site scripts, solver imports or network.
"""
import csv, gzip, hashlib, io, json, math
from collections import Counter
from itertools import combinations
from pathlib import Path
from zipfile import ZipFile

ROOT=Path(__file__).resolve().parent
if not __debug__: raise RuntimeError('Run without -O')

def load(name):
    with gzip.open(ROOT/'research'/'export'/(name+'.json.gz'),'rt',encoding='utf8') as f:
        return json.load(f)

def origins(points,w,h=None,clip=True):
    # Union of integer intervals in z per (x, y). An entirely different path from the bitmap solver.
    lines={}
    for x,y,z in points:
        ys=[0] if h is None else range(max(31,y-h+1),min(64,y)+1) if clip else range(y-h+1,y+1)
        for u in range(x-w+1,x+1):
            for v in ys: lines.setdefault((u,v),[]).append(z)
    total=0
    for zs in lines.values():
        old=None
        for z in sorted(zs):
            total+=w if old is None else min(w,z-old)
            old=z
    return total

def exposure(t):
    return .25*t[1]/3500+.25*t[2]/5350+.15*t[3]/35700+.15*t[4]/64600+.2*t[5]/142800

def verify_case(path,met,ref):
    with ZipFile(path) as z:
        r=json.loads(z.read('规格.json'))
        data=list(csv.DictReader(io.StringIO(z.read('逐矿瞄点.csv').decode('utf-8-sig'))))
    assert r==met[r['id']]
    pads=[tuple(p) for p in r['pads']]
    used=set()
    gain=Counter()
    colors=Counter()
    full=0
    for row in data:
        q=tuple(int(row[k]) for k in 'XYZ')
        t=tuple(float(row['aim'+k]) for k in 'XYZ')
        i=int(row['站号'][1:])-1
        x,y,z=pads[i]
        assert math.dist((x+.5,y+2.27,z+.5),t)<=4.49+1e-8
        assert int(row['首次计入'])==int(q not in used)
        if row['类型']=='pane': assert tuple(a+.5 for a in q)==t
        if q in used:continue
        used.add(q)
        full+=int(row['类型']=='block')
        colors[row['宝石']]+=1
        gain[i]+=1
    assert [gain[i] for i in range(len(pads))]==list(map(sum,r['byStation']))
    assert len(used)==r['count'] and full==r['full'] and colors==r['amounts']
    dim=[(8,6),(12,8),(24,16)]
    t=[origins(used,w) for w,h in dim]
    t+=[origins(used,w,h,c) for c in (True,False) for w,h in dim]
    assert t==r['touch'] and abs(exposure(t)/exposure(ref['touch'])-r['H'])<1e-10
    cells=used.union(pads)
    for d,k in [(2,'contact2'),(3,'contact3')]:
        a=[origins(cells,w,h if d==3 else None,False) for w,h in [(12,12),(24,16),(40,24)]]
        assert round(math.prod(a)**(1/3),2)==r[k]
    print(r['id'],len(data),'witness rows',len(used),'distinct',dict(colors),'touch',t,'H',r['H'])

def verify_certs(met):
    cells=load('mined')
    cert=json.loads((ROOT/'research/review37/high-certificate.json').read_text('utf8'))
    for c in cert:
        def eligible(r):
            bp=[v for g,v in r['amounts'].items() if g not in ('Ruby','Topaz')]
            return (r['whole'] and 'high' in r['profiles'] and sum(bp)<r['count']
                 and (len(bp)!=2 or 100*min(bp)>=8*r['count'])
                 and max(r['H'],r['area']/2806)<=c['scope']+1e-10)
        pool={k:set(cells[k]) for k,v in met.items() if eligible(v)}
        partition=c['conflictPartition']
        pick=c['disjoint']
        assert len(pool)==c['qualified'] and len(set(pick))==len(pick)==len(partition)==c['max']
        assert sorted(x for p in partition for x in p)==sorted(pool)
        assert all(pool[a].isdisjoint(pool[b]) for a,b in combinations(pick,2))
        assert all(not pool[a].isdisjoint(pool[b]) for p in partition for a,b in combinations(p,2))
        print('Q only: scope',c['scope'],'size',len(pool),'matching bounds',len(pick))

if __name__=='__main__':
    for line in (ROOT/'SHA256SUMS.txt').read_text('utf8').splitlines():
        h,name=line.split('  ',1)
        p=(ROOT/name).resolve()
        assert p.is_relative_to(ROOT) and hashlib.sha256(p.read_bytes()).hexdigest()==h, name
    met={r['id']:r for r in load('catalog')['routes']}
    cases=sorted((ROOT/'cases').glob('*.zip'))
    assert len(cases)==2
    for path in cases:verify_case(path,met,met['768DDEA2B7'])
    verify_certs(met)
    print('PASS witness37')
