import {FOREST_AREA,FOREST_GATE_Y,ESTATE_GATE_Y} from '../config/locations.js';
import {forestPathAt} from '../config/paths.js';
import {hash} from './WorldSystem.js';
// Separate outdoor scene, not an expansion of farm mutation coordinates.
export const FOREST_TREES=(()=>{
 const points=[];for(let y of [1,4,7,13,16,19,22,25])for(let x=2;x<=35;x+=3){const n=hash(x+1010,y+2020);points.push({x:x+(n%3)-1,y:y+((n>>>8)%3)-1,n});}
 points.sort((a,b)=>a.n-b.n);return Object.freeze(Object.fromEntries(points.map((p,i)=>[p.x+','+p.y,Object.freeze(i%4===0?{type:'tree',variant:[4,4,1,2][Math.floor(i/4)%4]}:{type:'protectedTree',variant:1+((p.n>>>20)&1)})])));
})();
export function forestTileAt(x,y,state=null){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=FOREST_AREA.w||y>=FOREST_AREA.h)return null;
 const key=x+','+y,planted=state?.forestPlantings?.[key];
 return {x,y,location:'forest_01',open:true,terrain:forestPathAt(x,y)?'path':'grass',soil:'none',watered:false,crop:null,object:planted?planted.object:state?.forestChanges?.[key]===null?null:FOREST_TREES[key]||null,hits:planted?planted.hits||0:state?.forestChanges?.[key]||0,decoration:null,landmark:null,pond:null,variant:hash(x+1000,y+1000)%4};
}
export function transitionForest(state,direction){
 const {x,y}=state.player;if(Math.abs(y-(state.activeLocation==='farm'?ESTATE_GATE_Y:FOREST_GATE_Y))>.32)return false;
 let target=null;
 if(state.activeLocation==='farm'&&x<=.05&&['left','upLeft','downLeft'].includes(direction))target={id:'forest_01',x:FOREST_AREA.w-2};
 if(state.activeLocation==='forest_01'&&x>=FOREST_AREA.w-1-.05&&['right','upRight','downRight'].includes(direction))target={id:'farm',x:1};
 if(!target)return false;state.activeLocation=target.id;state.player={x:target.x,y:target.id==='farm'?ESTATE_GATE_Y:FOREST_GATE_Y};state.selectedTile=null;state.selectedTool=null;return true;
}
