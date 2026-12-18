import {venues} from './venues.js'
// Fight typography is drawn in screen space over the live 3D camera.
// The same timing works at 30 Hz and during hit stop.
const clamp=t=>Math.max(0,Math.min(t,1))
const labels={
 counter:['COUNTER HIT','#ff5238'],
 evade:['SIDESTEP','#4becff'],
 clash:['CLASH','#fff9db'],
 punish:['PUNISH','#ffc116'],
 splat:['WALL HIT','#ffab23'],
 parry:['PARRY','#74f6ff'],
 break:['COMBO BREAK','#79dfff'],
 switch:['SIDE SWITCH','#58ffbb'],
 escape:['ESCAPE','#51ffc7'],
 throw:['THROW','#ffaa52'],
 carry:['CARRY!','#ff792a'],
 armour:['ARMOUR','#ffc932'],
 bounce:['SLAM!','#ffac31'],
 reup:['RE-UP!','#ff5961'],
 relaunch:['RELAUNCH','#ffdd4d']
}
function pane(c,tint,x,y,w,h){
 c.beginPath()
 c.moveTo(x-h*.18,y+h)
 c.lineTo(x+h*.06,y)
 c.lineTo(x+w+h*.18,y)
 c.lineTo(x+w-h*.06,y+h)
 c.closePath();c.fillStyle=tint;c.fill()
}
function stripe(c,color,side,edge,y,span,thickness){
 c.beginPath()
 c.moveTo(side*edge,y-thickness)
 c.lineTo(side*(edge+span),y)
 c.lineTo(side*edge,y+thickness)
 c.fillStyle=color;c.fill()
}
function word(c,title,warm,shade,outlined=false){
 c.save()
 c.transform(1,0,-.16,1,0,0)
 c.lineJoin='round'
 const fill=c.createLinearGradient(0,-46,0,43)
 fill.addColorStop(0,'#fff')
 fill.addColorStop(.44,outlined?'#ffefb0':'#e7f7ff')
 fill.addColorStop(.47,warm)
 fill.addColorStop(1,shade)
 c.strokeStyle='#09091a';c.lineWidth=11
 c.strokeText(title,1,4)
 c.fillStyle=shade;c.fillText(title,0,4)
 c.strokeStyle='#251622';c.lineWidth=7;c.strokeText(title,0,-2)
 c.strokeStyle='#fff6cb';c.lineWidth=2;c.strokeText(title,0,-2)
 c.fillStyle=fill;c.fillText(title,0,-2)
 c.restore()
}
function flare(c,w,t,color){
 const x=(t-.5)*w
 const light=c.createRadialGradient(x,0,0,x,0,55)
 light.addColorStop(0,'#fff');light.addColorStop(.17,color)
 light.addColorStop(1,color+'00')
 c.globalCompositeOperation='lighter'
 c.fillStyle=light;c.fillRect(x-56,-56,112,112)
 for(const side of [-1,1])stripe(c,'#fff9',side,side*x,0,170,1.3)
 c.globalCompositeOperation='source-over'
}
export function startCard(c,g,w,h){
 const live=g.state==='live'
 if(!live&&g.state!=='intro'||g.super||g.finisher||live&&g.age>=.49)return
 const show=g.playback,training=g.training&&!show
 const t=live?g.age/.49:g.age/(g.training?.68:1.4)
 const last=g.wins[0]===1&&g.wins[1]===1
 const ready=!live&&!g.training&&t>.65
 const title=live?'FIGHT':show?'BRIXTON':training?'TRAINING':ready?'READY':last?'FINAL ROUND':'ROUND '+g.round
 const pos=live||g.training?t:ready?(t-.65)/.35:t/.65
 const glow=live?'#ff7629':ready?'#ffcd05':'#55dcff'
 const fade=clamp(pos*12)*clamp((1-pos)*6)
 const slide=(1-clamp(pos*5))**3
 c.save()
 c.textAlign='center';c.textBaseline='middle'
 c.font='100px Anton'
 const half=c.measureText(title).width/2
 const scale=Math.min(h*(live?.233:.179),w*.87/(2*half+24)*100)/100
 c.globalAlpha=fade
 c.translate(w*.5,h*(live?.49:.5))
 const zoom=live?1+.32*slide+.13*t:1-.12*slide+.047*pos
 c.scale(scale*zoom,scale*zoom)
 c.rotate(live?-.043:-.022)
 // Two crossing needles and a waveform follow the beat into the first frame.
 const span=w/scale
 for(const side of [-1,1]){
   const edge=half+13
   const tone=live?'#ff9127':side<0?'#37dfff':'#ff4062'
   stripe(c,'#0c0b20cd',side,edge-12,0,span,7)
   stripe(c,tone,side,edge-15,-3,span,3.7)
   stripe(c,'#fffdf5',side,edge-15,-4,span*.88,1.2)
   for(let j=0;j<16;j++){
     const x=side*(edge+4+j*6)
     const level=3+(1-j/16)*(7+11*Math.sin(10*pos-j*.92)**2)
     c.fillStyle=j%4===0?'#fff':tone
     c.fillRect(x-1,-level-1,2,2*level+2)
   }
 }
 c.translate(slide*(live?-30:66),0)
 word(c,title,live?'#ffcf14':ready?'#ffe456':'#c2ddf5',live?'#ff410c':ready?'#ff9a00':'#729bc4',live)
 if(!live&&!ready){
   c.font='15px Heavy'
   const place=venues[g.venue??0]
   const desc=show?'SOUTH LONDON':training||g.round===1?place.name.toUpperCase()+'   /   '+place.code:last?'LAST ONE STANDING':'MATCH POINT'
   const r=c.measureText(desc).width*.5+11
   pane(c,'#09081d',-r,51,2*r,22)
   c.fillStyle='#ffe632';c.fillText(desc,0,62)
 }
 c.translate(0,live?19:-28)
 flare(c,2*half+52,clamp(pos*1.38),glow)
 c.restore()
}
export function feedback(c,g,w,h){
 const message=g.notice
 if(g.state!=='live'||!message||g.finisher||g.super)return
 const {hero,age,type}=message
 if(!labels[type])return
 const [title,accent]=labels[type]
 const small=w<h,other=hero!==g.pair[0],sign=other?-1:1
 const offset=1-clamp(age/.123)
 const size=Math.min(h/670,w/1120)*(small?1.69:1)
 c.save()
 c.translate(type==='clash'?w*.5:other?w*.953:w*.047,h*(small?.324:type==='clash'?.256:.485)-age*.037*h)
 c.scale(size,size);c.rotate(-.063)
 c.translate(-sign*42*offset**2,0)
 c.globalAlpha=clamp((.78-age)*5)
 c.font='39px Heavy';c.textAlign='center';c.textBaseline='middle'
 const width=c.measureText(title).width+31
 const start=type==='clash'?-width*.5:other?-width:0
 pane(c,accent,start-4,-19,width+8,45)
 pane(c,'#070619',start,-24,width+10,45)
 c.transform(1,0,-.16,1,0,0)
 c.fillStyle=accent;c.fillText(title,start+width/2+5,-2)
 c.restore()
}
export function encoreTitle(c,s,w,h){
 if(!s.encore||s.t>=1.92)return
 const glow=clamp((s.elapsed-.12)*11)*clamp((1.92-s.t)*4)
 const size=Math.min(h/660,w/780)
 c.save()
 c.translate(w*.5,h*.133)
 c.scale(size,size)
 c.rotate(-.045);c.globalAlpha=glow
 c.textAlign='center';c.textBaseline='middle';c.font='39px Anton'
 for(const side of [-1,1]){
   stripe(c,'#ff2249',side,80,0,260,8)
   stripe(c,'#fff',side,84,-1,170,1.5)
 }
 pane(c,'#08081a',-89,-26,178,55)
 pane(c,'#dc0039',-84,-22,168,46)
 c.transform(1,0,-.14,1,0,0)
 c.fillStyle='#fff';c.fillText('E N C O R E',1,0)
 c.restore()
}
