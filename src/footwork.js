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
  // Subtract the same eased 1.22 m travel used by the sidestep action so
  // the planted shoe stays on its mark even on slower animation frames.
  const distance=s*1.22/p.root.scale.x,move=ease(t,0,.86)
  for(const side of [1,-1]){
    const ankle=side>0?p.posL:p.posR,toe=side>0?p.toeL:p.toeR
    const knee=side>0?p.kneeL:p.kneeR,lead=s===side
    const step=lead?ease(t,.018,.55):ease(t,.285,.855)
    const lift=sin(PI*step)
    ankle.x+=distance*(step-move)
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
