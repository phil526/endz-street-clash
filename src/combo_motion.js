// Choreography on top of the basic strike arcs. The fighter's true contact
// frame is the downbeat, even for a fast link or during the slow-motion KO.
// Keep the primary fist / heel on target and put the character in the
// counterbalance, footwork, wind-up, choice of height and follow-through.

// Jay runs through his punches, pumping the other arm straight back. Switch
// the leading knee between beats, then open the stride in a flying split.
function jay(p,b,{at,fromShoulder}){
  const {hit,prep,drive,release,air,end}=b
  const left=p.action==='punch',sign=left ? 1 : -1
  p.dz+=.082*drive-.066*prep
  p.lean+=.21*drive-.12*release;p.nod-=.18*drive
  p.hip-=.091*prep+.051*release
  const fold=Math.sin(Math.PI*p.t)
  if(air&&p.action!=='kick'){
    at(p.kneeL,.45,.8,1,fold)
    at(p.kneeR,-.43,.7,1,fold)
  }
  if(p.variant==='spin'){
    p.lean-=.32*hit;p.roll+=.47*hit
    at(p.posL,.391,.72,-.565,drive)
    at(p.toeL,.89,.53,.22,drive)
    p.gripL.y+=.23*drive;p.gripR.y-=.31*drive
  }else if(p.action==='kick'){
    // Short skip into a straight kick, knee carried high on recovery.
    fromShoulder(p,p.gripL,1,.014,.182,.445,drive)
    fromShoulder(p,p.gripR,-1,-.17,-.26,-.473,drive)
    if(p.variant)at(p.kneeR,-.76,.276,1,fold)
    p.gripR.y-=1.48*drive*(1-drive)
    p.posR.y+=.09*prep+.102*release
    p.posR.z+=.066*hit;p.posL.z-=.34*air*hit
    if(end==='launch'){
      p.hip+=.149*drive;p.posL.y+=.205*drive
      p.posR.x+=.229*release
      p.lean-=.27*hit;p.nod+=.205*hit
      p.gripL.y+=.24*hit;p.toeL.x+=.55*drive
    }
  }else{
    const hammer=end==='air',lunge=end==='ground'
    const arm=left ? p.gripR : p.gripL
    fromShoulder(p,arm,-sign,-sign*.19,-.222,-.465,drive)
    // Drop the free hand below the shoulder as the arm swings back.
    arm.y-=1.63*drive*(1-drive)+.227*prep
    at(left ? p.elbowR : p.elbowL,-sign*.64,.097,-.98,drive)
    p.hip-=(lunge ? .16 : .072)*hit
    p.roll+=sign*.16*drive
    if(air){
      at(p.posL,.18,hammer ? .61 : .36,hammer ? .403 : -.33,drive)
      at(p.posR,-.201,hammer ? .591 : .48,hammer ? -.547 : .249,drive)
      p.tilt+=.29*release
    }else{
      p.posL.z+=.181*drive;p.posL.y+=.102*prep
      p.posR.z-=.091*hit;p.posR.y+=.107*hit;p.toeR.x+=.386*hit
    }
    if(end==='remix'){
      // Throw the last jab off the front foot in a full running bound.
      p.hip+=.212*drive;p.dz+=.103*hit;p.lean+=.172*hit
      p.gripL.y+=.169*hit;p.gripL.z+=.137*hit
      at(p.posL,.188,.622,-.397,drive)
      at(p.posR,-.204,.459,.253,drive)
    }
    if(lunge){p.gripR.y-=.244*hit;p.gripR.z+=.138*hit}
    if(hammer){p.lean+=.36*release;p.gripR.y-=.128*hit}
  }
  // Brake the sprint on four, then bound off the rear foot on five.
  if(b.pickup){
    const bound=b.step===5
    p.hip+=(bound ? .132 : -.105)*drive
    p.lean+=(bound ? -.133 : .149)*hit
    p.roll+=(bound ? -.22 : .18)*drive
    b.tip.y+=(bound ? .156 : -.141)*hit
    if(!b.kick)b.tip.z+=.151*hit
    if(bound){
      at(p.posL,.23,.465,-.354,drive)
      p.toeL.x+=.674*drive
      if(!b.kick)at(p.posR,-.23,.387,.339,drive)
    }else{
      p.posL.z+=.24*drive
      p.posL.x+=.196*drive
      if(!b.kick)p.posR.z-=.186*drive
    }
  }
}

// Ren revolves around a planted foot like a record. Lower the first sweep,
// reverse the hand arc like a scratch, and tip sideways into the air cut.
function ren(p,b,{at,fromShoulder}){
  const {hit,prep,drive,release,air,end}=b
  if(p.variant==='spin'){
    // Orbit both hands with the pivot, one up and one skimming the floor.
    p.hip-=(.264-.224*air)*drive
    p.roll-=(.39+.3*air)*hit
    p.lean-=.308*drive;p.nod+=.174*drive
    p.gripL.y-=.623*drive;p.gripR.y+=.367*drive
    if(end==='remix'){
      // Cut across the top of the guard on the second revolution.
      p.hip+=.3*drive;p.posR.y+=.203*hit
      p.lean-=.296*drive;p.gripR.y-=.571*drive
      p.posL.y+=.111*drive
    }else p.posR.y+=(air ? .145 : -.343)*hit
    p.posL.z-=.353*hit*air;p.posL.y+=.192*hit*air
    p.kneeL.x+=.321*drive
  }else if(p.action==='kick'){
    p.dz+=.096*hit;p.roll+=.637*drive
    p.lean-=.31*hit;p.nod+=.215*hit
    fromShoulder(p,p.gripR,-1,-.457,-.259,-.108,drive)
    fromShoulder(p,p.gripL,1,.204,.342,.124,drive)
    if(end==='air'){
      at(p.posL,.538,.521,-.391,drive)
      p.roll+=.441*drive;p.tilt+=.52*release
      p.gripL.z-=.373*drive
    }else{
      if(end==='launch'){
        p.roll-=.524*drive
        p.gripR.y+=.444*drive
        p.gripL.z+=.312*drive
        p.posL.y+=.272*hit
        p.hip+=.165*hit
      }
      p.posL.x-=.102*hit;p.posR.x+=.213*release
      p.gripL.y+=.2*release
    }
  }else{
    const lead=p.action==='punch',s=lead ? 1 : -1
    const scratch=lead ? p.gripL : p.gripR
    p.hip-=(air ? .031 : .163)*drive
    p.turn-=s*(.253*drive-.716*release)
    p.roll+=s*(.317*drive-.408*release)
    p.dz+=.085*hit
    scratch.x+=s*(.327*prep-.342*release)
    scratch.y+=.08*prep-.093*hit
    fromShoulder(p,lead ? p.gripR : p.gripL,-s,-s*.472,.049,-.21,drive)
    if(air){
      at(p.posL,.531,.69,end ? -.346 : .31,drive)
      at(p.posR,-.541,.38,end ? .128 : -.341,drive)
      p.tilt-=.42*drive
    }else{
      p.posL.x+=.18*drive;p.posR.z-=.102*drive
      p.toeL.y+=.279*drive
    }
  }
  // Scratch outwards with one shoulder and rewind with the other.
  if(b.pickup){
    const orbit=b.step===4 ? 1 : -1
    p.roll+=orbit*(.414*hit-.237*release)
    p.turn-=orbit*(.38*prep-.28*release)
    p.hip+=orbit*.098*drive
    p.gripR.y+=orbit*.32*drive
    if(b.kick){
      p.gripL.y-=orbit*.325*drive
      p.posR.y-=orbit*.127*hit
      p.dz+=.121*hit
      p.posR.x-=.42*release
    }else{
      p.gripL.x+=orbit*.251*release
      p.posR.z+=orbit*.228*drive
    }
    p.posL.x+=orbit*.191*drive
    p.toeL.y+=orbit*.747*drive
  }
}

// Giggs stays tall on the first beat, sinks on the second and commits his
// shoulders on the bass hit. Keep the off hand at his jaw throughout.
function giggs(p,b,{at,fromShoulder}){
  const {hit,prep,drive,release,air,end,step}=b
  const lead=p.action==='punch',s=lead ? 1 : -1
  p.nod+=.106*prep+.147*release
  p.hip-=.083*prep
  p.waist+=.198*prep-.213*release
  if(end==='air'){
    // Both arms row back as he drops his heel below his hips.
    p.lean-=.265*drive;p.nod+=.193*drive
    for(const d of [1,-1])fromShoulder(p,d>0 ? p.gripL : p.gripR,d,d*.17,-.342,-.138,drive)
    at(p.posL,.318,.8,.317,drive)
    p.posR.y-=.234*release;p.tilt+=.199*release
    return
  }
  if(p.action==='kick'){
    // The half-time stamp lands under the two raised fists.
    p.posR.y-=.493*hit;p.toeR.x-=.769*hit
    p.lean+=.294*hit;p.dz+=.075*drive
    fromShoulder(p,p.gripR,-1,-.122,.073,.336,drive)
  }else if(end==='launch'){
    p.hip-=.078*prep;p.hip+=.071*hit
    p.dz+=.093*hit;p.lean+=.22*hit-.176*release
    at(p.gripR,-.326,1.017,.16,prep)
    at(p.gripR,.018,1.578,1.049,hit)
    at(p.gripR,.133,2.024,.61,release)
    p.posR.z+=.184*drive;p.posR.y+=.102*drive
  }else if(end==='ground'){
    // Overhand finish. The shoulder and elbow crest before the knuckles.
    p.hip-=.15*release;p.roll-=.167*drive
    p.lean+=.225*release;p.turn+=.333*hit
    p.gripR.y+=.32*prep-.107*hit-.361*release
    p.gripR.z+=.11*hit;p.elbowR.y+=.525*drive
    p.posL.z+=.136*drive
  }else if(end==='remix'){
    p.roll+=.274*release;p.hip-=.201*release
    p.dz+=.122*drive;p.lean+=.23*release
    p.gripR.x+=.11*release;p.gripR.y-=.16*hit
  }else if(end==='alt'){
    p.turn+=.372*hit;p.dz+=.14*hit
    p.lean+=.218*hit;p.gripR.y-=.19*hit
  }else if(step===1){
    p.hip+=.075*drive;p.lean-=.224*drive;p.nod+=.109*drive
    p.gripL.y+=.125*hit;p.dz+=.064*drive
  }else{
    p.hip-=.159*drive;p.dz+=.056*hit
    p.gripR.y-=.28*hit;p.roll+=.181*drive
  }
  fromShoulder(p,lead ? p.gripR : p.gripL,-s,-s*.101,.151,.32,drive)
  if(air){
    if(!end&&p.variant==='hook')p.gripL.x+=.071*drive
    at(p.posL,.253,.53,.261,drive)
    if(!b.kick)at(p.posR,-.232,.273,-.433,drive)
  }else{
    p.posL.x+=.077*drive;p.posR.x-=.064*drive
    p.toeL.y+=.21*drive
  }
  // Delay the shoulder on the fourth beat. The fifth rises out of the slip.
  if(b.pickup){
    const rise=step===5
    p.roll+=s*(rise ? .235 : -.214)*drive
    p.nod+=(rise ? -.153 : .138)*drive
    p.hip+=(rise ? .152 : -.065)*drive
    p.lean+=(rise ? -.124 : .16)*hit
    p.dz+=.088*hit
    b.tip.y+=(rise ? .341 : -.117)*hit
    b.tip.z+=.112*hit
    if(rise){
      p.posL.z+=.176*drive
      if(!b.kick){p.posR.z+=.24*drive;p.posR.y+=.143*drive}
    }else{
      p.posL.x+=.19*drive
      p.posL.z-=.145*drive
    }
  }
}

// Big Narstie works in twos. Wide wind-up to a two-fisted scoop, a clap,
// or a heavy heel drop with the second foot following a fraction later.
function narstie(p,b,{at,fromShoulder}){
  const {hit,prep,drive,release,air,end}=b
  p.hip-=.108*prep+.085*release
  p.lean+=.14*prep;p.dz+=.062*hit
  if(!b.kick&&end!=='launch'&&end!=='alt'){
    // The punch opener is the short pickup, the cross a whole-body shove.
    const lead=p.action==='punch'
    p.hip-=.09*drive;p.lean+=(lead ? .048 : .19)*hit
    p.turn+=(lead ? -.051 : .271)*drive
    p.posL.x+=.106*drive;p.posL.z+=.148*drive
    if(lead){
      p.gripL.y-=.18*hit
      fromShoulder(p,p.gripR,-1,-.229,.05,.309,drive)
    }else{
      p.dz+=.109*hit;p.posR.y+=.114*drive
      p.gripR.z+=.172*hit;p.gripR.y-=.086*hit
      fromShoulder(p,p.gripL,1,.432,.182,-.07,drive)
    }
  }else if(end==='launch'||end==='alt'){
    const up=end==='launch'
    p.turn*=1-.81*drive;p.waist*=1-.65*drive
    p.roll*=1-.833*drive
    p.dz+=.097*drive;p.lean+=.134*hit
    for(const s of [1,-1]){
      const hand=s>0 ? p.gripL : p.gripR
      at(hand,.693*s,up ? .79 : 1.401,.218,prep)
      at(hand,.162*s,up ? 1.527 : 1.292,1.017,hit)
      at(hand,.308*s,up ? 1.98 : 1.095,up ? .451 : .693,release)
      at(s>0 ? p.elbowL : p.elbowR,s,up ? -.638 : .126,-.4,drive)
    }
    p.posL.x+=.091*drive;p.posR.x-=.085*drive
    p.posL.z+=.118*drive;p.posR.z+=.132*drive
    if(!up){p.posL.y+=.272*drive;p.posR.y+=.149*drive}
  }else if(end==='ground'){
    p.hip-=.158*drive;p.lean+=.212*hit
    p.roll-=.29*drive;p.posR.y-=.265*hit
    p.gripR.y+=.324*drive;p.gripL.y+=.18*drive
    p.toeR.x-=.63*hit
  }else{
    const drop=end==='air'
    if(p.variant!=='spin'){
      p.turn*=1-.535*drive;p.waist*=1-.39*drive
    }
    p.hip+=.145*drive*air
    p.posR.y-=(drop ? .374 : .46)*hit
    p.posR.z+=.155*hit
    p.toeR.x-=.68*hit
    for(const s of [1,-1]){
      fromShoulder(p,s>0 ? p.gripL : p.gripR,s,.292*s,drop ? .388 : .159,-.236,drive)
    }
    if(p.attack.remix&&p.variant==='flick'){
      // The follow-up of the double stamp rises into the shove.
      p.posR.y+=.37*hit;p.hip+=.119*drive
      p.gripL.z+=.342*hit;p.gripR.y+=.259*drive
    }
    if(drop){
      at(p.posL,.264,.874,.768,drive)
      at(p.posL,.215,.41,.661,release)
      p.posR.x-=.118*drive
      p.toeL.x-=.641*drive
    }else{
      p.posL.z+=.136*drive;p.posL.x+=.087*drive
    }
  }
  // Open the stance to take the weight, then throw both shoulders forward.
  if(b.pickup){
    const stomp=b.step===4
    p.roll+=(stomp ? -.283 : .255)*drive
    p.hip+=(stomp ? -.126 : .108)*drive
    b.tip.y+=(stomp ? -.112 : .256)*hit
    if(stomp){
      p.posL.x+=.166*drive
      if(!b.kick)p.posR.x-=.175*drive
      p.gripR.y+=.28*prep
    }else{
      p.dz+=.113*hit
      p.posL.y+=.169*drive
      p.toeL.x+=.262*drive
      p.gripL.z+=.182*drive
      p.gripR.z+=.182*drive
    }
  }
}

// Blade Brown marks each triplet with a different height and straight,
// clean lines: clipped shin kick, high turning kick, then a diagonal chop.
function blade(p,b,{at,fromShoulder}){
  const {hit,prep,drive,release,air,end,step}=b
  p.nod+=.15*hit;p.lean+=.098*drive
  p.dz+=.056*hit
  if(p.action==='punch'){
    p.hip-=.088*drive;p.gripL.y+=.107*hit
    p.dx-=.07*drive;p.gripL.x+=.226*release
    fromShoulder(p,p.gripR,-1,-.138,.18,.324,drive)
  }else if(!b.kick){
    const rising=end==='launch'
    p.turn+=.314*drive;p.waist+=.225*hit
    p.roll+=rising ? -.146*hit : .307*drive
    p.gripR.x+=-.182*prep+.206*release
    p.gripR.y+=rising ? .113*release : .177*hit
    fromShoulder(p,p.gripL,1,.09,-.092,.214,drive)
    p.posR.z+=.157*hit
    p.posL.z+=.116*drive
    p.posL.y+=(rising ? .089 : .052)*hit
    if(air)at(p.kneeL,.55,.81,1,drive)
  }else{
    const low=step===1,turn=p.variant==='spin'
    p.posR.y+=(low ? -.48 : turn ? .128 : end ? .018 : .192)*hit
    p.lean+=(low ? .17 : -.18)*hit
    p.roll+=(low ? .258 : -.17)*drive
    p.hip-=.085*prep
    if(p.variant==='axe')at(p.kneeR,.63,.21,1,prep)
    else p.posR.x-=.189*prep
    if(turn){
      p.gripL.y-=.36*drive;p.gripR.y+=.218*drive
      p.posL.x-=.096*drive
      if(end==='remix'){
        p.hip-=.224*drive;p.posR.y-=.517*hit
        p.roll+=.455*drive;p.gripL.y+=.404*drive
      }
    }else{
      // Fold one fist back to the collar and counter with a low sweep.
      fromShoulder(p,p.gripR,-1,.059,.137,.287,drive)
      if(end!=='air')fromShoulder(p,p.gripL,1,.111,-.312,-.23,drive)
      p.gripL.x+=.153*release
      if(end==='ground'){p.posR.x+=.323*release;p.dz+=.106*release}
      if(air){
        at(p.posL,.287,.291,-.624,drive)
        p.toeL.x+=.494*drive
      }
    }
  }
  // Second triplet: cut across the centre, then snap back on a diagonal.
  if(b.pickup){
    const cut=step===4 ? 1 : -1
    p.turn+=cut*(.24*prep-.262*release)
    p.roll-=cut*.298*drive
    p.dx+=cut*.093*hit
    b.tip.x+=cut*(.163*prep-.17*release)
    b.tip.y+=(step===4 ? -.247 : .053)*hit
    if(b.kick&&step===5)p.dz+=.123*hit
    if(!b.kick){
      p.gripR.x-=.145*drive
      p.gripL.x+=.336*prep
    }
    p.posL.x+=cut*.164*drive
    p.toeL.y-=cut*.603*drive
    if(b.kick){
      p.gripL.y+=cut*.138*drive-.93*drive*(1-drive)
      p.gripL.x+=.093*drive
    }else p.posR.z+=cut*.277*drive
  }
}

// Dizzee alternates clipped high and low hits on the off beat. The rear
// foot springs through the last accent and the knees fold in the air.
function dizzee(p,b,{at,fromShoulder}){
  const {hit,prep,drive,release,air,end,step}=b
  const high=step%2===0
  const punch=p.action==='punch'
  p.hip+=.065*drive-.098*prep-.107*release
  p.roll+=(high ? -.218 : .199)*drive
  p.dz+=.07*drive
  p.nod-=.115*release
  p.posL.y+=(high ? .097 : .169)*drive
  if(p.action==='kick'){
    p.hip+=.17*hit;p.posL.y+=.235*hit
    p.posL.z-=.293*drive
    p.posR.y+=.144*hit
    p.toeL.x+=.511*hit
    if(p.variant==='spin'){
      p.gripL.y+=.33*drive;p.gripR.y-=.164*drive
    }else{
      fromShoulder(p,p.gripL,1,.068,.171,.34,drive)
      fromShoulder(p,p.gripR,-1,-.426,.115,-.214,drive)
    }
    if(end==='remix'){
      p.roll+=.489*drive;p.hip+=.071*hit
      p.posR.x+=.197*release;p.lean+=.271*release
      p.gripR.y+=.263*prep
      at(p.kneeR,.63,.21,1,prep)
    }
    if(end==='air'){
      p.lean-=.27*hit;p.gripL.y+=.304*hit
      at(p.posL,.109,.694,-.487,drive)
    }
  }else{
    const shoulder=punch ? -1 : 1
    p.lean+=(high ? .049 : .129)*hit
    p.posR.y+=.106*drive
    fromShoulder(p,punch ? p.gripR : p.gripL,shoulder,shoulder*.214,.218,.265,drive)
    if(end){
      // Punch on the hop. Leave the trailing leg a half-beat behind.
      at(p.posL,.324,.635,.262,drive)
      p.hip+=.094*drive;p.posR.y+=.173*drive
      p.posR.z-=.21*drive;p.toeR.x+=.462*drive
      p.gripL.y+=.236*hit;p.gripR.y+=.113*hit
    }else{
      p.posR.z+=.181*hit
      if(high)p.gripR.y+=.176*prep-.253*hit
      else p.gripL.y-=.09*hit
      if(air){
        at(p.posL,.376,.523,.21,drive)
        at(p.kneeL,.32,.82,1,drive)
      }
    }
  }
  // Skip into the off beat, then land with the opposite leg coiled.
  if(b.pickup){
    p.hip+=(high ? .089 : -.116)*drive
    p.roll+=(high ? -.187 : .183)*drive
    p.nod+=(high ? -.094 : .143)*drive
    b.tip.y+=(high ? .183 : -.196)*hit
    if(high){
      at(p.posL,.246,.514,-.412,drive)
      p.toeL.x+=.5*drive
    }else{
      p.posL.z+=.274*drive
      if(!b.kick)at(p.posR,-.245,.397,-.513,drive)
    }
  }
}

// D Double E carries the mic hand at his mouth. An answer from the free
// arm and a second shoulder pop bring each clipped syllable to a stop.
function doubleE(p,b,{at,fromShoulder}){
  const {hit,prep,drive,release,air,end,step}=b
  const lead=p.action==='punch',mic=lead ? -1 : 1
  const hand=lead ? p.gripR : p.gripL
  p.roll+=mic*(.238*drive-.202*release)
  p.lean-=.148*hit-.17*release
  p.nod+=.13*hit-.101*release
  p.hip+=.068*hit-.082*prep
  p.dz+=.084*hit
  fromShoulder(p,hand,mic,mic*.043,.197,.352,drive)
  at(hand,mic*.496,1.341,.537,release)
  if(end==='alt')hand.x+=.127*drive
  if(p.action==='kick'){
    fromShoulder(p,p.gripR,-1,-.395,-.164,.068,drive)
    p.posR.y+=(end ? .081 : .167)*hit
    p.gripR.y+=.218*release
    if(p.attack.remix&&!end){
      p.hip-=.173*drive;p.posR.y-=.367*hit
      p.roll+=.364*drive;p.gripR.z+=.33*drive
    }
    if(end==='remix'){
      p.hip+=.121*drive;p.roll-=.511*hit
      p.gripR.y+=.314*drive;p.posR.y-=.169*hit
      at(p.posL,.171,.383,-.282,drive)
    }
    if(end==='launch'){
      p.hip+=.069*drive;p.posL.y+=.119*drive
      p.gripR.x-=.173*hit;p.gripR.y+=.285*hit
    }
    if(end==='air'){
      p.gripR.y+=.46*hit
      at(p.posL,.316,.682,.143,drive)
    }
  }else{
    const sway=step%2 ? 1 : -1
    p.dx+=sway*.105*drive-.055*mic*release
    if(lead){
      p.gripL.y+=.114*hit
      p.gripL.x+=.194*release
    }
    else{p.gripR.y-=.177*hit;p.gripR.z+=.12*hit}
    if(end==='ground'){
      p.hip-=.168*release;p.gripR.y-=.208*release
      p.lean+=.144*release
    }
    if(air){
      at(p.posL,.289,.489+.158*sway,.373,drive)
      at(p.posR,-.26,.49-.177*sway,-.416,drive)
    }else{
      p.posL.z+=.087*drive;p.posR.x-=.087*drive
      p.posL.y+=.071*prep
    }
  }
  // A low call followed by a high answer with the mic hand pulled back.
  if(b.pickup){
    const reply=step===5
    p.roll+=mic*(reply ? .322 : -.28)*drive
    p.hip+=(reply ? .087 : -.15)*drive
    b.tip.y+=(reply ? .176 : -.22)*hit
    hand.x+=mic*(reply ? .19 : .055)*drive
    hand.y+=(reply ? .227 : -.102)*drive
    p.posL.x+=(reply ? -.152 : .138)*drive
    p.posL.z+=(reply ? -.107 : .145)*drive
    if(reply&&!b.kick)p.posR.y+=.176*drive
  }
}

const performers=[jay,ren,giggs,narstie,blade,dizzee,doubleE]
// Start and settle at different points in the bar, keeping the hit locked
// to the battle clock. A quick lead-in can chain out from phase .58.
const phrasing=[
  [.15,.31,.48], [.22,.38,.54], [.26,.36,.57], [.25,.42,.56],
  [.2,.305,.46], [.18,.29,.435], [.21,.315,.49]
]
export function comboMotion(p,air,tools){
  const {attack,t,id}=p
  if(!attack?.keys)return
  const {peak}=tools
  const [wind,hold,settle]=phrasing[id]
  const k=attack.contact
  const prep=peak(t,0,k*.392,k*.45,k*.86)
  const drive=peak(t,k*wind,k*.93,k+.09,Math.min(1,k+settle))
  const hit=peak(t,k*.52,k,k+.034,k+hold)
  const release=peak(t,k+.014,k+.184,k+.226,k+.48)
  const step=attack.keys.length,end=attack.finisher
  const kick=p.action==='kick'
  const tip=kick ? p.posR : p.action==='punch' ? p.gripL : p.gripR
  const pickup=!end&&(step===4||step===5)
  const beat={prep,drive,hit,release,air,step,end,kick,tip,pickup}
  performers[id](p,beat,tools)
  carry(p,beat,tools)
  if(end){
    // Tuck the chin on the wind-up of the last blow. The extra extension
    // peaks at the same instant as hit-stop, including slow-motion KOs.
    tip.z+=.077*hit
    p.nod+=.097*prep-.041*hit
  }
}

// Wind the pelvis ahead of the shoulder and let the momentum continue
// after contact. The lead foot is locked separately in world space.
const impulse=[.96,1.12,.85,1.22,.9,1.06,1]
function carry(p,b,tools){
  const {attack,t,id}=p
  const {air,step,end,kick}=b,{peak}=tools
  const k=attack.contact
  const spin=p.variant==='spin',rear=p.action!=='punch'
  const heavy=end==='ground'||end==='remix'||end==='alt'
  const up=end==='launch',s=rear?1:-1
  const weight=impulse[id]*(heavy?1.23:step===3?.8:1)
  const load=peak(t,0,k*.39,k*.46,k*.96)
  const push=peak(t,k*.27,k*.83,k*.938,k+.153)
  const over=peak(t,k-.068,k+.133,k+.171,k+.377)
  const coil=peak(t,k+.103,k+.231,k+.31,k+.467)
  const override=p.root.userData?.fighter?.branch||0
  const bias=end?override:0
  if(!spin){
    p.waist+=s*weight*(-.34*load+.235*push+.126*over)
    p.turn+=s*weight*(-.318*load+.219*over-.138*coil)
    p.roll+=s*weight*(.093*load-.066*push-.119*over)
    p.dx+=s*weight*(.057*load+.042*push-.048*over)
    // Pass the hands on opposite sides of the guard. Let the free arm
    // lag behind the hips, leaving the attacker's silhouette open.
    if(!kick){
      const free=rear?p.gripL:p.gripR
      free.x+=s*(.088*push+.157*over)
      free.z-=.108*over
      free.y-=.09*over
      b.tip.x-=s*.125*load
      if(p.variant!=='hook')b.tip.x+=s*.104*over
    }
  }
  p.hip-=weight*(.077*load+.041*coil)
  p.dz+=weight*(-.091*load+.038*push+.072*over)
  p.lean+=weight*((kick?.09:-.115)*load+(up?-.156:kick?-.05:.093)*over)
  p.nod-=weight*(.09*load-.055*push+.093*over)
  p.roll-=bias*.204*over;p.dx+=bias*.128*over
  p.turn+=bias*(.185*push+.312*over)
  if(air){
    // One knee leads as the fighter climbs. Extend the trailing leg on
    // recovery. Avoid the effect of standing upright in mid-air.
    const arc=peak(t,.034,k-.08,k+.12,.933)*air
    if(!kick){
      const knee=step%2?p.posL:p.posR,tail=step%2?p.posR:p.posL
      knee.y+=.139*arc;knee.z+=.126*arc
      tail.z-=.15*arc;tail.y-=.054*arc
    }
    p.tilt+=s*.195*arc
    p.roll+=s*.134*arc
    if(end==='air'){
      p.dz+=.142*over
      p.lean+=.318*over
      b.tip.y-=.232*over
    }
  }
  if(heavy&&!air){
    // Let a committed Y ender finish low. The shoulders stop last as the
    // trailing foot comes through to catch the fighter's weight.
    const finish=peak(t,k+.05,k+.293,k+.388,1.044)
    const chase=peak(t,k+.165,k+.291,k+.32,.921)
    p.hip-=.184*finish
    p.lean+=.413*finish
    p.nod-=.276*finish
    p.dz+=.135*finish
    p.roll+=s*.158*finish
    p.posL.z+=.121*finish
    p.posR.y+=.104*chase
    p.toeR.x+=.352*finish
    if(!kick){
      p.posR.z+=.252*finish
      b.tip.y-=.148*finish
      // Pull the free elbow back toward the ribs as the chest stops.
      // Keeping the fist near shoulder height avoids a raised victory pose.
      const free=rear?p.gripL:p.gripR
      tools.fromShoulder(p,free,s,.266*s,-.146,-.154,finish)
    }
  }
}
