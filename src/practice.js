import {styles,setupHits} from './combos.js'
import {kits} from './moves.js'

// The display follows confirmed hits, so a blocked or missed input will
// never advance a drill. The selected drill has no effect on combat.
const targets=['air','alt','ground','remix','step','encore']
export function trainingGuide(el){
 let style,signature,index,caps,ground,air,mode
 function show(){
   const target=targets[index]
   mode=target==='step'||target==='encore'?target:null
   air=target==='air'||target==='alt'?style[target]:''
   ground=mode==='step'?'DJ':mode==='encore'?'O':air?style.launch:style[target]
   const group=(name,keys,phase)=>{
     const items=Array.from(keys,(key,i)=>{
       const touch={J:'Punch',K:'Kick',' ':'Jump',D:'↑ or ↓ + Dash',O:signature}[key]
       const pad={J:'X',K:'Y',' ':'A',D:'B',O:'RT'}[key]
       const button='<kbd class="padKey'+(pad==='RT'?'':' face '+pad)+'">'+pad+'</kbd>'
       const finisher=i===setupHits
       return '<i'+(finisher?' class="finisher"':'')+'><span>'+({' ':'Space',D:'↑ or ↓ + Shift'}[key]||key)+'</span><em>'+touch+'</em>'+
         (key==='D'?'<u class="padOnly">↑ or ↓ + </u>':'')+button+'</i>'
     })
     return '<span class="drillPart '+phase+'"><b>'+name+'</b>'+items.join('')+'</span>'
   }
   el.style.setProperty('--accent',style.color)
   el.classList.toggle('dual',!!air)
   const title=mode==='step'?'Sidestep':mode==='encore'?'Encore · 25 HP':air?'Launch':target==='remix'?style.remixName:'Heavy'
   el.innerHTML=group(title,ground,'floor')+
     (air?group('Chase',' ','chase')+group(target==='alt'?'Air heavy':'Air slam',air,'sky'):'')+
     '<span class="drillNext"><strong>C</strong><kbd class="padKey system"><svg aria-hidden="true"><use href="#viewIcon"/></svg>View</kbd> '+(index+1)+'/'+targets.length+' <svg><use href="#chev"/></svg></span>'
   delete el.dataset.done;el.classList.remove('complete')
   caps=[...el.querySelectorAll('i')]
 }
 function start(id){
   el.hidden=id===null
   if(el.hidden)return
   style=styles[id];signature=kits[id].crossfire.short;index=0;show()
 }
 function cycle(game){
   if(game.super)return
   const previous=mode
   index=(index+1)%targets.length;show()
   if(mode||previous)game.exerciseStart(mode)
 }
 function update(f,game){
   const target=targets[index]
   const connected=f.attack?.keys&&(!f.connected||f.connected===true)
   const current=connected?f.attack.keys.slice(0,f.connected?undefined:-1):f.chain
   const airborne=connected?f.attack.airborne:f.chainAir
   let count=0
   if(mode==='step'){
     const drill=game.exercise
     count=drill.punished?2:drill.slipped?1:0
     const title=count===2?'Punish!':count&&game.pair[1].exposed?'Strike!':drill.age<1.48?'Sidestep':drill.age<1.77?'Step now!':'Try again'
     const elTitle=el.querySelector('b')
     if(elTitle.textContent!==title)elTitle.textContent=title
   }else if(mode==='encore')count=f.encoreUsed?1:0
   else if(f.route===target&&(!air||f.chased))count=caps.length
   // The combo name can fade before landing. Keep the completed air
   // string lit until the chase ends instead of dropping back to Jump.
   else if(air&&f.chased&&el.classList.contains('complete'))count=caps.length
   else if(air&&f.chased)count=ground.length+1+(airborne&&air.startsWith(current)?current.length:0)
   else if(air&&f.follow)count=ground.length
   else if(!airborne&&ground.startsWith(current))count=current.length
   if(el.dataset.done===String(count))return
   el.dataset.done=count
   el.classList.toggle('complete',count===caps.length)
   caps.forEach((cap,i)=>{
     cap.classList.toggle('landed',i<count)
     cap.classList.toggle('upNext',i===count)
   })
 }
 return {start,cycle,update}
}
