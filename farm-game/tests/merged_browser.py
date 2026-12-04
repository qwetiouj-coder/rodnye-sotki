from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
version=json.loads(Path('package.json').read_text())['version']
html=Path(f'builds/farm_F1_v{version}.html').read_text()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
 ctx=browser.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1)
 page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 def load(raw=None):
  initial=json.dumps(raw)
  shim='<script>const testStorage=new Map();if('+initial+')testStorage.set("farm-game-art02-preview-v053",'+initial+');Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStorage.get(k)||null,setItem:(k,v)=>testStorage.set(k,v)}});</script>'
  page.set_content(html.replace('<head>','<head>'+shim));page.wait_for_function('assets.images.size===Object.keys(ART_DATA).length')
 load();page.evaluate("state.player={x:16,y:10};player.reset(state);player.direction='up';player.aim='up';commit();updateActionButton()")
 page.wait_for_function("document.getElementById('actionLabel').textContent==='Войти'");page.locator('#actionButton').tap();page.wait_for_function("state.activeLocation==='home'")
 assert page.evaluate("[...document.querySelectorAll('#hotbar button')].every(b=>b.disabled)")
 page.locator('#inventoryToggle').tap();slot=lambda i:page.locator(f'#inventoryDialog [data-slot="{i}"]')
 a,b=slot(0).bounding_box(),slot(6).bounding_box();x,y=a['x']+a['width']/2,a['y']+a['height']/2;u,v=b['x']+b['width']/2,b['y']+b['height']/2
 client=ctx.new_cdp_session(page);client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 for i in range(1,7):client.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+(u-x)*i/6,'y':y+(v-y)*i/6}]})
 client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});assert slot(6).get_attribute('data-item')=='axe'
 report=Path(os.environ.get('BROWSER_REPORT','browser-report'));report.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(report/'home-inventory.png'));page.locator('#closeInventory').tap();raw=page.evaluate('testStorage.get(SAVE_KEY)');page.close();page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));load(raw)
 assert page.evaluate("state.activeLocation==='home' && state.inventorySlots[6]==='axe' && state.inventory.wheatSeed===10")
 page.evaluate("player.direction='down';player.aim='down';updateActionButton()");page.wait_for_function("document.getElementById('actionLabel').textContent==='Выйти'");page.locator('#actionButton').tap();page.wait_for_function("state.activeLocation==='farm'")
 assert page.evaluate("state.inventorySlots[6]==='axe' && state.day===1 && state.energy===100 && [...document.querySelectorAll('#hotbar button')].every(b=>!b.disabled)");assert not errors,errors
 print('Combined: entry, indoor hotbar blocked, backpack touch drag, saved room + layout reload, exit, energy and counts preserved',flush=True)
 browser.close()
