// The buttons stay constant. Each fighter has their own score of preliminary
// contacts, followed by one resolving hit at 1.95 on the animation clock.
function move(name,short,tip,color,beats,dmg,push,lift){
 return {name,short,tip,color,beats,hits:beats.length+1,dmg,push,lift}
}
export const kits=[
 {
   genre:'Drum & bass',pose:'Track Salute',
   rush:move('Break Rush','Break','Sprint into a rising knee',0x1ddfff,[1.43,1.57,1.72],28,24,8),
   fall:move('Air Current','Current','Twin updrafts lift both fighters',0x63faff,[1.59],30,0,13.4),
   crossfire:move('Pulse Rail','Pulse','Cross two electric beams',0x36ceff,[1.54,1.74],29,26,6.6)
 },{
   genre:'Turntablism',pose:'One Ear In',
   rush:move('Scratch Run','Scratch','Spin through a triple heel rush',0xff439f,[1.49,1.71],29,21,9.5),
   fall:move('Rewind','Rewind','Reverse into a rising cyclone',0xda5bff,[1.54,1.77],29,0,13.9),
   crossfire:move('Vinyl Vortex','Vinyl','Pull them in, then spin them out',0xff43bf,[1.32,1.48,1.65,1.8],30,25,10.3)
 },{
   genre:'UK rap',pose:'Silent Nod',
   rush:move('Hollow Step','Hollow','Slip in with two heavy hooks',0xffc814,[1.54],28,24,8.6),
   fall:move('Tower Block','Tower','Raise a tower under your rival',0xffad19,[],31,0,12.8),
   crossfire:move('Landlord','Land','Stomp a bassline down the street',0xffcf36,[1.61],31,27,6.4)
 },{
   genre:'Bassline grime',pose:'Crowd Roar',
   rush:move('Buss Up','Buss Up','Charge with a shoulder barge',0xff7524,[],31,27,7.6),
   fall:move('Bass Drop','Bass','Pound the ground for a bass lift',0xff9535,[1.52],32,0,12.6),
   crossfire:move('BDL Quake','Quake','Clap out three speaker shocks',0xff681c,[1.41,1.68],32,23,11.8)
 },{
   genre:'UK trap',pose:'Watch Check',
   rush:move('Trap Step','Trap','Cut angles in a tight triplet',0xff2249,[1.46,1.67],29,24.5,7.7),
   fall:move('Prism Lift','Prism','Sweep up a staircase of prisms',0xff3640,[1.55,1.69],30,0,14.4),
   crossfire:move('Paper Storm','Storm','Whip up a cyclone of banknotes',0xfa233b,[1.35,1.46,1.56,1.73,1.84],30,22,9.7)
 },{
   genre:'Pirate radio',pose:'On Air',
   rush:move('Double Speed','Speed','Six strikes at double time',0xc7ff19,[1.418,1.51,1.61,1.708,1.8],28,20,9.1),
   fall:move('Siren Rise','Siren','Send them up in a siren spiral',0xd4ff35,[1.39,1.54,1.69,1.82],29,0,15.2),
   crossfire:move('Radio Riot','Radio','Jolt them with rapid FM bursts',0xa6ff27,[1.29,1.39,1.49,1.61,1.72,1.83],29,24,10.4)
 },{
   genre:'Grime MC',pose:'Mic Drop',
   rush:move('Echo Step','Echo','Echo two pairs, finish with a kick',0x1ceafa,[1.425,1.507,1.675,1.759],29,22,9.3),
   fall:move('Wheel Up','Wheel','Lift them on stacked sound waves',0x16fbe3,[1.47,1.55,1.69,1.77],31,0,13.5),
   crossfire:move('Sonic Shout','Sonic','“Ooooh, ooooh, dirt-t-t-y!”',0x20efff,[.48,1.06],31,26,8.6)
 }
]
// The bounce gives time for two piston punches and an uppercut before
// the closing double hammer. Ordinary BDL Quake still fires three claps.
const reloadQuake={...kits[3].crossfire,beats:[1.15,1.405,1.655],hits:4,dmg:21,push:12,lift:-18}
export const specialFor=(id,type,quake=false)=>quake?reloadQuake:kits[id][type==='sonic'?'crossfire':type]
