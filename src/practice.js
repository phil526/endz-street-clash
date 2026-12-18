import {styles,setupHits,linkWindow} from './combos.js'
import {kits} from './moves.js'

// Advance only on a confirmed hit or a successful technique.
const drills={
 step:{keys:'DJ',name:'Sidestep'},encore:{keys:'O',name:'Encore · 25 HP'},
 parry:{keys:'L',name:'Parry'},break:{keys:'B',name:'Combo break'},
 rush:{keys:'DJ',name:'Dodge Rush'},clash:{keys:'J',name:'Clash'}
}
const standard=['air','alt','ground','remix',...Object.keys(drills)]
export function trainingGuide(el){
 let style,signature,index,caps,ground,air,mode,targets,finish,solo,route
 function show(){
   const target=targets[index]
   mode=drills[target]?target:null
   solo=target==='solo'||target==='soloAir'
   route=target==='solo'?'ground':target==='soloAir'?'air':target
   finish=target==='quake'?style.extension:target==='extension'||target==='extensionAlt'?style[target]:''
   air=finish?style.air.slice(0,setupHits):route==='air'||route==='alt'?style[target]:''
   const launch=solo?style.soloLaunch:style.launch
   ground=mode?drills[mode].keys:air?launch:style[target]
   const group=(name,keys,phase)=>{
     const items=Array.from(keys,(key,i)=>{
       // Carry uses neutral Dash. Sidestepping requires a direction.
       const direction=key==='D'&&phase!=='reup'?'↑ or ↓ + ':''
       const touch={J:'Punch',K:'Kick',' ':'Jump',D:direction+'Dash',O:signature,L:'Guard',B:'Guard + Dash'}[key]
       const pad={J:'X',K:'Y',' ':'A',D:'B',O:'RT',L:'LT',B:'B'}[key]
       const button='<kbd class="padKey'+(pad.length>1?'':' face '+pad)+'">'+pad+'</kbd>'
       const finisher=i===setupHits
       return '<i'+(finisher?' class="finisher"':'')+'><span>'+({' ':'Space',D:direction+'Shift',B:'L + Shift'}[key]||key)+'</span><em>'+touch+'</em>'+
         (direction?'<u class="padOnly">'+direction+'</u>':key==='B'?'<u class="padOnly">LT + </u>':'')+button+'</i>'
     })
     return '<span class="drillPart '+phase+'"><b>'+name+'</b>'+items.join('')+'</span>'
   }
   el.style.setProperty('--accent',style.color)
   el.classList.toggle('solo',solo)
   el.classList.toggle('dual',!!air)
   el.classList.toggle('extended',!!finish)
   el.classList.toggle('quake',target==='quake')
   const title=mode?drills[mode].name:solo?style.soloName:air?'Launch':target==='remix'?style.remixName:'Heavy'
   const airTitle=finish?'Air':target==='alt'?'Air heavy':'Air slam'
   const endTitle=target==='quake'?'22 hits':target==='extensionAlt'?'18-hit heavy':'18-hit slam'
   el.innerHTML=group(title,ground,'floor')+
     (air?group('Chase',' ','chase')+group(airTitle,air,'sky'):'')+
     (finish?group(style.carry?'Carry':'Re-up',style.carry?'D':' ','reup')+
       group(endTitle,finish+(target==='quake'?'O':''),'finish'):'')+
     '<span class="drillNext"><strong>C</strong><kbd class="padKey system"><svg aria-hidden="true"><use href="#viewIcon"/></svg>View</kbd> '+(index+1)+'/'+targets.length+' <svg><use href="#chev"/></svg></span>'
   delete el.dataset.done;el.classList.remove('complete')
   caps=[...el.querySelectorAll('i')]
 }
 function start(id){
   el.hidden=id===null
   if(el.hidden)return
   style=styles[id];signature=kits[id].crossfire.short
   targets=['solo','soloAir']
   if(style.extension)targets.push('extension','extensionAlt')
   if(style.carry)targets.push('quake')
   targets.push(...standard)
   index=0;show()
 }
 function cycle(game){
   if(game.super||game.grab||game.lock)return
   index=(index+1)%targets.length;show()
   game.exerciseStart(mode)
 }
 // Read the simulation's windows, including pauses and hit-stop. Stop
 // asking for a tap once it is queued, without awarding an unlanded hit.
 function timing(f,count){
   const next=caps[count]
   if(!next||mode)return
   let left=0
   if(count&&!f.queue?.length&&(!f.attack||f.connected===true)){
     if(f.chainLeft)left=f.chainLeft/linkWindow
     else if(f.follow&&count===ground.length)left=f.follow/1.21
     else if(f.quakeWindow&&count===caps.length-1)left=f.quakeWindow/.73
     else if(f.hover&&f.chased)left=f.hover
   }
   if(left)next.style.setProperty('--window',Math.min(left*100,100).toFixed(1)+'%')
   next.classList.toggle('timed',left>0)
 }
 function update(f,game){
   const target=targets[index]
   const connected=f.attack?.keys&&(!f.connected||f.connected===true)
   const current=connected?f.attack.keys.slice(0,f.connected?undefined:-1):f.chain
   const airborne=connected?f.attack.airborne:f.chainAir
   let count=0
   if(mode==='clash'||mode==='rush'){
     const d=game.exercise
     if(!d)return
     let title
     if(mode==='clash'){
       count=d.clashed?1:0
       title=count?'Clash!':d.age<1.39?'Clash · '+Math.ceil((1.39-d.age)/.47):d.age<1.68?'Tap now!':'Try again'
     }else{
       count=d.punished?2:d.slipped?1:0
       title=count===2?'Punish!':count&&game.pair[1].exposed?'Strike now!':d.age<1.13?'Dodge Rush':'Try again'
     }
     const heading=el.querySelector('b')
     if(heading.textContent!==title)heading.textContent=title
   }else if(mode==='parry'||mode==='break'){
     const drill=game.exercise
     if(!drill)return
     const parry=mode==='parry'
     count=(parry?drill.parried:drill.broken)?1:0
     const title=parry?
       count?'Parried!':drill.age<1.51?'Parry · Wait':drill.age<1.78?'Parry · Tap now!':'Parry · Try again':
       count?'Combo broken!':game.canBreak(f,game.pair[1])?'Break now!':drill.age<2.8?'Break · Wait for 2 hits':'Break · Try again'
     const heading=el.querySelector('b')
     if(heading.textContent!==title)heading.textContent=title
   }else if(mode==='step'){
     const drill=game.exercise
     count=drill.punished?2:drill.slipped?1:0
     const title=count===2?'Punish!':count&&game.pair[1].exposed?'Strike!':drill.age<1.48?'Sidestep':drill.age<1.77?'Step now!':'Try again'
     const elTitle=el.querySelector('b')
     if(elTitle.textContent!==title)elTitle.textContent=title
   }else if(mode==='encore')count=f.encoreUsed?1:0
   else if(air&&(f.follow||f.chased)&&!!f.soloLaunch!==solo)count=0
   else if(target==='quake'&&f.route==='quake'&&f.combo>=22)count=caps.length
   else if(target==='quake'&&game.super?.quake&&game.super.f===f&&!game.super.guard)count=caps.length-1
   else if(finish&&(f.chased||f.extended||f.extendedFinish&&f.combo>=18)){
     // Jump chases the launch. Carry and Re-up each count as a hit of
     // their own. Carry moves the last six inputs back onto the ground.
     const bridge=ground.length+air.length+1,end=target==='extensionAlt'?'alt':'air'
     if(f.route===end&&f.extendedFinish&&f.combo>=bridge+finish.length){
       if(target!=='quake')count=caps.length
       else if(f.quakeWindow>0)count=caps.length-1
     }else if(el.classList.contains('complete')&&f.chased)count=caps.length
     else if(f.extended&&f.combo>=bridge){
       if(f.attack?.reup||f.attack?.carry)count=bridge+1
       else if(f.combo<bridge+finish.length&&finish.startsWith(current))count=bridge+1+current.length
     }else if(f.combo>=ground.length&&f.combo<bridge&&air.startsWith(current))count=ground.length+1+current.length
   }else if(f.route===route&&!!f.soloFinish===solo&&
            (!air||f.chased&&!f.extended&&!f.extendedFinish))count=caps.length
   // The combo name can fade before landing. Keep the completed air
   // string lit until the chase ends instead of dropping back to Jump.
   else if(air&&f.chased&&el.classList.contains('complete'))count=caps.length
   else if(air&&f.chased&&!f.extended&&f.combo>=ground.length&&
           (!current||airborne&&air.startsWith(current)))count=ground.length+1+current.length
   else if(air&&f.follow)count=ground.length
   else if(!airborne&&ground.startsWith(current))count=current.length
   timing(f,count)
   if(el.dataset.done===String(count))return
   el.dataset.done=count
   el.classList.toggle('complete',count===caps.length)
   caps.forEach((cap,i)=>{
     cap.classList.toggle('landed',i<count)
     cap.classList.toggle('upNext',i===count)
     if(i!==count)cap.classList.remove('timed')
   })
 }
 return {start,cycle,update}
}
