"""Independent event-by-event check of CH37/high, without the fast solver or JIT.

Run from the extracted audit kit. Python 3.11 with NumPy, one random row per phase.
"""
from fractions import Fraction
from itertools import accumulate
from math import ceil, lcm
from pathlib import Path
import gzip, json
import numpy as np

if not __debug__: raise RuntimeError('Run without -O')
root=Path(__file__).resolve().parent/'research/export'
def read(key):
    with gzip.open(root/(key+'.json.gz'),'rt',encoding='utf8') as f:return json.load(f)

def minimum(route,seq,n,seed,pair):
    # Time unit for the phase check is 1/(5n) of a tick.
    # 77.76 seconds = 7776/5 ticks, skill is active for 400 ticks.
    q=len(seq)
    assert q==route['count'] and all(v&7==7 for v in seq)
    last={j-1 for j in accumulate(map(sum,route['byStation']))}
    extra=350 if pair else 0
    normal=8715+600+425+extra
    rates=(normal+1105,4*normal+1105)
    hardness=[dict(Ruby=2500,Topaz=3500).get(k,3000) for k in route['gemstones']]
    ticks=[[max(Fraction(4),Fraction(30*h,s)) for h in hardness] for s in rates]
    denominator=lcm(*(v.denominator for row in ticks for v in row))
    # Store the change in credit before a possible one-tick rebate.
    costs=[[(ceil(t),int((ceil(t)-t)*denominator)) for t in row] for row in ticks]
    proc=np.random.default_rng(seed).random((n,2500),dtype=np.float32)<(.05 if pair else .025)
    worst=10**9
    colors=[int(v)//8 for v in seq]
    for phase,row in enumerate(proc.tolist()):
        first=[0]*q
        clock=credit=draw=0
        for lap in range(2):
            pos=0
            while pos<q:
                active=(clock*5*n+7776*phase)%(7776*n)<400*5*n
                paid,rounding=costs[active][colors[pos]]
                if paid>4:
                    rebate=credit>denominator
                    credit+=rounding-rebate*denominator
                    paid-=rebate
                start=clock
                clock+=paid
                if lap:worst=min(worst,start-first[pos]-6000)
                first[pos]=clock
                if row[draw] and pos not in last:
                    pos+=1
                    if lap:worst=min(worst,clock-first[pos]-6000)
                    first[pos]=clock
                draw+=1
                if pair and pos in last:clock+=12
                pos+=1
    return worst/20

if __name__=='__main__':
    routes={r['id']:r for r in read('catalog')['routes']}
    data=read('sequence')
    for key in ['5065569C3B','BFDD7C0B26']:
        r=routes[key]
        for pair in [False,True]:
            scenario='pair' if pair else 'solo'
            values=[minimum(r,data[key],n,seed,pair) for n,seed in ((512,35101),(1024,35203))]
            print(key,scenario,values,'min',min(values),'seconds',flush=True)
            assert min(values)==r['profiles']['high'][scenario]
    print('PASS replay-example37')
