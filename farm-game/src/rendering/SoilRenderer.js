import {tileAt} from '../systems/WorldSystem.js';

// Visual autotiling only: retain the original 32x32 painted dry/wet soil PNGs.
// Cardinal neighbors N/E/S/W are bits 1/2/4/8; diagonals NE/SE/SW/NW are 16/32/64/128.
const SOIL_NEIGHBORS=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8],[1,-1,16],[1,1,32],[-1,1,64],[-1,-1,128]];
const SOIL_PROFILES=[
 [3,2,4,5,3,2,4,3],
 [3,4,2,3,5,4,2,3],
 [3,5,4,2,3,4,2,3],
 [3,2,3,4,2,5,4,3]
];
export function soilNeighborMask(state,x,y){
 let mask=0;
 for(const [dx,dy,bit] of SOIL_NEIGHBORS){
  const q=tileAt(state,x+dx,y+dy);
  if(q?.open&&q.soil==='tilled'&&!q.landmark)mask|=bit;
 }
 return mask;
}
function soilInset(i,variant,side){
 // Equal endpoints guarantee that two exposed edges meet without a jump at a tile seam.
 const p=SOIL_PROFILES[(variant+side)%4],t=i*7/31,k=Math.floor(t);
 return Math.round(p[k]+(p[Math.min(k+1,7)]-p[k])*(t-k));
}
export function soilContainsPixel(mask,variant,x,y){
 const n=!!(mask&1),e=!!(mask&2),s=!!(mask&4),w=!!(mask&8),r=31-x,b=31-y;
 if((!n&&y<soilInset(x,variant,0))||(!e&&r<soilInset(y,variant,1))||
    (!s&&b<soilInset(x,variant,2))||(!w&&x<soilInset(y,variant,3)))return false;
 // Round outer corners; notch concave corners only if their diagonal is grass.
 if((!n&&!w&&x+y<10)||(!n&&!e&&r+y<10)||
    (!s&&!e&&r+b<10)||(!s&&!w&&x+b<10))return false;
 if((n&&w&&!(mask&128)&&x+y<3)||(n&&e&&!(mask&16)&&r+y<3)||
    (s&&e&&!(mask&32)&&r+b<3)||(s&&w&&!(mask&64)&&x+b<3))return false;
 return true;
}
// Use pixels from the interior of the same original painting on joined edges,
// removing its baked rectangular rim. No new colors or generated textures.
function soilSampleAxis(i,negative,positive){
 if(negative&&i<3)return 6-i;
 if(positive&&i>28)return 56-i;
 return i;
}
const soilTextureCache=new WeakMap();
export function soilTexture(image,mask,variant){
 let entry=soilTextureCache.get(image);
 if(!entry){
  const source=document.createElement('canvas');source.width=source.height=32;
  const g=source.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(image,0,0,32,32);
  entry={pixels:g.getImageData(0,0,32,32).data,variants:new Map()};soilTextureCache.set(image,entry);
 }
 const key=(mask&255)*4+(variant&3);
 if(entry.variants.has(key))return entry.variants.get(key);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
 const ctx=canvas.getContext('2d'),out=ctx.createImageData(32,32);
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  if(!soilContainsPixel(mask,variant&3,x,y))continue;
  const sx=soilSampleAxis(x,mask&8,mask&2),sy=soilSampleAxis(y,mask&1,mask&4);
  const a=(sy*32+sx)*4,b=(y*32+x)*4;
  out.data[b]=entry.pixels[a];out.data[b+1]=entry.pixels[a+1];
  out.data[b+2]=entry.pixels[a+2];out.data[b+3]=entry.pixels[a+3];
 }
 ctx.putImageData(out,0,0);entry.variants.set(key,canvas);return canvas;
}

// Nine painted positions, row-major NW/N/NE/W/C/E/SW/S/SE.
// Opposite exposed sides use the center on that axis plus the existing contour.
export function soilAtlasRole(mask){
 const n=!!(mask&1),e=!!(mask&2),s=!!(mask&4),w=!!(mask&8);
 const col=w===e?1:w?2:0,row=n===s?1:n?2:0;
 return row*3+col;
}
const soilAtlasCache=new WeakMap();
function soilAtlasEntry(image){
 let entry=soilAtlasCache.get(image);if(entry)return entry;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
 const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(image,0,0,96,96);
 const pixels=g.getImageData(0,0,96,96).data,tiles=[];
 // Fill transparent source texels from the nearest painted texel in that role.
 // The stable contour mask decides final visibility, including narrow and L-shaped beds.
 for(let role=0;role<9;role++){
  const ox=role%3*32,oy=Math.floor(role/3)*32,painted=[],tile=new Uint8ClampedArray(32*32*4);
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=((oy+y)*96+ox+x)*4;if(pixels[i+3])painted.push([x,y,i]);}
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
   let i=((oy+y)*96+ox+x)*4;
   if(!pixels[i+3]){let best=Infinity;for(const [sx,sy,j] of painted){const d=(sx-x)**2+(sy-y)**2;if(d<best){best=d;i=j;}}}
   tile.set(pixels.subarray(i,i+4),(y*32+x)*4);
  }
  tiles.push(tile);
 }
 entry={tiles,variants:new Map()};soilAtlasCache.set(image,entry);return entry;
}
export function soilAtlasTexture(image,mask,variant){
 const entry=soilAtlasEntry(image),key=(mask&255)*4+(variant&3);
 if(entry.variants.has(key))return entry.variants.get(key);
 const tile=entry.tiles[soilAtlasRole(mask)],center=entry.tiles[4];
 const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
 const ctx=canvas.getContext('2d'),out=ctx.createImageData(32,32);
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  if(!soilContainsPixel(mask,variant&3,x,y))continue;
  const i=(y*32+x)*4;
  // Transition over four source pixels, rather than a hard one-pixel seam.
  // At the joined edge the shared center sample remains identical on both sides.
  const dx=Math.min(mask&8?x:32,mask&2?31-x:32);
  const dy=Math.min(mask&1?y:32,mask&4?31-y:32);
  const wx=Math.max(0,1-dx/4),wy=Math.max(0,1-dy/4);
  const jx=(y*32+16)*4,jy=(16*32+x)*4,jxy=(16*32+16)*4;
  for(let k=0;k<3;k++)out.data[i+k]=Math.round(
   tile[i+k]*(1-wx)*(1-wy)+center[jx+k]*wx*(1-wy)+
   center[jy+k]*(1-wx)*wy+center[jxy+k]*wx*wy);
  out.data[i+3]=255;
 }
 ctx.putImageData(out,0,0);entry.variants.set(key,canvas);return canvas;
}

export function drawSoilTile(ctx,assets,state,q,px,py,t){
 const atlas=assets.images?.get(q.watered?'soil_chernozem_wet':'soil_chernozem_dry');
 const mask=soilNeighborMask(state,q.x,q.y);
 if(atlas){ctx.drawImage(soilAtlasTexture(atlas,mask,q.variant&3),px,py,t,t);return;}
 const id=q.watered?'soil_wet':'soil_dry',img=assets.images?.get(id);
 // During loading or in a non-image rendering probe use the existing fallback.
 if(!img){assets.draw(ctx,id,px,py,t,t);return;}
 ctx.drawImage(soilTexture(img,mask,q.variant&3),px,py,t,t);
}
