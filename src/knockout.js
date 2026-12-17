import {Vector3,MathUtils} from 'three'
import {styles} from './combos.js'
import {winnerShot} from './beats.js'

const ease=(lo,hi,x)=>MathUtils.smoothstep(x,lo,hi)
const V=(...xyz)=>new Vector3(...xyz)
const TAU=Math.PI*2
const rnd=n=>{const x=Math.sin(11.47*n+21.29)*1847.84;return x-Math.floor(x)}
const trim={normal:'#ff3e36',rush:'#ff5317',fall:'#ffed68',crossfire:'#26efff',sonic:'#ffcd29'}

// Start moving while the knockout lettering clears, then settle just off
// the performer's centre line. Leave enough height for an arm raised high.
const victoryAngles=[.38,-.26,.21,-.2,.39,-.32,.17]
export function winnerCamera(hero,origin,aim,aspect,age){
 const {p,facing:dir,id}=hero,k=ease(0,1.27,age)
 const a=victoryAngles[id]+(id%2?-1:1)*.31*(1-k)
 const side=V(-dir.z,0,dir.x)
 const distance=(3.42-.41*k+(id===3||id===5?.19:0))*Math.max(1,.69/aspect)
 aim.copy(p);aim.y+=1.07
 origin.copy(p).addScaledVector(dir,distance*Math.cos(a)).addScaledVector(side,distance*Math.sin(a))
 origin.y+=.57+.24*k
 return [aspect<1?50:44,(id%2?-1:1)*(.069-.057*k)]
}

// Dolly on real time so the camera can move past a suspended strike.
export function lastShot(f,origin,aim,aspect,right){
 const {hero,loser,type,elapsed:t,dir,point,titleAt}=f
 const p=hero.p,q=loser.p,portrait=aspect<1
 const fit=portrait?Math.min(2.45,.99/aspect):1
 const k=ease(0,titleAt+.26,t),release=t-titleAt
 if(winnerShot(f))return winnerCamera(hero,origin,aim,aspect,release-.84)
 if(type==='fall'){
   const sign=point.x>0?-1:1
   const open=ease(.09,.61,t),lens=3.1+.79*p.distanceTo(q)
   aim.copy(p).lerp(q,.5);aim.y+=1.02
   aim.lerp(point.clone().add(V(0,1.55+3.6*k,0)),open)
   origin.copy(aim).addScaledVector(V(-dir.z,0,dir.x),lens*fit);origin.y+=.45
   const wide=aim.clone().add(V(sign*(11.8+4.9*k)*fit,3.4+8.6*k,5.1-8.5*k))
   // Avoid interpolating through the performers on a reverse-angle lift.
   if(wide.clone().sub(aim).dot(origin.clone().sub(aim))<0){
     wide.x=2*aim.x-wide.x;wide.z=2*aim.z-wide.z
   }
   origin.lerp(wide,open)
   return [56+5*k,-.12+.20*k]
 }
 if(type==='crossfire'){
   const angle=1.35+.92*k,side=V(-dir.z,0,dir.x)
   const lens=(2.85+p.distanceTo(q)*.71)*fit
   aim.copy(p).lerp(q,.54);aim.y+=1.27
   origin.copy(aim).addScaledVector(side,lens*Math.sin(angle)).addScaledVector(dir,lens*Math.cos(angle))
   origin.y+=.64+2.54*k
   return [portrait?58:50,.094-.213*k]
 }
 const rush=type==='rush'
 if(type==='sonic'){
   const orbit=.16-1.07*k,side=V(-dir.z,0,dir.x)
   const lens=(2.13+.78*p.distanceTo(q))*fit
   aim.copy(p).lerp(q,.5);aim.y+=1.23
   origin.copy(aim).addScaledVector(side,Math.cos(orbit)*lens)
     .addScaledVector(dir,Math.sin(orbit)*lens)
   origin.y+=.24+1.94*k
   return [portrait?59:49,.11-.26*k]
 }
 if(!f.side)f.side=rush?1:(dir.dot(right)>=0?1:-1)
 const side=V(-dir.z*f.side,0,dir.x*f.side)
 const size=p.distanceTo(q)
 const lens=rush?3.6+.86*size:2.08+.61*size+.87*ease(.67,1.48,t)
 const orbit=(rush?-.92:.48)-(rush?-.82:.94)*k
 aim.copy(p).lerp(q,rush?.46:.53);aim.y+=rush?1.15:1.27
 origin.copy(aim).addScaledVector(side,Math.cos(orbit)*lens*fit)
   .addScaledVector(dir,Math.sin(orbit)*lens*fit)
 origin.y+=rush?.44+1.75*k:-.32+.67*k
 return [portrait?51:rush?48:39,f.side*(.094-.19*k)]
}

// The canvas pass follows the contact in screen space. The ink, glints
// and lettering keep their proportions on both wide and portrait displays.
export function drawFinish(c,f,move,project,cast){
 const {type,special,point,elapsed:t,titleAt}=f
 const w=c.canvas.width,h=c.canvas.height,u=Math.min(w,h),col=styles[f.hero.id].color,rim=trim[type]
 const time=t-titleAt
 const [x,y]=project(point)
 const print=special&&t<.154
 const black=print?'#030303':'#09081a'
 function shape(col,points){
   c.fillStyle=col;c.beginPath()
   for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1])
   c.closePath();c.fill()
 }
 c.save()
 const widescreen=ease(0,.115,t)*(1-ease(.82,1.45,time))
 c.fillStyle='#070613'
 const bars=h*(special?.073:.047)*widescreen
 c.fillRect(0,0,w,bars);c.fillRect(0,h-bars,w,bars)
 c.fillStyle=print?'#fff':col;c.globalAlpha=.82*widescreen
 c.fillRect(0,bars,w,.0025*u);c.fillRect(0,h-bars,w,-.0025*u)
 c.globalAlpha=1
 if(print){
   // Redraw the force of the blow in pen while the neon shell is off.
   // The shout originates at the rig's moving jaw even on an aerial KO.
   const voice=type==='sonic',lift=type==='fall'
   const source=voice&&cast?.mouth?cast.mouth.getWorldPosition(V()):
     lift?point.clone().setY(Math.max(0,point.y-1.32)):
     f.hero.p.clone().addScaledVector(f.dir,.45).add(V(0,1.05,0))
   const [sx,sy]=project(source),span=Math.hypot(x-sx,y-sy)
   c.save();c.translate(sx,sy);c.rotate(Math.atan2(y-sy,x-sx))
   for(let i=-5;i<6;i++){
     const h=u*(voice?.018:.013)*i,k=rnd(i+8)
     const peak=span*(.48+.35*k)
     shape(black,[span*.032,0,peak,h,span,.6*h,peak,h+u*(.004+k*.01)])
   }
   if(voice)for(let i=1;i<5;i++){
     const r=Math.min(span*.31,u*.158)*i/4
     c.beginPath();c.strokeStyle=black;c.lineWidth=u*.005
     c.ellipse(span*i*.2,0,.29*r,r,0,0,TAU);c.stroke()
   }
   c.restore()
 }
 if(time<.1){
   c.save();c.translate(x,y)
   const flare=1-ease(.025,.53,t),edge=(.13+.47*flare+.22*ease(-.35,-.09,time))*(1-ease(0,.1,time))
   for(let i=0;i<99;i++){
     c.rotate(2.4)
     const len=(w+h),gap=u*(.31+.42*rnd(i+33)-flare*.135+.045*Math.sin(i+t*5))
     c.globalAlpha=edge*(.3+rnd(i)*.7)
     shape(print?(i%3?black:'#fff'):i%5?i%2?'#fcf9e5':black:col,[gap,0,len,-u*(.012+rnd(i)*.12),len,.012*u])
   }
   c.globalAlpha=.9*flare
   for(let i=0;i<34;i++){
     c.rotate(2.37)
     const r=u*(.04+t*(.84+.85*rnd(i)))
     const size=u*(.01+rnd(i+9)*.025)*(1-.6*t)
     shape(i%4?(print?black:col):'#ffffff',[r,0,r+size,size*.36,r+size*(2+rnd(i)*4),0,r+size,-size*.42])
   }
   c.restore()
 }
 if(time>=0&&time<1.07){
   const settle=ease(0,.157,time),leave=ease(.78,1.07,time),punch=1-settle
   const alpha=1-leave
   const fs=Math.min(h*(special?.232:.286),w*(special?.183:.346))
   c.save()
   c.globalAlpha=alpha*.29;c.fillStyle='#06051e';c.fillRect(0,0,w,h)
   c.translate(w*(.5+leave*.74),h*(special?.522:.5))
   c.rotate(-.09+.025*leave)
   c.transform(1,0,-.158,1,0,0)
   const scale=fs*(1+.46*punch+.08*leave)
   c.scale(scale,scale)
   c.globalAlpha=alpha
   const text=special?'SUPER K.O.':'K.O.!'
   c.font='100px Anton'
   const half=c.measureText(text).width/200
   // Ragged dry-brush strokes behind the letterforms.
   for(let i=0;i<52;i++){
     const a=rnd(i+1),b=rnd(i+40),z=rnd(i+77)
     const y=(a-.5)*1.07,dy=.012+.094*z
     const left=-half-.03-b*b*.83,right=half+.1+rnd(i+51)**3*.92
     shape(i%11?black:i%22?col:rim,[left,y,.29,y-dy,right,y-.035,half*.7,y+dy,-half*.76,y+dy*.8])
   }
   shape(black,[-half-.11,-.48,half+.15,-.49,half+.1,.52,-half-.14,.55])
   for(let i=0;i<31;i++){
     let s=i%2?1:-1,dx=s*(half+.16+.74*rnd(i+24)+time*.37)
     const dy=(rnd(i+55)-.5)*1.85
     c.fillStyle=i%3?black:col
     c.beginPath();c.arc(dx,dy,.009+.055*rnd(i+9)**2,0,TAU);c.fill()
   }
   c.save()
   c.scale(.01,.01);c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
   c.strokeStyle=black;c.lineWidth=13;c.strokeText(text,0,0)
   c.fillStyle=rim;c.fillText(text,0,6)
   c.fillStyle=black;c.fillText(text,0,3)
   const fill=c.createLinearGradient(0,-48,0,47)
   fill.addColorStop(0,'#fff');fill.addColorStop(.41,'#fff')
   fill.addColorStop(.44,special?'#fff196':'#ffe341')
   fill.addColorStop(.99,col)
   c.fillStyle=fill;c.fillText(text,0,-1.5)
   if(special){
     const title=move.toUpperCase()
     c.font='25px Heavy'
     const width=c.measureText(title).width/2+14
     c.translate(0,-68)
     c.fillStyle=black;c.fillRect(-width-4,-18,2*width+8,36)
     c.fillStyle=rim;c.fillRect(-width,-14,2*width,28)
     c.fillStyle=black;c.fillText(title,0,0)
     for(const d of [-1,1])for(let i=0;i<3;i++){
       const off=d*(width+10+8*i)
       c.fillStyle=black;c.fillRect(off-4,-17,8,34)
       c.fillStyle=col;c.fillRect(off-2,-14,4,28)
     }
   }
   c.restore()
   c.restore()
 }
 c.restore()
}
