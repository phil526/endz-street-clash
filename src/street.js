import {streetLife,commuter} from './street_life.js';
import {districtDetail} from './street_district.js';
import {rainwash,streetCut} from './street_surface.js';
import {vehicles} from './street_transport.js';

// Metres, Y up. Batch the street by painted surface, baking daylight into each vertex.
export function buildStreet(THREE,scene) {
  let seed=470, rnd=()=> (seed=seed*16807%2147483647)/2147483647;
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
  const ink='#172338',slate='#374966',cream='#fff3d9',stone='#e5d7c3';
  const darkRed='#a21d34', busRed='#f2372e',yellow='#ffcc3b';
  // Paint two pavements, road surface, drains, road markings and shadows on a single ground atlas.
  function road(){
    let c=ctx(4096,1024);
    rect(c,'#746e75',0,0,4096,1024);
    for(let i=0;i<400;i++){
      let x=rnd()*4096,z=rnd()*1024,d=15+rnd()*130;
      poly(c,choose(['#facc8410','#34335412','#41345710']),x,z,x+d*.8,z-10,x+d,z+d/3,x+50,z+d*.5);
    }
    for(let i=0;i<125;i++){
      let x=rnd()*4096,y=rnd()*1024;
      c.beginPath();c.moveTo(x,y);for(let j=0;j<8;j++)c.lineTo(x+=rnd()*12,y+=rnd()*24-12);
      c.strokeStyle='#433b554e';c.lineWidth=rnd()*1.8+.5;c.stroke();
    }
    const white='#fff3d8',gold='#ffcc46';
    for(let s of [-1,1]){
      c.save();
      c.translate(2048,512);if(s<0)c.rotate(pi);
      // X, Z metre coordinates
      c.scale(64,1024/10.8);
      for(let z of [5.05,5.22]){
        rect(c,gold,-32,z,43,.093);rect(c,gold,17,z,15,.093);
      }
      for(let x=11;x<17;x+=.9)rect(c,white,x,5.12,.54,.119);
      for(let x of [11,17])rect(c,gold,x,5.05,.093,.36);
      rect(c,'#29244784',-32,5.31,64,.09);
      for(let i=-29;i<32;i+=9){
        rect(c,ink,i,4.66,.56,.34);
        for(let j=0;j<8;j++)rect(c,'#736771',i+.02+j*.067,4.68,.028,.3);
      }
      for(let i of [-8,8]){
        for(let j=0;j<5;j++)rect(c,white,i+j*.565-1.282,0,.29,4.93);
      }
      if(s===1)for(let i=-21;i<22;i+=5)rect(c,white,i,-.061,2.0,.122);
      // Abrasion on old road paint and parallel wheel tracks.
      for(let x=-20;x<20;x+=.042){
        let z=4.62*Math.sin(x*27.48);
        if(Math.abs(x)>6.76&&Math.abs(x)<9.3&&z>0)rect(c,'#51495644',x,z,.064,.126);
        if(z>2)rect(c,'#56465452',x,5.16+Math.sin(x*1527.1)*.1,.067,.098);
      }
      for(let x of [-9.75,9.75]){
        rect(c,white,x,-.01,.096,4.93);
      }
      // Dashed box at the bus stop
      for(let x=18;x<31;x+=1.28)rect(c,gold,x,2,.7,.11);
      rect(c,gold,31,2,.11,3.2);rect(c,gold,18,2,.11,3.2);
      c.save();c.translate(23.5,3.6);c.rotate(-pi/2);
      words(c,'BUS',gold,0,-1.35,1.87,1.82);
      words(c,'STOP',gold,0,1.35,2.42,1.82);c.restore();
      ring(c,'#3e384a',-5.6,2.7,.4);ring(c,'#736a74',-5.6,2.7,.36);ring(c,'#494558',-5.6,2.7,.31,.032);
      for(let x=-5.78;x<=-5.38;x+=.07)for(let y=2.52;y<=2.89;y+=.07)rect(c,'#424157',x,y,.046,.03);
      c.restore();
    }
    // Dappled shadows from the south terrace, bus and trees.
    c.save();c.translate(2048,512);c.scale(64,1024/10.8);
    let rim=c.createLinearGradient(0,-5.4,0,5.4);
    rim.addColorStop(0,'#1315308d');rim.addColorStop(.052,'#19143133');rim.addColorStop(.16,'#1914310d');rim.addColorStop(.56,'#ffac4424');rim.addColorStop(.8,'#19143116');rim.addColorStop(.98,'#19143133');rim.addColorStop(1,'#131530c0');
    rect(c,rim,-32,-5.4,64,10.8);
    poly(c,'#21225358',-34,4.3,-17,4.3,-17,3.1,-8,3.1,-7,4.1,3,4.1,4,3.57,5,3.57,5.5,3.12,21,3.12,23,1,33,1,33,6,-34,6);
    poly(c,'#151934ac',19.95,4.9,22.7,1.21,33.78,1.21,31.05,4.9);
    rect(c,"#171a2ac9",20,2.4,11,2.5);
    for(let x of [-22,-12,8,23]) {
      c.beginPath();c.fillStyle='#17184345';
      for(let i=0;i<140;i++){
        let x1=x+(rnd()-.5)*4,y1=4.8+(rnd()-.5)*4;
        let r=.04+rnd()*.44;c.moveTo(x1+r,y1);c.arc(x1,y1,r,0,pi*2)
      }c.fill();
    }
    poly(c,'#18173360',-6,5.4,-5.82,5.4,-2.74,2.24,-2.64,2.3,-2.05,1.59,-2.46,1.51,-2.92,2.16,-2.86,2.18);
    for(let j=0;j<182;j++){
      let x=rnd()*64-32,z=(2.7+.76*rnd())*(j%2===0?1:-1);
      rect(c,'#231d3121',x,z,rnd()*2.1,rnd()*.05);
    }
    for(let x of [-12,-3,3,12])for(let z of [-2.56,2.56]){
      let ox=x+rnd()*3;
      rect(c,'#2b273b42',ox,z,1.61,.7);rect(c,'#8d828c56',ox+.015,z+.014,1.58,.67);
      rect(c,'#2f223746',ox+.24,z+.15,.4,.32);rect(c,'#1318276e',ox+1.47,z+.03,.13,.089);
    }
    c.restore();noise(c,140000,2.7);
    return c.canvas;
  }
  const asphaltMap=road();
  face(0,0,0,192,10.8,asphaltMap,0,0xffffff,3,1,false,-pi/2);
  const paving=ctx(512,512);
  rect(paving,'#726473',0,0,512,512);
  for(let i=0;i<8;i++)for(let j=-1;j<6;j++){
    let x=j*102.4+51*(i%2),y=i*64;rect(paving,'#fff4dc',x,y,101,63);
    rect(paving,choose(['#c5b7aa','#d1c2b6','#ccc1ad','#cfc2b1']),x+1,y+1,100,62);
  }noise(paving,15000,2);
  for(let d of [-1,1]){
    box(0,.072,d*14.4,192,.144,18,'#a99a8b');
    face(0,.16,d*14.4,192,18,paving.canvas,0,d===1?'#cfc9ed':0xffffff,48,4,true,-pi/2);
    for(let x=-42;x<=42;x++)box(x,.08,d*5.49,.985,.17,.19,choose(['#e1d3ba','#cfc4bc','#c5b8a4']));
    face(0,.162,d*8.47,128,1.25,null,0,d<0?'#9e8793':'#786e80',1,1,false,-pi/2);
  }
  function shade(x,z,w,d,angle=0){face(x,.164,z,w,d,null,angle,'#635871',1,1,false,-pi/2)}
  shade(-6.38,-6.79,1.55,1.09);shade(18.94,5.85,.85,.16,-.68);
  // Repeating London stock brick, stone lintels and sash windows
  const bricks=ctx(512,512);
  rect(bricks,'#cac6bf',0,0,512,512);
  for(let j=0;j<24;j++)for(let i=-1;i<8;i++){
    let x=i*64+32*(j%2),y=512/24*j,v=110+rnd()*112;
    rect(bricks,'#826c66',x,y,62,21);
    rect(bricks,'rgb('+v+','+v+','+v+')',x+1,y+1,61,18);
    rect(bricks,'#fff6cf4e',x+1,y+1,55,1);
  }
  noise(bricks,17500);
  function sash(i){
    let c=ctx(128,192),f=i%2===0?cream:'#e4d2c4';rect(c,ink,0,0,128,192);
    let g=c.createLinearGradient(0,0,0,192);g.addColorStop(0,'#466d99');g.addColorStop(.58,'#739fc2');g.addColorStop(.61,'#374c78');g.addColorStop(1,'#21283e');
    rect(c,i===3?'#fec776':g,6,6,116,180);
    if(i<2){
      for(let x of [5,95])for(let j=0;j<4;j++) rect(c,j%2===0?'#8c878b':'#bfaf9e',x+j*7,8,7,171);
    }else if(i===2){
      for(let j=0;j<11;j++)rect(c,'#abb2b8',8,7+j*7,112,5);
    }
    poly(c,'#daeff638',10,78,118,21,118,69,10,126);
    poly(c,'#daeff638',10,137,118,80,118,90,10,147);
    for(let y of [3,86,181]){rect(c,ink,4,y,120,11);rect(c,f,5,y,118,7)}
    for(let x of i===2?[4,117]:[4,61,117])rect(c,f,x,5,6,181);
    poly(c,'#10152a70',0,0,128,0,128,16,14,16,14,192,0,192);
    return c.canvas;
  }
  let windows=[0,1,2,3].map(sash);
  const stock=['#fd976b','#e7b47e','#ebb375','#bd6347','#e08857','#e9d4b8','#bd6e53','#e69963'];
  let shopData=[
    // Sign, line two, background, type, highlight
    ['BRIXTON','STATION','#142658',cream,busRed],
    ['SOUTHERN FRIED','CHICKEN   •   RIBS   •   WINGS','#da2032',cream,yellow],
    ['OFF LICENCE','FOOD  &  WINE     •     GROCERIES     •     NEWS','#116456',cream,yellow],
    ['CUTS','B A R B E R S','#252235',cream,'#fa4749'],
    ['HIGHER GROUND','R E C O R D   S H O P','#452368',cream,'#ff9d4c'],
    ['THE  VICTORIA','F R E E   H O U S E','#183a38','#fbc677','#e8b572'],
    ['Brixton Market','F R U I T   &   V E G','#b82f40',cream,'#f9ad46'],
    ['LAUNDERETTE','DRY CLEANING     |     SELF SERVICE','#1271a4',cream,'#71d6ea'],
    ['CAFFÈ  BLOOM','ESPRESSO    •    BRUNCH    •    COCKTAILS','#cb723d',cream,'#fec46f']
  ];
  function shopSign([s,m,b,f,a],i){
    let c=ctx(1024,160);
    rect(c,b,0,0,1024,160);rect(c,ink,0,0,1024,8);rect(c,'#0004',0,8,1024,14);
    if(i===0){
      words(c,'BRIXTON',f,512,88,616,72);
      for(let x of [80,944]){ring(c,cream,x,84,48);ring(c,busRed,x,84,32,11);rect(c,'#163785',x-41,76,82,17)}
    }else{
      rect(c,a,9,151,1006,3);
      if(i===1){
        for(let x of [91,933]) {
          ring(c,yellow,x,82,62);ring(c,darkRed,x,82,57);
          words(c,'★',cream,x,82,88,86);
        }
      }
      if(i===3)for(let x of [80,820])for(let k=0;k<4;k++)poly(c,k%2?'#4081cd':busRed,x+k*33,22,x+k*33+33,22,x+k*33+2,143,x+k*33-31,143);
      words(c,s,f,512,66,i===1?686:i===3?443:830,64,i===1||i===6?'italic 900':'900',i===1?ink:null);
      words(c,m,a,512,123,Math.min(710,m.length*18),22);
    }
    noise(c,1300,1.5);return c.canvas;
  }
  const signs=shopData.map(shopSign);
  function shutter(){
    let c=ctx(1024,384);
    rect(c,'#696b85',0,0,1024,384);
    for(let i=0;i<26;i++){
      rect(c,'#9696a1',0,i*15,1024,13);rect(c,'#bec2be',0,i*15,1024,2);
    }
    c.save();c.translate(490,203);c.rotate(-.104);
    for(let i=0;i<300;i++){
      let a=rnd()*pi*2,r=.4+rnd()*.6;ring(c,choose(['#10193b','#4fdad8','#f19e62','#4930a6']),Math.cos(a)*470*r,Math.sin(a)*157*r,rnd()**3*28+2);
    }
    for(let i=0;i<200;i++){
      let x=(rnd()-.5)*775,y=(rnd()-.5)*146;
      rect(c,choose(['#10193b','#4fdad8','#f19e62','#4930a6']),x,y,1+rnd()*5,rnd()*120);
    }
    c.scale(1,1.1);
    let text='SW9',grad=c.createLinearGradient(0,-103,0,98);
    grad.addColorStop(0,'#fff8ad');grad.addColorStop(.49,'#ff9938');grad.addColorStop(.5,'#e94756');grad.addColorStop(1,'#80255d');
    c.font='italic 900 284px Arial';c.lineJoin='round';c.textAlign='center';
    for(let [col,w,y] of [['#7cf1de',71,18],['#321754',58,18],['#090d30',40,0],['#ffeebd',8,0]]){
      c.strokeStyle=col;c.lineWidth=w;c.strokeText(text,0,95+y);
    }
    c.fillStyle=grad;c.fillText(text,0,95);
    poly(c,ink,-443,-142,-375,-116,-341,-166,-310,-117,-261,-150,-294,-79,-398,-85);
    poly(c,yellow,-420,-125,-374,-106,-342,-149,-315,-104,-282,-131,-304,-87,-394,-96);
    c.restore();for(let i=0;i<26;i++){rect(c,'#0a0d2f60',0,i*15,1024,2);rect(c,'#ffffff36',0,i*15+2,1024,2)}
    return c.canvas;
  }
  function glass([s,m,b,f,a],i){
    if(i===4)return shutter();
    let c=ctx(1024,384);
    let grad=c.createLinearGradient(0,0,0,384);grad.addColorStop(0,'#152036');grad.addColorStop(.8,'#40516c');grad.addColorStop(1,'#1c1d34');
    rect(c,grad,0,0,1024,384);
    // Recessed station concourse
    if(i===0){
      rect(c,'#9c958c',0,0,1024,384);
      for(let x of [31,855]){
        rect(c,'#d2c4b0',x,0,139,384);
        for(let j=0;j<384;j+=19)rect(c,'#69677880',x,j,139,1);
        rect(c,ink,x+10,34,119,240);rect(c,'#dfd8c0',x+14,38,111,232);
        rect(c,b,x+23,49,92,21);words(c,x===31?'Travel':'Way out',cream,x+69,59,71,10);
        for(let j=0;j<19;j++)rect(c,'#56536f',x+22,81+j*9,77+rnd()*16,2);
        rect(c,b,x,309,139,75);
        rect(c,'#69657b',x,304,139,4);
        rect(c,'#b1a59f',x,0,11,384);
        rect(c,'#18133833',x,0,139,104);
      }
      for(let x of [182,790])rect(c,'#bdc7cd',x,0,52,384);
      c.clearRect(233,0,558,384);
      rect(c,'#133871',0,0,230,17);rect(c,'#133871',794,0,230,17);
      return c.canvas;
    }
    for(let x=0;x<1024;x+=254){rect(c,cream,x+54,44,140,7);rect(c,'#fdd78366',x+48,41,152,16)}
    if(i===2||i===6){
      for(let y=109;y<306;y+=49){
        for(let x=3;x<1024;x+=23){
          let col=choose(['#ea6555','#c49461','#7b96a1','#efbe61','#779450','#009577']);
          rect(c,col,x,y+rnd()*9,20,41);rect(c,cream,x,y+17,20,10);
          rect(c,'#1923475f',x+16,y,4,42);
        }
        rect(c,'#b49478',0,y+39,1024,7);rect(c,ink,0,y+46,1024,8);
      }
    }
    if(i===1){
      for(let x=98;x<960;x+=161){
        rect(c,darkRed,x,84,147,84);rect(c,yellow,x+3,86,141,11);
        ring(c,'#d07635',x+48,125,21);ring(c,'#f7aa43',x+28,140,14);
        for(let j=0;j<5;j++)rect(c,cream,x+79,103+j*11,55,3);
      }
      rect(c,'#8e4650',50,225,875,116);rect(c,'#c6bdb4',56,218,870,12);
    }
    if(i===7)for(let x=5;x<1000;x+=114){
      rect(c,'#dfd0be',x,153,105,151);ring(c,ink,x+52,220,42);ring(c,'#5b6983',x+52,220,34);rect(c,ink,x+9,158,64,13)
    }
    if(i===5||i===8||i===3)for(let x=59;x<1024;x+=162){
      rect(c,'#e5c082',x,21,4,77);ring(c,'#f5bb67',x,105,24);ring(c,'#fff4bf',x,106,18);
      rect(c,'#c1aba5',x-70,200,132,8);rect(c,ink,x-55,210,25,143);
      rect(c,'#723b45',x-46,162,61,91);rect(c,ink,x-46,241,30,62);
    }
    for(let x=6;x<1024;x+=80)rect(c,'#6298ca48',x,81+rnd()*82,77,246);
    for(let x=-100;x<1024;x+=240){
      poly(c,'#8db8e839',x,374,x+203,0,x+300,0,x+97,374);
      poly(c,'#d2e8f635',x+111,374,x+314,0,x+330,0,x+127,374);
    }
    rect(c,b,0,309,1024,79);rect(c,ink,0,0,1024,29);rect(c,'#1018367b',0,0,1024,60);
    for(let x of [2,187,378,630,817,1002]){
      rect(c,ink,x,0,20,384);rect(c,b,x+3,0,11,384);
    }
    rect(c,'#101735c9',398,21,232,363);
    rect(c,'#91a5b1',413,177,7,116);rect(c,ink,399,319,231,65);
    rect(c,'#bdb6b0',399,24,231,5);
    rect(c,ink,466,147,96,48);words(c,'OPEN',i===1?'#fe6470':cream,514,173,83,23);
    for(let x of [27,836]){
      let p=i===3?'FADE':i===1?'MEAL':i===7?'WASH':i===8?'COFFEE':i===5?'LIVE':'DEAL';
      rect(c,cream,x,109,138,181);rect(c,b,x+5,114,128,171);
      words(c,p,f,x+69,140,109,29);ring(c,a,x+69,215,48);words(c,x===27?'£5':'£3',ink,x+69,217,62,29);
    }
    // Glare, weathering, lintel shadow and handbills
    poly(c,'#f9d39524',25,61,213,61,766,279,597,279);
    poly(c,'#060b3075',0,0,1024,0,1024,111,0,63);
    rect(c,'#050d325d',0,307,1024,77);
    for(let x of [155,475,787]){
      rect(c,'#efdec1',x,31,86,12);rect(c,'#ffa34a3f',x-14,25,114,25);
    }
    noise(c,1700);
    return c.canvas;
  }
  let glazing=shopData.map(glass);
  const tube=ctx(512,512);ring(tube,'#df2833',256,256,190,94);rect(tube,'#152d72',0,205,512,102);words(tube,'UNDERGROUND',cream,256,258,485,47);
  const streetName=ctx(512,144);rect(streetName,'#332d38',0,0,512,144);rect(streetName,cream,6,6,500,132);
  words(streetName,'BRIXTON ROAD',ink,256,55,465,59);words(streetName,'LAMBETH    SW9',darkRed,352,110,265,28);
  // Victorian terraces. The side flag points from each shop towards the road.
  const shops=[];
  function terrace(x,side,w,id,index){
    if(index*side===-2)return;
    const yaw=side===1?0:pi, top=[9.6,10,10.25,12.8][Math.floor(rnd()*4)],zt=-side*(9+rnd()*.28);
    const z=t=>zt+side*t,xx=t=>x+t*side;
    const [,,base,,accent]=shopData[id];
    shops.push({x,id,side,zt,top,index});
    let frontColor=stock[(id+3)%8],near=Math.abs(x)<27;
    box(x,(top+3.5)/2,z(-5),w-.025,top-3.5,10,frontColor,0,0,0,bricks.canvas,3,Math.round((top-3.5)/2));
    box(x,top+.07,z(-4.96),w,.14,10.2,ink);
    box(x,top+.27,z(-4.96),w,.32,10.2,frontColor);
    box(x,top+.47,z(-4.96),w+.02,.12,10.45,stone);
    box(x,top-.17,z(.07),w,.34,.18,stone);
    box(x,3.72,z(.16),w,.27,.45,stone);
    if(id!==0)box(x,1.83,z(-5),w-.025,3.66,9.99,ink);
    else{
      box(x,1.83,z(-7.42),w-.025,3.66,5.09,ink);
      for(let d of [-1,1])box(x+d*2.67,1.83,z(-2.49),1.59,3.66,4.93,'#717285');
      box(x,.14,z(-2.5),5.63,.06,5,'#857a80');
      box(x,3,z(-2.5),5.63,.64,5,'#7f7b80');
      for(let j=0;j<5;j++){
        box(x,2.592,z(-j-.24),3.66,.056,.14,'#fffee7');
        box(x,.178,z(-j-.25),3.66,.009,.012,'#655c62');
        // Ticket barriers with brushed metal, blue glass and amber readers
        let xp=x+(j-2)*.818;
        box(xp,.754,z(-2.15),.266,1.18,1.61,'#8d9aaa');
        box(xp,1.29,z(-2.15),.28,.143,1.64,'#414e6c');
        box(xp,1.306,z(-1.32),.218,.09,.042,yellow);
        box(xp,1.15,z(-1.32),.235,.17,.043,ink);
        box(xp,1.15,z(-1.29),.095,.069,.04,'#29ff99');
        if(j<4)box(xp+.41,.773,z(-2.72),.67,.836,.085,'#334572');
      }
      box(x,2.16,z(-1.55),2.34,.44,.1,'#133871');
      face(x,2.16,z(-1.487),2.26,.411,sign('Victoria   line   ↓','#133871'));
      for(let xp of [-1,1])box(x+xp,2.35,z(-1.55),.03,.53,.03,slate);
      box(x,.18,z(.052),3.64,.019,.099,'#dfc283');
      for(let d of [-1,1]){
        box(x+d*1.76,1.54,z(-1.62),.073,.37,3.19,'#244579');
        box(x+d*1.744,.55,z(-1.62),.091,.916,3.19,'#213756');
        box(x+d*1.719,1.97,z(-1.62),.012,.393,3.19,'#839aba');
      }
      for(let i=0;i<3;i++)box(x,.181,z(-.243-i*.069),3.64,.012,.048,'#b5a45e');
    }
    box(x,3.32,z(.1),w-.08,1.02,.48,base);
    face(x,3.28,z(.355),w-.25,1,signs[id],yaw);
    mark(id===0?'station':id===4?'shutter':'glass',x,1.5,z(.025),side);
    face(x,1.5,z(.025),w-.38,2.68,glazing[id],yaw,side===1?'#f0eefc':'#cbccef');
    breakable=null;
    // Projecting pilasters and deep window frames
    if(near&&id!==4&&id!==0){
      for(let u of [-2.07,-.795,.832,2.035]){
        box(xx(u),1.39,z(.111),.099,2.46,.161,base);
      }
      for(let u of [-2.047,2.047]){
        box(xx(u),.44,z(.158),2.46,.51,.31,base);
        box(xx(u),.708,z(.157),2.48,.067,.388,ink);
      }
      box(xx(-.621),1.28,z(.094),.043,.69,.096,stone);
      box(xx(.02),.188,z(.166),1.46,.06,.29,slate);
    }
    box(x,2.78,z(.15),w,.085,.46,ink);
    box(x,3.84,z(.19),w,.09,.57,cream);
    for(let s of [-1,1]){
      let x1=xx(s*(w/2-.14));
      box(x1,1.49,z(.13),.28,2.68,.35,base);
      if(near){
        box(x1,1.51,z(.31),.142,2.16,.042,id===0?stone:base);
        box(x1,.38,z(.14),.35,.42,.43,ink);
        box(x1,2.58,z(.14),.39,.26,.46,base);
        box(x1,2.68,z(.16),.43,.038,.52,accent)
      }
    }
    if(index===0&&side===1)face(xx(-2.17),4.113,z(.05),1.76,.466,streetName.canvas,yaw);
    // Lintel shadows and bright edges keep the upper storeys legible from the road.
    if(near){
      face(x,top-.61,z(.007),w-.03,.64,bricks.canvas,yaw,'#9a6455',3,.29,true);
      face(x,3.91,z(.008),w-.03,.075,null,yaw,'#583945');
    }
    // Grocery and cafe canvas awnings
    if([2,6,8,5,1].includes(id)){
      mark('awning',x,2.6,z(.15),side);
      let count=near?19:1;
      for(let j=0;j<count;j++){
        let f=(id===2||id===8||id===6)&&j%2===1?cream:base;
        let x1=x+(j-(count-1)/2)*(w-.08)/count;
        box(x1,2.62,z(.78),(w-.08)/count,.075,1.42,f,side*.29);
        box(x1,2.31,z(1.45),(w-.08)/count,.22,.069,f);
      }
      if(near){
        for(let s of [-1,1])line([xx(s*(w/2-.15)),2,z(.25)],[xx(s*(w/2-.15)),2.36,z(1.41)],.028,ink);
        box(x,2.206,z(1.452),w-.07,.035,.078,id===2?base:accent);
        breakable=null;
        shade(x,z(.98),w,1.07);
      }
    }
    breakable=null;
    if(id===3&&near){
      let barber=ctx(128,256);rect(barber,cream,0,0,128,256);
      for(let j=-80;j<360;j+=32)poly(barber,j%64===-16||j%64===48?busRed:'#164394',0,j,128,j-60,128,j-39,0,j+21);
      box(xx(-2.9),2,z(.51),.22,.96,.22,cream);
      box(xx(-2.9),2.51,z(.48),.3,.14,.34,ink);
      box(xx(-2.9),1.49,z(.48),.3,.14,.34,ink);
      face(xx(-2.9),2,z(.63),.216,.94,barber.canvas,yaw);
    }
    if(id===0){
      // Station roundel beside a steel entrance canopy
      for(let i=-3;i<4;i++)box(xx(i*.95),2.74,z(.9),.91,.09,1.69,'#71889c');
      box(x,2.7,z(1.75),w,.19,.16,'#233965');
      for(let s of [-1,1]){
        line([xx(s*2.9),2.8,z(1.72)],[xx(s*2.9),3.84,z(.27)],.03,ink);
      }
      let xp=xx(2.18);
      for(let s of [-1,1])cyl(xp+s*.17,2.08,z(2.43),.048,.064,3.84,ink);
      face(xp,3.65,z(2.52),1.68,1.68,tube.canvas,yaw);
      face(xp,3.65,z(2.34),1.68,1.68,tube.canvas,yaw+pi);
      shade(xp,z(2.43),.65,.3);
    }
    let rows=top>11?3:2;
    for(let j=0;j<rows;j++)for(let i=-1;i<=1;i++){
      let x1=xx(i*w*.312),y=5.4+j*(top-4.1)/rows,h=j===0?1.97:1.73,ww=1.29;
      mark('sash',x1,y,z(.017),side);
      face(x1,y,z(.017),ww,h,choose([windows[0],windows[0],windows[1],windows[2],windows[2],windows[3]]),yaw,0xffffff,1,1,true);
      breakable=null;
      if(near){
        box(x1,y-h/2,z(.09),ww+.24,.115,.32,cream);
        if(!(i===-1&&id===0&&j===0))face(x1+.1,y-h/2-.135,z(.013),ww+.205,.162,null,yaw,'#7c4c49');
        box(x1,y+h/2+.079,z(.075),ww+.26,.19,.22,stone);
        box(x1,y+h/2+.18,z(.08),ww+.38,.064,.28,cream);
        if(index%2)for(let s of [-1,1])box(x1+s*(ww/2+.045),y,z(.06),.098,h,.165,stone);
      }
    }
    // Drainpipe, cornice and chimney stacks
    if(near){
      cyl(xx(-w/2+.06),(top+3.8)/2,z(.13),.063,.063,top-3.8,ink,0,0,0,8);
      for(let y=4.14;y<top;y+=2.05)cyl(xx(-w/2+.06),y,z(.13),.088,.088,.13,slate,0,0,0,8);
      for(let i=0;i<11;i++)box(xx((i-5)*w/11),top-.39,z(.07),.18,.17,.2,stone);
    }
    let cx=xx(-w*.4);
    box(cx,top+.8,z(-1.44),1.4,1.28,.84,frontColor);
    box(cx,top+1.44,z(-1.44),1.5,.18,.94,cream);
    for(let i=-1;i<=1;i++){
      cyl(cx+i*.4,top+1.78,z(-1.44),.106,.15,.58,'#be5732',0,0,0,7);
      if(near)cyl(cx+i*.4,top+2.07,z(-1.44),.137,.137,.085,ink,0,0,0,7);
    }
    if(index%2&&near){
      let xp=xx(1.24);
      line([xp,top,z(-2)],[xp,top+2.6,z(-2)],.034,ink);
      line([xp-.94,top+2.34,z(-2)],[xp+.94,top+2.34,z(-2)],.028,ink);
      for(let j=0;j<6;j++)
        line([xp-.87+.35*j,top+2.34,z(-2.35)],[xp-.87+.35*j,top+2.34,z(-1.65)],.021,ink);
    }
  }
  // Keep the skyline independent of texture noise and browser resolution.
  seed=1792624231;
  for(let i=-7;i<=7;i++){
    terrace(7*i,1,7,[8,2,1,3,4,5,1,0,2,4,6,7,3,8,1][i+7],i);
    terrace(7*i,-1,7,[2,3,1,2,4,8,6,3,4,5,1,2,7,8,5][i+7],i);
  }
  // Stacked market crates, bins, bollards and Victorian lamps
  function fruit(x,z){
    const boxCol='#ae673b',produce=new THREE.IcosahedronGeometry(1,0);
    for(let j=0;j<3;j++){
      let xp=x+.85*j;
      box(xp,.51,z,.78,.7,.55,boxCol);
      for(let y=.21;y<1;y+=.17)box(xp,y,z,.81,.114,.62,'#db9457');
      box(xp,.9,z,.67,.085,.55,ink);
      for(let k=0;k<20;k++){
        let rx=xp+.13*(k%5-2),rz=z+.11*(Math.floor(k/5)-1.5);
        emit(produce,rx,.96+rnd()*.052,rz,.087,.092,.087,choose([['#8bb935','#b7ca2b'],['#ef3a34','#ef5823'],['#ff9430','#ffbd19']][j]),rnd(),rnd(),rnd());
      }
    }
    shade(x+.84,z,2.65,.77);
  }
  fruit(6.54,-7.64);fruit(-8.2,7.76);
  function lamp(x,z,s){
    mark('lamp',x,.16,z);
    let h=4.61;
    cyl(x,h/2+.1,z,.049,.112,h,ink);
    for(let [y,r,t] of [[.21,.246,.1],[.37,.18,.28],[.7,.149,.41],[.96,.134,.13],[1.04,.148,.06],[3.6,.084,.12],[4.4,.119,.13],[4.62,.082,.27]])cyl(x,y,z,r,r*1.14,t,ink);
    cyl(x,4.94,z,.013,.103,.4,ink);
    line([x,4.47,z],[x+.84*s,4.47,z],.041,ink);
    line([x,3.83,z],[x+.54*s,4.47,z],.032,ink);
    line([x+.75*s,4.47,z],[x+.75*s,4.11,z],.026,ink);
    cyl(x+.75*s,4.19,z,.074,.34,.21,ink,0,pi*.25,0,4);
    cyl(x+.75*s,3.85,z,.29,.195,.49,'#ffdc83',0,pi*.25,0,4);
    cyl(x+.75*s,3.56,z,.21,.095,.124,ink,0,pi*.25,0,4);
    for(let a of [-1,1])for(let b of [-1,1])line([x+.75*s+a*.202,4.08,z+b*.201],[x+.75*s+a*.143,3.57,z+b*.143],.018,ink);
    shade(x+.22,z-.12,.93,.16,.7);
    breakable=null;
  }
  for(let x of [-30,-18,-4.82,13,24,35])lamp(x,-5.97,x<0?1:-1);
  for(let x of [-31,-18,-6,6,18,30])lamp(x,5.97,x>0?1:-1);
  for(let s of [-1,1])for(let x of [-18.1,-9.7,-2.7,2.5,7.92,9.96,19.3]){
    let z=s*5.72;
    mark('bollard',x,.16,z);
    cyl(x,.634,z,.069,.089,.97,ink,0,0,0,8);
    cyl(x,1.08,z,.081,.081,.052,stone,0,0,0,8);
    cyl(x,1.16,z,.047,.089,.089,ink,0,0,0,8);
    shade(x+.16,z-.057,.55,.16,.5);
    breakable=null;
  }
  for(let [x,z] of [[4.1,-6.41],[-18.91,-6.13],[-1,6.14],[8.93,6.38]]){
    mark('bin',x,.16,z);
    cyl(x,.74,z,.38,.34,1.15,'#233138');
    cyl(x,1.34,z,.33,.409,.189,ink);
    for(let y of [.31,1.059,1.231])cyl(x,y,z,.39,.39,.026,'#d6b95f');
    box(x,1.14,z,.5,.132,.765,'#0e1826');
    shade(x+.084,z,.9,.8);
    breakable=null;
  }
  // Road bike chained outside the station
  function bike(x,z,col){
    mark('bike',x,.16,z);
    const wheel=new THREE.TorusGeometry(.326,.023,5,23),rim=new THREE.TorusGeometry(.301,.008,3,23);
    const bar=(x0,y0,x1,y1,c=col,r=.025)=>line([x+x0,y0,z],[x+x1,y1,z],r,c,5);
    for(let s of [-1,1]){
      let xp=x+.56*s;
      emit(wheel,xp,.512,z,1,1,1,'#10152a');
      emit(rim,xp,.512,z,1,1,1,'#ceccc9');
      for(let i=0;i<6;i++){
        let dx=Math.cos(i*pi/6)*.306,dy=Math.sin(i*pi/6)*.306;
        bar(.56*s-dx,.512-dy,.56*s+dx,.512+dy,'#768193',.006);
      }
    }
    bar(-.56,.512,-.227,.999);bar(-.56,.512,-.057,.475);
    bar(-.057,.475,-.227,.999);bar(-.227,.999,.348,.95);bar(-.057,.475,.348,.95);bar(.348,.95,.56,.512);
    bar(.348,.95,.29,1.145,ink);bar(.29,1.145,.52,1.13,ink);
    line([x+.52,1.13,z-.167],[x+.52,1.13,z+.167],.019,ink);
    bar(-.21,.94,-.251,1.133,ink);box(x-.226,1.146,z,.252,.055,.157,ink);
    cyl(x-.057,.475,z,.089,.089,.062,ink,pi/2,0,0,10);
    shade(x+.22,z-.111,1.93,.15,.1);
    breakable=null;
  }
  bike(-2.784,-6.398,'#ec9526');bike(8.751,7.312,'#7282ab');
  // Royal Mail style pillar boxes
  for(let [x,z] of [[-10.41,-6.07],[3.19,6.31]]) {
    mark('post',x,.16,z);
    cyl(x,.81,z,.269,.266,1.31,busRed);
    for(let [y,r,h,c] of [[.26,.29,.2,ink],[.41,.28,.085,darkRed],[1.4,.293,.087,darkRed],[1.48,.326,.086,busRed]])cyl(x,y,z,r,r,h,c);
    cyl(x,1.56,z,.18,.33,.077,busRed);
    box(x,1.212,z,.274,.058,.556,ink);
    box(x,.972,z,.192,.285,.54,cream);
    for(let i=0;i<5;i++)box(x,.891+i*.04,z,.146,.011,.553,ink);
    shade(x+.087,z,.56,.58);
    breakable=null;
  }
  const boards=ctx(256,320);
  rect(boards,'#1b2838',0,0,256,320);
  poly(boards,yellow,17,26,237,15,228,85,28,107);
  words(boards,'LUNCH',ink,127,58,173,45,'italic 900');
  words(boards,'SPECIAL',cream,128,134,192,39,'italic 900');
  words(boards,'£4.99',yellow,128,204,196,63,'italic 900');
  words(boards,'CHIPS  +  DRINK',cream,128,272,201,24);
  noise(boards,1900,1.7);
  for(let s of [-1,1])box(-4.61,.69,-7.59+s*.097,.754,1.066,.052,'#563321',s*-.171);
  face(-4.61,.698,-7.436,.69,.873,boards.canvas,0,0xffffff,1,1,false,-.171);
  shade(-4.54,-7.62,.94,.55);
  vehicles({THREE,box,line,cyl,face,ctx,sign});
  // London planes with layered, inked sprays of foliage
  function sprays(sun){
    let c=ctx(512,512),colors=sun?['#2b5139','#4d832f','#8ead25','#c7ce28','#ffe958']:['#163745','#255b51','#60812e','#8db12a','#c5ce43'];
    for(let i=0;i<220;i++){
      let t=rnd()*pi*2,r=Math.pow(rnd(),.67)*195;
      let x=256+Math.cos(t)*r,y=256+Math.sin(t)*r;
      let shade=Math.min(2,Math.floor((525-y-x*.34)/201));
      ring(c,colors[shade],x,y,18+rnd()*39);
    }
    for(let i=0;i<320;i++){
      let t=rnd()*pi*2,r=Math.pow(rnd(),.5)*229;
      let x=256+Math.cos(t)*r,y=256+Math.sin(t)*r;
      let shade=Math.min(3,Math.max(0,Math.floor((742-y*1.26-x*.42+rnd()*95)/186)));
      for(let j=0;j<9;j++){
        let xp=x-11+rnd()*36,yp=y-11+rnd()*36;
        poly(c,colors[shade+(rnd()>.69?1:0)],xp,yp,xp+rnd()*14,yp+2,xp+rnd()*12,yp+14,xp+1,yp+8);
      }
    }
    return c.canvas;
  }
  const leaves=[sprays(false),sprays(true)];
  const crown=new THREE.IcosahedronGeometry(1,0);
  for(let [x,z,h] of [[-8.89,-6.52,5.24],[9.19,-6.8,6.25],[21,-6.76,6],[-26,-6.7,6],[-39,-6.61,5],[-24,6.95,5.76],[-11.43,6.39,5.6],[4.05,6.63,5.92],[23,6.78,5.21],[38,6.74,6.27]]){
    let bark='#4e3b35';
    shade(x+.16,z-.28,1.4,1.1,.3);
    cyl(x,1.73,z,.115,.206,3.41,bark,0,0,.068,8);
    for(let i=0;i<8;i++){
      let a=i*2.51,r=i<6?.83+rnd()*.47:.22;
      let xp=x+Math.cos(a)*r,zp=z+.78*Math.sin(a)*r,y=h+(i<6?-.82+rnd():.84),diam=1.84+rnd()*.73;
      line([x-.09,2.44,z],[xp,y,zp],.084,bark);
      emit(crown,xp,y,zp,diam*.125,diam*.125,diam*.125,i<6?'#456d35':'#739935',rnd(),rnd(),rnd());
      for(let j=0;j<3;j++){
        let yaw=a+j*pi*.666;
        let ox=xp+Math.sin(yaw)*diam*.09,oz=zp+Math.cos(yaw)*diam*.09;
        face(ox,y,oz,diam,diam,leaves[+(i>5||xp<x)],yaw,0xffffff,1,1,false,-.47);
        face(ox,y,oz,diam,diam,leaves[+(i>5||xp<x)],yaw+pi,0xffffff,1,1,false,.47);
      }
    }
  }
  // Service wires with a catenary sag between the chimneys
  for(let [x,dx,y] of [[-26,2,9.6],[25,2,8.5]]) {
    for(let j=0;j<2;j++){
      function p(u){return [x+u*dx+j*.34,y-(1.28+j*.39)*Math.sin(u*pi),u*18.9-9.45]}
      for(let i=0;i<12;i++)line(p(i/12),p((i+1)/12),.016,ink,3);
    }
  }
  // Skyline behind the terraces. Keep rooflines visible during aerial attacks.
  const block=ctx(256,512);
  rect(block,'#b7bac0',0,0,256,512);
  for(let y=0;y<512;y+=64){
    for(let x=0;x<256;x+=64){
      rect(block,choose(['#475478','#354869','#6989ac','#d1ab78']),x+4,y+13,55,40);
      rect(block,'#929dab',x+34,y+13,2,40);
      rect(block,'#27375d',x+4,y+13,55,4);
    }
    rect(block,'#758396',0,y+55,256,5);
  }
  for(let d of [-1,1]){
    for(let i=-6;i<=6;i++){
      let h=11+rnd()*18,x=i*12,z=d*(34+rnd()*21);
      box(x,h/2,z,11,h,12,choose(['#ebdfdc','#cab7b1','#e3bfac','#ebecff','#bac7ef']),0,0,0,block.canvas,1,Math.round(h/15));
      box(x,h+.76,z,6,1.52,7,'#7482a0');
    }
    for(let i=-4;i<=4;i++){
      let x=(57+rnd()*13)*d,z=i*8.2,h=i===0?6+rnd()*2:9+rnd()*8;
      box(x,h*.5,z,9,h,9.2,'#eed6cd',0,0,0,block.canvas);
    }
    box(0,-.86,d*42,216,1.23,65,'#988d8f');
  }
  // Glass skyline at the end of the avenue
  for(let i=0;i<3;i++){
    let h=[26,24.5,22.5][i];
    cyl(72,h/2,-3.4+i*.62,.04,4.1-i*.48,h,['#448fce','#b7dae2','#264284'][i],0,.18+i*.4,0,4);
  }
  const vines=districtDetail({THREE,box,face,cyl,line,ctx,sign,rect,words,poly,ring,rnd,choose,bricks,windows,shops,block,signs,noise,mark,unmark:()=>{breakable=null}});
  const cut=streetCut(THREE,scene);
  const spectators=streetLife(THREE,scene);
  const railTraffic=commuter(THREE,scene,ctx,rect,words,ring);
  const asphalt=rainwash({THREE,ctx,rnd,rect,glazing,signs,shops,bricks,windows});
  // Upload immutable geometry once and leave room in the frame budget for combat effects.
  const district=new THREE.Group();district.name='Brixton';scene.add(district);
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
    let alphaTest=(canvas===vines||canvas===tube.canvas||leaves.includes(canvas)||canvas===glazing[0]) ? .49 : 0;
    batch.geometry=g;
    batch.mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,vertexColors:true,alphaTest}));
    const mat=batch.mesh.material;
    mat.onBeforeCompile=canvas===asphaltMap ? asphalt:cut.clip;
    district.add(batch.mesh);
    batch.p=batch.c=batch.uv=batch.ix=null;
  }
  batches.clear();
  const count=40,drift=new THREE.InstancedMesh(new THREE.PlaneGeometry(.069,.035),new THREE.MeshBasicMaterial({color:0xffd65c,side:THREE.DoubleSide}),count);
  drift.frustumCulled=false;district.add(drift);
  const obj=new THREE.Object3D();
  return function update(t=0,camera,aim,g){
    cut.update(camera,aim,g);
    spectators(t,camera,aim,g);
    railTraffic(t);
    for(let j=0;j<count;j++){
      const age=(t*.089+j*.412)%1;
      obj.position.set(-12+j*37%20+age*6+.6*Math.sin(t+j),.21+(1-age)*5.8,(j%2?1:-1)*(4.43+.58*Math.sin(t+j)));
      obj.rotation.set(j+t*2.2,t*2+j,t*2.6);
      obj.scale.setScalar(Math.min(1,age*9,(1-age)*9));
      obj.updateMatrix();drift.setMatrixAt(j,obj.matrix);
    }
    drift.instanceMatrix.needsUpdate=true;
  };
}
