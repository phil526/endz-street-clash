import {drawClash,dodgeCue,punishCue} from './counter_ink.js'
import {Vector3} from 'three'
import {drawFinish} from './knockout.js'
import {eyeCut} from './beats.js'
import {specialFor} from './moves.js'
import {names} from './battle.js'
import {styles} from './combos.js'
import {startCard,feedback,encoreTitle} from './ringside.js'
const TAU=2*Math.PI,clamp=x=>Math.min(1,Math.max(x,0)),rng=i=>{let n=Math.sin(97*i+22.53)*41382.32;return n-Math.floor(n)}
export function createInk(canvas,camera,art){
 const c=canvas.getContext('2d'),vec=new Vector3()
 let w,h,u
 const project=v=>{vec.copy(v).project(camera);return [(vec.x*.5+.5)*w,(-vec.y*.5+.5)*h]}
 function solid(color,alpha=1){c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(0,0,w,h);c.globalAlpha=1}
 function poly(col,...pts){c.beginPath();c.fillStyle=col;for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);c.fill()}
 function impact(p){
   const [x,y]=project(p.p),q=p.t/p.life,d=1-q
   c.save();c.translate(x,y)
   const unit=u*p.scale*(p.kind==='hit'?.82:1)
   if(p.kind==='dust'){
     c.fillStyle=p.color
     for(let i=0;i<10;i++){
       let r=rng(i+p.seed),l=(.18+r)*unit*.034
       c.globalAlpha=d*.58;c.beginPath()
       c.ellipse((rng(i*.75+p.seed)-.5)*(q+.44)*unit*.48,-r*q*unit*.12,l*(.4+q),l*(.4+q)*.63,0,0,TAU)
       c.fill()
     }
   }else if(p.kind==='dash'){
     for(let j=0;j<12;j++){
       const size=rng(j+p.seed)*unit*.25
       c.globalAlpha=.76*d
       const off=(rng(j+3)-.5)*unit*.42
       poly(j%3?'#fff':p.color,-size,off,.6*size,off-unit*.006,size,off)
     }
   }else{
     c.globalCompositeOperation='lighter'
     const r=unit*(.17+q*.19),grad=c.createRadialGradient(0,0,0,0,0,r)
     grad.addColorStop(0,'#fff');grad.addColorStop(.26,p.color+'af');grad.addColorStop(1,p.color+'00')
     c.globalAlpha=d*d;c.fillStyle=grad;c.fillRect(-r,-r,r*2,r*2)
     c.globalCompositeOperation='source-over'
     c.rotate(.4+rng(p.seed)*2)
     c.beginPath();c.arc(0,0,(.08+.19*q)*unit,0,TAU)
     c.lineWidth=.009*unit*d;c.strokeStyle=p.color;c.stroke()
     if(p.kind==='guard') {
       c.lineWidth=unit*.007;c.strokeStyle='#eaffff';c.beginPath();c.ellipse(0,0,unit*.07,unit*.186,.16,0,TAU);c.stroke()
     }
     for(let i=0;i<16;i++){
       c.rotate(2.37)
       let l=unit*(.11+.24*rng(i+p.seed))*(.72+q)
       let breadth=unit*d*(i%3?.006:.017)
       let a=l*(.06+q*.92)
       c.globalAlpha=d
       poly(p.color,a,0,.4*l+a*.6,breadth,l,0,.3*l+a*.7,-breadth)
       poly('#fff',a,0,.4*l+a*.6,breadth*.4,l*.94,0,.3*l+a*.7,-breadth*.4)
     }
   }
   c.restore()
 }
 function speed(s,tint,alpha){
   c.save();c.translate(w*.5,h*.5)
   for(let j=0;j<110;j++){
     const r=rng(j),k=rng(j+Math.floor(s*18)*104)
     c.rotate(.731)
     c.globalAlpha=(.28+.68*r)*alpha
     poly(j%5?'#fffb':tint,u*(.29+.63*k),0,w+h,-u*(.004+.024*r),w+h,.005*u)
   }
   c.restore()
 }
 // Keep the strobe local to the point of defence. During a side switch
 // the corresponding ink follows the arc of the foot along the road.
 function defence(g){
   const n=g.notice,attacker=g.pair.find(f=>f.act==='crossstep')
   if(attacker?.path){
     const {centre,angle,vector,radius,end}=attacker.path
     const phase=clamp(attacker.phase/.94),tip=phase*phase*(3-2*phase)
     const colour=styles[attacker.id].color
     const at=new Vector3()
     c.save()
     c.globalAlpha=.73*Math.sin(Math.PI*phase)
     for(let j=0;j<2;j++){
       c.lineWidth=u*(j?.003:.009)
       c.strokeStyle=j?'white':colour
       c.beginPath()
       for(let i=0;i<=26;i++){
         const q=tip*i/26,sn=Math.sin(q*angle),cs=Math.cos(q*angle)
         const r=radius+(end-radius)*q+j*.064
         at.set((vector.x*cs+vector.z*sn)*r,.022,(vector.z*cs-vector.x*sn)*r).add(centre)
         const [x,y]=project(at)
         c.lineTo(x,y)
       }
       c.stroke()
     }
     c.restore()
   }
   if(!n?.hero||n.age>.31||!['parry','switch','counter'].includes(n.type))return
   const other=g.pair[n.hero===g.pair[0]?1:0],k=n.age/.31
   const flip=n.type==='switch',parry=n.type==='parry'
   const col=flip?'#65ffc3':parry?'#70edff':'#ff6e45'
   const p=n.hero.p.clone().lerp(other.p,.48)
   p.y+=1.27
   const [x,y]=project(p)
   const power=(1-k)**2
   c.save()
   c.translate(x,y)
   if(!flip){
     c.rotate(parry?-.23:.27)
     const span=u*(parry?.39:.255)*(1+.31*k)
     c.globalAlpha=.78*power
     for(let j=0;j<2;j++){
       const r=j?span*.81:span,h=(j?.005:.018)*u
       poly(j?'#fff':col,-r,0,0,-h,r,0,0,h)
     }
   }
   // Two narrow fans of perspective lines frame the reaction. Leave the
   // middle clear for limbs, the edge labels and the touch controls.
   c.globalAlpha=.52*power
   for(let j=0;j<18;j++){
     const edge=j%2?w-x:-x,y1=h*(.28+rng(43+j)*.47)-y
     const len=.69+.18*rng(j+3)
     poly(j%4?col:'#fff',edge,y1,edge*len,y1*len,edge,y1+u*.009)
   }
   c.restore()
 }
 // Punch in a letter on each consonant. Captions follow the same audio clock
 // as the pressure fronts, even with the game's sound muted.
 function shout(time){
   const last=time>=2.55,second=time>=1.27
   const at=time>=3.42?3.42:time>=3.18?3.18:time>=2.95?2.95:last?2.55:second?1.27:.11
   const end=last?4.09:second?2.25:1.08
   if(time<at||time>=end)return
   const word=last?(time>=3.42?'DIRT-T-T-Y!':time>=3.18?'DIRT-T-T':time>=2.95?'DIRT-T':'DIRT'):'OOOOH!'
   const accent=second&&!last?'#ffd22a':'#1df6fa',shadow='#08081b'
   const punch=1-clamp((time-at)/.135),fade=clamp((end-time)/.18)
   const size=u*(time>=3.42?.157:last?.126:second?.137:.124)
   c.save()
   c.translate(w*(last||w<h?.5:second?.32:.68),h*(w<h?.736:.804))
   c.rotate(second&&!last?.05:-.073)
   c.globalAlpha=fade
   c.transform(1,0,-.18,1,0,0)
   c.font='100px Anton';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
   const r=c.measureText(word).width/2+9
   const scale=Math.min(w*.42/r,size*(1+.19*punch**2)/100)
   c.scale(scale,scale)
   for(let i=0;i<12;i++){
     const sign=i%2?1:-1,x=sign*r,y=rng(i+6)*88-44
     poly(i%3?shadow:accent,x*.65,y,x+sign*(30+79*rng(i)),y-10,x*.81,y+12)
   }
   c.lineWidth=15;c.strokeStyle=shadow;c.strokeText(word,0,4)
   c.fillStyle=accent;c.fillText(word,0,6)
   c.lineWidth=7;c.strokeText(word,0,-1)
   const fill=c.createLinearGradient(0,-43,0,47)
   fill.addColorStop(0,'#fff');fill.addColorStop(.52,'#fff');fill.addColorStop(1,accent)
   c.fillStyle=fill;c.fillText(word,0,-3)
   c.restore()
 }
 function cinematic(s){
   const {t,type,f:a}=s,sonic=type==='sonic',col='#'+s.color.toString(16).padStart(6,'0')
   if(t<1.15&&!sonic&&(!s.line||s.elapsed<.7)){
     const fade=clamp(t*6)*clamp((s.line ? .7-s.elapsed : 1.15-t)*12)
     c.save()
     c.translate(0,h*.04);poly('#09091a',0,-h*.05,w,-h*.05,w,-h*.018,0,h*.021);poly(col,0,h*.026,w,-h*.018,0,h*.021)
     c.restore()
     if(t>.1){
       const q=clamp((t-.1)*5)
       c.save();c.translate(w*(.5-(1-q)*.8),h*.775);c.rotate(-.042);c.globalAlpha=fade
       poly('#070619e0',-w*.55,-u*.039,w*.55,-u*.071,w*.55,u*.022,-w*.55,u*.064)
       poly(col,w*.55,u*.04,-w*.55,u*.071,w*.55,u*.027)
       poly(col,-w*.55,-u*.06,-w*.55,-u*.042,w*.46,-u*.077)
       const fs=Math.min(.125*u,w*.159)
       c.transform(1,0,-.2,1,0,0)
       c.textAlign='center';c.textBaseline='middle';c.font=fs+'px Anton'
       c.strokeStyle='#060417';c.lineJoin='round';c.lineWidth=.11*fs
       const word=s.move.name.toUpperCase()
       c.scale(Math.min(1,w*.86/c.measureText(word).width),1)
       c.strokeText(word,0,0);c.fillStyle=col;c.fillText(word,0,fs*.044)
       const grad=c.createLinearGradient(0,-fs*.4,0,fs*.46)
       grad.addColorStop(0,'#fff');grad.addColorStop(.49,'#fff');grad.addColorStop(1,col)
       c.fillStyle=grad;c.fillText(word,0,-fs*.025)
       c.restore()
     }
   }
   if(!s.line&&!sonic&&t>1.1&&t<1.31)solid('#fff',.22*(1-Math.abs(t-1.18)/.13))
   if(!s.dodge&&t>1.18&&t<2.4){
     // Narrow the field of light before the final note, then release.
     const pause=clamp((t-1.71)/.13)*(1-clamp((t-1.88)/.07))
     if(pause){
       const shade=c.createRadialGradient(w*.5,h*.5,u*.077,w*.5,h*.5,Math.max(w,h)*.56)
       shade.addColorStop(0,'#05062200');shade.addColorStop(1,'#06031fb3')
       solid(shade,pause)
     }
     speed(t,col,(.45+.19*clamp((t-1.92)*21))*(1-pause)*clamp((2.4-t)*3))
   }
   if(t>=1.95&&t<2.08)solid('#fff',.22*clamp(1-(t-1.95)/.13))
   if(sonic)shout(s.elapsed)
   const k=s.line?(s.elapsed-.36)/.31:eyeCut(s)
   if(k>0&&k<1){
       const open=clamp(Math.min(k,1-k)*6)
       c.save()
       c.translate(w*.5,h*(type==='fall'?.38:.479));c.rotate(type==='rush'?.08:-.105)
       c.scale(1,open)
       const offset=w*.64
       c.fillStyle='#090817';c.fillRect(-offset,-.15*u,offset*2,.30*u)
       poly(col,-offset,u*.16,-offset,u*.15,offset,u*.15)
       poly(col,offset,-u*.16,-offset,-u*.15,offset,-u*.15)
       c.beginPath();c.rect(-offset,-.139*u,offset*2,.278*u);c.clip()
       c.fillStyle=col;c.fillRect(-offset,-u*.15,offset*2,u*.3)
       art.cutIn(c,a.id,offset,k,u)
       for(let j=0;j<46;j++){
         const side=j%2?1:-1,edge=side*offset,y=(rng(j)-.5)*u*.29
         poly(j%3?'#101020':'#fff',edge,y,edge*(.14+.7*rng(j+9)),y+u*.004,edge,y+u*(.003+rng(j+1)*.008))
       }
       c.restore()
     }

 }
 function winner(g){
   const id=g.pair[g.winner].id,accent=styles[id].color
   const age=g.finisher?g.finisher.elapsed-g.finisher.titleAt-1:g.age-.65
   if(age<0)return
   const enter=1-(1-clamp(age/.23))**3,phone=w<h
   const dark='#09081b'
   c.save()
   c.translate(w*(phone?.1:.047)-w*(1-enter),h*(phone?.804:.81))
   c.rotate(-.063)
   const scale=Math.min(u/550,w/675)
   c.scale(scale,scale)
   c.transform(1,0,-.12,1,0,0)
   const title=names[id]
   c.font='56px Anton';c.textAlign='left';c.textBaseline='middle'
   const width=Math.max(160,c.measureText(title).width+31)
   // Ink brush nameplate and a pulsing spectrum, clear of the winning gesture.
   for(let j=0;j<18;j++){
     const y=rng(j)*66-33
     poly(j%4?dark:accent,-170,y-7,width+rng(j+3)*63,y,-60,y+9)
   }
   poly(dark,-210,-36,width+5,-36,width-1,32,-210,36)
   poly(accent,-210,39,width+37,34,width-11,43,-210,45)
   c.fillStyle=accent;c.fillText(title,3,5)
   c.fillStyle='#fff';c.fillText(title,1,1)
   const label=g.finisher?'MATCH WINNER':'ROUND '+g.round+' WINNER'
   c.font='22px Heavy'
   const tab=c.measureText(label).width+20
   poly(accent,-210,-67,tab,-67,tab,-37,-210,-37)
   c.fillStyle=dark;c.fillText(label,3,-51)
   for(let i=0;i<12;i++){
     const bar=4+((Math.sin(18*age+i*.82+id)+1)*8+9*rng(i+id))*enter
     c.fillStyle=dark;c.fillRect(tab+6+i*7,-38,7,-bar-4)
     c.fillStyle=accent;c.fillRect(tab+7+i*7,-39,4,-bar)
   }
   c.restore()
 }
 return function draw(g,actors){
   w=canvas.width;h=canvas.height;u=Math.min(w,h)
   c.clearRect(0,0,w,h)
   if(!g.super&&!g.lock)for(let f of g.pair){
     if(!f.attack||f.phase<.24||f.phase>.71)continue
     const rig=actors.get(f.id)
     const tip=f.act==='kick'?rig.footR:f.act==='punch'?rig.handL:rig.handR
     const point=tip.getWorldPosition(new Vector3())
     const [x,y]=project(point),[x0,y0]=project(f.p.clone().add(new Vector3(0,f.act==='kick'?.89:1.34,0)))
     c.save();c.translate(x,y)
     c.globalAlpha=clamp((.71-f.phase)*3)*(f.attack.link?.36:.74)
     c.rotate(Math.atan2(y-y0,x-x0));const l=Math.hypot(x-x0,y-y0)
     for(let i=0;i<5;i++){
       let off=(i-2)*u*.014
       poly(i%2?'#fff':styles[f.id].color,-.07*l,off,-l*(.5+.25*rng(i)),off-.045*l,-.4*l,off+.01*u)
     }
     c.restore()
   }
   if(!g.super&&!g.finisher&&g.state==='live')defence(g)
   for(let p of g.particles){
     if(g.super?.dodge||g.finisher?.special&&p.kind!=='dust')continue
     if(!g.super&&p.kind!=='dust'&&p.kind!=='dash')continue
     impact(p)
   }
   if(g.finisher){
     const f=g.finisher
     drawFinish(c,f,specialFor(f.hero.id,f.type)?.name,project,g.super)
     if(g.finisher.type==='sonic'&&g.finisher.elapsed>=.154)shout(3.42+g.finisher.elapsed)
   }
   else if(g.super){cinematic(g.super);encoreTitle(c,g.super,w,h)}
   else if(g.pair.some(f=>f.act==='dash'||f.act==='pursue'))speed(g.time,'#ffd526',.39)
   else if(g.focus&&g.focus.age<.4)speed(g.time,'#fff6df',.44*(1-g.focus.age/.4))
   else if(g.state==='outro'&&g.age<.36)speed(g.time,'#ffce05',clamp(1-3*g.age))
   startCard(c,g,w,h)
   if(g.lock)drawClash(c,g.lock,project)
   else if(g.super?.line)dodgeCue(c,g,w,h)
   else if(g.notice?.rush&&g.notice.type==='evade'&&g.state==='live'&&!g.finisher)punishCue(c,g,w,h)
   else if(g.notice?.type!=='clash')feedback(c,g,w,h)
   if(g.state==='outro'&&g.winner>=0)winner(g)
 }
}
