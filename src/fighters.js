import {vocalRig} from './double_e.js';
import {tailoring,glove,fittings,jacketTrim,portraitFinishing,ears} from './fighter_detail.js';
import {fighterInk} from './fighter_ink.js';
import {animateRig} from './motion.js';
import {crew,dress,accessories,sleeves,facialDetails} from './fighter_crew.js';
// The clothing and silhouettes are built in local bone space, then batched per joint.
// All animation targets use metres, Y up, +Z forward.
export function createFighter(T, id=0) {
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), sin=Math.sin,cos=Math.cos,pi=Math.PI,
    mix=(a,b,t)=>a+(b-a)*t, clamp=t=>Math.max(0,Math.min(1,t)), smooth=t=>{t=clamp(t);return t*t*(3-2*t)},
    pulse=(p,a,b,c,d)=>smooth((p-a)/(b-a))*(1-smooth((p-c)/(d-c)));
  const root=new T.Group(), parts=[];
  const group=(parent=root,x=0,y=0,z=0)=>{
    let g=new T.Group();g.position.set(x,y,z);parent.add(g);
    g.batch={pos:[],col:[],idx:[],ed:[],finish:[],kind:0,specular:.0035,weave:1};parts.push(g);return g;
  };
  // A local marker identifies where each material or movable trim begins.
  function style(g,kind=0,specular=.004,weave=1.0){
    g.batch.kind=kind;g.batch.specular=specular;g.batch.weave=weave;
  }
  const cache={};
  function vert(g,p,c,e){
    const b=g.batch,k=b.ed.length,C=cache[c]??(cache[c]=new T.Color(c));
    const kind=b.kind;
    let weight=0;
    if(kind===1)weight=clamp((.52-p.y)/(id===6?.31:id===3?.285:id===2?.159:.11));
    if(kind===2)weight=p.y<.185?clamp((.153-p.y)/.097):clamp((.509-p.y)/.225);
    if(kind===3)weight=clamp((Math.hypot(p.x,p.z,p.y-.19)-.125)/.101);
    if(kind===4)weight=clamp((.5-p.y)*5)*clamp(-p.z*7);
    if(kind===5)weight=clamp((-p.y-.227)*7.25);
    if(kind===6)weight=clamp((.193-p.y)/.254);
    if(kind===7)weight=clamp((.012-p.y)/.043);
    const skinPart=c===skin||c===cheek||c===light;
    b.finish.push(kind,weight,skinPart?.015:b.specular,skinPart?.15:b.weave);
    b.pos.push(p.x,p.y,p.z);b.col.push(C.r,C.g,C.b);b.ed.push(e);return k;
  }
  const connect=(g,k,n)=>{
    for(let i=0;i<n;i++){
      const a=k+i,b=k+(i+1)%n;g.batch.idx.push(a,b,a+n,b,b+n,a+n)
    }
  };
  const pow=(x,n)=>Math.sign(x)*Math.pow(Math.abs(x),n);
  // Low to high elliptical cross sections [y, width, depth, forward, side, tint].
  function loft(g,c,rows,n=12,e=.005,shape=1){
    if(shape===1&&g.pattern&&tailoring(g,c,rows,n,e,shape,{V,vert,connect}))return;
    let k=g.batch.ed.length;
    rows.forEach(([y,w,d=w,z=0,x=0,tint=c],i)=>{
      for(let j=0;j<n;j++){
        const a=j*2*pi/n;
        vert(g,V(x+w*pow(sin(a),shape),y,z+d*pow(cos(a),shape)),tint,e);
      }
      if(i)connect(g,k+(i-1)*n,n);
    });
    let h=k+n*(rows.length-1);
    for(let i=1;i<n-1;i++)g.batch.idx.push(k,k+i+1,k+i,h,h+i,h+i+1);
  }
  function oval(g,c,x,y,z,w,d=w,h=w,e=.004,n=10){
    let rings=Math.max(w,h,d)<.024?4:6;
    let rows=[]; for(let i=0;i<=rings;i++){let a=pi*(i/rings-.5);rows.push([y+h*sin(a),w*cos(a),d*cos(a),z,x])}
    loft(g,c,rows,n,e);
  }
  function patch(g,c,xyz){
    let v=xyz.map(p=>vert(g,V(...p),c,0));
    // Faces that project toward or away from the body.
    for(let i=1;i<xyz.length-1;i++){
      let a=v[0],b=v[i],d=v[i+1];
      g.batch.idx.push(a,b,d);
      const r=[xyz[0],xyz[i+1],xyz[i]].map(p=>vert(g,V(...p),c,0));
      g.batch.idx.push(...r)
    }
  }
  function pipe(g,c,pts,r,e=.001,n=6){
    if(r<.0045)n=Math.min(n,4);
    let k=g.batch.ed.length,U;
    const P=pts.map(p=>V(...p));
    for(let i=0;i<P.length;i++){
      const D=P[Math.min(P.length-1,i+1)].clone().sub(P[Math.max(0,i-1)]).normalize();
      if(!U)U=Math.abs(D.z)<.96?V(0,0,1):V(1,0,0);
      let B=D.clone().cross(U).normalize();U=B.clone().cross(D);
      for(let j=0;j<n;j++){
        let a=2*pi*j/n,rad=pts[i][3]??r;
        vert(g,P[i].clone().addScaledVector(U,rad*cos(a)).addScaledVector(B,rad*sin(a)),pts[i][4]??c,e);
      }
      if(i)connect(g,k+(i-1)*n,n);
    }
    let h=k+(pts.length-1)*n;
    for(let i=1;i<n-1;i++)g.batch.idx.push(k,k+i+1,k+i,h,h+i,h+i+1)
  }
  const c=crew[id],build=c?.build??1,bodyDepth=c?.depth??1;
  const jay=id===0,skin=c?.skin??(jay?0x9f5337:0xffbd8e),cheek=c?.cheek??(jay?0x753423:0xcb7158),light=c?.light??(jay?0xd67b51:0xffdeaf),
    black=0x11111f,dark=0x1a1b2a,white=0xfffcf2,silver=0xc7d2dc,
    jacket=jay?0xffba0a:0x202131, jacketShade=jay?0xcf6508:0x10101d,accent=c?.accent??(jay?0xffd315:0xff2139),
    sleeve=jay?0xffb506:0xe51233,sleeveShade=jay?0xbe5908:0x8b142c,
    pants=c?.pants??(jay?0x262737:0xd5dae1),pantShade=c?.pantShade??(jay?0x151725:0x8996ad),
    hair=jay?0x171626:0xe41732,hairDark=jay?0x10111c:0x820e28;
  const pelvis=group(),chest=group(),head=group(chest,0,.645,.023);
  const mouth=id===6?new T.Object3D():null;
  if(mouth)head.add(mouth);
  const {toon,ink,flash,vocal,update,setLight}=fighterInk(T,id,root,chest),surface=toon();
  loft(pelvis,pants,[[-.1,.095,.087],[-.058,.17,.123],[.026,.17,.12],[.088,.148,.112]]);
  const bodyPanels=c?null:group(chest);
  const rnd=i=>{let v=Math.sin(i*173.6+41.3)*43567.13;return v-Math.floor(v)};
  const helpers={id,c,accent,pants,head,chest,loft,oval,pipe,patch,rnd,group,vert,connect,V,style};
  if(c){
    root.scale.setScalar(c.height);
    pelvis.scale.set(build,1,bodyDepth);
    head.scale.set(c.headWidth,c.headHeight,c.headWidth);
    if(build>1.3){
      head.position.y=.608;
      loft(chest,skin,[[.465,.122,.116],[.536,.123,.124],[.647,.114,.103]],14,.002);
    }
    dress(c,helpers);
  }else{
  loft(chest,black,[[-.01,.17,.13],[.05,.165,.13],[.24,.15,.113],[.4,.19,.137],[.48,.2,.118],[.53,.10,.09]]);
  loft(chest,white,[[.012,.169,.132],[.049,.168,.132,0,.003]],14,.002);
  loft(chest,skin,[[.45,.091,.075],[.55,.073,.072],[.677,.069,.064,.04]]);
  // Jacket waist, gathered body and collar.
  loft(chest,jacketShade,[[.058,.152,.125],[.084,.18,.139],[.136,.19,.139]],16,.004);
  const spans=jay?[[.102,.225,.195,.146],[.213,.358,.21,.159],[.34,.52,.224,.169]]:[[.109,.519,.216,.156]];

  bodyPanels.pattern=3;
  for(let [a,b,w,d] of spans){
    loft(bodyPanels,jacket,[[a,w-.032,d-.022,0,0,jacketShade],[a+.028,w,d],[b-.044,w+.007,d+.006],[b-.016,w-.009,d-.009],[b,w-.04,d-.028]],16,.004);
  }
  loft(chest,jacketShade,[[.421,.15,.111,-.065],[.507,.206,.142,-.06],[.573,.163,.105,-.054]],14,.004);
  style(chest,4);
  loft(chest,jacket,[[.299,.076,.064,-.123],[.367,.161,.101,-.127],[.493,.206,.119,-.103],[.545,.177,.107,-.092],[.567,.116,.086,-.066]],14,.004);
  style(chest);
  // Front centre stripe, zip & cords.
  for(let s of [-1,1]){
    const edge=[[.025*s,.075,.142],[.03*s,.205,.162],[.047*s,.349,.179],[.069*s,.455,.166],[.102*s,.527,.101]];
    for(let i=1;i<edge.length;i++){
      const a=edge[i-1],b=edge[i];
      patch(chest,dark,[[0,a[1],a[2]+.004],a,b,[0,b[1],b[2]+.004]]);
    }
    pipe(chest,black,edge,.008,.001);
    pipe(chest,silver,edge.map(([x,y,z])=>[x*.95,y,z+.006]),.002,0);
    style(chest,2);
    pipe(chest,jay?black:white,[[.113*s,.52,.107],[.098*s,.469,.177],[.084*s,.345,.17],[.092*s,.28+s*.018,.158]],.004,.0005);
    style(chest);
    pipe(chest,black,[[.125*s,.146,.123],[.166*s,.232,.096]],.007);
    pipe(chest,jacket,[[.153*s,.49,.045,.068],[.143*s,.528,.122,.043],[.092*s,.515,.156,.033]],.04,.003,9)
  }
  // Paint-stroke insignia, front and back.
  for(let i=0;i<3;i++){
    const x=.104+i*.018;
    patch(chest,jay?black:white,[[x,.393,.151-(x-.105)*.86],[x+.016,.428+i*.006,.143-(x-.105)*.86],[x+.023,.425+i*.006,.136-(x-.105)*.86],[x+.01,.39,.14-(x-.105)*.86]]);
  }
  }
  // Angular jaw, narrow chin, prominent cheekbones.
  const face=group(head);
  if(id===6)style(face,7);
  if(c){
    const heavy=c.build>1.3;
    loft(face,skin,[[-.049,heavy?.065:.041,.052,.063],[-.032,heavy?.097:.073,.086,.041],[-.005,heavy?.113:.091,.102,.029],[.023,heavy?.124:.102,.113,.017],[.05,heavy?.13:.111,.117,.009],[.083,.118,.119,.008],[.12,.124,.12,.004],[.159,.121,.113,.008],[.204,.1,.096],[.233,.061,.059],[.243,.036,.035]],26,.0035,heavy?.87:.79);
  }else loft(face,skin,[[-.043,.024,.024,.105],[-.026,.056,.054,.066],[-.006,.077,.069,.052],[.014,.089,.088,.038],[.043,.106,.101,.021],[.082,.115,.118,.01],[.112,.122,.121,.005],[.157,.122,.111,.009],[.21,.093,.084],[.23,.043,.051]],24,.0035,.88);
  // Graphic face art is projected onto the front of the sculpted jaw.
  const paths=(g,c,pts)=>{
    let k=g.batch.ed.length;
    for(let p of pts)vert(g,V(...p),c,0);
    g.batch.idx.push(k,k+1,k+2);
  };
  const nose=[0,.035,.155],brow=[0,.08,.126],bottom=[0,.025,.119];
  for(let s of [-1,1]){
    if(c){
      oval(head,skin,s*.014,.035,.13,.015,.014,.009,.0005,8);
      oval(head,0x2b1920,s*.014,.032,.141,.007,.004,.003,.0005,7);
      if(s===1)loft(head,skin,[[.028,.014,.01,.138],[.035,.022,.019,.135],[.043,.019,.021,.134],[.051,.014,.016,.129],[.083,.012,.011,.12]],10,.0005);
    }else{
    const point=[s*.018,.035,.12];
    paths(head,s===1?skin:light,s===1?[nose,point,brow]:[nose,brow,point]);
    paths(head,cheek,s===1?[nose,bottom,point]:[nose,point,bottom]);
    pipe(head,cheek,[[s*.013,.034,.127,.0006],[0,.035,.155,.0012]],.001,0,4);
    pipe(head,black,[[s*.014,.034,.13,.0006],[s*.01,.033,.136,.0015],[s*.005,.031,.137,.0004]],.001,0,5);
    }
    oval(head,skin,s*.114,.045,-.016,.025,.019,.039,.003);
    oval(head,cheek,s*.128,.046,-.004,.011,.014,.023,.001);
    if(!c)oval(head,white,s*.128,.015,-.003,.011,.011,.011,.001);
    if(jay)pipe(head,silver,[[s*.128,.015,-.002],[s*.129,-.013,0]],.004);
  }

  ears(helpers);
  function faceMaterial(){
    if(typeof document==='undefined')return surface;
    const cv=document.createElement('canvas');cv.width=cv.height=768;
    const p=cv.getContext('2d');p.setTransform(3,0,0,-3,384,618);
    const fill=(d,color)=>{p.fillStyle=color;p.fill(new Path2D(d))};
    const line=(d,color,w=1)=>{p.strokeStyle=color;p.lineWidth=w;p.stroke(new Path2D(d))};
    const spot=(x,y,r,c)=>{p.fillStyle=c;p.beginPath();p.arc(x,y,r,0,2*pi);p.fill()};
    const inkHex='#180e1c',shadow=c?'#'+cheek.toString(16):jay?'#723324':'#e28b70',tone=c?'#'+skin.toString(16):jay?'#ac5c37':'#ffbf92';
    p.fillStyle=tone;p.fillRect(-128,-50,256,256);
    for(let s of [-1,1]){
      p.save();p.scale(s,1);
      if(c){
        const tight=c.brow===2;
        const glint=c.brow===4?49:c.brow===3?47:tight?53:43;
        const brow=c.brow===3?'M6 95 L17 79 Q51 101 89 96 Q68 123 32 98 L20 90 Z':tight?'M10 86 Q56 118 95 93 L62 98 L19 83 Z':'M10 93 L21 81 Q56 102 95 101 Q70 115 42 101 L21 91 Z';
        fill('M10 79 L14 104 L49 113 L94 94 L83 75 L62 66 L10 53 Z',shadow);
        fill('M17 68 Q52 88 85 82 L62 65 L26 65 Z','#281520');
        fill('M22 68 Q53 81 77 78 L61 68 L41 66 Z','#fff0df');
        p.save();p.clip(new Path2D('M22 68 Q53 81 77 78 L61 68 L41 66 Z'));
        spot(glint,73,10.5,inkHex);spot(glint,73,6,'#6d4130');
        spot(glint,74,5.7,'#221019');spot(glint+3,77,2.6,'#fff');
        p.restore();
        fill(brow,inkHex);
        line('M13 89 L8 107 M22 64 L36 60 L57 62 M34 58 L60 61 M11 73 L17 66 M58 96 L91 99',inkHex,1.3);
        fill('M61 44 L104 67 L87 39 L64 29 Z',shadow);
        line('M16 29 Q39 35 53 5 M43 0 L53 -12 M12 50 L19 45',shadow,1.6);
        for(let j=0;j<12;j++)line('M'+(57+j*2.55)+' '+(36+j*1.4)+' l6 -7',inkHex,.7);
        p.restore();continue;
      }
      fill('M14 65 L1 85 L23 134 L105 148 L117 46 L102 97 L86 108 L78 95 Z',shadow);
      fill('M15 69 L11 92 L79 112 L99 99 L69 73 L29 63 Z',jay?'#502429':'#c16a4d');
      fill('M13 68 L79 96 L68 72 L28 62 Z',inkHex);
      fill('M19 69 L75 92 L65 73 L28 64 Z','#fff6e8');
      fill('M19 69 L75 92 L66 84 L22 67 Z','#c9bdd1');
      p.save();
      p.clip(new Path2D('M17 67 L76 91 L66 72 L27 64 Z'));
      spot(37,74,11,inkHex);
      spot(37,73,7.7,jay?'#ffa42d':'#da172f');
      spot(37,74,5.9,'#240e24');
      spot(40,78,2.9,'#fff');
      p.restore();
      fill('M12 67 Q43 77 87 104 L67 86 L29 70 Z',inkHex);
      fill('M9 81 L23 77 Q54 103 96 117 Q66 122 20 93 Z',jay?inkHex:'#400d21');
      fill('M6 85 L10 78 L24 76 L54 99 L24 87 Z',inkHex);
      line('M11 75 Q26 71 51 92 M26 74 L74 98 M9 91 L14 85 M54 106 L83 120',inkHex,1.5);
      fill('M11 57 L22 65 L35 62 Z',shadow);
      line('M24 59 L35 58 M51 61 L63 66 M73 77 L78 81 M8 77 Q11 62 17 61',inkHex,1);
      for(let n=0;n<9;n++){
        let x=62+n*2.1,y=44+n*.9;
        line('M'+x+' '+y+' l'+(7-n*.23)+' '+(-8-n*.76),n%3===0?inkHex:shadow,.73);
      }
      fill('M96 9 L115 56 L118 -44 L19 -48 Z',shadow);
      for(let i=0;i<7;i++)line('M'+(71+i*4)+' '+(-11+i*2.5)+' l3 -7',inkHex,.85);
      p.restore();
    }
    if(c)facialDetails(c,{p,line,fill,spot,shadow,inkHex});
    else{
    fill(jay?'M-37 6 Q-2 11 37 6 L11 5 L-29 4 Z':'M-37 4 Q9 3 41 17 Q22 1 -29 2 Z',inkHex);
    if(!jay)spot(39,16,2.8,inkHex);
    fill('M-13 -1 L12 -2 L-8 -6 Z',shadow);
    line('M-8 -4 L7 -5',inkHex,.88);
    }
    portraitFinishing({p,line,fill,spot,shadow,inkHex},id,c);
    const texture=new T.CanvasTexture(cv);texture.anisotropy=4;texture.colorSpace=T.SRGBColorSpace;
    return toon(texture)
  }
  const articulate=mouth?vocalRig(helpers,mouth,vocal):null;
  const crown=c?null:group(head);
  if(crown)style(crown,3,.008,.5);
  if(c)accessories(c,helpers);
  else{
  // Layers of curved centre lines give the locks different silhouettes from
  // the front and rear. Only the outer locks have secondary motion.
  oval(head,hairDark,0,.126,-.044,.131,.12,.137,.005,14);
  oval(head,hair,0,.204,.014,.14,.132,.101,.004,14);

  for(let s of [-1,1]){
    pipe(head,hairDark,[[s*.101,.061,.05,.003],[s*.113,.137,.044,.025],[s*.092,.192,.047,.058]],.05,.002);
    for(let i=0;i<4;i++){
      pipe(head,hairDark,[[s*.118,.16,.018*i,.01],[s*(.115-i*.003),.094+.006*i,.046+.012*i,.0005]],.01,.001);
    }
  }
  if(jay){
    for(let j=0;j<3;j++){
      let count=j===0?17:j===1?15:10;
      for(let i=0;i<count;i++){
        const a=i*2*pi/count+j*.37,x=sin(a),z=cos(a),t=rnd(i+j*62),v=rnd(i+55*j+101);
        const radial=.153+.014*j+.018*t+.014*j*v;
        let endY=.004+.077*v+.033*j+.074*Math.abs(x)**2;
        const endX=x*radial+.054*t-.022,endZ=z*radial;
        if(Math.abs(x)<.61&&z>.5)endY=Math.max(endY,.104+Math.abs(x)*.054+.032*t);
        endY=Math.min(endY,.136+.03*j);
        const col=(i%4===0?0x332d38:hair),tip=(i+j)%3===0?col:0xe6e4dd;
        const pts=[
          [.037*x,.179+j*.039,.038*z,.021],
          [.092*x-.012,.23+j*.033+.014*t,.083*z,.027],
          [x*(radial-.045)-.026,.259+j*.033+.013*t,z*(radial-.041),.023],
          [x*radial-.029,.232+j*.028+.026*v,z*(radial-.012),.021],
          [endX-.019,.186+j*.039+.012*v,endZ-.006,.02],
          [endX-.012,endY+.046,endZ+.011,.018],
          [endX-.007,endY+.036,endZ+.013,.017,tip],
          [endX,endY+.009,endZ+.008,.013,tip],
          [endX+.003,endY+.003,endZ,.007,tip],
          [endX+.003,endY,endZ-.004,.003,tip]
        ];
        // Round the bend before the lock falls. Keep the hard colour break
        // near the ends so a white tip remains legible across the arena.
        for(let k=3;k>=1;k--){
          const a=pts[k-1],b=pts[k],d=pts[k+1];
          pts[k]=b.map((n,j)=>n*.65+(a[j]+d[j])*.175)
        }
        // A thin embossed twist catches a broken band of light on each loc.
        const strand=pts.map(([X,Y,Z,r],k)=>[X+sin(k*.74)*r*.85,Y+.006,Z+cos(k*.74)*r*.85,k===0||k>=8?.0003:.0019,k<6||tip===col?0x39313b:0xb8baca]);

        pipe(crown,col,pts,.02,.0023,6);
        if(i%2===0)pipe(crown,0x39313b,strand,.0014,.0003,4);
      }
    }
  }else{
    // Tangential flares around a swept centre part.
    for(let layer=0;layer<3;layer++){
      for(let s of [-1,1])for(let i=0;i<7;i++){
        const v=rnd(layer*83+i+s),t=rnd(i*4+s*41+layer),e=i/6,
          x=.047+(.143+.036*t)*Math.sin(e*1.327+.12),
          y=.143+layer*.054+.038*v-.075*e,
          z=.147-e*.273-.037*layer;
        let X=s*(x+.032*(v-.5)),Y=y-.104+.214*e+.05*v,Z=z+.055-e*.127;
        if(layer){
          X=s*(x+.01*t);Y=y+.018+.109*v+.03*e;Z=Z*.6-.11-.053*e;
        }else if(i>1){Y-=.073;Z=Z*.73-.047}
        let pts=[
          [s*x*.22,y*.84,z*.31,.046,hairDark],
          [s*x*.48,y,z*.65,.047,hairDark],
          [s*x*.74,y+.023,z,.039],
          [s*x*.917,y+.021+.29*(Y-y),z+.4*(Z-z),.027],
          [s*x,y+.014+.58*(Y-y),z+.72*(Z-z),.014],
          [X,Y,Z,.0004]
        ];
        if(i===0&&layer===0)pts=[
          [s*.026,.221,.081,.036,hairDark],[s*.038,.201,.119,.035],
          [s*.06,.175,.142,.024],[s*.071,.136,.145,.015],
          [s*.077,.091,.134,.008],[s*.073,.043+.013*s,.126,.0004]
        ];
        const shade=i%3===2?0xfc2535:hair;
        pts[2][4]=i%2?0xbe1132:0xe81b34;
        pts[4][4]=i%2?0xf8263a:0xd11130;
        pipe(crown,shade,pts,.027,.0025,5);
        const stripe=pts.slice(1).map(([X,Y,Z,r],k)=>[X+r*.37*s,Y+r*.35,Z+r*.74,k===0||k===4?.00016:k===2?.0048:.003]);
        if(i%2===0)pipe(crown,i%4?0xfc5e55:0x870c25,stripe,.003,.0003,4);
      }
    }
    for(let i=-3;i<=3;i++){
      const u=i/3;
      pipe(crown,i%2?hair:0xf21e35,[[.057*u,.19,-.066,.055],[.075*u,.24,-.104,.047],[.094*u,.28+rnd(i)*.03,-.163,.031],[.15*u,.315+rnd(i+10)*.096,-.232,.00055]],.02,.002,5)
    }
    // Curled temple locks frame the eyes and break up the centre part.
    for(const s of [-1,1]){
      pipe(crown,0xb00c29,[[s*.021,.217,.113,.019],[s*.044,.22,.147,.014],[s*.073,.184,.158,.011],[s*.097,.152,.143,.007],[s*.103,.109,.12,.004],[s*.09,.077,.095,.0002]],.012,.001,5);
      pipe(crown,0xff473f,[[s*.015,.198,.098,.024],[s*.007,.239,.141,.017],[s*.025,.278,.121,.013],[s*.057,.308,.078,.006],[s*.075,.352,.016,.0002]],.014,.0015,5);
    }
    // Low spikes at the nape.
    for(let i=0;i<9;i++){
      const x=(i-4)/4;
      pipe(crown,i%2?hair:hairDark,[[x*.077,.155,-.093,.035],[x*.119,.109,-.122,.033],[x*.193,.068+rnd(i)*.078,-.214+rnd(i+11)*.038,.0004]],.02,.0017,5)
    }
  }
  if(jay){
    style(chest,1,.83,0);
    for(let i=0;i<23;i++){
      const t=i/11-1;
      oval(chest,i%2?0xffd155:0xffef9e,t*.099,.413+t*t*.107,.184-.061*t*t,.007,.004,.008,.001,6);
    }
  }
  }
  style(chest);
  jacketTrim(helpers);
  const sides=[1,-1];
  const limbs=sides.map(s=>{
    const upper=group(),fore=group(),fist=group(fore,0,-.31,.002),
      thigh=group(),shin=group(),foot=group();
    const volume=1+(build-1)*.61;
    thigh.pattern=shin.pattern=2;
    if(c?.cut!=='tee')upper.pattern=fore.pattern=1;
    if(c){
      sleeves(c,s,{...helpers,upper,fore});
    }else{
    // Dropped sleeve, elbow and forearm.
    loft(upper,sleeve,[
      [-.337,.067,.071],[-.314,.081,.081],[-.274,.078,.079],
      [-.25,.094,.092,.004],[-.19,.101,.094],[-.155,.088,.094],
      [-.128,.108,.108],[-.059,.115,.113],[.021,.105,.104],[.074,.081,.079],[.097,.053,.053],[.1,.019,.019]],12,.005);
    loft(upper,sleeveShade,[[-.157,.092,.095],[-.142,.107,.105]],12,.002);
    if(jay){
      loft(upper,black,[[-.127,.109,.111],[-.075,.116,.114]],12,.001);
      for(let i=-1;i<=1;i++){
        const z=i*.031;
        patch(upper,accent,[[s*.118,-.119,z-.004],[s*.118,-.084,z+.013],[s*.118,-.084,z+.004],[s*.118,-.119,z-.013]]);
      }
    } else{
      // Bold black tapered racing stripes.
      for(let i=-1;i<=1;i++){
        const a=i*.527;
        pipe(upper,black,[[.081*s*cos(a),.052,.081*sin(a),.002],
          [.104*s*cos(a),-.02,.105*sin(a),.024],[.112*s*cos(a),-.096,.115*sin(a),.017],
          [.087*s*cos(a),-.23,.096*sin(a),.001]],.014,.001);
      }
    }
    loft(fore,sleeve,[
      [-.236,.054,.055],[-.216,.079,.081],[-.194,.069,.077],[-.173,.081,.084],
      [-.119,.084,.087],[-.05,.079,.089],[.002,.082,.079],[.049,.059,.054],[.068,.021,.018]],11,.005);
    loft(fore,sleeveShade,[[-.115,.087,.089],[-.086,.073,.077,.002]],11,.001);
    loft(fore,black,[[-.261,.053,.051],[-.235,.058,.06],[-.205,.061,.068]],10,.003);
    loft(fore,sleeve,[[-.251,.056,.056],[-.243,.057,.059]],10,.001);
    }
    glove(s,fist,skin,cheek,accent,helpers);
    // Tapered baggy cargos, rolled cuffs and external utility pockets.
    loft(thigh,pants,[
      [-.484,.067,.067],[-.435,.086,.079,.004],[-.391,.094,.109],
      [-.352,.101,.111,-.009],[-.331,.096,.103,.003],[-.294,.109,.128,.004],
      [-.266,.104,.116],[-.208,.115,.129],[-.1,.12,.13],[.002,.111,.119],[.067,.09,.093],[.08,.047,.055]],12,.0055);
    loft(thigh,pantShade,[[-.351,.103,.112,-.009],[-.326,.095,.1,.003]],12,.001);
    pipe(thigh,pantShade,[[s*.105,-.025,.047],[s*.102,-.257,.042],[s*.092,-.359,.041]],.006,.001);
    if(c?.distressed){
      for(let u of [s===1?-.21:-.29,-.405]){
        const z=u<-.35?.106:.136;
        pipe(thigh,0x3a3c51,[[-.069,u-.013,z-.035,.003],[-.02,u,z-.003,.014],[.03,u-.004,z-.006,.011],[.057,u+.004,z-.023,.003]],.01,.0006);
        for(let j=-1;j<=1;j++){
          pipe(thigh,silver,[[-.068,u+.01*j,z-.029],[-.02,u+.011*j,z+.012],[.03,u+.01*j,z+.008],[.058,u+.009*j,z-.016]],.002,0);
        }
      }
    }
    if(!c){
    loft(thigh,pantShade,[[-.295,.022,.079,0,.114*s],[-.286,.032,.095,0,.117*s],[-.134,.034,.092,.002,.121*s]],12,.003,.35);
    loft(thigh,pants,[[-.279,.022,.078,.003,.125*s],[-.267,.03,.086,.002,.128*s],[-.145,.031,.091,.002,.127*s]],12,.002,.42);
    loft(thigh,pantShade,[[-.19,.038,.088,0,.127*s],[-.176,.04,.097,0,.124*s],[-.137,.037,.098,0,.124*s]],12,.002,.37);
    oval(thigh,jay?accent:black,s*.168,-.166,0,.004,.009,.009,.001,6);
    }
    loft(shin,pants,[[-.397,.065,.061],[-.374,.087,.085,.001],[-.33,.077,.078,.007],
      [-.296,.091,.086,-.013],[-.271,.087,.078],[-.143,.097,.102,-.007],
      [-.085,.083,.088,.009],[-.05,.093,.093],[.015,.081,.086],[.046,.066,.069],[.066,.025,.031]],11,.005);
    loft(shin,pantShade,[[-.328,.082,.077,.006],[-.311,.076,.078,-.001],[-.283,.095,.087,-.007]],11,.001);
    loft(shin,pantShade,[[-.419,.056,.066],[-.369,.068,.074]],10,.004);
    if(c?.stripes){
      pipe(thigh,c.stripes,[[.103*s,0,0],[.122*s,-.093,0],[.111*s,-.264,0],[.103*s,-.352,0],[.087*s,-.44,0]],.009,.001);
      pipe(shin,c.stripes,[[.083*s,.009,0],[.094*s,-.14,0],[.087*s,-.271,0],[.077*s,-.375,0]],.008,.001)
    }
    if(!c){
    loft(shin,black,[[-.183,.103,.101,-.008],[-.144,.099,.106,-.008]],11,.0015);
    loft(shin,accent,[[-.175,.106,.104,-.008],[-.166,.104,.105,-.008]],11,.001);
    }
    // High top trainers. Heel, midsole, toe cap, laces, graphic stripe.
    const lightShoes=jay||c?.trainers===0xfaf8f2,low=lightShoes?0xe5e8f2:0x242437,high=lightShoes?white:black;
    loft(foot,black,[[-.099,.074,.14,.059],[-.092,.082,.15,.059],[-.062,.084,.155,.059]],16,.003,.72);
    loft(foot,lightShoes?white:accent,[[-.087,.083,.158,.065],[-.058,.084,.161,.065],[-.05,.081,.159,.064]],16,.002,.7);
    loft(foot,high,[[-.055,.081,.151,.059],[-.027,.08,.149,.057],[-.001,.076,.136,.049],
      [.033,.071,.093,.011],[.076,.071,.081,-.001],[.085,.068,.081]],16,.003,.7);
    loft(foot,low,[[-.032,.081,.104,.008],[.038,.075,.092],[.072,.068,.084]],16,.002,.71);
    loft(foot,accent,[[.025,.078,.098,-.006],[.05,.077,.094,-.005]],14,.001,.7);
    for(let a of [-1,1]){
      pipe(foot,lightShoes?black:white,[[a*.071,-.022,.141,.003],[a*.082,-.018,.074,.012],[a*.077,.018,-.045,.013]],.008);
      pipe(foot,accent,[[a*.071,-.023,.117,.002],[a*.082,-.027,.077,.007],[a*.079,-.007,-.014,.006]],.007);
    }
    for(let i=0;i<4;i++){
      pipe(foot,lightShoes?black:silver,[[-.042,.049-i*.013,.09+i*.024],[0,.059-i*.013,.096+i*.024],[.042,.049-i*.013,.09+i*.024]],.004,.0008)
    }
    const body={s,upper,fore,fist,thigh,shin,foot,volume};
    fittings(s,body,helpers);
    // A wider seat and a tapered cuff stop the trouser legs from reading as tubes.
    for(let g of [upper,fore,thigh,shin]){
      const pos=g.batch.pos;
      for(let i=0;i<pos.length;i+=3){
        const k=-pos[i+1];
        const ratio=g===upper?1.025-.096*smooth((k-.044)/.24):
          g===fore?1-.10*smooth((k-.054)/.147):
          g===thigh?1.026-.13*smooth((k-.127)/.29):
          .946-.055*smooth((k-.255)/.129);
        pos[i]*=ratio;pos[i+2]*=ratio;
      }
    }

    return body;
  });
  for(const g of parts){
    const b=g.batch,geo=new T.BufferGeometry();
    for(let [key,data,size] of [['position',b.pos,3],['color',b.col,3],['inkWidth',b.ed,1],['finish',b.finish,4]])
      geo.setAttribute(key,new T.Float32BufferAttribute(data,size));
    geo.setIndex(b.idx);geo.computeVertexNormals();
    const lines=new T.BufferGeometry();lines.attributes=geo.attributes;
    const idx=[];
    for(let j=0;j<b.idx.length;j+=3){
      if(b.ed[b.idx[j]]>=.0013)idx.push(b.idx[j],b.idx[j+1],b.idx[j+2]);
    }
    lines.setIndex(idx);
    g.add(new T.Mesh(geo,g===face?faceMaterial():g===bodyPanels?toon(null,true):surface),new T.Mesh(lines,ink));delete g.batch;
  }
  // Pole-vector two-link IK. Positioning targets in arena-local coordinates
  // lets the planted feet stay put when the chest and hips twist.
  const basis=new T.Matrix4(),ay=V(),az=V(),ax=V(),dir=V(),side=V(),mid=V(),end=V();
  function align(bone,a,b,pole,length){
    bone.position.copy(a);ay.copy(a).sub(b);
    bone.scale.y=ay.length()/length;ay.normalize();
    ax.copy(ay).cross(pole);
    if(ax.lengthSq()<1e-5)ax.set(1,0,0);
    ax.normalize();az.copy(ax).cross(ay);
    bone.quaternion.setFromRotationMatrix(basis.makeBasis(ax,ay,az));
  }
  function solve(first,second,origin,target,pole,l1,l2,arm){
    dir.copy(target).sub(origin);const distance=Math.max(dir.length(),.01);
    dir.normalize();
    const d=Math.min(l1+l2-.002,distance),len=(d*d+l1*l1-l2*l2)/(2*d);
    side.copy(pole).addScaledVector(dir,-dir.dot(pole));
    if(side.lengthSq()<.00001)side.set(0,0,1);
    side.normalize();
    mid.copy(origin).addScaledVector(dir,len).addScaledVector(side,Math.sqrt(Math.max(0,l1*l1-len*len)));
    end.copy(origin).addScaledVector(dir,Math.min(distance,(l1+l2)*1.075));
    if(arm)side.negate();
    align(first,origin,mid,side,l1);align(second,mid,end,side,l2);
    return end;
  }

  function pose(action='idle',phase=0,time=0,variant,attack,special){
    const t=clamp(phase),beat=sin(time*5+id*2.2),bob=sin(time*10+id*4.4);
    let hip=.91+bob*.013,lean=.138+.025*beat,roll=-.047,turn=-.635+.055*beat,
      waist=-.49,look=0,nod=.048,dx=0,dz=.018*beat,tilt=0;
    const posL=V(.21,.1,.338),posR=V(-.24,.1,-.308),
      gripL=V(.124,hip+.523+.02*beat,.454+.026*beat),
      gripR=V(-.122,hip+.551-.021*beat,.296-.013*beat),
      toeL=V(0,.06),toeR=V(0,-.72),elbowL=V(.455,-1,-.2),elbowR=V(-.5,-1,-.245),
      kneeL=V(.36,.02,1),kneeR=V(-.64,.02,.83);
    const at=(a,x,y,z,r)=>{a.x=mix(a.x,x,r);a.y=mix(a.y,y,r);a.z=mix(a.z,z,r)};
    if(action==='idle'){
      const sway=sin(time*3.73+id*pi*.5);
      dz+=.023*sway;dx=.014*sway;turn+=.051*sway;
      if(c){
        const bulk=build-1;
        hip-=Math.max(0,bulk*.086);
        turn+=.08*sway;
        gripR.x-=bulk*.113;gripL.x+=bulk*.19;gripR.z+=bulk*.278;
        if(c.stance===0){
          gripL.y-=.1;gripR.y-=.13;lean-=.118;nod+=.035;
          gripL.z+=.105+.04*sway;
        }else if(c.stance===1){
          gripL.y-=.11;gripR.y-=.143;gripL.z+=.093;gripR.z+=.032;
          lean-=.114;nod-=.169;turn+=.24;
          elbowL.x=.78;elbowR.x=-.78;
        }else if(c.stance===3){
          gripR.y-=.065;gripL.y-=.078;gripL.z+=.08+.048*beat;
          hip-=.034;turn-=.075;lean+=.077;roll+=.086*sway;
        }else{
          gripR.z+=.044;gripL.z+=.023*beat;turn+=.083;roll+=.036*sway;
        }
      }else if(jay){
        gripL.z+=.041*sway;gripR.z+=.034*beat;roll+=.032*beat;
        gripL.y-=.032*bob;gripR.x+=.013*sway;
      }else{
        // Ren carries his lead hand low and steps wider.
        turn-=.069;waist-=.018;lean-=.043;hip-=.019;
        gripL.y-=.147-.03*bob;gripL.z+=.083+.045*beat;gripL.x+=.046;
        gripR.y-=.053;gripR.x-=.02;gripR.z+=.039;
        elbowL.x=.685;elbowL.z=-.12;
        posL.z+=.025;posR.z-=.04;
      }
    }else if(action==='run'){
      const stride=sin(time*14.6),lift=cos(time*14.6);
      hip=.895+.039*Math.cos(time*29.2);lean=.363;dz=.045;turn=stride*.496;waist=-stride*.17;roll=-.045*stride;nod=-.218;
      for(const [i,s] of sides.entries()){
        (i?posR:posL).set(s*.105,.103+Math.max(0,lift*s)*.365,.385*stride*s-.036);
        (i?toeR:toeL).set(.13+Math.max(0,lift*s)*.87+.29*(-stride*s),s*.12,0);
        (i?gripR:gripL).set(.187*s,hip+.318-.232*stride*s,.247-.429*stride*s);
        (i?kneeR:kneeL).set(.18*s,0,1);
      }
    }else if(action==='dash'){
      const a=pulse(t,0,.16,.74,1);
      hip-=a*.189;lean+=a*.67;turn+=a*.35;roll+=a*.109;dz+=a*.08;nod-=a*.53;
      at(posL,.142,.176,.404,a);at(posR,-.13,.147,-.605,a);toeR.x=.58*a;
      at(gripR,-.283,hip+.412,.656,a);at(gripL,.326*build,hip+.123,-.293,a);
      gripL.y-=sin(pi*a)*.24;
    }else if(action==='jump'||action==='air'){
      const a=.79+.21*sin(pi*t);
      hip=.936;turn=-.88;lean=.214;dz=-.064;roll=.095;
      at(posL,.281,.47,.33,a);at(posR,-.19,.211,-.418,a);toeR.x=.91;toeL.x=.38;
      at(kneeL,.18,.6,1,a);at(kneeR,-.32,.2,1,a);
      at(gripL,.14,1.39,.61,a);at(gripR,-.32,1.319,.041,a);
    // Combo variants in motion.js start from the neutral guard.
    }else if(!variant&&(action==='punch'||action==='cross')){
      const left=action==='punch',impact=left?.38:.4,s=left?1:-1;
      const a=pulse(t,.118,impact,impact+.096,1),w=pulse(t,0,.115,.13,.3);
      lean+=a*.17-w*.15;turn=mix(turn,-s*1.03,a)+w*.29*s;waist=mix(waist,-s*.645,a);
      hip-=.06*a+.048*w;dz+=a*.161-w*.066;roll+=s*.14*a;nod-=a*.15;
      let hit=left?gripL:gripR,guard=left?gripR:gripL;
      at(hit,s*.254,hip+.49,.133,w);
      at(hit,.045*s,hip+.515,1.043,a);at(guard,-s*.146,hip+.421,.247,a);
      at(left?elbowL:elbowR,.93*s,-.409,-.093,a);
      toeR.x=.419*a;posR.y+=.034*a;
    }else if(!variant&&action==='uppercut'){
      const wind=pulse(t,0,.222,.243,.444),a=pulse(t,.192,.451,.604,1),drive=pulse(t,.251,.451,.481,.73);
      hip+=.116*a-.303*wind;dz+=.188*a-.096*wind;lean+=.371*wind-.306*a;turn+=1.379*a-.348*wind;
      waist+=.99*a;roll+=.13*wind-.24*a;nod-=.28*a;
      at(gripR,-.253,hip+.067,.16,wind);
      at(gripR,-.091,hip+.929,.32+.218*drive,a);
      at(gripL,.187,hip+.339,.138,a);
      toeR.x+=.53*a;posR.y+=.119*a;posL.y+=.082*a;
    }else if(!variant&&action==='kick'){
      const prep=pulse(t,0,.202,.267,.471),a=pulse(t,.239,.46,.547,.95),pull=pulse(t,.543,.728,.735,.973);
      hip-=.053*prep-.043*a;dz-=.041*a;lean-=.64*a+.208*prep;roll-=.35*a;waist+=1.53*a+.543*prep;turn+=1.86*a+.64*prep;nod+=.37*a;
      at(posR,-.239,.771,.099,prep);at(posR,.043,hip+.363,1.019,a);
      at(posR,-.167,.589,.191,pull);at(kneeR,-.51,1,.2,prep+a);toeR.x=.71*(prep+a+pull);toeR.z=-.53*a;toeL.y+=a*.89;
      at(gripR,-.409,hip+.29,.325,prep+a);at(gripL,.477,hip+.295,-.429,a);
    }else if(action==='block'){
      const a=1;
      hip-=.116;lean+=.13;turn+=.187;roll+=.041;dz=-.046;nod=.148;
      at(gripL,.077,hip+.688,.41,a);at(gripR,-.074,hip+.659,.413,a);
      elbowL.set(.159,-1,.267);elbowR.set(-.189,-1,.32);
      posR.z-=.072;
    }else if(action==='hit'){
      const a=(1-smooth((t-.173)/.827))*.93;
      hip-=.106*a;turn-=.468*a;lean-=.467*a;roll+=.232*a;nod-=.336*a;dz-=.108*a;
      at(gripL,.429,hip+.364,.154,a);at(gripR,-.437,hip+.207,-.087,a);
    }else if(action==='down'){
      const a=smooth(t*1.47),b=smooth((t-.14)/.72),bounce=pulse(t,.648,.761,.776,1);
      hip=mix(hip,c?.cut==='puffer'||c?.cut==='parka'?.179:.143,b)+bounce*.079;turn*=1-a;waist*=1-a;
      lean=mix(lean,-1.536,a)-.09*bounce;roll=mix(roll,.035,a);nod=mix(nod,-.038,a);dz=-.054*a;
      at(gripL,.581,.082+.117*bounce,-.397,a);at(gripR,-.538,.077+.149*bounce,-.263,a);
      at(posL,.22,.098+.22*bounce,.833,a);at(posR,-.28,.094+.143*bounce,.776,a);
      at(toeL,-1.328,.21,.28,a);at(toeR,-1.209,-.484,-.512,a);
      at(kneeL,.32,1,0,a);at(kneeR,-.54,1,0,a);at(elbowL,.8,0,1,a);at(elbowR,-.9,0,1,a);
      tilt=-1.429*a;
    }else if(action==='win'){
      const a=smooth(t*2.2);
      hip+=.043*a;turn+=.32*a;waist+=.24*a;lean-=.22*a;nod-=.132*a;look+=.12*a;
      at(gripL,.35,hip+.089,.048,a);at(gripR,-.221,hip+1.043,.118,a);
      at(posL,.204,.103,.126,a);at(posR,-.212,.103,-.105,a);
      if(c?.stance===0){
        // Folded arms.
        at(gripL,-.176,hip+.387,.183,a);at(gripR,.164,hip+.323,.192,a);
        at(elbowL,.66,-1,.46,a);at(elbowR,-.66,-1,.46,a);
        turn+=.29*a;lean+=.03*a;nod+=.078*a;
      }else if(c?.stance===1){
        at(gripL,.069,hip+.47,.391,a);at(gripR,-.069,hip+.47,.391,a);
        at(elbowL,.97,-.41,.06,a);at(elbowR,-.97,-.41,.06,a);
        turn+=.24*a;nod-=.179*a;hip-=.042*a;
      }else if(c?.stance===2){
        at(gripL,.307,hip+.714,.187,a);at(gripR,-.32,hip+.714,.187,a);
        at(elbowL,.97,-.65,-.21,a);at(elbowR,-.97,-.65,-.21,a);
        turn+=.167*a;nod-=.068*a;
      }else if(c?.stance===3){
        at(gripL,.222,hip+.648,.143,a);at(gripR,-.109,hip+.32,.287,a);
        at(elbowL,.84,-.53,-.04,a);at(elbowR,-.76,-.89,-.11,a);
        turn+=.39*a;nod-=.053*a;roll+=.178*a;
      }
    }else if(action==='skyfall'){
      const gather=pulse(t,0,.098,.167,.33),rise=pulse(t,.157,.364,.522,.663),slam=pulse(t,.526,.652,.802,1);
      hip+=.072*rise-.216*slam-.106*gather;
      dz+=.074*slam-.085*rise;lean+=.461*slam-.46*rise+.159*gather;
      roll*=1-Math.max(rise,gather,slam);turn*=1-Math.max(rise,gather,slam);waist*=1-rise;
      nod-=.335*rise+.372*slam;
      for(const s of sides){
        const hand=s>0?gripL:gripR;
        at(hand,.324*s,hip+.207,.279,gather);
        at(hand,.176*s,hip+1.049,-.159,rise);
        at(hand,.092*s,hip+.065,.792,slam);
        at(s>0?elbowL:elbowR,1.03*s,-.118,-.7,Math.max(rise,slam));
      }
      toeL.x+=.39*rise;toeR.x+=.57*rise;posR.y+=.105*rise;posL.y+=.077*rise;
    }else if(action==='crossfire'){
      const gather=pulse(t,.034,.208,.29,.435),cross=pulse(t,.22,.383,.527,.652),burst=pulse(t,.512,.653,.86,1);
      hip+=.042*burst-.116*cross;dz-=.05*cross;lean+=.145*cross-.283*burst;
      turn*=1-Math.max(gather,cross,burst);waist*=1-burst;roll*=1-burst;
      for(const s of sides){
        const hand=s>0?gripL:gripR;
        at(hand,.521*s,hip+.276,.21,gather);
        at(hand,-.172*s,hip+.562,.398+.051*s,cross);
        at(hand,.683*s,hip+.711,.267,burst);
        at(s>0?elbowL:elbowR,.585*s,-1,-.3,Math.max(cross,burst));
      }
    }else if(action==='special'){
      const gather=pulse(t,0,.168,.277,.47),
        wind=pulse(t,.27,.46,.534,.65),
        strike=pulse(t,.516,.65,.862,1);
      hip-=.143*gather+.094*wind+.08*strike;lean+=.159*gather-.216*wind+.202*strike;
      turn+=.301*gather-.365*wind+1.434*strike;waist-=.172*wind-.954*strike;
      dz+=.19*strike-.092*wind;roll-=.082*wind+.173*strike;nod+=.11*gather-.12*strike;
      at(gripL,.083,hip+.346,.456,gather);at(gripR,-.084,hip+.285,.44,gather);
      at(gripL,.114,hip+.493,.741,wind);at(gripR,-.385,hip+.532,-.274,wind);
      at(gripL,.296,hip+.267,.156,strike);
      at(gripR,-.045,hip+.565,1.067,strike);
      at(elbowR,-.69,-.27,-.75,wind+strike);
      toeR.x=.441*strike;posR.y+=.036*strike;
    }
    // Break the floor stance as an aerial exchange carries into a strike.
    const airborne=smooth(root.position.y/.46);
    if(airborne&&['punch','cross','kick','hit','dash'].includes(action)){
      const level=action==='kick'?.67:1;
      at(posL,.209,.385,.312,level*airborne);
      if(action!=='kick')at(posR,-.183,.295,-.423,airborne);
      toeL.x+=.376*airborne;toeR.x+=.41*airborne;
    }
    ;({hip,lean,roll,turn,waist,look,nod,dx,dz,tilt}=animateRig({root,id,c,build,action,variant,attack,special,t,time,hip,lean,roll,turn,waist,look,nod,dx,dz,tilt,posL,posR,gripL,gripR,toeL,toeR,elbowL,elbowR,kneeL,kneeR}))
    pelvis.position.set(dx,hip,dz);pelvis.rotation.set(tilt,waist,0,'YXZ');
    chest.position.copy(pelvis.position);chest.rotation.set(lean,turn,roll,'ZXY');
    const recoil=(action==='punch'||action==='cross'||action==='uppercut'||action==='kick'||action==='special')?sin(t*5*pi)*sin(pi*t):0;
    if(crown){
    crown.rotation.x=.027*bob-.12*recoil-(action==='run'?.13:0);
    crown.scale.z=action==='down'&&!jay?1-.43*smooth((t-.4)/.4):1;
    crown.rotation.z=.018*beat-.07*recoil;
    }
    if(articulate)articulate(action,t);
    head.rotation.set(nod,-turn*.885+look,-roll*.54,'YXZ');
    for(let i=0;i<2;i++){
      const {s,upper,fore,fist,thigh,shin,foot,volume}=limbs[i];
      const shoulder=V(s*.193*build,.464,0).applyQuaternion(chest.quaternion).add(chest.position);
      const grip=i?gripR:gripL,pole=i?elbowR:elbowL;
      // Bias elbows away from the wrist line as arms swing through the ribs.
      if(action==='run'||action==='dash'&&i===0){
        pole.set(.14*s,shoulder.z-grip.z,grip.y-shoulder.y);
      }else if(grip.y<shoulder.y&&action!=='down'){
        const amount=smooth((shoulder.y-grip.y)*4.8);
        pole.y=mix(pole.y,-Math.max(.2,(grip.z-shoulder.z)*3.3),amount);
        pole.z=mix(pole.z,Math.min(-.33,(grip.y-shoulder.y)*3.3),amount);
        pole.x=mix(pole.x,s*.316,amount);
      }
      solve(upper,fore,shoulder,grip,pole,.314,.309,true);
      const anchor=V(s*.107*build,0,0).applyQuaternion(pelvis.quaternion).add(pelvis.position);
      const toe=i?toeR:toeL,ankle=i?posR:posL;
      // Keep the planted part of the sole in contact during toe pivots.
      const floor=.098*cos(toe.x)+Math.max(.207*sin(toe.x),-.082*sin(toe.x));
      ankle.y=Math.max(ankle.y,floor);
      foot.position.copy(solve(thigh,shin,anchor,ankle,i?kneeR:kneeL,.453,.44,false));
      foot.rotation.set(toe.x,toe.y,toe.z,'YXZ');
      if(c)for(const bone of [upper,fore,thigh,shin]){
        bone.scale.x=volume;bone.scale.z=volume;
      }
    }
  }
  function animate(action,phase,time,variant,attack,special){
    pose(action,phase,time,variant,attack,special);
    update(action,phase,time);
  }
  animate('idle',0,0);
  return {root,limbs,pose:animate,setLight,head,chest,mouth,handL:limbs[0].fist,handR:limbs[1].fist,footL:limbs[0].foot,footR:limbs[1].foot,
    setFlash(value){flash.value=value}};
}
