// Blade Brown. All targets are metres in the fighter's facing frame. The
// torso loads before the hit, then the striking hand or shoe changes level
// on its way through contact. The common carry pass handles angled enders.
export function blade(p,b,tools){
  const m=p.attack.blade
  if(!m)return
  const {drive,hit,prep,release,tip,air}=b
  const {at,fromShoulder,peak}=tools
  const k=p.attack.contact,t=p.t
  const height=p.attack.height/p.root.scale.y
  const chamber=peak(t,0,k*.5,k*.61,k)
  const follow=peak(t,k+.018,k+.154,k+.204,k+.436)
  const folded=peak(t,.04,k*.8,k+.125,.906)

  // The first three beats step in high, turn the rear shoulder through
  // the target, then dip on the outside of the guard for a shovel hook.
  if(m==='jab'||m==='straight'||m==='check'){
    const rear=m==='straight',stop=m==='check'
    p.hip-=(stop?.148:.025)*drive
    p.dz+=(stop?.058:rear?-.017:-.032)*drive
    p.lean+=(stop?.056:rear?-.076:-.084)*hit
    p.roll+=(rear?-.159:stop?.183:-.074)*drive
    p.turn+=(rear?.163:-.118)*hit
    p.nod+=(stop?-.216:rear?-.085:.069)*hit
    at(tip,rear?-.022:.046,height,stop?1.069:1.081,hit)
    if(rear){
      fromShoulder(p,p.gripL,1,-.042,.059,.342,drive)
      p.posR.y+=.079*drive;p.posR.z+=.154*drive;p.toeR.x+=.32*drive
    }else{
      fromShoulder(p,p.gripR,-1,.028,.092,.316,drive)
      p.posL.z+=(stop?.154:.079)*folded
      p.posR.z-=(stop?.073:.026)*folded
    }
  }else if(m==='shovel'||m==='rib'){
    const scoop=m==='shovel'
    p.hip-=(scoop?.091:.028)*chamber+(scoop?.068:.02)*drive
    p.roll+=(scoop?.335:-.236)*drive
    p.lean+=(scoop?.109:-.078)*drive
    p.nod-=.153*drive
    p.dz-=.018*drive
    p.turn-=.342*release
    at(tip,.276,.67,.321,chamber)
    at(tip,scoop?-.077:.073,height,1.056,hit)
    if(scoop)at(tip,-.03,1.408,.748,follow)
    else at(tip,.172,1.098,.374,follow)
    at(p.kneeL,.742,.09,.872,drive)
    p.posR.z-=.174*drive
    fromShoulder(p,p.gripR,-1,-.012,.178,.302,drive)
  }else if(m==='hook'||m==='airHook'||m==='over'){
    // Alternate a horizontal hook, a climbing hook and a descending right.
    const high=m==='airHook',over=m==='over'
    p.turn+=.341*hit+.274*release
    p.roll+=(high?.146:over?-.292:-.107)*drive
    p.hip-=(high?.193:.054)*chamber
    p.dz+=(over?.013:.074)*drive
    p.lean+=(over?.084:high?-.184:.02)*hit
    p.nod+=(over?-.235:high?.09:-.039)*hit
    at(tip,-.41,over?1.808:high?.994:1.359,.154,chamber)
    at(tip,.003,height,over?1:.944,hit)
    at(tip,.353,over?.924:high?1.685:1.421,.583,follow)
    at(p.elbowR,-1,over?.48:high?-.59:.126,-.274,drive)
    fromShoulder(p,p.gripL,1,.049,over?-.255:.01,over?-.287:.326,drive)
    if(air){
      at(p.posL,.244,over?.454:.66,over?-.481:.187,folded)
      at(p.posR,-.185,over?.526:.41,over?.225:-.453,folded)
    }else{
      p.posR.z+=.172*drive;p.toeR.y+=.485*drive
    }
  }else if(m==='launch'){
    // Drive the fist from below the waist and take both heels off the
    // pavement only after the hips have extended.
    p.hip-=.05*prep
    p.dz+=.061*drive
    p.turn+=.208*hit
    p.roll-=.133*drive
    p.lean-=.19*hit+.088*release
    p.nod-=.103*drive
    at(tip,-.28,.608,.235,chamber)
    at(tip,-.052,height+.078,.907,hit)
    at(tip,-.057,2.144,.374,follow)
    fromShoulder(p,p.gripL,1,.079,-.224,.227,drive)
    p.posL.y+=.34*follow;p.posL.z+=.185*follow
    p.posR.z-=.172*drive;p.toeR.x+=.299*folded
  }else if(m==='rush'){
    // Fold the elbow tight and make the rear shoulder lead the rush.
    // The short forearm stays across the ribs, catching the charge.
    p.hip+=-.086*folded+.083*follow;p.dz+=.182*drive
    p.turn+=.293*drive;p.roll-=.222*drive
    p.lean+=.253*drive-.318*follow;p.nod-=.184*drive
    at(tip,-.308,1.039,.079,chamber)
    at(tip,.091,height,1.013,drive)
    at(p.elbowR,-.693,-.181,1,drive)
    fromShoulder(p,p.gripL,1,.032,-.189,-.299,folded)
    at(p.posR,-.23,.218,-.418,drive)
    p.toeR.x+=.66*drive
  }else if(m==='airCross'||m==='jabUp'||m==='airRib'||m==='piston'){
    // Bicycle the knees opposite the punches. Keep the trailing leg long
    // on the cross and tuck under the body before the spinning kick.
    const rear=m==='airCross',up=m==='jabUp',short=m==='piston'
    p.lean+=(up?-.133:rear?-.057:short?.078:-.13)*drive
    p.roll+=(up?.271:rear?-.194:short?-.229:.235)*drive
    p.nod+=(up?-.114:rear?-.207:short?-.252:.041)*drive
    p.dz-=(short?.073:.014)*drive
    p.hip+=up?.107*drive:short?-.095*drive:0
    at(tip,rear?-.054:.018,height+(up?.085:.021),1.059,hit)
    const s=rear?1:-1
    fromShoulder(p,rear?p.gripL:p.gripR,s,s*.144,short?.078:-.163,up||rear?-.356:.285,drive)
    const lead=rear||short
    at(p.posL,.235,lead?.576:.29,lead?.297:-.438,folded)
    at(p.posR,-.214,lead?.37:.607,lead?-.625:.278,folded)
    p.toeL.x+=.389*folded;p.toeR.x+=.537*folded
  }else if(m==='drop'){
    // Two hands over one shoulder. Whip the trunk down through the target.
    p.hip+=.1*chamber;p.lean+=.143*drive+.099*follow
    p.roll-=.182*drive;p.nod-=.176*drive
    at(p.gripL,-.028,1.817,.057,chamber)
    at(tip,-.194,1.986,.082,chamber)
    at(p.gripL,.14,1.213,.817,hit)
    at(tip,-.031,height,1.053,hit)
    at(tip,.16,.757,.71,follow)
    at(p.posL,.268,.438,-.467,folded)
    at(p.posR,-.271,.733,-.144,folded)
    p.toeL.x+=.759*drive
  }else if(m==='blow'){
    p.hip+=.112*drive;p.lean+=.171*drive;p.turn+=.316*hit
    p.nod-=.214*drive;p.roll-=.118*release
    at(tip,-.385,1.46,-.196,chamber)
    at(tip,.048,height,1.087,drive)
    fromShoulder(p,p.gripL,1,.225,-.199,-.333,drive)
    at(p.posL,.26,.301,-.574,folded)
    at(p.posR,-.22,.464,.234,folded)
  }else bladeKick(p,b,m,tools,height,chamber,follow,folded)
}

function bladeKick(p,b,m,{at,fromShoulder,peak},height,chamber,follow,folded){
  const {drive,hit,tip,release,air}=b
  if(m==='low'||m==='sweep'||m==='snap'){
    const sweep=m==='sweep',snap=m==='snap'
    p.hip-=(sweep?.207:snap?0:.112)*drive
    p.lean+=(sweep?.303:snap?-.152:.12)*hit
    p.roll+=(sweep?-.435:snap?.197:-.203)*drive
    p.turn+=(sweep?.437:snap?-.181:.148)*drive
    p.dz-=.042*drive
    at(tip,-.261,sweep?.388:snap?1.106:.616,.179,chamber)
    at(tip,.032,height,1.065,hit)
    if(sweep)at(tip,.532,.463,.478,follow)
    at(p.toeR,snap?-.408:.21,sweep?.621:.279,-.272,hit)
    fromShoulder(p,p.gripR,-1,-.149,-.172,-.205,drive)
    fromShoulder(p,p.gripL,1,.014,.091,.316,drive)
    if(snap)at(p.posL,.234,.441,-.381,folded)
  }else if(m==='round'||m==='front'){
    const high=m==='round'
    p.lean+=(high?-.086:.196)*drive;p.roll+=(high?-.224:.29)*drive
    p.hip+=.039*hit;p.nod-=(high?.077:.216)*hit
    p.dz+=(high?.078:.009)*drive
    const arc=peak(p.t,.249,.341,.352,.471)
    at(tip,high?-.535:-.125,high?1.086:.913,.318,arc)
    at(tip,.022,height,1.069,hit*(1-arc))
    at(p.toeR,high?.416:-.518,high?.717:.131,high?-.725:.035,hit)
    fromShoulder(p,p.gripR,-1,-.087,high?-.221:.088,.294,drive)
    if(!high){
      at(p.posL,.215,.565,-.324,folded)
      fromShoulder(p,p.gripL,1,.247,-.174,-.31,drive)
    }
  }else if(p.variant==='spin'){
    // The hips, hands and feet already share a turn in the common spin.
    // Change the axis once the shoe clears the back of the pivot.
    const heel=m==='heel',scissor=m==='scissor',twist=m==='twist'
    p.hip+=(heel?-.089:twist?.091:.033)*hit
    p.roll+=(heel?-.363:scissor?.241:twist?-.527:-.123)*hit
    p.lean+=(scissor?-.184:twist?.247:.092)*hit
    p.dz-=.051*hit
    p.nod-=(twist?.165:.041)*hit
    at(tip,.036,height,1.084,hit)
    if(air){
      at(p.posL,.184,scissor?.848:.392,scissor?-.589:-.192,hit)
      p.toeL.x+=.695*hit
      p.gripR.y+=(twist?.327:-.186)*hit
      p.gripL.y+=(scissor?.329:-.257)*hit
    }else{
      p.gripL.y+=(heel?.124:-.353)*hit
      p.gripR.y+=(heel?-.287:.093)*hit
    }
  }else if(m==='kickUp'){
    p.hip+=.121*hit;p.dz-=.027*drive
    p.lean-=.286*drive+.257*release
    p.roll+=.237*hit;p.tilt-=.348*drive
    p.nod+=.199*drive
    at(tip,-.13,.61,.202,chamber)
    at(tip,-.035,height+.087,1.118,hit)
    at(tip,.041,2.009,.525,follow)
    at(p.posL,.189,.532,-.509,folded)
    p.toeL.x+=.627*drive
    at(p.gripL,.234,1.43,.44,drive)
    at(p.gripR,-.52,.804,-.212,drive)
  }else if(m==='spike'||m==='cannon'){
    // Heel-first dive or a flying side kick. The rear foot stays tucked
    // on the dive and trails out on the horizontal knock-away.
    const dive=m==='spike'
    p.hip+=(dive?.152:-.021)*hit;p.dz-=(dive?.145:.219)*drive
    p.lean+=(dive?-.216:.109)*drive
    p.roll+=(dive?.369:-.128)*drive
    p.nod+=(dive?.054:-.168)*hit
    at(tip,-.157,1.188,.26,chamber)
    at(tip,.021,dive?height-.084:height,1.091,hit)
    if(dive)at(tip,.034,.496,1.022,follow)
    at(p.posL,.268,dive?.807:.511,dive?-.073:-.453,folded)
    at(p.kneeL,.349,.518,1,folded)
    p.toeL.x+=.614*drive
    fromShoulder(p,p.gripR,-1,.064,.105,.276,drive)
    fromShoulder(p,p.gripL,1,.226,-.166,-.395,drive)
  }
}
