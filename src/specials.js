import {styles} from './combos.js'
import {sonicWaves} from './sonic.js'
// World-space energy effects. One streamed batch for all streaks, arcs and flares.
// Colours are authored in sRGB and converted on output for the bloom pass.
export function createSpecials(T,scene) {
  const V=(x,y,z)=>new T.Vector3(x,y,z), tau=Math.PI*2, cos=Math.cos,sin=Math.sin,
    clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},
    rnd=i=>{let q=sin(i*17.394+1.241)*47428.71;return q-Math.floor(q)};
  const root=new T.Group(); scene.add(root);root.visible=false;
  const rose=[1,.015,.54], cyan=[0,.85,1], gold=[1,.76,.012],orange=[1,.235,.012], snow=[1,.965,.74];
  const display=`
    gl_FragColor=sRGBTransferEOTF(clamp(gl_FragColor,0.,1.));
    #include <colorspace_fragment>
  `;
  const geom=new T.BufferGeometry(), mat=new T.ShaderMaterial({
    uniforms:{rival:{value:new T.Vector4(0,0,0,0)}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec3 tangent3;
      attribute vec4 tint;
      attribute vec3 offset;
      varying vec4 ink;
      varying vec2 dist;
      varying float soft;
      uniform vec4 rival;
      varying vec3 toRival;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 d=mat3(modelViewMatrix)*tangent3;
        vec2 side=normalize(vec2(d.y,-d.x)*p.z-p.yx*vec2(d.z,-d.z)+vec2(0.00001));
        soft=step(1.5,abs(offset.y));
        dist=vec2(offset.x,offset.y/(1.+soft));ink=tint;
        if(offset.y==0.)p.xy+=side*sign(offset.z)*max(abs(offset.z),-p.z*.00245);
        else p.xy+=offset.z*dist;
        vec3 centre=(viewMatrix*vec4(rival.xyz,1.)).xyz;
        toRival=vec3(p.xy*centre.z-centre.xy*p.z,p.z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec4 ink; varying vec2 dist; varying float soft;
      uniform vec4 rival;
      varying vec3 toRival;
      void main(){
        float d=length(dist);
        float aa=clamp(.43*fwidth(d),.032,.32);
        float core=1.-smoothstep(.107-aa,.107+aa,d);
        float body=1.-smoothstep(.224-aa,.224+aa,d);
        vec3 col=mix(ink.rgb,vec3(1.),core*.95);
        float glow=(1.-smoothstep(.045,1.,d));
        gl_FragColor=vec4(mix(col,ink.rgb,soft),ink.a*mix(max(body,.66*glow*glow),glow*glow,soft));
        if(rival.w>0.){
          float r=length(toRival.xy)/max(.01,abs(toRival.z));
          gl_FragColor.a*=1.-rival.w*(1.-smoothstep(.38,1.,r));
        }
        #ifdef XRAY
          gl_FragColor.a*=.62;
        #endif
        ${display}
      }`});
  const N=3584, ix=new Uint16Array(N*6);
  for(let i=0;i<N;i++){let j=i*4;ix.set([j,j+1,j+2,j+1,j+3,j+2],i*6)}
  const data=new T.InterleavedBuffer(new Float32Array(N*4*13),13).setUsage(T.DynamicDrawUsage);
  geom.setIndex(new T.BufferAttribute(ix,1));
  for(let [name,size,start] of [['position',3,0],['tangent3',3,3],['offset',3,6],['tint',4,9]])
    geom.setAttribute(name,new T.InterleavedBufferAttribute(data,size,start));
  const batch=new T.Mesh(geom,mat); batch.frustumCulled=false;batch.renderOrder=44;root.add(batch);
  // Visible energy imprints across rooftops and occluding structures.
  const xrayMat=mat.clone();xrayMat.defines={XRAY:1};xrayMat.depthFunc=T.GreaterDepth;
  const xray=new T.Mesh(geom,xrayMat);xray.frustumCulled=false;xray.renderOrder=43;root.add(xray);
  let index=0;
  function vertex(p,dx,dy,dz,x,y,w,c,a){
    let ar=data.array;
    ar[index++]=p.x;ar[index++]=p.y;ar[index++]=p.z;
    ar[index++]=dx;ar[index++]=dy;ar[index++]=dz;
    ar[index++]=x;ar[index++]=y;ar[index++]=w;
    ar[index++]=c[0];ar[index++]=c[1];ar[index++]=c[2];ar[index++]=a;
  }
  function beam(p,q,c,w,end=w,alpha=1,fade=alpha){
    let dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z;
    vertex(p,dx,dy,dz,-1,0,-w,c,alpha);vertex(p,dx,dy,dz,1,0,w,c,alpha);
    vertex(q,dx,dy,dz,-1,0,-end,c,fade);vertex(q,dx,dy,dz,1,0,end,c,fade);
  }
  function orb(p,c,w,a=1){
    vertex(p,0,0,0,-1,-1,w,c,a);vertex(p,0,0,0,1,-1,w,c,a);
    vertex(p,0,0,0,-1,1,w,c,a);vertex(p,0,0,0,1,1,w,c,a);
  }
  function aura(p,c,w,a=1){
    vertex(p,0,0,0,-1,-2,w,c,a);vertex(p,0,0,0,1,-2,w,c,a);
    vertex(p,0,0,0,-1,2,w,c,a);vertex(p,0,0,0,1,2,w,c,a);
  }
  const UP=V(0,1,0),X=V(1,0,0),Z=V(0,0,1);
  function ring(p,r,c,w,a=1,ang=0,arc=tau,x=X,z=Z){
    if(r<=0||a<=0)return;
    let last=V(),next=V(),tangent=V(),prev=V(),count=Math.ceil(10*arc);
    for(let i=0;i<=count;i++){
      let u=i/count,d=u*arc+ang;
      next.copy(p).addScaledVector(x,r*cos(d)).addScaledVector(z,r*sin(d));
      tangent.copy(z).multiplyScalar(cos(d)).addScaledVector(x,-sin(d));
      if(i){
        vertex(last,prev.x,prev.y,prev.z,-1,0,-w,c,a);
        vertex(last,prev.x,prev.y,prev.z,1,0,w,c,a);
        vertex(next,tangent.x,tangent.y,tangent.z,-1,0,-w,c,a);
        vertex(next,tangent.x,tangent.y,tangent.z,1,0,w,c,a);
      }
      last.copy(next);prev.copy(tangent);
    }
  }
  function bolt(p,q,c,w,n,k,chaos=.18){
    let last=p;
    for(let j=1;j<=n;j++){
      let m=j/n,b=j*19.7+k,q1=q;
      if(j<n)q1=p.clone().lerp(q,m).addScaledVector(V(rnd(b)-.5,rnd(b+1)-.5,rnd(b+2)-.5),chaos*2);
      beam(last,q1,c,w*(1-m)+.022,w*(1-m)+.014,1);last=q1;
    }
  }
  function star(p,c,w,alpha=1){
    orb(p,c,.53*w,alpha);
    for(let k=0;k<4;k++){
      let d=k*tau*.25+.29;
      beam(p,p.clone().addScaledVector(X,cos(d)*w*.86).addScaledVector(UP,sin(d)*w),c,.147*w,0,alpha,0);
    }
  }
  // Elliptical pools of reflected light under the actors and along beam paths.
  const sheen=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec3 tint;
      varying vec2 xy;
      void main(){
        tint=instanceColor; xy=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 tint; varying vec2 xy;
      void main(){
        float d=dot(xy,xy);
        float v=max(0.,1.-d);
        vec3 light=tint*v*v*v;
        gl_FragColor=vec4(light,1.);
        #include <colorspace_fragment>
      }`
  }),22);
  const surface=new T.Object3D(),shine=new T.Color();
  sheen.frustumCulled=false;sheen.renderOrder=38;sheen.setColorAt(0,shine);root.add(sheen);
  function spill(p,c,r,alpha=.67,along=r,yaw=0){
    if(alpha<=0||r<=0||sheen.count>=22)return;
    surface.position.set(p.x,.014,p.z);surface.rotation.set(-Math.PI/2,yaw,0,'YXZ');
    surface.scale.set(r,along,1);surface.updateMatrix();
    sheen.setMatrixAt(sheen.count,surface.matrix);
    sheen.setColorAt(sheen.count++,shine.fromArray(c).convertSRGBToLinear().multiplyScalar(alpha));
  }
  // A faceted stone with hot Voronoi seams. Distort in local space so the
  // fissures stay on the spinning meteor through the close-up.
  const lava=new T.IcosahedronGeometry(1,5),points=lava.getAttribute('position'), tmp=V();
  for(let i=0;i<points.count;i++){
    tmp.fromBufferAttribute(points,i);
    tmp.multiplyScalar(1+.051*sin(tmp.x*8)*cos(tmp.y*9+tmp.z*6)+.044*sin(tmp.z*11+tmp.x*7));
    points.setXYZ(i,tmp.x,tmp.y,tmp.z);
  }
  lava.computeVertexNormals();
  const cells=Array.from({length:42},(_,i)=>{
    let y=1-2*(i+.5)/42, r=Math.sqrt(1-y*y),a=2.39996*i+.3*rnd(i);
    return V(r*cos(a),y,r*sin(a));
  });
  const ball=new T.Mesh(lava,new T.ShaderMaterial({
    uniforms:{cells:{value:cells},time:{value:0}},
    vertexShader:`
      varying vec3 q,n,v;
      void main(){
        q=position;
        n=normalMatrix*normal;
        vec4 p=modelViewMatrix*vec4(position,1.);
        v=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 q,n,v;
      uniform vec3 cells[42]; uniform float time;
      void main(){
        vec3 p=normalize(q+.046*sin(11.*q.zxy+3.*q.xyz)+.012*cos(27.*q.zyx));
        float f=-2.,g=-2.;
        for(int i=0;i<42;i++){
          float d=dot(p,cells[i]); g=max(g,min(d,f));f=max(d,f);
        }
        float d=(f-g)*6.6;
        vec3 N=normalize(n); float light=dot(N,vec3(-.55,.77,.27));
        vec3 col=mix(vec3(.15,.038,.106),vec3(.55,.105,.068),.33+light*.46+.18*step(0.,light));
        float rim=pow(1.-max(0.,dot(normalize(v),N)),2.6);
        col+=vec3(1.7,.317,.019)*exp(-d*7.)+vec3(2.,1.,.1)*rim;
        float m=.044+.014*sin(time*28.+17.*p.y);
        col=mix(col,vec3(1.,.61,.018),1.-smoothstep(m,m+.014,d));
        col=mix(col,vec3(1.,1.,.65),1.-smoothstep(.011,.029,d));
        gl_FragColor=vec4(col,1.);
        ${display}
      }`
  })); root.add(ball);
  const shock=new T.Mesh(new T.SphereGeometry(1,48,24),new T.ShaderMaterial({
    uniforms:{col:{value:V()},age:{value:0}},
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 n,v,p;
      void main(){
        n=normalMatrix*normal;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        v=-pos.xyz;p=position;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`
      varying vec3 n,v,p;
      uniform vec3 col; uniform float age;
      void main(){
        float rim=1.-max(0.,dot(normalize(n),normalize(v)));
        float band=fract(4.*p.y+age*3.+.045*sin(9.*p.z+3.*p.x));
        float r=pow(rim,3.);
        float a=(.3+.42*step(.92,band)+r*2.1+(.76-age))*(1.-smoothstep(.2,1.,age));
        vec3 w=mix(col,vec3(1.),max(r*1.6,1.-age*5.)+.19*step(.92,band));
        gl_FragColor=vec4(w,a);
        ${display}
      }`
  }));shock.renderOrder=42;root.add(shock);

  // Tileable turbulent noise drives the cel-shaded exhaust and rolling flame front.
  const noiseSize=128,noise=new Uint8Array(noiseSize**2);
  function octave(x,y,n){
    let a=x*n,b=y*n,i=Math.floor(a),j=Math.floor(b),u=smooth(a-i),v=smooth(b-j);
    let q=(i,j)=>rnd((i%n)+(j%n)*n+n*77);
    return (1-u)*((1-v)*q(i,j)+v*q(i,j+1))+u*((1-v)*q(i+1,j)+v*q(i+1,j+1));
  }
  for(let i=0;i<noise.length;i++){
    let x=i%noiseSize/noiseSize,y=Math.floor(i/noiseSize)/noiseSize;
    noise[i]=255*(octave(x,y,5)*.51+octave(x,y,10)*.28+octave(x,y,20)*.14+octave(x,y,40)*.07);
  }
  const turbulence=new T.DataTexture(noise,noiseSize,noiseSize,T.RedFormat);
  turbulence.magFilter=turbulence.minFilter=T.LinearFilter;
  turbulence.wrapS=turbulence.wrapT=T.RepeatWrapping;turbulence.needsUpdate=true;
  function plume(geo,tail,order){
    const m=new T.Mesh(geo,new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      defines:tail?{TAIL:1}:{},
      uniforms:{noise:{value:turbulence},age:{value:0},power:{value:1}},
      vertexShader:`
        varying vec2 coords;
        varying vec3 normalView,eye;
        void main(){
          coords=uv;
          vec4 p=modelViewMatrix*vec4(position,1.);
          normalView=normalMatrix*normal;eye=-p.xyz;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec2 coords;
        varying vec3 normalView,eye;
        uniform float age,power;
        uniform sampler2D noise;
        void main(){
          float rim=1.-clamp(dot(normalize(normalView),normalize(eye)),0.,1.);
          vec2 p=coords*vec2(7.,1.6)-vec2(age*.38,age*2.84);
          float f=texture2D(noise,p).r*.72+texture2D(noise,p*vec2(2.,1.3)-vec2(.13,age*.86)).r*.28;
          #ifdef TAIL
            float fire=1.27*f+.31-coords.y*.78+.13*rim;
            float a=smoothstep(.15,.48,fire)*smoothstep(0.,.07,coords.y)*(1.-smoothstep(.42,1.,coords.y));
          #else
            float y=coords.y;
            float line=sin(31.*y-age*17.+f*6.);
            float fire=1.49*f+.33-y*.32+.43*rim-.51*age+.12*line;
            float a=smoothstep(.02,.39,fire)*(.89+.12*rim);
            fire+=.46*pow(rim,3.);
          #endif
          vec3 c=mix(vec3(.72,.055,.075),vec3(1.,.25,.015),smoothstep(.18,.35,fire));
          c=mix(c,vec3(1.,.57,.016),smoothstep(.52,.58,fire));
          c=mix(c,vec3(1.,.925,.28),smoothstep(.69,.745,fire));
          c=mix(c,vec3(1.,1.,.89),smoothstep(.88,.93,fire));
          gl_FragColor=vec4(c,a*power);
          ${display}
        }`
    }));
    m.renderOrder=order;root.add(m);return m;
  }
  const exhaust=plume(new T.CylinderGeometry(.24,2.23,12,40,2,true),true,40);
  const inferno=plume(new T.SphereGeometry(1,48,22,0,tau,0,Math.PI/2),false,41);
  // A low expanding ring of backlit smoke rolls out from the impact point.
  const smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{age:{value:0}},
    vertexShader:`
      varying vec3 n,v,q;
      void main(){
        vec4 pos=modelViewMatrix*instanceMatrix*vec4(position,1.);
        v=-pos.xyz;n=normalMatrix*mat3(instanceMatrix)*normal;q=position;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`
      varying vec3 n,v,q; uniform float age;
      void main(){
        float rim=1.-clamp(dot(normalize(n),normalize(v)),0.,1.);
        float f=.41*rim-.23*q.y+.16*abs(q.x)+.82-age;
        vec3 c=mix(vec3(.16,.095,.17),vec3(.51,.22,.21),smoothstep(.11,.19,f));
        c=mix(c,vec3(.9,.4,.14),smoothstep(.58,.61,f));
        c=mix(c,vec3(1.,.88,.36),smoothstep(.84,.86,f));
        gl_FragColor=vec4(c,.91*(1.-smoothstep(.57,.99,age)));
        ${display}
      }`
  }),52);
  smoke.frustumCulled=false;smoke.renderOrder=40;root.add(smoke);
  const smokePart=new T.Object3D();
  function firestorm(p,u,r){
    let fade=1-smooth((u-.45)/.5),bloom=.2+.8*(1-(1-r)**1.4);
    inferno.visible=true;inferno.position.copy(p);inferno.scale.set(8.25*bloom,7.7*bloom,8.25*bloom);
    inferno.material.uniforms.age.value=u;inferno.material.uniforms.power.value=fade;
    smoke.visible=u>.05;smoke.material.uniforms.age.value=u;
    for(let j=0;j<smoke.count;j++){
      let d=j*2.399,seed=rnd(j*11),a=smooth((u-.05-.07*seed)*4);
      let rad=(5.9+2.84*rnd(j+33))*bloom+u;
      let size=(.78+.84*seed)*a*(1.19-.3*u);
      smokePart.position.copy(p).add(V(cos(d)*rad,.16+u*(.53+1.86*rnd(j+3)),sin(d)*rad));
      smokePart.scale.set(size*1.27,size*(.71+u*.42),size);
      smokePart.rotation.set(u*.43*cos(d),d+u,u*.43*sin(d));smokePart.updateMatrix();
      smoke.setMatrixAt(j,smokePart.matrix);
    }
    smoke.instanceMatrix.needsUpdate=true;
    for(let j=0;j<81;j++){
      let d=j*2.399,rad=(5.5+3.31*rnd(j+33))*bloom,top=(.55+rnd(j+19)*4.7)*Math.sin((u+.05)*2.82);
      let start=p.clone().add(V(cos(d)*rad,.03,sin(d)*rad));
      let ramp=V(cos(d)*.3,1,sin(d)*.3),end=start.clone().addScaledVector(ramp,top);
      beam(start,end,j%3?orange:gold,.19+.84*rnd(j*9),0,fade*.86,0);
      if(j%3===0)orb(end,gold,.23*fade,fade);
    }
    for(let j=0;j<3;j++){
      let v=smooth((u-j*.082)*1.64),q=p.clone().addScaledVector(UP,v*(2.1+j));
      ring(q,(2.8+7.7*v),j===1?orange:gold,.32,fade*.78);
    }
    spill(p,orange,16*bloom,fade);
  }

  function charge(a,dir,t,c,h,s){
    let grow=smooth(t/.24),r=(1.18+.04*sin(13*t))*grow;
    let p=a.clone().addScaledVector(UP,.049);
    let ac=s.color==null?h:[(s.color>>16&255)/255,(s.color>>8&255)/255,(s.color&255)/255];
    ring(p,r,c,.101);ring(p,r*.788,c,.052);ring(p,r*.49,ac,.031,.88);
    for(let j=0;j<48;j++){
      let d=j*tau/48+t,tick=j%6===0,q=V(cos(d),0,sin(d));
      beam(p.clone().addScaledVector(q,r*.834),p.clone().addScaledVector(q,r*(tick?1.023:.95)),tick?h:c,tick?.094:.043);
    }
    for(let j=0;j<6;j++)ring(p,r*1.055,h,.04,.85,j*tau/6-t,.79);
    spill(p,c,2.68*grow,grow*.68);aura(p,c,r*1.73,.34);
    ring(p,r*1.32,h,.086,grow*.76);
    for(let j=0;j<47;j++){
      let k=j*73,d=rnd(k)*tau,rr=.58+rnd(k+5)*.98;
      if(cos(d)*dir.x+sin(d)*dir.z>.79)continue;
      let f=(rnd(k+1)+t*(.72+rnd(k+2)))%1;
      let v=p.clone().add(V(cos(d)*rr,f*3.05,sin(d)*rr));
      let width=(.022+.06*rnd(k+4))*grow;
      let end=v.clone().addScaledVector(UP,.12+.69*rnd(k+3));
      let foot=v.clone().addScaledVector(UP,-.12);
      beam(foot,v,j%3?c:h,0,width,0,sin(f*Math.PI));
      beam(v,end,j%3?c:h,width,0,sin(f*Math.PI),0);orb(v,c,.08*grow,sin(f*Math.PI));
    }
    for(let j=0;j<3;j++){
      let last=V();
      for(let i=0;i<61;i++){
        let u=i/60,d=2.1*j+5.2*t+u*6.14,rr=(.71+.3*sin(3.6*u))*grow;
        let next=V(cos(d)*rr,.08+1.62*u,sin(d)*rr).add(p);
        if(i)beam(last,next,j===1?h:c,grow*.05*sin(u*Math.PI),grow*.05*sin(u*Math.PI),.79);
        last=next;
      }
    }
    // Charge concentrated at the hands.
    let core=a.clone().addScaledVector(UP,1.12).addScaledVector(dir,.52);
    const location=hand=>hand?.isVector3?hand:hand?.getWorldPosition?.(V())||core;
    let L=location(s.handL),R=location(s.handR);
    core=L.clone().lerp(R,.5);
    let k=Math.floor(t*18),span=L.distanceTo(R);
    let pulse=(.41+.065*sin(t*23))*grow;
    aura(core,c,.63*grow,.23);orb(L,c,pulse,.69);orb(R,h,pulse,.69);
    if(span<.62)orb(core,c,pulse*1.25,.95);
    if(span>.24)bolt(L,R,c,.049,8,k,.053);
    if(t>.4)for(let j=0;j<4;j++){
      let d=j*1.71+k,pos=j%2?L:R;
      bolt(pos,pos.clone().add(V(.59*cos(d),.7*rnd(k+j)-.27,.59*sin(d))),j%2?c:h,.04,7,k+11*j,.092);
    }
  }
  function meteor(p,t){
    let time=t-1.15,center=p.clone().addScaledVector(UP,(1.95-t)*16-.05);
    ball.visible=true;ball.position.copy(center);
    ball.material.uniforms.time.value=t;ball.rotation.set(t*3.3,t*1.7,-t*1.3);ball.scale.setScalar(2.1);
    exhaust.visible=true;exhaust.material.uniforms.age.value=time;
    exhaust.position.copy(center).addScaledVector(UP,5.94);
    aura(center,orange,5,.93);
    aura(center,orange,3.35,.74);
    for(let j=0;j<68;j++){
      let d=j*2.4,f=rnd(j),rr=1.66+.26*rnd(33+j*27),s=(f+time*2)%1;
      let v=V(cos(d),0,sin(d));
      let start=center.clone().addScaledVector(v,rr);
      let end=start.clone().addScaledVector(UP,6+s*8).addScaledVector(v,rnd(73*j+2)*.95-.48);
      beam(start,end,j%4?orange:rose,.24+.23*f,0,.93,.1);
      if(j%2){
        start.addScaledVector(v,.54+s).addScaledVector(UP,s*10);
        beam(start,start.clone().addScaledVector(UP,2.7*f),gold,.102,0,1-s,0);
      }
      if(j%4===1){
        let u=V(1.9*cos(d),-1.19,1.9*sin(d)).add(center);
        let mid=u.clone().addScaledVector(UP,.97).addScaledVector(v,.21);
        beam(u,mid,orange,0,.09,0,.97);
        beam(mid,mid.clone().addScaledVector(UP,.87+rnd(33+j)*2),orange,.09,0,.97,.13);
      }
    }
    ring(center,2.19,gold,.168);
    for(let j=0;j<3;j++){
      let r=(j*.334+time*3)%1;
      let top=center.clone().addScaledVector(UP,r*6);
      ring(top,2.24+r*2.26,j===1?rose:orange,.15*(1-r),1-r);
    }
    let floor=p.clone().addScaledVector(UP,-1.007);
    let w=smooth(time/.8);
    ring(floor,1.5+w,orange,.15,w);ring(floor,1.42+w,gold,.04,w);
    spill(floor,orange,3+6*w,w*.95);aura(floor,gold,3*w,.55);
    for(let j=0;j<24;j++)ring(floor,1.2+w,orange,.12,w,j*tau/24+time,.16);
  }
  // The two colours converge from opposite corners of the street. Orbiting
  // filaments remain visible after the beams meet, then retract into the core.
  function cross(p,t){
    let u=clamp((t-1.15)/.8),f=smooth(u/.42),k=smooth((u-.29)/.39),w=smooth(u/.13),
      s=smooth((u-.57)/.4),after=clamp((t-1.95)/.7),hold=1-smooth(after/.64);
    if(hold<=0)return;
    xray.visible=true;
    let step=Math.floor(t*23);
    for(let j=0;j<4;j++){
      let turn=j%2?1:-1,angle=j*tau*.25+tau*.125;
      let d=angle+(f-1)*1.34+(1-hold)*.09;
      let dir=V(cos(d)*1.13,0,sin(d)*.89),color=j%2?rose:cyan;
      let distal=13.27+2.45*(1-f),height=(1-f)*3.8+1.29+1.43*after;
      let node=p.clone().addScaledVector(dir,distal).addScaledVector(UP,height);
      let l=2.76+.26*sin(27*t)+s*.68;
      // Contrails with nested side filaments and loose fragments.
      for(let channel=0;channel<3;channel++){
        let prev=node;
        for(let n=1;n<=18;n++){
          let q=n/18,v=d-q*(1.69-f*1.61),dst=distal+q*(channel-1)*1.52;
          let next=V(dst*cos(v)*1.13,height+q*2.28,dst*sin(v)*.89).add(p);
          let width=(channel===1?1.21:.22)*(1-q)*w;
          let fade=(1-f)*hold;
          beam(prev,next,color,width,width,(1-q)*fade,(1-q)*fade);
          if(channel===1&&n%3===0)orb(next,color,width*.59,fade);
          prev=next;
        }
      }
      let power=w*hold;
      aura(node,color,5.8,power*.73);orb(node,color,l*power,power);
      ring(node,.87+.11*cos(27*t),color,.17,power);
      ring(node,1.42+.15*sin(14*t),color,.083,power);
      let fire=node.clone().lerp(p,k);
      let axis=V(-dir.z,0,dir.x).normalize();
      let spoke=fire.clone().sub(node);
      if(k>.01){
        let gain=k*hold,sz=1.05+s*.73+.09*sin(53*t);
        beam(node,fire,color,sz*1.96,sz*1.55,gain*.32,gain*.45);
        beam(node,fire,color,sz,sz*.89,gain);
        orb(fire,color,1.67,gain);
        let ground=node.clone().lerp(fire,.51);
        spill(ground,color,2.7,k*hold*.57,spoke.length()*.72,Math.atan2(dir.x,dir.z));
        for(let n=0;n<17;n++){
          let q=(n/17+t*2.86)%1,r=.43+.3*sin(q*11),offset=axis.clone().multiplyScalar(r*(n%2?1:-1));
          let start=node.clone().lerp(fire,q).add(offset);
          beam(start,start.clone().addScaledVector(dir,1.54),color,.117,0,.97*gain,.2*gain);
        }
        for(let z=0;z<2;z++){
          let prev=node;
          for(let n=1;n<=24;n++){
            let q=n/24,ang=t*21+q*12+z*Math.PI,r=.87*sin(Math.PI*q);
            let next=node.clone().lerp(fire,q).addScaledVector(axis,cos(ang)*r).addScaledVector(UP,sin(ang)*r);
            beam(prev,next,color,.117,.117,.85*gain);
            if(n%4===0)orb(next,color,.24,gain);
            prev=next;
          }
        }
        if(k>.61&&hold>.54){
          bolt(node,fire,color,.126,23,j*41+step,.78);
          let spark=fire.clone().lerp(node,.3+rnd(step+j)*.35);
          let end=spark.clone().addScaledVector(axis,turn*(2+rnd(step+j))).addScaledVector(UP,.9);
          bolt(spark,end,color,.092,11,step+j*5,.44);
        }
      }
      // Exterior beam spill continues up and over roofs.
      if(s>0){
        let end=node.clone().addScaledVector(dir,11).addScaledVector(UP,5.6);
        beam(node,end,color,.86,0,s*hold*.71,0);
        beam(node,end,color,1.72,0,s*hold*.33,0);
      }
    }
    let focus=p.clone().addScaledVector(UP,.82*s);
    aura(focus,rose,s*4.87,hold*.29);
    ring(focus,1.23*s,cyan,.115,hold*.93);
    ring(focus,1.41*s,rose,.059,hold*.88);
    for(let i=0;i<8;i++){
      let d=i*Math.PI/4;
      let ray=focus.clone().add(V(cos(d),0,sin(d)).multiplyScalar(i%2?2.87:4.23));
      beam(focus,ray,i%2?snow:cyan,s*.38,0,hold,0);
    }
    orb(focus,snow,s*2.69,hold);
    let q=p.clone().addScaledVector(UP,-.95);
    for(let j=0;j<12;j++)ring(q,6.78-2.61*s,j%2?rose:cyan,.15,w*hold,j*tau/12+t*1.5,.411);
    ring(q,4.38+1.96*(1-k),cyan,.087,.81*w*hold);
    spill(q,rose,7.37*s,hold*.85);
  }
  // Arc of a strike. The leading edge is white-hot, followed by two finer
  // parallel grooves. Width falls to zero at both ends of the sweep.
  function ribbon(p,x,y,r,start,extent,c,weight,fade,braid=true){
    if(fade<=0)return;
    let steps=braid?30:16,prev=V(),q=V(),last=0;
    for(let j=0;j<(braid?3:1);j++){
      let radius=r*(j===1?.89:j===2?1.063:1);
      for(let i=0;i<=steps;i++){
        let u=i/steps,ang=start+u*extent+(j===1?-.23:j===2?.16:0);
        q.copy(p).addScaledVector(x,radius*cos(ang)).addScaledVector(y,radius*sin(ang));
        let w=weight*(j===0?1:.14)*sin(u*Math.PI);
        if(i)beam(prev,q,c,last,w,fade*(j===0?1:.8));
        prev.copy(q);last=w;
      }
    }
  }
  // Spinning ribbons anchored to the trajectory in world space. This also
  // provides a complete trail at low frame rates without storing screenshots.
  function wake(origin,dest,dir,side,time,c,fade,charged){
    let span=dest.distanceTo(origin);
    if(span<.14||fade<=0)return;
    let start=origin.clone().addScaledVector(UP,.91),end=dest.clone().addScaledVector(UP,.91);
    let emitted=charged?3:2,steps=charged?34:14;
    for(let j=0;j<emitted;j++){
      let last=V(),next=V(),w=0;
      for(let n=0;n<=steps;n++){
        let u=n/steps,d=j*tau/emitted+time*13+u*(charged?7.53:3.92);
        let radius=(charged?.87:.54)*(.62+.38*sin(u*Math.PI));
        next.copy(start).lerp(end,u).addScaledVector(side,cos(d)*radius).addScaledVector(UP,sin(d)*radius);
        let width=(charged?.188:.093)*sin(u*Math.PI);
        if(n)beam(last,next,c,w,width,fade);
        if(charged&&n%6===1)star(next,c,.22,fade*.9);
        w=width;last.copy(next);
      }
    }
    let r=charged?1.32:.71;
    for(let j=0;j<(charged?65:16);j++){
      let d=j*2.39,u=(rnd(j*35+7)+time*(charged?1.15:2.1))%1;
      let a=start.clone().lerp(end,u).addScaledVector(side,r*cos(d)*(.3+rnd(j))).addScaledVector(UP,r*sin(d)*.6);
      let b=a.clone().addScaledVector(dir,-(.32+rnd(j+41)*1.21));
      let f=sin(Math.PI*u)*fade;
      beam(a,b,c,(.037+rnd(j+6)*.063)*r,0,f,0);
      if(charged&&j%4===0)star(a,j%3?gold:snow,.17+.23*rnd(j),f);
    }
    let mid=origin.clone().lerp(dest,.5);
    spill(mid,c,r*(charged?1.94:1.26),fade*(charged?.49:.31),span*.81,Math.atan2(dir.x,dir.z));
  }
  function thunder(p,dir,age){
    let u=clamp(age/.7),side=V(-dir.z,0,dir.x),fade=1-smooth((u-.48)/.52);
    let rear=p.clone().addScaledVector(dir,-3.78);
    let front=p.clone().addScaledVector(dir,1.14+smooth(u*1.8)*7.1);
    beam(rear,p,gold,0,.74,0,fade*.6);
    beam(p,front,gold,.82,0,fade*.86,0);
    let q=front.clone().addScaledVector(UP,-1),start=rear.clone().addScaledVector(UP,-1);
    wake(start,q,dir,side,age,gold,fade,true);
    for(let j=0;j<6;j++){
      let k=u-j*.091;
      if(k<=0)continue;
      let v=clamp(k*1.66),center=p.clone().addScaledVector(dir,j*.84+v*1.2);
      let r=(.42+v*2.2)*(1-j*.035);
      ring(center,r,j%2?gold:snow,.084,fade*(1-v),0,tau,side,UP);
      ribbon(center,side,UP,r*1.04,j*1.69+u*5.11,tau*.48,gold,.29,fade*(1-v),false);
    }
    for(let j=0;j<7;j++){
      let d=j*2.399+u*tau;
      let end=front.clone().addScaledVector(side,cos(d)*2.16).addScaledVector(UP,sin(d)*1.68);
      if(u<.55)bolt(p,end,gold,.144*(1-u),17,j*7+Math.floor(age*23),.46);
    }
  }
  const dashBase=V();let storedDash=false;
  function rush(a,p,dir,t){
    if(!storedDash){storedDash=true;dashBase.copy(a)}
    let lateral=V(-dir.z,0,dir.x),step=Math.floor(t*22),sent=smooth((t-1.15)/.28),tail=1-smooth((t-1.4)/.52);
    let center=a.clone().addScaledVector(UP,1.02);
    let start=dashBase.clone().addScaledVector(UP,1);
    if(tail>0){
      let rear=dashBase.clone().addScaledVector(dir,-(1.67+sent*1.45));
      wake(rear,a,dir,lateral,t-1.15,gold,tail,true);
      aura(center,gold,2.43,.47*tail);
      for(let j=0;j<4;j++){
        let f=clamp((t-1.15-j*.068)*3.52);
        if(f<=0||f>=1)continue;
        let q=start.clone().lerp(center,j*.19);
        let rad=.63+1.21*f;
        ring(q,rad,gold,.115,(1-f)*tail,0,tau,lateral,UP);
        ribbon(q,lateral,UP,rad*1.06,j*2.31+f*4.29,3.48,gold,.27,tail*(1-f),false);
      }
      for(let j=0;j<24;j++){
        let angle=j*2.4, x=cos(angle),y=sin(angle);
        let back=start.clone().addScaledVector(dir,-rnd(j)*2.8).lerp(center,1-tail);
        let offset=lateral.clone().multiplyScalar(x).addScaledVector(UP,y);
        let tip=center.clone().addScaledVector(offset,.42+.21*rnd(j));
        back.addScaledVector(offset,.95);
        beam(back,tip,j%3?gold:orange,0,.13*rnd(j+2),0,tail);
        if(j%6===0)bolt(tip,back,gold,.091,14,j+step,.26*tail);
      }
      ring(start,.61+.94*sent,gold,.09*tail,tail,0,tau,lateral,UP);
      orb(center,gold,1.4,tail*.47);
    }
    // Rapid alternating crescents, snapping forward at each strike.
    for(let j=0;j<4;j++){
      let age=(t-[1.375,1.521,1.686,1.87][j])/.28;
      if(age<0||age>=1)continue;
      let c=j%2?orange:gold,turn=j%2?1:-1;
      let x=dir.clone().multiplyScalar(.72).addScaledVector(lateral,turn*.62).normalize();
      let axis=x.clone().multiplyScalar(turn*.75).addScaledVector(UP,.67);
      let normal=V().crossVectors(x,UP);
      let where=p.clone().addScaledVector(dir,-.25).addScaledVector(UP,(j%3-1)*.16);
      let last=V(),extent=smooth(age*2);
      let swing=dir.clone().multiplyScalar(.89).addScaledVector(lateral,.42*turn);
      let lift=lateral.clone().multiplyScalar(.28).addScaledVector(UP,.96*turn);
      let focus=where.clone().addScaledVector(dir,-.94);
      ribbon(focus,swing,lift,1.31,-2.56+extent*2.28,2.39,gold,.42,sin(age*Math.PI));
      aura(where,gold,1.63*(1-age),.64);
      star(where,gold,1.09*(1-age),.91);
      for(let i=0;i<=36;i++){
        let u=i/36,angle=-1.63+extent*1.35+u*2.82;
        let q=where.clone().addScaledVector(axis,1.13*sin(angle)).addScaledVector(normal,turn*(cos(angle)-.6));
        if(i)beam(last,q,c,.37*(1-age)*sin(u*Math.PI),.37*(1-age)*sin(u*Math.PI),1-age*.5);
        last=q;
      }
      orb(where,c,(1-age)*1.45);
      for(let i=0;i<7;i++){
        let d=i*tau/7+j;
        let offset=axis.clone().multiplyScalar(cos(d)).addScaledVector(normal,sin(d));
        beam(where,where.clone().addScaledVector(offset,1.64*(1-age)),gold,.162,0,1-age,0);
      }
    }
    for(let j=0;j<7;j++){
      let d=j*tau/7+t*10,offset=lateral.clone().multiplyScalar(cos(d)).addScaledVector(UP,sin(d));
      let tip=center.clone().addScaledVector(offset,.49).addScaledVector(dir,.22);
      let end=p.clone().addScaledVector(offset,.9+rnd(j+step)).addScaledVector(dir,.34);
      bolt(tip,end,j%3?gold:orange,.086,8,j*31+step,.26);
    }
  }
  // A single instanced draw for splinters ejected by the falling star.
  const chip=new T.IcosahedronGeometry(1,0), vertices=chip.attributes.position;
  const chips=new T.InstancedMesh(chip,new T.MeshBasicMaterial({vertexColors:true}),38);
  const paint=[],piece=new T.Object3D(),stone=new T.Color();
  for(let j=0;j<vertices.count;j++){
    tmp.fromBufferAttribute(vertices,j);
    tmp.multiplyScalar(.84+.23*cos(10*tmp.x+9*tmp.z+4*tmp.y));
    vertices.setXYZ(j,tmp.x,tmp.y,tmp.z);
    if(j%3===0)stone.set([0x21132c,0x542235,0xf2722d,0x3b1d2b,0x401638,0x190f23][j/3%6]);
    paint.push(stone.r,stone.g,stone.b);
  }
  chip.setAttribute('color',new T.Float32BufferAttribute(paint,3));
  chips.frustumCulled=false;root.add(chips);
  function debris(p,age){
    chips.visible=true;
    for(let j=0;j<chips.count;j++){
      let angle=2.399*j,velocity=11+rnd(j*8+1)*16,t=Math.max(0,age-rnd(j+28)*.06);
      let radial=.54+velocity*t/(1+.74*t);
      let y=.61+t*(7+rnd(j*7)*15)-17*t*t;
      let r=(.094+rnd(j+102)*.205)*(1-smooth((age-.4)/.3));
      piece.position.copy(p).add(V(cos(angle)*radial,y,sin(angle)*radial));
      piece.rotation.set(8*t+j,9*t-j,j*1.3+13*t);
      piece.scale.set(r*(1+.81*rnd(j)),r*.65,r);piece.updateMatrix();
      chips.setMatrixAt(j,piece.matrix);
    }
    chips.instanceMatrix.needsUpdate=true;
  }
  function impact(p,dir,age,type,c,h,blocked=false){
    let u=clamp(age/.7),r=1-(1-u)**3,fade=1-smooth((u-.53)/.47);
    const sonic=type==='sonic',forward=type==='rush'||sonic;
    let w=blocked?1.93:type==='fall'?8.4:type==='crossfire'?6.81:sonic?3.87:2.9;
    let side=V(-dir.z,0,dir.x);
    let ground=p.clone().addScaledVector(UP,-1.0);
    let point=type==='fall'?ground:p;
    if(type==='fall'){debris(point,age);firestorm(point,u,r)}
    if(type==='crossfire')cross(p,1.95+age);
    if(type==='rush')thunder(point,dir,age);
    spill(ground,c,w*(.5+r),fade*(forward?.42:.68));
    shock.visible=true;
    shock.position.copy(point);
    shock.scale.setScalar(w*(.18+.82*r));
    shock.material.uniforms.age.value=type==='fall'?.47+.53*u:forward?.23+.77*u:u;
    shock.material.uniforms.col.value.fromArray(c);
    if(sonic){
      // Carry the burst forward with the wave so it never swallows the singer.
      if(!blocked)shock.position.addScaledVector(dir,2*r);
      shock.scale.multiplyScalar(.78);
      shock.material.uniforms.age.value=.53+.47*u;
    }
    orb(point,c,(1-u)*w*(sonic ? .57 : 1.2),fade);
    for(let j=0;j<4;j++){
      let k=u-j*.084;if(k<0)continue;
      let radius=(1-(1-k)**3)*w;
      let pos=point.clone(),ink=j%2?h:c;
      if(forward){
        pos.addScaledVector(dir,blocked?-j*r*.26:sonic?r*(2.84-j*.84):(.34-j*.24)+u*.57);
        ring(pos,radius,ink,.23*(1-u),fade,0,tau,side,UP);
      }else{
        pos.addScaledVector(UP,j*.16);
        ring(pos,radius*1.17,ink,.24*(1-u),fade);
        ring(pos,radius*1.17+.19,snow,.048,fade);
      }
    }
    for(let j=0;j<102;j++){
      let angle=j*2.399,seed=j*17,lift=rnd(seed);
      let out=V(cos(angle),lift*1.65-.14,sin(angle)).normalize();
      if(blocked)out.addScaledVector(dir,-out.dot(dir)-.31);
      else if(forward)out.addScaledVector(dir,sonic ? .95 : .56);
      let f=clamp(u*(.86+rnd(seed+5)*.83));
      let dst=(.43+rnd(seed+1))*w*1.62*(1-(1-f)**3);
      let end=point.clone().addScaledVector(out,dst).addScaledVector(UP,-1.55*f*f);
      let weight=(.037+.18*rnd(seed+4))*(1-f);
      let col=j%3?c:h;
      if(type==='crossfire')col=sin(2*angle)>0?cyan:rose;
      let start=end.clone().addScaledVector(out,-(.35+rnd(seed+2)*2.5)*(1-f));
      beam(end,start,col,weight,0,fade,0);
      if(j%4===0)orb(end,col,.212*(1-f),fade);
      if(j%9===0&&u<.54)
        bolt(point,end,col,.16*(1-u),11,seed+Math.floor(age*22),.22*(1-u));
    }
    for(let j=0;j<19;j++)ring(ground,w*(.51+.98*r),j%2?c:h,(1-u)*.1,fade,j*tau/19+u,.21);
  }

  const histories=new WeakMap();
  const red=[1,.09,.23];
  const strikeColors=styles.map(s=>new T.Color(s.color).convertLinearToSRGB().toArray());
  // Give the same movement a longer sweep on a spin and a short, heavy
  // stroke on a close-range fighter. Keep all additions in the existing batch.
  const sweeps=[
    {arc:.68,width:.81}, {arc:1.34,width:.83}, {arc:.94,width:1.17},
    {arc:.77,width:1.44}, {arc:1.15,width:.96}, {arc:.83,width:.72},
    {arc:1.08,width:.88}
  ];
  function comboImpact(id,end,p,dir,side,c,t,alpha){
    // Follow the direction the rival was sent. In a launch or slam the
    // second axis runs along the road, keeping the accents visible side-on.
    const vertical=end==='launch'||end==='air';
    const along=vertical?UP.clone().multiplyScalar(end==='air'?-1:1):dir;
    const across=vertical?dir:UP;
    const r=.31+.72*t,tip=V(),base=V(),mid=V();
    switch(id){
      case 0: // Jay's two sharp chevrons
        for(let j=0;j<2;j++){
          tip.copy(p).addScaledVector(along,r+j*.21);
          for(let sign of [-1,1]){
            base.copy(tip).addScaledVector(along,-.41).addScaledVector(across,.34*sign);
            beam(base,tip,c,0,j ? .063 : .128,0,alpha);
          }
        }
        break;
      case 1: // Ren's rotating crescents
        for(let j=0;j<2;j++)ribbon(p,along,across,r+.08,t*2.8+j*Math.PI,2.54,c,.16,alpha,false);
        break;
      case 2: // A second pressure wave behind Giggs' punches
        mid.copy(p).addScaledVector(along,r*.75);
        ring(mid,r*.72,c,.146,alpha,0,tau,side,across);
        for(let j=0;j<6;j++){
          base.copy(mid).addScaledVector(side,r*.72*cos(j*tau/6)).addScaledVector(across,r*.72*sin(j*tau/6));
          beam(base,tip.copy(base).addScaledVector(along,-.41),c,.082,0,alpha,0);
        }
        break;
      case 3: // Big Narstie's chunky fan of sparks
        for(let j=0;j<10;j++){
          const d=j*2.4,radius=.46+(.4+rnd(j)*.59)*t;
          mid.copy(p).addScaledVector(along,.32*r+radius*cos(d)).addScaledVector(across,radius*sin(d));
          beam(base.copy(p).lerp(mid,.55),mid,c,0,.146,0,alpha);
          beam(mid,tip.copy(p).lerp(mid,1.24),c,.146,0,alpha,0);
        }
        break;
      case 4: // Blade Brown's three parallel cuts
        for(let j=-1;j<=1;j++){
          mid.copy(p).addScaledVector(along,.35*t+j*.21);
          base.copy(mid).addScaledVector(along,-r*.66).addScaledVector(across,-r);
          tip.copy(mid).addScaledVector(along,r*.66).addScaledVector(across,r);
          const w=j ? .083 : .18;
          beam(base,mid,c,0,w,0,alpha);beam(mid,tip,c,w,0,alpha,0);
        }
        break;
      case 5: // A rapid spray of zigzags for Dizzee
        for(let j=0;j<5;j++){
          base.copy(p).addScaledVector(along,.19);
          for(let k=1;k<=5;k++){
            tip.copy(p).addScaledVector(along,.19+r*k*.22)
              .addScaledVector(across,r*(j-2)*k*.083+(rnd(j*7+k)-.5)*.31);
            beam(base,tip,c,.077-.014*k,.064-.012*k,alpha);base.copy(tip);
          }
        }
        break;
      case 6: // D Double E's sonic ripples
        for(let j=0;j<3;j++){
          mid.copy(p).addScaledVector(along,r*(.16+j*.35));
          ring(mid,r*(.28+j*.16),j===1?gold:c,.078,alpha,0,tau,side,across);
        }
        break;
    }
  }
  function chargedHands(f,rig,time){
    const fade=smooth(f.rail*3),step=Math.floor(time*24);
    for(let i=0;i<2;i++){
      let tip=(i?rig?.handR:rig?.handL)?.getWorldPosition(V());
      if(!tip)continue;
      aura(tip,gold,.48+.05*sin(time*35+i),.66*fade);
      for(let j=0;j<4;j++){
        let d=j*1.57+time*8,r=.153+.04*rnd(step+j);
        let start=tip.clone().add(V(cos(d)*r,.08*sin(d*2),sin(d)*r));
        let end=tip.clone().add(V(cos(d+1.57)*r,.11*cos(d*2),sin(d+1.57)*r));
        if(f.rail>.29||rnd(j+step)>.68)bolt(start,end,gold,.022,5,step*13+j,.044);
        if(j%2===0)beam(start,start.clone().addScaledVector(UP,.23),gold,.033,0,fade,0);
      }
      if(i===step%2)star(tip.clone().addScaledVector(UP,.15),gold,.15,fade*.78);
    }
    if(f.p.y<1.4)spill(f.p,gold,1.56,fade*.29);
  }
  function melee(f,rig,samples,c,powered,time,live){
    const dir=f.facing,side=V(-dir.z,0,dir.x);
    const kick=f.act==='kick',lift=f.act==='uppercut',heavy=kick||lift;
    const {variant,finisher}=f.attack,style=live&&!powered?sweeps[f.id]:null;
    const width=style?.width||1;
    const holder=kick?rig?.footR:f.act==='punch'?rig?.handL:rig?.handR;
    let u=f.phase,a=smooth((u-.13)/.24)*(1-smooth((u-.51)/.29));
    let tip=holder?.getWorldPosition(V())||f.p.clone().addScaledVector(UP,1.25).addScaledVector(dir,.92);
    // Retain a real sample of the limb's position rather than estimating the arc.
    if(!samples.length||samples[samples.length-1].t!==time)samples.push({p:tip,t:time});
    while(samples.length>16||samples[0]?.t<time-.17)samples.shift();
    if(a<=0)return;
    let size=(powered?.355:heavy?.23:.154)*width;
    for(let j=1;j<samples.length;j++){
      let p=samples[j-1].p,q=samples[j].p,w=(j/samples.length)**.84;
      beam(p,q,c,w*size*.98,w*size,.92*a*w,.91*a*w);
      if(j%2===0)orb(p,c,w*size,.64*a);
    }
    aura(tip,c,heavy?.51:.34,.49*a);
    if(powered)star(tip,gold,.32,a);
    let torso=f.p.clone().addScaledVector(UP,lift?.97:kick?.82:1.36);
    let reach=torso.distanceTo(tip),unit=tip.clone().sub(torso).normalize();
    const down=style&&(variant==='axe'||variant==='dive'||variant==='hammer');
    const spin=style&&variant==='spin';
    let arc=(lift||kick||down)&&!spin?UP.clone():side.clone().multiplyScalar(f.act==='punch'?-1:1);
    if(down)arc.negate();
    let normal=arc.addScaledVector(unit,-arc.dot(unit)).normalize();
    if(!normal.lengthSq())normal.copy(dir);
    let offset=lift?-1.7:kick?-1.31:-.61;
    if(style)offset=(spin?-1.87:down?-1.23:variant==='hook'?-1.12:offset)*style.arc;
    ribbon(torso,unit,normal,reach+.047,offset,Math.abs(offset)+.09,c,
      (powered?.331:heavy?.231:.134)*width,a*.91,powered||heavy);
    for(let j=0;j<(heavy?7:4);j++){
      let d=j*2.4+u,r=.09+.13*rnd(j);
      let start=torso.clone().lerp(tip,.18+rnd(j+2)*.55).addScaledVector(normal,r*cos(d)).addScaledVector(side,r*sin(d));
      let end=start.clone().addScaledVector(unit,.46);
      beam(start,end,j%2?c:snow,0,.038,0,a*.98);
    }
    if(f.connected&&u>=f.attack.contact){
      let age=clamp((u-f.attack.contact)/.31);
      let pos=f.p.clone().addScaledVector(dir,.85).addScaledVector(UP,lift?1.54:1.28);
      ring(pos,(.18+.58*age)*(heavy?1.32:1),f.connected==='blocked'?cyan:c,
        heavy?.084:.066,(1-age)*a,0,tau,side,UP);
      if(live&&finisher&&f.connected===true&&age<1)
        comboImpact(f.id,finisher,pos,dir,side,c,age,(1-age*age)*a);
    }
  }
  function regular(g,actors){
    if(!g?.pair||(g.state!=='live'&&g.state!=='finishing'))return;
    for(let i=0;i<g.pair.length;i++){
      let f=g.pair[i],rig=actors?.[i]||actors?.get?.(f.id);
      let powered=f.rail>0,c=powered||f.id===0?gold:f.id===6?cyan:red;
      let memory=histories.get(f);
      if(!memory){
        memory={pose:null,samples:[],start:V(),end:V(),axis:V(),tail:0};histories.set(f,memory);
      }
      if(f.act!==memory.pose||f.phase<memory.phase||g.time-memory.time>.35){
        memory.samples.length=0;
        if(f.act==='dash'||f.act==='pursue'){
          memory.start.copy(f.act==='pursue'&&f.takeoff?f.takeoff:f.p);
          memory.axis.copy(f.act==='dash'&&f.slide?f.slide:f.facing);
          memory.tail=0;
        }
        memory.pose=f.act;
      }
      memory.phase=f.phase;memory.time=g.time;
      if(powered)chargedHands(f,rig,g.time);
      if(f.attack){
        const live=g.state==='live';
        const color=live&&!powered?strikeColors[f.id]:c;
        melee(f,rig,memory.samples,color,powered,g.time,live);
      }
      if(f.act==='dash'||f.act==='pursue'){
        memory.end.copy(f.p);memory.tail=g.time+.17;
        memory.rise=f.act==='pursue';
        let side=V(-memory.axis.z,0,memory.axis.x);
        let q=f.p.clone().addScaledVector(UP,.88),scale=sin(Math.PI*f.phase);
        if(memory.rise){
          ring(memory.start.clone().addScaledVector(UP,.04),.83+f.phase*.94,c,.084,1-f.phase);
          ring(q,.6,c,.054,scale*.74);
        }else{
          let pos=memory.start.clone().lerp(f.p,.23).addScaledVector(UP,.86);
          ring(pos,.55+f.phase*.47,c,.068,scale*.87,0,tau,side,UP);
        }
        aura(q,c,1.18,.39*scale);
      }
      if(memory.tail>g.time){
        let side=V(-memory.axis.z,0,memory.axis.x);
        let fade=smooth((memory.tail-g.time)/.17);
        wake(memory.start,memory.end,memory.axis,side,g.time,c,fade,powered);
        let d=memory.end.clone().sub(memory.start),size=d.length();
        if(size>.17)for(let j=0;j<10;j++){
          let y=.44+rnd(j)*.97,offset=side.clone().multiplyScalar((rnd(j+11)-.5)*.72).addScaledVector(UP,y);
          let start=memory.start.clone().add(offset).addScaledVector(d,rnd(j+5)*.46);
          let end=memory.end.clone().add(offset);
          beam(start,end,j%3?c:snow,0,j%3?.15:.05,0,fade*.73);
        }
      }
      if(f.hover>.01){
        let q=f.p.clone().addScaledVector(UP,.022),d=g.time*2.5;
        for(let j=0;j<3;j++)ring(q,.43+.043*sin(d),c,.023,.74,j*tau/3+d,.93);
        for(let j=0;j<9;j++){
          let u=(j*.31+g.time*1.2)%1,r=.32+.31*rnd(j),ang=j*2.39;
          let p=q.clone().add(V(r*cos(ang),-.43*u,r*sin(ang)));
          beam(p,p.clone().addScaledVector(UP,-.26),c,.041,0,(1-u)*.8,0);
        }
      }
      if((f.falling||f.launch)&&f.v.lengthSq()>24){
        let focus=f.p.clone().addScaledVector(UP,.89);
        for(let j=0;j<13;j++){
          let r=.28+.2*rnd(j),angle=j*tau/13+g.time*3;
          let p=focus.clone().add(V(cos(angle)*r,sin(angle)*r,.23*cos(angle*2)));
          beam(p,p.clone().addScaledVector(f.v,-.21),snow,.044,0,.77,0);
        }
      }
    }
  }
  function skyTrails(s){
    if(s.guard||!s.target?.p||!s.from)return;
    let u=clamp((s.t-1.95)/.7);
    for(let j=0;j<2;j++){
      let q=j?s.a:s.target.p,base=j?s.from:s.b;
      let k=clamp((u-(j?.19:0))/(j?.75:.58));
      if(k<=0||k>=1)continue;
      let color=j?gold:orange;
      let step=q.clone().sub(base),fade=sin(k*Math.PI);
      for(let n=0;n<25;n++){
        let d=n*2.4,r=.28+rnd(n)*.44;
        let start=q.clone().add(V(cos(d)*r,.47+rnd(n),sin(d)*r));
        let end=start.clone().addScaledVector(step,-.36-rnd(n+1)*.64);
        beam(start,end,n%3?color:snow,.094,0,fade,0);
      }
      aura(q,color,1.3,.53*fade);
      for(let i=0;i<2;i++)ring(q.clone().addScaledVector(step,-.16*i),.6+.42*i,color,.089,fade*.73);
    }
  }
  // On the last hit of the match, the contact wave advances in real time
  // while the flecks caught inside it move with the slow-motion camera.
  const splinter=new T.OctahedronGeometry(1,0),facets=[];
  for(let i=0;i<8;i++){
    const f=[1,.12,.78,.035,.64,.047,1,.16][i];
    for(let j=0;j<3;j++)facets.push(f,f,f);
  }
  splinter.setAttribute('color',new T.Float32BufferAttribute(facets,3));
  // Reuse the debris material so the knockout doesn't compile a new shader.
  const shards=new T.InstancedMesh(splinter,chips.material,54);
  shards.frustumCulled=false;shards.visible=false;root.add(shards);
  const facet=new T.Object3D(),axis=V(),spark=V(),tail=V(),flash=new T.Color();
  function finale(s,fin){
    const age=Math.max(0,fin.elapsed),u=clamp((s.t-1.95)/.7);
    const gain=smooth(age/.16)*(1-smooth((u-.49)/.48));
    if(gain<.002)return;
    const sonic=s.type==='sonic',forward=s.type==='rush'||sonic,fall=s.type==='fall',crossed=s.type==='crossfire';
    const p=fin.point||hit,dir=s.dir,side=V(-dir.z,0,dir.x);
    const c=crossed||sonic?cyan:gold,h=crossed?rose:sonic?gold:orange,span=sonic?4.2:forward?3.15:fall?9.85:7.85;
    // Keep the fighters legible through the lingering close-up.
    if(forward)shock.material.uniforms.age.value+=.29*gain*(1-u);
    const t=.36*(1-Math.exp(-age*3.7))+.64*u,spin=1.34*t+.33*age;
    // Faceted motes use the same angular seed throughout the camera orbit.
    // Keep the middle of the burst clear for the two silhouettes.
    shards.visible=true;
    for(let i=0;i<shards.count;i++){
      const a=i*2.39996+spin*.21,seed=rnd(i*19+4),q=rnd(i*7+19);
      const distance=span*(.55+q*.83)*(.33+t*1.18),color=i%3===0?h:c;
      if(forward)axis.copy(side).multiplyScalar(cos(a)).addScaledVector(UP,sin(a)).addScaledVector(dir,seed*.84);
      else axis.set(cos(a),fall?.09+seed*1.36:seed*.72-.16,sin(a));
      spark.copy(p).addScaledVector(axis,distance);
      spark.y-=span*.67*u*u;
      const w=span*(.005+.011*seed)*gain;
      facet.position.copy(spark);
      facet.rotation.set(a*2+spin*1.8,q*9+spin,spin*2.2-a);
      facet.scale.set(w,w*(1.7+q*2.1),w*.7);
      facet.updateMatrix();shards.setMatrixAt(i,facet.matrix);
      shards.setColorAt(i,flash.fromArray(i%5===0?snow:color).convertSRGBToLinear());
      tail.copy(spark).addScaledVector(axis,-(.05+q*.23)*span);
      beam(spark,tail,color,w*1.36,0,gain*.95,0);
      if(i%4===1)star(spark,color,w*(3.1+2.1*cos(6*spin+i)),gain);
    }
    shards.instanceMatrix.needsUpdate=true;shards.instanceColor.needsUpdate=true;
    for(let j=0;j<3;j++){
      const sgn=j%2?-1:1,phase=clamp((age-j*.15)*.86);
      if(!phase)continue;
      const q=.67*(1-(1-phase)**3)+.55*u,alpha=gain*(1-.37*phase);
      const rad=span*(.31+.83*q+j*.075),color=j%2?h:c;
      const hub=p.clone(),x=forward?side:X;
      let y;
      if(forward){
        hub.addScaledVector(dir,span*(q*.83+j*.31));
        y=UP;
      }else if(fall){
        hub.y+=q*span*(.05+j*.19)-.5;
        y=Z;
      }else{
        // Two counter-rotating orbital planes intersect the crossed beams.
        hub.y+=span*q*.28;
        y=V(0,sgn*(.39+.17*j),1).normalize();
      }
      const angle=sgn*spin+2.094*j;
      ring(hub,rad,color,span*.019,alpha,angle,4.8,x,y);
      ribbon(hub,x,y,rad*1.036,angle+.81,2.64,color,span*.049,alpha,false);
      if(crossed){
        for(let n=0;n<2;n++){
          let d=angle+n*Math.PI;
          spark.copy(hub).addScaledVector(x,cos(d)*rad).addScaledVector(y,sin(d)*rad);
          orb(spark,color,.87,alpha);aura(spark,color,1.83,.49*alpha);
          beam(spark,tail.copy(spark).addScaledVector(UP,9),color,.21,0,alpha,0);
        }
      }
    }
    // Forked lightning hangs in the air through the slowdown. A continuous
    // phase moves the tips without strobing or redrawing a random path.
    const prev=V(),next=V(),base=V(),out=V();
    for(let j=0;j<7;j++){
      const d=j*tau/7+.14*spin,col=j%2?c:h;
      const charge=clamp((age-.06*j)/.29);
      if(!charge)continue;
      const r=span*(.43+.69*t);
      if(forward){
        out.copy(side).multiplyScalar(cos(d)).addScaledVector(UP,sin(d));
        base.copy(p).addScaledVector(out,.34*r);
      }else{
        out.set(cos(d),0,sin(d));
        base.copy(p).addScaledVector(out,r);base.y+=fall?-.58:1.65;
      }
      prev.copy(base);
      for(let i=1;i<=16;i++){
        let k=i/16,seed=j*171+i,q=k*charge;
        let jitter=span*sin(k*Math.PI)*.15;
        next.copy(base).addScaledVector(out,span*q*(forward?1.04:.38));
        next.addScaledVector(forward?dir:UP,q*span*(.63+rnd(j+12)));
        next.x+=jitter*(rnd(seed)-.5+sin(spin*6+i)*.18);
        next.z+=jitter*(rnd(seed+21)-.5+cos(spin*5+i)*.18);
        next.y+=jitter*(rnd(seed+39)-.5);
        const w=span*(.024-.019*k);
        beam(prev,next,col,w,w*.83,gain*charge*(1-k*.74));
        if(i===5||i===9){
          tail.copy(next).addScaledVector(out,span*.19).addScaledVector(UP,span*.08);
          beam(next,tail,col,w,0,gain*charge*.87,0);
        }
        prev.copy(next);
      }
    }
  }
  const {shell,voice}=sonicWaves(T,root,{V,tau,UP,clamp,smooth,rnd,display,beam,orb,aura,ring,ribbon,spill,star,gold});
  const target=V(),hit=V(),centre=V(),rival=mat.uniforms.rival.value;
  let lastType,prev=-1,locked=false;
  return function update(s,g,actors){
    index=0;sheen.count=0;
    shell.visible=ball.visible=shock.visible=chips.visible=smoke.visible=exhaust.visible=inferno.visible=xray.visible=shards.visible=false;
    // Part the streaks over the launched fighter, even as the camera orbits.
    rival.w=0;
    if(s?.type==='sonic'&&s.struck){
      const rig=actors?.[g?.pair?.indexOf(s.target)];
      if(rig?.chest){
        rig.chest.localToWorld(centre.set(0,.36,0));
        rival.set(centre.x,centre.y,centre.z,.98*smooth((s.t-1.95)/.045));
      }
    }
    if(s&&s.t>=0&&s.t<2.65){
      special(s);
      if(s.struck&&g?.finisher&&g.finisher.type===s.type)finale(s,g.finisher);
    }else{
      locked=false;storedDash=false;prev=-1;
      regular(g,actors);
    }
    root.visible=!!(index||sheen.count);
    if(!root.visible)return;
    sheen.visible=!!sheen.count;
    if(sheen.count){
      sheen.instanceMatrix.needsUpdate=true;sheen.instanceColor.needsUpdate=true;
    }
    geom.setDrawRange(0,index/52*6);
    data.clearUpdateRanges();data.addUpdateRange(0,index);data.needsUpdate=true;
  }
  function special(s){
    let {a,b,dir,type,t}=s;
    if(type!==lastType||t<prev){storedDash=false;locked=false;}
    lastType=type;prev=t;
    if(type==='sonic'){
      const contact=voice(s);
      if(t>=1.95){
        if(!locked){hit.copy(contact);locked=true;}
        impact(hit,dir,t-1.95,type,cyan,s.guard?snow:gold,s.guard);
      }
      return;
    }
    target.copy(b).addScaledVector(UP,1.05);
    let c=type==='crossfire'?rose:type==='fall'?orange:gold;
    let h=type==='crossfire'?cyan:type==='fall'?gold:orange;
    if(t<1.15){
      charge(a,dir,t,c,h,s);dashBase.copy(a);storedDash=true;
    }else if(t<1.95){
      if(type==='fall')meteor(target,t);
      else if(type==='crossfire')cross(target,t);
      else rush(a,target,dir,t);
    }else{
      if(!locked){hit.copy(target);locked=true;}
      impact(hit,dir,t-1.95,type,c,h);
    }
    if(t>=1.95&&type==='fall')skyTrails(s);
  }
}
