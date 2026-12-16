import {styles} from './combos.js'

// The display follows confirmed hits, so a blocked or missed input will
// never advance a drill. The selected drill has no effect on combat.
const targets=['air','alt','ground','remix']
export function trainingGuide(el){
 let style,index,caps,ground,air
 function show(){
   const target=targets[index]
   air=target==='air'||target==='alt'?style[target]:''
   ground=air?style.launch:style[target]
   const group=(name,keys)=>{
     const items=Array.from(keys,key=>{
       const touch={J:'Punch',K:'Kick',' ':'Jump'}[key]
       return '<i><span>'+(key===' '?'Space':key)+'</span><em>'+touch+'</em></i>'
     })
     return '<span class="drillPart"><b>'+name+'</b>'+items.join('')+'</span>'
   }
   el.style.setProperty('--accent',style.color)
   el.innerHTML=group(air?'Launch':target==='remix'?style.remixName:'Knockback',ground)+
     (air?group('Chase',' ')+group(target==='alt'?'Air knockback':'Slam',air):'')+
     '<span class="drillNext"><strong>C</strong> '+(index+1)+'/'+targets.length+' <svg><use href="#chev"/></svg></span>'
   delete el.dataset.done;el.classList.remove('complete')
   caps=[...el.querySelectorAll('i')]
 }
 function start(id){
   el.hidden=id===null
   if(el.hidden)return
   style=styles[id];index=0;show()
 }
 function cycle(){
   index=(index+1)%targets.length;show()
 }
 function update(f){
   const target=targets[index]
   const connected=f.attack?.keys&&f.connected!=='blocked'
   const current=connected?f.attack.keys.slice(0,f.connected?undefined:-1):f.chain
   const airborne=connected?f.attack.airborne:f.chainAir
   let count=0
   if(f.route===target&&(!air||f.chased))count=caps.length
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
