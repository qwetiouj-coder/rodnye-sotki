"""Original hand-authored pixel sprites. Pillow only; generated at native resolution."""
from PIL import Image, ImageDraw
from pathlib import Path
import random, math
ROOT=Path(__file__).resolve().parents[1]/'public/assets'
SEASONS={'spring':('#8eaf58','#9fbd67','#7c9f4d','#a9c46f'), 'summer':('#829f4b','#94b35b','#719344','#a1b969'), 'autumn':('#858474','#92907d','#747768','#a19a82'), 'winter':('#a3adb5','#b4bdc3','#939fa8','#c0c8cc')}
def canvas(w,h,background=None):
    im=Image.new('RGBA',(w,h),background or (0,0,0,0)); return im,ImageDraw.Draw(im)
def save(im,folder,name):
    p=ROOT/folder/(name+'.png');p.parent.mkdir(parents=True,exist_ok=True);im.save(p,optimize=True)
def poly(d,pts,c):d.polygon(pts,fill=c)
def rect(d,xy,c):d.rectangle(xy,fill=c)
def line(d,pts,c,w=1):d.line(pts,fill=c,width=w)
def ellipse(d,xy,c):d.ellipse(xy,fill=c)
def shadow(d,xy):ellipse(d,xy,(30,43,33,45))
for season,(base,light,dark,hi) in SEASONS.items():
    for i in range(1,5):
        im,d=canvas(32,32,base); r=random.Random(741+i)
        # sparse, low contrast clusters, no edges or flower clutter
        for k in range(23):
            x=r.randrange(1,30);y=r.randrange(1,30); c=r.choice([light,dark]);rect(d,(x,y,x+r.randrange(0,2),y),c)
            if k%4==0:rect(d,(x,y-1,x,y),c)
        if season=='winter':
            for k in range(3):
                x,y=r.randrange(2,27),r.randrange(3,28);line(d,[(x,y),(x+3,y),(x+4,y-1)],hi)
        elif i in (2,4):
            for x,y in [(9,11),(23,24)]:line(d,[(x-1,y-2),(x,y),(x+1,y-3)],dark)
        save(im,'tiles',f'grass_{season}_0{i}')
for i in range(1,3):
    im,d=canvas(32,32,'#bd9b73');r=random.Random(55+i)
    for k in range(40):
        x,y=r.randrange(32),r.randrange(32);rect(d,(x,y,min(31,x+r.randrange(1,3)),y),r.choice(['#c9aa80','#aa8965','#d1b58b']))
    save(im,'tiles',f'dirt_0{i}')
for wet in (False,True):
    bg,deep,mid,high=('#7b573e','#59402f','#92694a','#b48a5a') if not wet else ('#55483b','#3e352f','#6b5441','#887053')
    im,d=canvas(32,32,bg);r=random.Random(22)
    for y in (3,10,17,24):
        rect(d,(0,y+3,31,y+5),deep);rect(d,(0,y,31,y+1),mid)
        for k in range(7):
            x=r.randrange(30);rect(d,(x,y+r.randrange(2),x+r.randrange(1,3),y+1),high)
    save(im,'tiles','soil_wet' if wet else 'soil_dry')
# Birch: branching trunk, overlapping pixel-clusters with restrained highlights.
def birch(season,variant):
    im,d=canvas(64,96);r=random.Random(104+variant)
    shadow(d,(12,81,56,91));
    poly(d,[(29,86),(35,86),(36,74),(33,62),(34,48),(31,25),(27,25),(28,55),(27,72)],'#615a4d')
    poly(d,[(29,84),(32,85),(33,72),(30,62),(31,45),(28,29),(27,47),(29,65)],'#e4dfc7')
    line(d,[(31,65),(20,48),(17,36)],'#dfd6bf',3);line(d,[(32,57),(43,40),(45,27)],'#b9b5a2',3);line(d,[(30,48),(35,30)],'#ded8c4',2)
    for x,y,w in [(28,77,4),(30,69,3),(28,58,4),(31,51,2),(27,43,3),(32,78,2)]:rect(d,(x,y,x+w,y+1),'#494b43')
    if season in ('autumn','winter'):
        for a,b in [((17,36),(9,28)),((17,36),(18,21)),((43,40),(53,29)),((45,27),(44,13)),((35,30),(38,11)),((28,32),(23,13))]:line(d,[a,b],'#777468',2);line(d,[a,b],'#d2d0c0')
        if season=='autumn':
            for x,y in [(15,32),(20,24),(41,28),(45,40),(26,16)]:rect(d,(x,y,x+2,y+2),'#9d9674')
        else:
            line(d,[(9,27),(16,33),(19,34)],'#c0c6c7');line(d,[(43,39),(50,32),(53,28)],'#c0c6c7')
        return im
    colors=('#405c37','#527c3c','#6d963e','#8aaf48','#a8c35b') if season=='spring' else ('#3a5633','#496d35','#628737','#7a9c40','#95ad52')
    # silhouette union of chunky angular leaf clusters, with a bright upper-left and dark lower-right
    centers=[(31,13,12),(18,24,13),(43,25,13),(12,38,10),(30,32,16),(49,40,9),(20,48,13),(38,48,14),(28,59,9)]
    for cx,cy,s in sorted(centers,key=lambda p:p[1]):
        cx+=r.randrange(-2,3);cy+=r.randrange(-2,3)
        pts=[(cx-s,cy-3),(cx-s+2,cy-8),(cx-s+6,cy-s),(cx+2,cy-s-2),(cx+s-3,cy-s+3),(cx+s,cy-5),(cx+s+1,cy+4),(cx+s-4,cy+10),(cx+3,cy+12),(cx-4,cy+10),(cx-s+1,cy+7)]
        poly(d,pts,colors[0]);poly(d,[(x if j%2 else x+1,y+1) for j,(x,y) in enumerate(pts)],colors[1])
        poly(d,[(cx-s+3,cy),(cx-s+4,cy-7),(cx-4,cy-s+2),(cx+3,cy-s+1),(cx+s-4,cy-4),(cx+2,cy+5),(cx-5,cy+5)],colors[2])
        poly(d,[(cx-s+4,cy-4),(cx-5,cy-s+3),(cx+3,cy-s+2),(cx+5,cy-5),(cx-2,cy-1)],colors[3])
        for j in range(3):
            x=cx+r.randrange(-s//2,s//2+1);y=cy+r.randrange(-s//2,1);rect(d,(x,y,x+2,y+1),colors[4])
    return im
def fir(season):
    im,d=canvas(64,96);shadow(d,(10,81,56,91));rect(d,(29,61,35,86),'#584b36');rect(d,(29,65,31,85),'#96734b')
    cols=('#354b40','#41634b','#527950','#779258') if season!='winter' else ('#35474a','#475e5b','#687c77','#9baab0')
    for top,bottom,half in [(43,79,26),(31,66,23),(19,52,18),(9,38,13),(2,25,8)]:
        cx=32;pts=[(cx,top),(cx+half//2,top+16),(cx+half-2,bottom-10),(cx+half,bottom-3),(cx+half-7,bottom-1),(cx+half-10,bottom-5),(cx+5,bottom),(cx,bottom-4),(cx-7,bottom),(cx-half+7,bottom-3),(cx-half,bottom-1),(cx-half+3,bottom-11),(cx-half//2,top+17)]
        poly(d,pts,cols[0]);poly(d,[(cx,top+2),(cx+half//2,top+18),(cx+half-4,bottom-5),(cx+4,bottom-9),(cx,bottom-5),(cx-half+4,bottom-4),(cx-half//2,top+18)],cols[1]);poly(d,[(cx,top+4),(cx-2,top+19),(cx-5,bottom-11),(cx-half+5,bottom-7),(cx-half//2,top+19)],cols[2]);line(d,[(cx-2,top+12),(cx-half//2,bottom-10),(cx-half+6,bottom-7)],cols[3],2)
        if season=='winter':line(d,[(cx,top+9),(cx+half//2,bottom-13),(cx+half-5,bottom-8)],'#c1cbd0',3)
    return im
for s in SEASONS:
    save(birch(s,1),'objects',f'tree_{s}_01');save(fir(s),'objects',f'tree_{s}_02');save(birch(s,3),'objects',f'tree_{s}_03')
for i in range(1,4):
    im,d=canvas(32,32);shadow(d,(3,21,29,28)); shift=i-2
    pts=[(4,23),(5,15),(12,8+shift),(21,7-shift),(28,14),(29,22),(22,26),(10,26)]
    poly(d,pts,'#535653');poly(d,[(5,22),(7,15),(13,9+shift),(20,9-shift),(26,14),(23,21),(11,24)],'#92938a');poly(d,[(7,15),(13,9+shift),(20,9-shift),(23,14),(15,18),(10,17)],'#b7b6a5');poly(d,[(15,18),(23,14),(27,15),(28,22),(21,25),(19,21)],'#777b75');line(d,[(15,18),(13,23),(10,24)],'#6a706a');rect(d,(8,13,11,13),'#c4c0af');
    if i==1:poly(d,[(5,20),(9,19),(11,22),(9,24),(5,24)],'#778c50')
    if i==3:poly(d,[(18,10),(22,11),(24,15),(21,14)],'#9b9d91')
    save(im,'objects',f'rock_0{i}')
for s in SEASONS:
    for i in range(1,5):
        im,d=canvas(32,32);r=random.Random(200+i)
        stems='#597c3d' if s in ('spring','summer') else '#767665' if s=='autumn' else '#777f7e'
        for x,y in [(12,23),(19,25),(22,22)]:line(d,[(x,y),(x-2,y-6)],stems);line(d,[(x,y),(x+2,y-4)],stems)
        if s in ('spring','summer') and i in (1,3):
            for x,y in [(12,16),(20,18)]:
                c='#f3e8c9' if i==1 else '#d3b1bc';rect(d,(x-1,y-2,x+1,y+2),c);rect(d,(x-2,y-1,x+2,y+1),c);rect(d,(x,y,x,y),'#d7ad58')
        save(im,'decorations',f'decor_{s}_0{i}')
# shipping box, readable latch and embroidered cloth
im,d=canvas(32,32);shadow(d,(1,25,30,30));poly(d,[(3,10),(10,5),(29,5),(29,25),(23,29),(3,26)],'#593d2c');rect(d,(4,12,23,26),'#a77343');poly(d,[(24,12),(28,8),(28,24),(24,27)],'#805633');poly(d,[(4,10),(10,6),(28,6),(23,11)],'#d6a86a');
for y in (16,21,25):line(d,[(4,y),(23,y)],'#765035');line(d,[(5,y-1),(21,y-1)],'#ba8954')
rect(d,(4,12,6,26),'#d5a467');rect(d,(21,12,23,26),'#d5a467');rect(d,(12,12,15,17),'#4d4b42');rect(d,(13,13,14,15),'#c9c0a3');poly(d,[(18,6),(23,6),(18,11),(18,15),(13,15),(13,11)],'#eee0bc');rect(d,(15,12,16,13),'#b45744');save(im,'objects','shipping_01')
# house: 96x96, anchor at (48,80). footprint centered, front door with blue carved trims
for s in SEASONS:
    im,d=canvas(96,96);shadow(d,(8,76,88,88));
    # stone foundation and log facade
    rect(d,(14,48,82,80),'#503b30');rect(d,(17,51,79,76),'#a97748');rect(d,(14,77,82,82),'#696c62')
    for y in range(52,76,6):rect(d,(17,y,79,y+3),'#bc8a54');line(d,[(17,y+4),(79,y+4)],'#755035')
    for x in (14,78):
        for y in range(51,76,6):rect(d,(x,y,x+5,y+4),'#d1a26b');rect(d,(x+1,y+1,x+3,y+3),'#9c7048')
    # sloping roof with gable, blue-gray shingles
    poly(d,[(8,48),(38,11),(73,11),(91,43),(83,52),(7,52)],'#493f38')
    poly(d,[(38,13),(72,13),(88,43),(58,43)],'#74716b');poly(d,[(39,14),(57,43),(87,43),(71,14)],'#777a76')
    for y in range(19,44,5):line(d,[(41+(y-18)//2,y),(73+(y-18)//2,y)],'#555c59');line(d,[(42+(y-18)//2,y+1),(73+(y-18)//2,y+1)],'#92908a')
    poly(d,[(10,47),(38,12),(64,48)],'#513b2c');poly(d,[(17,45),(38,19),(58,45)],'#9a6a43')
    for y in (28,34,40,45):line(d,[(38-(y-20)*.77,y),(38+(y-20)*.77,y)],'#765139')
    line(d,[(9,48),(38,11),(66,48)],'#d1a46d',3);line(d,[(7,51),(66,51),(90,45)],'#534336',3)
    rect(d,(34,31,42,40),'#563c2e');rect(d,(35,32,41,38),'#9bb2ab');line(d,[(38,32),(38,38)],'#e6d9bb')
    rect(d,(66,3,75,25),'#8f5441');rect(d,(67,4,70,23),'#b87754');rect(d,(64,2,77,6),'#69473d');line(d,[(67,12),(74,12)],'#673f34');line(d,[(67,18),(74,18)],'#673f34')
    if s=='winter':
        poly(d,[(39,12),(72,12),(86,38),(77,39),(75,36),(67,38),(58,36)],'#c2cbd0');line(d,[(10,46),(38,12),(61,43)],'#d1d6d5',3)
    for x in (22,61):
        rect(d,(x-2,55,x+12,72),'#365e70');rect(d,(x,57,x+10,69),'#e1d7bc');rect(d,(x+2,59,x+8,67),'#d8b46c' if s in ('autumn','winter') else '#779caa');line(d,[(x+5,59),(x+5,67)],'#efe1bd');line(d,[(x+2,63),(x+8,63)],'#efe1bd');line(d,[(x-3,55),(x+4,52),(x+13,55)],'#8bb1b6',2);rect(d,(x-3,70,x+13,72),'#8bb1b6')
    rect(d,(41,56,55,78),'#523d2e');rect(d,(43,58,53,77),'#976844');line(d,[(47,59),(47,76)],'#735035');rect(d,(51,68,52,69),'#e1bf76');rect(d,(38,79,58,83),'#9d8669');rect(d,(36,84,60,86),'#776b59');save(im,'objects',f'house_{s}')
# crops, no baked soil. Native 32px sprites centered on ground tile.
for typ,maxstage in [('wheat',3),('potato',4)]:
    for n in range(maxstage+1):
        im,d=canvas(32,32);r=random.Random(100+n);base=26
        if n==0:
            for x,y in [(10,23),(16,26),(22,22)]:rect(d,(x,y,x+1,y+1),'#d2ae6c')
        elif typ=='wheat':
            for x in (9,13,17,21,24):
                h=5+5*n+r.randrange(0,3); top=base-h; c='#cca04c' if n==maxstage else '#668c43';line(d,[(x,base),(x,top+3)],'#4b6736' if n<maxstage else '#956e3b');line(d,[(x,base-3),(x-3,base-8)],c);line(d,[(x,base-5),(x+3,base-11)],c)
                if n>=2:
                    for yy in range(top,top+6,2):rect(d,(x-1,yy,x+1,yy+1),'#e4be63' if n==maxstage else '#a7b65d')
        else:
            for x in (10,16,22):
                h=4+3*n+r.randrange(2); y=base-h;line(d,[(16,base),(x,y)],'#56783b');ellipse(d,(x-4,y-3,x+1,y+1),'#456b38');ellipse(d,(x-1,y-4,x+4,y),'#7a9d4b');rect(d,(x,y-3,x+2,y-2),'#a6bd62')
            if n==maxstage:
                for x,y in [(10,26),(17,25),(23,26)]:ellipse(d,(x-3,y-3,x+3,y+2),'#a47b44');ellipse(d,(x-2,y-2,x+2,y+1),'#d7b36e');rect(d,(x-1,y-1,x,y-1),'#ebce8d')
            elif n==3:
                for x,y in [(10,12),(21,12)]:rect(d,(x-1,y-1,x+1,y+1),'#eee6d0');rect(d,(x,y,x,y),'#d6b761')
        save(im,'crops',f'{typ}_{n}')
    im,d=canvas(32,32)
    for x,y in [(10,17),(17,21),(23,16)]:line(d,[(16,27),(x,y),(x-3,y-3)],'#695a48',2);ellipse(d,(x-4,y-2,x,y+1),'#88725a')
    save(im,'crops',f'{typ}_rotten')
# Player: straw cap, linen shirt, red embroidered collar, dark trousers. Four directions and three walk frames.
for direction in ('down','up','left','right'):
    for frame in range(3):
        im,d=canvas(32,48); side=direction in ('left','right');back=direction=='up';step=0 if frame==0 else (2 if frame==1 else -2)
        shadow(d,(6,40,26,45));
        for x,dy in [(10,step),(17,-step)]:rect(d,(x,32,x+4,39+dy),'#474d47');rect(d,(x-1,38+dy,x+5,41+dy),'#594435');rect(d,(x,38+dy,x+4,39+dy),'#8d6746')
        poly(d,[(9,21),(22,21),(24,30),(21,35),(10,35),(7,30)],'#664f3b');rect(d,(10,22,21,32),'#d9c6a0');rect(d,(10,23,13,32),'#ae956f');rect(d,(8,23,10,30),'#e6d4ad');rect(d,(22,23,24,30),'#e6d4ad');rect(d,(8,30,10,32),'#d69d72');rect(d,(22,30,24,32),'#d69d72');rect(d,(10,32,21,34),'#76553c');rect(d,(15,32,17,33),'#d7ad65');
        if not back:rect(d,(15,22,16,28),'#ae4f3e');rect(d,(14,23,17,24),'#ae4f3e')
        poly(d,[(10,10),(21,10),(23,15),(21,21),(12,21),(9,17)],'#704c39');rect(d,(11,12,21,19),'#80583c' if back else '#e4b38a')
        if not back:
            if side:rect(d,(20,15,21,16),'#514337');rect(d,(22,16,23,17),'#e4b38a');rect(d,(19,19,21,20),'#a97454')
            else:rect(d,(12,15,13,16),'#514337');rect(d,(19,15,20,16),'#514337');rect(d,(15,18,17,19),'#b47a56')
        poly(d,[(5,11),(9,9),(11,5),(20,5),(23,9),(27,11),(25,13),(7,13)],'#765a35');poly(d,[(7,10),(11,8),(12,6),(20,6),(22,9),(25,10),(23,12),(8,12)],'#d4ae62');rect(d,(12,7,20,8),'#edce83');line(d,[(10,9),(22,9)],'#a87843')
        if direction=='left':im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        save(im,'player',f'player_{direction}_{frame}')
print('Pixel art generated')
