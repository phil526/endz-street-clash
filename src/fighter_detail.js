// Pattern pieces are part of the existing joint meshes. Separate fabric
// panels, seams and trims add detail without another draw call.
const deep=0x131322, coal=0x242538, graphite=0x3c4254, silver=0xdce8f5, milk=0xfffaf0;
const {sin,cos,PI:pi}=Math;
const mix=(x,y,t)=>x+(y-x)*t;
const sat=t=>Math.max(0,Math.min(1,t));
const scale=(hex,n)=>[16,8,0].reduce((rgb,k)=>rgb|(Math.max(0,Math.min(255,((hex>>k)&255)*n))<<k),0);

// Rings follow the large garment shapes and pinch locally rather than all
// around the circumference. Narrow, brighter ridges alternate with valleys.
export function tailoring(g,c,rows,n,e,b,links){
  if(e<.003||!g.pattern||rows.length<4)return false;
  const {vert,V,connect}=links;
  const from=g.batch.ed.length;
  const seed=g.pattern;
  const sleeve=seed===1,leg=seed===2;
  let count=0;
  const level=(a,q,f,fold)=>{
    const [y0,w0,d0=w0,z0=0,x0=0,color=c]=a;
    const [y1,w1,d1=w1,z1=0,x1=0]=q;
    for(let j=0;j<n;j++){
      const t=2*pi*j/n;
      const k=cos(t*2.1+3*y0),l=sin(29*y1+t*3);
      const wave=sin(t+seed*.775+7*y0);
      const stretch=fold?.208*wave+.06*l:0;
      const h=f+stretch;
      const y=mix(y0,y1,h),w=mix(w0,w1,h),d=mix(d0,d1,h),x=mix(x0,x1,h),z=mix(z0,z1,h);
      const edge=sat((y-rows[0][0])*37)*sat((rows.at(-1)[0]-y)*37);
      const depth=fold?.007+.065*sat(.36+.77*k+.39*l):0;
      const p=(sleeve?.88:leg?.76:.55)*depth*edge;
      const r=1+p*(fold===1?.57:-.75)+edge*.016*(k+l);
      const lean=seed===3?.0035:.007;
      let v=V(x+w*sin(t)*r,y+lean*edge*wave,z+d*cos(t)*r);
      const val=fold===2?1-1.95*p:fold===1?1+1.48*p:1;
      vert(g,v,val===1?color:scale(color,val),e);
    }
    if(count)connect(g,from+(count-1)*n,n);
    count++;
  };
  for(let i=0;i<rows.length;i++){
    let a=rows[i],q=rows[Math.min(i+1,rows.length-1)];
    level(a,q,0,0);
    if(q[0]-a[0]>.039&&i>0&&q[1]>.04){
      level(a,q,.33,1);level(a,q,.51,2);
      if(q[0]-a[0]>.15){level(a,q,.68,1);level(a,q,.755,2)}
    }
  }
  const top=from+(count-1)*n;
  for(let i=1;i<n-1;i++)g.batch.idx.push(from,from+i+1,from+i,top,top+i,top+i+1);
  return true
}

export function glove(s,g,skin,shade,accent,h){
  const {loft,oval,pipe,style}=h;
  style(g,0,.015,.86);
  loft(g,deep,[[-.056,.042,.049],[-.036,.06,.065],[.003,.058,.063],[.026,.053,.058],[.052,.05,.05],[.071,.048,.044]],12,.002,.68);
  // Wrist strap, painted tab and raised back panel.
  loft(g,coal,[[.019,.055,.059],[.029,.06,.058],[.066,.053,.054],[.075,.05,.05]],12,.002,.64);
  loft(g,accent,[[.056,.057,.058],[.063,.055,.056]],12,.001,.64);
  pipe(g,graphite,[[s*.043,.029,-.04],[s*.054,.034,0],[s*.043,.03,.038]],.006,.001);
  for(let j=0;j<3;j++){
    let z=(j-1)*.026;
    pipe(g,accent,[[s*.056,.041,z-.004,.001],[s*.057,.057,z+.005,.004]],.003,.0007,5);
  }
  for(let j=0;j<4;j++){
    const z=(j-1.5)*.03+.001,
      y=-.051-.009*sin((j+.2)*.932),
      size=[.018,.019,.0187,.0175][j];
    // Staggered fingers curl back toward the palm.
    pipe(g,skin,[[s*.037,y+.007,z,size,shade],[s*.013,y-.006,z,size+.001],[-s*.025,y-.002,z,size],[-s*.046,y+.009,z,size-.001],[-s*.045,y+.035,z,size-.002,shade]],size,.0013,7);
    pipe(g,shade,[[-s*.042,y+.004,z-.009],[-s*.047,y+.003,z],[-s*.043,y+.007,z+.01]],.0014,0,5);
    // Padded knuckles and double stitching.
    pipe(g,coal,[[s*.019,y-.001,z,.019],[s*.042,y+.004,z,.019],[s*.049,y+.024,z,.02],[s*.043,.009,z,.018]],.019,.0018,7);
    pipe(g,graphite,[[s*.053,y+.001,z,.012],[s*.062,y+.021,z,.012],[s*.063,.011,z,.007]],.011,.0014,6);
    pipe(g,deep,[[s*.057,y+.019,z-.012],[s*.065,y+.017,z],[s*.058,y+.019,z+.012]],.002,.0008);
    pipe(g,deep,[[s*.025,y-.017,z-.012],[s*.021,y-.023,z],[s*.024,y-.016,z+.012]],.003,.0007);
  }
  pipe(g,skin,[[-s*.008,.014,.046,.02],[-s*.041,-.001,.059,.022],[-s*.061,-.025,.048,.021],[-s*.063,-.04,.022,.02],[-s*.055,-.043,.012,.014]],.02,.0016,8);
  pipe(g,coal,[[-s*.011,.02,.05,.025],[-s*.041,.004,.053,.024],[-s*.055,-.009,.05,.022]],.025,.0018,7);
  // Short curved thumbnail.
  oval(g,scale(skin,1.19),-s*.077,-.036,.031,.003,.009,.009,.0006,6);
}

export function fittings(s,body,h){
  const {thigh,shin,upper,fore,foot}=body;
  const {pipe,oval,loft,patch,style,accent,c,pants}=h;
  const seam=scale(pants,.62),lit=scale(pants,1.2);
  // The trouser seam steps around the knee instead of floating off the limb.
  style(thigh,0,.001);
  pipe(thigh,seam,[[s*.086,-.023,-.081],[s*.099,-.103,-.081],[s*.094,-.201,-.08],[s*.091,-.271,-.073],[s*.081,-.349,-.068],[s*.074,-.403,-.042]],.0035,.0008);
  pipe(thigh,lit,[[s*.086,-.056,-.089],[s*.093,-.104,-.086],[s*.09,-.203,-.088],[s*.086,-.268,-.081]],.002,0);
  const baseY=c?.distressed?-.365:-.376;
  for(let i=0;i<2;i++){
    let y=baseY+i*.014;
    pipe(thigh,i?lit:seam,[[-s*.08,y-.028,.061,.001],[-s*.033,y-.014,.101,.003],[.008*s,y-.007,.107,.002],[s*.055,y+.005,.086,.0004]],.002,0,5)
  }
  if(!c){
    // Edge binding, press studs and folded flap on the utility pocket.
    pipe(thigh,seam,[[s*.15,-.192,-.079],[s*.161,-.191,0],[s*.15,-.19,.078]],.003,.0005);
    for(let j=0;j<5;j++){
      const z=-.055+.018*j;
      pipe(thigh,lit,[[s*.158,-.264,z],[s*.158,-.264,z+.011]],.0018,0)
    }
    // A nylon pocket strap has a stationary anchor above the loose end.
    style(thigh,5,.01);
    const x=.161*s;
    const tape=[[x,-.193,-.058],[x,-.244,-.058],[x,-.291,-.066],[x+.02*s,-.373,-.082]];
    for(let i=0;i<3;i++){
      const a=tape[i],b=tape[i+1];
      patch(thigh,i===2?accent:deep,[a,b,[b[0]+s*.007,b[1],b[2]+.029],[a[0]+s*.008,a[1],a[2]+.029]])
    }
    style(thigh);
  }
  // Toe stitching, heel stabiliser and lace eyelets.
  style(foot,0,.05);
  for(let sign of [-1,1]){
    pipe(foot,graphite,[[sign*.067,-.031,.147,.001],[sign*.055,-.01,.165,.002],[sign*.037,.001,.173,.001]],.002,.0004,5);
    pipe(foot,accent,[[sign*.069,-.049,-.039,.008],[sign*.054,-.007,-.078,.008],[sign*.033,.003,-.088,.006]],.006,.001,6);
    for(let j=0;j<3;j++)oval(foot,deep,sign*.044,.049-j*.013,.09+j*.024,.006,.006,.006,.0006,5);
    for(let j=0;j<6;j++){
      let z=.023*j;
      pipe(foot,coal,[[sign*.082,-.08,z],[sign*.083,-.092,z+.003]],.0018,0,4)
    }
  }
  style(upper);style(fore);
  if(c?.cut!=='tee'){
    pipe(fore,deep,[[s*.073,-.092,-.021,.0003],[s*.083,-.116,.005,.003],[s*.075,-.134,.023,.0005]],.003,0,5);
    pipe(upper,deep,[[s*.072,.038,-.069,.0002],[s*.087,-.042,-.068,.003],[s*.083,-.115,-.064,.002],[s*.074,-.183,-.06,.0002]],.003,0,5);
  }
}

export function jacketTrim(h){
  const {id,c,chest,pipe,loft,patch,oval,style,accent}=h;
  if(c?.cut==='tee')return;
  // Metal zip pull on a short chain and contrasting lanyard.
  style(chest,0,.5,0);
  for(let s of [-1,1]){
    const x=(c?.cut==='wave'?.091:c?.cut==='track'?.051:c?.cut==null?.035:.069)*s*(c?.build??1);
    const hgt=c?.cut==null?.144:.111;
    const z=.165*(c?.depth??1);
    pipe(chest,silver,[[x,hgt+.014,z],[x,hgt-.007,z+.004]],.006,.0005);
    style(chest,2,.26,.16);
    pipe(chest,deep,[[x,hgt-.006,z+.005],[x+s*.012,hgt-.044,z+.017],[x+s*.016,hgt-.062,z+.022]],.005,.001,5);
    pipe(chest,accent,[[x+s*.012,hgt-.044,z+.017],[x+s*.016,hgt-.062,z+.022]],.0054,.001,5);
    style(chest,0,.45,0);
  }
  if(id<2){
    for(let s of [-1,1]){
      oval(chest,silver,s*.101,.471,.176,.011,.005,.011,.0008,7);
      style(chest,2,.59,.04);
      const x=.092*s,y=.28+s*.018;
      pipe(chest,silver,[[x,y+.01,.158],[x,y-.018,.158]],.0054,.001);
      pipe(chest,accent,[[x,y-.014,.158],[x,y-.02,.158]],.0058,0);
    }
    // Ribbed jacket waistband.
    style(chest);
    for(let i=0;i<16;i++){
      const angle=(i+.5)*pi/8;
      pipe(chest,deep,[[.178*sin(angle),.083,.139*cos(angle)],[.189*sin(angle),.113,.142*cos(angle)]],.002,.0004,4)
    }
  }
  style(chest);
}

// Hand-inked features use millimetre coordinates in the projected facial UV.
export function portraitFinishing({p,fill,line,spot,shadow,inkHex},id,c){
  const original=id<2,tan=id===1;
  const warm=tan?'#ffd4a0':id===0?'#cf8051':'#ce8353';
  for(let s of [1,-1]){
    p.save();p.scale(s,1);
    const rr=c?.brow===4?49:c?.brow===3?47:c?.brow===2?53:43;
    const eyeX=original?37:rr;
    const edge=original?'M17 67 L76 91 L66 72 L27 64 Z':'M22 68 Q53 81 77 78 L61 68 L41 66 Z';
    p.save();p.clip(new Path2D(edge));
    // Iris with a black upper lid reflection and amber lower light.
    let iris=p.createLinearGradient(0,64,0,82);
    iris.addColorStop(0,tan?'#fa2a45':original?'#ffc446':'#dda066');
    iris.addColorStop(.57,tan?'#a01638':'#804023');iris.addColorStop(.83,'#251424');
    spot(eyeX,74,original?9.5:9,iris);
    spot(eyeX,75,5.7,'#120d1b');
    spot(eyeX+3.1,76,2,tan?'#ffecec':'#fff8e6');
    spot(eyeX-3.6,69.6,.99,'#fff4d5');
    for(let i=-3;i<4;i++){
      line('M'+(eyeX+1.75*i)+' 68 l'+(i*.57)+' -1.9','#c87740',.4);
    }
    p.restore();
    if(original){
      fill('M9 68 Q28 71 43 81 L86 100 Q73 89 43 77 L25 69 Z',inkHex);
      line('M10 89 Q14 74 24 80 M19 76 L50 97 M54 103 L88 117',inkHex,1.1);
      fill('M13 63 L27 66 L37 63 L26 62 Z',shadow);
      fill('M78 92 L89 104 L74 95 L66 89 Z',inkHex);
      line('M29 58 L40 58 M68 72 L73 75 L84 90',inkHex,.84);
    }else{
      const brow=id===3?'M19 89 Q42 120 86 99 L64 103 Q43 107 19 89 Z':
        'M11 91 L18 85 Q52 115 91 104 L76 100 Q53 107 17 79 Z';
      fill(brow,'#1e1318');
      line('M12 87 Q15 79 18 76 Q26 66 33 69 M48 80 Q68 81 83 84 M48 63 L66 66 L75 71',inkHex,1.35);
      for(let j=0;j<5;j++)line('M'+(37+j*5)+' '+(96+j)+' l6 4',shadow,.6);
      if(id===2||id===4){
        line('M3 99 Q9 89 8 80 M24 90 L29 97 M13 83 Q18 78 23 77',inkHex,1.6);
      }
      line('M4 57 L8 50 M19 24 L23 21',warm,1.6)
    }
    // Broken cheek hatching and a narrow reflected highlight.
    for(let i=0;i<9;i++){
      const x=69+i*2.4,y=42+i*1.61;
      line('M'+x+' '+y+' l'+(2.9+2.4*Math.sin(.74*i))+' '+(-2.8-i*.35),shadow,.62);
    }
    line('M61 56 L70 59',warm,.85);
    if(!original){
      line('M14 18 Q32 17 42 9',inkHex,.93);
      line('M73 63 Q88 70 92 77',shadow,1.03);
      if(id===4){
        for(let i=0;i<19;i++){
          const x=22+i*4.1,y=-20+i*1.86;
          line('M'+x+' '+y+' l-3 '+(i%2?-4:-7),'#1b1118',1.31);
        }
      }
    }
    p.restore()
  }
  if(id===6)return; // Lip highlights are on the articulated mouth.
  if(id===5){
    for(let i=-2;i<3;i++)line('M'+(i*9)+' 6 l1 -4','#ba9a8e',.61);
    line('M-27 -2 Q-3 -11 24 -1',shadow,1);
  }else{
    line('M-13 -2 Q-3 -5 11 -3',warm,.86);
  }
  if(id===1){
    line('M-21 3 Q9 2 41 16 M38 18 L44 14',inkHex,1.43)
  }
}

export function ears(h){
  const {head,pipe,oval,style,c}=h;
  const deep=c?.cheek??(h.id===0?0x522023:0x9b4f44);
  const light=c?.light??(h.id===0?0xbd754e:0xffd7a2);
  for(let s of [-1,1]){
    pipe(head,deep,[[s*.121,.071,-.008,.0015],[s*.133,.061,-.003,.002],[s*.138,.041,-.003,.003],[s*.132,.023,-.003,.001]],.002,.0005,5);
    pipe(head,light,[[s*.12,.074,-.018,.002],[s*.13,.067,-.005,.004],[s*.139,.052,-.012,.003],[s*.139,.042,-.013,.001]],.003,0,6);
    pipe(head,deep,[[s*.137,.063,-.006,.001],[s*.14,.051,-.019,.003],[s*.14,.041,-.014,.003],[s*.133,.033,-.016,.001]],.002,0,6);
    if(!c||c.earrings){
      style(head,0,.81,0);
      oval(head,0x898aa1,s*.132,.015,-.002,.008,.013,.013,.0004,8);
      oval(head,milk,s*.138,.015,-.002,.008,.009,.009,.0004,7);
    }
  }
  style(head,0,.012,.17)
}
