// The same local deformation runs on both the cel surface and ink hull.
// finish.xy encode a spring channel and its weight, with fixed pins at zero.
const dynamics = `
  attribute vec4 finish;
  uniform vec3 swing, flutter;
  uniform float clock,vocal;
  vec3 deform(vec3 v) {
    float kind=finish.x;
    float w=finish.y;
    if(w>0.){
      float phase=clock*6.1+v.x*11.+v.z*6.;
      if(kind<1.5){ // Neck chains and pendants
        v.x+=w*(swing.x*.064+.006*sin(phase));
        v.y+=w*(max(0.,swing.y)*.051+abs(swing.x)*.012);
        v.z+=w*(.002+.042*max(0.,swing.z)+.018*abs(swing.x));
      }else if(kind<2.5){ // Drawcords and tabs
        v+=w*(vec3(.06,.035,.075)*vec3(flutter.x,abs(flutter.y),max(0.,flutter.z))+
          vec3(.012*sin(phase),.003*cos(phase),.009+.008*cos(phase)));
      }else if(kind<3.5){ // Outer locks
        v+=w*(vec3(.029,.039,.045)*flutter+vec3(.005*sin(phase),.006*cos(phase),.005*cos(phase)));
      }else if(kind<4.5){ // Hood
        v+=w*vec3(.037*swing.x,.039*swing.y+.007*sin(phase),-.052*abs(swing.z));
      }else if(kind<5.5){ // Cloth tails
        v+=w*vec3(.07*flutter.x+.032*sin(phase),.06*abs(swing.z)-.036*flutter.y,.074*flutter.z+.026*cos(phase));
      }else if(kind<6.5){ // Loose bottom edge of the parka
        v+=w*w*vec3(.036*swing.x,.022*abs(flutter.z)+.012*sin(phase*1.5),.038*flutter.z);
      }else{ // Lower jaw, hinged below the ears
        v.y-=.034*vocal*w*smoothstep(-.06,.08,v.z);
        v.z-=.005*vocal*w;
      }
    }
    return v;
  }
`;
// The lit contour and the glints share a single key direction.
const sunlight = 'normalize(vec3(-.53,.74,.405))';
const shading = `
  uniform float flash;
  varying vec3 shadeNormal,worldPos,rest;
  varying vec3 tint;
  varying vec2 gloss;
  uniform vec3 source,lightColour;
  uniform float intensity;
  uniform float blink,boost,clock,venue;
  #ifdef FACE
    uniform sampler2D art;
    varying vec3 face;
  #endif
  float band(float level,float x){
    float soft=clamp(fwidth(x)*.48,.004,.039);
    return smoothstep(level-soft,level+soft,x);
  }
  float motif(vec2 p){
    float top=step(.213,p.y)*step(p.y,.34)*step(-.088,p.x-(p.y-.213)*.79)*step(p.x-(p.y-.213)*.79,-.022);
    float bottom=step(.119,p.y)*step(p.y,.25)*step(-.07+(p.y-.119)*.38,p.x)*step(p.x,-.07+(p.y-.119)*1.235);
    return max(top,bottom);
  }
  void main(){
    vec3 base=tint;
    #ifdef FACE
      vec2 o=vec2(abs(rest.x),rest.y);
      // Keep the art and animated eyes off the nape. The local normal
      // also excludes rear-facing points under a forward-projecting jaw.
      float front=smoothstep(.002,.032,rest.z)*smoothstep(0.,.17,face.z);
      #if ANGULAR_EYES
        float eyeLine=.074+(o.x-.044)*.30;
      #else
        float eyeLine=.073+(o.x-.044)*.115;
      #endif
      float lid=o.y-eyeLine;
      float eyeWindow=smoothstep(.011,.02,o.x)*(1.-smoothstep(.074,.088,o.x));
      vec3 portraitInk=texture2D(art,face.xy,-.51).rgb;
      if(blink>.001){
        // Lower the upper lid over the iris. Rescaling the artwork here
        // would drag the brow down and double the lashes on closed eyes.
        float span=(o.x-.047)/.035;
        float arch=max(0.,1.-span*span);
        float upper=mix(.015,-.001-.003*arch,blink);
        float lower=mix(-.014,-.001-.003*arch,blink);
        float border=.009+.004*arch;
        float socket=eyeWindow*(1.-smoothstep(border,border+.004,abs(lid)));
        float cover=smoothstep(-.001,.001,max(lid-upper,lower-lid));
        float crease=1.-smoothstep(.0012,.0026,abs(lid-upper));
        vec3 fold=mix(tint*vec3(.65,.53,.58),vec3(.011,.005,.011),crease);
        portraitInk=mix(portraitInk,fold,socket*max(cover,crease)*smoothstep(0.,.22,blink));
      }
      base=mix(tint,portraitInk,front);
    #endif
    #ifdef JACKET
      if(rest.z<-.082){
        float t=motif(rest.xy),r=motif(rest.xy-vec2(.013,0));
        #if JAY
          base=mix(base,vec3(1.,.71,.027),r);
          base=mix(base,vec3(.009,.01,.021),t);
        #else
          base=mix(base,vec3(1.,.02,.042),r);
          base=mix(base,vec3(1.),t);
        #endif
      }
    #endif
    #ifdef DOUBLE_E
      // The weave channel selects the tight curls, wave print or lenses.
      if(gloss.y>2.5){
        vec3 cell=fract(floor(rest*510.)*vec3(.1031,.1030,.0973));
        cell+=dot(cell,cell.yxz+33.33);
        float noise=fract((cell.x+cell.y)*cell.z);
        float close=1.-smoothstep(.002,.006,length(fwidth(rest)));
        base*=mix(1.,.77+.53*noise,close);
      }else if(gloss.y>1.5){
        vec2 p=vec2(rest.x+.57*rest.z,rest.y-.31*rest.z);
        float ripple=sin(44.*p.x+21.*p.y)+.55*sin(78.*p.x-16.*p.y);
        float stripe=53.*p.y+1.95*ripple;
        float wave=sin(stripe);
        float breaks=sin(24.*p.x-27.*p.y+.78*ripple);
        base=mix(base,vec3(.009,.056,.27),band(.13,wave)*band(-.76,breaks));
        base=mix(base,vec3(.005,.40,.46),band(.78,wave)*band(-.21,breaks));
        base=mix(base,vec3(.009,.16,.24),band(.87,sin(stripe+.93))*band(.56,breaks));
        base*=1.-.72*band(.6,cos(93.*p.x-2.31*ripple)*cos(stripe*1.64));
      }
    #endif
    vec3 n=normalize(shadeNormal+vec3(.00001));
    vec3 view=normalize(cameraPosition-worldPos);
    vec3 sun=${sunlight};
    float facing=max(0.,dot(n,view));
    float key=dot(n,sun)+.065*facing;
    float textile=smoothstep(.30,.81,gloss.y);
    float shine=gloss.x;
    // Skin, including ears, fingers and the pieces of the nose, shares
    // the face palette. Keep jewellery on its own reflection ramp.
    float skin=(1.-smoothstep(.02,.075,abs(gloss.y-.15)))*(1.-smoothstep(.02,.11,shine));
    float metal=smoothstep(.06,.46,shine);
    float peak=max(base.r,max(base.g,base.b));
    float pigment=smoothstep(.012,.145,peak);
    float reflectance=1.;
    #ifdef FACE
      // Put the entire painted expression in the same light family. The
      // moving terminator still describes the temples, jaw and neck.
      float portrait=front*(1.-smoothstep(.076,.116,o.x));
      key=mix(key,.19+.51*key,portrait);
      reflectance=mix(1.,smoothstep(.02,.17,peak),front);
    #endif
    // Large, unbroken shadow shapes, with a blue-violet core and warmer
    // bounce on the underside. The roll into sunlight is a separate cel.
    float umbra=band(-.57,key);
    float lit=band(.025,key);
    float sunlit=band(.49,key);
    float crown=band(.887,key);
    vec3 plane=mix(vec3(.162,.143,.276),vec3(.326,.286,.471),umbra);
    plane=mix(plane,vec3(.882,.831,.927),lit);
    plane=mix(plane,vec3(1.26,1.142,1.058),sunlit);
    plane+=crown*vec3(.108,.093,.04);
    vec3 warmth=mix(vec3(.414,.304,.448),vec3(.59,.46,.536),umbra);
    warmth=mix(warmth,vec3(1.078,.991,.972),lit);
    warmth=mix(warmth,vec3(1.34,1.215,1.05),sunlit);
    vec3 rgb=base*mix(plane,warmth,skin);
    float bounce=band(.35,-n.y)*(1.-lit);
    rgb+=bounce*(base*vec3(.146,.056,.025)+vec3(.008,.003,.005)*textile);
    // Broad facets on dark fabric, narrower highlights on polished trim.
    // Tint the reflected light to keep the brightest areas in colour.
    float glow=dot(n,normalize(view+sun+vec3(.00001)));
    float broad=band(.80,glow);
    float bright=band(.935,glow);
    float glint=band(.985,glow);
    vec3 gleam=mix(vec3(.5,.68,1.),vec3(1.,.79,.58),pigment);
    float nylon=smoothstep(.014,.027,shine)*textile;
    rgb+=gleam*textile*(sunlit*.01+crown*.022+nylon*(broad*.028+bright*.032));
    rgb+=vec3(1.,.77,.56)*shine*(broad*.16+bright*.39+glint*.66)*reflectance*(1.-textile);
    rgb+=vec3(.18,.395,.89)*metal*band(.67,dot(n,normalize(view+vec3(.6,.4,-1.))));
    // Broken rim lights from opposite directions catch cheek, hair and
    // shoulders. Leave gaps on the underside to make the black ink read.
    float back=dot(n,normalize(vec3(.78,.36,-.55)));
    float reflected=band(.38,back);
    float exposed=band(.08,key);
    float edge=1.-band(.32,facing);
    float thread=1.-band(.127,facing);
    float sky=clamp(.63+n.y*.69,.0,1.);
    float contour=mix(1.,.55,skin)*sky;
    vec3 amber=vec3(1.,.61,.246);
    vec3 blue=vec3(.154,.52,1.);
    // Reflect sunset, neon and stage lights on the shaded rim. Preserve
    // the inked eyes and skin tones at centre, even in the dark venues.
    if(venue>.5){
      vec3 fill=vec3(1.06,.87,.78);
      amber=vec3(1.45,.48,.12);
      blue=vec3(.49,.31,1.);
      if(venue>1.5){
        fill=vec3(.75,.79,.98);
        amber=vec3(.055,1.11,1.48);
        blue=vec3(1.35,.12,.64);
      }
      if(venue>2.5){
        fill=vec3(.97,.75,.95);
        amber=vec3(1.47,.64,.13);
        blue=vec3(.66,.13,1.54);
      }
      rgb*=mix(fill,vec3(1.),skin*.52);
      rgb+=mix(blue,amber,exposed)*(.03+.08*reflected)*contour*reflectance;
    }
    rgb+=mix(blue,amber,exposed)*contour*(edge*.19+thread*.46)
         *(.28+.72*max(exposed,reflected));
    rgb+=blue*contour*reflected*(1.-band(.59,facing))*.114;

    #ifdef DOUBLE_E
      if(gloss.y<-.5){
        // Sky, pavement and a sharp catchlight sweep across the mirror lenses.
        vec3 r=reflect(-view,n);
        float horizon=band(-.11,r.y);
        rgb=mix(vec3(.008,.016,.04),vec3(.016,.14,.23),horizon);
        rgb+=vec3(.24,.63,.83)*band(.45,r.y);
        float streak=fract(r.x*.81-r.y*.35+.07);
        rgb+=vec3(.51,.84,1.)*(.7*band(.91,streak)+.5*band(.975,streak));
        rgb+=vec3(.16,.35,.48)*(1.-band(.016,abs(streak-.84)));
      }
    #endif
    // Active strikes relight local colour. Keep the strong additive
    // filament on the silhouette, away from the painted facial details.
    vec3 delta=source-worldPos;
    float falloff=1./(.79+dot(delta,delta)*1.45);
    float facingStrike=dot(n,normalize(delta+vec3(.0001)));
    float strike=band(.12,facingStrike)*.56+band(.84,facingStrike)*.45;
    float filament=(edge*.34+thread*.39)*(.39+max(0.,facingStrike));
    float reflection=mix(.047,.03,skin)*reflectance;
    rgb+=lightColour*intensity*falloff*((base*1.08+reflection)*strike+filament+.009*reflectance);
    // A live gold edge runs over seams and contours during Rail Charge.
    if(boost>0.){
      float sweep=pow(max(0.,cos(worldPos.y*11.-clock*13.)),9.);
      float gold=edge*.56+thread*.33+reflectance*(.114*sweep+.29*shine);
      rgb+=vec3(1.,.455,.022)*boost*(gold*(.55+.45*sweep)+.021*reflectance);
      #ifdef FACE
        float eye=1.-smoothstep(.003,.011,abs(lid));
        rgb+=boost*eye*vec3(1.,.71,.136)*eyeWindow*front*(1.-blink);
      #endif
    }
    // A soft shoulder above mid-grey leaves room in the sRGB render
    // target for the hit flash and the film pass, even on white fabrics.
    vec3 excess=max(rgb-.61,vec3(0.));
    rgb=min(rgb,vec3(.61))+.39*excess/(.39+excess);
    float flashMask=min(1.,.19+.7*falloff+.21*max(facingStrike,0.));
    flashMask*=mix(.15,.8,pigment)*(.39+.61*reflectance);
    gl_FragColor=vec4(mix(rgb,vec3(1.,.88,.63),flash*flashMask),1.);
    #include <colorspace_fragment>
  }`;

// Damped local motion driven by measured travel, torso twist and attack timing.
export function fighterInk(T,id,root,chest){
  const V=()=>new T.Vector3(), swing=V(),flutter=V();
  const props={
    venue:{value:0}, source:{value:V()}, lightColour:{value:new T.Color(0xffffff)}, intensity:{value:0},
    vocal:{value:0},blink:{value:0}, boost:{value:0}, flash:{value:0}, swing:{value:swing},flutter:{value:flutter},clock:{value:0}
  };
  function toon(texture,graphic=false){
    const defines=texture?{FACE:1,ANGULAR_EYES:id<2?1:0}:graphic?{JACKET:1,JAY:id===0?1:0}:{};
    if(id===6)defines.DOUBLE_E=1;
    return new T.ShaderMaterial({
      uniforms:texture?{...props,art:{value:texture}}:props,
      defines,
      vertexShader:dynamics+`
        attribute vec3 color;
        varying vec3 shadeNormal,worldPos,rest;
        varying vec3 tint;
        varying vec2 gloss;
        #ifdef FACE
          varying vec3 face;
        #endif
        void main(){
          vec3 v=deform(position);
          vec4 world=modelMatrix*vec4(v,1.);
          worldPos=world.xyz;
          // Use the normal transform for stretched sleeves and limbs.
          shadeNormal=normalize((normalMatrix*normal)*mat3(viewMatrix));
          tint=color;
          rest=position;
          gloss=finish.zw;
          #ifdef FACE
            face=vec3(.5+position.x/.256,.5+(position.y-.078)/.256,normal.z);
          #endif
          gl_Position=projectionMatrix*viewMatrix*world;
        }`,
      fragmentShader:shading
    });
  }
  const ink=new T.ShaderMaterial({
    side:T.BackSide,uniforms:props, vertexShader:dynamics+`
      attribute float inkWidth;
      varying float exposure;
      void main(){
        vec4 pt=modelViewMatrix*vec4(deform(position),1.);
        vec3 n=normalize(normalMatrix*normal);
        // Taper the pen towards the lamp and keep the weight under
        // chins and cuffs. The same mask follows each joint in motion.
        vec3 worldNormal=n*mat3(viewMatrix);
        exposure=dot(worldNormal,${sunlight});
        float taper=1.21-.46*smoothstep(-.55,.87,exposure);
        float detail=mix(.78,1.,smoothstep(.0013,.004,inkWidth));
        float pen=inkWidth*detail*taper*(1.25+clamp((-pt.z-1.45)*.215,0.,1.04));
        pt.xyz+=n*pen;
        gl_Position=projectionMatrix*pt;
      }`,
    fragmentShader:`
      varying float exposure;
      void main(){
        gl_FragColor=vec4(mix(vec3(.001,.00055,.0032),vec3(.009,.0035,.012),exposure*.5+.5),1.);
        #include <colorspace_fragment>
      }`
  });
  const last=V(),vel=V(),fast=V(),target=V(),next=V(),diff=V();
  let previousTime=-1,turn=0,tilt=0;
  const clamp=(v,r=1)=>Math.min(r,Math.max(-r,v));
  function step(x,v,t,dt,speed,drag){
    v.addScaledVector(diff.copy(t).sub(x),speed*dt);
    v.multiplyScalar(Math.exp(-dt*drag));
    x.addScaledVector(v,dt).clampScalar(-1,1);
  }
  function update(action,phase=0,time=0){
    const dt=time-previousTime;
    props.clock.value=time;
    if(dt===0)return;
    const cycle=(time+id*.937)%3.96;
    props.blink.value=action==='down'?Math.min(phase*2,1):action==='hit'?Math.max(0,.78-phase*2):Math.max(0,1-Math.abs(cycle-3.8)*14);
    if(previousTime<0||dt<0||dt>.22||root.position.distanceToSquared(last)>3){
      swing.set(0,0,0);flutter.set(0,0,0);fast.set(0,0,0);vel.set(0,0,0);
    }else{
      const yaw=root.rotation.y;
      diff.copy(root.position).sub(last).multiplyScalar(1/dt);
      const f=diff.x*Math.sin(yaw)+diff.z*Math.cos(yaw),s=diff.x*Math.cos(yaw)-diff.z*Math.sin(yaw);
      const twist=(chest.rotation.y-turn)/dt, nod=(chest.rotation.x-tilt)/dt;
      const hit=action==='hit'?Math.max(0,1-phase*2):0;
      target.set(clamp(-s*.103-twist*.074),clamp(-diff.y*.076+hit*.59),clamp(-f*.11+nod*.08+hit*.83));
      next.copy(target).multiplyScalar(1.36);
      if(action==='run'){next.x+=.237*Math.sin(time*14.6);next.y+=.17*Math.cos(time*29.2)}
      let count=Math.ceil(dt*120),h=dt/count;
      for(let i=0;i<count;i++){
        step(swing,vel,target,h,175,11);
        step(flutter,fast,next,h,360,12);
      }
    }
    previousTime=time;turn=chest.rotation.y;tilt=chest.rotation.x;
    last.copy(root.position);
  }
  function setLight(posWorld,colourHex,intensity=0,boost=0,venue=0){
    props.venue.value=venue;
    props.boost.value=boost;
    if(posWorld)props.source.value.copy(posWorld);
    props.intensity.value=posWorld?Math.max(0,Math.min(intensity,1)):0;
    if(colourHex!=null)props.lightColour.value.set(colourHex);
  }
  return {toon,ink,update,setLight,vocal:props.vocal,flash:props.flash};
}
