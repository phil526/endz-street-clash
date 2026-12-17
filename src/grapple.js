import {styles} from './combos.js'

// Turn is the signed angle the attacker pivots about their planted foot.
// Lift is the height of the victim's feet before the pose tucks the legs.
export const throws=[
  {name:'Kick Drum',duration:.88,turn:.38,lift:.28,dmg:12,push:10,rise:5.1},
  {name:'Reverse Spin',duration:1.02,turn:-1.36,lift:.18,dmg:13,push:11,rise:1.7},
  {name:'Peckham Pull',duration:.95,turn:-.47,lift:.19,dmg:14,push:10,rise:4.2},
  {name:'Bass Scoop',duration:1.18,turn:.67,lift:.83,dmg:16,push:5.1,rise:-8},
  {name:'Wrist Lock',duration:.96,turn:.98,lift:.12,dmg:13,push:8,rise:-5},
  {name:'Pirate Spin',duration:1.04,turn:1.64,lift:.48,dmg:13,push:10,rise:3.1},
  {name:'Echo Toss',duration:.98,turn:-.61,lift:.36,dmg:12,push:13,rise:4.8}
]
export function ramp(a,b,t){
 const q=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return q*q*(3-2*q)
}
const grounded=f=>!f.p.y&&!f.v.y&&!f.falling&&!f.hover&&!f.launch
const open=f=>grounded(f)&&!f.timer&&!f.invul&&!f.attack&&
 (f.act==='idle'||f.act==='block'||f.act==='run')

function set(f,act,time){
 f.prevAct=f.act;f.prevPhase=f.phase;f.prevAttack=f.attack
 f.act=act;f.timer=f.moveTime=time;f.phase=f.actionTime=0
 f.attack=null;f.connected=false;f.flash=0;f.aiRoute='';f.aiGuard=0
 f.chain='';f.route='';f.combo=f.comboLeft=f.chainLeft=f.labelLeft=0
 f.queue.length=0;f.exposed=f.evasion=f.follow=f.drift=f.parry=f.branch=0
 f.path=null;f.chainStep=f.wallBounce=f.flight=false
 f.v.set(0,0,0)
}

function wantsThrow(pad){
 if(!pad)return false
 const has=key=>pad.buttons.has?.(key)??pad.buttons.includes(key)
 return has('grab')||pad.guard&&has('light')
}

export function tryGrab(g,a,b){
 // No guaranteed throws out of hitstun, juggle, combo cancel or wall splat.
 if(g.grab||g.super||g.finisher||!grounded(a)||a.timer||a.hp<=0||b.hp<=0)return false
 const dir=b.p.clone().sub(a.p).setY(0),gap=dir.length()
 if(!open(b)||gap>1.38||gap<.001){
   set(a,'whiff',.42);a.exposed=.42
   g.sound.play('swing')
   return true
 }
 dir.normalize()
 const move=throws[a.id],breakWindow=.24
 const cpu=!g.training&&!g.playback&&b===g.pair[1]
 const counter=cpu&&Math.random()<[.04,.19,.36][g.level]
 g.grab={a,b,dir,gap,base:a.p.clone(),t:0,progress:0,duration:move.duration,
   name:move.name,breakWindow,breakAt:counter?.14+Math.random()*.082:Infinity,
   queued:b.queue.some(c=>c.key==='grab')||b===g.pair[1]&&wantsThrow(g.playback)}
 for(const f of [a,b]){
   set(f,f===a?'grab':'caught',move.duration)
   f.thrower=a.id;f.throwTarget=b.id;f.throwGap=gap;f.throwLift=0
 }
 a.facing.copy(dir);b.facing.copy(dir).negate()
 g.focus=null;g.accent('throw',a)
 return true
}

// Fit the pair as a unit so a wall never squeezes the grip or flips a fighter.
function movePair(s,u){
 const {a,b,base,dir,gap}=s,move=throws[a.id]
 const close=ramp(0,.19,u),load=ramp(.22,.46,u),swing=ramp(.42,.91,u)
 const lift=ramp(.42,.72,u),drop=ramp(.76,1,u)
 const slam=move.rise<0
 const yaw=move.turn*(swing-.23*(load-swing))
 const c=Math.cos(yaw),sn=Math.sin(yaw)
 a.facing.set(c*dir.x+sn*dir.z,0,c*dir.z-sn*dir.x)
 b.facing.copy(a.facing).negate()
 // A weighted scoop closes in further than a knee or wrist throw.
 const span=.8+(a.id===3||b.id===3?.072:0)
 const reach=gap+(span-gap)*close+.042*(load-lift)-(a.id===3?.2:.076)*(lift-drop)+.205*drop
 const advance=Math.max(0,gap-span)*.51*close+.18*swing
 a.p.copy(base).addScaledVector(dir,advance)
 b.p.copy(a.p).addScaledVector(a.facing,reach)
 b.p.y=move.lift*lift*(1-(slam?.93:.17)*drop)
 if(slam)b.p.y+=.035*drop
 for(const k of ['x','z']){
   const limit=k==='x'?18:4.8
   const shift=Math.max(0,-limit-Math.min(a.p[k],b.p[k]))-
     Math.max(0,Math.max(a.p[k],b.p[k])-limit)
   a.p[k]+=shift;b.p[k]+=shift
 }
 for(const f of [a,b]){
   f.throwGap=reach;f.throwLift=b.p.y;f.actionTime=s.t
   f.phase=u;f.timer=Math.max(0,s.duration-s.t)
 }
}

function escape(g,a,b){
 g.grab=null
 for(const f of [a,b]){
   set(f,'block',.21)
   f.v.copy(f.facing).multiplyScalar(-3.7)
   f.invul=.19;f.aiTime=.29
 }
 g.accent('escape',b)
 g.burst('guard',a.p.clone().lerp(b.p,.5).setY(1.25),'#a4fbff',.92,.26,a.facing)
 g.stop=.045;g.shake=.043
}

export function tickGrab(g,dt,input){
 const s=g.grab,{a,b,breakWindow}=s
 const pad=b===g.pair[0]?input:g.playback
 const pressed=wantsThrow(pad)
 for(const i of [input,g.playback])if(i){
   if(i.buttons.clear)i.buttons.clear()
   else i.buttons.length=0
   i.dashAxis=null
 }
 if(s.t<breakWindow&&(pressed||s.queued||s.t+dt>=s.breakAt))return escape(g,a,b)
 const prev=s.progress
 s.t=Math.min(s.duration,s.t+dt)
 const u=s.progress=s.t/s.duration
 movePair(s,u)
 if(prev<.44&&u>=.44){
   g.sound.play('swing')
   g.burst('dust',a.p,'#ffdeb4',.58,.28)
 }
 if(a.id===6&&((prev<.52&&u>=.52)||(prev<.68&&u>=.68))){
   g.burst('evade',a.p.clone().lerp(b.p,.5).setY(1.1),styles[a.id].color,.52,.21,a.facing)
 }
 if(u<1)return
 const {dmg,push,rise}=throws[a.id]
 g.grab=null
 set(a,'release',.31)
 g.strike(a,b,{act:'grab',dmg,push,stun:.63},false)
 b.v.y=rise
 // Heavy downward throws land on the next physics steps and use crash()
 // for pavement, dust and recovery. Don't create a second visual impact.
}
