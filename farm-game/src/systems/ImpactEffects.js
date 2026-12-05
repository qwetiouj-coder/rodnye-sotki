// Transient pixel effects only; do not touch game state or generated art.
const IMPACT_STYLE=Object.freeze({axe:{colors:['#a66c3f','#d5aa69','#704526'],count:12,y:38},pickaxe:{colors:['#92999d','#d5d9d4','#626b70'],count:11,y:46},hoe:{colors:['#74513a','#a47a51','#4c3527'],count:10,y:43}});
export class ImpactEffects {
 constructor(random=Math.random){this.random=random;this.particles=[];this.shakes=new Map();}
 hit(tool,x,y,actorX,actorY,shake=true){
  const style=IMPACT_STYLE[tool];if(!style)return;
  if(tool==='axe'&&shake)this.shakes.set(`${x},${y}`,0);
  else if(tool==='axe')this.shakes.delete(`${x},${y}`);
  const px=x*64+32,py=y*64+style.y;
  const dx=actorX-x,dy=actorY-y,d=Math.hypot(dx,dy)||1;
  for(let i=0;i<style.count;i++){
   const angle=this.random()*Math.PI*2,speed=30+this.random()*95;
   const vx=Math.cos(angle)*speed+dx/d*28,vy=Math.sin(angle)*speed*.55+dy/d*20-45;
   this.particles.push({x:px+(this.random()-.5)*8,y:py+(this.random()-.5)*5,vx,vy,size:this.random()<.25?4:2,life:.28+this.random()*.32,age:0,color:style.colors[i%style.colors.length],tool});
  }
  if(this.particles.length>96)this.particles.splice(0,this.particles.length-96);
 }
 update(dt){if(!Number.isFinite(dt)||dt<=0)return;for(const [key,age] of this.shakes){if(age+dt>=.32)this.shakes.delete(key);else this.shakes.set(key,age+dt);}
  for(const p of this.particles){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt+95*dt*dt;p.vy+=190*dt;}
  this.particles=this.particles.filter(p=>p.age<p.life);
 }
 shakeAngle(x,y){const age=this.shakes.get(`${x},${y}`);return age===undefined?0:Math.sin(age*2*Math.PI*12)*.045*(1-age/.32);}
}
