import * as T from 'three'
import {venues} from './venues.js'
import {buildStreet} from './street.js'
import {buildPeckham} from './peckham.js'
import {buildCamden} from './camden.js'
import {buildBow} from './bow.js'
import {createDamage} from './damage.js'
import {streetLight} from './film.js'

function skyline(scene,image){
 const map=new T.Texture(image)
 map.needsUpdate=true;map.colorSpace=T.SRGBColorSpace;map.wrapS=T.MirroredRepeatWrapping
 const sphere=new T.SphereGeometry(173,80,32)
 const uv=sphere.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*2+.42,uv.getY(j)*1.78-.807)
 const sky=new T.Mesh(sphere,new T.MeshBasicMaterial({map,side:T.BackSide,depthWrite:false,fog:false}))
 sky.renderOrder=-10;scene.add(sky);return sky
}

const builders=[buildStreet,buildPeckham,buildCamden,buildBow]
// All scenery, damage pools and animation state belong to just one venue.
// The fighters and compositor stay alive when the tour crosses districts.
export function location(scene,id){
 const definition=venues[id]
 const root=new T.Group()
 root.name=definition.name
 scene.fog=root.fog=new T.FogExp2(definition.fog,definition.density)
 const sky=id===0?skyline(root,document.querySelector('#sky')):null
 const update=builders[id](T,root)
 const light=streetLight(root,sky||root.userData.sky||root.children.find(o=>o.renderOrder===-10&&o.material?.color))
 const damage=createDamage(T,root)
 scene.add(root)
 function dispose(){
   scene.remove(root)
   const resources=new Set()
   root.traverse(obj=>{
     if(obj.isInstancedMesh)resources.add(obj)
     if(obj.geometry)resources.add(obj.geometry)
     if(!obj.material)return
     for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){
       resources.add(m)
       for(const value of Object.values(m))if(value?.isTexture)resources.add(value)
       for(const u of Object.values(m.uniforms||{}))if(u.value?.isTexture)resources.add(u.value)
     }
   })
   for(const resource of resources)resource.dispose()
 }
 function draw(g,camera,target,dt){
   if(sky)sky.position.copy(camera.position)
   update(g.time,camera,target,g)
   // A run and a versus round can have the same local sequence number.
   damage(g.run?{seq:-g.seq,impacts:g.impacts,finisher:g.finisher}:g,dt)
 }
 return {id,draw,light,dispose}
}
