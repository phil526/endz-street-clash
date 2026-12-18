import {Vector3} from 'three'
import {styles,buttonFor} from './combos.js'
import {DOUBLE_E} from './battle.js'
// A playable-engine showcase using the same moves and input buffer as Training.
// Times are measured in seconds. The simulation runs at a fixed step for replays.
const taps=(t,keys)=>Array.from(keys,(letter,i)=>[t+.29*i,letter===' '?'jump':letter==='D'?'dash':buttonFor(letter)])
export function replay(game,input){
 const player=styles[game.id],cpu=styles[game.rival]
 const open=1.75,turn=open+.58
 const jump=open+player.launch.length*.29+.285
 // Leave room to land after the chase and to recover from the rival's heavy.
 const juggle=player.extension?(player.carry||player.reup).keys+player.extension:player.air
 const rushAt=jump+.34+juggle.length*.29+(player.carry?1.92:1.15)
 const counter=rushAt+4.14,lift=counter+cpu.ground.length*.29+1.65
 const follow=lift+4.54,setup=player.air.slice(0,-1),last=follow+.3+setup.length*.29
 // Allow the extra syllables before Sonic Shout's final impact.
 const duration=last+(game.id===DOUBLE_E?7.5:6.78)
 const rival={buttons:new Set(),axis:new Vector3(),guard:false}
 const sequence=[
   [1.4,'dash'],...taps(open,player.launch.slice(0,2)),[turn,'switch'],
   ...taps(turn+.29,player.launch.slice(2)),[jump,'jump'],...taps(jump+.22,juggle),
   ...[[rushAt,'rush'],[counter-.45,'dash'],...taps(counter,cpu.ground)].map(pair=>[...pair,rival]),
   [lift,'fall'],[follow,'dash'],...taps(follow+.3,setup),[last,'crossfire']
 ]
 input.buttons.clear()
 game.playback=rival;game.demoLeft=duration
 let t=0,next=0,bank=0
 return dt=>{
   // A hit can briefly pause simulation. Preserve inputs until consumed.
   input.axis.set(0,0,0);input.guard=false
   // Catch up to the spoken line when a frame takes longer than 90 ms.
   bank+=Math.min(dt,game.super?.type==='sonic' ? .32 : .09)
   while(bank>=1/120&&t<duration){
     t+=1/120;bank-=1/120
     if(next<sequence.length&&t>=sequence[next][0]){
       const [,button,commands=input]=sequence[next++]
       if(button==='switch'){
         commands.dashAxis=game.pair[0].facing.clone()
         commands.buttons.add('dash')
       }else commands.buttons.add(button)
     }
     game.tick(1/120,input)
   }
   game.demoLeft=Math.max(0,duration-t)
   return t>=duration
 }
}
