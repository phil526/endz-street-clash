import {windup} from './travel.js'
// All seven rushes draw into the same streamed batch as the normal strikes.
// Each local pattern runs on the cast clock, including the slow motion finish.
export function createRushFX(T,root,fx){
  const {V,UP,tau,beam,ring,aura,orb,ribbon,star,spill,clamp,smooth,rnd,snow,impact}=fx
  const {cos,sin,PI}=Math
  const centre=V(),contact=V(),side=V(),dir=V(),floor=V()
  const left=V(),right=V(),tip=V(),axis=V(),axis2=V(),base=V()
  const p=V(),q=V(),r=V(),hub=V(),pathLast=V()
  const limbs=[
    ['handL','handR','handL','kneeR'],
    ['footR','footL','footR'],
    ['handL','handR'],
    ['chest'],
    ['handL','handR','footR'],
    ['handL','handR','handL','handR','handL','handR'],
    ['handL','handR','handL','handR','footR']
  ]
  // Local x is across the street, y is up and z points down the attack lane.
  function at(out,anchor,x,y,z){
    return out.copy(anchor).addScaledVector(side,x).addScaledVector(UP,y).addScaledVector(dir,z)
  }
  function joint(node,out){
    if(node?.getWorldPosition)node.getWorldPosition(out)
    else out.copy(node?.isVector3?node:centre)
  }
  function point(out,anchor,x,y,a,b){
    return out.copy(anchor).addScaledVector(x,a).addScaledVector(y,b)
  }
  function diamond(mid,x,y,size,c,fade){
    for(const sign of [-1,1]){
      p.copy(mid).addScaledVector(x,sign*size*.44)
      for(const top of [-1,1]){
        q.copy(mid).addScaledVector(y,top*size)
        beam(p,q,c,size*.21,size*.039,fade)
      }
      beam(mid,p,c,size*.17,0,fade,.2*fade)
    }
    beam(mid,q,c,size*.26,0,fade)
  }
  function chevron(mid,x,y,size,c,alpha){
    p.copy(mid).addScaledVector(y,size*.28)
    for(const sign of [-1,1]){
      point(q,mid,x,y,sign*size,-size*.54)
      beam(p,q,c,size*.24,.012,alpha,alpha*.4)
    }
  }
  // Vinyl grooves with the breaks revolving counter to the spindle.
  function scratch(mid,x,y,radius,t,c,h,alpha){
    for(let j=0;j<5;j++){
      const a=t*6+j*tau/5
      ring(mid,radius,c,radius*.07,alpha,a,1,x,y)
      ribbon(mid,x,y,radius*1.08,a-2*t,1.28,h,radius*.1,alpha,false)
    }
    ring(mid,.89*radius,c,.042,alpha,0,tau,x,y)
    for(let j=0;j<18;j++){
      const a=j*tau/18-t*4
      const u=cos(a)*radius,v=sin(a)*radius
      point(p,mid,x,y,u*.92,v*.92)
      point(q,mid,x,y,u*1.035,v*1.035)
      beam(p,q,j%3?c:snow,.046,.022,alpha)
    }
  }
  // A numbered sequence of dashes, like an LED meter, with live peak markers.
  function meters(mid,x,y,span,t,c,h,alpha){
    for(let j=-15;j<=15;j++){
      const u=j/15
      const count=1+Math.floor(5*(.5+.5*sin(t*11+j*.49))*(.48+.52*rnd(j*3+1)))
      for(let n=0;n<count;n++){
        const a=u*span,b=n*span*.064
        point(p,mid,x,y,a,b)
        q.copy(p).addScaledVector(y,span*.048)
        beam(p,q,n===count-1?h:c,span*.071,span*.071,alpha)
      }
    }
  }
  // Paired luminous pressure fronts. The lighter inner wave follows each beat.
  function echo(mid,radius,t,c,h,alpha){
    for(let j=0;j<3;j++){
      const u=(t+j/3)%1,r=radius*(.45+.8*u)
      hub.copy(mid).addScaledVector(dir,radius*(u-.5))
      const fade=sin(PI*u)*alpha
      ring(hub,r,c,.134*r,fade,0,tau,side,UP)
      ring(hub,r*.89,h,.048*r,fade,0,tau,side,UP)
      for(let i=0;i<17;i++){
        const d=i*tau/17+t
        point(p,hub,side,UP,cos(d)*r,sin(d)*r)
        point(q,hub,side,UP,cos(d)*r*1.08,sin(d)*r*1.08)
        beam(p,q,i%2?c:h,.062*r,.03*r,fade)
      }
    }
  }
  function charge(id,t,c,h){
    const grow=smooth(t*3.8),pulse=.5+.5*sin(t*17)
    const scale=.55+.45*grow
    if(floor.y<1)spill(floor,c,2.2,.53*grow)
    for(const hand of [left,right]){
      aura(hand,c,.45+.16*pulse,.41*grow)
      orb(hand,c,.136+.033*pulse,.74*grow)
    }
    // Keep the brightest parts behind the face on the tight opening shot.
    at(base,centre,0,.04,-.44)
    switch(id){
      case 0: // Jay: electric starting blocks and paired speed wings.
        for(let j=0;j<4;j++)for(const sign of [-1,1]){
          const z=(t*2+j/4)%1
          at(hub,floor,sign*.52,0,z*2.76-1.12)
          chevron(hub,side,dir,.35,c,sin(PI*z)*grow)
          at(p,base,.15*sign,.02-j*.1,0)
          for(let k=1;k<=6;k++){
            const u=k/6
            at(q,base,sign*scale*(.15+1.47*u),.02+u*(.99-j*.21)-j*.1+
              (k%2?-.122:0)+.04*sin(t*10+k),-u*.64)
            beam(p,q,j===2?h:c,.115*(1-u)+.058,.104*(1-u)+.022,grow)
            p.copy(q)
          }
          star(q,c,.16*grow)
        }
        break
      case 1: // Ren: split vinyl rotating on two planes.
        scratch(base,side,UP,1.17*scale,t,c,h,grow)
        axis.copy(side).addScaledVector(UP,.23*sin(t*7)).normalize()
        scratch(floor,axis,dir,1.24*scale,-t,c,h,grow)
        for(let j=0;j<3;j++){
          ribbon(base,side,UP,scale*(1.23+.042*j),j*2.09-10*t,1.94,c,.21,grow,false)
        }
        break
      case 2: // Giggs: a gilt crown, building one bar at a time.
        for(let j=-7;j<=7;j++){
          const rise=smooth(t*3.5-Math.abs(j)*.19),x=j*.19,y=.65+.54*(j%2===0?1:.45)-Math.abs(j)*.043
          at(p,base,x,-.67,0);at(q,base,x,(.67+y)*rise-.67,0)
          beam(p,q,c,.13,.046,rise*.22,rise*.91)
          if(j>-7)beam(r,q,c,.073,.075,rise)
          if(j%2===0)star(q,h,rise*.31)
          r.copy(q)
        }
        for(let i=0;i<3;i++){
          at(hub,base,0,-.7-i*.065,.018)
          beam(at(p,hub,-1.43,0,0),at(q,hub,1.43,0,0),i===1?h:c,.06,.06,grow)
        }
        for(const hand of [left,right]){
          for(let i=0;i<3;i++){
            at(hub,hand,0,i*.058-.058,0)
            ring(hub,.147+.023*pulse,c,.033,grow)
          }
        }
        break
      case 3: // Narstie: twin bass drivers snapping in and out together.
        for(const sign of [-1,1]){
          at(hub,base,sign*1.03,.13,-.05)
          const rad=scale*(.65+pulse*.083)
          for(let j=0;j<4;j++){
            ring(hub,rad*(1-j*.25),j===1?h:c,j===1?.16:.075,grow,0,tau,side,UP)
          }
          aura(hub,c,.59*scale,grow)
          for(let j=0;j<24;j++){
            const d=j*tau/24,r=rad*(1.14+.26*pulse+.19*rnd(j+1))
            point(p,hub,side,UP,cos(d)*rad,sin(d)*rad)
            point(q,hub,side,UP,cos(d)*r,sin(d)*r)
            beam(p,q,c,.09,0,grow)
          }
        }
        break
      case 4: // Blade: a rotating fan of faceted ruby tracers.
        for(let j=0;j<12;j++){
          const d=j*tau/12+t*(j%2?1.16:-.92)
          axis.copy(side).multiplyScalar(cos(d)).addScaledVector(UP,sin(d))
          axis2.copy(side).multiplyScalar(-sin(d)).addScaledVector(UP,cos(d))
          hub.copy(base).addScaledVector(axis,scale*(j%2?1.24:.85))
          diamond(hub,axis2,axis,(j%2?.46:.22)*scale,j%2?c:h,grow)
          if(j%2)beam(base,hub,c,.012,.125,grow*.3,grow)
        }
        break
      case 5: // Dizzee: two bands of pirate radio interference.
        for(const sign of [-1,1]){
          at(hub,base,0,.13*sign,-.03)
          axis.copy(UP).multiplyScalar(sign)
          meters(hub,side,axis,1.74,t*sign,c,h,grow)
        }
        for(let j=0;j<27;j++){
          const x=sin(t*5+j*1.7)*.16
          at(p,base,x-2,j*.085-1.17,0)
          at(q,base,x+2,j*.085-1.17,0)
          beam(p,q,c,.044,.044,.17*grow)
        }
        break
      case 6: // D Double E: call, then response from the opposite hand.
        echo(base.addScaledVector(dir,-.24),1.14*scale,t*1.07,c,h,grow)
        for(let i=0;i<2;i++){
          const hand=i?left:right,f=(t*2.16+i*.5)%1
          ring(hand,.12+.32*f,i?c:h,.068,grow*sin(f*PI),0,tau,side,UP)
        }
        break
    }
    // A sparse field of rising sparks silhouettes the casting pose.
    for(let i=0;i<43;i++){
      const angle=i*2.4,y=(rnd(i+5)+t*(.52+.74*rnd(i+65)))%1
      at(p,floor,cos(angle)*.96,y*2.56,sin(angle)*.53-.24)
      q.copy(p).addScaledVector(UP,.08+.42*rnd(31*i))
      beam(p,q,i%4?c:h,.038,0,sin(PI*y)*grow,0)
    }
  }
  // Trace the real footwork, including the low frame rate case where the
  // entire approach can take just a handful of rendered frames.
  const sample={f:{id:0,p:V()},type:'rush',side,dir}
  function dash(s,id,c,h){
    const t=s.t,progress=clamp((t-1.15)*4),fade=1-smooth((t-1.37)/.43)
    if(!fade)return
    sample.f.id=id;sample.from=s.from||s.a;sample.to=s.to||s.a
    const v=sample.f.p
    for(let j=0;j<4;j++){
      const sign=j%2?1:-1,col=j<2?c:h
      let last=0
      for(let i=0;i<=30;i++){
        const u=i/30,f=progress*u,d=f*11+t*8
        sample.t=1.15+f*.25
        windup(sample)
        v.x=Math.max(-18,Math.min(18,v.x))
        v.z=Math.max(-4.8,Math.min(4.8,v.z))
        let x=.5*sign,y=.29+j*.36
        switch(id){
          case 0: y=j<2?.105:.21;x*=1+.25*sin(8*u);break
          case 1: x=cos(d+1.57*j)*.85;y=1+.61*sin(d+1.57*j);break
          case 2: x=sign*.62;y=j<2?.22:1.66;break
          case 3: x*=.81+u;y+=.57*(1-u);break
          case 4: x=.15*sign;y=.32+.39*j;break
          case 5: y+=.26*(i%3===1?1:-.4);break
          case 6: x=.36*sign;y=.89+sin(d*.63+(j<2?0:PI))*.56;break
        }
        at(q,v,x,y,0)
        const w=(j<2 ? .135 : .09)*sin(PI*u*.89)
        if(i)beam(pathLast,q,col,last,w,fade)
        last=w;pathLast.copy(q)
        if(j===0&&i%6===3){
          at(hub,v,0,.11,0)
          if(id===0)chevron(hub,side,dir,.36,c,fade)
          if(id===4)diamond(pathLast,side,UP,.24,c,fade)
          if(id===5)meters(hub,side,UP,.56,t+i,c,h,.65*fade)
          if(id===3||id===6){
            hub.y+=.87
            ring(hub,.75+(1-u)*.61,col,.091,fade*.74,0,tau,side,UP)
          }
          if(id===1)ribbon(hub,side,dir,1-u*.52,d,3,col,.17,fade,false)
        }
      }
    }
    for(let j=0;j<39;j++){
      const d=j*2.4,v=(rnd(17*j)+t*1.52)%1
      at(p,centre,cos(d)*.84,sin(d)*.76,-v*3.42)
      at(q,p,0,0,-.14-rnd(62+j)*1.63)
      beam(p,q,j%3?c:h,.046+.11*rnd(23+j),0,(1-v)*fade,0)
    }
    if(floor.y<1)spill(floor,c,1.22,fade*.47,2.48,Math.atan2(dir.x,dir.z))
  }
  function strikes(s,id,c,h){
    const beats=s.move.beats,t=s.t
    if(id===3&&t<1.95){
      // The shoulder barge winds up for a single hit rather than a flurry.
      const push=smooth((t-1.2)/.74)
      for(let j=0;j<3;j++){
        const u=(j/3+t*2)%1
        at(base,centre,.18,0,.64-.92*u)
        ring(base,.39+u*.74,c,.117*push,sin(u*PI)*push,0,tau,side,UP)
      }
    }
    for(let i=0;i<=beats.length;i++){
      const final=i===beats.length,age=t-(final?1.95:beats[i])
      const sign=i%2?1:-1,accent=i%2?h:c
      const lead=id===5?.063:id===2?.16:.103
      const u=clamp((age+lead)/(lead+.14))
      if(u===0||u===1)continue
      const weight=sin(PI*u),travel=smooth((age+lead)/(lead+.03))
      const bone=s[limbs[id][i]]
      joint(bone,tip)
      if(id===3&&bone?.localToWorld)bone.localToWorld(tip.set(-.21,.43,.073))
      const width=final?.41:.26
      aura(tip,c,width*1.74,.61*weight)
      orb(tip,accent,width*.85,weight)
      // Let each arm or foot carve a line in its own plane. The last few
      // frames of a swipe continue toward contact as the limb pulls away.
      base.copy(tip).lerp(contact,.6*smooth(age*11))
      switch(id){
        case 0:
          at(p,tip,sign*.15,final?-1.43:-.13,-1.22)
          beam(p,tip,c,0,.29,0,weight)
          at(hub,tip,0,final?-.28:0,-.41)
          chevron(hub,side,dir,.5,accent,weight)
          ribbon(base,dir,UP,.52,travel*2-2.75,1.87,c,.18,weight,false)
          break
        case 1:
        case 2:{
          const radius=id===1?1.08:.88,tilt=id===1?.43:.19
          axis.copy(side).multiplyScalar(sign).addScaledVector(UP,tilt).normalize()
          base.addScaledVector(dir,-radius)
          ribbon(base,dir,axis,radius,-2.73+2.15*travel,2.14,c,id===1?.31:.42,weight)
          ribbon(base,dir,axis,radius*1.12,-2.13+travel*2,1.11,h,.09,weight,false)
          if(id===1)ring(base,radius*.78,c,.052,.56*weight,0,tau,dir,axis)
          break
        }
        case 3:
          for(let j=0;j<9;j++){
            const d=j*tau/9
            point(p,tip,side,UP,cos(d)*.57,sin(d)*.57)
            at(q,tip,cos(d)*1.1,sin(d)*1.1,-1.86)
            beam(p,q,c,.155,0,weight,0)
          }
          break
        case 4:
          axis.copy(UP).addScaledVector(side,.37*sign).normalize()
          axis2.copy(dir).multiplyScalar(.52).addScaledVector(axis,final?1:sign).normalize()
          q.copy(base).addScaledVector(axis2,1.45*travel)
          p.copy(q).addScaledVector(axis2,-2.12)
          beam(p,base,c,.01,.43,.15*weight,weight)
          beam(base,q,c,.43,.01,weight,.13*weight)
          diamond(base,side,axis2,.46,accent,weight)
          break
        case 5:
          at(p,tip,sign*.29,-.22*sign,-.71)
          for(let j=1;j<=9;j++){
            q.copy(p).lerp(tip,1/(10-j))
            if(j<9)q.y+=(j%2?1:-1)*.133
            beam(p,q,c,.09,.14,weight);p.copy(q)
          }
          break
        case 6:
          for(let j=0;j<3;j++){
            at(p,base,0,0,(travel-j*.28)*.43-.22)
            ring(p,(.12+.18*travel)*(1+j*.24),j===1?h:c,.109-j*.023,weight,0,tau,side,UP)
          }
          break
      }
      if(age>=0){
        const flare=1-smooth(age/.14)
        star(contact,accent,width*3.36,flare)
        for(let j=0;j<14;j++){
          const d=j*2.4+i
          at(q,contact,cos(d)*.84,sin(d)*.59,rnd(i+j)*1.52)
          beam(contact,q,j%2?c:snow,.11,0,flare,0)
        }
      }
    }
  }
  function release(s,id,c,h){
    const age=s.t-1.95,u=clamp(age/.7),power=1-(1-u)**3
    const fade=1-smooth((u-.4)/.6)
    impact(contact,dir,age,'rush',c,h,s.guard)
    if(s.guard||!fade)return
    // Extend the last accent down the lane. Strong accents frame the
    // launched actor, keeping the centre clear in the match-ending camera.
    at(base,contact,0,.78*power,5.66*power)
    const radius=.3+1.7*power
    switch(id){
      case 0:
        for(let j=0;j<8;j++){
          const d=j*tau/8
          point(p,contact,side,UP,cos(d)*.6,sin(d)*.6)
          for(let k=1;k<=12;k++){
            const v=k/12,m=radius*(.4+.64*v)+.45*rnd(j*17+k)
            at(q,contact,cos(d)*m,sin(d)*m+v*power,8.1*v*power)
            beam(p,q,j%3?c:h,.16*(1-v)+.014,.13*(1-v),fade)
            p.copy(q)
          }
        }
        break
      case 1:
        axis.copy(dir).addScaledVector(UP,.39*sin(u*9)).normalize()
        for(let i=0;i<3;i++){
          at(hub,base,0,i*.74-1,-2*i*power)
          scratch(hub,side,axis,radius*(1.25+i*.32),u*3+i,c,h,fade)
        }
        break
      case 2:
        for(let j=0;j<24;j++){
          const d=j*tau/24,x=cos(d),y=sin(d)
          const long=j%3===0
          const sz=radius*(long?1.59:1.15)
          at(p,base,x*radius*.61,y*radius*.61,-1)
          at(q,base,x*sz,y*sz,1)
          beam(p,q,long?h:c,.24,.03,fade)
          if(long)star(q,c,.58,fade)
        }
        break
      case 3:
        for(let j=0;j<24;j++){
          const d=j*tau/24,x=cos(d)*radius,y=sin(d)*radius
          at(p,contact,x*.25,y*.25,-.16)
          at(q,base,x*1.47,y*1.47,1.74*power)
          beam(p,q,j%4?c:h,.27,.035,fade,0)
          aura(q,c,1.21,fade*.31)
        }
        break
      case 4:
        for(let j=0;j<21;j++){
          const d=j*2.4-u
          axis.copy(side).multiplyScalar(cos(d)).addScaledVector(UP,sin(d))
          axis2.copy(dir).addScaledVector(axis,.69).normalize()
          at(hub,base,radius*cos(d),radius*sin(d),(rnd(j+3)-.5)*7*power)
          diamond(hub,axis,axis2,.54+radius*.36,j%3?c:h,fade)
        }
        break
      case 5:
        for(const sign of [-1,1]){
          at(hub,base,sign*radius,-.69,-1.47*power)
          meters(hub,dir,UP,1.5*radius,age*sign,c,h,fade)
        }
        break
      case 6:
        echo(base,radius*1.32,u*1.7,c,h,fade)
        at(base,contact,0,.04,2.04*power)
        echo(base,radius*.84,u*1.7+.43,h,c,fade*.86)
        break
    }
  }
  const alert=[1,.29,.049],clear=[.12,.94,1]
  // These rails are fixed at the committed positions. A successful dodge
  // leaves the rush trail on the ground behind the defender's new stance.
  function telegraph(s){
    const {line,elapsed,dodge}=s
    const fade=smooth((elapsed-.64)/.11)*(1-smooth((elapsed-1.13)/.27))
    if(!fade)return
    const ready=elapsed>=line.open-line.buffer
    const colour=ready?clear:alert
    const width=.61,span=Math.max(.3,line.from.distanceTo(line.to))
    base.copy(line.from).setY(.047);hub.copy(line.to).setY(.047)
    for(const sign of [-1,1]){
      at(p,base,width*sign,0,-.23)
      at(q,hub,width*sign,0,.89)
      beam(p,q,colour,.066,.078,.75*fade,fade)
      at(p,base,width*.88*sign,0,-.23)
      at(q,hub,width*.88*sign,0,.89)
      beam(p,q,colour,.013,.021,.77*fade,fade)
    }
    const count=Math.ceil(span/.76)
    for(let j=0;j<count;j++){
      const z=(j+(elapsed*4)%1)*span/count
      at(axis,base,0,0,z)
      chevron(axis,side,dir,.357,colour,fade)
    }
    ring(hub,.79,colour,.078,fade)
    if(!dodge)return
    const swing=smooth((elapsed-dodge.start)/.18),w=sin(PI*swing)
    for(let i=0;i<5;i++){
      p.copy(hub);p.y+=.09+i*.25
      q.copy(s.target.p).addScaledVector(dir,-.27+i*.11);q.y+=.22+i*.24
      beam(p,q,i%2?clear:snow,.02,.061,w*.12,w)
    }
  }
  return function rushFX(s,c,h){
    if(!s)return
    const {a,b,t}=s,id=s.f.id
    dir.copy(s.dir)
    side.set(-dir.z,0,dir.x)
    centre.copy(a).addScaledVector(UP,1.11)
    contact.copy(b).addScaledVector(UP,1.18).addScaledVector(dir,-.13)
    floor.copy(a).addScaledVector(UP,.048)
    joint(s.handL,left);joint(s.handR,right)
    if(s.line)telegraph(s)
    if(t<1.15){charge(id,t,c,h);return}
    if(t<1.8)dash(s,id,c,h)
    if(s.dodge)return
    if(t<2.09)strikes(s,id,c,h)
    if(t>=1.95)release(s,id,c,h)
  }
}
