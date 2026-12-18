// Verify the player's actual buttons, including quick buffers through the
// two different landing speeds at the wall and in the middle of a street.
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Battle,canCarry} from './src/battle.js'
import {StreetRun} from './src/run.js'
import {styles,buttonFor} from './src/combos.js'
import {braced} from './src/bass.js'
import {createFighter} from './src/fighters.js'
import * as THREE from 'three'

const s=styles[3]
assert.equal(s.launch+' '+s.carry.keys+s.extension,'JJJJJJ JJKKKDJJKJJJ')
assert.equal(s.remix,'KJJJJK')
assert.equal(s.alt,'JJKKKK')
const key=c=>({' ':'jump',D:'dash',O:'crossfire'}[c]||buttonFor(c))
function duel(side=0,wall=false,street=false){
 const pads=[0,1].map(()=>({buttons:new Set(),axis:new Vector3(),guard:false}))
 const g=new (street?StreetRun:Battle)({play(){}},()=>{})
 if(street)g.start(3,1)
 else g.start(side?2:3,1,false,side?3:2)
 g.ai=()=>pads[1]
 const tick=(n=1)=>{while(n--)g.tick(1/120,pads[0])}
 tick(177)
 if(street){
   g.spawn(4)
   for(const f of g.foes.slice(1))f.p.x=17
   g.cooldown=15
 }
 const a=g.pair[side],b=g.pair[1-side]
 a.p.set((side?-1:1)*(wall?7:-.55),0,0);b.p.set(a.p.x+(side?-1.1:1.1),0,0)
 if(street)g.target=b
 const tap=c=>pads[side].buttons.add(key(c))
 const send=(keys,delay=33)=>{for(const c of keys){tap(c);tick(delay)}}
 function until(check){
   for(let i=0;i<950;i++){if(check())return;tick()}
   assert.fail(String(check)+' at '+a.combo+' / '+a.act)
 }
 return {g,a,b,tick,tap,send,until,guard:pads[1-side]}
}

for(const side of [0,1])for(const wall of [false,true])for(const launch of [s.launch,s.remixLaunch]){
 for(const delay of [17,33,49])for(const end of ['J','K','JO']){
   const {g,a,b,tick,tap}=duel(side,wall)
   const route=launch+' '+s.carry.keys+s.extension.slice(0,-1)+end
   const hits=[]
   let bounced=false,wallHit=false,settled=false
   for(let i=0;i<1560;i++){
     if(route[i/delay])tap(route[i/delay])
     tick()
     if(g.notice?.type==='splat')wallHit=true
     if(a.combo>hits.length){
       hits.push(a.attack?.narstie||'special')
       if(a.combo===11)assert.ok(canCarry(a,b))
       if(a.combo===12)assert.ok(a.extended&&a.haul&&b.haul)
       if(a.combo===13)assert.equal(a.p.y,0)
       if(a.combo===18){
         assert.ok(!a.extended)
         bounced=b.v.y>5&&a.quakeWindow>0
       }
       if(a.combo===22)assert.ok(b.v.y<0&&b.wall&&a.route==='quake')
     }
     if(g.super?.struck&&b.p.y===0)settled=true
     for(const f of [a,b])assert.ok(f.p.y>=0&&Math.abs(f.p.x)<=18&&Math.abs(f.p.z)<=4.8)
   }
   const label=[side,wall,delay,route,hits].join(' / ')
   assert.equal(hits.length,end==='JO'?22:18,label)
   assert.deepEqual(hits.slice(11,17),['carry','catch','slap','stamp','hook','wind'])
   assert.equal(hits[17],end==='K'?'train':'quake')
   assert.equal(wallHit,wall,label)
   assert.equal(bounced,end!=='K')
   assert.equal(settled,end==='JO')
   assert.equal(b.hp,end==='JO'?23:44)
   assert.ok(!a.extended&&!a.quakeWindow&&!a.chaseTarget&&!a.haul&&!b.haul)
   assert.equal(a.p.y+b.p.y,0)
 }
}

// No extension off a missed swing, a broken juggle or a different opponent.
for(const mode of ['miss','break','wait','wrong','late','spent','block','encore','breakSlam']){
 const {g,a,b,send,tick,tap,until,guard}=duel(1)
 send(s.launch+' '+s.carry.keys.slice(0,5))
 until(()=>canCarry(a,b))
 assert.ok(!canCarry(a,{...b}))
 tap('D');until(()=>a.attack?.carry)
 if(mode==='miss'){
   b.p.x=14;tap('J');tick(98)
   assert.ok(!a.extended&&!a.combo&&!a.haul&&!a.queue.length);continue
 }
 until(()=>a.extended)
 if(mode==='break'){
   guard.guard=true;guard.buttons.add('dash');tick(30)
   assert.equal(g.notice.type,'break')
   assert.ok(!a.extended&&!a.haul&&!b.haul&&!a.combo&&!a.chaseTarget);continue
 }
 if(mode==='wait'){
   tick(220)
   assert.ok(!a.extended&&!a.combo&&!a.haul);continue
 }
 if(mode==='wrong'){
   send('JK');tick(115)
   assert.ok(!a.extended&&!a.quakeWindow&&!a.chain);continue
 }
 send(s.extension)
 until(()=>a.quakeWindow>0)
 if(mode==='breakSlam'){
   guard.guard=true;guard.buttons.add('dash');tick(34)
   assert.equal(g.notice.type,'break')
   assert.ok(!a.quakeWindow&&!a.combo&&!a.quakeTarget);continue
 }
 if(mode==='late'){
   tick(119);tap('O');until(()=>g.super)
   assert.ok(!g.super.quake&&!g.super.carryHits);continue
 }
 if(mode==='encore'||mode==='spent')a.power=0
 if(mode==='encore')a.hp=25
 tap('O');tick(45)
 if(mode==='spent'){assert.ok(!g.super);continue}
 assert.ok(g.super.quake&&g.super.carryHits===18)
 if(mode==='block')guard.guard=true
 until(()=>!g.super)
 if(mode==='block'){
   assert.ok(!a.combo);assert.equal(b.hp,40)
 }else{
   assert.ok(a.encoreUsed);assert.equal(a.combo,22);assert.equal(b.hp,18)
 }
}

// The first weak incoming hit still costs health. A second touch, a big
// strike or a lethal hit goes through. Armour never grants invulnerability.
for(const mode of ['twice','heavy','lethal']){
 const {g,a,b,tick,send,tap,until}=duel()
 send('JJ');tap('J');until(()=>braced(a))
 const poke=styles[2].book.floor.J
 if(mode==='lethal')a.hp=4
 if(mode==='twice'){
   g.strike(b,a,poke,false)
   assert.equal(a.hp,95);assert.equal(g.notice.type,'armour')
   assert.ok(!braced(a)&&a.attack?.narstie==='club'&&!a.invul)
 }
 g.strike(b,a,mode==='heavy'?styles[2].book.floor[styles[2].ground]:poke,false)
 assert.ok(!a.attack&&!a.chain)
 if(mode==='lethal'){tick(33);assert.equal(a.hp,0)}
}

// The boss can survive a whole string. Earlier KOs must release the target.
for(const stop of [12,18,22]){
 const {a,b,g,send,tick,until}=duel(0,false,true)
 if(stop!==22)b.hp=stop===12?39:56
 send(s.launch+' '+s.carry.keys+(stop===12?'':s.extension)+(stop===22?'O':''),28)
 until(()=>a.combo===stop)
 assert.equal(b.hp,stop===22?8:0)
 tick(181)
 assert.ok(!a.haul&&!a.extended&&!a.chaseTarget&&!a.quakeWindow)
 assert.ok(Number.isFinite(a.p.y+b.p.y)&&!g.super)
}
const rig=createFighter(THREE,3)
for(const m of [s.carry,...Object.values(s.book.extension)]){
 rig.root.position.y=m.airborne?3:0
 rig.pose(m.act,m.contact,1,m.variant,m)
 rig.root.updateMatrixWorld()
 const tip=m.act==='punch'?rig.handL:m.act==='kick'?rig.footR:rig.handR
 assert.ok(tip.getWorldPosition(new Vector3()).z>.8,m.narstie)
}
console.log('Big Narstie passed 72 extended routes, armour, misses, breaks, Quake, defence, Street Run and pose checks.')
