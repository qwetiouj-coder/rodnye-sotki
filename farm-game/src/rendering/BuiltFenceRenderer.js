// ART-07A source pixels are unchanged. Compose arms on a shared 32px native grid.
// A vertical half-span uses two projected posts; horizontal halves meet at x=16.
export function drawConnectedBuiltFence(ctx,assets,x,y,has){
 const img=assets.images?.get('fence_atlas_01');if(!img)return;
 const px=x*64,py=y*64;
 const n=has(x,y-1),e=has(x+1,y),s=has(x,y+1),w=has(x-1,y);
 if(!n&&!e&&!s&&!w){ctx.drawImage(img,40,40,40,40,px-8,py-20,80,80);return;}
 // North/south half spans end at the central or next boundary anchor.
 if(n)ctx.drawImage(img,13,42,14,34,px+18,py-16,28,68);
 if(s)ctx.drawImage(img,13,42,14,34,px+18,py+16,28,68);
 if(w)ctx.drawImage(img,44,16,16,20,px,py+12,32,40);
 if(e)ctx.drawImage(img,60,16,16,20,px+32,py+12,32,40);
 // The horizontal post caps the junction and hides the seam between both halves.
 if(w||e)ctx.drawImage(img,56,16,8,20,px+24,py+12,16,40);
}
