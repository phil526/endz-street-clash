// D Double E. Geometry is authored in the same local bone spaces as the crew,
// including separate anchors for the lower jaw, the shout and the gold links.
const {sin,cos,PI}=Math;
const gold=0xffba39,pearl=0xfff3ac,silver=0xe1efff,ink=0x10101c;

export function waveJacket(c,h){
  const {chest,group,style,loft,oval,pipe,vert,V,patch}=h;
  const g=group(chest);
  g.scale.set(c.build,1,c.depth);
  loft(chest,c.skin,[[.438,.095,.082],[.554,.077,.075],[.674,.071,.07,.036]]);
  const cobalt=0x085dff,crease=0x0d36b8;
  loft(g,c.tee,[[-.031,.18,.141],[.012,.194,.149],[.069,.192,.153,0,0,cobalt],
    [.091,.179,.151,0,0,crease],[.16,.187,.151],[.25,.184,.147,0,0,cobalt],
    [.382,.21,.157,0,0,cobalt],[.456,.202,.154],[.502,.14,.122,0,0,crease],[.534,.094,.092]],20,.002,.83);
  // The sound-wave print follows the curve of the tee.
  const bars=[2,3,1,5,2,3,7,3,1,2,4,2,1];
  bars.forEach((height,i)=>{
    const x=(i-6)*.0075,y=.37,d=height*.002,z=.158-.49*x*x;
    patch(g,0x0b205d,[[x-.0023,y-d,z],[x+.0023,y-d,z],[x+.0023,y+d,z],[x-.0023,y+d,z]]);
  });
  patch(g,crease,[[-.08,.103,.151],[-.052,.117,.151],[.042,.088,.153]]);
  patch(g,0x377eff,[[.074,.204,.148],[.063,.224,.149],[-.027,.257,.149]]);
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
  const steps=26,seam=[],firstRing=g.batch.ed.length;
  style(g,6,.016,2);
  for(const [y,w,d,gap] of profile){
    seam.push([w*sin(gap),y,d*cos(gap)+.007]);
    for(let i=0;i<=steps;i++){
      const a=gap+(2*PI-2*gap)*i/steps;
      const k=vert(g,V(w*sin(a),y,d*cos(a)),c.jacket,.004);
      if(i&&k>firstRing+steps){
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
    pipe(g,c.shade,edge,.014,.002);
    // A wide storm flap, a narrow topstitch and small blocks of zipper teeth.
    pipe(g,0x0f1d33,edge.map(([x,y,z])=>[x*1.19,y,z-.009]),.018,.0015);
    pipe(g,0x31465f,edge.map(([x,y,z])=>[x*1.13,y,z+.005]),.0018,.0004);
    style(g,6,.35,0);
    pipe(g,0x667e9a,edge.map(([x,y,z])=>[x*.926,y,z+.011]),.0026,.0006);
    for(let i=1;i<edge.length-1;i++){
      const a=edge[i-1],b=edge[i],n=Math.round((b[1]-a[1])/.013);
      for(let j=0;j<n;j++){
        const t=(j+.5)/n;
        const x=.926*(a[0]+t*(b[0]-a[0])),y=a[1]+t*(b[1]-a[1]),z=a[2]+t*(b[2]-a[2])+.014;
        patch(g,0xb3bed0,[[x-.003,y-.002,z],[x+.003,y-.002,z],[x+.003,y+.002,z],[x-.003,y+.002,z]]);
      }
    }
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

  goldChain(g,h);
}

function goldChain(g,{style,pipe,V,oval}){
  style(g,1,.44,0);
  for(let s of [-1,1]){
    // Interlock alternating slanted links. A narrow gold core keeps a
    // continuous gleam when the chain is smaller than a pixel in combat.
    const path=[[0,.171,.171],[s*.034,.196,.17],[s*.056,.274,.168],
      [s*.072,.398,.168],[s*.084,.493,.142],[s*.093,.542,.073],[s*.08,.552,.004]];
    pipe(g,0xc17a27,path,.0026,.0005);
    let count=0;
    for(let i=1;i<path.length;i++){
      const a=V(...path[i-1]),b=V(...path[i]);
      const n=Math.round(a.distanceTo(b)/.013);
      const tangent=b.clone().sub(a).normalize();
      const side=V(0,0,1).cross(tangent).normalize(),out=tangent.clone().cross(side);
      for(let j=0;j<n;j++){
        const origin=a.clone().lerp(b,(j+.5)/n);
        const lean=(count++%2===0?1:-1)*.72;
        const link=[];
        for(let k=0;k<=6;k++){
          const angle=PI*k/3;
          const u=.0088*cos(angle),v=.0045*sin(angle);
          const p=origin.clone().addScaledVector(tangent,u)
            .addScaledVector(side,v*cos(lean)).addScaledVector(out,v*sin(lean));
          link.push([p.x,p.y,p.z,.00255,k===1||k===4?pearl:gold]);
        }
        pipe(g,gold,link,.00255,.00035);
      }
    }
  }
  oval(g,gold,0,.167,.173,.007,.005,.011,.0008);
  const pendant=[[-.017,.11,.173],[-.017,.155,.173],[.002,.155,.173],
    [.017,.147,.173],[.021,.132,.173],[.016,.118,.173],[.006,.11,.173],[-.017,.11,.173]];
  pipe(g,0xab5c17,pendant,.008,.0015);
  pipe(g,gold,pendant.map(([x,y,z],i)=>[x,y,z+.005,.005,i===1||i===5?pearl:gold]),.005,.0007);
}

// A rounded rectangle gives the shades flatter brows than an ellipse.
const curve=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p);

function shades({head,pipe,style,oval,V,vert,connect}){
  for(let s of [-1,1]){
    // The two curved rings keep the reflections continuous as the head turns.
    const rim=[],n=32;
    const lens=(x,y)=>[s*(.058+x*.047),.076+y*.0245+x*.0008,
      .144-.016*x-.011*x*x-.004*y*y+.001*y];
    style(head,0,.15,-1);
    const center=vert(head,V(...lens(0,0)),ink,0);
    for(const r of [.55,1]){
      for(let i=0;i<n;i++){
        const a=2*PI*i/n;
        const y=curve(sin(a),.77)*r,x=curve(cos(a),.75)*(1+.066*y)*r;
        const point=lens(x,y);
        if(r===1)rim.push(point);
        vert(head,V(...point),ink,0);
      }
    }
    for(let i=0;i<n;i++){
      const a=center+1+i,b=center+1+(i+1)%n;
      if(s>0)head.batch.idx.push(center,a,b,a,a+n,b,b,a+n,b+n);
      else head.batch.idx.push(center,b,a,a,b,a+n,b,b+n,a+n);
    }
    style(head,0,.55,0);
    pipe(head,silver,[...rim,rim[0]],.0023,.00075);
    // Flat, polished temples taper over the ears. A dark inlay distinguishes
    // the hinge even in the side-on combat camera.
    const arm=[
      [.103,.08,.117,.006],[.115,.081,.106,.008],[.124,.082,.086,.008],
      [.129,.081,.047,.0065],[.129,.076,-.016,.004],[.123,.057,-.045,.0035]
    ];
    const start=head.batch.ed.length;
    for(const [x,y,z,h] of arm){
      const k=head.batch.ed.length;
      for(const [u,v] of [[1,-1],[-1,-1],[-1,1],[1,1]]){
        vert(head,V(s*x+.0022*u,y+v*h,z),v>0?silver:0x9eb6c3,.00095);
      }
      if(k>start)connect(head,k-4,4);
    }
    const end=head.batch.ed.length-4;
    head.batch.idx.push(start,start+2,start+1,start,start+3,start+2,end,end+1,end+2,end,end+2,end+3);
    pipe(head,0x1d344a,[[s*.118,.081,.104,.002],[s*.126,.082,.087,.0037],
      [s*.13,.081,.057,.001]],.002,.0003);
    oval(head,silver,s*.129,.082,.081,.0019,.003,.002,0,6);
  }
  pipe(head,silver,[[-.012,.081,.148],[0,.084,.15],[.012,.081,.148]],.0028,.0008);
  style(head);
}

export function highFade(h){
  const {head,style,loft,rnd,vert,V,connect,pipe}=h;
  // At each angle the fade starts on the scalp, sweeps around the ear,
  // then meets the raised hairline at the temple. Keep adjacent rings
  // distinct here so the ink hull doesn't split at the corners.
  const n=64,fadeColors=[0x965539,0x834531,0x713d2c,0x502c25,0x301e23];
  const ring=(j,tint,y=0,w=0,d=0,z=0,rough=0)=>{
    let k;
    for(let i=0;i<n;i++){
      const a=2*PI*i/n,q=cos(a),t=sin(a);
      const dy=rough*(rnd(i+251*j)-.48),dr=rough*(rnd(i+100*j)-.53);
      let elevation=y+dy,width=w+dr,depth=d+dr,front=z;
      if(j<fadeColors.length){
        const temple=Math.max(0,Math.min(1,(q-.39)/.19));
        const aboveEar=Math.max(0,Math.min(1,(q+.51)/.38));
        const fade=.033+.051*aboveEar+.012*Math.max(0,q)+.064*temple;
        elevation=fade+(.169-fade)*j/fadeColors.length;
        const low=Math.max(0,(.083-elevation)/.05);
        const mid=Math.max(0,1-Math.abs(.12-elevation)/.037);
        width=.122-.012*low+.004*mid;
        depth=.122-.005*low;
        front=.006+.006*low-.003*mid-.004*temple;
      }
      k=vert(head,V(width*curve(t,.78),elevation,front+depth*curve(q,.78)),tint,.00155);
    }
    if(j)connect(head,k-2*n+1,n);
  };
  style(head,0,.007,3);
  fadeColors.forEach((tint,j)=>ring(j,tint));
  [
    [.17,.123,.122,.003,0x16121b,.001],
    [.179,.123,.122,.001,0x1b171f,.003],[.193,.126,.125,0,0x16141c,.005],
    [.212,.125,.126,-.002,0x211d24,.005],[.231,.123,.125,-.003,0x19171d,.006],
    [.245,.115,.119,-.004,0x242029,.006],[.253,.098,.105,-.004,0x1c181f,.005],
    [.257,.062,.067,-.004,0x241f27,.005],[.258,.03,.03,-.004,0x1e1b21,.004],
    [.259,0,0,-.004,0x211c24]
  ].forEach(([y,w,d,z,tint,rough],j)=>ring(j+fadeColors.length,tint,y,w,d,z,rough));
  // One shaved part runs back from the left temple, tapering into the fade.
  style(head,0,.006,.15);
  pipe(head,0xaf674a,[[.105,.155,.079,.0005],[.114,.153,.064,.0019],
    [.12,.151,.043,.0017],[.122,.149,.02,.0012],[.122,.147,-.004,.0003]],.0017,0);
  shades(h);
  style(head,7,.005,.24);
  // Only the tuft beneath the chin projects beyond the inked beard. Use
  // the same jaw skinning weights as the face during Sonic Shout.
  loft(head,0x1e141b,[[-.059,.016,.014,.096],[-.055,.031,.021,.094],
    [-.045,.042,.022,.099],[-.036,.037,.02,.106]],16,.0016,.79);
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
