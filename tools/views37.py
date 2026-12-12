from build37 import *
def run():
 s=(site/'preview'/'MX_Ruby_Amber_Sapphire_5.html').read_text('utf8')
 style=s.split('<style>',1)[1].split('</style>',1)[0]
 emit(site/'viewer37.css',style+'\nbody *{border-radius:0!important}#cool{color:#aea3ba;font-size:12px}')
 code='const data=window.routeScene37, $=id=>'+s.split(', $=id=>',1)[1].split('</script>',1)[0]
 code=code.replace('可选散热往返　','').replace("View", "View")
 emit(site/'scene37.js',code)
 head=s.split('<title>')[0]
 for r in z('catalog')['routes']:
  rid=name(r);title=' + '.join(r['gemstones'])+' · '+str(r['count'])+' 格'
  fit=html.escape(js(dict(amounts=r['amounts'],count=r['count'],hops=r['hops'],uid=r['id'],proof={k:min(v['solo'],v['pair'])for k,v in r['profiles'].items()})),quote=True)
  nav=s.split('</style></head><body>')[1].split('<div class="notes">')[0].replace('MX_Ruby_Amber_Sapphire_5',rid).replace('Ruby + Amber + Sapphire · 1001 格',title)
  state='三图整脉完整'if r['whole']else '三图计量完整 · 整脉边缘有缺格'
  info=' · '.join(k+' '+str(v)for k,v in r['amounts'].items())
  page=head+f'''<title>{title} · {rid} · CrystalRoutes</title><link rel="stylesheet" href="../viewer37.css?v=37"></head><body data-view37="1">{nav}
 <div class="notes"><strong>{info}</strong><br>亮色为本站可采，暗色为同脉矿物，淡蓝为附近矿物与基岩。青色框是下一垫脚的 ±0.30 瞄准区。
 <p id="cool"></p><small>左右键换站 · 拖动旋转 · 滚轮缩放</small><p data-fit="{fit}"><span data-reference>居中潜行，清完本站，末站返回 M01。</span><br>{state}<br>CH37 · {r["id"]} · H {r["H"]:.3f}</p></div></aside>
 '''+s.splitlines()[73]+f'''
 <script src="../assets/three.min.js"></script><script src="../ore37.js?v=37"></script>
 <script src="../assets/{rid}.js?v=37"></script><script src="../scene37.js?v=37"></script>
 <script src="../speed37.js?v=37"></script><script src="../capacity.js?v=37"></script><script src="../preview-nav.js?v=37"></script></body></html>'''
  emit(site/'preview'/(rid+'.html'),page)
 speeds={}
 for f in sorted((source/'CHSolver37'/'speed38').glob('C*.csv')):
  speeds[f.stem[1:]]={x['id']:float(x['margin_s'])for x in csv.DictReader(f.open(encoding='utf-8-sig'))if x['margin_s']}
 emit(site/'speed37.js','window.speedChecks37='+js(speeds)+';')
 for size in ('Full','Picks'):
  file='CH37-'+size+'.zip'
  import shutil
  with (site/'downloads'/file).open('xb')as out,(source/'CHSolver37'/file).open('rb')as inp:shutil.copyfileobj(inp,out)
 print('views',len(z('catalog')['routes']))
if __name__=='__main__':run()
