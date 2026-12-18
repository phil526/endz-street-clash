import {rewardParry,venueHit,rewardFinisher} from './venues.js'
import {rushLine,readDodge,defendRush,response,simultaneous,approach} from './counterplay.js'
import {braced,startCarry,carryPath} from './bass.js'
import {tryGrab,tickGrab} from './grapple.js'
import {turn,linkAt,reachStep,carry,hitDirection,reaction,redirect,stepPath,advanceStep,crossDuration} from './flow.js'
import {Vector3} from 'three'
import {styles,nextStrike,buttonFor,setupHits,linkWindow} from './combos.js'
import {specialFor} from './moves.js'
import {windup,rise} from './travel.js'
import {beat,closingHit,closingSpeed} from './beats.js'

const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n)),V=(...args)=>new Vector3(...args)
const ease=t=>clamp(t)**2*(3-2*clamp(t))

export const GIGGS=2,DOUBLE_E=6,order=[DOUBLE_E,GIGGS,3,4,5,0,1]
export const names=['JAY','REN','GIGGS','BIG NARSTIE','BLADE BROWN','DIZZEE RASCAL','D DOUBLE E']
const specials=new Set(['rush','fall','crossfire','sonic'])
const dirTo=(a,b)=>V(b.p.x-a.p.x,0,b.p.z-a.p.z).normalize()
const range=(a,b)=>Math.hypot(a.p.x-b.p.x,a.p.z-b.p.z)
const neutral=()=>({axis:V(),buttons:new Set(),guard:false})
export const encoreReady=f=>f.hp>0&&f.hp<=25&&!f.encoreUsed
// Local X points across the fight line, irrespective of which player is left.
const lateral=(f,sign=1)=>V(f.facing.z*sign,0,-f.facing.x*sign)
const sweeping=f=>f.attack?.variant==='hook'||f.attack?.variant==='spin'
function slips(a,b){
 return !sweeping(a)&&b.evasion>0&&Math.abs(b.slide.dot(a.facing))<.8
}
function onLine(a,b){
 if(sweeping(a))return true
 const offset=b.p.clone().sub(a.p)
 return Math.abs(offset.dot(lateral(a)))<=.74&&offset.dot(a.facing)>=0
}
const bound=f=>{f.p.x=clamp(f.p.x,-18,18);f.p.z=clamp(f.p.z,-4.8,4.8)}
// Make space for the travelling waves without pushing either fighter through
// a wall. If one fighter is cornered, the other takes the remaining travel.
function makeSpace(s){
 const room=(p,dir)=>Math.max(0,Math.min(
   dir.x?(18*Math.sign(dir.x)-p.x)/dir.x:Infinity,
   dir.z?(4.8*Math.sign(dir.z)-p.z)/dir.z:Infinity))
 const need=Math.max(0,(s.type==='fall'?3.1:3.7)-range(s.f,s.target))
 const back=room(s.a,s.dir.clone().negate()),forward=room(s.b,s.dir)
 s.stepBack=Math.min(back,Math.max(need*.55,need-forward))
 s.pushBack=Math.min(forward,need-s.stepBack)
 s.targetFrom=s.b.clone()
}
function fighter(id,side){
 return {id,p:V(side*1.93,0,0),v:V(),facing:V(-side,0,0),hp:100,power:100,combo:0,chain:'',chainAir:false,chainLeft:0,comboLeft:0,route:'',labelLeft:0,
 act:'idle',phase:0,actionTime:0,timer:0,moveTime:0,attack:null,connected:false,flash:0,invul:0,dashCD:0,step:0,
 queue:[],aiRoute:'',aiTime:.55,aiGuard:0,intent:0,approach:null,scoutCD:0,lock:null,superCD:8,airAttacks:0,breakTime:0,
 soloLaunch:false,soloFinish:false,haul:null,armourSpent:false,quakeWindow:0,quakeTarget:null,
 rail:0,launch:0,hover:0,falling:false,drift:0,follow:0,wall:false,chased:false,extended:false,chaseTarget:null,
 recoverable:0,encoreUsed:false,stepSide:0,evasion:0,wallLock:0,wallSource:null,exposed:0,
 parryCD:0,parry:0,heldGuard:false,branch:0,flight:false,chainStep:false,path:null,reaction:null}
}
function action(f,name,dur=0){
 if(f.act!==name||dur){
   f.prevAct=f.act;f.prevPhase=f.phase;f.prevAttack=f.attack
   f.actionTime=0;f.phase=0
 }
 f.act=name;f.timer=f.moveTime=dur;f.attack=null;f.connected=false
}
function clearChain(f){
 f.chain='';f.chainLeft=0;f.aiRoute='';f.chainStep=false
}
function endReload(f){
 if(f.extended&&styles[f.id].carry){
   f.extended=f.chased=false
   f.chaseTarget=null
 }
}
function breakString(f){
 endReload(f)
 f.quakeWindow=0;f.quakeTarget=null;f.haul=null
 clearChain(f)
 f.queue.length=0;f.combo=f.comboLeft=0
}
function commands(f,input,dt){
 for(const cmd of f.queue)cmd.ttl-=dt
 while(f.queue.length&&f.queue[0].ttl<=0)f.queue.shift()
 let index=-1
 for(const button of input.buttons){
   index++
   const key=input.guard&&button==='light'?'grab':button
   if(input.guard&&button==='dash')continue
   // Rapid inputs can cover the chase and the whole airborne string
   // while a slower fighter is still finishing the launcher.
   const jump=f.queue.some(cmd=>cmd.key==='jump')
   const chase=jump||f.act==='pursue'||f.hover>0
   // The chase to street level occupies the next half second. Keep the
   // buffered catch and its ender in order while both players are moving.
   const reload=styles[f.id].carry&&(f.extended||f.attack?.carry||f.queue.some(cmd=>cmd.key==='dash')&&(jump||f.chased))
   if(f.queue.length>=(reload?13:setupHits+(jump||f.chased?5:2)))continue
   const lifetime=reload?1.08:chase ? .91 : f.attack||f.chainStep ? .68 : .26
   const axis=(input.buttons.axes?.[index]||(key==='dash'&&input.dashAxis)||input.frozenAxis||input.axis).clone()
   f.queue.push({key,axis,ttl:lifetime+f.queue.length*.435})
 }
 input.dashAxis=input.frozenAxis=null
 input.buttons.clear()
}
function resetAir(f){
 f.haul=f.quakeTarget=null;f.quakeWindow=0
 f.lift=f.hover=f.launch=f.follow=f.drift=0
 f.flight=f.falling=f.wall=f.chased=f.extended=false;f.wallSource=f.chaseTarget=null
}
// A jump cancel belongs to this pursuit and this opponent. A loose jump,
// a new target in Street Run, or a broken chain cannot earn a second lift.
function fifthInAir(a,b){
 return b&&a.chased&&a.chaseTarget===b&&a.hover>0&&a.p.y>0&&b.p.y>0&&b.hp>0&&
   a.chainAir&&a.chain.length===setupHits&&a.airAttacks===setupHits
}
export function canReup(a,b){
 return !!styles[a.id].reup&&!a.extended&&fifthInAir(a,b)
}
export function canCarry(a,b){
 return !!styles[a.id].carry&&!a.extended&&fifthInAir(a,b)
}
export class Battle {
 constructor(sound,onEnd){
   this.sound=sound;this.onEnd=onEnd;this.time=0;this.particles=[];this.seq=0;this.eventId=0
 }
 start(id,level,training,rival){
   this.id=id;this.rival=rival;this.level=level;this.training=training;this.wins=[0,0];this.round=1;this.reset()
 }
 reset(){
   this.pair=[fighter(this.id,-1),fighter(this.rival,1)];this.state='intro';this.age=0;this.clock=60;this.stop=0;this.super=null
   this.finisher=null;this.playback=null;this.particles.length=0;this.shake=0;this.seq++;this.lastHit=0;this.impacts=[];this.focus=null
   this.notice=this.bonus=this.exercise=this.grab=this.lock=null
   this.sound.play('round')
 }
 burst(kind,pos,color,scale=1,life=.37,dir,origin){
   this.particles.push({kind,p:pos.clone(),color,scale,t:0,life,seed:Math.random()*100,dir:dir?.clone(),origin})
 }
 accent(type,hero){
   this.notice={type,hero,age:0}
   if(['parry','throw','escape','switch','break','relaunch'].includes(type))this.sound.play(type,undefined,hero?.id)
   if(this.exercise&&hero===this.pair[0]){
     if(type==='parry')this.exercise.parried=true
     if(type==='break')this.exercise.broken=true
   }
   if(this.exercise&&hero===this.pair[0]&&type==='evade')this.exercise.slipped=true
   if(this.exercise?.slipped&&hero===this.pair[0]&&type==='punish')this.exercise.punished=true
 }
 damage(type,p,dir){
   this.impacts.push({id:++this.eventId,p:p.clone().setY(0),dir:dir.clone().setY(0).normalize(),type,t:0})
 }
 // Short, repeatable situations in Training. Reset both fighters so a
 // previous launch, power buff or edge position cannot affect the drill.
 exerciseStart(type){
   if(!this.training||this.playback||this.super||this.grab)return
   const [a,b]=this.pair=[fighter(this.id,-1),fighter(this.rival,1)]
   this.focus=this.notice=this.bonus=this.lock=null;this.particles.length=0;this.stop=this.shake=0
   this.exercise=type?{type,age:0,slipped:false}:null
   if(!type){a.p.x=-.74;b.p.x=.74}
   if(['step','parry','break','clash'].includes(type)){a.p.x=-.6;b.p.x=.6}
   if(type==='rush'){a.p.x=-4.5;b.p.x=4.5}
   if(type==='encore'){a.hp=25;a.power=0}
 }
 practice(f,other,input,dt){
   const drill=this.exercise
   if(!drill)return input
   drill.age+=dt
   if(drill.type==='rush'||drill.type==='clash'){
     const rush=drill.type==='rush'
     // Compensate for each fighter's windup. Tap punch on the final count
     // at 1.58 s to meet a slower or faster opponent at the same contact.
     const lead=f=>{
       const move=nextStrike(f,'light')
       return move.contact*reachStep(f,move)
     }
     const at=rush?1.05:1.58+lead(other)-lead(f)
     if(!drill.swung&&drill.age>=at){
       drill.swung=true
       input.buttons.add(rush?'rush':'light')
     }
     drill.repeat=drill.age>(rush?4.5:3.5)
   }else if(drill.type==='break'){
     if(!drill.swung&&drill.age>=1.25){
       drill.swung=true
       f.aiRoute=styles[f.id].ground
       input.buttons.add(buttonFor(f.aiRoute[0]))
     }else if(f.chain&&f.aiRoute&&!f.queue.length&&f.actionTime>.12){
       input.buttons.add(buttonFor(f.aiRoute[f.chain.length]))
     }
     drill.repeat=drill.age>4.6
   }else if(drill.type==='step'||drill.type==='parry'){
     if(!drill.swung){
       // Align the prompt to the rival's actual contact time. Ren's
       // spinning opener tracks a sidestep, so he demonstrates with a jab.
       const key=styles[f.id].book.floor.K?.variant==='spin'?'light':'heavy'
       const move=nextStrike(f,key)
       if(drill.age<1.76-move.length*move.contact)return input
       drill.swung=true
       input.buttons.add(key)
     }
     drill.repeat=drill.age>3.5
   }else if(other.encoreUsed){
     drill.cooldown=(drill.cooldown||0)+dt
     drill.repeat=drill.cooldown>1.7
   }
   return input
 }
 ai(f,other,dt){
   const i=neutral()
   if(this.super)return this.training?i:defendRush(this.super,this.level,i)
   if(this.training)return this.practice(f,other,i,dt)
   const d=range(f,other),level=this.level,k=[.68,.36,.19][level]
   f.aiTime-=dt;f.aiGuard-=dt;f.superCD-=dt;f.scoutCD-=dt
   // On Easy let a new player use the whole window after a confirmed
   // hit. Whiffs and broken strings are still open to a counterattack.
   if(!level&&other.combo&&(other.chain||other.follow||other.chased||
      other.attack?.keys?.length>1&&!other.connected))return i
   if(approach(f,other,i,d,dt,level))return i
   const style=styles[f.id]
   if(level&&this.canBreak(f,other)&&other.combo>=4&&f.timer>.14&&Math.random()<dt*(level===2?1.1:.35)){
     i.guard=true;i.buttons.add('dash');return i
   }
   if(f.haul)return i
   if(f.quakeWindow&&f.quakeTarget===other&&level&&f.aiTime<=0&&(f.power>=100||encoreReady(f))){
     i.buttons.add('crossfire');f.aiTime=.8
   }else if(f.follow>0&&f.actionTime>.29&&level>0&&!f.queue.length){
     i.buttons.add('jump');f.aiTime=.41;f.intent=1
   }else if(f.chain&&f.aiRoute&&!f.queue.length&&f.aiTime<=0){
     const extend=(canReup(f,other)||canCarry(f,other))&&Math.random()<[0,.36,.76][level]
     i.buttons.add(extend?(style.carry?'dash':'jump'):buttonFor(f.aiRoute[f.chain.length]))
     f.aiTime=.38
   }else if(f.aiTime<=0&&!f.queue.length){
     const r=Math.random()
     f.aiTime=k*(.78+Math.random()*.68)
     f.intent=d>1.52?1:0
     if(f.timer<=0||f.attack?.link&&f.phase>.58){
       if(d<1.38&&other.act==='block'&&!f.p.y&&r<[.11,.28,.47][level]){
         i.buttons.add('grab');f.intent=0
       }else if(encoreReady(f)&&!f.p.y&&d<5&&r<.32){
         i.buttons.add('crossfire');f.superCD=10
       }else if(f.power>=100&&f.superCD<=0&&r<.34&&!f.hover){
         i.buttons.add(['rush','fall','crossfire'][Math.floor(Math.random()*3)])
         f.superCD=12
       }else if(other.attack&&d<2.35&&d>1.05&&r<[.2,.38,.62][level]&&!f.p.y){
         if(!f.dashCD&&other.phase<other.attack.contact&&r<[0,.09,.23][level]){
           const side=lateral(f)
           if(side.dot(f.p)>0)side.negate()
           i.axis.copy(side);i.buttons.add('dash');f.aiTime=.21;f.intent=0
           return i
         }
         f.aiGuard=.48;f.intent=0
       }else if(other.exposed>0&&d<2.15&&level>0){
         f.aiRoute=style.launch;i.buttons.add(buttonFor(f.aiRoute[0]))
       }else if(d<1.86&&Math.abs(other.p.y-f.p.y)<1.42){
         if(r<[.65,.83,.93][level]||f.hover||f.extended){
           if(f.hover||f.extended||r<[.32,.64,.83][level]){
             const toss=Math.random()
             if(f.extended)f.aiRoute=toss<.69?style.extension:style.extensionAlt
             else if(f.p.y){
               const solo=f.soloLaunch||Math.random()<.3
               f.aiRoute=solo?(toss<.69?style.soloAir:style.soloAlt):(toss<.69?style.air:style.alt)
             }else{
               const launch=toss<[0,.56,.73][level],route=Math.random()
               if(route<.38)f.aiRoute=launch?style.soloLaunch:style.solo
               else if(route<.66)f.aiRoute=launch?style.remixLaunch:style.remix
               else f.aiRoute=launch?style.launch:style.ground
             }
             i.buttons.add(buttonFor(f.aiRoute[0]))
           }else i.buttons.add(r>.55?'light':'heavy')
         }
         else if(r>.91)f.intent=-1
         else f.aiGuard=.43
       }else if(level&&d<2.54&&r<.14&&!f.dashCD){
         i.axis.copy(dirTo(f,other));i.buttons.add('dash');return i
       }else if(d>3&&!f.dashCD&&r<(d>6?.55:.32))i.buttons.add('dash')
       else if(r>.89&&d<4)i.buttons.add('jump')
     }
   }
   i.guard=f.aiGuard>0
   if(!i.guard){
     i.axis.copy(dirTo(f,other)).multiplyScalar(f.intent<0?-.55:d>1.19?[.58,.78,1][level]:0)
     if(d>2)i.axis.addScaledVector(V(-i.axis.z,0,i.axis.x),.22*Math.sin(this.time*2))
   }
   return i
 }
 crash(f,wall){
   const dir=f.v.clone().setY(0)
   if(dir.lengthSq()<.01)dir.copy(f.facing).negate()
   // A grounded knockback near the kerb opens one extra string. Repeated
   // attacks keep the wall locked until the defender has had time to recover.
   const source=f.wallSource
   if(wall&&source&&!f.wallLock&&f.hp>0&&this.state==='live'&&!this.super){
     const spot=f.p.clone().setY(1.12)
     this.damage('splat',f.p,dir)
     this.burst('splat',spot,'#ffb729',1.46,.46,dir.normalize())
     this.sound.play('splat',undefined,source.id)
     this.accent('splat',source)
     this.stop=.095;this.shake=.125
     source.dashCD=0;source.comboLeft=1.34;f.wallBounce=source.combo>=6&&['ground','remix'].includes(source.route)
     resetAir(f);f.v.set(0,0,0);f.p.y=Math.min(.46,f.p.y)
     f.wallLock=2.25;action(f,'splat',.88)
     return
   }
   this.damage(!wall&&f.reaction?.pose==='grab'?'slam':'crash',f.p,dir)
   this.shake=Math.max(this.shake,wall?.12:.085)
   this.sound.play('heavy')
   this.burst('dust',f.p,'#e8d4ba',1.52,.57)
   if(wall){
     f.wall=true;f.v.x*=-.39;f.v.z*=-.39;f.v.y=2.45
   }else{
     f.falling=false;f.drift=.32
     // Keep sliding along the ground after the shoulder first makes contact.
     f.v.x*=.79;f.v.z*=.79
     if(this.state==='live')action(f,'skid',.42)
   }
 }
 physics(f,dt){
   if(f.haul){
     carryPath(this,f,dt);bound(f);return
   }
   // Coasting after a launch permits pursuit. The air finisher breaks the hang.
   if(f.hover>0){
     // Each hit has a short arc. Ease out of that arc if the player waits
     // to read the next prompt. Gravity resumes on expiry or a finisher.
     if(!f.flight)f.v.y=0
     else if(f.hover>.61)f.v.y=Math.max(-3.7,f.v.y-11.2*dt)
     else f.v.y*=Math.exp(-13*dt)
     f.hover=Math.max(0,f.hover-dt)
   }
   f.p.addScaledVector(f.v,dt)
   if(!f.hover)f.v.y-=22*dt
   if(f.launch&&f.v.y<=0){
     f.launch=0;f.hover=.65;f.v.y=0
   }
   if(f.p.y<=0){
     if(f.falling&&f.v.y<-2)this.crash(f,false)
     else if(f.v.y<-4){this.burst('dust',f.p,'#fff3d3',.78);this.sound.play('land')}
     f.p.y=f.v.y=f.lift=0;f.airAttacks=0;f.hover=0;f.flight=false
     if(!f.extended||!styles[f.id].carry){f.chased=f.extended=false;f.chaseTarget=null}
   }
   if(f.falling&&!f.wall&&(Math.abs(f.p.x)>18||Math.abs(f.p.z)>4.8)){
     bound(f);this.crash(f,true)
   }
   const drag=Math.exp(-(f.drift>0?1.92:5.65)*dt)
   f.drift=Math.max(0,f.drift-dt);f.v.x*=drag;f.v.z*=drag;bound(f)
 }
 pursue(f,b){
   f.follow=0;clearChain(f);f.chased=true;f.chaseTarget=b;f.extended=false;f.airAttacks=0;f.invul=.26
   f.takeoff=f.p.clone();f.v.set(0,0,0)
   action(f,'pursue',.204);this.sound.play('dash')
   this.burst('dust',f.p,'#ffebc1',1.2)
   this.focus={hero:f,age:0,type:'up'}
 }
 canBreak(f,b){
   return !this.super&&!this.grab&&!this.finisher&&f.hp>0&&f.power>=50&&b.combo>=2&&
     ['hit','counter','tumble','splat'].includes(f.act)
 }
 defense(f,b,input,dt){
   const edge=input.guard&&!f.heldGuard
   f.heldGuard=!!input.guard
   f.parry=Math.max(0,f.parry-dt);f.parryCD=Math.max(0,f.parryCD-dt)
   if(input.guard&&input.buttons.has('dash')&&this.canBreak(f,b)){
     f.power-=50
     const away=dirTo(f,b)
     for(const v of [f,b]){
       resetAir(v);breakString(v);v.aiGuard=0;v.parry=0;v.evasion=0
       v.v.copy(away).multiplyScalar(v===f?-4:10)
       v.route='';v.labelLeft=0
     }
     action(f,'burst',.28);f.invul=.35
     action(b,'counter',.41);b.reaction=reaction(f,b,{act:'body'},away,true)
     this.stop=.085;this.shake=.08;this.focus=null;this.accent('break',f)
     this.burst('evade',f.p.clone().add(V(0,1,0)),styles[f.id].color,1.68,.39,away)
     input.buttons.clear()
     return true
   }
   if(edge&&!f.parryCD&&!f.timer&&!f.p.y&&!f.falling&&!input.buttons.size){
     f.parry=.115;f.parryCD=.44
   }
   return false
 }
 deflect(f,b){
   // f committed the strike. b caught it with a fresh guard.
   breakString(f);breakString(b)
   f.v.copy(f.facing).multiplyScalar(-1.9)
   f.exposed=.49;f.reaction=reaction(b,f,{act:'cross'},b.facing,false)
   action(f,'counter',.49);action(b,'parry',.23)
   b.parry=0;b.power=Math.min(100,b.power+9);b.dashCD=0
   this.accent('parry',b);this.stop=.074;this.shake=.049
   this.burst('guard',f.p.clone().lerp(b.p,.5).add(V(0,1.47,0)),'#e8faff',1.08,.29,f.facing)
   rewardParry(this,b)
 }
 control(f,b,input,dt){
   const d=range(f,b),axis=input.axis
   // Straight attacks commit to a line. A moving target can leave that line
   // during startup. Sweeping hooks and spins track until the contact frame.
   if(d>.015&&f.act!=='tumble'&&(!f.attack||sweeping(f)||f.phase>f.attack.contact+.15&&!f.exposed)){
     const target=dirTo(f,b)
     if(f.act==='crossstep'||f.act==='sidestep'||b.act==='crossstep'||f.exposed||f.facing.dot(target)<.96&&f.act!=='idle')turn(f,target,dt)
     else f.facing.copy(target)
   }
   f.flash=Math.max(0,f.flash-7.4*dt)
   for(const key of ['chainLeft','comboLeft','invul','dashCD','step','labelLeft','breakTime','rail','follow','wallLock','exposed','evasion','quakeWindow'])f[key]=Math.max(0,f[key]-dt)
   if(this.exercise?.type!=='encore')f.power=Math.min(100,f.power+dt*(this.training?250:2.75))
   if(!f.comboLeft)f.combo=0
   if(!f.quakeWindow)f.quakeTarget=null
   if(f.chain&&!f.chainLeft){clearChain(f);endReload(f)}
   if(f.extended&&styles[f.id].carry&&(!f.combo||b!==f.chaseTarget||!b.hp))breakString(f)
   if(!f.labelLeft)f.route=''
   commands(f,input,dt)
   f.actionTime+=dt;f.timer=Math.max(0,f.timer-dt)
   if(f.moveTime)f.phase=1-f.timer/f.moveTime
   if(f.haul?.lead){
     // Keep the swipe visible through its follow-through before the dash.
     if(f.act!=='dash'&&f.haul.time>=.13){
       action(f,'dash',.43);this.sound.play('dash')
     }
     this.physics(f,dt)
     if(!f.haul){
       action(f,'idle');f.aiTime=.01;f.aiGuard=0
     }
     return
   }
   if(f.act==='pursue'){
     const dest=b.p.clone().addScaledVector(f.facing,-1.06)
     f.p.lerpVectors(f.takeoff,dest,ease(f.phase))
     f.p.y+=.18*Math.sin(Math.PI*f.phase)
     bound(f)
     if(f.timer)return
     f.hover=b.hover=1.02;b.launch=0
     f.flight=b.flight=true
     f.v.y=b.v.y=clamp(b.v.y,2.7,4.45)
     f.v.x=b.v.x;f.v.z=b.v.z;action(f,'hover')
     if(f===this.pair[1]){f.aiTime=.04;f.aiGuard=0}
   }
   const key=f.queue[0]?.key,queuedAxis=f.queue[0]?.axis
   const direction=queuedAxis?.lengthSq()>.09?queuedAxis:axis
   const normal=key==='light'||key==='heavy'
   const reup=key==='jump'&&canReup(f,b)
   const carryHit=key==='dash'&&canCarry(f,b)
   const linked=(f.chain.length===2||f.chain.length===4)&&!f.p.y&&!f.chainStep
   const cancel=f.attack&&f.connected===true&&(
     f.attack.link&&(f.phase>=linkAt(f)||key==='dash'&&linked&&f.phase>=f.attack.contact+.045)||
     f.attack.reup&&normal&&f.phase>=.69||
     f.quakeWindow&&key==='crossfire'&&f.phase>=.72||
     f.attack.finisher==='launch'&&key==='jump'&&f.phase>=f.attack.contact+.065||
     b.act==='splat'&&(key==='dash'||key==='light'&&b.wallBounce))||
     normal&&(f.act==='sidestep'&&f.phase>.62||f.act==='crossstep'&&f.phase>.85||
       f.act==='parry'&&f.phase>.54)
   if(key&&(!f.timer||cancel)&&!f.falling){
     f.queue.shift()
     if(key==='grab'&&tryGrab(this,f,b))return
     if(specials.has(key)&&(f.power>=100||key==='crossfire'&&encoreReady(f))){
       this.cast(f,b,key);return
     }
     if(key==='jump'&&f.follow&&b.p.y>0){
       this.pursue(f,b);return
     }else if(key==='jump'&&!f.p.y){
       endReload(f)
       clearChain(f);f.v.y=9.2;this.sound.play('jump');this.burst('dust',f.p,'#ffedcc')
       action(f,'jump')
     }else if(key==='dash'&&!carryHit&&(!f.dashCD||linked)){
       if(!linked)endReload(f)
       const side=lateral(f).dot(direction),forward=direction.dot(f.facing)
       const cross=forward>.68&&d<2.6&&!f.p.y&&b.act!=='splat'
       const sidestep=!f.p.y&&d<4.8&&Math.abs(side)>.68
       const toward=cross?(f.p.z*f.facing.x>0?1:-1):Math.sign(side)
       f.path=null
       if((sidestep||cross)&&stepPath(f,b,toward,cross,linked)){
         if(linked){
           f.chainStep=true;f.chainLeft=linkWindow+.18;f.comboLeft=1.3
           if(b.act==='hit'||b.act==='counter'){
             // Extend the recovery without rewinding an existing recoil.
             const remaining=Math.max(.5,b.timer)
             b.moveTime+=remaining-b.timer;b.timer=remaining
           }
         }else clearChain(f)
         f.slide=lateral(f,f.stepSide)
         f.evasion=cross?0:.32;f.invul=cross?.105:0
         f.dashCD=cross?.64:.47;f.v.x=f.v.z=0
         action(f,cross?'crossstep':'sidestep',crossDuration(f)+(cross?.03:0))
         if(cross)this.accent('switch',f)
         else this.sound.play('dash')
         this.burst(cross?'dash':'dust',f.p,styles[f.id].color,.78,.27,f.slide)
       }else if(!sidestep){
         clearChain(f);f.slide=direction.lengthSq()>.09?direction.clone().normalize():f.facing.clone()
         f.homing=f.slide.dot(f.facing)>.72&&d>2.6
         // Neutral dashes close one section of the road. A powered Rail
         // chase or an earned wall follow-up retains its extra reach.
         const neutralDash=f.homing&&!this.run&&!this.playback&&!f.rail&&b.act!=='splat'
         f.travel=f.homing?clamp(d-1.04+clamp(b.v.dot(f.facing)*.24,0,1.65),2.2,neutralDash?5.25:17):2.12
         f.longDash=neutralDash&&d>5.4
         f.dashCD=.56;f.invul=.135;action(f,'dash',.21+f.travel*(f.longDash?.044:.013))
         this.sound.play('dash');this.burst('dash',f.p.clone().setY(f.p.y+.83),styles[f.id].color)
       }
     }else if(reup||carryHit||normal&&(!f.p.y||f.airAttacks<styles[f.id].air.length)){
       if(f.p.y){
         f.airAttacks++
         if(f.hover>0)f.hover=Math.max(f.hover,.54)
         else f.v.y=Math.abs(b.p.y-f.p.y)<1.5&&d<2.65?clamp((b.p.y-f.p.y)*4+1,-3,4):2.25
       }
       if(f.act==='crossstep'||f.act==='sidestep'||f.act==='parry')f.facing.copy(dirTo(f,b))
       // Only an earned heavy wall splat can convert directly into a relaunch.
       const relaunch=key==='light'&&b.act==='splat'&&b.wallBounce&&!f.p.y
       const style=styles[f.id]
       const bridge=carryHit?style.carry:reup?style.reup:null
       const attack=bridge?{...bridge,keys:f.chain+bridge.keys.slice(-1)}:
         relaunch?{...style.book.floor[style.launch],dmg:4,relaunch:true}:nextStrike(f,key)
       const lean=lateral(f).dot(direction)
       f.branch=attack.finisher&&Math.abs(lean)>.5?Math.sign(lean):0
       f.parry=0;f.chainStep=false
       // Only a clean hit unlocks the next step. A whiff ends the string.
       f.chain='';f.chainLeft=0
       action(f,attack.act,reachStep(f,attack))
       f.attack=attack;f.armourSpent=false;f.quakeWindow=0
       // A tap within the displayed punishment window gets the full windup
       // of that first normal, even for a slower heavy. Keep the skid pose
       // moving forwards without snapping to an earlier frame.
       if(this.notice?.rush&&this.notice.hero===f&&b.act==='skid'&&b.exposed>0){
         const need=attack.contact*f.moveTime+.025
         if(need>b.timer){
           b.moveTime=need/Math.max(.001,1-b.phase)
           b.timer=b.exposed=need
         }
       }
       this.sound.play('swing')
     }
   }
   if(f.timer){
     if(f.act==='sidestep'||f.act==='crossstep'){
       advanceStep(f);bound(f)
     }else if(f.act==='dash'){
       if(f.homing&&(!f.longDash||f.phase<.3))f.slide.copy(f.facing)
       let length=dt*Math.PI*.5*f.travel/f.moveTime*Math.sin(Math.PI*f.phase)
       if(f.slide.dot(f.facing)>.65)length=Math.min(length,Math.max(d-1.03,0))
       f.p.addScaledVector(f.slide,length)
     }
     if(f.attack){
       if(!f.connected&&f.phase>=f.attack.contact+.15){
         f.connected='miss'
         breakString(f)
       }
       if(f.phase<f.attack.contact){
         // Ease off the planted foot before extending the striking limb.
         const drive=Math.sin(Math.PI*f.phase/f.attack.contact)
         f.p.addScaledVector(f.facing,Math.min(Math.max(0,d-1.06),dt*drive*(f.p.y?10:7.6)))
       }
       if(!f.connected&&f.phase>=f.attack.contact&&f.phase<f.attack.contact+.15&&d<f.attack.reach+(f.rail?.32:0)&&!b.invul&&Math.abs(f.p.y-b.p.y)<1.34){
         const slip=slips(f,b)
         if(slip||!onLine(f,b)){
           f.connected='miss';f.exposed=.36;breakString(f)
           if(slip){
             this.accent('evade',b);this.sound.play('evade',undefined,b.id)
             this.burst('evade',b.p.clone().add(V(0,1,0)),'#94faff',.92,.27,b.slide)
             this.stop=.038
           }
         }else if(!this.run&&b.attack&&!b.connected&&!f.invul&&
            simultaneous(f,b,f===this.pair[0]?dt:0)&&
            d<b.attack.reach+(b.rail?.32:0)&&!slips(b,f)&&onLine(b,f)){
           this.clash(f,b)
           return
         }else{
           if(b.parry>0&&!b.timer&&!b.p.y&&!b.attack){
             this.deflect(f,b)
           }else{
             f.connected=true
             this.strike(f,b,f.attack,b.act==='block')
           }
         }
       }
     }
   }else if(f.falling){
     action(f,'tumble',.64)
   }else if(input.guard&&!f.p.y&&!f.breakTime){
     clearChain(f);endReload(f);action(f,'block')
   }else{
     const moving=axis.lengthSq()>.01
     action(f,f.hover?'hover':f.p.y?'jump':moving?'run':'idle')
     if(f.hover)f.phase=f.actionTime%1
     else if(f.p.y)f.phase=clamp(.5-f.v.y/18.5)
     if(moving){
       f.p.addScaledVector(axis,(f.p.y?4.6:5.2)*dt)
       if(!f.p.y&&!f.step){f.step=.23;this.burst('dust',f.p,'#ffdeb4',.32,.24)}
     }
   }
   this.physics(f,dt)
 }
 clash(a,b){
   const axis=dirTo(a,b)
   const point=a.p.clone().lerp(b.p,.5)
   const half=clamp(range(a,b)*.5,.55,.7)
   const lock=this.lock={a,b,point:point.clone().add(V(0,1.27,0)),t:0,hold:.22,duration:.39}
   for(const f of [a,b]){
     breakString(f)
     f.lock=lock;f.exposed=f.evasion=f.dashCD=f.parry=0
     f.facing.copy(axis).multiplyScalar(f===a?1:-1)
     f.p.x=point.x-half*f.facing.x;f.p.z=point.z-half*f.facing.z;bound(f)
     f.v.set(0,0,0)
     f.phase=f.attack.contact;f.actionTime=f.phase*f.moveTime
     f.timer=f.moveTime-f.actionTime;f.connected='clash'
   }
   this.shake=.099
   this.accent('clash',null);this.sound.play('clash')
   if(this.exercise?.type==='clash')this.exercise.clashed=true
   this.burst('guard',lock.point,'#e5faff',1.46,.36,axis)
 }
 releaseClash(dt,input){
   const lock=this.lock,prev=lock.t
   lock.t+=dt
   response(this.pair[0],input,true)
   if(this.playback)response(this.pair[1],this.playback,true)
   for(const f of this.pair){
     if(lock.t<lock.hold)continue
     const duration=lock.duration-lock.hold
     if(prev<lock.hold){
       action(f,'block',duration)
       this.burst('dust',f.p,'#ffd998',.63,.25,f.facing)
     }
     const t=clamp((lock.t-lock.hold)/duration)
     const last=clamp((prev-lock.hold)/duration)
     f.phase=t;f.actionTime=t*duration;f.timer=duration-f.actionTime
     f.p.addScaledVector(f.facing,-.28*((1-last)**2-(1-t)**2));bound(f)
     if(lock.t>=lock.duration){
       f.lock=null;action(f,f.p.y?'hover':'idle')
       f.aiTime=.11;f.aiGuard=0
     }
   }
   if(lock.t>=lock.duration)this.lock=null
 }
 strike(a,b,data,guard,superHit=false){
   if(!guard&&!superHit)data=venueHit(this,a,b,data)
   const charged=a.rail>0&&!superHit
   const line=hitDirection(a,data)
   const pose=data.variant||data.act
   const punish=b.exposed>0||b.attack&&b.connected!==true&&(b.connected==='blocked'||b.phase>=b.attack.contact)
   const absorb=!guard&&!superHit&&braced(b)&&!data.finisher&&data.push<3&&data.act!=='grab'&&b.hp>data.dmg+(charged?2:0)
   const accent=guard||superHit||absorb?null:punish?'punish':b.attack&&!b.connected?'counter':null
   const bonus=accent==='counter'?3:accent==='punish'?2:superHit&&this.super?.encore?5:0
   const dmg=guard?Math.ceil(data.dmg*.18):data.dmg+(charged?2:0)+bonus
   this.lastHit=this.time
   const lethal=b.hp>0&&b.hp<=dmg
   const showMatch=!!this.playback
   const decisive=lethal&&(showMatch||(!this.training&&this.wins[this.pair.indexOf(a)]===1))
   const before=b.hp
   b.hp=Math.max(this.training&&!showMatch?1:0,b.hp-dmg)
   // A lethal rising kick ends the juggle immediately, including when the
   // victim is a Street Run foe who is about to drop out of the target list.
   const big=superHit||data.push>=3||!!(data.reup&&!b.hp)
   if(guard)b.recoverable+=before-b.hp
   else if(!superHit&&a.recoverable>0){
     const heal=Math.min(100-a.hp,a.recoverable,Math.ceil(data.dmg*.5))
     a.hp+=heal;a.recoverable-=heal
   }
   b.flash=guard?.22:superHit?.75:.47
   b.power=Math.min(100,b.power+dmg*2.1)
   if(!superHit)a.power=Math.min(100,a.power+data.dmg*1.7)
   if(absorb){
     // Take full damage but keep one loaded swing. No hit-stun or free
     // follow-up for the opponent, and throws and enders still interrupt.
     b.armourSpent=true
     a.connected='armour';breakString(a)
     this.accent('armour',b)
     this.sound.play('block',undefined,b.id)
     this.stop=.068;this.shake=.048
     this.burst('guard',b.p.clone().add(V(0,1.3,0)),'#ffbf26',1.27,.26,line)
     return
   }
   if(!guard){
     if(b.wallLock)b.wallLock=2.25
     if(accent)this.accent(accent,a)
     if(data.relaunch)this.accent('relaunch',a)
     b.reaction=reaction(a,b,data,line,big)
     b.parry=0;b.wallBounce=false
     b.exposed=b.evasion=0
     action(b,accent==='counter'?'counter':big?'tumble':'hit',data.stun+(accent ? .14 : 0));breakString(b)
     b.follow=0;b.labelLeft=0;b.route='';b.chased=b.extended=false;b.chaseTarget=null
     if(data.broken)breakString(a)
     a.combo+=data.count||1;a.comboLeft=1.15
     if(data.link){
       a.chain=data.keys;a.chainAir=data.airborne;a.chainLeft=linkWindow
       if(!data.airborne&&!a.extended){a.route='';a.labelLeft=0;a.soloLaunch=false}
       if(data.solo)this.sound.play('phrase',data.keys.length,a.id)
       if(a.aiRoute){
         if(a.aiRoute.startsWith(a.chain))a.aiTime=[.26,.135,.071][this.level]
         else a.aiRoute=''
       }
     }else clearChain(a)
     if(data.finisher){
       a.route=data.finisher;a.labelLeft=1.08;a.extendedFinish=a.extended
       a.soloFinish=!!data.solo
       if(data.finisher==='launch')a.soloLaunch=a.soloFinish
       this.sound.play('combo',data.finisher,a.id)
       rewardFinisher(this,a,b,data)
     }
     if(!this.training&&b===this.pair[1]&&a.combo>=3&&big&&Math.random()<[.1,.76,1][this.level]){
       b.aiGuard=data.stun+.65;b.aiTime=data.stun+.55
     }
     if(big)resetAir(b)
     if(data.carry&&a.chaseTarget===b&&b.hp>0){
       startCarry(this,a,b,line)
     }else if(data.narstie==='quake'&&a.extended&&a.chaseTarget===b&&b.hp>0){
       // Hit 18 drives the rival onto the road. Bounce once before the
       // four-beat Quake cancel. A break clears both the bounce and cancel.
       b.p.y=0;b.v.y=6.42;b.falling=b.wall=true;b.drift=.31
       a.quakeWindow=.73;a.quakeTarget=b;a.aiTime=.23
       this.damage('slam',b.p,line)
       this.burst('dust',b.p,'#ffbe72',1.66,.45)
       this.focus={hero:a,age:0,type:'slam'}
       this.accent('bounce',a)
     }else if(data.reup&&a.chaseTarget===b&&b.hp>0){
       // Jump is an actual rising kick. Only contact refreshes the six air
       // attacks. The victim can still spend meter to break the second set.
       a.extended=true;a.airAttacks=0;a.comboLeft=1.38
       a.route='reup';a.labelLeft=1.22
       a.hover=b.hover=.98;a.flight=b.flight=true
       b.launch=0;b.falling=false
       a.v.y=6.35;b.v.y=6.62
       a.v.addScaledVector(line,1.54)
       this.focus={hero:a,age:0,type:'up'}
       this.accent('reup',a)
       this.sound.play('reup',undefined,a.id)
       if(!this.training&&a===this.pair[1])a.aiTime=.17
     }else if(data.finisher==='launch'){
       b.v.y=styles[a.id].speed;b.launch=1;a.follow=1.21;a.comboLeft=1.98
       b.drift=.36;b.wall=true
       if(data.relaunch)b.wallLock=2.25
       this.focus={hero:a,age:0,type:'up'}
     }else if(big){
       const away=data.finisher==='alt'
       const slam=!superHit&&!away&&(data.finisher==='air'||b.p.y>1.1)
       b.falling=true;b.drift=.76
       b.v.y=slam?styles[a.id].drop:away?2.7:superHit?8.6:6.45
       if(slam||away){a.hover=.15;a.flight=false;a.v.y=0}
       if(!superHit&&!slam&&!away){
         this.damage('kick',b.p,line)
         if(!a.p.y&&!b.p.y)b.wallSource=a
       }
       this.focus={hero:a,age:0,type:slam?'slam':'away'}
     }else if(b.p.y>.05){
       if(a.hover)redirect(a,b,data)
       else b.v.y=2.3
     }
     if(data.finisher||!b.hp)endReload(a)
   }else{
     action(b,'block',.115)
     a.connected='blocked';breakString(a)
     if(!this.training&&b===this.pair[1]&&!superHit&&Math.random()<[.1,.76,1][this.level]){
       b.queue=[{key:'light',ttl:.18}];b.aiGuard=0;b.aiTime=.28
     }
   }
   if(!b.haul)b.v.addScaledVector(line,carry(a,data)*(guard?.39:charged&&big?1.16:1))
   this.shake=superHit?.195:guard?.022:big?.093:.048
   if(!superHit){
     this.stop=(guard?.035:big?(data.finisher==='launch'?.067:.103):data.keys?.length===2?.058:.038)+(accent ? .046 : 0)
     if(accent)this.sound.play(accent,big?'heavy':'weak',a.id)
     else this.sound.play(guard?'block':big?'heavy':'hit',pose,a.id)
     // Save the line for the end of a pursuit. A launcher can itself be the KO.
     if(a.id===GIGGS&&!guard&&a.combo>setupHits&&data.finisher&&
        (data.finisher!=='launch'||b.hp===0)){
       this.sound.play('giggs',data.finisher)
     }
   }
   if(!guard&&(data.armour||data.carry)){
     const heavy=data.carry||data.finisher
     this.stop=heavy?.124:.071;this.shake=heavy?.139:.072
   }
   if(data.reup&&!guard){this.stop=.082;this.shake=.089}
   const tint=guard?'#54ebff':accent==='counter'?'#ff3c37':accent==='punish'?'#ffaa25':charged?'#ffcd0d':styles[a.id].color
   const point=b.p.clone().add(V(0,guard||superHit?1.26:b.reaction.height,0)).addScaledVector(line,-.22)
   const origin=superHit?null:{a,b,pose,link:!!data.link,reup:!!data.reup&&!guard,big,combo:a.combo,
     solo:!guard&&!!data.solo,finish:data.finisher,carry:!guard&&!!data.carry,quake:!guard&&data.narstie==='quake',armour:!guard&&!!data.armour}
   this.burst(guard?'guard':accent||'hit',point,tint,superHit?1.6:accent?1.24:big||data.reup?1.32:.87,accent ? .39 : .32,line,origin)
   if(decisive){
     const type=superHit?this.super.type:'normal'
     this.finisher=closingHit(a,b,type,point)
     this.state='finishing';this.stop=0;this.shake=0
     // A guarded chip KO still gets a reaction, without changing the damage.
     if(guard)action(b,'hit',.32)
     b.flash=.38
     if(!superHit){
       if(!big)b.v.addScaledVector(a.facing,2.1)
       if(b.launch)b.v.y=11
     }
     this.sound.play('decisive',type,a.id)
   }
 }
 cast(a,b,type){
   if(type==='crossfire'&&a.id===DOUBLE_E)type='sonic'
   if(type==='sonic'&&a.id!==DOUBLE_E)return
   const dir=dirTo(a,b)
   const quake=type==='crossfire'&&a.quakeWindow>0&&a.quakeTarget===b&&a.combo>=18
   const move=specialFor(a.id,type,quake)
   if(!move)return
   if(!dir.lengthSq())dir.copy(a.facing)
   a.facing.copy(dir);b.facing.copy(dir).negate()
   // A slam into Quake and Blade's last-hit cancel both need a live
   // juggle on this opponent. Guarding the super drops the saved count.
   const carryHits=(quake||type==='crossfire'&&a.extended&&fifthInAir(a,b))?a.combo:0
   a.flash=b.flash=0;b.combo=0;a.combo=quake?carryHits:0
   const guard=b.act==='block'
   const to=b.p.clone().addScaledVector(dir,a.id===0?-.79:a.id===3?-1.06:-1.15)
   const encore=(type==='crossfire'||type==='sonic')&&encoreReady(a)
   this.notice=null
   this.super={type,move,encore,carryHits,quake,t:0,elapsed:0,f:a,target:b,a:a.p,b:b.p.clone(),dir,side:V(-dir.z,0,dir.x),
      color:move.color,from:a.p.clone(),to,guard,struck:false}
   if(type!=='rush')makeSpace(this.super)
   else if(!this.run&&!this.playback&&!a.p.y&&!b.p.y)this.super.line=rushLine(this.super)
   for(const f of [a,b]){
     resetAir(f);clearChain(f);f.v.set(0,0,0);f.queue.length=0;f.labelLeft=0;f.route=''
     f.parry=f.exposed=f.evasion=0
     action(f,f.p.y?'hover':'idle')
   }
   a.power=0;this.sound.play('charge',type,a.id)
   if(encore){a.encoreUsed=true;this.sound.play('encore',undefined,a.id)}
 }
 dodgeRush(s,sign){
   const b=s.target,line=s.line
   const side=s.side.clone().multiplyScalar(sign)
   const end=line.to.clone().addScaledVector(side,1.22)
   bound({p:end})
   // No free invulnerability if the wall stops a step. The other direction
   // remains available until the committed charge reaches the defender.
   if(end.clone().sub(line.to).dot(side)<.86)return
   s.dodge={start:s.elapsed,side,end}
   b.path=null;b.stepSide=sign;b.dashCD=.29
   action(b,'sidestep',Math.min(.29,1.38-s.elapsed))
   this.accent('evade',b);this.notice.rush=true
   this.sound.play('evade','rush',b.id)
   this.burst('evade',b.p.clone().add(V(0,1.1,0)),'#8ffaff',1,.32,side)
 }
 missRush(s,input,dt){
   const {f:a,target:b,dodge,elapsed,dir,line}=s
   response(b,input)
   windup(s)
   // Sample from the fixed attack line. The attacker overshoots the old
   // target, never the new one, and carries momentum into a short skid.
   const travel=ease((elapsed-line.close)/.25)
   a.p.addScaledVector(dir,(s.to.distanceTo(line.to)+.43)*travel);bound(a)
   b.actionTime=Math.min(b.moveTime,elapsed-dodge.start)
   b.phase=b.actionTime/b.moveTime;b.timer=b.moveTime-b.actionTime
   b.p.lerpVectors(line.to,dodge.end,ease(b.phase/.83))
   turn(b,dirTo(b,a),dt)
   if(elapsed<1.42)return
   this.super=null
   a.p.y=0;a.v.copy(dir).multiplyScalar(1.18)
   a.exposed=.52;a.rail=0
   action(a,'skid',.52)
   b.facing.copy(dirTo(b,a));b.dashCD=0
   b.aiTime=b.aiGuard=0
   action(b,'idle')
   this.burst('dust',a.p,'#f6e2bb',1.14,.38,dir)
   this.accent('evade',b);this.notice.rush=true
 }
 animateSuper(dt,input){
   const s=this.super,{f:a,target:b,type}=s,prev=s.t
   s.elapsed+=dt;s.t=beat(type,s.elapsed)
   const t=s.t
   const defence=b===this.pair[0]?input:s.line?this.ai(b,a,dt):null
   if(defence?.guard&&!s.dodge&&t<1.5)s.guard=true
   if(type!=='sonic'&&prev<1.15&&t>=1.15)this.sound.play('dash')
   if(s.line){
     if(defence!==input)input.buttons.clear()
     const sign=readDodge(s,defence)
     if(sign)this.dodgeRush(s,sign)
     if(s.dodge)return this.missRush(s,defence,dt)
     defence.buttons.clear()
     defence.dashAxis=defence.frozenAxis=null
   }else input.buttons.clear()
   if(!s.struck){
     if(s.guard){
       action(b,'block')
       if(s.quake)a.combo=0
     }
     windup(s)
     bound(a);bound(b);s.b.copy(b.p)
     // One damage resolution keeps every beat guardable until the shared
     // window closes and prevents chip damage from pre-empting the KO.
     for(const beat of s.move.beats){
       if(prev>=beat||t<beat)continue
       s.contact=beat
       if(s.quake&&!s.guard)a.combo++
       const tint='#'+s.color.toString(16).padStart(6,'0')
       this.shake=.03+.042*beat/1.95
       if(type!=='sonic')this.sound.play(s.guard?'block':'hit',type,a.id)
       const spot=b.p.clone().add(V(0,1.24+.19*Math.sin(beat*29),0))
       this.burst(s.guard?'guard':'hit',spot,s.guard?'#54ebff':type==='sonic'&&beat>1?'#ffcb35':tint,.78,.23)
     }
     if(t>=1.95){
       s.struck=true
       this.sound.play('blast',type,a.id)
       const {dmg,push,hits,lift}=s.move
       if(s.carryHits&&!s.guard)a.combo=s.carryHits
       this.strike(a,b,{dmg,push,stun:.76,count:hits},s.guard,true)
       if(s.carryHits&&!s.guard){a.route=s.quake?'quake':'storm';a.labelLeft=s.quake?2.1:1.2}
       this.damage(type,s.b,s.dir)
       if(type==='fall'&&!s.guard){
         b.falling=false;b.drift=0;b.v.set(0,0,0)
         s.peak=Math.min(16,Math.max(s.from.y,s.b.y)+lift)
         s.takeoff=a.p.clone()
         s.destination=s.b.clone().addScaledVector(s.dir,-2.05).setY(s.peak)
       }else if(!s.guard){
         b.v.y=lift
         if(s.quake){
           // Drive into the street even when the victim is flush with a wall.
           b.p.y=Math.max(.84,b.p.y);b.wall=true
           this.damage('slam',b.p,s.dir)
         }
       }
     }
   }
   if(s.struck){
     if(type==='fall'&&!s.guard){
       const q=clamp((t-1.95)/.7)
       rise(s,q)
       if(this.finisher){
         // The camera rides the falling rival back to street level.
         b.p.y*=1-ease((q-.51)/.47)
         a.p.copy(s.takeoff)
         if(q>=.98&&!s.grounded){
           this.damage('crash',b.p,s.dir)
           s.grounded=true
         }
       }else if(q>.66)action(b,'hover')
       bound(a);bound(b)
     }else{
       this.physics(b,dt);b.timer=Math.max(0,b.timer-dt)
       if(b.moveTime)b.phase=1-b.timer/b.moveTime
     }
     b.flash=Math.max(0,b.flash-dt*5)
   }
   if(t>=2.65){
     if(type==='rush')a.rail=6
     for(const f of [a,b]){
       if(type==='fall'&&!s.guard&&!this.finisher){f.hover=1.86;f.airAttacks=0}
       if(!f.falling)action(f,f.p.y?'hover':'idle')
       f.flash=0
     }
     this.lastHit=this.time;a.comboLeft=1.38
     this.super=null
   }
 }
 finish(){
   const [a,b]=this.pair
   this.winner=a.hp===b.hp?-1:a.hp>b.hp?0:1
   if(this.winner>=0){
     this.wins[this.winner]++
     this.sound.play('victory','win',this.pair[this.winner].id)
   }
   this.age=0;this.state='outro'
   if(!this.finisher){this.sound.play('ko');this.stop=.09}
   for(const f of this.pair){
     resetAir(f);f.v.y=Math.min(0,f.v.y)
     action(f,f===this.pair[1-this.winner]?'down':this.winner===-1?'idle':'win',.9)
     f.flash=0
   }
 }
 // Continue the original attack and hit reaction without accepting moves,
 // spending more energy or hitting the opponent again during the close-up.
 followThrough(dt,input){
   const {hero,loser,released}=this.finisher
   if(this.super)this.animateSuper(dt,input)
   else{
     for(const f of [hero,loser]){
       f.actionTime+=dt;f.timer=Math.max(0,f.timer-dt)
       if(f.moveTime)f.phase=1-f.timer/f.moveTime
       f.flash=Math.max(0,f.flash-dt*5.8)
       this.physics(f,dt)
     }
   }
   if(released&&!this.super)this.finish()
 }
 tick(dt,input){
   if(this.state==='ended')return
   const close=this.finisher
   if(close){
     input.buttons.clear()
     close.elapsed+=dt
     close.speed=closingSpeed(close)
     if(!close.released&&close.elapsed>=close.titleAt){
       close.released=true
       this.sound.play('finish',close.type,close.hero.id)
       this.shake=close.special?.158:.077
     }
     dt*=close.speed
     if(!dt)return
   }
   if(this.stop>0){
     // Preserve a one-frame stick flick during hitstop for replay inputs.
     for(const pad of [input,this.playback])if(pad?.buttons.size&&!pad.frozenAxis)pad.frozenAxis=pad.axis.clone()
     this.stop-=dt;return
   }
   // Stretch only a confirmed dodge. A brief half-speed beat leaves time
   // to release the stick and buffer the reply before the rival recovers.
   if(this.state==='live'&&this.notice&&!this.super&&!this.grab){
     if(this.notice.type==='evade'&&this.notice.age<.115)dt*=.5
     if(this.notice.type==='parry'&&this.notice.age<.11)dt*=.55
   }
   this.shake*=Math.exp(-dt*10)
   this.time+=dt;this.age+=dt
   if(this.notice&&(this.notice.age+=dt)>.79)this.notice=null
   if(this.focus&&(this.focus.age+=dt)>1.34)this.focus=null
   this.impacts=this.impacts.filter(p=>(p.t+=dt)<6)
   this.particles=this.particles.filter(p=>(p.t+=dt)<p.life)
   const [a,b]=this.pair
   if(this.state==='finishing'){
     this.followThrough(dt,input)
   }else if(this.state==='intro'){
     input.buttons.clear()
     if(this.age>(this.training?.68:1.4)){this.state='live';this.age=0;this.sound.play('fight')}
   }else if(this.state==='outro'){
     for(const f of this.pair){f.phase=clamp(this.age/.89,0,1);this.physics(f,dt)}
     if(this.finisher?this.age>1.68:this.age>2.32){
       if(Math.max(...this.wins)>=2){this.state='ended';this.onEnd(this.winner===0)}
       else{this.round++;this.reset()}
     }
   }else if(this.state==='live'){
     if(this.super)this.animateSuper(dt,input)
     else if(this.grab)tickGrab(this,dt,input)
     else if(this.lock)this.releaseClash(dt,input)
     else{
       if(!this.training)this.clock=Math.max(0,this.clock-dt)
       else if(!this.playback&&this.time-this.lastHit>1.35){
         b.hp=Math.min(100,b.hp+dt*125)
         b.recoverable=Math.min(100-b.hp,b.recoverable)
       }
       const rival=this.playback||this.ai(b,a,dt)
       // Sample both defensive edges before either slot can resolve a hit.
       if(this.defense(a,b,input,dt)||this.defense(b,a,rival,dt)){
         input.buttons.clear();rival.buttons.clear();return
       }
       this.control(a,b,input,dt)
       if(!this.super&&!this.grab&&!this.lock&&b.hp>0)this.control(b,a,rival,dt)
       const gap=range(a,b)
       if(!this.super&&!this.grab&&!this.lock&&gap<.89&&Math.abs(a.p.y-b.p.y)<1.8){
         const dir=dirTo(a,b),spread=(.89-gap)/2
         if(!dir.lengthSq())dir.x=1
         a.p.addScaledVector(dir,-spread);b.p.addScaledVector(dir,spread);bound(a);bound(b)
       }
       if(this.exercise?.repeat)this.exerciseStart(this.exercise.type)
     }
     if(!this.finisher&&!this.grab&&!this.super&&!this.lock&&(a.hp<=0||b.hp<=0||!this.clock))this.finish()
   }
 }
}

// Shared actor state and movement primitives for Street Run.
export {fighter,action,resetAir,breakString,dirTo,range,bound}
