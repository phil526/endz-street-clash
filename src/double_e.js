// D Double E. Geometry is authored in the same local bone spaces as the crew,
// including separate anchors for the lower jaw, the shout and the gold links.
const {sin,cos,PI}=Math;
const gold=0xffba39,pearl=0xfff3ac,silver=0xe1efff,ink=0x10101c;

export function waveJacket(c,h){
  const {chest,group,style,loft,oval,pipe,vert,V}=h;
  const g=group(chest);
  g.scale.set(c.build,1,c.depth);
  loft(chest,c.skin,[[.438,.095,.082],[.554,.077,.075],[.674,.071,.07,.036]]);
  loft(g,c.tee,[[-.031,.18,.141],[.012,.194,.149],[.069,.192,.153],[.091,.179,.151],[.16,.187,.151],[.25,.184,.147],[.382,.21,.157],[.456,.202,.154],[.502,.14,.122],[.534,.094,.092]],20,.002,.83);
  loft(g,0x102eaa,[[.504,.145,.124],[.525,.118,.112],[.537,.097,.093]],16,.001);
  loft(g,0x467dfd,[[.525,.119,.113],[.53,.113,.106]],16,0);
  // An actual open jacket with a shaped edge, so the tee stays visible
  // even when the camera looks across the ribs at a shallow angle.
  const profile=[ // y, width, depth, opening angle
    [-.052,.205,.154,.45],[-.024,.217,.164,.44],[.05,.215,.169,.43],
    [.117,.205,.172,.45],[.193,.209,.169,.43],[.275,.208,.166,.46],
    [.395,.229,.178,.48],[.462,.225,.171,.52],[.503,.207,.152,.60],
    [.539,.151,.121,.84]
  ];
  const steps=26,seam=[];
  style(g,6,.016,2);
  for(const [y,w,d,gap] of profile){
    seam.push([w*sin(gap),y,d*cos(gap)+.007]);
    for(let i=0;i<=steps;i++){
      const a=gap+(2*PI-2*gap)*i/steps;
      const k=vert(g,V(w*sin(a),y,d*cos(a)),c.jacket,.004);
      if(i&&k>steps){
        const j=k-steps-2;
        g.batch.idx.push(j,j+1,k-1,j+1,k,k-1);
      }
    }
  }
  style(g,4,.016,2);
  loft(g,c.jacket,[[.287,.064,.039,-.142],[.332,.134,.076,-.148],
    [.421,.194,.106,-.122],[.516,.218,.127,-.086],[.571,.197,.117,-.061],
    [.598,.17,.101,-.055],[.602,.127,.08,-.052]],16,.004);
  for(let s of [-1,1]){
    style(g,6,.006);
    const edge=seam.map(([x,y,z])=>[x*s,y,z]);
    pipe(g,c.shade,edge,.013,.002);
    style(g,6,.35,0);
    pipe(g,0x92afc5,edge.map(([x,y,z])=>[x*.936,y,z+.011]),.0035,.0006);
    style(g,0,.016,2);
    pipe(g,c.jacket,[[s*.14,.541,-.049,.067],[s*.153,.562,.024,.066],
      [s*.151,.553,.083,.054],[s*.129,.524,.123,.043],[s*.107,.452,.155,.013]],.05,.0028,10);
    style(g);
    pipe(g,c.shade,[[s*.128,.539,-.048,.048],[s*.131,.56,.043,.04],
      [s*.117,.531,.114,.022],[s*.093,.446,.161,.006]],.035,.002);
    pipe(g,c.accent,[[s*.15,.599,-.019],[s*.145,.596,.049],[s*.132,.561,.116],[s*.107,.492,.158]],.004,.0005);
    pipe(g,c.shade,[[s*.126,.081,.14],[s*.145,.138,.123],[s*.174,.207,.098]],.007,.001);
    pipe(g,c.accent,[[s*.128,.096,.143],[s*.14,.134,.132]],.003,.0005);
    oval(g,silver,s*.119,.471,.166,.009,.005,.009,.0008);
    style(g,2,.012);
    const y=.306+.027*s;
    pipe(g,ink,[[s*.119,.471,.17],[s*.132,.414,.174],[s*.122,y,.168]],.0045,.001);
    oval(g,silver,s*.122,y,.168,.005,.005,.014,.001);
  }

  style(g,1,.58,0);
  for(let s of [-1,1]){
    // Lay the links against the front of the shirt, level at the bail.
    const path=[[0,.205,.169],[s*.036,.244,.166],[s*.06,.338,.165],
      [s*.074,.427,.166],[s*.083,.5,.138],[s*.096,.547,.057],[s*.077,.555,-.01]];
    pipe(g,0xb37124,path,.005,.001);
    let count=0;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.012);
      for(let j=0;j<n;j++){
        const [x,y,z]=a.map((p,k)=>p+(b[k]-p)*j/n);
        const flat=(count++%2)===0;
        oval(g,flat?gold:pearl,x,y,z,flat?.007:.0045,.006,.007,.0008,6);
      }
    }
  }
  oval(g,gold,0,.202,.171,.01,.007,.014,.001);
  const pendant=[[-.022,.132,.174],[-.022,.19,.174],[.003,.19,.174],
    [.022,.18,.174],[.028,.163,.174],[.024,.147,.174],[.007,.132,.174],[-.022,.132,.174]];
  pipe(g,0xb5731e,pendant,.01,.0018);
  pipe(g,pearl,pendant.map(([x,y,z])=>[x,y,z+.006]),.006,.0008);
}

function shades({head,pipe,style,oval,V,vert}){
  // Curved silver wraparound frames. Generate the mirror surface from the
  // same perimeter to avoid cracks on profile shots.
  for(let s of [-1,1]){
    const rim=[];
    const n=28;
    const lens=(x,y)=>[s*(.057+x*.048),.076+y*.027+x*.002,
      .145-.017*x-.013*x*x-.008*y*y+.002*y];
    style(head,0,.24,-1);
    const center=vert(head,V(...lens(0,0)),ink,0);
    for(let i=0;i<=n;i++){
      const a=2*PI*i/n,y=sin(a),x=cos(a)*(1+.079*y);
      rim.push(lens(x,y));
      const k=vert(head,V(...rim[i]),ink,0);
      if(i)head.batch.idx.push(center,s===1?k-1:k,s===1?k:k-1);
    }
    style(head,0,.68,0);
    pipe(head,silver,rim,.0031,.0013,6);
    pipe(head,silver,[[s*.103,.083,.114,.006],[s*.119,.085,.095,.006],
      [s*.128,.082,.054,.005],[s*.128,.075,-.018,.005],[s*.122,.058,-.044,.004]],.005,.0015);
    oval(head,0x3a576c,s*.123,.084,.076,.006,.016,.006,.0007,8);
    oval(head,silver,s*.129,.084,.076,.002,.009,.003,0,8);
  }
  pipe(head,silver,[[-.009,.083,.148],[0,.087,.149],[.009,.083,.148]],.0035,.0014);
  style(head);
}

export function highFade(h){
  const {head,style,loft,rnd,vert,V,connect}=h;
  // The edge follows the temples down to the nape. Lift the front of the
  // first row to give the forehead a crisp line above the glasses.
  const profile=[
    [.021,.102,.112,.017,0x81462f],[.05,.112,.118,.009,0x80432e],
    [.083,.119,.12,.008,0x70412f],[.12,.125,.121,.004,0x53352d],
    [.155,.124,.122,.003,0x322228],[.173,.121,.121,.001,0x211923],
    [.19,.124,.125,0,0x15131a],[.205,.124,.126,0,0x1c1822],
    [.22,.124,.126,-.002,0x15131b],[.233,.123,.124,-.003,0x1e1b23],
    [.245,.118,.12,-.004,0x19171f],[.255,.111,.116,-.004,0x201d27],
    [.265,.097,.104,-.004,0x1a171e],[.269,.081,.089,-.004,0x1b181f],
    [.271,.059,.062,-.004,0x201c24],[.272,.03,.03,-.004,0x19171e],
    [.273,0,0,-.004,0x201d27]
  ];
  const n=64,round=x=>Math.sign(x)*Math.pow(Math.abs(x),.79);
  style(head,0,.009,3);
  for(let j=0;j<profile.length;j++){
    let k;
    for(let i=0;i<n;i++){
      const a=2*PI*i/n,q=cos(a);
      const edge=q>.54?5:q>.44?4:q>.26?3:q>-.19?2:q>-.48?1:0;
      const [y,w,d,z,tint]=profile[Math.max(j,edge)];
      const amp=j>=6&&j<16?.006:0;
      const dr=amp*(rnd(i+100*j)-.5);
      const x=(w+dr)*round(sin(a));
      const elevation=y+amp*(rnd(i+251*j)-.5);
      k=vert(head,V(x,elevation,z+(d+dr)*round(q)),tint,.0024);
    }
    if(j)connect(head,k-2*n+1,n);
  }
  shades(h);
  style(head,7,.006,.24);
  // Projected chin stubble continues around the three-dimensional jawline.
  loft(head,ink,[[-.059,.024,.023,.085],[-.053,.049,.044,.071],
    [-.041,.06,.055,.066],[-.033,.041,.04,.084]],16,.0018,.77);
  style(head);
}

export function facialHair({p,fill,line,inkHex}){
  for(let s of [-1,1]){
    p.save();p.scale(s,1);
    fill('M1 19 Q19 23 35 14 L43 5 Q25 14 3 13 Z',inkHex);
    fill('M-1 -32 Q36 -34 58 -23 L79 -15 L93 -2 L107 25 L114 48 L122 -55 L-1 -59 Z','#21151b');
    for(let j=0;j<24;j++){
      const x=3.6*j;
      line('M'+x+' '+(-29+.0029*x*x+2*sin(35*j))+' l2 -6',inkHex,1.1);
    }
    p.restore();
  }
  fill('M-14 -15 Q0 -19 14 -15 L10 -23 L-11 -23 Z',inkHex);
}

export function vocalRig(h,mouth,vocal){
  const {head,group,oval,pipe,patch}=h;
  const lips=group(head,0,.004,.132);
  const inside=group(lips);
  oval(lips,0x451f22,0,0,0,.043,.006,.025,.0008,20);
  oval(lips,0x1a0e19,0,0,.002,.04,.006,.022,.0007,20);
  patch(inside,0xfff4e5,[[-.033,.009,.006],[-.022,.017,.007],[0,.02,.008],
    [.022,.017,.007],[.033,.009,.006],[0,.009,.009]]);
  patch(inside,0xbe4c4b,[[-.029,-.013,.007],[0,-.008,.009],[.028,-.013,.007],
    [.016,-.019,.007],[0,-.021,.008],[-.016,-.019,.007]]);
  pipe(lips,0xc3795b,[[-.027,-.019,.004,.001],[0,-.024,.005,.003],[.021,-.021,.004,.001]],.002,0);
  function beat(t,a,b){
    const u=Math.min(1,Math.max(0,(t-a)/.072),Math.max(0,(b-t)/.089));
    return u*u*(3-2*u);
  }
  return (action,phase)=>{
    const t=action==='sonic'?phase*2.65:0;
    const ooh=beat(t,.1,.60)+beat(t,.69,1.2);
    const dirt=beat(t,1.25,1.57)+beat(t,1.54,1.74)+beat(t,1.71,1.91);
    const hold=beat(t,1.88,2.48);
    const open=.8*ooh+.72*dirt+hold;
    vocal.value=open;
    lips.scale.set(.85-.30*ooh+.1*dirt+.21*hold,.117+.93*open,1);
    lips.position.y=.004-.017*open;
    lips.position.z=.13+.003*ooh-.002*open;
    inside.visible=open>.12;
    mouth.position.set(0,lips.position.y,lips.position.z+.012);
  };
}
