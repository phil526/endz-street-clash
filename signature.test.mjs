import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Battle,names} from './src/battle.js'
import {buttonFor,linkWindow,nextCue,styles} from './src/combos.js'
import {fighterCue} from './src/music_cues.js'

const pad=()=>({axis:new Vector3(),buttons:new Set(),guard:false})
const control=c=>c===' '?'jump':c==='D'?'dash':buttonFor(c)
function round(id,side=0,easy=false){
 const foe=(id+1)%styles.length
 const pads=[pad(),pad()],events=[]
 const g=new Battle({play:(...args)=>events.push(args)},()=>{})
 g.start(side?foe:id,easy?0:1,false,side?id:foe)
 const ai=g.ai
 g.ai=()=>pads[1]
 function tick(n=1){while(n--)g.tick(1/120,pads[0])}
 tick(180)
 const a=g.pair[side],b=g.pair[1-side]
 a.p.x=side?.73:-.73;b.p.x=-a.p.x
 const tap=c=>pads[side].buttons.add(control(c))
 return {g,a,b,tap,tick,events,defender:pads[1-side],enableAI:()=>{g.ai=ai}}
}

const unique=arr=>assert.equal(new Set(arr).size,arr.length)
for(const key of ['soloName','soloLaunch','soloAir'])unique(styles.map(s=>s[key]))
let routes=0
for(const [id,s] of styles.entries()){
 unique([s.launch,s.remixLaunch,s.soloLaunch])
 unique([s.air,s.soloAir])
 const opener=s.soloLaunch.slice(0,5),juggle=s.soloAir.slice(0,5)
 assert.equal(s.solo,opener+'K')
 assert.equal(s.soloAlt,juggle+'K')
 const paths=[
   [s.solo,'ground'],[s.soloLaunch,'launch'],
   [s.soloLaunch+' '+s.soloAir,'air'],[s.soloLaunch+' '+s.soloAlt,'alt'],
   [s.launch+' '+s.soloAir,'air'],[s.remixLaunch+' '+s.soloAlt,'alt'],
   [s.soloLaunch+' '+s.air,'air'],[s.soloLaunch+' '+s.alt,'alt']
 ]
 if(s.extension)paths.push([s.soloLaunch+' '+juggle+(s.carry?'D':' ')+s.extension,'air'])
 for(const [path,end] of paths)for(const side of [0,1])for(const gap of [17,44,90]){
   const {g,a,b,tick,tap,events}=round(id,side)
   const sequence=path.replace(' ','')
   let hits=0,finish,solo,finalImpulse
   for(let t=0;t<gap*path.length+900;t++){
     if(path[t/gap])tap(path[t/gap])
     tick()
     if(a.combo>hits){
       assert.equal(a.combo,++hits)
       if(a.attack.link)assert.equal(a.chainLeft,linkWindow)
       if(a.attack.finisher){
         finish=a.route;solo=a.soloFinish;finalImpulse=b.v.y
         if(finish==='launch')assert.equal(a.soloLaunch,path.startsWith(s.soloLaunch))
       }
     }
   }
   const label=[names[id],path,side,gap].join(' / ')
   assert.equal(hits,sequence.length,label)
   assert.equal(finish,end,label)
   const finalKeys=path.split(' ')[1]
   assert.equal(solo,!finalKeys||finalKeys===s.soloAir||finalKeys===s.soloAlt,label)
   if(end==='air')assert.ok(s.carry&&hits===18?finalImpulse>0:finalImpulse<0,label)
   assert.equal(a.p.y+b.p.y,0,label)
   assert.ok(!a.queue.length&&!a.extended&&!a.chased&&!g.super)
   const phrases=events.filter(([e])=>e==='phrase')
   assert.ok(phrases.length>0)
   for(const [,n,who] of phrases){
     const notes=[]
     fighterCue(who,'phrase',n,(...note)=>notes.push(note))
     assert.equal(who,id);assert.ok(notes.length&&notes.every(note=>note.slice(1).every(Number.isFinite)))
   }
   routes++
 }
 // At a deliberate pace the Easy rival allows the next input. Follow the
 // on-screen suggestions only, with no assist that inserts an attack.
 {
   const {a,b,tap,tick,enableAI}=round(id,0,true)
   const route=s.soloLaunch+' '+s.soloAir
   assert.equal(nextCue(a),'')
   tap(route[0]);tick(42);enableAI()
   for(const c of route.slice(1)){
     assert.equal(nextCue(a),c,names[id]+' at '+a.combo)
     tap(c);tick(79)
   }
   assert.equal(a.combo,12);assert.equal(a.hp,100);assert.ok(b.hp>0)
   assert.equal(nextCue(a),'')
 }
 // The extra grace period never links a whiff or stores a late finisher.
 for(const action of ['miss','guard','late']){
   const {a,b,tap,tick,events,defender}=round(id)
   for(const c of opener){tap(c);tick(54)}
   assert.equal(a.combo,5)
   if(action==='late'){
     tick(88)
     assert.ok(!a.chain&&!nextCue(a));continue
   }
   if(action==='miss')b.p.x=9
   else{defender.guard=true;tick(27)}
   tap('K');tick(4);tap('J');tick(102)
   assert.ok(!a.combo&&!a.queue.length&&!a.chain&&!a.follow&&!nextCue(a))
   assert.ok(!events.some(([e])=>e==='combo'))
 }
}
console.log('Passed '+routes+' signature routes, Easy prompts, late inputs, blocked and missed enders, and all seven musical phrases.')
