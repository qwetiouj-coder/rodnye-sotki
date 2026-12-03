export function drawPlayer(ctx,p,assets){if(!p)return;const x=Math.round(p.x*64+32),y=Math.round(p.y*64+40);const frame=p.moving?[1,0,2,0][Math.floor(p.phase/Math.PI)%4]:0;
 if(!assets.draw(ctx,`player_${p.direction}_${frame}`,x-32,y-84,64,96)){ctx.fillStyle='#77553c';ctx.fillRect(x-9,y-32,18,32);ctx.fillStyle='#d5bc8a';ctx.fillRect(x-8,y-48,16,16);}
 if(p.actionTime>0){const sign=p.direction==='left'?-1:1,dx=sign*17,dy=p.direction==='up'?-25:-7;ctx.save();ctx.translate(x+dx,y+dy);ctx.rotate(sign*(.5-p.actionTime*3));ctx.fillStyle='#79543a';ctx.fillRect(-2,-24,4,26);ctx.fillStyle=p.actionTool==='wateringCan'?'#81b5cf':'#c3c6b9';ctx.fillRect(-8,-27,16,7);ctx.restore();}
}
