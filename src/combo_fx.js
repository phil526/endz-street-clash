// Signature contacts share the arena's depth-tested strip buffer. The
// drawing plane follows the line of the blow, including angled finishers.
const {sin,cos,PI}=Math
const turn=2*PI
export function createComboFX(T,streak,flare){
 const x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3(),centre=new T.Vector3()
 const a=new T.Vector3(),b=new T.Vector3(),tip=new T.Vector3()
 const white=new T.Color(0xfff7e4),ice=new T.Color(0x7cd9ff),orange=new T.Color(0xff7628)
 let ink,age,spread,amp,size,full
 function at(p,u,v,d){
   return p.copy(centre).addScaledVector(x,u*size).addScaledVector(y,v*size).addScaledVector(z,d*size)
 }
 function line(u,v,s,t,d,w,col=ink,heat=.31){
   at(a,u,v,d);at(b,s,t,d)
   streak(a,b,w*size,w*size,col,amp,amp,heat)
 }
 // Three running lanes and a double chevron accelerate out of the frame.
 function sprint(){
   const lead=.4+age*(.53+2.17*age)
   for(let j=-1;j<=1;j++){
     const front=lead-.35*Math.abs(j),h=j*.23-.14
     at(a,front-2.48+j*.33,h,j*.22)
     at(b,front,h,j*.22)
     streak(a,b,0,(j ? .081 : .125)*size,j?ink:ice,0,amp,.27)
   }
   for(let j=0;j<(full?2:1);j++){
     const u=lead+.32-j*.31
     for(let sign=-1;sign<=1;sign+=2)line(u-.41,-.14+sign*.39,u,-.14,.23,.094,j?ice:ink)
   }
 }
 // A three-quarter view of a record. The scratches reverse together
 // while the groove spacing stays constant.
 function vinyl(){
   const spin=sin(age*4.6)*1.83,h=.72+.54*spread
   for(let j=0;j<(full?3:2);j++){
     const r=h-j*.143
     for(let k=0;k<2;k++){
       let w=0
       for(let i=0;i<=19;i++){
         const u=i/19,d=spin+j*.19+k*PI+u*2.47
         const l=r*cos(d),m=r*sin(d)
         at(b,l,.33*m+.27*l,.86*m)
         const width=(j ? .042 : .112)*size*sin(u*PI)
         if(i)streak(a,b,w,width,ink,amp,amp,.22)
         w=width;a.copy(b)
       }
     }
   }
   for(let j=0;j<3;j++){
     const d=spin+2.62+.085*j
     at(a,(h-.28)*cos(d),(h-.28)*(.33*sin(d)+.27*cos(d)),.86*(h-.28)*sin(d))
     at(b,h*cos(d),h*(.33*sin(d)+.27*cos(d)),.86*h*sin(d))
     streak(a,b,.016*size,.041*size,j===1?white:ink,amp*.4,amp)
   }
 }
 // Giggs keeps the pressure low. A second pulse follows the first with
 // a small delay like the decay of a sub-bass note.
 function bass(){
   centre.y-=Math.min(centre.y-.11,.51*size)
   for(let j=0;j<(full?2:1);j++){
     const t=Math.max(0,age-.18*j),r=.43+1.22*t*(2-t)
     const strength=amp*(j?Math.min(.69,t*6):.88)
     for(let side=0;side<2;side++){
       let w=0
       for(let i=0;i<=22;i++){
         const u=i/22,d=PI*(side+u*.91-.45)
         at(b,r*cos(d),.125*j-.17*t,r*sin(d))
         const width=size*(j ? .042 : .083)*sin(PI*u)
         if(i)streak(a,b,w,width,ink,strength,strength,.28)
         a.copy(b);w=width
       }
       if(!j)flare(at(tip,(side?1:-1)*r,-.17*t,0),size*.092,ink,strength,.54)
     }
   }
 }
 // On the street, plant the downbeat at the feet. In a juggle the
 // compression front hangs below the contact and falls away with it.
 function stomp(){
   const floor=centre.y<2.2
   centre.y=floor ? .046 : centre.y-size*(.22+.62*spread)
   const r=.32+spread*1.05
   for(let i=0;i<8;i++){
     const d=i*turn/8+.21,dx=cos(d),dz=sin(d)
     const h=(i%2 ? .5 : .91)*(1-.51*age)*(floor?1:-1)
     at(a,r*dx,0,r*dz);at(b,(r+.24)*dx,h,(r+.24)*dz)
     streak(a,b,size*.125,0,orange,amp,amp*.25,-1)
     at(b,r*cos(d+.65),.016,r*sin(d+.65))
     streak(a,b,size*.072,size*.041,ink,amp,amp,-1)
     if(full&&floor){
       at(b,(r+.28)*dx-.14*dz,.021,(r+.28)*dz+.14*dx)
       at(tip,(r+.54)*dx,.024,(r+.54)*dz)
       streak(a,b,.061,.032,ink,amp,amp*.8)
       streak(b,tip,.032,0,ink,amp*.8,0)
     }
   }
 }
 // Cross-cut strokes snap high, then low. A glint marks the reversal.
 function flip(){
   for(let j=0;j<(full?2:1);j++){
     const sign=j?-1:1,rise=.81*sign
     const u=.56+spread*.87-j*.32
     at(a,u-1.77,-rise,.16);at(b,u-.33,.64*rise,.16);at(tip,u,rise,.16)
     streak(a,b,0,.123*size,ink,0,amp,.18)
     streak(b,tip,.123*size,0,ink,amp,amp,.18)
     line(u-.64,rise*.58,u-.37,rise,u*.1,.044,ink)
     line(u-.37,rise,u-.21,rise*.68,u*.1,.052,ink)
     flare(tip,.108*size,white,amp)
   }
 }
 // Three off-beat spikes on the same radio trace.
 function signal(){
   centre.y-=.145*size
   const cursor=.15+spread*1.09
   for(let j=0;j<3;j++){
     const u=cursor+(j-1)*.56,h=(j===1 ? .73 : .43)*(.8+.2*cos(age*12-j*2))
     const col=j===1?white:ink
     line(u-.28,0,u-.16,0,.21,.041)
     line(u-.16,0,u-.055,h,.21,.069)
     line(u-.055,h,u+.063,-h*.69,.21,.067)
     line(u+.063,-h*.69,u+.15,0,.21,.063)
     line(u+.15,0,u+.28,0,.21,.041)
     if(full)line(u-.15,h+.14,u+.044,h+.14,.21,.055,col)
   }
 }
 // Two pressure fronts travel along the line of the attack. The outer
 // one leads, opening a gap for the second echo as both rings expand.
 function echo(){
   for(let j=0;j<2;j++){
     const u=.26+spread*(j ? .62 : 1.49)-.28*j,r=.56+spread*.53-.15*j
     for(let k=0;k<2;k++){
       let w=0
       for(let i=0;i<=22;i++){
         const d=k*PI+(i/22-.45)*2.88
         const wave=cos(d)*r
         at(b,u+wave*.26,r*sin(d),wave)
         const width=(j ? .067 : .105)*size*sin(i/22*PI)
         if(i)streak(a,b,w,width,ink,amp,amp,.47)
         a.copy(b);w=width
       }
     }
     if(full)for(let sign=-1;sign<=1;sign+=2){
       at(a,u-.49,r*sign*.92,0);at(b,u,r*sign,0)
       streak(a,b,0,.052,ice,0,amp)
     }
   }
 }
 const motifs=[sprint,vinyl,bass,stomp,flip,signal,echo]
 return (o,point,dir,colour,t,alpha)=>{
   const id=o.a.id
   full=!!o.finish;age=t;spread=t*(2-t);ink=colour
   size=full?1:.55
   amp=alpha*(full ? .95 : .66)
   // Keep the bass and stomp level with the street on every route.
   const angle=id===2||id===3 ? 0 : o.finish==='launch' ? .94 : o.finish==='air' ? -1.04 : 0
   centre.copy(point)
   z.set(-dir.z,0,dir.x)
   x.copy(dir).multiplyScalar(cos(angle)).setY(sin(angle))
   y.crossVectors(z,x)
   motifs[id]()
 }
}
