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
function style(color,name,airName,speed,drop,low,high,ends,remixName,alternate,heavy,extra){
 const book={floor:{},sky:{}}
 // Derive the five inputs from the poses so the prompt always matches the
 // actual hand or foot. Shared openers have a single timing and damage value.
 function build(moves,airborne,remix=false,table=airborne?book.sky:book.floor){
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
   if(table===book.extension)return [finish('J','air',extra.slam),finish('K','alt',extra.away)]
   return [
     finish('J',airborne?'air':'launch',airborne?ends[2]:ends[0]),
     finish('K',airborne?'alt':remix?'remix':'ground',airborne?ends[3]:remix?heavy:ends[1])
   ]
 }
 const [launch,ground]=build(low,false)
 const [air,alt]=build(high,true)
 const [remixLaunch,remix]=build(alternate,false,true)
 const result={color,name,airName,launch,ground,air,alt,remix,remixLaunch,remixName,book,speed,drop}
 if(extra){
   // Only a confirmed transition can open the follow-up table. Blade
   // climbs again on Jump. Big Narstie drives back to the road on Dash.
   const trigger=extra.carry?'carry':'reup'
   const keys=air.slice(0,setupHits)+(extra.carry?'D':' ')
   result[trigger]={...(extra.carry||extra.kick),keys,airborne:true,[trigger]:true}
   result.extensionName=extra.name
   book.extension={}
   const [slam,away]=build(extra.links,!extra.carry,false,book.extension)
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
export function nextStrike(f,key){
 const letter=key==='light'?'J':'K',airborne=f.p.y>0
 const book=styles[f.id].book
 const table=f.extended?book.extension:airborne?book.sky:book.floor
 const prefix=f.chainAir===airborne?f.chain:''
 // A mistimed kick inside a string gets full recovery but no knockback.
 // The standalone heavy is still available from neutral.
 return table[prefix+letter]||(prefix?broken:singles)[letter]
}
export const buttonFor=letter=>letter==='J'?'light':'heavy'
