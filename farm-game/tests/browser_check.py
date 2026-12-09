from pathlib import Path
import json
import base64
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    version=json.loads(Path('package.json').read_text())['version']
    report=Path(os.environ.get('BROWSER_REPORT','browser-report'))
    report.mkdir(parents=True,exist_ok=True)
    html=Path(f'builds/farm_F1_v{version}.html').read_text()
    shim='<script>const testStorage=new Map();Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStorage.get(k)||null,setItem:(k,v)=>testStorage.set(k,v)}});</script>'
    page.set_content(html.replace('<head>','<head>'+shim))
    page.wait_for_function('assets.images.size === Object.keys(ART_DATA).length')
    page.evaluate('state=createState(7391);player.reset(state);centerPlayer();commit()')
    locked=json.loads(Path('art-lock.json').read_text())['assets']
    expected=sorted(Path(name).stem for name in locked)
    assert page.evaluate('Array.from(assets.images.keys()).sort()') == expected
    assert page.evaluate("""() => {
      for(const species of ['birch','spruce'])for(const season of ['spring','summer','autumn','winter']){
        const img=assets.images.get('tree_growth_'+species+'_'+season);
        if(!img||img.width!==320||img.height!==96)return false;
      }
      for(const [id,w,h] of [['tree_seed_planting',64,96],['icon_birch_catkin',32,32],['icon_spruce_cone',32,32]]){
        const img=assets.images.get(id);if(!img||img.width!==w||img.height!==h)return false;
      }
      return true;
    }""")
    assert page.evaluate("""() => {
      const s=createState(7391);s.player={...BARN_ENTRANCE};
      const barn=LANDMARKS.find(l=>l.id==='barn');if(!barn||[barn.x,barn.y,barn.w,barn.h].join(',')!=='20,8,4,3')return false;
      if(Object.keys(ART_DATA).filter(k=>k.startsWith('barn_')).sort().join(',')!=='barn_01,barn_floor_01,barn_interior_atlas,barn_shelf_02,barn_winter_01')return false;
      if(barnAction(s,'up')!=='enterBarn'||!enterBarn(s,'up'))return false;
      s.coins=777;const restored=deserializeState(serializeState(s));
      return restored.activeLocation==='barn'&&restored.coins===777&&canOccupy(restored,restored.player.x,restored.player.y)&&exitBarn(restored,'down')&&restored.activeLocation==='farm';
    }""")
    assert page.evaluate("""() => {
      const floor=assets.images.get('barn_floor_01'),atlas=assets.images.get('barn_interior_atlas');
      if(!floor||floor.width!==96||floor.height!==96||!atlas||atlas.width!==192||atlas.height!==96)return false;
      const c=document.createElement('canvas');c.width=96;c.height=96;const g=c.getContext('2d');g.drawImage(floor,0,0);const a=g.getImageData(0,0,96,96).data;
      for(let j=0;j<96;j++)for(let k=0;k<4;k++)if(a[(j*96+95)*4+k]!==a[j*96*4+k]||a[(95*96+j)*4+k]!==a[j*4+k])return false;
      const scene=document.createElement('canvas');scene.width=640;scene.height=384;const cg=scene.getContext('2d');
      const s=createState(7391);s.player={...BARN_ENTRANCE};if(!enterBarn(s,'up'))return false;const farmer=new PlayerSystem(s);
      const shelf=assets.images.get('barn_shelf_02');if(!shelf||shelf.width!==64||shelf.height!==64)return false;
      const draws=[],draw=cg.drawImage.bind(cg);cg.drawImage=(im,...args)=>{if(im===shelf)draws.push(args);return draw(im,...args);};
      if(render(cg,{x:192,y:64,w:640,h:384,zoom:1.10},s,false,assets,farmer)!==18)return false;
      if(JSON.stringify(draws)!==JSON.stringify([[0,-64,128,128],[128,-64,128,128],[256,-64,128,128]]))return false;
      for(let x=0;x<6;x++){if(walkable(s,x,0)||!walkable(s,x,1)||!walkable(s,x,2)||!findPath(s,s.player,{x,y:1}))return false;}
      window.barnInteriorPreview=scene.toDataURL();return true;
    }""")
    (report/'barn-interior-preview.png').write_bytes(base64.b64decode(page.evaluate('window.barnInteriorPreview').split(',')[1]))
    assert page.evaluate("""() => {
      const imgs=['barn_01','barn_winter_01'].map(k=>assets.images.get(k));
      if(imgs.some(im=>!im||im.width!==128||im.height!==96))return false;
      const p=imgs.map(im=>{const c=document.createElement('canvas');c.width=128;c.height=96;const g=c.getContext('2d');g.drawImage(im,0,0);return g.getImageData(0,0,128,96).data;});
      if(p.some(a=>a.some((v,i)=>i%4===3&&v!==0&&v!==255)))return false;
      if(!p[0].some((v,i)=>v!==p[1][i])||p[0].some((v,i)=>(i%4===3||i>=44*128*4)&&v!==p[1][i]))return false;
      const c=document.createElement('canvas');c.width=640;c.height=384;const g=c.getContext('2d'),draw=g.drawImage.bind(g),seen=[];
      g.drawImage=(im,...args)=>{if(imgs.includes(im))seen.push([imgs.indexOf(im),...args]);return draw(im,...args);};
      const s=createState(7391);for(const [i,day] of [1,29,57,85].entries()){s.day=day;seen.length=0;render(g,{x:22*64,y:9*64,w:640,h:384,zoom:1},s,false,assets,null);if(seen.length!==1||seen[0].join(',')!==[i===3?1:0,20*64,8*64,256,192].join(','))return false;}
      window.barnWinterPreview=c.toDataURL();return true;
    }""")
    (report/'barn-winter-preview.png').write_bytes(base64.b64decode(page.evaluate('window.barnWinterPreview').split(',')[1]))
    print('ART-10A: 128x96 seasonal pair, exact 2x scale and 4x3 Canvas draw, unchanged facade')
    assert page.evaluate("""() => {
      const tiles=Array.from({length:4},(_,i)=>assets.images.get('grass_winter_0'+(i+1)));
      if(tiles.some(im=>!im||im.width!==32||im.height!==32))return false;
      const c=document.createElement('canvas');c.width=32;c.height=32;const g=c.getContext('2d');
      const data=tiles.map(im=>{g.clearRect(0,0,32,32);g.drawImage(im,0,0);return g.getImageData(0,0,32,32).data;});
      for(const a of data)for(const b of data)for(let j=0;j<32;j++)for(let k=0;k<4;k++){
        if(a[(j*32+31)*4+k]!==b[j*32*4+k]||a[(31*32+j)*4+k]!==b[j*4+k])return false;
      }
      if(data.some(a=>a.some((v,i)=>i%4===3&&v!==255)))return false;
      const scene=document.createElement('canvas');scene.width=800;scene.height=640;const ctx2=scene.getContext('2d');
      const draw=ctx2.drawImage.bind(ctx2),seen=new Set();let mismatch=false;
      ctx2.drawImage=(im,...args)=>{if(tiles.includes(im)){seen.add(im);if(args.length!==4||tiles[winterGroundVariant(args[0]/64,args[1]/64)]!==im)mismatch=true;}return draw(im,...args);};
      const s=createState(7391);s.day=85;render(ctx2,{x:14*64,y:10*64,w:800,h:640,zoom:1.10},s,false,assets,null);
      window.winterGroundPreview=scene.toDataURL();return !mismatch&&seen.size===4;
    }""")
    (report/'winter-ground-preview.png').write_bytes(base64.b64decode(page.evaluate('window.winterGroundPreview').split(',')[1]))
    print('ART-01 winter: 32 exact edge joins, opaque tiles, four deterministic variants on actual Canvas')
    assert page.evaluate("['spring','summer','autumn','winter'].every(s=>{const i=assets.images.get('path_'+s+'_atlas');return i?.naturalWidth===256&&i?.naturalHeight===96;})")
    assert page.evaluate("""() => {
      const sample=createState(7391);if(devSample(sample)!==6*Object.keys(CROPS).length)return false;
      const surface=document.createElement('canvas');surface.width=640;surface.height=512;
      const g=surface.getContext('2d'),original=g.drawImage.bind(g),seen=Object.fromEntries(Object.keys(CROPS).map(type=>[type,[]]));
      for(const type of Object.keys(seen)){
        const img=assets.images.get(type+'_growth_6x32');if(!img||img.width!==192||img.height!==32)return false;
      }
      g.drawImage=(...args)=>{for(const type of Object.keys(seen)){if(args[0]===assets.images.get(type+'_growth_6x32')&&args[3]===32&&args[4]===32)seen[type].push(args[1]);}return original(...args);};
      render(g,{x:27*64,y:20*64,w:640,h:512,zoom:1},sample,false,assets,null);
      return Object.values(seen).every(v=>v.sort((a,b)=>a-b).join(',')==='0,32,64,96,128,160');
    }""")
    print('ART-09: actual Canvas crop atlas draw for all thirty frames')
    assert page.evaluate("""() => {
      for (const season of ['spring','summer','autumn','winter']) {
        for (let i=1;i<=3;i++) {
          const image=assets.images.get('tree_'+season+'_0'+i);
          if(!image || image.width!==64 || image.height!==96)return false;
          const c=document.createElement('canvas');c.width=64;c.height=96;
          const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
          const pixels=ctx.getImageData(0,0,64,96).data;
          const alpha=(x,y)=>pixels[(y*64+x)*4+3];
          for(let x=0;x<64;x++)if(alpha(x,0)||alpha(x,95))return false;
          for(let y=0;y<96;y++)if(alpha(0,y)||alpha(63,y))return false;
          if(!alpha(32,86) && !alpha(31,85) && !alpha(33,85))return false;
          for(let k=3;k<pixels.length;k+=4)if(pixels[k]!==0&&pixels[k]!==255)return false;
        }
      }return true;
    }""")
    print('ART-02: 12 tree textures, dimensions, alpha and anchors verified')
    assert page.evaluate("""() => {
      const expected=[[8,19,23,27],[6,13,27,27],[2,7,30,27]];
      for(let i=1;i<=3;i++){
        const image=assets.images.get('rock_0'+i);
        if(!image || image.width!==32 || image.height!==32)return false;
        const c=document.createElement('canvas');c.width=32;c.height=32;
        const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
        const pixels=ctx.getImageData(0,0,32,32).data;
        const alpha=(x,y)=>pixels[(y*32+x)*4+3];
        let minX=32,minY=32,maxX=0,maxY=0;
        for(let y=0;y<32;y++)for(let x=0;x<32;x++){
          const a=alpha(x,y);
          if(a!==0&&a!==255)return false;
          if(a){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x+1);maxY=Math.max(maxY,y+1);}
        }
        if(JSON.stringify([minX,minY,maxX,maxY])!==JSON.stringify(expected[i-1])||!alpha(16,26))return false;
      }
      return true;
    }""")
    print('ART-02B: 3 rock textures, transparent borders, relative sizes and anchors verified')
    assert page.evaluate("""() => {
      for(const season of ['spring','summer','autumn','winter']){
        for(let i=1;i<=4;i++){
          const image=assets.images.get('decor_'+season+'_0'+i);
          if(!image || image.width!==32 || image.height!==32)return false;
          const c=document.createElement('canvas');c.width=32;c.height=32;
          const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
          const pixels=ctx.getImageData(0,0,32,32).data;
          let minX=32,minY=32,maxX=0,maxY=0,count=0;
          const colors=new Set();
          for(let y=0;y<32;y++)for(let x=0;x<32;x++){
            const k=(y*32+x)*4,a=pixels[k+3];
            if(a!==0&&a!==255)return false;
            if(a){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x+1);maxY=Math.max(maxY,y+1);count++;colors.add(pixels[k]*65536+pixels[k+1]*256+pixels[k+2]);}
          }
          if(minX<8||maxX>24||minY<13||maxY!==26||count<20||colors.size>15)return false;
        }
      }
      return true;
    }""")
    print('ART-02C: 16 seasonal decorations, dimensions, transparency, bounds and palette verified')
    assert page.evaluate("""() => {
      const c=document.createElement('canvas');c.width=32;c.height=48;
      const ctx=c.getContext('2d');
      for(const d of ['down','left','right','up']){
        const frames=[];
        for(let i=0;i<3;i++){
          const img=assets.images.get('player_'+d+'_'+i);
          if(!img||img.width!==32||img.height!==48)return false;
          ctx.clearRect(0,0,32,48);ctx.drawImage(img,0,0);
          const pixels=ctx.getImageData(0,0,32,48).data;
          let top=48,bottom=0,minX=32,maxX=0;
          for(let y=0;y<48;y++)for(let x=0;x<32;x++){
            const a=pixels[(y*32+x)*4+3];
            if(a!==0&&a!==255)return false;
            if(a){top=Math.min(top,y);bottom=Math.max(bottom,y);minX=Math.min(minX,x);maxX=Math.max(maxX,x);}
          }
          if(top!==7||bottom!==42||minX<4||maxX>27)return false;
          frames.push(Array.from(pixels));
        }
        if(JSON.stringify(frames[1])===JSON.stringify(frames[2]))return false;
        for(let i=1;i<3;i++)if(JSON.stringify(frames[0].slice(0,22*32*4))!==JSON.stringify(frames[i].slice(0,22*32*4)))return false;
        const seen=[];
        const fake={draw(ctx,id,x,y,w,h){seen.push([id,x,y,w,h]);return true;}};
        for(let k=0;k<4;k++)drawPlayer(ctx,{x:2,y:3,direction:d,phase:(k+.25)*Math.PI,moving:true,actionTime:0},fake);
        drawPlayer(ctx,{x:2,y:3,direction:d,phase:0,moving:false,actionTime:0},fake);
        if(seen.map(a=>a[0]).join(',')!==[1,0,2,0,0].map(i=>'player_'+d+'_'+i).join(','))return false;
        if(!seen.every(a=>a[1]===128&&a[2]===148&&a[3]===64&&a[4]===96))return false;
      }
      return true;
    }""")
    print('ART-03A: 12 farmer frames, stable head and feet, 4 directional walk cycles verified')
    assert page.evaluate("""() => {
      const img=assets.images.get('axe_sheet');if(!img||img.width!==144||img.height!==256)return false;
      const c=document.createElement('canvas');c.width=48;c.height=64;const g=c.getContext('2d');
      const frames=new Set();
      for(let y=0;y<4;y++)for(let x=0;x<3;x++){
        g.clearRect(0,0,48,64);g.drawImage(img,x*48,y*64,48,64,0,0,48,64);
        const a=g.getImageData(0,0,48,64).data;let count=0;
        for(let j=0;j<64;j++)for(let i=0;i<48;i++){const alpha=a[(j*48+i)*4+3];if(alpha!==0&&alpha!==255)return false;if(alpha){if(i===0||i===47||j===0||j===63)return false;count++;}}
        if(count<400||count>1200)return false;frames.add(c.toDataURL());
      }
      if(frames.size!==12)return false;
      const draws=[];
      for(const d of ['down','left','right','up'])for(const actionTime of [.6,.3,.1])drawPlayer({drawImage(...a){draws.push(a.slice(1));}},{x:2,y:3,direction:d,actionTool:'axe',actionTime,moving:false},assets);
      return draws.length===12&&draws.every((a,i)=>a.join(',')===[i%3*48,Math.floor(i/3)*64,48,64,112,134,96,128].join(','));
    }""")
    print('ART-03B: axe sheet 12 poses and anchored directional playback verified')
    assert page.evaluate("""() => {
      const s=createState(7391),p=new PlayerSystem(s);
      let target;
      for(let y=0;y<24&&!target;y++)for(let x=0;x<24;x++)if(tileAt(s,x,y).object?.type==='tree'){target={x,y};break;}
      if(!target||!applyTool(s,'axe',target.x,target.y,true).ok)return false;
      p.animate('axe',()=>applyTool(s,'axe',target.x,target.y));p.update(.31);
      if(!tileAt(s,target.x,target.y).object||s.energy!==100)return false;
      p.update(.02);p.update(1);
      if(tileAt(s,target.x,target.y).hits!==1||s.inventory.wood!==0)return false;for(let i=1;i<8;i++)if(!applyTool(s,'axe',target.x,target.y).ok)return false;return !tileAt(s,target.x,target.y).object&&s.energy===95&&s.inventory.wood===0&&s.drops.some(d=>d.id==='wood'&&d.count===3);
    }""")
    print('ART-03B: tree remains until axe impact; one reward verified')
    assert page.evaluate("""() => {
      const img=assets.images.get('pickaxe_sheet');if(!img||img.width!==144||img.height!==256)return false;
      const c=document.createElement('canvas');c.width=48;c.height=64;const g=c.getContext('2d');
      const frames=new Set();
      for(let y=0;y<4;y++)for(let x=0;x<3;x++){
        g.clearRect(0,0,48,64);g.drawImage(img,x*48,y*64,48,64,0,0,48,64);
        const a=g.getImageData(0,0,48,64).data;let count=0;
        for(let j=0;j<64;j++)for(let i=0;i<48;i++){const alpha=a[(j*48+i)*4+3];if(alpha!==0&&alpha!==255)return false;if(alpha){if(i===0||i===47||j===0||j===63)return false;count++;}}
        if(count<400||count>1200)return false;frames.add(c.toDataURL());
      }
      if(frames.size!==12)return false;
      const draws=[];
      for(const d of ['down','left','right','up'])for(const actionTime of [.6,.3,.1])drawPlayer({drawImage(...a){draws.push(a.slice(1));}},{x:2,y:3,direction:d,actionTool:'pickaxe',actionTime,moving:false},assets);
      return draws.length===12&&draws.every((a,i)=>a.join(',')===[i%3*48,Math.floor(i/3)*64,48,64,112,134,96,128].join(','));
    }""")
    print('ART-03B: pickaxe sheet 12 poses and anchored directional playback verified')
    assert page.evaluate("""() => {
      const s=createState(7391),p=new PlayerSystem(s);
      let target;
      for(let y=0;y<24&&!target;y++)for(let x=0;x<24;x++)if(tileAt(s,x,y).object?.type==='rock'){target={x,y};break;}
      if(!target||!applyTool(s,'pickaxe',target.x,target.y,true).ok)return false;
      p.animate('pickaxe',()=>applyTool(s,'pickaxe',target.x,target.y));p.update(.31);
      if(!tileAt(s,target.x,target.y).object||s.energy!==100)return false;
      p.update(.02);p.update(1);
      if(tileAt(s,target.x,target.y).hits!==1||s.inventory.stone!==0)return false;for(let i=1;i<4;i++)if(!applyTool(s,'pickaxe',target.x,target.y).ok)return false;return !tileAt(s,target.x,target.y).object&&s.energy===95&&s.inventory.stone===0&&s.drops.some(d=>d.id==='stone'&&d.count===3);
    }""")
    print('ART-03B: rock remains until pickaxe impact; one reward verified')
    assert page.evaluate("""() => {
      const img=assets.images.get('hoe_sheet');if(!img||img.width!==144||img.height!==256)return false;
      const c=document.createElement('canvas');c.width=48;c.height=64;const g=c.getContext('2d');
      const frames=new Set();
      for(let y=0;y<4;y++)for(let x=0;x<3;x++){
        g.clearRect(0,0,48,64);g.drawImage(img,x*48,y*64,48,64,0,0,48,64);
        const a=g.getImageData(0,0,48,64).data;let count=0;
        for(let j=0;j<64;j++)for(let i=0;i<48;i++){const alpha=a[(j*48+i)*4+3];if(alpha!==0&&alpha!==255)return false;if(alpha){if(i===0||i===47||j===0||j===63)return false;count++;}}
        if(count<400||count>1200)return false;frames.add(c.toDataURL());
      }
      if(frames.size!==12)return false;
      const draws=[];
      for(const d of ['down','left','right','up'])for(const actionTime of [.6,.3,.1])drawPlayer({drawImage(...a){draws.push(a.slice(1));}},{x:2,y:3,direction:d,actionTool:'hoe',actionTime,moving:false},assets);
      return draws.length===12&&draws.every((a,i)=>a.join(',')===[i%3*48,Math.floor(i/3)*64,48,64,112,134,96,128].join(','));
    }""")
    print('ART-03B: hoe sheet 12 poses and anchored directional playback verified')
    assert page.evaluate("""() => {
      const s=createState(7391),p=new PlayerSystem(s),x=25,y=20;
      if(!applyTool(s,'hoe',x,y,true).ok)return false;
      p.animate('hoe',()=>applyTool(s,'hoe',x,y));p.update(.31);
      if(tileAt(s,x,y).soil==='tilled'||s.energy!==100)return false;
      p.update(.02);p.update(1);
      return tileAt(s,x,y).soil==='tilled'&&s.energy===98&&s.skills.farming.xp===2;
    }""")
    print('ART-03B: soil remains untouched until hoe impact; one reward verified')
    assert page.evaluate("""() => {
      const img=assets.images.get('watering_can_sheet');if(!img||img.width!==144||img.height!==256)return false;
      const c=document.createElement('canvas');c.width=48;c.height=64;const g=c.getContext('2d');
      const frames=new Set(),poses=[];
      for(let y=0;y<4;y++)for(let x=0;x<3;x++){
        g.clearRect(0,0,48,64);g.drawImage(img,x*48,y*64,48,64,0,0,48,64);
        const a=g.getImageData(0,0,48,64).data;let count=0;
        for(let j=0;j<64;j++)for(let i=0;i<48;i++){const alpha=a[(j*48+i)*4+3];if(alpha!==0&&alpha!==255)return false;if(alpha){if(i===0||i===47||j===0||j===63)return false;count++;}}
        if(count<400||count>1200)return false;const pose=c.toDataURL();frames.add(pose);poses.push(pose);
      }
      if(frames.size<8)return false;for(let row=0;row<4;row++)if(poses[row*3+1]===poses[row*3]||poses[row*3+1]===poses[row*3+2])return false;
      const draws=[],drops=[];
      for(const d of ['down','left','right','up'])for(const actionTime of [.6,.3,.1])drawPlayer({drawImage(...a){draws.push(a.slice(1));},save(){},restore(){},fillRect(...a){drops.push(a);}},{x:2,y:3,direction:d,actionTool:'wateringCan',actionTime,moving:false},assets);
      return drops.length===24&&draws.length===12&&draws.every((a,i)=>a.join(',')===[i%3*48,Math.floor(i/3)*64,48,64,112,134,96,128].join(','));
    }""")
    print('ART-03B: watering can sheet 12 poses and anchored directional playback verified')
    assert page.evaluate("""() => {
      const s=createState(7391),p=new PlayerSystem(s),x=25,y=20;
      if(!applyTool(s,'hoe',x,y).ok||!applyTool(s,'wateringCan',x,y,true).ok)return false;
      p.animate('wateringCan',()=>applyTool(s,'wateringCan',x,y));p.update(.31);
      if(tileAt(s,x,y).watered||s.energy!==98)return false;
      p.update(.02);p.update(1);
      return tileAt(s,x,y).watered&&s.energy===97&&s.skills.watering.xp===2;
    }""")
    print('ART-03B: soil remains dry until watering phase; one reward verified')
    assert page.evaluate("""() => {
      for(const [d,dx,dy] of [['down',0,1],['left',-1,0],['right',1,0],['up',0,-1]]){
        const p={direction:d,actionTime:.3},drops=[];
        drawWaterSpray({save(){},restore(){},fillRect(x,y,w,h){drops.push([x,y,w,h]);}},p,160,232);
        if(drops.length!==6||!drops.every(a=>a[2]===2&&a[3]===4))return false;
        const tx=160+64*dx,ty=224+64*dy;
        if(!drops.some(([x,y])=>Math.hypot(x-tx,y-ty)<22))return false;
      }return true;
    }""")
    print('ART-03B: water particles reach adjacent tile in all directions')
    assert page.evaluate("""() => {
      const img=assets.images.get('harvest_sheet');if(!img||img.width!==144||img.height!==256)return false;
      const c=document.createElement('canvas');c.width=48;c.height=64;const g=c.getContext('2d');
      const frames=new Set(),poses=[];
      for(let y=0;y<4;y++)for(let x=0;x<3;x++){
        g.clearRect(0,0,48,64);g.drawImage(img,x*48,y*64,48,64,0,0,48,64);
        const a=g.getImageData(0,0,48,64).data;let count=0;
        for(let j=0;j<64;j++)for(let i=0;i<48;i++){const alpha=a[(j*48+i)*4+3];if(alpha!==0&&alpha!==255)return false;if(alpha){if(i===0||i===47||j===0||j===63)return false;count++;}}
        if(count<250||count>1200)return false;const pose=c.toDataURL();frames.add(pose);poses.push(pose);
      }
      if(frames.size<8)return false;for(let row=0;row<4;row++)if(poses[row*3+1]===poses[row*3]||poses[row*3+1]===poses[row*3+2])return false;
      const draws=[];
      for(const d of ['down','left','right','up'])for(const actionTime of [.6,.3,.1])drawPlayer({drawImage(...a){draws.push(a.slice(1));}},{x:2,y:3,direction:d,actionTool:'harvest',actionTime,moving:false},assets);
      return draws.length===12&&draws.every((a,i)=>a.join(',')===[i%3*48,Math.floor(i/3)*64,48,64,112,134,96,128].join(','));
    }""")
    print('ART-03B: harvest sheet 12 poses and anchored directional playback verified')
    assert page.evaluate("""() => {
      const s=createState(7391),p=new PlayerSystem(s),x=25,y=20;
      s.tileOverrides['25,20']={soil:'tilled',crop:{type:'wheat',growthDays:3,rotten:false}};
      if(!applyTool(s,'harvest',x,y,true).ok)return false;
      p.animate('harvest',()=>applyTool(s,'harvest',x,y));p.update(.31);
      if(!tileAt(s,x,y).crop||s.energy!==100||s.inventory.wheat!==0)return false;
      p.update(.02);p.update(1);
      return !tileAt(s,x,y).crop&&s.energy===99&&s.inventory.wheat===1&&s.skills.farming.xp===10;
    }""")
    print('ART-03B: crop remains until picking phase; one reward verified')
    sheet=page.evaluate("""() => {
      const c=document.createElement('canvas');c.width=96;c.height=192;
      const ctx=c.getContext('2d');
      ['down','left','right','up'].forEach((d,y)=>{for(let x=0;x<3;x++)ctx.drawImage(assets.images.get('player_'+d+'_'+x),x*32,y*48);});
      return c.toDataURL('image/png').split(',')[1];
    }""")
    (report/'farmer_walk_sheet.png').write_bytes(base64.b64decode(sheet))
    assert page.evaluate("""() => {
      const c=document.createElement('canvas');c.width=390;c.height=500;
      const draws=[];
      render(c.getContext('2d'),{x:12*64,y:12*64,w:1536,h:1536,zoom:1},state,false,{draw(ctx,id,x,y,w,h){if(id.startsWith('tree_'))draws.push([x,y,w,h]);return true;}},null);
      return draws.length>0 && draws.every(([x,y,w,h])=>w===192&&h===288&&(x+96-32)%64===0&&(y+258-38)%64===0);
    }""")
    print('ART-02: tree render scale 3x and fixed world anchors verified')
    assert page.evaluate('Object.values(ART_DATA).every(v=>v.startsWith("data:image/png;base64,"))')
    page.screenshot(path=str(report/'preview.png'))
    # ART-04A: two distinct house images, shared base in three seasons.
    assert page.evaluate("""() => {
      const keys=['spring','summer','autumn','winter'].map(s=>'house_'+s);
      if(!keys.slice(0,3).every(k=>ART_DATA[k]===ART_DATA[keys[0]])||ART_DATA[keys[0]]===ART_DATA[keys[3]])return false;
      const c=document.createElement('canvas');c.width=192;c.height=160;
      const g=c.getContext('2d');
      for(const key of keys){
        const winter=key==='house_winter',w=winter?96:192,h=winter?96:160;const img=assets.images.get(key);if(!img||img.width!==w||img.height!==h)return false;
        g.clearRect(0,0,192,160);g.drawImage(img,0,0);
        const a=g.getImageData(0,0,w,h).data;
        let x0=w,y0=h,x1=-1,y1=-1;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const alpha=a[(y*w+x)*4+3];if(alpha!==0&&alpha!==255)return false;
          if(alpha){x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);}
        }
        if([x0,y0,x1,y1].join(',')!==(winter?'8,17,87,86':'7,11,183,149'))return false;
      }
      const s=createState(7391);
      const world=document.createElement('canvas');world.width=1792;world.height=1792;
      for(const [i,day] of [1,29,57,85].entries()){
        s.day=day;const calls=[];
        render(world.getContext('2d'),{x:896,y:896,w:1792,h:1792,zoom:1},s,false,{draw(ctx,id,x,y,w,h){if(id.startsWith('house_'))calls.push([id,x,y,w,h]);return true;}},null);
        if(calls.length!==1||calls[0][0]!==keys[i])return false;
        const [id,x,y,w,h]=calls[0];
        if(x!==800||y!==(i===3?538:586)||w!==384||h!==(i===3?384:320))return false;
        for(let xx=13;xx<=17;xx++)for(let yy=11;yy<=13;yy++)if(tileAt(s,xx,yy).landmark?.id!=='home'||walkable(s,xx,yy))return false;
        for(let yy=11;yy<=13;yy++)if(tileAt(s,18,yy).landmark!==null)return false;
      }
      const calls=[];
      render(world.getContext('2d'),{x:832,y:768,w:160,h:160,zoom:1},s,false,{draw(ctx,id,x,y,w,h){if(id.startsWith('house_'))calls.push(id);return true;}},null);
      return calls.length===1;
    }""")
    print('ART-04A: 5x3 v2 sprite at 2x, legacy winter at 4x, alpha, anchors and collision verified')
    # ART-04B: approved seasonal well pair, unchanged footprint and anchor.
    assert page.evaluate("""() => {
      const keys=['well_01','well_winter_01'];
      if(ART_DATA[keys[0]]===ART_DATA[keys[1]])return false;
      const c=document.createElement('canvas');c.width=72;c.height=80;
      const g=c.getContext('2d');
      for(const [i,key] of keys.entries()){
        const img=assets.images.get(key);
        if(!img||img.width!==72||img.height!==80)return false;
        g.clearRect(0,0,72,80);g.drawImage(img,0,0);
        const a=g.getImageData(0,0,72,80).data;
        let x0=72,y0=80,x1=-1,y1=-1;
        for(let y=0;y<80;y++)for(let x=0;x<72;x++){
          const alpha=a[(y*72+x)*4+3];if(alpha!==0&&alpha!==255)return false;
          if(alpha){x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);}
        }
        if([x0,y0,x1,y1].join(',')!==(i?'4,16,67,73':'4,23,67,73'))return false;
      }
      const s=createState(7391);
      for(const day of [1,28,29,57,84,85,112,113]){
        s.day=day;const calls=[];
        render(g,{x:896,y:896,w:1792,h:1792,zoom:1},s,false,{draw(ctx,id,...args){if(keys.includes(id))calls.push([id,...args]);return true;}},null);
        const expected=day>=85&&day<=112?'well_winter_01':'well_01';
        if(calls.length!==1||calls[0].join(',')!==expected+',1208,738,144,160')return false;
        for(let x=19;x<=20;x++)for(let y=12;y<=13;y++)if(tileAt(s,x,y).landmark?.id!=='well'||walkable(s,x,y)||applyTool(s,'hoe',x,y).ok)return false;
      }
      return true;
    }""")
    print('ART-04B: seasonal well PNGs, winter transitions, fixed scale and four blocked tiles verified')
    # ART-05: pixel-contour soil autotiling using the original PNGs.
    assert page.evaluate("""() => {
      const dry=assets.images.get('soil_dry'),wet=assets.images.get('soil_wet');
      const pixel=(c,x,y)=>c.getContext('2d').getImageData(x,y,1,1).data;
      const isolated=soilTexture(dry,0,0),other=soilTexture(wet,0,0);
      if(soilTexture(dry,0,0)!==isolated)return false;
      const a=isolated.getContext('2d').getImageData(0,0,32,32).data;
      const b=other.getContext('2d').getImageData(0,0,32,32).data;
      let count=0;for(let i=3;i<a.length;i+=4){if(a[i]!==b[i]||(a[i]!==0&&a[i]!==255))return false;count+=a[i]>0;}
      if(count<550||count>900||pixel(isolated,0,0)[3]||!pixel(isolated,16,16)[3])return false;
      const l=soilTexture(dry,2,0),r=soilTexture(wet,8,3);
      for(let y=0;y<32;y++)if(pixel(l,31,y)[3]!==pixel(r,0,y)[3])return false;
      if(!pixel(l,31,16)[3]||!pixel(r,0,16)[3])return false;
      if(pixel(soilTexture(dry,6,0),31,31)[3]||!pixel(soilTexture(dry,38,0),31,31)[3])return false;
      const s=createState(7391);for(const [x,y] of [[25,20],[26,20],[25,21],[26,21],[27,21],[28,20]])if(!applyTool(s,'hoe',x,y).ok)return false;
      applyTool(s,'wateringCan',26,20);applyTool(s,'wateringCan',27,21);
      const c=document.createElement('canvas');c.width=640;c.height=480;
      const g=c.getContext('2d');let drawn=0,original=g.drawImage.bind(g);
      g.drawImage=(img,...args)=>{if(img instanceof HTMLCanvasElement&&img.width===32&&img.height===32)drawn++;return original(img,...args);};
      render(g,{x:27*64,y:21*64,w:640,h:480,zoom:1},s,false,assets,null);
      if(drawn!==6)return false;
      window.soilPreview=c.toDataURL();return true;
    }""")
    (report/'soil-autotile.png').write_bytes(base64.b64decode(page.evaluate('window.soilPreview').split(',')[1]))
    print('ART-05: original soil pixels, irregular outlines, joined dry/wet edges, inner corners, cached rendering and map comparison verified')
    # ART-05B: nine actual painted chernozem positions, dry and wet.
    assert page.evaluate("""() => {
      const dry=assets.images.get('soil_chernozem_dry'),wet=assets.images.get('soil_chernozem_wet');
      if(!dry||!wet||dry.width!==96||dry.height!==96||wet.width!==96||wet.height!==96)return false;
      // Keep dry chernozem readable; wet is darker, but not near-black.
      const tone=document.createElement('canvas');tone.width=tone.height=96;
      const tg=tone.getContext('2d'),means=[];
      for(const img of [dry,wet]){
        tg.clearRect(0,0,96,96);tg.drawImage(img,0,0);
        const data=tg.getImageData(0,0,96,96).data;
        let sum=0,count=0;
        for(let i=0;i<data.length;i+=4)if(data[i+3]){sum+=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];count++;}
        means.push(sum/count);
      }
      if(means[0]<50||means[0]>67||means[1]<40||means[0]-means[1]<8)return false;
      const masks=[6,14,12,7,15,13,3,11,9],samples=new Set();
      const p=(c,x,y)=>Array.from(c.getContext('2d').getImageData(x,y,1,1).data);
      for(const m of masks){
        const d=soilAtlasTexture(dry,m,0),w=soilAtlasTexture(wet,m,0);
        if(soilAtlasTexture(dry,m,0)!==d)return false;
        samples.add(d.toDataURL());
        const a=d.getContext('2d').getImageData(0,0,32,32).data,b=w.getContext('2d').getImageData(0,0,32,32).data;
        let sd=0,sw=0;for(let i=0;i<a.length;i+=4){if(a[i+3]!==b[i+3]||a[i+3]!==0&&a[i+3]!==255)return false;if(a[i+3]){sd+=a[i]+a[i+1]+a[i+2];sw+=b[i]+b[i+1]+b[i+2];}}
        if(sw>=sd)return false;
      }
      if(samples.size!==9)return false;
      for(let y=4;y<28;y++)if(p(soilAtlasTexture(dry,2,0),31,y).join()!==p(soilAtlasTexture(dry,8,1),0,y).join())return false;
      for(let x=4;x<28;x++)if(p(soilAtlasTexture(dry,4,2),x,31).join()!==p(soilAtlasTexture(dry,1,3),x,0).join())return false;
      if(p(soilAtlasTexture(dry,0,0),0,0)[3]||!p(soilAtlasTexture(dry,0,0),16,16)[3])return false;
      if(p(soilAtlasTexture(dry,6,0),31,31)[3]||!p(soilAtlasTexture(dry,38,0),31,31)[3])return false;
      const s=createState(7391);for(const [x,y] of [[24,18],[26,18],[25,18],[26,19],[27,19],[28,19],[29,19],[26,20],[27,20],[28,20]])if(!applyTool(s,'hoe',x,y).ok)return false;
      applyTool(s,'wateringCan',27,19);applyTool(s,'wateringCan',28,20);
      const c=document.createElement('canvas');c.width=640;c.height=480;const g=c.getContext('2d'),drawn=[];
      const original=g.drawImage.bind(g);g.drawImage=(img,...args)=>{if(img instanceof HTMLCanvasElement&&img.width===32&&img.height===32)drawn.push(img);return original(img,...args);};
      render(g,{x:27*64,y:19*64,w:640,h:480,zoom:1},s,false,assets,null);
      if(drawn.length!==10||!drawn.includes(soilAtlasTexture(wet,soilNeighborMask(s,27,19),tileAt(s,27,19).variant&3)))return false;
      window.chernozemPreview=c.toDataURL();return true;
    }""")
    (report/'chernozem-autotile.png').write_bytes(base64.b64decode(page.evaluate('window.chernozemPreview').split(',')[1]))
    print('ART-05B: nine painted positions, wet/dry, shared seams, isolated and concave contours and actual map verified')
    # Exercise all four seasonal asset sets; this is temporary test state only.
    for day in (29,57,85,1):
        page.evaluate('(day)=>{state.day=day;updateHUD()}',day)
        page.wait_for_timeout(80)
        assert not errors,errors
        page.screenshot(path=str(report/f'season-{day}.png'))
    assert page.locator('#energy').inner_text()=='100/100', errors
    touch=page.context.new_cdp_session(page)
    directions={(1,0):'right',(-1,0):'left',(0,1):'down',(0,-1):'up',(1,1):'downRight',(-1,1):'downLeft',(1,-1):'upRight',(-1,-1):'upLeft'}
    vectors={v:k for k,v in directions.items()}
    def stick_move(direction, duration=100, until=None):
        box=page.locator('#moveStick').bounding_box()
        dx,dy=vectors[direction]
        point={'x':box['x']+box['width']*(.5+.30*dx),'y':box['y']+box['height']*(.5+.30*dy),'id':1}
        touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
        try:
            page.wait_for_function('d=>player.aim===d',arg=direction)
            if until: page.wait_for_function(until)
            else: page.wait_for_timeout(duration)
        finally:
            touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        page.wait_for_function('!player.moving && controls.direction===null')
    def reach_tile(x,y):
        # Legacy exact-tile scenarios use center fixtures after actual touch movement;
        # independent free-motion tests below verify fractional positions without snapping.
        route=page.evaluate("""([x,y])=>{
          const q=tileAt(state,x,y),adjacent=!!(q.object||state.selectedTool||q.crop)&&!(!q.object&&q.pond);
          return {path:findPath(state,{x:Math.round(state.player.x),y:Math.round(state.player.y)},{x,y},adjacent),adjacent,pond:!!q.pond,blocked:!!q.object};
        }""",[x,y])
        assert route['path'] is not None, (x,y,route)
        pos=page.evaluate('({x:Math.round(state.player.x),y:Math.round(state.player.y)})')
        for step in route['path']:
            direction=directions[(step['x']-pos['x'],step['y']-pos['y'])]
            stick_move(direction,200)
            actual=page.evaluate('state.player')
            dx,dy=vectors[direction]
            assert (actual['x']-pos['x'])*dx+(actual['y']-pos['y'])*dy>.15, (pos,step,actual)
            page.evaluate("p=>{state.player=p;player.reset(state);centerPlayer();commit()}",step)
            pos=step
        if route['adjacent']:
            direction=directions[(x-pos['x'],y-pos['y'])]
            if route['blocked']:
                stick_move(direction,200)
                assert page.evaluate('canOccupy(state,player.x,player.y)')
                page.evaluate("p=>{state.player=p;player.reset(state);centerPlayer();commit()}",pos)
            page.evaluate('d=>{player.aim=d;player.direction=d}',direction)
            page.locator('#actionButton').tap()
            page.wait_for_function('!actionQueued')
    # No tap-to-walk or tap-to-use-tool remains; joystick drives movement.
    assert page.evaluate('canvas.getBoundingClientRect().width>canvas.getBoundingClientRect().height')
    spawn=page.evaluate('state.player')
    rect=page.locator('canvas').bounding_box()
    page.touchscreen.tap(rect['x']+rect['width']*.50,rect['y']+rect['height']*.28)
    page.wait_for_timeout(100)
    assert page.evaluate('state.player')==spawn and page.evaluate('state.energy')==100
    # Manual drag, two-finger pinch and mouse wheel cannot change the camera.
    assert page.locator('.camera,#plus,#minus,#home').count()==0
    camera_before=page.evaluate('[camera.x,camera.y,camera.zoom]')
    assert camera_before[2]==1.10
    x=rect['x']+rect['width']*.50
    y=rect['y']+rect['height']*.28
    touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
    touch.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+80,'y':y+60,'id':1}]})
    touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x-25,'y':y,'id':1},{'x':x+25,'y':y,'id':2}]})
    touch.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x-75,'y':y,'id':1},{'x':x+75,'y':y,'id':2}]})
    touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+50,y+25,steps=4);page.mouse.up()
    page.mouse.wheel(0,-400)
    page.wait_for_timeout(100)
    assert page.evaluate('[camera.x,camera.y,camera.zoom]')==camera_before
    assert page.evaluate('state.player')==spawn
    stick_move('downRight',100)
    moved=page.evaluate('state.player')
    dx,dy=moved['x']-spawn['x'],moved['y']-spawn['y']
    assert .05<dx<.95 and abs(dx-dy)<.00001
    page.wait_for_timeout(400)
    assert page.evaluate('state.player')==moved
    assert page.evaluate('JSON.parse(testStorage.get(SAVE_KEY)).player.x')==moved['x']
    print('Free movement: real diagonal touch, fractional position, immediate stop and saved coordinates')
    # No test snapping during these collision and facing scenarios.
    page.evaluate("state.player={x:12,y:12};player.reset(state);centerPlayer();commit()")
    stick_move('right',600)
    assert page.evaluate('player.x>12 && player.x<=12.320000001 && player.y===12 && canOccupy(state,player.x,player.y)')
    assert page.evaluate("facingTile(state,player.aim).landmark.id==='home'")
    assert page.evaluate('JSON.stringify(deserializeState(testStorage.get(SAVE_KEY)).player)===JSON.stringify(state.player)')
    page.evaluate("state.player={x:26,y:21};state.tileOverrides['27,21']={object:{type:'tree',variant:1,age:28}};state.tileOverrides['26,22']={object:{type:'tree',variant:1,age:28}};player.reset(state);centerPlayer();commit()")
    stick_move('downRight',350)
    assert page.evaluate("Math.round(player.x)===26 && Math.round(player.y)===21 && canOccupy(state,player.x,player.y)")
    assert page.evaluate("facingTile(state,player.aim).object?.type==='tree'")
    print('Audit: real touch at house wall and blocked corner; target is not behind obstacle; saved position reopens')
    page.evaluate('state=createState(7391);player.reset(state);selectTool(null);centerPlayer();commit()')
    page.evaluate('state.player={x:27,y:21};player.reset(state);centerPlayer()')
    before=page.evaluate('camera.x')
    stick_move('left',100)
    pos=page.evaluate('state.player.x')
    assert 26<pos<27
    assert abs(page.evaluate('camera.x')-(before+(pos-27)*64))<.00001
    assert page.evaluate('camera.zoom')==1.10
    page.evaluate('state=createState(7391);player.reset(state);selectTool(null);centerPlayer();commit()')
    print('Fixed camera: no controls, drag, pinch or wheel; follows farmer at fixed closer zoom')
    # Secondary touch on the action button while the primary finger holds the stick.
    page.evaluate("state.player={x:26,y:21};player.reset(state);centerPlayer();state.tileOverrides['25,21']={object:{type:'tree',variant:1,age:28}};commit()")
    page.locator('[data-tool=axe]').tap()
    stick=page.locator('#moveStick').bounding_box()
    button=page.locator('#actionButton').bounding_box()
    first={'x':stick['x']+stick['width']*.18,'y':stick['y']+stick['height']*.5,'id':1}
    second={'x':button['x']+button['width']*.5,'y':button['y']+button['height']*.5,'id':2}
    touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[first]})
    try:
        page.wait_for_function("player.direction==='left' && controls.direction==='left'")
        touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[first,second]})
        page.wait_for_function('player.actionTime>0')
    finally:
        touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    page.wait_for_function("player.actionTime===0 && tileAt(state,25,21).hits===1")
    # Release and compatibility clicks must not queue a second hit.
    page.evaluate("document.getElementById('actionButton').dispatchEvent(new PointerEvent('click',{button:0,pointerType:'touch',detail:0,bubbles:true}))")
    page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
    assert page.evaluate("player.actionTime===0 && tileAt(state,25,21).hits===1 && state.inventory.wood===0 && Math.round(state.player.x)===26")
    page.evaluate('state=createState(7391);player.reset(state);selectTool(null);centerPlayer();commit()')
    page.screenshot(path=str(report/'landscape-controls.png'))
    print('Landscape: full-width map, touch joystick, release stops, map taps do not move passed')
    def enter_room():
        page.evaluate('selectTool(null)')
        reach_tile(17,14)
        stick_move('up',200)
        page.wait_for_function("document.getElementById('actionLabel').textContent==='Войти'")
        page.locator('#actionButton').tap()
        page.wait_for_function("state.activeLocation==='home'")
        assert page.evaluate('state.player.x===2 && state.player.y===2 && camera.zoom===1.10')
    def leave_room():
        stick_move('down',2000)
        page.wait_for_function("document.getElementById('actionLabel').textContent==='Выйти'")
        page.locator('#actionButton').tap()
        page.wait_for_function("state.activeLocation==='farm'")
        assert page.evaluate('state.player.x===17 && state.player.y===14')
    def new_day():
        enter_room()
        stick_move('right',until="document.getElementById('actionLabel').textContent==='Спать' && player.x>=3.25")
        assert page.evaluate('canOccupy(state,player.x,player.y)')
        page.wait_for_function("document.getElementById('actionLabel').textContent==='Спать'")
        # Set an evening clock fixture so this legacy farming scenario crosses midnight.
        page.evaluate('state.dayClockMs=DAY_MS*22/24;commit()')
        page.locator('#actionButton').tap()
        page.locator('#dayDialog').wait_for(state='visible')
        page.locator('#confirmDay').tap()
        page.locator('#sleepScreen').wait_for(state='visible')
        assert page.locator('#wakeButton').is_hidden()
        assert page.evaluate("""()=>{const el=document.getElementById('sleepScreen'),s=getComputedStyle(el),r=el.getBoundingClientRect();return s.backgroundColor==='rgb(0, 0, 0)'&&s.color==='rgb(255, 255, 255)'&&s.borderTopWidth==='0px'&&r.left===0&&r.top===0&&Math.abs(r.width-innerWidth)<1&&Math.abs(r.height-innerHeight)<1;}""")
        page.screenshot(path=str(report/'sleep-screen.png'))
        page.locator('#wakeButton').wait_for(state='visible')
        assert page.locator('#sleepClock').inner_text()[:2]=='05'
        assert page.evaluate("clockLabel(state)===document.getElementById('sleepClock').textContent")
        page.screenshot(path=str(report/'sleep-wake.png'))
        page.locator('#wakeButton').tap()
        assert page.locator('#sleepScreen').is_hidden()
        assert page.evaluate("state.activeLocation==='home' && canSleep(state) && canOccupy(state,player.x,player.y)")
        stick_move('left',until='player.x<=2.1')
        leave_room()
    # Dedicated uninterrupted touch interaction at the actual right-side porch.
    page.evaluate("state.player={x:17,y:15};player.reset(state);centerPlayer();commit()")
    stick_move('up',700)
    assert page.evaluate("Math.round(state.player.x)===17 && Math.round(state.player.y)===14 && state.activeLocation==='farm'")
    page.locator('#actionButton').tap()
    page.wait_for_function("state.activeLocation==='home'")
    assert page.evaluate("state.player.x===2 && state.player.y===2 && document.querySelectorAll('[data-tool]:disabled').length===document.querySelectorAll('[data-tool]').length")
    assert page.evaluate("""()=>{
      const img=assets.images.get('wood_floor_01');if(!img||img.width!==96||img.height!==96)return false;
      const c=document.createElement('canvas');c.width=1280;c.height=720;const g=c.getContext('2d'),calls=[],draw=g.drawImage.bind(g);
      g.drawImage=(im,...args)=>{calls.push([im,...args]);return draw(im,...args);};
      const count=render(g,{x:160,y:96,w:1280,h:720,zoom:1.10},state,false,assets,player);
      const tiles=calls.filter(a=>a[0]===img);
      return count===15&&tiles.length===15&&tiles.every(a=>a[3]===32&&a[4]===32&&a[7]===64&&a[8]===64)&&calls.filter(a=>a[0]===assets.images.get('home_interior_atlas')).length===36&&calls.some(a=>a[0]===assets.images.get('bed_01')&&a.slice(1).join(',')==='256,64,64,128')&&calls.some(a=>a[0]===assets.images.get('home_interior_atlas')&&a.slice(1).join(',')==='0,128,64,128,128,-192,128,256');
    }""")
    assert page.evaluate("assets.images.get('bed_01').width===32 && assets.images.get('bed_01').height===64 && !walkable(state,4,1) && !walkable(state,4,2) && walkable(state,1,1)")
    assert page.evaluate("assets.images.get('stove_01').width===64 && assets.images.get('stove_01').height===32 && [2,3].every(x=>!walkable(state,x,0)) && walkable(state,3,1)")
    assert page.evaluate("assets.images.get('home_interior_atlas').width===192 && assets.images.get('home_interior_atlas').height===256 && [1,2].every(x=>[1,2].every(y=>walkable(state,x,y))) && camera.bounds.minY===-3")
    page.screenshot(path=str(report/'home-room-interior.png'))
    # New room layout: lower edge hides only hotbar; top-left hatch remains usable.
    assert page.locator('#hotbar').is_hidden()
    room_canvas=page.locator('canvas').bounding_box()
    stick_move('up',until='player.y<=1.5')
    assert page.locator('#hotbar').is_visible()
    assert room_canvas==page.locator('canvas').bounding_box()
    page.evaluate("state.player={x:1,y:0};player.reset(state);player.direction='left';player.aim='left';centerPlayer();commit();updateActionButton()")
    page.wait_for_function("document.getElementById('actionLabel').textContent==='Спуститься'")
    page.locator('#actionButton').tap();page.wait_for_function("state.activeLocation==='cellar'")
    assert page.evaluate("state.player.x===1&&state.player.y===0")
    page.wait_for_function("document.getElementById('actionLabel').textContent==='Подняться'")
    page.locator('#actionButton').tap();page.wait_for_function("state.activeLocation==='home'")
    # Actual touches: empty-hand door, then one log, then close without extinguishing.
    page.evaluate("state.player={x:3,y:1};player.reset(state);player.direction='up';player.aim='up';state.dayClockMs=0;state.inventory.wood=2;syncSlots(state);state.inventorySlots[state.inventorySlots.indexOf('wood')]=null;state.inventorySlots[5]='wood';centerPlayer();commit();updateActionButton()")
    page.wait_for_function("document.getElementById('actionLabel').textContent==='Открыть'")
    page.locator('#actionButton').tap()
    page.wait_for_function("state.stoveOpen&&!actionQueued")
    assert page.evaluate('state.stoveFuelMs===0')
    page.locator('#hotbar [data-tool=wood]').tap()
    page.wait_for_function("state.selectedTool==='wood'&&document.getElementById('actionLabel').textContent==='Подложить дрова'")
    page.locator('#actionButton').tap()
    page.wait_for_function("state.inventory.wood===1&&state.stoveFuelMs>0&&!actionQueued")
    assert page.evaluate("state.stoveOpen&&state.energy===100&&deserializeState(testStorage.get(SAVE_KEY)).stoveFuelMs>0")
    assert page.evaluate("""()=>{const c=document.createElement('canvas');c.width=1280;c.height=720;const g=c.getContext('2d'),calls=[],draw=g.drawImage.bind(g);g.drawImage=(im,...args)=>{calls.push([im,...args]);return draw(im,...args)};render(g,{x:160,y:96,w:1280,h:720,zoom:1.10},state,false,assets,player);return calls.some(a=>a[0]===assets.images.get('stove_open_01'))&&calls.some(a=>a[0]===assets.images.get('stove_fire_6x64x128')&&a[3]===64&&a[4]===128)}""")
    page.screenshot(path=str(report/'stove-open-fire-night.png'))
    page.locator('#hotbar [data-tool=wood]').tap()
    page.wait_for_function("state.selectedTool===null&&document.getElementById('actionLabel').textContent==='Закрыть'")
    page.locator('#actionButton').tap()
    page.wait_for_function("!state.stoveOpen&&!actionQueued")
    assert page.evaluate("state.stoveFuelMs>0&&state.inventory.wood===1&&deserializeState(testStorage.get(SAVE_KEY)).stoveOpen===false")
    page.screenshot(path=str(report/'stove-closed-fire-night.png'))
    page.evaluate("state=createState(7391);state.activeLocation='home';state.player={x:2,y:2};player.reset(state);centerPlayer();commit();updateActionButton()")
    print('Stove: actual touch open, wood selection, one log, fire sprite, close while burning and saved fuel passed')
    stick_move('upRight',140)
    assert page.evaluate("state.activeLocation==='home' && player.x>2 && player.y<2 && canOccupy(state,player.x,player.y)")
    assert page.evaluate("JSON.stringify(deserializeState(testStorage.get(SAVE_KEY)).player)===JSON.stringify(state.player) && deserializeState(testStorage.get(SAVE_KEY)).activeLocation==='home'")
    page.evaluate("state.player={x:3,y:1};player.reset(state);centerPlayer();commit()")
    stick_move('right',until="player.x>=3.25 && document.getElementById('actionLabel').textContent==='Спать'")
    stick_move('right',400)
    assert page.evaluate("player.x<=3.32+1e-8 && canOccupy(state,player.x,player.y) && homeAction(state,player.aim)==='sleep'")
    page.locator('#actionButton').tap();page.locator('#dayDialog').wait_for(state='visible');page.locator('#closeDay').tap()
    assert page.evaluate('state.day===1 && state.energy===100')
    print('Bed: approved 32x64 sprite, exact 1x2 footprint, real touch collision and sleep dialog passed')
    # Return to the center by actual touch; a fixture only aligns the following exit test.
    page.evaluate("state.player={x:2,y:1};player.reset(state);centerPlayer();commit()")
    leave_room()
    assert page.evaluate("state.energy===100 && state.day===1 && !document.querySelector('[data-tool]:disabled')")
    page.evaluate('state=createState(7391);player.reset(state);selectTool(null);centerPlayer();commit()')
    print('Home: actual porch touch, isolated 5x3 floor with 15 atlas cells, diagonal room walking, saved interior position and action exit')
    # ART-07A: atlas, nine continuous fence cells and 2x rendering.
    assert page.evaluate("""() => {
      const img=assets.images.get('fence_atlas_01'),s=createState(7391);
      if(!img||img.width!==120||img.height!==120)return false;
      const c=document.createElement('canvas');c.width=1792;c.height=1792;
      const g=c.getContext('2d');g.drawImage(img,0,0);
      const data=g.getImageData(0,0,120,120).data;
      for(let j=0;j<3;j++)for(let i=0;i<3;i++){let count=0;for(let y=j*40;y<j*40+40;y++)for(let x=i*40;x<i*40+40;x++){const a=data[(y*120+x)*4+3];if(a!==0&&a!==255)return false;count+=a>0;}if(!count)return false;}
      const env=assets.images.get('environment_fence_2x40');if(!env||env.width!==96||env.height!==48)return false;
      const ec=document.createElement('canvas');ec.width=96;ec.height=48;const eg=ec.getContext('2d');eg.drawImage(env,0,0);
      const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
      if(!same(eg.getImageData(4,20,8,24).data,eg.getImageData(36,20,8,24).data)||!same(eg.getImageData(67,0,10,13).data,eg.getImageData(67,32,10,13).data))return false;
      const calls=[],draw=g.drawImage.bind(g);
      g.drawImage=(im,...args)=>{if(im===env)calls.push(args);return draw(im,...args);};
      render(g,{x:896,y:896,w:1792,h:1792,zoom:1},s,false,assets,null);
      if(calls.length!==FENCE.length||!calls.every((a,i)=>{const p=FENCE[i];return a.join(',')===[environmentFenceFrame(p.x,p.y)*48,0,48,48,p.x*64-16,p.y*64-36,96,96].join(',');}))return false;
      for(const {x,y} of FENCE)if(tileAt(s,x,y).object?.type!=='fence'||walkable(s,x,y)||applyTool(s,'axe',x,y).ok)return false;
      window.fencePreview=c.toDataURL();return true;
    }""")
    (report/'fence-preview.png').write_bytes(base64.b64decode(page.evaluate('window.fencePreview').split(',')[1]))
    print('ART-07A: 20 fence cells, 9 atlas slots, alpha, fixed scale and collision passed')
    # ART-06A: exact atlas crops, pond geometry, walkable pier and real mobile tap.
    assert page.evaluate("""() => {
      const img=assets.images.get('pond_atlas_01'),s=createState(7391);s.day=29;
      if(!img||img.width!==384||img.height!==320)return false;
      const c=document.createElement('canvas');c.width=800;c.height=720;
      const g=c.getContext('2d'),calls=[],draw=g.drawImage.bind(g);
      g.drawImage=(im,...args)=>{if(im===img)calls.push(args);return draw(im,...args);};
      render(g,{x:12*64,y:22*64,w:800,h:720,zoom:1},s,false,assets,null);
      const expected=POND.rows.reduce((n,r)=>n+[...r].filter(k=>k!=='.').length,0);
      if(calls.length!==expected||!calls.every(a=>a.length===8&&a[2]===32&&a[3]===32&&a[6]===64&&a[7]===64))return false;
      for(const {x,y} of POND_PIER)if(!walkable(s,x,y)||!findPath(s,s.player,{x,y}))return false;
      if(walkable(s,12,20)||applyTool(s,'hoe',11,19).ok)return false;
      window.pondPreview=c.toDataURL();
      const names=['pond_spring_atlas','pond_atlas_01','pond_autumn_atlas','pond_winter_atlas'];
      const layers=names.map(k=>assets.images.get(k));
      if(layers.some(im=>!im||im.width!==384||im.height!==320)||new Set(layers).size!==4)return false;
      const check=document.createElement('canvas');check.width=384;check.height=320;const cg=check.getContext('2d');
      const alpha=im=>{cg.clearRect(0,0,384,320);cg.drawImage(im,0,0);return cg.getImageData(0,0,384,320).data;};
      const reference=alpha(img);
      for(const im of layers){const a=alpha(im);for(let i=3;i<a.length;i+=4)if(a[i]!==reference[i])return false;}
      const seasonCalls=[];g.drawImage=(im,...args)=>{if(layers.includes(im))seasonCalls.push(im);return draw(im,...args);};
      for(let i=0;i<4;i++){seasonCalls.length=0;s.day=1+28*i;render(g,{x:12*64,y:22*64,w:800,h:720,zoom:1},s,false,assets,null);if(seasonCalls.length!==expected||seasonCalls.some(im=>im!==layers[i]))return false;}
      return true;
    }""")
    (report/'pond-preview.png').write_bytes(base64.b64decode(page.evaluate('window.pondPreview').split(',')[1]))
    page.evaluate("state.player={x:11,y:17};player.reset(state);centerPlayer();commit()")
    stick_move('down',1500)
    assert page.evaluate("state.player.x===11&&Math.round(state.player.y)===20&&state.energy===100&&canOccupy(state,player.x,player.y)")
    assert page.evaluate("tileAt(state,11,Math.round(player.y)).terrain==='pier'")
    stick_move('right',350)
    assert page.evaluate("Math.round(state.player.x)===11&&Math.round(state.player.y)===20&&canOccupy(state,player.x,player.y)")
    assert page.locator('#status').is_hidden()
    # Actual touch refill while facing open water from the pier.
    page.evaluate("state.wateringWater=0;commit()")
    assert page.locator('#actionLabel').inner_text()!='Набрать'
    page.locator('#hotbar [data-tool=wateringCan]').tap()
    page.wait_for_function("document.getElementById('actionLabel').textContent==='Набрать'")
    page.locator('#actionButton').tap()
    page.wait_for_function("state.wateringWater===12 && !actionQueued")
    assert page.locator('#hotbar [data-tool=wateringCan] .waterTrack').get_attribute('aria-valuenow')=='12'
    assert page.evaluate("state.energy===100 && deserializeState(testStorage.get(SAVE_KEY)).wateringWater===12")
    # Shore access: standing on a bank, facing water rather than vegetation or dock.
    page.evaluate("state.player={x:9,y:17};player.reset(state);player.direction='down';player.aim='down';state.wateringWater=3;centerPlayer();commit();updateActionButton()")
    page.wait_for_function("document.getElementById('actionLabel').textContent==='Набрать'")
    page.locator('#actionButton').tap()
    page.wait_for_function("state.wateringWater===12 && !actionQueued")
    assert page.evaluate("state.energy===100&&canOccupy(state,player.x,player.y)")
    page.evaluate("state=createState(7391);player.reset(state);selectTool(null);centerPlayer();commit()")
    print('ART-06A: exact atlas crops, collision, pier joystick walking, water blocking and actual touch refill from pier and bank passed')
    # Tap well without opening the house or shipping dialog.
    reach_tile(20,13)
    assert page.locator('#status').is_hidden()
    assert not page.locator('#dayDialog').is_visible()
    assert not page.locator('#shippingDialog').is_visible()
    assert page.evaluate('state.energy===100')
    # Refill the selected watering can via the actual touch action; no energy cost.
    page.evaluate("state.wateringWater=2;commit()")
    page.locator('#hotbar [data-tool=wateringCan]').tap()
    page.wait_for_function("document.getElementById('actionLabel').textContent==='Набрать'")
    page.locator('#actionButton').tap()
    page.wait_for_function("state.wateringWater===12 && !actionQueued")
    assert page.locator('#hotbar [data-tool=wateringCan] .waterTrack').get_attribute('aria-valuenow')=='12'
    assert page.evaluate("state.energy===100 && deserializeState(testStorage.get(SAVE_KEY)).wateringWater===12")
    page.locator('#hotbar [data-tool=wateringCan]').tap()
    assert page.locator('#status').is_hidden()
    page.evaluate("state.player={x:26,y:21};player.reset(state);centerPlayer();commit()")
    print('ART-04B: mobile joystick, silent unselected well and actual touch refill passed')
    # Real touch axe action in a temporary test fixture next to spawn.
    page.evaluate("""() => {
      state.tileOverrides['25,21']={object:{type:'tree',variant:1}};
      window.axeFramesSeen=[];
      const original=ctx.drawImage.bind(ctx);
      ctx.drawImage=(...a)=>{if(a[0]===assets.images.get('axe_sheet'))window.axeFramesSeen.push(a[1]);return original(...a);};
    }""")
    page.locator('[data-tool=axe]').tap()
    reach_tile(25,21)
    page.wait_for_function("player.actionTime===0 && tileAt(state,25,21).hits===1")
    for hit in range(2,8):
        page.locator('#actionButton').tap()
        page.wait_for_function("player.actionTime===0 && !actionQueued")
        assert page.evaluate('tileAt(state,25,21).hits')==hit
        assert page.evaluate('state.inventory.wood===0 && player.falls.length===0')
    page.evaluate("""()=>{window.fallAngles=[];const rotate=ctx.rotate.bind(ctx);ctx.rotate=a=>{window.fallAngles.push(a);return rotate(a);}}""")
    page.locator('#actionButton').tap()
    page.wait_for_function("state.inventory.wood===0 && state.drops.some(d=>d.id==='wood'&&d.count===3) && player.falls.length===1")
    page.screenshot(path=str(report/'tree-fall.png'))
    page.wait_for_function('player.actionTime===0 && player.falls.length===0')
    assert page.evaluate("state.energy===95 && !tileAt(state,25,21).object && [0,48,96].every(x=>window.axeFramesSeen.includes(x)) && window.fallAngles.some(a=>Math.abs(a)>1)")
    expected_seed=page.evaluate("state.drops.filter(d=>d.id==='birch_catkin').reduce((n,d)=>n+d.count,0)")
    assert expected_seed in (0,1)
    stick_move('left',until='state.inventory.wood===3 && state.drops.length===0')
    assert page.evaluate('state.drops.length===0 && player.lootPopups.some(n=>n.id==="wood"&&n.count===3)')
    assert page.evaluate('state.inventory.birch_catkin')==expected_seed
    print('Tree durability: eight actual action touches, final reward and seasonal sprite fall rotation')
    print('ART-03B: actual action button touch, all three drawn axe phases, one reward passed')
    page.evaluate('state=createState(7391);player.reset(state);selectTool(null);centerPlayer();commit()')
    # Real touch pickaxe action in a temporary test fixture next to spawn.
    page.evaluate("""() => {
      state.player={x:26,y:21};player.reset(state);centerPlayer();state.tileOverrides['25,21']={object:{type:'rock',variant:1}};
      window.pickaxeFramesSeen=[];
      const original=ctx.drawImage.bind(ctx);
      ctx.drawImage=(...a)=>{if(a[0]===assets.images.get('pickaxe_sheet'))window.pickaxeFramesSeen.push(a[1]);return original(...a);};
    }""")
    page.locator('[data-tool=pickaxe]').tap()
    reach_tile(25,21)
    page.wait_for_function("player.actionTime===0 && tileAt(state,25,21).hits===1")
    for hit in [2,3]:
        page.locator('#actionButton').tap()
        page.wait_for_function("player.actionTime===0 && !actionQueued")
        assert page.evaluate('tileAt(state,25,21).hits')==hit
        assert page.evaluate('state.inventory.stone===0')
    page.locator('#actionButton').tap()
    page.wait_for_function("state.inventory.stone===0 && state.drops.some(d=>d.id==='stone'&&d.count===3) && player.actionTime===0")
    stick_move('left',until='state.inventory.stone===3')
    assert page.evaluate('state.drops.length===0 && player.lootPopups.some(n=>n.id==="stone"&&n.count===3)')
    assert page.evaluate("state.energy===95 && !tileAt(state,25,21).object && [0,48,96].every(x=>window.pickaxeFramesSeen.includes(x))")
    print('ART-03B: actual action button touch, all three drawn pickaxe phases, one reward passed')
    page.evaluate('state=createState(7391);player.reset(state);selectTool(null);centerPlayer();commit()')
    reach_tile(26,20);assert page.evaluate('state.player.x===26 && state.player.y===20 && state.energy===100')
    page.evaluate("""() => {
      window.hoeFramesSeen=[];
      const original=ctx.drawImage.bind(ctx);
      ctx.drawImage=(...a)=>{if(a[0]===assets.images.get('hoe_sheet'))window.hoeFramesSeen.push(a[1]);return original(...a);};
    }""")
    page.locator('[data-tool=hoe]').tap();reach_tile(25,20)
    page.wait_for_function("tileAt(state,25,20).soil==='tilled' && player.actionTime===0")
    assert page.locator('#energy').inner_text()=='98/100'
    assert page.evaluate("state.skills.farming.xp===2 && [0,48,96].every(x=>window.hoeFramesSeen.includes(x))")
    print('ART-03B: actual action button touch, all three drawn hoe phases, one reward passed')
    page.evaluate("""() => {
      window.plantFramesSeen=[];
      const original=ctx.drawImage.bind(ctx);
      ctx.drawImage=(...a)=>{if(a[0]===assets.images.get('harvest_sheet'))window.plantFramesSeen.push(a[1]);return original(...a);};
    }""")
    page.locator('[data-tool="seed:wheat"]').tap();reach_tile(25,20)
    page.wait_for_function("player.actionTime>0 && player.actionTool==='harvest'")
    page.locator('#actionButton').tap()
    page.wait_for_function("tileAt(state,25,20).crop?.type==='wheat' && player.actionTime===0")
    assert page.locator('#hotbar [data-item=wheatSeed] .slotCount').inner_text()=='9'
    assert page.evaluate("state.energy===97 && state.skills.farming.xp===5 && [0,48,96].every(x=>window.plantFramesSeen.includes(x))")
    print('Planting: actual action button, shared harvest sheet in all three phases, exactly one seed and energy spent')
    page.evaluate("""() => {
      window.wateringFramesSeen=[];window.waterDropsSeen=0;
      const original=ctx.drawImage.bind(ctx),rect=ctx.fillRect.bind(ctx);
      ctx.drawImage=(...a)=>{if(a[0]===assets.images.get('watering_can_sheet'))window.wateringFramesSeen.push(a[1]);return original(...a);};
      ctx.fillRect=(...a)=>{if(ctx.fillStyle==='#a7cbd4'||ctx.fillStyle==='#709fae')window.waterDropsSeen++;return rect(...a);};
    }""")
    page.locator('[data-tool=wateringCan]').tap()
    assert page.locator('#clock').is_visible()
    assert page.locator('#hotbar [data-tool=wateringCan] .waterTrack').get_attribute('aria-valuenow')=='12'
    for i in range(3):
        if i: page.locator('[data-tool=wateringCan]').tap()
        energy=page.evaluate('state.energy')
        xp=page.evaluate('state.skills.watering.xp')
        water=page.evaluate('state.wateringWater')
        reach_tile(25,20)
        page.wait_for_function("tileAt(state,25,20).watered && player.actionTime===0")
        assert page.evaluate('state.energy')==energy-1
        assert page.evaluate('state.skills.watering.xp')==xp+2
        assert page.evaluate('state.wateringWater')==water-1
        assert page.locator('#hotbar [data-tool=wateringCan] .waterTrack').get_attribute('aria-valuenow')==str(water-1)
        if not i:
            assert page.evaluate("[0,48,96].every(x=>window.wateringFramesSeen.includes(x)) && window.waterDropsSeen>0")
            print('ART-03B: actual touch watering, all three drawn phases, particles and one reward passed')
        new_day()
    page.screenshot(path=str(report/'harvest.png'))
    page.evaluate("""() => {
      window.harvestFramesSeen=[];
      const original=ctx.drawImage.bind(ctx);
      ctx.drawImage=(...a)=>{if(a[0]===assets.images.get('harvest_sheet'))window.harvestFramesSeen.push(a[1]);return original(...a);};
    }""")
    energy=page.evaluate('state.energy')
    xp=page.evaluate('state.skills.farming.xp')
    assert page.locator('[data-tool=harvest]').count()==0
    assert page.evaluate('state.selectedTool===null');reach_tile(25,20)
    page.wait_for_function("!tileAt(state,25,20).crop && player.actionTime===0")
    assert page.evaluate('state.inventory.wheat')==1
    assert page.evaluate('state.energy')==energy-1
    assert page.evaluate('state.skills.farming.xp')==xp+10
    assert page.evaluate("[0,48,96].every(x=>window.harvestFramesSeen.includes(x))")
    print('ART-03B: actual touch harvest, all three drawn phases and one reward passed')
    reach_tile(22,13);page.locator('#shippingDialog').wait_for(state='visible')
    assert page.locator('#shipFrom').inner_text().find('Пшеница')>=0
    # Drag one unit using mouse pointer; button fallback also checked.
    a=page.locator('#shipFrom .dragHandle').bounding_box();z=page.locator('#shipBox').bounding_box()
    page.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2);page.mouse.down();page.mouse.move(z['x']+z['width']/2,z['y']+z['height']/2,steps=8);page.mouse.up()
    assert page.locator('#shipTotal').inner_text()=='15'
    page.get_by_role('button',name='Вернуть',exact=True).tap();assert page.locator('#shipTotal').inner_text()=='0'
    page.get_by_role('button',name='В ларь',exact=True).tap();assert page.locator('#shipTotal').inner_text()=='15'
    page.locator('#closeShipping').tap();new_day();assert page.locator('#coins').inner_text()=='115'
    # Enter the existing shop fixture at the counter; exercise the real action button.
    page.evaluate("state.activeLocation='shop_interior';state.player={x:2,y:3};state.dayClockMs=DAY_MS*10/24;player.reset(state);player.direction='up';player.aim='up';selectTool(null);centerPlayer();commit();updateActionButton()")
    page.locator('#actionButton').tap();page.locator('#shopDialog').wait_for(state='visible')
    assert page.locator('#shopList .tradeRow').count()==6
    assert page.locator('#shopList').get_by_text('Семена моркови',exact=False).count()==1
    assert page.locator('#shopList').get_by_text('Семена свёклы',exact=False).count()==1
    assert page.locator('#shopList').get_by_text('Семена лука',exact=False).count()==1
    for name in ['Шланг','Разветвитель','Насос','Дождеватель']:
        assert name not in page.locator('#shopList').inner_text()
    page.locator('#shopList .tradeRow').nth(1).get_by_role('button',name='Купить · 8',exact=True).tap();assert page.locator('#shopCoins').inner_text()=='107'
    page.locator('#shopList .tradeRow').nth(2).get_by_role('button',name='Купить · 6',exact=True).tap()
    page.locator('#shopList .tradeRow').nth(5).get_by_role('button',name='Купить · 7',exact=True).tap()
    assert page.evaluate('state.inventory.carrotSeed===1 && state.inventory.fertilizer===1 && state.coins===94')
    page.evaluate("state.inventory.carrot=1;commit();")
    page.locator('#shopSell').tap()
    page.locator('#shopList .tradeRow').filter(has_text='Морковь').get_by_role('button',name='Продать · 14',exact=True).tap()
    assert page.evaluate('state.inventory.carrot===0 && state.coins===108')
    page.locator('#closeShop').tap()
    page.locator('#inventoryToggle').tap();page.locator('#saveToggle').tap();page.locator('#exportSave').tap();code=page.locator('#saveText').input_value();assert '"version":5' in code;page.locator('#importSave').tap();assert 'восстановлен' in page.locator('#backupStatus').inner_text();page.locator('#closeSave').tap()
    saved=page.evaluate('testStorage.get(SAVE_KEY)');assert '"day":5' in saved and '"coins":108' in saved
    assert page.evaluate('state.day===5')
    page.locator('#inventoryToggle').tap();page.locator('#viewToggle').tap();page.locator('#grid').tap();assert page.locator('#grid').get_attribute('aria-pressed')=='true';page.locator('#grid').tap();page.locator('#closeView').tap()
    assert not errors,errors
    page.screenshot(path=str(report/'test.png'))
    print('Browser: Embedded PNG loaded, all seasonal sets rendered; joystick and action farming, day cycle, drag shipment, return, payout, seed purchase, backup roundtrip passed')
    if '<meta name="farm-dev-enabled" content="true">' in html:
        assert page.locator('#devBadge').count()==0
        # Exercise normal and DEV on the same origin with genuine localStorage.
        mobile=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1,accept_downloads=True)
        mobile.route('https://farm.test/**',lambda route: route.fulfill(status=200,content_type='text/html',body=html))
        dev=mobile.new_page()
        dev.on('pageerror',lambda e: errors.append(str(e)))
        dev.goto('https://farm.test/')
        dev.wait_for_function('assets.images.size === Object.keys(ART_DATA).length')
        assert dev.locator('#devBadge').count()==0
        dev.evaluate("localStorage.setItem('farm-game-f0-v04','stable-sentinel');localStorage.setItem('dev:farm-game-f0-v04','stable-dev-sentinel');localStorage.setItem('farm-game-v03','legacy-sentinel')")
        dev.reload()
        assert dev.locator('#coins').inner_text()=='100'
        dev.evaluate("state.coins=777;commit()")
        dev.goto('https://farm.test/?dev=1')
        dev.wait_for_function('assets.images.size === Object.keys(ART_DATA).length')
        assert dev.locator('#coins').inner_text()=='100'
        dev.locator('#devBadge').tap()
        dev.locator('#devTab_resources').tap()
        dev.locator('#devCoins').tap()
        dev.evaluate('state.energy=1;commit()')
        dev.locator('#devEnergy').tap()
        assert dev.locator('#energy').inner_text()=='100/100'
        dev.locator('#devTab_time').tap()
        dev.locator('#devTimeSpeed').tap()
        assert dev.locator('#devBadge').inner_text()=='DEV ×60'
        assert dev.evaluate('devClockSpeed===60')
        dev.locator('#devBadge').tap()
        dev.locator('#devTab_time').tap()
        dev.locator('#devTimeSpeed').tap()
        assert dev.evaluate('devClockSpeed===1')
        dev.locator('#devBadge').tap()
        dev.locator('#devTab_time').tap()
        dev.locator('#devHour12').tap()
        assert dev.locator('#clock').inner_text()=='12:00'
        dev.locator('#devHour0').tap()
        assert dev.locator('#clock').inner_text()=='00:00'
        dev.locator('#devFatigueOn').tap()
        assert dev.evaluate('isFatigued(state)')
        dev.locator('#devFatigueOff').tap()
        assert dev.evaluate('!isFatigued(state)')
        dev.locator('#devTab_irrigation').tap()
        dev.locator('#devWaterEmpty').tap()
        assert dev.evaluate('state.wateringWater===0')
        dev.locator('#devWaterHalf').tap()
        assert dev.evaluate('state.wateringWater===6')
        dev.locator('#devWaterFull').tap()
        assert dev.evaluate('state.wateringWater===12')
        assert dev.locator('#devPanel_resources').is_hidden()
        assert dev.locator('#devTab_irrigation').get_attribute('aria-pressed')=='true'
        dev.locator('#devIrrigationAmount').fill('7')
        for kind,initial in [('hose',0),('splitter',0),('pump',0),('sprinkler',0)]:
            dev.locator('#devGrant_'+kind).tap()
            assert dev.locator('#devStock_'+kind).inner_text()==str(initial+7)
        assert dev.evaluate("JSON.stringify(deserializeState(localStorage.getItem('dev:inventory-v1:'+SAVE_KEY)).inventory)===JSON.stringify(state.inventory)")
        assert dev.evaluate("['hose','splitter','pump','sprinkler'].every(k=>state.inventorySlots.includes(k))")
        dev.locator('#devTab_resources').tap()
        dev.locator('#devSeeds').tap()
        dev.locator('#devMaterials').tap()
        dev.locator('#devFenceSections').tap()
        assert dev.evaluate("state.inventory.fence_section===20 && syncSlots(state).includes('fence_section')")
        dev.locator('#devTab_time').tap()
        dev.locator('#devSeason3').tap()
        assert dev.evaluate('state.coins===1100 && state.inventory.wheatSeed===60 && state.inventory.wood===100 && state.day===85')
        # Winter weather: real DEV touches and actual rendered pixel particles.
        dev.locator('#devHour12').tap()
        for kind in ['flurries','snowfall','blizzard']:
            dev.locator('#devTab_weather').tap()
            dev.locator('#devWeather_'+kind).tap()
            assert dev.locator('#devDialog').is_hidden()
            assert dev.evaluate("weatherAt(state)===state.weatherOverride.type && state.day===85")
            assert dev.evaluate("weatherAt(state)")==kind
            assert dev.evaluate("""()=>{const c=document.createElement('canvas');c.width=1280;c.height=720;const g=c.getContext('2d');let n=0;const fill=g.fillRect.bind(g);g.fillRect=(...args)=>{n++;return fill(...args)};drawSnowAir(g,state,1280,720,1000);return n>=WEATHER_TYPES[weatherAt(state)].flakes&&g.getImageData(0,0,1280,720).data.some((v,i)=>i%4===3&&v>0)}""")
            dev.screenshot(path=str(report/('winter-'+kind+'.png')))
            dev.locator('#devBadge').tap()
        dev.locator('#devTab_weather').tap()
        dev.locator('#devWeather_auto').tap()
        assert dev.evaluate('state.weatherOverride===null')
        dev.locator('#devBadge').tap()
        dev.locator('#devTab_farm').tap()
        dev.locator('#devSample').tap()
        dev.locator('#devRipen').tap()
        assert dev.evaluate("tileAt(state,24,18).crop.growthDays===CROPS[tileAt(state,24,18).crop.type].days")
        dev.locator('#devTab_time').tap()
        dev.locator('#devSeason0').tap()
        dev.locator('#devNextDay').tap()
        dev.locator('#devTab_diagnostics').tap()
        dev.locator('#devFPS').tap()
        dev.locator('#devGrid').tap()
        dev.locator('#devGallery summary').tap()
        dev.wait_for_function("document.querySelectorAll('.devGallery img').length===Object.keys(ART_DATA).length")
        dev.locator('#devGallery summary').tap()
        dev.locator('#devExport').tap()
        report_data=json.loads(dev.locator('#devReport').input_value())
        assert report_data['mode']=='DEV' and report_data['coins']==1100 and report_data['day']==2
        with dev.expect_download() as download:
            dev.locator('#devDownload').tap()
        assert download.value.suggested_filename=='rodnye-sotki-dev-report.json'
        dev.screenshot(path=str(report/'dev-menu.png'))
        dev.once('dialog',lambda d:d.accept())
        dev.locator('#devTab_farm').tap()
        dev.locator('#devClear').tap()
        assert dev.evaluate("tileAt(state,13,11).landmark.id==='home' && tileAt(state,22,13).landmark.id==='shipping'")
        assert dev.evaluate("deserializeState(localStorage.getItem('dev:inventory-v1:'+SAVE_KEY)).coins===1100")
        dev.reload()
        assert dev.locator('#coins').inner_text()=='1100'
        dev.locator('#devBadge').tap()
        dev.once('dialog',lambda d:d.accept())
        dev.locator('#devTab_farm').tap()
        dev.locator('#devReset').tap()
        assert dev.evaluate('state.coins===100 && state.day===1')
        dev.locator('#devExit').tap()
        dev.wait_for_url('https://farm.test/')
        assert dev.locator('#devBadge').count()==0 and dev.locator('#coins').inner_text()=='777'
        assert dev.evaluate("localStorage.getItem('farm-game-f0-v04')==='stable-sentinel' && localStorage.getItem('dev:farm-game-f0-v04')==='stable-dev-sentinel' && localStorage.getItem('farm-game-v03')==='legacy-sentinel'")
        assert not errors,errors
        # Dedicated DEV path uses the same isolated save as the legacy query URL.
        dev.goto('https://farm.test/dev/')
        dev.wait_for_function('assets.images.size === Object.keys(ART_DATA).length')
        assert dev.locator('#devBadge').count()==1
        assert dev.locator('#coins').inner_text()=='100'
        dev.locator('#devBadge').tap()
        dev.locator('#devTab_resources').tap()
        dev.locator('#devCoins').tap()
        assert dev.locator('#coins').inner_text()=='1100'
        dev.locator('#devExit').tap()
        dev.wait_for_url('https://farm.test/preview/')
        assert dev.locator('#devBadge').count()==0 and dev.locator('#coins').inner_text()=='777'
        dev.goto('https://farm.test/?dev=1')
        assert dev.locator('#coins').inner_text()=='1100'
        assert not errors,errors
        print('DEV: touch toolbox, gallery, JSON export, reset, dedicated path and real localStorage isolation passed')
        mobile.close()
    if '<meta name="farm-dev-enabled" content="false">' in html:
        stable=browser.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=1)
        # Seed storage on a non-game page of the same origin; the old game's
        # pagehide autosave must not overwrite the migration fixture.
        stable.route('https://stable.test/**',lambda route: route.fulfill(status=200,content_type='text/html',body='<html></html>' if route.request.url.endswith('/seed') else html))
        release=stable.new_page()
        release.on('pageerror',lambda e: errors.append(str(e)))
        original=page.evaluate("""()=>{
          const old=createState(7391);delete old.mapRevision;old.player={x:8,y:8};old.coins=777;old.energy=67;old.day=3;
          old.tileOverrides={'7,7':{soil:'tilled',watered:true,crop:{type:'wheat',growthDays:2,rotten:false}}};
          return serializeState(old);
        }""")
        release.goto('https://stable.test/seed')
        release.evaluate("""raw=>{
          localStorage.setItem('farm-game-f0-v04',raw);
          localStorage.setItem('farm-game-art02-preview-v053','preview-sentinel');
          localStorage.setItem('dev:farm-game-f0-v04','dev-sentinel');
        }""",original)
        release.goto('https://stable.test/')
        release.wait_for_function('assets.images.size === Object.keys(ART_DATA).length')
        assert release.evaluate("SAVE_KEY==='farm-game-f0-v04'")
        assert release.evaluate("state.coins===777 && state.energy===67 && state.day===3 && state.mapRevision===4 && state.player.x===10 && state.player.y===12 && tileAt(state,25,20).crop.growthDays===2")
        assert release.evaluate('localStorage.getItem(STABLE_MIGRATION_BACKUP_KEY)')==original
        release.goto('https://stable.test/?dev=1')
        release.wait_for_function('assets.images.size === Object.keys(ART_DATA).length')
        assert release.locator('#devBadge').count()==0
        assert release.evaluate("state.coins===777 && state.player.x===10 && state.player.y===12 && localStorage.getItem('farm-game-art02-preview-v053')==='preview-sentinel' && localStorage.getItem('dev:inventory-v1:'+SAVE_KEY)==='dev-sentinel'")
        assert not errors,errors
        print('STABLE: old localStorage migration, backup, isolation and disabled DEV verified')
        stable.close()
    browser.close()
