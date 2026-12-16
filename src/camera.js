import {lastShot,winnerCamera} from './knockout.js'
import * as T from 'three'
const V=(...p)=>new T.Vector3(...p),mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp
const ease=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const yawed=(dir,side,ang,dist)=>dir.clone().multiplyScalar(Math.cos(ang)*dist).addScaledVector(side,Math.sin(ang)*dist)

// Right is also the input basis. Only the free-fight camera writes to it,
// preventing cutaways from flipping movement when play resumes.
export function director(camera){
 const right=V(1,0,0),centre=V(),aim=V(),normal=V()
 let yaw=0,seq=-1,dist=4.3,zoom=0,chase=0,portrait=false,lensExtra=0
 function frame(g,dt){
   const [a,b]=g.pair.map(f=>f.p),delta=b.clone().sub(a)
   const len=Math.hypot(delta.x,delta.z),spreadY=Math.abs(delta.y)
   const dir=V(delta.x,0,delta.z).normalize()
   if(!dir.lengthSq())dir.copy(right)
   const side=V(-dir.z,0,dir.x),air=ease(2,9,Math.min(a.y,b.y))
   const mid=a.clone().lerp(b,.5).add(V(0,1,0))
   const aspect=camera.aspect,cut=g.seq!==seq||portrait!==(aspect<1)
   seq=g.seq;portrait=aspect<1
   const pov=portrait?Math.min(2.04,1.04/aspect):1
   // Near the ground keep a legible side view. A longer lens compresses
   // depth so both silhouettes stay the same size during a close exchange.
   const duel=(1-air)*(1-ease(.3,3,spreadY))*(1-ease(4.3,7.5,len))
   const intro=g.state==='intro'?1-ease(0,g.training?.68:1.4,g.age):0
   const cue=g.notice,accent=cue&&!g.super&&!g.finisher?1-ease(.02,.34,cue.age):0
   const vfov=portrait?53:40+air*3-duel*5,tan=Math.tan(vfov*Math.PI/360)
   const focus=g.focus,launch=focus?.type==='up'||focus?.type==='slam'
   const fly=launch?Math.sin(Math.PI*focus.age/1.34):0
   const long=ease(4.3,8.6,len)*(1-ease(1.1,4.9,spreadY))
   chase=cut?0:mix(chase,long,1-Math.exp(-dt*(long>chase?9:16)))
   const bias=mix(.38+air*.21,.094+.087*Math.sin(g.time*.66)+intro*.49,duel)
   let axis=Math.atan2(dir.z,dir.x)
   if(cut)yaw=axis+.64
   while(axis-yaw>Math.PI/2)axis-=Math.PI
   while(axis-yaw<-Math.PI/2)axis+=Math.PI
   const sign=dir.dot(right)<0?-1:1
   const goal=axis+mix(bias,1.22*sign,chase)
   yaw=mix(yaw,goal,1-Math.exp(-dt*(5.4+duel*3.8)))
   right.set(Math.cos(yaw),0,Math.sin(yaw))
   const back=V(-right.z,0,right.x)
   if(cut)centre.copy(mid)
   centre.lerp(mid,1-Math.exp(-dt*(launch?25:21)))
   const tilt=mix(.14+.16*air+.127*ease(1,6,spreadY),.082+.018*Math.sin(g.time*.95)-.048*accent,duel)
   const spanX=Math.abs(delta.dot(right))*.5+.85
   const spanZ=Math.abs(delta.dot(back))*.5
   const wanted=Math.max(spanX/(tan*aspect),(1.42+spreadY*.56-duel*.035)/tan)+spanZ*.81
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
   if(launch)roll=(focus.type==='slam'?-.08:.068)*fly
   else if(accent)roll=accent*(cue.hero===g.pair[0]?-.032:.032)
   else if(intro)roll=.054*intro
   // Solve for the minimum pullback and vertical offset that keeps both
   // heads below the HUD and both sets of feet in frame, even during a slam.
   zoom=mix(zoom,g.stop>0?2.55:0,1-Math.exp(-26*dt))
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
   if(victory){
     const lens=winnerCamera(g.pair[g.winner],origin,aim,aspect,g.age-.65)
     fov=lens[0];roll=lens[1]
   }else if(g.finisher){
     const lens=lastShot(g.finisher,origin,aim,aspect,right)
     fov=lens[0];roll=lens[1]
   }else if(s?.type==='sonic'){
     const {t,a:hero,dir,target}=s,side=V(-dir.z,0,dir.x)
     const width=hero.distanceTo(target.p)
     if(t<.43){
       // Start in close, then follow the first call out of his mouth.
       const k=ease(0,.43,t)
       aim.copy(hero).addScaledVector(dir,.27+.36*k);aim.y+=1.61-.12*k
       origin.copy(aim).add(yawed(dir,side,.46+.67*k,(1.46+1.14*k)*Math.sqrt(pov)))
       origin.y-=.25+.21*k
       fov=portrait?54:42;roll=-.12+.16*k
     }else if(t<1.95){
       // Reverse the orbit behind the eye cut for the clipped consonants.
       const call=t<1.22,k=call?ease(.43,1.22,t):ease(1.22,1.95,t)
       const angle=call?1.01+.8*k:1.97-.59*k
       const scale=call?.95+.07*k:.9+.13*k
       const lens=(1.97+width*.72)*scale*pov
       aim.copy(hero).lerp(target.p,call?.48-.02*k:.42+.08*k);aim.y+=1.24
       origin.copy(aim).add(yawed(dir,side,angle,lens))
       origin.y+=call?.27+.57*k:-.72+.85*k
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
     let out=0
     if(t<1.15){
       const q=t/1.15
       // Low-angle hero shots have a different arc and lens for each move.
       const ang=fall?.83-q*1.19:cross?-.68+q*.83:-.99+q*1.36
       const lens=fall?3.12+.86*q:cross?4.34-1.29*q:3.43-1.05*q
       aim.copy(hero);aim.y+=fall?1.17+.17*q:cross?1.04:1.14+.21*q
       const bias=[-.11,.19,.33,-.23,.13,-.31,.16][id]
       origin.copy(hero).add(yawed(dir,side,ang+bias,lens*Math.sqrt(pov)))
       origin.y+=fall?.48+.38*Math.sin(q*3):cross?1.66-1.1*q:.56+.58*q
       roll=fall?-.11+.13*q:cross?.064-.08*q:.163-.2*q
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
   if(s?.encore&&s.t<1.15){
     const pull=.14*(1-ease(.21,1.15,s.t))
     origin.lerp(aim,pull);roll+=pull*.44
   }
   origin.z=clamp(origin.z,-12,12);origin.x=clamp(origin.x,-27,27);origin.y=Math.max(origin.y,.29)
   // Track both ends of an attack. Keep the silhouettes in
   // the same shot even when the street edge limits the normal camera dolly.
   if(s&&s.t>=(s.type==='sonic'?.43:1.15)){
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
   camera.position.x+=g.shake*(Math.random()-.5)*1.72;camera.position.y+=g.shake*(Math.random()-.5)*1.62
   camera.lookAt(aim);camera.rotateZ(roll);camera.updateMatrixWorld()
   // At the pavement the camera stops behind the last visible foreground
   // object. Widen its lens for large height differences on narrow screens.
   if(!s&&!g.finisher&&!victory){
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
