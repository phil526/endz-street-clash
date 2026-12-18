import {braced} from './bass.js'
import {createComboFX} from './combo_fx.js'

// World-space contact sparks. All trajectories sample the simulation clock:
// on a freeze frame the camera can still orbit the same suspended fragments.
const {sin,cos,PI}=Math,TAU=PI*2
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const kinds=new Set(['hit','guard','punish','counter','splat','evade'])
// The first unique accent in each sequence, in roster order. Giggs saves
// his bass pulse for the planted boot. D Double E echoes the second kick.
const signatureBeat=[3,3,5,2,2,3,4]

export function createImpactFX(T,scene){
 const V=()=>new T.Vector3(),up=V().set(0,1,0)
 const fire=new T.Color(0xff6413),sun=new T.Color(0xffc133),ice=new T.Color(0x75eeff)
 const hot=new T.Color(0xfff7cf),ember=new T.Color(0xff3524),tint=new T.Color()
 // One draw call. A strip's axial falloff makes a bright filament inside
 // a soft coloured envelope. Applying it on both axes gives the tip glint.
 const cap=2048,step=10
 const buf=new T.InterleavedBuffer(new Float32Array(cap*4*step),step).setUsage(T.DynamicDrawUsage)
 const geo=new T.BufferGeometry(),indices=new Uint16Array(cap*6)
 for(let j=0;j<cap;j++){
   const n=j*4
   indices.set([n,n+1,n+2,n+2,n+1,n+3],j*6)
 }
 geo.setIndex(new T.BufferAttribute(indices,1))
 geo.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0))
 geo.setAttribute('light',new T.InterleavedBufferAttribute(buf,4,3))
 geo.setAttribute('shape',new T.InterleavedBufferAttribute(buf,3,7))
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
   vertexShader:`
     attribute vec4 light;
     attribute vec3 shape;
     varying vec4 glow;
     varying vec3 profile;
     void main(){
       glow=light;profile=shape;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec4 glow;
     varying vec3 profile;
     void main(){
       float r=length(profile.xy);
       float aa=clamp(fwidth(r)*.49,.026,.34);
       if(profile.z<0.){
         // The broad strokes use hard bands with a fine burnt edge. Keep
         // their alpha opaque enough to read on the sunlit rooftop too.
         vec3 band=mix(vec3(1.,.85,.29),glow.rgb,smoothstep(.23-aa,.23+aa,r));
         band=mix(band,vec3(.45,.027,.012),smoothstep(.74-aa,.74+aa,r));
         float gain=glow.a*(1.-smoothstep(.92-aa,.92+aa,r));
         gl_FragColor=vec4(band*gain,gain);
       }else{
         float centre=1.-smoothstep(.12-aa,.12+aa,r);
         float halo=1.-smoothstep(.015,1.,r);
         vec3 hue=mix(glow.rgb,vec3(1.,.98,.90),profile.z*centre);
         // Keep the hot centre additive but preserve the colour of the
         // outer filament even over a brightly lit wall or the hit flash.
         float body=1.-smoothstep(.16-aa,.34+aa,r);
         float gain=glow.a*max(body,.82*halo*halo);
         gl_FragColor=vec4(hue*gain,gain*(.81-.47*centre));
       }
       #include <colorspace_fragment>
     }`
 })
 const sparks=new T.Mesh(geo,material)
 sparks.visible=false;sparks.frustumCulled=false;sparks.renderOrder=47;scene.add(sparks)
 const data=buf.array
 const side=V(),dir=V(),centre=V(),toward=V(),axis=V(),view=V(),normal=V()
 const a=V(),b=V(),c=V(),head=V(),tail=V(),edge=V(),hub=V(),fork=V()
 let cursor=0,age,scale,travel,fade,seed
 // Repeatable stream for an event. Do not use frame-dependent randomness.
 function random(){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   return seed/4294967296
 }
 function vertex(p,s,w,col,opacity,u,v,heat){
   data[cursor++]=p.x+s.x*w;data[cursor++]=p.y+s.y*w;data[cursor++]=p.z+s.z*w
   data[cursor++]=col.r;data[cursor++]=col.g;data[cursor++]=col.b;data[cursor++]=opacity
   data[cursor++]=u;data[cursor++]=v;data[cursor++]=heat
 }
 // Perspective-correct strip: the normal is perpendicular to the line and
 // to both view rays. Depth testing lets limbs pass between trails.
 function streak(p,q,w,v,col,alpha,beta=alpha,heat=.92){
   if(cursor>=data.length||Math.max(alpha,beta)<.008)return
   normal.subVectors(q,p).cross(axis.subVectors(view,p)).normalize()
   vertex(p,normal,-w,col,alpha,-1,0,heat);vertex(p,normal,w,col,alpha,1,0,heat)
   vertex(q,normal,-v,col,beta,-1,0,heat);vertex(q,normal,v,col,beta,1,0,heat)
 }
 function local(out,p,x,y,z){
   return out.copy(p).addScaledVector(dir,x*scale).addScaledVector(up,y*scale).addScaledVector(side,z*scale)
 }
 function flare(p,r,col,alpha,heat=.82){
   if(cursor>=data.length||alpha<.008)return
   normal.crossVectors(toward,up).normalize()
   axis.crossVectors(normal,toward)
   for(let t=-1;t<=1;t+=2){
     edge.copy(p).addScaledVector(axis,r*t)
     vertex(edge,normal,-r,col,alpha,-1,t,heat);vertex(edge,normal,r,col,alpha,1,t,heat)
   }
 }
 function cross(p,r,col,alpha,angle){
   flare(p,r*.41,col,alpha)
   for(let j=0;j<4;j++){
     const turn=angle+j*PI/2,l=j%2?r*.51:r
     edge.copy(p).addScaledVector(dir,cos(turn)*l).addScaledVector(up,sin(turn)*l)
     streak(p,edge,r*.083,0,col,alpha,0)
   }
 }

 // Three speeds of sparks leave the point of contact. Their tails sample
 // the same ballistic curve as the heads, a short time earlier.
 function spray(count,guard,splat){
   for(let i=0;i<count;i++){
     const big=i%7===0,dust=i%3===1
     const theta=random()*TAU,depth=(random()-.5)*1.42
     const x=splat?-.26-random()*.66:(cos(theta)+.35)*(guard?-1:1)
     const y=sin(theta)+.15,z=splat?cos(theta):depth
     const speed=(.62+random()*1.31)*(guard?.53:1)
     const t=.154+random()*.21+age*(1.24-age*.45)
     const length=Math.min(.95*t,(big?.223:dust?.047:.128)*(.52+random()))*(1-age*.59)
     const drop=(.2+random()*.69)*age**2
     const f=fade*(.72+.28*random()),w=(big?.061:dust?.025:.044)*(.59+.61*random())*scale
     local(head,centre,x*t*speed,y*t*speed-drop,z*t*speed)
     local(tail,centre,x*(t-length)*speed,y*(t-length)*speed-drop*(1-length*1.6),z*(t-length)*speed)
     const col=guard?(i%2?ice:tint):i%4===0?tint:i%4===1?fire:sun
     streak(tail,head,w*.069,w,col,.46*f,f)
     if(!dust)flare(head,w*(big?1.28:.9),i%3?col:hot,f)
   }
 }

 // A curved launch streak tapers at the root then breaks into a pin of
 // light. The forked tips fan out in front of the recoiling fighter.
 function lashes(count,punish,guard){
   const k=1-smooth((age-.08)/.65)
   if(k<.01)return
   for(let j=0;j<count;j++){
     const sign=j%2?-1:1
     const backward=guard||(punish?j%4>=2:j%4===1)
     const right=backward?-1:1
     const bend=sign*(.21+.58*random()),z=.42*random()-.07
     const twist=.67+random()*.73,reach=(.76+random()*.91)*(guard?.62:1)
     const col=guard?ice:punish&&j%2?sun:j%3?tint:fire
     let w=0,energy=0
     for(let i=0;i<=10;i++){
       const u=i/10,d=(.68+travel*.94)*reach*(.026+u*.92+age*.49)
       const h=punish?-sign*(.82-.047*j):bend
       local(b,centre,right*d,h*d*(punish?1.08:1.43-1.03*u*twist),z*d*sin(PI*.88*u))
       const width=(j<2?.149:.081)*sin(PI*u)*scale
       const amp=k*(.31+.67*sin(PI*u))
       if(i)streak(a,b,w,width,col,energy,amp,.86)
       a.copy(b);w=width;energy=amp
     }
   }
 }

 // Broken, angled pressure fronts. A radial offset and a slow change in
 // pitch keep the bands spatially separate as they spin away from contact.
 function disc(radius,slope,phase,length,width,col,amp,pan=0){
   if(amp<.01)return
   const n=Math.ceil(length*8)
   let w=0
   for(let i=0;i<=n;i++){
     const u=i/n,d=phase+u*length,r=radius*(1+.047*sin(u*PI))
     local(b,centre,pan+r*cos(d)*sin(slope),r*sin(d),r*cos(d)*cos(slope))
     const size=width*scale*sin(u*PI)
     if(i)streak(a,b,w,size,col,amp,amp,.83)
     w=size;a.copy(b)
   }
 }
 // Two strokes climb from the contact point along Blade's rising instep.
 // A sweep in the fight plane stays readable through the camera orbit.
 function reup(){
   for(let j=0;j<3;j++){
     const phase=-1.94+travel*1.85+j*.17,reach=.9+.12*j
     let last=0
     for(let i=0;i<=25;i++){
       const q=i/25,theta=phase+q*2.04
       local(b,centre,reach*cos(theta)-.71,reach*sin(theta)+age*.69,.19-j*.16)
       const width=(j===1?.11:.058)*sin(q*PI)
       if(i)streak(a,b,last,width,j===1?tint:j?sun:hot,fade*.89)
       a.copy(b);last=width
     }
   }
 }
 // Big Narstie's pressure strokes follow the hit direction, including an
 // angled ender or a side switch. Their size stays relative to his reach
 // even when a regular link has a smaller contact flash.
 function swipe(carry,quake){
   const power=1-smooth((age-.09)/.79)
   if(power<.01)return
   scale=1
   for(let j=0;j<(carry?4:3);j++){
     const broad=quake?j<2:j===0
     const radius=broad?(carry ? .149 : quake ? .091 : .075):.053
     const colour=broad?fire:j===1?hot:sun
     const opacity=power*(carry ? .9 : .74)
     const offset=j%2?1:-1
     let w=0
     for(let i=0;i<=24;i++){
       const u=i/24,t=u+travel*(1-.62*u)
       if(quake){
         // Two overhead strokes converge on the planted impact.
         const arc=t*1.84-.45,r=.91+j*.075
         local(b,centre,-.91+r*sin(arc),1.38*cos(arc)-.26,.3*offset*(1-.68*u))
       }else if(carry){
         // Start behind the striking arm and wheel upwards through the
         // contact, separating the parallel tips on the follow-through.
         const arc=-2.08+2.23*t+j*.057,r=1.31+j*.126*offset
         local(b,centre,-.97+r*cos(arc)+travel*(.52+.48*u),
           .88+r*sin(arc)+.32*travel,.19-.12*j)
       }else{
         const arc=2.38*t-1.58,r=.94+j*.098*offset
         local(b,centre,r*sin(arc)+travel*.43,.39*t-.26+j*.11,r*cos(arc)-.89)
       }
       const width=sin(PI*u)*radius
       if(i)streak(a,b,w,width,colour,opacity,opacity,broad?-1:.8)
       w=width;a.copy(b)
     }
   }
   if(!quake)return
   // Throw a broken compression ring outwards along the actual road.
   centre.y=.046
   const radius=.42+travel*1.68
   for(let j=0;j<6;j++){
     const angle=j*TAU/6+age*.67
     let w=0
     for(let i=0;i<=12;i++){
       const u=i/12,d=angle+u*.94
       local(b,centre,radius*cos(d),.025*sin(u*PI),radius*sin(d))
       const width=.113*sin(u*PI)
       if(i)streak(a,b,w,width,j%2?sun:fire,power,power,-1)
       w=width;a.copy(b)
     }
     local(a,centre,radius*cos(angle),0,radius*sin(angle))
     local(b,centre,radius*1.14*cos(angle),.43+.26*sin(3.5*j),radius*1.14*sin(angle))
     streak(a,b,.088,0,sun,power,0)
   }
 }
 // The wind-up runs on attack phase so a hit stop also freezes its coils.
 // Spiral below the face and gather the tips in front of the shoulders.
 function windup(f){
   const t=f.phase/f.attack.contact,amp=smooth(t*4)*(.41+.45*t)
   scale=1
   centre.copy(f.p);dir.copy(f.facing);side.set(-dir.z,0,dir.x)
   for(let j=0;j<3;j++){
     let w=0
     for(let i=0;i<=18;i++){
       const u=i/18,d=4.27*(u-1)+2.88*(t-1)+j*.49
       const r=.89-.24*t+.073*j
       local(b,centre,r*cos(d),.23+j*.16+u*.7+t*.42,r*sin(d))
       const width=(j===1?.061:.039)*sin(PI*u)
       if(i)streak(a,b,w,width,j===1?fire:sun,amp,amp,j===1?-1:.87)
       a.copy(b);w=width
     }
   }
 }
 function shield(){
   const r=.47+.39*travel
   for(let i=0;i<3;i++){
     const d=i*TAU/3+age*3.4
     disc(r,.04,d,2.08,.099,ice,fade)
     disc(r*.89,.04,d+.42,1.12,.048,tint,fade,-.034)
   }
   for(let i=0;i<12;i++){
     const d=i*TAU/12+age*.84,x=cos(d),y=sin(d)
     local(a,centre,.02,r*y,r*x)
     local(b,centre,-.047,r*1.13*y,r*1.13*x)
     streak(a,b,.038,.018,ice,fade,0)
   }
 }
 function fracture(count,splat,punish){
   const amp=1-smooth((age-.12)/.71)
   if(amp<.01)return
   const pulse=sin(age*33)*.08
   for(let j=0;j<count;j++){
     const theta=j*2.399+random()*.46
     const radius=(.54+random()*.63)*(.64+1.23*travel)
     const x=splat?-.23:cos(theta),y=sin(theta),z=splat?cos(theta):.45-random()*.74
     const col=splat?fire:punish?sun:j%2?tint:ember
     a.copy(centre)
     for(let i=1;i<=10;i++){
       const u=i/10,k=u*radius,off=(random()-.5)*.23+pulse*sin(theta+i)
       local(b,centre,x*k+off*y,y*k+off*(splat?z:-x),z*k-.52*off)
       const w=scale*(.02+.039*(1-u))
       streak(a,b,w,w*.9,col,amp,amp*(1-.68*u))
       if(i===4||i===7){
         local(fork,a,x*.17+y*.16,y*.17-(splat?z:x)*.16,z*.21)
         local(c,fork,x*.09,y*.16,z*.11)
         streak(a,fork,w*.71,w*.45,col,amp*.73)
         streak(fork,c,w*.45,0,col,amp*.73,0)
       }
       a.copy(b)
     }
     if(j%3===0)cross(a,scale*.113,col,amp,theta)
   }
 }
 function pressure(counter,punish,splat){
   const r=.46+travel*.89,amp=1-smooth((age-.05)/.61)
   const spin=age*5.32+random()*PI
   const col=punish?sun:splat?fire:counter?ember:tint
   for(let i=0;i<2;i++){
     const d=spin+i*PI
     disc(r,splat?-.11:.24,d,punish?.96:2.57,.107,col,amp)
     if(!punish)disc(r*1.071,splat?0:.19,d+.68,1.96,.04,hot,amp,.02)
     if(counter||punish||splat){
       const angle=splat?.16:punish?-.86:-.37
       disc(r*1.17,angle,-spin+i*PI,2.48,.076,tint,amp,-.088)
     }
   }
   if(counter||splat||punish)fracture(splat?13:counter?8:5,splat,punish)
 }
 function slip(){
   // The supplied direction is the actual sidestep, often nearly end-on
   // to the camera. Bow the wake outwards and trail it along that line.
   const start=.46+.98*age
   for(let j=0;j<6;j++){
     const h=.16*j-.38,sign=j%2===0?1:-1
     let w=0
     for(let i=0;i<=18;i++){
       const u=i/18
       const arc=sin(u*2.08+.7*j+.43)
       local(b,centre,start-u*1.53,h+arc*.16,sign*(.31+.48*sin(PI*u)))
       const width=(j%3===0?.093:.058)*sin(u*PI)
       if(i)streak(a,b,w,width,j%2?ice:tint,fade*.69)
       a.copy(b);w=width
     }
   }
 }
 const soloFX=createComboFX(T,streak,flare)
 function contact(event,camera){
   const {kind,p}=event
   const guard=kind==='guard',splat=kind==='splat',counter=kind==='counter',punish=kind==='punish'
   const heavy=counter||punish||splat||event.scale>1.15
   const light=event.origin?.link&&!heavy&&!guard
   seed=Math.floor((event.seed||0)*240871)
   tint.set(event.color)
   age=clamp(event.t/event.life)
   fade=1-smooth((age-.06)/.94)
   travel=age*(2-age)
   scale=Math.min(1.52,event.scale||1)
   toward.subVectors(view,p).normalize()
   if(event.dir)dir.copy(event.dir).setY(0)
   else dir.setFromMatrixColumn(camera.matrixWorld,0).setY(0)
   if(dir.lengthSq()<1e-6)dir.set(1,0,0)
   dir.normalize()
   side.set(-dir.z,0,dir.x)
   centre.copy(p)
   if(kind==='evade'){slip();return}
   hub.copy(centre).addScaledVector(toward,light?.17:.21)
   const core=guard?ice:counter?ember:splat?fire:punish?sun:tint
   const energy=(1-age)**3
   const o=event.origin
   // Leave space between a fighter's accents. The late pickup previews
   // their finisher without stacking a second spray of generic trails.
   if(!guard&&o?.solo&&(o.finish||o.combo%6===signatureBeat[o.a.id]||o.combo%6===5&&o.a.id!==6)){
     const finish=!!o.finish,quiet=o.a.id===2
     cross(hub,finish?.74:.34,tint,energy,random()*.68-.34)
     flare(hub,finish?.36:.19,hot,energy*.48)
     spray(finish?(quiet?14:36):9,false,false)
     soloFX(o,centre,dir,tint,age,fade)
     return
   }
   if(!guard&&o?.a?.id===3&&(o.carry||o.quake||o.armour)){
     // Let the one strong silhouette replace the usual multidirectional
     // lashes. Keep the face and the path of the flying rival legible.
     cross(hub,o.carry?1.11:o.quake?.91:.62,sun,energy,o.carry?.82:.2)
     flare(hub,.41,hot,energy*.57)
     spray(o.carry?69:o.quake?51:27,false,false)
     swipe(o.carry,o.quake)
     return
   }
   if(light){
     // Short contacts use a compact star and a few cut flecks. The longer
     // phase on a heavy strike can then carry rings and forked trails.
     cross(hub,scale*.61,sun,energy,random()*.8-.4)
     flare(hub,scale*.32,hot,energy*.64,.78)
     spray(event.scale<.7?24:38,false,false)
     return
   }
   cross(hub,scale*(guard?.49:.84),core,energy,random()*.68-.34)
   flare(hub,scale*.48,core,energy*.43,.4)
   if(guard)shield()
   else if(event.origin?.reup)reup()
   else if(heavy)pressure(counter,punish,splat)
   // Separate random streams keep trajectories stable as the disc fades.
   seed=Math.floor((event.seed||0)*789123)
   spray(guard?37:heavy?117:77,guard,splat)
   if(!splat)lashes(guard?3:punish?6:heavy?7:4,punish,guard)
 }

 return function update(g,camera){
   sparks.visible=false
   if(g.lock||g.super||g.finisher?.special)return
   cursor=0
   view.copy(camera.position)
   for(const f of g.pair){
     if(f.id===3&&braced(f))windup(f)
   }
   for(let i=g.particles.length-1;i>=0&&cursor<data.length;i--){
     const event=g.particles[i]
     if(kinds.has(event.kind)&&event.t<event.life)contact(event,camera)
   }
   if(!cursor)return
   sparks.visible=true
   geo.setDrawRange(0,cursor/(4*step)*6)
   buf.clearUpdateRanges();buf.addUpdateRange(0,cursor);buf.needsUpdate=true
 }
}
