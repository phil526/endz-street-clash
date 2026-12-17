import {MathUtils,Vector3} from 'three'
import {director} from './camera.js'

const {clamp,lerp,smoothstep}=MathUtils
const V=()=>new Vector3()

// The street runs along +X. Aim down the street while travelling, then
// step sideways to separate silhouettes and crane over rear attackers.
// An opponent crossing behind the player must never turn the controls around.
export function runView(camera,right){
  const focus=V(),aim=V(),forward=V(),delta=V(),centre=V()
  const cinematic=director(camera)
  let subject=null,yaw=0,tilt=0,range=0,zoom=0,side=1

  return (g,dt)=>{
    const hero=g.pair[0],p=hero.p,target=g.target,aspect=camera.aspect
    const cut=hero!==subject
    subject=hero
    const damp=rate=>cut?1:1-Math.exp(-rate*dt)
    let nearest=Infinity,back=0,crowd=0,weight=0
    centre.set(0,0,0)
    for(const f of g.pair){
      if(f===hero||f.hp<=0)continue
      delta.subVectors(f.p,p)
      const d=Math.hypot(delta.x,delta.z)
      const near=1-smoothstep(d,2,4.9)
      nearest=Math.min(nearest,d)
      crowd+=near
      back=Math.max(back,near*smoothstep(-delta.x,.1,1.6))
      const w=near*(f===target?2:f.warning>0?1.4:.5)
      centre.addScaledVector(delta,w)
      weight+=w
    }
    centre.multiplyScalar(1/(weight+1))
    const fight=1-smoothstep(nearest,1.8,5.3)
    const pack=smoothstep(crowd,1,4)
    // Keep the same shoulder through a string. Start a fresh approach
    // from the side that exposes the greatest width of the target.
    if(cut||fight<.05){
      side=target&&target.p.z>p.z?-1:1
    }
    const edge=smoothstep(Math.abs(p.z),2.15,4.55)
    const pan=lerp(side*.56,Math.sign(p.z)*.47,edge)*fight
    const turn=lerp(yaw,pan,damp(4.2))
    yaw=cut?0:yaw+clamp(turn-yaw,-dt*1.09,dt*1.09)
    forward.set(Math.cos(yaw),0,Math.sin(yaw))
    right.set(-forward.z,0,forward.x)
    const lift=Math.max(p.y,target?.p.y||0)
    const pitch=.24+fight*.19+pack*.09+back*.17+.08*smoothstep(lift,.7,3)
    tilt=lerp(tilt,pitch,damp(6.4))

    // Pull the focal point towards the group fairly slowly. Track the
    // player tightly even if lock-on changes several times on one dash.
    centre.y=0
    centre.multiplyScalar(.46).addScaledVector(forward,1.1-fight*.77-back*.36)
    centre.y=1.24-.18*fight+.47*(target?.p.y||0)-p.y*.43
    focus.lerp(centre,damp(7.2))
    aim.copy(p).add(focus)
    const h=Math.sin(tilt),z=Math.cos(tilt)
    zoom=lerp(zoom,g.stop>0?1.75:0,damp(20))
    const fov=(aspect<1?56:49)+pack*1.6-zoom
    const slope=Math.tan(fov*Math.PI/360)
    let wanted=5.63-.53*fight+.58*pack+.26*back
    // Fit bounds in camera space. Do not let a retreating enemy or a
    // distant body drag the lens away from the immediate skirmish.
    for(const f of g.pair){
      const main=f===hero
      if(!main&&f.hp<=0)continue
      delta.subVectors(f.p,aim)
      const depth=delta.dot(forward)
      const side=Math.abs(delta.dot(right))
      const near=main?1:1-smoothstep(Math.hypot(f.p.x-p.x,f.p.z-p.z),2.3,3.9)
      if(!near)continue
      const vertical=main?.73:.91
      const feet=delta.y-.09,head=delta.y+2.04
      const fit=Math.max(
        (side+.4)/(.89*slope*aspect)-depth*z+head*h,
        (head*z+depth*h)/(.7*slope)-depth*z+head*h,
        -(feet*z+depth*h)/(vertical*slope)-depth*z+feet*h
      )
      const limit=6.9+clamp((1-aspect)*2.55,0,1.6)
      wanted=Math.max(wanted,lerp(5,main?fit:Math.min(fit,limit),near))
    }
    range=lerp(range,wanted,damp(wanted>range?14:4.2))
    const distance=Math.max(range,wanted*.92)
    // A fast lateral dash can reach the pavement before the shoulder
    // catches up. Keep the eye on the road side of both rows of props.
    const arm=distance*z
    const dz=clamp(forward.z*arm,aim.z-4.74,aim.z+4.74)
    const dx=Math.sqrt(Math.max(0,arm*arm-dz*dz))
    camera.position.copy(aim)
    camera.position.x-=dx
    camera.position.z-=dz
    right.set(-dz,0,dx).normalize()
    camera.position.y+=distance*h
    camera.position.addScaledVector(right,g.shake*.61*Math.sin(g.time*72))
    camera.position.y+=g.shake*.45*Math.cos(g.time*55)
    camera.lookAt(aim)
    camera.fov=fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    // Use the regular signature shots until impact, then cut back to
    // the whole pack for the knockback. Keep the input basis above.
    const s=g.super
    if(g.finisher||s&&s.t<1.95||g.state==='outro'&&g.winner===0&&g.age>=.65){
      const b=s?.target||g.finisher?.loser||g.pair[1]
      return cinematic.frame({...g,pair:[hero,b]},dt)
    }
    return aim
  }
}
