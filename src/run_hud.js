import {venues} from './venues.js'
import {names} from './battle.js'
import {specialFor} from './moves.js'
const two=value=>String(Math.floor(value)).padStart(2,'0')
export const runTime=t=>two(t/60)+':'+two(t%60)
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const gold='#ffe320',red='#ff3649',dark='#090819'
const touch=()=>matchMedia('(pointer:coarse)').matches

export function createRunHud(canvas,stats){
 const ctx=canvas.getContext('2d')
 const [kos,points]=stats.querySelectorAll('b')
 function summary(g,finished){
   const key='endz.'+(g.tour?'tour':venues[g.venue].name.toLowerCase())+'.'+g.level
   let best=0
   try{
     best=Number(localStorage.getItem(key))||0
     if(finished&&g.score>best)localStorage.setItem(key,String(g.score))
   }catch{} // Playable even when browser storage is disabled.
   const record=finished&&g.score>best?'NEW BEST':best?'BEST '+best:''
   return [runTime(g.elapsed),g.kos+'/'+g.total+' KOs',g.score+' PTS',record].filter(Boolean).join('   ·   ')
 }
 function text(value,x,y,font,color,stroke=0){
   ctx.font=font
   if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=dark;ctx.strokeText(value,x,y)}
   ctx.fillStyle=color;ctx.fillText(value,x,y)
 }
 function ribbon(x,y,w,h,color){
   ctx.fillStyle=color
   ctx.beginPath();ctx.moveTo(x-w/2+5,y-h/2);ctx.lineTo(x+w/2,y-h/2)
   ctx.lineTo(x+w/2-5,y+h/2);ctx.lineTo(x-w/2,y+h/2)
   ctx.closePath();ctx.fill()
 }
 function tag(f,x,y,target,w){
   const warning=f.warning>0,col=warning?red:f.boss?'#ff9b3b':target?gold:'#edf4ff'
   const size=target||f.boss?17:14
   ctx.font=size+'px Heavy'
   const name=(f.boss?'BOSS  /  ':'')+names[f.id]
   const width=Math.max(w,ctx.measureText(name).width+22)
   ribbon(x,y,width,7,dark)
   const life=(width-8)*f.hp/f.maxHp
   ctx.fillStyle=col;ctx.fillRect(x-width/2+4,y-1.8,life,3.6)
   if(target||f.boss||warning){
     text(name,x,y-12,size+'px Heavy','#fff',3)
     const dx=x-ctx.measureText(name).width/2-11
     ctx.save();ctx.translate(dx,y-12);ctx.rotate(Math.PI/4)
     ctx.fillStyle=dark;ctx.fillRect(-6,-6,12,12)
     ctx.fillStyle=col;ctx.fillRect(-4.5,-4.5,9,9)
     ctx.restore()
     if(warning)text('!',dx,y-12,'12px Heavy','#fff')
   }
 }
 function draw(g,arena,pad){
   kos.textContent=g.kos+' / '+g.total
   points.textContent=String(g.score).padStart(5,'0')
   // Work in logical units so that distant HP gauges stay readable on
   // a phone while their anchor points follow the actual 3D camera.
   const scale=Math.min(canvas.width/620,canvas.height/475,Math.max(canvas.width/1330,canvas.height/870))
   const W=canvas.width/scale,H=canvas.height/scale,cx=W/2
   ctx.save();ctx.setTransform(scale,0,0,scale,0,0)
   ctx.lineJoin='round';ctx.textAlign='center';ctx.textBaseline='middle'
   if(g.super){
     if(g.super.t<.91){
       const title=g.super.encore?'ENCORE':specialFor(g.hero.id,g.super.type).name.toUpperCase()
       text(title,cx,H*.79,'italic 43px Heavy',gold,7)
     }
     ctx.restore();return
   }
   const place=venues[g.venue]
   if(g.state==='travel'){
     ctx.fillStyle='rgba(5,5,20,'+clamp(.46+g.age,0,1)+')'
     ctx.fillRect(0,0,W,H)
     text(place.name.toUpperCase()+' CLEAR',cx,H*.435,'italic 60px Heavy',place.color,5)
     ribbon(cx,H*.435+64,380,43,'#19192d')
     text('NEXT   /   '+venues[g.nextVenue].name.toUpperCase(),cx,H*.435+64,'italic 30px Heavy','#fff')
     ctx.restore();return
   }
   const pos=f=>{
     const p=arena.headPosition(f.id)
     p.y+=f.id<2?.41:.34
     return arena.project(p)
   }
   if(g.state==='live'){
     const top=Math.min(H*.23,W*.105)+22,occupied=[]
     for(const f of [g.target,...g.foes.filter(b=>b!==g.target)].filter(f=>f?.hp>0)){
       const p=pos(f),target=f===g.target
       const x=(p.x+1)*cx,y=(1-p.y)*H/2
       if(p.z>1||Math.abs(p.x)>1||p.y<-.89){
         const dir=(p.x<0?-1:1)*(p.z>1?-1:1)
         text(dir>0?'▶':'◀',dir>0?W-19:19,H*.46,'22px sans-serif',f.warning?red:gold,4)
         continue
       }
       let tx=clamp(x,81,W-81),ty=clamp(y-6,top,H*.86)
       const width=f.boss?161:target||f.warning>0?109:73
       // Separate only the colliding labels. Keep the current target nearest
       // its head, and the rest in a compact stagger above it.
       for(let i=0;i<5;i++){
         if(!occupied.some(([a,b])=>Math.abs(a-tx)<width+12&&Math.abs(b-ty)<27))break
         if(ty-28>top)ty-=28
         else tx+=tx<cx?-(width+14):width+14
       }
       tx=clamp(tx,width/2+6,W-width/2-6)
       occupied.push([tx,ty])
       tag(f,tx,ty,target,width)
     }
     const incoming=g.pulse&&!g.pulse.fired&&g.remaining>0
     if(incoming){
       const keys=pad?'A':touch()?'JUMP':'SPACE'
       const now=g.pulse.wind-g.pulse.t<.49
       ribbon(cx,H*.232,315,39,now?gold:'#bd2442')
       text(now?'JUMP NOW   /   '+keys:'SHOCKWAVE   /   GET READY',cx,H*.232,'italic 22px Heavy',now?dark:'#fff')
     }else if(g.goX!==null&&g.remaining===0){
       const label=pad?'LEFT STICK UP':touch()?'STICK UP':'W  /  UP'
       const line=H*.24
       const next=g.venue===g.nextVenue?'GO':venues[g.nextVenue].name.toUpperCase()
       ribbon(cx,line,310,38,dark)
       text(next+'   /   '+label,cx,line,'italic 22px Heavy',gold)
     }else if(g.waveAge<.93){
       const t=g.waveAge
       ctx.save();ctx.globalAlpha=clamp((.91-t)*4,0,1)
       const ty=Math.min(H*.195,W*.13)
       text(g.localWave===g.stageWaves?'BOSS WAVE':'WAVE '+g.localWave+' / '+g.stageWaves,cx,ty,'italic 42px Heavy',gold,7)
       ctx.restore()
     }
     if(g.collected){
       const {age,type}=g.collected
       const [word,col]={health:['HEALTH','#45ffa5'],power:['POWER','#30d7ff'],score:['500 PTS',gold]}[type]
       ctx.save();ctx.globalAlpha=clamp((1.04-age)*4,0,1)
       text('+ '+word,cx,H*.73-age*26,'italic 24px Heavy',col,4);ctx.restore()
     }
     if(g.sweep&&g.hero.act==='burst'){
       text('CROWD SWEEP',cx,H*.27,'italic 30px Heavy','#62ecff',5)
     }else if(!incoming&&g.waveAge>1.35&&g.waveAge<5&&g.remaining>=3&&g.hero.power>=25&&!g.collected){
       const keys=pad?'LT + B':touch()?'GUARD + DASH':'L + SHIFT'
       ribbon(cx,H*.205,304,32,dark)
       text(keys+'   /   CROWD SWEEP',cx,H*.205,'italic 19px Heavy','#72f0ff')
     }
   }else if(g.state==='intro'){
     const name=place.name.toUpperCase()
     const font=Math.min(80,W/(name.length*.9))
     text(name,cx,H*.4,font+'px Brush',place.color,9)
     ribbon(cx,H*.4+57,436,34,dark)
     const intro=g.tour?'STAGE '+(g.venue+1)+' / 4     ·     '+place.cue.toUpperCase():place.area.toUpperCase()+'  /  '+place.code
     text(intro,cx,H*.4+57,'italic 23px Heavy','#fff')
   }else if(g.state==='outro'){
     text(g.winner===0?g.tour?'TOUR CLEAR':'STREET CLEAR':'K.O.',cx,H*.126,'56px Brush',g.winner===0?gold:'#fff',8)
   }
   ctx.restore()
 }
 return {draw,summary}
}
