// A south London bus, stop and K6 kiosk. Bodywork is real geometry with hand-drawn glazing.
export function vehicles({ box, line, cyl, face, ctx }) {
  const red='#e62232', shadow='#95142d', ruby='#ba0f28', hot='#ff5139', ink='#15152b', white='#fff8e0';
  const PI=Math.PI, H=PI/2;
  function paint(w,h,draw) {
    const c=ctx(w,h);
    function rect(x,y,w,h,col) {c.fillStyle=col; c.fillRect(x,y,w,h)}
    function pill(x,y,w,h,r,col) {c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
    function circle(x,y,r,col) {c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
    function poly(col,...pts) {
      c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
      c.closePath();c.fillStyle=col;c.fill()
    }
    function label(s,x,y,size,col,max=999,align='center',italic=false) {
      c.font=(italic?'italic ':'')+'900 '+size+'px Arial,sans-serif'; c.textBaseline='middle';c.textAlign=align;c.fillStyle=col;
      c.fillText(s,x,y,max)
    }
    function glass(x,y,w,h,steep=0) {
      pill(x-4,y-5,w+8,h+10,9,ink);
      let tint=c.createLinearGradient(0,y,0,y+h);
      tint.addColorStop(0,'#85b9d4');tint.addColorStop(.18,'#526988');tint.addColorStop(.8,'#31395a');tint.addColorStop(1,'#242744');
      pill(x,y,w,h,5,tint);
      c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
      for(let i=0;i<w/44;i++) {
        let s=x+44*i, top=y+h*(0.18+.07*((Math.floor(x/170)+i)%3));
        rect(s,top,42,h,'#1e203d66');
        for(let j=0;j<3;j++) rect(s+j*13+4,top+4,7,16,'#b6b2dc38');
        pill(s-2,y+h-34,37,50,12,i%3===0?'#28213e':'#211932');
        pill(s+1,y+h-34,31,3,2,'#935870');
      }
      const panel=Math.floor(x/170);
      if(panel%3!==1)rect(x+w*.78,y,4,h,'#e6b05691');
      rect(x,y+h*.16,w,2,'#8b8fad9e');
      let shift=w*.15*(panel%4);
      poly('#bcf1ff2c',x,y,x+w*.75+shift,y,x,y+h*.65);
      poly('#c5eff839',x+w*.85-shift,y,x+w-shift,y,x+w*.22-steep-shift,y+h,x+w*.1-steep-shift,y+h);
      rect(x,y,w,3,'#d8fbff85');c.restore();
    }
    draw({c,rect,pill,circle,poly,label,glass});
    return c.canvas;
  }
  // Offset all bus geometry from its wheelbase.
  const bx=25.5,bz=3.65;
  const body=(x,y,z,...args)=>box(bx+x,y,bz+z,...args);
  body(0, .47, 0, 10.86,.43,2.28,ink);
  body(0, 2.29,0,10.96,3.96,2.43,red);
  body(0,4.27,0,10.88,.14,2.37,hot);
  body(.6,4.36,0,4.45,.09,1.66,ruby);
  for(let i=0;i<10;i++)body(1.68+i*.08,4.412,0,.042,.022,1.4,shadow);
  const front=paint(400,640,({rect,pill,circle,poly,label,glass})=>{
    rect(0,0,400,640,red);
    rect(0,0,400,4,hot);
    pill(2,3,396,240,21,ink);
    glass(13,16,374,197);
    rect(12,202,376,18,'#20223a');
    rect(16,226,368,5,hot);
    pill(3,264,394,257,22,ink);
    glass(13,276,374,228);
    rect(10,267,380,63,'#141326');
    label('Marble Arch',22,299,41,white,238,'left');label('159',330,300,55,white,112);
    poly('#b9e0ff40',18,333,380,333,366,441,181,456,21,393);
    poly(ink,91,506,245,420,255,420,106,508);poly(ink,259,504,372,429,381,429,269,505);
    rect(70,490,77,15,ink);label('B2',104,498,14,white);
    for(let x of [44,356]){
      pill(x-39,544,78,42,20,ink);
      circle(x,565,15,'#d9ebe8');circle(x,565,11,'#fffdc8');circle(x<60?18:382,565,8,'#ffaf14');
    }
    circle(200,547,19,white);circle(200,547,12,red);rect(175,543,50,8,white);
    rect(0,604,400,36,shadow);rect(0,613,400,5,ink);
    rect(0,0,6,640,'#ffc28255');rect(394,0,6,640,'#4f192e88');
    rect(144,582,112,26,white);label('LD26 BRX',200,596,21,ink);
  });
  const back=paint(400,640,({rect,pill,circle,label,glass})=>{
    rect(0,0,400,640,ruby);glass(21,22,358,170);
    pill(23,228,354,75,12,ink);label('159',327,266,52,white,90);
    for(let i=0;i<15;i++)rect(58,368+12*i,284,6,shadow);
    for(const x of [23,377]) for(let i=0;i<3;i++)circle(x,530-31*i,12,[white,'#ffb620',hot][i]);
    rect(142,565,116,28,'#ffd832');label('LD26 BRX',200,580,22,ink);rect(0,615,400,6,ink)
  });
  face(bx-5.493,2.29,bz,2.43,3.96,front,-H);face(bx+5.493,2.29,bz,2.43,3.96,back,H);
  for(const s of [1,-1]) {
    const side=paint(1536,554,({c,rect,pill,circle,poly,label,glass})=>{
      c.save();if(s<0){c.translate(1536,0);c.scale(-1,1)}
      rect(0,0,1536,554,red);
      rect(0,8,1536,8,hot);
      rect(0,17,1536,142,ink);
      for(let i=0;i<9;i++)glass(6+170*i,23,159,126);
      rect(0,269,1536,151,ink);
      for(let i=0;i<9;i++)glass(6+170*i,276,159,137);
      rect(0,421,1536,5,hot);rect(0,521,1536,33,ruby);rect(0,543,1536,7,shadow);
      for(const x of [253,1230]){
        circle(x,527,90,shadow);circle(x,527,84,ink);rect(x-84,527,168,29,ink)
      }
      if(s>0){
        for(const x of [1,669]) {
          rect(x,266,160,288,ink);
          for(let i=0;i<2;i++)glass(x+7+79*i,278,67,249);
          rect(x+79,270,3,259,'#939197');rect(x+1,532,158,4,'#ffcf30');
        }
      }
      for(let i=0;i<8;i++)rect(1342,431+11*i,170,6,shadow);
      for(let i=0;i<6;i++)rect(320+148*i,428,2,110,'#790f2c7a');
      for(let i=0;i<5;i++)rect(71+i*324,525,15,7,'#ffb721');
      c.restore();
      let x=s===1?536:995;
      circle(x,472,34,white);circle(x,472,23,red);rect(x-45,464,90,16,white);
      label('B R I X T O N',x,473,12,red,85);
      x=s===1?252:1280;
      rect(x-79,269,158,47,ink);label('159',x,292,41,white);
      pill(191,165,1154,99,5,shadow);rect(196,170,1144,88,'#20234c');
      for(let i=0;i<16;i++){
        let u=199+i*71;
        poly(i%2?'#6736cc':'#4b3098',u,258,u+35,171,u+69,171,u+34,258)
      }
      poly('#ffe741',891,170,1340,170,1340,258,846,258);
      label('PIRATE RADIO',534,218,86,white,585,'center',true);
      label('108.0 FM',1094,219,79,ink,382,'center',true);
    });
    face(bx,2.29,bz+s*1.228,10.96,3.96,side,s===1?0:PI);
    body(0,4.29,s*1.198,10.9,.026,.06,ink);
    body(0,.36,s*1.227,10.9,.03,.05,shadow);
    for(const x of [-3.67,3.30]){
      for(const [r,dep,col] of [[.53,1.12,ink],[.38,1.27,'#474968'],[.33,1.28,'#ada2a8'],[.27,1.29,'#474052'],[.15,1.30,'#c5b3ab']])
        cyl(bx+x,.53,bz+s*dep,r,r,r===.53?.29:.028,col,H,0,0,20);
      for(let i=0;i<8;i++)body(x+.204*Math.cos(i*PI/4),.53+.204*Math.sin(i*PI/4),s*1.312,.036,.036,.02,'#a48f8a');
    }
    line([bx-5.41,3.04,bz+s*1.18],[bx-5.62,2.93,bz+s*1.43],.029,ink);
    body(-5.62,2.77,s*1.43,.105,.31,.13,ink);
  }

  // Cast iron kiosk.
  const k=(x,y,z,...args)=>box(-6.67+x,.16+y,-6.6+z,...args);
  k(0,.04,0,1.01,.08,1.01,ink);k(0,1.2,0,.89,2.28,.89,shadow);
  k(0,.16,0,.98,.18,.98,ruby);k(0,2.27,0,.98,.08,.98,red);
  k(0,2.33,0,.92,.06,.92,hot);k(0,2.39,0,.84,.07,.84,red);k(0,2.445,0,.65,.05,.65,ruby);
  const kiosk=paint(288,768,({rect,pill,poly,label})=>{
    rect(0,0,288,768,red);
    rect(0,0,288,8,hot);
    poly('#ffc760',113,13,128,21,144,10,160,21,175,13,164,38,124,38);
    rect(15,45,258,68,shadow);rect(20,49,248,56,white);
    label('TELEPHONE',144,80,48,ink,232);
    rect(17,131,254,603,shadow);rect(26,141,236,585,'#272036');
    rect(39,157,210,254,'#414059');rect(57,173,188,126,'#657799');
    rect(73,181,147,91,'#b2a193');rect(86,217,119,21,'#746d7a');
    pill(80,325,131,196,18,'#182038');rect(129,354,62,48,'#5c6a7b');
    pill(69,337,34,149,14,'#171328');
    poly('#d9f7ff4a',27,145,255,145,255,210,27,505);
    poly('#92c1ff36',27,562,255,246,255,315,27,610);
    for(let i=1;i<8;i++){let y=137+73*i;rect(23,y,242,12,shadow);rect(23,y,242,7,red);rect(23,y,242,2,hot)}
    for(let x of [77,198]) {rect(x,138,12,591,shadow);rect(x,138,9,591,red);rect(x,138,2,591,hot)}
    rect(0,745,288,5,hot);
  });
  for(let a=0;a<4;a++){
    let x=Math.sin(a*H),z=Math.cos(a*H);
    face(-6.67+.45*x,1.4,-6.6+.45*z,.804,2.055,kiosk,a*H);
    k((x-z)*.433,1.22,(z+x)*.433,.088,2.2,.088,red);
  }
  k(-.39,1.08,.501,.041,.223,.054,'#30223b');
  k(-.408,1.11,.528,.015,.205,.02,'#e1b088');

  // Bus stop flag and map.
  let x=18.69,z=6.05;
  cyl(x,1.47,z,.041,.052,2.62,'#37394d');
  cyl(x,.48,z,.075,.088,.64,ink);
  cyl(x,2.39,z,.052,.052,.78,red);
  const flag=paint(320,464,({rect,circle,label})=>{
    rect(0,0,320,464,white);
    circle(160,103,85,red);circle(160,103,52,white);rect(49,81,222,44,red);label('BUS STOP',160,105,33,white);
    rect(0,204,320,82,red);label('Brixton',160,229,42,white);label('Station',160,264,31,white);
    label('towards Stockwell',160,313,28,ink,300);
    for(let i=0;i<6;i++){
      let u=9+(i%3)*102,v=340+56*Math.floor(i/3);
      rect(u,v,96,53,i<5?'#ded8d0':'#1e336a');
      label(['2','35','59','133','159','N2'][i],u+48,v+29,40,i<5?ink:white);
    }
  });
  const map=paint(256,442,({rect,circle,label})=>{
    rect(0,0,256,442,white);rect(0,0,256,50,red);label('Bus routes',128,25,31,white);
    for(let i=0;i<4;i++){
      let x=23+63*i;rect(x,74,5,171,['#27abab',red,'#e49126','#426698'][i]);
      for(let j=0;j<7;j++) {circle(x+2,74+27*j,6,ink);rect(x+11,72+27*j,34,3,ink)}
    }
    rect(9,255,237,20,'#232740');
    for(let i=0;i<13;i++) rect(9,285+11*i,230-(i%4)*20,3,'#8b8390');
  });
  box(x,3.21,z,.615,.89,.11,ink);box(x,1.56,z,.435,.731,.12,'#565570');
  for(let s of [-1,1]){
    face(x,3.21,z+s*.06,.594,.863,flag,s>0?0:PI);
    face(x,1.56,z+s*.069,.39,.683,map,s>0?0:PI);
  }
  box(x,3.21,z+.351,.079,.89,.615,ink);
  for(const s of [-1,1]) face(x+s*.046,3.21,z+.351,.594,.863,flag,H*s);
  cyl(x,3.89,z,.222,.222,.064,red,H);
  const stopID=paint(120,120,({rect,label})=>{rect(0,0,120,120,red);label('B',60,61,95,white)});
  face(x,3.89,z+.04,.305,.305,stopID);
}
