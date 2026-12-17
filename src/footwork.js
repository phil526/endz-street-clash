// Metres in the fighter's frame. L is the lead side (+X) and +Z faces the rival.
const {sin,cos,PI,abs,max,min}=Math
const tempo=[8.87,6.98,4.04,4.95,6.23,7.33,7.12]
const mix=(a,b,w)=>a+(b-a)*w
function ease(t,a,b){
  const u=max(0,min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
const peak=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))

// Keep the hands at the jaw through a slip, including on the wider bodies.
// The outside elbow follows the ribs while the lead glove probes for range.
function guard(p,weight,reach,sway,duck=0){
  const x=p.dx-.51*sin(p.roll),y=p.hip+.51*cos(p.lean)*cos(p.roll)
  const z=p.dz+.51*sin(p.lean),w=.15*p.build+.035*duck
  for(const s of [1,-1]){
    const grip=s>0?p.gripL:p.gripR
    grip.x=mix(grip.x,x+s*w-.03*sway,weight)
    grip.y=mix(grip.y,y+(s>0?-.033+.034*sway:.058)+.078*duck,weight)
    grip.z=mix(grip.z,z+(s>0?.353+reach:.282)+.084*(p.build-1),weight)
  }
}

// The base guards are specific to each fighter. Shift the weight *inside*
// the existing stance without translating a planted shoe across the road.
export function ready(p){
  const {time,id}=p
  const beat=time*(tempo[id]??7.12)
  const rock=sin(beat),bob=sin(2*beat-.48)
  let sink=.041,drive=.045*rock
  switch(id){
    case 0: // Jay springs off the ball of his back foot.
      sink+=.017*bob
      p.toeR.x+=.23*max(0,rock)
      p.gripL.z+=.059*max(0,rock)
      p.nod-=.072
      break
    case 1: // Ren sits deep on the back leg, offering a low lead hand.
      sink+=.027+.014*rock
      drive-=.041
      p.turn-=.077*rock
      p.posR.x-=.036
      p.gripL.y+=.043*bob
      break
    case 2: // A long, patient guard and a slow shoulder check.
      sink=.018+.008*rock
      drive*=.6
      p.turn-=.112
      p.posL.z+=.033
      p.gripR.y+=.071
      p.nod+=.049*max(0,-rock)
      break
    case 3: // Broad, square base. Roll from one leg to the other.
      sink=.05+.02*bob
      drive*=.39
      p.dx+=.065*rock
      p.posL.x+=.089;p.posR.x-=.089
      p.roll+=.071*rock
      p.nod+=.092
      break
    case 4: // Tight shell, shifting just off centre.
      sink+=.013+.008*rock
      p.roll+=.079*rock
      p.gripR.y+=.052
      p.gripL.z-=.061
      p.elbowL.x-=.15
      break
    case 5: // Quick double-time feints over a low base.
      sink+=.017+.021*bob
      drive+=.023*rock
      p.gripL.z+=.078*max(0,bob)
      p.toeR.x+=.31*max(0,rock)
      p.nod-=.172
      break
    case 6: // Two small bounces under a loose, tapping lead.
      sink+=.021*sin(time*14.24)
      p.lean-=.068;p.nod+=.046*bob
      p.roll+=.067*rock;p.turn+=.085*rock
      p.gripL.y-=.194+.042*bob;p.gripL.z+=.125+.044*rock
      p.gripR.y+=.006-.02*bob;p.gripR.z+=.029
      p.elbowL.x+=.239
      break
  }
  p.dx+=.49*drive;p.dz+=drive;p.hip-=sink
  p.waist+=.063*rock
  for(const hand of [p.gripL,p.gripR]){
    hand.z+=drive;hand.y-=sink;hand.x+=.44*drive
  }
}

// Side and retreat shuffles use short steps with a staggered base. The
// full sprint gradually takes over as the direction turns toward the rival.
export function shuffleWeight(forward){
  return 1-ease(forward,.62,.957)
}
export const strideLength=1.52

export function shuffle(p,h,weight){
  const {side,forward,phase}=h
  const angle=phase*2*PI,rock=cos(angle-.94),bob=cos(2*angle-2.05)
  const lateral=abs(side),back=max(0,-forward),diagonal=max(0,2*side*forward)
  p.hip=mix(p.hip,.798-.024*bob+.008*lateral-.031*back-.019*diagonal,weight)
  p.dz=mix(p.dz,.046*forward+.016*rock,weight)
  p.dx=mix(p.dx,.052*side+.026*rock,weight)
  p.lean=mix(p.lean,.163-.119*back+.04*bob+.094*max(0,forward),weight)
  p.nod=mix(p.nod,-.65*p.lean+.023*rock,weight)
  p.roll=mix(p.roll,-.162*side+.052*rock,weight)
  p.waist=mix(p.waist,-.45+.137*rock+.137*lateral,weight)
  p.turn=mix(p.turn,-.661-.105*rock+.116*lateral,weight)
  // Shorten contact on a diagonal to keep the heels from crossing.
  const contact=.33-.076*diagonal
  for(const s of [1,-1]){
    const ankle=s>0?p.posL:p.posR,toe=s>0?p.toeL:p.toeR,knee=s>0?p.kneeL:p.kneeR
    // Relative speed equals minus root speed during ground contact. Ease
    // one full stride through recovery, bringing the foot under the hip.
    const f=(phase+(s>0?0:.5))%1
    const offset=strideLength*(contact*.5-f+ease(f,contact,1))
    const swing=max(0,(f-contact)/(1-contact)),lift=sin(PI*swing)**2
    ankle.x=mix(ankle.x,s*(.198+.099*lateral+.086*diagonal)+side*offset,weight)
    ankle.z=mix(ankle.z,s*(.279-.085*lateral-.067*diagonal)+forward*offset,weight)
    ankle.y=mix(ankle.y,.1+.136*lift,weight)
    toe.x=mix(toe.x,(.106+.317*forward*cos(PI*swing))*lift,weight)
    toe.y=mix(toe.y,(s>0?.093:-.57)+.216*side,weight)
    toe.z*=1-weight
    knee.x=mix(knee.x,.419*s+.38*side,weight)
  }
  guard(p,weight,.035*rock,rock)
}

export function sidestep(p){
  const {t}=p,s=p.variant<0?-1:1
  const slip=peak(t,0,.292,.427,.74),brake=peak(t,.436,.69,.725,1)
  const low=peak(t,.01,.259,.54,.963),sway=slip-.55*brake
  p.hip-=.204*low+.063*brake
  p.dx+=s*(.097*slip-.046*brake);p.dz+=.055*slip-.042*brake
  p.roll-=s*(.39*slip-.176*brake)
  p.turn+=s*(.322*slip-.14*brake)
  p.waist+=s*.245*sway
  p.lean+=.311*low-.083*brake;p.nod-=.395*low
  p.look+=s*.122*slip
  // The lead foot leaves first, the trailing leg pushes, then catches up.
  // Project start and finish shoe positions onto the circular path in
  // flow.js. Interpolate each foot independently in the original frame,
  // then rotate back into the local frame for the IK solver.
  const path=p.root.userData?.fighter?.path,scale=p.root.scale.x
  const distance=s*1.22/scale,move=ease(t,0,.87)
  const angle=path?.angle||0,cu=cos(angle*move),su=sin(angle*move)
  for(const side of [1,-1]){
    const ankle=side>0?p.posL:p.posR,toe=side>0?p.toeL:p.toeR
    const knee=side>0?p.kneeL:p.kneeR,lead=s===side
    const step=lead?ease(t,.018,.55):ease(t,.285,.855)
    const lift=sin(PI*step)
    if(path){
      const x=ankle.x*scale,z=ankle.z*scale
      const ex=x*cos(angle)+(z-path.end)*sin(angle)
      const ez=(z-path.end)*cos(angle)-x*sin(angle)
      const ax=mix(x,ex,step),az=mix(z-path.radius,ez,step)
      const offset=mix(path.radius,path.end,move)
      const localX=(ax*cu-az*su)/scale
      const localZ=(az*cu+ax*su+offset)/scale
      ankle.x=max(-.671,min(.671,localX))
      ankle.z=max(-.62,min(.62,localZ))
      toe.y+=angle*(step-move)
    }else ankle.x+=distance*(step-move)
    ankle.y+=(lead?.149:.179)*lift
    toe.x+=(lead?.118:.511)*lift
    toe.y+=s*(lead?.349:.194)*low
    knee.x+=s*(lead?.729:.342)*low
  }
  guard(p,peak(t,0,.196,.719,1),-.09*low,s*sway,low)
}

// Both shoulders hit the wall, then the head and wrists rebound a beat
// later. The shoes slide out under the knees before the fighter pushes up.
export function splat(p){
  const {t}=p
  const shock=1-ease(t,.175,.478),fall=peak(t,.201,.565,.667,1)
  const fling=1-ease(t,.27,.6),brace=peak(t,.49,.684,.733,1)
  const whip=peak(t,.024,.13,.176,.338),shake=.036*sin(t*55)*shock
  const slump=peak(t,.291,.602,.716,.976)
  p.hip+=.022*shock-.474*fall
  p.lean-=.286*shock-.704*slump
  p.nod-=.439*whip-.366*slump
  p.roll+=.084*shock+.265*slump+shake
  p.turn+=.622*shock+.375*fall;p.waist+=.429*shock+.284*fall
  p.dx-=.069*slump;p.dz-=.072*shock+.117*fall
  p.posL.x+=.132*fall;p.posR.x-=.059*fall
  p.posL.z+=.242*fall;p.posR.z+=.48*fall+.216*shock
  p.posL.y+=.136*whip
  p.toeL.x-=.41*whip+.199*fall;p.toeR.y+=.361*fall
  p.kneeL.x+=.28*fall;p.kneeR.x-=.23*fall
  p.gripL.set(.153+.537*fling+.211*fall,p.hip+.521+.204*whip-.429*fall+shake,
    .455-.516*fling+.099*slump)
  p.gripR.set(-.148-.516*fling-.541*peak(t,.22,.54,.819,1),
    p.hip+.539+.103*whip-.637*peak(t,.29,.59,.678,.879)+shake,
    .329-.399*fling-.076*brace)
  p.elbowL.set(.829,-.45,-.159)
  p.elbowR.set(-.89,-.48,-.106)
}

// The counter first breaks the guard and turns the head, then folds the
// ribs over the supporting knee. An airborne victim tucks both legs.
export function counter(p,side,air){
  const {t}=p
  const stun=1-ease(t,.155,.473),whip=1-ease(t,.087,.338)
  const flail=peak(t,0,.167,.222,.51),fold=peak(t,.236,.562,.647,1)
  const catchStep=peak(t,.087,.309,.437,.83),turn=side*(stun-.461*fold)
  p.hip-=.016*stun+.24*fold
  p.dx+=.081*turn;p.dz-=.089*stun-.044*fold
  p.lean+=.653*fold-.632*stun
  p.roll+=.319*turn
  p.waist+=.462*turn;p.turn+=.882*turn
  p.look-=.428*side*whip
  p.nod+=.271*fold-.457*whip
  p.posL.y+=.187*catchStep+.351*air+.101*stun;p.posR.y+=.247*air
  p.posL.z+=.082*stun-.115*fold;p.posR.z-=.153*fold
  p.toeL.x-=.539*stun-.433*air;p.toeR.x+=.413*fold+.617*air
  p.kneeL.x+=.352*turn
  for(const s of [1,-1]){
    const grip=s>0?p.gripL:p.gripR,high=side===s?1:0
    const spread=.274*stun+.271*flail
    grip.x+=s*(spread+.383*fold+.191*air*max(catchStep,fold))
    grip.y+=.183*stun-.279*flail+.28*high*flail-(.676+.284*high)*fold
    grip.z+=.123*whip-.581*flail-.105*fold
    const elbow=s>0?p.elbowL:p.elbowR
    elbow.x+=s*.379*flail
  }
}

// On the second half of a slip the hips turn first. The outside shoe
// brakes while the inside knee follows the new line of attack.
export function pivot(p,f) {
  const {t,id}=p,side=f?.stepSide||p.variant||1
  const reach=peak(t,.23,.54,.68,.99),turn=peak(t,.33,.69,.82,1)
  const low=peak(t,.07,.39,.5,.81),weight=id===3?1.22:id===2?.78:1
  p.waist+=side*(.54*reach-.26*turn)
  p.turn+=side*(.29*low-.42*turn)
  p.lean+=.137*low*weight
  p.hip-=.061*low*weight
  p.nod-=.153*low;p.look-=.21*side*turn
  p.dz+=.112*reach
  const post=side>0?p.posL:p.posR,trail=side>0?p.posR:p.posL
  post.z+=.106*reach
  trail.z-=.133*reach
  const lead=side>0?p.toeL:p.toeR
  lead.y-=.56*side*turn
  const hand=side>0?p.gripL:p.gripR
  hand.z+=.16*turn;hand.y-=.12*turn
}

// Keep the centre of mass close to the pavement on a switch. The rear arm
// stays extended during the pass and whips back into guard on the plant.
export function crossstep(p,f){
  const {t,id}=p,side=f?.stepSide||1
  const dash=peak(t,.01,.21,.58,.86),turn=peak(t,.39,.68,.78,.98)
  const stop=peak(t,.61,.8,.85,1),high=id===3||id===2
  const swing=Math.sin(2*PI*t)
  p.hip-=(high?.18:.264)*dash+.185*stop
  p.lean+=(high?.54:.782)*dash-.23*stop
  p.nod-=.685*dash-.138*stop
  p.roll-=side*(.346*dash-.21*stop)
  p.turn+=side*(.416*dash-.84*turn)
  p.waist+=side*(.66*dash-.55*turn)
  p.look+=side*.43*turn
  p.dz+=.131*dash-.092*stop
  p.dx+=side*.099*dash
  for(const s of [1,-1]){
    const foot=s>0?p.posL:p.posR,knee=s>0?p.kneeL:p.kneeR
    const toe=s>0?p.toeL:p.toeR,arm=s>0?p.gripL:p.gripR
    const sweep=s*side*swing,trail=s===side
    foot.z=mix(foot.z,.61*sweep,dash)
    foot.y+=dash*(.139-.092*sweep)
    toe.x+=dash*(.469-.397*sweep);toe.y-=.61*turn*side
    knee.x-=.538*turn*side
    arm.x=mix(arm.x,s*(trail?.51:.26)*p.build,dash)
    arm.y=mix(arm.y,p.hip+(trail?.21:.406),dash)
    arm.z=mix(arm.z,trail?-.285:.851,dash)
    arm.x+=s*.183*turn
    arm.z+=.24*turn
  }
  guard(p,peak(t,.69,.882,.907,1),.07,0,.58)
}

// The palm crosses the attack line, catches, then guides the blow past
// the temple. The opposite hand chambers for the player's reply.
export function parry(p,f){
  const t=p.t,s=f?.reaction?.side<0?-1:1
  const tap=1-ease(t,.09,.48),roll=peak(t,.01,.42,.61,.964),stay=1-ease(t,.49,1)
  const arm=s>0?p.gripL:p.gripR,elbow=s>0?p.elbowL:p.elbowR
  p.turn+=s*(-.372*tap+.83*roll)
  p.waist+=s*(-.221*tap+.46*roll)
  p.roll+=s*(.15*tap+.243*roll)
  p.dx-=s*.115*stay;p.dz-=.09*roll
  p.lean-=.244*tap-.153*roll;p.nod+=.139*tap-.119*roll
  p.hip-=.123*stay;p.posR.z-=.137*stay
  p.posL.x+=.104*roll;p.toeR.y-=s*.48*roll
  guard(p,stay,-.038,0,.45)
  arm.x=mix(arm.x,s*(.084*tap+.625*roll)*p.build,stay)
  arm.y=mix(arm.y,p.hip+.727+.086*roll,stay)
  arm.z=mix(arm.z,.603*tap+.332*roll,stay)
  elbow.x=s*.84;elbow.y=-.52;elbow.z=.165
}

export function breaker(p,air){
  const t=p.t,compress=1-ease(t,.114,.304)
  const pop=peak(t,.121,.292,.493,.94),brace=peak(t,.42,.691,.73,.98)
  p.hip+=.088*pop-.201*compress-.186*brace
  p.turn+=.53*pop;p.waist+=.326*pop
  p.lean+=.49*compress-.416*pop+.214*brace
  p.nod-=.12*compress+.086*pop
  p.dz-=.086*pop
  for(const s of [1,-1]){
    const arm=s>0?p.gripL:p.gripR,elbow=s>0?p.elbowL:p.elbowR
    const foot=s>0?p.posL:p.posR,toe=s>0?p.toeL:p.toeR
    arm.x+=s*(.652*pop-.285*compress+.216*brace)
    arm.y+=s*(.116*pop+.103*compress)-.184*brace
    arm.z+=.11*compress-.415*pop
    elbow.x+=s*.49*pop
    foot.x+=s*.134*(pop+brace)
    foot.y+=.082*pop+air*(.345+.14*s)
    toe.x+=air*.517
  }
}
