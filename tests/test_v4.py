from pathlib import Path
from urllib.parse import urlsplit,unquote
from lxml import html
from playwright.sync_api import sync_playwright
import json,sys,threading,functools,os
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
root=Path(__file__).resolve().parents[1]
pages=sorted(root.glob("*.html"))
existing_downloads=set() if "--static-only" not in sys.argv else {"MINEVORA_LAUNCHER_12_2.zip","MINEVORA_MAPY_2_0.zip"} # local staging omits original binaries
assert len(pages)==7
docs={p.name:html.fromstring(p.read_text()) for p in pages}
internal=0
for p in pages:
 s=docs[p.name]
 ids=[el.get('id') for el in s.xpath('//*[@id]')]
 assert len(ids)==len(set(ids)),(p,'duplicate ids')
 for el in s.xpath('//*[@href or @src or @data-plan or @data-render]'):
  for key in ('href','src','data-plan','data-render'):
   if key not in el.attrib or not el.get(key):continue
   u=urlsplit(el.get(key))
   if u.scheme or u.netloc: continue
   path=unquote(u.path) or p.name
   assert (root/path).is_file() or path in existing_downloads,(p,path)
   if u.fragment:assert docs[path].xpath('//*[@id=$id]', id=u.fragment),(p,path,u.fragment)
   internal+=1
 print(p.name,'links OK')
print('Validated local references:',internal)
if '--static-only' in sys.argv:sys.exit(0)
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{server.server_port}/' 
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox'])
 errors=[]
 for width,height in [(1440,900),(768,1024),(390,844),(320,700)]:
  ctx=b.new_context(viewport={'width':width,'height':height})
  page=ctx.new_page()
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('response',lambda r: errors.append(f'HTTP {r.status} {r.url}') if r.status>=400 and r.url.startswith(URL) else None)
  for lang in ('pl','en'):
   if lang=='en':
    page.locator('[data-language=en]').click()
   for f in pages:
    page.goto(URL+f.name,wait_until='networkidle')
    page.locator('footer').scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    assert page.locator('html').get_attribute('lang')==lang,(f,lang)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(f,width,lang,page.evaluate('document.documentElement.scrollWidth'))
    # force lazy graphics to load for verification
    result=page.evaluate("""async()=>{let imgs=[...document.images].filter(i=>i.getAttribute('src'));imgs.forEach(i=>i.loading='eager');await Promise.all(imgs.map(i=>i.decode().catch(()=>{})));return imgs.filter(i=>!i.naturalWidth).map(i=>i.src)}""")
    assert not result,(f,result)
    assert page.locator('h1').count()==1
    assert page.locator('nav a[aria-current=page]').count()==1
   print(f'{width}px / {lang}: all {len(pages)} pages fit; images decode')
  page.goto(URL+'index.html')
  if width<=880:
   page.locator('#menu-toggle').click()
   assert page.locator('#main-nav').is_visible()
   page.keyboard.press('Escape')
   assert not page.locator('#main-nav').is_visible()
  else:assert page.locator('#main-nav').is_visible()
  page.locator('[data-language=pl]').click()
  if os.environ.get('SCREENSHOTS'): page.screenshot(path=f'preview-home-{width}.png',full_page=True)
  ctx.close()
 # actual interactions and nonempty fixtures intercepted only for tests
 ctx=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
 p=ctx.new_page()
 p.on('pageerror',lambda e: errors.append(str(e)))
 for name in ('MINEVORA_LAUNCHER_12_2.zip','MINEVORA_MAPY_2_0.zip'):
  response=ctx.request.head(URL+name)
  assert response.ok and int(response.headers['content-length'])>1000
 p.goto(URL+'tryby.html',wait_until='networkidle')
 for category,n in [('minigra',6),('pvp',3),('all',9)]:
  p.locator(f'[data-mode-filter={category}]').click()
  assert p.locator('[data-mode-category]:visible').count()==n
 p.goto(URL+'mapy.html',wait_until='networkidle')
 p.locator('[data-map-view=plan]').click()
 assert p.locator('img[data-plan].plan').count()==10
 assert p.locator('#bedwars img[data-plan]').get_attribute('src').endswith('.png')
 p.locator('#bedwars [data-map-open]').click();assert p.locator('#map-dialog').is_visible()
 p.keyboard.press('Escape');assert not p.locator('#map-dialog').is_visible()
 p.locator('[data-map-view=render]').click()
 assert p.locator('#bedwars img[data-plan]').get_attribute('src').endswith('.webp')
 p.goto(URL+'serwery.html',wait_until='networkidle')
 assert 'Brak opublikowanych' in p.locator('#server-empty-title').inner_text()
 assert p.get_by_role('button',name='Dodaj serwer').is_disabled()
 p.route('**/servers.json',lambda route:route.fulfill(json={'servers':[{'name':'Alpha','address':'alpha.invalid','categories':['Survival']},{'name':'Beta','address':'beta.invalid','categories':['PvP']},{'name':'Malformed','address':'<script>', 'categories':['PvP']}]}))
 p.reload(wait_until='networkidle')
 assert p.locator('#server-list article').count()==2
 p.locator('[data-server-category=PvP]').click();assert p.locator('#server-list article').count()==1
 p.locator('#server-query').fill('Alpha');assert p.locator('#server-list article').count()==0
 assert 'Brak wyników' in p.locator('#server-empty-title').inner_text()
 p.locator('#server-reset').click();assert p.locator('#server-list article').count()==2
 p.locator('#server-query').fill('alpha.invalid');assert p.locator('#server-list article').count()==1
 p.locator('[data-language=en]').click();assert p.locator('#server-query').get_attribute('placeholder')=='Name or IP address'
 p.unroute('**/servers.json')
 p.goto(URL+'ranking.html',wait_until='networkidle')
 assert 'No published results' in p.locator('#rank-rows').inner_text()
 fixture={'players':[{'nick':'Builder01','xp':500,'wins':1,'losses':3,'kills':2,'deaths':4},{'nick':'Fighter02','xp':10,'wins':8,'losses':0,'kills':20,'deaths':0},{'nick':'<script>','xp':100,'wins':0,'losses':0,'kills':0,'deaths':0}]}
 p.locator('#rank-file').set_input_files({'name':'ranking.json','mimeType':'application/json','buffer':json.dumps(fixture).encode()})
 p.wait_for_function("document.querySelector('#rank-rows').innerText.includes('Builder01')")
 assert p.locator('#rank-rows tr').count()==2
 assert p.locator('#rank-rows tr').first.locator('td').nth(1).inner_text()=='Builder01'
 p.locator('[data-rank-mode=pvp]').click()
 assert p.locator('#rank-rows tr').first.locator('td').nth(1).inner_text()=='Fighter02'
 p.locator('#rank-search').fill('Builder');assert p.locator('#rank-rows tr').count()==1
 p.locator('#rank-search').fill('')
 p.locator('#rank-file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'bad'})
 p.wait_for_function("document.querySelector('#rank-file-status').innerText.includes('Invalid')")
 p.locator('#rank-restore').click()
 assert 'No published results' in p.locator('#rank-rows').inner_text()
 p.goto(URL+'poradnik.html',wait_until='networkidle')
 p.locator('#problemy details').nth(1).locator('summary').click()
 assert p.locator('#problemy details').nth(1).get_attribute('open') is not None
 assert not errors,errors
 b.close()
server.shutdown()
print('Interactions PASS: language persistence, mobile menu, mode filters, map view + modal, server search/filter/reset, blocked submissions, ranking import/sort/search/restore, guide accordion; no JS or local HTTP errors.')
