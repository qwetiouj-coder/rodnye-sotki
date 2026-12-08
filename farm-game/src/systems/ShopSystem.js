import {SHOP_OUTSIDE,SHOP_INSIDE,SHOP_ZINA} from '../config/shop.js';
const shopNorth=d=>['up','upLeft','upRight'].includes(d);
const shopSouth=d=>['down','downLeft','downRight'].includes(d);
export function shopAction(s,d){const x=Math.round(s.player.x),y=Math.round(s.player.y);
 if(s.activeLocation==='village_01'&&(x===SHOP_OUTSIDE.x||x===SHOP_OUTSIDE.x+1)&&y===SHOP_OUTSIDE.y&&shopNorth(d))return 'enterShop';
 if(s.activeLocation!=='shop_interior')return null;
 if(y===5&&(x===5||x===6)&&shopSouth(d))return 'exitShop';
 if(y===3&&x>=1&&x<=4&&shopNorth(d))return 'talkZina';
 if(y===SHOP_ZINA.y&&((x===SHOP_ZINA.x-1&&d==='right')||(x===SHOP_ZINA.x+1&&d==='left')))return 'talkZina';
 return null;
}
export function transitionShop(s,d){const a=shopAction(s,d);if(a!=='enterShop'&&a!=='exitShop')return false;
 s.activeLocation=a==='enterShop'?'shop_interior':'village_01';s.player={...(a==='enterShop'?SHOP_INSIDE:SHOP_OUTSIDE)};s.selectedTool=null;s.selectedTile=null;return true;
}
