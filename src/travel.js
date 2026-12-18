// Authored travel is independent of the frame rate. Always sample from the
// cast positions, including when a knockout slows time down to a crawl.
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const {sin,cos,PI}=Math

function rush(s){
 const {f,from,to,side,dir,t}=s
 const q=clamp((t-1.15)/.25),swing=sin(PI*q)
 const run=clamp((t-1.4)/.55),step=sin(PI*run)
 let progress=ease(q),arc=0,lift=0,advance=0
 switch(f.id){
   case 0: // A foot race, then a hopping knee.
     arc=.46*sin(q*2*PI)*swing;lift=.13*swing+.17*ease((run-.57)/.43)
     break
   case 1: // Loop around the outside before planting the spinning heel.
     arc=-1.25*swing;lift=.55*swing+.14*step
     break
   case 2: // A delayed slip into two planted shots.
     progress=ease(q*q);arc=.52*swing;advance=.11*step
     break
   case 3:
     progress=q*q;advance=-.33*(1-ease(run)) * q+.18*run
     break
   case 4:
     progress=.6*ease(q/.47)+.4*ease((q-.47)/.53)
     arc=1.28*swing*sin(2*PI*q);lift=.14*swing
     break
   case 5:
     arc=.54*swing*sin(3*PI*q)+.41*step*sin(3*PI*run)
     advance=.1*step*sin(6*PI*run)
     break
   case 6:
     progress=.5*ease(q/.38)+.5*ease((q-.55)/.45)
     arc=-.66*swing;advance=.13*step*sin(run*4*PI)
 }
 f.p.lerpVectors(from,to,progress).addScaledVector(side,arc).addScaledVector(dir,advance)
 f.p.y+=lift
}

export function windup(s){
 const {f,target,from,dir,t,type}=s
 if(type==='rush'){rush(s);return}
 // At point-blank range the caster steps back and the pressure pushes the
 // opponent to make room. A planted guard cancels the suction and lift.
 const sonic=type==='sonic'
 const q=clamp((t-1.15)/.8),swell=sin(PI*q)
 const space=sonic?.45*ease((t-.44)/.21)+.55*ease((t-1.02)/.21):ease((t-.6)/.59)
 f.p.copy(from).addScaledVector(dir,-s.stepBack*ease(t/(sonic?.43:1.12)))
 target.p.copy(s.targetFrom).addScaledVector(dir,s.pushBack*space)
 if(s.quake){
   // Let the previous bounce settle, then close the gap for a physical
   // flurry. The target's feet follow a fresh arc for each impact.
   f.p.copy(from).addScaledVector(dir,Math.max(0,Math.hypot(from.x-s.targetFrom.x,from.z-s.targetFrom.z)-1.07)*ease((t-.56)/.54))
   target.p.copy(s.targetFrom)
   target.p.y*=1-ease(t/.54)
   if(!s.guard)for(const [i,beat] of s.move.beats.entries()){
     const k=clamp((t-beat)/.32)
     target.p.y+=(i===2?1.02:.29)*sin(PI*k)
   }
   return
 }
 if(sonic||s.guard)return
 const p=target.p
 if(type==='fall'){
   if(f.id===1)p.addScaledVector(dir,-.86*swell)
   if(f.id===4)p.addScaledVector(s.side,.44*swell)
   return
 }
 switch(f.id){
   case 0: // Jay's rails draw together before the discharge.
     p.y+=.32*swell;break
   case 1: // The record pulls the rival into its centre.
     p.addScaledVector(dir,-1.36*ease(q*1.36)).addScaledVector(s.side,.62*sin(q*2*PI))
     p.y+=.61*ease(q);break
   case 2:
     p.y+=.27*Math.max(0,sin((q-.56)*PI/.44));break
   case 3: // Each clap lifts and moves the target another notch.
     for(const beat of s.move.beats){
       const k=clamp((t-beat)/.27)
       p.addScaledVector(dir,.56*ease(k));p.y+=.42*sin(PI*k)
     }
     break
   case 4:
     p.addScaledVector(s.side,.65*sin(4*PI*q)*swell)
     p.addScaledVector(dir,.44*cos(4*PI*q)*swell)
     p.y+=1.35*ease(q);break
   case 5:
     p.addScaledVector(s.side,.19*sin(12*PI*q)*swell)
     p.y+=.35*Math.abs(sin(6*PI*q))*swell;break
 }
}

// Each lift converges to a playable two-shot with both fighters at the
// same height. The ground hit stays fixed at s.b for the scenery damage.
export function rise(s,q){
 const {f,target:b,dir,side,peak}=s
 const a=f.p,p=b.p,u=clamp(q*1.75),v=clamp((q-.19)/.73)
 const spin=sin(PI*u),follow=sin(PI*v)
 let up=1-(1-u)**3,chase=ease(v),drift=0,bend=0,lead=0
 switch(f.id){
   case 0: bend=sin(2*PI*v)*follow;chase=1-(1-v)**2;break
   case 1: drift=sin(2*PI*u)*1.45;bend=-1.85*follow;up=ease(u);break
   case 2: up=1-(1-u)**4;chase=ease(v*v);break
   case 3: up=ease(u)+.08*sin(2*PI*u)*spin;lead=-.63*follow;break
   case 4: drift=.58*sin(3*PI*u)*spin;bend=.87*sin(3*PI*v)*follow;break
   case 5: drift=1.22*spin*sin(4*PI*u);bend=-1.34*follow*cos(4*PI*v);break
   case 6: up=.54*ease(u*2)+.46*ease((u-.5)*2);bend=.81*follow;break
 }
 p.copy(s.b).addScaledVector(side,drift);p.y+=(peak-s.b.y)*up
 b.phase=clamp(q*1.6)
 a.lerpVectors(s.takeoff,s.destination,chase).addScaledVector(side,bend).addScaledVector(dir,lead)
}
