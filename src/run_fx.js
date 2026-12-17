import * as T from 'three'

const {sin,cos,PI}=Math,tau=PI*2
const {lerp,smoothstep}=T.MathUtils
const V=(...args)=>new T.Vector3(...args)
const rgb=hex=>new T.Color(hex)
const white=rgb(0xffffff),ink=rgb(0x190d2b),gold=rgb(0xffbf28),warning=rgb(0xff353e)
const hues={score:gold,power:rgb(0x30d7ff),health:rgb(0x45ffa5)}

// All the street glyphs share one streamed draw, all the light another.
// The two layers both depth-test against actors, asphalt and scenery.
function batch(scene,glow){
  const n=4096
  const index=new Uint16Array(n*6)
  for(let i=0;i<n;i++){
    const j=i*4
    index.set([j,j+1,j+2,j+2,j+1,j+3],6*i)
  }
  const geo=new T.BufferGeometry()
  const data=new T.InterleavedBuffer(new Float32Array(n*28),7).setUsage(T.DynamicDrawUsage)
  geo.setIndex(new T.BufferAttribute(index,1))
  geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
  geo.setAttribute('color',new T.InterleavedBufferAttribute(data,4,3))
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,forceSinglePass:true,
    transparent:true,depthWrite:false,blending:glow?T.AdditiveBlending:T.NormalBlending})
  const mesh=new T.Mesh(geo,mat)
  mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=glow?33:34
  scene.add(mesh)
  const buf=data.array
  let i=0
  function vertex(p,c,a){
    buf[i++]=p.x;buf[i++]=p.y;buf[i++]=p.z
    buf[i++]=c.r;buf[i++]=c.g;buf[i++]=c.b;buf[i++]=a
  }
  function quad(p,q,r,s,col,a,b=a,c=a,d=b){
    if(i>=buf.length)return
    vertex(p,col,a);vertex(q,col,b);vertex(r,col,c);vertex(s,col,d)
  }
  function flush(){
    mesh.visible=i>0
    if(!i)return
    geo.setDrawRange(0,i/28*6)
    data.clearUpdateRanges();data.addUpdateRange(0,i);data.needsUpdate=true
    i=0
  }
  return {quad,flush}
}

export function createRunFX(scene){
  const solid=batch(scene,false),light=batch(scene,true)
  const right=V(),up=V(),origin=V(),tint=rgb(0),v=[V(),V(),V(),V()]
  const xAxis=V(1,0,0),zAxis=V(0,0,1),vertical=V(0,1,0)
  // A band in any plane. An open arc narrows to a point at each end.
  function band(layer,p,x,y,r,width,col,alpha,start=0,arc=tau,fade=1,steps=28){
    let j=0
    for(let i=0;i<=steps;i++){
      const t=i/steps,a=start+t*arc
      const w=width*(arc===tau?1:sin(t*PI))
      for(let k=0;k<2;k++){
        const radius=r+w*k
        v[j+k].copy(p).addScaledVector(x,cos(a)*radius).addScaledVector(y,sin(a)*radius)
      }
      if(i)layer.quad(v[2-j],v[3-j],v[j],v[j+1],col,alpha,alpha*fade)
      j=2-j
    }
  }
  function floor(p,r,w,c,a,fade=1){
    band(light,p,xAxis,zAxis,r,w,c,a,0,tau,fade)
  }
  function at(i,p,x,y,u,h){
    return v[i].copy(p).addScaledVector(x,u).addScaledVector(y,h)
  }
  function plane(layer,p,x,y,x1,y1,x2,y2,c,a,b=a,d=a,e=b){
    layer.quad(at(0,p,x,y,x1,y1),at(1,p,x,y,x2,y1),at(2,p,x,y,x1,y2),at(3,p,x,y,x2,y2),c,a,b,d,e)
  }
  const spin=V(),face=V()
  // Bright enamel tokens. The dark rim and geometric symbols remain
  // distinct even in full sunlight and with colour vision differences.
  function pickup({type,p,t}){
    const col=hues[type],age=Math.min(1,.46+4*t)
    const beat=.5+.5*sin(5*t)
    origin.copy(p).setY(.036)
    floor(origin,.08,.79,col,.79,0)
    floor(origin,.36+.09*beat,.028,col,.84)
    const height=1.63+.31*beat
    for(const sign of [-1,1]){
      plane(light,origin,right,vertical,0,0,.24*sign,height,col,.66,0,0,0)
      plane(light,origin,right,vertical,0,0,.046*sign,height+.33,col,1,0,0,0)
      for(let j=0;j<3;j++){
        const h=(j*.32+.83*t+sign+1)%1
        const x=sign*(.12+.11*sin(j*4+h*3))
        plane(light,origin,right,vertical,x,h,x+.012,.18+h,white,.67,.67,0,0)
      }
    }
    face.copy(origin);face.y=.51+.08*sin(4*t)
    const angle=.66*sin(t*2.43+p.x)
    spin.copy(right).multiplyScalar(cos(angle)).addScaledVector(zAxis,-right.x*sin(angle)).addScaledVector(xAxis,right.z*sin(angle))
    const s=age*.208
    band(light,face,right,up,0,.52,col,.82,0,tau,0)
    band(solid,face,spin,up,0,s*1.10,ink,1)
    band(solid,face,spin,up,s*.76,s*.24,col,1)
    band(solid,face,spin,up,s*.86,s*.1,white,.95,.4,2.53)
    band(solid,face,spin,up,s*.89,s*.06,white,.72,3.81,2)
    if(type==='health'){
      plane(solid,face,spin,up,-.18*s,-.57*s,.18*s,.57*s,col,1)
      plane(solid,face,spin,up,-.57*s,-.18*s,.57*s,.18*s,col,1)
    }else if(type==='power'){
      const point=(i,x,y)=>at(i,face,spin,up,x*s,y*s)
      solid.quad(point(0,.27,.65),point(1,0,.65),point(2,-.02,-.1),point(3,-.49,-.1),col,1)
      solid.quad(point(0,-.27,-.65),point(1,0,-.65),point(2,.02,.1),point(3,.49,.1),white,1)
    }else{
      for(let j=0;j<5;j++){
        const a=j*tau/5+PI/2
        const point=(i,r,u)=>at(i,face,spin,up,cos(u)*r*s,sin(u)*r*s)
        solid.quad(face,point(1,.28,a-.63),point(2,.28,a+.63),point(3,.63,a),gold,1)
      }
    }
  }
  const planeY=V(),planeX=V(),pivot=V()
  function sweep({p,dir,t,life,color,radius}){
    const u=t/life,fade=1-smoothstep(u,.42,1)
    const r=lerp(.68,radius,1-(1-u)**3)
    const start=Math.atan2(dir.z,dir.x)+u*5.9
    tint.set(color)
    origin.copy(p);origin.y+=.93
    planeX.set(dir.x,.14,dir.z).normalize()
    planeY.set(-dir.z,.11,dir.x).normalize()
    // Two chasing brush strokes share a hot edge, broad translucent
    // afterglow and much thinner fragments breaking off the leading tip.
    for(let j=0;j<2;j++){
      const a=start+j*PI,arc=3.94
      pivot.copy(origin);pivot.y+=j*.067
      band(light,pivot,planeX,planeY,r,-.98,tint,.93*fade,a,arc,0,48)
      band(light,pivot,planeX,planeY,r,.28,tint,.91*fade,a,arc,0,48)
      band(solid,pivot,planeX,planeY,r,-.24,tint,.97*fade,a,arc,.15,48)
      band(solid,pivot,planeX,planeY,r,-.087,white,fade,a,arc,.86,48)
      for(let k=0;k<6;k++){
        pivot.y=origin.y+.19*sin(k*2.4)
        band(light,pivot,planeX,planeY,r+.048*k,.047,k%2?tint:white,fade,a+k*.59,.37+.067*k,1,9)
      }
    }
    if(p.y<.6){
      pivot.copy(p).setY(.04)
      floor(pivot,r*.98,-.68,tint,.54*fade,0)
      floor(pivot,r*.98,.04,white,.8*fade)
    }
  }
  function route(x,z,t){
    origin.set(x,.046,z)
    for(let j=0;j<3;j++){
      const offset=(j-1)*.51
      const pulse=.68+.29*cos(10*t-j*1.31)
      for(const sign of [-1,1]){
        const pt=(i,h,k)=>at(i,origin,xAxis,zAxis,h+offset,sign*k)
        solid.quad(pt(0,-.26,.74),pt(1,.24,0),pt(2,.04,.74),pt(3,.54,0),ink,.68)
        solid.quad(pt(0,-.19,.71),pt(1,.29,0),pt(2,.01,.71),pt(3,.49,0),gold,pulse)
        light.quad(pt(0,-.6,.74),pt(1,-.1,0),pt(2,.12,.74),pt(3,.62,0),gold,0,0,pulse*.54,pulse*.54)
      }
    }
  }
  return (g,camera)=>{
    if(g.run&&!g.finisher&&(!g.super||g.super.t>=1.95)){
      right.setFromMatrixColumn(camera.matrixWorld,0)
      up.setFromMatrixColumn(camera.matrixWorld,1)
      if(g.sweep)sweep(g.sweep)
      if(g.pulse){
        const {p,radius,t,wind}=g.pulse
        origin.copy(p).setY(.042)
        if(t<wind){
          const u=t/wind
          floor(origin,radius,-radius,warning,.14+.12*u,.12)
          floor(origin,radius,-.07,warning,.93)
          floor(origin,radius*u,-.12,gold,.92,.1)
        }else{
          const q=Math.min(1,(t-wind)/.4)
          floor(origin,radius+.9*q,-1.18,white,1-q,0)
          floor(origin,radius*(1+.33*q),-radius,warning,.81*(1-q),0)
        }
      }
      for(const f of g.pair)if(f.warning>0){
        const pulse=1-smoothstep(f.warning,0,.56)
        origin.copy(f.p).setY(.039)
        floor(origin,.57+.19*(1-pulse),-.38,warning,.63,0)
        floor(origin,.56+.19*(1-pulse),.038,warning,.93)
        floor(origin,.54,.04,white,pulse)
      }
      // Flank the centre line so the player's silhouette can't hide the route.
      if(g.goX!=null){
        route(g.goX,-1.68,g.time)
        route(g.goX,1.68,g.time)
      }
      for(const item of g.pickups)pickup(item)
    }
    solid.flush();light.flush()
  }
}
