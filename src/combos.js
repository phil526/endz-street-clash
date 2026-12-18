// Each string has five linking strikes. The sixth button chooses the result:
// J launches on the street and slams in the air. K delivers heavy knockback.
const poses={
 punch:['punch',.38,1.64],body:['punch',.38,1.63],
 cross:['cross',.4,1.72],hook:['cross',.4,1.7],hammer:['cross',.4,1.76],
 uppercut:['uppercut',.435,1.73],drive:['uppercut',.435,1.76],
 kick:['kick',.46,1.93],flick:['kick',.46,1.88],rise:['kick',.46,1.85],
 spin:['kick',.46,1.97],dive:['kick',.46,1.99],axe:['kick',.46,1.96]
}
function hit(pose,length,dmg,push=1.12,stun=.39){
 const [act,contact,reach]=poses[pose]
 return {act,variant:pose===act?undefined:pose,contact,reach,length,dmg,push,stun}
}
const singles={J:hit('punch',.32,5,1.05,.29),K:hit('kick',.54,11,14,.65)}
const broken={J:{...singles.J,broken:true},K:{...hit('kick',.54,4,1.25,.29),broken:true}}
export const setupHits=5
// Time after a landed link to start the next move, excluding hit stop.
export const linkWindow=.75

// Derive the buttons from the striking limbs. A shared prefix always uses
// the first recorded motion, timing and damage, right up to the fork.
function build(table,airborne,moves,[punch,kick],remix=false,extension=false){
 let keys=''
 for(const move of moves){
   keys+=move.act==='kick'?'K':'J'
   if(!table[keys])table[keys]={...move,keys,airborne,link:true,remix}
 }
 const finish=(letter,finisher,move)=>{
   const path=keys+letter
   table[path]={...move,keys:path,airborne,remix,finisher}
   return path
 }
 const drops=airborne||extension
 return [
   finish('J',drops?'air':'launch',punch),
   finish('K',drops?'alt':remix?'remix':'ground',kick)
 ]
}
function style(color,name,airName,speed,drop,low,high,ends,remixName,alternate,heavy,extra){
 const book={floor:{},sky:{}}
 const [launch,ground]=build(book.floor,false,low,ends)
 const [air,alt]=build(book.sky,true,high,ends.slice(2))
 const [remixLaunch,remix]=build(book.floor,false,alternate,[ends[0],heavy],true)
 const result={color,name,airName,launch,ground,air,alt,remix,remixLaunch,remixName,book,speed,drop}
 if(extra){
   // Only a confirmed transition can open the follow-up table. Blade
   // climbs again on Jump. Big Narstie drives back to the road on Dash.
   const trigger=extra.carry?'carry':'reup'
   const keys=air.slice(0,setupHits)+(extra.carry?'D':' ')
   result[trigger]={...(extra.carry||extra.kick),keys,airborne:true,[trigger]:true}
   result.extensionName=extra.name
   book.extension={}
   const [slam,away]=build(book.extension,!extra.carry,extra.links,[extra.slam,extra.away],false,true)
   result.extension=slam;result.extensionAlt=away
 }
 return result
}
// Blade's timing and contact targets are shared by the pose, simulation
// and hit reaction. Heights are relative to the defender's feet.
function blade(name,pose,length,dmg,height,push=1.16,stun=.41){
 return {...hit(pose,length,dmg,push,stun),blade:name,height}
}
function bass(name,pose,length,dmg,height,push=1.14,stun=.41){
 const armour=['club','haymaker','sweep','wind','quake'].includes(name)
 return {...hit(pose,length,dmg,push,stun),narstie:name,height,armour}
}
export const styles=[
 // Jay · Switch Step, JKKJJ / JJKKJ, then KJJKJ in the air.
 style('#35ebff','Switch Step','Skyline',10.4,-23,
   [hit('punch',.3,5),hit('flick',.36,3),hit('kick',.34,2),hit('body',.28,2),hit('cross',.31,3)],
   [hit('flick',.34,3),hit('body',.3,2),hit('cross',.29,2),hit('kick',.33,2),hit('punch',.28,2)],
   [hit('rise',.5,9,4.6,1.18),hit('hook',.46,11,13,.66),
    hit('hammer',.51,12,7,.86),hit('spin',.48,10,19,.78)],
   'Breakneck',[hit('punch',.3,5),hit('cross',.288,3),hit('kick',.34,2),hit('flick',.315,3),hit('body',.28,2)],
   hit('punch',.44,11,15,.71)),
 // Ren · Backspin, KJKJK / KKJKJ, then JKJJK.
 style('#ff55bd','Backspin','Freefall',11,-25,
   [hit('spin',.39,6),hit('body',.29,2),hit('flick',.31,2),hit('cross',.29,2),hit('kick',.34,3)],
   [hit('punch',.3,3),hit('spin',.36,2),hit('body',.29,2),hit('cross',.31,2),hit('flick',.32,2)],
   [hit('rise',.49,9,5,1.17),hit('cross',.43,10,14,.62),
    hit('axe',.53,12,8,.81),hit('hook',.42,10,20,.8)],
   'Needle Drop',[hit('spin',.39,6),hit('flick',.322,2),hit('hook',.314,3),hit('kick',.34,2),hit('body',.3,2)],
   hit('spin',.512,11,16,.72)),
 // Giggs · Peckham Pressure, JJKJJ / JKJJJ, then JJJJK.
 style('#ffca0a','Peckham Pressure','High Rise',10.1,-20,
   [hit('punch',.32,5,1.05),hit('cross',.36,3,1.3),hit('kick',.37,3),hit('body',.308,2),hit('hook',.33,2)],
   [hit('body',.32,3),hit('hook',.355,2),hit('punch',.31,2),hit('cross',.34,2),hit('flick',.35,2)],
   [hit('uppercut',.56,9,4.8,1.15),hit('hook',.51,11,16,.66),
    hit('dive',.54,11,14,.72),hit('cross',.44,10,21,.77)],
   'Low End',[hit('punch',.32,5,1.05),hit('kick',.37,3),hit('body',.308,2),hit('hook',.33,3),hit('punch',.3,2)],
   hit('hammer',.534,11,17,.78)),
 // Big Narstie · Base Defence JJJJJ / Buss Down KJJJJ. Finish Heavy
 // Rain JJKKK with Dash to carry, catch the rebound with Reload JJKJJ.
 style('#ff792a','Base Defence','Heavy Rain',9.95,-30,
   [bass('check','punch',.32,5,1.48),bass('dig','body',.302,2,1),
    bass('club','hook',.414,3,1.52),bass('gut','body',.294,2,1.13),
    bass('haymaker','hammer',.425,3,1.54,1.45,.49)],
   [bass('airHook','hook',.345,2,1.54),bass('airDig','body',.298,2,1.05),
    bass('knee','rise',.32,2,1.18),bass('press','kick',.343,2,1.36),bass('axe','axe',.385,2,1.5,1.07,.49)],
   [bass('launch','drive',.56,10,1.31,5.5,1.23),bass('barge','cross',.565,13,1.28,19,.77),
    bass('spike','hammer',.586,13,1.46,6,.94),bass('boom','cross',.55,11,1.43,24,.89)],
   'Buss Down',[bass('boot','kick',.42,6,1.14),bass('scoop','drive',.34,2,1.19),
    bass('cuff','punch',.32,2,1.6),bass('shovel','body',.303,2,.96),bass('sweep','hook',.41,3,1.41,1.41,.49)],
   bass('clap','hammer',.571,13,1.45,18,.77),{
     name:'Reload',carry:bass('carry','drive',.52,4,1.44,8,.99),
     links:[bass('catch','uppercut',.34,2,1.32),bass('slap','punch',.325,1,1.44),
       bass('stamp','flick',.349,1,.86),bass('hook','hook',.347,1,1.51),bass('wind','body',.379,2,1.12,1.1,.53)],
     slam:bass('quake','hammer',.584,10,1.42,3.85,.94),away:bass('train','cross',.56,10,1.32,23,.79)
   }),
 // Blade Brown · Cut Through, JJJKK / KKJJJ. Red Line, KJKJJ.
 // A second jump on the fifth air link opens Double Up, JKJJK.
 style('#ff4056','Cut Through','Red Line',10.7,-25,
   [blade('jab','punch',.27,4,1.54),blade('straight','cross',.292,3,1.51,1.33),
    blade('shovel','body',.303,2,.99),blade('low','flick',.322,2,.73),blade('round','kick',.367,3,1.5,1.46)],
   [blade('front','kick',.336,2,1.28),blade('airCross','cross',.284,2,1.54),
    blade('scissor','spin',.383,3,1.46),blade('airRib','body',.273,1,1.03),blade('airHook','hook',.318,2,1.49)],
   [blade('launch','drive',.51,9,1.36,6.55,1.21),blade('rush','hammer',.538,12,1.34,18.7,.74),
    blade('spike','dive',.54,12,1.19,10.8,.9),blade('blow','hammer',.479,10,1.53,21,.76)],
   'Triple Stack',[blade('sweep','flick',.335,5,.68),blade('wheel','spin',.378,3,1.57),
    blade('rib','body',.295,2,1.03),blade('hook','hook',.316,2,1.53),blade('check','punch',.26,2,1.42)],
   blade('heel','spin',.56,12,1.51,17.9,.72),{
     name:'Double Up',
     kick:blade('kickUp','rise',.475,3,1.41,2.36,.73),
     links:[blade('jabUp','punch',.266,1,1.53),blade('snap','flick',.302,1,1.17),
       blade('over','hook',.342,2,1.59),blade('piston','body',.28,1,.98),blade('twist','spin',.37,2,1.42)],
     slam:blade('drop','hammer',.542,11,1.55,7.6,.97),away:blade('cannon','dive',.515,10,1.16,23,.86)
   }),
 // Dizzee Rascal · Double Time, JJJKJ / JKKJK, then JKJKK.
 style('#c0fb2b','Double Time','Pirate Signal',11.2,-22,
   [hit('punch',.252,4),hit('hook',.275,2),hit('body',.248,2),hit('flick',.302,3),hit('cross',.26,3)],
   [hit('body',.258,3),hit('flick',.304,2),hit('punch',.254,2),hit('kick',.31,2),hit('spin',.336,2)],
   [hit('rise',.458,8,4.35,1.14),hit('cross',.379,10,14,.63),
    hit('dive',.49,11,9,.76),hit('hook',.38,9,19,.71)],
   'Off Air',[hit('punch',.252,4),hit('flick',.302,2),hit('spin',.341,3),hit('cross',.259,2),hit('kick',.31,3)],
   hit('axe',.481,11,14,.66)),
 // D Double E · Newham Swing, JKJKJ / JJKJK, then KJJJK.
 style('#39f8dc','Newham Swing','Echo Drop',10.7,-23,
   [hit('body',.275,4),hit('flick',.31,2),hit('hook',.29,3),hit('kick',.325,3),hit('punch',.27,2)],
   [hit('flick',.308,3),hit('body',.26,2),hit('cross',.275,2),hit('punch',.266,2),hit('kick',.333,2)],
   [hit('rise',.48,8,4.7,1.18),hit('hammer',.415,10,15,.64),
    hit('dive',.5,11,10,.8),hit('hook',.425,9,20,.73)],
   'Call Back',[hit('body',.275,4),hit('cross',.286,2),hit('flick',.325,3),hit('punch',.256,2),hit('kick',.326,3)],
   hit('kick',.492,11,15,.74))
]
// Each signature adds a third ground path and a second aerial path.
// Heights are measured from the target's feet. The sixth strike has its
// own impulse, so the choice of finisher changes the spacing after a hit.
function beat(pose,length,dmg,height,push=1.12,stun=.41){
 return {...hit(pose,length,dmg,push,stun),height,solo:true}
}
function signature(id,soloName,soloTip,opening,branch,air){
 const style=styles[id],{floor,sky}=style.book
 const prefix=Array.from(opening,(_,i)=>floor[opening.slice(0,i+1)])
 const ground=prefix.concat(branch)
 const [soloLaunch,solo]=build(floor,false,ground.slice(0,setupHits),ground.slice(setupHits))
 const [soloAir,soloAlt]=build(sky,true,air.slice(0,setupHits),air.slice(setupHits))
 Object.assign(style,{soloName,soloTip,soloLaunch,solo,soloAir,soloAlt})
}
// Jay builds speed off a three-punch start, then vaults off the lead leg.
signature(0,'Fast Lane','Three punches into a sprint. Finish with a flying kick.','JJ',[
 beat('body',.302,2,1.03),beat('flick',.31,2,.92),
 beat('kick',.353,3,1.46),beat('rise',.49,9,1.51,5.78,1.2),beat('dive',.505,11,1.26,18,.71)
],[
 beat('punch',.296,2,1.46),beat('body',.278,2,1.03),beat('kick',.334,2,1.22),
 beat('spin',.356,3,1.54),beat('hook',.304,2,1.49),
 beat('dive',.51,11,1.17,9,.83),beat('cross',.435,10,1.55,22,.75)
])
// Ren brakes on the second kick and reverses her spin on the third.
signature(1,'Spin Cycle','Three kicks change direction before the low punch.','KK',[
 beat('spin',.407,3,1.53),beat('hook',.318,2,1.46),
 beat('body',.309,2,.97),beat('rise',.51,9,1.38,5.15,1.21),beat('spin',.549,11,1.56,17,.77)
],[
 beat('flick',.304,2,1.26),beat('hook',.316,2,1.46),beat('kick',.346,2,1.13),
 beat('spin',.372,3,1.56),beat('body',.292,2,1.05),
 beat('axe',.535,11,1.51,6.9,.91),beat('spin',.485,10,1.48,21,.86)
])
// Giggs keeps advancing behind a guard. The boot sets up the big right.
signature(2,'Walk Down','Box high and low. Plant the boot, then swing through.','JJ',[
 beat('body',.325,2,1),beat('hook',.37,3,1.55),
 beat('kick',.398,2,1.08,1.31,.47),beat('drive',.563,9,1.39,5.03,1.21),beat('hammer',.553,12,1.49,18,.79)
],[
 beat('kick',.36,3,1.22),beat('body',.308,2,1.06),beat('cross',.343,2,1.49),
 beat('punch',.312,2,1.54),beat('hook',.369,2,1.45),
 beat('hammer',.566,11,1.51,6.2,.94),beat('drive',.49,10,1.39,23,.81)
])
// Narstie's two loaded swings can absorb a normal during their wind-up.
signature(3,'Big Step','Stomp twice. Brace for the overhead and shake the street.','K',[
 beat('axe',.413,2,.75),beat('body',.319,2,1.01),{...beat('hammer',.415,3,1.56),armour:true},
 beat('kick',.39,2,1.13,1.45,.49),beat('drive',.565,10,1.28,5.42,1.23),
 {...beat('hammer',.581,13,1.33,18.2,.81),armour:true}
],[
 beat('rise',.365,2,1.31),beat('hook',.343,2,1.5),beat('dive',.378,2,1.19),
 beat('body',.316,2,1.04),beat('cross',.362,2,1.52),
 beat('hammer',.58,13,1.47,6,.94),beat('cross',.565,11,1.4,23,.89)
])
signature(4,'Quick Flip','Jab, then kick low, middle and high before the hook.','J',[
 beat('flick',.301,2,.68),beat('kick',.326,2,1.12),beat('spin',.364,3,1.59),
 beat('hook',.302,2,1.49),beat('drive',.506,9,1.36,6.02,1.21),beat('spin',.539,12,1.53,18.8,.78)
],[
 beat('punch',.279,2,1.55),beat('cross',.288,2,1.46),beat('flick',.303,2,.9),
 beat('body',.296,2,1),beat('rise',.367,2,1.44),
 beat('axe',.552,12,1.5,9.3,.94),beat('dive',.516,10,1.16,23,.86)
])
signature(5,'Offbeat','Skip off the first kick into a three-punch burst.','JK',[
 beat('body',.27,2,1.02),beat('cross',.284,3,1.5),
 beat('punch',.256,2,1.46),beat('rise',.46,8,1.42,5.32,1.2),beat('axe',.489,11,1.51,16,.73)
],[
 beat('flick',.298,2,1.05),beat('spin',.355,3,1.54),beat('kick',.302,2,1.25),
 beat('hook',.27,2,1.48),beat('rise',.329,2,1.4),
 beat('dive',.493,11,1.16,10,.77),beat('spin',.453,10,1.51,21,.81)
])
signature(6,'Bluku','Two punches, two kicks. Answer with a hook and a sonic blast.','JJK',[
 beat('kick',.325,3,1.24),
 beat('hook',.292,2,1.53),beat('uppercut',.483,9,1.53,5.24,1.2),beat('hammer',.494,11,1.37,17,.73)
],[
 beat('kick',.322,2,1.21),beat('flick',.305,2,1.55),beat('body',.272,2,.99),
 beat('cross',.294,2,1.5),beat('rise',.342,3,1.49),
 beat('hammer',.496,11,1.37,8,.88),beat('spin',.441,10,1.51,21,.77)
])

export function nextStrike(f,key){
 const letter=key==='light'?'J':'K',airborne=f.p.y>0
 const book=styles[f.id].book
 const table=f.extended?book.extension:airborne?book.sky:book.floor
 const prefix=f.chainAir===airborne?f.chain:''
 // A mistimed kick inside a string gets full recovery but no knockback.
 // The standalone heavy is still available from neutral.
 return table[prefix+letter]||(prefix?broken:singles)[letter]
}
// Easy mode suggests one route without entering any commands. If the
// player chooses another branch, follow the confirmed prefix instead.
export function nextCue(f){
 if(!f.combo||f.queue.length||f.attack&&f.connected!==true)return ''
 const s=styles[f.id]
 if(f.follow)return ' '
 if(f.chain){
   const choices=f.extended?[s.extension]:f.chainAir?[s.soloAir,s.air]:[s.soloLaunch,s.launch,s.remixLaunch]
   const path=choices.find(keys=>keys.startsWith(f.chain))
   return path?.[f.chain.length]||''
 }
 if(f.extended&&f.combo===12&&!f.haul)return s.extension[0]
 if(f.chased&&f.hover&&!f.airAttacks&&!f.extended)return (f.soloLaunch?s.soloAir:s.air)[0]
 return ''
}
export const buttonFor=letter=>letter==='J'?'light':'heavy'
