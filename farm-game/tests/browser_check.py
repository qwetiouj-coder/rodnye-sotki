from pathlib import Path
import json
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    version=json.loads(Path('package.json').read_text())['version']
    report=Path(os.environ.get('BROWSER_REPORT','browser-report'))
    report.mkdir(parents=True,exist_ok=True)
    html=Path(f'builds/farm_F1_v{version}.html').read_text()
    shim='<script>const testStorage=new Map();Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStorage.get(k)||null,setItem:(k,v)=>testStorage.set(k,v)}});</script>'
    page.set_content(html.replace('<head>','<head>'+shim))
    page.wait_for_function('assets.images.size === Object.keys(ART_DATA).length')
    assert page.evaluate('assets.images.size') > 0
    assert page.evaluate('Object.values(ART_DATA).every(v=>v.startsWith("data:image/png;base64,"))')
    page.screenshot(path=str(report/'preview.png'))
    # Exercise all four seasonal asset sets; this is temporary test state only.
    for day in (29,57,85,1):
        page.evaluate('(day)=>{state.day=day;updateHUD()}',day)
        page.wait_for_timeout(80)
        assert not errors,errors
    assert page.locator('#energy').inner_text()=='100/100', errors
    def tap_tile(x,y):
        pos=page.evaluate('''([x,y])=>{const r=canvas.getBoundingClientRect();return [r.left+((x*64+32-camera.x)*camera.zoom+camera.w/2)*r.width/camera.w,r.top+((y*64+32-camera.y)*camera.zoom+camera.h/2)*r.height/camera.h]}''',[x,y])
        page.touchscreen.tap(*pos)
        page.wait_for_function("!player.pending && !player.moving")
    def new_day():
        tap_tile(8,4);page.locator('#dayDialog').wait_for(state='visible');page.locator('#confirmDay').tap();assert page.evaluate('state.player.x===8 && state.player.y===5')
    tap_tile(6,7);assert page.evaluate('state.player.x===6 && state.player.y===7 && state.energy===100')
    page.locator('[data-tool=hoe]').tap();tap_tile(7,7)
    assert page.locator('#energy').inner_text()=='98/100'
    page.locator('[data-tool=seed]').tap();page.locator('#seedList button').first.tap();tap_tile(7,7)
    assert page.locator('#seeds').inner_text()=='9'
    page.locator('[data-tool=wateringCan]').tap()
    for i in range(3):
        if i: page.locator('[data-tool=wateringCan]').tap()
        tap_tile(7,7);new_day()
    page.screenshot(path=str(report/'harvest.png'))
    page.locator('[data-tool=harvest]').tap();tap_tile(7,7)
    assert page.evaluate('state.inventory.wheat')==1
    tap_tile(9,6);page.locator('#shippingDialog').wait_for(state='visible')
    assert page.locator('#shipFrom').inner_text().find('Пшеница')>=0
    # Drag one unit using mouse pointer; button fallback also checked.
    a=page.locator('#shipFrom .dragHandle').bounding_box();z=page.locator('#shipBox').bounding_box()
    page.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2);page.mouse.down();page.mouse.move(z['x']+z['width']/2,z['y']+z['height']/2,steps=8);page.mouse.up()
    assert page.locator('#shipTotal').inner_text()=='15'
    page.get_by_role('button',name='Вернуть',exact=True).tap();assert page.locator('#shipTotal').inner_text()=='0'
    page.get_by_role('button',name='В ларь',exact=True).tap();assert page.locator('#shipTotal').inner_text()=='15'
    page.locator('#closeShipping').tap();new_day();assert page.locator('#coins').inner_text()=='115'
    page.locator('#inventoryToggle').tap();page.locator('#shopToggle').tap();page.locator('#shopList .tradeRow').nth(1).get_by_role('button',name='Купить').tap();assert page.locator('#shopCoins').inner_text()=='107';page.locator('#closeShop').tap()
    page.locator('#inventoryToggle').tap();page.locator('#saveToggle').tap();page.locator('#exportSave').tap();code=page.locator('#saveText').input_value();assert '"version":5' in code;page.locator('#importSave').tap();assert 'восстановлен' in page.locator('#backupStatus').inner_text();page.locator('#closeSave').tap()
    saved=page.evaluate('testStorage.get(SAVE_KEY)');assert '"day":5' in saved and '"coins":107' in saved
    assert page.evaluate('state.day===5')
    page.locator('#inventoryToggle').tap();page.locator('#viewToggle').tap();page.locator('#grid').tap();assert page.locator('#grid').get_attribute('aria-pressed')=='true';page.locator('#grid').tap();page.locator('#closeView').tap()
    assert not errors,errors
    page.screenshot(path=str(report/'test.png'))
    print('Browser: Embedded PNG loaded, all seasonal sets rendered; touch farming, day cycle, drag shipment, return, payout, seed purchase, backup roundtrip passed')
    browser.close()
