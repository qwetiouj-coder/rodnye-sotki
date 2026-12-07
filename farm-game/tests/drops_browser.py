from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
version=json.loads(Path('package.json').read_text())['version']
html=Path(f'builds/farm_F1_v{version}.html').read_text()
shim='<script>const testStorage=new Map();Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStorage.get(k)||null,setItem:(k,v)=>testStorage.set(k,v)}});</script>'
report=Path(os.environ.get('BROWSER_REPORT','browser-report'));report.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content(html.replace('<head>','<head>'+shim));page.wait_for_function('assets.images.size===Object.keys(ART_DATA).length')
    page.evaluate('''()=>{state=createState(7391);state.player={x:26,y:20};state.tileOverrides['25,20']={soil:'tilled',watered:false,crop:{type:'potato',growthDays:4,rotten:false}};player.reset(state);player.direction='left';selectTool(null);centerPlayer();commit();window.popupText=[];window.lootDraws=[];const text=ctx.fillText.bind(ctx),draw=ctx.drawImage.bind(ctx);ctx.fillText=(...a)=>{window.popupText.push(a);return text(...a)};ctx.drawImage=(...a)=>{if(a[0]===assets.images.get('icon_potato'))window.lootDraws.push(a.slice(1));return draw(...a)};}''')
    assert page.locator('[data-tool=harvest]').count()==0
    page.wait_for_function("document.getElementById('actionLabel').textContent==='Собрать'")
    page.locator('#actionButton').tap()
    page.wait_for_function("player.actionTime===0&&state.drops.length===1")
    count=page.evaluate('state.drops[0].count');assert 1<=count<=3
    assert page.evaluate('state.inventory.potato===0 && !tileAt(state,25,20).crop && deserializeState(testStorage.get(SAVE_KEY)).drops.length===1')
    assert page.locator('#status').is_hidden()
    page.wait_for_function('window.lootDraws.some(a=>a[2]===28&&a[3]===28)')
    # Actual draw coordinates must change during the hop and settle afterward.
    page.wait_for_function("n=>new Set(window.lootDraws.filter(a=>a[2]===28&&a[3]===28).map(a=>a.slice(0,2).join(','))).size>n",arg=count)
    page.screenshot(path=str(report/'potato-drop.png'))
    page.wait_for_timeout(650)
    page.evaluate('window.lootDraws=[]')
    page.wait_for_function('n=>window.lootDraws.length>=n*3',arg=count)
    assert page.evaluate("new Set(window.lootDraws.filter(a=>a[2]===28&&a[3]===28).map(a=>a.slice(0,2).join(','))).size")==count
    stick=page.locator('#moveStick').bounding_box();touch=page.context.new_cdp_session(page)
    touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':stick['x']+stick['width']*.15,'y':stick['y']+stick['height']*.5,'id':1}]})
    try: page.wait_for_function('state.inventory.potato>0')
    finally: touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    assert page.evaluate('state.inventory.potato')==count
    assert page.evaluate('state.drops.length===0 && player.lootPopups.length===1')
    page.wait_for_function('n=>window.popupText.some(a=>a[0]==="+"+n)',arg=count)
    page.screenshot(path=str(report/'potato-pickup.png'))
    page.wait_for_function('player.lootPopups.length===0')
    assert page.evaluate('deserializeState(testStorage.get(SAVE_KEY)).inventory.potato')==count
    # Move the collected potato stack into active slot six and select via the hotbar.
    page.evaluate('''()=>{moveSlot(state,syncSlots(state).indexOf('potato'),5);state.player={x:26,y:20};player.reset(state);player.direction='left';centerPlayer();commit()}''')
    page.locator('#hotbar [data-tool="seed:potatoProduce"]').tap();assert page.locator('#status').inner_text()=='Картофель'
    page.locator('#actionButton').tap();page.wait_for_function("player.actionTime===0&&tileAt(state,25,20).crop?.type==='potato'")
    assert page.evaluate('state.inventory.potato')==count-1
    assert page.evaluate('state.inventory.potatoSeed===0')
    assert not errors,errors
    print('Drops: real touch harvest with empty hands; ground icon draw, saved loot, walking pickup, actual floating Canvas text, exact potato stack replant, no errors')
    browser.close()
