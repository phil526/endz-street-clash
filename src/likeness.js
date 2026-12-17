// Measurements in the portrait plane are millimetres. Each row gives
// elevation, half-width, front and back of the skull at that height.
import {facialHair} from './double_e.js'
const profiles = {
  2: {nose:1.02, relief:19, eye:44, radius:10, jaw: .91, rows:[
    [-49,29,112,57],[-43,43,124,14],[-29,65,130,-17],[-5,85,128,-46],[27,96,124,-79],
    [52,106,123,-98],[79,112,122,-109],[102,116,126,-113],[138,117,119,-115],
    [171,111,111,-110],[202,97,92,-98],[226,73,71,-78],[241,44,39,-49],[249,1,-4,-6]]},
  3: {nose:1.09, relief:15, eye:48, radius:9.2, jaw:.88, rows:[
    [-49,48,97,4],[-43,76,117,-26],[-30,99,126,-46],[-7,114,132,-68],[18,124,129,-86],
    [49,127,126,-99],[78,122,126,-109],[103,123,128,-116],[142,124,121,-116],
    [173,117,112,-112],[202,104,97,-105],[225,79,77,-88],[240,54,53,-66],[249,1,-5,-7]]},
  4: {nose:.98, relief:21, eye:44, radius:10.6, jaw:.81, rows:[
    [-49,40,107,36],[-44,56,124,4],[-28,82,131,-24],[-7,99,128,-52],[25,105,124,-80],
    [53,111,126,-99],[82,117,125,-112],[102,119,128,-116],[145,121,122,-117],
    [170,117,114,-113],[201,104,96,-107],[226,79,74,-86],[239,53,50,-65],[249,1,-6,-8]]},
  5: {nose:1.14, relief:15, eye:46, radius:10, jaw:.93, rows:[
    [-49,35,104,39],[-43,54,119,15],[-30,71,126,-18],[-7,89,128,-45],[22,103,125,-72],
    [48,116,126,-99],[74,119,125,-112],[101,121,127,-115],[144,123,121,-117],
    [173,115,114,-111],[202,99,96,-104],[226,73,68,-84],[241,49,44,-60],[249,1,-5,-7]]},
  6: {nose:.88, relief:19, eye:43, radius:10, jaw:.84, rows:[
    [-49,36,115,22],[-35,64,125,-30],[-5,88,129,-70],[23,100,130,-96],[50,110,126,-107],
    [83,118,127,-111],[120,124,124,-116],[159,121,121,-105],[204,100,96,-96],[233,61,59,-59],[243,1,0,-2]]}
}
const {abs,sin,cos,PI}=Math
const clamp=x=>Math.min(1,Math.max(0,x))
const blend=(a,b,t)=>a+(b-a)*t
const curve=(x,n)=>Math.sign(x)*abs(x)**n
function section(profile,y){
  const a=profile.rows
  let i=1
  while(i<a.length-1&&a[i][0]<y)i++
  const lo=a[i-1],hi=a[i],t=clamp((y-lo[0])/(hi[0]-lo[0]))
  return [1,2,3].map(j=>blend(lo[j],hi[j],t))
}
// Build the lips, bridge, nostrils, brow and cheek planes into one continuous
// surface so their silhouettes and shadows hold up in profile as well.
function relief(profile,id,x,y){
  const {nose,eye}=profile
  const bump=(u,v,w,h)=>Math.exp(-(((x-u)/w)**2+((y-v)/h)**2))
  const bridge=(id===4?16:13)*bump(0,62,14*nose,27)
  const tip=profile.relief*bump(0,40,16*nose,13.5)
  const wings=12*bump(17*nose,36,9*nose,7)-3*bump(14*nose,31,6*nose,3)
  const brow=6*bump(eye-6,94,36,10)-5*bump(eye,76,26,10)
  const cheek=(id===3?12:id===5?11:8)*bump(67,49,29,id===3?36:19)
  const lipY=y-4-(id===5?.004:id===3?.002:0)*x*x
  const lips=(id===6?1.4:6.8)*Math.exp(-((x/33)**4))*
    (Math.exp(-(((lipY-4)/5)**2))+.88*Math.exp(-(((lipY+5)/5)**2)))
  return bridge+tip+wings+cheek+brow+lips+3*bump(0,-29,33,11)-2*bump(0,-15,24,5)
    -1.5*bump(0,19,4,6)-1.8*bump(26+Math.max(0,32-y)*.54,20,8,12)
}
export function sculpt(face,{id,c,vert,connect,V}){
  const profile=profiles[id],n=76
  const heights=[...new Set([...profile.rows.map(r=>r[0]),-39,-23,-17,-12,-9,-4,-2,1,4,7,11,15,20,24,28,31,34,37,40,44,50,57,63,69,74,81,87,93,98,110,125])].sort((a,b)=>a-b)
  for(const y of heights){
    const [w,front,back]=section(profile,y),k=face.batch.ed.length
    for(let j=0;j<n;j++){
      // Concentrate edges around the centreline, use fewer behind the ears.
      const a=(j<=28?j/28:j>=n-28?(j-n)/28:1+(j-28)*2/(n-56))*PI/2
      const q=cos(a),x=w*sin(a)
      const z=(front+back)/2+(front-back)/2*curve(q,profile.jaw*2-1)
      const fine=q>0?clamp(q*3)*relief(profile,id,abs(x),y):0
      vert(face,V(x/1000,y/1000,(z+fine)/1000),c.skin,.0026)
    }
    if(k)connect(face,k-n,n)
  }
  const top=face.batch.ed.length-n
  for(let j=1;j<n-1;j++)face.batch.idx.push(0,j+1,j,top,top+j,top+j+1)
}

const cuts={
 // Hairline, recession, extra height, top colour, taper.
 2:[183,22,1,0x492727,0x753c2c],
 3:[155,3,12,0x17141e,0x472824],
 4:[141,-2,9,0x11121c,0x62372c],
 5:[169,5,4,0x191521,0x422522]
}
export function haircut({id,c,head,vert,V,connect,style,loft,rnd}){
  const profile=profiles[id],[line,corners,volume,dark,fade]=cuts[id]
  const n=80,rings=20
  style(head,0,.005,1.7)
  for(let j=0;j<=rings;j++){
    const k=head.batch.ed.length
    for(let i=0;i<n;i++){
      const a=i*2*PI/n,q=cos(a),side=sin(a),v=j/rings
      const temple=clamp((q-.50)/.16),edge=clamp((q-.27)/.23)
      const base=blend(34+58*clamp((q+.555)/.62)+12*clamp((q-.04)/.14),101+q*62,edge)
      const start=blend(base,line+corners*side*side*1.7,temple)
      const y=start+(249-start)*sin(v*PI*.5)
      const [w,front,back]=section(profile,y)
      const high=clamp((y-124)/59),taper=clamp((y-start)/37)
      const rough=(rnd(i+j*82)-.4)*(id===3?4.65:id===2?1.5:2.3)
      const waves=id===4?1.65*cos(.48*y+2*cos(4*a)):0
      const extra=(3.1+high*taper*(volume*.5+waves)+rough*taper)*Math.min(1,(249-y)*.5)
      const elev=y+(volume+rough*1.3)*clamp((y-164)/75)*taper
      const z=(front+back)/2+((front-back)/2+extra)*curve(q,profile.jaw*2-1)
      const col=j===0?(id===2||q<.56?fade:dark):y<127?fade:y<150&&q<.55?0x342028:
        rnd(73*i+j)>.79?(id===2?0x58322a:id===3?0x302631:0x201c29):dark
      vert(head,V((w+extra)*side/1000,elev/1000,z/1000),col,id===2?.00145:.0018)
    }
    if(j)connect(head,k-n,n)
  }
  const k=head.batch.ed.length-n
  for(let j=1;j<n-1;j++)head.batch.idx.push(k,k+j,k+j+1)
  style(head,0,.004,.8)
  if(id===4){
    loft(head,0x17141f,[[-.069,.026,.026,.079],[-.066,.049,.046,.069],[-.056,.079,.068,.056],
      [-.029,.094,.089,.037],[-.012,.101,.091,.026],[.008,.098,.079,.01]],24,.0025,.78)
  }else if(id!==5){
    loft(head,0x261920,[[-.055,.017,.018,.091],[-.048,.034,.028,.094],
      [-.038,.041,.024,.103],[-.03,.029,.019,.109]],18,.0015)
  }
}

// Expressions follow the source portraits. Keep a shared iris baseline so
// the rig can close eyelids and animate the brows in the same UV space.
const eyes={
  2:['M19 69 Q39 83 72 78 Q62 66 48 65 Q35 64 19 69',
    'M15 86 L23 97 Q45 104 61 103 Q73 104 85 94 L63 97 L42 94 L19 85 Z',
    'M20 71 Q35 87 67 81 L78 80 L65 76 Q40 82 20 68 Z'],
  3:['M21 69 Q49 83 76 76 Q54 62 21 69',
    'M16 91 L20 98 Q38 106 61 105 Q76 103 83 93 L64 98 Q47 100 16 91',
    'M17 68 Q41 84 71 80 L81 76 L67 76 Q50 79 17 68'],
  4:['M18 69 L39 76 L72 80 Q61 65 42 65 Q30 65 18 69',
    'M11 96 L24 81 L62 97 L87 94 Q77 105 62 108 L39 104 L23 94 L15 100 Z',
    'M16 68 L41 80 L80 84 L70 78 L46 76 L27 70 Z'],
  5:['M19 69 Q35 85 57 80 L74 76 Q58 65 41 66 Q31 66 19 69',
    'M16 92 Q25 105 55 106 Q73 104 83 95 L59 99 L40 99 L19 89 Z',
    'M16 68 Q42 92 75 78 L82 80 L72 74 Q40 85 16 68'],
  6:['M19 69 Q46 82 72 78 Q39 58 19 69',
    'M14 91 L25 84 L65 98 L83 97 Q64 110 46 102 L20 93 Z',
    'M16 68 Q42 86 78 80 L72 76 Q44 81 16 68']
}
const beards={
  2:'M-1 -22 Q21 -26 33 -11 L38 -21 L32 -39 L22 -55 L-1 -57 Z',
  3:'M-1 -22 L15 -20 L32 -13 L41 -27 Q61 -34 96 -17 L92 -56 L-1 -56 Z',
  4:'M-1 -21 L18 -19 L32 -15 Q42 -7 44 1 Q81 6 104 48 L111 86 L134 66 L124 -57 L-1 -57 Z',
  5:'M-1 -32 Q11 -34 21 -28 L17 -47 L-1 -50 Z'
}
const lips={
  2:['M-37 3 Q-17 15 -7 11 L0 9 L10 12 Q24 10 38 4 Q16 -5 -37 3',
    'M-35 3 Q0 -20 35 4 Q12 2 1 4 Q-13 3 -35 3','M-37 3 Q-18 6 -1 3 Q18 5 38 4'],
  3:['M-41 6 Q-26 12 -9 12 L1 10 L10 13 L40 9 Q26 -4 2 0 Q-25 -3 -41 6',
    'M-36 5 Q6 -23 38 8 Q5 0 -36 5','M-39 6 Q-23 2 -1 4 Q24 3 40 9'],
  4:['M-34 1 Q-17 13 -7 11 L0 8 L11 12 Q21 10 35 2 L13 1 L0 2 Z',
    'M-31 2 L-16 -7 Q0 -12 16 -7 L32 2 L0 3 Z','M-36 0 L-14 4 L0 2 L12 4 L35 1'],
  5:['M-47 12 Q-26 14 -8 12 L0 10 Q14 14 46 14 Q32 -4 1 -4 Q-23 -4 -47 12',
    'M-39 8 Q3 -32 41 11 Q27 -2 0 1 Q-22 -3 -39 8','M-45 12 Q-2 4 46 14'],
  6:['M-35 1 Q-17 13 -5 10 L2 9 Q16 15 36 3 L9 2 L-4 2 Z',
    'M-31 2 Q5 -19 33 3 Q0 6 -31 2','M-36 1 Q-10 7 0 3 Q15 6 36 3']
}
export function paintPortrait(h,{id,c,rnd}){
  const {p,line,fill,spot,shadow,inkHex:ink}=h
  const {eye,radius,nose}=profiles[id]
  const [sclera,brow,lash]=eyes[id],highlight='#'+c.light.toString(16)
  const hair=id===4?'#110f1a':'#20151c'
  p.lineJoin='round'
  for(const s of [-1,1]){
    p.save();p.scale(s,1)
    // Deliberately angular shadow breaks and cross-hatching on the far planes.
    fill('M128 187 L108 139 L98 87 L90 76 L100 71 L78 36 L46 4 L63 -1 L30 -52 L129 -53Z','#3b15242e')
    fill('M8 97 L25 103 L63 107 L86 94 L75 74 L60 68 L34 61 L16 66 L10 57 L14 77Z','#33142177')
    fill('M32 57 L54 63 L80 68 L67 57 L55 54Z','#ffe1b537')
    fill('M66 52 L91 65 L79 51 L62 43 Z','#ffbf9336')
    if(id===2||id===6)fill('M98 57 L76 28 L52 17 L62 28 Z',shadow)
    for(let i=0;i<6;i++)line('M'+(76+i*2.7)+' '+(29+i*2.2)+' l4 -6',shadow,.72)
    // Eyes. The top lid casts a coloured shadow over the irises.
    p.save()
    if(s===1&&id===3)p.translate(0,1.4)
    line(sclera,ink,2.4)
    fill(sclera,'#ffefdc')
    p.save();p.clip(new Path2D(sclera))
    spot(eye,74,radius,ink);spot(eye,73,radius*.8,'#74391f')
    spot(eye,72.6,radius*.63,'#1b111d')
    fill('M13 73 L29 74 L60 76 L82 73 L83 85 L13 88Z','#22193175')
    spot(eye+s*3.7,76.1,2.55,'#fff')
    spot(eye-s*3.5,68.3,1.15,'#ffbd70')
    p.restore()
    fill(lash,ink)
    line('M23 66 L37 64 M60 67 L66 70 M73 78 L80 80',ink,1.2)
    line(id===3?'M20 77 Q44 91 73 85 M28 62 Q41 58 58 61':'M24 78 Q45 87 66 85 M28 61 Q40 57 61 62',shadow,1.6)
    p.restore()
    p.save()
    if(s===1&&[2,3,5].includes(id))p.translate(0,id===3?5:2)
    fill(brow,hair)
    line('M27 94 L52 101 M66 101 L76 98','#daa27c45',1)
    if(id===4)line('M11 104 L16 93 M22 82 L52 98 M55 102 L77 101',ink,1.4)
    p.restore()
    // Nasal bridge, reflected light and profile notches.
    p.save();p.scale(nose,1)
    fill('M12 85 L10 60 L16 46 L8 50 L6 72Z','#3012214a')
    fill('M-1 29 L14 30 L25 35 L22 39 L14 36 L6 36 L-1 34Z',shadow)
    fill('M7 31 Q13 38 21 34 L17 31 L11 30 Z',ink)
    line('M20 43 Q29 39 23 33 M6 26 L9 23',shadow,1.25)
    p.restore()
    if(id!==3)line('M28 32 L39 24 L46 12',shadow,1.25)
    if(id===5)line('M37 1 Q51 6 50 21 M71 72 L84 75',ink,1.2)
    // Individual beard boundaries and fine dark hairs on the growth line.
    if(id!==6){
      p.save()
      if(id===3||id===2)fill(id===3?'M0 -18 Q54 -20 80 1 L112 32 L130 -55 H-1Z':
        'M31 -25 Q68 -23 95 25 L128 48 L126 -58 L25 -58Z','#21131d54')
      fill(beards[id],hair)
      p.clip(new Path2D(beards[id]))
      for(let j=0;j<230;j++){
        const x=110*rnd(j*3),y=86*rnd(j*2)-47
        line('M'+x+' '+y+' l-2 -5',j%2?'#7860694c':'#00000f80',1.2)
      }
      p.restore()
      const upper=id===4?'M0 21 Q25 24 39 13 L50 1 L44 -6 Q31 11 14 12 L0 13Z':
        id===5?'M3 18 Q29 22 39 15 Q16 17 4 15Z':'M2 19 Q26 22 39 9 L36 8 Q21 16 4 14Z'
      fill(upper,id===5?'#372025bd':hair)
      const count=id===5?18:id===4?90:62
      for(let j=1;j<=count;j++){
        const x=(id===5?27:id===2?76:93)*rnd(125+j)
        const y=id===4?-16+Math.max(0,x-28)*.49:id===3?-32+.003*x*x:-33+.0034*x*x
        line('M'+x+' '+(y+19*rnd(j+1))+' l-1 -4','#130d18a6',1.15)
      }
    }
    p.restore()
  }
  if(id===6)facialHair(h)
  fill('M-7 42 L-3 46 L5 44 L3 42 Z',highlight)
  line('M-4 54 L-3 66','#efba8d70',1.8)
  const [upper,lower,seam]=lips[id]
  fill(upper,id===4?'#692f2a':'#532327')
  fill(lower,['','','#ac5e49','#93412f','#ce795a','#a65744','#b96451'][id])
  line('M-13 -4 Q-4 -6 5 -5','#ffe5b788',1.55)
  line(seam,ink,id===5?2:2.6)
  if(id===5){
    fill('M-45 12 Q-8 5 45 14 Q4 -25 -45 12',ink)
    fill('M-37 10 Q-5 5 38 12 L27 3 Q1 -4 -27 2 Z','#fff6de')
    fill('M-37 10 L-24 8 L-21 1 L-27 2 Z M38 12 L29 10 L23 2 L27 3 Z','#cdb7a9')
    line('M0 0 L0 3 M13 0 L14 3 M-14 0 L-14 3','#d6bda4',.94)
  }else if(id===6){
    fill('M-32 2 Q-6 7 31 4 Q7 -2 -32 2',ink)
  }
  if(id!==6)fill('M-16 -13 Q-3 -17 14 -13 L8 -18 L-10 -18 Z',hair)
}
