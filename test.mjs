// Run with npm test. No browser or audio device required.
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createFighter} from './src/fighters.js'
import {styles,buttonFor,linkWindow} from './src/combos.js'
import {kits,specialFor} from './src/moves.js'
import {Battle,names,GIGGS,DOUBLE_E} from './src/battle.js'
import {replay} from './src/demo.js'
import {director} from './src/camera.js'
import {eyeCut,winnerShot} from './src/beats.js'
import {createController,bindings,powerLabels} from './src/gamepad.js'
const {PerspectiveCamera,Vector3}=THREE

// Exercise successive browser snapshots, including an idle controller in
// slot zero. A held button must never repeat a combo or skip two screens.
{
 const controller=createController()
 const make=index=>({index,id:'Xbox Wireless Controller',mapping:'standard',connected:true,
   buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]})
 const xbox=make(2),pads=[make(0),null,xbox]
 let t=0
 const frame=(dt=16,screen='game')=>controller.poll(pads,t+=dt,screen)
 const set=(i,value)=>Object.assign(xbox.buttons[i],{value,pressed:value>=.5})
 pads[0].axes=[.04,-.13]
 assert.equal(frame().active,false)
 for(const [i,name] of ['A','B','X','Y','LB','RB','LT','RT','View','Menu'].entries()){
   set(i,1);assert.deepEqual([...frame().pressed],[name])
   assert.equal(frame(500).pressed.size,0)
   set(i,0);assert.equal(frame().pressed.size,0)
 }
 assert.deepEqual([bindings.X,bindings.Y,bindings.A,bindings.B],['light','heavy','jump','dash'])
 for(const [move,key] of Object.entries(powerLabels))assert.equal(bindings[key],move)
 set(6,.63);assert.ok(frame().guard)
 set(6,.35);assert.ok(frame().guard)
 set(6,.18);assert.equal(frame().guard,false)
 set(7,.64);assert.ok(frame().pressed.has('RT'))
 set(7,.36);frame();set(7,.62);assert.equal(frame().pressed.size,0)
 set(7,0);frame()
 xbox.axes=[.48,0];assert.ok(frame().x>0&&controller.state.x<1)
 xbox.axes=[.9,-.9];const diagonal=frame()
 assert.ok(Math.abs(Math.hypot(diagonal.x,diagonal.y)-1)<1e-6)
 set(14,1);assert.equal(frame().x,-1);assert.equal(controller.state.y,0)
 set(14,0);xbox.axes=[0,0];frame()
 set(13,1);assert.equal(frame(16,'menu').nav,'Down')
 assert.equal(frame(250,'menu').nav,'')
 assert.equal(frame(135,'menu').nav,'Down')
 assert.equal(frame(500,'choose').nav,'')
 assert.equal(frame(500,'choose').nav,'')
 set(13,0);frame()
 controller.suspend();set(0,1)
 assert.equal(frame().pressed.size,0)
 set(0,0);frame();set(0,1);assert.ok(frame().pressed.has('A'))
 assert.equal(controller.disconnect(0),false)
 const effects=[]
 xbox.vibrationActuator={playEffect:(name,options)=>effects.push([name,options]),reset:()=>{}}
 controller.rumble(.3,.4,50)
 assert.equal(effects[0][0],'dual-rumble')
 assert.equal(effects[0][1].duration,50)
 set(6,1);assert.equal(frame().guard,true)
 pads[2]=null;assert.equal(frame().lost,true)
 assert.equal(controller.state.guard,false);assert.equal(frame().lost,false)
 assert.equal(controller.supportsRumble,false)
}
const g=new Battle({play(){}},win=>{g.result=win})
const input={buttons:new Set(),axis:new Vector3(),guard:false}
function step(n){for(let j=0;j<n;j++)g.tick(1/60,input)}
function start(training=true){
 input.guard=false;input.buttons.clear()
 g.start(2,1,training,3);step(90);assert.equal(g.state,'live')
}
function waitForSpecial(){
 let ticks=0,cut=-1
 while(g.super&&ticks<300){
   if(cut<0&&eyeCut(g.super)>=0)cut=g.super.t
   step(1);ticks++
 }
 assert.ok(cut>0)
 assert.equal(g.super,null)
 return {ticks,cut}
}
start()
g.pair[0].p.x=0;g.pair[1].p.x=1.1
const script=Array.from(styles[GIGGS].launch+' '+styles[GIGGS].air,key=>key===' '?'jump':buttonFor(key))
let combo=0,height=0
const poses=new Set()
for(let i=0;i<365;i++){
 if(script[i/17])input.buttons.add(script[i/17])
 step(1)
 combo=Math.max(combo,g.pair[0].combo)
 height=Math.max(height,Math.min(...g.pair.map(f=>f.p.y)))
 for(const f of g.pair)poses.add(f.act)
}
assert.equal(combo,12);assert.ok(height>1.7&&height<7)
for(const state of ['tumble','pursue','skid'])assert.ok(poses.has(state),state)
assert.ok(g.impacts.some(e=>e.type==='crash'))
const durations=new Set()
for(const action of ['rush','fall','crossfire']){
 start();input.buttons.add(action);step(2);assert.equal(g.super.type,action)
 const {ticks,cut}=waitForSpecial()
 durations.add(ticks)
 assert.ok(cut>0&&cut<1.15)
 assert.ok(g.pair[1].hp<=72)
 assert.ok(g.impacts.some(e=>e.type===action))
 if(action==='rush'){
   assert.ok(g.pair[0].rail>5.9)
   assert.ok(g.pair[0].p.distanceTo(g.pair[1].p)>9)
   input.buttons.add('dash');step(24)
   assert.ok(g.pair[0].p.distanceTo(g.pair[1].p)<1.6)
   input.buttons.add('light');step(15)
   assert.equal(g.pair[1].hp,65)
   step(360);assert.equal(g.pair[0].rail,0)
 }
 if(action==='fall'){
   assert.ok(g.pair.every(f=>f.p.y>12&&f.hover>1.65))
   step(200);assert.ok(g.pair.every(f=>f.p.y===0))
 }
 start();input.guard=true;g.cast(g.pair[1],g.pair[0],action);waitForSpecial()
 assert.ok(g.pair[0].hp>=94&&g.pair[0].hp<100)
 assert.equal(g.pair[0].p.y,0)
}
assert.equal(durations.size,3)
for(const win of [false,true]){
 start(false)
 for(let r=0;r<2;r++){
   g.pair[win?1:0].hp=0;step(1);assert.equal(g.state,'outro')
   step(240)
 }
 assert.equal(g.state,'ended');assert.equal(g.result,win)
}
// Feed normal controls into the game, including the CPU's input path.
function match(training=false,player=GIGGS,rival=3){
 const cues=[],results=[]
 const fight=new Battle({play:(...args)=>cues.push(args)},win=>results.push(win))
 const pads=[0,1].map(()=>({buttons:new Set(),axis:new Vector3(),guard:false}))
 const ticks=n=>{for(let i=0;i<n;i++)fight.tick(1/120,pads[0])}
 fight.start(player,1,training,rival);fight.ai=()=>pads[1]
 ticks(190)
 fight.pair[0].p.x=-.55;fight.pair[1].p.x=.55
 fight.lastHit=fight.time
 return {fight,pads,ticks,cues,results}
}
// Both slots get the same dodge, counter, wall and comeback opportunities.
for(const side of [0,1]){
 for(const scenario of ['slip','pinned','spin','counter','chip','clash']){
   const rival=scenario==='spin'?1:3
   const {fight,pads,ticks}=match(true,side?rival:GIGGS,side?GIGGS:rival)
   const a=fight.pair[side],b=fight.pair[1-side],pad=pads[side],cpu=pads[1-side]
   if(scenario==='counter'){
     cpu.buttons.add('heavy');ticks(3);pad.buttons.add('light');ticks(33)
     assert.equal(fight.notice.type,'counter');assert.equal(b.hp,92)
   }else if(scenario==='clash'){
     for(const input of pads)input.buttons.add('light')
     ticks(35)
     assert.equal(fight.notice.type,'clash')
     assert.equal(a.hp+b.hp,200)
   }else if(scenario==='chip'){
     pad.guard=true;ticks(2);cpu.buttons.add('light');ticks(75)
     assert.equal(a.recoverable,100-a.hp);assert.ok(a.recoverable>0)
     pad.guard=false;pad.buttons.add('light');ticks(48)
     assert.equal(a.hp,100);assert.equal(a.recoverable,0)
   }else{
     if(scenario==='pinned')a.p.z=b.p.z=4.8
     cpu.buttons.add('heavy');ticks(10)
     pad.axis.z=1;pad.buttons.add('dash');ticks(1);pad.axis.z=0
     ticks(22);pad.buttons.add('light');ticks(58)
     if(scenario==='slip'){
       assert.equal(a.hp,100);assert.equal(b.hp,93)
       assert.equal(fight.notice.type,'punish')
     }else assert.ok(a.hp<100)
   }
 }
 for(const axis of ['x','z'])for(const sign of [-1,1]){
   const {fight,pads,ticks,cues}=match(false,side?3:GIGGS,side?GIGGS:3)
   const a=fight.pair[side],b=fight.pair[1-side]
   a.p.set(0,0,0);b.p.set(0,0,0)
   b.p[axis]=sign*(axis==='x'?17:3.8);a.p[axis]=b.p[axis]-sign*1.1
   const press=key=>pads[side].buttons.add(key)
   press('heavy');ticks(56)
   assert.equal(b.act,'splat');assert.equal(a.dashCD,0)
   const hp=b.hp
   press('dash');ticks(28);press('heavy');ticks(130)
   assert.ok(b.hp<hp)
   assert.equal(cues.filter(([k])=>k==='splat').length,1)
 }
 for(const id of kits.keys())for(const guard of [false,true]){
   const rival=(id+1)%kits.length
   const {fight,pads,ticks,cues}=match(false,side?rival:id,side?id:rival)
   const a=fight.pair[side],b=fight.pair[1-side]
   a.power=0;a.hp=26;pads[1-side].guard=guard
   pads[side].buttons.add('crossfire');ticks(2);assert.equal(fight.super,null)
   a.hp=25;pads[side].buttons.add('crossfire');ticks(1)
   assert.ok(fight.super.encore&&a.encoreUsed)
   ticks(640)
   const dmg=kits[id].crossfire.dmg
   assert.equal(b.hp,100-(guard?Math.ceil(.18*dmg):dmg+5))
   a.power=0;pads[side].buttons.add('crossfire');ticks(2)
   assert.equal(fight.super,null);assert.equal(cues.filter(([e])=>e==='encore').length,1)
   fight.reset();assert.equal(fight.pair[side].encoreUsed,false)
 }
}
// The fifth drill cues the player at the same instant for every opponent.
for(const rival of kits.keys()){
 const {fight,pads,ticks}=match(true,(rival+1)%kits.length,rival)
 delete fight.ai
 fight.exerciseStart('step');ticks(195)
 // Stick flick ended before the next animation frame. Use the direction
 // recorded on button-down even with a neutral stick on that frame.
 pads[0].dashAxis=new Vector3(0,0,-1);pads[0].buttons.add('dash');ticks(1)
 assert.equal(fight.pair[0].act,'sidestep')
 assert.equal(pads[0].dashAxis,null)
 ticks(22);pads[0].buttons.add('light');ticks(66)
 assert.ok(fight.exercise.slipped&&fight.exercise.punished)
 ticks(188);assert.equal(fight.exercise.slipped,false)
 fight.exerciseStart('encore');ticks(45)
 assert.equal(fight.pair[0].power,0)
 pads[0].buttons.add('crossfire');ticks(1)
 assert.ok(fight.super.encore);ticks(820)
 assert.equal(fight.pair[0].encoreUsed,false)
 fight.exerciseStart(null);assert.equal(fight.pair[0].hp,100)
}
const adlibs=cues=>cues.filter(([name])=>name==='giggs').map(([,route])=>route)
// Exercise the rendered joints too. The combat simulation alone can't
// detect a kick that retracts early or an invalid animation transform.
const celebrations=[]
for(const [id,{book}] of styles.entries()){
 const rig=createFighter(THREE,id)
 let time=0
 function sample(action,phase,attack=null,special=null){
   rig.pose(action,phase,time+=.5,attack?.variant,attack,special)
   rig.root.updateMatrixWorld()
   for(const part of [rig.handL,rig.handR,rig.head,rig.footL,rig.footR]){
     assert.ok(part.matrixWorld.elements.every(Number.isFinite),names[id]+' '+action)
   }
 }
 for(const attack of [...Object.values(book.floor),...Object.values(book.sky)]){
   rig.root.position.y=attack.airborne?3:0
   sample(attack.act,attack.contact,attack)
   const limb=attack.act==='punch'?rig.handL:attack.act==='kick'?rig.footR:rig.handR
   assert.ok(limb.getWorldPosition(new Vector3()).z>.8,names[id]+' '+attack.keys)
 }
 rig.root.position.y=0
 for(const phase of [.12,.35,.68,.97]){
   for(const variant of [-1,1])sample('sidestep',phase,{variant})
   for(const pose of ['counter','splat','idle'])sample(pose,phase)
 }
 for(const [type,action] of [['rush','special'],['fall','skyfall'],id===DOUBLE_E?['sonic','sonic']:['crossfire','crossfire']]){
   const move=specialFor(id,type)
   for(const t of [.35,1.1,...move.beats,1.95,2.55])sample(action,t/2.65,null,{type,t,move})
 }
 sample('win',1)
 const hands=[rig.handL,rig.handR].map(h=>h.getWorldPosition(new Vector3()))
 for(const pair of celebrations)assert.ok(hands.some((h,i)=>h.distanceTo(pair[i])>.1),names[id])
 celebrations.push(hands)
}
// Verify that a button resolves to the current fighter's own special in
// both slots, with the right cue, hit count, impact frame and damage.
assert.equal(kits.length,names.length)
assert.equal(new Set(kits.map(k=>k.pose)).size,names.length)
const titles=new Set()
for(const [id,kit] of kits.entries())for(const key of ['rush','fall','crossfire']){
 const move=kit[key],type=id===DOUBLE_E&&key==='crossfire'?'sonic':key
 assert.equal(specialFor(id,type),move)
 assert.ok(!titles.has(move.name));titles.add(move.name)
 assert.ok(move.beats.every((x,i)=>x>(move.beats[i-1]||0)&&x<1.95))
 for(const side of [0,1])for(const mode of ['clean','blocked','ko']){
   const other=(id+1)%names.length
   const {fight,pads,ticks,cues}=match(false,side?other:id,side?id:other)
   const a=fight.pair[side],b=fight.pair[1-side],guard=mode==='blocked'
   if(guard){pads[1-side].guard=true;ticks(1)}
   if(mode==='ko'){b.hp=1;fight.wins[side]=1}
   if(mode==='clean'&&side===1){
     a.p.set(-3,9,3);b.p.set(5,10,-3)
     a.hover=b.hover=1
   }
   pads[side].buttons.add(key);ticks(1)
   const s=fight.super
   assert.equal(s.move,move);assert.equal(s.type,type)
   assert.equal(s.f,a);assert.equal(a.power,0)
   const camera=new PerspectiveCamera(42,side?390/844:16/9,.055,230)
   const lens=director(camera)
   let contacts=0,last,hitCount=0
   for(let i=0;i<850&&fight.super;i++){
     ticks(1)
     if(!s.struck)assert.equal(b.hp,mode==='ko'?1:100)
     if(s.contact!==last){last=s.contact;contacts++}
     if(s.struck)hitCount=Math.max(hitCount,a.combo)
     for(const {p} of fight.pair)assert.ok(Math.abs(p.x)<=18&&Math.abs(p.z)<=4.8&&p.y>=0)
     if(i%4===0){
       lens.frame(fight,1/30)
       assert.ok(camera.matrixWorld.elements.every(Number.isFinite))
     }
   }
   assert.equal(contacts,move.beats.length,move.name)
   assert.equal(fight.super,null)
   assert.equal(hitCount,guard?0:move.hits)
   assert.equal(b.hp,mode==='ko'?0:100-(guard?Math.ceil(move.dmg*.18):move.dmg))
   assert.equal(cues.filter(([e,x,i])=>e==='blast'&&x===type&&i===id).length,1)
   assert.deepEqual(adlibs(cues),[])
   if(mode==='ko'){
     ticks(200)
     assert.equal(a.act,'win')
     assert.deepEqual(cues.filter(([e])=>e==='victory'),[['victory','win',id]])
   }
 }
}
const sonicMatch=side=>match(false,side?2:DOUBLE_E,side?DOUBLE_E:3)
// The same third special button works on either side. Only D Double E
// gets Sonic Shout. Both early pulses must leave the final hit intact.
for(const side of [0,1])for(const mode of ['close','guard','wall','range']){
 const {fight,pads,ticks,cues}=sonicMatch(side)
 const hero=fight.pair[side],target=fight.pair[1-side]
 if(mode==='wall'){
   hero.p.x=side?-16.9:16.9;target.p.x=side?-18:18
 }
 if(mode==='range')target.p.x=side?-10:10
 const guard=mode==='guard'
 if(guard&&side===0){pads[1].guard=true;ticks(1)}
 pads[side].buttons.add('crossfire');ticks(1)
 const s=fight.super
 assert.equal(s.type,'sonic');assert.equal(s.f,hero);assert.equal(s.target,target)
 assert.equal(hero.power,0)
 const until=seconds=>ticks(Math.round((seconds-s.elapsed)*120))
 until(1.5)
 const firstGap=hero.p.distanceTo(target.p)
 if(guard&&side===1)pads[0].guard=true
 until(2.4)
 assert.ok(eyeCut(s)>0&&eyeCut(s)<1)
 if(mode==='close')assert.ok(firstGap>1.1&&firstGap<hero.p.distanceTo(target.p))
 until(3.42)
 assert.equal(s.struck,false);assert.equal(target.hp,100)
 assert.ok(hero.p.distanceTo(target.p)>=3.7-1e-6)
 assert.ok(fight.pair.every(f=>Math.abs(f.p.x)<=18&&Math.abs(f.p.z)<=4.8))
 assert.ok(s.b.distanceTo(target.p)<1e-6)
 ticks(1)
 assert.equal(s.struck,true);assert.equal(s.guard,guard)
 assert.equal(target.hp,guard?94:69);assert.equal(hero.combo,guard?0:3)
 if(!guard)assert.ok(target.p.y>0)
 until(4.49)
 assert.equal(fight.super,null);assert.equal(fight.state,'live')
 assert.equal(fight.impacts.filter(e=>e.type==='sonic').length,1)
 assert.deepEqual(cues.filter(([name])=>name==='charge'||name==='blast'),[['charge','sonic',DOUBLE_E],['blast','sonic',DOUBLE_E]])
}
for(const side of [0,1])for(const key of ['light','heavy','rush','fall','crossfire','sonic']){
 const {fight,pads,ticks,cues,results}=key==='sonic'?sonicMatch(side):match()
 const special=!['light','heavy'].includes(key)
 const hero=fight.pair[side],loser=fight.pair[1-side]
 fight.wins[side]=1;loser.hp=3
 pads[side].buttons.add(key==='sonic'?'crossfire':key)
 for(let i=0;i<480&&!fight.finisher;i++)ticks(1)
 const f=fight.finisher
 assert.equal(fight.state,'finishing');assert.equal(f.hero,hero);assert.equal(f.loser,loser)
 assert.equal(f.type,special?key:'normal');assert.equal(f.titleAt,special?1.8:1.1)
 assert.equal(loser.hp,0)
 const {time,clock}=fight,phase=hero.phase,beat=fight.super?.t
 ticks(6);assert.equal(fight.time,time)
 pads[0].buttons.add('light');pads[1].buttons.add('rush')
 ticks(54)
 assert.ok(fight.time-time>.04&&fight.time-time<.12)
 assert.ok(special?fight.super.t>beat:hero.phase>phase)
 assert.equal(fight.clock,clock);assert.equal(fight.wins[side],1)
 assert.equal(hero.hp,100);assert.equal(pads[0].buttons.size,0)
 assert.equal(f.released,false)
 ticks(Math.round(120*(f.titleAt-.5))-1)
 assert.equal(f.released,false)
 ticks(2);assert.equal(f.released,true)
 ticks(600)
 assert.equal(fight.state,'ended');assert.equal(fight.wins[side],2)
 assert.equal(fight.clock,clock);assert.equal(hero.act,'win');assert.equal(loser.act,'down')
 assert.deepEqual(results,[side===0])
 assert.deepEqual(adlibs(cues),[]) // Even a multi-hit Super K.O. is a single input.
 assert.deepEqual(cues.filter(([k])=>['decisive','finish','ko','victory'].includes(k)),[['decisive',f.type,hero.id],['finish',f.type,hero.id],['victory','win',hero.id]])
 if(key==='fall')assert.ok(fight.impacts.some(e=>e.type==='crash'))
 fight.start(2,1,false,3);assert.equal(fight.finisher,null);assert.deepEqual(fight.wins,[0,0])
}
for(const mode of ['first round','training','timeout','nonlethal','guard']){
 const {fight,pads,ticks}=match(mode==='training')
 fight.wins[0]=mode==='first round'?0:1
 fight.pair[1].hp=mode==='nonlethal'?6:1
 if(mode==='timeout')fight.clock=.02
 else{
   pads[1].guard=mode==='guard'
   pads[0].buttons.add('light')
 }
 ticks(55)
 if(mode==='guard'){
   assert.equal(fight.finisher?.type,'normal')
   assert.equal(fight.pair[0].connected,'blocked')
 }else{
   assert.equal(fight.finisher,null)
   const live=mode==='training'||mode==='nonlethal'
   assert.equal(fight.state,live?'live':'outro')
   if(live)assert.equal(fight.pair[1].hp,1)
 }
}
// Reproduce real input on both sides at fast, ordinary and relaxed tempos.
// Track actual contacts, not just whether the attack animation started.
const openings=styles.flatMap(style=>[style.launch,style.remixLaunch,style.air].map(keys=>keys.slice(0,5)))
assert.equal(new Set(openings).size,openings.length)
const routes=[['ground'],['remix'],['launch','air'],['launch','alt'],['remixLaunch','air'],['remixLaunch','alt']]
for(const [id,style] of styles.entries()){
 for(const [j,k] of [['launch','ground'],['remixLaunch','remix'],['air','alt']]){
   const setup=style[j].slice(0,5)
   assert.equal(style[j],setup+'J');assert.equal(style[k],setup+'K')
   const table=j==='air'?style.book.sky:style.book.floor
   for(let n=1;n<=5;n++){
     const strike=table[setup.slice(0,n)]
     assert.ok(strike.link&&!strike.finisher&&strike.push<3)
   }
   for(const key of [j,k])assert.ok(!table[style[key]].link&&table[style[key]].finisher)
 }
 for(const side of [0,1])for(const delay of [17,34,49])for(const [opener,route] of routes){
   const other=(id+1)%names.length
   const {fight,ticks,pads,cues}=match(false,side?other:id,side?id:other)
   const a=fight.pair[side],b=fight.pair[1-side]
   const floor=!route
   const keys=style[opener]+(floor?'':' '+style[route])
   const contacts=[]
   let got=0,height=0
   for(let i=0;i<960;i++){
     const key=keys[i/delay]
     if(key)pads[side].buttons.add(key===' '?'jump':buttonFor(key))
     ticks(1)
     height=Math.max(height,Math.min(a.p.y,b.p.y))
     if(a.combo>got){
       got=a.combo
       assert.equal(a.attack.keys.length,(got-1)%6+1)
       if(got%6)assert.ok(a.attack.link&&!a.follow&&!b.falling&&!b.launch)
       else assert.ok(a.attack.finisher)
       if(a.attack.finisher)contacts.push(a.attack.finisher)
       if(a.attack.finisher==='air')assert.ok(b.v.y<-15)
       if(a.attack.finisher==='alt')assert.ok(b.v.y>0&&Math.abs(b.v.x)>15)
     }
   }
   const description=names[id]+' '+keys+' side '+side+' delay '+delay
   assert.deepEqual(contacts,floor?[opener]:['launch',route],description)
   assert.deepEqual(cues.filter(([k])=>k==='combo'),contacts.map(r=>['combo',r,id]))
   assert.deepEqual(adlibs(cues),id===GIGGS?[route||opener]:[],description)
   assert.equal(got,keys.replace(' ','').length,description)
   assert.equal(a.chain,'');assert.equal(a.airAttacks,0)
   assert.equal(a.p.y,0);assert.equal(b.p.y,0)
   if(!floor){
     assert.ok(height>1.7&&height<7)
     assert.ok(fight.impacts.some(e=>e.type==='crash'))
   }
 }
}
// A missed, blocked or incorrect fifth strike must also discard a sixth
// button buffered during startup. No knockback, launch or finisher cue.
for(const [id,style] of styles.entries())for(const mode of ['miss','guard','wrong']){
 const {fight,pads,ticks,cues}=match(false,id,(id+1)%names.length)
 const [a,b]=fight.pair
 const send=key=>pads[0].buttons.add(buttonFor(key))
 for(const key of style.launch.slice(0,4)){send(key);ticks(49)}
 assert.equal(a.combo,4)
 if(mode==='miss')b.p.x=6
 if(mode==='guard'){
   // Wait out hit stun while the fifth strike is still available.
   pads[1].guard=true;ticks(26)
   assert.equal(b.act,'block');assert.equal(a.chain.length,4)
 }
 const fifth=style.launch[4]
 send(mode==='wrong'?(fifth==='J'?'K':'J'):fifth)
 ticks(5);send('K');ticks(90)
 assert.equal(a.combo,mode==='wrong'?1:0,names[id]+' '+mode)
 assert.ok(!a.chain&&!a.follow&&!a.route&&!a.queue.length&&!b.falling&&!b.launch)
 assert.ok(!cues.some(([key])=>key==='combo'||key==='giggs'))
}
// Giggs can also finish in the air without a launcher. A launch itself
// earns a line only if it ends the round. Training prevents the knockout.
for(const mode of ['air','alt','ko','training','miss','guard']){
 const {fight,pads,ticks,cues}=match(mode==='training')
 const [a,b]=fight.pair
 if(mode==='air'||mode==='alt'){a.p.y=b.p.y=9;a.hover=b.hover=2}
 if(mode==='ko'||mode==='training')b.hp=18
 const tap=key=>{pads[0].buttons.add(buttonFor(key));ticks(49)}
 const keys=styles[GIGGS][mode==='air'||mode==='alt'?mode:'launch']
 for(const key of keys.slice(0,5))tap(key)
 assert.equal(a.combo,5);assert.deepEqual(adlibs(cues),[])
 if(mode==='miss')b.p.x=5
 if(mode==='guard')pads[1].guard=true
 tap(keys[5])
 if(mode==='guard')assert.equal(a.connected,'blocked')
 if(mode==='miss')assert.equal(b.hp,85)
 if(mode==='ko')assert.equal(b.hp,0)
 if(mode==='training')assert.equal(b.hp,1)
 const expected={air:['air'],alt:['alt'],ko:['launch']}
 assert.deepEqual(adlibs(cues),expected[mode]||[],mode)
}
// Missing, getting blocked or waiting too long breaks a string.
for(const mode of ['miss','guard','wait','wrong']){
 const {fight,ticks,pads}=match()
 const [a,b]=fight.pair
 if(mode==='miss')b.p.x=4
 if(mode==='guard')pads[1].guard=true
 pads[0].buttons.add('light')
 // Start counting the link window after impact, including the hit stop.
 ticks(mode==='wait'?Math.ceil((linkWindow+.24)*120):41)
 if(mode==='wrong'){
   assert.equal(a.chain,'J')
   // JK starts Giggs's Remix. A second kick breaks it without a heavy finish.
   pads[0].buttons.add('heavy');ticks(41)
   assert.equal(a.chain,'JK')
   pads[0].buttons.add('heavy');ticks(54)
   assert.ok(!b.falling&&!b.launch)
 }
 assert.equal(a.chain,'');assert.equal(a.route,'');assert.equal(a.follow,0)
}
// Every selected pair performs the player air string, the rival's powered
// ground string and a decisive aerial special in the engine showcase.
const finalMove=id=>id===DOUBLE_E?'sonic':'crossfire'
for(let id=0;id<names.length;id++)for(let rival=0;rival<names.length;rival++){
 if(id===rival)continue
 g.start(id,1,true,rival)
 const run=replay(g,input),landed=new Set()
 let done=false
 const limit=Math.ceil((g.demoLeft+1)*60)
 for(let i=0;i<limit&&!done;i++){
   // Simulate a slow device during one shout. Before the slow-motion KO
   // the move's clock must keep pace with the recorded voice.
   const s=g.super,elapsed=s?.elapsed
   const dt=s?.type==='sonic'&&rival===3 ? .25 : 1/60
   done=run(dt)
   if(s?.type==='sonic'&&!s.struck)assert.ok(Math.abs(s.elapsed-elapsed-dt)<1/120)
   for(const [side,f] of g.pair.entries())if(f.route)landed.add(side+f.route)
 }
 assert.ok(done)
 const extension=id===4?['0reup']:id===3?['0carry']:[]
 assert.deepEqual([...landed],['0launch',...extension,'0air','1ground'])
 assert.equal(g.finisher?.type,finalMove(id));assert.ok(g.finisher.released&&winnerShot(g.finisher))
}
// Both fighters must stay in view in every gameplay frame. Cinematic shots
// intentionally follow individual performers and are checked separately.
for(const id of [2,3,4,DOUBLE_E])for(const aspect of [390/844,844/390,16/9,4/3]){
 g.start(id,1,true,id===3?2:3)
 const camera=new PerspectiveCamera(42,aspect,.055,230),view=director(camera)
 const run=replay(g,input),moves=new Set()
 let finished=false,max=0
 const limit=Math.ceil((g.demoLeft+1)*60)
 for(let i=0;i<limit&&!finished;i++){
   finished=run(1/60)
   view.frame(g,1/60)
   assert.ok(camera.matrixWorld.elements.every(Number.isFinite))
   if(winnerShot(g.finisher)){
     const p=g.finisher.hero.p.clone().add(new Vector3(0,1.22,0)).project(camera)
     assert.ok(Math.abs(p.x)<.4&&Math.abs(p.y)<.4&&Math.abs(p.z)<1)
     continue
   }
   if(g.super){
     moves.add(g.super.type)
     if(g.super.type==='sonic'&&g.super.t>=.43){
       for(const f of g.pair)for(const height of [.1,1.98]){
         const p=f.p.clone();p.y+=height;p.project(camera)
         assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1)
       }
     }
     continue
   }
   if(g.finisher)continue
   for(const f of g.pair){
     max=Math.max(max,f.combo)
     for(const h of [0,1.96]){
       const p=f.p.clone();p.y+=h;p.project(camera)
       assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1)
     }
   }
 }
 assert.ok(finished)
 assert.equal(g.finisher?.type,finalMove(id));assert.ok(g.finisher.released)
 assert.deepEqual([...moves],['rush','fall',finalMove(id)])
 assert.ok(max>=(styles[id].extension?18:12))
 g.reset();assert.equal(g.impacts.length,0);assert.equal(g.playback,null)
}
// A single-frame direction must work even if it falls in hitstop. Exercise
// both branches with the player on either side and across the contact clock.
for(const [id,s] of styles.entries())for(const side of [0,1]){
 const other=(id+1)%names.length
 function setup(){
   const sim=match(true,side?other:id,side?id:other)
   sim.fight.playback=sim.pads[1] // Feed the second controller through hitstop and throw escapes.
   return {...sim,a:sim.fight.pair[side],b:sim.fight.pair[1-side],pad:sim.pads[side],rival:sim.pads[1-side]}
 }
 for(const index of [2,4])for(const cross of [true,false]){
   const {fight,pad,ticks,a,b}=setup()
   const keys=s.launch.slice(0,index)+'D'+s.launch.slice(index)+' '+s.air
   let switched=false,stepped=false,n=0,firstAir=0,launch=0,peak=0
   for(let t=0;t<720;t++){
     const k=keys[t/17]
     if(k==='D'){
       pad.axis.set(cross?(side?-1:1):0,0,cross?0:1)
       pad.buttons.add('dash')
     }else if(k)pad.buttons.add(k===' '?'jump':buttonFor(k))
     ticks(1);pad.axis.set(0,0,0)
     if(a.act===(cross?'crossstep':'sidestep')){stepped=true;assert.equal(a.combo,index)}
     if((a.p.x-b.p.x)*(side?-1:1)>0)switched=true
     if(a.combo>n){
       n=a.combo
       if(n===6){assert.equal(a.route,'launch');launch=t}
       if(n===7)firstAir=t
     }
     peak=Math.max(peak,a.p.y)
   }
   assert.ok(stepped&&(!cross||switched))
   assert.equal(n,12)
   assert.ok(peak>2&&peak<6&&firstAir>launch&&firstAir-launch<=63)
   assert.ok(fight.pair.every(f=>f.p.y===0))
 }
 for(const end of ['launch','ground'])for(const dir of [-1,1]){
   const {a,b,pad,ticks}=setup()
   for(const [n,key] of [...s[end]].entries()){
     pad.buttons.add(buttonFor(key));pad.axis.z=n===5?dir:0
     ticks(1);pad.axis.z=0;ticks(32)
   }
   for(let i=0;i<130&&a.combo!==6;i++)ticks(1)
   assert.equal(a.route,end)
   assert.ok(dir*b.v.z>.1)
 }
 {
   const {a,b,pad,ticks,fight}=setup()
   a.p.set(14.6,0,0);b.p.set(15.8,0,0)
   for(const k of s.ground){pad.buttons.add(buttonFor(k));ticks(17)}
   for(let i=0;i<300&&b.act!=='splat';i++)ticks(1)
   assert.equal(b.act,'splat')
   pad.buttons.add('dash');ticks(19)
   pad.buttons.add('light');ticks(80)
   assert.equal(fight.notice.type,'relaunch')
   assert.equal(a.combo,7);assert.ok(a.follow>0&&b.wallLock>0)
 }
 for(const escape of [false,true]){
   const {fight,pad,rival,ticks,a,b}=setup()
   pad.guard=true;pad.buttons.add('light');rival.guard=true;ticks(1)
   assert.equal(fight.grab.a,a);assert.equal(fight.grab.b,b)
   ticks(18);if(escape)rival.buttons.add('light')
   ticks(16)
   if(escape){assert.equal(fight.notice.type,'escape');assert.equal(b.hp,100)}
   ticks(120)
   assert.equal(fight.grab,null);assert.equal(b.hp<100,!escape);ticks(160);assert.equal(b.p.y,0)
 }
}
// Practice must produce a genuine parry or break against every opponent.
for(const id of styles.keys())for(const type of ['parry','break']){
 const {fight,pads,ticks}=match(true,(id+1)%styles.length,id)
 delete fight.ai;fight.exerciseStart(type)
 const [a,b]=fight.pair
 if(type==='parry'){
   ticks(204);pads[0].guard=true;ticks(1);pads[0].guard=false;ticks(15)
   assert.equal(fight.exercise.parried,true);assert.equal(a.hp,100)
   assert.ok(b.exposed>0)
 }else{
   for(let i=0;i<400&&!fight.canBreak(a,b);i++)ticks(1)
   assert.ok(fight.canBreak(a,b))
   a.power=49;assert.ok(!fight.canBreak(a,b));a.power=100
   pads[0].guard=true;pads[0].buttons.add('dash')
   for(let i=0;i<40&&!fight.exercise.broken;i++)ticks(1)
   assert.equal(fight.exercise.broken,true);assert.equal(a.power,50)
   assert.equal(a.act,'burst');assert.equal(b.combo,0);assert.equal(b.queue.length,0)
 }
}
console.log(`Passed all ${names.length*routes.length} fighter routes, ${names.length*3} special moves, ${names.length} victory poses, ${names.length*(names.length-1)} showcase pairings, step cancels, throws, escapes, parries, breakers, angled enders, counters, wall relaunches, Encore, movement, guards, rounds, match-winning hits, Super K.O.s, replay and camera framing.`)
