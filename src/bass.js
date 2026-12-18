// Big Narstie's carry sends the rival out first. Both paths are sampled in
// simulation time so a hit stop, a slow device or the opposite slot cannot
// give a different landing. The street and the duel share these bounds.
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))

export function startCarry(game,a,b,dir){
 const room=(p,d,r)=>d?(r*Math.sign(d)-p)/d:Infinity
 const space=Math.max(0,Math.min(room(b.p.x,dir.x,18),room(b.p.z,dir.z,4.8)))
 const wall=space<=5.3,travel=Math.min(space,5.3)
 const rebound=wall?Math.min(.88,.2+travel*.28):0
 const end=b.p.clone().addScaledVector(dir,travel-rebound).setY(0)
 a.haul={from:a.p.clone(),to:end.clone().addScaledVector(dir,-1.09),time:0,lead:true}
 b.haul={from:b.p.clone(),to:end,time:0,dir,wall,travel,rebound}
 a.extended=true;a.airAttacks=0;a.comboLeft=1.36
 a.hover=a.follow=0;a.flight=false
 a.route='carry';a.labelLeft=1.23
 a.v.set(0,0,0);b.v.set(0,0,0)
 game.focus={hero:a,type:'up',age:0}
 game.sound.play('carry',undefined,a.id)
 game.accent('carry',a)
}
export function carryPath(game,f,dt){
 const h=f.haul
 h.time+=dt
 const t=clamp(h.time/(h.lead?.56:.5))
 if(h.lead){
   f.p.lerpVectors(h.from,h.to,ease((t-.17)/.83))
   f.p.y=h.from.y*(1-ease((t-.085)/.82))
 }else{
   const u=clamp(t/(h.wall?.55:1))
   const dist=h.travel*(2*u-u*u)-h.rebound*ease((t-.55)/.45)
   f.p.copy(h.from).addScaledVector(h.dir,dist)
   f.p.y=h.from.y*(1-t*t)+.85*4*t*(1-t)
   if(h.wall&&!h.bounced&&t>=.55){
     h.bounced=true
     game.damage('splat',f.p,h.dir)
     game.burst('splat',f.p.clone().setY(f.p.y+1),'#ffae30',1.45,.45,h.dir)
     game.shake=.12;game.stop=.071
     game.sound.play('splat',undefined,f.id)
     game.accent('splat',f)
   }
 }
 if(t===1){
   f.haul=null;f.v.set(0,h.lead?0:4.1,0)
   game.burst('dust',f.p,'#ffdcaa',h.lead?.85:1.33,.35)
   if(!h.lead){
     game.damage('crash',f.p,h.dir)
     game.sound.play('land');game.shake=.068
   }
 }
}
// Armour trades health for staying in the wind-up. Once consumed, the
// charging fighter is vulnerable again even before his fist arrives.
export function braced(f){
 return f.attack?.armour&&!f.armourSpent&&!f.connected&&f.phase>=.045&&f.phase<f.attack.contact
}
