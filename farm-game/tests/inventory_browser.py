from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
version=json.loads(Path('package.json').read_text())['version']
html=Path(f'builds/farm_F1_v{version}.html').read_text()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
 for w,h in [(390,844),(844,390),(320,568),(568,320)]:
  ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=1)
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  def load(page,raw=None):
   initial=json.dumps(raw)
   shim='<script>const testStorage=new Map();if('+initial+')testStorage.set("farm-game-art02-preview-v053:estate-v1",'+initial+');Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStorage.get(k)||null,setItem:(k,v)=>testStorage.set(k,v)}});</script>'
   page.set_content(html.replace('<head>','<head>'+shim))
  load(page);page.wait_for_function('assets.images.size===Object.keys(ART_DATA).length');assert not errors,errors
  # Full hotbar selection in outdoor scenes and cellar, including secondary touch.
  page.evaluate("state.inventory.wood=3;syncSlots(state);moveSlot(state,state.inventorySlots.indexOf('wood'),5);commit()")
  for loc,x,y in [('farm',17,15),('forest_01',38,10),('cellar',2,1)]:
   page.evaluate('([loc,x,y])=>{state.activeLocation=loc;state.player={x,y};player.reset(state);selectTool(null);centerPlayer();commit();}',[loc,x,y])
   expected=['axe','pickaxe','hoe','wateringCan','seed:wheat','buildFence'] if loc!='cellar' else ['crate:axe','crate:pickaxe','crate:hoe','crate:wateringCan','crate:wheatSeed','crate:wood']
   for i,tool in enumerate(expected):
    hot=page.locator(f'#hotbar button[data-slot="{i}"]');hot.tap();assert page.evaluate('state.selectedTool')==tool,(loc,i,tool);assert hot.get_attribute('aria-pressed')=='true';hot.tap();assert page.evaluate('state.selectedTool') is None
   if loc=='forest_01':
    assert page.evaluate("!applyTool(state,'hoe',38,10).ok && !applyTool(state,'buildFence',38,10).ok")
    page.locator('#hotbar [data-slot="1"]').tap()
    page.evaluate("""document.querySelector('#hotbar [data-slot="1"]').dispatchEvent(new PointerEvent('click',{button:0,pointerType:'touch',detail:0,bubbles:true}))""")
    assert page.evaluate('state.selectedTool')=='pickaxe'
  page.evaluate("state.activeLocation='forest_01';state.player={x:38,y:10};player.reset(state);selectTool(null);centerPlayer();commit()")
  stick=page.locator('#moveStick').bounding_box();hot=page.locator('#hotbar [data-slot="0"]').bounding_box()
  first={'x':stick['x']+stick['width']*.5,'y':stick['y']+stick['height']*.5,'id':1};second={'x':hot['x']+hot['width']*.5,'y':hot['y']+hot['height']*.5,'id':2}
  multi=ctx.new_cdp_session(page);multi.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[first]});multi.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[first,second]});multi.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});assert page.evaluate('state.selectedTool')=='axe'
  page.evaluate('state=createState(7391);player.reset(state);selectTool(null);centerPlayer();commit()')
  # A visible, unclipped bar is required, not just an ARIA counter.
  def check_water(scope,amount):
   actual=page.evaluate('''([scope,amount])=>{const b=document.querySelector(scope+' [data-item=wateringCan]'),t=b.querySelector('.waterTrack'),f=t.firstElementChild,br=b.getBoundingClientRect(),tr=t.getBoundingClientRect(),fr=f.getBoundingClientRect(),ts=getComputedStyle(t),fs=getComputedStyle(f);return !t.hidden&&ts.clipPath==='none'&&fs.clipPath==='none'&&tr.width>15&&tr.height>=4&&fr.height>=2&&Math.abs(fr.width-(tr.width-2)*amount/12)<1&&tr.left>=br.left&&tr.right<=br.right&&tr.bottom<=br.bottom&&t.textContent===''&&b.querySelector('.slotCount').textContent==='';}''',[scope,amount])
   assert actual,(w,h,scope,amount)
  for amount in [12,6,0]:
   page.evaluate('(n)=>{state.wateringWater=n;commit()}',amount);check_water('#hotbar',amount)
  page.evaluate('state.wateringWater=6;commit()')
  page.screenshot(path=str(Path(os.environ.get('BROWSER_REPORT','browser-report')) / f'water-{w}x{h}.png')) if Path(os.environ.get('BROWSER_REPORT','browser-report')).exists() else None
  page.locator('#inventoryToggle').tap();check_water('#activeSlots',6);assert page.locator('#activeSlots button').count()==6;assert page.locator('#inventoryList button').count()==24
  assert page.evaluate('document.querySelectorAll("#inventoryList img").length===0')
  assert page.evaluate('getComputedStyle(document.querySelector("#inventoryList")).gridTemplateColumns.split(" ").length===6')
  # Every visible slot shares the hotbar skin, including empty cells; no stretching or clipping.
  layout=page.evaluate("""()=>{
    const hot=[...document.querySelectorAll('#hotbar .inventorySlot')],bag=[...document.querySelectorAll('#inventoryDialog .slotGrid .inventorySlot')];
    const skin=b=>{const s=getComputedStyle(b);return [s.backgroundImage,s.borderTopWidth,s.borderTopColor,s.borderRadius,s.boxShadow].join('|')};
    const all=[...hot,...bag],base=skin(hot[0]),dialog=document.getElementById('inventoryDialog').getBoundingClientRect();
    const square=b=>{const r=b.getBoundingClientRect();return Math.abs(r.width-r.height)<.1&&r.width>24};
    const large=b=>{const img=b.querySelector('img');if(!img)return true;const r=b.getBoundingClientRect(),a=img.getBoundingClientRect();return img.complete&&img.naturalWidth===32&&a.width>=r.width*.80&&a.height>=r.height*.80&&a.left>=r.left&&a.right<=r.right&&a.top>=r.top&&a.bottom<=r.bottom};
    return {count:hot.length===6&&bag.length===30,square:all.every(square),sameSkin:all.every(b=>skin(b)===base),large:all.every(large),visible:bag.every(b=>{const r=b.getBoundingClientRect();return r.top>=dialog.top&&r.bottom<=dialog.bottom&&r.left>=dialog.left&&r.right<=dialog.right})};
  }""")
  assert all(layout.values()),(w,h,layout)
  page.locator('#activeSlots [data-slot="0"]').tap()
  selected=page.evaluate("""()=>{const a=document.querySelector('#activeSlots [data-slot="0"]');const s=getComputedStyle(a);return [a.getAttribute('aria-pressed'),s.backgroundImage,s.borderTopColor,s.boxShadow]}""")
  assert selected[0]=='true' and 'rgb(246, 223, 167)'==selected[2],selected
  page.locator('#activeSlots [data-slot="0"]').tap()
  # Pointer-based touch drag via CDP, including native pointer capture.
  client=ctx.new_cdp_session(page)
  def touch_drag(a,b):
   x,y=a['x']+a['width']/2,a['y']+a['height']/2;u,v=b['x']+b['width']/2,b['y']+b['height']/2
   client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
   for i in range(1,7):client.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+(u-x)*i/6,'y':y+(v-y)*i/6}]})
   client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  slot=lambda i:page.locator(f'#inventoryDialog [data-slot="{i}"]')
  touch_drag(slot(0).bounding_box(),slot(6).bounding_box());assert slot(6).get_attribute('data-item')=='axe';assert slot(0).get_attribute('data-item')==''
  # Swap two occupied cells using click/tap fallback.
  slot(1).tap();slot(6).tap();assert slot(1).get_attribute('data-item')=='axe';assert slot(6).get_attribute('data-item')=='pickaxe'
  page.locator('#closeInventory').tap();assert not page.locator('#inventoryDialog').is_visible(),(w,h,'close must not reopen inventory via compatibility click');assert page.locator('#hotbar [data-slot="1"]').get_attribute('data-item')=='axe'
  page.locator('#hotbar [data-slot="1"]').tap();assert page.evaluate('state.selectedTool')=='axe';assert page.locator('#actionIcon img').count()==1
  page.locator('#inventoryToggle').tap();touch_drag(slot(1).bounding_box(),slot(7).bounding_box());assert page.evaluate('state.selectedTool') is None
  page.locator('#closeInventory').tap();raw=page.evaluate('localStorage.getItem(SAVE_KEY)');page.close();page=ctx.new_page();page.on('pageerror',lambda e: errors.append(str(e)));load(page,raw);page.wait_for_function('assets.images.size===Object.keys(ART_DATA).length');assert page.evaluate('state.inventorySlots[7]')=='axe';assert page.evaluate('state.inventory.wheatSeed')==10
  page.locator('#inventoryToggle').tap();
  # Mouse drag and drop outside the dialog also use the same pointer handlers.
  a=slot(7).bounding_box();b=slot(8).bounding_box();page.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2);page.mouse.down();page.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2,steps=6);page.mouse.up();assert slot(8).get_attribute('data-item')=='axe'
  a=slot(8).bounding_box();page.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2);page.mouse.down();page.mouse.move(1,1,steps=6);page.mouse.up();assert slot(8).get_attribute('data-item')=='axe'
  report=Path(os.environ.get('BROWSER_REPORT','browser-report'));report.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(report/f'inventory_{w}x{h}.png'));assert not errors,errors
  print(f'{w}x{h}: 6+24 slots, touch/mouse drag, swap, outside drop, active selection, restored save, icons OK',flush=True)
  ctx.close()
 browser.close()
