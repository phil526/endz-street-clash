import {venues} from './venues.js'
import {tour,tourCount} from './tour.js'

export function venuePicker(screen){
 const find=s=>screen.querySelector(s)
 const images=[...screen.querySelectorAll('.backdrop img')]
 const choices=find('.venueTiles')
 const modes=[{name:'London Tour',area:'Street Run',color:'#ffdf05',genre:'Four soundtracks',
   rule:'Four bosses',tip:'Clear each district to bank a checkpoint. Carry health and power into the next fight.'},...venues]
 const tiles=modes.map((v,i)=>{
   const button=document.createElement('button')
   button.dataset.go='venue';button.dataset.id=i-1
   button.setAttribute('aria-label',v.name+' '+v.area)
   const strip=document.createElement('span')
   for(const source of i?[images[i-1]]:images)strip.appendChild(source.cloneNode())
   const label=document.createElement('b')
   label.textContent=v.name
   button.append(strip,label);choices.appendChild(button)
   return button
 })
 // Keep separate choices so a trip to Training won't reset the tour.
 let run=false,duel=0,solo=-1
 function select(id){
   if(run)solo=id
   else duel=id
   const v=modes[id+1],all=id<0
   screen.classList.toggle('tour',all)
   screen.style.setProperty('--accent',v.color)
   images.forEach((img,i)=>img.classList.toggle('here',i===id))
   tiles.forEach((tile,i)=>tile.setAttribute('aria-pressed',i===id+1))
   find('.venueTitle').textContent=v.name
   find('.venueMeta').textContent=all?'4 stages  /  '+tour.length+' waves  /  '+tourCount+' opponents':v.code+'  /  '+v.area+'  /  '+v.time
   find('.venueTrack').textContent=v.genre
   find('.venueRule b').textContent=v.rule
   find('.venueRule p').textContent=v.tip
   find('[data-go=launch] b').textContent=all?'Start tour':run?'Start run':screen.dataset.mode==='training'?'Train':'Fight'
   find('.venueMode').textContent=all?'London Tour':run?'Single stage   /   4 waves':screen.dataset.mode
 }
 function open(streetRun,training){
   run=streetRun
   tiles[0].hidden=!run
   screen.dataset.mode=run?'street run':training?'training':'fight'
   select(run?solo:duel)
 }
 function move(direction){
   const n=run?5:4,offset=run?1:0
   select((((run?solo:duel)+offset+direction+n)%n)-offset)
 }
 return {open,select,move,get selected(){return run?solo:duel}}
}
