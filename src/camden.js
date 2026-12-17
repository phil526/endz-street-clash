import {district} from './district.js'
import {streetCut} from './street_surface.js'

// Camden Lock at night. The railway spans the canal on one side of the
// towpath, with a row of late-night stalls against the warehouses opposite.
export function buildCamden(T,scene){
  const {box,face,cyl,line,ctx,rect,poly,ring,words,rnd,choose,noise,mark,unmark,finish}=district(T,scene,215)
  const cut=streetCut(T,scene),pi=Math.PI
  const pink='#ff207f',sky='#15cdff',gold='#ffac38',pearl='#ffebc0',iron='#101531',blue='#293670'
  const time={value:0},halos=[]
  const glow=(x,y,z,size,col)=>halos.push([x,y,z,size,col])
  const fade=(c,x,y,r,f)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,f);g.addColorStop(1,f.slice(0,7)+'00')
    rect(c,g,x-r,y-r,r*2,r*2)
  }
  const label=(str,color,w=512,h=128,outline=false)=>{
    const c=ctx(w,h)
    rect(c,'#10122c',0,0,w,h)
    rect(c,color,7,7,w-14,h-14);rect(c,'#190e29',11,11,w-22,h-22)
    fade(c,w/2,h/2,w*.62,color+'5e')
    c.shadowColor=color;c.shadowBlur=14
    words(c,str,outline?iron:'#fff6d9',w*.5,h*.52,w*.86,h*.57,'900',color)
    c.shadowBlur=0
    return c.canvas
  }
  // A painted girder. Put the letters on the actual span so the rivets
  // and flanges remain visible even during an upward camera cut.
  const steel=ctx(1536,256)
  rect(steel,'#112439',0,0,1536,256)
  for(let i=0;i<12;i++){
    const x=128*i
    rect(steel,'#183650',x+6,12,115,231)
    rect(steel,'#264266',x,12,5,231)
    for(let y=18;y<251;y+=24)ring(steel,'#536484',x+2,y,3)
    for(let j=0;j<16;j++)rect(steel,'#d6434b42',x+113*rnd(),rnd()*256,rnd()*4,rnd()*72)
  }
  for(let y of [5,247])rect(steel,'#416992',0,y,1536,4)
  const letters='CAMDEN LOCK'
  for(let i=0;i<letters.length;i++){
    const x=244+(i>6?i-.59:i)*125
    steel.save();steel.translate(x,133);steel.rotate(Math.sin(i*21)*.067);steel.transform(1,0,-.07,1,0,0)
    words(steel,letters[i],'#d07828',-4,6,114,174,'900','#100c19')
    words(steel,letters[i],'#ffda58',0,0,114,174,'900','#ff9c2a')
    steel.restore()
  }
  noise(steel,12000)
  const brick=ctx(512,256)
  rect(brick,'#141935',0,0,512,256)
  for(let row=0;row<16;row++)for(let col=-1;col<16;col++){
    const x=col*32+row%2*16,y=row*16
    rect(brick,choose(['#5f3b5a','#4d375b','#603657','#413157','#393056']),x,y,31,15)
    rect(brick,'#f7769c36',x,y,31,1)
  }
  noise(brick,7100)
  const glass=ctx(256,256)
  rect(glass,iron,0,0,256,256)
  for(let i=0;i<8;i++)for(let j=0;j<6;j++){
    const x=2+i*32,y=3+j*42
    rect(glass,choose(['#7d94cc','#6a98dd','#3b6da5','#345c97','#506fb6']),x,y,28,39)
    if(rnd()<.2)rect(glass,'#07163499',x,y+9,28,rnd()*25)
  }
  poly(glass,'#a4fcff32',-5,75,73,0,130,0,0,145)
  poly(glass,'#a4fcff26',0,178,161,0,177,0,0,189)
  const banner=label('NW1',pink,256,128)
  // Strings of festoon bulbs with a little slack between the fittings.
  function bulbs(start,end,n,drop,color){
    let last=start
    for(let i=1;i<=n;i++){
      const q=i/n,[x,y,z]=start.map((v,j)=>v*(1-q)+end[j]*q-(j===1?4*q*(1-q)*drop:0))
      line(last,[x,y,z],.017,iron,4)
      last=[x,y,z]
      const col=color||[sky,pink,gold][i%3]
      box(x,y-.08,z,.085,.12,.08,col)
      glow(x,y-.08,z,.59,col)
    }
  }
  // Warehouse fronts, stepped parapets, inset windows and utility runs.
  function warehouse(x,z,width,h,front,tint){
    const s=front,turn=s>0?0:pi
    box(x,h/2-.35,z-3*s,width,h+.7,6,iron)
    face(x,h/2-.35,z,width,h+.7,brick.canvas,turn,tint,width/5,h/2.5)
    for(let i=0;i<=4;i++){
      const xx=x+width*(i/4-.5)
      box(xx,h/2,z+s*.12,.24,h,.29,blue)
      if(i===4)continue
      for(let j=0;j<Math.floor((h-.6)/3);j++){
        const lamp=rnd(),w=width/4-.64,mid=xx+width/8,cy=1.63+j*3
        box(mid,cy,z+s*.1,w+.17,2.31,.17,iron)
        if(lamp<.23){
          face(mid,cy,z+s*.191,w,2,glass.canvas,turn,glaciers[i])
        }else if(lamp<.44){
          box(mid,cy,z+s*.19,w,1.97,.05,choose(['#ff9657','#f56245','#eb4892']))
          for(let l=-1;l<=1;l++)box(mid+w*.25*l,cy,z+s*.23,.056,2,.04,iron)
          for(let l of [-.47,.37])box(mid,cy+l,z+s*.23,w,.059,.04,iron)
          box(mid,cy+.85,z+s*.24,w,.29,.09,'#652d4d')
        }else face(mid,cy,z+s*.191,w,2,glass.canvas,turn,'#805592')
        box(mid,cy-1.11,z+s*.18,w+.18,.145,.34,'#67416a')
      }
    }
    box(x,h,z,width+.14,.22,.79,'#58618d')
    for(let i=0;i<3;i++)box(x+width*(rnd()-.5),h+.5,z-s*(1+rnd()*2),1.3,.3+rnd()*1.7,.9,iron)
    const xp=x+width/2-.18
    cyl(xp,h*.49,z+s*.39,.069,.072,h,blue,0,0,0,7)
  }
  const glaciers=['#b7e1ff','#6cdfff','#ccbcff','#fbb4dc']
  // Deep silhouettes, chimneys and the glazed apartment towers beyond.
  for(const s of [-1,1]){
    for(let i=-5;i<=5;i++){
      const x=i*11.7,h=12+rnd()*23,z=-s*(36+rnd()*12)
      box(x,h*.5-.55,z-5*s,11.55,h+1.1,10,'#11142d')
      face(x,h*.5,z,10.9,h-.55,glass.canvas,s>0?0:pi,'#b1aad4',1,h/9)
      for(let j=1;j<6;j++)box(x,h*j/6,z+s*.08,11.55,.47,.21,iron)
      if(rnd()<.42){
        cyl(x,h+2,z,.065,.29,5,iron,0,0,0,5)
        box(x,h+4.5,z,.18,.21,.18,pink)
      }
    }
    for(let i=-2;i<=2;i++){
      const x=i*12.8,z=-s*(s>0?19.5:9.4)
      warehouse(x,z,12.76,10.3+Math.floor(rnd()*4)*3,s,i%2===0?'#e5b2ff':'#bfc7ff')
    }
  }
  // Tight Victorian spans line the far bank beneath the railway tracks.
  const lock=label('THE LOCK',sky)
  const social=label('NORTHSIDE',pink)
  const quay=label('REGENT’S CANAL',gold,512,96)
  for(let i=-2;i<=2;i++){
    const x=12*i,col=i%2?sky:pink
    box(x,2.95,-14.4,11.98,1.63,2.9,blue)
    if(!i)face(x+.45,2.95,-12.922,11.67,1.63,steel.canvas)
    else{
      for(let j=-5;j<=5;j++)box(x+j,2.95,-12.85,.068,1.62,.21,iron)
      const sign=i===-1?lock:i===1?social:quay
      face(x,2.94,-12.68,6.04,1.4,sign)
    }
    for(const y of [2.09,3.8]){
      box(x,y,-12.97,12,.19,.62,iron)
      box(x,y+.066,-12.648,11.93,.034,.033,blue)
    }
    box(x,2.01,-12.9,11.94,.068,.21,col)
    box(x,4.3,-13.15,12,.07,.15,iron)
    for(let j=-5;j<=6;j++)box(x+j,4.04,-13.15,.045,.53,.055,iron)
    const q=x+6
    box(q,.64,-14.3,1.69,3.48,3.5,iron)
    face(q,.64,-12.532,1.7,3.42,brick.canvas,0,'#ffdfc7',.49,1.4)
    box(q,1.66,-14.33,2.28,.38,3.83,blue)
    box(q,.05,-14.35,2.03,.27,3.97,blue)
    for(let j of [-1,1]){
      box(q+j*1.69,1.65,-12.9,2.09,.18,.45,iron,0,0,j*.47)
      box(x+j*4.37,2.02,-12.52,.78,.12,.16,pearl)
      glow(x+j*4.37,2,-12.35,1.74,col)
    }
    for(let j=-2;j<=2;j++){
      const px=x+j*2.1
      box(px,.64,-19.07,1.77,2.09,.4,iron)
      box(px,.78,-18.84,1.42,1.58,.06,choose([blue,sky,pink,'#ffc580']))
      for(let l=-1;l<=1;l++)box(px+l*.35,.82,-18.74,.055,1.69,.11,iron)
      box(px,1.09,-18.7,1.5,.063,.14,iron)
    }
  }
  box(0,-.17,-20.2,72,.63,3.3,iron)
  // Three lit carriages emerge from the railway sheds. The front facade
  // carries the windows. A single dark paint sample wraps the other faces.
  const carSkin=ctx(1024,256)
  rect(carSkin,'#27213a',0,0,1024,256)
  rect(carSkin,'#9b92b3',0,26,1024,191)
  rect(carSkin,'#e05138',0,25,1024,12)
  rect(carSkin,'#29306b',0,190,1024,47)
  for(let i=0;i<9;i++){
    const x=i*111+14
    if(i===2||i===6){
      rect(carSkin,'#df5737',x,36,108,183)
      for(let j=0;j<2;j++){
        rect(carSkin,iron,x+6+j*54,53,42,74)
        rect(carSkin,'#edc6b2',x+11+j*54,58,32,62)
      }
      rect(carSkin,iron,x+53,36,2,183)
      continue
    }
    rect(carSkin,iron,x+2,48,106,84)
    rect(carSkin,'#ffc793',x+6,53,98,68)
    rect(carSkin,pearl,x+7,55,93,7)
    for(let k=0;k<3;k++)if((i+k)%3){
      ring(carSkin,'#423557',x+18+k*34,92+k*4,10)
      rect(carSkin,'#423557',x+6+k*34,102+k*2,24,16)
    }
  }
  const carriage=new T.BoxGeometry(12.2,2.58,2.72)
  const {uv,normal}=carriage.attributes
  for(let i=0;i<uv.count;i++)if(normal.getZ(i)<.95)uv.setXY(i,.02,.98)
  const coachPaint=new T.CanvasTexture(carSkin.canvas)
  coachPaint.colorSpace=T.SRGBColorSpace
  const rail=new T.InstancedMesh(carriage,new T.MeshBasicMaterial({map:coachPaint}),3)
  const matrix=new T.Matrix4()
  rail.frustumCulled=false
  scene.add(rail)
  // Low, brightly painted narrowboats with brass trim.
  for(const [x,z,col] of [[-17,-10.4,sky],[-7.48,-8.96,pink],[7.75,-10,sky],[17,-8.34,'#ff6342']]){
    box(x,-.32,z,7.84,.61,1.86,iron)
    box(x,-.12,z+.98,7.63,.09,.13,col)
    box(x,.42,z,6.09,1.13,1.77,choose(['#244672','#702157','#0b4e65']))
    face(x,.39,z+.91,5.98,.93,brick.canvas,0,'#7caacf',1,.5)
    box(x,.98,z,6.7,.11,1.96,'#d46472')
    box(x,.89,z+.95,6.61,.047,.06,pearl)
    for(let i=-2;i<=2;i++){
      const xp=x+i*1.22
      box(xp,.47,z+.93,.91,.66,.12,iron)
      box(xp,.45,z+1.01,.76,.49,.04,i%3===0?pearl:'#ff8843')
      box(xp,.43,z+1.056,.066,.59,.05,'#72333b')
      box(xp,.63,z+1.061,.81,.04,.05,iron)
    }
    cyl(x-2.13,1.21,z,.098,.09,.41,iron)
    cyl(x-2.13,1.42,z,.12,.12,.07,blue)
    line([x+3.7,-.05,z],[x+3.7,.64,z],.043,blue)
    line([x+3.7,.64,z],[x+3.01,.64,z],.045,blue)
    glow(x,.38,z+1.13,1.86,gold)
  }
  // Camden Market stalls. Cloth, press studs and scalloped edge hems are
  // shared by the row, with a separate light box over each counter.
  const canopy=ctx(512,128)
  for(let i=0;i<16;i++)rect(canopy,i%2?'#dad9ff':'#584987',32*i,0,32,128)
  for(let i=0;i<128;i++)rect(canopy,i%2?'#19152c3a':'#ffffff20',4*i,0,2,128)
  noise(canopy,1900)
  const traders=[
    ['45 RPM',pink],['FALAFEL',gold],['NW1 PRINTS',sky],['GOOD VIBES','#ff3b71'],
    ['LOCK VINYL','#bf69ff'],['NOODLE BAR',pink],['CAMDEN CUTS',sky],['BAD TEA',gold],
    ['SOUND SHOP',pink],['MARKET',sky],['OFF BEAT',gold]
  ]
  const signs=[]
  for(const [i,[name,col]] of traders.entries()){
    const x=(i-5)*5
    const plate=label(name,col)
    signs.push(plate)
    box(x,1.69,9,4.99,3.54,.53,iron)
    box(x,1.62,8.68,4.54,2.71,.14,'#602c55')
    box(x,3.19,7.77,4.79,1.07,.19,'#0d1029')
    face(x,3.2,7.663,4.68,.98,plate,pi)
    glow(x,3.24,7.54,3.64,col)
    for(let j of [-1,1]){
      box(x+j*2.39,1.45,6.18,.11,2.83,.11,blue)
      box(x+j*2.39,1.48,6.093,.03,2.25,.018,col)
      box(x+j*2.36,1.51,7.42,.09,2.84,2.38,'#312346')
      box(x+j*1.72,4.06,8.61,.08,1.28,.12,blue)
      line([x+j*1.72,4.42,8.61],[x+j*1.72,3.61,7.75],.058,blue)
    }
    face(x,2.73,6.98,4.96,1.84,canopy.canvas,pi,col,1,1,false,-1.29)
    face(x,2.38,6.087,4.96,.25,canopy.canvas,pi,col)
    box(x,2.24,6.11,4.98,.028,.07,col)
    // Back shelves and the stacks of LPs and goods behind the counter.
    for(let k=0;k<3;k++){
      box(x,1.22+k*.51,8.38,4.36,.083,.51,iron)
      for(let j=0;j<10;j++){
        const h=.17+.19*rnd()
        box(x+j*.42-1.9,1.27+k*.51+h/2,8.29,.36,h,.29,choose([col,'#e69d81','#223c78','#9b467e','#773647']))
        box(x+j*.42-1.9,1.27+k*.51+h/2,8.142,.17,.035,.013,'#cababc')
      }
    }
    box(x,.46,6.64,4.45,.91,.99,iron)
    box(x,.95,6.61,4.58,.13,1.03,'#a04665')
    box(x,.85,6.088,4.45,.04,.036,col)
    face(x,.45,6.136,1.44,.59,i%2===1?banner:plate,pi)
    if(i>=1&&i<=9){
      // Paperbacks and mounted vinyl in the shopfront. Narrow strips of
      // coloured paper pick up the pink and cyan canopy light.
      for(let k of [-1,1]){
        const xp=x+1.51*k
        box(xp,.49,6.13,1.15,.49,.082,'#231931')
        if(i%2===0){
          cyl(xp,.51,6.069,.238,.238,.055,'#091024',pi/2,0,0,14)
          cyl(xp,.51,6.031,.073,.073,.027,col,pi/2,0,0,8)
        }else{
          for(let a=0;a<5;a++)box(xp+a*.19-.38,.4+.028*a,6.07,.16,.25+.045*a,.11,a%2?col:pearl,0,0,-.24)
        }
      }
    }
    for(let j=-2;j<=2;j++){
      const xx=x+j*.83
      box(xx,1.15,6.45,.78,.34,.51,blue)
      for(let k=0;k<3;k++)box(xx-.236+k*.23,1.38,6.41,.221,.208+rnd()*.14,.17,choose([sky,pink,pearl,col,'#9238ff']),.14)
    }
    for(let j of [-1,1]){
      const xp=x+j*1.47
      cyl(xp,1.95,6.32,.155,.17,.5,i%2===0?'#ff4086':'#ffaa47',0,0,0,7)
      for(let k of [-1,1])cyl(xp,1.95+k*.24,6.32,.127,.127,.08,iron,0,0,0,7)
      glow(xp,1.91,6.17,1.32,i%2===0?pink:gold)
    }
  }
  // Archways at the ends of the market frame the lane in the run camera.
  const gate=label('CAMDEN   MARKET',gold,1024,128)
  for(let s of [-1,1]){
    const x=30*s
    for(let k of [-1,1]){
      box(x,2.43,5.91*k,2.26,5.13,2.12,iron)
      box(x,5.17,5.91*k,2.66,.46,2.47,blue)
      face(x-s*1.17,2.43,5.91*k,2.11,4.94,brick.canvas,-s*pi/2,0xffffff,.49,1.76)
      face(x-s*1.21,3.49,5.91*k,1.87,.9,banner,-s*pi/2)
      for(let l=0;l<5;l++){
        const xpos=s*(32+l*7),h=8+rnd()*14
        box(xpos,h/2-1,k*7.55,6.92,h,3.27,iron)
        face(xpos,h/2,k*5.89,5.47,h-3.3,glass.canvas,k===-1?0:pi,'#af6ebd',1.5,2.6)
      }
    }
    box(x,4.43,0,1.7,1.07,10.59,'#202751')
    face(x-s*.865,4.43,0,10.27,1.13,gate,-s*pi/2)
    for(let z of [-5,5]){
      box(x,3.71,z,2,.29,3.6,iron,Math.sign(z)*.59)
      box(x,3.46,z-1.6*Math.sign(z),1.21,.22,.43,pearl)
    }
    // Pilasters, rails and the buildings closing the vista behind the arch.
    for(const dz of [-1,1]){
      face(28.43*s,7.44,dz*8.08,3.13,14.84,brick.canvas,-s*pi/2,'#ad8acb',.67,5)
      for(let j=0;j<4;j++){
        face(28.29*s,j*3.17+2.03,dz*8.12,2.12,1.96,glass.canvas,-s*pi/2,j%2?'#a1f9fb':'#8756a8')
        box(28.28*s,j*3.17+1.056,dz*8.12,.54,.13,2.5,blue)
      }
    }
    for(let i=-3;i<=3;i++){
      const xx=s*(46+Math.abs(i)*5),h=10+Math.abs(i)*4+(i%2)*3
      box(xx,h*.5,i*9,4,h+.4,9,iron)
      face(xx-2.11*s,h*.53,i*9,8.65,h*.87,glass.canvas,-s*pi/2,'#89a4cd',1,h/7)
      box(xx-2.24*s,h*.81,i*9,.4,.32,9,blue)
      for(let l=-1;l<=1;l++)box(xx-2.24*s,h*.5,i*9+l*2.2,.31,h,.29,iron)
    }
    for(let i=0;i<2;i++){
      const xx=s*(34+i*6)
      for(const l of [-1,1]){
        cyl(xx,1.61,l*4.92,.054,.095,3.26,blue,0,0,0,5)
        box(xx,3.24,l*4.92,.43,.36,.43,pearl)
        glow(xx,3.3,l*4.92,2.01,pearl)
      }
      bulbs([xx,3.37,-5],[xx,3.37,5],14,.73,gold)
    }
    box(x,4.85,-21,3.22,9.74,18.1,blue)
    face(x-s*1.65,4.84,-14.44,5.25,9.74,brick.canvas,-s*pi/2,'#8a83bc',1,4)
    box(x-s*1.71,5.37,-14.39,.48,3.56,3.29,iron)
    box(x-s*1.91,7.19,-14.39,.69,.23,3.77,blue)
    box(x-s*2.21,7.03,-14.39,.14,.18,1.67,gold)
    box(x,2.65,20,3.42,5.34,25,blue)
    bulbs([s*16,4.6,-5.6],[s*16,4.6,6.5],18,.91)
    bulbs([s*24,6.69,-5.6],[s*24,6.69,6.5],21,.79,pearl)
  }
  // Keep chains on fixed posts. Separate cast-iron cleats can break loose.
  for(let i=-10;i<=10;i++){
    const x=i*2.4
    cyl(x,.28,-5.43,.099,.134,.53,iron,0,0,0,8)
    cyl(x,.46,-5.43,.111,.111,.084,gold,0,0,0,8)
    cyl(x,.57,-5.43,.156,.125,.09,blue,0,0,0,8)
    if(i<10){
      let prev=[x,.39,-5.43]
      for(let k=1;k<=4;k++){
        const pt=[x+.6*k,.39-.197*Math.sin(pi*k/4),-5.43]
        line(prev,pt,.018,'#6876b3',4);prev=pt
      }
    }
  }
  for(let i=-4;i<=4;i++){
    const x=i*4.8+1.2,z=-5.17
    mark('bollard',x,.14,z)
    cyl(x,.096,z,.097,.138,.19,blue,0,0,0,7)
    cyl(x,.191,z,.127,.127,.053,gold,0,0,0,7)
    cyl(x,.241,z,.155,.128,.058,iron,0,0,0,7)
    unmark()
  }
  // Repeated docks punctuated with warm light and ruby beacons.
  for(const s of [-1,1])for(let i=-2;i<=2;i++){
    const x=i*10+s*5,z=s*5.68
    // The permanent lamp standards anchor the overhead festoons.
    cyl(x,1.69,z,.053,.068,3.37,iron,0,0,0,8)
    for(let y of [.13,1.05,2.72])cyl(x,y,z,.093,.108,.13,blue,0,0,0,8)
    cyl(x,.46,z,.105,.154,.85,iron,0,0,0,9)
    box(x,3.21,z,.52,.1,.52,blue)
    cyl(x,3.55,z,.273,.176,.68,pearl,0,.7,0,4)
    for(let dx of [-1,1])for(let dz of [-1,1]){
      line([x+.12*dx,3.23,z+.12*dz],[x+.2*dx,3.86,z+.2*dz],.021,iron,4)
    }
    cyl(x,3.93,z,.065,.434,.24,iron,0,.7,0,4)
    glow(x,3.54,z+.24,1.93,'#ffdd99')
    if(i<2)bulbs([x,3.74,z],[x+10,3.74,z],13,.49,s===-1?pearl:sky)
  }
  for(let j=-2;j<=2;j++){
    const x=j*8+.59,z=5.48
    mark('bin',x,.66,z)
    cyl(x,.49,z,.311,.292,.98,iron,0,0,0,10)
    cyl(x,.99,z,.288,.343,.19,blue,0,0,0,10)
    for(let y of [.07,.77])cyl(x,y,z,.316,.316,.04,gold,0,0,0,10)
    for(let l=0;l<10;l++){
      const a=l*pi/5
      box(x+.302*Math.sin(a),.43,z+.302*Math.cos(a),.02,.59,.04,'#4e4873',0,a)
    }
    unmark()
  }
  box(0,-.61,-5.7,67,1.19,.32,'#22284e')
  box(0,-.16,0,150,.286,11.64,'#252144')
  // Washes of reflected colour and pavement wear are painted per slab.
  const slabs=ctx(2048,512)
  rect(slabs,iron,0,0,2048,512)
  for(let j=0;j<16;j++)for(let i=-1;i<32;i++){
    const x=i*64+j%2*32
    rect(slabs,choose(['#414561','#414a6f','#454065','#494a6e','#494b70']),x,j*32,63.3,31.5)
    rect(slabs,'#a7b5d056',x,j*32,63,.8)
    if(rnd()<.19)rect(slabs,'#12143482',x+rnd()*44,j*32,5+rnd()*19,1.1)
  }
  for(const s of [-1,1]){
    const y=s===-1?0:512
    rect(slabs,'#111833',0,y,2048,39*s*-1)
    for(let x=0;x<2048;x+=35)rect(slabs,'#59659e',x+.5,y,33.8,-12*s)
    for(let x=0;x<2048;x+=6)rect(slabs,'#363765',x+1.6,y-13*s,3.4,-9*s)
    for(let i=0;i<2;i++)rect(slabs,'#d19756',0,y-(24+i*8)*s,2048,-4*s)
    for(let i=0;i<200;i++)rect(slabs,'#1c1c388b',rnd()*2048,y-s*(18+rnd()*20),3+rnd()*8,-s*rnd()*6)
    for(let i=0;i<8;i++)fade(slabs,i*256+120,y,188,[pink,sky][i%2]+'60')
  }
  for(let i=0;i<5800;i++)rect(slabs,i%3?'#17214740':'#845d906b',rnd()*2048,rnd()*512,rnd()*6+1,.9)
  noise(slabs,47000)
  face(0,0,0,48,11.6,slabs.canvas,0,0xffffff,1,1,false,-pi/2)
  // A separate reflective surface below the towpath allows thin silhouettes
  // of the boats and the far-bank lights to break up in the moving canal.
  const canal=ctx(4,4)
  rect(canal,'#111847',0,0,4,4)
  face(0,-.246,-13.97,67,16.3,canal.canvas,0,0xffffff,1,1,false,-pi/2)
  // A panoramic reflection atlas baked from the marquee artwork. The
  // ground shader projects along the view ray, even on a moving camera.
  const atlas=ctx(2048,1024)
  rect(atlas,'#372654',0,0,2048,1024)
  for(const bank of [0,512]){
    for(let i=0;i<80;i++){
      const x=26*i,col=choose([sky,pink,gold])
      for(let j=0;j<9;j++)if(rnd()<.56)rect(atlas,choose(['#152851','#113068','#8162a1',col]),x,bank+49*j,22,37)
      if(rnd()<.34)fade(atlas,x,bank+372,136,col+'aa')
    }
  }
  for(let i=-2;i<=2;i++){
    const x=1024+410*i
    atlas.drawImage(steel.canvas,x-205,370,410,61)
    rect(atlas,i%2?sky:pink,x-205,427,410,6)
    for(let j of [-1,1]){
      fade(atlas,x+145*j,440,130,(i%2?pink:sky)+'c9')
      rect(atlas,pearl,x+145*j,431,22,8)
    }
  }
  for(let i=0;i<traders.length;i++){
    const x=1024+(i-5)*171
    atlas.drawImage(signs[i],x-85,893,170,49)
    fade(atlas,x,945,94,traders[i][1]+'a0')
    rect(atlas,traders[i][1],x-79,941,159,7)
  }
  const m=new T.CanvasTexture(atlas.canvas)
  m.wrapS=T.RepeatWrapping;m.colorSpace=T.SRGBColorSpace
  const texture=ctx(256,256),pixels=texture.createImageData(256,256)
  for(let i=0;i<pixels.data.length;i+=4){
    pixels.data[i]=rnd()*93;pixels.data[i+1]=rnd()*203;pixels.data[i+2]=rnd()*255;pixels.data[i+3]=255
  }
  texture.putImageData(pixels,0,0)
  for(let i=0;i<340;i++){
    const x=rnd()*256,y=rnd()*256,r=rnd()*12
    for(let j=0;j<6;j++){
      texture.fillStyle='rgba(255,100,122,.59)'
      texture.beginPath();texture.ellipse(x+r*rnd(),y+r*rnd()*.46,r*.89,.3+r*rnd()*.38,rnd()*.33,0,pi*2);texture.fill()
    }
  }
  const wet=new T.CanvasTexture(texture.canvas)
  wet.wrapS=wet.wrapT=T.RepeatWrapping
  function wash(material,water){
    // The venue disposes of textures referenced by the shader as well.
    material.reflections=m;material.moisture=wet
    material.customProgramCacheKey=()=>water?'canalWet':'marketPaving'
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{rainTime:time,canalMap:{value:m},rainMap:{value:wet}})
      shader.vertexShader='varying vec3 vQuay;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQuay=position;')
      shader.fragmentShader='varying vec3 vQuay;uniform float rainTime; uniform sampler2D canalMap,rainMap;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 ray=normalize(vQuay-cameraPosition);
        ray.y=abs(ray.y);
        vec2 uvP=vQuay.xz;
        bool water=${water?'true':'false'};
        vec2 speed=water?vec2(-.017,.033)*rainTime:vec2(0.);
        vec3 rip=texture2D(rainMap,uvP*vec2(.077,.294)+speed).rgb;
        vec2 n=texture2D(rainMap,uvP*vec2(.24,1.36)-speed).gb-.47;
        float d=(ray.z<0.?-13.:7.5)-vQuay.z;
        float scale=d*sign(ray.z)/max(.017,abs(ray.z));
        vec2 uvR=vec2(.5+vQuay.x/60.,0.)+ray.xy*scale/vec2(60.,25.);
        uvR+=n*vec2(.008,.072)*(water?1.25:.71)+vec2(.002,rip.g*.052-.021);
        float rough=smoothstep(.27,.7,rip.r);
        vec3 light=texture2D(canalMap,vec2(uvR.x,clamp(uvR.y,.012,.482)+(ray.z<0.?.5:0.))).rgb;
        vec3 red=vec3(.73,.013,.28),blue=vec3(.014,.29,.91);
        vec3 hue=mix(blue,red,sin(vQuay.x*.71)*.5+.5);
        float towardEdge=smoothstep(.2,6.3,abs(vQuay.z));
        vec3 sheen=mix(hue,light,smoothstep(.17,.86,abs(ray.z)));
        if(water){
          // Ripples extend along the bank. Keep view-dependent glints
          // at grazing angles, where thin streaks would alias away.
          float wave=.5+.5*sin(uvP.y*29.+3.*sin(uvP.x+rainTime)+rip.g*4.+rainTime*1.8);
          vec3 rippleHue=mix(vec3(.02,.47,.83),vec3(.81,.065,.23),smoothstep(.03,.86,sin(vQuay.x*1.41)));
          float speck=textureLod(rainMap,uvP*vec2(.011,.243)+speed,1.).b;
          diffuseColor.rgb+=sheen*(.15+.31*rip.g)+rippleHue*(.017+.12*speck+.063*wave*wave);
          diffuseColor.rgb+=vec3(.17,.41,.87)*smoothstep(.56,.78,speck)*wave;
        }else{
          float gloss=(.046+rough*.15)*(1.-ray.y*.71);
          float lamp=pow(.5+.5*cos(vQuay.x*1.27+1.44),6.);
          vec3 film=hue*(.006+.16*towardEdge*towardEdge*(.41+lamp))*(.72+rip.g);
          diffuseColor.rgb=diffuseColor.rgb*(.74-rough*.32)+film+gloss*sheen;
        }
      `)
    }
  }
  finish({name:'Camden Lock',clip:cut.clip,signs:[steel.canvas,...signs],tune:(material,c)=>{
    if(c===slabs.canvas||c===canal.canvas)wash(material,c===canal.canvas)
  }})
  const skies=ctx(1024,512),night=skies.createLinearGradient(0,73,0,275)
  night.addColorStop(0,'#06132d');night.addColorStop(.73,'#301d55');night.addColorStop(.97,'#854385')
  rect(skies,night,0,0,1024,512)
  for(let j=0;j<49;j++){
    const x=48+rnd()*928,y=rnd()*150+72
    for(let i=0;i<16;i++)rect(skies,'#28184c42',x+rnd()*37,y+rnd()*8,2+rnd()*31,1+rnd()*3)
  }
  fade(skies,380,153,56,'#7d92ecbd')
  ring(skies,'#dddeff',380,153,16.5)
  ring(skies,'#443076',386,150,15.8)
  const skyMap=new T.CanvasTexture(skies.canvas)
  skyMap.colorSpace=T.SRGBColorSpace
  const dome=new T.Mesh(new T.SphereGeometry(163,38,19),new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,depthWrite:false,fog:false}))
  dome.renderOrder=-10;scene.add(dome)
  // Inexpensive camera-facing glows. A single layer serves festoon bulbs,
  // boat lanterns and signs. The marker behind a cut wall also fades out.
  const colors=[],points=[],sizes=[]
  for(const [x,y,z,s,col] of halos){
    points.push(x,y,z);sizes.push(s)
    colors.push(...new T.Color(col).toArray())
  }
  const gleam=new T.BufferGeometry()
  gleam.setAttribute('position',new T.Float32BufferAttribute(points,3))
  gleam.setAttribute('tint',new T.Float32BufferAttribute(colors,3))
  gleam.setAttribute('radius',new T.Float32BufferAttribute(sizes,1))
  const specs=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 tint;attribute float radius;
      varying vec3 c;
      void main(){
        vec4 here=modelViewMatrix*vec4(position,1.);
        c=tint*smoothstep(3.,6.,-here.z);
        gl_PointSize=clamp(552.*radius/max(2.,-here.z),1.,169.);
        gl_Position=projectionMatrix*here;
      }`,
    fragmentShader:`
      varying vec3 c;
      void main(){
        float light=max(0.,1.-length(gl_PointCoord-.5)*2.);
        gl_FragColor=vec4(c,.38*light*light*light);
      }`
  })
  scene.add(new T.Points(gleam,specs))
  // Fine foreground streaks and short expanding rings in the puddles.
  const drops=[],life=[]
  for(let i=0;i<2950;i++){
    const x=rnd()*52-26,y=rnd()*12,z=rnd()*28-14
    drops.push(x,y,z,x+.029,y+.175,z-.01)
    life.push(.18,.9)
  }
  const lines=new T.BufferGeometry()
  lines.setAttribute('position',new T.Float32BufferAttribute(drops,3))
  lines.setAttribute('fade',new T.Float32BufferAttribute(life,1))
  scene.add(new T.LineSegments(lines,new T.ShaderMaterial({
    uniforms:{clock:time},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float fade;
      uniform float clock;varying float intensity;
      void main(){
        vec3 p=position;
        p.y=mod(p.y-clock*7.2,12.);
        p.x+=p.y*.13;
        vec4 cam=modelViewMatrix*vec4(p,1.);
        intensity=fade*smoothstep(1.3,5.,-cam.z)*(1.-smoothstep(12.,24.,-cam.z));
        intensity*=step(.22,p.y)*step(p.y,11.8);
        gl_Position=projectionMatrix*cam;
      }`,
    fragmentShader:`
      varying float intensity;
      void main(){gl_FragColor=vec4(.53,.66,.91,.35*intensity);}`
  })))
  // Thin rings expand as the drops hit the ground. Recycle a small pool
  // of ring vertices, moving only the phase in the vertex shader.
  const circles=[],phases=[]
  for(let i=0;i<280;i++){
    const x=rnd()*42-21,z=rnd()*10.8-5.4,start=rnd()
    for(let j=0;j<12;j++)for(let end of [0,1]){
      circles.push(x,.013,z)
      phases.push((j+end)*pi/6,start)
    }
  }
  const ripple=new T.BufferGeometry()
  ripple.setAttribute('position',new T.Float32BufferAttribute(circles,3))
  ripple.setAttribute('pulse',new T.Float32BufferAttribute(phases,2))
  scene.add(new T.LineSegments(ripple,new T.ShaderMaterial({
    uniforms:{clock:time},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec2 pulse;
      uniform float clock;
      varying float strength;
      void main(){
        float f=fract(pulse.y+clock*.88)*2.;
        vec3 p=position;
        p.xz+=.126*vec2(cos(pulse.x),sin(pulse.x))*f;
        strength=max(0.,.25-f*.25);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying float strength;
      void main(){gl_FragColor=vec4(.43,.73,.98,strength);}`
  })))
  return (t,camera,aim,g)=>{
    time.value=t
    cut.update(camera,aim,g)
    rail.count=0
    const phase=t%17
    if(!scene.userData.streetHidden(0,5.1,-14.5)){
      for(let i=0;i<3;i++){
        const x=(phase-6.1)*9.3+(i-1)*12.47
        if(Math.abs(x)<34.51)rail.setMatrixAt(rail.count++,matrix.makeTranslation(x,5.24,-14.72))
      }
    }
    rail.instanceMatrix.needsUpdate=true
    dome.position.copy(camera.position)
  }
}
