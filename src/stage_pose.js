// Performance choreography uses the same IK poles as regular combat.
// Left/right grips are relative to the moving hip. Foot targets are floor
// coordinates, so a shoulder roll doesn't make the planted foot skate.
const {sin,cos,PI}=Math
function ease(t,a,b){
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return x*x*(3-2*x)
}
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))
function torso(p,hip,lean,turn,roll,dx=0,dz=0){
  p.hip=hip;p.lean=lean;p.turn=turn;p.roll=roll;p.dx=dx;p.dz=dz
  p.waist=.58*turn;p.tilt=0;p.nod=-.64*lean;p.look=0
}
function hands(p,x,y,z,r,h,d){
  p.gripL.set(p.dx+x,p.hip+y,p.dz+z)
  p.gripR.set(p.dx+r,p.hip+h,p.dz+d)
}
function plant(p,w,lead,back,angle=.56){
  p.posL.set(w,.10,lead);p.posR.set(-w,.10,-back)
  p.toeL.set(0,.16,0);p.toeR.set(0,-angle,0)
  p.kneeL.set(.37,.04,1);p.kneeR.set(-angle,.04,1)
  p.elbowL.set(.6,-.82,-.26);p.elbowR.set(-.6,-.82,-.26)
}

// After the score is called the last frame stays alive on the music clock.
// Main gesture and secondary motion are separate so a long hold won't loop
// the whole celebration, and the back beat can continue through a camera cut.
function victory(p){
  const {id,t,time}=p
  const set=ease(t,.1,.64),breath=sin(time*4.1)*.009
  switch(id){
    case 0:{ // Jay breaks the tape, sweeps both arms back, then salutes.
      const load=pulse(t,0,.24,.28,.55),drive=ease(t,.26,.65)
      const tap=pulse(t,.68,.79,.82,1),reach=ease(t,.52,.884)
      torso(p,.86-.14*load+.058*drive+breath,.23+.49*load-.31*drive,
        -.61-.32*load+.88*drive,-.12+.23*drive,.036,.06*load)
      plant(p,.227,.35-.19*drive,.3)
      p.posL.y+=.12*pulse(t,.23,.4,.42,.56)
      hands(p,.33+.08*load+.261*reach,.49-.44*load-.52*drive+.818*reach,.31-.61*load-.23*drive+.226*reach,
        -.28-.31*load+.038*drive,.46-.3*load+.391*drive+.038*tap,.38-.51*load-.08*drive)
      p.elbowR.set(-1,-.16,-.21)
      p.nod+=.12*tap
      break
    }
    case 1:{ // Ren cues one ear, then pulls a record back in a low stance.
      const loop=sin(time*10.7),scratch=sin(PI*4*t)*set+.23*loop
      const rock=cos(PI*3.8*t)
      torso(p,.84-.149*set+.025*scratch,.18+.21*set,-.38-.17*scratch,
        .08+.17*set,.11*set+.024*scratch,.06)
      plant(p,.28+.077*set,.279,.24)
      hands(p,.25-.24*set-.07*scratch,.48-.468*set+.044*rock,.4+.11*set+.178*scratch,
        -.29-.053*set,.45+.11*set,.26+.025*set)
      p.elbowR.set(-1,-.55,-.15)
      p.nod+=.13+.05*loop
      break
    }
    case 2:{ // Giggs folds one forearm over the other and gives a slow nod.
      const open=pulse(t,.025,.24,.31,.56),fold=ease(t,.295,.68)
      const lower=ease(t,.166,.51),nod=pulse(t,.62,.83,.86,1)
      torso(p,.897+.046*fold+breath,.095-.151*fold,-.48+.485*fold,-.033+.044*fold)
      plant(p,.237,.242-.135*lower,.234-.113*fold)
      p.posR.y+=.093*pulse(t,.27,.425,.45,.639)
      hands(p,.239+.164*open-.42*fold,.51+.067*open-.079*fold,.369+.11*open-.174*fold,
        -.231+.419*lower,.493-.238*lower,.331-.129*lower)
      p.elbowL.set(.85,-.84,.53);p.elbowR.set(-.78,-1,.51)
      p.nod+=.23*nod-.135*fold+.023*sin(time*5)
      break
    }
    case 3:{ // Big Narstie pounds his chest twice then throws his arms wide.
      const hit=pulse(t,.04,.17,.2,.33)+pulse(t,.32,.44,.46,.59)
      const roar=ease(t,.51,.83),sway=sin(time*8.1)*roar
      torso(p,.839-.074*hit+.063*roar+breath,.063+.2*hit-.239*roar,
        -.242+.184*set,.055*sway,0,-.07*roar)
      plant(p,.325,.246,.19)
      hands(p,.36-.217*hit+.462*roar,.413+.032*hit+.182*roar+.035*sway,.44-.346*roar,
        -.36+.217*hit-.462*roar,.413+.032*hit+.182*roar-.035*sway,.44-.346*roar)
      p.nod+=.09*hit-.262*roar+.033*sway
      break
    }
    case 4:{ // Blade checks his gold watch and gives the cuff a short tug.
      const wrist=ease(t,.05,.48),cuff=ease(t,.32,.67)
      const glance=pulse(t,.16,.44,.65,.96),pull=pulse(t,.61,.74,.76,.95)
      torso(p,.91+.024*wrist+breath,.137-.14*wrist,-.569+.302*set,
        -.03-.072*wrist,-.033*set)
      plant(p,.191,.265-.111*set,.19)
      hands(p,.224-.382*wrist+.065*pull,.29+.207*wrist+.05*glance,.36+.065*wrist,
        -.33+.362*cuff+.058*pull,.17+.133*cuff+.052*glance,.194+.216*cuff)
      p.elbowL.set(.91,-.56,.2);p.elbowR.set(-.674,-.89,.12)
      p.nod+=.54*glance-.086*set
      p.look-=.127*glance
      break
    }
    case 5:{ // Dizzee bounces on the double-time count, hand up like an aerial.
      const punch=ease(t,.25,.54),jump=pulse(t,.12,.33,.35,.58)
      const rock=sin(t*PI*5+.1)+.38*sin(time*14.24)
      torso(p,.892-.071*jump+.023*rock,.12-.064*set,-.594+.57*set,
        .147-.39*set+.047*rock,-.044,.044*jump)
      plant(p,.256,.185,.191)
      p.posR.y+=.257*jump
      p.toeR.x+=.53*jump
      hands(p,.312-.093*set,.368-.33*set,.41+.262*set,
        -.194-.263*jump-.165*punch,.415+.548*punch+.054*rock,.292-.213*punch)
      p.elbowR.set(-1,-.13,-.23)
      p.nod-=.12*set+.063*rock
      break
    }
    case 6:{ // D Double E touches his frames and drops the mic hand on the beat.
      const mic=pulse(t,.01,.21,.4,.73),drop=ease(t,.41,.72)
      const shades=ease(t,.28,.59),nod=pulse(t,.46,.66,.72,.92)
      torso(p,.889+breath+.036*set,.11-.161*set,-.52+.42*set,.07+.041*nod,.04*set)
      plant(p,.236,.285-.166*set,.235)
      hands(p,.219-.193*mic+.236*drop,.363+.226*mic-.414*drop,.378-.065*mic-.185*drop,
        -.348+.072*shades,.374+.368*shades-.035*nod,.212-.086*shades+.063*nod)
      p.elbowR.set(-1,-.26,-.051)
      p.nod+=.206*nod-.112*set
      break
    }
  }
  p.look-=.166*set
}

function set(v,x,y,z,k){
  v.x+=(x-v.x)*k;v.y+=(y-v.y)*k;v.z+=(z-v.z)*k
}

// The last accent has a longer follow-through so the KO can hold it.
// The preceding notes land on the exact contact times in the move score.
function rush(p,t,beats){
  const wind=pulse(t,.04,.62,1.02,1.37)
  const dash=pulse(t,1,1.2,1.29,1.41)
  const finish=pulse(t,1.81,1.95,2.077,2.425)
  const drive=wind*.42+dash*.76
  let left=0,right=0
  for(let i=0;i<beats.length;i++){
    const u=t-beats[i],span=p.id===1?.109:p.id===2||p.id===4?.13:.071
    const hit=pulse(u,-span,0,.012,span+.036)
    if(i%2)right+=hit
    else left+=hit
  }
  const swing=right-left
  switch(p.id){
    case 0:{ // Sprinter: hands swing out of the starting blocks, knee follows.
      const spring=pulse(t,1.71,1.814,1.828,1.943)
      torso(p,.88-.26*drive-.14*spring+.082*finish,.24+.56*drive+.157*spring-.31*finish,
        -.26+.64*swing-.5*finish,.117*drive+.13*swing,
        -.088*wind+.081*swing,.119*drive+.167*(left+right)+.177*finish)
      plant(p,.182,.32,.367)
      hands(p,.223-.12*left,.44-.47*drive+.089*finish,.468+.65*left-.12*right+.196*finish,
         -.209+.132*right,.5-.15*drive-.326*finish,.329+.787*right-.697*drive-.54*finish)
      p.posR.z-=.226*drive
      p.posL.y+=.096*drive
      set(p.posR,-.147,.784,.306,finish)
      p.kneeR.set(-.08,.887*finish,1)
      p.toeR.x+=.763*finish+.45*drive
      p.posL.y+=.11*finish
      p.toeL.x+=.43*finish
      break
    }
    case 1:{ // Alternating roundhouse, reverse heel, and a high right pivot.
      const kick=left-right+finish,coil=pulse(t,.64,1.06,1.145,1.41)
      const lateral=sin(PI*ease(t,1.186,1.49))
      torso(p,.81-.113*wind+.054*Math.abs(kick),.171+.214*coil-.563*Math.abs(kick),
        -.48-.57*wind+1.29*lateral+1.29*kick,-.314*kick+.112*wind,-.108*kick,.093*Math.abs(kick))
      plant(p,.259,.245,.29)
      p.waist=.76*p.turn+.46*kick
      hands(p,.427+.075*kick,.317+.237*wind+.244*kick,.249-.548*kick,
        -.457+.12*kick,.303-.208*kick,.177+.374*kick)
      set(p.posL,.024,1.37,1.04,right)
      set(p.posR,-.051,.93+.53*finish,1.059,left+finish)
      p.kneeL.set(.373,.941*right,1)
      p.kneeR.set(-.389,.976*(left+finish),1)
      p.toeR.set(.266*lateral+.39*(left+finish),-.55-.63*right,-.92*(left+finish))
      p.toeL.set(.431*right,.22+.73*(left+finish),.9*right)
      p.posR.y+=.4*lateral
      p.posL.y+=.165*coil
      break
    }
    case 2:{ // Compact slip under the guard; sweeping lead hook into rear hook.
      const shift=pulse(t,.84,1.21,1.29,1.51)-pulse(t,1.54,1.77,1.81,1.95)
      const pull=pulse(t,1.444,1.675,1.813,1.946)
      torso(p,.893-.188*drive-.107*pull,.082+.316*drive+.218*left+.271*finish,
        -.319-.756*left+.921*finish-.266*pull,-.287*shift+.116*left-.17*finish,
        -.14*shift,.053*drive+.187*left+.215*finish)
      plant(p,.256,.34,.39)
      hands(p,.188-.1*left+.24*shift+.126*finish,.462+.022*wind-.183*pull,.471+.583*left-.189*finish,
        -.165-.423*pull+.18*finish,.53-.112*wind-.26*pull,.333-.153*pull+.739*finish)
      p.elbowL.set(.947,-.303,.018)
      p.elbowR.set(-.96,-.217,-.175)
      p.posR.y+=.041*drive+.096*finish
      p.toeR.x+=.621*finish
      p.nod+=.198*shift
      break
    }
    case 3:{ // A single shoulder charge. Drive through the hips and brace.
      const brace=pulse(t,1.19,1.7,2.14,2.44),slam=pulse(t,1.604,1.95,2.07,2.427)
      const rock=sin(PI*3.4*t)*wind
      torso(p,.869-.199*drive-.163*brace+.133*slam,.108+.44*drive+.32*brace+.42*slam,
        -.332-.267*wind+1.173*brace+.12*slam,-.213*brace-.093*slam,
        -.09*drive+.089*slam,.068*drive+.127*brace+.258*slam)
      plant(p,.29,.367,.33)
      hands(p,.303+.257*wind,.364+.137*rock-.343*brace,.49-.26*wind-.758*brace,
        -.32+.285*brace,.368-.12*rock-.171*brace,.451-.172*wind+.139*brace)
      p.elbowR.set(-1,-.18,.19)
      p.nod-=.187*brace
      p.posL.z+=.136*slam
      p.posR.y+=.109*slam
      p.posR.z+=.157*brace
      p.toeR.x+=.44*brace
      break
    }
    case 4:{ // Side cuts on the triplet, then the heel slices upward.
      const weave=sin(3*PI*ease(t,.78,1.64))
      const chamber=pulse(t,1.62,1.795,1.83,1.953)
      torso(p,.854-.157*wind-.051*chamber,.195+.213*drive-.719*finish,
        -.343+.92*swing+.319*weave+1.437*finish,-.208*weave+.178*swing-.26*finish,
        -.157*weave+.058*swing,.193*(left+right)+.107*finish)
      plant(p,.262,.351,.325)
      hands(p,.242-.233*left+.142*finish,.356+.184*left+.062*right,.42+.699*left-.733*finish,
        -.267+.229*right-.156*finish,.44-.037*right-.237*finish,.454+.674*right-.091*left)
      set(p.posR,-.271,.774,.124,chamber)
      set(p.posR,-.029,1.55,.977,finish)
      p.waist+=.666*finish
      p.kneeR.set(-.37,chamber+.59*finish,1)
      p.toeR.set(.728*chamber-.318*finish,-.44,-.549*finish)
      p.toeL.y+=.714*finish
      break
    }
    case 5:{ // Six alternating punches, low-high on the double beat.
      const up=sin(PI*ease(t,1.424,1.829)),feint=sin(19.9*t)*wind
      const over=right+finish
      torso(p,.885-.153*drive-.091*up+.053*feint,.276+.319*drive+.086*up+.087*finish,
        -.124+.849*(over-left)-.36*feint,.192*(left-over)-.132*feint,
        .088*(over-left)+.095*feint,.082*drive+.133*(left+over)+.084*finish)
      plant(p,.201,.314,.296)
      hands(p,.223+.14*feint-.209*left,.46-.152*up,.617+.499*left-.102*over,
        -.271+.242*over,.396+.061*up+.168*finish,.416+.727*over-.192*drive)
      p.posL.y+=.138*left+.071*drive
      p.posR.y+=.091*over+.013*wind
      p.toeR.x+=.431*over
      p.elbowL.x+=.36
      break
    }
    case 6:{ // Call, answer, call, answer, then a straight push kick.
      const nod=sin(14.24*t)*wind,echo=pulse(t,1.52,1.59,1.61,1.674)
      const chamber=pulse(t,1.718,1.812,1.844,1.95)
      torso(p,.881-.115*drive+.055*nod,.104+.251*drive-.566*finish,
        -.371+.732*swing+.828*finish+.252*echo,.17*nod-.116*finish,
        .083*swing,.065*drive+.195*(left+right)+.147*finish)
      plant(p,.218,.288,.377)
      hands(p,.211-.166*left+.217*finish,.461-.105*nod+.172*finish,
        .46+.615*left-.19*echo-.548*finish,-.269+.241*right-.23*finish,
        .44+.074*nod-.214*finish,.409+.677*right-.08*drive)
      set(p.posR,-.176,.824,.273,chamber)
      set(p.posR,-.044,1.271,1.043,finish)
      p.kneeR.set(-.304,.935*chamber+.477*finish,1)
      p.toeR.set(.753*chamber-.407*finish,-.19,-.13*finish)
      p.toeL.y+=.36*finish
      p.waist+=.44*finish
      break
    }
  }
}

// Rising moves. The take-off is handled by the battle path and the joints
// respond to altitude, so the charge and the recovery also work on rooftops.
function lift(p,t){
  const gather=pulse(t,.025,.65,.89,1.435)
  const hit=pulse(t,1.73,1.95,2.12,2.418)
  switch(p.id){
    case 0:{ // Air Current: both arms scoop past the knees and lift in sequence.
      const squat=pulse(t,.39,1.12,1.28,1.76)
      const left=ease(t,1.145,1.59),right=ease(t,1.422,1.95)
      const rise=.5*(left+right)
      torso(p,.87-.224*squat+.069*rise,.15+.409*squat-.437*rise,
        -.409+.346*rise,.201*(left-right),0,.118*squat)
      plant(p,.253,.291,.259)
      hands(p,.273+.29*gather,.276-.436*squat+.709*left,.387+.312*sin(PI*left)-.286*left,
        -.26-.291*gather,.285-.461*squat+.683*right,.346+.351*sin(PI*right)-.381*right)
      p.toeL.x=.33*rise;p.toeR.x=.431*rise
      p.posR.y+=.12*hit
      p.nod-=.24*rise
      break
    }
    case 1:{ // Rewind: reach for a deck, wrench it back and reverse the sweep.
      const pull=pulse(t,.783,1.249,1.31,1.62)
      const spin=ease(t,1.29,1.971),sweep=sin(PI*spin),lift=ease(t,1.52,1.982)
      torso(p,.823-.129*gather+.095*lift,.158+.257*gather-.19*pull-.26*lift,
        -.3-.582*gather+1.022*pull-.92*spin,-.237*pull+.291*spin,
        .095*gather-.081*pull,.059*gather-.078*pull)
      plant(p,.291,.253,.21)
      hands(p,.231+.303*pull+.349*sweep+.284*lift,.39-.356*gather+.406*lift,
        .41+.371*gather-.64*pull-.039*lift,
        -.268-.135*gather-.443*sweep-.344*lift,.475+.181*gather-.383*lift,
        .256-.161*gather+.137*pull-.31*lift)
      p.toeR.y+=.96*spin
      p.toeR.x+=.43*spin
      p.posR.y+=.122*sweep
      p.waist-=.421*spin
      p.nod-=.18*lift
      break
    }
    case 2:{ // Tower Block: hang the overhand above the head until the drop.
      const up=pulse(t,.19,.958,1.528,1.91),arc=pulse(t,1.434,1.714,1.758,1.951)
      const drop=ease(t,1.57,1.943)
      torso(p,.906+.027*up-.223*drop,.077-.288*up+.568*drop,
        -.418-.293*up+1.08*drop,.026-.16*up-.151*drop,.02,.176*drop)
      plant(p,.252,.32,.273)
      hands(p,.341+.085*up,.43-.245*drop,.357+.082*up-.48*drop,
        -.192-.146*up+.15*drop,.385+.639*up+.073*arc-.373*drop,
        .298-.397*up+.351*arc+.541*drop)
      p.elbowR.set(-1,-.21,-.12)
      p.nod+=.124*up-.119*drop
      p.toeR.x+=.417*drop
      break
    }
    case 3:{ // Bass Drop: double hammer. Rebound from the first floor hit.
      const up=pulse(t,.16,.852,1.064,1.485)
      const arc=pulse(t,1,1.27,1.307,1.535)
      const slam=pulse(t,1.23,1.52,1.557,1.776)+pulse(t,1.762,1.95,2.071,2.36)
      const rebound=pulse(t,1.553,1.742,1.765,1.933)
      torso(p,.875+.039*up-.382*slam,.163-.469*up+.953*slam,
        -.175+.175*(up+slam),.069*rebound,0,.045*slam)
      plant(p,.339,.305,.217)
      const width=.324-.159*up+.102*arc-.08*slam
      const y=.342+.641*up-.728*slam+.159*rebound
      const z=.428-.52*up+.373*arc+.289*slam
      hands(p,width,y,z,-width,y,z)
      p.elbowL.set(.97,-.25,-.32);p.elbowR.set(-.97,-.25,-.32)
      p.nod+=.207*slam-.094*up
      p.kneeL.x=.91;p.kneeR.x=-1
      break
    }
    case 4:{ // Prism Lift a low diagonal cut opens a staircase of prisms.
      const cut=pulse(t,.71,1.31,1.405,1.728)
      const rise=ease(t,1.285,1.973),arc=sin(PI*rise)
      const ticks=sin(PI*4*rise)*arc
      torso(p,.892-.168*cut+.054*rise,.132+.347*cut-.322*rise,
        -.533-.509*cut+1.415*rise,.157*cut-.232*rise,-.08*cut+.073*rise,.169*arc)
      plant(p,.229,.301,.248)
      hands(p,.181+.082*cut+.171*rise,.476-.114*rise,.418+.106*cut-.457*rise,
        -.12+.309*cut-.219*rise,.428-.435*cut+.593*rise+.061*ticks,
        .317+.302*cut+.432*arc-.104*rise)
      p.posR.y+=.168*rise;p.toeR.x=.57*rise
      p.elbowR.set(-.75,-.47,-.304)
      p.nod-=.24*rise
      break
    }
    case 5:{ // Siren Rise: throw one arm up, circle it, then punch through.
      const up=ease(t,.147,1.023),spin=PI*4*ease(t,.62,1.991)
      const x=cos(spin)*up,z=sin(spin)*up
      torso(p,.864+.036*x+.074*hit,.178-.144*up+.091*z,
        -.39+.36*z,.103+.17*x-.272*hit,-.071*x,.134*hit)
      plant(p,.243,.241,.317)
      hands(p,.214-.064*z,.37-.195*up+.062*x,.388+.17*z,
        -.321-.292*x+.256*hit,.471+.373*up+.139*hit,.263-.251*up+.37*z+.338*hit)
      p.elbowR.set(-1,-.15,-.213)
      p.posL.y+=.094*Math.max(0,-x)
      p.posR.y+=.104*Math.max(0,x)
      p.nod-=.154*hit
      break
    }
    case 6:{ // Wheel Up: wind a record backwards, then push the rings up.
      const spin=PI*2*ease(t,.094,1.128)
      const pull=pulse(t,.814,1.255,1.32,1.694)
      const lift=ease(t,1.312,1.958),arc=sin(PI*lift)
      const stutter=sin(6*PI*lift)*arc
      torso(p,.879-.16*pull+.039*lift,.185+.251*gather-.377*lift,
        -.438+.155*sin(spin)+.435*pull-.517*lift,-.12*pull+.227*lift,
        .067*gather,.138*arc)
      plant(p,.213,.289,.246)
      hands(p,.215+.308*gather*cos(spin)-.106*lift,
        .324-.242*gather+.69*lift+.046*stutter,
        .573-.183*gather*sin(spin)-.371*pull+.311*arc-.216*lift,
        -.239-.227*pull-.101*lift,.52-.337*lift,.3+.042*gather-.381*lift)
      p.nod+=.17*gather-.25*lift;p.toeR.x=.454*lift
      break
    }
  }
}

// Ranged choreography starts the throw before the damage beat. Projectiles
// sample the actual hand positions as the casting motion plays.
function signature(p,t,beats){
  const wind=pulse(t,.06,.632,.84,1.187)
  const fire=ease(t,.882,1.228),end=pulse(t,1.72,1.95,2.09,2.41)
  switch(p.id){
    case 0:{ // Pulse Rail: cross the wrists, then fire each rail independently.
      const left=ease(t,.84,1.184),right=ease(t,1.03,1.398)
      const snap=pulse(t,1.158,1.207,1.244,1.415)-pulse(t,1.32,1.407,1.492,1.674)
      const arc=sin(PI*ease(t,.762,1.385))
      torso(p,.879-.133*wind-.047*fire,.224-.282*wind+.136*fire-.231*end,
        -.371-.214*wind+.379*right,.11*snap,0,-.088*wind+.107*right)
      plant(p,.243,.344,.325)
      hands(p,.211-.415*wind+.327*arc,.44+.166*wind+.113*left,
        .442+.216*left-.131*snap+.124*end,
        -.213+.413*wind-.354*arc,.462-.176*wind-.174*right,
        .345+.369*right+.127*snap+.115*end)
      p.elbowL.set(.95,-.29,.19);p.elbowR.set(-.98,-.295,.183)
      p.toeR.x+=.43*right
      break
    }
    case 1:{ // Vinyl Vortex: one hand scratches while the other throws.
      let l=0,r=0
      for(let j=0;j<=beats.length;j++){
        const v=t-((beats[j]??1.95)-.27)
        const flick=pulse(v,-.142,0,.056,.247)
        if(j%2)l+=flick
        else r+=flick
      }
      const wave=sin(16*t)*wind
      torso(p,.843-.131*wind-.078*l+.051*r,.187+.2*wind-.292*end,
        -.23+.881*(r-l)-.578*wind,.216*(l-r)+.104*wave,
        .085*(r-l),.127*(r+l))
      plant(p,.304,.299,.255)
      hands(p,.381+.134*wave-.258*l+.268*end,.35-.264*wind+.169*l+.314*end,
        .404+.113*wave+.573*l-.439*end,
        -.406+.127*wind+.263*r-.292*end,.31+.355*wind+.142*r+.199*end,
        .239-.148*wind+.682*r-.125*end)
      p.toeL.y+=.41*r;p.toeR.y-=.47*l
      p.posL.y+=.091*r;p.posR.y+=.073*l
      break
    }
    case 2:{ // Landlord: hold the folded guard for both downbeats.
      const fold=ease(t,.16,.638)
      const heel=pulse(t,.52,.951,1,1.15)
      const stomp=pulse(t,1.018,1.15,1.184,1.32)+pulse(t,1.33,1.479,1.51,1.697)
      const second=pulse(t,1.16,1.334,1.366,1.476)
      torso(p,.918-.092*stomp+.022*heel,.062-.144*fold+.187*stomp,
        -.447+.446*fold,.04-.134*heel+.049*second,
        .119*heel-.084*second,.051*stomp)
      plant(p,.223,.239,.261)
      hands(p,.206-.4*fold,.485-.05*fold,.384-.177*fold+.083*stomp,
        -.222+.404*fold,.316-.053*fold,.341-.125*fold+.092*stomp)
      p.elbowL.set(.85,-.84,.51);p.elbowR.set(-.79,-.95,.53)
      p.posR.y+=.603*heel;p.posR.z+=.533*heel+.351*fire
      p.posL.y+=.316*second;p.posL.z+=.147*second
      p.toeR.x+=.435*heel;p.toeL.x+=.359*second
      p.kneeR.set(-.46,.863*heel,1)
      p.nod+=.132*stomp-.123*end
      break
    }
    case 3:{ // End Reload in close with a left, a right, a lift and a slam.
      if(p.special.quake){
        const load=pulse(t,.06,.67,.84,1.132),left=pulse(t,.84,1.13,1.18,1.36)
        const right=pulse(t,1.166,1.391,1.43,1.58),rise=pulse(t,1.42,1.648,1.702,1.847)
        const lift=pulse(t,1.625,1.8,1.836,1.95),drop=pulse(t,1.819,1.95,2.05,2.49)
        torso(p,.896-.23*load+.12*rise-.274*drop,.17+.19*load+.21*(left+right)-.284*lift+.61*drop,
          -.44-.46*load-.47*left+1.31*right-.44*rise+.38*(lift+drop),
          -.145*left+.156*right-.26*rise,0,.24*(left+right)+.191*rise+.258*drop)
        plant(p,.361,.3+.145*left,.289+.12*drop)
        hands(p,.287+.24*load-.22*(left+rise)-.163*(lift+drop),.485+.184*left+.227*rise+.924*lift-.542*drop,
          .371-.278*load+.594*left+.51*rise-.246*lift+.5*drop,
          -.298-.28*load+.23*right+.169*(lift+drop),.465+.104*right+.94*lift-.52*drop,
          .363-.26*load+.626*right-.249*lift+.484*drop)
        p.elbowL.set(.91,-.93+lift,-.206);p.elbowR.set(-.91,-.93+lift,-.206)
        p.toeR.x=.48*right;p.posR.y+=.095*right
        break
      }
      // BDL Quake: chest thump, wide arms, three claps into the stacks.
      const thump=pulse(t,.19,.417,.473,.639),swell=ease(t,.483,.881)
      const clap=pulse(t,.937,1.15,1.176,1.278)+pulse(t,1.283,1.422,1.449,1.574)
         +pulse(t,1.574,1.691,1.818,2.156)
      torso(p,.853-.099*thump-.081*clap,.072+.183*thump-.206*swell+.386*clap,
        -.183+.182*swell,.074*thump,0,.057*clap)
      plant(p,.317,.293,.21)
      const width=.367-.226*thump+.483*swell-.759*clap
      const y=.403+.076*swell-.051*clap
      const z=.483-.443*swell+.701*clap+.223*sin(PI*clap)
      hands(p,width,y,z,-width,y,z)
      p.elbowL.x=.98;p.elbowR.x=-.98
      p.nod+=.142*thump-.171*swell+.064*clap
      break
    }
    case 4:{ // Paper Storm: count off each triplet, then flick the notes out.
      const count=sin(t*18)*wind
      const flick=pulse(t,.855,1.129,1.25,1.575)
      const cut=pulse(t,1.246,1.574,1.66,1.932)
      const fan=ease(t,1.572,1.929)
      torso(p,.877-.079*flick+.062*fan,.163+.119*cut-.234*fan,
        -.46-.477*flick+.967*cut+.296*fan,.093*count+.113*flick-.19*cut,
        .074*flick-.058*cut,.125*(flick+cut))
      plant(p,.234,.287,.283)
      hands(p,.202-.34*wind-.249*flick+.464*fan,.329+.013*count+.367*flick+.448*fan,
        .426+.485*flick-.13*cut-.211*fan,
        -.291+.311*wind+.107*count+.452*cut-.287*fan,.472-.256*cut-.332*fan,
        .354+.508*cut-.14*flick+.041*fan)
      p.elbowL.set(.944,-.342,.063);p.elbowR.set(-1,-.143,.104)
      p.nod+=.247*wind-.119*fan
      p.toeR.x+=.411*cut
      break
    }
    case 5:{ // Radio Riot: one ear on the signal, the other arm transmits.
      const tune=ease(t,.148,.607),shake=sin(t*31.42)*fire
      const high=pulse(t,.352,.806,.864,1.206)
      torso(p,.882-.121*wind+.029*shake,.186-.205*high+.161*fire-.22*end,
        -.371+.966*fire,.117*high-.163*fire+.036*shake,.068*wind,.146*fire)
      plant(p,.259,.333,.267)
      hands(p,.295-.056*tune+.122*fire,.441+.211*tune,.415-.238*tune,
        -.227-.22*high+.199*fire,.389+.504*high+.079*fire+.089*shake,
        .314-.335*high+.703*fire+.064*shake)
      p.elbowL.set(1,-.213,-.37)
      p.elbowR.set(-.87,-.348,-.271)
      p.nod+=.121*shake-.082*high
      p.toeR.x+=.36*fire
      break
    }
  }
}

// Fold the trailing leg on aerial casts and drive it back during the ascent.
// Extra height is additive to keep the authored heel and knee strikes intact.
function airborne(p,t,k,rising){
  const lift=rising?pulse(t,2.062,2.23,2.373,2.584):0
  const lead=(p.id===1||p.id===3||p.id===4)?-1:1
  const sway=sin(t*7+p.id)
  const tuck=.318+.055*sway
  p.hip+=.049*k*sway
  p.tilt+=.143*k
  for(const side of [1,-1]){
    const foot=side>0?p.posL:p.posR,toe=side>0?p.toeL:p.toeR
    const knee=side>0?p.kneeL:p.kneeR
    const free=k*(1-ease(foot.y,.102,.914))
    const front=side===lead
    foot.y+=free*(front?.067+tuck:.201-.044*sway)
    foot.z-=free*(front?.062+.639*lift:.157+.094*lift)
    set(toe,front?.376+.52*lift:.75,side*.206,0,free)
    knee.y+=free*(front?.638:.136)
  }
  p.lean+=.345*lift*k
  p.nod-=.248*lift*k
}

function recover(p,w,air){
  p.hip+=(.912-p.hip)*w;p.turn+=(-.635-p.turn)*w;p.waist+=(-.49-p.waist)*w
  p.lean+=(.138-p.lean)*w;p.nod+=(.048-p.nod)*w
  p.roll*=1-w;p.dx*=1-w;p.dz*=1-w;p.look*=1-w
  set(p.gripL,.153,1.432,.491,w);set(p.gripR,-.144,1.431,.312,w)
  set(p.posL,.21,.1+.371*air,.338,w)
  set(p.posR,-.24,.1+.18*air,-.308-.129*air,w)
  set(p.toeL,.411*air,.06,0,w);set(p.toeR,.636*air,-.72,0,w)
}

export function stagePose(p){
  const s=p.special
  if(p.action==='win'){
    victory(p)
    if(p.root.position.y>.02)airborne(p,p.t,ease(p.root.position.y,.02,.65),false)
    return
  }
  if(!s||s.type==='sonic')return
  const t=s.t,beats=s.move?.beats||[]
  if(s.type==='rush')rush(p,t,beats)
  else if(s.type==='fall')lift(p,t)
  else if(s.type==='crossfire')signature(p,t,beats)
  else return
  const air=ease(p.root.position.y,.02,.65)
  if(air)airborne(p,t,air,s.type==='fall')
  if(t>2.19)recover(p,ease(t,2.19,2.645),air)
}
