import {CONFIG} from './game.js';
export const LOCATIONS=Object.freeze([{id:'farm',name:'Усадьба',x:0,y:0,w:CONFIG.farmWidth,h:CONFIG.farmHeight,focus:[17.5,15.5],type:'farm'}]);
export const FOREST_AREA=Object.freeze({id:"forest_01",name:"Лес",w:40,h:28,minX:0,minY:0,maxX:40,maxY:28,focus:[38.5,10.5]});
export const FOREST_GATE_Y=10;
export const ESTATE_GATE_Y=13;
export const WORLD_BOUNDS=Object.freeze({minX:0,minY:0,maxX:CONFIG.farmWidth,maxY:CONFIG.farmHeight});
export const LANDMARKS=Object.freeze([{id:'shipping',type:'shipping',name:'Ларь отгрузки',x:22,y:13,location:'farm',description:'Продажа на следующий игровой день.'},{id:'home',type:'house',name:'Дом',x:13,y:11,w:5,h:3,location:'farm',description:'Вход с крыльца справа.'},{id:'barn',type:'barn',name:'Сарай',x:20,y:8,w:4,h:3,location:'farm',description:'Хозяйственная постройка. Вход через ворота.'},{id:'well',type:'well',name:'Колодец',x:19,y:12,w:2,h:2,location:'farm',description:'Деревенский колодец.'}]);
export const HOME_DOOR=Object.freeze({x:13,y:14});
export const WELL_ACCESS=Object.freeze({x:20,y:14});

// HOME_DOOR remains the historic migration-safe outdoor coordinate.
export const HOME_ENTRANCE=Object.freeze({x:17,y:14});
export const HOME_ROOM=Object.freeze({id:'home',name:'Дом',w:5,h:3,focus:[2.5,1.5],minX:0,minY:0,maxX:5,maxY:3});
export const HOME_INSIDE_DOOR=Object.freeze({x:2,y:2});
export const HOME_BED=Object.freeze({x:4,y:1,w:1,h:2,sprite:"bed_01"});
export const HOME_SLEEP_SPOT=Object.freeze({x:3,y:2});

export const HOME_WINDOW=Object.freeze({x:1,y:-2,sprite:'home_window_8x32'});
export const HOME_HATCH=Object.freeze({x:0,y:0,sprite:'cellar_hatch'});
export const CELLAR_LADDER=Object.freeze({x:HOME_HATCH.x,y:-3,w:1,h:3,sprite:'cellar_ladder'});
export const CELLAR_ROOM=Object.freeze({...HOME_ROOM,id:'cellar',name:'Кладовка'});
export const CELLAR_CRATES=Object.freeze([[0,1],[0,2],[4,1],[4,2]].map(([x,y],i)=>Object.freeze({id:'crate'+(i+1),x,y,frame:i})));
export const CELLAR_LANDING=Object.freeze({x:1,y:0});
export const HOME_STOVE=Object.freeze({x:2,y:0,w:2,h:1,sprite:"stove_01"});

export const BARN_ENTRANCE=Object.freeze({x:22,y:11});
export const BARN_ROOM=Object.freeze({id:'barn',name:'Сарай',w:6,h:3,focus:[3,1],minX:0,minY:0,maxX:6,maxY:3});
export const BARN_INSIDE_DOOR=Object.freeze({x:3,y:2});
export const BARN_RACKS=Object.freeze([0,2,4].map((x,i)=>Object.freeze({id:'rack'+(i+1),x,y:0,w:2,h:1,sprite:'barn_shelf_02'})));
// Historical dev.46–52 shelves for legacy save validation only.
export const BARN_SHELVES=Object.freeze([{x:0,y:0},{x:0,y:3},{x:3,y:0},{x:3,y:3}].map(p=>Object.freeze({...p,w:2,h:1,sprite:'barn_shelf_01'})));
