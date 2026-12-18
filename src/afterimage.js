import * as T from 'three'
import {styles} from './combos.js'

// Bake a single joint-indexed silhouette per fighter, on demand. A snapshot
// only copies the pose palette. It can be viewed from any angle as the
// camera follows a sidestep and costs one draw call per visible echo.
function silhouette(rig){
  const joints=[]
  let verts=0,indices=0
  rig.root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material.side===T.BackSide)return
    const {geometry:g}=mesh
    verts+=g.attributes.position.count
    indices+=g.index.count
    joints.push(mesh)
  })
  const position=new Float32Array(verts*3),normal=new Int8Array(verts*3),joint=new Uint8Array(verts)
  const index=verts>65535?new Uint32Array(indices):new Uint16Array(indices)
  let start=0,offset=0
  for(let i=0;i<joints.length;i++){
    const g=joints[i].geometry,{position:p,normal:n}=g.attributes
    position.set(p.array,start*3)
    for(let j=0;j<n.array.length;j++)normal[start*3+j]=Math.round(127*n.array[j])
    joint.fill(i,start,start+p.count)
    for(const k of g.index.array)index[offset++]=start+k
    start+=p.count
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(new T.BufferAttribute(index,1))
  geo.setAttribute('position',new T.BufferAttribute(position,3))
  geo.setAttribute('normal',new T.BufferAttribute(normal,3,true))
  geo.setAttribute('joint',new T.BufferAttribute(joint,1))
  return {joints,geo}
}
function makeEcho(scene,geo,colour){
  const matrices=Array.from({length:24},()=>new T.Matrix4())
  const uniforms={palette:{value:matrices},hue:{value:new T.Color(colour)},alpha:{value:0}}
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform mat4 palette[24];
      attribute float joint;
      varying float facing;
      varying vec3 location;
      void main(){
        mat4 pose=palette[int(joint)];
        vec4 world=pose*vec4(position,1.);
        location=world.xyz;
        vec3 n=normalize(mat3(pose)*normal+vec3(.000001));
        facing=abs(dot(n,normalize(cameraPosition-location)));
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      uniform vec3 hue;
      uniform float alpha;
      varying float facing;
      varying vec3 location;
      void main(){
        float cut=fract(location.y*9.+location.x*.85);
        float rim=1.-smoothstep(.09,.34,facing);
        float streak=1.-smoothstep(.02,.15,cut);
        vec3 glow=mix(hue*.36,hue+vec3(.32),rim);
        gl_FragColor=vec4(glow,alpha*(.175+.55*rim+.18*streak));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geo,material)
  mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=8
  scene.add(mesh)
  return {mesh,matrices,uniforms,birth:-10,root:new T.Vector3()}
}
const actions=new Set(['dash','sidestep','crossstep','pursue'])
export function createAfterimages(scene,low){
  const cache=new Map()
  function setup(rig,f){
    const {geo,joints}=silhouette(rig)
    const pool=Array.from({length:low?2:3},()=>makeEcho(scene,geo,styles[f.id].color))
    const state={joints,pool,f,previous:-10,head:0}
    cache.set(rig,state)
    return state
  }
  return function draw(g,rigs){
    for(const [rig,{pool,f}] of cache)if(!rigs.includes(rig)||g.super||g.finisher||!g.pair.includes(f)){
      for(const entry of pool){entry.mesh.visible=false;entry.birth=-10}
    }
    if(g.super||g.finisher)return
    for(let i=0;i<rigs.length;i++){
      const rig=rigs[i],f=g.pair[i],now=g.time
      const moving=actions.has(f.act)||f.attack?.reup&&f.connected===true
      if(!moving&&!cache.has(rig))continue
      const state=cache.get(rig)||setup(rig,f),{pool,joints}=state
      if(state.f!==f){state.previous=-10;state.f=f}
      if(moving&&now-state.previous>(low?.057:.048)){
        const entry=pool[state.head++%pool.length]
        rig.root.updateMatrixWorld(true)
        for(let j=0;j<joints.length;j++)entry.matrices[j].copy(joints[j].matrixWorld)
        entry.root.copy(f.p);entry.birth=state.previous=now
        entry.uniforms.hue.value.set(f.act==='sidestep'?0x8cdfff:styles[f.id].color)
      }
      for(const entry of pool){
        const age=now-entry.birth
        const opacity=(1-T.MathUtils.smoothstep(age,.09,.23))*T.MathUtils.smoothstep(entry.root.distanceToSquared(f.p),.02,.23)
        entry.uniforms.alpha.value=opacity
        entry.mesh.visible=opacity>.036&&age>=0
      }
    }
  }
}
