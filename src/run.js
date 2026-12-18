import {tour,singleDistrict,waveSize} from './tour.js'
import {Vector3} from 'three'
import {Battle,fighter,action,resetAir,breakString,dirTo,range,bound} from './battle.js'
import {styles} from './combos.js'
import {turn,reaction} from './flow.js'
import {tickGrab} from './grapple.js'

// Each pack uses a distinct set of rigs. If the hero is in the line-up,
// a reserve takes their place, including in the closing boss encounter.
const packs=[
  {at:-14,foes:[[0,'scout'],[1,'runner']]},
  {at:-7,foes:[[4,'bruiser'],[5,'scout'],[2,'runner']]},
  {at:1,foes:[[6,'scout'],[0,'runner'],[1,'runner'],[4,'bruiser'],[5,'scout']]},
  {at:9,foes:[[3,'boss'],[2,'bruiser'],[6,'runner']]}
]
const roles={
  scout:  {hp:21,speed:3.3,reach:1.78,wind:.39,damage:6,travel:1.05},
  runner: {hp:17,speed:4.6,reach:1.87,wind:.46,damage:7,travel:2.2},
  bruiser:{hp:32,speed:2.7,reach:2.03,wind:.62,damage:11,travel:.93},
  boss:   {hp:85,speed:3.8,reach:2.17,wind:.51,damage:13,travel:1.7}
}
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const tint=type=>type==='health'?'#45ffa5':type==='power'?'#30d7ff':'#ffbf28'
const advance=(f,dt)=>{
  f.actionTime+=dt;f.timer=Math.max(0,f.timer-dt)
  if(f.moveTime)f.phase=1-f.timer/f.moveTime
  f.flash=Math.max(0,f.flash-dt*6)
}

export class StreetRun extends Battle {
  start(id,level=1,venue=0,checkpoint=null){
    super.start(id,level,false,id===0?1:0)
    this.run=true;this.time=0;this.winner=-1
    this.tour=venue===-1
    this.plan=this.tour?tour:singleDistrict(venue,packs)
    this.waves=this.plan.length
    this.total=this.plan.reduce((n,p)=>n+p.foes.length,0)
    this.elapsed=this.clock=checkpoint?.elapsed??0
    this.kos=checkpoint?.kos??0
    this.score=checkpoint?.score??0
    this.enter(checkpoint?.wave??1,checkpoint?.hp??100,checkpoint?.power??100)
  }
  enter(wave,hp,power){
    // Only persistent resources cross the district boundary. No queued
    // attacks, broken props or invulnerability carry over to the next fight.
    this.venue=this.plan[wave-1].venue
    this.checkpoint=this.tour?{wave,hp,power,kos:this.kos,score:this.score,elapsed:this.elapsed}:null
    this.hero=fighter(this.id,-1)
    this.hero.maxHp=100;this.hero.hp=hp;this.hero.power=power
    this.hero.p.set(this.plan[wave-1].at,0,0)
    this.pickups=[];this.particles=[];this.impacts=[]
    this.target=this.collected=this.sweep=this.notice=this.bonus=null
    this.age=this.shake=this.stop=0;this.state='intro'
    this.spawn(wave)
  }
  get localWave(){return this.tour?(this.wave-1)%waveSize+1:this.wave}
  get stageWaves(){return this.tour?waveSize:this.waves}
  get nextVenue(){return this.plan[this.wave]?.venue}
  spawn(wave){
    const {hero,level}=this,pack=this.plan[wave-1]
    this.pulse=null
    this.wave=wave;this.waveAge=this.clearAge=0;this.goX=null
    this.remaining=pack.foes.length
    this.cooldown=.58
    // A fight can drift beyond its marker. Bring the next pack on in
    // front of the player unless the end of the road is already in view.
    const start=Math.max(pack.at,hero.p.x),side=start>11.3?-1:1
    this.foes=pack.foes.map(([id,role],i)=>{
      if(id===hero.id)id=[2,4,5,6,1,0,3].find(n=>n!==hero.id&&!pack.foes.some(([j])=>j===n))
      const f=fighter(id,1)
      f.role=role;f.boss=role==='boss';f.encoreUsed=!f.boss
      f.maxHp=f.hp=Math.round(roles[role].hp*[.84,1,1.15][level])
      if(f.boss&&this.tour)f.hp=f.maxHp=Math.round(f.hp*(.76+.14*this.venue))
      f.slot=i;f.turns=0;f.warning=0;f.recovery=0
      const z=[-.68,1.45,-2.16,3.58,-3.7][i]
      f.p.set(start+side*([3.84,5.42,5.94,4.13,3.64][i]+(f.boss?2.6:0)),0,z)
      f.facing.copy(dirTo(f,hero))
      return f
    })
    this.pair=[hero,...this.foes]
    this.target=this.aim(V())
    this.focus=null
    if(this.state==='live')this.sound.play('fight')
  }
  // A short stick flick can redirect the next strike across the group.
  // Keep the actual launch victim locked throughout the chase and juggle.
  aim(axis){
    const f=this.hero,old=this.target
    if(old?.hp>0&&(f.follow||f.hover||f.extended||f.quakeWindow||f.act==='pursue'||f.attack&&!f.connected))return old
    const steering=axis.lengthSq()>.1
    const dir=steering?axis.clone().normalize():f.facing
    let best=null,least=Infinity
    for(const b of this.foes){
      if(!b.hp)continue
      const d=range(f,b),dot=dir.dot(dirTo(f,b))
      const cost=d+(1-dot)*(steering?1.12:.24)+(b.falling||b.act==='skid'?3:0)
        -(old===b?(f.chain&&!steering?1.18:.28):0)-(b.warning>0?.32:0)
      if(cost<least){least=cost;best=b}
    }
    return best
  }
  // Aerial launches, supers and throws keep their authored timing and
  // reaction. Secondary hits never advance the six-button combination.
  ripple(a,radius,color=styles[a.id].color){
    this.sweep={p:a.p.clone(),dir:a.facing.clone(),color,radius,t:0,life:.43}
  }
  splash(a,b,damage,force){
    const dir=dirTo(a,b)
    if(!dir.lengthSq())dir.copy(a.facing)
    breakString(b);resetAir(b);b.warning=b.exposed=0
    b.hp=Math.max(0,b.hp-damage);b.flash=.52
    b.facing.copy(dir).negate()
    const knock=force>=5||!b.hp
    b.reaction=reaction(a,b,{act:'kick'},dir,knock)
    action(b,knock?'tumble':'hit',knock?.64:.37)
    b.v.copy(dir).multiplyScalar(force)
    if(knock){b.falling=true;b.drift=.52;b.v.y=5.7}
    this.burst('hit',b.p.clone().add(V(0,1.11,0)),styles[a.id].color,knock?1.27:.74,.32,dir)
    this.score+=damage*10
  }
  sweepGuard(input){
    const a=this.hero
    if(!input.guard||!input.buttons.has('dash')||a.power<25||a.p.y||a.act==='burst'||!this.target)return false
    a.power-=25
    resetAir(a);breakString(a);a.v.set(0,0,0)
    action(a,'burst',.37);a.invul=.53;a.parry=a.evasion=0
    this.ripple(a,3.4)
    for(const b of this.foes)if(b.hp&&range(a,b)<=3.4&&b.p.y<1.7)this.splash(a,b,7,9)
    this.stop=.07;this.shake=.1;this.accent('break',a)
    input.buttons.clear()
    return true
  }
  strike(a,b,data,guard,special=false){
    const hero=a===this.hero
    // Shorter knockback keeps a brawl within reach of the chase camera.
    const m={...data,push:Math.min(data.push,hero?10:5.4)}
    super.strike(a,b,m,guard,special)
    if(!hero){
      if(!guard)b.invul=.49
      return
    }
    this.score+=m.dmg*10+Math.min(a.combo,12)*10+(m.finisher?180:0)
    b.warning=0;b.recovery=.54
    if(!b.hp)a.follow=0
    const wide=m.finisher||m.act==='grab'||m.variant==='spin'
    const arc=wide||m.variant==='hook'||m.act==='kick'
    const radius=special?(this.super.type==='rush'?3.8:5.72):wide?2.67:arc?2.12:1.79
    if(wide||special)this.ripple(a,radius)
    for(const foe of this.foes){
      if(foe===b||!foe.hp||Math.abs(foe.p.y-a.p.y)>1.6)continue
      const d=range(a,foe),dot=dirTo(a,foe).dot(a.facing)
      if(special){
        // Rush also catches foes along the run-up. A lift catches the
        // target's neighbours even when the centre is outside our radius.
        const {from,dir,type}=this.super
        const offset=foe.p.clone().sub(from).setY(0)
        const along=clamp(offset.dot(dir),0,from.distanceTo(a.p))
        const inLane=type==='rush'&&offset.addScaledVector(dir,-along).lengthSq()<1.42**2
        if(!inLane&&d>radius&&range(b,foe)>2.2)continue
      }else if(d>radius||(!wide&&dot<(arc?.04:.66)))continue
      this.splash(a,foe,Math.ceil(m.dmg*(special?.81:.72)),special?11:wide||m.push>=3?8.6:2.4)
    }
  }
  cast(a,b,type){
    if(!b.hp)return
    super.cast(a,b,type)
    if(!this.super)return
    b.warning=0
    // Don't leave an enemy frozen inches away from a guaranteed strike
    // on the frame after the special. They brace as the wave builds.
    for(const foe of this.foes){
      if(foe===b||!foe.hp||foe.falling||foe.p.y)continue
      action(foe,'block');foe.warning=0;foe.recovery=.35
    }
  }
  special(dt,input){
    const s=this.super
    super.animateSuper(dt,input)
    if(s.peak>4.2)s.destination.y=s.peak=4.2
    for(const f of this.foes)if(f!==s.target&&(f.p.y||f.falling||!f.hp||f.timer))this.recover(f,dt)
    if(!this.super){
      this.cooldown=.38
      // Return to the street after a KO instead of waiting in the air.
      if(!s.target.hp)this.hero.hover=s.target.hover=0
    }
  }
  player(dt,input){
    const f=this.hero
    const axis=input.buttons.axes?.[0]||f.queue[0]?.axis||input.axis
    this.target=this.aim(axis)
    const b=this.target
    if(this.sweepGuard(input))return
    // On a cleared street there is no valid rival for a super, throw
    // or homing dash. Point the character at the player's travel line.
    const heading=input.axis.lengthSq()>.01?input.axis.clone().normalize():f.facing
    const goal=b||{p:f.p.clone().addScaledVector(heading,4),v:V(),hp:0,invul:1}
    this.defense(f,goal,input,dt)
    if(b&&(!f.timer||f.attack&&f.connected)&&f.queue.length+input.buttons.size>0){
      f.facing.copy(dirTo(f,b))
    }
    const facing=f.facing.clone()
    this.control(f,goal,input,dt)
    if(this.super||this.grab)return
    if(f.act==='run'&&(!b||range(f,b)>2)){
      f.facing.copy(facing);turn(f,heading,dt)
    }
    if(f.act==='dash'){
      f.travel=Math.min(f.travel,5.4)
      if(!b)f.homing=false
    }
  }
  recover(f,dt){
    // Fallen opponents stay on the street until the next pack arrives.
    if(!f.hp&&!f.falling&&f.act!=='down'){
      resetAir(f);f.v.y=Math.min(f.v.y,0);f.warning=0
      action(f,'down',.52)
    }
    advance(f,dt)
    this.physics(f,dt)
    if(f.hp&&!f.timer&&!f.attack&&!f.falling){
      if(f.p.y)action(f,'hover')
      else action(f,'idle')
    }
  }
  wind(f,r){
    const fast=f.boss&&f.hp<=f.maxHp*.5
    const wind=r.wind*[1.15,1,.85][this.level]*(fast?.73:1)
    const kick=f.role==='runner'||f.boss&&f.turns%2===1
    const big=kick&&f.boss||f.role==='bruiser'
    const act=kick?'kick':big?'cross':f.turns%2?'cross':'punch'
    const contact=kick?.46:.405
    f.facing.copy(dirTo(f,this.hero))
    action(f,act,wind/contact)
    f.attack={act,contact,length:f.moveTime,reach:r.reach,push:big?5.2:1.71,
      dmg:Math.round(r.damage*[.74,1,1.2][this.level]),stun:big?.62:.27,
      variant:big?(kick?'spin':'hammer'):undefined}
    f.warning=wind;f.turns++
    // Attackers take staggered turns. A committed swing still resolves
    // even if a second opponent moves in, so a sweep can interrupt both.
    this.cooldown=[1.24,.91,.69][this.level]*(fast?.76:1)
    f.recovery=f.moveTime+(f.boss?.18:.73)
    this.sound.play('swing')
  }
  attack(f,r,dt){
    const h=this.hero,m=f.attack
    advance(f,dt)
    if(!f.timer){action(f,'idle');return}
    if(f.connected)return
    const q=f.phase/m.contact
    // Commit to the original line. Walking or dodging across it works
    // even if the attacker has enough forward travel to reach the hero.
    const offset=h.p.clone().sub(f.p).setY(0)
    const d=offset.dot(f.facing)
    f.warning=Math.max(0,(m.contact-f.phase)*f.moveTime)
    if(q<1){
      const lunge=r.travel*Math.PI*.5*Math.sin(Math.PI*q)*dt/(f.moveTime*m.contact)
      f.p.addScaledVector(f.facing,Math.min(lunge,Math.max(0,d-1.13)))
      bound(f)
      return
    }
    f.connected=true
    const spin=m.variant==='spin'
    if(h.invul||h.evasion||h.p.y>1.28||offset.length()>m.reach||!spin&&(d<0||offset.lengthSq()-d*d>.74)){
      f.connected='miss';f.exposed=.39
      if((h.evasion||h.act==='dash')&&offset.length()<3.2){
        this.accent('evade',h);this.sound.play('evade',undefined,h.id)
      }
      return
    }
    if(h.parry>0&&!h.p.y&&!h.timer){
      this.deflect(f,h);this.score+=120
    }else this.strike(f,h,m,h.act==='block')
  }
  shockwave(dt){
    const a=this.hero,b=this.foes.find(f=>f.boss)
    if(!b?.hp){this.pulse=null;return}
    if(!this.pulse){
      if(b.sounded||b.hp>b.maxHp*.58||b.p.y||b.timer||b.attack||b.falling||a.p.y||a.timer||range(a,b)>4)return
      b.sounded=true
      this.pulse={p:b.p.clone(),t:0,wind:[1.34,1.15,1.02][this.level],radius:4.7}
      this.cooldown=1.68
      action(b,'block',.55)
      this.sound.play('charge','rush',b.id)
      return
    }
    const pulse=this.pulse
    pulse.t+=dt
    if(!pulse.fired&&pulse.t>=pulse.wind){
      pulse.fired=true
      const away=a.p.clone().sub(pulse.p).setY(0)
      const escaped=away.length()>pulse.radius||a.p.y>.32||a.invul>0||a.evasion>0
      if(escaped)this.score+=150
      else{
        const blocking=a.act==='block'
        const amount=blocking?2:[7,10,13][this.level]
        a.hp=Math.max(0,a.hp-amount)
        a.flash=.66
        if(!blocking){
          resetAir(a);breakString(a);action(a,'tumble',.58)
          a.v.copy(away.normalize()).multiplyScalar(7);a.v.y=4.9
          a.falling=true;a.invul=.58
        }
      }
      this.sound.play('heavy');this.shake=.16
      this.damage('kick',pulse.p,b.facing)
    }
    if(pulse.t>=pulse.wind+.4)this.pulse=null
  }
  crowd(dt){
    const hero=this.hero
    this.cooldown-=dt
    // The closest ready fighter gets the lane, with slight preference
    // for the boss. Others arc into open slots instead of forming a line.
    let lead=null,best=Infinity
    for(const f of this.foes){
      f.recovery=Math.max(0,f.recovery-dt);f.exposed=Math.max(0,f.exposed-dt)
      f.wallLock=Math.max(0,f.wallLock-dt)
      if(!f.hp||f.timer||f.falling||f.p.y||f.recovery)continue
      const rank=range(hero,f)-(f.boss?1.28:0)
      if(rank<best){lead=f;best=rank}
    }
    for(const f of this.foes){
      if(hero.hp<=0)return
      const r=roles[f.role]
      if(f.attack&&f.hp){this.attack(f,r,dt);continue}
      if(f.timer||f.falling||!f.hp||f.p.y||f.v.y){
        this.recover(f,dt);continue
      }
      const d=range(hero,f)
      if(f===lead&&this.cooldown<=0&&d<r.travel+1.35&&hero.p.y<.85&&!hero.falling){
        this.wind(f,r);continue
      }
      const dir=dirTo(f,hero)
      if(d>.01)turn(f,dir,dt)
      let line=dir,left=d-1.21
      if(f!==lead||this.cooldown>.3){
        const radius=2.25+.26*(f.slot%3)
        const theta=[.19,1.58,-1.36,2.49,-2.59][f.slot]+.51*Math.sin(this.time*1.5+f.slot)
        const goal=hero.p.clone().add(V(radius*Math.cos(theta),0,radius*Math.sin(theta)))
        goal.x=clamp(goal.x,-17.6,17.6);goal.z=clamp(goal.z,-4.55,4.55)
        line=goal.sub(f.p).setY(0)
        left=line.length();line.normalize()
      }
      if(left>.18){
        action(f,'run')
        const speed=r.speed*(d>4||f===lead?1:.62)
        f.p.addScaledVector(line,Math.min(left,speed*dt))
      }else action(f,'idle')
      advance(f,dt);this.physics(f,dt)
    }
  }
  separate(){
    for(let i=0;i<this.pair.length;i++){
      const a=this.pair[i]
      if(!a.hp||a.falling||a.act==='crossstep'||a.act==='pursue')continue
      for(let j=i+1;j<this.pair.length;j++){
        const b=this.pair[j]
        if(!b.hp||b.falling||Math.abs(a.p.y-b.p.y)>1.35)continue
        const d=range(a,b)
        if(d>=.87)continue
        const dir=d?dirTo(a,b):V(1,0,0)
        const ratio=i?.5:.15
        a.p.addScaledVector(dir,-(.87-d)*ratio);bound(a)
        b.p.addScaledVector(dir,(.87-d)*(1-ratio));bound(b)
      }
    }
  }
  drops(dt){
    const a=this.hero
    for(const f of this.foes){
      if(f.hp||f.defeated)continue
      f.defeated=true;f.warning=0;this.kos++;this.remaining--
      this.score+=f.boss?2000:300
      const type=!this.remaining?'health':this.kos%2?'score':'power'
      const p=f.p.clone().setY(0)
      if(this.wave<this.waves||this.remaining)this.pickups.push({type,p,t:0})
      this.burst('dust',p,'#ffd694',1.15,.46)
      if(this.target===f)this.target=null
      if(!this.remaining&&this.wave<this.waves){
        this.goX=this.nextVenue!==this.venue?13:this.plan[this.wave].at
        this.sound.play('combo','ground',a.id)
      }
    }
    for(let i=this.pickups.length-1;i>=0;i--){
      const drop=this.pickups[i]
      drop.t+=dt
      if(a.hp<=0||drop.t<.42||a.p.y>1.45)continue
      const d=range(a,drop)
      if(d>1.6)continue
      drop.p.lerp(a.p.clone().setY(0),Math.min(dt*10,1))
      if(d>.77)continue
      const {type}=drop
      if(type==='health'){
        a.hp=Math.min(100,a.hp+[24,18,12][this.level])
        a.recoverable=Math.min(a.recoverable,100-a.hp)
      }else if(type==='power')a.power=Math.min(100,a.power+35)
      this.score+=type==='score'?500:100
      this.collected={type,age:0};this.pickups.splice(i,1)
      this.sound.play('select')
      this.burst('guard',drop.p.clone().setY(.78),tint(type),.7,.32,V(0,0,1))
    }
  }
  end(won){
    this.winner=won?0:1
    this.state='outro';this.age=0;this.pulse=null
    this.target=null
    if(won)this.score+=Math.round(this.hero.hp)*10+Math.max(0,(this.tour?5400:1800)-Math.floor(this.elapsed)*10)
    this.sound.play('ko')
    if(won)this.sound.play('victory','win',this.hero.id)
    for(const f of this.pair){
      f.flash=f.warning=0;resetAir(f);f.v.y=Math.min(f.v.y,0)
      if(f.act!=='down')action(f,!f.hp?'down':f===this.hero||f.boss?'win':'idle',.85)
    }
  }
  tick(dt,input){
    if(this.state==='ended')return
    if(this.state==='travel'){
      input.buttons.clear()
      this.age+=dt
      if(this.age>=1.18){
        this.enter(this.wave+1,Math.min(100,this.hero.hp+25),this.hero.power)
        this.sound.play('round')
      }
      return
    }
    if(this.state==='live'){this.elapsed+=dt;this.clock=this.elapsed}
    if(this.stop>0){
      if(input.buttons.size&&!input.frozenAxis)input.frozenAxis=input.axis.clone()
      this.stop-=dt;return
    }
    const done=(!this.hero.hp||this.kos===this.total)&&!this.super&&!this.grab
    if(done&&this.state==='live'){
      this.clearAge+=dt
      if(this.clearAge<.45)dt*=.3
      if(this.clearAge>.78)this.end(this.hero.hp>0)
    }
    this.time+=dt;this.age+=dt;this.shake*=Math.exp(-dt*10)
    if(this.sweep&&(this.sweep.t+=dt)>=this.sweep.life)this.sweep=null
    if(this.collected&&(this.collected.age+=dt)>1.1)this.collected=null
    if(this.notice&&(this.notice.age+=dt)>.79)this.notice=null
    if(this.focus&&(this.focus.age+=dt)>1.34)this.focus=null
    this.impacts=this.impacts.filter(p=>(p.t+=dt)<6)
    this.particles=this.particles.filter(p=>(p.t+=dt)<p.life)
    if(this.state==='intro'){
      input.buttons.clear()
      if(this.age>(this.tour?1.43:.96)){this.state='live';this.age=0;this.sound.play('fight')}
      return
    }
    if(this.state==='outro'){
      input.buttons.clear()
      for(const f of this.pair){advance(f,dt);this.physics(f,dt)}
      if(this.age>=1.96){this.state='ended';this.onEnd(this.winner===0)}
      return
    }
    this.waveAge+=dt
    if(done){
      input.buttons.clear()
      for(const f of this.pair){advance(f,dt);this.physics(f,dt)}
      return
    }
    if(this.super)this.special(dt,input)
    else if(this.grab)tickGrab(this,dt,input)
    else{
      this.player(dt,input)
      if(!this.super&&!this.grab){
        this.shockwave(dt)
        if(this.hero.hp)this.crowd(dt)
        this.separate()
      }
    }
    this.drops(dt)
    if(this.goX!==null&&!this.super&&!this.grab){
      this.clearAge+=dt
      if(this.clearAge>.94&&this.hero.p.x>=this.goX){
        if(this.nextVenue!==this.venue){
          this.state='travel';this.age=0;this.goX=null
          this.sound.play('victory','win',this.hero.id)
        }else this.spawn(this.wave+1)
      }
    }
  }
}
