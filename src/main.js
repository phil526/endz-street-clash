import {venuePicker} from './venue_picker.js'
import {venues} from './venues.js'
import {StreetRun} from './run.js'
import {createRunHud,runTime} from './run_hud.js'
import {replay} from './demo.js'
import {showGuide,changeGuide,guidePage,flipGuide} from './guide.js'
import {styles,nextCue} from './combos.js'
import {trainingGuide} from './practice.js'
import {Vector3} from 'three'
import {createArena} from './arena.js'
import {Battle,names,order,DOUBLE_E,encoreReady,canReup,canCarry} from './battle.js'
import {kits} from './moves.js'
import {createAudio} from './audio.js'
import {makeArt} from './portraits.js'
import {createController,bindings,powerLabels} from './gamepad.js'

const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const stage=$('#stage'),sheet=$('#panel .stack'),sound=createAudio(),art=makeArt()
const picker=venuePicker($('#venues'))
const end=won=>panel(won?'win':'lose')
const duel=new Battle(sound,end),streetRun=new StreetRun(sound,end)
const runHud=createRunHud($('#fx'),$('#runStats'))
let game=duel,solo=false
const versusRules=$('#rules').textContent,versusBreak=$('#guardDash').innerHTML
const controller=createController()
$('#padReady').hidden=typeof navigator.getGamepads!=='function'
let padMode=false,focused=!document.hidden,rumbleOn=true,disconnectedWhileLoading=false
const controls={KeyJ:'light',KeyK:'heavy',KeyL:'guard',ShiftLeft:'dash',ShiftRight:'dash',Space:'jump',KeyU:'rush',KeyI:'fall',KeyO:'crossfire'}
const powers=all('#powers button').map(button=>{
 const key=button.dataset.key
 const code=Object.keys(controls).find(code=>controls[code]===key)
 return {button,key,letter:code.slice(-1)}
})
function specialKeys(kit){
 return powers.map(({key,letter})=>'<span><kbd>'+letter+'</kbd><kbd class="padKey">'+powerLabels[key]+'</kbd>'+kit[key].name+'</span>').join('')
}
const held=new Set(),touched=new Set()
// A quick tap can begin and end before the next render. Keep it until
// combat has sampled guard, including during a short impact freeze.
let guardTap=false
// Keep repeated taps distinct, even between two animation frames.
class Taps extends Array{
 axes=[]
 add(key,axis){if(this.length<5){this.axes.push(axis);this.push(key)}}
 get size(){return this.length}
 has(key){return this.includes(key)}
 clear(){this.length=this.axes.length=0}
}
const input={axis:new Vector3(),guard:false,buttons:new Taps()}
const drill=trainingGuide($('#drill'))
let demo=null,poster=0,arena,state='menu',before='menu',cursor=0,level=1,side=0,training=false,pair=[DOUBLE_E,3],joy={x:0,y:0},artReady=false
const nextFrame=()=>new Promise(ok=>requestAnimationFrame(ok))
const portraits=Promise.all(['trio','originalPair','double','dizzee'].map(id=>document.getElementById(id).decode().catch(()=>null)))
  .then(()=>{artReady=true;select()})
const ready=Promise.all([portraits,document.fonts.load('60px Brush').catch(()=>null),$('#sky').decode().catch(()=>null)])
function clear(){
 controller.stop()
 held.clear();guardTap=false;input.buttons.clear();input.axis.set(0,0,0);input.guard=false;input.dashAxis=input.frozenAxis=null
 touched.clear();stickReset();all('[data-key]').forEach(el=>el.classList.remove('held'))
}
function highlight(n,noise=false){
 const buttons=all('#'+(state==='menu'?'menu':'panel')+' .stack button')
 if(!buttons.length)return
 cursor=(n+buttons.length)%buttons.length
 buttons.forEach((el,i)=>el.classList.toggle('selected',cursor===i))
 if(noise)sound.play('hover')
}
function screen(next){
 if(next==='menu'){demo=null;solo=false;stage.classList.remove('showcase','solo')}
 state=next;stage.dataset.state=next
 const board=['pause','win','lose'].includes(next)
 const inBattle=board||next==='game'||(next==='help'&&before==='pause')
 stage.classList.remove('cinema')
 for(const key of ['menu','choose','help','loading','gallery','venues'])$('#'+key).hidden=next!==key
 $('#panel').hidden=!board
 $('#cover').hidden=inBattle||next==='loading'||next==='venues'
 $('#world').hidden=$('#fx').hidden=!inBattle
 $('#hud').hidden=$('#pause').hidden=next!=='game'
 $('#shade').hidden=!(board||next==='help')
 $('#utility').hidden=next==='loading'
 if(next!=='game')clear()
 if(board||next==='menu')highlight(0)
 sound.mode(next==='game'?'battle':next==='pause'||(next==='help'&&before==='pause')?'pause':next==='win'||next==='lose'?next:'menu')
}
function panel(mode){
 const menu=demo?[['resume','Resume'],['preview','Replay'],['quit','Main menu']]:mode==='pause'?[['resume','Resume'],['restart','Restart'],['help','Controls & combos'],['repick','Fighter select'],['quit','Main menu']]:[['restart','Rematch'],['repick','Fighter select'],['quit','Main menu']]
 if(solo){
   menu.find(([key])=>key==='restart')[1]=mode==='pause'?'Restart run':'Play again'
   if(mode==='lose'&&game.checkpoint?.wave>1)menu.unshift(['retry','Retry '+venues[game.venue].name])
 }
 if(!demo&&mode!=='pause')menu.splice(-1,0,['stages','Stage select'])
 if(mode==='pause'&&!demo&&controller.supportsRumble)menu.splice(-1,0,['rumble',rumbleLabel()])
 $('#panel h2').textContent=mode==='pause'?'Paused':mode==='win'?'Victory':'Defeat'
 if(solo){
   const finished=mode!=='pause'
   if(finished)$('#panel h2').textContent=mode==='win'?(game.tour?'Tour clear':'Street clear'):'Run over'
   $('#score').textContent=runHud.summary(game,finished)
 }else $('#score').textContent=mode==='pause'?demo?'DEMO':training?'TRAINING':'ROUND '+game.round:names[pair[0]]+'   '+game.wins[0]+'  –  '+game.wins[1]+'   '+names[pair[1]]
 sheet.replaceChildren()
 for(const [i,[go,name]] of menu.entries()){
   const b=document.createElement('button');b.className=i===0?'bar primary long':'bar';b.dataset.go=go;b.textContent=name
   sheet.appendChild(b)
 }
 screen(mode)
}
function select(){
 const sides=all('.pickSide')
 for(let i=0;i<2;i++){
   const btn=sides[i]
   btn.querySelector('b').textContent=names[pair[i]]
   btn.classList.toggle('active',i===side)
   btn.setAttribute('aria-pressed',i===side)
   if(btn.dataset.name!==names[pair[i]]){
     btn.querySelector('.genre em').textContent=kits[pair[i]].genre
     btn.style.setProperty('--accent',styles[pair[i]].color)
     if(artReady){
       art.paint(btn.querySelector('canvas'),pair[i]);btn.dataset.name=names[pair[i]]
     }
   }
 }
 if(artReady&&!$('#roster').children.length){
   for(const id of order){
     const btn=document.createElement('button');btn.dataset.go='fighter';btn.dataset.id=id
     btn.title=names[id];btn.setAttribute('aria-label',names[id])
     const c=document.createElement('canvas');art.paint(c,id,true);btn.append(c);$('#roster').appendChild(btn)
   }
 }
 for(const b of all('#roster button'))b.dataset.player=(solo?[pair[0]]:pair).indexOf(+b.dataset.id)
 stage.classList.toggle('solo',solo)
 $('#choose h2').textContent=solo?'Choose your fighter':'Fighter Select'
 const signature=$('#signature')
 signature.style.setProperty('--accent',styles[pair[0]].color)
 signature.querySelector('span').innerHTML=specialKeys(kits[pair[0]])
 signature.setAttribute('aria-label','View '+names[pair[0]]+' combos and specials')
 $('.difficulty').hidden=training
 for(const b of all('.difficulty button'))b.classList.toggle('active',+b.dataset.id===level)
}
function pick(id,advance=true){
 if(pair[1-side]===id)pair.reverse()
 else pair[side]=id
 if(advance&&!solo)side=1-side
 select()
}
function hudStart(){
 if(solo){$('#rivalCombo').replaceChildren();$('#rivalCombo').dataset.n='0'}
 drill.start(training&&!demo?pair[0]:null)
 $('#hint').hidden=training&&!demo
 const kit=kits[pair[0]]
 for(const {button,key} of powers){
   button.textContent=kit[key].short
   button.title=kit[key].name
   button.setAttribute('aria-label',kit[key].name)
 }
 $('#hint .specialKeys').innerHTML=specialKeys(kit)
 $('#status').innerHTML=(solo?[pair[0]]:pair).map((id,i)=>`
   <div class="vitals ${i?'right':''}">
     <div class="photo"><canvas></canvas></div>
     <div class="label"><b>${names[id]}<small>${i?'CPU':'1P'}</small></b><b class="hp">100</b></div>
     <div class="health gauge"><i class="delayed"></i><i class="recoverable"></i><i class="life"></i></div>
     <div class="energy gauge"><i></i><svg><use href="#bolt"/></svg></div>
     <div class="wins"><i></i><i></i></div>
     <div class="buffs">
       <div class="rail hidden" id="rail${i}"><svg><use href="#bolt"/></svg>Amped<i></i></div>
       <div class="stageReward" hidden></div>
       <div class="encore">Encore${i?'':' <kbd>O</kbd><kbd class="padKey">RT</kbd>'}</div>
     </div>
   </div>`).join('')
 all('.photo canvas').forEach((c,i)=>art.paint(c,pair[i],true))
}
function put(el,val){if(el.textContent!==val)el.textContent=val}
function callout(v,drawnOnCanvas){
 const e=$('#callout')
 if(e.textContent!==v){
   put(e,v)
   e.style.visibility=drawnOnCanvas?'hidden':''
   if(v&&!drawnOnCanvas)e.animate([{scale:'1.55',opacity:.15},{scale:'.95',offset:.65},{scale:'1',opacity:1}],{duration:180})
 }
}
const response=$('#response'),breakCue=$('#breakCue'),escapeCue=$('#escapeCue')
const nextHint=$('#nextCue')
const labels={J:['J','X','Punch'],K:['K','Y','Kick'],' ':['Space','A','Jump']}
function combatPrompt(){
 const [hero,rival]=game.pair
 const active=!demo&&!training&&game.state==='live'&&!game.super&&!game.finisher
 const escape=active&&game.grab?.b===hero&&game.grab.t<game.grab.breakWindow
 const breaker=active&&game.canBreak(hero,rival)
 const cue=active&&!game.level&&!game.grab&&!game.lock&&!breaker&&nextCue(hero)
 nextHint.hidden=!cue
 if(cue){
   const keys=labels[cue]
   for(let i=0;i<3;i++)put(nextHint.children[i+1],keys[i])
 }
 response.hidden=!escape&&!breaker&&!cue
 escapeCue.hidden=!escape
 breakCue.hidden=!breaker
}
function hud(){
 const s=game.state
 const victory=s==='outro'&&game.winner>=0&&game.age>=.65
 stage.classList.toggle('cinema',!!(game.super||game.finisher||victory||s==='travel'))
 stage.classList.toggle('rushThreat',!!game.super?.line)
 const event=game.bonus
 const earned=event&&game.time-event.t<=.91&&s==='live'&&!game.super
 stage.classList.toggle('defend',!demo&&!game.finisher&&game.super?.target===game.pair[0])
 if(solo){
   put($('#clock strong'),runTime(game.elapsed))
   put($('#clock small'),game.tour?venues[game.venue].name.toUpperCase():'WAVE '+game.wave+' / '+game.waves)
   $('#clock').classList.remove('urgent')
   callout('',false)
   response.hidden=true
   runHud.draw(game,arena,padMode)
 }else{
   put($('#clock strong'),demo?String(Math.ceil(game.demoLeft)).padStart(2,'0'):training?'∞':String(Math.ceil(game.clock)).padStart(2,'0'))
   put($('#clock small'),demo?'DEMO':training?'TRAINING':'ROUND '+game.round)
   $('#clock').classList.toggle('urgent',!training&&!demo&&game.clock<=10)
   let msg=''
   if(s==='intro')msg=demo?'BRIXTON':training?'TRAINING':'ROUND '+game.round
   else if(s==='live'&&game.age<.56&&!game.super)msg='FIGHT!'
   else if(s==='outro'&&game.age<1.8&&!victory)msg=game.winner===-1?'DRAW':game.clock===0?'TIME!':'K.O.!'
   callout(game.finisher?'':msg,s==='intro'||s==='live')
   if(training&&!demo)drill.update(game.pair[0],game)
   combatPrompt()
 }
 all('.vitals').forEach((v,i)=>{
   const f=game.pair[i]
   const reward=v.querySelector('.stageReward')
   reward.hidden=!earned||event.hero!==f
   if(!reward.hidden){
     reward.style.color=venues[game.venue].color
     put(reward,event.label)
   }
   const encore=encoreReady(f)
   v.classList.toggle('ready',encore)
   if(!i)$('#hud').classList.toggle('encoreReady',encore)
   const rail=document.getElementById('rail'+i)
   rail.classList.toggle('hidden',f.rail<=0);rail.style.setProperty('--left',f.rail/6)
   put(v.querySelector('.hp'),String(Math.ceil(f.hp)))
   v.querySelector('.health').style.setProperty('--life',f.hp/100)
   v.querySelector('.recoverable').style.transform='scaleX('+Math.min(1,(f.hp+f.recoverable)/100)+')'
   v.querySelector('.energy i').style.transform='scaleX('+f.power/100+')'
   v.querySelector('.energy').classList.toggle('full',f.power>=100)
   v.querySelectorAll('.wins i').forEach((x,n)=>x.classList.toggle('won',game.wins[i]>n))
   const e=$(i?'#rivalCombo':'#combo'),num=f.combo>1?f.combo:0
   const style=styles[f.id],air=f.route==='air'||f.route==='alt'
   const target=solo?game.target:game.pair[1]
   const hint=!i&&!demo&&(canCarry(f,target)?'Dash · Carry':canReup(f,target)?'Jump · Re-up':
     f.quakeWindow&&(f.power>=100||encoreReady(f))?'BDL Quake':null)
   const special=f.route==='storm'||f.route==='quake'||game.super?.quake&&game.super.f===f
   // Retain the name through the gap between two deliberate button taps.
   const link=f.chain&&(f.chainAir?style.book.sky:style.book.floor)[f.chain]
   const signature=f.attack?.solo||link?.solo||f.route&&f.soloFinish
   const label=hint?hint:special?kits[f.id].crossfire.name:
     (f.extended||air&&f.extendedFinish||f.route==='reup')?style.extensionName:
     signature?style.soloName:
     !f.route?'':f.route==='remix'?style.remixName:air?style.airName:style.name
   if(+e.dataset.n!==num||e.dataset.route!==label||e.dataset.fighter!==String(f.id)){
     const added=num>+e.dataset.n
     e.dataset.n=num;e.dataset.route=label;e.dataset.fighter=f.id
     e.style.setProperty('--accent',style.color)
     e.innerHTML=num?'<b>'+num+'</b> HITS'+(label?'<small>'+label+'</small>':''):''
     if(added)e.animate([{scale:'1.32'},{scale:'1'}],{duration:150})
   }
 })
 $('#powers').classList.toggle('charged',game.pair[0].power>=100)
}
let last=0
async function start(show=false,retry=false){
 const pick=show?0:picker.selected
 const checkpoint=retry?streetRun.checkpoint:null
 const place=venues[checkpoint?streetRun.venue:Math.max(0,pick)]
 $('#loading strong').textContent=place.name
 $('#loading span').textContent=place.area+'   /   '+place.code
 disconnectedWhileLoading=false
 screen('loading')
 try{
   await ready;await document.fonts.ready;await nextFrame();await nextFrame()
   if(!arena)arena=createArena($('#world'),$('#fx'),art)
   game=solo?streetRun:duel
   if(solo)game.start(pair[0],level,pick,checkpoint)
   else{
     game.venue=pick
     game.start(pair[0],level,training||show,pair[1])
     if(training&&!show)game.exerciseStart(null)
   }
   sound.stage(game.venue)
   arena.pick(game.pair)
   demo=show?replay(game,input):null
   stage.classList.toggle('showcase',show)
   hudStart();arena.render(game,.001);hud()
   await nextFrame();screen('game');last=performance.now()
   if(disconnectedWhileLoading||!focused)pause(disconnectedWhileLoading)
 }catch(e){
   console.error(e)
   $('#loading').innerHTML='<h2>Game unavailable</h2><p>Enable WebGL 2 in your browser and try again.</p><button class="bar" data-go="reload">Reload</button>'
 }
}
function toggleAudio(){
 if(sound.locked){sound.start();return}
 const on=sound.toggle(),b=$('#sound')
 b.querySelector('use').setAttribute('href',on?'#audio-on':'#audio-off')
 b.title=on?'Mute sound (M)':'Enable sound (M)';b.setAttribute('aria-label',b.title)
}
async function full(){
 try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
 }catch{}
}
document.addEventListener('fullscreenchange',()=>{
 $('#fullscreen use').setAttribute('href',document.fullscreenElement?'#shrink':'#expand')
 $('#fullscreen').title=document.fullscreenElement?'Exit fullscreen (F)':'Fullscreen (F)'
})
if(!document.fullscreenEnabled)$('#fullscreen').hidden=true
function view(n){
 const list=all('.prints img')
 poster=(n+list.length)%list.length
 const pic=list[poster],save=$('#downloadArt')
 $('#viewer img').src=pic.src;$('#viewer img').alt=pic.alt
 save.href=pic.src;save.download=pic.alt.replaceAll(' ','-')+'.webp'
 $('#viewer').hidden=false;$('#utility').hidden=true
}
$('.downloads').hidden=location.protocol==='file:'
function go(key,id){
 if(key==='sound'){toggleAudio();return}
 sound.start();sound.play(key==='back'||key==='quit'?'back':'select')
 switch(key){
   case 'preview':start(true);break
   case 'gallery':screen('gallery');break
   case 'close':$('#viewer').hidden=true;$('#utility').hidden=false;break
   case 'prev':view(poster-1);break
   case 'next':view(poster+1);break
   case 'view':view(id);break
   case 'fullscreen':full();break
   case 'help':
     $('#rules').textContent=solo?'Follow gold arrows. Jump over boss shockwaves. Collect green health, blue power and gold score drops.':versusRules
     $('#guardDash').innerHTML=solo?'<b>Crowd sweep</b> Repel nearby enemies with a quarter of the blue bar.':versusBreak
     before=state;guidePage(0);showGuide(pair[0]);screen('help');break
   case 'page':guidePage(id);break
   case 'drill':drill.cycle(game);break
   case 'back':screen(state==='help'?before:state==='venues'?'choose':'menu');break
   case 'quit':screen('menu');break
   case 'pick':case 'practice':case 'run':case 'repick':
     if(key!=='repick'){training=key==='practice';solo=key==='run'}
     side=0;select();screen('choose');break
   case 'side':side=id;select();break
   case 'level':level=id;select();break
   case 'rumble':
     rumbleOn=!rumbleOn
     put(sheet.querySelector('[data-go=rumble]'),rumbleLabel())
     if(rumbleOn)controller.rumble(.19,.48,95)
     else controller.stop()
     break
   case 'fighter':pick(id);break
   case 'start':case 'stages':
     select();picker.open(solo,training);screen('venues');break
   case 'venue':picker.select(id);break
   case 'launch':case 'restart':start();break
   case 'retry':start(false,true);break
   case 'pause':panel('pause');break
   case 'resume':screen('game');last=performance.now();break
   case 'reload':location.reload();break
 }
}
let unlockClick=false
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-go]')
 if(!b)return
 // A trusted pointer-down can unlock Web Audio before this click arrives.
 // Don't treat the very same click as a request to mute it again.
 if(b.id==='sound'&&unlockClick){unlockClick=false;sound.start();return}
 b.blur();go(b.dataset.go,+b.dataset.id)
})
document.addEventListener('pointerover',e=>{
 const b=e.target.closest('.stack button')
 if(b&&e.pointerType==='mouse'&&!b.classList.contains('selected'))highlight([...b.parentNode.children].indexOf(b),true)
})
function pause(lost=false){
 if(state!=='game')return
 panel('pause')
 if(lost)put($('#score'),'Controller disconnected')
}
function loseFocus(){
 focused=false;controller.suspend();clear();pause()
}
window.addEventListener('blur',loseFocus)
window.addEventListener('focus',()=>{focused=!document.hidden})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)loseFocus()
 else focused=document.hasFocus()
})
document.addEventListener('pointerdown',e=>{
 // Some browsers need a click to unlock audio. Leave the controller
 // active when using the sound button, including its callout.
 const onSound=e.target.closest?.('#sound')
 unlockClick=!!onSound&&(sound.locked||padMode&&stage.classList.contains('audioLocked'))
 if(sound.locked)sound.start()
 if(onSound)return
 usePad(false)
},true)
document.addEventListener('keydown',e=>{
 const k=e.code
 if(e.metaKey||e.ctrlKey||e.altKey||k==='Tab')return
 if(['Enter','Space'].includes(k)&&document.activeElement.matches('button:focus-visible,a:focus-visible'))return
 if(!['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','Space','Enter','Escape','KeyA','KeyW','KeyD','KeyS','KeyC','KeyP','KeyM','KeyV','KeyF',...Object.keys(controls)].includes(k))return
 e.preventDefault()
 if(k!=='KeyM'&&k!=='KeyF')usePad(false)
 if(e.repeat)return
 if(k==='KeyV'&&state==='menu')return go('preview')
 if(k==='KeyC'&&!demo){
   if(state==='game'&&training)return go('drill')
   if(['menu','choose','pause'].includes(state))return go('help')
 }
 if(k==='KeyM')return toggleAudio()
 if(k==='KeyF')return full()
 sound.start()
 if(state==='loading')return
 if(state==='gallery'){
   if(k==='Escape')go($('#viewer').hidden?'back':'close')
   if(k==='ArrowRight')view($('#viewer').hidden?0:poster+1)
   if(k==='ArrowLeft')view(poster-1)
   if(k==='Enter'&&$('#viewer').hidden)view(0)
   return
 }
 if(k==='Escape'||k==='KeyP'&&['game','pause'].includes(state)){
   if(state==='game')pause()
   else if(state==='pause')go('resume')
   else if(state!=='menu')go('back')
   return
 }
 if(state==='game'){
   if(demo)return
   held.add(k)
   const action=controls[k]
   if(action==='guard')guardTap=true
   else if(action)tap(action)
 }else if(state==='venues'){
   if(['ArrowLeft','ArrowUp','KeyA','KeyW','ArrowRight','ArrowDown','KeyD','KeyS'].includes(k)){
     picker.move(['ArrowLeft','ArrowUp','KeyA','KeyW'].includes(k)?-1:1)
     sound.play('hover')
   }
   if(k==='Enter'||k==='Space')go('launch')
 }else if(state==='choose'){
   if(k==='ArrowLeft'||k==='KeyA'||k==='ArrowRight'||k==='KeyD'){
     const d=k==='ArrowLeft'||k==='KeyA'?-1:1
     pick(order[(order.indexOf(pair[side])+d+order.length)%order.length],false);sound.play('hover')
   }
   if(k==='ArrowUp'||k==='KeyW'||k==='ArrowDown'||k==='KeyS'){
     if(solo)level=(level+(k==='ArrowUp'||k==='KeyW'?2:1))%3
     else side=1-side
     select();sound.play('hover')
   }
   if(k==='Enter'||k==='Space')go('start')
 }else if(state==='help'){
   if(k==='ArrowLeft'||k==='KeyA')changeGuide(-1)
   if(k==='ArrowRight'||k==='KeyD')changeGuide(1)
   if(k==='ArrowUp'||k==='ArrowDown'||k==='KeyW'||k==='KeyS')flipGuide()
   if(k==='Enter'||k==='Space')go('back')
 }else{
   if(k==='ArrowUp'||k==='KeyW')highlight(cursor-1,true)
   if(k==='ArrowDown'||k==='KeyS')highlight(cursor+1,true)
   if(k==='Enter'||k==='Space')$('.stack button.selected:not([hidden])')&&$('#'+(state==='menu'?'menu':'panel')+' .selected').click()
 }
})
document.addEventListener('keyup',e=>held.delete(e.code))
const stick=$('#stick')
// On a slow display a quick stick flick can end before the next frame.
// Remember its direction at the exact instant the dash button goes down.
function tap(key){
 if((key==='light'||key==='dash')&&(held.has('KeyL')||touched.has('guard')||padMode&&controller.state.guard))guardTap=true
 if(arena&&['dash','light','heavy'].includes(key)){
   controlsFrame()
   input.buttons.add(key,input.axis.clone())
 }else input.buttons.add(key)
}
function stickReset(){joy={x:0,y:0};stick.firstChild.style.transform=''}
function drag(e){
 const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.width/2
 const l=Math.max(b.width*.32,Math.hypot(x,y))
 joy={x:x/l,y:y/l}
 stick.firstChild.style.transform='translate('+joy.x*69+'%,'+joy.y*69+'%)'
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);drag(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))drag(e)}
stick.onlostpointercapture=stickReset
for(const b of all('button[data-key]')){
 const key=b.dataset.key
 b.onpointerdown=e=>{
   e.preventDefault();b.setPointerCapture(e.pointerId);touched.add(key);b.classList.add('held')
   if(key==='guard')guardTap=true
   else tap(key)
 }
 b.onlostpointercapture=()=>{touched.delete(key);b.classList.remove('held')}
}
function usePad(enabled){
 if(padMode===enabled)return
 padMode=enabled;stage.classList.toggle('pad',enabled)
 if(!enabled)controller.stop()
 else document.activeElement?.blur?.()
 $('#hint').setAttribute('aria-label',enabled?'Xbox controls':'Keyboard controls')
}
function controllerLost(){
 if(!padMode)return
 usePad(false)
 if(state==='loading'&&!demo)disconnectedWhileLoading=true
 if(state==='game'&&!demo)pause(true)
}
window.addEventListener('gamepaddisconnected',e=>{
 if(controller.disconnect(e.gamepad.index))controllerLost()
})
function rumbleLabel(){return rumbleOn?'Vibration on':'Vibration off'}
const pulses=new WeakSet()
function impactFeedback(dt){
 if(!padMode||!rumbleOn||demo||!controller.supportsRumble)return
 for(const p of game.particles){
   if(pulses.has(p))continue
   pulses.add(p)
   // Sonic Shout can advance up to 320 ms in one frame to keep the voice
   // in sync. Its last impact can be older than 100 ms on the first render.
   if(p.t>Math.max(.1,dt))continue
   if(p.kind==='guard')controller.rumble(0,.25,42)
   else if(p.kind==='splat'||p.kind==='counter'||p.kind==='punish')controller.rumble(.46,.65,98)
   else if(p.kind==='hit'){
     if(game.finisher||p.scale>=1.6)controller.rumble(.7,.8,175)
     else if(p.scale>1)controller.rumble(.34,.54,74)
     else controller.rumble(.07,.36,39)
   }
 }
}
function pollController(now){
 let pads
 // Some embeds block the Gamepad API. All other controls stay available.
 try{pads=(globalThis.TrocaderoPad?.read() ?? navigator.getGamepads?.())||[]}catch{pads=[]}
 const pad=controller.poll(pads,now,state)
 if(pad.lost)return controllerLost()
 if(pad.active)usePad(true)
 if(!padMode)return
 stage.classList.toggle('audioLocked',!!sound.locked)
 const {pressed,nav}=pad
 if(state==='loading'||(!pressed.size&&!nav))return
 const hit=name=>pressed.has(name)
 if(pad.active&&!sound.locked)sound.start()
 if(state==='game'){
   if(hit('Menu'))return pause()
   if(demo)return
   if(training&&hit('View'))return go('drill')
   if(hit('LT'))guardTap=true
   for(const key in bindings)if(hit(key))tap(bindings[key])
   return
 }
 if(hit('B')){
   if(state==='pause')return go('resume')
   if(state==='gallery'&&!$('#viewer').hidden)return go('close')
   if(state!=='menu')return go('back')
   return
 }
 const step=nav==='Left'?-1:nav==='Right'?1:0
 const vertical=nav==='Up'?-1:nav==='Down'?1:0
 if(state==='venues'){
   if(hit('A')||hit('Menu'))return go('launch')
   if(nav){picker.move(step||vertical);sound.play('hover')}
 }else if(state==='choose'){
   if(hit('Y'))return go('help')
   if(hit('A')||hit('Menu'))return go('start')
   if(!training&&(hit('LB')||hit('RB')))return go('level',(level+(hit('LB')?2:1))%3)
   if(step)pick(order[(order.indexOf(pair[side])+step+order.length)%order.length],false)
   if(vertical&&!solo){side=vertical>0?1:0;select()}
   if(nav)sound.play('hover')
 }else if(state==='help'){
   if(hit('A'))return go('back')
   if(step)changeGuide(step)
   if(vertical||hit('Y'))flipGuide()
 }else if(state==='gallery'){
   if($('#viewer').hidden){
     if(hit('A')||step)go('view',step<0?all('.prints img').length-1:0)
   }else if(step)go(step>0?'next':'prev')
 }else{
   if(state==='menu'&&hit('X'))return go('gallery')
   if(state==='menu'&&hit('Y'))return go('preview')
   if(state==='pause'&&hit('Menu'))return go('resume')
   if(vertical)highlight(cursor+vertical,true)
   if(hit('A')||hit('Menu')){
     const button=$(state==='menu'?'#menu .stack .selected':'#panel .stack .selected')
     if(button)go(button.dataset.go)
   }
 }
}
function controlsFrame(){
 const test=(a,b)=>held.has('Key'+a)||held.has('Arrow'+b)?1:0
 const pad=controller.state
 const x=test('D','Right')-test('A','Left')+joy.x+(padMode?pad.x:0)
 const z=test('S','Down')-test('W','Up')+joy.y+(padMode?pad.y:0)
 const d=arena.right
 input.axis.set(x*d.x-z*d.z,0,x*d.z+z*d.x).clampLength(0,1)
 input.guard=guardTap||held.has('KeyL')||touched.has('guard')||padMode&&pad.guard
}
function loop(now){
 requestAnimationFrame(loop)
 if(focused)pollController(now)
 if(state!=='game')return
 // Allow slow devices to catch up with the voice while physics still runs in small steps.
 const maxFrame=game.super?.type==='sonic' ? .32 : .09
 const dt=Math.max(.001,Math.min(maxFrame,(now-last)/1000));last=now
 controlsFrame()
 const n=Math.ceil(dt*100)
 if(demo){
   if(demo(dt)){screen('menu');return}
 }else for(let j=0;j<n&&state==='game';j++){
   if(game.stop<=0)guardTap=false
   game.tick(dt/n,input)
 }
 if(state==='game'){
   sound.stage(game.venue)
   impactFeedback(dt);sound.syncVoice(game.super);arena.render(game,dt);hud()
 }
}
// A shared practice link preselects a fighter but leaves stage choice and
// sound activation to the player. Plain arcade links keep the title screen.
const practiceName=new URLSearchParams(location.search).get('training')
const practiceId=names.findIndex(name=>name.toLowerCase().replaceAll(' ','-')===practiceName)
if(practiceId>=0){
 training=true;pick(practiceId,false);screen('choose')
}else screen('menu')
requestAnimationFrame(loop)
