import {district} from './district.js'
import {streetCut} from './street_surface.js'

const {PI,sin,cos}=Math
const sides=[-1,1],ink='#0c0921',steel='#433969',gold='#ffb240',amber='#ff6e27',cream='#fff7be',violet='#bb76ff'
const beats=140/60*PI*2

function paintYard({ctx,rect,ring,poly,words,rnd,choose,noise}){
  function glow(c,x,y,w,h,tint){
    c.save();c.translate(x,y);c.scale(w,h)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+'00')
    rect(c,g,-1,-1,2,2);c.restore()
  }
  const floor=ctx(2048,768)
  // Weathered concrete and expansion joints, laid in four-metre slabs.
  rect(floor,'#201837',0,0,2048,768)
  for(let x=0;x<2048;x+=160)for(let y=-16;y<768;y+=160){
    rect(floor,choose(['#5d536c','#534a68','#594e63','#564863']),x+1,y+1,158,158)
    rect(floor,'#988296',x+1,y+1,157,1)
    for(let i=0;i<57;i++){
      const u=x+rnd()*144,v=y+rnd()*144,d=4+rnd()*26
      poly(floor,i%2?'#20132718':'#eab06608',u,v,u+d,v-d*.15,u+d*.6,v+4,u-6,v+1)
    }
  }
  for(let i=0;i<175;i++){
    let x=2048*rnd(),y=768*rnd()
    floor.beginPath();floor.moveTo(x,y)
    for(let j=0;j<8;j++)floor.lineTo(x+=7*rnd()-2,y+=14*rnd()-6)
    floor.strokeStyle='#160e2247';floor.lineWidth=.8;floor.stroke()
  }
  floor.save();floor.translate(1024,384)
  // A painted 12-inch record forms the centre of the dance floor.
  ring(floor,'#1f1b39b0',0,0,158)
  for(let j=0;j<22;j++)ring(floor,j%3?'#482f4f9e':'#8a637459',0,0,68+j*3.9,1)
  ring(floor,'#ead49d',0,0,153,4)
  ring(floor,'#f6a636',0,0,160,2)
  ring(floor,'#d36c35',0,0,58)
  ring(floor,ink,0,0,58,4)
  ring(floor,'#fed28c',0,0,50,2)
  const record=ctx(384,384)
  ring(record,'#d36c35',192,192,191)
  ring(record,ink,192,192,186,9)
  ring(record,'#ffe6a5',192,192,168,5)
  words(record,'E3',cream,192,200,202,120,'italic 900',ink)
  words(record,'B O W    •    L O N D O N',cream,192,94,157,13)
  words(record,'1 4 0    B P M',cream,192,291,102,12)
  noise(record,4900,2)
  for(let j=0;j<96;j++){
    rect(floor,gold,0,164,j%4?2:4,j%4?5:9)
    floor.rotate(PI/48)
  }
  floor.restore()
  for(const s of sides){
    floor.save();floor.translate(1024,384);floor.rotate(s===1?PI:0)
    rect(floor,'#20182f',-1024,199,2048,54)
    rect(floor,'#dda34c',-1024,189,2048,3)
    for(let x=-1024;x<1024;x+=29)poly(floor,'#dc983d',x,201,x+15,201,x+30,222,x+15,222)
    for(let x=-840;x<=840;x+=420){
      rect(floor,ink,x-92,150,184,23)
      words(floor,'BOW    •    LONDON   E3','#e2dac9',x,162,163,12)
    }
    for(let i=0;i<2;i++){
      const m=i?1:-1
      for(let j=0;j<4;j++){
        const x=m*(238+j*99)
        rect(floor,'#afa4a9',x,11,3,66)
        for(let k=0;k<7;k++)rect(floor,'#ded1b3',x,20+k*8,m*9,1.5)
      }
    }
    rect(floor,'#24102c',-1024,235,2048,190)
    for(let x=-880;x<=880;x+=220){
      glow(floor,x,197,136,182,x%440?'#ff701d9a':'#833aff84')
      glow(floor,x,200,83,165,x%440?'#ffffb946':'#eb6fbf44')
    }
    floor.restore()
  }
  for(let i=0;i<1350;i++){
    const x=rnd()*2048,y=rnd()*768
    rect(floor,choose(['#140e294d','#fff4cb2c','#eb9e522b']),x,y,rnd()*18,.8+rnd())
  }
  noise(floor,86000,3)

  // Radiating courses of engineering brick over the actual recessed tunnels.
  const arch=ctx(1024,720)
  rect(arch,'#28192d',0,0,1024,720)
  for(let y=0;y<720;y+=14)for(let x=-18*(y%28?1:0);x<1024;x+=36){
    rect(arch,choose(['#86424b','#955053','#6d3549','#65405a','#6b3a46']),x+1,y,34,12)
    rect(arch,'#e092744f',x+2,y,33,1)
    rect(arch,'#27113757',x+1,y+10,34,2)
  }
  for(let i=0;i<160;i++)rect(arch,'#160a2148',rnd()*1024,rnd()*720,1+rnd()*11,22+rnd()*187)
  arch.save();arch.translate(512,553)
  for(let j=0;j<59;j++){
    arch.rotate(-PI/59)
    rect(arch,'#24132c',412,0,63,25)
    rect(arch,choose(['#a3564b','#bc6e5e','#8b4550']),416,1,56,21)
    rect(arch,'#f4a7687d',417,2,54,2)
  }
  arch.restore()
  for(const s of sides){
    const x=512+s*443
    for(let y=553;y<720;y+=20)rect(arch,'#a95950',x-28,y,56,17)
    rect(arch,'#351c37',x-38,543,76,24)
    rect(arch,'#ca8469',x-38,542,76,7)
    rect(arch,'#654157',x-38,548,76,12)
    glow(arch,x,623,214,521,s===1?'#ff693cce':'#a753ffb3')
  }
  for(let x=0;x<1024;x+=71)rect(arch,'#d2a2a2',x,39,68,16)
  noise(arch,54000,2)
  arch.globalCompositeOperation='destination-out'
  arch.beginPath();arch.arc(512,553,412,PI,2*PI);arch.lineTo(924,720);arch.lineTo(100,720)
  arch.fillStyle='#000';arch.fill()

  // Separate timber boxes and grille faces let the sound system read in profile.
  const speaker=ctx(256,320)
  rect(speaker,'#090716',0,0,256,320)
  rect(speaker,'#3a324e',6,4,244,309)
  rect(speaker,'#181428',9,9,238,299)
  for(let x of [19,237])for(let y of [20,209,295])ring(speaker,'#9890b5',x,y,3)
  for(const [radius,tint] of [[105,'#060414'],[99,'#a67968'],[94,'#332848'],[83,'#101022'],[78,'#292441'],[68,'#141328'],[33,'#090815'],[28,'#38325c']]){
    ring(speaker,tint,128,119,radius)
    speaker.save();speaker.beginPath();speaker.arc(128,119,radius-2,PI*1.14,PI*1.74)
    speaker.strokeStyle=radius>88?gold:'#ad7bfc8a';speaker.lineWidth=3;speaker.stroke();speaker.restore()
  }
  rect(speaker,'#090717',22,241,212,46)
  for(let x=28;x<230;x+=9)rect(speaker,'#353052',x,242,3,44)
  rect(speaker,amber,98,227,60,11)
  words(speaker,'E3',gold,128,120,31,17,'italic 900')
  noise(speaker,4700,1)

  function mural(text,col,bg){
    const c=ctx(768,384)
    rect(c,bg,0,0,768,384)
    for(let j=0;j<220;j++){
      const x=rnd()*768,y=rnd()*384
      ring(c,j%2?'#cf5e5828':'#0c0b1c39',x,y,rnd()**4*90+1)
      rect(c,'#05031655',x,y,2,rnd()*71)
    }
    for(let j=0;j<18;j++){
      const x=rnd()*768
      poly(c,j%2?'#e7a43851':'#a455ed6b',x-90,349,x+70,rnd()*240,x+40,214,x+129,157)
    }
    c.save();c.translate(384,206);c.rotate(-.115);c.transform(1,0,-.25,1,0,0)
    c.textBaseline='middle';c.textAlign='center';c.font='220px Brush,Impact,sans-serif'
    c.scale(581/c.measureText(text).width,1)
    c.lineJoin='round'
    for(const [y,w,tint] of [[28,39,ink],[13,32,col],[0,22,ink],[0,4,cream]]){
      c.strokeStyle=tint;c.lineWidth=w;c.strokeText(text,0,y)
    }
    c.fillStyle=col;c.fillText(text,0,0);c.restore()
    for(let y=2;y<384;y+=9)rect(c,'#0c0a233e',0,y,768,2)
    noise(c,16000,2);return c.canvas
  }
  const art=[mural('RELOAD',gold,'#542e5d'),mural('140',violet,'#633140')]
  const logo=ctx(768,288)
  rect(logo,'#110a26',0,0,768,288)
  for(let x=0;x<768;x+=9)for(let y=0;y<288;y+=9)ring(logo,'#501f48',x,y,1.9)
  glow(logo,384,120,425,197,'#f4501da8')
  for(let x of [0,761])rect(logo,gold,x,0,7,288)
  for(let y of [0,281])rect(logo,amber,0,y,768,7)
  for(const [y,c] of [[142,'#701935'],[132,'#ff6f20'],[124,'#ffc735'],[119,'#fff6b1']])
    words(logo,'BOW',c,387,y,520,165,'italic 1000')
  words(logo,'S O U N D    S Y S T E M',cream,384,246,440,27)
  for(let x of [73,690]){
    poly(logo,gold,x+4,57,x+41,57,x+9,110,x+37,110,x-30,195,x-9,133,x-37,133)
  }
  const city=ctx(384,512)
  rect(city,'#1a1640',0,0,384,512)
  for(let y=5;y<512;y+=19)for(let x=4;x<384;x+=16){
    rect(city,rnd()<.77?'#30204a':choose(['#e9a662','#b29ddd','#8271a4','#f9cc96']),x,y,11,11)
  }
  return {floor:floor.canvas,record:record.canvas,arch:arch.canvas,speaker:speaker.canvas,logo:logo.canvas,art,city:city.canvas}
}

// Each bank has local x pointing to the viewer's right and d measured
// outwards from the lane. Both ends of the yard carry a second sound system.
export function buildBow(T,scene){
  const a=district(T,scene,140),cut=streetCut(T,scene)
  const {box,face,cyl,line,rnd,choose,sign,ctx,rect,ring,mark,unmark}=a
  const art=paintYard(a)
  const lamps=[],crowd=[],meters=[]
  const danger=sign('HIGH VOLTAGE',gold,ink,256,64)
  const krew=sign('///  BOW   •   E3  ///',ink,cream,512,80)
  const zone=sign('MILE END    •    E3','#542968','#ffddd0',512,80)
  const road=sign('FAIRFIELD   ROAD    E3',cream,ink,512,80)
  const violetSky=ctx(1024,512),gradient=violetSky.createLinearGradient(0,0,0,260)
  gradient.addColorStop(0,'#0a071f');gradient.addColorStop(.61,'#1e1046')
  gradient.addColorStop(.83,'#6f368a');gradient.addColorStop(1,'#ef705e')
  rect(violetSky,gradient,0,0,1024,512)
  for(let j=0;j<350;j++)ring(violetSky,'#fffec281',rnd()*1024,rnd()*211,.1+rnd()*.49)
  for(let j=0;j<270;j++){
    const x=rnd()*1024,y=185+rnd()*51
    rect(violetSky,choose(['#7f32855e','#3918484a','#ec789143']),x,y,8+rnd()*68,1+rnd()*3)
  }
  const skyMap=new T.CanvasTexture(violetSky.canvas)
  skyMap.colorSpace=T.SRGBColorSpace
  const sky=new T.Mesh(new T.SphereGeometry(133,48,26),new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,fog:false,depthWrite:false}))
  sky.renderOrder=-10;scene.add(sky)
  // Silhouette of the financial district, including its illuminated pyramid.
  for(let i=0;i<36;i++){
    const theta=(i+rnd()*.37)*PI/18,d=36+rnd()*18
    const x=sin(theta)*d,z=cos(theta)*d,w=3+rnd()*5,h=6+18*rnd()
    box(x,h*.5,z,w,h,w,choose(['#564181','#8469ac','#c99ba4']),0,0,0,art.city)
    box(x,h+.41,z,w*.75,.9,w*.8,ink)
    if(i%2===0)box(x,h+1.15,z,.18,.22,.16,amber)
  }
  box(39,13.4,-4.3,5.8,26.8,5.8,'#d8c9ea',0,0,0,art.city)
  cyl(39,28.5,-4.3,.08,4.15,3.5,'#95698c',0,PI/4,0,4)
  box(39,30.3,-4.3,.22,.23,.21,'#ff5977')
  box(0,-.13,0,80,.18,39,'#2b183b')
  for(const s of sides){
    box(0,3.8,s*17.1,66,8.4,.25,'#260e3d')
    box(s*31,1.5,0,.25,3,35,'#2c1542')
  }
  face(0,0,0,51.2,19.2,art.floor,0,0xffffff,1,1,false,-PI/2)
  face(0,.001,0,2.96,2.96,art.record,0,0xffffff,1,1,false,-PI/2)
  function bank(side,end){
    const yaw=end?-side*PI/2:side===1?0:PI
    const local=(x,y,d)=>end?[side*d,y,side*x]:[side*x,y,-side*d]
    const block=(x,y,d,w,h,b,c,rot=0)=>box(...local(x,y,d),w,h,b,c,0,yaw,rot)
    const paint=(x,y,d,w,h,tex)=>face(...local(x,y,d),w,h,tex,yaw)
    const cable=(x,y,d,u,v,b,r,c)=>line(local(x,y,d),local(u,v,b),r,c,5)
    const stage=end?24:8.25
    function stack(x,d,n){
      block(x,.14,d,1.35,.29,1.25,ink)
      for(let j=0;j<n;j++){
        const y=1.02+j*1.48
        block(x,y,d,1.2,1.47,1.12,'#281d42')
        paint(x,y,d-.565,1.18,1.46,art.speaker)
        for(const m of sides){
          block(x+m*.605,y,d,.036,1.43,1.18,"#2b2344")
          block(x+m*.636,y,d-.54,.03,1.44,.07,m===1?"#c07a79":"#8e64d3")
          block(x+m*.637,y,d,.03,.19,.39,ink)
          block(x+m*.656,y+.07,d,.025,.04,.35,steel)
        }
      }
      block(x,.29+n*1.48,d,1.26,.065,1.2,gold)
    }
    function front(x,h,d,c){
      block(x,h,d,.55,.4,.49,steel)
      cyl(...local(x,h,d-.27),.216,.204,.19,ink,PI/2,yaw,0,10)
      cyl(...local(x,h,d-.38),.168,.168,.04,c,PI/2,yaw,0,10)
      lamps.push({p:local(x,h,d-.41),side,end,c,x})
    }
    function truss(x,d,y,h){
      block(x-.19,y,d,.07,h,.085,'#9068ab')
      block(x+.19,y,d,.07,h,.085,'#6a5e90')
      const n=Math.ceil(h/.51)
      for(let i=0;i<n;i++)block(x,y+h*((i+.5)/n-.5),d,.045,h/n*1.2,.06,steel,i%2?.68:-.68)
    }
    function barrier(x,d,band){
      block(x,.95,d,2.32,.095,.087,'#b994ae')
      block(x,.25,d,2.32,.06,.07,'#664667')
      block(x-.98,.54,d,.083,.85,.071,steel)
      block(x+.98,.54,d,.083,.85,.071,steel)
      block(x,.58,d,2.3,.54,.06,'#251d3a')
      if(band)paint(x,.58,d-.048,2.23,.423,krew)
      else for(let j=-3;j<=3;j++)block(x+j*.31,.58,d-.05,.126,.48,.03,gold,-.46)
    }
    if(!end){
      // Receding undercrofts with a brick facade and a second, darker arch.
      for(let j=-2;j<=2;j++){
        const x=11*j
        paint(x,3.87,10.05,11,7.74,art.arch)
        paint(x,3.87,13.7,11,7.74,art.arch)
        block(x-5.45,3.7,12.07,1.96,7.4,4.01,'#341838')
        block(x,6.94,12.14,9.06,1.55,4.07,'#25152f')
        for(let k=0;k<17;k++){
          const angle=(k+.5)*PI/17,X=x+4.46*cos(angle),Y=1.8+4.46*sin(angle)
          block(X,Y,10,.9,.142,.4,k%2?'#642b4f':'#421c4a',angle-PI*.5)
          block(X,Y,10.43,.83,.06,.15,k%3===0?cream:gold,angle-PI*.5)
          block(X,Y,12.87,.84,.07,.2,violet,angle-PI*.5)
        }
        if(j){
          block(x,2.24,13.42,8.93,4.45,.12,ink)
          paint(x,2.21,13.34,8.69,4.3,art.art[(j>0)===(side>0)?1:0])
          for(const m of sides){
            const u=x+m*3.55
            stack(u,9.02,2)
            front(u,3.74,8.62,m===1?violet:gold)
            truss(u,9.44,3.42,1.3)
          }
        }
        block(x+5.29,2.72,9.89,.49,5.4,.42,'#382447')
        block(x+5.43,2.72,9.64,.072,5.21,.065,'#cb7994')
        paint(x+5.29,2.23,9.55,1,.31,danger)
        paint(x+5.29,4.54,9.55,2.3,.4,j%2?zone:road)
      }
      for(const y of [7.45,7.8,8.09,8.68])block(0,y,10.05,55,y===7.8?.25:.08,.24,y>7.9?steel:'#aa6878')
      for(let x=-27;x<=27;x+=1.5)block(x,8.21,10.05,.054,1,.07,ink)
      for(let x=-24;x<=24;x+=8){
        block(x,9.4,11.7,.12,3.8,.18,ink)
        block(x,11.1,11.4,.14,.16,2.55,steel)
        block(x,11.34,11.9,.12,.11,.12,amber)
      }
      for(const d of [10.39,11.79])block(0,11.04,d,76,.032,.031,ink)
      for(let i=-8;i<=8;i++){
        const x=i*2.4
        barrier(x,5.89,i%2===0)
        const [u,v,w]=local(x+1.2,0,5.23)
        mark('bollard',u,v,w)
        block(x+1.2,.32,5.23,.16,.64,.16,ink)
        block(x+1.2,.58,5.23,.17,.084,.17,amber)
        block(x+1.2,.12,5.23,.24,.23,.24,steel)
        unmark()
      }
    }else{
      for(let i=-3;i<=3;i++)barrier(i*2.4,21.3,i%2===0)
      // The far end of the lane always has a readable landmark in Street Run.
      block(0,2.13,25.6,19.6,4.4,.56,steel)
      for(const m of sides){
        paint(m*6.73,2,25.14,5.8,3.8,art.art[m>0?1:0])
        truss(m*5.53,23.8,3.6,7.2)
        stack(m*6.81,23,2)
        cable(0,6.28,24,m*7.6,4.52,24,.049,steel)
        front(m*5.53,6.12,23.4,m===1?violet:gold)
      }
      block(0,6.34,23.97,11.46,.3,.15,steel)
    }
    for(const m of sides){
      stack(m*3.34,stage,3)
      stack(m*4.61,stage+.52,2)
      front(m*3.34,4.98,stage-.02,m===1?gold:violet)
      truss(m*2.57,stage+.15,2.7,5.4)
      block(m*2.57,2.56,stage-.02,.073,4.97,.08,m===1?violet:amber)
      block(m*4.04,.3,stage-1.37,.16,.6,.23,steel)
      for(let j=0;j<7;j++)block(m*(1.36+j*.108),2.47,stage+.37,.056,.62,.064,j%2?amber:violet)
    }
    block(0,5.16,stage+.13,5.46,.17,.15,steel)
    block(0,3.61,stage+.28,4.71,1.42,.22,ink)
    paint(0,3.61,stage+.13,4.64,1.35,art.logo)
    // Raised DJ booth, twin decks and a reactive LED wall.
    block(0,.47,stage+.55,5.2,.95,2,ink)
    block(0,1.44,stage-.25,4.65,1,.83,steel)
    block(0,1.67,stage-.72,4.46,.55,.14,ink)
    block(0,2.01,stage-.25,4.8,.11,.93,ink)
    for(const m of sides){
      cyl(...local(.66*m,2.103,stage-.33),.27,.28,.064,steel,0,0,0,12)
      block(.72*m,2.13,stage-.46,.12,.04,.09,amber)
    }
    for(let k=0;k<31;k++)meters.push([local((k-15)*.141,1.42,stage-.815),yaw,k])
    crowd.push([local(0,.95,stage+.28),yaw,1.05,true])
    const span=end?10:27
    for(let j=-span;j<=span;j++){
      if(Math.abs(j)<3&&!end)continue
      crowd.push([local(j*.7+rnd()*.22,.05,(end?22:6.52)+rnd()*.6),yaw,.89+rnd()*.21,false])
    }
  }
  for(const s of sides){bank(s,false);bank(s,true)}
  a.finish({name:'Bow Rail Arches',clip:cut.clip,alpha:[art.arch,art.record],signs:[art.floor,art.logo,art.speaker,art.record],
    tune:(mat,canvas)=>{if(canvas===art.floor||canvas===art.record)mat.map.anisotropy=4}})
  const animate=party(T,scene,a,crowd,meters,lamps)
  return (t,camera,target,g)=>{
    cut.update(camera,target,g)
    sky.position.copy(camera.position)
    animate(t,camera,g)
  }
}

// The back line follows the same pulse as the crowd. Bodies share two
// sets of instanced geometry and are culled together on a foreground cut.
function party(T,scene,{ctx,rect,ring,rnd},crowd,meters,lamps){
  const obj=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0)
  const layers=[]
  function instances(geometry,count,settings={}){
    const group=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(settings),count)
    group.frustumCulled=false;group.instanceMatrix.setUsage(T.DynamicDrawUsage)
    layers.push(group);scene.add(group);return group
  }
  function rim(geo){
    const cols=[],normal=geo.attributes.normal
    for(let j=0;j<normal.count;j++){
      const y=normal.getY(j),x=normal.getX(j)
      const light=y>.45?1.54:x<-.28?.84:x>.28?.42:.62
      cols.push(light*(x<0?1.4:.74),light*.78,light*(x>0?1.65:1.12))
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(cols,3))
    return geo
  }
  const rectangles=instances(new T.BoxGeometry(),crowd.length*10+meters.length*2)
  const people=instances(rim(new T.CylinderGeometry(.54,.45,1,5)),crowd.length*10,{vertexColors:true})
  const heads=instances(rim(new T.IcosahedronGeometry(.5,0)),crowd.length*4,{vertexColors:true})
  const point=new T.Vector3(),direction=new T.Vector3()
  function push(group,tint,lum=1){
    obj.updateMatrix()
    group.setMatrixAt(group.count,obj.matrix)
    group.setColorAt(group.count++,color.set(tint).multiplyScalar(lum))
  }
  const frustum=new T.Frustum(),bounds=new T.Sphere(new T.Vector3(),1.52)
  function spectator([p,yaw,size,dj],i,time,bass){
    if(scene.userData.streetHidden(p[0],1,p[2]))return
    bounds.center.set(p[0],p[1]+1,p[2])
    if(!frustum.intersectsSphere(bounds))return
    const c=cos(yaw),s=sin(yaw)
    const pose=i%6,phase=time*beats*(i%4===0?1:.5)+i*.37
    const beat=.5+.5*cos(phase)
    const lift=pose===2||dj?0:Math.max(0,beat-.46)*.21+bass*.16
    const lean=.077*sin(phase*.53)
    const skin=['#a16662','#683e50','#d59768','#78455a','#b67d73'][i%5]
    const coat=dj?'#ffe261':['#37295d','#252349','#832853','#553a85','#211939','#793d4d','#392350'][i%7]
    const trim=i%2===0?gold:violet
    function place(group,tint,x,y,z,w,h,d){
      obj.position.set(p[0]+(x*c+z*s)*size,p[1]+y*size,p[2]+(z*c-x*s)*size)
      obj.scale.set(w*size,h*size,d*size);obj.rotation.set(0,yaw,0)
      push(group,tint)
    }
    function segment(ax,ay,az,bx,by,bz,w,tint){
      const x=(ax+bx)*.5,z=(az+bz)*.5,dx=bx-ax,dz=bz-az
      obj.position.set(p[0]+(x*c+z*s)*size,p[1]+(ay+by)*.5*size,p[2]+(z*c-x*s)*size)
      direction.set(dx*c+dz*s,by-ay,dz*c-dx*s)
      obj.scale.set(w,direction.length()+w*.2,w).multiplyScalar(size)
      obj.quaternion.setFromUnitVectors(up,direction.normalize())
      push(people,tint)
    }
    const h=1.36+lift
    place(people,coat,lean*.67,h-.28,0,.49,.71,.39)
    place(heads,skin,lean,h+.2,.043,.308,.372,.322)
    place(heads,ink,lean,h+.277,-.016,.348,.302,.33)
    if(pose===1||dj||pose===4){
      place(rectangles,dj?ink:coat,lean,h+.297,.154,.31,.038,.151)
      place(rectangles,trim,lean,h+.311,.227,.28,.01,.009)
    }
    place(rectangles,ink,lean,h+.21,.181,.197,.035,.024)
    place(rectangles,trim,lean,h+.221,.195,.123,.007,.007)
    if(pose%2)place(rectangles,trim,lean,h-.073,.198,.184,.028,.026)
    else place(rectangles,ink,lean,h-.215,.177,.026,.457,.052)
    for(const side of sides){
      const x=side*.22+lean*.57
      segment(.14*side,.017,0,.1*side,h-.52,0,.19,ink)
      const handsUp=!dj&&(pose===1||pose===3||side===(i%2?1:-1))
      const elbowX=x+.13*side
      const elbowY=h+(dj?-.09:handsUp?.16-.17*beat:-.19)
      const handX=elbowX+side*(handsUp?.056-.2*beat:dj?.18:-.06)
      const handY=dj?h-.19+.14*beat:handsUp?h+.57-.33*beat:h+.12
      const handZ=dj?.59:handsUp?.13:.37
      segment(x,h,0,elbowX,elbowY,.19,.166,coat)
      segment(elbowX,elbowY,.19,handX,handY,handZ,.134,coat)
      place(heads,skin,handX,handY,handZ,.16,.19,.15)
      if(handsUp&&pose===1&&side===1){
        place(rectangles,ink,handX,handY+.11,handZ,.113,.207,.056)
        place(rectangles,cream,handX,handY+.17,handZ+.033,.046,.036,.016)
      }
      if(dj)place(rectangles,gold,lean+side*.16,h+.2,0,.06,.167,.13)
    }
  }

  const haze=ctx(192,192),gradient=haze.createRadialGradient(96,96,0,96,96,96)
  for(const [p,alpha] of [[0,1],[.074,.98],[.14,.56],[.31,.21],[.56,.087],[1,0]])
    gradient.addColorStop(p,'rgba(255,255,255,'+alpha+')')
  rect(haze,gradient,0,0,192,192)
  const shaft=ctx(192,256)
  for(let y=0;y<256;y++){
    const v=y/256,r=11+85*v
    const white=a=>'rgba(255,255,255,'+a+')'
    const g=shaft.createLinearGradient(96-r,0,96+r,0)
    for(const [x,a] of [[0,0],[.12,.11],[.22,.44],[.24,.29],[.47,.57],[.51,.66],[.76,.3],[.82,.39],[1,0]]){
      g.addColorStop(x,white(a*(1-v)**1.16))
    }
    rect(shaft,g,0,y,192,1)
  }
  function mist(canvas,count){
    const settings={map:new T.CanvasTexture(canvas),transparent:true,blending:T.AdditiveBlending,
      depthWrite:false,fog:false,side:T.DoubleSide}
    const group=instances(new T.PlaneGeometry(),count,settings)
    group.material.forceSinglePass=true
    return group
  }
  const beams=mist(shaft.canvas,lamps.length*2)
  const halos=mist(haze.canvas,lamps.length*3)
  const point2=new T.Vector3(),ray=new T.Vector3(),right=new T.Vector3()
  const matrix=new T.Matrix4(),towards=new T.Vector3()
  function beam(start,end,w,camera,col,energy){
    ray.subVectors(start,end)
    const length=ray.length()
    ray.normalize()
    towards.subVectors(camera.position,start)
    right.crossVectors(ray,towards).normalize()
    towards.crossVectors(right,ray)
    obj.quaternion.setFromRotationMatrix(matrix.makeBasis(right,ray,towards))
    obj.position.lerpVectors(start,end,.5);obj.scale.set(w,length,1)
    push(beams,col,energy)
  }
  function spots({p,side,end,c,x},t,camera,power){
    if(scene.userData.streetHidden(...p))return
    point.fromArray(p)
    const sign=Math.sign(x)
    const pulse=.6+.23*Math.sin(t*beats*.5+sign)+.17*sin(t*1.97-x)
    obj.position.copy(point);obj.quaternion.copy(camera.quaternion)
    obj.scale.setScalar(2.8+pulse*.57);push(halos,c,power*(.85+pulse*.6))
    obj.scale.set(2.9,.29,1);push(halos,cream,power*.91)
    const travel=sign*side*(4.91+2.43*sin(t*.9+x*.47))
    const accent=c===gold?'#ff8030':'#9b42ff'
    point2.set(p[0]+(end?-side*3.01:-travel),.04,p[2]+(end?-travel:side*3.01))
    beam(point,point2,2.8,camera,accent,power*1.02)
    obj.position.copy(point2);obj.position.y=.007
    obj.rotation.set(-PI*.5,0,0);obj.scale.set(4.65,2.65,1)
    push(halos,c,power*.57)
    if(Math.abs(x)<6){
      point2.set(p[0]+(end?-side*2.4:travel),14,p[2]+(end?travel:side*2.4))
      beam(point,point2,4.8,camera,c,power*.7)
    }
  }
  // An overground train passes above the brick arches.
  const coach=ctx(512,104)
  rect(coach,'#8875a9',0,0,512,104)
  rect(coach,ink,0,20,512,59);rect(coach,amber,0,7,512,7)
  rect(coach,'#442478',0,89,512,9)
  for(let x=0;x<512;x+=64){
    if(x===64||x===384)rect(coach,'#c95538',x,18,60,82)
    rect(coach,'#e0a973',x+6,26,47,41)
    for(let j=0;j<3;j++){
      const mx=x+11+rnd()*37
      ring(coach,steel,mx,49+rnd()*12,6)
      rect(coach,steel,mx-6,56,13,11)
    }
    rect(coach,ink,x+29,26,3,42)
  }
  const map=new T.CanvasTexture(coach.canvas)
  map.wrapS=T.RepeatWrapping;map.repeat.x=4;map.colorSpace=T.SRGBColorSpace
  const train=new T.Mesh(new T.BoxGeometry(42,2.01,1.93),new T.MeshBasicMaterial({map}))
  scene.add(train)
  return (t,camera,g)=>{
    for(const m of layers)m.count=0
    const bass=g?.bonus?.label==='BASS BOOST'?Math.max(0,1-(g.time-g.bonus.t)*1.65):0
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(let i=0;i<crowd.length;i++)spectator(crowd[i],i,t,bass)
    for(const [p,yaw,k] of meters){
      if(scene.userData.streetHidden(...p))continue
      const wave=Math.abs(cos(t*beats*.5+k*.23)*.48+sin(t*beats*.27+k*.58)*.42)
      const h=.04+Math.round(10*Math.max(wave,bass))*.045
      obj.position.fromArray(p);obj.position.y+=h*.5;obj.rotation.set(0,yaw,0)
      obj.scale.set(.11,h,.034);push(rectangles,k%6<3?amber:violet)
      obj.position.y+=h*.5+.034;obj.scale.y=.029;push(rectangles,cream)
    }
    for(const l of lamps)spots(l,t,camera,g?.super ? .25 : 1+bass*.69)
    for(const m of layers){
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
    const x=(t*10+29)%126-63
    train.position.set(x,8.82,-12)
    train.visible=!scene.userData.streetHidden(x,8.82,-12)
  }
}
