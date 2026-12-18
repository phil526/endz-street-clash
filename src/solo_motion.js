// Choreography for the alternative strings. Timing follows each strike's
// own contact clock, including when the previous move was cancelled early.
const mix=(a,b,t)=>a+(b-a)*t
export function solo(p,b,tools){
  const {attack,t}=p,k=attack.contact
  const {at,peak}=tools
  b.sky=attack.airborne
  b.coil=peak(t,0,k*.42,k*.56,k*.98)
  b.arc=peak(t,k*.23,k*.67,k+.126,k+.428)
  b.through=peak(t,k+.027,k+.161,k+.247,k+.472)
  b.lead=p.action==='punch'
  b.free=b.lead?p.gripR:p.gripL
  b.side=b.lead?-1:1
  // Give a hook less extension than a straight. A raised hip makes room
  // for a high kick without overextending the leg.
  b.reach=b.kick?1.091:p.variant==='hook'?.984:1.065
  if(p.id===0)sprint(p,b,tools)
  else if(p.id===1)rewind(p,b,tools)
  else if(p.id===2)walkDown(p,b,tools)
  else if(p.id===5)offbeat(p,b,tools)
  else bluku(p,b,tools)
  // A tight chamber can put the ankle directly in line with the knee
  // guide. Keep the knee in front as the heel draws back past the hip.
  if(b.kick&&p.variant!=='spin'){
    const fold=peak(t,0,.094,.839,.974)
    at(p.kneeR,-.31,Math.max(.193,p.posR.z-p.dz),p.hip-p.posR.y,fold)
  }else if(p.variant==='hammer'){
    // Lead the downward blow with the outside of the elbow, clearing
    // the shoulder when the fist passes from above to below the chin.
    at(p.elbowR,-.98,-.34,-.146,peak(t,k*.45,k*.94,.884,.982))
  }
  const y=attack.height/p.root.scale.y
  // Pin the extremity on the downbeat, releasing it in time for the
  // recoil, the next buffered strike or the second half of a spinning kick.
  const contact=peak(t,k*.65,k,k+.037,k+.173)
  at(b.tip,b.kick?.024:-.021*b.side,y,b.reach,contact)
}

// Jay drops into a starting crouch, skips into a track stride and finishes
// beyond the planted leg. The air string alternates the leading knee.
function sprint(p,b,{at,fromShoulder}){
  const {sky,step,end,side,free,arc,coil,hit,drive,through}=b
  if(!sky){
    p.dz+=.071*drive-.073*coil
    if(step===3){
      p.hip-=.121*drive
      p.lean+=.235*hit;p.nod-=.253*hit
      p.roll+=.177*drive
      at(p.posR,-.214,.152,-.563,arc)
      p.toeR.x+=.71*drive
      fromShoulder(p,p.gripR,-1,-.168,-.267,-.443,arc)
      at(p.gripL,.342,.626,.328,coil)
      b.reach=1.113
    }else if(step===4){
      // Stay low through the ankle flick. Pump the opposite elbow.
      p.hip-=.154*arc;p.lean+=.32*hit;p.nod-=.16*drive
      p.waist-=.315*drive
      at(p.posR,-.253,.621,.207,coil)
      at(p.gripL,.124,1.314,.668,drive)
      fromShoulder(p,p.gripR,-1,-.186,-.201,-.354,arc)
    }else{
      const high=end==='launch',long=end==='ground'
      p.hip+=(high?.157:long?.097:.035)*hit
      p.roll+=(high?.266:long?-.304:.183)*hit
      p.lean+=(high?-.269:long?.041:.153)*drive
      p.nod+=high?.148*hit:-.071*hit
      p.toeL.x+=.669*through
      fromShoulder(p,p.gripL,1,.046,high?.198:-.11,.346,arc)
      fromShoulder(p,p.gripR,-1,-.199,-.25,-.397,arc)
      if(high){
        at(p.posL,.233,.564,-.272,through)
        at(p.posR,-.113,1.972,.567,through)
      }else if(long){
        // Long jump. Swing the trailing leg in under the heel on landing.
        at(p.posL,.231,.364,-.593,arc)
        at(p.posL,.315,.121,.527,through)
        at(p.posR,-.306,.174,.327,through)
        p.dz-=.16*hit
        b.reach=1.142
      }else{
        at(p.posR,-.231,.861,.239,coil)
        p.posL.z+=.147*arc
      }
    }
    return
  }
  const left=step===1||step===5
  if(!b.kick){
    p.roll+=side*.186*hit
    p.lean+=(step===2?.187:step===5?-.102:.108)*drive
    p.nod-=.118*drive
    at(p.posL,.262,left?.663:.341,left?.365:-.582,arc)
    at(p.posR,-.217,left?.359:.706,left?-.575:.263,arc)
    p.toeL.x+=.511*arc;p.toeR.x+=.531*arc
    fromShoulder(p,free,side,side*.194,-.226,-.406,arc)
    if(step===5){
      at(p.gripR,-.583,1.022,.096,coil)
      at(p.gripR,.215,1.773,.579,through)
    }
    if(end){
      // Straighten both legs behind the punch like a dive over the line.
      p.dz+=.074*hit;p.lean+=.227*hit
      at(p.posR,-.197,.511,-.523,drive)
      b.reach=1.136
    }
  }else if(step===4){
    at(p.posL,.161,.936,-.621,hit)
    p.lean-=.325*hit;p.roll+=.257*hit
    p.gripL.y+=.275*hit;p.gripR.y-=.343*hit
    p.toeL.x+=.576*hit
  }else{
    const finish=!!end
    p.hip+=(finish?.168:.071)*hit
    p.lean+=(finish?-.234:.164)*drive
    p.tilt-=.185*drive
    at(p.posL,.289,finish?.796:.329,finish?-.052:-.499,arc)
    at(p.posR,-.218,.96,.115,coil)
    fromShoulder(p,p.gripL,1,.116,.065,.376,drive)
    fromShoulder(p,p.gripR,-1,-.197,-.275,-.365,arc)
    if(finish){
      p.dz-=.196*hit
      at(p.posR,.099,.502,.863,through)
    }
  }
}

// Ren changes the plane of each turn. Keep the support foot under her
// weight, then drag one hand back like a DJ pulling a record.
function rewind(p,b,{at,fromShoulder,peak}){
  const {sky,step,end,arc,hit,drive,coil,through}=b
  const spin=p.variant==='spin'
  if(spin&&!sky&&step===3){
    // Reverse the opening spin. The rear leg cuts across the front
    // instead of travelling around the back like the first kick.
    const w=peak(p.t,0,.122,.675,.945)
    const pivot=peak(p.t,.064,.452,.502,.841)
    const swing=1.57*pivot+.465*through
    const radius=.38+.686*pivot
    p.waist=mix(p.waist,-.39+1.94*pivot+.322*through,w)
    p.turn=mix(p.turn,-.609+1.423*pivot+.34*through,w)
    p.look=mix(p.look,-.135*pivot,w)
    p.hip=mix(p.hip,.878-.093*coil+.112*pivot,w)
    p.dx=mix(p.dx,.106*pivot,w)
    p.dz=mix(p.dz,.146*pivot,w)
    p.roll=mix(p.roll,.339*pivot,w)
    p.lean=mix(p.lean,.123-.578*pivot,w)
    p.nod=mix(p.nod,.287*pivot,w)
    at(p.posL,.263,.113,.176,w)
    at(p.toeL,0,.761*pivot,0,w)
    at(p.kneeL,.114,.163,.93,w)
    at(p.posR,p.dx-radius*Math.cos(swing),.187+1.291*pivot,
       p.dz+radius*Math.sin(swing)-.244*(1-pivot),w)
    at(p.kneeR,-.26,.26*pivot,.937,w)
    at(p.toeR,.397*pivot,-.585+.623*pivot,-.515*pivot,w)
    at(p.elbowL,.67,-.93,.153,w)
    at(p.elbowR,-.67,-.93,-.228,w)
    fromShoulder(p,p.gripL,1,.223,.216-.514*pivot,.352-.537*pivot,w)
    fromShoulder(p,p.gripR,-1,-.213,-.29+.523*pivot,.275,w)
  }else if(spin){
    // Use the existing shoe orbit. Open the arms on a low pass and
    // draw them in for the faster corkscrew on the final beat.
    const dip=sky&&step===4
    p.hip+=(dip?-.134:.073)*hit
    p.roll+=(dip?.513:-.469)*hit
    p.lean+=(dip?.231:-.292)*hit
    p.nod+=(dip?-.183:.183)*hit
    p.dz-=.121*hit
    p.gripL.y+=(dip?-.689:.217)*hit
    p.gripR.y+=(dip?.517:-.434)*hit
    p.turn-=(end?.41:.192)*hit
    if(sky){
      at(p.posL,dip?.458:.131,dip?.517:.871,dip?.289:-.534,hit)
      p.tilt+=(dip?-.285:.338)*hit
      p.toeL.x+=.759*hit
    }else p.toeL.z+=.153*hit
  }else if(b.kick){
    const lift=end==='launch',drop=end==='air',cut=step===1
    p.hip+=(lift?.097:drop?.193:cut?-.124:.063)*hit
    p.roll+=(lift?.36:drop?-.41:cut?-.314:.535)*drive
    p.turn+=(cut?.32:-.22)*drive
    p.nod-=.121*hit
    at(p.posR,-.526,drop?1.516:cut?.446:.912,.4,coil)
    at(p.kneeR,-.787,.511,.354,arc)
    fromShoulder(p,p.gripL,1,.256,cut?.149:-.309,cut?-.231:.253,arc)
    fromShoulder(p,p.gripR,-1,-.266,cut?-.235:.21,cut?.236:-.166,arc)
    if(sky){
      at(p.posL,.334,drop?.718:.412,cut?-.293:-.458,arc)
      p.toeL.x+=.571*arc
      if(drop)at(p.posR,.378,.511,.592,through)
    }else{
      at(p.posL,.367,.385,.032,through)
      p.lean-=.374*through
    }
  }else{
    const lead=b.lead,s=lead?-1:1
    p.turn+=s*(-.469*coil+.456*through)
    p.roll+=s*(.226*coil-.298*drive)
    p.dx+=s*.136*drive
    p.hip-=(lead?.104:.017)*drive
    at(b.tip,-s*.649,lead?.916:1.645,.208,coil)
    at(b.tip,s*.265,lead?1.374:1.137,.676,through)
    fromShoulder(p,b.free,s,s*.295,.145,-.247,drive)
    fromShoulder(p,b.free,s,s*.034,.021,.386,through)
    if(sky){
      at(p.posL,.459,lead?.595:.317,lead?.283:-.482,arc)
      at(p.posR,-.382,lead?.312:.558,lead?-.496:.215,arc)
      p.tilt-=.277*drive
    }else p.posR.z+=(lead?.218:-.149)*drive
  }
}

// Giggs barely moves his chin. Keep a hand home while one heavy shoulder
// drives down the centre, and let the back heel settle after each punch.
function walkDown(p,b,{at,fromShoulder}){
  const {step,sky,end,side,arc,drive,hit,coil,through}=b
  const rear=!b.lead
  const high=p.variant==='drive',hammer=p.variant==='hammer'
  p.nod=mix(p.nod,-.076+.141*through,arc)
  p.roll*=1-.59*arc
  p.lean*=1-.42*hit
  p.turn*=1-.349*arc
  if(!sky){
    p.posL.z+=.116*arc;p.posL.x+=.055*arc
    if(!b.kick){
      p.posR.z+=.253*drive;p.toeR.x+=.244*drive
      p.hip-=(step===3?.142:step===4?.033:0)*hit
    }
  }else{
    const tucked=step===1||step===3||step===5
    at(p.posL,.19,tucked?.576:.37,tucked?.175:-.44,arc)
    if(!b.kick)at(p.posR,-.224,tucked?.371:.584,tucked?-.494:.127,arc)
    p.toeR.x+=.292*arc
  }
  if(b.kick){
    p.waist*=1-.55*arc
    p.lean+=.144*hit
    p.dz+=.081*hit
    at(p.posR,-.134,.791,.327,coil)
    at(p.toeR,-.592,.121,-.043,hit)
    fromShoulder(p,p.gripL,1,-.027,.094,.303,arc)
    fromShoulder(p,p.gripR,-1,.021,.15,.314,arc)
    b.reach=1.073
    return
  }
  fromShoulder(p,b.free,side,-.057*side,.124,.345,arc)
  at(rear?p.elbowL:p.elbowR,.47*side,-.931,.076,arc)
  if(high){
    // Short, close uppercut with a long upward follow through.
    p.dz+=.034*drive
    p.lean-=.247*through
    p.turn+=.213*drive
    at(p.gripR,-.286,.614,.338,coil)
    at(p.gripR,-.014,2.075,.513,through)
    b.reach=.952
  }else if(hammer){
    p.hip-=.082*coil
    p.dz+=.057*drive
    p.lean+=.172*hit
    p.nod-=.154*hit
    at(p.gripR,-.387,1.944,.159,coil)
    at(p.gripR,.117,sky?.78:1.091,.767,through)
    b.reach=1.09
  }else if(p.variant==='hook'){
    p.turn+=.302*drive
    p.waist+=.184*arc
    p.lean+=.123*hit
    at(p.gripR,-.467,sky?1.063:1.309,.23,coil)
    at(p.elbowR,-.88,sky?-.531:.158,-.27,drive)
    at(p.gripR,.26,sky?1.714:1.289,.746,through)
  }else{
    p.lean+=(rear?.127:.041)*hit
    p.dz+=(rear?.092:.034)*hit
    p.dx+=side*.097*hit
    at(b.tip,-side*.257,p.variant==='body'?.889:1.417,.411,coil)
    b.reach=rear?1.113:1.025
  }
}

// Dizzee lands the punches one at a time off a skipping base. On the
// fourth accent the back foot touches down, the fifth springs past it.
function offbeat(p,b,{at,fromShoulder,peak}){
  const {sky,step,end,side,hit,drive,coil,through,arc}=b
  const k=p.attack.contact
  const hop=peak(p.t,0,k*.54,k*.7,k+.081)
  if(!b.kick){
    const pop=step===5,dip=step===3
    p.hip+=(dip?-.115:pop?.122:.031)*drive+.059*hop
    p.lean+=(dip?.18:pop?-.102:.12)*hit
    p.nod+=(dip?-.174:pop?.063:-.09)*hit
    p.roll+=side*(.224*coil-.214*hit)
    p.turn+=side*(.327*hit-.191*through)
    p.dx+=side*.122*drive
    p.dz+=pop?.114*hit:.038*hit
    // Catch a beat at the ear, then throw the hand back as the punch lands.
    fromShoulder(p,b.free,side,side*.116,.194,.145,coil)
    fromShoulder(p,b.free,side,side*.183,pop?.109:-.155,pop?.247:-.302,drive)
    at(b.tip,-side*.374,dip?.877:1.276,.211,coil)
    if(sky){
      at(p.posL,.313,.469,-.454,arc)
      at(p.posR,-.247,.583,.207,arc)
    }else if(pop){
      at(p.posR,-.216,.423,-.412,arc)
      p.toeR.x+=.724*drive
      p.posL.z+=.143*drive
    }else{
      p.posL.y+=.171*hop
      p.posR.z+=(dip?-.127:.218)*drive
      p.toeL.x+=.474*hop
    }
    return
  }
  if(p.variant==='spin'){
    const flat=!!end
    p.lean+=(flat?-.238:.138)*hit;p.roll+=(flat?-.296:.394)*hit
    p.dz-=.111*hit;p.hip+=.076*hit
    p.gripL.y+=(flat?.335:-.547)*hit
    p.gripR.y+=(flat?-.294:.291)*hit
    at(p.posL,.177,flat?.831:.444,flat?-.501:.304,hit)
    p.toeL.x+=.568*hit
  }else{
    const up=p.variant==='rise',brake=p.variant==='axe',low=step===1
    p.roll+=(up?.367:brake?-.397:low?.146:-.252)*drive
    p.hip+=(low?-.152:up?.114:brake?.165:.034)*hit
    p.lean+=(up?-.179:low?.221:.057)*hit
    p.dz-=(brake||p.variant==='dive'?.13:.051)*hit
    fromShoulder(p,p.gripL,1,.116,.178,.223,drive)
    fromShoulder(p,p.gripR,-1,-.258,low?.054:-.229,-.284,drive)
    at(p.kneeR,-.803,.543,.396,arc)
    at(p.posR,-.392,brake?1.625:low?.913:.49,brake?.489:.259,coil)
    if(brake)at(p.posR,.071,.381,.838,through)
    if(sky){
      at(p.posL,.281,up?.341:.717,up?-.563:-.091,arc)
      p.toeL.x+=.556*drive
    }else{
      p.posL.y+=(up?.32:.144)*through
      p.toeL.x+=.416*through
      p.posL.z-=.183*through
    }
  }
}

// D Double E clips each first syllable and answers over the opposite
// shoulder. The second pop is in the chest and elbows, never a second hit.
function bluku(p,b,{at,fromShoulder,peak}){
  const {sky,step,end,side,arc,coil,hit,drive,through}=b
  const k=p.attack.contact
  const reply=step%2===0?1:-1
  const echo=peak(p.t,k+.104,k+.217,k+.254,k+.398)
  const project=p.variant==='hammer'
  p.hip+=reply*.075*drive-.061*coil
  p.roll+=reply*(.173*drive-.243*echo)
  p.turn+=reply*(.236*coil-.304*through)
  p.dz+=.061*hit-.073*through+.094*echo
  p.nod+=.142*drive-.185*echo
  if(p.variant==='spin'){
    p.gripL.y+=.239*hit;p.gripR.y-=.396*hit
    p.roll-=.382*hit;p.lean-=.121*hit
    at(p.posL,.123,.429,-.484,hit)
    p.dz-=.166*hit
    return
  }
  if(project){
    // Crouch with both hands held close, then thrust out from the chest.
    // An airborne answer cuts sharply down and a grounded one pushes away.
    p.turn=mix(p.turn,.205,arc)
    p.waist=mix(p.waist,-.237,arc)
    p.hip-=.131*coil
    p.dz+=.104*drive
    p.lean+=(sky?.099:.002)*hit
    p.nod-=.254*hit
    at(p.gripR,-.236,1.263,.27,coil)
    at(p.gripL,.129,1.426,.364,coil)
    at(p.gripL,.173,sky?1.155:1.393,.946,drive)
    at(p.gripR,-.206,sky?.731:1.266,.731,through)
    at(p.gripL,.306,sky?.911:1.554,.503,through)
    b.reach=1.019
    b.paired=true
  }else{
    // Free fist at the mouth, then flare the elbow as the strike recoils.
    fromShoulder(p,b.free,side,-side*.079,.176,.371,arc)
    fromShoulder(p,b.free,side,side*.205,.081,.231,echo)
    if(b.kick){
      const high=step===2||step===5
      p.dz-=.122*hit
      p.lean+=(high?-.254:.197)*hit
      p.tilt+=(high?-.164:.137)*hit
      p.roll+=(high?.293:-.139)*hit
      p.turn*=1-.417*drive
      at(p.posR,-.276,high?.416:.809,.163,coil)
      at(p.gripR,-.514,high?1.119:1.54,-.136,drive)
      if(!high)at(p.posR,-.211,.705,.308,through)
      if(!sky)p.posL.z+=.128*drive
    }else if(!sky){
      if(end==='launch'){
        p.hip+=.076*hit
        p.lean-=.169*hit;p.nod-=.202*drive
        at(p.gripR,-.327,.724,.352,coil)
        at(p.gripR,.095,2.177,.37,through)
        p.posL.y+=.271*through
        p.posR.z-=.161*drive
        b.reach=.958
      }else{
        p.lean+=.171*hit;p.nod-=.173*hit
        at(p.gripR,-.569,1.339,.208,coil)
        at(p.gripR,.232,1.434,.793,through)
        p.posR.z+=.194*drive
      }
    }else{
      p.lean+=reply*.093*hit
      at(b.tip,-side*.31,b.lead?.926:1.527,.245,coil)
    }
  }
  if(sky){
    at(p.posL,.276,reply>0?.628:.347,reply>0?.214:-.491,arc)
    p.toeL.x+=.463*drive
    if(!b.kick)at(p.posR,-.211,reply<0?.622:.347,reply<0?.264:-.451,arc)
  }
}
