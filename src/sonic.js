// D Double E's voice is emitted from the animated jaw. The pressure skin
// and the sharp ink lines share one moving axis and the same cast clock.
export function sonicWaves(T,root,fx){
  const {V,tau,UP,clamp,smooth,rnd,display,beam,orb,aura,ring,ribbon,spill,star,gold}=fx;
  const {cos,sin}=Math, aqua=[.02,1,.97],blue=[.045,.32,1],ice=[.62,.97,1];
  // Open-ended, tapered shell. Wind follows the circumference in long,
  // sharp strokes. Compression bands travel outwards along its length.
  const uniforms={span:{value:1},radius:{value:1},time:{value:0},power:{value:0}};
  const shell=new T.Mesh(new T.CylinderGeometry(1,1,1,56,24,true),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 coord;
      varying vec3 n,v;
      uniform float span,radius,time;
      void main(){
        coord=uv;
        float s=uv.y;
        float r=.059+s*radius*(1.+.043*sin(23.*s-time*39.));
        vec3 q=vec3(position.x*r,position.y*span,position.z*r);
        vec4 p=modelViewMatrix*vec4(q,1.);
        n=normalMatrix*vec3(normal.x,-radius/span,normal.z);
        v=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float time,power;
      varying vec2 coord;
      varying vec3 n,v;
      void main(){
        float y=coord.y;
        float twist=coord.x*6.283185+1.1*y-time*2.4;
        float streak=sin(15.*twist+1.4*sin(7.*twist)+sin(11.*y-time*27.));
        float band=cos(y*28.-41.*time+.4*sin(4.*twist));
        float rim=pow(max(0.,1.-abs(dot(normalize(v),normalize(n)))),2.);
        float flash=smoothstep(.84,.88,band+.135*streak);
        float heat=clamp(rim+.35*streak+.22*band+.7*flash,0.,1.);
        vec3 col=mix(vec3(.035,.12,.68),vec3(0.,.93,1.),smoothstep(.12,.29,heat));
        col=mix(col,vec3(.82,1.,1.),smoothstep(.91,.97,heat));
        float a=(.17+.41*heat+.14*flash)*power*(gl_FrontFacing?1.:.63);
        gl_FragColor=vec4(col,a*(1.-smoothstep(.94,1.,y)));
        ${display}
      }`
  }));
  shell.frustumCulled=false;shell.renderOrder=41;root.add(shell);
  const mouth=V(),target=V(),axis=V(),side=V(),vertical=V(),front=V(),hub=V(),p=V(),q=V(),radial=V();
  // Draw level bars on the perimeter of the pressure front, with a few
  // taller peaks for the consonants. Each bar expands radially.
  function spectrum(center,radius,t,gain,count){
    for(let i=0;i<count;i++){
      const d=tau*i/count+t*.75;
      const level=.06+.17*(.5+.5*sin(8*d-13*t))+.28*rnd(17*i)*(.5+.5*sin(5*d+23*t));
      radial.copy(side).multiplyScalar(cos(d)).addScaledVector(vertical,sin(d));
      p.copy(center).addScaledVector(radial,radius);
      q.copy(p).addScaledVector(radial,radius*level);
      const w=radius*.048;
      beam(p,q,i%5?aqua:gold,w,w*.55,gain,gain*.68);
    }
  }
  function vocal(t,second,range){
    const u=clamp((t-(second ? .72 : .12))/(second ? .46 : .47));
    if(u===0||u===1)return;
    const amp=second?1.23:1;
    const gain=smooth(u/.1)*(1-smooth((u-.61)/.39));
    // Meet the stagger beats at .48 and 1.06 even as the fighters step
    // apart. Ease the first pulse out of its close-up before it accelerates.
    const transit=second ? .34/.46 : .36/.47;
    const travel=age=>(range-.085)*age/transit*(second?1:.52+.48*age/transit);
    const dist=travel(u);
    const voice=second?gold:aqua;
    aura(mouth,aqua,.21*amp,gain*.37);
    for(let i=0;i<3;i++){
      const age=u-i*.195;
      if(age<=0)continue;
      const r=(.08+age*.77)*amp,fade=gain*smooth(age*14);
      hub.copy(mouth).addScaledVector(axis,.085+travel(age));
      ring(hub,r,i===1?ice:voice,i ? .045 : .103,fade,0,tau,side,vertical);
      if(!i){
        ring(hub,r*.87,blue,.074,fade*.85,0,tau,side,vertical);
        spectrum(hub,r*1.04,t,fade,44);
      }
      for(let j=0;j<2;j++)
        ribbon(hub,side,vertical,r*(1.09+i*.029),t*7+j*Math.PI+i,1.6,aqua,.18*r,fade,false);
    }
    for(let i=0;i<21;i++){
      const d=i*2.4,offset=(u+rnd(i)*.6)%1;
      const f=.77*offset*amp;
      p.copy(mouth).addScaledVector(axis,.13*u+offset*dist)
        .addScaledVector(side,cos(d)*f*u).addScaledVector(vertical,sin(d)*f*u);
      q.copy(mouth).lerp(p,.43);
      beam(q,p,i%3?aqua:voice,0,.041,0,gain*.74);
    }
  }
  function lowEnd(s,t){
    const amp=smooth(t*6)*(1-smooth((t-1.53)*1.71));
    if(!amp)return;
    hub.copy(s.a).addScaledVector(UP,.055);
    const radius=amp*(.95+.12*sin(t*17));
    ring(hub,radius,aqua,.08,amp);
    ring(hub,radius*.74,blue,.075,amp);
    for(let j=0;j<48;j++){
      const d=j*tau/48,r=radius*1.08;
      const h=.06+(.19+.26*rnd(j))*(1+cos(31*t+5*d))*.5;
      p.set(cos(d)*r,0,sin(d)*r).add(hub);
      q.copy(p).addScaledVector(UP,h*amp);
      beam(p,q,j%4?aqua:gold,.069,.05,amp,amp*.69);
    }
    if(hub.y<1)spill(hub,blue,2.35,.71*amp);
  }
  function blast(s,t,range){
    const u=clamp((t-1.25)/.7),age=clamp((t-1.95)/.7);
    // Two consonants compress the cone into a thin line before the
    // stressed syllable opens it out. Use the same clock as the captions.
    const throat=(at)=>smooth((t-at+.082)/.083)*(1-smooth((t-at)/.112));
    const stutter=throat(1.55)+throat(1.72);
    const gain=smooth(u*6)*(1-smooth((age-.12)/.68))*(1-.25*stutter);
    if(!gain)return;
    // Compress against a guard. Otherwise the wave passes through contact
    // as the victim is carried away and the cone opens out behind them.
    const impact=1-(1-age)**3;
    const span=range*(.04+.96*u)+(s.guard?0:impact*7.7);
    const radius=(s.guard ? .78 : .97)*(.16+u*.84)*(1-.45*stutter)+impact*(s.guard ? .18 : 1.23);
    front.copy(mouth).addScaledVector(axis,span);
    shell.visible=true;
    shell.position.copy(mouth).lerp(front,.5);
    shell.quaternion.setFromUnitVectors(UP,axis);
    uniforms.span.value=span;uniforms.radius.value=radius;
    uniforms.time.value=t;uniforms.power.value=gain*(.59+.37*impact);
    const lengthFactor=Math.min(1.9,Math.sqrt(span*.28));
    const strength=gain*Math.min(1,.3+.22*span);
    const beats=.82+.18*sin(47*t);
    aura(mouth,aqua,.28,gain*.59);orb(mouth,ice,.092,gain*.82);
    beam(mouth,front,blue,.15,1.7*radius,gain*.19,gain*.27);
    beam(mouth,front,aqua,.069,.5*radius,gain*.85,gain*.76);
    aura(front,aqua,1.6*radius,gain*.34);
    // Cadenced fronts fan out from the lips. Real planes preserve the
    // spacing and the changing elliptical silhouettes during the orbit.
    for(let j=0;j<5;j++){
      const k=(j/5+(t-1.25)*1.12)%1,r=.06+radius*k;
      hub.copy(mouth).lerp(front,k);
      const alpha=strength*smooth(k*12)*smooth((1-k)*6);
      ring(hub,r,j%3?aqua:gold,(.054+.13*k)*beats,alpha,0,tau,side,vertical);
      ring(hub,r*1.072,blue,.043+.059*k,alpha*.91,0,tau,side,vertical);
      for(let i=0;i<3;i++)ribbon(hub,side,vertical,r*1.12,i*tau/3+j*.74-5*t,1.36,ice,.12*r,alpha*.82,false);
    }
    ring(front,radius,aqua,Math.min(.21,.19*radius),gain,0,tau,side,vertical);
    ring(front,radius*.92,gold,Math.min(.083,.08*radius),gain,0,tau,side,vertical);
    spectrum(front,radius*1.023,t,gain,72);
    // A tight pair of opposing waveforms threads the core.
    for(let i=0;i<2;i++){
      for(let j=0;j<=70;j++){
        const k=j/70,r=.03+radius*k*.56,d=i*Math.PI+34*k-38*t;
        q.copy(mouth).lerp(front,k).addScaledVector(vertical,sin(d)*r).addScaledVector(side,cos(d)*r);
        if(j)beam(p,q,i?gold:ice,.044+.09*k,.044+.09*k,strength*.97);
        p.copy(q);
      }
    }
    for(let i=0;i<74;i++){
      const d=i*2.4,k=(rnd(i+11)+t*(.89+.37*rnd(i)))%1;
      const r=(.081+radius*k)*(1.02+.78*rnd(i+47));
      q.copy(mouth).lerp(front,k).addScaledVector(side,r*cos(d)).addScaledVector(vertical,r*sin(d));
      p.copy(q).lerp(mouth,.25+.39*rnd(i*7+31));
      const alpha=gain*sin(k*Math.PI);
      beam(p,q,i%7?aqua:gold,0,(.022+.093*rnd(i*3))*lengthFactor,0,alpha);
      if(i%8===0)star(q,ice,.16*lengthFactor,alpha);
    }
    if(mouth.y<3&&target.y<3)spill(hub.copy(mouth).lerp(front,.5),aqua,1.94,gain*.3,span*.79,Math.atan2(axis.x,axis.z));
  }
  function voice(s){
    if(s.mouth?.getWorldPosition)s.mouth.getWorldPosition(mouth);
    else mouth.copy(s.a).addScaledVector(UP,1.73).addScaledVector(s.dir,.23);
    target.copy(s.b).addScaledVector(UP,1.29);
    if(s.guard)target.addScaledVector(s.dir,-.29);
    axis.subVectors(target,mouth);
    const range=Math.max(.3,axis.length());
    if(axis.lengthSq()<.01)axis.copy(s.dir);
    axis.normalize();
    side.crossVectors(UP,axis);
    if(side.lengthSq()<.001)side.set(1,0,0);
    side.normalize();vertical.crossVectors(axis,side);
    lowEnd(s,s.t);
    vocal(s.t,false,range);
    vocal(s.t,true,range);
    blast(s,s.t,range);
    return target;
  }
  return {shell,voice};
}
