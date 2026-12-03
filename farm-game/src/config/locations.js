import {CONFIG} from './game.js';
export const LOCATIONS=Object.freeze([{id:'farm',name:'Усадьба',x:0,y:0,w:CONFIG.farmWidth,h:CONFIG.farmHeight,focus:[8.5,8.5],type:'farm'}]);
export const WORLD_BOUNDS=Object.freeze({minX:0,minY:0,maxX:CONFIG.farmWidth,maxY:CONFIG.farmHeight});
export const LANDMARKS=Object.freeze([{id:'shipping',type:'shipping',name:'Ларь отгрузки',x:9,y:6,location:'farm',description:'Продажа на следующий игровой день.'},{id:'home',type:'house',name:'Дом',x:10,y:3,w:5,h:3,location:'farm',description:'Здесь можно лечь спать.'},{id:'well',type:'well',name:'Колодец',x:6,y:4,w:2,h:2,location:'farm',description:'Деревенский колодец.'}]);
export const HOME_DOOR=Object.freeze({x:10,y:6});
export const WELL_ACCESS=Object.freeze({x:7,y:6});
