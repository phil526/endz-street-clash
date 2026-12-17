import {musicFx} from './music_fx.js'
import {createRushFX} from './rush_fx.js'
import {kits} from './moves.js'
import {styles} from './combos.js'
import {encoreReady} from './battle.js'
import {sonicWaves} from './sonic.js'
// World-space energy effects. One streamed batch for all streaks, arcs and flares.
// Colours are authored in sRGB and converted on output for the bloom pass.
export function createSpecials(T,scene) {
  const V=(x,y,z)=>new T.Vector3(x,y,z), tau=Math.PI*2, cos=Math.cos,sin=Math.sin,
    clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},
    rnd=i=>{let q=sin(i*17.394+1.241)*47428.71;return q-Math.floor(q)};
  const root=new T.Group(); scene.add(root);root.visible=false;
  const cyan=[0,.85,1], gold=[1,.76,.012], snow=[1,.965,.74];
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
        ${display}
      }`});
  const N=3584, ix=new Uint16Array(N*6);
  for(let i=0;i<N;i++){let j=i*4;ix.set([j,j+1,j+2,j+1,j+3,j+2],i*6)}
  const data=new T.InterleavedBuffer(new Float32Array(N*4*13),13).setUsage(T.DynamicDrawUsage);
  geom.setIndex(new T.BufferAttribute(ix,1));
  for(let [name,size,start] of [['position',3,0],['tangent3',3,3],['offset',3,6],['tint',4,9]])
    geom.setAttribute(name,new T.InterleavedBufferAttribute(data,size,start));
  const batch=new T.Mesh(geom,mat); batch.frustumCulled=false;batch.renderOrder=44;root.add(batch);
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
  const tmp=V();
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
  function aftershock(p,u,r){
    smoke.visible=u>.05;smoke.material.uniforms.age.value=u;
    for(let j=0;j<smoke.count;j++){
      let d=j*2.399,seed=rnd(j*11),a=smooth((u-.05-.07*seed)*4);
      let rad=(3.57+1.71*rnd(j+33))*r+u;
      let size=(.78+.84*seed)*a*(1.19-.3*u);
      smokePart.position.copy(p).add(V(cos(d)*rad,.16+u*(.53+1.86*rnd(j+3)),sin(d)*rad));
      smokePart.scale.set(size*1.27,size*(.71+u*.42),size);
      smokePart.rotation.set(u*.43*cos(d),d+u,u*.43*sin(d));smokePart.updateMatrix();
      smoke.setMatrixAt(j,smokePart.matrix);
    }
    smoke.instanceMatrix.needsUpdate=true;
  }

  function charge(a,dir,t,c,h,s){
    let grow=smooth(t/.24),r=(1.18+.04*sin(13*t))*grow;
    let p=a.clone().addScaledVector(UP,.049);
    ring(p,r,c,.101);ring(p,r*.788,c,.052);ring(p,r*.49,c,.031,.88);
    for(let j=0;j<48;j++){
      let d=j*tau/48+t,tick=j%6===0,q=V(cos(d),0,sin(d));
      beam(p.clone().addScaledVector(q,r*.834),p.clone().addScaledVector(q,r*(tick?1.023:.95)),tick?h:c,tick?.094:.043);
    }
    for(let j=0;j<6;j++)ring(p,r*1.055,h,.04,.85,j*tau/6-t,.79);
    spill(p,c,2.31*grow,grow*.51);aura(p,c,r*1.36,.23);
    ring(p,r*1.32,h,.086,grow*.76);
    for(let j=0;j<28;j++){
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
    for(let j=0;j<2;j++){
      let last=V();
      for(let i=0;i<61;i++){
        let u=i/60,d=Math.PI*j+5.2*t+u*6.14,rr=(.71+.3*sin(3.6*u))*grow;
        let next=V(cos(d)*rr,.08+.99*u,sin(d)*rr).add(p);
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
    let pulse=(.28+.042*sin(t*23))*grow;
    aura(core,c,.43*grow,.17);orb(L,c,pulse,.6);orb(R,h,pulse,.6);
    if(span<.62)orb(core,c,pulse*1.12,.74);
    if(s.f.id!==0)return;
    if(span>.24)bolt(L,R,c,.049,8,k,.053);
    if(t>.4)for(let j=0;j<4;j++){
      let d=j*1.71+k,pos=j%2?L:R;
      bolt(pos,pos.clone().add(V(.59*cos(d),.7*rnd(k+j)-.27,.59*sin(d))),j%2?c:h,.04,7,k+11*j,.092);
    }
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
  // A single instanced draw for splinters ejected by a lift.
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
    let w=blocked?1.93:type==='fall'?5.74:type==='crossfire'?4.32:sonic?3.87:2.45;
    let side=V(-dir.z,0,dir.x);
    let ground=p.clone().addScaledVector(UP,-1.0);
    let point=type==='fall'?ground:p;
    if(type==='fall'&&!blocked){debris(point,age);aftershock(point,u,r)}
    spill(ground,c,w*(.5+r),fade*(forward?.42:.68));
    shock.visible=true;
    shock.position.copy(point);
    shock.scale.setScalar(w*(.18+.82*r));
    shock.material.uniforms.age.value=forward?.23+.77*u:.54+.46*u;
    shock.material.uniforms.col.value.fromArray(c);
    if(forward){
      // Carry the burst ahead of the strike to preserve both silhouettes.
      if(!blocked)shock.position.addScaledVector(dir,(sonic?2:3.1)*r);
      shock.scale.multiplyScalar(sonic?.78:.69);
      shock.material.uniforms.age.value=sonic?.53+.47*u:.61+.39*u;
    }
    orb(point,c,(1-u)*w*(sonic ? .57 : forward ? .58 : .66),fade);
    for(let j=0;j<4;j++){
      let k=u-j*.084;if(k<0)continue;
      let radius=(1-(1-k)**3)*w;
      let pos=point.clone(),ink=j%2?h:c;
      if(forward){
        pos.addScaledVector(dir,blocked?-j*r*.26:sonic?r*(2.84-j*.84):(.34-j*.24)+u*.57);
        ring(pos,radius,ink,(sonic?.23:.154)*(1-u),fade,0,tau,side,UP);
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
      if(type==='crossfire')col=sin(2*angle)>0?c:h;
      let start=end.clone().addScaledVector(out,-(.35+rnd(seed+2)*2.5)*(1-f));
      beam(end,start,col,weight,0,fade,0);
      if(j%4===0)orb(end,col,.212*(1-f),fade);
      if(j%9===0&&u<.54)
        bolt(point,end,col,.16*(1-u),11,seed+Math.floor(age*22),.22*(1-u));
    }
    for(let j=0;j<19;j++)ring(ground,w*(.51+.98*r),j%2?c:h,(1-u)*.1,fade,j*tau/19+u,.21);
  }

  const histories=new WeakMap();
  const secondary=[[.24,.39,1],[.38,.96,1],[1,.57,.08],[1,.83,.12],[1,.8,.41],[.055,1,.82],gold];
  const ink=col=>[(col>>16&255)/255,(col>>8&255)/255,(col&255)/255];
  const colours=kits.map(set=>({
    rush:ink(set.rush.color),fall:ink(set.fall.color),crossfire:ink(set.crossfire.color)
  }));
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
    const c=colours[f.id].rush,fade=smooth(f.rail*3),step=Math.floor(time*24);
    for(let i=0;i<2;i++){
      let tip=(i?rig?.handR:rig?.handL)?.getWorldPosition(V());
      if(!tip)continue;
      aura(tip,c,.48+.05*sin(time*35+i),.66*fade);
      for(let j=0;j<4;j++){
        let d=j*1.57+time*8,r=.153+.04*rnd(step+j);
        let start=tip.clone().add(V(cos(d)*r,.08*sin(d*2),sin(d)*r));
        let end=tip.clone().add(V(cos(d+1.57)*r,.11*cos(d*2),sin(d+1.57)*r));
        if(f.rail>.29||rnd(j+step)>.68)bolt(start,end,c,.022,5,step*13+j,.044);
        if(j%2===0)beam(start,start.clone().addScaledVector(UP,.23),c,.033,0,fade,0);
      }
      if(i===step%2)star(tip.clone().addScaledVector(UP,.15),c,.15,fade*.78);
    }
    if(f.p.y<1.4)spill(f.p,c,1.56,fade*.29);
  }
  function melee(f,rig,samples,c,powered,time,live){
    const dir=f.facing,side=V(-dir.z,0,dir.x);
    const kick=f.act==='kick',lift=f.act==='uppercut',heavy=kick||lift;
    const {variant,finisher}=f.attack,style=live&&!powered?sweeps[f.id]:null;
    const linking=!!f.attack.link
    const width=(style?.width||1)*(linking?.68:1);
    const holder=kick?rig?.footR:f.act==='punch'?rig?.handL:rig?.handR;
    let u=f.phase,a=smooth((u-.13)/.24)*(1-smooth((u-.51)/.29));
    let tip=holder?.getWorldPosition(V())||f.p.clone().addScaledVector(UP,1.25).addScaledVector(dir,.92);
    // Retain a real sample of the limb's position rather than estimating the arc.
    if(!samples.length||samples[samples.length-1].t!==time)samples.push({p:tip,t:time});
    while(samples.length>16||samples[0]?.t<time-.17)samples.shift();
    if(a<=0)return;
    if(linking)a*=.66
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
    if((f.connected===true||f.connected==='blocked')&&u>=f.attack.contact){
      let age=clamp((u-f.attack.contact)/.31);
      // The contact sample is pinned to the instant the hand or foot met the
      // defender. Only a heavy finish or block gets a full pressure ring.
      if(linking&&f.connected===true)return
      const anchor=rig?.contact?.position||tip
      const pos=anchor.clone()
      ring(pos,(.18+.58*age)*(heavy?1.32:1),f.connected==='blocked'?cyan:c,
        heavy?.084:.066,(1-age)*a,0,tau,side,UP);
      if(live&&finisher&&f.connected===true&&age<1)
        comboImpact(f.id,finisher,pos,dir,side,c,age,(1-age*age)*a);
    }
  }
  // The comeback cue is a loose red equaliser at the shoes with embers
  // lifting off each beat. Keep the hands easy to read during wind-up.
  function encore(f,time,charge=0){
    const red=[1,.054,.17],hot=[1,.55,.17],p=f.p;
    const rate=time*7.54,beat=.5+.5*cos(rate);
    if(p.y<.1)spill(p,red,1.37+beat*.26,.18+.15*beat+charge*.35);
    for(let j=0;j<40;j++){
      const a=j*tau/40+time*.71,r=.48+.053*cos(rate+6*a)+.55*charge;
      const off=V(r*cos(a),.041,r*sin(a)).add(p);
      const y=.027+.17*(.5+.5*sin(a*3+rate))**3+.074*rnd(j);
      beam(off,off.clone().addScaledVector(UP,y*(1+charge*3)),j%3?red:hot,.034,.019,.83,.39);
    }
    for(let j=0;j<26;j++){
      const q=(time*(.82+.59*rnd(j))+rnd(141+j))%1;
      const a=j*2.4+q*1.83,r=.36+.21*rnd(6+j)+.2*charge;
      const tail=p.clone().add(V(cos(a)*r,.07+q*1.86,sin(a)*r));
      const head=tail.clone().add(V(-.043*sin(a),.04+.12*rnd(j),.043*cos(a)));
      const bright=sin(q*Math.PI);
      beam(tail,head,red,0,.019,.08,.94*bright);
      orb(head,j%4?red:hot,.038+.025*charge,bright*.93);
    }
  }
  function regular(g,actors){
    if(!g?.pair||(g.state!=='live'&&g.state!=='finishing'))return;
    for(let i=0;i<g.pair.length;i++){
      let f=g.pair[i],rig=actors?.[i]||actors?.get?.(f.id);
      let powered=f.rail>0,c=powered?colours[f.id].rush:strikeColors[f.id];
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
      if(encoreReady(f)&&!g.finisher)encore(f,g.time);
      if(f.attack&&!g.lock){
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
  function skyTrails(s,c,h){
    if(s.guard||!s.target?.p||!s.from)return;
    let u=clamp((s.t-1.95)/.7);
    for(let j=0;j<2;j++){
      let q=j?s.a:s.target.p,base=j?s.from:s.b;
      let k=clamp((u-(j?.19:0))/(j?.75:.58));
      if(k<=0||k>=1)continue;
      let color=j?h:c;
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
    const c=sonic?cyan:colours[s.f.id][s.type],h=sonic?gold:secondary[s.f.id],span=sonic?4.2:forward?3.15:fall?9.85:7.85;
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
  const helpers={V,Z,UP,tau,beam,ring,aura,orb,ribbon,star,bolt,spill,clamp,smooth,rnd,snow,impact};
  const music=musicFx(T,root,helpers),rushFX=createRushFX(T,root,helpers);
  const {shell,voice}=sonicWaves(T,root,{V,tau,UP,clamp,smooth,rnd,display,beam,orb,aura,ring,ribbon,spill,star,gold});
  const hit=V(),centre=V(),rival=mat.uniforms.rival.value;
  let lastType,prev=-1,locked=false;
  return function update(s,g,actors){
    index=0;sheen.count=0;
    music.start();
    shell.visible=shock.visible=chips.visible=smoke.visible=shards.visible=false;
    // Leave the inked impact frame free of the luminous shell. The two
    // fighters hold at contact, then colour and the shockwave return.
    if(g?.finisher?.special&&g.finisher.elapsed<.122){
      root.visible=false;
      return;
    }
    // Part the streaks over the launched fighter, even as the camera orbits.
    rival.w=0;
    if(s?.struck||s?.t>=1.15&&s.type!=='rush'){
      const rig=actors?.[g?.pair?.indexOf(s.target)];
      if(rig?.chest){
        rig.chest.localToWorld(centre.set(0,.36,0));
        const clear=s.type==='sonic'?.78*smooth((s.t-1.31)/.32):
          (s.type==='fall'||s.type==='crossfire') ? .76*smooth((s.t-1.15)/.2) : 0;
        rival.set(centre.x,centre.y,centre.z,clear+(.98-clear)*smooth((s.t-1.95)/.045));
      }
    }
    if(s&&s.t>=0&&s.t<2.65){
      special(s);
      if(s.struck&&g?.finisher&&g.finisher.type===s.type)finale(s,g.finisher);
    }else{
      locked=false;prev=-1;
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
    if(s.encore&&t<1.12)encore(s.f,s.elapsed,.2+.8*smooth(t));
    if(type!==lastType||t<prev){locked=false;}
    lastType=type;prev=t;
    if(type==='sonic'){
      const contact=voice(s);
      if(t>=1.95){
        if(!locked){hit.copy(contact);locked=true;}
        impact(hit,dir,t-1.95,type,cyan,s.guard?snow:gold,s.guard);
      }
      return;
    }
    const c=colours[s.f.id][type],h=secondary[s.f.id];
    if(type==='rush')return rushFX(s,c,h);
    if(t<1.15){
      charge(a,dir,t,c,h,s);
      music.intro(s,c,h);
      return;
    }
    music.draw(s,c,h);
    if(t>=1.95){
      if(!locked){hit.copy(b).addScaledVector(UP,1.05);locked=true;}
      impact(hit,dir,t-1.95,type,c,h,s.guard);
      if(type==='fall')skyTrails(s,c,h);
    }
  }
}
