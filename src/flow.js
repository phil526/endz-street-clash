import {styles} from './combos.js'

// The link values are fractions of the current animation that must play before
// the next buffered normal. They leave the attack's contact keyframe intact.
const cadence=[
 [.64,.86,.54,.72,.78], // Jay
 [.72,.79,.51,.74,.8],  // Ren
 [.68,.76,.88,.55,.81], // Giggs plants after the middle kick
 [.68,.71,.77,.59,.81], // Big Narstie plants before swinging through
 [.63,.69,.58,.71,.77], // Blade
 [.54,.68,.51,.81,.65], // Dizzee's double time
 [.64,.93,.51,.76,.82]  // D Double E
]
const drift=[1.16,1.09,1.18,1.34,1.07,1.24,1.14]
const step=[.27,.25,.28,.3,.24,.21,.23]
const angles=[1.22,1.31,1.17,1.06,1.23,1.4,1.36]
const arc=[3.6,1.6,2.8,1.25,2.6]
const heavyRain=[3.15,1.23,3.38,1.13,.32]
const redLine=[2.9,1.4,2.7,1.15,.47],doubleUp=[1.6,2.6,.58,2.4,1.3]
const yaw=Math.atan2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const rotate=(v,angle)=>{
 const x=v.x,z=v.z,c=Math.cos(angle),s=Math.sin(angle)
 return v.set(x*c+z*s,0,z*c-x*s)
}
export function turn(f,to,dt){
 // Shortest rotation. Never let a miss snap the original kick onto its target.
 const delta=yaw(to.x*f.facing.z-to.z*f.facing.x,to.dot(f.facing))
 const rate=f.act==='crossstep'?21:f.act==='sidestep'?16:f.exposed?6:13
 rotate(f.facing,clamp(delta,-rate*dt,rate*dt))
}
export function linkAt(f){
 const m=f.attack
 return m.airborne?[.56,.66,.52,.63,.7][m.keys.length-1]:cadence[f.id][m.keys.length-1]
}
export function reachStep(f,m){
 if(m.airborne)return m.length
 const n=m.keys?.length
 if(n===2&&m.link)return m.length*(f.id===6?1.35:1.17)
 if(n===5)return m.length*1.09
 return m.length
}
export function carry(f,m){
 if(!m.link)return m.push
 return m.airborne?m.push*1.72:m.push*drift[f.id]*[1.47,2.17,1.24,1.33,1.51][m.keys.length-1]
}
export function hitDirection(f,m){
 const line=f.facing.clone()
 return f.branch&&m.finisher?rotate(line,f.branch*(m.finisher==='launch'?.65:.51)):line
}
export function reaction(a,b,m,dir,big){
 const pose=m.variant||m.act||'special'
 const side=pose==='punch'||pose==='body'?-1:1
 let height=({flick:.88,body:1.01,punch:1.57,cross:1.6,kick:1.46,hook:1.57,
   uppercut:1.55,hammer:1.64,rise:1.61,axe:1.6,drive:1.2,spin:1.47,dive:1.24})[pose]||1.25
 if(!m.airborne&&m.keys){
   if(pose==='kick'&&a.id===2)height=1.05
   else if(pose==='flick')height=a.id===6||a.id===5?1.47:1.21
 }
 return {pose,side,height:m.height??height,big,dir:dir.dot(b.facing)<0?1:-1}
}
// A short period of reduced gravity keeps slow and fast air inputs viable.
// Each hit supplies a fresh upward or downward impulse, never a fixed altitude.
export function redirect(a,b,m){
 const n=(m.keys?.length||1)-1
 // Alternating lift and descent lets Blade catch the defender on the
 // way down, then reverse the fall with Re-up. Avoid a perpetual climb.
 const kick=m.narstie?(heavyRain[n]??1.8)
   :m.blade?((a.extended?doubleUp:redLine)[n]??1.8)
   :(arc[n]??1.8)+.26*(styles[a.id].speed-10)
 a.hover=b.hover=.79
 a.flight=b.flight=true
 a.v.y=kick
 b.v.y=kick+(m.blade||m.narstie?clamp((a.p.y+.17-b.p.y)*3,-.74,.79):.42)
 b.launch=0;b.falling=false
 a.v.addScaledVector(a.facing,1.05)
}
export function stepPath(f,b,side,cross,linked){
 // Store the opponent's original location. Tracking their entire movement
 // would allow the dodge to follow a retreating fighter across the arena.
 const vector=f.p.clone().sub(b.p).setY(0)
 const radius=vector.length()
 const end=clamp(radius,1.11,cross?1.32:Math.max(1.32,radius-.38))
 const centre=b.p.clone().setY(0)
 const angle=cross?Math.PI:angles[f.id]*(linked?.82:1)*Math.min(1,1.48/radius)
 vector.normalize()
 const room=sign=>{
   for(let n=1;n<=8;n++){
     const t=n/8,rad=radius+(end-radius)*t
     const p=rotate(vector.clone(),-sign*angle*t).multiplyScalar(rad).add(centre)
     if(Math.abs(p.x)>18||Math.abs(p.z)>4.8)return false
   }
   return true
 }
 if(cross&&!room(side))side=-side
 if(!room(side))return false
 f.stepSide=side
 f.path={vector,centre,angle:-side*angle,radius,end,linked,cross}
 return true
}
export function advanceStep(f){
 const path=f.path
 const t=Math.min(1,f.phase/(path.cross?.94:.87))
 const u=t*t*(3-2*t)
 const offset=rotate(path.vector.clone(),path.angle*u)
 f.p.copy(path.centre).addScaledVector(offset,path.radius+(path.end-path.radius)*u)
}
export function crossDuration(f){return step[f.id]+.055}
