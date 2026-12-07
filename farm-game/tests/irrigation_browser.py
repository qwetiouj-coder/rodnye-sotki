from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
version=json.loads(Path('package.json').read_text())['version']
html=Path(f'builds/farm_F1_v{version}.html').read_text()
shim='<script>const testStorage=new Map();Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStorage.get(k)||null,setItem:(k,v)=>testStorage.set(k,v)}});</script>'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':960,'height':540},device_scale_factor=1,has_touch=True,is_mobile=True)
    errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content(html.replace('<head>','<head>'+shim))
    page.wait_for_function('assets.images.size===Object.keys(ART_DATA).length')
    page.evaluate('state=createState(7391);Object.assign(state.inventory,{hose:40,splitter:6,pump:2,sprinkler:6});player.reset(state);centerPlayer();commit()')
    page.tap('#inventoryToggle')
    assert page.locator('#irrigationToggle').count()==0
    for kind,count in [('hose',40),('splitter',6),('pump',2),('sprinkler',6)]:
        item=page.locator(f'#inventoryList [data-item="{kind}"]')
        assert item.locator('.slotCount').inner_text()==str(count)
        assert item.locator('img').count()==1
    page.locator('#inventoryList [data-item="pump"]').tap()
    page.locator('#activeSlots [data-slot="5"]').tap()
    page.tap('#closeInventory')
    page.locator('#hotbar [data-item="pump"]').tap()
    assert page.evaluate("state.selectedTool==='irrigation:pump'")
    page.tap('#rotateIrrigation');assert page.locator('#rotateIrrigation').inner_text()=='Порт →' 
    page.evaluate("state.player={x:21,y:11};player.reset(state);player.direction='left';centerPlayer();updateActionButton()")
    page.tap('#actionButton');page.wait_for_function("state.irrigation['20,11']?.kind==='pump'")
    page.tap('#cancelBuild');page.tap('#actionButton');page.wait_for_function("state.irrigation['20,11']?.on===true")
    page.evaluate("""()=>{for(const [kind,x,y,dir] of [['hose',21,11,0],['hose',21,12,0],['hose',21,13,0],['hose',21,14,0],['hose',22,14,0],['hose',23,14,0],['sprinkler',23,13,2]]){if(!placeIrrigation(state,kind,x,y,dir).ok)throw Error('placement');}for(const [x,y] of [[23,12],[24,12],[24,13],[24,14]]){applyTool(state,'hoe',x,y);applyTool(state,'seed:wheat',x,y);}devSetHour(state,12);state.player={x:25,y:15};player.reset(state);centerPlayer();commit();}""")
    page.wait_for_function("tileAt(state,24,13).watered&&poweredIrrigation(state).size===8")
    assert page.evaluate('JSON.stringify(deserializeState(serializeState(state)).irrigation)===JSON.stringify(state.irrigation)')
    # Inspect the real renderer and decoded sprite, not just flags in state.
    assert page.evaluate("""()=>{const img=assets.images.get('sprinkler_spray_6x160');if(!img||img.width!==480||img.height!==320)return false;const c=document.createElement('canvas');c.width=c.height=320;const g=c.getContext('2d');const power=poweredIrrigation(state);const samples=[];g.translate(-21*64,-11*64);for(let i=0;i<6;i++){g.clearRect(21*64,11*64,320,320);drawSprinklerSpray(g,assets,state,23,13,64,power,i*130);const rgba=g.getImageData(0,0,320,320).data;let count=0;for(let k=3;k<rgba.length;k+=4)if(rgba[k]){const n=(k-3)/4,x=n%320,y=Math.floor(n/320);if(x<128||x>=192||y<128||y>=192)return false;count++;}samples.push(count);}g.clearRect(21*64,11*64,320,320);drawSprinklerSpray(g,assets,state,23,13,64,new Set(),0);return samples.every(n=>n>0)&&new Set(samples).size>=4&&!g.getImageData(0,0,320,320).data.some(Boolean);}""")
    assert page.evaluate("""()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.translate(-20*64,-11*64);const power=poweredIrrigation(state),frames=[];for(const now of [0,200,600]){g.clearRect(20*64,11*64,64,64);drawIrrigation(g,assets,state,20,11,64,power,now);frames.push(c.toDataURL());}g.clearRect(20*64,11*64,64,64);drawIrrigation(g,assets,state,20,11,64,new Set(),0);const off=c.toDataURL();g.clearRect(20*64,11*64,64,64);drawIrrigation(g,assets,state,20,11,64,new Set(),200);return new Set(frames).size===3&&off===c.toDataURL()&&frames[0]===off&&frames[1]!==off&&frames[2]!==off;}""")
    assert page.evaluate("canOccupy(state,21,14)&&!canOccupy(state,20,11)&&!canOccupy(state,23,13)&&state.inventory.hose===34")
    assert page.evaluate("JSON.stringify(deserializeState(serializeState(state)).inventory)===JSON.stringify(state.inventory)")
    assert page.evaluate("""()=>{const img=assets.images.get('irrigation_atlas'),c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);const data=ctx.getImageData(0,0,256,128).data;let profile=null;for(let slot=0;slot<28;slot++){const x=slot%8*32,y=Math.floor(slot/8)*32,mask=slot<16?slot:1<<((slot-16)%4);for(let i=0;i<4;i++){const edge=[];for(let z=0;z<32;z++){const [xx,yy]=[[x+z,y],[x+31,y+z],[x+z,y+31],[x,y+z]][i],v=Array.from(data.slice((yy*256+xx)*4,(yy*256+xx)*4+4));if((v[3]>0)!==!!((mask&(1<<i))&&z>=14&&z<=17))return false;if(z>=14&&z<=17)edge.push(v);}if(mask&(1<<i)){if(profile===null)profile=JSON.stringify(edge);else if(profile!==JSON.stringify(edge))return false;}}}return true;}""")
    report=Path(os.environ.get('BROWSER_REPORT','browser-report'));report.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(report/'irrigation.png'))
    page.evaluate("state.player={x:22,y:12};player.reset(state);player.direction='left';centerPlayer();updateActionButton()")
    page.locator('#hotbar [data-item="axe"]').tap()
    page.tap('#actionButton');page.wait_for_function("!state.irrigation['21,12']&&state.inventory.hose===35")
    assert not errors,errors
    browser.close();print('Irrigation touch, save, water and seam regression passed')
