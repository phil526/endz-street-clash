// Big Narstie sinks into the rear leg before a swing. The hips turn first,
// then the shoulder, then the hand. Hold the contact through hit stop and
// let the weight settle on the front foot before the guard comes back.
const mix=(a,b,w)=>a+(b-a)*w
export function narstie(p,b,tools){
  const m=p.attack.narstie
  if(!m)return
  const {at,peak}=tools
  const k=p.attack.contact,t=p.t
  const strong=m==='club'||m==='haymaker'||m==='sweep'||m==='carry'||m==='quake'||m==='wind'
  const load=peak(t,0,k*.39,strong?k*.68:k*.49,k)
  const strike=peak(t,k*(strong?.57:.41),k,k+.042,k+.294)
  const pivot=peak(t,k*.37,k*.895,k+.095,k+.386)
  const follow=peak(t,k+.027,k+.17,k+.242,k+.506)
  const plant=peak(t,.011,k*.34,k+.067,.92)
  const y=p.attack.height/p.root.scale.y
  const swing={m,y,load,strike,pivot,follow,plant}
  p.hip-=(strong?.14:.073)*load
  p.nod-=.113*load
  if(!b.air){
    // A wide left shoe settles before the world-space foot lock starts.
    p.posL.x+=.116*plant;p.posL.z+=.053*plant
    p.toeL.y+=.32*plant
    at(p.kneeL,.569,.034,.94,plant)
    if(!b.kick){
      p.posR.x-=.108*plant;p.posR.z-=.06*load
      p.toeR.x+=.287*pivot
    }
  }
  if(b.kick)return kick(p,swing,tools)
  if(m==='launch'||m==='boom'||m==='clap'||m==='spike'||m==='quake'){
    b.paired=true
    return doubleStrike(p,swing,tools)
  }
  if(m==='train'||m==='barge')return shoulder(p,swing,tools)
  if(m==='carry'||m==='catch'||m==='scoop')return rising(p,swing,tools)
  if(p.action==='punch')lead(p,swing,tools)
  else rear(p,swing,tools)
}

// The low hits start outside the belly and fold inward behind the elbow.
// The checks come straight out of the short guard, the slap sweeps across.
function lead(p,{m,y,load,strike,pivot,follow,plant},{at,fromShoulder}){
  const check=m==='check',cuff=m==='cuff',slap=m==='slap'
  const wind=m==='wind',gut=m==='gut',air=m==='airDig',lift=m==='shovel'
  const low=!(check||cuff||slap)
  const wide=slap||wind||cuff
  const side=(gut||slap||air)?-1:1
  p.waist+=(wide?.63:.22)*load-(wide?.231:.058)*pivot
  p.turn+=(wide?.976:.288)*load-(wide?.528:.179)*follow
  p.roll+=side*((low?.224:.117)*strike-.11*load)
  p.dx+=side*(.085*load-.073*pivot)
  p.dz-=.057*load
  p.lean+=(low?.066:-.078)*strike
  p.nod-=.109*strike
  if(low){
    p.hip-=(gut?.025:wind?.053:lift?.179:.068)*pivot
    if(lift){
      p.dx-=.127*pivot;p.lean-=.168*strike
      p.roll+=.127*pivot
      p.posL.z+=.125*plant
    }else if(gut){
      p.dz-=.102*strike;p.turn+=.281*strike
    }else if(wind){
      p.dx+=.171*load;p.roll-=.291*strike
      p.lean+=.146*pivot;p.posR.z-=.263*pivot
    }
    at(p.gripL,wind?.668:.455,gut?1.078:.771,wind?-.12:.278,load)
    at(p.elbowL,.873,-.674,-.42,pivot)
    if(wind||lift)at(p.gripL,.135,1.292,.856,follow)
    if(gut)p.posR.z+=.213*pivot
  }else{
    if(cuff||slap){
      at(p.gripL,.777,cuff?1.607:1.17,.135,load)
      at(p.elbowL,.976,cuff?.27:.026,-.284,pivot)
      at(p.gripL,cuff?.116:-.107,cuff?1.217:1.086,.792,follow)
      at(p.elbowL,.72,-.792,-.454,follow)
    }else{
      p.posL.z+=.108*plant
      p.hip-=.045*pivot
    }
  }
  at(p.gripL,check?.087:gut?.026:-.034,y,check?1.102:1.064,strike*(1-follow))
  fromShoulder(p,p.gripR,-1,-.116,wind?-.211:.118,slap||wind?-.264:.393,pivot)
  if(air){
    at(p.posR,-.313,.487,.084,plant)
    at(p.posL,.34,.347,-.451,plant)
    p.toeL.x+=.533*pivot
  }
}

// The club goes over the top. The sweeping hook crosses nearly level,
// and the haymaker climbs off a much deeper coil of the rear hip.
function rear(p,{m,y,load,strike,pivot,follow,plant},{at,fromShoulder,peak}){
  const full=m==='haymaker',club=m==='club',wide=m==='sweep',air=m==='airHook'
  const k=p.attack.contact
  const arc=peak(p.t,.068,k*.539,k*.594,k)
  p.turn-=(wide||full?.638:.289)*load
  p.turn+=(wide?.582:.277)*follow
  p.waist-=.427*load
  p.roll+=.26*load-(club?.287:full?-.193:.118)*pivot
  p.nod-=.126*strike
  p.hip-=(wide?.185:club?.118:full?.017:.049)*pivot
  if(club){p.turn+=.245*strike;p.dz+=.061*pivot}
  if(full){p.lean-=.221*strike;p.posL.z+=.128*plant}
  p.lean+=(club?.136:air?-.131:.034)*pivot
  p.dz+=(wide?.113:.025)*pivot
  at(p.gripR,-.617,full?.926:club?1.728:1.196,-.098,load)
  at(p.gripR,wide?-.948:-.669,club||full?1.755:1.356,.22,arc)
  at(p.elbowR,-1,club?.378:full?-.43:.162,-.224,pivot)
  at(p.elbowR,-.76,-.777,-.364,follow)
  at(p.gripR,.042,y,wide?1.112:1.033,strike*(1-arc))
  at(p.gripR,air?.121:.431,club?.866:full?1.608:air?1.437:1.261,air?.832:.615,follow)
  fromShoulder(p,p.gripL,1,.146,club?-.239:.045,air||full||wide?-.282:.331,pivot)
  if(air){
    at(p.posL,.338,.534,.24,plant)
    at(p.posR,-.31,.372,-.369,plant)
    p.toeR.x+=.574*pivot
  }else{
    p.posR.z+=(full?.193:.098)*pivot
    p.posR.y+=.062*pivot
  }
}

function shoulder(p,{m,y,load,strike,pivot,follow},{at,fromShoulder}){
  // Arm folded across the chest, head tucked behind the shoulder. The
  // second charge runs through the hit on an exaggerated trailing step.
  const run=m==='train'
  p.hip-=.124*load+.044*pivot
  p.turn+=.337*pivot
  p.dz+=(run?.226:.15)*pivot
  p.lean+=(run?.283:.198)*pivot-.233*follow
  p.nod-=.177*pivot
  p.roll-=.207*pivot
  at(p.gripR,-.386,1.095,.261,load)
  at(p.gripR,.147,y,1.024,strike)
  at(p.elbowR,-.453,-.341,1,pivot)
  fromShoulder(p,p.gripL,1,.204,-.224,-.342,pivot)
  at(p.posR,-.288,run?.327:.227,run?-.614:-.371,pivot)
  p.toeR.x+=.409*pivot
  if(run){
    p.posL.z+=.135*follow
    p.posR.z+=.253*follow
  }
}

function rising(p,{m,y,load,strike,pivot,follow,plant},{at,fromShoulder}){
  const air=m==='carry',catching=m==='catch'
  p.hip-=(air?.032:catching?.037:.138)*pivot
  if(air)p.hip+=.227*load
  p.lean-=.154*strike
  p.nod-=.112*strike
  p.turn+=(air?.582:.174)*follow
  p.roll+=(air?.329:.106)*load
  p.dz+=.052*pivot
  at(p.gripR,air?-.698:-.436,air?.724:.546,air?-.149:.231,load)
  at(p.gripR,air?.09:-.033,y,air?1.093:.958,strike)
  at(p.gripR,air?.445:.063,air?2.158:catching?1.966:1.778,.454,follow)
  fromShoulder(p,p.gripL,1,.117,air?-.216:.045,air?-.265:.382,pivot)
  if(air){
    p.lean-=.246*strike+.316*follow
    at(p.posL,.391,.582,.223,plant)
    at(p.posR,-.357,.348,-.467,plant)
    p.toeR.x+=.737*pivot
    p.tilt-=.345*follow
  }else{
    p.posL.z+=.14*pivot
    p.posR.z-=.167*follow
  }
}

function doubleStrike(p,{m,y,load,strike,pivot,follow,plant},{at}){
  const up=m==='launch',boom=m==='boom',clap=m==='clap'
  const down=m==='spike'||m==='quake',floor=m==='quake'
  // Square the chest first so both fists can travel the same distance.
  p.turn=mix(p.turn,-.057,pivot)
  p.waist=mix(p.waist,-.193,pivot)
  p.roll=mix(p.roll,.044,pivot)
  p.dz+=(up?.027:.088)*pivot
  if(down){
    p.lean-=.257*load
    p.hip+=.159*load
    p.lean+=(floor?.389:.17)*follow
    p.hip-=(floor?.24:.04)*follow
    p.nod-=.16*follow
  }else if(up){
    p.hip+=.141*follow
    p.lean+=.144*strike-.16*follow
    p.posL.y+=.21*follow;p.posR.z-=.151*follow
  }else{
    p.lean+=.136*pivot-.094*follow
    p.hip-=.107*load
  }
  for(const side of [-1,1]){
    const hand=side===1?p.gripL:p.gripR,elbow=side===1?p.elbowL:p.elbowR
    if(down){
      at(hand,.196*side,2.102,-.051,load)
      at(hand,.203*side,floor?.368:.547,.781,follow)
    }else if(up){
      at(hand,.515*side,.603,.312,load)
      at(hand,.256*side,2.251,.397,follow)
    }else{
      at(hand,(clap?.863:.489)*side,clap?1.434:1.167,clap?.13:.504,load)
      if(clap)at(hand,.432*side,1.037,.629,follow)
    }
    at(hand,(boom?.304:up?.213:.138)*side,y,boom?1.112:1.026,strike*(1-follow))
    at(elbow,side,clap?.282:down?-.107:-.764,-.491,pivot)
  }
  if(boom||m==='spike'){
    at(p.posL,.325,boom?.317:.577,boom?-.563:-.191,plant)
    at(p.posR,-.299,boom?.538:.454,boom?-.343:-.517,plant)
    p.toeL.x+=.513*pivot;p.toeR.x+=.569*pivot
  }
}

// Show the sole of the planted boot, lead the next kick with a bent knee,
// then let the heel travel down in a wide arc. The final stamp is short.
function kick(p,{m,y,load,strike,pivot,follow,plant},{at,fromShoulder}){
  const knee=m==='knee',axe=m==='axe',stamp=m==='stamp',press=m==='press'
  p.turn=mix(p.turn,knee?.258:press?.923:.327,pivot)
  p.waist=mix(p.waist,.382,pivot)
  p.roll+=(stamp?-.279:press?.18:-.078)*pivot
  p.lean+=(stamp?.29:press?-.083:.059)*pivot
  p.nod-=(stamp?.226:.073)*pivot
  p.dz+=(knee?.162:axe?-.076:.011)*pivot
  if(knee){
    // Pull the heel in, drive the knee up under the sternum, then fold
    // the shin back under the thigh while the hands spread for balance.
    at(p.kneeR,-.092,1,.561,pivot)
    at(p.posR,-.124,y-.224,.895,strike)
    at(p.posR,-.292,.577,.257,follow)
    at(p.toeR,.869,-.299,-.04,pivot)
  }else{
    if(stamp){
      p.hip-=.125*pivot
      at(p.posR,-.253,1.013,.241,load)
      at(p.posR,-.154,.302,.59,follow)
    }
    if(axe){
      p.hip+=.181*pivot
      at(p.posR,-.261,1.729,.651,load)
      at(p.kneeR,-.933,.143,.429,plant)
      at(p.posR,.118,.394,.736,follow)
    }
    at(p.posR,.048,y,1.094,strike*(1-follow))
    at(p.toeR,axe?-.943:-.516,.104,press?-.35:.116,strike)
  }
  fromShoulder(p,p.gripR,-1,-.177,knee?.14:-.137,press||stamp?.344:-.291,pivot)
  fromShoulder(p,p.gripL,1,.178,stamp?.11:.139,press?-.312:.339,pivot)
  if(knee||axe||press){
    at(p.posL,.276,axe?.628:press?.796:.358,press?-.034:-.487,plant)
    p.toeL.x+=.681*pivot
  }
}
