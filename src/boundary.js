// A row of pop-up road barriers. Each section has a fixed address on the
// kerb, so neither the painted markings nor the impact travel with a fighter.
export function createBoundary(T,scene){
  const {abs,max,min,sin,cos,exp}=Math
  const ease=T.MathUtils.smoothstep
  const beatHz=140/60
  const edges=[
    {axis:'x',along:'z',sign:1,end:18,count:13},
    {axis:'x',along:'z',sign:-1,end:18,count:13},
    {axis:'z',along:'x',sign:1,end:4.8,count:46},
    {axis:'z',along:'x',sign:-1,end:4.8,count:46}
  ]
  const ink=new T.Color(0x110e1d),steel=new T.Color(0x393749),silver=new T.Color(0xc5c3c5)
  const amber=new T.Color(0xff8c07),yellow=new T.Color(0xffd529),hot=new T.Color(0xfff9b3)
  // One draw for all four sides. Use per-vertex alpha for the spill and
  // sparks, and keep normal depth testing against the street and actors.
  const capacity=3072
  const buffer=new T.InterleavedBuffer(new Float32Array(capacity*4*7),7)
  buffer.setUsage(T.DynamicDrawUsage)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0))
  geo.setAttribute('color',new T.InterleavedBufferAttribute(buffer,4,3))
  const indices=new Uint16Array(capacity*6)
  for(let i=0;i<capacity;i++){
    const k=i*4
    indices.set([k,k+1,k+2,k,k+2,k+3],i*6)
  }
  geo.setIndex(new T.BufferAttribute(indices,1))
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Kerbside sound barriers'
  mesh.visible=false;mesh.frustumCulled=false
  scene.add(mesh)
  const data=buffer.array
  let n=0,edge
  function vertex(u,y,d,c,a){
    const out=edge.sign*(edge.end+d)
    data[n++]=edge.axis==='x'?out:u;data[n++]=y;data[n++]=edge.axis==='x'?u:out
    data[n++]=c.r;data[n++]=c.g;data[n++]=c.b;data[n++]=a
  }
  // Two horizontal edges of a quad in tangent / height / outward coordinates.
  function strip(u,width,y,d,y2,d2,c,a,b=a,shift=0){
    if(n>=data.length)return
    vertex(u-width,y,d,c,a);vertex(u+width,y,d,c,a)
    vertex(u+width+shift,y2,d2,c,b);vertex(u-width+shift,y2,d2,c,b)
  }
  // Illuminated arrowheads point back into the playable lane.
  function markings(u,intensity,pulse,flash){
    strip(u,.4,.012,.42,.012,.016,ink,.56*intensity)
    strip(u,.4,.014,.03,.014,-.025,yellow,intensity)
    strip(u,.4,.015,.02,.015,-.35-flash*.56,amber,(.1+.5*flash)*intensity,0)
    const bright=intensity*(.55+.45*pulse)
    for(let j=-1;j<=1;j+=2){
      strip(u+j*.14,.06,.017,.337,.017,.082,flash>.7?hot:yellow,bright,bright,-j*.14)
      strip(u+j*.31,.024,.017,.337,.017,.082,amber,bright,bright,-j*.14)
    }
  }
  function endCap(u,y,y2,d,depth,c,alpha){
    if(n>=data.length)return
    vertex(u,y,d,c,alpha);vertex(u,y,d+depth,c,alpha)
    vertex(u,y2,d+depth,c,alpha);vertex(u,y2,d,c,alpha)
  }
  function section(u,t,proximity,strength,age,delta,view,eye){
    const wave=age-max(0,abs(delta)-.4)*.064
    const flash=wave<0?0:exp(-wave*9)*strength
    const power=wave<0?0:exp(-wave*4.7)*strength
    const level=max(proximity,strength)
    const pulse=.5+.5*cos(t*beatHz*2*Math.PI-u*3.8)
    markings(u,level,pulse,flash)
    const alpha=view*level
    if(alpha<.005)return
    const rattle=flash*sin(wave*63)
    const d=.33+.16*rattle
    const height=.08+.53*level+.074*rattle
    const centre=u+.038*rattle
    // Black rubber foot, steel uprights and a striped reflective rail.
    strip(u,.385,.013,.21,.013,.05,ink,alpha*.67,alpha*.04,-.066)
    strip(u,.385,0,.21,.095,.21,ink,alpha)
    strip(u,.385,.095,.21,.095,.46,steel,alpha)
    const side=eye>u?1:-1
    endCap(u+.385*side,0,.095,.21,.25,steel,alpha)
    for(let j=-1;j<2;j+=2){
      strip(u+j*.327,.038,.09,.31,height,d,steel,alpha,alpha,centre-u)
      strip(u+j*.327,.012,.09,.29,height,d-.016,silver,alpha*.64,alpha*.64,centre-u)
    }
    endCap(centre+.391*side,height*.39,height,d,.103,steel,alpha)
    strip(centre,.391,height,d,height,d+.103,steel,alpha)
    strip(centre,.391,height,d+.055,height,d+.082,silver,alpha*.77)
    strip(centre,.391,height*.39,d,height,d,ink,alpha)
    strip(centre,.38,height*.4,d,height*.45,d,amber,alpha)
    strip(centre,.38,height*.93,d,height,d,flash>.4?hot:yellow,alpha)
    for(let j=-1;j<=1;j++){
      strip(centre+j*.242-.063,.062,height*.48,d,height*.91,d,yellow,alpha,alpha,.126)
    }
    strip(centre,.16,height+.012,d,height+.052,d,hot,(.32+.68*pulse)*alpha)
    // A splat sends a peak down the strip. Successive slats ring out on
    // slightly different frequencies, like the bars on a mixing desk.
    if(power<.018)return
    for(let j=-2;j<=2;j++){
      const x=centre+j*.147,beat=.73+.27*cos(44*wave+x*15)
      const bars=Math.ceil((1.22*beat*power+.22*flash)/.099)
      for(let k=0;k<bars;k++){
        const y=height+.078+k*.099
        const peak=k===bars-1
        strip(x,.059,y,d,y+.067,d,peak?hot:k>6?yellow:amber,
          min(1,power*2.8)*(peak ? .98 : .73)*view)
      }
    }
  }
  // Analytic fragments keep the same trajectories through hit-stop, replay
  // and variable frame rates. Seen from outside, spray stays at ground level.
  function sparks(hit,view){
    const t=hit.t
    if(t>.61)return
    const u=hit.p[edge.along]
    for(let j=0;j<24;j++){
      const seed=j*71.8+hit.id*13.2
      const speed=(j%2?1:-1)*(1.8+3.4*abs(sin(seed)))
      const climb=2.6+sin(seed*1.7)*3.48
      const h=.72+.41*cos(seed*2.4)
      const tail=max(0,t-.031-.032*sin(seed)**2)
      const length=.22+.37*abs(cos(seed*3))
      if(t>length)continue
      const y=max(.023,(h+climb*t-10*t*t)*view)
      const y0=max(.023,(h+climb*tail-10*tail*tail)*view)
      const fade=1-ease(t,length*.42,length)
      const velocity=.15+(j*.16)%1
      const x=u+speed*(tail+.033)
      const w=j%5===0 ? .044 : .021
      strip(x,w,y0,.33-velocity*tail,y,.33-velocity*t,
        j%3===0?hot:j%3===1?yellow:amber,fade*.12,fade,(t-tail)*speed)
    }
  }
  function wallOf({p,dir}){
    const x=18-abs(p.x),z=4.8-abs(p.z)
    const end=abs(x-z)<.05?abs(dir.x)>=abs(dir.z):x<z
    return end?(p.x>0?0:1):(p.z>0?2:3)
  }
  const hits=[null,null,null,null]
  return function update(g,camera){
    mesh.visible=false
    if(g.super||g.finisher||g.state!=='live')return
    n=0
    hits.fill(null)
    for(const hit of g.impacts){
      if(hit.type==='splat'&&hit.t<.82)hits[wallOf(hit)]=hit
    }
    for(let k=0;k<edges.length;k++){
      edge=edges[k]
      const {axis,along,sign,end,count}=edge
      const a=g.pair[0].p,b=g.pair[1].p
      const pa=ease(a[axis]*sign,end-2.5,end)*(1-ease(a.y,1.5,3.4))
      const pb=ease(b[axis]*sign,end-2.5,end)*(1-ease(b.y,1.5,3.4))
      const hit=hits[k]
      if(!pa&&!pb&&!hit)continue
      // As the camera crosses an edge, fade the standing part away entirely.
      const view=ease(end-sign*camera.position[axis],0,1.35)
      const age=hit?hit.t:1
      for(let i=0;i<count;i++){
        const u=(i-(count-1)*.5)*.8
        const nearA=pa*(1-ease(abs(u-a[along]),1.14,3.12))
        const nearB=pb*(1-ease(abs(u-b[along]),1.14,3.12))
        const delta=hit?u-hit.p[along]:0
        const strength=(1-ease(age,.29,.82))*(1-ease(abs(delta),1.34,3.82))
        const proximity=max(nearA,nearB)
        if(proximity>.01||strength>.01)section(u,g.time,proximity,strength,age,delta,view,camera.position[along])
      }
      if(hit)sparks(hit,view)
    }
    if(!n)return
    geo.setDrawRange(0,n/28*6)
    buffer.clearUpdateRanges();buffer.addUpdateRange(0,n)
    buffer.needsUpdate=true;mesh.visible=true
  }
}
