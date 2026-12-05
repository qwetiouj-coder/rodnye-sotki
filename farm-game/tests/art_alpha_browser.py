from pathlib import Path
import json
import os
from playwright.sync_api import sync_playwright

version=json.loads(Path('package.json').read_text())['version']
report=Path(os.environ.get('BROWSER_REPORT','browser-report'))
report.mkdir(parents=True,exist_ok=True)
lock=json.loads(Path('builds/art-verification.json').read_text())['assets']
html=Path(f'builds/farm_F1_v{version}.html').read_text()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1)
    shim='<script>const testStorage=new Map();Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStorage.get(k)||null,setItem:(k,v)=>testStorage.set(k,v)}});</script>'
    page.set_content(html.replace('<head>','<head>'+shim))
    page.wait_for_function('assets.images.size === Object.keys(ART_DATA).length')
    result=page.evaluate("""() => {
      const out={};
      for(const [key,img] of assets.images){
        const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
        const g=c.getContext('2d');g.drawImage(img,0,0);
        const rgba=g.getImageData(0,0,c.width,c.height).data;
        let transparent=0,partial=0,opaque=0;
        for(let i=3;i<rgba.length;i+=4){if(rgba[i]===0)transparent++;else if(rgba[i]===255)opaque++;else partial++;}
        out[key]={width:c.width,height:c.height,transparent,partial,opaque};
      }
      return out;
    }""")
    browser.close()
errors=[]
if set(result)!=set(lock): errors.append('decoded asset inventory differs')
for key,entry in lock.items():
    if key not in result: continue
    a=result[key]
    if (a['width'],a['height'])!=(entry['width'],entry['height']): errors.append(f'{key}: decoded dimensions differ')
    if not a['opaque'] and not a['partial']: errors.append(f'{key}: completely transparent')
    policy=entry['alphaPolicy']
    if policy=='binary' and a['partial']: errors.append(f'{key}: partial alpha forbidden')
    if policy=='opaque' and (a['partial'] or a['transparent']): errors.append(f'{key}: not fully opaque')
(report/'art-alpha-report.json').write_text(json.dumps({'assets':result,'errors':errors},indent=2))
print(f'ART ALPHA: {len(result)} decoded sprites; {sum(a["partial"]>0 for a in result.values())} with partial alpha (legacy reported, approved policies enforced)')
assert not errors, '; '.join(errors)
