// Xbox names for the browser's standard Gamepad layout. Poll on each
// animation frame, before physics subdivides the frame into combat steps.
const buttons=['A','B','X','Y','LB','RB','LT','RT','View','Menu',null,null,'Up','Down','Left','Right']
export const bindings={B:'dash',A:'jump',X:'light',Y:'heavy',LB:'rush',RB:'fall',RT:'crossfire'}
export const powerLabels={rush:'LB',fall:'RB',crossfire:'RT'}
const supported=p=>p&&p.connected!==false&&p.buttons?.length>=16&&
 (p.mapping==='standard'||!p.mapping&&/Xbox|XInput|045e/i.test(p.id))

function down(button,held){
 // Some implementations report triggers as an analogue value before
 // setting pressed. Separate press/release thresholds prevent chatter.
 const value=typeof button==='number'?button:button?.value
 return !!button?.pressed||value>=(held ? .25 : .5)
}
function movement(p,held){
 const dx=Number(held.has('Right'))-Number(held.has('Left'))
 const dy=Number(held.has('Down'))-Number(held.has('Up'))
 if(dx||dy)return [dx,dy]
 const x=p.axes?.[0]||0,y=p.axes?.[1]||0
 const length=Math.hypot(x,y)
 // Radial dead zone keeps a worn stick still without flattening diagonals.
 if(length<=.19||!Number.isFinite(length))return [0,0]
 const gain=Math.min(1,(length-.19)/.77)/length
 return [x*gain,y*gain]
}

export function createController(){
 let pad=null,held=new Set(),next=new Set(),direction='',repeatAt=0
 let lastScreen='',muted=false,wasMoving=false
 const pressed=new Set()
 const state={x:0,y:0,guard:false,pressed,nav:'',active:false,lost:false}
 function clear(){
   state.x=state.y=0;state.guard=false;direction='';wasMoving=false
   pressed.clear();held.clear()
 }
 function disconnect(index){
   if(!pad||pad.index!==index)return false
   stop();pad=null;clear()
   return true
 }
 function suspend(){
   stop();clear()
   // Re-sample after focus returns, suppressing clicks until release.
   muted=true
 }
 function poll(pads,now,screen){
   state.active=state.lost=false;state.nav='';pressed.clear()
   let current=null
   for(const p of pads){
     if(!supported(p))continue
     // Only take a slot when it's actually used. An unused controller
     // at index 0 must not prevent an Xbox pad at another index playing.
     const take=pad?p.index===pad.index&&p.id===pad.id:
       p.buttons.some(b=>down(b,false))||Math.hypot(p.axes?.[0]||0,p.axes?.[1]||0)>.27
     if(take){current=p;break}
   }
   if(!current&&pad){
     disconnect(pad.index);state.lost=true
     muted=true
     return state
   }
   if(!current){muted=false;return state}
   pad=current
   next.clear()
   for(let i=0;i<buttons.length;i++){
     const name=buttons[i]
     if(!name||!down(pad.buttons[i],held.has(name)))continue
     next.add(name)
     if(!muted&&!held.has(name))pressed.add(name)
   }
   const old=held;held=next;next=old
   const [x,y]=movement(pad,held)
   const magnitude=Math.max(Math.abs(x),Math.abs(y))
   const moving=magnitude>.09
   const dir=magnitude<(direction ? .32 : .55)?'':
     Math.abs(y)>Math.abs(x)?y<0?'Up':'Down':x<0?'Left':'Right'
   if(muted){
     muted=held.size>0||moving
     lastScreen=screen
     return state
   }
   state.x=x;state.y=y;state.guard=held.has('LT')
   state.active=pressed.size>0||moving&&!wasMoving
   wasMoving=moving
   if(dir!==direction){
     if(dir){state.nav=dir;state.active=true}
     repeatAt=now+370
   }else if(lastScreen!==screen)repeatAt=Infinity
   else if(screen!=='game'&&dir&&now>=repeatAt){
     state.nav=dir;repeatAt=now+145
   }
   lastScreen=screen;direction=dir
   return state
 }
 // Haptics are optional. A browser may expose an actuator but reject
 // individual effects (for example over some Bluetooth connections).
 function actuator(){return pad?.vibrationActuator}
 function stop(){
   try{actuator()?.reset?.()?.catch?.(()=>{})}catch{}
 }
 function rumble(strong,weak,duration){
   try{
     actuator()?.playEffect?.('dual-rumble',{
       startDelay:0,duration,strongMagnitude:strong,weakMagnitude:weak
     })?.catch?.(()=>{})
   }catch{}
 }
 return {poll,disconnect,suspend,stop,rumble,state,
   get supportsRumble(){return typeof actuator()?.playEffect==='function'}}
}
