import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Battle,range} from './src/battle.js'
import {buttonFor,styles} from './src/combos.js'

function duel(left=2,right=3,training=false,rate=120){
 const sounds=[]
 const g=new Battle({play:(...cue)=>sounds.push(cue)},()=>{})
 const pads=[0,1].map(()=>({buttons:new Set(),axis:new Vector3(),guard:false}))
 const tick=(n=1)=>{for(let i=0;i<n;i++)g.tick(1/rate,pads[0])}
 const until=ready=>{
   for(let i=0;i<rate*6;i++){if(ready())return;tick()}
   assert.fail('Condition timed out: '+ready)
 }
 g.start(left,1,training,right)
 if(!training)g.ai=()=>pads[1]
 until(()=>g.state==='live')
 g.pair[0].p.x=-.55;g.pair[1].p.x=.55
 return {g,pads,tick,until,sounds}
}

// A tie depends on the time between contacts in either order, not which
// fighter was evaluated first, or the length of the simulation step.
for(const rate of [60,100,120,240])for(const side of [0,1]){
 for(const delay of [0,Math.floor(.03*rate),Math.floor(.03*rate)+1]){
   const {g,pads,tick,until,sounds}=duel(2,3,false,rate)
   const a=g.pair[side],b=g.pair[1-side]
   pads[side].buttons.add('light');tick(delay)
   pads[1-side].buttons.add('light')
   until(()=>g.notice)
   if(delay/rate>.03){
     assert.equal(g.notice.type,'counter')
     assert.equal(a.hp,100);assert.equal(b.hp,92)
     continue
   }
   assert.equal(g.notice.type,'clash')
   assert.equal(a.lock,g.lock);assert.equal(b.lock,g.lock)
   assert.equal(a.phase,a.attack.contact);assert.equal(b.phase,b.attack.contact)
   const p=a.p.clone(),clock=g.clock
   tick(Math.round(.12*rate))
   assert.ok(a.p.equals(p));assert.equal(g.clock,clock)
   assert.equal(g.lock.point.y,1.27)
   pads[0].buttons.add(side?'dash':'light')
   pads[0].axis.x=side?-1:0
   until(()=>!g.lock)
   assert.equal(a.lock,null);assert.equal(b.lock,null)
   assert.equal(a.hp+b.hp,200);assert.ok(range(a,b)>1.5)
   assert.equal(sounds.filter(([k])=>k==='clash').length,1)
   pads[0].axis.x=0
   tick()
   assert.equal(g.pair[0].act,side?'dash':'punch')
   tick(Math.round(.32*rate))
   if(side)assert.ok(range(a,b)>3)
   else assert.ok(b.hp<100)
 }
}

// A hit, chip block and true miss share the same original 10 m line.
for(const [reaction,damage] of Object.entries({stand:31,guard:6,early:31,late:31,straight:31,wall:31,slip:0})){
 const {g,pads,tick,until,sounds}=duel()
 const [a,b]=g.pair
 a.p.x=-5;b.p.x=5
 if(reaction==='wall')a.p.z=b.p.z=4.8
 pads[1].buttons.add('rush');tick()
 const s=g.super
 assert.equal(s.line.from.distanceTo(s.line.to),10)
 until(()=>s.elapsed>=(reaction==='early'?.62:reaction==='late'?1.19:.8))
 if(reaction==='guard')pads[0].guard=true
 else if(reaction!=='stand'){
   pads[0].buttons.add('dash')
   pads[0].dashAxis=reaction==='straight'?new Vector3(1,0,0):new Vector3(0,0,1)
 }
 until(()=>!g.super)
 assert.equal(100-a.hp,damage,reaction)
 assert.equal(!!s.dodge,!damage)
 assert.equal(!!b.rail,!!damage)
 assert.equal(sounds.filter(([key])=>key==='blast').length,damage?1:0)
 if(!damage){
   assert.equal(g.notice.type,'evade');assert.equal(g.notice.rush,true)
   assert.ok(b.exposed>0&&b.p.x<a.p.x&&a.p.z>1)
   assert.ok(!s.struck&&!s.contact&&!g.impacts.some(e=>e.type==='rush'))
 }
}

// Early taps queue a reply. Even a slower kick can start near the end of
// the displayed window. Neither route skips the rest of the five-hit string.
for(const id of styles.keys())for(const side of [0,1])for(const early of [true,false]){
 const rival=(id+1)%styles.length
 const {g,pads,tick,until}=duel(side?id:rival,side?rival:id)
 const a=g.pair[side],b=g.pair[1-side]
 const pad=pads[side]
 b.p.copy(a.p).add(new Vector3(side?-4:4,0,2))
 pads[1-side].buttons.add('rush');tick()
 const s=g.super
 until(()=>s.elapsed>=(early?.79:1.14))
 pad.axis.copy(s.side).multiplyScalar(side?1:-1)
 pad.buttons.add('dash');tick();pad.axis.set(0,0,0)
 until(()=>s.dodge)
 if(!early)until(()=>!g.super&&g.notice.age>.46)
 pad.buttons.add(early?'light':'heavy')
 until(()=>g.notice?.type==='punish')
 assert.equal(a.hp,100);assert.ok(b.hp<100)
 assert.equal(a.combo,1);assert.equal(a.follow,0)
 assert.ok(a.chain.length<=1)
}

// Drills generate actual rival inputs on every matchup. The time of the
// player's clash tap remains the same even when animation speeds differ.
for(const left of styles.keys())for(const right of styles.keys()){
 if(left===right)continue
 const {g,pads,tick,until}=duel(left,right,true)
 g.exerciseStart('clash')
 until(()=>g.exercise.age>=1.57)
 pads[0].buttons.add('light')
 until(()=>g.lock)
 assert.equal(g.exercise.clashed,true)
 g.exerciseStart('rush')
 assert.equal(g.lock,null)
 until(()=>g.super?.elapsed>=.96)
 pads[0].buttons.add('dash');pads[0].axis.z=-1
 tick();pads[0].axis.z=0
 until(()=>!g.super)
 assert.ok(g.exercise.slipped)
 pads[0].buttons.add('light')
 until(()=>g.exercise.punished)
 assert.equal(g.pair[0].hp,100)
}

// An unpowered dash no longer closes 10 m in a fraction of a second.
{
 const {g,pads,tick}=duel()
 const [a,b]=g.pair
 a.p.x=-5;b.p.x=5
 pads[0].buttons.add('dash');tick(60)
 assert.ok(range(a,b)>4.7&&range(a,b)<4.9)
}
for(const level of [0,1,2]){
 const {g,tick}=duel()
 delete g.ai;g.level=level
 const [a,b]=g.pair
 a.p.x=-5;b.p.x=5;b.aiTime=0
 tick(42)
 assert.ok(range(a,b)>4)
}

// Stage bonuses are symmetric, paid only on a successful technique, and
// never modify the attack object shared by other matchups.
for(const side of [0,1]){
 function finish(venue,branch){
   const {g,pads,tick,until}=duel()
   g.venue=venue
   const a=g.pair[side],b=g.pair[1-side]
   a.hp=64
   const keys=styles[a.id][branch]
   for(const [i,key] of [...keys].entries()){
     pads[side].buttons.add(buttonFor(key))
     until(()=>a.combo===i+1)
     if(i<5){assert.equal(g.bonus,null);tick(25)}
   }
   if(g.bonus)assert.equal(g.bonus.hero,a)
   return [a.hp,b.hp,Math.abs(b.v.x),g.bonus?.label]
 }
 const baseline=finish(0,'ground')
 const [hp,cpu,speed,label]=finish(3,'ground')
 assert.equal(hp,64);assert.equal(cpu,baseline[1]-6)
 assert.ok(speed>baseline[2]);assert.equal(label,'BASS BOOST')
 assert.deepEqual(finish(0,'ground'),baseline)
 assert.deepEqual(finish(3,'launch'),finish(0,'launch'))
 assert.equal(finish(2,'ground')[0],70)
 assert.equal(finish(2,'launch')[0],70)
 const power=venue=>{
   const {g,pads,tick,until}=duel()
   g.venue=venue
   const a=g.pair[side]
   a.power=10
   pads[1-side].buttons.add('light');tick(9)
   pads[side].guard=true
   until(()=>g.notice?.type==='parry')
   const n=a.power
   g.reset()
   assert.equal(g.bonus,null);assert.equal(g.lock,null)
   return n
 }
 assert.ok(Math.abs(power(1)-power(0)-25)<1e-6)
}
console.log('Passed Rush defence, buffered punish, 30 ms clashes, movement, 42 drill pairings and stage bonuses in both slots.')
