import * as T from 'three'

// Draw a single unbroken shadow by projecting each joint along the sunlight.
// Joint widths are in metres. Feet also cast a separate tight contact shadow.
export function makeShade(scene){
 const el=document.createElement('canvas');el.width=el.height=256
 const c=el.getContext('2d'),texture=new T.CanvasTexture(el)
 texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
 const plane=new T.Mesh(new T.PlaneGeometry(4.6,4.6),new T.MeshBasicMaterial({color:0x201736,map:texture,transparent:true,depthWrite:false,opacity:.39}))
 plane.rotation.x=-Math.PI/2;plane.renderOrder=2
 scene.add(plane)
 const shade=document.createElement('canvas');shade.width=shade.height=64
 const pen=shade.getContext('2d'),fade=pen.createRadialGradient(32,32,3,32,32,32)
 fade.addColorStop(0,'#fff');fade.addColorStop(.57,'#ffffff86');fade.addColorStop(1,'#fff0')
 pen.fillStyle=fade;pen.fillRect(0,0,64,64)
 const spot=new T.CanvasTexture(shade)
 const contacts=[0,1].map(()=>{
   const mesh=new T.Mesh(new T.PlaneGeometry(.48,.65),new T.MeshBasicMaterial({color:0x140d2a,map:spot,transparent:true,depthWrite:false}))
   mesh.rotation.order='YXZ';mesh.rotation.x=-Math.PI/2;mesh.renderOrder=3
   scene.add(mesh);return mesh
 })
 // Broad skylight occlusion follows the pelvis, independently from the
 // longer sun shadow. A falling body spreads the contact area as it rolls.
 const under=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
   color:0x21142d,map:spot,transparent:true,depthWrite:false
 }))
 under.rotation.order='YXZ';under.rotation.x=-Math.PI/2;under.renderOrder=1
 scene.add(under)
 const pt=new T.Vector3()
 function xy(bone,x=0,y=0,z=0){
   bone.localToWorld(pt.set(x,y,z))
   return [pt.x-plane.position.x+pt.y*.64,pt.z-plane.position.z-pt.y*.54]
 }
 function line(a,b,r){
   c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineWidth=r;c.stroke()
 }
 return (f,rig)=>{
   plane.visible=rig.root.visible&&f.p.y<4
   under.visible=rig.root.visible&&f.p.y<5
   if(under.visible){
     rig.chest.localToWorld(pt.set(0,.13,0))
     const low=1-T.MathUtils.smoothstep(pt.y,.24,1.05)
     const width=f.id===3?1.24:1,air=T.MathUtils.smoothstep(f.p.y,0,5)
     under.position.set(pt.x*.45+f.p.x*.55,.014,pt.z*.45+f.p.z*.55)
     under.rotation.y=rig.root.rotation.y
     under.scale.set((1.12+air*.67)*width,1.68+low*1.13+air*.5,1)
     under.material.opacity=(.24+low*.31)*(1-air)
   }
   contacts.forEach((m,i)=>{
     m.visible=plane.visible&&f.p.y<.7
     if(!m.visible)return
     const foot=rig.limbs[i].foot
     foot.localToWorld(pt.set(0,-.081,.051))
     m.position.set(pt.x,.018,pt.z)
     m.rotation.y=rig.root.rotation.y+foot.rotation.y
     m.material.opacity=.71*(1-T.MathUtils.smoothstep(pt.y,.01,.39))
   })
   if(!plane.visible)return
   plane.position.set(f.p.x+.64*(f.p.y+.82),.015,f.p.z-.54*(f.p.y+.82))
   const scale=256/4.6
   c.setTransform(scale,0,0,scale,128,128)
   c.clearRect(-2.4,-2.4,4.8,4.8)
   c.strokeStyle='white';c.lineCap='round'
   const width=f.id===3?1.45:1
   const collar=xy(rig.chest,0,.42),belt=xy(rig.chest,0,.09)
   line(collar,belt,.475*width)
   line(collar,xy(rig.head,0,.12),.278)
   if(rig.limbs)for(const L of rig.limbs){
     const shoulder=xy(L.upper),elbow=xy(L.fore),hand=xy(L.fist)
     const hip=xy(L.thigh),knee=xy(L.shin),ankle=xy(L.foot)
     line(collar,shoulder,.18*width);line(shoulder,elbow,.18*width);line(elbow,hand,.145*width)
     line(belt,hip,.218*width);line(hip,knee,.212*width);line(knee,ankle,.164*width)
     line(xy(L.foot,0,-.062,-.025),xy(L.foot,0,-.06,.169),.136*width)
   }
   texture.needsUpdate=true
   plane.material.opacity=.40/(1+f.p.y*.81)
 }
}
