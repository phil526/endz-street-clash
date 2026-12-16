import {Vector3} from 'three'
import {styles,buttonFor} from './combos.js'
import {DOUBLE_E} from './battle.js'
// A playable-engine showcase using the same moves and input buffer as Training.
// Times are measured in seconds. The simulation runs at a fixed step for replays.
const taps=(t,keys)=>Array.from(keys,(letter,i)=>[t+.29*i,buttonFor(letter)])
export function replay(game,input){
 const player=styles[game.id],cpu=styles[game.rival]
 // Allow the extra syllables before Sonic Shout's final impact.
 const duration=game.id===DOUBLE_E?25.32:24.6
 const jump=1.75+(player.launch.length-1)*.29+.47
 const sequence=[
   [1.4,'dash'],...taps(1.75,player.launch),[jump,'jump'],...taps(jump+.34,player.air),
   [5.8,'rush'],[9.49,'dash'],...taps(9.94,cpu.ground),
   [12.11,'fall'],[16.65,'dash'],...taps(16.95,player.air.slice(0,-1)),[17.82,'crossfire']
 ]
 const rival={buttons:new Set(),axis:new Vector3(),guard:false}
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
       const commands=t>=5.7&&t<11?rival:input
       commands.buttons.add(sequence[next++][1])
     }
     game.tick(1/120,input)
   }
   game.demoLeft=Math.max(0,duration-t)
   return t>=duration
 }
}
