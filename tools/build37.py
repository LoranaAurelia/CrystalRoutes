"""Build additive CH37 assets from the offline solver. All outputs are exclusive."""
from pathlib import Path
import os,sys,json,base64,csv,io,hashlib,gzip,zipfile,time,struct,html,collections,itertools
import numpy as np
from numba import njit
site=Path(__file__).resolve().parents[1];stage=site.parent
source=Path(os.environ['CRBASE']);exp=source/'CHSolver37/release37/export'
maps=Path(os.environ['CH_RESEARCH_CACHE'])/'tier-r4'
def z(n):
 with gzip.open(exp/(n+'.json.gz'),'rt',encoding='utf8') as fp:return json.load(fp)
def js(d):
 return json.dumps(d,ensure_ascii=False,separators=(',',':'))
def emit(p,s):
 with p.open('x',encoding='utf8',newline='\n') as fp:fp.write(s)
def b64(x):return base64.b64encode(x).decode('ascii')
def dec(x):return x//229376,x//1024%224,x%1024
def enc(x,y,z):return (int(x)*224+int(y))*1024+int(z)
def name(r):return 'CH37_'+'_'.join(r['gemstones'])+'_'+r['id']
def padnames(r):return {f'M{i:02}':p for i,p in enumerate(r['pads'],1)}
def melody(r):return ''.join('%s:%s:%s%%'%tuple(p)for p in r['pads'])
def plan():
 paths=[stage/'melody',stage/'wp',site/'assets'/'ore37.js',site/'routes37.js',site/'lobby37.js',site/'downloads/CH37-Picks.zip',site/'downloads/CH37-Full.zip']
 for r in z('catalog')['routes']:
  rid=name(r)
  paths.extend([site/'downloads'/(rid+ext)for ext in ('.txt','.wp.txt','.json','.zip')])
  paths.extend([site/'preview'/(rid+'.html'),site/'assets'/(rid+'.js')])
 assert len(paths)==len(set(paths))
 print('Plan',len(paths),paths[:9],paths[-1])
 assert all(p.is_relative_to(stage)and not p.exists()for p in paths)
 emit(stage/'planned-assets.txt','\n'.join(str(p)for p in paths))
def wp():
 (stage/'melody').mkdir();(stage/'wp').mkdir()
 for r in z('catalog')['routes']:emit(stage/'melody'/(name(r)+'.txt'),melody(r))
 print('melody ready')
if __name__=='__main__'and sys.argv[1]=='plan':plan()
if __name__=='__main__'and sys.argv[1]=='wp':wp()
