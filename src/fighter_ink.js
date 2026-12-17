// The same local deformation runs on both the cel surface and ink hull.
// flex.xy encode a spring channel and its weight, with fixed pins at zero.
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
const shading = `
  uniform float flash;
  varying vec3 shadeNormal,worldPos,rest;
  varying vec3 tint;
  varying vec2 gloss;
  uniform vec3 source,lightColour;
  uniform float intensity;
  uniform float blink,boost,clock;
  #ifdef FACE
    uniform sampler2D art;
    varying vec2 face;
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
      float eyeWindow=smoothstep(.009,.019,o.x)*(1.-smoothstep(.074,.089,o.x))*(1.-smoothstep(.013,.022,abs(o.y-.074)));
      vec2 uv=face;
      uv.y+=clamp(o.y-.074,-.007,.007)*blink*eyeWindow*8.;
      base=texture2D(art,uv,-.68).rgb;
      base=mix(base,vec3(.012,.006,.012),blink*eyeWindow*(1.-smoothstep(.0015,.003,abs(o.y-.066-o.x*.106))));
      #ifdef DOUBLE_E
        // Keep projected facial ink off the nape beneath the high fade.
        base=mix(tint,base,smoothstep(-.017,.006,rest.z));
      #endif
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
        base*=mix(1.,.55+1.15*noise,close);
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
    vec3 sun=normalize(vec3(-.49,.75,.43));
    float facing=max(0.,dot(n,view));
    float key=dot(n,sun)+.09*facing;
    float bounce=max(0.,-n.y);
    float textile=clamp(gloss.y,0.,1.);
    float shine=gloss.x;
    // An indigo shadow plane, warm hard sun, bounce from the pavement.
    vec3 light=mix(vec3(.23,.187,.36),vec3(.935,.846,.875),band(-.115,key));
    // Split the cool core shadow from the lighter bounce. Near-black
    // costumes keep a separate ink edge even against an unlit shop.
    light+=band(-.61,key)*vec3(.057,.065,.11);
    light+=band(.446,key)*vec3(.37,.32,.163);
    light+=band(.83,key)*vec3(.079,.054,.01);
    light+=vec3(.15,.068,.035)*bounce;
    vec3 rgb=base*light;
    // Controlled warm highlights and a cooler reverse key.
    float glow=dot(n,normalize(view+sun+vec3(.00001)));
    float bright=band(.90,glow)*.32+band(.979,glow)*.5+band(.992,glow)*.48;
    float side=band(.825,dot(n,normalize(view+vec3(.6,.4,-1.))));
    rgb+=(vec3(1.,.85,.66)*bright+vec3(.43,.51,.74)*side*.22)*shine;
    // Broad cool reflected light opposite the sun. Reserve the hard line
    // for the outside contour. Keep the flatter ink around lips and eyes.
    float back=dot(n,normalize(vec3(.74,.25,-.52)));
    vec3 rimCol=mix(vec3(.11,.345,.82),vec3(1.,.61,.209),band(.03,key));
    float edge=(1.-band(.29,facing))*.157+(1.-band(.139,facing))*.44;
    float cloth=clamp(textile+.28,.46,1.);
    rgb+=rimCol*edge*clamp(.68+n.y*.52,.18,1.)*cloth;
    rgb+=vec3(.023,.045,.112)*band(.46,back)*cloth*(1.-facing);
    rgb+=vec3(.022,.012,.006)*band(.78,n.y)*cloth;
    rgb+=vec3(.012,.016,.039)*max(0.,n.y)*(1.-facing);
    #ifdef FACE
      // A small cool catch light above the eye line keeps a strong silhouette
      // when the camera cuts to a backlit fighter.
      rgb+=vec3(.054,.029,.016)*band(.82,glow)*smoothstep(.081,.142,rest.y);
    #endif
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
    // Fine diagonal pen marks in shadow and a restrained thread texture.
    // Fade these above the pixel-frequency limit to avoid motion shimmer.
    vec2 uvHatch=vec2(rest.x+.76*rest.z,rest.y)*vec2(830.,1050.);
    float f=uvHatch.x+uvHatch.y;
    float amount=1.-smoothstep(.64,3.2,fwidth(f));
    float hatch=(1.-smoothstep(.47,.73,sin(f)))*amount;
    float weave=sin(uvHatch.x)*sin(uvHatch.y);
    rgb*=1.+textile*amount*weave*.091;
    rgb*=1.-hatch*(1.-band(-.07,key))*(.10+.115*textile);
    // The active strike is a world-space light, independent of the camera.
    vec3 delta=source-worldPos;
    float falloff=1./(.79+dot(delta,delta)*1.45);
    float facingStrike=dot(n,normalize(delta+vec3(.0001)));
    float strike=max(0.,facingStrike)*.56+band(.12,facingStrike)*.3+band(.84,facingStrike)*.41;
    float filament=(1.-band(.41,facing))*(.43+max(0.,facingStrike));
    rgb+=lightColour*intensity*falloff*((base+.24)*strike+filament+.066);
    // A live gold edge runs over seams and contours during Rail Charge.
    if(boost>0.){
      float sweep=pow(max(0.,cos(worldPos.y*11.-clock*13.)),9.);
      float metal=(1.-band(.32,facing))*.77+.16*sweep+.32*shine;
      rgb+=vec3(1.,.455,.022)*boost*(metal*(.55+.45*sweep)+.06);
      #ifdef FACE
        float eye=1.-smoothstep(.003,.012,abs(o.y-.068-o.x*.116));
        rgb+=boost*eye*vec3(1.,.71,.136)*smoothstep(.011,.024,o.x)*(1.-smoothstep(.053,.078,o.x));
      #endif
    }
    // Localise the hit flash. Retain the shadow on the far side so the
    // defender's turn remains legible through an entire string.
    float flashMask=min(1.,.19+.7*falloff+.21*max(facingStrike,0.));
    gl_FragColor=vec4(mix(rgb,vec3(1.,.88,.63),flash*flashMask),1.);
    #include <colorspace_fragment>
  }`;

// Damped local motion driven by measured travel, torso twist and attack timing.
export function fighterInk(T,id,root,chest){
  const V=()=>new T.Vector3(), swing=V(),flutter=V();
  const props={
    source:{value:V()}, lightColour:{value:new T.Color(0xffffff)}, intensity:{value:0},
    vocal:{value:0},blink:{value:0}, boost:{value:0}, flash:{value:0}, swing:{value:swing},flutter:{value:flutter},clock:{value:0}
  };
  function toon(texture,graphic=false){
    return new T.ShaderMaterial({
      uniforms:texture?{...props,art:{value:texture}}:props,
      defines:{...(texture?{FACE:1}:graphic?{JACKET:1,JAY:id===0?1:0}:{}),...(id===6?{DOUBLE_E:1}:{})},
      vertexShader:dynamics+`
        attribute vec3 color;
        varying vec3 shadeNormal,worldPos,rest;
        varying vec3 tint;
        varying vec2 gloss;
        #ifdef FACE
          varying vec2 face;
        #endif
        void main(){
          vec3 v=deform(position);
          vec4 world=modelMatrix*vec4(v,1.);
          worldPos=world.xyz;
          shadeNormal=normalize(mat3(modelMatrix)*normal);
          tint=color;
          rest=position;
          gloss=finish.zw;
          #ifdef FACE
            face=vec2(.5+position.x/.256,.5+(position.y-.078)/.256);
          #endif
          gl_Position=projectionMatrix*viewMatrix*world;
        }`,
      fragmentShader:shading
    });
  }
  const ink=new T.ShaderMaterial({
    side:T.BackSide,uniforms:props, vertexShader:dynamics+`
      attribute float inkWidth;
      varying float height;
      void main(){
        vec4 pt=modelViewMatrix*vec4(deform(position),1.);
        vec3 n=normalize(normalMatrix*normal);
        float pen=inkWidth*(1.25+clamp((-pt.z-2.)*.13,0.,.68));
        height=n.y;
        pt.xyz+=n*pen;
        gl_Position=projectionMatrix*pt;
      }`,
    fragmentShader:`
      varying float height;
      void main(){
        gl_FragColor=vec4(mix(vec3(.0016,.0014,.004),vec3(.006,.005,.013),height*.5+.5),1.);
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
  function setLight(posWorld,colourHex,intensity=0,boost=0){
    props.boost.value=boost;
    if(posWorld)props.source.value.copy(posWorld);
    props.intensity.value=posWorld?Math.max(0,Math.min(intensity,1)):0;
    if(colourHex!=null)props.lightColour.value.set(colourHex);
  }
  return {toon,ink,update,setLight,vocal:props.vocal,flash:props.flash};
}
