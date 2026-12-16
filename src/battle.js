import {Vector3} from 'three'
import {styles,nextStrike,buttonFor} from './combos.js'
import {beat,closingHit,closingSpeed} from './beats.js'

const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n)),V=(...args)=>new Vector3(...args)
const ease=t=>clamp(t)**2*(3-2*clamp(t))

export const GIGGS=2,DOUBLE_E=6,order=[DOUBLE_E,GIGGS,3,4,5,0,1]
export const names=['JAY','REN','GIGGS','BIG NARSTIE','BLADE BROWN','DIZZEE RASCAL','D DOUBLE E']
export const moves={rush:'Rail Rush',fall:'Skyfall',crossfire:'Crossfire',sonic:'Sonic Shout'}
const dirTo=(a,b)=>V(b.p.x-a.p.x,0,b.p.z-a.p.z).normalize()
const range=(a,b)=>Math.hypot(a.p.x-b.p.x,a.p.z-b.p.z)
const neutral=()=>({axis:V(),buttons:new Set(),guard:false})
const bound=f=>{f.p.x=clamp(f.p.x,-18,18);f.p.z=clamp(f.p.z,-4.8,4.8)}
// Make space for the travelling waves without pushing either fighter through
// a wall. If one fighter is cornered, the other takes the remaining travel.
function sonicSpacing(s){
 const room=(p,dir)=>Math.max(0,Math.min(
   dir.x?(18*Math.sign(dir.x)-p.x)/dir.x:Infinity,
   dir.z?(4.8*Math.sign(dir.z)-p.z)/dir.z:Infinity))
 const need=Math.max(0,3.7-range(s.f,s.target))
 const back=room(s.a,s.dir.clone().negate()),forward=room(s.b,s.dir)
 s.stepBack=Math.min(back,Math.max(need*.55,need-forward))
 s.pushBack=Math.min(forward,need-s.stepBack)
 s.targetFrom=s.b.clone()
}
function fighter(id,side){
 return {id,p:V(side*1.93,0,0),v:V(),facing:V(-side,0,0),hp:100,power:100,combo:0,chain:'',chainAir:false,chainLeft:0,comboLeft:0,route:'',labelLeft:0,
 act:'idle',phase:0,actionTime:0,timer:0,moveTime:0,attack:null,connected:false,flash:0,invul:0,dashCD:0,step:0,
 queue:[],aiRoute:'',aiTime:.55,aiGuard:0,intent:0,superCD:8,airAttacks:0,breakTime:0,
 rail:0,launch:0,hover:0,falling:false,drift:0,follow:0,wall:false,chased:false}
}
function action(f,name,dur=0){
 if(f.act!==name||dur){f.actionTime=0;f.phase=0}
 f.act=name;f.timer=f.moveTime=dur;f.attack=null;f.connected=false
}
function clearChain(f){
 f.chain='';f.chainLeft=0;f.aiRoute=''
}
function commands(f,input,dt){
 for(const cmd of f.queue)cmd.ttl-=dt
 while(f.queue.length&&f.queue[0].ttl<=0)f.queue.shift()
 for(const key of input.buttons){
   // Keep fast taps in order, including Jump followed immediately by
   // the first air strike. Don't let a backlog play the fight for you.
   const chase=f.act==='pursue'||f.queue.some(cmd=>cmd.key==='jump')
   if(f.queue.length>=(chase?4:3))continue
   const lifetime=chase ? .56 : f.attack ? .36 : .245
   f.queue.push({key,ttl:lifetime+f.queue.length*.29})
 }
 input.buttons.clear()
}
function resetAir(f){
 f.lift=f.hover=f.launch=f.follow=f.drift=0
 f.falling=f.wall=f.chased=false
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
   this.sound.play('round')
 }
 burst(kind,pos,color,scale=1,life=.37){
   this.particles.push({kind,p:pos.clone(),color,scale,t:0,life,seed:Math.random()*100})
 }
 damage(type,p,dir){
   this.impacts.push({id:++this.eventId,p:p.clone().setY(0),dir:dir.clone().setY(0).normalize(),type,t:0})
 }
 ai(f,other,dt){
   const i=neutral()
   if(this.training)return i
   const d=range(f,other),level=this.level,k=[.68,.36,.19][level]
   f.aiTime-=dt;f.aiGuard-=dt;f.superCD-=dt
   const style=styles[f.id]
   if(f.follow>0&&f.actionTime>.32&&level>0&&!f.queue.length){
     i.buttons.add('jump');f.aiTime=.41;f.intent=1
   }else if(f.chain&&f.aiRoute&&!f.queue.length&&f.aiTime<=0){
     i.buttons.add(buttonFor(f.aiRoute[f.chain.length]))
     f.aiTime=.38
   }else if(f.aiTime<=0&&!f.queue.length){
     const r=Math.random()
     f.aiTime=k*(.78+Math.random()*.68)
     f.intent=d>1.52?1:0
     if(f.timer<=0||f.attack?.link&&f.phase>.58){
       if(f.power>=100&&f.superCD<=0&&r<.34&&!f.hover){
         i.buttons.add(['rush','fall','crossfire'][Math.floor(Math.random()*3)])
         f.superCD=12
       }else if(other.attack&&d<2.35&&d>1.05&&r<[.2,.38,.62][level]&&!f.p.y){
         f.aiGuard=.48;f.intent=0
       }else if(d<1.86&&Math.abs(other.p.y-f.p.y)<1.42){
         if(r<[.65,.83,.93][level]||f.hover){
           if(f.hover||r<[.32,.64,.83][level]){
             const toss=Math.random()
             f.aiRoute=f.p.y?(toss<.69?style.air:style.alt):
               (toss<[0,.56,.73][level]?style.launch:style.ground)
             i.buttons.add(buttonFor(f.aiRoute[0]))
           }else i.buttons.add(r>.55?'light':'heavy')
         }
         else if(r>.91)f.intent=-1
         else f.aiGuard=.43
       }else if(d>3&&(r<.32||d>6)) i.buttons.add('dash')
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
   this.damage('crash',f.p,dir)
   this.shake=Math.max(this.shake,wall?.12:.085)
   this.sound.play('heavy')
   this.burst('dust',f.p,'#e8d4ba',1.52,.57)
   if(wall){
     f.wall=true;f.v.x*=-.19;f.v.z*=-.19;f.v.y=Math.min(1.9,f.v.y)
   }else{
     f.falling=false;f.drift=0
     if(this.state==='live')action(f,'skid',.42)
   }
 }
 physics(f,dt){
   // Coasting after a launch permits pursuit. The air finisher breaks the hang.
   if(f.hover>0){
     if(f.lift&&f.p.y<f.lift)f.p.y+=(f.lift-f.p.y)*(1-Math.exp(-6*dt))
     f.hover=Math.max(0,f.hover-dt);f.v.y=0
   }
   f.p.addScaledVector(f.v,dt)
   if(!f.hover)f.v.y-=22*dt
   if(f.launch&&f.v.y<=0){
     f.launch=0;f.hover=.86;f.v.y=0
   }
   if(f.p.y<=0){
     if(f.falling&&f.v.y<-2)this.crash(f,false)
     else if(f.v.y<-4){this.burst('dust',f.p,'#fff3d3',.78);this.sound.play('land')}
     f.p.y=f.v.y=f.lift=0;f.airAttacks=0;f.hover=0;f.chased=false
   }
   if(f.falling&&!f.wall&&(Math.abs(f.p.x)>18||Math.abs(f.p.z)>4.8)){
     bound(f);this.crash(f,true)
   }
   const drag=Math.exp(-(f.drift>0?1.92:5.65)*dt)
   f.drift=Math.max(0,f.drift-dt);f.v.x*=drag;f.v.z*=drag;bound(f)
 }
 pursue(f,b){
   f.follow=0;clearChain(f);f.chased=true;f.airAttacks=0;f.invul=.26
   f.takeoff=f.p.clone();f.v.set(0,0,0)
   action(f,'pursue',.39);this.sound.play('dash')
   this.burst('dust',f.p,'#ffebc1',1.2)
   this.focus={hero:f,age:0,type:'up'}
 }
 control(f,b,input,dt){
   const d=range(f,b),axis=input.axis
   if(d>.015&&f.act!=='tumble')f.facing.copy(dirTo(f,b))
   f.flash=Math.max(0,f.flash-7.4*dt)
   for(const key of ['chainLeft','comboLeft','invul','dashCD','step','labelLeft','breakTime','rail','follow'])f[key]=Math.max(0,f[key]-dt)
   f.power=Math.min(100,f.power+dt*(this.training?250:2.75))
   if(!f.comboLeft)f.combo=0
   if(f.chain&&!f.chainLeft)clearChain(f)
   if(!f.labelLeft)f.route=''
   commands(f,input,dt)
   f.actionTime+=dt;f.timer=Math.max(0,f.timer-dt)
   if(f.moveTime)f.phase=1-f.timer/f.moveTime
   if(f.act==='pursue'){
     const dest=b.p.clone().addScaledVector(f.facing,-1.12)
     f.p.lerpVectors(f.takeoff,dest,ease(f.phase));bound(f)
     if(f.timer)return
     f.hover=1.18;b.hover=Math.max(b.hover,1.05);b.launch=0
     f.lift=b.lift=Math.max(11.85,b.p.y)
     f.v.y=b.v.y=0;action(f,'hover')
     if(f===this.pair[1]){f.aiTime=.04;f.aiGuard=0}
   }
   const key=f.queue[0]?.key
   const cancel=f.attack&&f.connected===true&&f.phase>.58&&
     (f.attack.link||f.attack.finisher==='launch'&&key==='jump')
   if(key&&(!f.timer||cancel)&&!f.falling){
     f.queue.shift()
     if(moves[key]&&f.power>=100){
       this.cast(f,b,key);return
     }
     if(key==='jump'&&f.follow&&b.p.y>0){
       this.pursue(f,b);return
     }else if(key==='jump'&&!f.p.y){
       clearChain(f);f.v.y=9.2;this.sound.play('jump');this.burst('dust',f.p,'#ffedcc')
       action(f,'jump')
     }else if(key==='dash'&&!f.dashCD){
       clearChain(f);f.slide=axis.lengthSq()>.09?axis.clone().normalize():f.facing.clone()
       f.homing=f.slide.dot(f.facing)>.72&&d>2.6
       f.travel=f.homing?clamp(d-1.04,2.2,14):2.12
       f.dashCD=.56;f.invul=.135;action(f,'dash',.21+f.travel*.013)
       this.sound.play('dash');this.burst('dash',f.p.clone().setY(f.p.y+.83),f.rail?'#ffe33c':f.id?'#ff3258':'#ffdc09')
     }else if((key==='light'||key==='heavy')&&(!f.p.y||f.airAttacks<styles[f.id].air.length)){
       if(f.p.y){
         f.airAttacks++
         if(f.hover>0)f.hover=Math.max(f.hover,.54)
         else f.v.y=Math.abs(b.p.y-f.p.y)<1.5&&d<2.65?clamp((b.p.y-f.p.y)*4+1,-3,4):2.25
       }
       const attack=nextStrike(f,key)
       // Only a clean hit unlocks the next step. A whiff ends the string.
       f.chain='';f.chainLeft=0
       action(f,attack.act,attack.length)
       f.attack=attack
       this.sound.play('swing')
     }
   }
   if(f.timer){
     if(f.act==='dash'){
       if(f.homing)f.slide.copy(f.facing)
       let length=dt*Math.PI*.5*f.travel/f.moveTime*Math.sin(Math.PI*f.phase)
       if(f.slide.dot(f.facing)>.65)length=Math.min(length,Math.max(d-1.03,0))
       f.p.addScaledVector(f.slide,length)
     }
     if(f.attack){
       if(f.phase<f.attack.contact)f.p.addScaledVector(f.facing,Math.min(Math.max(0,d-1.06),dt*(f.p.y?5:3.5)))
       if(!f.connected&&f.phase>=f.attack.contact&&f.phase<f.attack.contact+.15&&d<f.attack.reach+(f.rail?.32:0)&&!b.invul&&Math.abs(f.p.y-b.p.y)<1.34){
         f.connected=true
         this.strike(f,b,f.attack,b.act==='block')
       }
     }
   }else if(f.falling){
     action(f,'tumble',.64)
   }else if(input.guard&&!f.p.y&&!f.breakTime){
     clearChain(f);action(f,'block')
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
 strike(a,b,data,guard,superHit=false){
   const big=data.push>=3,charged=a.rail>0&&!superHit
   const dmg=guard?Math.ceil(data.dmg*.18):data.dmg+(charged?2:0)
   this.lastHit=this.time
   const lethal=b.hp>0&&b.hp<=dmg
   const showMatch=!!this.playback
   const decisive=lethal&&(showMatch||(!this.training&&this.wins[this.pair.indexOf(a)]===1))
   b.hp=Math.max(this.training&&!showMatch?1:0,b.hp-dmg)
   b.flash=guard?.26:.75
   b.power=Math.min(100,b.power+dmg*2.1)
   if(!superHit)a.power=Math.min(100,a.power+data.dmg*1.7)
   if(!guard){
     action(b,big?'tumble':'hit',data.stun);clearChain(b)
     b.queue.length=0;b.combo=0;b.comboLeft=0;b.follow=0;b.labelLeft=0;b.route='';b.chased=false
     a.combo+=data.count||1;a.comboLeft=1.15
     if(data.link){
       a.chain=data.keys;a.chainAir=data.airborne;a.chainLeft=.57
       if(!data.airborne){a.route='';a.labelLeft=0}
       if(a.aiRoute){
         if(a.aiRoute.startsWith(a.chain))a.aiTime=[.26,.135,.071][this.level]
         else a.aiRoute=''
       }
     }else clearChain(a)
     if(data.finisher){
       a.route=data.finisher;a.labelLeft=1.08
     }
     if(!this.training&&b===this.pair[1]&&a.combo>=3&&big&&Math.random()<[.1,.76,1][this.level]){
       b.aiGuard=data.stun+.65;b.aiTime=data.stun+.55
     }
     if(big)resetAir(b)
     if(data.finisher==='launch'){
       b.v.y=styles[a.id].speed;b.launch=1;a.follow=1.39;a.comboLeft=1.98
       this.focus={hero:a,age:0,type:'up'}
     }else if(big){
       const away=data.finisher==='alt'
       const slam=!superHit&&!away&&(data.finisher==='air'||b.p.y>1.1)
       b.falling=true;b.drift=.76
       b.v.y=slam?styles[a.id].drop:away?2.7:superHit?8.6:6.45
       if(slam||away){a.hover=.15;a.v.y=0}
       if(!superHit&&!slam&&!away)this.damage('kick',b.p,a.facing)
       this.focus={hero:a,age:0,type:slam?'slam':'away'}
     }else if(b.p.y>.05){
       if(a.hover){b.hover=a.hover=.74;b.launch=0;b.v.y=0;b.falling=false}
       else b.v.y=2.3
     }
   }else{
     action(b,'block',.115)
     a.connected='blocked';a.combo=0;a.comboLeft=0;clearChain(a);a.queue.length=0
     if(!this.training&&b===this.pair[1]&&!superHit&&Math.random()<[.1,.76,1][this.level]){
       b.queue=[{key:'light',ttl:.18}];b.aiGuard=0;b.aiTime=.28
     }
   }
   b.v.addScaledVector(a.facing,data.push*(guard?.39:charged&&big?1.16:1))
   this.shake=superHit?.195:guard?.022:big?.093:.048
   if(!superHit){
     this.stop=guard?.035:big?.083:.045
     this.sound.play(guard?'block':big?'heavy':'hit')
     // Save the line for the end of a pursuit. A launcher can itself be the KO.
     if(a.id===GIGGS&&!guard&&a.combo>=3&&data.finisher&&
        (data.finisher!=='launch'||b.hp===0)){
       this.sound.play('giggs',data.finisher)
     }
   }
   const tint=guard?'#54ebff':charged?'#ffcd0d':styles[a.id].color
   const point=b.p.clone().add(V(0,1.26,0)).addScaledVector(a.facing,-.22)
   this.burst(guard?'guard':'hit',point,tint,superHit?1.6:big?1.32:1,.32)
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
     this.sound.play('decisive',type)
   }
 }
 cast(a,b,type){
   if(type==='crossfire'&&a.id===DOUBLE_E)type='sonic'
   if(type==='sonic'&&a.id!==DOUBLE_E)return
   const dir=dirTo(a,b)
   if(!dir.lengthSq())dir.copy(a.facing)
   a.facing.copy(dir);b.facing.copy(dir).negate()
   a.flash=b.flash=0;a.combo=b.combo=0
   const guard=b.act==='block'
   const to=b.p.clone().addScaledVector(dir,-1.15)
   this.super={type,t:0,elapsed:0,f:a,target:b,a:a.p,b:b.p.clone(),dir,color:type==='sonic'?0x20efff:type==='rush'?0xffc310:type==='fall'?0xff6312:0xe71dff,
      from:a.p.clone(),to,guard,struck:false}
   if(type==='sonic')sonicSpacing(this.super)
   for(const f of [a,b]){
     resetAir(f);clearChain(f);f.v.set(0,0,0);f.queue.length=0;f.labelLeft=0;f.route=''
     action(f,f.p.y?'hover':'idle')
   }
   a.power=0;this.sound.play('charge',type)
 }
 animateSuper(dt,input){
   const s=this.super,{f:a,target:b,type}=s,prev=s.t
   s.elapsed+=dt;s.t=beat(type,s.elapsed)
   const t=s.t
   if(b===this.pair[0]&&t<1.5&&input.guard)s.guard=true
   input.buttons.clear()
   if(!s.struck){
     if(s.guard)action(b,'block')
     if(type==='sonic'){
       a.p.copy(s.from).addScaledVector(s.dir,-s.stepBack*ease(t/.43))
       const pulse=.45*ease((t-.44)/.21)+.55*ease((t-1.02)/.21)
       b.p.copy(s.targetFrom).addScaledVector(s.dir,s.pushBack*pulse)
       s.b.copy(b.p)
       // The calls stagger without taking health. Resolve damage and the KO
       // once, on the final syllable, so the entire wind-up can be guarded.
       for(const impact of [.48,1.06])if(prev<impact&&t>=impact){
         this.shake=impact<1?.039:.064
         this.burst(s.guard?'guard':'hit',b.p.clone().add(V(0,1.28,0)),impact<1?'#20efff':'#ffcb35',.76,.26)
       }
     }else if(prev<1.15&&t>=1.15)this.sound.play('dash')
     if(type==='rush'){
       a.p.lerpVectors(s.from,s.to,ease((t-1.15)/.29));bound(a)
       if(t>1.35)for(let time of [1.445,1.591,1.756]){
         if(prev<time&&t>=time){
           this.sound.play('hit');this.shake=.048
           this.burst(s.guard?'guard':'hit',b.p.clone().add(V(0,1.18+Math.random()*.38,0)),'#ffde00',.85,.25)
         }
       }
     }
     if(t>=1.95){
       s.struck=true
       this.sound.play('blast',type)
       this.strike(a,b,{dmg:type==='fall'||type==='sonic'?31:28,push:type==='sonic'?26:type==='rush'?24:17,stun:.76,count:type==='rush'?4:type==='fall'?1:3},s.guard,true)
       this.damage(type,s.b,s.dir)
       if(type==='fall'&&!s.guard){
         b.falling=false;b.drift=0;b.v.set(0,0,0);s.peak=Math.min(16,Math.max(s.from.y,s.b.y,0)+12.8)
       }
     }
   }
   if(s.struck){
     if(type==='fall'&&!s.guard){
       // A decisive Skyfall ends with a descent through the blast.
       const q=clamp((t-1.95)/.7)
       b.p.y=s.b.y+(s.peak-s.b.y)*(1-(1-clamp(q*1.75))**3)
       b.phase=clamp(q*1.6)
       if(this.finisher){
         b.p.y*=1-ease((q-.51)/.47)
         if(q>=.98&&!s.grounded){
           this.damage('crash',b.p,s.dir)
           s.grounded=true
         }
       }else{
         const dest=b.p.clone().addScaledVector(s.dir,-2.05);dest.y=s.peak
         a.p.lerpVectors(s.from,dest,ease((q-.19)/.73));bound(a)
         if(q>.66)action(b,'hover')
       }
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
   if(this.winner>=0)this.wins[this.winner]++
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
       this.sound.play('finish',close.type)
       this.shake=close.special?.158:.077
     }
     dt*=close.speed
     if(!dt)return
   }
   if(this.stop>0){this.stop-=dt;return}
   this.shake*=Math.exp(-dt*10)
   this.time+=dt;this.age+=dt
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
     else{
       if(!this.training)this.clock=Math.max(0,this.clock-dt)
       else if(!this.playback&&this.time-this.lastHit>1.35)b.hp=Math.min(100,b.hp+dt*125)
       this.control(a,b,input,dt)
       if(!this.super&&b.hp>0)this.control(b,a,this.playback||this.ai(b,a,dt),dt)
       const gap=range(a,b)
       if(!this.super&&gap<.89&&Math.abs(a.p.y-b.p.y)<1.8){
         const dir=dirTo(a,b),spread=(.89-gap)/2
         if(!dir.lengthSq())dir.x=1
         a.p.addScaledVector(dir,-spread);b.p.addScaledVector(dir,spread);bound(a);bound(b)
       }
     }
     if(!this.finisher&&!this.super&&(a.hp<=0||b.hp<=0||!this.clock))this.finish()
   }
 }
}
