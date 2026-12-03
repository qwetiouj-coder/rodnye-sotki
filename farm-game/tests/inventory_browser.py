from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
version=json.loads(Path('package.json').read_text())['version']
html=Path(f'builds/farm_F1_v{version}.html').read_text()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
 for w,h in [(390,844),(844,390),(320,568)]:
  ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=1)
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  def load(page,raw=None):
   initial=json.dumps(raw)
   shim='<script>const testStorage=new Map();if('+initial+')testStorage.set("farm-game-art02-preview-v053",'+initial+');Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStorage.get(k)||null,setItem:(k,v)=>testStorage.set(k,v)}});</script>'
   page.set_content(html.replace('<head>','<head>'+shim))
  load(page);page.wait_for_function('assets.images.size===106');assert not errors,errors
  page.locator('#inventoryToggle').tap();assert page.locator('#activeSlots button').count()==6;assert page.locator('#inventoryList button').count()==24
  assert page.evaluate('document.querySelectorAll("#inventoryList img").length===0')
  assert page.evaluate('getComputedStyle(document.querySelector("#inventoryList")).gridTemplateColumns.split(" ").length===6')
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
  page.locator('#closeInventory').tap();assert page.locator('#hotbar [data-slot="1"]').get_attribute('data-item')=='axe'
  page.locator('#hotbar [data-slot="1"]').tap();assert page.evaluate('state.selectedTool')=='axe';assert page.locator('#actionIcon img').count()==1
  page.locator('#inventoryToggle').tap();touch_drag(slot(1).bounding_box(),slot(7).bounding_box());assert page.evaluate('state.selectedTool') is None
  page.locator('#closeInventory').tap();raw=page.evaluate('localStorage.getItem(SAVE_KEY)');page.close();page=ctx.new_page();page.on('pageerror',lambda e: errors.append(str(e)));load(page,raw);page.wait_for_function('assets.images.size===106');assert page.evaluate('state.inventorySlots[7]')=='axe';assert page.evaluate('state.inventory.wheatSeed')==10
  page.locator('#inventoryToggle').tap();
  # Mouse drag and drop outside the dialog also use the same pointer handlers.
  a=slot(7).bounding_box();b=slot(8).bounding_box();page.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2);page.mouse.down();page.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2,steps=6);page.mouse.up();assert slot(8).get_attribute('data-item')=='axe'
  a=slot(8).bounding_box();page.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2);page.mouse.down();page.mouse.move(1,1,steps=6);page.mouse.up();assert slot(8).get_attribute('data-item')=='axe'
  report=Path(os.environ.get('BROWSER_REPORT','browser-report'));report.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(report/f'inventory_{w}x{h}.png'));assert not errors,errors
  print(f'{w}x{h}: 6+24 slots, touch/mouse drag, swap, outside drop, active selection, restored save, icons OK',flush=True)
  ctx.close()
 browser.close()
