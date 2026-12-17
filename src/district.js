// All venues share the same world units, prop damage and mesh batching.
// One vertex buffer per painted surface keeps the extra scenery off the CPU.
export function district(THREE,scene,seed=470){
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
  const choose=a=>a[Math.floor(rnd()*a.length)], pi=Math.PI;
  const batches=new Map(), geoCache=new Map(), mat=new THREE.Matrix4(), normal=new THREE.Vector3(),
        v=new THREE.Vector3(), rgb=new THREE.Color(), quat=new THREE.Quaternion(), euler=new THREE.Euler();
  const cube=new THREE.BoxGeometry(), plane=new THREE.PlaneGeometry();
  const up=new THREE.Vector3(0,1,0);
  let breakable = null;
  scene.userData.damageable = [];
  function mark(type,x,y,z,side=0){
    breakable={type,x,y,z,side,parts:[]};scene.userData.damageable.push(breakable);
  }
  function emit(g,x,y,z,w,h,d,color,rx,ry,rz,texture=null,u=1,t=1,lit=true) {
    // Keep low-level props in 8 m clusters for independent frustum culling.
    let key=texture||((z<0?100:200)+(y>3.6?30:0)+Math.max(-4,Math.min(4,Math.round(x/8))));
    if(!batches.has(key))batches.set(key,{p:[],c:[],uv:[],ix:[],canvas:texture});
    let {p,c,uv,ix}=batches.get(key),offset=p.length/3;
    let rot=rx?.isQuaternion?rx:quat.setFromEuler(euler.set(rx||0,ry||0,rz||0,'YXZ'));
    mat.compose(v.set(x,y,z),rot,normal.set(w,h,d)); rgb.set(color);
    let a=g.attributes;
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(mat);
      p.push(v.x,v.y,v.z);
      normal.fromBufferAttribute(a.normal,i).applyQuaternion(rot);
      let l=-normal.x*.45+normal.y*.7+normal.z*.55;
      if(!lit)c.push(rgb.r,rgb.g,rgb.b);
      else if(l>.12)c.push(rgb.r*(.92+l*.29),rgb.g*(.86+l*.28),rgb.b*(.84+l*.2));
      else c.push(rgb.r*.50,rgb.g*.54,rgb.b*.73);
      // Blue reflected light beneath awnings and a warm rim along the roofline
      if(Math.abs(v.z)>5.5){
        let occlusion=Math.max(0,Math.min(1,(2.91-v.y)/2.4));
        let eaves=Math.max(0,Math.min(1,(Math.abs(v.z)-7.68)*.9));
        let k=occlusion*(.16+.27*eaves);
        c[c.length-3]*=1-k;c[c.length-2]*=1-k*.82;c[c.length-1]*=1-k*.31;
      }
      if(texture)uv.push(a.uv.getX(i)*u,a.uv.getY(i)*t);
    }
    if(breakable)breakable.parts.push({batch:batches.get(key),start:offset,end:p.length/3});
    if(g.index)for(let i of g.index.array)ix.push(offset+i);
    else for(let i=0;i<a.position.count;i++)ix.push(offset+i);
  }
  const box=(x,y,z,w,h,d,color,rx=0,ry=0,rz=0,texture=null,u=1,t=1)=>emit(cube,x,y,z,w,h,d,color,rx,ry,rz,texture,u,t);
  const face=(x,y,z,w,h,texture,ry=0,color=0xffffff,u=1,t=1,lit=false,rx=0)=>emit(plane,x,y,z,w,h,1,color,rx,ry,0,texture,u,t,lit);
  function cyl(x,y,z,r1,r2,h,color,rx=0,ry=0,rz=0,n=12){
    let r=Math.max(r1,r2),key=[r1/r,r2/r,n].join();
    if(!geoCache.has(key))geoCache.set(key,new THREE.CylinderGeometry(r1/r,r2/r,1,n));
    emit(geoCache.get(key),x,y,z,r,h,r,color,rx,ry,rz);
  }
  function line(a,b,r,c,n=6){
    let dir=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),length=dir.length();
    cyl((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,r,length,c,quat.setFromUnitVectors(up,dir.normalize()),0,0,n);
  }
  function ctx(w,h){
    let v=document.createElement('canvas');v.width=w;v.height=h;return v.getContext('2d');
  }
  function rect(c,f,x,y,w,h){c.fillStyle=f;c.fillRect(x,y,w,h)}
  function poly(c,f,...p){c.fillStyle=f;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.fill()}
  function ring(c,f,x,y,r,line=0){c.beginPath();c.arc(x,y,r,0,pi*2);if(line){c.lineWidth=line;c.strokeStyle=f;c.stroke()}else{c.fillStyle=f;c.fill()}}
  function words(c,str,col,x,y,w,h,style='900',edge=null){
    c.save(); c.font=style+' 100px Arial,sans-serif'; c.textAlign='center'; c.textBaseline='middle';
    c.translate(x,y);c.scale(w/c.measureText(str).width,h/71);c.fillStyle=col;
    if(edge){c.lineWidth=8;c.strokeStyle=edge;c.strokeText(str,0,0)} c.fillText(str,0,0);c.restore();
  }
  function sign(text,bg,fg='#fff',w=512,h=128){let c=ctx(w,h);rect(c,bg,0,0,w,h);words(c,text,fg,w/2,h*.52,w*.92,h*.66);return c.canvas}
  function noise(c,count,size=2){
    const w=Math.min(256,c.canvas.width),h=Math.min(256,c.canvas.height),noiseLayer=ctx(w,h);
    for(let i=0;i<count*w*h/(c.canvas.width*c.canvas.height);i++)rect(noiseLayer,rnd()>.5?'#ffecbd1f':'#1512312d',rnd()*w,rnd()*h,rnd()*size+1,1+rnd()*size*.62);
    c.fillStyle=c.createPattern(noiseLayer.canvas,'repeat');c.fillRect(0,0,c.canvas.width,c.canvas.height);
  }

  function unmark(){breakable=null}
  function finish({name='',clip,alpha=[],signs=[],tune}={}){
    const district=new THREE.Group();district.name=name;scene.add(district);
    for(let batch of batches.values()){
      const {canvas,p,c,uv,ix}=batch;
      let g=new THREE.BufferGeometry(),map=null;
      g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
      if(canvas){
        map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
        map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=(canvas.width===4096||signs.includes(canvas))?2:1;
        g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      }
      g.setIndex(ix);
      let alphaTest=(alpha.includes(canvas)) ? .49 : 0;
      batch.geometry=g;
      batch.mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,vertexColors:true,alphaTest}));
      const mat=batch.mesh.material;
      if(clip)mat.onBeforeCompile=clip;
      tune?.(mat,canvas);
      district.add(batch.mesh);
      batch.p=batch.c=batch.uv=batch.ix=null;
    }
    batches.clear();
    return district;
  }
  return {box,face,cyl,line,ctx,rect,poly,ring,words,sign,rnd,choose,noise,emit,mark,unmark,finish,reseed:n=>{seed=n}};
}
