// Defence timings are measured on the real cast clock. The animation clock
// slows during specials, so a contact pose is not a reliable input deadline.
export function rushLine(s){
 return {from:s.from.clone(),to:s.b.clone(),open:.86,close:1.17,buffer:.1}
}
function direction(input,key){
 const index=Array.isArray(input.buttons)?input.buttons.indexOf(key):-1
 return input.buttons.axes?.[index]||(key==='dash'&&input.dashAxis)||input.frozenAxis||input.axis
}
export function readDodge(s,input){
 const {line,elapsed,side}=s
 if(!line||s.guard||s.dodge||elapsed>line.close)return 0
 if(input.buttons.has('dash')&&elapsed>=line.open-line.buffer){
   const axis=direction(input,'dash')
   const across=axis.dot(side)
   // A diagonal counts. Dashing directly at or away from the caster doesn't.
   if(Math.abs(across)>.18&&across*across>.3*axis.lengthSq())line.flick=Math.sign(across)
 }
 if(elapsed<line.open)return 0
 const flick=line.flick
 line.flick=0
 return flick||0
}
// Training opponents and committed victims never choose this response.
// Make the decision only once, so faster displays don't improve CPU odds.
export function defendRush(s,level,input){
 const {line,elapsed}=s
 if(!line||s.dodge||s.guard||elapsed<line.open||line.considered)return input
 line.considered=true
 if(Math.random()<[0,.10,.24][level]){
   input.axis.copy(s.side)
   if(input.axis.dot(line.to)>0)input.axis.negate()
   input.buttons.add('dash')
 }
 return input
}

// Save a single fresh choice through a lock or a successful slip. A held
// guard can still block as usual on release. Never replay a mashed string.
export function response(f,input,allowDash=false){
 for(const key of input.buttons){
   if(key==='light'||key==='heavy'||allowDash&&key==='dash'){
     f.queue[0]={key,axis:direction(input,key).clone(),ttl:.2}
     break
   }
 }
 input.buttons.clear()
 input.dashAxis=input.frozenAxis=null
}

// Measure the separation of contact instants in seconds, including fractional
// ticks. If the first slot is being resolved the second has not advanced yet.
export function simultaneous(f,b,remainingStep){
 const attack=f.attack.contact*f.moveTime-f.actionTime
 const rival=b.attack.contact*b.moveTime-b.actionTime-remainingStep
 return Math.abs(attack-rival)<=.03+1e-8
}

// Choose one short approach at a time. A probe starts towards the player
// then pulls back. A circle moves in the direction with more street space.
// Time between choices leaves room for the player to commit or wait.
export function approach(f,other,i,d,dt,level){
 const ready=d>3.2&&!f.p.y&&!f.timer&&!f.chain&&!f.queue.length&&!f.follow&&
   !other.exposed&&!other.falling&&!other.attack&&f.aiGuard<=0
 if(!ready){f.approach=null;return false}
 if(!f.approach&&f.aiTime<=0&&f.scoutCD<=0&&Math.random()<(d>5?.77:.38)){
   const duration=[.66,.48,.36][level]
   const angle=f.facing.z*f.p.x-f.facing.x*f.p.z
   const sign=Math.abs(angle)>.35?(angle<0?1:-1):Math.random()<.5?-1:1
   f.approach={duration,sign,t:0,variant:Math.random()}
   f.scoutCD=duration+1.05
 }
 const move=f.approach
 if(!move)return false
 move.t+=dt
 const q=move.t/move.duration
 if(q>=1){f.approach=null;return false}
 if(move.variant<.48){
   i.axis.set(f.facing.z,0,-f.facing.x).multiplyScalar(.56*move.sign)
   i.axis.addScaledVector(f.facing,.22)
 }else if(move.variant<.83)i.axis.copy(f.facing).multiplyScalar(q<.48?.84:q<.84?-.64:0)
 else if(q>.52)i.guard=true
 return true
}
