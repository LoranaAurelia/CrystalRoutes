"""Package the CH37 paper's reproducibility kit without copying full worlds or user paths.

python tools/kit37.py /path/to/CHSolver37 /new/folder/audit-kit.zip [--write]
The destination must be new. The input folder contains the frozen CH37 research release.
"""
import argparse, hashlib, json
from pathlib import Path, PurePosixPath
from zipfile import ZipFile, ZIP_DEFLATED

SITE = Path(__file__).resolve().parents[1]
PUBLIC = ('routes.js','routes37.js','capacity.js','speed37.js','ch37.js','app.js',
          'duo.js','duo-data.js','style.css','reading-v2.css','math.html')
TOOLS = ('check37.cjs','expected37.json','check-paper37.cjs','witness37.py','replay-example37.py')
CASES = ('5065569C3B','BFDD7C0B26')
NOTE = """桃枝矿路台 · CH37 算法复核
在空目录解压，在包含本文件的目录运行。使用 Python 3.11、Node.js 18 或更新版本。

node check37.cjs
node check-paper37.cjs
python witness37.py
cd research
python verify37.py
python audit.py
python rank37.py high --net R=2.2 S=3 --cap 99 --check 0

前四条只用标准库。audit.py 使用 NumPy。在包根目录执行 python replay-example37.py 可用 NumPy 重放两份样本。
涉及完整搜索的其他组件依赖见 research/requirements.txt。
不要用 python -O，会关闭断言。打开 math.html 可离线阅读，站外导航与单条路线下载需回到网站。
paper 的入口和旧版数值验收脚本分别为 check-paper37.cjs 和 check37.cjs。
前者使用本包随附的网页脚本，截取 app.js 对应函数。请只运行可信版本。
versions.txt 可核对根目录网页输入。SHA256SUMS.txt 对本包其余全部文件计算摘要。

research/export 是 schema 37，含全库矿格与站序。基线按 ID 关联，禁止把两个序列逐项对齐。
research/results 与 maps 只收录两条论文样本的记录与局部保护网格。
research 下的搜索源码供检查与改进。文件名中的旧数字有些是仍在依赖的模块名称。
离线选线表与 rank37.py 有独立试厅假设，网页使用 capacity.js 与 app.js。
整图重建另需原始 CH_RESEARCH_CACHE、历史库和若干未包含的中间批次。独立复核无需它们。
几何回放不向游戏发包，旧大厅样本不代表新厅的生成概率。不要把 research 当作网页静态根目录部署。
"""

def assemble(src):
    files = {k:(SITE/k).read_bytes() for k in PUBLIC}
    files['versions.txt'] = ''.join(f'{hashlib.sha256(files[k]).hexdigest()}  {k}\n' for k in PUBLIC).encode()
    for k in TOOLS:
        files[k]=(SITE/'tools'/k).read_bytes()
    files['README.txt']=NOTE.encode()
    for k in ('build37.py','assets37.py','cooling37.py','views37.py'):
        files['tools/'+k]=(SITE/'tools'/k).read_bytes()
    with ZipFile(src/'CH37-Research.zip') as z:
        maps=set()
        for k in CASES:
            r=json.loads(z.read('results/'+k+'/record.json'))
            b=r['box']
            maps.add('maps/'+'_'.join([*b['ores'], *(str(b[c]) for c in ('x','z','w','d'))])+'.npz')
        assert maps.issubset(z.namelist())
        for k in z.namelist():
            p=PurePosixPath(k)
            assert not p.is_absolute() and '..' not in p.parts and '\\' not in k
            if (k in maps or k in ('whole.npy','requirements.txt') or
                (len(p.parts)==1 and k.endswith('.py')) or k.startswith('export/') or
                any(k.startswith('results/'+t+'/') for t in CASES)):
                files['research/'+k]=z.read(k)
    for name in ['speed38.py','guard37.py','trade37.py','independent37.py','certificate37.py']:
        files['research/'+name]=(src/name).read_bytes()
    for p in sorted((src/'review37').iterdir()):
        if p.suffix in ('.json','.csv') and not p.is_symlink():
            files['research/review37/'+p.name]=p.read_bytes()
    for k in CASES:
        p,=list((SITE/'downloads').glob('CH37_*_'+k+'.zip'))
        files['cases/'+p.name]=p.read_bytes()
    files['SHA256SUMS.txt']=''.join(f'{hashlib.sha256(v).hexdigest()}  {k}\n' for k,v in sorted(files.items())).encode()
    return files

def main():
    p=argparse.ArgumentParser()
    p.add_argument('source',type=Path)
    p.add_argument('archive',type=Path)
    p.add_argument('--write',action='store_true')
    a=p.parse_args()
    if a.archive.exists():raise FileExistsError(a.archive)
    files=assemble(a.source)
    print(a.archive.resolve(),len(files),'members',sum(map(len,files.values())),'bytes raw')
    if not a.write:return
    with ZipFile(a.archive,'x',ZIP_DEFLATED,compresslevel=6) as z:
        for k,v in sorted(files.items()):z.writestr(k,v)
    with ZipFile(a.archive) as z:
        assert z.testzip() is None and all(z.read(k)==v for k,v in files.items())
if __name__=='__main__':main()
