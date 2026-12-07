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
    def layout(w,h):
        page.set_viewport_size({'width':w,'height':h});page.wait_for_timeout(120)
        result=page.evaluate('''()=>{const r=id=>document.querySelector(id).getBoundingClientRect(),game=r('#game'),energy=r('.energyPanel'),cal=r('.calendarPanel'),bag=r('#inventoryToggle'),money=r('.moneyPanel'),hp=r('.healthPanel'),slots=[...document.querySelectorAll('footer nav button')].map(e=>e.getBoundingClientRect()),stick=r('#moveStick'),action=r('#actionButton');const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;return {square:slots.length===6&&slots.every(a=>Math.abs(a.width-a.height)<.1),center:Math.abs((cal.left+cal.right-game.left-game.right)/2)<1,energy:energy.left-game.left<12,bag:game.right-bag.right<12,money:money.top>=bag.bottom&&Math.abs(money.right-bag.right)<1,hp:hp.top>=energy.bottom&&hp.top-energy.bottom<=6&&Math.abs(hp.left-energy.left)<1&&Math.abs(hp.width-energy.width)<1&&energy.width<=116.1&&hp.bottom<game.top+68,clean:document.getElementById("status").hidden,controls:slots.every(a=>!overlap(a,stick)&&!overlap(a,action)),inside:slots.every(a=>a.left>=game.left&&a.right<=game.right),text:document.getElementById('hp').textContent==='100/100'};}''')
        assert all(result.values()),(w,h,result)
        page.screenshot(path=str(report/f'hud-{w}x{h}.png'))
    for w,h in [(844,390),(568,320),(390,844),(320,568)]:layout(w,h)
    page.set_viewport_size({'width':844,'height':390});page.wait_for_timeout(120)
    print('HUD: 4 viewport sizes, centered calendar, edge-aligned energy and inventory, 6 exact square slots, HP below energy, compact meters, no permanent hint, no overlap')
    page.evaluate("status('Проверка')");assert page.locator('#status').is_hidden()
    page.locator('[data-tool=axe]').tap();assert page.locator('#status').inner_text()=='Топор';page.wait_for_timeout(2400);assert page.locator('#status').is_visible();page.wait_for_function("document.getElementById('status').hidden",timeout=1500)
    page.locator('[data-tool=axe]').tap();assert page.locator('#status').is_hidden()
    page.evaluate("state.energy=72;state.hp=63;commit()");assert page.locator('#energy').inner_text()=='72/100' and page.locator('#hp').inner_text()=='63/100'
    page.evaluate("state.energy=100;state.hp=100;state.awakeMs=DAY_MS;commit()")
    assert page.locator('#fatigueIcon').is_visible() and page.locator('#normalEnergyIcon').is_hidden()
    page.screenshot(path=str(report/'fatigue-hud.png'))
    page.evaluate("state.awakeMs=0;commit()")
    assert page.locator('#fatigueIcon').is_hidden() and page.locator('#normalEnergyIcon').is_visible()
    print('HUD: live twin values, transient messages hide automatically')
    for tool,kind,fixture in [('axe','tree','{object:{type:"tree",variant:1}}'),('pickaxe','rock','{object:{type:"rock",variant:1}}'),('hoe','soil','{}')]:
        page.evaluate(f'''()=>{{state=createState(7391);state.player={{x:26,y:21}};state.tileOverrides['25,21']={fixture};player.reset(state);player.direction='left';selectTool(null);centerPlayer();commit();window.fxDraws=[];window.shakeDraws=[];}}''')
        # instrument actual canvas rendering, not only model state
        page.evaluate('''()=>{if(window.fxHook)return;window.fxHook=true;const fill=ctx.fillRect.bind(ctx),rot=ctx.rotate.bind(ctx);ctx.fillRect=(...a)=>{if(['#a66c3f','#d5aa69','#704526','#92999d','#d5d9d4','#626b70','#74513a','#a47a51','#4c3527'].includes(ctx.fillStyle)&&[2,4].includes(a[2])&&a[2]===a[3])window.fxDraws.push(a);return fill(...a)};ctx.rotate=a=>{window.shakeDraws.push(a);return rot(a)}}''')
        page.locator(f'[data-tool={tool}]').tap();page.locator('#actionButton').tap()
        page.wait_for_function('player.actionTime>0');assert page.evaluate('player.effects.particles.length===0')
        page.wait_for_function('player.effects.particles.length>0');assert page.evaluate('t=>player.effects.particles.every(p=>p.tool===t)',arg=tool)
        page.wait_for_function('window.fxDraws.length>0')
        if tool=='axe':page.wait_for_function('window.shakeDraws.some(a=>Math.abs(a)>.005&&Math.abs(a)<.05)')
        page.screenshot(path=str(report/f'impact-{tool}.png'))
        page.wait_for_function('player.actionTime===0&&player.effects.particles.length===0&&player.effects.shakes.size===0')
        print(f'{tool}: real touch, contact-time particle spawn, actual canvas pixels, expiry')
    # Final hit does not leave a standing shake or duplicate reward.
    page.evaluate('''()=>{state=createState(7391);state.player={x:26,y:21};state.tileOverrides['25,21']={object:{type:"tree",variant:1},hits:7};player.reset(state);player.direction='left';selectTool(null);centerPlayer();commit()}''')
    page.locator('[data-tool=axe]').tap();page.locator('#actionButton').tap();page.wait_for_function('player.falls.length===1&&player.effects.particles.length>0');assert page.evaluate('player.effects.shakes.size===0&&state.inventory.wood===0&&state.drops[0].count===3')
    page.wait_for_function('player.falls.length===0&&player.effects.particles.length===0')
    page.evaluate('state=createState(7391);player.reset(state);state.hp=63;commit()');assert page.locator('#hp').inner_text()=='63/100';assert page.evaluate('deserializeState(testStorage.get(SAVE_KEY)).hp===63')
    page.locator('#inventoryToggle').tap();assert page.locator('#inventoryDialog').is_visible();page.locator('#closeInventory').tap()
    assert not errors,errors
    print('Final hit: fall + chips, no shake conflict; HP display/save, inventory touch, no JS errors')
    browser.close()
