// Instanced spectators. Four low-poly forms, shared between all bodies and outfits.
export function streetLife(THREE,scene){
  const root=new THREE.Group();root.name='Crowd';scene.add(root);
  function group(geo,n){
    const normal=geo.attributes.normal,c=[];
    for(let i=0;i<normal.count;i++){
      const ny=normal.getY(i),nx=normal.getX(i);
      const sun=ny*.8-nx*.45;
      let k=sun>.35?1.09:sun<-.18?.45:.78;
      c.push(k,k,k<.5?k*1.32:k);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    let mesh=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({vertexColors:true}),n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;mesh.count=0;
    root.add(mesh);
    return mesh;
  }
  const tube=group(new THREE.CylinderGeometry(.57,.45,1,6),300);
  const ball=group(new THREE.IcosahedronGeometry(.5,0),330);
  const body=group(new THREE.SphereGeometry(.5,7,5),220);
  const box=group(new THREE.BoxGeometry(),430);
  const groups=[tube,ball,body,box];
  let color=new THREE.Color(),temp=new THREE.Object3D(),dir=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  const ink='#11172d',denim='#374267',blue='#335ead',mint='#299f99',white='#e6dfcc',russet='#ba3c45',purple='#624075';
  const faces=['#9f6043','#cb8864','#eaa479','#824b38','#db966e','#ad6f52'];
  // x, z, stature, coat, trousers, hairstyle, pose, accent.
  const fans=[
    [-19.1,-7.3,1.71,denim,ink,0,0,'#b8662c'],
    [-8.29,-7.15,1.83,purple,ink,1,1,white],
    [-7.69,-7.42,1.66,white,denim,2,2,russet],
    [-4.03,-7.39,1.78,blue,ink,3,0,white],
    [3.25,-7.18,1.76,ink,denim,4,1,mint],
    [4.88,-7.42,1.68,'#b8662c',ink,1,2,white],
    [5.72,-7.28,1.82,denim,ink,0,0,'#e0902b'],
    [11.1,-6.62,1.81,ink,blue,2,1,white],
    [11.75,-6.99,1.58,'#a03b60',ink,4,2,white],
    [17.28,-7.13,1.76,white,purple,0,0,russet],
    [-16.39,7.19,1.63,white,denim,4,0,blue],
    [-14.94,6.62,1.67,mint,ink,3,1,white],
    [-11.93,7.03,1.79,russet,ink,1,2,white],
    [-5.08,7.34,1.81,ink,mint,3,0,'#b8662c'],
    [-4.5,7.11,1.74,white,denim,0,2,blue],
    [-2.19,6.67,1.67,blue,ink,2,1,white],
    [1.72,7.03,1.85,purple,ink,4,0,russet],
    [5.29,7.14,1.65,ink,denim,0,1,mint],
    [7.41,6.39,1.78,'#b8662c',ink,4,2,white],
    [10.61,7.18,1.78,denim,ink,1,1,white]
  ];

  function draw(mesh,col,shade){
    temp.updateMatrix();
    mesh.setMatrixAt(mesh.count,temp.matrix);
    mesh.setColorAt(mesh.count,color.set(col).multiplyScalar(shade));
    mesh.count++;
  }
  function fan(t,g,aim,n,[x,z,height,coat,legs,hair,pose,accent]){
    if(scene.userData.streetHidden(x,1.2,z))return;
    const s=height/1.8,light=z>0?.77:.94;
    const target=g?.pair?.[n%2]?.p||aim;
    const yaw=(z>0?Math.PI:0)+Math.max(-1,Math.min(1,Math.atan((target?.x-x||0)/(-z))*.86));
    const cs=Math.cos(yaw),sn=Math.sin(yaw),skin=faces[(n*5+1)%faces.length];
    function place(mesh,c,cx,cy,cz,w,h,d,rz=0,rx=0){
      temp.position.set(x+(cx*cs+cz*sn)*s,.167+cy*s,z+(cz*cs-cx*sn)*s);
      temp.scale.set(w*s,h*s,d*s);temp.rotation.set(rx,yaw,rz,'YXZ');draw(mesh,c,light);
    }
    function link(c,ax,ay,az,bx,by,bz,r){
      let dx=bx-ax,dy=by-ay,dz=bz-az;
      let mx=(ax+bx)*.5,mz=(az+bz)*.5;
      dir.set(dx*cs+dz*sn,dy,dz*cs-dx*sn);
      temp.position.set(x+(mx*cs+mz*sn)*s,.167+(ay+by)*.5*s,z+(mz*cs-mx*sn)*s);
      temp.scale.set(r*s,(dir.length()+r*.18)*s,r*s);
      temp.quaternion.setFromUnitVectors(up,dir.normalize());draw(tube,c,light);
    }
    const close=target&&Math.abs(target.x-x)<4;
    const recoil=(close&&g?.super?.t>1.1) ? .122 : 0;
    const phase=t*(2.5+n%5)+n*8.81;
    const bob=.013*Math.sin(phase)+(pose===2?.04*Math.max(0,Math.sin(t*5.75+n)):0)-recoil;
    const lean=.035*Math.cos(phase*.62);
    const y=1.324+bob,faceY=y+.282;
    place(body,'#413949',.11,.002,-.043,.914,.009,.513);
    for(let a of [-1,1]){
      let legX=a*(.142+.017*(n%4)),knee=.511+bob*.45;
      link(legs,legX,.081,-a*.042,legX*.84,knee,.073,.135);
      link(legs,legX*.84,knee,.073,a*.092,y-.478,-.028,.181);
      place(ball,legs,legX*.84,knee,.073,.182,.191,.176);
      place(body,white,legX,.082,.038-a*.042,.187,.14,.334);
      place(box,ink,legX,.036,.038-a*.042,.158,.046,.296);
    }
    place(body,legs,0,y-.442,-.025,.402,.267,.278);
    place(body,coat,.42*lean,y-.2,0,.451,.686,.349,lean);
    place(tube,coat,0,y-.248,0,.373,.427,.268);
    place(tube,ink,0,y-.456,0,.362,.054,.292);
    place(body,accent,lean,y-.016,-.066,.447,.254,.294);
    if(n%2){
      link(ink,-.175,y,.126,.13,y-.349,.155,.052);
      place(box,ink,.081,y-.301,.159,.208,.129,.078,.103);
      place(box,accent,.076,y-.269,.2,.142,.015,.012,.103);
    }else{
      place(box,accent,lean,y-.12,.169,.259,.064,.013);
      place(box,ink,lean,y-.177,.169,.025,.338,.012);
    }
    for(let a of [-1,1]){
      let hx=lean+a*.28,hy=y-.475,hz=.103,ex=a*.261,ey=y-.269,ez=.042;
      if(pose===1){
        ex=a*.256;ey=y-.156;ez=.17;
        hx=lean+a*.062;hy=y+.106+.023*Math.cos(phase*.66);hz=.374;
      }else if(pose===2&&a===1){
        let wave=Math.sin(phase)*.104;
        ex=.461+lean;ey=y+.095+wave;ez=.073;
        hx=.313+lean+wave;hy=ey+.283;hz=.131;
      }else if(pose===0){
        hx=lean+a*.096;hy=y-.266;hz=.157;ex=a*.305;ey=y-.213;ez=.039;
      }
      link(coat,ex,ey,ez,lean+a*.171,y,0,.17);
      place(ball,coat,ex,ey,ez,.168,.183,.158);
      link(coat,hx,hy,hz,ex,ey,ez,.129);
      place(ball,skin,hx,hy,hz,.104,.143,.113);
    }
    if(pose===1){
      let h=y+.145+.023*Math.cos(phase*.66);
      place(box,ink,lean,h,.378,.114,.194,.023);
      place(box,'#a8c0de',lean+.033,h+.064,.395,.022,.033,.008);
    }
    const xx=lean*1.45;
    place(tube,skin,xx,y+.102,0,.134,.175,.142);
    place(body,skin,xx,faceY,.01,.259,.319,.269);
    for(let a of [-1,1])place(box,ink,xx+a*.056,faceY+.009,.127,.051,.016,.027,-.084*a);
    place(box,'#602d31',xx,faceY-.071,.126,.055,.014,.017);
    let hairCol=n%6===0?'#784334':'#201727';
    place(body,hairCol,xx,faceY+.088,-.026,.298,.229,.293);
    if(hair===3){
      for(let i=-2;i<=2;i++)place(ball,hairCol,xx+i*.057,faceY+.145-.028*Math.abs(i),.029,.172,.177,.178);
    }else if(hair===2){
      place(body,hairCol,xx,faceY+.039,-.134,.332,.364,.242);
      place(ball,hairCol,xx,faceY+.22,-.108,.183,.198,.212);
    }else if(hair===1||hair===4){
      place(body,accent,xx,faceY+.111,0,.33,.197,.311);
      place(box,accent,xx,faceY+.081,.124,.262,.033,.228,0,.074);
      place(box,coat,xx,faceY+.127,.144,.056,.048,.018);
    }
  }
  let last=NaN,lastCut=0;
  const viewPos=new THREE.Vector3(),lastPos=new THREE.Vector3();
  function onScreen(camera,[x,z]){
    if(!camera)return true;
    viewPos.set(x,1.1,z).applyMatrix4(camera.matrixWorldInverse);
    const d=-viewPos.z;
    return d>-.9&&Math.abs(viewPos.x)<1.3+d/camera.projectionMatrix.elements[0]&&Math.abs(viewPos.y)<1.45+d/camera.projectionMatrix.elements[5];
  }
  return function crowd(t,camera,aim,g){
    let z=camera?.position.z||0,cut=z>4.8?1:z< -4.8?-1:0;
    if(cut===lastCut&&Math.abs(last-t)<1/24&&(!camera||lastPos.distanceToSquared(camera.position)<.0625))return;
    if(camera)lastPos.copy(camera.position);
    lastCut=cut;last=t;
    for(let m of groups)m.count=0;
    camera?.updateMatrixWorld();
    for(let j=0;j<fans.length;j++)if(onScreen(camera,fans[j]))fan(t,g,aim,j,fans[j]);
    for(let m of groups){
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
  }
}

// Passing commuter trains animate each rail bridge beyond the playable kerbs.
export function commuter(THREE,scene,ctx,rect,words,ring){
  const c=ctx(1024,256);
  rect(c,'#cccfd9',0,0,1024,256);rect(c,'#46516b',0,0,1024,26);
  rect(c,'#f47d2f',0,28,1024,14);rect(c,'#253460',0,211,1024,45);
  for(let i=0;i<8;i++){
    let x=7+128*i;
    if(i===1||i===6){
      rect(c,'#e36524',x,42,114,191);
      for(let d of [0,1]){
        rect(c,'#191b36',x+7+d*57,58,43,86);rect(c,'#546980',x+12+d*57,65,32,71);
      }
      rect(c,'#65363e',x+56,41,3,195);
      continue;
    }
    rect(c,'#20213d',x,57,113,87);rect(c,'#566a8d',x+6,64,101,73);
    rect(c,'#fff0b2',x+6,65,101,7);
    for(let k=0;k<3;k++){
      let u=x+23+k*31;
      ring(c,'#232d49',u,116+(k%2)*5,12);
      rect(c,'#232d49',u-15,127,31,13);
    }
    if(i===3){ring(c,'#e4652a',x+57,178,20,9);rect(c,'#243f7e',x+29,171,56,14)}
  }
  words(c,'SOUTH LONDON', '#283356',584,175,121,17);
  let map=new THREE.CanvasTexture(c.canvas);map.colorSpace=THREE.SRGBColorSpace;
  let shell=new THREE.BoxGeometry(12.9,2.749,3.21);
  let material=new THREE.MeshBasicMaterial({map});
  let train=new THREE.InstancedMesh(shell,material,6),car=new THREE.Object3D();scene.add(train);
  train.frustumCulled=false;
  return function update(t){
    train.count=0;
    for(let d of [-1,1]){
      const phase=(t+(d>0?6.5:3.45))%14;
      if(phase>6.7||scene.userData.streetHidden(14*d,6,21*d))continue;
      for(let k=-1;k<=1;k++){
        let x=d*(14+13.21*k+(phase-3.3)*10.23);
        if(Math.abs(x-14*d)>14.6)continue;
        car.position.set(x,6.984,22*d);car.updateMatrix();train.setMatrixAt(train.count++,car.matrix);
      }
    }
    train.instanceMatrix.needsUpdate=true;
  };
}
