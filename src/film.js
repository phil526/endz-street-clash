import * as T from 'three'
import {styles} from './combos.js'

// The street atlases contain painted sunlight. Preserve that surface treatment
// while adding a moving key light to walls, kerbs and shopfronts during attacks.
export function streetLight(scene,sky){
 const uniforms={
   ignition:{value:0}, lamp:{value:new T.Vector3()}, hue:{value:new T.Color()},
   distanceScale:{value:.4}, eclipse:{value:0}, focusStreet:{value:new T.Vector3()}, focusDim:{value:0}
 }
 const used=new Set()
 scene.traverse(obj=>{
   const mat=obj.material
   if(!mat?.isMeshBasicMaterial||mat===sky?.material||mat.fog===false||used.has(mat))return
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
       uniform float ignition,distanceScale,eclipse,focusDim;
       uniform vec3 focusStreet;
       uniform vec3 lamp,hue;
     `+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 range=(streetPos-lamp)*distanceScale;
       float spill=ignition/(1.+dot(range,range));
       vec3 dusk=vec3(.125,.105,.24)+hue*.048;
       // A soft depth cut to keep baked shop signs from competing with
       // the two actors. The wet fight lane keeps its daylight colour.
       vec3 fromActors=streetPos-focusStreet;
       float remote=smoothstep(10.,77.,dot(fromActors,fromActors))*focusDim;
       float luma=dot(outgoingLight,vec3(.2126,.7152,.0722));
       outgoingLight=mix(outgoingLight,vec3(.76,.84,1.22)*luma,remote*.47);
       outgoingLight*=mix(vec3(1.),vec3(.50,.54,.65),remote);
       outgoingLight*=mix(vec3(1.),dusk,eclipse);
       outgoingLight+=hue*spill*(.38+outgoingLight*1.6);
       // Project the lamp below the road and stretch the reflected light
       // towards the eye. Break it up with the asphalt's existing grain.
       if(streetPos.y<.04 && ignition>.01){
         vec3 eye=normalize(cameraPosition-streetPos);
         vec3 path=lamp-streetPos;
         path.y=-lamp.y-streetPos.y;
         float align=clamp(dot(normalize(path+vec3(.00001)), -eye),0.,1.);
         float glint=pow(align,16.)*(.34+min(.64,luma*2.));
         outgoingLight+=hue*glint*spill*1.47;
       }
       #include <opaque_fragment>
     `)
   }
 })
 const daytime=scene.fog.color.clone(),evening=new T.Color(0x443b71)
 const skyTint=new T.Color(.126,.103,.285),white=new T.Color(1,1,1)
 const lamp=uniforms.lamp.value
 return (g,rigs)=>{
   const s=g.super
   const [left,right]=g.pair
   uniforms.focusStreet.value.lerpVectors(left.p,right.p,.5)
   const duel=1-T.MathUtils.smoothstep(left.p.distanceToSquared(right.p),5,56)
   uniforms.focusDim.value=(.27+duel*.6)*(g.venue?.62:1)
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
     const moving=g.pair.find(f=>f.act==='crossstep'||f.act==='pursue'||f.act==='dash')
     if(g.state==='outro'&&g.winner>=0){
       const winner=g.pair[g.winner]
       hue=styles[winner.id].color;lamp.copy(winner.p).addScaledVector(winner.facing,-.72)
       lamp.y+=1.42;power=.32;dim=.27;scale=.57
     }else if(spark){
       const linking=spark.origin?.link&&spark.kind==='hit',guard=spark.kind==='guard'
       hue=spark.color;lamp.copy(spark.p)
       power=(linking?.255:guard?.315:.55)*(1-spark.t/spark.life)**2
       dim=power*(linking?.41:guard?.3:.94)
       scale=linking?.79:.46
     }else if(moving){
       hue=styles[moving.id].color
       lamp.copy(moving.p).addScaledVector(moving.facing,-.24);lamp.y+=.45
       power=.26*Math.sin(Math.PI*moving.phase);scale=.74;dim=power*.72
     }else if(active){
       hue=styles[active.id].color;power=.19+.055*Math.sin(g.time*12)
       lamp.copy(active.p).addScaledVector(active.facing,.5);lamp.y+=1.32;scale=1.1
     }
   }
   uniforms.ignition.value=power;uniforms.eclipse.value=dim;uniforms.hue.value.set(hue)
   uniforms.distanceScale.value=scale
   if(sky)sky.material.color.copy(white).lerp(skyTint,dim)
   scene.fog.color.copy(daytime).lerp(evening,Math.min(1,dim*1.19))
   rigs.forEach((rig,i)=>{
     const boost=s?s.f===g.pair[i]&&s.type==='rush'?T.MathUtils.smoothstep(s.t,.35,1.12):0:Math.min(1,g.pair[i].rail*2)
     rig.setLight(lamp,hue,power,boost,g.venue)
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
   angle:{value:new T.Vector2()},freeze:{value:0},drama:{value:0},accent:{value:new T.Color()},motion:{value:0},glow:{value:.125},origin:{value:new T.Vector2(.5,.5)},manga:{value:0}}
 const focus=new T.Vector3()
 const page=new T.Color(0xdedede),hidden=[]
 const pass=body=>new T.ShaderMaterial({
   uniforms,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 pt; void main(){pt=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   varying vec2 pt; uniform sampler2D src,shine;
   uniform vec2 texel,angle,origin; uniform float motion,glow,freeze,drama,manga; uniform vec3 accent;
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
   if(manga>0.){
     // One inked exposure at the decisive hit. Sample actual scene edges so
     // the outline follows limbs, geometry and debris through the freeze.
     vec2 pixel=pt/texel;
     float size=clamp(.0075/max(texel.x,texel.y),4.,11.);
     vec2 dots=mat2(.866,.5,-.5,.866)*pixel/size;
     float ink=length(fract(dots)-.5);
     float value=smoothstep(.025,.25,l);
     float tone=1.-smoothstep(.52*value,.52*value+.11,ink);
     tone=mix(tone,1.,smoothstep(.185,.375,l));
     vec3 dx=texture2D(src,pt+vec2(texel.x,0.)*1.3).rgb-texture2D(src,pt-vec2(texel.x,0.)*1.3).rgb;
     vec3 dy=texture2D(src,pt+vec2(0.,texel.y)*1.3).rgb-texture2D(src,pt-vec2(0.,texel.y)*1.3).rgb;
     float line=smoothstep(.06,.42,max(length(dx),length(dy)));
     float paper=mix(.004,.68,tone)*(1.-.94*line);
     paper*=1.-.6*smoothstep(.085,.42,edge);
     col=mix(col,vec3(paper),manga);
   }else if(freeze>0.){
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
     const accel=g.pair.some(f=>f.act==='dash'||f.act==='pursue'||f.act==='sidestep'||f.act==='crossstep')
     const speed=accel?.057:cast>1.91&&cast<2.2?.078:cast>1.15&&cast<1.4?.044:g.stop>0?.024:Math.min(.038,g.shake*.46)
     const f=g.finisher
     uniforms.origin.value.set(.5,.5)
     if(f){
       focus.copy(f.point).project(camera)
       uniforms.origin.value.set(T.MathUtils.clamp(.5+focus.x*.5,.26,.74),T.MathUtils.clamp(.5+focus.y*.5,.31,.69))
     }
     uniforms.manga.value=f?.special?1-T.MathUtils.smoothstep(f.elapsed,.108,.236):0
     uniforms.freeze.value=f&&!f.special?1-T.MathUtils.smoothstep(f.elapsed,.045,.184):0
     const accent=g.notice?.age??1
     uniforms.drama.value=f?1-T.MathUtils.smoothstep(f.elapsed,f.titleAt,f.titleAt+.81):
       s?.encore ? .69*(1-T.MathUtils.smoothstep(cast,1.2,2.52)) : .55*(1-T.MathUtils.smoothstep(accent,.03,.33))
     uniforms.accent.value.setHex(s?.color||0xffc206)
     const shutter=.07*(1-T.MathUtils.smoothstep(f ? f.elapsed-f.titleAt : 0,0,.18))
     uniforms.motion.value=f?.released ? shutter : f?.special ? .014 : speed
     uniforms.glow.value=.094+Math.min(.78,light*.67)
     renderer.setRenderTarget(image)
     if(f?.special&&f.elapsed<.122){
       // Isolate the actual fighter meshes for one high-contrast panel.
       // Keep the same camera, light and pose. No extra WebGL render pass.
       const background=scene.background
       scene.background=page
       for(const obj of scene.children){
         if(obj.isLight||obj.userData.fighter||!obj.visible)continue
         hidden.push(obj);obj.visible=false
       }
       try{renderer.render(scene,camera)}
       finally{
         for(const obj of hidden)obj.visible=true
         hidden.length=0;scene.background=background
       }
     }else renderer.render(scene,camera)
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
