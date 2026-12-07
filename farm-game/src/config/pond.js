// ART-06A: hand-checked collision layout matching the painted 12x10 atlas.
// "." untouched grass; b bank; # solid shoreline vegetation/stone; ~ water; = walkable dock.
export const POND=Object.freeze({x:6,y:17,w:12,h:10,rows:Object.freeze([
 '.bbbbbbb#b..',
 '.b#~~=~~#bb.',
 'b~~~~=~~~~~b',
 'b~~~~=~~~~~b',
 'b~~~~~~~~~~b',
 '~~~~~~~~~~~b',
 'b~~~~~~~~~~b',
 'b#~~~~~~~~b.',
 'bb~~~~~~~~b.',
 '..bbbbbbbb..'
])});
export const POND_PIER=Object.freeze([{x:11,y:18},{x:11,y:19},{x:11,y:20}].map(Object.freeze));
export function pondCell(x,y){
 const col=x-POND.x,row=y-POND.y;
 const kind=POND.rows[row]?.[col];
 if(!kind||kind==='.')return null;
 return {col,row,kind};
}
