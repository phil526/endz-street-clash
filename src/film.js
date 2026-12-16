import * as T from 'three'
import {styles} from './combos.js'

// The street atlases contain painted sunlight. Preserve that surface treatment
// while adding a moving key light to walls, kerbs and shopfronts during attacks.
export function streetLight(scene,sky){
 const uniforms={
   ignition:{value:0}, lamp:{value:new T.Vector3()}, hue:{value:new T.Color()},
   distanceScale:{value:.4}, eclipse:{value:0}
 }
 const used=new Set()
 scene.traverse(obj=>{
   const mat=obj.material
   if(!mat?.isMeshBasicMaterial||mat===sky.material||used.has(mat))return
   used.add(mat)
   const cacheId=mat.customProgramCacheKey();mat.customProgramCacheKey=()=>"street_"+cacheId
   const prev=mat.onBeforeCompile.bind(mat)
   mat.onBeforeCompile=(shader,r)=>{
     prev(shader,r)
     Object.assign(shader.uniforms,uniforms)
     shader.vertexShader='varying vec3 streetPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       vec4 basePos=vec4(transformed,1.);
       #ifdef USE_INSTANCING
         basePos=instanceMatrix*basePos;
       #endif
       streetPos=(modelMatrix*basePos).xyz;
     `)
     shader.fragmentShader=`
       varying vec3 streetPos;
       uniform float ignition,distanceScale,eclipse;
       uniform vec3 lamp,hue;
     `+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 range=(streetPos-lamp)*distanceScale;
       float spill=ignition/(1.+dot(range,range));
       vec3 dusk=vec3(.125,.105,.24)+hue*.048;
       outgoingLight*=mix(vec3(1.),dusk,eclipse);
       outgoingLight+=hue*spill*(.38+outgoingLight*1.6);
       #include <opaque_fragment>
     `)
   }
 })
 const daytime=scene.fog.color.clone(),evening=new T.Color(0x443b71)
 const skyTint=new T.Color(.126,.103,.285),white=new T.Color(1,1,1)
 const lamp=uniforms.lamp.value
 return (g,rigs)=>{
   const s=g.super
   let power=0,dim=0,hue=0,scale=.44
   if(s){
     const {t,a,b,dir,type}=s
     const fade=1-T.MathUtils.smoothstep(t,2.17,2.65)
     hue=s.color
     dim=(type==='rush'?.74:.91)*T.MathUtils.smoothstep(t,0,.36)*fade
     power=(.47+.48*T.MathUtils.smoothstep(t,0,.65)+.05*Math.sin(t*35))*fade
     if(type==='sonic'){
       const call=t<.62?T.MathUtils.smoothstep(t,.12,.51):
         t<1.21?T.MathUtils.smoothstep(t,.72,1.1):T.MathUtils.smoothstep(t,1.25,1.95)
       lamp.copy(a).lerp(b,call);lamp.y+=1.46-call*.21
       const wave=Math.sin(Math.PI*call)
       scale=t<1.9?.59:.28
       hue=t>.72&&t<1.18?0xffbf41:0x12ccff
       power*=(t<1.9?.52+.45*wave:1.15)
     }else if(t<1.15||type==='rush'&&t<1.86){
       lamp.copy(a).addScaledVector(dir,.56);lamp.y+=1.3
     }else{
       if(type==='fall'){
         lamp.copy(s.target.p);lamp.y+=.43
       }else{
         lamp.copy(a).lerp(b,T.MathUtils.smoothstep(t,1.15,1.85));lamp.y+=1.12
       }
       scale=type==='fall'?.23:type==='crossfire'?.26:.38
       power*=t>1.95?1.08:.78
     }
   }else{
     const spark=g.particles.findLast(p=>p.kind!=='dust'&&p.kind!=='dash'&&p.kind!=='evade')
     const active=g.pair.find(f=>f.rail>0)
     if(g.state==='outro'&&g.winner>=0){
       const winner=g.pair[g.winner]
       hue=styles[winner.id].color;lamp.copy(winner.p).addScaledVector(winner.facing,-.72)
       lamp.y+=1.42;power=.32;dim=.27;scale=.57
     }else if(spark){
       hue=spark.color;lamp.copy(spark.p);power=.45*(1-spark.t/spark.life)**2
       dim=power*(spark.kind==='hit'||spark.kind==='guard'?.36:1.18)
     }else if(active){
       hue=styles[active.id].color;power=.19+.055*Math.sin(g.time*12)
       lamp.copy(active.p).addScaledVector(active.facing,.5);lamp.y+=1.32;scale=1.1
     }
   }
   uniforms.ignition.value=power;uniforms.eclipse.value=dim;uniforms.hue.value.set(hue)
   uniforms.distanceScale.value=scale
   sky.material.color.copy(white).lerp(skyTint,dim)
   scene.fog.color.copy(daytime).lerp(evening,Math.min(1,dim*1.19))
   rigs.forEach((rig,i)=>{
     const boost=s?s.f===g.pair[i]&&s.type==='rush'?T.MathUtils.smoothstep(s.t,.35,1.12):0:Math.min(1,g.pair[i].rail*2)
     rig.setLight(lamp,hue,power,boost)
   })
   return power
 }
}

// Shallow tent-filtered bloom with an impact-dependent radial shutter.
// The brighter centre stays sharp so attack telegraphs remain readable.
export function film(renderer,software){
 const view=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const plane=new T.Mesh(new T.PlaneGeometry(2,2));plane.frustumCulled=false;view.add(plane)
 const make=(extra={})=>new T.WebGLRenderTarget(4,4,{depthBuffer:false,generateMipmaps:false,...extra})
 const image=make({depthBuffer:true,colorSpace:T.SRGBColorSpace,samples:software||navigator.maxTouchPoints?0:Math.min(4,renderer.capabilities.maxSamples)})
 const blur=make(),temp=make()
 const uniforms={src:{value:image.texture},shine:{value:blur.texture},texel:{value:new T.Vector2()},
   angle:{value:new T.Vector2()},freeze:{value:0},drama:{value:0},accent:{value:new T.Color()},motion:{value:0},glow:{value:.125},origin:{value:new T.Vector2(.5,.5)}}
 const pass=body=>new T.ShaderMaterial({
   uniforms,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 pt; void main(){pt=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   varying vec2 pt; uniform sampler2D src,shine;
   uniform vec2 texel,angle,origin; uniform float motion,glow,freeze,drama; uniform vec3 accent;
   void main(){
     ${body}
   }`
 })
 const bright=pass(`
   vec2 o=texel*1.05;
   vec3 c=texture2D(src,pt+o).rgb+texture2D(src,pt-o).rgb;
   c+=texture2D(src,pt+vec2(o.x,-o.y)).rgb+texture2D(src,pt+vec2(-o.x,o.y)).rgb;
   c*=.25;
   float peak=max(c.r,max(c.g,c.b));
   gl_FragColor=vec4(c*smoothstep(.52,.97,peak),1.);
 `)
 const scatter=pass(`
   vec3 c=texture2D(src,pt).rgb*.222;
   c+=.29*(texture2D(src,pt+1.38*angle).rgb+texture2D(src,pt-1.38*angle).rgb);
   c+=.099*(texture2D(src,pt+3.28*angle).rgb+texture2D(src,pt-3.28*angle).rgb);
   gl_FragColor=vec4(c,1.);
 `)
 const finish=pass(`
   vec2 v=pt-origin;float edge=dot(v,v);
   vec3 key=texture2D(src,pt).rgb;
   ${image.samples?"" : `
   // Edge-directed filter for single-sample devices.
   vec3 a=texture2D(src,pt+vec2(texel.x,0.)).rgb;
   vec3 b=texture2D(src,pt-vec2(texel.x,0.)).rgb;
   vec3 c=texture2D(src,pt+vec2(0.,texel.y)).rgb;
   vec3 d0=texture2D(src,pt-vec2(0.,texel.y)).rgb;
   vec3 luma=vec3(.24,.59,.17);
   vec2 gradient=vec2(abs(dot(a-b,luma)),abs(dot(c-d0,luma)));
   float edgePower=smoothstep(.035,.28,max(gradient.x,gradient.y));
   float along=smoothstep(-.16,.16,gradient.x-gradient.y);
   vec3 softened=mix(a+b,c+d0,along)*.5;
   key=mix(key,softened,edgePower*.295);
   `}
   
   if(motion>.002){
     vec2 d=v*motion*smoothstep(.008,.26,edge);
     vec3 lens=texture2D(src,pt-d*.19).rgb+texture2D(src,pt-d*.43).rgb+
               texture2D(src,pt-d*.64).rgb+texture2D(src,pt-d).rgb;
     key=mix(key,lens*.25,.55);
   }
   float l=dot(key,vec3(.214,.715,.071));
   vec3 grade=mix(vec3(l),key,1.074);
   grade*=mix(vec3(.928,.94,1.08),vec3(1.046,1.014,.985),smoothstep(.04,.66,l));
   grade=max(vec3(0.),grade)+vec3(.001,.0014,.003);
   vec3 col=grade+texture2D(shine,pt).rgb*glow;
   col*=1.-.205*smoothstep(.1,.52,edge);
   if(drama>0.){
     // Pull colour out of the street while retaining saturated energy.
     float spread=max(key.r,max(key.g,key.b))-min(key.r,min(key.g,key.b));
     vec3 grey=vec3(.58,.67,.84)*l;
     col=mix(col,grey,drama*.55*(1.-smoothstep(.075,.58,spread)));
     col*=1.-.51*drama*smoothstep(.03,.47,edge);
   }
   if(freeze>0.){
     vec3 paper=mix(vec3(.004,.003,.014),accent*.54,smoothstep(.078,.119,l));
     paper=mix(paper,vec3(1.,.98,.90),smoothstep(.255,.34,l));
     col=mix(col,paper,freeze);
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 `)
 return {
   resize(w,h){
     const a=Math.ceil(w/4),b=Math.ceil(h/4)
     image.setSize(w,h);blur.setSize(a,b);temp.setSize(a,b)
     uniforms.texel.value.set(1/w,1/h)
   },
   render(scene,camera,g,light){
     const s=g.super,cast=s?.t||0
     const accel=g.pair.some(f=>f.act==='dash'||f.act==='pursue'||f.act==='sidestep')
     const speed=accel?.076:cast>1.91&&cast<2.2?.078:cast>1.15&&cast<1.4?.044:g.stop>0?.033:Math.min(.038,g.shake*.46)
     const f=g.finisher
     uniforms.freeze.value=f?1-T.MathUtils.smoothstep(f.elapsed,.045,.184):0
     const accent=g.notice?.age??1
     uniforms.drama.value=f?1-T.MathUtils.smoothstep(f.elapsed,f.titleAt,f.titleAt+.81):
       s?.encore ? .69*(1-T.MathUtils.smoothstep(cast,1.2,2.52)) : .55*(1-T.MathUtils.smoothstep(accent,.03,.33))
     uniforms.accent.value.setHex(s?.color||0xffc206)
     const shutter=.07*(1-T.MathUtils.smoothstep(f ? f.elapsed-f.titleAt : 0,0,.18))
     uniforms.motion.value=f?.released ? shutter : f?.special ? .014 : speed
     uniforms.glow.value=.094+Math.min(.78,light*.67)
     renderer.setRenderTarget(image);renderer.render(scene,camera)
     const show=(m,target,source)=>{
       plane.material=m;uniforms.src.value=source.texture
       renderer.setRenderTarget(target);renderer.render(view,cam)
     }
     show(bright,blur,image)
     uniforms.angle.value.set(1.28/blur.width,0);show(scatter,temp,blur)
     uniforms.angle.value.set(0,1.28/blur.height);show(scatter,blur,temp)
     show(finish,null,image)
   }
 }
}
