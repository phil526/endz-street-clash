// Shared by the arena, venue picker, combat rules and Street Run.
export const venues=[
  {name:'Brixton',area:'High Street',code:'SW9',time:'Day',genre:'UK rap',color:'#ffdf05',fog:0xb9d9f4,density:.0178,
    cue:'Classic rules',rule:'Classic rules',tip:'No stage bonuses. Use the kerbs to set up wall hits.'},
  {name:'Peckham',area:'Rooftop',code:'SE15',time:'Sunset',genre:'UK garage',color:'#ff9456',fog:0xff946e,density:.0088,
    cue:'Parry  +25 power',rule:'Perfect parry',tip:'Time your guard just before impact for 25 extra power.'},
  {name:'Camden Lock',area:'Canal Market',code:'NW1',time:'Rain',genre:'Drum & bass',color:'#48f8ff',fog:0x211c4a,density:.018,
    cue:'Hit six  +6 HP',rule:'Combo recovery',tip:'Finish a six-hit string to recover 6 HP. Air finishers count too.'},
  {name:'Bow',area:'Railway Arches',code:'E3',time:'Midnight',genre:'Grime',color:'#ff84de',fog:0x43285c,density:.021,
    cue:'Heavy ender  +6 damage',rule:'Bass boost',tip:'End a string with a heavy strike for 6 extra damage and stronger knockback.'}
]
const heavy=data=>['ground','remix','alt'].includes(data.finisher)
function notify(g,hero,label){
  g.bonus={hero,label,t:g.time}
  g.burst('guard',hero.p.clone().setY(hero.p.y+.72),venues[g.venue].color,.78,.31,hero.facing)
}
export function rewardParry(g,hero){
  if(g.venue!==1)return
  const amount=Math.min(25,100-hero.power)
  if(amount>0){
    hero.power+=amount
    notify(g,hero,'+'+Math.ceil(amount)+' POWER')
  }
}
export function venueHit(g,a,b,data){
  if(g.venue!==3||!heavy(data))return data
  return {...data,dmg:data.dmg+6,push:data.push*1.2}
}
export function rewardFinisher(g,a,b,data){
  if(g.venue===2){
    const heal=Math.min(6,(a.maxHp||100)-a.hp)
    if(heal<=0)return
    a.hp+=heal
    a.recoverable=Math.min(a.recoverable,100-a.hp)
    notify(g,a,'+'+heal+' HP')
  }else if(g.venue===3&&heavy(data)){
    notify(g,a,'BASS BOOST')
    g.burst('splat',b.p.clone().setY(.24),venues[3].color,1.1,.3,a.facing)
  }
}
