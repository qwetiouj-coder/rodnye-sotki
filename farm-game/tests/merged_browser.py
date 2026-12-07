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
  shim='<script>const testStorage=new Map();if('+initial+')testStorage.set("farm-game-art02-preview-v053:estate-v1",'+initial+');Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStorage.get(k)||null,setItem:(k,v)=>testStorage.set(k,v)}});</script>'
  page.set_content(html.replace('<head>','<head>'+shim));page.wait_for_function('assets.images.size===Object.keys(ART_DATA).length')
 load();page.evaluate("state.player={...HOME_ENTRANCE};player.reset(state);player.direction='up';player.aim='up';commit();updateActionButton()")
 page.wait_for_function("document.getElementById('actionLabel').textContent==='Войти'");page.locator('#actionButton').tap();page.wait_for_function("state.activeLocation==='home'")
 assert page.evaluate("[...document.querySelectorAll('#hotbar button')].every(b=>b.disabled)")
 page.locator('#inventoryToggle').tap();slot=lambda i:page.locator(f'#inventoryDialog [data-slot="{i}"]')
 preview=page.locator('#slotPreview')
 slot(0).tap();assert preview.is_visible() and preview.get_attribute('data-amount')=='1'
 slot(0).tap();assert preview.is_hidden()
 a,b=slot(0).bounding_box(),slot(6).bounding_box();x,y=a['x']+a['width']/2,a['y']+a['height']/2;u,v=b['x']+b['width']/2,b['y']+b['height']/2
 client=ctx.new_cdp_session(page);client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 for i in range(1,7):client.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+(u-x)*i/6,'y':y+(v-y)*i/6}]})
 client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});assert slot(6).get_attribute('data-item')=='axe'
 report=Path(os.environ.get('BROWSER_REPORT','browser-report'));report.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(report/'home-inventory.png'));page.locator('#closeInventory').tap();raw=page.evaluate('testStorage.get(SAVE_KEY)');page.close();page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));load(raw);preview=page.locator('#slotPreview')
 assert page.evaluate("state.activeLocation==='home' && state.inventorySlots[6]==='axe' && state.inventory.wheatSeed===10")
 page.evaluate("player.direction='down';player.aim='down';updateActionButton()");page.wait_for_function("document.getElementById('actionLabel').textContent==='Выйти'");page.locator('#actionButton').tap();page.wait_for_function("state.activeLocation==='farm'")
 assert page.evaluate("state.inventorySlots[6]==='axe' && state.day===1 && state.energy===100 && [...document.querySelectorAll('#hotbar button')].every(b=>!b.disabled)");assert not errors,errors
 print('Combined: entry, indoor hotbar blocked, backpack touch drag, saved room + layout reload, exit, energy and counts preserved',flush=True)
 # Open an actual rack through the action button, move items, and verify isolation.
 page.evaluate("state.player={...BARN_ENTRANCE};player.reset(state);player.direction='up';player.aim='up';commit();updateActionButton()")
 # A held action must not open the next modal while its touch is still active.
 box=page.locator('#actionButton').bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
 client=ctx.new_cdp_session(page);client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 page.wait_for_timeout(150)
 assert page.evaluate("state.activeLocation==='farm'"),'action triggered before release'
 client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});page.wait_for_function("state.activeLocation==='barn'")
 page.evaluate("state.player={x:1,y:1};player.reset(state);player.direction='up';player.aim='up';commit();updateActionButton();document.getElementById('actionButton').dispatchEvent(new PointerEvent('click',{button:0,pointerType:'touch',detail:0,bubbles:true}))")
 page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
 assert page.locator('#inventoryDialog').is_hidden(),'late touch click reopened rack'
 def open_rack(x):
  page.evaluate("(x)=>{state.player={x,y:1};player.reset(state);player.direction='up';player.aim='up';commit();updateActionButton()}",x)
  page.wait_for_function("document.getElementById('actionLabel').textContent==='Открыть'")
  page.locator('#actionButton').tap();page.locator('#rackSection').wait_for(state='visible')
 def close_rack():
  page.locator('#closeInventory').tap()
  assert page.locator('#inventoryDialog').is_hidden(),page.evaluate("({open:document.getElementById('inventoryDialog').open,rack:inventoryUI.rackId,drag:!!inventoryUI.drag})")
  assert page.evaluate('inventoryUI.rackId===null&&inventoryUI.pending===null&&inventoryUI.drag===null')
 open_rack(1)
 assert page.locator('#rackSlots button').count()==12 and page.locator('#activeSlots button').count()==6 and page.locator('#inventoryList button').count()==24
 assert page.locator('#inventoryTitle').is_hidden() and page.locator('#rackDivider').is_visible()
 assert page.locator('#rackHeaderCount, #rackPlayerCapacity').count()==0
 assert page.locator('#rackDivider').inner_text()==''
 assert page.evaluate("[...document.querySelectorAll('#inventoryDialog .slotHeading')].every(e=>getComputedStyle(e).display==='none')")
 for w,h in [(844,390),(568,320),(390,844),(320,568)]:
  page.set_viewport_size({'width':w,'height':h})
  page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
  assert page.evaluate("""()=>{const ids=['rackSlots','activeSlots','inventoryList'],r=ids.map(id=>document.getElementById(id).getBoundingClientRect());return r[0].bottom<=r[1].top&&r[1].bottom<=r[2].top&&r[2].bottom<=innerHeight&&r[0].top>=0&&ids.every(id=>[...document.getElementById(id).children].every(b=>{const a=b.getBoundingClientRect(),d=document.getElementById('inventoryDialog').getBoundingClientRect();return a.left>=d.left&&a.right<=d.right&&a.top>=d.top&&a.bottom<=d.bottom&&Math.abs(a.width-a.height)<1;}))&&ids.every(id=>getComputedStyle(document.getElementById(id)).gridTemplateColumns.split(' ').length===6)}"""),(w,h)
  assert page.evaluate("""()=>{const a=document.getElementById('activeSlots'),b=document.getElementById('inventoryList'),c=document.getElementById('closeInventory'),d=document.getElementById('rackDivider'),r=c.getBoundingClientRect(),ar=a.getBoundingClientRect(),br=b.getBoundingClientRect(),dr=d.getBoundingClientRect(),gap=parseFloat(getComputedStyle(b).rowGap);return Math.abs(br.top-ar.bottom-gap)<1&&Math.abs(ar.left-br.left)<1&&Math.abs(r.width-r.height)<1&&getComputedStyle(c).borderRadius==='0px'&&dr.bottom<=ar.top&&(()=>{const q=document.getElementById('rackSlots').getBoundingClientRect(),cell=a.firstElementChild.getBoundingClientRect(),first=document.querySelector('#rackSlots button').getBoundingClientRect(),last=document.querySelectorAll('#rackSlots button')[5].getBoundingClientRect(),landscape=innerWidth>innerHeight;return (r.bottom<=q.top||r.left>=last.right||r.right<=first.left)&&cell.width>=(landscape?(innerHeight-106)/7+5:30)&&(!landscape||document.getElementById('inventoryDialog').getBoundingClientRect().width>6*cell.width+80)})()}"""),(w,h)
  page.screenshot(path=str(report/f'rack-{w}x{h}.png'))
 page.set_viewport_size({'width':844,'height':390})
 page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
 assert slot(4).get_attribute('data-item')=='wheatSeed'
 slot(4).tap()
 assert slot(4).get_attribute('aria-pressed')=='true'
 assert preview.is_visible() and preview.get_attribute('data-source')=='4' and preview.get_attribute('data-amount')=='10'
 assert page.evaluate("document.getElementById('slotPreview').getBoundingClientRect().width>document.querySelector('#activeSlots [data-slot=\"4\"]').getBoundingClientRect().width&&getComputedStyle(document.getElementById('slotPreview')).pointerEvents==='none'")
 assert page.evaluate('inventoryUI.pending===4'),page.evaluate('({pending:inventoryUI.pending,rack:inventoryUI.rackId,slots:state.inventorySlots})')
 slot(30).tap()
 assert page.evaluate('inventoryUI.pending===null')
 assert preview.is_hidden()
 assert page.evaluate("state.rackStorage.rack1.filter(Boolean).length===1&&syncSlots(state).filter(Boolean).length===4")
 assert page.evaluate("state.inventory.wheatSeed===0&&state.rackStorage.rack1[0]?.count===10"),page.evaluate('({pending:inventoryUI.pending,inventory:state.inventory,rack:state.rackStorage,errors:[]})')
 a,b=slot(3).bounding_box(),slot(31).bounding_box();x,y=a['x']+a['width']/2,a['y']+a['height']/2;u,v=b['x']+b['width']/2,b['y']+b['height']/2
 client=ctx.new_cdp_session(page);client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 for i in range(1,7):client.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+(u-x)*i/6,'y':y+(v-y)*i/6}]})
 client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 assert page.evaluate("state.rackStorage.rack1[1].id==='wateringCan'&&!syncSlots(state).includes('wateringCan')")
 close_rack()
 open_rack(3);assert page.locator('#rackCapacity').inner_text()=='0/12'
 close_rack()
 open_rack(5);assert page.locator('#rackCapacity').inner_text()=='0/12'
 close_rack()
 raw=page.evaluate('testStorage.get(SAVE_KEY)');page.close();page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));load(raw);preview=page.locator('#slotPreview')
 open_rack(1);assert page.locator('#rackCapacity').inner_text()=='2/12'
 slot(30).tap();slot(4).tap();slot(31).tap();slot(3).tap()
 assert page.evaluate("state.inventory.wheatSeed===10&&state.rackStorage.rack1.every(e=>e===null)&&syncSlots(state)[3]==='wateringCan'")
 # Partial transfer gestures: actual double touch, then a stationary long touch.
 slot(4).tap();slot(4).tap()
 assert page.evaluate('inventoryUI.pending===4&&inventoryUI.pendingAmount===5')
 assert slot(4).locator('.slotPickCount').inner_text()=='5'
 assert preview.is_visible() and preview.locator('.previewAmount').inner_text()=='5/10'
 slot(30).tap()
 assert page.evaluate('state.inventory.wheatSeed===5&&state.rackStorage.rack1[0].count===5')
 a=slot(30).bounding_box();x,y=a['x']+a['width']/2,a['y']+a['height']/2
 client=ctx.new_cdp_session(page);client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 assert preview.is_visible() and preview.locator('.previewProgress').is_visible()
 page.wait_for_function('inventoryUI.pendingAmount===1',timeout=2900)
 assert preview.locator('.previewAmount').inner_text()=='1/5'
 assert page.evaluate('state.rackStorage.rack1[0].count===5&&state.inventory.wheatSeed===5')
 client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 assert page.evaluate('inventoryUI.pendingAmount===1')
 slot(4).tap()
 assert page.evaluate('state.inventory.wheatSeed===6&&state.rackStorage.rack1[0].count===4')
 # Accelerated hold reaches all four, but closing without a target must not move anything.
 a=slot(30).bounding_box();x,y=a['x']+a['width']/2,a['y']+a['height']/2
 client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 page.wait_for_function('inventoryUI.pendingAmount===4',timeout=4500)
 assert preview.locator('.previewAmount').inner_text()=='4/4'
 client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 close_rack();assert preview.is_hidden();assert page.evaluate('state.inventory.wheatSeed===6&&state.rackStorage.rack1[0].count===4&&inventoryUI.pendingAmount===null')
 open_rack(1);slot(30).tap();slot(4).tap()
 assert page.evaluate('state.inventory.wheatSeed===10&&state.rackStorage.rack1.every(e=>e===null)')
 close_rack();assert not errors,errors
 print('Rack storage: 3 independent racks, 12+6+24 slots, 4 layouts, tap and drag transfer, save reload, tool restoration passed',flush=True)
 browser.close()
