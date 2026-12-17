// Frame the two rigs in their respective forward (+Z) spaces. Hand targets
// are derived from the other rig's rotated ribs rather than guessed in world
// space. This keeps the clinch in contact for short and tall opponents alike.
import {crew} from './fighter_crew.js'
import {throws,ramp} from './grapple.js'

const {sin,cos,PI}=Math
const wave=(t,l,m,r)=>ramp(l,m,t)*(1-ramp(m,r,t))
const mix=(a,b,w)=>a+(b-a)*w
function at(v,x,y,z,w){
 v.set(mix(v.x,x,w),mix(v.y,y,w),mix(v.z,z,w))
}

// The carrier and receiver share one set of phase markers, including through
// the fast pivot. The torso stays high on a fling and hits the road on a slam.
function receivePose(id,u,sign){
 const lock=ramp(.01,.19,u),pull=wave(u,.22,.43,.67)
 const carry=ramp(.39,.71,u),down=ramp(.75,1,u)
 const fling=wave(u,.56,.8,1),slam=throws[id].rise<0?down:0
 const scoop=id===3?carry:0,spin=(id===1||id===5)?fling:0
 return {
  hip:.904-.078*lock-.137*pull-.079*carry-.465*slam,
  dz:.013*lock-.024*pull-.061*down,
  lean:.117+.069*lock+.034*pull-.59*carry-.44*down-.58*slam-.57*scoop+.68*scoop*down,
  turn:sign*(-.16*lock+.32*pull+.43*fling+.55*spin),
  roll:sign*(-.117*pull+.22*carry+.36*spin-.22*slam),
  tilt:-.39*carry-.71*slam,waist:sign*.57*fling,
  nod:.147*pull-.21*fling+.16*slam,look:0,dx:0
 }
}
function caught(p,id,u,sign,body){
 Object.assign(p,body)
 const pull=wave(u,.16,.44,.74),lift=ramp(.41,.72,u),fling=wave(u,.54,.78,1)
 const slam=throws[id].rise<0?ramp(.78,1,u):0
 for(const side of [1,-1]){
   const front=side===sign?1:0
   const hand=side>0?p.gripL:p.gripR,foot=side>0?p.posL:p.posR
   const toe=side>0?p.toeL:p.toeR,knee=side>0?p.kneeL:p.kneeR
   // Brace at the attacker's shoulder, then let the near arm whip out.
   hand.set(side*(.28*p.build+.2*fling+.13*lift),
     p.hip+.4-.145*pull+.203*front*fling-.45*lift,
     .49+.048*pull-.78*lift-.237*fling+.22*front*lift)
   foot.set(side*(.2+.14*lift),.105+.13*pull*front+(.32+.28*front)*lift+.081*fling-.27*slam,
     side*.258*(1-lift)-.074*pull+(.32+.24*(1-front))*lift)
   knee.set(.42*side,.74*lift,1)
   toe.set(-.52*lift+.29*pull,.28*side,-.2*lift*side)
 }
}

// A point on the front edge of the defender's jacket. Apply the same ZXY
// composition as the skeleton in fighters.js, then reverse the facing basis.
function collar(v,body,x,y,z,ratio,gap,lift){
 const vx=x*cos(body.turn)+z*sin(body.turn)
 const vz=z*cos(body.turn)-x*sin(body.turn)
 const vy=y*cos(body.lean)-vz*sin(body.lean)
 v.set(-(vx*cos(body.roll)-vy*sin(body.roll))*ratio,
   lift+(body.hip+vx*sin(body.roll)+vy*cos(body.roll))*ratio,
   gap-(body.dz+y*sin(body.lean)+vz*cos(body.lean))*ratio)
}

function carrier(p,f,id,u,sign,body){
 const close=ramp(0,.17,u),load=wave(u,.2,.43,.67),lift=wave(u,.41,.71,.97)
 const drive=ramp(.69,.94,u),twist=wave(u,.36,.77,1)
 const slam=throws[id].rise<0?drive:0
 const bass=id===3,sweep=id===1||id===4,spin=id===5
 const echo=id===6?wave(u,.4,.53,.61)+wave(u,.59,.69,.76):0
 const squat=bass?.276:sweep?.17:.117
 p.hip=.91-.068*close-squat*load+.09*lift-.236*slam
 p.dz=.066*close-.045*load+.019*lift+.102*drive
 p.dx=sign*(.046*load-.052*twist+.066*drive)
 p.turn=sign*(-.25-.33*load+.63*twist+.51*drive)
 p.waist=sign*(-.22-.15*load+.44*twist+.35*drive)
 p.lean=.114+.115*close+.024*load-.165*lift+.31*drive+.266*slam-.123*echo
 p.nod=-p.lean*.55+.13*slam;p.roll=sign*(.082*load-.143*twist-.103*slam)
 if(id===2)p.turn-=.44*drive
 if(spin)p.roll-=.21*twist
 const scale=p.root.scale.y
 const target=crew[f?.throwTarget],ratio=(target?.height||1)/scale
 const gap=(f?.throwGap||.8)/scale,high=(f?.throwLift||0)/scale
 const letGo=ramp(.726,.942,u)
 for(const side of [1,-1]){
   const lead=side===sign,hand=side>0?p.gripL:p.gripR
   const elbow=side>0?p.elbowL:p.elbowR
   const ankle=side>0?p.posL:p.posR,toe=side>0?p.toeL:p.toeR
   const bend=wave(u,.23,.43,.64)
   ankle.set(side*(.215+.082*load+.067*slam),
     .103+(lead?.075*bend:.114*twist),
     (lead?.284:-.278)+(lead?.13*bend:-.13*slam))
   toe.set(lead?0:.52*twist,.32*side-sign*.35*twist,0)
   const y=bass?.15-.088*load:lead?.409:.275
   collar(hand,body,-side*.143*(target?.build||1),y,.136*(target?.depth||1),ratio,gap,high)
   elbow.set(side*(.77+.28*lift),-.63+.47*twist,-.34)
   // Different release silhouettes. The free arm counterbalances the
   // striking limb while the gripping hand stays attached until the pivot.
   if(id===0&&!lead){
     // Running knee and two-handed shove.
     at(ankle,.06*side,.706,.276,lift)
     toe.x+=lift
   }else if(id===1&&!lead){
     at(ankle,-.03*side,.222,.699,twist)
     at(hand,.48*side,1.31,-.19,twist)
   }else if(id===2&&!lead){
     // Pull the near shoulder in and drive the opposite forearm upward.
     at(hand,.241*side,.93,.216,load)
     at(hand,.056*side,1.55,.79,twist)
   }else if(id===4&&lead){
     at(ankle,.248*side,.13,.636,twist)
   }else if(spin&&!lead){
     at(ankle,.34*side,.46,-.529,twist)
     at(hand,.711*side,1.25,.042,twist)
   }else if(id===6){
     hand.y+=.111*echo;hand.z-=.112*echo
   }
   const finishY=bass?.53:id===2?(lead?1:1.54):sweep?.87:id===6?1.46:1.18
   const finishZ=lead||bass||id===6||id===0?.753:id===2?.811:.237
   at(hand,side*(lead?.18:.3),finishY,finishZ,letGo)
 }
}

export function grabPose(p){
 const f=p.root.userData.fighter
 if(p.action==='whiff'){
   const reach=wave(p.t,0,.39,1)
   p.lean+=.48*reach;p.hip-=.143*reach;p.dz+=.149*reach;p.turn+=.56*reach
   at(p.gripL,.239,1.28,.894,reach);at(p.gripR,-.227,1.25,.833,reach)
   p.posL.z+=.116*reach;p.toeR.x+=.379*reach
   return
 }
 const id=f?.thrower??p.id,sign=Math.sign(throws[id].turn)
 const release=p.action==='release',landing=p.action==='tumble'
 const u=release||landing?1:p.t
 const body=receivePose(id,u,sign)
 if(p.action==='caught'||landing)return caught(p,id,u,sign,body)
 carrier(p,f,id,u,sign,body)
 if(release){
   const back=ramp(.093,1,p.t)
   p.hip=mix(p.hip,.89,back);p.dz*=1-back;p.dx*=1-back
   p.turn=mix(p.turn,-.59,back);p.waist=mix(p.waist,-.41,back)
   p.lean=mix(p.lean,.12,back);p.roll*=1-back;p.nod*=1-back
   at(p.gripL,.154,1.398,.406,back);at(p.gripR,-.163,1.411,.289,back)
   at(p.posL,.21,.1+.136*sin(PI*p.t),.325,back)
   at(p.posR,-.228,.1+.1*sin(PI*p.t),-.305,back)
 }
}
