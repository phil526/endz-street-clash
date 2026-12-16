import {waveJacket,highFade,facialHair} from './double_e.js';
const {sin,cos,PI:pi}=Math;
// Alternate fighters share the same joint layout, but each has its own
// proportions, facial structure, haircut, clothing and stance.
const ice=0x6de9ff, purple=0x984ff4, red=0xeb283a, ink=0x121121, navy=0x20273f,
  white=0xfaf8f2, silver=0xd9e3f3, gold=0xffc448;
export const crew=[
  null,null,
  {name:'Giggs',height:1.095,build:.94,depth:1,headWidth:1.02,headHeight:1.05,
    skin:0x8d4a32,cheek:0x582a24,light:0xbc7149,hair:'buzz',beard:'goatee',brow:1,
    cut:'puffer',jacket:0x262835,shade:0x121421,tee:0xaeb1bb,sleeve:0x2f3240,
    pants:0xabb5c7,pantShade:0x748098,accent:ice,trainers:white,distressed:true,
    chain:'silver',earrings:true,stance:0},
  {name:'Big Narstie',height:1.035,build:1.39,depth:1.445,headWidth:1.16,headHeight:1.085,
    skin:0x81402d,cheek:0x52261f,light:0xb06648,hair:'curl',beard:'stubble',brow:2,
    cut:'tee',jacket:0xa3a4b2,shade:0x7e7f91,tee:0xaaaeba,sleeve:0xa9adbc,
    pants:0x323043,pantShade:0x211f2f,accent:purple,trainers:white,chain:'double',watch:true,stance:1},
  {name:'Blade Brown',height:1.052,build:1.155,depth:1.13,headWidth:1.055,headHeight:1.02,
    skin:0xa65437,cheek:0x753329,light:0xd47b52,hair:'waves',beard:'trim',brow:3,
    cut:'track',jacket:red,shade:0x941b2f,tee:white,sleeve:navy,stripes:red,
    pants:0x1b1b28,pantShade:0x10121d,accent:red,trainers:ink,watch:true,stance:2},
  {name:'Dizzee Rascal',height:1.006,build:.996,depth:1.035,headWidth:1.028,headHeight:1.003,
    skin:0x83432d,cheek:0x50241f,light:0xb6734c,hair:'lineup',beard:'small',brow:4,
    cut:'parka',jacket:0xb99b68,shade:0x806445,tee:0x1b2423,sleeve:0xc5a16b,
    pants:0x29392e,pantShade:0x14231e,accent:0xc2ef34,trainers:white,earrings:true,stance:3},
  {name:'D Double E',height:1.064,build:.915,depth:.972,headWidth:.949,headHeight:1.043,
    skin:0xa45e3c,cheek:0x723626,light:0xe39863,hair:'fade',beard:'line',brow:5,
    cut:'wave',jacket:0x162740,shade:0x0b1426,tee:0x174bfa,sleeve:0x19304a,
    pants:0x1a1d2a,pantShade:0x0d0f1c,accent:0x19e6ee,trainers:white,stance:4},
];

export function dress(c,h){
  if(c.cut==='wave')return waveJacket(c,h);
  const {head,chest,loft,pipe,oval,patch,rnd}=h;
  const {skin,cheek,cut,build,depth,jacket,shade,sleeve,tee,accent}=c;
  const teeOnly=cut==='tee',parka=cut==='puffer'||cut==='parka',track=cut==='track';
  const fabric=h.group(chest);
  fabric.scale.set(build,1,depth);
  fabric.pattern=3;
  const collar=Math.max(.92,Math.min(1.19,build));
  loft(chest,skin,[[.408,.112*collar,.081],[.56,.084*collar,.081],[.686,.076*collar,.072,.036]]);
  // Garment and opening. A centre wedge follows the body's contour.
  if(teeOnly){
    loft(fabric,tee,[[-.051,.164,.127],[-.016,.187,.145],[.04,.19,.157],[.056,.183,.156],[.103,.203,.177],[.19,.211,.184],[.269,.203,.176],[.379,.214,.173],[.454,.208,.151],[.491,.17,.134],[.535,.081,.067]],18,.004);
    loft(fabric,shade,[[.499,.116,.107],[.531,.084,.09]],16,.002);
    for(let s of [-1,1]){
      pipe(fabric,s===1?0x797b92:0x858394,[[s*.058,.067,.151,.002],[s*.144,.089,.125,.005],[s*.173,.126,.104,.001]],.004,.0005);
      pipe(fabric,shade,[[s*.128,.218,.147,.001],[s*.167,.199,.115,.003],[s*.186,.167,.094,.001]],.004,.0005);
    }
    // Abstract scarlet paint, with narrow drips.
    for(let i=0;i<12;i++){
      const x=(i-5.5)*.019,y=.331+.024*rnd(i+11),z=.183-x*x*2.34;
      const r=.006+rnd(i+1)*.015;
      pipe(fabric,i%3===2?0xb71c36:red,[[x-.018,y-.052-rnd(i+2)*.096,z,.001],[x,y-.028,z,r],[x+.014,y+.02*rnd(i+33),z-.005,r],[x+.04,y+.048*rnd(i+63),z-.008,.001]],.012,0,5)
    }
    return;
  }
  loft(fabric,shade,[[-.005,.17,.129],[.022,.182,.136],[.074,.188,.14]],16,.003);
  const bands=cut==='puffer'?[[.049,.159,.19,.154],[.147,.251,.201,.162],[.237,.349,.208,.163],[.337,.443,.217,.171],[.429,.519,.218,.158]]:[[.047,.525,.203,.152]];
  for(let [a,b,w,d] of bands){
    loft(fabric,jacket,[[a,w-.015,d-.017,0,0,shade],[a+.023,w,d],[b-.026,w+.003,d+.002],[b-.012,w-.008,d-.007],[b,w-.025,d-.019,0,0,shade]],18,.003);
  }
  if(cut==='parka'){
    h.style(fabric,6);
    loft(fabric,jacket,[[-.073,.186,.136],[.032,.203,.157],[.106,.192,.147]],14,.003);
    loft(fabric,shade,[[-.066,.19,.14],[-.052,.196,.147]],14,.002);
  }
  h.style(fabric);
  fabric.pattern=0;
  if(parka){
    h.style(fabric,4);
    loft(fabric,jacket,[[.243,.085,.066,-.126],[.367,.176,.102,-.124],[.457,.212,.112,-.085],[.526,.211,.117,-.076],[.569,.18,.101,-.052],[.579,.161,.09,-.046]],16,.004);
    h.style(fabric);
    loft(fabric,cut==='parka'?white:shade,[[.501,.181,.123,-.031],[.569,.211,.123,-.067],[.589,.178,.128,-.043]],16,.003)
  }
  loft(fabric,tee,[[.457,.101,.109,.046],[.495,.119,.113,.047],[.524,.091,.093,.017]],14,.001);
  for(let s of [-1,1]){
    const edge=parka?[[.057*s,.022,.139],[.062*s,.12,.154],[.064*s,.271,.165],[.068*s,.397,.168],[.082*s,.47,.154],[.112*s,.525,.11]]
       :[[.046*s,.022,.139],[.047*s,.143,.153],[.052*s,.291,.154],[.08*s,.414,.147],[.093*s,.476,.142],[.122*s,.523,.107]];
    for(const v of edge){v[2]+=.009}
    for(let j=1;j<edge.length;j++){
      const a=edge[j-1],b=edge[j];
      patch(fabric,tee,[[0,a[1],a[2]+.012],a,b,[0,b[1],b[2]+.012]])
    }
    pipe(fabric,shade,edge,.011,.002);
    pipe(fabric,parka?white:silver,edge.map(([x,y,z])=>[x*.932,y,z+.008]),parka?.005:.003,.0007);
    pipe(fabric,shade,[[.103*s,.092,.134],[.151*s,.164,.108],[.165*s,.215,.097]],.006,.001);
    pipe(fabric,parka?accent:ink,[[.12*s,.114,.133],[.142*s,.155,.12]],.003,.0006);
    pipe(fabric,jacket,[[.145*s,.502,.031,.059],[.148*s,.543,.088,.043],[.105*s,.525,.114,.025]],.03,.003);
    if(cut==='puffer'){
      pipe(fabric,jacket,[[s*.123,.492,-.026,.067],[s*.14,.551,.027,.056],[s*.128,.571,.077,.042],[s*.096,.497,.143,.017]],.04,.002);
      pipe(fabric,white,[[s*.079,.47,.158],[s*.102,.551,.122],[s*.132,.59,.067]],.004,.0004)
    }
    if(cut==='parka'){
      pipe(fabric,white,[[s*.16,.539,.062,.029],[s*.146,.548,.109,.032],[s*.096,.494,.138,.021]],.022,.002);
      h.style(fabric,2);
      pipe(fabric,ink,[[s*.117,.51,.14],[s*.106,.44,.16],[s*.097,.321,.161]],.004,.001);
      oval(fabric,accent,s*.096,.32,.162,.006,.006,.013,.001);
      h.style(fabric);
      for(let y of [.16,.361]){
        patch(fabric,shade,[[s*.077,y,.158],[s*.145,y+.012,.127],[s*.145,y+.045,.127],[s*.077,y+.036,.157]])
      }
    }
    if(track){
      pipe(fabric,navy,[[.148*s,.481,-.022,.058],[.151*s,.549,.023,.043],[.104*s,.534,.093,.036],[.087*s,.477,.135,.014]],.036,.002);
      for(let j of [0,1]){
        const y=.366+j*.044;
        const q=[[s*.066,y,.148],[s*.125,y,.126],[s*.185,y,.084],[s*.206,y,.04]];
        for(let n=1;n<q.length;n++){
          const a=q[n-1],b=q[n];
          patch(fabric,navy,[a,b,[b[0],y+.022,b[2]],[a[0],y+.022,a[2]]]);
        }
      }
    }
  }
}

export function accessories(c,h){
  if(c.hair==='fade')return highFade(h);
  const {head,chest,loft,pipe,oval,patch,rnd}=h;
  const {skin,cheek,hair,beard,build,depth,chain}=c;
  const texture=hair==='buzz'?0x271b20:0x18151e;
  const fade=hair==='waves'?0x492925:0x412725;
  // Short cuts use a curved hairline with a graduated fade around the ears.
  const {vert,connect,V}=h;
  let start=head.batch.ed.length;
  h.style(head,0,.002,.74);
  const count=36;
  for(let j=0;j<=10;j++){
    for(let i=0;i<count;i++){
      let a=i*2*pi/count,x=sin(a),z=cos(a),line=hair==='lineup'?.179:hair==='waves'?.147:.153;
      const temple=Math.max(0,Math.min(1,(z-.24)/.46));
      const base=.064+Math.min(0,z)*.07+temple*(line-.064);
      const v=j/10,ang=Math.max(0,(v-.31)/.69)*pi/2;
      const y=base+(.179-base)*Math.min(1,v/.31)+sin(ang)*.085;
      let rad=(.13-(j===0?.024:0)*Math.max(0,z))*cos(ang);
      if(z<0&&y<.092)rad*=1-.398*(-z)*(1-y/.092)**1.6;
      if(hair==='waves'&&j>2)rad+=.002*cos(j*pi+.68*sin(a*3));
      if(hair==='buzz')rad*=.996+.011*rnd(i+105*j);
      const point=V(x*rad,y,z*rad-.009*Math.max(0,-z));
      const tint=j===0?cheek:j<3?fade:hair==='buzz'&&rnd(i+j*90)>.53?0x382127:texture;
      vert(head,point,tint,.0014)
    }
    if(j)connect(head,start+(j-1)*count,count)
  }
  loft(head,fade,[[-.01,.055,.041,-.032],[.047,.099,.069,-.042],[.086,.116,.08,-.044],[.103,.104,.082,-.043]],20,.001);
  for(let s of [-1,1]){
    if(c.earrings)oval(head,white,s*.136,.015,-.005,.008,.012,.012,.001);
  }
  if(hair==='lineup'){
    for(let s of [-1,1])pipe(head,ink,[[s*.119,.077,.035,.002],[s*.115,.121,.046,.007],[s*.095,.167,.077,.008]],.008,.001);
  }
  if(hair==='curl'){
    for(let j=0;j<4;j++)for(let i=0;i<19;i++){
      const a=2*pi*(i+j*.347)/19,r=.115*cos(.12+.36*j);
      const y=.178+.078*sin(.12+.36*j)+rnd(i+j*27)*.009;
      oval(head,i%3?0x14131c:0x231d24,r*sin(a),y,r*cos(a),.017,.017,.018,.0008,5);
    }
  }
  h.style(head,0,.003,.69);
  if(beard==='trim'){
    // A geometric lower contour extends beyond the jaw, with fine sideburns.
    loft(head,ink,[[-.065,.038,.022,.082],[-.049,.073,.056,.052],[-.022,.094,.076,.03],[.009,.103,.086,.011],[.027,.105,.074,.005]],18,.002,.77);
    for(let s of [-1,1]){
      pipe(head,ink,[[s*.111,.083,.026,.008],[s*.107,.037,.039,.011],[s*.093,.007,.049,.016],[s*.078,-.016,.06,.018]],.015,.002);
    }
  }else if(beard==='stubble'||beard==='small'){
    loft(head,0x231720,[[-.051,.021,.021,.101],[-.037,.035,.024,.102],[-.023,.032,.018,.115]],14,.0017);
  }else if(beard==='goatee'){
    loft(head,0x211820,[[-.054,.016,.016,.104],[-.041,.032,.027,.103],[-.021,.035,.022,.102]],12,.002);
  }
  if(chain){
    h.style(chest,1,.49,0);
    const heavy=chain==='double',polish=chain==='silver';
    const color=polish?silver:gold;
    for(let n=0;n<(heavy?2:1);n++){
      const links=heavy?32:26,y0=heavy?.294-n*.066:.359;
      const strand=[];
      for(let i=0;i<=links;i++){
        const t=i*2/links-1,abs=Math.abs(t),
          z=(heavy?.191:.192)-.029*t*t-.079*abs**5,
          y=y0+(.539-y0)*t*t,r=heavy?.012:.008;
        strand.push([t*.113*build,y,z*depth]);
        oval(chest,i%2?color:polish?white:0xffe489,t*.113*build,y,z*depth,r,r*.72,r*(1+.53*abs),.001,5);
      }
      pipe(chest,color,strand,heavy?.005:.003,.0003,5);
    }
    if(heavy){
      for(let s of [-1,1])pipe(chest,gold,[[s*.112*build,.539,.083*depth],[s*.111*build,.543,.021],[s*.094*build,.537,-.049]],.01,.001);
      const z=.203*depth;
      oval(chest,gold,0,.189,z,.047,.01,.047,.002,12);
      oval(chest,0x995727,0,.189,z+.009,.037,.009,.036,.001,10);
      for(let k=0;k<5;k++){
        const a=k*2*pi/5;
        patch(chest,0xffde79,[[0,.189,z+.02],[.032*sin(a),.189+.032*cos(a),z+.02],[.017*sin(a+.68),.189+.017*cos(a+.68),z+.02]]);
      }
    }
  }
}

export function sleeves(c,s,h){
  const {upper,fore,loft,pipe,oval}=h;
  const {skin,cheek,cut,sleeve,shade,accent}=c;
  if(cut==='tee'){
    loft(upper,skin,[[-.348,.052,.06],[-.306,.075,.077],[-.233,.093,.095],[-.18,.092,.097],[-.107,.077,.084]],12,.0035);
    loft(upper,sleeve,[[-.188,.096,.102],[-.168,.112,.113],[-.128,.104,.107],[-.047,.123,.118],[.038,.112,.109],[.071,.087,.083],[.086,.05,.045]],12,.004);
    loft(upper,shade,[[-.179,.11,.113],[-.17,.114,.115]],12,.0015);
    loft(fore,skin,[[-.248,.049,.051],[-.19,.062,.059],[-.081,.084,.083],[-.03,.083,.084],[.021,.078,.065],[.056,.058,.047]],12,.0035);
  }else{
    if(cut==='wave'){
      h.style(upper,0,.016,2);
      h.style(fore,0,.016,2);
    }
    loft(upper,sleeve,[[-.337,.069,.07],[-.276,.081,.085],[-.251,.09,.093],[-.168,.101,.104],[-.153,.089,.091],[-.123,.103,.108],[-.029,.116,.112],[.034,.107,.099],[.079,.069,.067],[.091,.023,.022]],12,.004);
    loft(fore,sleeve,[[-.226,.056,.054],[-.203,.077,.077],[-.168,.07,.079],[-.132,.079,.081],[-.067,.083,.088],[.002,.078,.071],[.042,.058,.053],[.065,.029,.029]],12,.004);
    if(cut==='wave'){
      h.style(upper);
      h.style(fore);
      loft(fore,ink,[[-.256,.053,.056],[-.2,.065,.068]],12,.002);
      loft(fore,accent,[[-.244,.058,.06],[-.239,.059,.062]],12,.0008);
      return;
    }
    loft(fore,ink,[[-.252,.051,.055],[-.197,.062,.067]],10,.002);
    if(c.stripes){
      for(let a of [-.172,.172]){
        pipe(upper,c.stripes,[[s*.07,.067,a*.069],[s*.107,.011,a*.107],[s*.108,-.11,a*.108],[s*.093,-.177,a*.096],[s*.087,-.247,a*.09],[s*.076,-.29,a*.076]],.009,.001);
        pipe(fore,c.stripes,[[s*.071,.003,a*.07],[s*.08,-.073,a*.081],[s*.074,-.135,a*.075],[s*.073,-.2,a*.074]],.008,.001);
      }
    }else{
      loft(upper,ink,[[-.121,.106,.111],[-.061,.117,.115]],12,.001);
      if(cut==='parka'){
        oval(upper,ink,s*.11,-.071,.003,.011,.062,.061,.001,8);
        oval(upper,silver,s*.121,-.071,.003,.003,.034,.034,.001,8);
        oval(upper,ink,s*.124,-.071,.003,.002,.024,.024,.001,8);
      }else loft(upper,accent,[[-.087,.114,.115],[-.076,.114,.116]],12,.001);
      loft(fore,accent,[[-.24,.056,.059],[-.233,.057,.06]],12,.001);
    }
  }
  if(c.watch&&s===1){
    h.style(fore,0,.77,0);
    loft(fore,gold,[[-.243,.063,.068],[-.199,.067,.069]],12,.002);
    for(let n=0;n<4;n++){
      const y=-.238+.011*n;loft(fore,0xffe786,[[y,.067,.069],[y+.004,.068,.07]],12,.001);
    }
    oval(fore,gold,.066,-.221,.003,.013,.038,.038,.001);
    oval(fore,ink,.076,-.221,.003,.009,.031,.031,.001);
    pipe(fore,white,[[.085,-.211,.017],[.085,-.221,0],[.085,-.204,-.013]],.002,0)
  }
}

export function facialDetails(c,h){
  if(c.beard==='line')return facialHair(h);
  const {p,line,fill,spot,shadow,inkHex}=h;
  const stubble=c.beard==='stubble';
  if(c.beard){
    for(let s of [-1,1]){
      p.save();p.scale(s,1);
      if(c.beard==='trim'){
        fill('M0 -20 L24 -18 Q37 -9 41 7 L47 -1 L81 13 Q99 24 109 62 L121 72 L125 -61 L0 -59 Z','#19151b');
        fill('M0 -29 Q54 -14 93 4 L116 -5 L0 -60 Z','#100e18');
      }
      if(c.beard==='goatee'){
        fill('M0 -19 L14 -18 Q30 -16 32 -2 L36 3 L36 -26 L24 -53 L0 -55 Z','#28181b');
      }
      fill('M3 19 C18 21 40 17 46 1 L36 7 Q19 13 5 13 Z',stubble?'#402123':'#21161b');
      if(c.beard==='stubble'){
        fill('M0 -20 L12 -14 L23 -18 L36 -38 L36 -50 L0 -52 Z',inkHex)
      }
      for(let i=0;i<24;i++){
        const x=i*2.8,y=-24+.29*x-8*(i%3);
        line('M'+x+' '+y+' l2 -5',i%2?shadow:inkHex,.85)
      }
      p.restore();
    }
    fill('M-17 -10 Q-2 -16 17 -10 L10 -19 L-9 -19 Z',inkHex);
  }
  if(c.brow===4){
    fill('M-43 6 Q4 1 47 15 Q-1 -25 -43 6 Z',inkHex);
    fill('M-33 4 Q1 3 39 11 Q3 -7 -33 4 Z','#fdf1e6');
    line('M40 18 L49 14',inkHex,2);return;
  }
  fill('M-40 4 Q0 14 40 4 L32 -1 Q0 -8 -32 -1 Z',shadow);
  fill('M-43 4 Q0 8 43 4 Q2 -2 -43 4 Z',inkHex);
  fill('M-19 -2 Q-1 -8 20 -2 Q2 -12 -19 -2 Z','#b86950');
}
