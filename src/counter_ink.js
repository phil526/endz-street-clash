// Defence prompts share the combat clock, including a buffered sidestep and
// the brief slow beat after a miss. A cast only prompts the human defender.
const clamp=x=>Math.min(1,Math.max(0,x))
const noise=n=>{const x=Math.sin(39.141*n+3.22)*9243.39;return x-Math.floor(x)}
const dark='#09071a',blue='#55f7ff',gold='#ffdb19'
const input=()=>document.querySelector('#stage')?.classList.contains('pad')?'pad':
  matchMedia('(pointer:coarse),(max-width:780px)').matches?'touch':'keys'
function poly(c,col,...pts){
 c.beginPath()
 for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1])
 c.closePath();c.fillStyle=col;c.fill()
}
function strip(c,caption,color,detail,progress=1){
 c.save()
 c.transform(1,0,-.145,1,0,0)
 c.font='28px Heavy'
 c.textAlign='center';c.textBaseline='middle'
 const a=c.measureText(caption).width+31,b=c.measureText(detail).width+33
 const half=(a+b)/2
 for(const side of [-1,1]){
   poly(c,dark,side*(half-7),-12,side*(half+93),0,side*(half-8),18)
   poly(c,color,side*(half-4),-6,side*(half+79),0,side*(half-4),3)
 }
 c.fillStyle=dark;c.fillRect(-half-4,-25,2*half+8,53)
 c.fillStyle=color;c.fillRect(-half,-21,a,41)
 c.fillStyle=dark;c.fillText(caption,-half+a*.5,0)
 c.fillStyle='#fff';c.fillText(detail,half-b*.5,0)
 c.fillStyle='#35405d';c.fillRect(-half,22,half*2,4)
 c.fillStyle=color;c.fillRect(-half*progress,22,half*2*progress,4)
 c.restore()
}
export function dodgeCue(c,g,w,h){
 const s=g.super
 if(!s?.line||s.target!==g.pair[0]||g.finisher)return
 const {open,close,buffer}=s.line,time=s.elapsed,ready=open-buffer
 if(time<.22||time>=close&&!s.dodge)return
 const device=input(),scale=Math.min(h/588,w/508)
 const accepting=time>=ready,enter=clamp((time-.22)/.13)
 c.save()
 c.translate(w*.5,h*.133-(1-enter)**2*57*scale);c.scale(scale,scale)
 c.globalAlpha=enter
 if(s.dodge)strip(c,'DODGED',blue,'GET READY')
 else if(s.guard)strip(c,'GUARD',gold,'DAMAGE REDUCED')
 else{
   const keys=device==='pad'?'UP / DOWN  +  B':device==='touch'?'UP / DOWN  +  DASH':'W / S  +  SHIFT'
   strip(c,accepting?'DODGE NOW':'INCOMING',accepting?blue:gold,keys,
     accepting?clamp((close-time)/(close-ready)):clamp((time-.22)/(ready-.22)))
 }
 c.restore()
}
export function punishCue(c,g,w,h){
 const {hero,age}=g.notice,attacking=hero===g.pair[0]
 const device=input(),scale=Math.min(h/628,w/550)
 const move=device==='pad'?'X  OR  Y':device==='touch'?'PUNCH OR KICK':'J  OR  K'
 c.save()
 c.translate(w*.5,h*(h>w?.29:.254));c.scale(scale,scale)
 c.globalAlpha=clamp((.52-age)*9)
 strip(c,attacking?'PUNISH':'MISSED',attacking?blue:'#ff5d47',attacking?move:'RUSH',clamp(1-age/.52))
 c.restore()
}

// The collision is a single held spreading fracture. Keep a clear band
// through both faces and let coloured shards trail the physical rebound.
export function drawClash(c,lock,project){
 const {point,t,hold,duration}=lock
 const {width:w,height:h}=c.canvas,u=Math.min(w,h)
 const [x,y]=project(point),expand=1-(1-clamp(t/hold))**3
 const recoil=clamp((t-hold)/(duration-hold)),fade=1-recoil**2
 const sx=Math.min(w/770,h/570)
 c.save()
 const shade=c.createRadialGradient(x,y,u*.15,x,y,Math.max(w,h)*.6)
 shade.addColorStop(0,'#080f2500');shade.addColorStop(1,'#09031bd8')
 c.globalAlpha=.92*fade;c.fillStyle=shade;c.fillRect(0,0,w,h)
 c.translate(x,y)
 for(let j=0;j<84;j++){
   c.rotate(2.4)
   c.globalAlpha=fade*(.2+.62*noise(j))
   const start=u*(.36+noise(j+7)*.57+.15*recoil-.09*expand),end=w+h
   poly(c,j%4===0?gold:j%2?'#fff':dark,start,0,end,-u*(.053+.06*noise(j+11)),end,u*.011)
 }
 c.rotate(-2.4*84)
 // Two offset ink cuts slash across the locked wrists on contact.
 for(let j=0;j<2;j++){
   c.save();c.rotate((j?.88:-.97)+.058*expand)
   const span=u*(.38+.21*expand),thick=u*(.013+.018*(1-expand))*fade
   c.globalAlpha=fade
   poly(c,dark,-span,0,-u*.09,thick*1.6,span,-thick*.22,u*.063,-thick*1.66)
   poly(c,j?gold:blue,-span,0,-u*.09,thick,span,0,u*.063,-thick)
   poly(c,'#fff',-span*.63,0,0,thick*.52,span*.88,0,0,-thick*.52)
   c.restore()
 }
 for(let i=0;i<47;i++){
   c.rotate(2.4)
   const a=noise(51+i),b=noise(i)
   const r=u*(.038+(.33*expand+.29*recoil)*a)
   const length=u*(.012+.068*b)*(1-.57*expand),wd=length*(.15+.21*a)
   c.globalAlpha=fade*(.41+.59*b)
   poly(c,i%4===0?dark:i%3===0?blue:gold,r,0,r+length*.55,wd,r+length,0,r+length*.46,-wd)
   poly(c,'#fff',r,0,r+length*.44,.37*wd,r+length,0)
 }
 c.restore()
 c.save();c.translate(x,y)
 c.globalAlpha=fade
 const size=u*(.035+.057*(1-expand))
 c.fillStyle='#fff'
 c.beginPath()
 for(let i=0;i<20;i++){
   const a=i*Math.PI/10,r=size*(i%2?1+noise(i):.48)
   c.lineTo(r*Math.cos(a),r*Math.sin(a))
 }
 c.fill()
 c.restore()

 c.save()
 const scale=sx*(1+.31*(1-expand)+.1*recoil)
 c.globalAlpha=fade
 c.translate(w*.5,h*(h>w?.307:.75)+u*.062*recoil)
 c.rotate(-.098);c.scale(scale,scale)
 c.font='70px Brush';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 const half=c.measureText('CLASH').width*.5
 for(let i=0;i<22;i++){
   const top=noise(i)*67-32,extra=noise(i+37)**2*110
   poly(c,i%8===0?gold:dark,-half-extra,top,-half*.47,top-11,half+noise(i+11)*97,top,half*.48,top+9)
 }
 c.strokeStyle=dark;c.lineWidth=14;c.strokeText('CLASH',0,0)
 c.fillStyle='#e87a11';c.fillText('CLASH',1,4)
 const fill=c.createLinearGradient(0,-23,0,26)
 fill.addColorStop(0,'#fff');fill.addColorStop(.46,'#fff8bd');fill.addColorStop(.5,gold);fill.addColorStop(1,'#ffad0b')
 c.fillStyle=fill;c.fillText('CLASH',0,0)
 c.restore()
}
