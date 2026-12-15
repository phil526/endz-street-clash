// Side lanes, buildings, roof details and London skyline. Static pieces use the same
// geometry batches as the street so a terrace needn't add a draw call per window.
export function districtDetail({THREE,box,face,cyl,line,ctx,sign,rect,words,poly,ring,rnd,choose,bricks,windows,shops,block,signs,noise,mark,unmark}){
  const pi=Math.PI,slate='#383e57',ink='#121e33',stone='#dfd0bc',red='#d43c41',pale='#fcf1db',gold='#f6bf2c';
  const shutter=ctx(512,256);rect(shutter,'#484961',0,0,512,256);
  for(let i=0;i<27;i++){rect(shutter,'#83889a',0,i*10,512,8);rect(shutter,'#c3c4cd',0,i*10,512,2)}
  words(shutter,'ENDZ',ink,264,138,456,104,'italic 900','#e83e38');
  words(shutter,'ENDZ',gold,255,121,456,104,'italic 900',ink);
  poly(shutter,red,21,204,482,178,196,223,266,208);
  for(let i=0;i<85;i++)rect(shutter,'#1f213673',rnd()*512,70+rnd()*120,rnd()*5,rnd()*32);
  const posters=ctx(512,256);
  rect(posters,'#556177',0,0,512,256);
  for(let i=0;i<20;i++){
    let fg=choose([gold,'#4bd7c7','#ff8d48','#ffc7d9','#e0d49a']),bg=choose([ink,'#8b2637','#132345','#30284d','#563671']);
    posters.save();posters.translate((i%7)*77-22+rnd()*36,(i<7?12:i<14?78:138)+rnd()*21);posters.rotate((rnd()-.5)*.27);
    rect(posters,pale,0,0,92,140);rect(posters,bg,3,3,86,134);
    words(posters,choose(['NIGHT','DUB','BASS','BLOC','LIVE','JAM']),fg,46,21,73,25,'italic 900');
    for(let j=0;j<6;j++)ring(posters,fg,46,68,j*5,2);
    words(posters,'SW9  /  10PM',pale,46,109,74,9);
    for(let j=0;j<3;j++)rect(posters,fg,8,118+5*j,68,2);
    posters.restore();
  }
  noise(posters,2200,3);
  const slateRoof=ctx(512,512);
  rect(slateRoof,'#272a39',0,0,512,512);
  for(let y=0;y<32;y++)for(let x=-1;x<16;x++){
    let z=32*x+(y%2)*16;
    rect(slateRoof,choose(['#51566a','#474c64','#565a70','#414559']),z,y*16,31,14);
    rect(slateRoof,'#7a8194',z,y*16+12,31,1);
  }
  noise(slateRoof,4500);
  const fan=ctx(128,128);rect(fan,'#a9b1bf',0,0,128,128);ring(fan,ink,64,64,57);
  for(let j=0;j<5;j++){
    fan.save();fan.translate(64,64);fan.rotate(j*2*pi/5);
    poly(fan,'#757b88',-8,5,-19,-43,4,-54,19,-35,8,-12);fan.restore();
  }for(let j=0;j<7;j++)ring(fan,'#99a0af',64,64,9+j*7,2);
  ring(fan,'#adadb7',64,64,11);
  const vines=ctx(256,112);
  for(let k=0;k<80;k++){
    let x=rnd()*256,y=rnd()*58,r=6+rnd()*12;
    ring(vines,choose(['#1c493c','#56852a','#889e29','#9faf32']),x,y,r);
    if(k%3===0)ring(vines,choose(['#ea313f','#fe753a','#ffedc7']),x,y,r*.48);
  }
  rect(vines,'#682b2d',0,63,256,49);
  rect(vines,'#b45439',0,66,256,14);
  rect(vines,'#974331',4,88,248,19);
  const adverts=sign('BRIXTON  RADIO    108.0','#20223a','#ffe45a',768,96);
  for(let {x,id,side,zt,top,index} of shops){
    const z=k=>zt+side*k,yaw=side>0?0:pi,t=top+.54;
    // Pitched slate roofs with flashing and dormers. Leave occasional flat service roofs.
    if(Math.abs(index)%3){
      for(let s of [-1,1]){
        let zp=z(s*2.38-5.02);
        box(x,t+.764,zp,6.81,.122,5.09,'#dfdcde',s*side*.336,0,0,slateRoof.canvas);
        if(s>0&&Math.abs(index)<=3){
          let xc=x+1.42*side;
          box(xc,t+.91,z(-1.78),1.59,.96,1.6,'#505260');
          box(xc,t+1.44,z(-1.78),1.78,.13,1.84,slate);
          face(xc,t+.87,z(-.96),1.28,.86,windows[1],yaw);
          box(xc,t+.39,z(-.91),1.39,.12,.13,stone);
        }
      }
      box(x,t+1.6,z(-5.02),6.88,.16,.26,'#8a5a48');
    }else{
      box(x,t-.061,z(-5),6.6,.11,9.78,'#535870');
      for(let s of [-1,1]){
        box(x+s*3.39,t+.14,z(-5),.14,.37,10.15,stone);
        box(x,t+.14,z(-5+s*4.99),6.95,.37,.15,stone);
      }
      if(Math.abs(index)<=3){
        box(x+.93,t+.61,z(-5.4),2.61,1.46,2.24,'#b17860',0,0,0,bricks.canvas);
        box(x+.93,t+1.38,z(-5.4),2.7,.12,2.36,'#6c777b');
        for(let i=0;i<2;i++){
          let xp=x-1.96+i*1.42;
          box(xp,t+.419,z(-3.9),1.29,.77,.94,'#a6afb8');
          face(xp,t+.419,z(-3.408),.73,.73,fan.canvas,yaw);
          box(xp,t+.063,z(-3.9),1.44,.16,1.05,ink);
        }
        line([x-1.96,t+.383,z(-4.42)],[x-1.96,t+.383,z(-6.54)],.093,'#837670');
        line([x-1.96,t+.383,z(-6.54)],[x,t+.383,z(-6.54)],.093,'#837670');
      }
    }
    if(Math.abs(index)<=3){
      // Household details, old drainpipes and small satellite dishes.
      if(index%2){
        let xp=x-2.97*side;
        cyl(xp,7.03,z(.49),.363,.246,.162,'#505669',pi*.318*side,0,0,10);
        line([xp,6.49,z(.08)],[xp,6.94,z(.56)],.05,ink);
        line([xp,6.77,z(.66)],[xp,6.97,z(.89)],.027,ink);
        box(xp,6.99,z(.91),.089,.092,.134,ink);
      }else{
        let xp=x-2.96*side;
        box(xp,6.68,z(.24),.818,.538,.43,'#b0aea8');
        face(xp,6.68,z(.46),.46,.46,fan.canvas,yaw);
        for(let j=0;j<5;j++)box(xp+.317,6.51+j*.06,z(.46),.137,.035,.032,slate);
        line([xp-.19,6.52,z(.16)],[xp-.19,3.96,z(.16)],.021,'#473e50');
      }
      for(let j=0;j<2;j++) {
        let xp=x+((j+Math.abs(index))%3-1)*2.18;
        if(id===0&&j===0)continue;
        if((j+index)%2===0){
          face(xp,4.68,z(.316),1.39,.55,vines.canvas,yaw);
          box(xp,4.51,z(.213),1.27,.155,.189,'#6c2c2c');
        }
      }
      let sag=6.883+rnd()*.393;
      for(let i=0;i<5;i++){
        let point=u=>[x-3.49+6.98*u,sag-.34*Math.sin(u*pi),z(.24+.12*Math.sin(u*pi))];
        line(point(i/5),point((i+1)/5),.018,ink,3);
      }
      if(index===-3||index===2){
        box(x,top+.91,z(.045),6.73,.96,.14,ink);
        face(x,top+.91,z(.13),6.52,.791,adverts,yaw);
        for(let d of [-1,1])box(x+2.43*d,top+.49,z(.062),.081,1.14,.19,slate);
      }
    }
  }
  // Two staggered T junctions, a railway overpass and an estate street beyond.
  const lane=ctx(256,1024);rect(lane,'#635e6d',0,0,256,1024);
  for(let x of [20,26,227,233])rect(lane,'#d3aa53',x,0,3,1024);
  for(let y=21;y<995;y+=82)rect(lane,pale,126,y,4,48);
  for(let i=0;i<12;i++)rect(lane,pale,17+i*19,987,12,6);
  poly(lane,pale,36,912,101,912,68,970);poly(lane,'#635e6d',48,919,89,919,68,955);
  rect(lane,'#18234778',0,229,256,229);
  poly(lane,'#15173359',0,0,121,0,121,600,61,674,61,910,7,1013,0,1013);
  noise(lane,19000,2.4);
  const bridge=sign('BRIXTON   •   SW9','#355267','#fcebb4',512,86);
  for(let s of [-1,1]){
    let x=s*14;
    face(x,.186,19.39*s,5.96,28,lane.canvas,s===1?pi:0,0xffffff,1,1,false,-pi/2);
    for(let d of [-1,1]){
      let xx=x+d*3.464;
      box(x+d*2.676,.23,s*17,.73,.115,20,stone);
      box(xx,1.794,s*14,.16,3.208,9.62,'#ba684f',0,0,0,bricks.canvas,.75,1.3);
      face(xx-d*.1,1.81,s*11.09,2.74,1.62,posters.canvas,-pi*.5*d);
      face(xx-d*.1,1.498,s*15.29,4.32,2.63,shutter.canvas,-pi*.5*d);
      for(let y of [5.447,8.18])for(let j=0;j<3;j++){
        let z=(11+j*2.83)*s;
        face(xx-d*.076,y,z,1.327,1.83,windows[j],-pi*.5*d);
        box(xx-d*.1,y-.941,z,.31,.115,1.49,stone);
      }
      let xp=x+d*4.32;
      box(xp,2.433,s*22.33,2.99,4.72,4.75,'#a97263',0,0,0,bricks.canvas,1,2);
      box(x+d*8.17,5.43,s*26.19,9.54,10.6,6.64,'#c59b75',0,0,0,bricks.canvas,3,4);
      for(let y of [2.04,4.85,8.26])for(let j=0;j<3;j++)face(x+d*3.375,y,s*(23.96+j*2.276),1.37,1.82,windows[j],-pi*.5*d);
    }
    box(x,5.04,s*22.36,11.64,.94,5.03,'#334759');
    box(x,5.183,s*19.84,11.87,1.394,.236,'#51707c');
    box(x,4.625,s*19.699,11.89,.068,.099,gold);
    face(x,5.22,s*19.7,5.062,.689,bridge,s<0?0:pi);
    for(let i=0;i<15;i++)box(x-5.638+i*.803,5.18,s*19.71,.046,1.314,.076,slate);
    box(x,5.94,s*19.837,11.89,.107,.343,slate);
    let name=sign(s<0?'ATLANTIC ROAD   SW9':'ELECTRIC AVENUE   SW9',pale,ink,512,80);
    face(x+s*4.98,4.113,s*8.86,2.61,.373,name,s<0?0:pi);
  }
  // Lighting and lettering at the zebra crossing
  for(let d of [-1,1])for(let x of [-6.65,6.52]){
    if(d<0&&x<0)x=-9.34;
    if(d>0&&x>0)x=9.44;
    let z=d*5.81;
    mark('bollard',x,.16,z);
    cyl(x,1.18,z,.051,.071,2.08,ink,0,0,0,6);
    for(let y=.5;y<2.22;y+=.54)cyl(x,y,z,.066,.078,.264,pale,0,0,0,6);
    cyl(x,2.258,z,.14,.073,.112,ink,0,0,0,7);
    cyl(x,2.37,z,.172,.144,.208,'#ffb825',0,0,0,8);
    cyl(x,2.52,z,.077,.172,.101,'#ffde49',0,0,0,8);
    unmark();
  }
  // Mature estate blocks, garden walls, roof pipes, railway fencing, plant and cranes
  for(let d of [-1,1]){
    for(let i=-5;i<=5;i++){
      const xp=8.5*i,yp=rnd()*5+6.4,zp=(25.29+rnd())*d;
      if(Math.abs(xp-14*d)<8)continue;
      box(xp,yp*.5,zp,8.141,yp,5.15,choose(['#cccacf','#c1a292','#a3988f']),0,0,0,block.canvas);
      box(xp,yp+.17,zp,8.443,.31,5.22,'#59566d');
      box(xp+1.74,yp+.6,zp-1*d,2.8,.67,1.933,'#6d6b80');
      for(let n=0;n<4;n++)box(xp+.92+n*.55,yp+1.014,zp-1*d,.29,.15,1.367,'#393b58');
    }
    let x=d*26,z=-d*36;
    box(x,13,z,15,26,9,'#ddcac1',0,0,0,block.canvas,2,2);
    for(let i=0;i<10;i++){
      box(x,i*2.51+.8,z+d*4.55,13.96,.378,1.59,'#e4d5be');
      box(x,i*2.51+1.25,z+d*5.285,13.96,.674,.091,'#758390');
    }
    box(x-.4,13,z+d*4.96,2.13,26.6,.996,'#bdac92');
    let cx=d*46,cz=d*32,paint='#e4963a';
    for(let i=0;i<2;i++)box(cx+i*.79,14,cz,.19,28,.23,paint);
    for(let y=0;y<28;y+=1.436)line([cx,y,cz],[cx+.79,y+1.4,cz],.086,paint,4);
    box(cx+2*d,27,cz,17,.263,.476,paint);
    line([cx-5.5*d,27.05,cz],[cx,29.59,cz],.074,slate);
    line([cx+10.36*d,27.05,cz],[cx,29.59,cz],.074,slate);
    box(cx+7*d,23,cz,.056,8,.056,slate);
    box(cx+7*d,18.92,cz,.64,.44,.59,paint);
  }
  return vines.canvas;
}
