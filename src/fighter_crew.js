import {wardrobe,wardrobeSleeves} from './wardrobe.js';
import {waveJacket} from './double_e.js';
// Alternate fighters share the same joint layout, but each has its own
// proportions, facial structure, haircut, clothing and stance.
const ice=0x6de9ff, purple=0x984ff4, red=0xeb283a, ink=0x121121, navy=0x20273f,
  white=0xfaf8f2;
export const crew=[
  null,null,
  {name:'Giggs',height:1.095,build:.94,depth:1,headWidth:1.02,headHeight:1.05,
    skin:0x8d4a32,cheek:0x582a24,light:0xbc7149,
    cut:'puffer',jacket:0x212532,shade:0x0e101e,tee:0xaeb1bb,sleeve:0x232835,
    pants:0xabb5c7,pantShade:0x748098,accent:ice,trainers:white,distressed:true,
    chain:'silver',stance:0},
  {name:'Big Narstie',height:1.035,build:1.445,depth:1.51,headWidth:1.16,headHeight:1.085,
    skin:0x81402d,cheek:0x52261f,light:0xb06648,
    cut:'tee',jacket:0xc8c9d5,shade:0x9294a6,tee:0xc8c9d5,sleeve:0xc8c9d5,
    pants:0x323043,pantShade:0x211f2f,accent:purple,trainers:white,chain:'double',watch:true,stance:1},
  {name:'Blade Brown',height:1.052,build:1.155,depth:1.13,headWidth:1.055,headHeight:1.02,
    skin:0xa65437,cheek:0x753329,light:0xd47b52,
    cut:'track',jacket:red,shade:0x941b2f,tee:white,sleeve:navy,stripes:red,
    pants:0x1b1b28,pantShade:0x10121d,accent:red,trainers:ink,watch:true,stance:2},
  {name:'Dizzee Rascal',height:1.006,build:.996,depth:1.035,headWidth:1.028,headHeight:1.003,
    skin:0x83432d,cheek:0x50241f,light:0xb6734c,
    cut:'parka',jacket:0xc9ac6c,shade:0x796042,tee:0x1b2423,sleeve:0xc9ac6c,
    pants:0x29392e,pantShade:0x14231e,accent:0xc2ef34,trainers:white,earrings:true,stance:3},
  {name:'D Double E',height:1.064,build:.915,depth:.972,headWidth:.949,headHeight:1.043,
    skin:0xa45e3c,cheek:0x723626,light:0xe39863,
    cut:'wave',jacket:0x162740,shade:0x0b1426,tee:0x174bfa,sleeve:0x19304a,
    pants:0x1a1d2a,pantShade:0x0d0f1c,accent:0x19e6ee,trainers:white,stance:4},
];

export function dress(c,h){
  if(c.cut==='wave')return waveJacket(c,h);
  return wardrobe(c,h);
}

export function sleeves(c,s,h){
  if(c.cut!=='wave')return wardrobeSleeves(c,s,h);
  const {upper,fore,loft}=h;
  const {sleeve,accent}=c;
  h.style(upper,0,.016,2);
  h.style(fore,0,.016,2);
  loft(upper,sleeve,[[-.337,.069,.07],[-.276,.081,.085],[-.251,.09,.093],[-.168,.101,.104],[-.153,.089,.091],[-.123,.103,.108],[-.029,.116,.112],[.034,.107,.099],[.079,.069,.067],[.091,.023,.022]],12,.004);
  loft(fore,sleeve,[[-.226,.056,.054],[-.203,.077,.077],[-.168,.07,.079],[-.132,.079,.081],[-.067,.083,.088],[.002,.078,.071],[.042,.058,.053],[.065,.029,.029]],12,.004);
  h.style(upper);
  h.style(fore);
  loft(fore,ink,[[-.256,.053,.056],[-.2,.065,.068]],12,.002);
  loft(fore,accent,[[-.244,.058,.06],[-.239,.059,.062]],12,.0008);
}
