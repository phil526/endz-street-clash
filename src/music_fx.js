// Flat inked surfaces give the neon strokes a readable silhouette against
// the street and sky. A single streaming mesh holds all solid projection props.
function surfaces(T,root){
  const geometry=new T.BufferGeometry()
  const ink=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
  const stream=new T.InterleavedBuffer(new Float32Array(6*8192),6).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',new T.InterleavedBufferAttribute(stream,3,0))
  geometry.setAttribute('color',new T.InterleavedBufferAttribute(stream,3,3))
  const props=new T.Mesh(geometry,ink)
  props.frustumCulled=false
  root.add(props)
  const data=stream.array
  let offset=0
  function clear(){
    offset=0
    props.visible=false
  }
  function vertex(p,c,shade){
    data[offset++]=p.x;data[offset++]=p.y;data[offset++]=p.z
    data[offset++]=c[0]*c[0]*shade;data[offset++]=c[1]*c[1]*shade;data[offset++]=c[2]*c[2]*shade
  }
  function quad(a,b,c,d,colour,light=1){
    vertex(a,colour,light);vertex(b,colour,light);vertex(c,colour,light)
    vertex(c,colour,light);vertex(d,colour,light);vertex(a,colour,light)
  }
  function flush(){
    if(!offset)return
    props.visible=true
    geometry.setDrawRange(0,offset/6)
    stream.clearUpdateRanges();stream.addUpdateRange(0,offset);stream.needsUpdate=true
  }
  return {clear,quad,flush}
}

export function musicFx(T,root,fx){
  const {V,Z,UP,tau,beam,ring,aura,orb,ribbon,star,bolt,spill,clamp,smooth,rnd,snow}=fx
  const {cos,sin,PI}=Math,black=[.034,.042,.11],ink=[.128,.116,.203],paper=[1,.996,.84]
  const {clear,quad,flush}=surfaces(T,root)
  // Discard positions after each frame. Reuse vectors at the next beat.
  const points=[]
  let free=0
  function at(p,x,k=0,y,l=0,z,m=0){
    const q=points[free]||(points[free]=V())
    free++
    q.copy(p)
    if(x)q.addScaledVector(x,k)
    if(y)q.addScaledVector(y,l)
    if(z)q.addScaledVector(z,m)
    return q
  }
  function start(){
    free=0
    clear()
  }
  const rotate=(x,y,d)=>at(x).multiplyScalar(cos(d)).addScaledVector(y,sin(d))
  const arc=(p,x,y,d,r)=>at(p,x,cos(d)*r,y,sin(d)*r)
  const lerp=(a,b,k)=>at(a).lerp(b,k)
  function panel(p,x,y,w,h,c,v=1,stroke=0){
    const a=at(p,x,-w,y,-h),b=at(p,x,w,y,-h),d=at(p,x,-w,y,h),e=at(p,x,w,y,h)
    quad(a,b,e,d,c,v)
    if(stroke){
      beam(a,b,c,stroke);beam(b,e,c,stroke);beam(e,d,c,stroke);beam(d,a,c,stroke)
    }
  }
  function box(p,x,y,z,w,h,d,c){
    const a=at(p,x,-w,y,-h,z,d),b=at(p,x,w,y,-h,z,d),e=at(p,x,w,y,h,z,d),f=at(p,x,-w,y,h,z,d)
    const A=at(a,z,-2*d),B=at(b,z,-2*d),E=at(e,z,-2*d),F=at(f,z,-2*d)
    quad(a,b,e,f,c,.79);quad(A,B,E,F,c,.38)
    quad(b,B,E,e,c,.46);quad(a,f,F,A,c,.55)
    quad(f,e,E,F,c,1);quad(a,b,B,A,c,.12)
  }
  function band(p,x,y,r,inner,col,count=32,start=0,arcSize=tau,highlight=0){
    let a=arc(p,x,y,start,r),b=arc(p,x,y,start,inner)
    for(let j=1;j<=count;j++){
      const d=start+j/count*arcSize,A=arc(p,x,y,d,r),B=arc(p,x,y,d,inner)
      quad(a,b,B,A,col,1-highlight*(.5+.5*cos(j*2*tau/count)))
      a=A;b=B
    }
  }
  // A centred label, moving highlight wedges and the two bands of grooves
  // stay in the plane of each spinning record as it changes pitch.
  function record(p,x,y,z,r,spin,c,h,lit=1){
    band(p,x,y,r,.043*r,black,36)
    const q=at(p,z,r*.009)
    band(q,x,y,.374*r,.043*r,c,24,spin,tau,.54)
    band(q,x,y,.96*r,.46*r,ink,36,spin,tau,.93)
    const top=at(q,z,.01*r)
    for(let j=0;j<2;j++){
      const angle=spin+j*PI
      band(top,x,y,.945*r,.479*r,c,5,angle,.26,.67)
      band(top,x,y,.9*r,.53*r,paper,3,angle+.33,.052)
      band(top,x,y,.29*r,.235*r,paper,5,angle,.88)
    }
    // Short segments instead of a full ring tessellation on every groove.
    for(let i=0;i<28;i++){
      const a=tau*i/28,b=tau*(i+1)/28
      beam(arc(p,x,y,a,r),arc(p,x,y,b,r),c,.11*r,.11*r,lit)
      if(!(i%7))orb(arc(p,x,y,a+spin,r),h,r*.29,lit)
      beam(arc(top,x,y,a,r*.68),arc(top,x,y,b,r*.68),h,.027*r,.027*r,.63*lit)
    }
    orb(top,paper,r*.39,lit)
    aura(top,c,1.28*r,.24*lit)
  }

  function woofer(p,x,y,z,r,t,c,h){
    const pulse=.5+.5*cos(t*42)
    band(p,x,y,r,.79*r,c,26,t,tau,.8)
    const q=at(p,z,.009*r)
    band(q,x,y,.918*r,.21*r,ink,32,t,tau,.87)
    band(at(q,z,.011*r),x,y,.37*r,0,h,22,-t,tau,.88)
    for(let i=0;i<18;i++){
      const a=tau*i/18,b=tau*(i+1)/18
      const out=at(p,z,.03*r)
      beam(arc(out,x,y,a,r),arc(out,x,y,b,r),c,.1*r)
      const centre=at(q,z,.041*r)
      beam(arc(centre,x,y,a,r*.38),arc(centre,x,y,b,r*.38),h,(.11+.12*pulse)*r)
      if(!(i%3))orb(arc(centre,x,y,a,r*.81),snow,.13*r)
    }
    const head=at(p,z,.1*r)
    aura(head,c,r*(.76+pulse*.56),.68);orb(head,h,r*(.21+.37*pulse))
  }
  function stack(p,x,y,z,r,t,c,h){
    // Twin bass drivers, three high-frequency horns and a lit cabinet edge.
    box(p,x,y,z,.78*r,1.56*r,.42*r,ink)
    const q=at(p,z,.435*r)
    panel(q,x,y,r*.72,r*1.51,black)
    for(const j of [-1,1]){
      const top=at(p,y,j*r*1.56)
      beam(at(top,x,-.78*r,z,.42*r),at(top,x,.78*r,z,.42*r),c,.12*r)
      for(const k of [-1,1]){
        const corner=at(top,x,k*.78*r,z,.42*r)
        beam(corner,at(corner,z,-.84*r),h,.058*r)
        beam(corner,at(corner,y,-j*1.56*r),c,r*.127)
        orb(corner,snow,.24*r)
      }
      woofer(at(q,y,(-.2+.638*j)*r,z,r*.02),x,y,z,.593*r,t+j*.05,c,h)
    }
    for(let i=0;i<3;i++){
      const horn=at(q,x,(i-1)*.412*r,y,1.248*r,z,.03*r)
      panel(horn,x,y,.168*r,.106*r,c,.16,.056*r)
      orb(horn,h,.14*r)
    }
  }

  function tower(p,x,z,w,height,c,h,t,seed){
    if(height<=.012)return
    const q=at(p,UP,height*.5),roof=at(p,UP,height)
    box(q,x,UP,z,w,height*.5,w,ink)
    for(const k of [-1,1]){
      for(const j of [-1,1]){
        const base=at(p,x,k*w,z,j*w),top=at(base,UP,height)
        beam(base,top,c,.063*w,.13*w)
        beam(top,at(top,x,-k*w*2),c,.146*w)
      }
      const end=at(roof,x,k*w)
      beam(at(end,z,w),at(end,z,-w),h,.13*w)
    }
    const stories=Math.min(12,Math.ceil(height/(w*.67)))
    for(let floor=0;floor<stories;floor++){
      const mid=at(p,UP,(floor+.5)*height/stories)
      for(let i=0;i<3;i++){
        const bright=rnd(seed*44+floor*9+i)
        const v=at(mid,x,(i-1)*w*.59,z,w*1.024)
        panel(v,x,UP,w*.205,height/stories*.26,bright>.33?h:c,bright>.33?.88:.23)
        if(bright>.68)orb(v,h,.41*w)
      }
      const strip=at(mid,z,.113*w,x,w*1.025)
      panel(strip,z,UP,w*.76,height/stories*.2,c,floor%2?.49:.17)
    }
    const aerial=at(roof,UP,Math.min(height*.3,w*.77))
    beam(roof,aerial,c,.146*w,.046*w)
    star(aerial,h,w*(.4+.17*sin(26*t+seed)))
  }

  function note(p,x,y,z,r,c,h,bright){
    panel(p,x,y,r,.47*r,bright?paper:c)
    const q=at(p,z,.009*r)
    panel(q,x,y,r*.918,r*.401,bright?c:ink,.76)
    const label=at(q,z,.009*r)
    panel(label,x,y,.862*r,.33*r,bright?paper:c)
    // Hot foil and a centre seal on every note.
    const seal=at(label,z,.014*r)
    panel(seal,rotate(x,y,PI*.25),rotate(x,y,PI*.75),r*.204,r*.204,bright?c:snow)
    for(const i of [-1,1]){
      panel(at(seal,x,i*.58*r),x,y,.107*r,.27*r,bright?c:ink)
      const corner=at(p,x,i*r,y,.47*r)
      beam(corner,at(corner,y,-.94*r),h,r*.145)
      beam(corner,at(corner,x,-i*r*2),c,r*.116)
    }
  }

  function aerial(p,x,z,size,c,h,t){
    const tip=at(p,UP,3.36*size)
    for(let side=0;side<3;side++){
      const radial=rotate(x,z,tau*side/3+.5),next=rotate(x,z,tau*(side+1)/3+.5)
      const base=at(p,radial,.59*size),corner=at(p,next,.59*size)
      beam(base,tip,c,.112*size,.052*size)
      for(let j=0;j<6;j++){
        const a=lerp(base,tip,j/6),b=lerp(corner,tip,j/6)
        beam(a,b,h,.052*size)
        beam(j%2?a:b,lerp(j%2?corner:base,tip,(j+1)/6),c,.053*size)
      }
    }
    for(let j=0;j<3;j++){
      const bar=at(tip,UP,-j*.23*size)
      beam(at(bar,x,-.41*size),at(bar,x,.41*size),h,.118*size)
    }
    const peak=at(tip,UP,.35*size)
    beam(tip,peak,c,.14*size)
    star(peak,h,.44*size);aura(peak,c,size*.84,.74)
    for(let i=0;i<3;i++){
      const k=(i/3+t*1.8)%1
      for(const side of [0,PI])ring(peak,(.3+k)*size,c,.109*size,1-k,side-.89,1.78,x,UP)
    }
    return peak
  }

  // The hero shot previews the motif over the fighter's shoulders. Keep
  // the centre open for the pose and the bottom third clear for the title.
  function intro(s,c,h){
    const {a,t,dir}=s,x=at(Z).set(-dir.z,0,dir.x),lift=s.type==='fall'
    const size=smooth(t/.33)*(1-smooth((t-.97)/.18))
    if(size<.015)return
    const base=at(a,dir,-.57),centre=at(base,UP,1.28)
    for(const side of [-1,1]){
      const hub=at(centre,x,side*(lift?1.02:1.18),UP,.16*sin(6*t+side))
      const col=side<0?c:h
      switch(s.f.id){
        case 0:{
          const a=at(hub,UP,-.78),b=at(hub,UP,.86)
          for(let j=0;j<3;j++){
            const y=(j/3+t*1.7)%1
            const mid=lerp(a,b,y),k=size*sin(PI*y)
            ring(mid,k*.51,col,.108,k,0,tau,x,lift?dir:UP)
            star(at(mid,x,side*k*.51),col,.24*k)
          }
          if(size>.3)bolt(a,b,col,.11,14,Math.floor(t*24)+side,.23)
          break
        }
        case 1:
          record(hub,x,rotate(UP,dir,lift?.97:.16*side),dir,size*.67,t*(lift?-11:9),c,h)
          break
        case 2:
          for(let i=0;i<4;i++){
            const p=at(base,x,side*(.46+.34*i),dir,-.18*rnd(i))
            const height=(lift?1.12+.31*i:.86+1.39*rnd(51+i))*size
            tower(p,x,dir,.153*size,height,c,h,t,i)
          }
          break
        case 3:{
          const r=size*(.64+.067*cos(24*t))
          woofer(hub,x,lift?rotate(UP,dir,.79):UP,dir,r,t,c,h)
          ring(hub,r*1.26,c,.072,size,0,tau,x,UP)
          break
        }
        case 4:
          for(let i=0;i<6;i++){
            const u=(t*.64+i/6)%1,d=t*8+i*2.4
            const p=at(hub,UP,u*2.1-1,x,.49*sin(d),dir,.19*cos(d))
            const r=.27*size*sin(PI*u)
            if(lift){
              const top=at(p,UP,1.38*r),low=at(p,UP,-1.38*r)
              quad(top,at(p,x,r*.72),low,at(p,x,-r*.72),c,.84)
              beam(top,low,h,.36*r,.12*r,size)
            }else note(p,rotate(x,UP,d),rotate(x,UP,d+PI*.5),dir,r,c,h,i%3===0)
          }
          break
        case 5:
          for(let i=0;i<4;i++){
            const k=(i/4+t*1.58)%1
            const p=lift?at(hub,UP,k*2-1):centre
            ring(p,lift?.54:.58+1.48*k,col,.163,size*sin(k*PI),(side>0?0:PI)-.73,1.46,x,lift?dir:UP)
          }
          star(hub,col,size*.52)
          break
        case 6:
          for(let i=0;i<17;i++){
            const p=at(hub,x,(i-8)*.067)
            const freq=.14+.64*cos(t*14+i*.44)**2
            beam(at(p,UP,-freq*.5),at(p,UP,freq),i%4?c:h,.062,.08,size)
          }
          ribbon(hub,x,UP,.71,side*t*7,5.3,col,.21,size)
          break
      }
    }
    flush()
  }

  function hand(s,left){
    const node=left?s.handL:s.handR
    if(node?.getWorldPosition)return node.getWorldPosition(at(s.a))
    return at(s.a,s.dir,.44,UP,1.32)
  }
  function rails({s,c,h,x,z,goal,u,after,power}){
    const step=Math.floor(s.t*28)
    for(const side of [1,-1]){
      const col=side>0?c:h,base=hand(s,side>0)
      const trigger=s.move.beats[side>0?0:1]
      const sent=smooth((s.t-1.15)/(trigger-1.15))
      const force=(.6+.4*Math.cos(s.t*24)**2)*power
      const kick=at(goal,x,s.guard?0:after*6,UP,.6*after)
      const node=at(base,x,.39,z,side*.5,UP,side*.45)
      const end=lerp(node,kick,sent)
      aura(base,col,1.24,force*.68);orb(node,col,.66,force)
      beam(base,node,col,.23,.41,power)
      ring(node,.37,col,.109,power,0,tau,z,UP)
      beam(node,end,col,.55,.86,force*.8);beam(node,end,col,.139,.36,power)
      // Twin electrical rails twist in opposite directions at each drum hit.
      for(let j=0;j<3;j++){
        let last=node
        for(let i=1;i<=34;i++){
          const k=i/34,r=sin(PI*k)*(.13+.083*j),a=k*16*side+2.09*j+s.t*17
          const q=at(lerp(node,end,k),UP,sin(a)*r,z,cos(a)*r)
          beam(last,q,j===0?snow:col,.082,.082,power)
          last=q
        }
      }
      for(let i=0;i<3;i++){
        const k=(i/3+s.t*2)%1
        ring(lerp(node,end,k),.34+.33*k,col,.059,power*sin(PI*k),0,tau,UP,z)
      }
      if(power>.43){
        bolt(node,end,col,.15,20,step+side*37,.39)
        for(let j=0;j<4;j++){
          const q=lerp(node,end,rnd(step+j*8))
          bolt(q,at(q,x,.64*rnd(step+j),UP,.45*side,z,rnd(j)-.5),col,.068,9,j+step,.18)
        }
      }
      star(end,col,.46+.49*u,power)
    }
  }

  function vortex({s,c,h,x,z,goal,u,after,power}){
    const r=.49*(1-smooth(after*1.67)),t=s.t
    const aim=at(goal,x,after*3,UP,after*1.31)
    for(let i=0;i<=s.move.beats.length;i++){
      const time=s.move.beats[i]??1.95
      const step=clamp((t-time+.27)/.27),spin=t*13+i*2.1
      const fade=smooth(step*5)*(1-smooth((t-time)/.49))
      if(fade<.002)continue
      const size=fade*r*(i===s.move.beats.length?1.12:.87)
      const v=rotate(z,UP,spin),axis=rotate(z,UP,spin+PI*.5)
      const from=hand(s,i%2)
      // Orbit outside the opponent's outline in a shallow helix.
      const centre=at(lerp(from,aim,step),x,step*cos(spin)*1.25,z,-.29*step*cos(spin),UP,step*sin(spin)*1.31)
      record(centre,x,rotate(UP,z,.47*sin(spin)),z,size,spin,c,h,power)
      ribbon(centre,x,axis,size*1.26,spin,4.7,h,size*.21,fade,false)
      beam(centre,at(centre,x,-1.41,v,.21),c,.26,0,fade,0)
    }
    for(let j=0;j<3;j++){
      const origin=hand(s,j%2)
      let prior=origin
      for(let i=1;i<=48;i++){
        const k=i/48,a=k*8-14*t+j*2.1
        const v=k*(.6+.65*u)
        const next=at(lerp(origin,aim,k),z,v*cos(a),UP,v*sin(a))
        beam(prior,next,j===1?h:c,.083+.052*k,.083+.052*k,power)
        prior=next
      }
      ribbon(aim,x,rotate(UP,z,.54*j),1.7*u,2*j-t*8,4.31,j===1?h:c,.23,power)
    }
  }

  function landlord({s,c,h,x,z,u,after,power}){
    const p=at(s.a,UP,.03),end=at(s.b,UP,.05,x,after*6)
    // A row of windowed towers builds to the drop of the bass.
    for(let j=0;j<10;j++){
      const k=(j+.47)/10,age=u-k*.71
      const rise=smooth(age/.16)*(1-smooth((age+after-.48)/.69))
      if(rise<.01)continue
      const foot=at(lerp(p,end,k),z,-.72-.62*rnd(j+1))
      tower(foot,x,z,.195+.12*rnd(23+j),rise*(.7+2.34*rnd(j+6)),c,h,s.t,j)
      spill(foot,c,.98,rise*.57)
    }
    for(let i=0;i<2;i++){
      const k=smooth((s.t-(i?1.48:1.15))/.46)
      if(k===0)continue
      const edge=lerp(p,end,k),r=.52+k*(1+i*.38)
      const col=i?h:c
      for(let j=0;j<4;j++){
        const front=at(edge,x,.3-j*.26)
        const rad=r*(1-j*.12)
        ring(front,rad,col,.163,power,0,PI,z,UP)
        const mid=at(front,UP,rad)
        beam(mid,at(mid,x,-1.43),col,.14,0,power,0)
      }
      const front=at(edge,UP,.47)
      star(front,c,.76,power);aura(front,h,r*1.18,power*.45)
      for(let j=0;j<44;j++){
        const f=j/44,q=lerp(p,edge,f),level=.1+rnd(j)*.4
        const height=level*(.48+.52*cos(j*.51-19*s.t))
        const bar=at(q,z,.39)
        beam(bar,at(bar,UP,height),c,.066,.093,power)
      }
      beam(p,edge,col,.23,.44,power)
    }
  }

  function quake({s,c,h,x,z,goal,u,after,power}){
    const t=s.t,emitter=lerp(hand(s,true),hand(s,false),.5)
    const size=(.71+.08*cos(24*t))*power
    for(const side of [-1,1]){
      const hub=at(s.a,x,side*.96,z,-1.09,UP,1.63*size)
      stack(hub,x,UP,z,size,t,c,h)
      ribbon(hub,x,UP,1.54*size,t*4+side,3,h,.12,power)
    }
    // In close, send the waves across the floor so the two punches and
    // the lifting swing stay visible between the speaker stacks.
    if(s.quake){
      for(const beat of s.move.beats){
        const k=clamp((t-beat)/.32)
        if(!k||k===1)continue
        const centre=lerp(s.a,s.b,.6).setY(.065),fade=(1-k)**2
        ring(centre,.42+2.15*k,c,.119,fade,0,tau,x,z)
        ring(centre,.31+1.96*k,h,.069,fade,0,tau,x,z)
        star(emitter,c,.32,fade)
      }
      return
    }
    // Each bass pulse reaches the guard on a different beat of the clap.
    for(let i=0;i<3;i++){
      const time=s.move.beats[i]??1.95
      const k=clamp((t-time+.26)/.26),age=clamp((t-time)/.31)
      const fade=smooth(k*5)*(1-smooth(age))
      if(fade<.01)continue
      const hub=at(lerp(emitter,goal,k),x,s.guard?-age:age*2)
      const radius=(.34+.71*k+i*.17)*(1+age*.87)
      const col=i===1?h:c
      for(let j=0;j<3;j++){
        const point=at(hub,x,-.16*j)
        ring(point,radius*(1-.165*j),j===1?h:c,j===0?.22:.112,fade,0,tau,z,UP)
      }
      // A fan of bass frequencies around the leading edge of each cone.
      for(let j=0;j<52;j++){
        const a=tau*j/52+t
        const bar=arc(hub,z,UP,a,radius*1.12)
        beam(bar,arc(hub,z,UP,a,radius*(1.18+.21*rnd(j*9))),col,.091,.073,fade)
        if(j%3===0)beam(bar,emitter,col,.13,.06,fade*.73,.028)
      }
      aura(hub,col,1.37*radius,.49*fade)
      orb(hub,col,.47*radius,fade)
      if(hub.y<3)spill(hub,col,radius*1.69,.59*fade)
    }
  }

  function storm({s,c,h,x,z,goal,u,after,power}){
    const axis=at(goal,x,after*4.8,UP,after*1.2-.44)
    const hands=[hand(s,false),hand(s,true)]
    for(let j=0;j<35;j++){
      const d=j*2.39-12*s.t
      const k=clamp((u+after-rnd(j+7)*.77)*3.5)
      if(!k)continue
      const radius=k*(.94+.57*rnd(j))*(1+after*3)
      const band=rnd(j+44)
      // Near-side notes sweep low around the shins, leaving a clear
      // window onto the target's face even at the peak of the tornado.
      const height=(band-.36)*(1.84+after*4)-.79*sin(d)
      const hub=at(lerp(hands[j%2],axis,k),x,radius*cos(d),z,radius*sin(d),UP,height*k)
      const edge=rotate(x,UP,d*.41),up=rotate(x,UP,d*.41+PI*.5)
      const bend=rotate(up,z,1.1*cos(d))
      const size=power*(.131+.128*rnd(j+8))*smooth(k*6)
      note(hub,edge,bend,z,size,c,h,j%3===0)
      const trail=at(hub,x,.59*sin(d)-.65*(1-k),z,-.59*cos(d),UP,-.17)
      beam(hub,trail,j%3?c:h,.098,0,power,0)
      if(j%4===1)star(hub,h,size*.73,power)
    }
    for(let i=0;i<4;i++){
      const top=at(axis,UP,(i-1.5)*.59)
      const flat=rotate(z,UP,-.35)
      ribbon(top,x,flat,1.1+.18*i+after*2,2*i-11*s.t,4.6,i===2?h:c,.222,power)
    }
  }

  function radio({s,c,h,x,z,goal,u,after,power}){
    const t=s.t,step=Math.floor(t*27),out=hand(s,false)
    const base=at(s.a,x,-.54,z,-.78)
    const tip=aerial(base,x,z,.826*power,c,h,t)
    beam(tip,out,h,.078,.194,power)
    const end=at(goal,x,after*4,UP,after*1.87)
    const k=smooth((t-1.15)/.14),arc=lerp(out,end,k)
    // Jagged moving waveform with sharply displaced AM spikes and two
    // oscillating carrier signals. The FM streaks fork from the mast.
    for(let j=0;j<3;j++){
      let p=out
      for(let i=1;i<=86;i++){
        const f=i/86,d=f*27-t*34,gain=sin(PI*f)
        const level=j===0?.36*cos(d)+.86*(rnd(i+step)-.49):.34*(j===1?1:-1)+.19*sin(d+1.67*j)
        const q=at(lerp(out,arc,f),UP,level*gain,z,.38*sin(d*.5+j*2.1)*gain)
        beam(p,q,j===0?c:h,j===0?.187:.058,j===0?.187:.058,power)
        if(!j)beam(q,at(q,UP,-level*.74),c,.053,0,power*.69,0)
        p=q
      }
    }
    if(power>.33){
      for(let i=0;i<3;i++){
        const q=at(lerp(tip,arc,.31+.22*i),UP,.48+.29*sin(t*23+i),z,.25*(i-1))
        bolt(tip,q,c,.084,11,step*5+i,.24)
        bolt(q,arc,c,.12,13,step*7+i,.33)
      }
    }
    for(let j=0;j<4;j++){
      const f=(j*.25+3.4*t)%1
      const q=lerp(out,arc,f)
      for(const a of [0,PI])ring(q,.35+.76*f,c,.112,power*sin(f*PI),a-1,2,z,UP)
    }
    star(arc,h,.71*power)
    aura(arc,c,1.83,power*.57)
  }

  // Each lift is rooted at the street and grows along the launch direction.
  // The height tracks the actual victim so a guard leaves a compact reaction.
  function current({s,c,h,x,z,height,base,power}){
    for(const j of [-1,1]){
      const from=at(base,x,j*.85),col=j>0?h:c
      const aim=at(from,UP,height,x,j*.37)
      for(let n=0;n<4;n++){
        let prev=from
        for(let i=1;i<=28;i++){
          const u=i/28,a=u*11+j*14*s.t+n*PI*.5
          const r=.4+.17*u+.18*sin(u*PI)
          const q=at(lerp(from,aim,u),x,r*cos(a),z,r*sin(a))
          beam(prev,q,n===1?snow:col,.18*(1-u),.14*(1-u),power)
          prev=q
        }
      }
      if(power>.41)bolt(from,aim,col,.12,15,Math.floor(s.t*19)+j,.31)
      ribbon(from,x,z,.62,s.t*12,4.82,col,.36,power)
      aura(from,c,1.41,.48*power)
    }
  }

  function rewind({s,c,h,x,z,height,base,power,u}){
    const spin=s.t<1.52?s.t*9:1.52*9-(s.t-1.52)*15
    record(at(base,UP,.021),x,z,UP,1.56*power,spin,c,h)
    for(let j=0;j<4;j++){
      const k=(j*.25+s.t*1.76)%1
      const hub=at(base,UP,k*height)
      const radius=.83+.52*k
      ribbon(hub,x,rotate(z,UP,.34*sin(spin+j)),radius,spin+j,5.1,j%2?c:h,.326,power*sin(k*PI))
      const orbiter=arc(hub,x,z,spin+j,radius)
      star(orbiter,h,.27,power)
    }
    for(const side of [-1,1]){
      const q=at(base,x,side*1.54,UP,.62+(.3+u)*.67)
      for(let i=0;i<2;i++){
        const l=at(q,x,i*.27)
        beam(l,at(l,x,.24,UP,.31),c,.2,.16,power)
        beam(l,at(l,x,.24,UP,-.31),c,.2,.16,power)
      }
    }
  }

  function block({s,c,h,x,z,height,base,power,after}){
    for(let i=0;i<5;i++){
      const p=at(base,x,(i-2)*.74,z,i===2?-.32:-.77)
      const y=i===2?Math.max(.04,height-1.13):height*(.32+.53*rnd(i+6))
      const w=i===2?.54:.322
      tower(p,x,z,w*power,y*power,c,h,s.t,i)
      if(i%2===1){
        const q=at(p,UP,y)
        beam(p,at(q,UP,y*.54),c,.38,0,power,0)
      }
    }
    const w=1.68+1.36*after
    for(let i=0;i<4;i++){
      const k=(i*.25+s.t*1.4)%1
      for(const side of [-1,1]){
        const p=at(base,UP,k*height,z,side*w)
        beam(at(p,x,-w),at(p,x,w),c,.126,.126,power*(1-k))
        const q=at(base,UP,k*height,x,side*w)
        beam(at(q,z,-w),at(q,z,w),h,.083,.083,power*(1-k))
      }
    }
  }

  function bass({s,c,h,x,z,height,base,power,after}){
    const radius=(1.49+.45*after)*power,t=s.t
    woofer(base,x,z,UP,radius,t,c,h)
    for(let i=0;i<4;i++){
      const u=(i*.25+t*2.1)%1
      const r=radius*(.67+.54*u)
      const q=at(base,UP,height*u)
      ring(q,r,i%2?h:c,.16*(1-u)+.058,power*(1-u))
      if(i%2===1)ring(q,r*.87,h,.042,power*(1-u))
    }
    for(let j=0;j<48;j++){
      const angle=j*tau/48,p=arc(base,x,z,angle,1.15*radius)
      const q=at(p,UP,height*(.38+.27*cos(19*t+angle*7)))
      beam(p,q,j%3?c:h,.114,.093,power,power*.87)
      beam(q,at(q,UP,.13),snow,.12,.12,power)
    }
  }

  function prismLift({s,c,h,x,z,height,base,power}){
    // Each glistening shard has two broad faces and two narrow, shaded sides.
    for(let i=0;i<17;i++){
      const d=i*2.4+s.t*2.4,rad=1+.57*rnd(i+55)
      const p=arc(base,x,z,d,rad)
      const v=rotate(x,z,d),cross=rotate(x,z,d+PI*.5)
      const w=(.21+.14*rnd(8+i))*power
      const tall=height*(.41+.64*rnd(6+i))*(1-.65*Math.max(0,sin(d))),q=at(p,UP,tall*power,v,w*.98)
      const mid=lerp(p,q,.45)
      const a=at(mid,v,w),b=at(mid,v,-w),e=at(mid,cross,w),f=at(mid,cross,-w)
      quad(q,a,p,e,c,.93);quad(q,e,p,b,c,.13)
      quad(q,b,p,f,black);quad(q,f,p,a,c,.43)
      for(const edge of [a,e,f]){
        beam(q,edge,edge===a?h:c,.04,.099,power)
        beam(edge,p,c,.098,.019,power)
      }
      if(i%3===0)star(q,h,.31,power)
      beam(q,at(q,UP,height*.51),c,.13,0,power,0)
    }
  }

  function siren({s,c,h,x,z,height,base,power}){
    for(let side=0;side<2;side++){
      const col=side?c:h
      let prev=base
      for(let j=0;j<=76;j++){
        const k=j/76,d=s.t*19-k*14+PI*side
        const r=.96+.45*k
        const hub=at(base,UP,height*k)
        const a=arc(hub,x,z,d,r),b=arc(hub,x,z,d,r*1.39)
        if(j)beam(prev,a,col,.159,.159,power)
        beam(a,b,col,.13,.06,power,.046)
        if(j%8===0){
          const tip=arc(hub,x,z,d,r*1.47)
          beam(a,tip,snow,.142,.092,power)
          star(tip,col,.28,power)
        }
        prev=a
      }
      const aim=arc(base,x,z,s.t*14+side*PI,3.31)
      beam(base,at(aim,UP,.85),col,.19,1.53,power,0)
    }
  }

  function wheel({s,c,h,x,z,height,base,power}){
    const t=s.t
    for(let j=0;j<6;j++){
      const k=(j/6+t*1.23)%1,r=.96+.68*k
      const hub=at(base,UP,k*height)
      const col=j%3?c:h
      const a=power*(1-smooth((k-.68)/.32))
      ring(hub,r,col,.155,a)
      ribbon(hub,x,z,r*.93,j*2.4+t*11,3.88,col,.23,a,false)
      if(j%2)continue
      for(let i=0;i<28;i++){
        const angle=t*1.6+tau*i/28,p=arc(hub,x,z,angle,r*1.087)
        beam(p,arc(hub,x,z,angle,r*(1.16+.24*rnd(j*77+i))),col,.075,.046,a)
      }
    }
    for(const i of [-1,1]){
      let p=at(base,x,i*.93)
      for(let j=0;j<61;j++){
        const k=j/60,a=22*k-21*t
        const q=at(base,x,i*(.93+.19*sin(a)),z,cos(a)*.24,UP,k*height)
        beam(p,q,c,.084,.084,power)
        p=q
      }
    }
  }

  const throws=[rails,vortex,landlord,quake,storm,radio]
  const lifts=[current,rewind,block,bass,prismLift,siren,wheel]
  function draw(s,c,h){
    const {a,b,dir:x,t}=s,z=at(Z).set(-x.z,0,x.x)
    const u=clamp((t-1.15)/.8),after=clamp((t-1.95)/.7),lift=s.type==='fall'
    const power=smooth(u/.13)*(1-smooth((after-(lift?.49:.12))/(lift?.48:.51)))
    if(power<.012)return
    const goal=at(b,UP,1.25),base=at(b,UP,.056)
    const height=1.32+u*.98+(s.guard?0:Math.max(0,(s.target?.p.y??b.y)-b.y))
    const drawMove=(lift?lifts:throws)[s.f.id]
    drawMove({s,c,h,x,z,u,after,goal,base,power,height})
    if(lift){
      if(after===0){
        const from=lerp(hand(s,true),hand(s,false),.5)
        const foot=lerp(from,base,smooth(u/.33))
        for(const side of [1,-1]){
          const mid=at(lerp(from,foot,.51),z,.33*side,UP,-.44)
          beam(from,mid,side>0?c:h,.052,.13,power,power*.69)
          beam(mid,foot,side>0?c:h,.13,.24,power*.69,power)
        }
      }
      const width=1.44+u*.31
      ring(base,width,c,.079,power)
      for(let i=0;i<36;i++){
        const a=i*2.39+t,r=width*(.76+.48*rnd(i))
        const k=(rnd(i+32)+t*.79)%1
        const p=at(arc(base,x,z,a,r),UP,k*height)
        beam(p,at(p,UP,-k*height*.39),i%3?c:h,.079,0,power,0)
      }
      if(base.y<2)spill(base,c,3.15,.86*power)
    }else if(a.y<2&&b.y<2){
      spill(lerp(a,b,.54),c,1.87,power*.63,a.distanceTo(b)*.82,Math.atan2(x.x,x.z))
    }
    flush()
  }
  return {start,draw,intro}
}
