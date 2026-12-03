from pathlib import Path
from PIL import Image
import numpy as np
root=Path(__file__).resolve().parents[1]
im=Image.open(root/'art/source/ART-01.png').convert('RGB')
out=root/'public/assets/tiles'
# Crop inside each cell, excluding the dark separators.
xs=[(12,219),(237,434),(452,650),(670,869),(889,1089),(1107,1303),(1322,1522)]
def crop(c,y0,y1):
 return np.array(im.crop((*[xs[c][0],y0],xs[c][1],y1)).resize((32,32),Image.Resampling.BOX),dtype=float)
def save(name,a):
 Image.fromarray(np.uint8(np.clip(np.rint(a),0,255))).save(out/(name+'.png'))
# Shared perimeter for all interchangeable terrain variants. Interior remains image-derived.
def edges(a,ref):
 y,x=np.indices((32,32)); d=np.minimum.reduce([x,y,31-x,31-y]); w=np.clip(d/7,0,1)[...,None];return a*w+ref*(1-w)
def periodic(a):
 a=a.copy(); v=(a[:,0]+a[:,-1])/2;a[:,0]=a[:,-1]=v;v=(a[0]+a[-1])/2;a[0]=a[-1]=v;return a
base=crop(0,13,210); ref=periodic(base)
# Keep a calm majority grass texture; use the sheet's sparse flowers only in variants.
variants=[base,crop(4,13,210)*.45+base*.55,np.roll(base,5,axis=0),np.roll(base,7,axis=1)]
for season in ['spring','summer','autumn','winter']:
 for i,a in enumerate(variants,1):
  b=edges(a,ref)
  if season=='summer': b=b*[1.02,0.99,.91]
  if season=='autumn':
   g=b.mean(axis=2,keepdims=True);b=.24*b+.76*g; b=b*[.98,.96,.91]
  if season=='winter':
   # Use the generated snow cell, with shared edges for all variants.
   snow=crop(6,816,1010);b=periodic(snow)*[.79,.83,.88]
  save(f'grass_{season}_{i:02}',b)
for i,c in enumerate([5,6],1):
 a=crop(c,305,405);save(f'dirt_{i:02}',periodic(a))
a=crop(0,426,605);save('soil_dry',periodic(a));save('soil_wet',periodic(crop(4,426,605)))
# Verify every edge pairing for interchangeable grass tiles in each season.
for season in ['spring','summer','autumn','winter']:
 tiles=[np.array(Image.open(out/f'grass_{season}_{i:02}.png')).astype(int) for i in range(1,5)]
 for a in tiles:
  for b in tiles:
   assert np.array_equal(a[:,-1],b[:,0]);assert np.array_equal(a[-1],b[0])
for name in ['soil_dry','soil_wet','dirt_01','dirt_02']:
 a=np.array(Image.open(out/(name+'.png')));assert np.array_equal(a[:,0],a[:,-1]);assert np.array_equal(a[0],a[-1])
print('20 generated-source textures; all grass pairings and self-wrap edges match exactly')
# Render a mosaic for visual inspection.
preview=Image.new('RGB',(32*12,32*8));rng=np.random.default_rng(42)
for y in range(8):
 for x in range(12):
  name=f'grass_spring_{rng.choice([1,1,1,2,3,4]):02}' if y<5 or x<2 or x>9 else ('soil_dry' if x<6 else 'soil_wet')
  preview.paste(Image.open(out/(name+'.png')),(x*32,y*32))
preview.resize((768,512),Image.Resampling.NEAREST).save(root/'art/ground-preview.png')
