// ART-07A: approved fence atlas, nine 40x40 padded slots, original 2x world scale.
export const FENCE=Object.freeze(Array.from({length:9},(_,i)=>Object.freeze({x:10+i,y:4})));
export const FENCE_ART=Object.freeze({es:0,horizontal:1,sw:2,verticalLeft:3,single:4,verticalRight:5,ne:6,horizontalAlt:7,nw:8});
export function builtFenceAt(state,x,y){return [true,'section'].includes(state.builtFences?.[x+','+y]);}
export function environmentFenceFrame(x,y){return fenceAt(x,y-1)||fenceAt(x,y+1)?1:0;}
export function fenceAt(x,y){return FENCE.some(p=>p.x===x&&p.y===y);}
export function fenceSprite(x,y,has=fenceAt){
 const n=has(x,y-1),e=has(x+1,y),s=has(x,y+1),w=has(x-1,y);
 if(e&&s&&!n&&!w)return FENCE_ART.es;
 if(s&&w&&!n&&!e)return FENCE_ART.sw;
 if(n&&e&&!s&&!w)return FENCE_ART.ne;
 if(n&&w&&!s&&!e)return FENCE_ART.nw;
 if(n||s)return FENCE_ART.verticalLeft;
 if(e||w)return FENCE_ART.horizontal;
 return FENCE_ART.single;
}
