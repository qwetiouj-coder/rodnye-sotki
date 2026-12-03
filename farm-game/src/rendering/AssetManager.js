import {ART_DATA} from '../config/art-data.js';
export class AssetManager{
 constructor(onChange=()=>{}){this.images=new Map();for(const [id,url] of Object.entries(ART_DATA)){const img=new Image();img.onload=()=>{this.images.set(id,img);onChange();};img.onerror=()=>console.warn('Missing art:',id);img.src=url;}}
 draw(ctx,id,x,y,w,h){const img=this.images.get(id);if(!img)return false;ctx.drawImage(img,x,y,w,h);return true;}
}
