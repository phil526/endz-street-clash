import {winnerShot} from './beats.js'
// Impacts persist for the round. Street furniture remains part of the static
// street batches; save and move just the vertices belonging to a struck prop.
export function createDamage(T, scene) {
  let seed=70
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const rand=(a,b)=>a+(b-a)*random(), choose=a=>a[Math.floor(random()*a.length)]
  const V=(x,y,z)=>new T.Vector3(x,y,z), C=new T.Color(), M=new T.Object3D(), pi=Math.PI
  const TAU=pi*2, clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t)), ease=t=>1-(1-clamp(t))**3
  const street=scene.userData.damageable||[], layer=new T.Group()
  layer.name='Street damage'; scene.add(layer)
  const paint=(size,draw)=>{
    let canvas=document.createElement('canvas');canvas.width=canvas.height=size
    let c=canvas.getContext('2d');c.translate(size/2,size/2); c.scale(size/2,size/2);draw(c)
    const tex=new T.CanvasTexture(canvas)
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex
  }
  function fill(c,color,pts) {
    c.beginPath();for(const p of pts)c.lineTo(...p)
    c.closePath();c.fillStyle=color;c.fill()
  }
  const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r]
  // Inked fault lines fork away from a sunken, bevelled patch of tarmac.
  const crater=paint(768,c=>{
    const grad=c.createRadialGradient(0,0,.08,0,0,.78)
    grad.addColorStop(0,'#110f21e8');grad.addColorStop(.36,'#22172cc5')
    grad.addColorStop(.6,'#261d3059');grad.addColorStop(1,'#40263b00')
    c.fillStyle=grad;c.fillRect(-1,-1,2,2)
    function fissure(x,y,a,l,w,split) {
      const n=7, L=[],R=[]
      for(let i=0;i<n;i++){
        const t=1-i/(n-1),dx=w*t*Math.sin(a),dy=w*t*Math.cos(a)
        L.push([x-dx,y+dy]);R.unshift([x+dx,y-dy])
        let b=a+rand(-.75,.75),s=l*rand(.1,.21)
        if(split&&i>0&&i<4&&random()<.53)fissure(x,y,b+choose([1,-1])*.91,l*.41,w*.38,false)
        x+=Math.cos(b)*s;y+=Math.sin(b)*s
      }
      c.save();c.translate(-.003,.006)
      fill(c,'#e3c9aeaa',L.concat(R));c.restore()
      fill(c,'#1b1828',L.concat(R))
    }
    for (let i=0;i<21;i++) {
      let a=TAU*i/21+rand(-.08,.08)
      fissure(...polar(a,.105),a,rand(.38,.89),rand(.012,.041),true)
    }
    let edge=Array.from({length:25},(_,i)=>polar(i*TAU/25,rand(.17,.33)))
    fill(c,'#211d2f',edge)
    for(let i=0;i<25;i++){
      const a=edge[i],b=edge[(i+1)%25],d=[a[0]*.53,a[1]*.53],e=[b[0]*.59,b[1]*.59]
      fill(c,choose(['#4e434c','#413844','#2f2a37','#60515a']),[a,b,e,d])
      fill(c,'#a08f81',[a,b,[b[0]*.89,b[1]*.89]])
    }
    for(let i=0;i<850;i++){
      let [x,y]=polar(random()*TAU,rand(.08,.43)+random()**2*.42)
      const s=rand(.001,.014)
      fill(c,choose(['#191428a6','#e9d6b581','#2d273c76']),[[x,y],[x+s,y+s*.34],[x-s*.35,y+s]])
    }
  })
  // Residual heat is confined to the cracked roadway. It dies down slowly
  // after the actual attack has finished and the camera hands back control.
  const heat=paint(256,c=>{
    const g=c.createRadialGradient(0,0,.05,0,0,.98)
    g.addColorStop(0,'#ffffff');g.addColorStop(.24,'#ffffffba')
    g.addColorStop(.53,'#ffffff51');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(-1,-1,2,2)
    c.strokeStyle='#fff9';c.lineWidth=.019
    for(let i=0;i<42;i++){
      let a=i*TAU/42, r=rand(.14,.51)
      c.beginPath();c.moveTo(...polar(a,r))
      c.lineTo(...polar(a+.19,r+.033))
      c.lineTo(...polar(a+.35,r+.11));c.stroke()
    }
  })
  const plume=paint(192,c=>{
    for(let i=0;i<17;i++){
      let a=i*TAU/16,r=rand(.24,.45),[x,y]=polar(a,rand(.35,.54))
      let grad=c.createRadialGradient(x,y,r*.55,x,y,r)
      grad.addColorStop(0,'#938581a4');grad.addColorStop(1,'#aa928800')
      c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2)
    }
    for(let i=0;i<17;i++){
      let [x,y]=polar(i*TAU/16,rand(.28,.47)),r=rand(.25,.39)
      let g=c.createLinearGradient(x-r*.4,y-r,x+r*.4,y+r)
      g.addColorStop(0,'#fff6d8aa');g.addColorStop(.22,'#f5e1c293')
      g.addColorStop(.43,'#decdb1a2');g.addColorStop(.46,'#baaa9b85');g.addColorStop(1,'#8c85804b')
      c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=g;c.fill()
    }
  })
  // Pools are shared by all impacts, with bounded sizes even in training.
  function pool(geo,mat,max) {
    let m=new T.InstancedMesh(geo,mat,max)
    m.frustumCulled=false;m.visible=false;m.count=0
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);layer.add(m)
    return m
  }
  const plane=new T.PlaneGeometry()
  const marks=pool(plane,new T.MeshBasicMaterial({map:crater,depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-1}),20)
  marks.renderOrder=-2
  const embers=pool(plane,new T.MeshBasicMaterial({map:heat,depthWrite:false,transparent:true,blending:T.AdditiveBlending}),40)
  embers.renderOrder=-1
  // World-space clouds face the current fight camera, with per-puff opacity.
  const clouds=pool(plane,new T.ShaderMaterial({
    uniforms:{sprite:{value:plume}},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 tex; varying float fade, height;
      void main() {
        tex=uv; fade=instanceMatrix[2].z;
        vec4 p=modelViewMatrix*instanceMatrix[3];
        vec2 delta=mat2(instanceMatrix)*position.xy;
        p.xy+=delta;
        height=instanceMatrix[3].y+dot(delta,viewMatrix[1].xy);
        fade*=smoothstep(.26,1.6,-p.z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 tex; varying float fade, height;
      uniform sampler2D sprite;
      void main(){
        gl_FragColor=texture2D(sprite,tex);
        gl_FragColor.a*=fade*smoothstep(0.,.32,height);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }),80)
  const shardGeo=new T.BufferGeometry()
  shardGeo.setAttribute('position',new T.Float32BufferAttribute([-.46,-.43,0,.51,-.28,0,-.21,.55,0],3))
  const glass=pool(shardGeo,new T.MeshBasicMaterial({side:T.DoubleSide}),168)
  const brick=pool(new T.BoxGeometry(),new T.MeshLambertMaterial(),132)
  // Chips have a pale fracture lip and a darker underside. A single faceted
  // prism is instanced at different aspect ratios for stones and lifted slabs.
  const stoneGeo=new T.BufferGeometry(),chip=[],bevel=[]
  const outline=[[-.4,-.31],[.13,-.47],[.55,-.25],[.3,.32],[-.19,.49],[-.53,.26]]
  function corner(i,j) {
    const [x,z]=outline[i%outline.length],k=[.88,1,.85][j],h=[.45,.31,-.43][j]
    return [x*k+h*.18,h+x*.08-z*.06,z*k]
  }
  function face(a,b,c,col){
    chip.push(...a,...b,...c)
    for(let i=0;i<3;i++)bevel.push(col,col,col)
  }
  for(let i=0;i<6;i++){
    face(corner(i+1,0),corner(i,0),[.081,.45,0],1.22)
    face(corner(i,2),corner(i+1,2),[-.077,-.43,0],.68)
    for(let j=0;j<2;j++) {
      const col=j?.8:1.66
      face(corner(i,j),corner(i+1,j),corner(i,j+1),col)
      face(corner(i+1,j),corner(i+1,j+1),corner(i,j+1),col)
    }
  }
  stoneGeo.setAttribute('position',new T.Float32BufferAttribute(chip,3))
  stoneGeo.setAttribute('color',new T.Float32BufferAttribute(bevel,3))
  stoneGeo.computeVertexNormals()
  const stones=pool(stoneGeo,new T.MeshLambertMaterial({vertexColors:true}),240)
  // Broken asphalt plates are hinged on the outside of the impact. The
  // pale aggregate seam under the top face stays visible as they settle.
  const plateGeo=new T.BufferGeometry(),vtx=[],tints=[]
  const lip=[[-.49,-.28],[-.14,-.49],[.48,-.53],[.55,.25],[.12,.54],[-.53,.32]]
  function plateVertex(i,level){
    const [x,z]=lip[i%lip.length]
    return [x-(level===0?.015:0),[.32,.17,-.55][level]-.32*x,z]
  }
  function triangle(a,b,c,tint){
    vtx.push(...a,...b,...c)
    for(let k=0;k<9;k++)tints.push(tint)
  }
  for(let j=0;j<lip.length;j++){
    triangle(plateVertex(j+1,0),plateVertex(j,0),[0,.34,0],j%3===1?1.22:1.03)
    for(let h=0;h<2;h++){
      const tint=h===0?2.3:.4
      triangle(plateVertex(j,h),plateVertex(j+1,h),plateVertex(j,h+1),tint)
      triangle(plateVertex(j+1,h),plateVertex(j+1,h+1),plateVertex(j,h+1),tint)
    }
  }
  plateGeo.setAttribute('position',new T.Float32BufferAttribute(vtx,3))
  plateGeo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  plateGeo.computeVertexNormals()
  const plates=pool(plateGeo,new T.MeshLambertMaterial({vertexColors:true}),120)
  // A fast chase camera can pass right through the moving rubble. Compress
  // fragments near the lens so they never momentarily obscure both players.
  for(const m of [brick,stones,glass,plates]){
    m.material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vec4 centre=modelViewMatrix*instanceMatrix[3];
        transformed*=smoothstep(.39,1.92,-centre.z);
      `)
    }
  }
  const shadow=pool(new T.CircleGeometry(.5,6),new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x170f2e,opacity:.32}),492)
  shadow.renderOrder=-1
  const pools=[glass,brick,stones,plates,clouds,shadow,marks,embers]
  function push(m,color) {
    if(m.count===m.instanceMatrix.count)return
    M.updateMatrix()
    if(color!==undefined)m.setColorAt(m.count,color.isColor?color:C.set(color))
    m.setMatrixAt(m.count++,M.matrix)
  }
  const roadCols=[0x4f4855,0x706669,0x4a4050,0x81787b,0x575060,0x484151]
  const wallCols=[0x983e28,0xc47a53,0xb97348,0xaf5940,0xce8861,0xcbb397]
  const lights=[0xcbf7ff,0x8bb8dc,0xdae1ff,0xffffff,0x6cdfff]
  let pieces=[],dust=[],decals=[],props=[],seen=new Set(),seq=-1
  function plumeAt(x,y,z,r,n,time) {
    for(let i=0;i<n;i++){
      let a=(i+random())*TAU/n,v=rand(.36,1.02)*r
      dust.push({x,y,z,dx:Math.cos(a)*v,dz:Math.sin(a)*v,r:r*rand(.42,.82),
        a:rand(-.77,.77),lift:rand(.23,.65)*r,life:rand(.66,1.22)+r*.16,t:-time-rand(0,.08)})
    }
  }
  function fragment(m,x,y,z,vx,vy,vz,size,t,color,keep=false) {
    const gl=m===glass,block=m===brick
    pieces.push({m,x,y,z,vx,vy,vz,size,t:-t,color,life:keep?20:gl?3.2:rand(4.5,8.1),
      w:size,h:size*(gl?1.45:block?.45:rand(.26,.56)),d:size*(block?.51:rand(.57,1)),
      turn:rand(-pi,pi), spin:rand(4,13)*choose([-1,1])})
  }
  function burst(o) {
    const {type,p,dir}=o, {x,z}=p
    const radius={kick:.95,slam:3.16,crash:2.49,rush:2.91,fall:4.8,crossfire:4.21,sonic:3.8}[type]||1.5
    const force={kick:1.86,slam:5.96,crash:4.82,rush:6.75,fall:11,crossfire:10.74,sonic:9.5}[type]||2
    const large=force>5,angle=Math.atan2(dir.z,dir.x)
    const rim=[]
    if(radius>2){
      const n=large?14:10
      for(let j=0;j<n;j++){
        const a=angle+(j+rand(-.11,.11))*TAU/n,dist=rand(.248,.32)*radius
        const dx=Math.cos(a),dz=Math.sin(a)
        const floor=Math.abs(z+dz*dist)>5.4?.159:0
        rim.push({x:x+dx*dist,z:z+dz*dist,angle:a,floor,dx,dz,
          colour:choose(roadCols),h:radius*rand(.023,.061),size:radius*rand(.147,.215),
          width:dist*TAU/n*rand(.76,1.08),lag:rand(.01,.095)})
      }
    }
    decals.push({x,z,type,travel:angle,angle:angle+rand(-.77,.77),radius,t:0,rim})
    if(decals.length>20)decals.shift()
    const count=Math.round(radius*10)
    for(let i=0;i<count;i++){
      let a=(i+random())/count*TAU
      const h=Math.cos(a),k=Math.sin(a),offset=radius*rand(.045,.23)
      const r=rand(.042,.178)*Math.sqrt(radius),speed=rand(1.7,4.5)*Math.sqrt(radius)
      fragment(stones,x+h*offset,.02,z+k*offset,h*speed+dir.x*1.4,
        rand(2.4,6.3)*Math.sqrt(radius),k*speed+dir.z*1.4,r,rand(0,.075),choose(roadCols))
      if(i%2===0) {
        // Lifted edges of the crater land close to the original fault.
        const edge=radius*rand(.14,.27)
        fragment(stones,x+h*edge,.02,z+k*edge,h*.48,rand(.8,2.3),k*.48,
          rand(.041,.095)*radius,0,choose(roadCols),true)
      }
    }
    for(const o of street) {
      if(o.damaged)continue
      const {type:kind,side}=o,dx=o.x-x,dz=o.z-z
      const isPane=/^(glass|shutter|sash)$/.test(kind)
      if(kind==='station')continue
      const W=side&&kind!=='sash'?2.52:0
      const dist=Math.hypot(Math.max(0,Math.abs(dx)-W),dz,Math.max(0,o.y-2))
      const pressure=force*(type==='crossfire'?.97+.27*Math.abs(Math.sin(2*Math.atan2(dx,dz))):1)
      if(dist>pressure||(kind==='lamp'||kind==='post')&&!large)continue
      const falloff=1-dist/pressure
      if((kind==='sash'||kind==='awning')&&falloff<.064)continue
      o.damaged=true
      const sign=Math.sign(dx)||1, t=dist*.027
      const cx=o.x+clamp(x-o.x,-W,W)
      props.push({o,t:-t,sign,cx,force:clamp(falloff*2.4+.29,.32,1),pane:isPane})
      if(isPane||kind==='awning') {
        const pane=kind==='sash'
        for(let i=0;i<(pane?16:isPane?27:10);i++){
          const glassy=isPane&&kind!=='shutter'&&i%4!==0
          fragment(glassy?glass:brick,cx+rand(-.79,.79),o.y+rand(-.57,.57),o.z+side*.25,
            rand(-3,3),rand(1,5),side*rand(1.7,6.6),glassy?rand(.05,.21):rand(.1,.34),t,
            glassy?choose(lights):choose(wallCols))
        }
        plumeAt(cx,o.y-.4,o.z+side*.32,1.23,4,t)
      } else plumeAt(o.x,.22,o.z,.72,3,t)
    }
    plumeAt(x,.05,z,radius*.95,Math.ceil(radius*3.4),0)
    if(pieces.length>550)pieces=pieces.slice(-550)
    if(dust.length>80)dust=dust.slice(-80)
  }
  function liftRim(decal) {
    for(const sector of decal.rim){
      const {x,z,angle,floor,dx,dz,h,size,width,lag,colour}=sector
      const t=decal.t-lag
      if(t<=0||plates.count>=plates.instanceMatrix.count)continue
      const rise=ease(t*8.1),fall=ease((t-.137)*2.3)
      const rock=Math.sin(clamp((t-.47)*4)*pi)*.12
      const k=rise-fall+rock
      const lift=h*(rise*.29+k*1.14)
      const drift=k*size*.23
      const px=x+dx*drift,pz=z+dz*drift
      M.position.set(px,floor+lift,pz)
      M.scale.set(size*rise,h*rise*1.45,width*rise)
      M.rotation.set(0,-angle,-.43*k,'YXZ')
      push(plates,colour)
      M.position.set(px+.044,floor+.013,pz-.049)
      M.scale.set(size*1.31,width*1.29,1)
      M.rotation.set(-pi/2,0,-angle,'XYZ')
      push(shadow)
    }
  }
  // Fracture a real glazing quad. Retain its painted UVs around a ragged
  // opening and fold inward the shutter or the exposed edges of the glass.
  function fracture({o,cx,force}) {
    const {side,x,y,z,type}=o,part=o.parts[0], {batch,start}=part
    const pane=type==='sash', metal=type==='shutter', geom=batch.geometry
    const p=geom.attributes.position,c=geom.attributes.color
    const w=Math.abs(p.getX(start+1)-p.getX(start)), h=Math.abs(p.getY(start+2)-p.getY(start))
    const positions=[],colors=[],uv=[]
    function vertex([u,v],tint=1,depth=0) {
      positions.push(x+(u-.5)*w*side,y+(v-.5)*h,z+depth*side)
      colors.push(c.getX(start)*tint,c.getY(start)*tint,c.getZ(start)*tint)
      uv.push(u,v)
    }
    function flat(u,v,r,s) {
      if(u>=r||v>=s)return
      vertex([u,v]);vertex([r,v]);vertex([r,s])
      vertex([u,v]);vertex([r,s]);vertex([u,s])
    }
    const ux=.5+(cx-x)*side/w
    const bounds=pane||metal?[0,1]:[0,.191,.385,.623,.809,1]
    let j=bounds.findIndex(v=>v>ux)
    const u=bounds[j-1],r=bounds[j],v=pane||metal?0:.204,s=1
    flat(0,0,u,1);flat(r,0,1,1);flat(u,0,r,v)
    const center=[clamp(ux,u+(r-u)*.38,r-(r-u)*.38),rand(.44,.61)]
    const corners=[[u,v],[r,v],[r,s],[u,s]],ring=[]
    for(let i=0;i<4;i++){
      const A=corners[i],B=corners[(i+1)%4],n=metal?11:7
      for(let k=0;k<n;k++) {
        let t=k/n
        const D=[A[0]+t*(B[0]-A[0]),A[1]+t*(B[1]-A[1])]
        let scale=rand(.32,.88)*(.68+force*.47)
        const P=[center[0]+scale*(D[0]-center[0]),center[1]+scale*(D[1]-center[1])],
          rim=[P[0]+(D[0]-P[0])*.048,P[1]+(D[1]-P[1])*.048]
        ring.push([D,rim,P,rand(.49,1.16),metal?rand(.11,.65):rand(.024,.103)])
      }
    }
    for(let i=0;i<ring.length;i++) {
      const [a,b,d,col,lift]=ring[i], [A,B,D,shade,depth]=ring[(i+1)%ring.length]
      vertex(a);vertex(A);vertex(B,shade,depth)
      vertex(a);vertex(B,shade,depth);vertex(b,col,lift)
      vertex(b,3,lift);vertex(B,3,depth);vertex(D,4.8,depth)
      vertex(b,3,lift);vertex(D,4.8,depth);vertex(d,4.8,lift)
      if(pane){
        // A shadowed reveal between the broken sash and the brick backing.
        vertex(d,.035);vertex(D,.035);vertex(center,.003)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const mesh=new T.Mesh(g,batch.mesh.material)
    layer.add(mesh);o.replacement=mesh
  }
  // Preserve the original buffers. A reset or rematch restores the exact
  // vertex positions without rebuilding the district or re-uploading maps.
  function modify(prop,restore=false) {
    const {o,t,force,sign,cx,pane}=prop
    if(!restore&&pane)fracture(prop)
    const lamp=o.type==='lamp', bollard=o.type==='bollard', bin=o.type==='bin'
    const duration=lamp?1.03:bollard?.46:.73, f=clamp(t/duration)
    const bike=o.type==='bike'
    // A Victorian lamp carries its lantern on an offset arm. Let the arm
    // ground first on the downhill side, instead of clipping the pavement.
    const pointsDown=o.x*sign*(o.z<0?-1:1)>0
    const tilt=lamp?(pointsDown?1.325:1.52):bollard?1.08*force:1.56
    const theta=tilt*(f<.81?(f/.81)**1.65:1-.082*Math.sin(pi*(f-.81)/.19))
    const axis=bike?V(Math.sign(o.z),0,0):
      V(Math.sign(o.z)*(lamp?-.074:bin?.34:.16),0,-sign).normalize()
    const q=new T.Quaternion().setFromAxisAngle(axis,theta)
    const lift=(bin?.392:o.type==='post'?.301:lamp?.215:.07)*Math.sin(theta)
    const drift=(bin?.67:bike?.34:0)*sign*force*ease(f)
    const slide=(lamp?4.95:bin?1.27:bike?.85:bollard?1:1.43)*Math.sin(theta)
    const v=V()
    for(const part of o.parts){
      const {batch,start,end}=part, a=batch.geometry.attributes.position
      if(restore&&!part.saved)continue
      part.saved??=a.array.slice(start*3,end*3)
      if(restore) {
        a.array.set(part.saved,start*3);part.saved=null
      } else for(let i=start;i<end;i++){
        v.fromArray(part.saved,(i-start)*3)
        if(!pane&&end-start===4&&Math.abs(v.y-.164)<.0001) {
          // Planar contact shadows follow the toppled props.
          const width=lamp?.23:bin?.71:bike?1.72:bollard?.14:.57
          const u=(i-start)%2*slide,vv=(i-start>1?-1:1)*width*.5
          const k=clamp(f*3)
          v.x+=k*(o.x+drift-axis.z*u+axis.x*vv+.07-v.x)
          v.z+=k*(o.z+axis.x*u+axis.z*vv-.1-v.z)
        }
        else if(pane)v.set(o.x,o.y,o.z) // collapse the original intact quad
        else if(o.type==='awning') {
          let k=clamp((Math.abs(o.z)-Math.abs(v.z))*.76),d=clamp(1-Math.abs(v.x-cx)/3.35)
          const bend=k*(.39+.61*force)*ease(t*2.5)
          v.y-=bend*(1.13*d+.11*Math.sin(11*v.x))
          v.z-=o.side*bend*d*.61
        } else {
          v.x-=o.x;v.y-=o.y;v.z-=o.z;v.applyQuaternion(q)
          v.x+=o.x;v.y+=o.y+lift;v.z+=o.z
          if(bin||o.type==='bike'){
            v.x+=drift
            v.y+=force*Math.sin(f*pi)*.52
          }
        }
        a.setXYZ(i,v.x,v.y,v.z)
      }
      a.addUpdateRange(start*3,(end-start)*3);a.needsUpdate=true
    }
    if(pane||f===1)prop.rest=true
    if(restore){
      o.damaged=false
      if(o.replacement){
        layer.remove(o.replacement);o.replacement.geometry.dispose();delete o.replacement
      }
    }
  }
  function piecesAt(dt,hero) {
    // Analytic flight and restitution keep rapid impact sequences stable even
    // when the display skips a frame. Spin stops when a fragment settles.
    pieces=pieces.filter(o=>(o.t+=dt)<o.life)
    // Recent events take priority if overlapping explosions exhaust a pool.
    for(let i=pieces.length-1;i>=0;i--){
      const o=pieces[i]
      const {t,vy,m}=o
      if(t<0||m.count===m.instanceMatrix.count)continue
      const h0=Math.abs(o.z)>5.4?.16:0
      const drop=Math.max(0,o.y-h0)
      const fallSpeed=Math.sqrt(vy*vy+40*drop), flight=(vy+fallSpeed)/20
      const bounce=Math.max(0,t-flight),u=Math.min(bounce,fallSpeed*.027)
      const tx=Math.min(t,flight)+u*.48
      const x=o.x+o.vx*tx,z=o.z+o.vz*tx
      if(Math.abs(z)>9.06)continue
      const y=t<flight?drop+t*(vy-10*t):u*(fallSpeed*.27-10*u),floor=Math.abs(z)>5.4?.17:0
      // Keep the winner's face clear when the lens cuts into the blast.
      if(hero&&y>.31&&Math.hypot(hero.x-x,hero.z-z)<5)continue
      const k=clamp((o.life-t)*3.5)
      M.position.set(x,y+floor+o.h*.38*k,z)
      M.scale.set(o.w*k,o.h*k,o.d*k)
      const spin=o.spin*tx
      const rest=clamp(y*5)
      M.rotation.set((spin+o.turn)*rest+(m===glass?pi/2:.17)*(1-rest),
        o.turn+spin*.4,Math.sin(spin)*rest)
      push(m,m===glass&&Math.sin(spin*3)>.41?0xffffff:o.color)
      if(m!==glass&&y<2.9) {
        M.rotation.set(-pi*.5,0,o.turn)
        M.position.set(x,.012+floor,z)
        const s=1.54*o.size*k*(1-y/3)
        M.scale.set(s,.69*s,1);push(shadow)
      }
    }
    dust=dust.filter(o=>(o.t+=dt)<o.life)
    for(const o of dust){
      if(o.t<=0)continue
      const f=o.t/o.life,q=ease(f),r=(.31+q)*o.r
      M.position.set(o.x+q*o.dx,o.y+o.lift*f,o.z+q*o.dz)
      M.rotation.set(0,0,o.a+f*o.a)
      M.scale.set(1.3*r,.9*r,(hero ? .105 : .67)*clamp(f*14)*(1-f)**1.5)
      push(clouds)
    }
  }
  return function update(g,dt=0) {
    if(seq!==g.seq) {
      for(const prop of props)modify(prop,true)
      pieces=[];dust=[];decals=[];props=[];seen.clear();seq=g.seq
      for(const m of pools)m.visible=false
    }
    // The simulation drops expired events. Match that lifetime here as well
    // so even a long, uninterrupted practice session has bounded memory.
    const ids=new Set()
    for(const e of g.impacts||[]){
      ids.add(e.id)
      if(seen.has(e.id))continue
      burst(e)
    }
    seen=ids
    if(!decals.length)return
    const step=Math.max(0,Math.min(dt,.1))
    for(const prop of props){
      if(!prop.rest&&(prop.t+=step)>=0)modify(prop)
      const {o}=prop
      if(o.replacement)o.replacement.visible=!scene.userData.streetHidden?.(o.x,o.y,o.z)
    }
    for(const m of pools)m.count=0
    for(let i=decals.length-1;i>=0;i--){
      const o=decals[i]
      const r=2*o.radius*ease((o.t+=step)*9)
      M.position.set(o.x,.006,o.z);M.scale.set(r,r,1);M.rotation.set(-pi/2,0,o.angle)
      push(marks)
      liftRim(o)
      const heat=clamp(1-o.t/3.8)**2*(.92+.08*Math.sin(o.t*27))
      if(!heat)continue
      function burn(w,h,a,color,lum){
        M.position.y=.017;M.scale.set(w*r,h*r,1);M.rotation.z=a
        push(embers,C.set(color).multiplyScalar(heat*lum))
      }
      if(o.type==='slam'){
        const wave=clamp(1-o.t/.79)**2
        if(wave)burn(.88,.88,o.angle,0xff8c27,wave*1.7)
      }else if(o.type==='fall'){
        burn(.85,.85,o.angle,0xff4815,2.6)
        burn(.39,.39,-o.angle,0xffcf35,1.4)
      }else if(o.type==='crossfire'){
        const a=Math.atan2(.89,1.13)
        burn(2,.117,-a,0x36eeff,2)
        burn(2,.117,a,0xff196e,2)
      }else if(o.type==='sonic'){
        burn(1.14,.46,-o.travel,0x1058fc,2.1)
        burn(.87,.25,-o.travel,0x20efff,1.8)
      }else if(o.type==='rush') burn(1.78,.14,-o.travel,0xffb122,2)
    }
    piecesAt(step,winnerShot(g.finisher)?g.finisher.hero.p:null)
    for(const m of pools){
      m.visible=m.count>0
      if(!m.visible)continue
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
  }
}
