// Run the same buttons a player uses. In particular Jump must connect as a
// kick before the second set opens, even when most inputs have been buffered.
import assert from 'node:assert/strict'
import * as T from 'three'
import {Battle,canReup} from './src/battle.js'
import {StreetRun} from './src/run.js'
import {styles,buttonFor} from './src/combos.js'
import {createFighter} from './src/fighters.js'

const style=styles[4]
const sequence='JJJKKJ KJKJJ JKJJK'
assert.equal(style.launch+' '+style.reup.keys+style.extension,sequence+'J')
assert.equal(style.remix,'KKJJJK')
assert.equal(style.alt,'KJKJJK')
assert.equal(style.extensionAlt,'JKJJKK')
const pad=()=>({buttons:new Set(),axis:new T.Vector3(),guard:false})
const input=k=>k===' '?'jump':k==='O'?'crossfire':buttonFor(k)
function match(slot=0,street=false){
 const presses=[pad(),pad()],sound={play(){}}
 const g=street?new StreetRun(sound,()=>{}):new Battle(sound,()=>{})
 if(street)g.start(4,1)
 else g.start(slot?3:4,1,false,slot?4:3)
 g.ai=()=>presses[1]
 const tick=(n=1)=>{while(n--)g.tick(1/120,presses[0])}
 tick(177)
 if(street){
   g.spawn(4)
   for(const f of g.foes.slice(1))f.p.x=17
   g.cooldown=12
 }
 const a=g.pair[slot],b=g.pair[1-slot]
 a.p.set(slot?.55:-.55,0,0);b.p.set(-a.p.x,0,0)
 if(street)g.target=b
 const tap=key=>presses[slot].buttons.add(input(key))
 function send(keys,delay=34){
   for(const key of keys){tap(key);tick(delay)}
 }
 function until(check){
   for(let i=0;i<850;i++){if(check())return;tick()}
   assert.fail(String(check)+' (hits '+a.combo+', '+a.act+')')
 }
 return {g,a,b,tick,tap,send,until,defender:presses[1-slot]}
}

// Original and alternate launchers, both sides, fast buffered inputs through
// a measured pace, variable gravity and both physical enders plus the super.
for(const slot of [0,1])for(const starter of [style.launch,style.remixLaunch]){
 for(const delay of [17,30,49])for(const end of ['J','K','O']){
   const {g,a,b,tap,tick}=match(slot)
   const route=starter+sequence.slice(6)+end
   const hits=[]
   let rise=0,max=0,finisher
   for(let t=0;t<1650;t++){
     if(route[t/delay])tap(route[t/delay])
     tick()
     if(a.combo>max){
       max=a.combo
       hits.push(a.attack?.blade||'storm')
       if(max===11)assert.equal(canReup(a,b),true)
       if(max===12){
         assert.ok(a.extended&&a.chased&&a.airAttacks===0)
         assert.ok(a.v.y>5&&b.v.y>5)
         rise=b.p.y
       }
       if(max===13)assert.ok(b.p.y>rise+.65)
       if(max===17)assert.equal(canReup(a,b),false)
       if(max===18)finisher=b.v.y
     }
     assert.ok(Number.isFinite(a.p.y+b.p.y)&&a.p.y>=0&&b.p.y>=0)
   }
   assert.equal(hits[11],'kickUp')
   assert.deepEqual(hits.slice(12,17),['jabUp','snap','over','piston','twist'])
   assert.equal(hits.at(-1),{J:'drop',K:'cannon',O:'storm'}[end])
   assert.equal(max,end==='O'?23:18)
   assert.equal(100-b.hp,{J:54,K:53,O:73}[end])
   if(end!=='O')assert.ok(end==='J'?finisher<-20:finisher>0)
   assert.equal(a.p.y+b.p.y,0)
   assert.ok(!a.extended&&!a.chased&&!a.chaseTarget)
 }
}

for(const mode of ['miss','wrong','break','early','land','repeat']){
 const {g,a,b,tick,tap,send,until,defender}=match()
 send('JJJKKJ KJKJ')
 if(mode==='early'||mode==='wrong'){
   tap(mode==='early'?' ':'K');tick(44)
   assert.ok(!a.extended)
   if(mode==='wrong')assert.equal(a.combo,1)
   continue
 }
 tap('J');until(()=>a.combo===11)
 assert.equal(canReup(a,b),true)
 if(mode==='land'){
   until(()=>a.p.y===0)
   assert.ok(!canReup(a,b));continue
 }
 tap(' ');until(()=>a.attack?.reup)
 assert.ok(!a.extended)
 if(mode==='miss'){
   b.p.x=16
   tap('J');tick(67)
   assert.ok(!a.extended&&!a.queue.length&&!a.combo);continue
 }
 until(()=>a.extended)
 if(mode==='break'){
   defender.buttons.add('dash');defender.guard=true;tick(15)
   assert.equal(g.notice.type,'break')
   assert.ok(!a.extended&&!a.chased&&!a.combo&&!a.queue.length)
 }else{
   send('JKJJK');until(()=>a.combo===17)
   tap(' ');tick(35)
   assert.ok(a.airAttacks===5&&a.combo===17&&!canReup(a,b))
 }
}
// The defender can still guard Paper Storm. Spending the meter cannot
// preserve a false hit count. Without power there is no super cancel.
for(const block of [false,true]){
 const {g,a,b,send,until,defender,tick,tap}=match(1)
 send(sequence);until(()=>a.combo===17)
 if(!block)a.power=0
 tap('O');tick(30)
 if(!block){assert.ok(!g.super);continue}
 assert.equal(g.super.carryHits,17)
 defender.guard=true
 until(()=>!g.super)
 assert.equal(a.combo,0);assert.equal(b.hp,51)
}
{
 const {a,b,send,until}=match(0,true)
 send(sequence+'J',29);until(()=>a.combo===18)
 assert.equal(b.hp,b.maxHp-54)
}
// Re-up can itself be a KO. Never pass a sixth-link index to flight physics.
for(const street of [false,true]){
 const {g,a,b,send,until,tick}=match(0,street)
 if(!street)g.wins[0]=1
 b.hp=36
 send('JJJKKJ KJKJJ ',27)
 until(()=>!b.hp)
 assert.equal(a.combo,12)
 assert.ok(!a.extended&&b.falling)
 tick(145)
 assert.ok([a,b].every(f=>Number.isFinite(f.p.y+f.v.y)))
}
// Additional pose samples for the second air chain and its trigger.
const rig=createFighter(T,4)
rig.root.position.y=3
for(const m of [style.reup,...Object.values(style.book.extension)]){
 rig.pose(m.act,m.contact,1,m.variant,m)
 rig.root.updateMatrixWorld()
 const tip=m.act==='punch'?rig.handL:m.act==='kick'?rig.footR:rig.handR
 assert.ok(tip.getWorldPosition(new T.Vector3()).z>.8,m.blade)
}
console.log('Blade Brown passed 36 extended duel routes, interruption, meter and guard checks, Street Run and Re-up pose checks.')
