// The combat simulation decides whether a hit landed. Resolve the painted
// impact *once*, after both actors have posed, so it stays in the world as
// the elbow retracts and the victim recoils. This does not alter hit tests.
import {Vector3,MathUtils} from 'three'
export function contactAnchors(){
  const tip=new Vector3(),point=new Vector3(),closest=new Vector3(),u=new Vector3(),v=new Vector3()
  const segment=new Vector3(),offset=new Vector3()
  let best
  function test(joint,start,end,radius){
    // Find the surface of the nearest body capsule along the line to the
    // striking extremity. The contact can be slightly inside the surface.
    const axis=segment.subVectors(end,start)
    const t=MathUtils.clamp(offset.subVectors(joint,start).dot(axis)/Math.max(1e-6,axis.lengthSq()),0,1)
    point.lerpVectors(start,end,t)
    offset.subVectors(joint,point)
    const distance=offset.length()
    const gap=Math.max(0,distance-radius)
    if(gap<best){
      closest.copy(point).addScaledVector(offset,Math.min(1,radius/Math.max(.0001,distance)))
      best=gap
    }
  }
  return function resolve(g,actors){
    for(const e of g.particles){
      if(!e.origin||e.anchored)continue
      e.anchored=true
      const {a,b,link,combo}=e.origin
      const strike=actors.get(a.id),target=actors.get(b.id)
      if(!strike||!target||!a.attack)continue
      const act=a.attack.act
      if(act==='kick'){
        // Ankle joint to instep, not the centre of the shin.
        strike.footR.localToWorld(tip.set(0,-.033,.105))
      }else if(a.id===3&&(a.attack.solo&&a.attack.finisher||['launch','clap','boom','spike','quake'].includes(a.attack.narstie))){
        strike.handR.getWorldPosition(tip).lerp(strike.handL.getWorldPosition(v),.5)
      }else if(act==='punch'||act==='cross'||act==='uppercut'){
        const hand=act==='punch'?strike.handL:strike.handR
        hand.getWorldPosition(tip).addScaledVector(a.facing,.055)
      }else continue
      best=Infinity
      target.head.localToWorld(u.set(0,.015,0))
      target.head.localToWorld(v.set(0,.19,0))
      test(tip,u,v,.142)
      target.chest.localToWorld(u.set(0,-.09,0))
      target.chest.localToWorld(v.set(0,.415,0))
      test(tip,u,v,b.id===3?.318:.215)
      for(const limb of target.limbs){
        if(e.kind==='guard'){
          limb.fore.getWorldPosition(u);limb.fist.getWorldPosition(v)
          test(tip,u,v,.095)
        }
        limb.thigh.getWorldPosition(u);limb.shin.getWorldPosition(v)
        test(tip,u,v,.127)
        limb.foot.getWorldPosition(u);test(tip,u,v,.089)
      }
      e.p.copy(tip).lerp(closest,.42)
      strike.contact={attack:a.attack,position:e.p}
      if(g.finisher?.hero===a&&g.finisher.loser===b&&!g.finisher.special)g.finisher.point.copy(e.p)
      if(link&&e.kind==='hit'&&!g.finisher){
        // Reserve the broad flash and sustained spray for the sixth input.
        const fifth=combo%6===5
        e.scale*=fifth?.81:.61
        e.life=Math.min(e.life,fifth?.235:.175)
      }
    }
  }
}
