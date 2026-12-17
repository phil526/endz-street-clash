// Build the jackets and jewellery once, in the same joint batches as the rig.
// Each jacket row describes height, half-width, depth, half-opening and dye.
// The lapel, binding and zip all follow the same edge as the shell.
const {sin,cos,PI:pi,sqrt}=Math;
const black=0x101222,slate=0x454c60,silver=0xd9e5fc,white=0xfffaf5,
  navy=0x161c36,cream=0xffefcd,brass=0xd4a553,steel=0x697998;
const signs=[-1,1];

function jacketRows({cut,jacket,shade}){
  if(cut==='track')return [
    [.002,.164,.135,.046,shade],[.039,.174,.144,.046,shade],[.047,.189,.155,.048],
    [.082,.197,.156,.049],[.111,.183,.149,.049],[.139,.189,.152,.05],
    [.214,.178,.149,.052],[.314,.204,.164,.056],[.354,.211,.17,.059],
    [.357,.212,.171,.059,navy],[.419,.225,.169,.067,navy],[.421,.225,.169,.067],
    [.46,.226,.158,.076],[.476,.224,.156,.081,navy],[.505,.192,.145,.089,navy],
    [.538,.131,.103,.098,navy]
  ];
  if(cut==='parka')return [
    [-.097,.227,.175,.087,shade],[-.082,.232,.179,.083],[-.055,.23,.175,.08],
    [.026,.224,.176,.069],[.104,.215,.166,.062],[.162,.208,.168,.055],
    [.203,.2,.156,.054,shade],[.222,.208,.162,.055],[.266,.201,.155,.056],
    [.369,.222,.165,.066],[.448,.235,.17,.074],[.489,.221,.156,.085],
    [.534,.149,.122,.094]
  ];
  const rows=[[.012,.163,.134,.011,shade],[.054,.17,.138,.012,shade]];
  for(let i=0;i<5;i++){
    const y=.056+i*.09,w=.183+i*.009,d=.151+i*.004;
    for(const [offset,p,tint] of [[0,-.012,shade],[.015,0,jacket],[.055,.006,jacket],[.075,.002,0x353a48],[.086,-.007,shade]]){
      const h=y+offset;
      rows.push([h,w+p,d+p,.01+.1*(h/.51)**2,tint]);
    }
  }
  rows.push([.534,.157,.13,.112,shade]);
  return rows;
}

function shell(c,h,g,rows){
  const {vert,V,style,pipe,loft,patch,oval}=h;
  const track=c.cut==='track',parka=c.cut==='parka',puffer=c.cut==='puffer';
  const segments=28,edge=[];
  const kind=parka?6:0;
  style(g,kind,puffer?.026:track?.017:.005);
  const start=g.batch.ed.length;
  for(const [y,w,d,x,tint=c.jacket] of rows){
    const a0=Math.asin(x/w);
    for(let i=0;i<=segments;i++){
      const angle=a0+(2*pi-2*a0)*i/segments;
      // Arched side vents leave room at the hip when the knee comes up.
      const lift=puffer?.013*sin(angle)**2:parka?.64*Math.max(0,.146-y)*sin(angle)**2:0;
      const p=V(sin(angle)*w,y+lift,cos(angle)*d);
      if(puffer&&y<.51&&(i===0||i===segments)){
        p.z=.146+.019*sin(6*y)-.019*(y/.51)**4;
      }
      if(i===0)edge.push([p.x,p.y,p.z]);
      const k=vert(g,p,tint,.004);
      if(i&&k>start+segments){
        const a=k-segments-2;
        g.batch.idx.push(a,a+1,k-1,a+1,k,k-1);
      }
    }
  }
  // Knit inset under the open zip, with a rounded crew neck.
  style(g,kind);
  loft(g,c.tee,[[-.013,.155,.12],[.021,.156,.122],[.391,.168,.126],
    [.455,.174,.132],[.498,.143,.119],[.526,.082,.086]],16,.002);
  const inner=([x,y,z])=>[x*.88,y,z-.018];
  const centre=([,y])=>[0,y,.146-Math.max(0,y-.459)*.78];
  for(const s of signs){
    const path=edge.map(([x,y,z])=>[x*s,y,z]);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      patch(g,c.shade,[a,b,inner(b),inner(a)]);
      if(b[1]<0)continue;
      // Bridge from the lapel facing to the centre of the shirt.
      if(b[1]<.52)patch(g,c.tee,[inner(a),inner(b),centre(b),centre(a)]);
    }
    pipe(g,parka?c.shade:black,path,parka?.011:.009,.0015);
    style(g,kind,.13,.15);
    pipe(g,parka?black:silver,path.map(([x,y,z])=>[x-.004*s,y,z+.006]),puffer?.0045:.0035,0);
    style(g,kind);
    if(parka){
      // A folded storm flap and pressed studs above the waist pockets.
      for(const [y,z] of [[.354,.165],[.086,.173]]){
        const flap=[[s*.065,y,z],[s*.119,y-.009,z-.016],[s*.196,y+.024,z-.078]];
        for(let i=1;i<flap.length;i++){
          const a=flap[i-1],b=flap[i];
          const top=([x,y,z])=>[x,y+.066,z-.002];
          patch(g,0xd6b879,[a,b,top(b),top(a)]);
        }
        pipe(g,c.shade,flap,.004,.0016);
        oval(g,black,s*.119,y+.01,z-.014,.01,.006,.01,.001,7);
        oval(g,brass,s*.119,y+.012,z-.008,.005,.002,.004,0,5);
      }
      pipe(g,c.shade,[[s*.08,.464,.166],[s*.145,.486,.128],[s*.193,.493,.077]],.004,.0015);
    }else{
      const seam=[[s*.093,.084,.137],[s*.132,.153,.111],[s*.158,.217,.083]];
      pipe(g,black,seam,.008,.0015);
      pipe(g,puffer?steel:c.shade,seam.map(([x,y,z])=>[x,y,z+.007]),.003,0);
    }
  }
  const [x,y,z]=edge.find(p=>p[1]>.121);
  style(g,0,.38,0);
  oval(g,silver,x,y,z+.008,.009,.006,.012,.0014,6);
  style(g,2,.18,.15);
  pipe(g,parka?black:silver,[[x,y,z+.012],[x+.01,y-.033,z+.032],[x+.016,y-.054,z+.033]],.006,.0014);
  style(g);
}

function hood(c,h,g){
  const {loft,pipe,style,oval}=h;
  const parka=c.cut==='parka';
  style(g,4);
  loft(g,c.jacket,[[.266,.048,.055,-.141,0,c.shade],[.299,.117,.09,-.147],
    [.355,.176,.116,-.133],[.417,.222,.126,-.107],[.46,.227,.125,-.101],
    [.501,.208,.127,-.089,0,c.shade],[.522,.22,.127,-.083],
    [.553,.205,.122,-.071]],20,.004);
  const lining=parka?cream:slate;
  loft(g,lining,[[.541,.197,.129,-.07],[.567,.211,.121,-.068],[.592,.175,.111,-.05],
    [.592,.139,.101,-.044,0,c.shade]],18,.003);
  pipe(g,c.shade,[[0,.276,-.202],[0,.309,-.246],[0,.354,-.252],[0,.412,-.238],[0,.464,-.231],[0,.506,-.217]],.003,.0004);
  style(g);
  for(const s of signs){
    pipe(g,c.jacket,[[s*.145,.503,-.051,.068],[s*.171,.548,.025,.062],
      [s*.137,.531,.102,.055],[s*.091,.47,.142,.024]],.03,.003,9);
    pipe(g,lining,[[s*.169,.568,-.017,.042],[s*.151,.568,.063,.041],
      [s*.124,.541,.118,.03],[s*.084,.463,.152,.011]],.027,.002,9);
    if(parka){
      oval(g,black,s*.14,.502,.155,.012,.005,.012,.001,8);
      style(g,2);
      pipe(g,black,[[s*.14,.503,.159],[s*.128,.43,.163],[s*.105,.29,.162]],.004,.001);
      oval(g,brass,s*.105,.29,.163,.007,.006,.014,.001);
      style(g);
    }else{
      pipe(g,silver,[[s*.085,.442,.158],[s*.119,.531,.154],[s*.148,.574,.104],[s*.168,.603,.046]],.004,.0007);
    }
  }
}

function trackCollar(c,h,g){
  const {loft,pipe}=h;
  loft(g,navy,[[.464,.157,.115,-.062],[.516,.147,.113,-.063],[.578,.133,.103,-.053]],18,.003);
  for(const s of signs){
    pipe(g,navy,[[s*.129,.504,-.039,.055],[s*.127,.546,.035,.043],[s*.117,.541,.096,.037],[s*.072,.445,.155,.012]],.035,.003);
    pipe(g,c.jacket,[[s*.125,.577,.008],[s*.13,.567,.085],[s*.112,.539,.134],[s*.071,.444,.157]],.008,.0014);
  }
  // Embroidered double B monogram on the chest stripe.
  for(const x of [.086,.111]){
    const points=[[0,0],[.009,.03],[.021,.03],[.023,.023],[.009,.016],[.02,.014],[.016,.005],[0,0]];
    pipe(g,white,points.map(([u,v])=>[x+u,.374+v,.177*sqrt(1-((x+u)/.218)**2)]),.0034,0);
  }
}

const teeRows=[[-.073,.194,.134,.026],[-.052,.213,.157,.027],
    [-.009,.219,.168,.027],[.012,.217,.17,.024,0,0x9294a6],[.036,.224,.183,.026],
    [.077,.229,.188,.026],[.089,.225,.181,.024],[.137,.235,.196,.022],
    [.209,.236,.196,.022],[.32,.225,.181,.015],[.385,.228,.172,.011],
    [.434,.235,.164,.006],[.48,.225,.153],[.512,.168,.122],[.543,.094,.091]];

// Fit printed artwork and jewellery to the tee surface, using the same
// cross-sections as the cloth. Coordinates stay local to the chest joint.
function shirtDepth(x,y,back=false){
  const i=teeRows.findIndex(row=>row[0]>=y);
  const a=teeRows[i-1],b=teeRows[i],t=(y-a[0])/(b[0]-a[0]);
  const blend=k=>(a[k]??0)*(1-t)+(b[k]??0)*t;
  return blend(3)+(back?-1:1)*blend(2)*sqrt(Math.max(0,1-(x/blend(1))**2));
}

function teeShirt(c,h,g){
  const {loft,pipe,patch}=h;
  // Belly projects forward below the ribs. Keep the print and chains on
  // the curved front even in the outer layers of the oversized tee.
  loft(g,c.tee,teeRows,24,.004);
  for(const s of signs){
    pipe(g,c.shade,[[s*.179,.49,-.084,.001],[s*.205,.407,-.071,.004],
      [s*.212,.335,-.051,.003],[s*.235,.182,.009,.001]],.003,0);
  }
  loft(g,c.shade,[[.514,.123,.12],[.526,.111,.116],[.543,.09,.097]],18,.002);
  for(const s of signs){
    pipe(g,c.shade,[[.03*s,.067,.211,.001],[s*.152,.093,.17,.007],[s*.219,.132,.092,.001]],.004,.0005);
    pipe(g,c.shade,[[.115*s,.265,.188,.001],[s*.168,.217,.162,.005],[s*.208,.195,.12,.001]],.004,.0005);
  }
  // Shallow diagonal folds break up the loose cotton across the back.
  for(const [x0,y0,x1,y1] of [[-.176,.28,-.067,.335],[.18,.32,.094,.368],
    [-.21,.093,.084,.14],[.201,.067,-.051,.042]]){
    const path=[];
    for(let i=0;i<=8;i++){
      const t=i/8,x=x0+t*(x1-x0),y=y0+t*(y1-y0);
      const z=shirtDepth(x,y,true);
      path.push([x,y,z,.001+.005*sin(t*pi)]);
    }
    pipe(g,0xaaaabb,path,.004,0);
  }
  const paint=0xe6263b;
  const mark=(u,v)=>{
    const x=(u-5)*.03+.006*v,y=.279+.031*v;
    return [x,y,.003+shirtDepth(x,y)];
  };
  const stroke=(x,y,w,height)=>{
    const steps=Math.ceil(w);
    for(let i=0;i<steps;i++){
      const a=x+w*i/steps,b=a+w/steps;
      patch(g,paint,[mark(a,y),mark(b,y),mark(b,y+height),mark(a,y+height)]);
    }
  };
  // Hand-painted BDL block lettering with irregular paint tails.
  for(const x of [0,3.55,7])stroke(x,0,.94,3.7);
  for(const x of [0,3.55]){
    stroke(x+.8,0,1.85,.78);stroke(x+.8,2.93,1.85,.77);
    stroke(x+2.16,.44,.89,2.83);
  }
  stroke(.78,1.49,2.03,.67);stroke(7.8,0,1.86,.8);
  for(const x of [.22,.64,1.9,3.8,6.15,7.1,8.14,9.27]){
    patch(g,paint,[mark(x,.14),mark(x+.18,.12),mark(x+.06,-.48-.73*h.rnd(x))]);
  }
}

function chains(c,h,g){
  const {pipe,oval,style}=h;
  const big=c.chain==='double';
  style(g,1,.34,.08);
  for(let j=0;j<(big?2:1);j++){
    const bottom=big?.322-j*.08:.393;
    const points=[],n=big?42:30,r=big?.0085:.005;
    for(let i=0;i<=n;i++){
      const t=2*i/n-1,x=t*(big?.09:.084);
      const y=bottom+(.534-bottom)*t*t;
      const z=big?.009+shirtDepth(x,y):.152-.019*t*t-.043*t**6;
      points.push([x,y,z]);
      oval(g,i%2?silver:white,x,y,z,r,r*.76,r*(1+.8*Math.abs(t)),.001,5);
    }
    pipe(g,steel,points,r*.78,.0014,5);
  }
  if(big){
    for(const s of signs){
      pipe(g,silver,[[s*.09,.534,shirtDepth(.09,.534)+.009],
        [s*.096,.542,.04],[s*.088,.542,-.053]],.008,.0015);
    }
    for(const [x,y,z,r] of [[-.019,.292,.221,.026],[.008,.197,.229,.041]]){
      pipe(g,silver,[[x,y+r*.67,z],[x,y+r+.009,z-.003]],.009,.0015);
      oval(g,silver,x,y,z,r,.009,r*1.24,.002,10);
      oval(g,slate,x,y,z+.009,r*.81,.007,r,.001,10);
      for(let i=0;i<4;i++){
        const a=pi*i/2;
        h.patch(g,white,[[x+r*.24*sin(a-1.57),y+r*.24*cos(a-1.57),z+.017],
          [x+r*.72*sin(a),y+r*.89*cos(a),z+.017],[x+r*.24*sin(a+1.57),y+r*.24*cos(a+1.57),z+.017]]);
      }
    }
  }
  style(g);
}

export function wardrobe(c,h){
  const {chest,group,loft}=h;
  const g=group(chest);
  g.scale.set(c.build,1,c.depth);
  const collar=Math.max(.92,Math.min(1.19,c.build));
  loft(chest,c.skin,[[.408,.112*collar,.081],[.56,.084*collar,.081],[.686,.076*collar,.072,.036]]);
  if(c.cut==='tee')teeShirt(c,h,g);
  else{
    shell(c,h,g,jacketRows(c));
    if(c.cut==='track')trackCollar(c,h,g);
    else hood(c,h,g);
  }
  if(c.chain)chains(c,h,g);
}

// Quilted channels taper independently above and below the elbow.
function paddedSleeve(c,s,h){
  const {loft,upper,fore,style,pipe}=h;
  upper.pattern=fore.pattern=0;
  for(const [g,start,end,radius] of [[upper,-.341,.029,.075],[fore,-.223,.019,.067]]){
    style(g,0,.026);
    const rows=[],n=g===upper?4:3;
    for(let i=0;i<n;i++){
      const r=radius+i*(g===upper?.011:.008),step=(end-start)/n;
      for(const [t,d,tint] of [[0,-.004,c.shade],[.16,.008,c.sleeve],[.61,.013,c.sleeve],[.81,.009,0x343a4e],[.95,.001,c.shade]]){
        rows.push([start+(i+t)*step,r+d,r+d+.002,0,0,tint]);
      }
    }
    if(g===upper)rows.push([.064,.095,.095],[.094,.062,.068],[.107,.029,.033]);
    else rows.push([.054,.054,.054],[.068,.025,.025]);
    loft(g,c.sleeve,rows,14,.004);
    style(g);
  }
  // Dark two-tone utility patch with a diagonal reflective strip.
  loft(upper,c.shade,[[-.158,.115,.115],[-.078,.122,.122]],16,.002);
  pipe(upper,slate,[[s*.118,-.144,-.019],[s*.123,-.119,.006],[s*.118,-.094,.027]],.013,.001);
  pipe(upper,silver,[[s*.13,-.142,-.019],[s*.134,-.119,.006],[s*.128,-.097,.025]],.004,0);
}

function parkaBadge(s,h){
  const {upper,oval,patch,pipe}=h;
  const y=-.083,x=s*.122;
  const badge=[];
  for(const z of [-.064,-.036,0,.036,.064]){
    const rx=s*sqrt(.121**2-z*z);
    const a=[rx-.007*s,y-.05,z],b=[rx,y+.05,z];
    if(badge.length)patch(upper,black,[badge.at(-2),badge.at(-1),b,a]);
    badge.push(a,b);
  }
  for(const k of [0,1])pipe(upper,black,badge.filter((_,i)=>i%2===k),.004,.0015);
  for(const [radius,colour,t] of [[.041,brass,.005],[.035,black,.009]]){
    oval(upper,colour,x+s*t,y,0,.005,radius,radius,.0007,12);
  }
  for(let i=0;i<4;i++){
    const a=pi*.5*i;
    patch(upper,i%2?brass:cream,[[x+s*.016,y+.009*cos(a),-.009*sin(a)],
      [x+s*.016,y+.033*sin(a),.033*cos(a)],[x+s*.016,y-.009*cos(a),.009*sin(a)]]);
  }
  for(const z of [-.053,.053])oval(upper,slate,s*.109,y,z,.006,.008,.008,.001,6);
}

function wristWatch(c,s,h){
  const {loft,pipe,oval,style,fore}=h;
  style(fore,0,.41,0);
  if(s===1){
    const metal=c.cut==='tee'?0xc28843:0xffc94f;
    loft(fore,metal,[[-.247,.069,.072],[-.196,.073,.075]],14,.002);
    for(let i=0;i<5;i++){
      const y=-.245+.01*i;
      loft(fore,i%2?0xf0c277:black,[[y,.071,.075],[y+.006,.075,.078]],14,.0006);
    }
    oval(fore,metal,.071,-.222,0,.017,.051,.048,.002,14);
    oval(fore,black,.084,-.222,0,.008,.043,.041,.001,12);
    for(let i=0;i<12;i++){
      const a=i*pi/6,k=i%3?.002:.004;
      oval(fore,metal,.091,-.222+.032*sin(a),.034*cos(a),.002,k,k,0,4);
    }
    pipe(fore,cream,[[.094,-.23,.021],[.094,-.222,0],[.094,-.202,-.009]],.0027,0);
  }else if(c.cut==='tee'){
    for(let i=0;i<20;i++){
      const a=i*pi/10;
      oval(fore,i%2?white:steel,.064*sin(a),-.211,.064*cos(a),.012,.012,.013,.001,6);
    }
  }
  style(fore);
}

export function wardrobeSleeves(c,s,h){
  const {loft,upper,fore,pipe,style}=h, {skin,cut,sleeve,shade}=c;
  if(cut==='tee'){
    loft(upper,skin,[[-.348,.068,.07],[-.311,.087,.089],[-.237,.101,.108],[-.136,.103,.109]],14,.004);
    loft(upper,sleeve,[[-.207,.113,.118],[-.19,.126,.128],[-.169,.124,.13],
      [-.153,.117,.119],[-.09,.129,.131],[-.011,.125,.127],
      [.033,.118,.115],[.063,.096,.092],[.081,.068,.064],[.092,.038,.033]],16,.004);
    loft(upper,shade,[[-.198,.124,.126],[-.187,.13,.132]],16,.001);
    pipe(upper,shade,[[s*.121,-.156,-.028,.001],[s*.135,-.127,-.007,.006],[s*.136,-.072,.025,.001]],.004,0);
    loft(fore,skin,[[-.249,.06,.061],[-.19,.07,.074],[-.081,.093,.094],
      [-.03,.096,.096],[.021,.089,.083],[.061,.066,.064]],14,.004);
  }else{
    if(cut==='puffer')paddedSleeve(c,s,h);
    else{
      style(upper,0,cut==='track'?.017:.005);
      loft(upper,sleeve,[[-.337,.069,.07],[-.276,.084,.084],[-.251,.093,.094],
        [-.168,.104,.104],[-.153,.096,.095],[-.123,.106,.112],[-.029,.118,.114],
        [.034,.113,.105],[.079,.076,.075],[.097,.034,.038]],14,.004);
      loft(fore,sleeve,[[-.226,.056,.054],[-.203,.077,.077],[-.168,.07,.079],[-.132,.079,.081],
        [-.067,.083,.088],[.002,.078,.071],[.042,.058,.053],[.065,.029,.029]],12,.004);
      style(upper);
      if(cut==='track'){
        // Broad racing tape with a thin pale selvedge.
        for(const [g,rows] of [[upper,[[.095,.023],[.086,.059],[.064,.09],[.01,.115],[-.051,.116],[-.12,.108],[-.16,.1],[-.23,.099],[-.29,.083]]],
          [fore,[[.015,.073],[-.054,.083],[-.11,.083],[-.168,.075],[-.193,.075]]]]){
          const edge=t=>rows.map(([y,r])=>[s*(r+.004),y,t*.022]);
          const a=edge(-1),b=edge(1);
          for(let i=1;i<rows.length;i++){
            h.patch(g,c.stripes,[a[i-1],a[i],b[i],b[i-1]]);
          }
          for(const path of [a,b])pipe(g,white,path,.0035,.0006);

        }
      }else{
        if(s===-1)parkaBadge(s,h);
        loft(fore,shade,[[-.215,.074,.074],[-.181,.08,.081]],14,.0015);
      }
    }
    loft(fore,black,[[-.255,.056,.059],[-.203,.067,.068]],12,.002);
    loft(fore,cut==='track'?c.stripes:slate,[[-.241,.061,.063],[-.234,.063,.065]],12,.0007);
  }
  if(c.watch)wristWatch(c,s,h);
}
