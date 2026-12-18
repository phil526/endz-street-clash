import {throws} from './grapple.js'
import {names,order} from './battle.js'
import {kits} from './moves.js'
import {styles,setupHits} from './combos.js'
import {makeArt} from './portraits.js'

const panel=document.querySelector('#help .moveList')
const nav=panel.querySelector('nav')
const art=makeArt()
const ready=Promise.all(['trio','dizzee','double','originalPair'].map(key=>
  document.getElementById(key).decode().catch(()=>null)))
let current=order[0]
const pages=[...document.querySelectorAll('.guidePages button')]
export function guidePage(index){
 for(const [i,b] of pages.entries()){
   b.setAttribute('aria-pressed',i===index)
   document.getElementById(b.getAttribute('aria-controls')).hidden=i!==index
 }
}
export function flipGuide(){
 guidePage(document.getElementById('basicMoves').hidden?0:1)
}

for(const id of order){
  const button=document.createElement('button')
  button.textContent=names[id]
  button.onclick=()=>showGuide(id)
  nav.append(button)
}
panel.querySelectorAll('header button').forEach((button,i)=>{
  button.onclick=()=>changeGuide(i?1:-1)
})

export function changeGuide(direction){
  showGuide(order[(order.indexOf(current)+direction+order.length)%order.length])
}

export function showGuide(id){
  current=id
  document.getElementById('throwName').textContent=throws[id].name
  const style=styles[id]
  panel.querySelector('#soloTip').textContent=style.soloTip
  const labels={solo:style.soloName,ground:style.name,remix:style.remixName,
                soloAir:style.soloName,air:style.airName}
  const extension=panel.querySelector('.extension')
  const cancel=document.getElementById('extensionCancel')
  extension.hidden=cancel.hidden=!style.extension
  document.getElementById('carryTip').hidden=!style.carry
  if(style.extension){
    const carry=!!style.carry
    extension.querySelector('h4 span').textContent=style.extensionName
    extension.querySelector('h4 b').textContent=carry?'Carry':'Re-up'
    extension.querySelector('.keyWord').textContent=carry?'Shift':'Space'
    extension.querySelector('.touchWord').textContent=carry?'Dash':'Jump'
    const pad=extension.querySelector('.padKey')
    pad.textContent=carry?'B':'A'
    pad.className='padKey face '+pad.textContent
    const special=kits[id].crossfire
    cancel.querySelector('b').textContent=carry?'22-hit finish':'23-hit finish'
    cancel.querySelector('.touchWord').textContent=special.short
    cancel.querySelector('.timing').textContent=carry?'After the 18-hit Reload slam, tap':'After hit 17 of Double Up, use'
    cancel.querySelector('.endMove').textContent='for '+special.name+(carry?' to add four hits.':' in place of the finisher.')
  }
  panel.style.setProperty('--accent',style.color)
  panel.querySelector('h3').textContent=names[id]
  panel.querySelector('header b').textContent=kits[id].pose
  document.getElementById('boost').textContent=kits[id].rush.name
  document.getElementById('lastMove').textContent=kits[id].crossfire.name
  for(const row of document.querySelectorAll('#help [data-special]')){
    const move=kits[id][row.dataset.special]
    row.querySelector('.touchWord').textContent=move.short
    row.querySelector('b').textContent=move.name
    row.querySelector('span').textContent=move.tip
  }
  order.forEach((fighter,i)=>nav.children[i].setAttribute('aria-pressed',fighter===id))
  for(const row of panel.querySelectorAll('[data-route]')){
    const route=row.dataset.route
    let keys=style[route]
    row.replaceChildren()
    if(!keys)continue
    // Each row shares both sixth-hit choices shown under its group.
    if(labels[route]){
      row.previousElementSibling.textContent=labels[route]
      keys=keys.slice(0,setupHits)
    }
    for(const key of keys){
      const cap=document.createElement('kbd')
      const button=key==='J'?'X':'Y'
      cap.className='cap'+key+' face '+button
      if(row.childElementCount===setupHits)cap.classList.add('finisher')
      const word=key==='J'?'Punch':'Kick'
      cap.innerHTML='<span class="keyWord">'+key+'</span><span class="touchWord">'+word+'</span><span class="padOnly">'+button+'</span>'
      row.append(cap)
    }
  }
  ready.then(()=>{
    if(current!==id)return
    const canvas=panel.querySelector('canvas')
    const c=canvas.getContext('2d')
    c.save()
    c.clearRect(0,0,canvas.width,canvas.height)
    c.translate(canvas.width/2,canvas.height/2)
    art.cutIn(c,id,canvas.width/2,.5,canvas.height)
    c.restore()
  })
}
