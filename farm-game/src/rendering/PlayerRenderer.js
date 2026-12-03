export function drawPlayer(ctx,p,assets){if(!p)return;const x=Math.round(p.x*64+32),y=Math.round(p.y*64+40);const frame=p.moving?[1,0,2,0][Math.floor(p.phase/Math.PI)%4]:0;
 if((p.actionTool==='axe'||p.actionTool==='pickaxe'||p.actionTool==='hoe'||p.actionTool==='wateringCan'||p.actionTool==='harvest')&&p.actionTime>0){const img=assets.images?.get(p.actionTool==='wateringCan'?'watering_can_sheet':`${p.actionTool}_sheet`);if(img){const row=['down','left','right','up'].indexOf(p.direction);const pose=p.actionTime>.40?0:p.actionTime>.20?1:2;const water=p.actionTool==='wateringCan'&&pose===1;if(water&&p.direction==='up')drawWaterSpray(ctx,p,x,y);ctx.drawImage(img,pose*48,Math.max(0,row)*64,48,64,x-48,y-98,96,128);if(water&&p.direction!=='up')drawWaterSpray(ctx,p,x,y);return;}}
 if(!assets.draw(ctx,`player_${p.direction}_${frame}`,x-32,y-84,64,96)){ctx.fillStyle='#77553c';ctx.fillRect(x-9,y-32,18,32);ctx.fillStyle='#d5bc8a';ctx.fillRect(x-8,y-48,16,16);}
 if(p.actionTime>0){const sign=p.direction==='left'?-1:1,dx=sign*17,dy=p.direction==='up'?-25:-7;ctx.save();ctx.translate(x+dx,y+dy);ctx.rotate(sign*(.5-p.actionTime*3));ctx.fillStyle='#79543a';ctx.fillRect(-2,-24,4,26);ctx.fillStyle=p.actionTool==='wateringCan'?'#81b5cf':'#c3c6b9';ctx.fillRect(-8,-27,16,7);ctx.restore();}
}

// Small deterministic water particles, rendered independently of the generated character sheet.
function drawWaterSpray(ctx,p,x,y){
 const anchors={down:[36,45,0,1],left:[5,44,-1,0],right:[43,45,1,0],up:[39,44,0,-1]};
 const [sx,sy,dx,dy]=anchors[p.direction]??anchors.down;
 const fromX=x-48+sx*2,fromY=y-98+sy*2,toX=x+dx*64,toY=y+dy*64-8;
 const progress=Math.max(0,Math.min(1,(.40-p.actionTime)/.20));
 ctx.save();
 for(let i=0;i<6;i++){
  const t=(progress*1.6+i/6)%1,spread=(i%3-1)*5*t;
  const px=fromX+(toX-fromX)*t-dy*spread,py=fromY+(toY-fromY)*t+dx*spread-7*Math.sin(Math.PI*t);
  ctx.fillStyle=i%2?'#a7cbd4':'#709fae';ctx.fillRect(Math.round(px/2)*2,Math.round(py/2)*2,2,4);
 }
 ctx.restore();
}
