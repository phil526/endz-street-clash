import {contactAnchors} from './contact.js'
import {createAfterimages} from './afterimage.js'
import {createDamage} from './damage.js'
import {film,streetLight} from './film.js'
import {makeShade} from './shadow.js'
import {director} from './camera.js'
import * as T from 'three'
import {createFighter} from './fighters.js'
import {buildStreet} from './street.js'
import {createSpecials} from './specials.js'
import {createInk} from './ink.js'
import {createImpactFX} from './impact_fx.js'
import {createBoundary} from './boundary.js'

const clamp=T.MathUtils.clamp
function skyline(scene,image){
 const map=new T.Texture(image)
 map.needsUpdate=true;map.colorSpace=T.SRGBColorSpace;map.wrapS=T.MirroredRepeatWrapping
 const sphere=new T.SphereGeometry(173,80,32)
 const uv=sphere.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*2+.42,uv.getY(j)*1.78-.807)
 const sky=new T.Mesh(sphere,new T.MeshBasicMaterial({map,side:T.BackSide,depthWrite:false,fog:false}))
 sky.renderOrder=-10;scene.add(sky);return sky
}
export function createArena(el,overlay,art){
 const renderer=new T.WebGLRenderer({canvas:el,alpha:false,antialias:false,powerPreference:'high-performance'})
 const ctx=renderer.getContext(),debug=ctx.getExtension('WEBGL_debug_renderer_info')
 const software=debug&&/swiftshader|llvmpipe/i.test(ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.055,230)
 scene.fog=new T.FogExp2(0xb9d9f4,.0178)
 const sun=new T.DirectionalLight(0xffefd1,2.15)
 sun.position.set(-10,16,9)
 scene.add(sun,new T.HemisphereLight(0xfff7ee,0xb5abdd,1.85))
 const sky=skyline(scene,document.querySelector('#sky')),street=buildStreet(T,scene)
 const light=streetLight(scene,sky),post=film(renderer,software)
 const damage=createDamage(T,scene),{frame,right}=director(camera)
 const powers=createSpecials(T,scene),ink=createInk(overlay,camera,art)
 const impacts=createImpactFX(T,scene),boundary=createBoundary(T,scene)
 const resolveContacts=contactAnchors(),echoes=createAfterimages(scene,software||navigator.maxTouchPoints>0)
 const actors=new Map(),shadows=[makeShade(scene),makeShade(scene)]
 let size=0,quality=software?.54:1,frames=0,totalTime=0
 function resize(){
   const w=innerWidth,h=innerHeight
   camera.aspect=w/h;camera.updateProjectionMatrix()
   const full=Math.min(devicePixelRatio||1,Math.sqrt(2600000/(w*h)))
   size=Math.min(full,Math.sqrt((software?550000:2800000)/(w*h)))*quality/(software?.6:1)
   renderer.setSize(Math.round(w*size),Math.round(h*size),false)
   post.resize(el.width,el.height)
   const scale=Math.min(devicePixelRatio||1,Math.sqrt(2200000/(w*h)))
   overlay.width=Math.round(w*scale);overlay.height=Math.round(h*scale)
 }
 resize();window.addEventListener('resize',resize)
 function pick(pair){
   for(const rig of actors.values())rig.root.visible=false
   for(const {id} of pair){
     if(!actors.has(id)){
       const rig=createFighter(T,id);scene.add(rig.root);actors.set(id,rig)
     }
     actors.get(id).root.visible=true
   }
 }
 let previousTime=0
 function render(g,dt){
   const s=g.super
   const rigs=g.pair.map((f,i)=>{
     const rig=actors.get(f.id)
     // Frame only the caster during the close-up.
     rig.root.visible=!(s&&s.t<(s.type==='sonic'?.43:1.15)&&s.target===f)
     rig.root.position.copy(f.p);rig.root.rotation.y=Math.atan2(f.facing.x,f.facing.z)
     let act=f.act,phase=f.phase
     const cast=s?.f===f?s:null
     if(cast){
       act=s.type==='sonic'?'sonic':s.type==='fall'?'skyfall':s.type==='crossfire'?'crossfire':'special'
       phase=s.t/2.65
       s.mouth=rig.mouth;s.chest=rig.chest;s.handL=rig.handL;s.handR=rig.handR
       s.footL=rig.footL;s.footR=rig.footR;s.kneeR=rig.limbs[1].shin
     }else if(s?.target===f&&!s.struck&&s.contact!=null){
       const q=(s.t-s.contact)/.18
       if(q<1){act=s.guard?'block':'hit';phase=q}
     }
     const attack=act===f.act?f.attack:null
     // Attack type objects can be reused by the combo book on replay.
     if(!f.connected||rig.contact?.attack!==attack)rig.contact=null
     rig.root.userData.fighter=f
     rig.pose(act,phase,g.time+.28*f.id,act==='sidestep'?f.stepSide:attack?.variant,attack,cast)
     rig.setFlash(f.flash*(s||g.finisher?.special?1:f.act==='tumble'?.61:.28))
     shadows[i](f,rig)
     return rig
   })
   resolveContacts(g,actors)
   echoes(g,rigs)
   const target=frame(g,dt)
   sky.position.copy(camera.position)
   street(g.time,camera,target,g)
   damage(g,g.finisher?Math.max(0,g.time-previousTime):dt)
   previousTime=g.time
   powers(s,g,rigs)
   boundary(g,camera)
   impacts(g,camera)
   post.render(scene,camera,g,light(g,rigs))
   ink(g,actors)
   if(dt>.001&&dt<.1&&quality>.6){
     frames++;totalTime+=dt
     if(frames>90){
       if(totalTime/frames>.027){quality*=.84;resize()}
       totalTime=frames=0
     }
   }
 }
 return {render,pick,right}
}
