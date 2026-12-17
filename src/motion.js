import {comboMotion} from './combo_motion.js'
import {ready,shuffle,shuffleWeight,strideLength,sidestep,splat,counter,pivot,crossstep,parry,breaker} from './footwork.js'
import {grabPose} from './grab_pose.js'
import {stagePose} from './stage_pose.js'

// Pose refinements in fighter-local metres (+Z forward). The existing IK solver
// handles ground contact and keeps shoulders, wrists, hips and ankles attached.
const histories = new WeakMap()
const {sin, cos, PI, abs, min, max} = Math
const mix=(a,b,u)=>a+(b-a)*u
const clamp=x=>max(0,min(1,x))
function ramp(a,b,t) {
  const x=clamp((t-a)/(b-a))
  return x*x*(3-2*x)
}
const peak=(t,a,b,c,d)=>ramp(a,b,t)*(1-ramp(c,d,t))
const scalar=['hip','lean','roll','turn','waist','look','nod','dx','dz','tilt']
const targets=['gripL','gripR','posL','posR','toeL','toeR','elbowL','elbowR','kneeL','kneeR']
function save(out,p) {
  for(const key of scalar)out[key]=p[key]
  for(const key of targets) {
    if(!out[key])out[key]=p[key].clone()
    else out[key].copy(p[key])
  }
}
function blend(p,base,w) {
  for(const key of scalar)p[key]=mix(p[key],base[key],w)
  for(const key of targets)p[key].lerp(base[key],w)
}
function at(v,x,y,z,w) {
  v.x=mix(v.x,x,w);v.y=mix(v.y,y,w);v.z=mix(v.z,z,w)
}

// Build the hand's arc from the actual shoulder, including torso twist.
// Otherwise the hand can pass through the deltoid on the rearward swing.
function fromShoulder(p,hand,s,x,y,z,w=1) {
  const sx=.193*s*p.build*cos(p.turn),sz=-.193*s*p.build*sin(p.turn)
  const sy=.464*cos(p.lean)-sz*sin(p.lean)
  at(hand,p.dx+sx*cos(p.roll)-sy*sin(p.roll)+x,
          p.hip+sy*cos(p.roll)+sx*sin(p.roll)+y,
          p.dz+.464*sin(p.lean)+sz*cos(p.lean)+z,w)
}

// A buffered attack may start while the previous arm is still extended.
// Keep its outgoing pose and blend only during anticipation, before contact.
const transitions={parry:.036,burst:.052,crossstep:.047,grab:.051,caught:.032,release:.071,whiff:.083,
  run:.106,idle:.105,jump:.076,dash:.052,block:.044,
  punch:.082,cross:.088,kick:.112,uppercut:.11,hit:.035,tumble:.052,
  sidestep:.046,splat:.064,counter:.042,skid:.069,pursue:.083,hover:.118,down:.136,win:.18}
function track(p) {
  const {root,action,time,t}=p
  let h=histories.get(root)
  const pos=root.position
  if(!h || time<h.time || time-h.time>.27 || pos.distanceToSquared(h.pos)>4) {
    h={time,action,t,pos:pos.clone(),phase:(time*2.28)%1,side:0,forward:1,
      last:{},source:{},changed:-10,landed:-10,kickback:1,blend:0}
    histories.set(root,h)
  }
  const dt=time-h.time
  const repeat=(p.attack&&p.attack!==h.attack)||
    (t<h.t-.16&&['hit','tumble','counter','splat','punch','cross','uppercut','kick'].includes(action))
  const changed=action!==h.action||p.variant!==h.variant||repeat
  if(changed)h.plant=false
  if(h.last.posL && changed) {
    save(h.source,h.last)
    // A frame may skip most of the wind-up. The previous hand must
    // never be blended in past the actual contact frame.
    const elapsed=p.attack?t*(root.userData?.fighter?.moveTime||p.attack.length):0
    h.changed=time-max(elapsed,min(dt,.03))
    h.blend=transitions[action]??.079
    if(p.attack?.length)h.blend=min(h.blend,p.attack.length*p.attack.contact*.85)
    // A shoulder roll travels a full turn. Unwind it before blending to
    // the skid, or the fighter flips back on the recovery frames.
    if(h.action==='tumble'){
      h.source.lean=Math.atan2(sin(h.source.lean),cos(h.source.lean))
      h.source.tilt=Math.atan2(sin(h.source.tilt),cos(h.source.tilt))
      for(const toe of [h.source.toeL,h.source.toeR])toe.x=Math.atan2(sin(toe.x),cos(toe.x))
    }
    if(action==='hit'||action==='counter')h.kickback*=-1
  }
  if(dt>0) {
    const dx=pos.x-h.pos.x,dz=pos.z-h.pos.z,d=Math.hypot(dx,dz)
    if(h.pos.y>.003 && pos.y<=.003)h.landed=time
    if(action==='run'||action==='dash') {
      const yaw=root.rotation.y
      if(d>.0003) {
        const gain=h.action===action ? 1-Math.exp(-29*dt) : 1
        h.side=mix(h.side,(dx*cos(yaw)-dz*sin(yaw))/d,gain)
        h.forward=mix(h.forward,(dz*cos(yaw)+dx*sin(yaw))/d,gain)
      }
      // Lock the stride to ground travel, independent of frame rate.
      if(action==='run'){
        const stride=mix(2.19,strideLength*root.scale.x,shuffleWeight(h.forward))
        h.phase=(h.phase+(d>.0003 ? min(d/stride,dt*3.65) : dt*2.15))%1
      }
    }
  }
  h.time=time;h.action=action;h.attack=p.attack;h.variant=p.variant;h.t=t;h.pos.copy(pos)
  return h
}

// Periodic cubic spline through heel strike, toe off, recovery and reach.
// The foot tracks backwards at ground speed during the contact interval.
const stride=[
  [.373,.104,-.07], [.154,.101,0], [-.065,.1,.024], [-.284,.158,.30],
  [-.494,.265,.83], [-.585,.441,1.15], [-.397,.594,1.25],
  [-.046,.563,.94], [.277,.376,.42], [.48,.195,-.13]
]
function step(t,k) {
  const f=10*(t%1),i=Math.floor(f),u=f-i
  const a=stride[(i+9)%10][k],b=stride[i][k],c=stride[(i+1)%10][k],d=stride[(i+2)%10][k]
  return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
}
function run(p,h) {
  const u=h.phase,cycle=2*PI*u,swing=cos(cycle+.51),up=cos(2*cycle+1.37)
  const forward=h.forward,side=h.side,sideways=abs(side),back=max(0,-forward)
  const drive=max(0,forward),balance=1-.34*back-.41*sideways
  p.hip=.891+.042*up-.063*sideways-.027*back
  p.lean=.193+.291*drive-.309*back+.031*up
  p.nod=-.72*p.lean+.043*sin(2*cycle)
  p.turn=.54*swing*forward-.414*sideways-.28*back
  p.waist=-.198*cos(cycle+.16)*forward-.34*sideways
  p.roll=-.076*swing-.255*side
  p.dx=.025*sin(cycle)+.035*side
  p.dz=.043*forward
  for(const s of [1,-1]) {
    const a=u+(s===1?0:.5),z=step(a,0),lift=max(0,step(a,1)-.1)
    const ankle=s===1?p.posL:p.posR,toe=s===1?p.toeL:p.toeR,
      grip=s===1?p.gripL:p.gripR,knee=s===1?p.kneeL:p.kneeR
    ankle.set((.119+.162*sideways)*s+side*z*.535,
      .1+lift*balance,forward*z*(1-.31*back)+.227*s*sideways)
    toe.set(step(a,2)*balance,.123*s+.416*side,0)
    knee.set(.12*s+.63*side,.095,1)
    // The hand reaches the chin opposite the driving knee. When strafing
    // or backing away it stays close enough for a quick return to guard.
    const stroke=s*cos(cycle+.716)*forward
    const retreat=clamp(back+.86*sideways)
    fromShoulder(p,grip,s,s*(.041+.062*stroke),
      -.163-.304*stroke+.033*stroke*stroke,
      .282-.216*stroke-.141*stroke*stroke)
    at(grip,s*(.142*p.build+.029*stroke),p.hip+.493-.061*stroke,
      .387+.088*s-.104*stroke,retreat)
  }
}

function dash(p,h) {
  const {t}=p,wind=peak(t,0,.122,.143,.31),push=peak(t,.093,.294,.618,.92),
    brake=peak(t,.59,.86,.88,1),side=h.side,back=max(0,-h.forward)
  p.hip-=.093*wind+.052*push+.114*brake
  p.lean+=.127*push-.318*brake-.94*back*push-.428*abs(side)*push
  p.nod-=.128*push-.23*brake-.52*back*push
  p.roll-=.51*side*push
  p.dz+=.063*h.forward*push-.076*brake;p.dx+=.112*side*push
  p.turn+=.235*push-.238*wind
  p.posR.z-=.032*push;p.posR.y+=.076*push
  p.toeR.x+=.282*push
  p.posL.z+=.134*brake;p.posL.y+=.085*push
  p.gripL.z-=.102*push;p.gripL.y-=.162*brake
  const sweep=peak(t,0,.05,.079,.15)+peak(t,.732,.897,.937,1)
  p.gripL.x+=.126*sweep;p.gripL.y-=.208*sweep
  p.gripR.z+=.06*push
  if(back>0){
    at(p.gripL,.2,1.15,.492,back*push)
    at(p.gripR,-.18,1.21,.311,back*push)
    at(p.posL,.25,.176,.587,back*push)
    at(p.posR,-.182,.175,-.425,back*push)
  }
  if(side) {
    const reach=side*push
    p.posL.x+=.265*reach;p.posR.x+=.265*reach
    p.posR.z+=.246*abs(reach)
    p.kneeR.x+=.71*reach;p.kneeL.x+=.71*reach
  }
}

function jump(p) {
  const t=p.t,launch=1-ramp(.025,.32,t),arc=sin(t*PI),land=ramp(.57,1,t)
  p.hip=.925-.046*arc-.107*land
  p.lean=.122-.16*launch+.174*arc+.051*land
  p.turn=-.72+.32*launch-.33*arc+.133*land
  p.waist=-.43-.24*arc;p.roll=.055-.159*launch+.065*arc
  p.nod=-.227*launch-.073*arc+.219*land
  p.posL.set(.229,.105+.54*arc+.181*launch,.282+.19*land)
  p.posR.set(-.197,.12+.21*arc,-.384-.107*launch)
  p.toeL.set(.061+.46*arc-.23*land,.1,0)
  p.toeR.set(.26+.682*arc+.35*launch,-.47,0)
  p.gripL.set(.167,.999+.385*arc+.59*launch+.206*land,.5+.123*arc-.23*launch)
  p.gripR.set((-.294-.162*land)*p.build,1.127+.219*arc+.054*land,.094-.236*launch+.214*land)
  p.elbowR.set(-.69,-.713,-.236)
}

// Changing the path, weight transfer and recovery together keeps the
// different strike silhouettes legible at the same gameplay contact time.
function handCombo(p,air){
  const {variant,t,build,gripL,gripR}=p
  const body=variant==='body',drive=variant==='drive'
  const contact=body?.38:drive?.435:.40
  const load=peak(t,0,.165,.19,contact)
  const plant=peak(t,.093,contact-.049,contact+.08,.845)
  const hit=peak(t,.167,contact,contact+.046,.765)
  const follow=peak(t,contact,contact+.176,contact+.209,.908)
  const returnArm=peak(t,.555,.76,.811,1)
  const weight=1-air
  p.posL.z+=.094*plant*weight
  p.posR.z+=.093*plant*weight
  p.posR.y+=.098*plant*weight
  p.toeR.x+=.405*plant*weight
  p.toeR.y+=(body?-.208:.831)*plant*weight
  if(air){
    at(p.posL,.214,.571+.087*plant,.312-.204*plant,air)
    at(p.posR,-.21,.286-.035*plant,-.501-.135*plant,air)
    p.tilt+=.18*plant*air
  }
  if(body){
    // Slip off centre and drive the short lead hand below the ribs.
    p.hip-=.211*load+.158*plant+.055*returnArm
    p.dx-=.105*hit;p.dz+=.195*plant
    p.waist-=.342*plant-.37*load;p.turn+=.52*load-.567*hit-.217*follow
    p.lean+=.324*load+.279*hit+.124*follow
    p.roll+=.23*load-.034*hit;p.nod-=.31*load+.197*hit
    at(gripL,.32*build,p.hip+.106,.249,load)
    at(gripL,-.011,1.025,1.031,hit)
    at(gripL,.271*build,1.118,.303,returnArm)
    fromShoulder(p,gripR,-1,.039,.068,.344,max(load,plant))
    at(p.elbowL,.796,-.813,-.259,hit)
  }else{
    p.waist+=1.155*plant-.29*load+.265*follow
    p.turn+=1.494*hit-.468*load+.643*follow
    p.dz+=.147*plant-.059*load
    p.dx+=.054*plant-.084*load
    at(p.elbowL,.867,-.675,-.533,plant)
    if(variant==='hook'){
      // Swing the bent arm around the guard and past the centreline.
      const arc=peak(t,.116,.278,.283,contact),sweep=peak(t,contact,.545,.559,.773)
      p.hip-=.112*load+.048*plant
      p.roll+=.18*load-.185*hit;p.lean+=.176*hit-.071*load;p.nod-=.154*hit
      at(gripR,-.395*build,1.267,.106,load)
      at(gripR,-.518*build,1.465,.55,arc)
      at(gripR,.033,1.489,.94,hit*(1-arc))
      at(gripR,.353,1.473,.578,sweep)
      at(p.elbowR,-1,.019,-.155,plant)
    }else if(variant==='hammer'){
      const high=peak(t,.016,.2,.242,.4),drop=peak(t,.397,.557,.596,.834)
      p.hip+=.082*load-.107*plant-.095*drop
      p.roll-=.193*load-.211*drop;p.lean+=.253*hit+.331*drop-.254*load
      p.nod+=.134*load-.24*hit-.062*drop
      at(gripR,-.297*build,1.954,-.023,high)
      at(gripR,-.041,1.469,1.063,hit)
      gripR.y+=.21*sin(PI*ramp(.21,.4,t))
      at(gripR,-.022,.871,.904,drop)
      at(p.elbowR,-.94,-.19,-.808,max(plant,high))
    }else{
      // Lift from the back leg. The knuckles pass the chin before
      // the body reaches the top of the rising motion.
      const rise=peak(t,.25,.498,.592,.866),top=peak(t,contact,.574,.647,.848)
      p.hip-=.302*load-.121*rise+.104*returnArm
      p.roll+=.239*load-.317*rise
      p.lean+=.405*load+.185*hit-.36*top
      p.nod-=.186*load+.287*rise
      p.dz+=.099*hit;p.dx-=.109*rise
      at(gripR,-.34*build,.736,.277,load)
      at(gripR,-.047,1.598,1.041,hit)
      gripR.y-=.263*sin(PI*ramp(.22,contact,t))
      at(gripR,.054,2.062,.531,top)
      at(p.elbowR,-.82,-1,-.522,plant)
      p.posL.y+=.157*rise*weight;p.posR.y+=.178*rise*weight
      p.toeL.x+=.374*rise;p.toeR.x+=.297*rise
    }
    // Keep the tucked hand in front of the shoulder even as the torso
    // twists, leaving space for the elbow to fold on wider jackets.
    fromShoulder(p,gripL,1,-.033,.072-.211*follow,.295,max(load,plant))
  }
}

function spinKick(p,air){
  const {t}=p,wind=peak(t,0,.11,.13,.296)
  // Catch the target three quarters into a full pivot, at phase .46.
  // The waist, hands, pole vectors and heel all orbit the same axis.
  const pivot=ramp(.051,.658,t)
  const yaw=-2*PI*(pivot>.5?pivot-1:pivot),c=cos(yaw),s=sin(yaw)
  const turn=peak(t,.065,.259,.552,.821),reach=peak(t,.27,.455,.49,.656)
  const lift=peak(t,.073,.267,.571,.835)
  p.waist=mix(p.waist,0,turn)+yaw
  p.turn=mix(p.turn,-.438,turn)+yaw
  p.look=(p.turn*.885-1.031)*turn
  p.dx+=.09*turn;p.dz+=.213*reach
  p.hip+=.024*reach-.067*wind
  p.roll-=.18*reach;p.lean-=.533*reach;p.nod+=.349*reach
  // Front foot stays planted. Rotate the heel around it on the ground,
  // fold the same leg back under the body in a jumping spin.
  p.toeL.y+=yaw
  at(p.posL,.144,.133,.149,turn)
  if(air)at(p.posL,p.dx+.265*c-.15*s,.369,.13-.265*s-.15*c,turn*air)
  const radius=.416+.684*reach
  at(p.posR,p.dx-radius*c,.492+.976*reach,p.dz+radius*s,lift)
  at(p.toeR,.17,yaw-PI*.5,-.517,turn)
  at(p.kneeR,s,.763,c,turn);at(p.kneeL,s,.113,c,turn)
  for(const side of [1,-1]){
    const l=side>0,x=side*.455*p.build,z=.283-.093*side
    at(l?p.gripL:p.gripR,p.dx+c*x+s*z,p.hip+.359+.172*side*reach,p.dz-s*x+c*z,turn)
    at(l?p.elbowL:p.elbowR,side*c,-.793,-side*s,turn)
  }
}

function footCombo(p,air){
  const {t,variant,posR,toeR}=p
  if(variant==='spin')return spinKick(p,air)
  const flick=variant==='flick',axe=variant==='axe',dive=variant==='dive'
  const load=peak(t,0,.188,.216,.417),pivot=peak(t,.117,.366,.551,.857)
  const snap=peak(t,flick?.317:.223,.46,.483,flick?.644:.734)
  const retract=peak(t,.496,.707,.748,.956)
  p.waist+=(flick?.902:1.309)*pivot
  p.turn+=(flick?.526:1.073)*pivot-.289*load
  p.hip-=.068*load+.079*retract
  p.dx+=.081*pivot
  p.dz+=.109*pivot-.083*load
  p.lean-=.211*load+.518*snap-.214*retract
  p.roll-=.114*pivot;p.nod+=.363*snap
  p.toeL.y+=.545*pivot
  at(p.kneeR,-.353,1,.283,pivot)
  at(p.gripL,.249*p.build,1.451,.55,load)
  at(p.gripL,.365*p.build,1.29,.302,pivot)
  at(p.gripR,-.35*p.build,1.252,-.153,load)
  at(p.gripR,-.29*p.build,1.365,.427,pivot)
  at(posR,-.243,.691,.147,load)
  at(posR,-.178,.609,.164,retract)
  if(air){
    at(p.posL,.165,.417,-.437,pivot*air)
    p.toeL.x+=.64*pivot*air
  }
  if(flick){
    const chamber=peak(t,.102,.264,.421,.529)
    at(posR,-.12,.854,.284,chamber)
    at(posR,-.03,1.219,1.115,snap)
    at(toeR,-.61,.087,.064,snap)
    p.lean+=.203*snap;p.nod-=.141*snap
  }else if(axe){
    const up=peak(t,.135,.327,.34,.46),drop=peak(t,.46,.614,.642,.811)
    p.hip+=.099*up-.087*drop;p.dz+=.093*snap
    p.lean-=.412*up-.471*drop;p.nod+=.219*up-.219*drop
    // Keep the leg extended as the heel sweeps through the opponent.
    at(posR,-.059,1.885,.578,peak(t,.135,.327,.46,.54))
    at(posR,.036,1.384,1.077,peak(t,.331,.46,.605,.713))
    at(posR,.114,.479,.736,drop)
    at(toeR,-1.06,.103,-.15,max(up,snap))
    fromShoulder(p,p.gripL,1,.433,-.243,-.144,pivot)
  }else if(dive){
    p.hip+=.185*snap;p.dz+=.183*snap
    p.lean-=.244*snap;p.roll-=.317*snap;p.nod+=.133*snap
    at(posR,.049,.762,1.207,snap)
    at(toeR,.168,.056,-.76,snap)
    fromShoulder(p,p.gripL,1,.331,.146,-.375,pivot)
    at(p.gripR,-.469,1.404,.183,pivot)
    at(p.posL,.218,.728,-.246,pivot*air)
    p.posL.y+=.056*snap*(1-air)
  }else{
    const low=peak(t,.123,.288,.46,.531),top=peak(t,.46,.601,.623,.85)
    p.hip+=.117*top;p.dz+=.094*snap
    p.lean-=.52*top;p.nod+=.219*top
    at(posR,-.283,.463,.653,low)
    at(posR,-.043,1.399,1.064,peak(t,.309,.46,.562,.731))
    at(posR,.078,1.836,.544,top)
    at(toeR,-.257,.048,-.163,snap)
    at(toeR,-1.256,.117,.044,top)
    at(p.gripR,-.506,1.041,-.196,pivot)
    p.posL.y+=.114*top
  }
}

function strike(p,air) {
  const {t,action}=p
  if(p.variant)return action==='kick'?footCombo(p,air):handCombo(p,air)
  if(action==='punch'||action==='cross') {
    const lead=action==='punch',s=lead?1:-1,impact=lead ? .38 : .40
    const load=peak(t,0,.125,.153,.309),force=peak(t,.165,impact,impact+.037,.765),
      drive=peak(t,.108,impact-.032,impact+.063,.813),pull=peak(t,.53,.72,.79,1)
    const hit=lead?p.gripL:p.gripR,guard=lead?p.gripR:p.gripL
    // Hips lead the shoulder turn, then the fist recoils ahead of the chest.
    p.waist-=s*.263*drive;p.turn+=s*(.148*load-.184*force+.123*pull)
    p.dz+=.042*drive-.031*load;p.dx-=.061*force*s
    p.hip-=.054*load+.035*pull
    p.lean+=.103*force-.058*pull;p.nod-=.068*force
    hit.z+=.113*force-.136*pull;hit.y+=.035*force-.088*load
    hit.x+=(.062*load+.132*pull)*s
    guard.y+=.088*force;guard.x-=.079*s*force
    guard.z+=.226*drive
    p.posL.z+=.088*drive;p.posL.y+=.038*load
    p.posR.z+=.052*pull;p.posR.y+=.046*force
    p.toeR.y+=.48*drive;p.toeR.x+=.112*force
    if(air) {
      p.posL.y+=.125*force*air;p.posR.z-=.144*force*air;p.tilt+=.14*drive*air
    }
  } else if(action==='kick') {
    const chamber=peak(t,0,.218,.282,.443),snap=peak(t,.271,.465,.506,.746),recover=peak(t,.526,.748,.798,1)
    p.posR.x-=.242*chamber+.148*recover
    p.posR.z+=.121*chamber-.064*recover
    p.posR.y+=.108*chamber+.157*snap+.072*recover
    p.toeR.x-=.401*snap;p.toeR.y+=.287*snap
    p.dx+=.083*snap;p.dz+=.069*snap
    p.waist+=.22*snap-.249*recover;p.roll-=.074*snap
    p.hip-=.066*chamber+.087*recover;p.lean+=.203*recover
    p.nod+=.103*snap-.154*recover
    p.gripL.y+=.056*chamber-.089*snap
    p.gripR.y+=.197*snap;p.gripR.z+=.036*snap
    p.gripR.x+=.553*snap
    p.elbowR.x+=1.034*snap
    if(air) {
      p.posL.z-=.57*snap*air;p.toeL.x+=.435*snap*air
      p.posL.y+=.067*air
    }
  } else {
    const wind=peak(t,.015,.20,.226,.42),explode=peak(t,.246,.435,.55,.825),recover=peak(t,.579,.803,.83,1)
    const drive=peak(t,.214,.377,.432,.578)
    p.turn+=.24*explode-.226*wind;p.waist+=.119*explode
    p.lean+=.315*drive-.107*explode+.17*recover;p.roll-=.144*explode
    p.dz+=.088*drive;p.posL.z+=.087*drive;p.posR.z+=.108*drive
    p.gripR.y+=.071*explode-.194*drive
    p.gripR.z+=.125*explode-.063*wind+.383*drive
    p.gripL.y-=.139*wind;p.posR.y+=.116*explode
    const cover=peak(t,.107,.249,.34,.59)
    p.gripL.z+=.129*drive+.174*cover
    p.gripL.x+=.077*cover
    p.posL.y+=.059*explode;p.hip+=.036*explode-.126*recover
    p.toeR.x+=.274*explode;p.nod+=.039*wind-.042*explode
  }
}

// Head stays pointed down the line of the blast while the ribs and elbows
// drive each syllable. Use the attack clock so hit-stop holds the whole pose.
function sonic(p,air) {
  const t=p.t*2.65
  const first=peak(t,.09,.235,.397,.625),second=peak(t,.68,.82,.99,1.19)
  const call=first+second,sway=first-second
  const breath=peak(t,0,.10,.12,.217)+peak(t,.43,.62,.675,.825)+peak(t,1,1.192,1.237,1.368)
  const gather=peak(t,1.08,1.35,1.76,1.95)
  const stutter=peak(t,1.29,1.38,1.403,1.47)+peak(t,1.47,1.548,1.563,1.648)+
    peak(t,1.648,1.735,1.748,1.81)
  const plant=peak(t,1.25,1.794,2.36,2.65)
  const force=peak(t,1.787,1.95,2.334,2.53),flare=peak(t,1.838,2.028,2.289,2.592)
  const shrug=peak(t,2.32,2.496,2.521,2.65)
  const live=peak(t,0,.15,2.45,2.65)
  const hum=.009*sin(t*58)*force
  p.hip+=.034*breath-.068*call-.061*gather-.045*stutter-.119*force+.034*shrug+hum
  p.dz+=.083*call-.061*breath-.042*gather+.051*stutter+.142*force-.042*shrug
  p.dx+=.039*sway+.032*force
  p.turn=mix(p.turn,-.116-.189*sway+.143*gather+.074*force,live)
  p.waist+=.15*live-.094*sway+.147*plant
  p.roll+=.076*sway+.031*live+.063*shrug
  p.lean+=.203*call-.256*breath-.165*gather+.192*stutter+.405*force-.198*shrug+hum
  p.nod=mix(p.nod,-p.lean-.056*call-.084*breath+.078*gather-.071*force+.098*shrug,live)
  p.look=.106*sway

  // Alternate the raised hand, pull both fists in towards the jaw on
  // the staccato notes, then fling the arms wide behind the voice.
  for(const s of [1,-1]){
    const grip=s>0?p.gripL:p.gripR,elbow=s>0?p.elbowL:p.elbowR
    const high=s>0?second:first,low=s>0?first:second
    const x=.097+.113*low+.018*high-.058*gather+.277*flare+.119*shrug
    const y=-.034-.233*low+.15*high+.144*gather-.039*stutter-.191*flare+.109*shrug+.098*s*flare
    const z=.306-.174*low-.185*high-.061*breath-.101*gather+.062*stutter-.587*flare-.114*shrug-.081*s*flare
    fromShoulder(p,grip,s,s*x,y,z,live)
    at(elbow,s*(.73+.41*gather),-.73+.6*gather+.45*flare,-.44-.25*flare,live)
  }
  // A short step plants the lead foot. The rear heel pivots under load.
  p.posL.y+=.096*(peak(t,1.21,1.426,1.45,1.676)+peak(t,2.361,2.48,2.53,2.65))
  p.posL.z+=.118*plant;p.posL.x+=.082*plant
  p.toeR.x+=.161*call+.442*force;p.toeR.y+=.406*force
  if(air){
    at(p.posL,.229,.507+.106*gather-.139*force,.281-.44*force,air)
    at(p.posR,-.193,.322+.056*sway,-.389-.255*force,air)
    p.toeL.x+=air*(.48+.22*force);p.toeR.x+=air*.659
    p.tilt=.231*air*force
  }
}

function specials(p) {
  const {t,action}=p
  if(action==='skyfall') {
    // Carry the hands in a large overhead arc rather than a straight path
    // through the shoulders, then compress into the ground.
    const up=peak(t,.14,.227,.251,.331), arc=peak(t,.516,.574,.596,.658),
      settle=peak(t,.618,.703,.736,.861)
    p.gripL.z+=.218*up+.392*arc;p.gripR.z+=.218*up+.392*arc
    p.lean+=.104*settle;p.hip-=.082*settle
  } else if(action==='special'){
    const pull=peak(t,.26,.342,.397,.513),drive=peak(t,.508,.632,.696,.899)
    p.gripR.z+=.096*pull;p.gripR.x-=.113*pull
    p.gripL.z+=.143*drive;p.gripR.z+=.146*drive
    p.lean+=.107*drive;p.dz+=.049*drive
    p.posL.z+=.131*drive;p.posR.z+=.062*drive
  } else {
    const recoil=peak(t,.561,.677,.693,.847)
    p.gripL.z+=.148*recoil;p.gripR.z+=.148*recoil
    p.lean-=.143*recoil;p.dz-=.083*recoil
  }
}

function recoil(p,h,air) {
  const {t}=p
  const snap=1-ramp(.107,.499,t),fold=peak(t,.157,.47,.551,1),s=h.kickback
  p.turn+=s*(.469*snap-.228*fold)
  p.dx+=.066*s*snap;p.dz-=.048*snap
  p.lean+=.384*fold-.114*snap;p.roll+=.126*s*snap
  p.nod+=.172*fold-.26*snap;p.hip-=.114*fold
  p.gripL.y+=.218*snap-.196*fold
  p.gripR.z-=.185*snap;p.gripR.y+=.138*snap-.082*fold
  p.gripL.x+=.075*snap;p.gripR.x-=.071*fold
  p.posL.y+=(.073+.163*air)*snap;p.toeL.x-=.37*snap
  p.posR.z-=.126*fold
}

// Knockback follows a backward arc. The knees lag behind the shoulders,
// tuck on descent, then reach down into the same brace used by the skid.
function tumble(p) {
  const {t}=p,whip=1-ramp(.04,.361,t),arc=peak(t,0,.317,.41,.821),
    legs=peak(t,.071,.425,.502,.9),tuck=peak(t,.413,.692,.736,.961),land=ramp(.694,.99,t)
  p.hip=.858+.092*arc-.128*land
  p.dz=-.074*whip-.093*land;p.dx=.068*arc-.051*land
  p.lean=-.499*whip-1.24*arc+.54*tuck+.23*land
  p.tilt=-.813*legs+.18*tuck;p.waist=-.418+.598*legs-.31*land
  p.turn=-.694-.408*whip+.894*arc-.391*land
  p.nod=-.415*whip+.31*arc+.234*tuck-.126*land
  p.roll=.289*whip-.122*arc-.236*land
  p.gripL.set(.454+.183*arc,1.34-.536*arc-.196*tuck-.174*land,.291-.61*arc+.175*land)
  p.gripR.set(-.493-.146*arc,1.119-.622*arc+.096*tuck-.506*land,-.114-.485*arc-.249*land)
  p.posL.set(.219,.195+.824*legs+.361*tuck,.434+.281*legs+.122*land)
  p.posR.set(-.23,.183+.463*legs+.317*tuck,-.293+.89*legs-.101*land)
  p.kneeL.set(.33,.83*legs,1);p.kneeR.set(-.429,.87*legs,1)
  p.toeL.set(-.22-.452*legs+.52*tuck,.043,.124*legs)
  p.toeR.set(.37-.89*legs+.686*tuck,-.565,-.34*legs)
}

function skid(p) {
  const {t}=p,brace=1-ramp(.411,1,t),hit=peak(t,0,.194,.248,.775),settle=peak(t,.252,.446,.453,.782)
  p.hip-=.185*brace+.335*hit-.061*settle
  p.lean+=.115*brace+.51*hit;p.nod-=.161*brace+.164*hit
  p.roll+=.815*hit-.048*brace;p.turn-=.378*brace+.13*hit
  p.dz-=.096*brace+.069*hit;p.waist-=.31*brace
  at(p.posL,.232,.111,.568,brace);at(p.posR,-.29,.111,-.42,brace)
  at(p.toeL,-.18+.164*hit,.06,0,brace);at(p.toeR,.216,-.741,0,brace)
  at(p.gripL,.301,1.235-.56*hit,.563+.08*hit,brace)
  at(p.gripR,-.386-.16*hit,.576-.489*hit,-.353+.207*hit,brace)
  p.elbowR.x-=.283*brace
}

function flight(p) {
  const {t,action}=p,fly=action==='pursue'
  const blast=fly ? 1-ramp(.48,1,t) : 0
  const tuck=fly ? 1-ramp(.022,.328,t) : 0
  const sway=fly ? 0 : sin(t*PI*2),bob=fly ? 0 : sin(t*PI*2+.8)
  p.hip=.906+.042*sway-.148*tuck
  p.lean=.193+.298*blast+.34*tuck+.052*bob
  p.nod=-.074-.794*blast+.046*sway
  p.turn=-.898-.214*blast+.131*sway
  p.waist=-.518+.214*blast+.054*bob
  p.tilt=.13*blast;p.roll=.091-.203*blast+.057*bob
  p.dz=.099*blast+.027*sway
  p.posL.set(.214,.57+.062*sway-.294*blast,.284-.612*blast+.054*bob)
  p.posR.set(-.17,.263+.061*bob-.142*blast,-.445+.057*sway)
  p.toeL.set(.526+.405*blast+.148*sway,.141,0)
  p.toeR.set(.77+.249*blast-.088*bob,-.319,0)
  p.kneeL.set(.374,.692-.569*blast,1)
  p.gripL.set(.152,.906+.542+.566*blast-.839*tuck+.05*sway,.526+.126*blast+.04*bob)
  p.gripR.set(-.223*p.build-.132*blast,1.406-.376*blast-.194*tuck-.036*bob,.204-.468*blast)
}

// A leading edge of a glove should reach the victim before their body
// recoils. Delay the arms, hips and trailing foot behind the contact.
function struck(p,reaction,air,interrupted){
  const t=p.t,s=reaction.side<0?-1:1
  const low=reaction.height<.9
  const fold=!low&&(reaction.pose==='body'||reaction.height<1.23)
  const lateral=reaction.pose==='hook'||reaction.pose==='spin'
  const rise=reaction.pose==='rise'||reaction.pose==='uppercut'||reaction.pose==='drive'
  const hard=interrupted?1.18:1
  const contact=(1-ramp(.08,.432,t))*hard
  const follow=peak(t,.018,.219,.287,.683)*hard
  const catchStep=peak(t,.066,.295,.339,.602)
  const returnGuard=peak(t,.291,.532,.642,.981)
  const recover=peak(t,.496,.709,.749,1)
  const behind=reaction.dir===-1
  const strength=low?.13:fold?.19:lateral?.82:.37
  const twist=s*(strength*contact+.327*follow-.17*recover)
  // Replace the generic recoil authored into the base rig. Shin checks
  // buckle one knee, jabs snap the chin, hooks pull across the shoulders.
  p.hip=.895-(low?.136:fold?.081:-.019)*contact-.117*returnGuard
  p.dx=-s*((low?.116:.048)*contact+.046*follow)
  p.dz=-(fold?.148:.081)*contact-.085*follow+.034*recover
  p.waist=-.466+.317*twist
  p.turn=-.54+twist
  p.lean=.103+(low?.125:fold?.538:rise?-.664:-.539)*contact
  p.lean+=(fold?.231:low?.215:-.132)*follow+(fold?.193:.26)*returnGuard
  p.roll=s*((low?.285:lateral?.333:.113)*contact+.136*follow)-.044
  p.look=s*(lateral?.718:.175)*contact-.223*s*returnGuard
  p.nod=.04+(low?.197:fold?.364:-.359)*contact-.144*returnGuard
  if(behind){
    p.lean=.13+.592*contact+.211*follow+.187*returnGuard
    p.nod=.15+.249*contact-.101*returnGuard
    p.dz+=.239*contact+.13*follow
    p.look+=.374*s*follow
  }
  p.tilt-=.17*air*follow
  for(const d of [1,-1]){
    const hand=d>0?p.gripL:p.gripR,elbow=d>0?p.elbowL:p.elbowR
    const foot=d>0?p.posL:p.posR,toe=d>0?p.toeL:p.toeR,knee=d>0?p.kneeL:p.kneeR
    const outside=d===s
    const catchArm=outside?1:.48
    const flail=(low?.184:fold?.128:.339)*follow*catchArm
    const lift=low ? (d===1 ? .413 : .068) : (d===1 ? .184 : .039)
    const balance=(d===1?.064:-.18)*catchStep
    foot.z+=balance+.098*air*follow
    foot.y+=lift*catchStep+.13*air*follow
    toe.x+=(d===1?-.415:.436)*catchStep
    knee.x+=s*(low?.716:.294)*catchStep
    if(low&&d>0)foot.x+=s*.228*catchStep
    fromShoulder(p,hand,d,d*(.056+flail+.057*contact),.087-
        (fold?.293:.101)*contact+(outside?.091:-.369)*follow-.19*returnGuard,
        .286-.326*follow+.118*contact-.129*returnGuard)
    elbow.x=d*(.61+flail);elbow.y=-.847;elbow.z=-.311
  }
}

// A back roll through one shoulder on a grounded heavy. Place each joint
// relative to the pelvis and rotate its pole with it. Leave launchers and
// aerial slams on their own trajectories.
function shoulderRoll(p,f){
  const t=p.t,s=f.reaction?.side<0?-1:1
  const whip=1-ramp(.024,.204,t)
  const turn=ramp(.015,.798,t)
  const a=-2*PI*turn,sy=sin(a),cy=cos(a)
  const roll=sin(PI*turn),tuck=peak(t,.154,.346,.527,.763)
  const brace=ramp(.574,.808,t)
  p.hip=.861+.065*tuck-.233*brace
  p.dz=-.086*whip+.089*brace
  p.dx=-.083*s*roll
  p.lean=a-.528*whip+.355*tuck+.48*brace
  p.waist=-.375+.326*roll
  p.tilt=a-.166*tuck
  p.turn=-.54+s*(.568*whip+.931*tuck)-.14*brace
  p.roll=s*(.239*whip+.457*roll)-.28*brace
  p.look=-.211*s*whip
  p.nod=-.314*whip+.354*tuck-.217*brace
  for(const d of [1,-1]){
    const arm=d===1?p.gripL:p.gripR,elbow=d===1?p.elbowL:p.elbowR
    const leg=d===1?p.posL:p.posR,knee=d===1?p.kneeL:p.kneeR,toe=d===1?p.toeL:p.toeR
    const front=d===1
    const y=(front?-.682:-.741)+(front?.575:.436)*tuck
    const z=(front?.391:-.124)+(front?.115:.627)*tuck
    leg.set(d*(.236+.069*roll),p.hip+y*cy-z*sy,p.dz+z*cy+y*sy)
    at(leg,front?.263:-.313,front?.11:.185,front?.522:-.407,brace)
    toe.set(a+.457*tuck+(front?-.141:.363)*brace,d*.312,0)
    knee.set(d*.301,-sy,cy)
    const up=(front?.539:.278)+.083*d*tuck
    const out=(front?.261:-.172)+.493*tuck
    arm.set(d*(.491-.227*tuck),p.hip+up*cy-out*sy,p.dz+out*cy+up*sy)
    at(arm,front?.441:-.569,front?.835:.152,front?.445:-.28,brace)
    elbow.set(d*.76,-cy,-sy)
  }
}

// Capture the shoe in world space for the duration of the push, including
// when an opponent's sidestep changes the attack line. Release at toe-off.
function plantFoot(p,h){
  const a=p.attack
  if(!a?.keys||a.airborne||p.root.position.y>.001||p.id===5||
    (p.id===0&&a.keys.length===5))return
  const {root,t}=p,contact=a.contact
  const k=contact*(p.action==='kick'?.32:.48)
  if(t<k)return
  const pos=root.position,scale=root.scale.x
  const yaw=root.rotation.y,c=cos(yaw),s=sin(yaw)
  const shoe=p.posL
  if(!h.plant){
    h.plant=true
    h.footX=pos.x+scale*(shoe.x*c+shoe.z*s)
    h.footZ=pos.z+scale*(shoe.z*c-shoe.x*s)
  }
  const off=a.finisher==='launch'?contact-.084:contact+.098
  const w=1-ramp(off,off+.178,t)
  if(!w)return
  const x=(h.footX-pos.x)/scale,z=(h.footZ-pos.z)/scale
  const dx=x*c-z*s-shoe.x,dz=x*s+z*c-shoe.z
  const reachable=min(1,.31/max(.001,Math.hypot(dx,dz)))
  shoe.x+=dx*w*reachable;shoe.z+=dz*w*reachable
  shoe.y=mix(shoe.y,.1,w*ramp(0,k,t))
  // Bend the support knee before the IK chain runs out of length.
  const anchorX=p.dx+.107*p.build*cos(p.waist)
  const anchorZ=p.dz-.107*p.build*sin(p.waist)
  const reach2=(shoe.x-anchorX)**2+(shoe.z-anchorZ)**2
  const maxHeight=shoe.y+Math.sqrt(max(.28,.925**2-reach2))
  p.hip-=min(.082,max(0,p.hip-maxHeight))*w
}

// A clash meets on a shared point in world space. The rigs have different
// scales, so solve the wrists or the instep independently on each side.
function brace(p,lock){
  const hold=lock.hold,t=lock.t,escape=ramp(hold,lock.duration,t)
  if(t>hold){
    const push=sin(escape*PI)
    p.dz-=.079*push;p.lean-=.25*push;p.nod+=.147*push
    p.hip-=.105*push;p.posL.z+=.091*push;p.toeL.x-=.25*push
    p.gripL.x+=.123*push;p.gripR.x-=.15*push
    return
  }
  const atPoint=p.root.worldToLocal(lock.point.clone())
  const sink=.048*ramp(0,.09,t)-.017*ramp(.15,hold,t)
  p.hip-=sink;p.nod+=sink*.88
  if(p.action==='kick'){
    p.posR.set(atPoint.x,atPoint.y+.02,atPoint.z-.16)
    p.kneeR.set(-.49,.86,.53)
    p.toeR.set(.41,-.05,-.28)
  }else{
    const lead=p.action==='punch',side=lead?1:-1
    const strike=lead?p.gripL:p.gripR,guard=lead?p.gripR:p.gripL
    const elbow=lead?p.elbowL:p.elbowR
    p.lean=mix(p.lean,.197+sink*.88,.82)
    p.turn=mix(p.turn,-side*.79,.85)
    p.dz=mix(p.dz,.018,.79)
    p.nod-=.08
    strike.set(atPoint.x,atPoint.y,atPoint.z-.083)
    elbow.set(side*.58,-.53,-.27)
    at(guard,-side*.214,p.hip+.515,.244,.76)
  }
}

// A grounded final blow leaves the opponent balanced for a beat. Let the
// lead knee give way, then the shoulder, before the fall takes over. Keep
// the existing ballistic arc for a launched body, including super finishes.
function lastReaction(p,f,h){
  const t=f.elapsed
  if(f.special||p.root.position.y>.02)return
  if(p.action==='hit'||p.action==='counter')h.collapse=f
  if(h.collapse!==f)return
  // The normal down pose starts from a standing position. Keep the hips
  // low on the way into it so the losing fighter doesn't stand up again.
  if(p.action==='down')p.hip=min(p.hip,.396)
  const drop=ramp(.42,.99,t),fall=1-ramp(f.titleAt,f.titleAt+.51,t)
  if(!drop||!fall)return
  const k=drop*fall
  p.hip=mix(p.hip,.396,k);p.tilt=mix(p.tilt,.26,k)
  p.lean=mix(p.lean,.56,k);p.nod=mix(p.nod,.38,k);p.roll=mix(p.roll,-.24,k)
  p.turn=mix(p.turn,-.34,k);p.waist=mix(p.waist,-.29,k)
  at(p.posL,.225,.098,.513,k);at(p.posR,-.265,.216,-.447,k)
  at(p.toeL,0,.17,0,k);at(p.toeR,1.12,-.32,.085,k)
  at(p.kneeL,.24,.42,1,k);at(p.kneeR,-.26,-1,.43,k)
  at(p.gripL,.39,.184,.51,k);at(p.gripR,-.325,.342,.23,k)
}

const tools={peak,at,fromShoulder}

export function animateRig(p) {
  const h=track(p),f=p.root.userData?.fighter
  const reaction=f?.act===p.action?f.reaction:null
  const {action,time,t}=p,air=ramp(0,.38,p.root.position.y)
  switch(action) {
    case 'idle':ready(p);break
    case 'run':{
      const weight=shuffleWeight(h.forward)
      if(weight<1)run(p,h)
      if(weight>0)shuffle(p,h,weight)
      break
    }
    case 'sidestep':sidestep(p);pivot(p,f);break
    case 'grab':case 'caught':case 'release':case 'whiff':grabPose(p);break
    case 'parry':parry(p,f);break
    case 'burst':breaker(p,air);break
    case 'crossstep':crossstep(p,f);break
    case 'counter':reaction?struck(p,reaction,air,true):counter(p,h.kickback,air);break
    case 'splat':splat(p);break
    case 'dash':dash(p,h);break
    case 'jump':case 'air':jump(p);break
    case 'punch':case 'cross':case 'kick':case 'uppercut':
      strike(p,air);comboMotion(p,air,tools);break
    case 'hit':reaction?struck(p,reaction,air,false):recoil(p,h,air);break
    case 'tumble':
      // Keep the slam horizontal until pavement contact takes over the pose.
      if(reaction?.pose==='grab'&&f.falling&&(f.thrower===3||f.thrower===4)){
        grabPose(p);break
      }
      if(f?.falling&&f.wallSource&&!f.wall)shoulderRoll(p,f)
      else tumble(p)
      break
    case 'skid':skid(p);break
    case 'pursue':case 'hover':flight(p);break
    case 'sonic':sonic(p,air);break
    case 'special':case 'crossfire':case 'skyfall':specials(p);break
    case 'block':{
      const recoil=sin(PI*t)
      p.lean-=.187*recoil;p.dz-=.078*recoil;p.hip-=.063*recoil
      p.gripL.z-=.147*recoil;p.gripR.z-=.148*recoil
      break
    }
  }
  if(action==='idle'||action==='run'||action==='block'){
    const absorb=peak(time-h.landed,-.011,.063,.07,.226)
    p.hip-=.194*absorb;p.lean+=.297*absorb;p.nod-=.182*absorb
    p.gripL.y-=.209*absorb;p.gripR.y-=.242*absorb
  }
  stagePose(p)
  if(h.blend>0 && time-h.changed<h.blend) {
    const snap=action==='parry'? .78 : action==='counter' ? .74 : action==='hit' ? .64 : action==='tumble'||action==='splat' ? .59 : 0
    const fade=(1-snap)*(1-ramp(0,h.blend,time-h.changed))
    blend(p,h.source,fade)
  }
  plantFoot(p,h)
  if(f?.lock)brace(p,f.lock)
  if(p.root.userData?.finish)lastReaction(p,p.root.userData.finish,h)
  else h.collapse=null
  save(h.last,p)
  return p
}
