import {names,order,DOUBLE_E,moves} from './battle.js'
import {styles} from './combos.js'
import {makeArt} from './portraits.js'

const panel=document.querySelector('#help .moveList')
const nav=panel.querySelector('nav')
const art=makeArt()
const ready=Promise.all(['trio','dizzee','double','originalPair'].map(key=>
  document.getElementById(key).decode().catch(()=>null)))
let current=order[0]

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
  const style=styles[id]
  const [ground,air]=panel.querySelectorAll('h4 span')
  ground.textContent=style.name
  air.textContent=style.airName
  panel.style.setProperty('--accent',style.color)
  panel.querySelector('h3').textContent=names[id]
  document.getElementById('specialName').textContent=id===DOUBLE_E?moves.sonic:moves.crossfire
  document.getElementById('specialTip').textContent=id===DOUBLE_E?
    '“Ooooh, ooooh, dirt-t-t-y!” The last syllable launches your rival.':
    'Rail Rush boosts your strikes for six seconds.'
  order.forEach((fighter,i)=>nav.children[i].setAttribute('aria-pressed',fighter===id))
  for(const row of panel.querySelectorAll('[data-route]')){
    const keys=style[row.dataset.route]
    row.replaceChildren()
    for(const key of keys){
      const cap=document.createElement('kbd')
      cap.className='cap'+key
      const word=key==='J'?'Punch':'Kick'
      cap.innerHTML='<span class="keyWord">'+key+'</span><span class="touchWord">'+word+'</span>'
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
