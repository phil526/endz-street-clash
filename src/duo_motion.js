// Big Step loads the whole body onto a downbeat. Quick Flip stays bladed
// and changes level with the landing leg. Both start in the common strike
// rig, so the shared first hit and the transitions retain the old timing.
const mix=(a,b,w)=>a+(b-a)*w
export function duo(p,b,tools){
  const {peak}=tools,k=p.attack.contact,t=p.t
  const big=p.id===3
  const swing={
    air:p.attack.airborne,
    y:p.attack.height/p.root.scale.y,
    tuck:peak(t,.01,k*.43,big?k*.61:k*.49,k),
    plant:peak(t,.06,k*.76,k+.08,k+.44),
    through:peak(t,k+.03,k+(big?.18:.13),k+.21,k+.45)
  }
  if(big)bigStep(p,b,swing,tools)
  else quickFlip(p,b,swing,tools)
}

function bigStep(p,b,s,tools){
  const {at,fromShoulder}=tools
  const {step,end,hit,drive,tip,kick}=b
  const {air,y,tuck,plant,through}=s
  p.hip-=.108*tuck
  p.nod-=.117*drive
  if(!air){
    p.posL.x+=.128*plant;p.toeL.y+=.272*plant
    at(p.kneeL,.568,.113,.92,plant)
    if(!kick){
      p.posR.x-=.14*plant;p.posR.z-=.112*tuck
      p.toeR.x+=.311*hit
    }
  }
  if(end)return bassFinish(p,b,s,tools)
  if(kick){
    // Let the first heel rake down, then show the sole on the push kick.
    // In flight the first leg climbs and the third beat stomps diagonally.
    const rake=!air&&step===2,stomp=air&&step===3,up=air&&step===1
    p.roll+=(rake?-.238:stomp?.365:.174)*drive
    p.lean+=(stomp?-.175:rake?.18:up?-.293:.072)*drive
    p.hip+=(rake?.097:up?.073:stomp?.132:-.116)*drive
    p.dz+=(stomp?-.139:rake?-.054:.033)*hit
    at(tip,-.32,rake?1.59:stomp?1.368:up?.53:.986,rake?.816:.24,tuck)
    at(tip,-.023,y,1.086,hit)
    at(tip,up?.206:-.163,up?1.815:stomp?.478:rake?.308:.726,stomp?.948:.554,through)
    at(p.toeR,rake?-.821:stomp?.324:-.472,.116,stomp?-.673:.088,hit)
    at(p.kneeR,stomp?-.833:-.44,.885,.49,plant)
    if(rake)at(p.kneeR,-.98,.11,.327,tuck)
    if(stomp)at(p.kneeR,.18,.19,1,tuck)
    // Chest tap with the off hand, wide swing behind the descending boot.
    fromShoulder(p,p.gripR,-1,stomp?-.423:-.197,rake?.218:-.202,up?.302:-.296,plant)
    at(p.gripL,.117,1.274,.475,plant)
    at(p.elbowL,.841,-.339,.23,plant)
    if(air){
      at(p.posL,.372,up?.347:.617,up?-.531:-.31,plant)
      p.toeL.x+=.575*drive
    }
    return
  }
  const lead=p.action==='punch',hammer=p.variant==='hammer',hook=p.variant==='hook'
  const sign=lead?1:-1
  p.turn+=sign*(.447*tuck-.303*through)
  p.roll+=sign*(.203*hit-.192*tuck)
  p.hip-=(lead?.083:.043)*drive
  p.lean+=(hammer?.202:hook?-.079:lead?.051:.085)*hit
  at(tip,sign*(hook?.865:.539),hammer?1.976:lead?.742:1.23,hook?.162:.028,tuck)
  at(tip,sign*.044,y,1.063,hit)
  at(tip,hook?.445:lead?.123:-.145,hammer?.646:hook?1.413:lead?1.255:1.017,.636,through)
  at(lead?p.elbowL:p.elbowR,sign,hook?.195:-.631,-.32,plant)
  if(lead){
    fromShoulder(p,p.gripR,-1,-.065,.138,.37,drive)
    p.posL.z+=.165*plant
  }else{
    fromShoulder(p,p.gripL,1,.233,hammer?-.269:.061,hook?-.269:.299,plant)
    if(hammer)p.hip-=.115*through
  }
  if(air){
    at(p.posR,-.426,lead?.382:.48,lead?-.562:.231,plant)
    at(p.posL,.381,lead?.442:.297,lead?.129:-.371,plant)
    if(lead)at(p.kneeL,.987,.439,-.164,plant)
    p.toeR.x+=.527*plant
  }
}

// Big opens his shoulders for a speaker clap, scoops up from below the
// waist or drops both fists together. Put the mass behind the contact.
function bassFinish(p,b,s,{at}){
  const {end,drive,hit}=b,{air,y,tuck,plant,through}=s
  const clap=end==='alt',up=end==='launch',down=!up&&!clap
  b.paired=true
  p.turn=mix(p.turn,.027,plant)
  p.waist=mix(p.waist,-.092,plant)
  p.roll=mix(p.roll,0,drive)
  p.dz+=.091*hit
  if(down){
    p.hip+=.196*tuck-(air?.047:.024)*through
    p.lean-=.313*tuck+(air?-.218:.164)*through
    p.nod-=.136*through
    if(!air)p.dz-=.087*through
  }else if(up){
    p.hip+=.166*through;p.lean+=.134*hit-.294*through
    p.posL.y+=.245*through;p.posR.z-=.144*plant
  }else p.lean+=.212*hit-.117*through
  for(const side of [-1,1]){
    const hand=side>0?p.gripL:p.gripR
    at(hand,side*(clap?.991:up?.623:.317),clap?1.42:up?.569:2.04,up?.333:-.053,tuck)
    at(hand,side*(up?.239:.132),y,1.059,hit)
    at(hand,side*(clap?.533:.213),up?2.149:clap?1.258:air?.473:.231,up?.384:.708,through)
    at(side>0?p.elbowL:p.elbowR,side,clap?.105:-.488,-.4,plant)
  }
  if(air){
    at(p.posL,.324,clap?.334:.679,clap?-.624:.14,plant)
    at(p.posR,-.317,clap?.61:.443,clap?.181:-.46,plant)
    p.toeR.x+=.597*plant;p.toeL.x+=.585*plant
  }
}

// Blade's guard folds in tight between the kicks. The lead forearm cuts
// across his chin with a glance to the watch before he pivots out.
function watch(p,w,at){
  at(p.gripL,-.135,1.471,.448,w)
  at(p.elbowL,.892,-.55,.229,w)
  p.nod+=.386*w;p.look-=.126*w
}
function quickFlip(p,b,s,tools){
  const {at,fromShoulder}=tools
  const {end,step,hit,drive,tip,kick}=b
  const {air,y,tuck,plant,through}=s
  if(kick)return flipKick(p,b,s,tools)
  const up=end==='launch',hook=!air&&!up,lead=p.action==='punch'
  const low=air&&step===4,sign=lead?1:-1
  p.hip-=(up?.111:hook?.096:.044)*tuck
  p.roll+=sign*((low?.272:.156)*drive-.182*tuck)
  p.turn+=sign*(.266*tuck-(hook?.444:.177)*through)
  p.lean+=(up?-.28:low?.178:hook?.091:-.111)*hit
  p.nod-=.119*hit
  p.dz+=(hook?.054:low?-.062:.025)*drive
  at(tip,sign*(hook?.668:.34),up?.49:low?.772:hook?1.639:1.267,up?.231:hook?.147:.308,tuck)
  at(tip,sign*.031,y,1.073,hit)
  at(tip,hook?.371:sign*.135,up?2.087:hook?1.15:low?1.031:1.419,hook?.616:.399,through)
  fromShoulder(p,lead?p.gripR:p.gripL,-sign,-sign*(lead?.11:.278),low||hook?.11:-.148,lead?.304:hook?.348:up?-.103:.214,plant)
  if(!lead)at(p.elbowL,.864,.032,.506,plant)
  if(air){
    at(p.posL,.217,lead?.298:.639,lead?-.53:.152,plant)
    at(p.posR,-.204,lead?.628:.299,lead?.261:-.571,plant)
    if(low)at(p.kneeR,-.95,.142,-.322,plant)
    p.toeL.x+=.474*plant;p.toeR.x+=.589*plant
  }else if(up){
    p.lean-=.172*through
    p.posL.y+=.412*through;p.posL.z+=.217*through
    p.posR.z-=.216*plant;p.toeR.x+=.524*drive
    watch(p,tuck,at)
  }else{
    at(p.elbowR,-.989,.237,-.287,drive)
    p.posR.z+=.197*plant;p.toeR.y+=.7*hit
    watch(p,through,at)
  }
}

function flipKick(p,b,{air,y,tuck,plant,through},{at,fromShoulder,peak}){
  const {step,end,drive,hit,tip}=b
  if(p.variant==='spin'){
    // Follow the existing full turn. Tilt into the heel on the last beat,
    // lean away on the earlier spin so the two kicks cut different arcs.
    p.roll+=(end?-.394:.309)*hit
    p.lean+=(end?.217:-.172)*hit
    p.hip-=(end?.123:.038)*hit
    p.dz-=.065*hit
    at(tip,.01,y,1.081,hit)
    p.kneeR.y+=.85*plant
    p.posR.x+=.24*tuck;p.posR.z-=.153*tuck
    p.gripR.y+=(end?.38:-.253)*hit
    p.gripL.y+=(end?-.202:.317)*hit
    if(end)watch(p,through,at)
    return
  }
  const cut=p.variant==='flick',drop=end==='air',fly=end==='alt',rise=air&&step===5
  p.roll+=(cut?-.286:rise?.283:fly?-.392:.189)*hit
  p.lean+=(cut?.127:rise?-.341:fly?.075:drop?-.138:-.108)*drive
  p.hip+=(drop?.144:cut?-.099:.052)*drive
  p.nod-=(fly?.191:.084)*hit
  p.dz-=(fly?.171:drop?.085:.036)*hit
  at(tip,drop?-.305:cut?-.265:-.161,drop?1.818:rise?.629:fly?1.192:.809,drop?.567:.237,tuck)
  at(tip,.015,y,1.081,hit)
  at(tip,cut?.166:rise?.018:-.251,drop?.382:rise?1.947:fly?.865:.67,drop?.857:fly?.934:.417,through)
  at(p.toeR,drop?-.879:fly?.12:-.224,rise?.15:.429,fly?-.767:-.144,hit)
  fromShoulder(p,p.gripR,-1,-.181,rise?.111:-.196,cut?.266:-.334,plant)
  fromShoulder(p,p.gripL,1,.191,fly?-.163:.103,fly?-.406:.334,plant)
  if(air){
    if(drop||fly)at(p.kneeR,.171,.177,1,tuck)
    if(rise){
      // Fold outside the hip so the kneecap stays ahead of the ankle.
      const fold=peak(p.t,.603,.751,.857,.973)
      at(tip,-.38,.621,.412,fold)
      at(p.kneeR,-.975,.664,.512,fold)
    }
    at(p.posL,.244,drop?.765:fly?.291:rise?.501:.413,drop?-.127:fly?-.694:-.332,plant)
    p.toeL.x+=.624*plant
    p.tilt+=(rise?-.286:.232)*drive
  }else{
    p.toeL.y+=.391*hit
    at(p.kneeR,cut?-.554:-.272,.621,.683,plant)
    if(cut)watch(p,plant,at)
  }
}
