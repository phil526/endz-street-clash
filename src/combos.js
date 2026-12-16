// Each pair of routes has a shared opening. The last button determines
// the direction of the hit. Letters are the same on the pad and keyboard.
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
function style(color,name,airName,launch,air,low,high,ends,speed,drop,remixName,remix,coda){
 const branch=keys=>keys.slice(0,-1)+(keys.endsWith('J')?'K':'J')
 const ground=branch(launch),alt=branch(air)
 const routes={launch,ground,air,alt}
 const book={floor:{},sky:{}}
 for(const [i,route] of ['launch','ground','air','alt'].entries()){
   const path=routes[route],airborne=i>1,table=airborne?book.sky:book.floor
   const series=airborne?high:low
   for(let j=0;j<series.length;j++){
     const keys=path.slice(0,j+1)
     table[keys]={...series[j],keys,airborne,link:true}
   }
   table[path]={...ends[i],keys:path,airborne,finisher:route}
 }
 // The remix branches off after the first hit. Keep that opener shared
 // so choosing the next button never rewrites a punch already in flight.
 const floor=book.floor
 if(!floor[remix[0]])floor[remix[0]]={...singles[remix[0]],keys:remix[0],airborne:false,link:true}
 for(const [i,move] of coda.entries()){
   const keys=remix.slice(0,i+2)
   floor[keys]={...move,keys,airborne:false,remix:true,
     ...(keys===remix?{finisher:'remix'}:{link:true})}
 }
 return {color,name,airName,...routes,remix,remixName,book,speed,drop}
}
export const styles=[
 // Jay · alternate hands and feet, then send the rival straight down.
 style('#35ebff','Switch Step','Skyline','JKK','KJJ',
   [hit('punch',.3,5),hit('flick',.36,6)],
   [hit('flick',.34,6),hit('body',.3,5)],
   [hit('rise',.5,9,4.6,1.18),hit('hook',.46,11,13,.66),
    hit('hammer',.51,12,7,.86),hit('spin',.48,10,19,.78)],25,-23,
   'Breakneck','JJKJ',[hit('cross',.288,5),hit('kick',.34,6),hit('punch',.44,10,15,.71)]),
 // Ren · open with a turning heel, then tuck into a body shot.
 style('#ff55bd','Backspin','Freefall','KJK','JKK',
   [hit('spin',.39,6),hit('body',.29,5)],
   [hit('punch',.3,5),hit('spin',.36,6)],
   [hit('rise',.49,9,5,1.17),hit('cross',.43,10,14,.62),
    hit('axe',.53,12,8,.81),hit('hook',.42,10,20,.8)],27,-25,
   'Needle Drop','KKJK',[hit('flick',.322,5),hit('hook',.314,5),hit('spin',.512,10,16,.72)]),
 // Giggs · classic one-two into a rising right or a wide hook.
 style('#ffca0a','Peckham Pressure','High Rise','JJK','JJK',
   [hit('punch',.32,5,1.05),hit('cross',.36,6,1.3)],
   [hit('body',.32,5),hit('hook',.355,6)],
   [hit('uppercut',.56,9,4.8,1.15),hit('hook',.51,11,16,.66),
    hit('dive',.54,11,14,.72),hit('cross',.44,10,21,.77)],25.4,-20,
   'Low End','JKJJJ',[hit('kick',.37,5),hit('body',.308,4),hit('hook',.33,4),hit('hammer',.534,10,17,.78)]),
 // Big Narstie · short strings with long recovery and heavy knockback.
 style('#ff792a','Heavyweight','Thunder Drop','KJ','KK',
   [hit('kick',.449,9,1.58,.49)],
   [hit('flick',.421,9,1.4,.48)],
   [hit('drive',.614,10,5.6,1.25),hit('spin',.605,12,19,.7),
    hit('axe',.595,13,6,.94),hit('hook',.553,11,24,.89)],24,-29,
   'Bassline','JKKJ',[hit('kick',.395,6),hit('flick',.36,5),hit('cross',.534,11,17,.75)]),
 // Blade Brown · a quick kick sets up a turning strike and a delayed finisher.
 style('#ff4056','Cut Through','Red Line','KKJ','KKK',
   [hit('flick',.35,5),hit('spin',.402,7)],
   [hit('kick',.36,6),hit('flick',.329,5)],
   [hit('drive',.54,9,5.55,1.18),hit('axe',.58,11,17,.7),
    hit('dive',.529,12,11,.89),hit('hammer',.5,10,20,.74)],26,-24,
   'Triple Stack','KJKK',[hit('body',.292,4),hit('kick',.354,6),hit('spin',.518,11,16,.7)]),
 // Dizzee Rascal · fast four-count flurries on the street and in the air.
 style('#c0fb2b','Double Time','Pirate Signal','JJJK','JKJK',
   [hit('punch',.252,4),hit('hook',.275,4),hit('body',.248,4)],
   [hit('body',.258,4),hit('flick',.304,4),hit('punch',.254,4)],
   [hit('rise',.458,8,4.35,1.14),hit('cross',.379,10,14,.63),
    hit('dive',.49,11,9,.76),hit('hook',.38,9,19,.71)],26.5,-22,
   'Off Air','JKKJK',[hit('flick',.302,4),hit('spin',.341,4),hit('cross',.259,4),hit('axe',.481,10,14,.66)]),
 // D Double E · alternate on the ground and double up on punches in the air.
 style('#39f8dc','Newham Swing','Echo Drop','JKJK','KJJK',
   [hit('body',.275,4),hit('flick',.31,4),hit('hook',.29,4)],
   [hit('flick',.308,4),hit('body',.26,4),hit('cross',.275,4)],
   [hit('rise',.48,8,4.7,1.18),hit('hammer',.415,10,15,.64),
    hit('dive',.5,11,10,.8),hit('hook',.425,9,20,.73)],25.8,-23,
   'Call Back','JJKJK',[hit('cross',.286,4),hit('flick',.325,4),hit('punch',.256,4),hit('kick',.492,10,15,.74)])
]
export function nextStrike(f,key){
 const letter=key==='light'?'J':'K',airborne=f.p.y>0
 const table=styles[f.id].book[airborne?'sky':'floor']
 const prefix=f.chainAir===airborne?f.chain:''
 // Breaking the pattern gives a single attack with full recovery.
 return table[prefix+letter]||singles[letter]
}
export const buttonFor=letter=>letter==='J'?'light':'heavy'
