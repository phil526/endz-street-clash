import {lastShot,winnerCamera} from './knockout.js'
import * as T from 'three'
const V=(...p)=>new T.Vector3(...p),mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp
const ease=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const yawed=(dir,side,ang,dist)=>dir.clone().multiplyScalar(Math.cos(ang)*dist).addScaledVector(side,Math.sin(ang)*dist)
const counters=new Set(['counter','parry','punish'])

// Opening distance, height, angle and direction of the signature move.
// Giggs starts low at his feet. Blade Brown looks down the lens. Dizzee
// gets a high, banked pass that follows the turn into the radio bursts.
const signatureShots=[
 [2.35,1.42,-.85, 1], [1.89,1.29,.73,-1], [3.41,.32,-.9,1],
 [2.93,.88,.58,-1], [1.71,1.55,-.33,1], [2.21,2.08,.76,-1], [1.95,1.66,-.38,1]
]

// Right is also the input basis. Cutaways use the free camera's orientation
// unless a grounded Rush locks the controls to its committed attack line.
export function director(camera){
 const right=V(1,0,0),centre=V(),aim=V(),normal=V()
 let yaw=0,seq=-1,dist=4.3,zoom=0,chase=0,portrait=false,lensExtra=0
 let crane=0,orbit=0,bank=0
 function frame(g,dt){
   const [a,b]=g.pair.map(f=>f.p),delta=b.clone().sub(a)
   const len=Math.hypot(delta.x,delta.z),spreadY=Math.abs(delta.y)
   const dir=V(delta.x,0,delta.z).normalize()
   if(!dir.lengthSq())dir.copy(right)
   const side=V(-dir.z,0,dir.x),air=ease(.35,3.3,Math.min(a.y,b.y))
   const mid=a.clone().lerp(b,.5).add(V(0,1,0))
   const aspect=camera.aspect,cut=g.seq!==seq||portrait!==(aspect<1)
   seq=g.seq;portrait=aspect<1
   const pov=portrait?Math.min(2.04,1.04/aspect):1
   // Near the ground keep a legible side view. A longer lens compresses
   // depth so both silhouettes stay the same size during a close exchange.
   const duel=(1-air)*(1-ease(.3,3,spreadY))*(1-ease(4.3,7.5,len))
   const intro=g.state==='intro'?1-ease(0,g.training?.68:1.4,g.age):0
   const cue=g.notice,accent=cue&&!g.super&&!g.finisher?1-ease(.02,.34,cue.age):0
   const slip=g.pair.find(f=>f.act==='sidestep'||f.act==='crossstep')
   const switching=slip?.act==='crossstep'||cue?.type==='switch'&&accent>.22
   const dodge=slip||switching||cue?.type==='evade'&&accent
   const parry=counters.has(cue?.type)?accent:0
   const parrySide=cue?.hero===g.pair[0]?1:-1
   const hold=g.grab?.progress||0
   const lift=ease(.2,.72,hold)*(1-ease(.77,1,hold))
   const slam=ease(.74,1,hold)
   const vfov=portrait?53:40+air*2-duel*5+parry*5+lift*6,tan=Math.tan(vfov*Math.PI/360)
   const focus=g.focus,launch=focus?.type==='up'||focus?.type==='slam'
   const fly=launch?Math.sin(Math.PI*clamp(focus.age/1.03,0,1)):0
   const moving=g.pair.some(f=>f.act==='run'||f.act==='dash')
   const long=(moving?ease(3.1,7.7,len):ease(4.3,8.6,len))*(1-ease(.66,3.3,spreadY))*(1-air)
   chase=cut?0:mix(chase,long,1-Math.exp(-dt*(long>chase?9:16)))
   const bias=mix(.32+air*.07,.11+.067*Math.sin(g.time*.66)+intro*.49,duel)
   let axis=Math.atan2(dir.z,dir.x)
   if(cut)yaw=axis+.64
   while(axis-yaw>Math.PI/2)axis-=Math.PI
   while(axis-yaw<-Math.PI/2)axis+=Math.PI
   const sign=dir.dot(right)<0?-1:1
   const goal=axis+mix(bias,1.22*sign,chase)
   // Keep the input axis still while one fighter crosses the other. The
   // orbit below is purely a lens move, so a buffered direction stays valid.
   if(!switching&&len>.2){
     const change=(goal-yaw)*(1-Math.exp(-dt*(dodge?5.6:5.4+duel*3.8)))
     yaw+=clamp(change,-dt*4.25,dt*4.25)
   }
   // The pair rotates as one unit while the hands are locked. Sample the
   // physical line of the grip each frame, even if the throw skips a beat.
   if(g.grab)yaw=mix(yaw,axis,ease(.16,.43,hold))
   // During a committed Rush, map up/down onto the exact lane normal.
   // Keep the old left/right ordering through the overhead cut and slip.
   if(g.super?.line){
     const v=g.super.dir,sign=right.dot(v)<0?-1:1
     yaw=Math.atan2(sign*v.z,sign*v.x)
   }
   right.set(Math.cos(yaw),0,Math.sin(yaw))
   // Lift over the moving feet on a slip, dip under a parry or a throw,
   // then follow the fall. Let the ground slide below an air pursuit.
   const rise=dodge?(switching?.49:.33):slam*.46-lift*.155-parry*.108
   const arc=parrySide*parry*.34+(g.grab?.a===g.pair[0]?1:-1)*(.095*lift-.16*slam)
     +fly*(focus?.hero===g.pair[0]?.27:-.27)
   const damp=1-Math.exp(-dt*19)
   crane=cut?0:mix(crane,rise,damp)
   orbit=cut?0:mix(orbit,arc,damp)
   const across=V(Math.cos(yaw+orbit),0,Math.sin(yaw+orbit))
   const back=V(-across.z,0,across.x)
   if(cut)centre.copy(mid)
   centre.lerp(mid,1-Math.exp(-dt*(launch?25:21)))
   const tilt=crane+mix(.14+.13*air+.095*ease(1,6,spreadY),.082+.018*Math.sin(g.time*.95)-.048*accent,duel)
   const spanX=Math.abs(delta.dot(across))*.5+.85
   const spanZ=Math.abs(delta.dot(back))*.5
   const padding=1.415-duel*.035+lift*.12-.068*parry
   const wanted=Math.max(spanX/(tan*aspect),(padding+spreadY*.49)/tan)+spanZ*.58
   dist=cut?wanted:mix(dist,wanted,1-Math.exp(-(dist<wanted?21:7.8)*dt))
   const r=Math.max(dist,wanted*.93)+intro*.93
   normal.copy(centre).addScaledVector(back,r*Math.cos(tilt));normal.y+=r*Math.sin(tilt)-intro*.86
   aim.copy(centre)
   let fov=vfov,roll=0
   if(chase>.001){
     // Frame the road past the player's shoulder. Rejoin the two-shot on a dash.
     const near=a.clone().addScaledVector(dir,-3.12*pov).addScaledVector(side,1.94*sign)
     near.y+=1.93+air*.34
     const far=a.clone().addScaledVector(dir,Math.min(len*.64,6.1))
     far.y+=1.08+(b.y-a.y)*.35
     if(portrait)near.addScaledVector(side,-sign*.55)
     normal.lerp(near,chase);aim.lerp(far,chase)
     fov=mix(vfov,portrait?54:48,chase)
   }
   const lean=launch?(focus.type==='slam'?-.08:.061)*fly:
     g.grab?.a?(g.grab.a===g.pair[0]?1:-1)*(.084*lift-.056*slam):
     accent?-parrySide*(.032*accent+.054*parry):.054*intro
   bank=cut?lean:mix(bank,lean,damp)
   roll=bank
   // Solve for the minimum pullback and vertical offset that keeps both
   // heads below the HUD and both sets of feet in frame, even during a slam.
   zoom=cut?0:mix(zoom,g.stop>0?1.36+parry*1.65:0,1-Math.exp(-26*dt))
   fov-=zoom
   const slope=Math.tan(fov*Math.PI/360)
   const away=normal.clone().sub(aim).normalize()
   const horizontal=V(away.z,0,-away.x).normalize()
   const vertical=V().crossVectors(away,horizontal)
   const top=portrait?.69:.626,bottom=.803
   let lo=-Infinity,hi=Infinity,extra=0
   for(const p of [a,b])for(let height of [-.18,2.09]){
     const off=p.clone().sub(normal);off.y+=height
     const depth=-off.dot(away),v=off.dot(vertical)
     lo=Math.max(lo,v-depth*top*slope)
     hi=Math.min(hi,v+depth*bottom*slope)
     extra=Math.max(extra,(Math.abs(off.dot(horizontal))+.44)/(.91*slope*aspect)-depth)
   }
   extra=Math.max(extra,(lo-hi)/(slope*(top+bottom)))
   const shift=clamp(0,lo-top*slope*extra,hi+bottom*slope*extra)
   aim.addScaledVector(vertical,shift)
   normal.addScaledVector(vertical,shift).addScaledVector(away,extra)
   const s=g.super,origin=normal.clone(),freeAim=aim.clone(),freeFov=fov
   const victory=!g.finisher&&g.state==='outro'&&g.winner>=0&&g.age>=.65
   if(g.lock){
     // Cut to the point where the two limbs actually brace. The normal
     // camera keeps tracking the feet underneath this short snap zoom.
     const {point,t,hold,duration}=g.lock
     const bind=ease(0,hold,t),away=1-ease(hold,duration,t)
     const aimY=point.y+.073
     aim.lerp(point.clone().setY(aimY),away)
     const arm=V(-right.z,0,right.x)
     const close=aim.clone().add(yawed(arm,right,.26-.44*bind,(2.54-.35*bind)*pov))
     close.y-=.18+.11*bind
     origin.lerp(close,away)
     fov=mix(fov,portrait?51:39,away);roll=mix(roll,.091-.179*bind,away)
   }else if(victory){
     const lens=winnerCamera(g.pair[g.winner],origin,aim,aspect,g.age-.65)
     fov=lens[0];roll=lens[1]
   }else if(g.finisher){
     if(s?.line&&!g.finisher.side)g.finisher.side=s.dir.dot(right)<0?-1:1
     const lens=lastShot(g.finisher,origin,aim,aspect,right)
     fov=lens[0];roll=lens[1]
   }else if(s?.type==='sonic'){
     const {t,a:hero,dir,target}=s,side=V(-dir.z,0,dir.x)
     const width=hero.distanceTo(target.p)
     if(t<.43){
       // Start on the shades and move out with the first pressure front.
       const k=ease(.074,.43,t)
       aim.copy(hero).addScaledVector(dir,.27+.41*k);aim.y+=1.65-.17*k
       if(s.mouth?.getWorldPosition)aim.lerp(s.mouth.getWorldPosition(V()).add(V(0,.074,0)),1-k)
       origin.copy(aim).add(yawed(dir,side,.36+.83*k,(.97+1.97*k)*Math.sqrt(pov)))
       origin.y-=.135+.36*k
       fov=portrait?52:39+5*k;roll=-.092+.16*k
     }else if(t<1.95){
       // Reverse the orbit behind the eye cut for the clipped consonants.
       const call=t<1.22,k=call?ease(.43,1.22,t):ease(1.22,1.95,t)
       const breathe=call?ease(.51,.72,t)*(1-ease(.74,1.04,t)):ease(1.74,1.92,t)
       const angle=call?1.01+.95*k:2.08-.56*k
       const scale=call?.91+.06*k+.13*breathe:1.07-.19*breathe
       const lens=(1.97+width*.72)*scale*pov
       aim.copy(hero).lerp(target.p,call?.48-.02*k:.42+.08*k);aim.y+=1.24
       origin.copy(aim).add(yawed(dir,side,angle,lens))
       origin.y+=call?.27+.69*k:-.65+.91*k
       roll=call?.094-.17*k:-.085+.16*k;fov=portrait?59:46
     }else{
       const k=clamp((t-1.95)/.7,0,1),out=ease(.44,1,k)
       aim.copy(hero).lerp(target.p,.51);aim.y+=1.27
       origin.copy(aim).add(yawed(dir,side,1.4+1.02*k,(2.39+.69*width)*pov))
       origin.y+=.17+2.3*k
       origin.lerp(normal,out);aim.lerp(freeAim,out)
       fov=mix(portrait?61:51,freeFov,out);roll=(.086-.27*k)*(1-out)
     }
   }else if(s){
     const {t,a:hero,target,type,dir}=s,id=s.f.id,victim=target.p
     const side=V(-dir.z,0,dir.x),fall=type==='fall',cross=type==='crossfire'
     // Pull down on the same side of the road after the lane shot, even
     // when the charge was fired right-to-left by an opposing fighter.
     if(s.line&&dir.dot(right)<0)side.negate()
     let out=0
     if(t<1.15){
       const q=t/1.15
       // Low-angle hero shots have a different arc and lens for each move.
       const [radius,height,start,turn]=signatureShots[id]
       const reveal=ease(.22,.93,q)
       const ang=fall?.83-q*1.19:cross?start+turn*reveal*.84:-.99+q*1.36
       const lens=fall?3.12+.86*q:cross?mix(radius,3.45,reveal):3.43-1.05*q
       aim.copy(hero);aim.y+=fall?1.17+.17*q:cross?mix(id===2?.74:1.41,1.16,reveal):1.14+.21*q
       const bias=[-.11,.19,.33,-.23,.13,-.31,.16][id]
       origin.copy(hero).add(yawed(dir,side,ang+bias,lens*Math.sqrt(pov)))
       origin.y+=fall?.48+.38*Math.sin(q*3):cross?mix(height,.61,reveal):.56+.58*q
       roll=fall?-.11+.13*q:cross?turn*(.12-.16*q):.163-.2*q
       fov=portrait?52:fall?45:cross?44:46
     }else if(t<1.95){
       const k=(t-1.15)/.8
       const width=hero.distanceTo(victim)
       if(fall||cross){
         // Follow the direction of the track. A low street-level angle reads
         // a floor wave and a high arc gives the spinning discs room to move.
         const sweep=[.38,-.79,.22,-.21,.67,-.54,.43][id]
         const theta=1.59+sweep*(k-.48)+(fall?.21:-.16)
         const high=[.44,1.23,-.31,.12,.89,.52,.33][id]
         const lens=((fall?2.81:2.56)+width*.72-.24*k)*pov
         aim.copy(hero).lerp(victim,.48);aim.y+=fall?1.24:1.36
         origin.copy(aim).add(yawed(dir,side,theta,lens))
         origin.y+=high+(fall?1.26-1.88*k:.63*k-.2)
         fov=portrait?58:fall?50:48;roll=sweep*(.15-.28*k)
       }else{
         aim.copy(hero).lerp(victim,.5);aim.y+=1.1
         const angle=1.92-.46*k+[.05,.21,-.22,.26,-.17,.09,-.13][id]
         origin.copy(aim).add(yawed(dir,side,angle,(3.11+width*.64-k*.69)*Math.sqrt(pov)))
         origin.y+=.38-.72*k
         roll=.105-.21*k;fov=portrait?54:46
       }
     }else{
       const k=clamp((t-1.95)/.7,0,1)
       if(fall||cross){
         const spread=hero.distanceTo(victim)
         aim.copy(hero).lerp(victim,fall?.55:.51);aim.y+=1.19
         const scale=fall?Math.sqrt(pov):pov
         const lens=(2.74+spread*(fall?.93:.68))*scale
         const angle=fall?1.75+.39*k:1.49+.89*k
         origin.copy(aim).add(yawed(dir,side,angle,lens))
         origin.y+=fall?.22+2.65*k:.64+2.87*k
         fov=portrait?59:fall?55:52;roll=.072-.18*k;out=ease(.43,1,k)
       }else{
         aim.copy(hero).lerp(s.target.p,.44);aim.y+=1.14
         origin.copy(hero).addScaledVector(dir,-3.7*pov).addScaledVector(side,2.2*pov)
         origin.y+=1.46+k*.37;fov=53;roll=.16-.24*k;out=ease(.42,1,k)
       }
       origin.lerp(normal,out);aim.lerp(freeAim,out)
       fov=mix(fov,freeFov,out);roll*=1-out
     }
   }
   // Cut from the illustrated eyes to a high side view. Keep the line
   // of attack and the defender's lateral escape visible in the same shot.
   if(s?.line&&s.elapsed>=.7&&s.elapsed<1.59&&!g.finisher){
     const {from,to}=s.line
     const release=s.dodge?ease(1.16,1.42,s.elapsed):0
     const cut=s.dodge?1:1-ease(1.18,1.59,s.elapsed)
     const drive=ease(.9,1.34,s.elapsed)
     const target=s.target.p
     const focus=from.clone().lerp(s.a,drive).lerp(target,.51)
     focus.y+=.88
     const reach=from.distanceTo(to)*(1-drive)
     const far=3.27+reach*.41
     const arm=V(-right.z,0,right.x)
     const lens=focus.clone().add(yawed(arm,right,.41-.42*drive,far*Math.sqrt(pov)))
     lens.y+=2.95+.19*reach+.28*drive
     aim.lerp(focus,cut);origin.lerp(lens,cut)
     fov=mix(fov,portrait?58:48,cut);roll=mix(roll,-.061+.114*drive,cut)
     if(release){
       origin.lerp(normal,release);aim.lerp(freeAim,release)
       fov=mix(fov,freeFov,release);roll=mix(roll,bank,release)
     }
   }
   if(s?.encore&&s.t<1.15){
     const pull=.14*(1-ease(.21,1.15,s.t))
     origin.lerp(aim,pull);roll+=pull*.44
   }
   // Let the final note hang before pulling out with the strike. Use
   // the same beat map as the animation, including the Sonic Shout stutter.
   if(s&&!s.dodge&&!g.finisher&&s.t>=1.15&&s.t<1.95){
     const hold=ease(1.67,1.86,s.t)*(1-ease(1.89,1.95,s.t))
     const hit=s.contact==null?0:1-ease(0,.135,s.t-s.contact)
     const weight=s.type==='rush'?.66:1
     aim.lerp(s.target.p.clone().add(V(0,1.28,0)),.07*hit*weight)
     origin.y+=.13*hit-.19*hold
     fov-=weight*(3.2*hold+1.53*hit)
   }
   origin.z=clamp(origin.z,-12,12);origin.x=clamp(origin.x,-27,27);origin.y=Math.max(origin.y,.29)
   // Track both ends of an attack. Keep the silhouettes in
   // the same shot even when the street edge limits the normal camera dolly.
   if(s&&(s.line&&s.elapsed>=.7||s.t>=(s.type==='sonic'?.43:1.15))&&!victory){
     const axis=origin.clone().sub(aim).normalize()
     const across=V(axis.z,0,-axis.x).normalize().applyAxisAngle(axis,roll)
     const up=V().crossVectors(axis,across)
     const tan=Math.tan(fov*Math.PI/360)
     let pull=0
     for(const p of [a,b])for(const height of [.1,1.98]){
       const v=p.clone().sub(origin);v.y+=height
       const need=Math.max((Math.abs(v.dot(across))+.41)/(.955*aspect),Math.abs(v.dot(up))/.89)
       pull=Math.max(pull,need/tan+v.dot(axis))
     }
     origin.addScaledVector(axis,pull)
     origin.y=Math.max(origin.y,.29)
   }

   camera.position.copy(origin)
   // A fixed position through hit-stop keeps the struck limb and line art
   // readable. The shake resumes on the simulation clock with the recoil.
   const shake=g.shake*(g.finisher?.elapsed<.2?.13:.72)
   camera.position.x+=shake*Math.sin(g.time*73)
   camera.position.y+=shake*.76*Math.sin(g.time*53+.6)
   camera.lookAt(aim);camera.rotateZ(roll);camera.updateMatrixWorld()
   // At the pavement the camera stops behind the last visible foreground
   // object. Widen its lens for large height differences on narrow screens.
   if(!s&&!g.finisher&&!victory&&!g.lock){
     let slope=0
     for(const p of [a,b])for(let h of [-.04,2.02]){
       const edge=p.clone();edge.y+=h
       edge.applyMatrix4(camera.matrixWorldInverse)
       const z=Math.max(.1,-edge.z)
       slope=Math.max(slope,(Math.abs(edge.x)+.3)/(.925*aspect*z),edge.y/(top*z),-edge.y/(bottom*z))
     }
     const more=Math.min(97,2*Math.atan(slope)*180/Math.PI)-fov
     lensExtra=Math.max(more,cut?0:lensExtra*Math.exp(-dt*7.8))
     fov+=lensExtra
   }else lensExtra=0
   camera.fov=fov;camera.updateProjectionMatrix()
   return aim
 }
 return {frame,right}
}
