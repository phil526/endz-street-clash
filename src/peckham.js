// Peckham, SE15. A painted ball court on the open top deck of a car park.
// The skyline, antennae and cranes sit beyond the rail in world space.
import {district} from './district.js'

const pi=Math.PI, tau=2*pi
const navy='#201c39', slate='#493a63', coral='#fc526a', gold='#ffba45', cream='#ffefbe'

function stroke(c,col,size,...points){
  c.beginPath()
  for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1])
  c.strokeStyle=col;c.lineWidth=size;c.stroke()
}
function gradient(c,top,bottom,stops){
  const g=c.createLinearGradient(0,top,0,bottom)
  for(const [f,color] of stops)g.addColorStop(f,color)
  return g
}

// Cylindrical cloud bands are drawn across the seam so low-angle pursuit
// shots can pan all the way around without a break in the skyline.
function dusk(T,scene,{ctx,rect,ring,poly,rnd,choose}){
  const w=4096,h=1024,c=ctx(w,h)
  rect(c,gradient(c,0,h,[
    [0,'#242453'],[.3,'#5e5aa3'],[.47,'#b96aab'],[.565,'#ed7890'],
    [.635,'#ff955c'],[.71,'#ffda87'],[.83,'#e87584'],[1,'#72598c']
  ]),0,0,w,h)
  const sx=2254,sy=642
  function glow(r,colors){
    const g=c.createRadialGradient(sx,sy,0,sx,sy,r)
    for(const [t,col] of colors)g.addColorStop(t,col)
    rect(c,g,sx-r,sy-r,r*2,r*2)
  }
  glow(850,[[0,'#ffb04a'],[.3,'#ff8b427f'],[.6,'#ff96974c'],[1,'#ff758300']])
  for(let i=0;i<110;i++){
    const x=()=>rnd()*w,y=()=>rnd()*390
    ring(c,'#fff6cf6a',x(),y(),rnd()*1.7)
  }
  // Forelit tufts have a thin sunward edge under a cool, cut-out shadow.
  for(let layer=0;layer<3;layer++){
    const color=['#f36e76','#ac5e8c','#6b5293'][layer]
    for(let i=0;i<32;i++){
      const x=rnd()*w,y=670-107*layer-105*rnd()
      const width=65+205*rnd(),height=(.06+.16*rnd())*width
      const phase=rnd()*pi
      const crests=[]
      for(let j=0;j<=18;j++){
        const f=j/18
        crests.push([width*(f-.5),-height*Math.sin(f*pi)*(.68+.26*Math.sin(f*10+phase)+.21*rnd()),width*(.04+.067*rnd())])
      }
      for(const u of [x,x>w/2?x-w:x+w]){
        c.save();c.translate(u,y);c.rotate(.07*Math.sin(u*tau/w))
        for(let k=0;k<2;k++){
          c.save()
          c.translate(k?-2:0,k?-Math.max(2,height*.11):0)
          c.fillStyle=k?color:layer?'#ff9b70':'#ffdd91'
          c.beginPath();c.moveTo(-width*.88,0)
          for(const [a,b,r] of crests)c.quadraticCurveTo(a,b-r*.35,a+r*.61,b)
          c.lineTo(width*.69,0);c.lineTo(width*.21,height*.09)
          c.lineTo(-width*.48,height*.04);c.fill();c.restore()
        }
        for(let j=0;j<4;j++){
          const a=(j*.3-.62)*width,b=j*3
          poly(c,j===1?'#ffb077':color,a,b,a+width*.21,b+2,a+width*.45,b)
        }
        c.restore()
      }
    }
  }
  for(let i=0;i<140;i++){
    const x=rnd()*w,y=555+rnd()*135,len=14+rnd()*140
    poly(c,choose(['#fff4ab8f','#e7645ca1','#ffbb82bd']),x,y,x+len*.63,y-1-rnd()*3,x+len,y)
  }
  glow(300,[[0,'#fffec2'],[.24,'#ffbe60c9'],[.54,'#ff90389d'],[1,'#ffae4200']])
  glow(76,[[0,'#fff'],[.61,'#fffbae'],[1,'#ffdb6900']])
  ring(c,'#fffddd',sx,sy,42)
  for(let i=0;i<5;i++){
    const y=sy+12+i*7
    poly(c,'#ffab53bd',sx-112,y,sx+42,y+1+i*.41,sx+99,y)
  }
  // High, thin contrails angling away from the city.
  for(const [x,y] of [[1460,548],[3090,610],[570,540]]){
    poly(c,'#ffe5c480',x,y,x+310,y-91,x+23,y-10)
    stroke(c,'#fff5dc',2,x+309,y-91,x+315,y-93)
  }
  const map=new T.CanvasTexture(c.canvas)
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping
  const geo=new T.SphereGeometry(165,96,48)
  const uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,.25-uv.getX(i),2*uv.getY(i)-.7)
  const sky=new T.Mesh(geo,new T.MeshBasicMaterial({map,side:T.BackSide,depthWrite:false,fog:false}))
  sky.name='SE15 · golden hour'
  sky.renderOrder=-10;scene.add(sky)
  return sky
}

function court({ctx,rect,ring,poly,rnd,choose,words,noise}){
  const w=3072,h=1024,c=ctx(w,h)
  // One texel is 15 mm on the court. Tie the surface paintings to the
  // geometry of the rails to bake their long evening shadows.
  rect(c,gradient(c,0,h,[[0,'#cb6181'],[.45,'#815377'],[1,'#503d64']]),0,0,w,h)
  const scale=64
  c.save();c.translate(w/2,h/2);c.scale(scale,scale)
  const white='#ffebc2',teal='#38628b'
  for(const side of [1,-1]){
    c.save();if(side<0)c.rotate(pi)
    // Saturated diagonal paint and white lines over the parking bays.
    poly(c,'#d34a63',.28,-5.7,18.44,-5.7,3.5,5.7,.28,5.7)
    poly(c,'#635096',6,-5.7,21,-5.7,21,5.7,1.75,5.7)
    poly(c,teal,6.9,-5.7,20.3,-5.7,15.5,5.7,2.65,5.7)
    for(let i=0;i<3;i++){
      const x=1.63+i*.32
      poly(c,i===0?gold:white,x,5.7,x+.14,5.7,x+4.4,-5.7,x+4.26,-5.7)
    }
    rect(c,coral,12,-2.09,6.6,4.18)
    ring(c,white,12,0,2.09,.075)
    rect(c,white,12,-2.13,.08,4.26)
    rect(c,white,12,2.05,6.62,.08);rect(c,white,12,-2.13,6.62,.08)
    for(let x=-19;x<20;x+=2.9)rect(c,'#fff2bc81',x,3.35,.085,2.33)
    rect(c,gold,-20,5.27,40,.13);rect(c,gold,-20,5.5,40,.077)
    rect(c,white,-18.8,4.62,37.6,.087);rect(c,white,18.71,-4.66,.09,9.32)
    for(let x=-20;x<=20;x+=.64)poly(c,gold,x,6.6,x+.26,6.6,x+.69,5.85,x+.43,5.85)
    for(let x of [6.8,12.5,-8.1,-13.3]){
      c.save();c.translate(x,3.69)
      poly(c,'#ffde90a5',-.8,-.1,.16,-.1,.16,-.36,.78,0,.16,.36,.16,.1,-.8,.1)
      c.restore()
    }
    c.restore()
  }
  ring(c,'#443664',0,0,2.24);ring(c,white,0,0,2.23,.085)
  ring(c,'#2d536e',0,0,1.97);ring(c,'#f7a753',0,0,1.94,.05)
  c.save();c.transform(1,0,-.2,1,0,0)
  words(c,'SE15','#ffcf70',0,-.09,3.25,.97)
  rect(c,cream,-1.4,.56,2.8,.065)
  c.restore()
  // Chips, tyre marks, branching cracks and fine expansion joints.
  for(let i=0;i<3300;i++){
    const x=rnd()*44-22,z=rnd()*14-7,k=.014+rnd()**5*.36
    const color=choose(['#291c450f','#f6b38d17','#39294418','#d4c2a320'])
    poly(c,color,x,z,x+k*.29,z-k*.33,x+k,z-k*.19,x+k*1.17,z+k*.28,x+.48*k,z+.35*k)
  }
  for(let i=0;i<26;i++){
    const x=42*rnd()-21,z=12*rnd()-6,r=2+rnd()*6,a=rnd()*tau
    for(let j=0;j<7;j++){
      c.beginPath();c.arc(x,z,r+.037*j,a,a+.38+rnd()*.6)
      c.lineWidth=.03;c.strokeStyle='#1c1b3e10';c.stroke()
    }
  }
  for(let x=-19.5;x<20;x+=4.33){
    rect(c,'#251c4062',x,-6.6,.023,13.2);rect(c,'#fbaf8649',x+.022,-6.6,.012,13.2)
    for(let z of [-5.29,5.29]){
      rect(c,navy,x-.32,z-.13,.66,.26)
      for(let j=0;j<10;j++)rect(c,'#976579',x-.3+j*.064,z-.1,.019,.21)
    }
  }
  for(let i=0;i<120;i++){
    let x=42*rnd()-21,z=12*rnd()-6
    const direction=rnd()-.5
    for(let j=0;j<9;j++){
      const to=x+direction*.28+(rnd()-.5)*.29,next=z+(rnd()-.5)*.3
      stroke(c,'#2620405b',.006+rnd()*.009,x,z,to,next)
      x=to;z=next
    }
  }
  // Shadows from the north rail and its steel posts.
  const shadow='#241a435c'
  rect(c,shadow,-22,-6.7,44,1.68)
  for(const z of [-4.57,-3.91,-2.35])rect(c,shadow,-23,z,45,.09)
  for(let x=-21;x<=21;x+=2.1){
    poly(c,shadow,x,-5.9,x+.097,-5.9,x-1.24,-2.25,x-1.34,-2.25)
    poly(c,'#febb7e32',x+.097,-5.9,x+.19,-5.9,x-1.15,-2.25,x-1.24,-2.25)
  }
  for(let x of [-15.75,-5.25,5.25,15.75]){
    poly(c,shadow,x-.1,-6.55,x+.11,-6.55,x-3.47,4.47,x-3.68,4.47)
    poly(c,shadow,x-4.7,4.15,x-2.63,4.15,x-2.86,4.89,x-4.93,4.89)
  }
  for(let s of [-1,1]){
    c.save();c.scale(1,s)
    rect(c,gradient(c,4,6.6,[[0,'#1b153c00'],[1,'#170f37af']]),-24,4,48,3);c.restore()
  }
  c.restore()
  rect(c,gradient(c,0,h,[[0,'#ff9e5780'],[.53,'#ff9c553c'],[1,'#42265466']]),0,0,w,h)
  noise(c,325000,2.2)
  return c.canvas
}

// Warm glazed windows on the sunward faces, blue-violet in the side streets.
function city(T,{ctx,rect,rnd,choose,box,line,cyl,emit,noise}){
  function glazing(base,tint){
    const c=ctx(256,256)
    rect(c,base,0,0,256,256)
    for(let y=0;y<256;y+=32){
      rect(c,'#fff0a730',0,y+1,256,2)
      for(let x=0;x<256;x+=16){
        const light=rnd()
        rect(c,light<.1?'#ffc079':light<.2?tint:light>.5?'#2822488e':'#fba98c44',x+2,y+7,11,17)
      }
    }
    noise(c,1200);return c.canvas
  }
  const towers=[glazing('#5e487c','#ed7891'),glazing('#363258','#b66180'),glazing('#a25374','#ffd282')]
  for(const [r,n] of [[119,128],[80,96],[52,62],[31,38]]){
    for(let i=0;i<n;i++){
      const a=i*tau/n,x=r*Math.sin(a),z=r*Math.cos(a)
      const high=r>45&&Math.abs(a-pi)>.47&&rnd()<.18
      const top=(high?6+rnd()*7:rnd()*5.6)-2+(r===119?2:0)
      const w=3+5*rnd(),d=3+5*rnd(),h=18+top
      box(x,top-h/2,z,w,h,d,'#fff1fa',0,-.05,0,choose(towers),1,3)
      box(x,top+.13,z,w+.12,.24,d+.12,choose([navy,slate,'#895370']))
      if(r<75&&rnd()>.16){
        box(x,top+.57,z,w*.36,1.02,d*.34,slate)
        box(x,top+1.16,z,w*.37,.15,d*.35,'#ff997b')
        if(rnd()>.61){
          box(x,top+2.45,z,.08,2.6,.08,navy)
          for(let y=0;y<3;y++)box(x,top+3+y*.25,z,.6+y*.15,.05,.05,navy)
        }
      }
    }
  }

  // The split glass spire of the Shard above the line of terraced roofs.
  const glass=new T.CylinderGeometry(.05,1,1,4)
  for(const [x,z,a,tip,w,color] of [
    [-6,-76,.72,17.1,3.4,'#352950'],[-6.45,-75.7,.62,15,3.2,'#71668d'],
    [-5.24,-75.6,.28,16.2,3.13,'#fbaa82'],[-6.13,-75.4,.56,14.7,3.33,'#654476']
  ])emit(glass,x,(tip-7)/2,z,w,tip+7,w,color,0,a,0,towers[1],3,7)
  line([-6,17.1,-76],[-3,0,-73],.088,'#ffd899')
  line([-6,17.1,-76],[-8.8,0,-74],.104,'#2d2245')
  line([-5.21,16.2,-75.6],[-4,1,-72],.109,'#ffd486')
  box(6,5,-82,4.3,17,5,'#c0aeef',0,.55,0,towers[0],1,3)
  for(let j=0;j<10;j++)box(6,4.2+j,-82,4.46,.105,5.18,'#fb8372',0,.55)
  for(let d of [-1,1])line([6,13,-82],[6+d*1.65,17,-82],.075,navy)
  // Gherkin and the stepped shoulders of the City.
  for(let i=0;i<10;i++){
    const r=t=>2.1*Math.sqrt(Math.max(0,1-((t-3.2)/6.85)**2))
    cyl(11,3+i*.99,-76,r(i+1),r(i),1,i%2?'#51446e':'#82608a',0,.13*i,0,10)
  }
  for(let i=0;i<4;i++)box(-16+i*.8,3+i*.81,-84,4,13+i*1.38,4,'#ffc4ad',0,.2,0,towers[0],1,3)
  {
    const a=-28,z=-65
    // Open spokes and observation pods catch flecks of the sunset.
    const p=(j,r)=>[a+r*Math.sin(tau*j/34),4.3+r*Math.cos(tau*j/34),z]
    for(let j=0;j<34;j++){
      line(p(j,7.3),p(j+1,7.3),.083,'#452855',4)
      line(p(j,6.99),p(j+1,6.99),.048,'#ffb389',4)
      line(p(j,7.1),p(j,0),.027,'#e9938b',3)
      box(...p(j,7.48),.46,.43,.38,'#503465')
    }
    for(const d of [-2,2])line([a+d,-5,z-1],p(0,0),.21,'#f4bbad')
  }

  // Open-web construction cranes over the neighbouring blocks.
  function crane(x,z,y,angle){
    const p=(u,h)=>[x+u*Math.cos(angle),y+h,z+u*Math.sin(angle)]
    const color='#d26654',dark='#482948'
    for(const d of [-.37,.37]){
      line(p(d,-19),p(d,3),.106,d>0?dark:color,4)
    }
    for(let j=-18;j<3;j++)line(p(j%2?.37:-.37,j),p(j%2?-.37:.37,j+1),.057,dark,4)
    for(const h of [0,.6])line(p(-4,h),p(12,h),.08,h?color:dark,4)
    for(let j=-4;j<12;j++)line(p(j,j%2?0:.6),p(j+1,j%2?.6:0),.062,color,4)
    for(let j of [-3,6,11])line(p(0,3),p(j,.6),.037,dark,3)
    line(p(7,0),p(7,-3.6),.036,navy,3)
    box(...p(7,-3.73),.27,.3,.26,gold)
    box(...p(-3,0),1.63,1.43,1.3,dark,0,-angle)
    box(...p(.2,.37),1.49,1.1,1.1,color,0,-angle)
    box(...p(.2,.4),1.57,.71,1.14,navy,0,-angle)
  }
  crane(-14,-40,8.1,pi-.17)
  crane(41,9,8.8,-1.4)
  crane(4,53,8.9,.16)
  crane(-52,-7,10.3,1.3)
  box(0,-13.2,0,235,.65,235,'#3c2949')
}

function deck(T,{ctx,rect,poly,words,noise,rnd,box,face,cyl,line,mark,unmark}){
  const sign=ctx(768,160)
  rect(sign,navy,0,0,768,160)
  rect(sign,coral,0,0,139,160)
  for(let i=0;i<2;i++)poly(sign,cream,12+i*52,26,48+i*52,26,78+i*52,80,48+i*52,134,12+i*52,134,42+i*52,80)
  words(sign,'PECKHAM',cream,443,75,538,89)
  rect(sign,coral,174,135,534,8);noise(sign,2900)
  const flare=ctx(128,128),lamp=new T.Color(3.1,1.87,.8)
  const halo=flare.createRadialGradient(64,64,0,64,64,64)
  for(const [d,color] of [[0,'#fff9d0'],[.28,'#ffc15cdb'],[.5,'#ff82622d'],[1,'#dd5f4700']])halo.addColorStop(d,color)
  rect(flare,halo,0,0,128,128)
  const glow=flare.canvas
  const stair=ctx(512,512)
  rect(stair,'#ce527a',0,0,512,512);rect(stair,'#9b3b66',0,400,512,112)
  for(let j=0;j<240;j++)rect(stair,'#6b245e20',rnd()*512,0,1+rnd()*4,rnd()*364)
  words(stair,'07',cream,256,251,443,218)
  words(stair,'P E C K H A M',cream,256,70,440,42)
  words(stair,'ROOF   /   SE15',cream,256,454,409,40);noise(stair,38000)
  for(const d of [-1,1]){
    const a=d>0?pi:0,z=6.48*d
    // Striped low sill and galvanized wire rails.
    box(0,.18,z,42,.36,.48,slate)
    box(0,.36,z,42,.055,.51,gold)
    box(0,.095,z-.245*d,42,.074,.04,navy)
    for(let j=-10;j<=10;j++){
      const x=j*2.1
      box(x,.753,z,.081,.82,.081,navy)
      box(x,.43,z,.18,.13,.18,navy)
      box(x,1.15,z,.11,.08,.11,'#ffad66')
      if(j<10){
        box(x+1.05,.22,z-.246*d,.58,.118,.024,j%2?coral:cream)
      }
    }
    for(const [y,w] of [[.56,.029],[.77,.027],[1.06,.059]]){
      box(0,y,z,42,w,w,navy)
      box(0,y+w*.5,z,42,.014,w,gold)
    }
    for(let x of [-12.6,-d*1.05,10.5]){
      box(x,.72,z,3.52,.8,.12,slate)
      face(x,.72,z-d*.071,3.39,.7,sign.canvas,a)
    }

    // Service core with a pink stairwell and striped roller doors.
    for(const x of [-18.7,18.7]){
      const pz=d*8.51
      box(x,1.83,pz,5.4,4.07,3.76,'#9a536f')
      box(x,3.89,pz,5.72,.21,4.03,navy)
      box(x,4.02,pz,5.72,.08,4.03,coral)
      box(x,4.45,pz,1.89,.87,1.76,slate)
      box(x,5.38,pz,.07,1.95,.07,navy)
      for(let j=0;j<3;j++)box(x,6.27-j*.19,pz,1.28-j*.29,.04,.04,navy)
      for(const k of [-1,1])box(x+1.72*k,1.5,d*6.54,1.26,2.55,.19,'#403952')
      for(let j=0;j<14;j++)box(x+1.69,1.5+.071*j,d*6.43,1.17,.03,.04,'#8c6187')
      face(x-.68,2.09,d*6.39,2.76,2.76,stair.canvas,a)
      face(x-Math.sign(x)*2.71,2.01,pz,3.56,3.7,stair.canvas,-Math.sign(x)*pi/2)
    }

    // Free-standing banks of lamps and festoon lighting.
    for(const x of [-15.75,-5.25,5.25,15.75]){
      mark('lamp',x,0,d*6.04)
      const z=d*6.04
      cyl(x,2.26,z,.054,.097,4.52,navy)
      cyl(x,.31,z,.13,.21,.62,slate)
      cyl(x,.54,z,.147,.148,.09,gold)
      box(x,4.41,z,1.28,.67,.2,navy)
      box(x,4.76,z,1.34,.053,.34,coral)
      face(x,4.43,z-.17*d,3.83,1.89,glow,a)
      for(const k of [-1,0,1])for(const h of [4.26,4.56]){
        box(x+k*.406,h,z-.11*d,.379,.26,.056,gold)
        box(x+k*.406,h,z-.15*d,.342,.21,.041,lamp)
      }
      unmark()
    }
    for(const x of [-10.5,0,10.5]){
      box(x-5.25,2.14,d*6.53,.037,3.92,.037,navy)
      const p=j=>[x+(j/16-.5)*10.5,3.59+.49*((j-8)/8)**2,d*6.53]
      for(let j=0;j<16;j++){
        line(p(j),p(j+1),.015,navy,4)
        if(j%2){
          const [xx,yy,zz]=p(j)
          box(xx,yy-.072,zz,.051,.16,.051,navy)
          cyl(xx,yy-.166,zz,.054,.041,.091,lamp,0,0,0,6)
          face(xx,yy-.17,zz-d*.034,.59,.55,glow,a)
        }
      }
    }
    box(15.75,2.14,d*6.53,.037,3.92,.037,navy)
    for(const x of [-16.7,-8.4,8.4,16.7]){
      const z=d*5.62
      mark('bollard',x,0,z)
      cyl(x,.31,z,.097,.166,.62,navy)
      for(const y of [.22,.51])cyl(x,y,z,.17-y*.1,.173-y*.1,.068,coral)
      cyl(x,.62,z,.096,.1,.022,cream)
      unmark()
    }
    // Two hoop assemblies use open nets to keep the approach legible.
    const x=d*20.19
    box(d*20.96,1.92,0,.18,3.84,.19,navy)
    line([d*20.96,2.37,0],[x,3.14,0],.07,slate,4)
    line([d*20.96,3.76,0],[x,3.76,0],.07,slate,4)
    box(x,3.57,0,.094,1.29,2.25,cream)
    for(const side of [-1,1]){
      box(x-.05*d,3.57,side*1.08,.03,1.29,.074,navy)
      box(x-.05*d,3.57+side*.609,0,.03,.074,2.25,navy)
      box(x-.061*d,3.39,side*.37,.03,.58,.057,coral)
      box(x-.061*d,3.39+side*.275,0,.03,.057,.78,coral)
    }
    box(x-.18*d,3.11,0,.32,.072,.14,coral)
    const rim=(j,r,y)=>[x-.52*d+r*Math.sin(j*tau/16),y,r*Math.cos(j*tau/16)]
    for(let j=0;j<16;j++){
      line(rim(j,.274,3.11),rim(j+1,.274,3.11),.029,coral,5)
      line(rim(j,.264,3.1),rim(j+2,.17,2.65),.009,cream,3)
      line(rim(j,.264,3.1),rim(j-2,.17,2.65),.009,cream,3)
    }
    box(d*21,.23,0,.45,.46,13,slate)
    for(let z=-6;z<=6;z+=1.5)box(d*21,.73,z,.09,.86,.09,navy)
    for(let y of [.83,1.13])box(d*21,y,0,.094,.082,12.96,navy)
  }
  box(0,-.31,0,42.38,.58,13.38,slate)
  return {signs:[stair.canvas,sign.canvas],glow}
}

// Cut the camera-facing rim while keeping the opposite side and skyline
// visible. The camera travels past both axes in a long dash or victory shot.
function cutaway(shader){
  shader.vertexShader='varying vec3 roofPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nroofPos=position;')
  shader.fragmentShader='varying vec3 roofPos;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    vec2 edge=roofPos.xz*sign(cameraPosition.xz);
    if (roofPos.y>0. && roofPos.y<6.5 && all(lessThan(abs(roofPos.xz),vec2(22.,11.)))) {
      if ((edge.y>5.26&&abs(cameraPosition.z)>5.2)||(edge.x>19.3&&abs(cameraPosition.x)>19.1)) discard;
    }
  `)
}
function sunsetGlare(shader){
  shader.vertexShader='varying vec3 deckPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\ndeckPoint=position;')
  shader.fragmentShader='varying vec3 deckPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 eye=normalize(cameraPosition-deckPoint);
    vec3 reflected=vec3(-eye.x,eye.y,-eye.z);
    float glare=pow(max(0.,dot(reflected,normalize(vec3(.31,.128,-.95)))),44.);
    float textureBreak=.38+min(.94,diffuseColor.r*1.8);
    diffuseColor.rgb+=vec3(1.,.45,.09)*glare*textureBreak*.43;
  `)
}

// Pigeons pass in both directions above the neighbouring roofs. Two
// articulated wing sections alternate with a glide on the warm updraft.
function flock(T,scene){
  const count=24,buffer=new T.BufferGeometry()
  const coords=new T.BufferAttribute(new Float32Array(count*12*3),3)
  buffer.setAttribute('position',coords)
  const birds=new T.Mesh(buffer,new T.MeshBasicMaterial({color:0x392449,side:T.DoubleSide}))
  birds.frustumCulled=false;scene.add(birds)
  return t=>{
    let k=0
    for(let i=0;i<count;i++){
      const a=t*.084+i*.043+(i>11?pi:0)
      const sin=Math.sin(a),cos=Math.cos(a)
      const r=38+4*Math.cos(i*13.8+t*.64)
      const x=sin*r,y=7+1.17*Math.sin(t*.85+i*2.71)+.65*Math.sin(i),z=-cos*r
      const up=Math.sin(11*t+i*1.42)*Math.max(.08,Math.sin(1.6*t+.6*i))
      for(let side of [-1,1]){
        const dx=sin*side,dz=-cos*side
        coords.setXYZ(k++,x,y,z)
        coords.setXYZ(k++,x+dx*.21,y+.09+.12*up,z+dz*.21)
        coords.setXYZ(k++,x-.12*cos,y-.012,z-.12*sin)
        coords.setXYZ(k++,x+dx*.21,y+.09+.12*up,z+dz*.21)
        coords.setXYZ(k++,x-.12*cos,y-.012,z-.12*sin)
        coords.setXYZ(k++,x+dx*.36,y+.34*up,z+dz*.36)
      }
    }
    coords.needsUpdate=true
  }
}

export function buildPeckham(T,scene){
  const kit=district(T,scene,1515)
  const sky=dusk(T,scene,kit)
  scene.userData.sky=sky
  const surface=court(kit)
  // Trim the paint atlas at the slab edge, visible in high-angle supers.
  const slab=new T.PlaneGeometry(42.38,13.38)
  const uv=slab.attributes.uv
  for(let j=0;j<4;j++)uv.setXY(j,.5+(uv.getX(j)-.5)*42.38/48,.5+(uv.getY(j)-.5)*13.38/16)
  kit.emit(slab,0,0,0,1,1,1,0xffffff,-pi/2,0,0,surface,1,1,false)
  city(T,kit)
  const {signs,glow}=deck(T,kit)
  kit.finish({name:'Peckham roof',clip:cutaway,signs:[...signs,surface],tune:(material,canvas)=>{
    if(canvas===glow){
      material.transparent=true;material.depthWrite=false;material.blending=T.AdditiveBlending
      material.fog=false
    }
    if(canvas===surface){
      material.onBeforeCompile=sunsetGlare
      material.map.anisotropy=4
    }
  }})
  const fly=flock(T,scene)
  return function update(t,camera){
    fly(t)
    sky.position.copy(camera.position)
  }
}
