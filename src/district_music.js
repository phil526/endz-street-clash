// Original stage arrangements. Pitched samples are rooted at C4 (keys,
// strings, glass, reed), F1 (bass) or F2 (growl, reese). All voices play
// through the game's score bus, so the fight can duck an entire mix.
const {sin,exp,PI}=Math
const tau=2*PI
export const districtPatches={
  // Short, rounded organ bass for the skips in the two-step rhythm.
  organ:[1.08,layer=>{
    layer(0,1.08,.72,.008,2.6,t=>{
      const p=tau*43.654*t
      return sin(p)+.38*sin(2*p)+.42*sin(3*p)+.15*sin(6*p)+.42*exp(-24*t)*sin(8*p)
    })
  }],
  // A struck tine with a glassy attack, then a more distant second voice.
  glass:[1.8,layer=>{
    layer(0,1.8,.55,.004,2.42,t=>{
      const p=tau*261.626*t
      return sin(p+exp(-17*t)*sin(3.007*p))+.31*sin(2.003*p)+.15*exp(-7*t)*sin(5.013*p)
    })
    layer(.066,1.69,.18,.088,2.34,t=>sin(tau*262.8*t))
  }],
  // Nasal square lead, starting sharp and settling onto a vibrating note.
  reed:[1.2,layer=>{
    layer(0,1.2,.62,.011,2.15,t=>{
      const p=tau*(261.626*t+.61*(1-exp(-46*t))+.053*sin(34*t))
      return sin(p)+.49*sin(3*p)+.18*sin(5*p)+.32*sin(1.014*p)
    })
  }]
}

// The first figure in each pair is the root in MIDI notes. The chord
// voicings leave out the lowest octave for the moving bass parts.
const changes=[
  [37,[53,56,60,63]], [39,[55,58,60,65]],
  [29,[53,56,60,67]], [32,[55,58,60,63]],
  [34,[53,56,60,61]], [37,[53,56,60,63]],
  [39,[55,58,60,65]], [36,[52,55,58,61]]
]
const rooftop=[
  [[2,72],[5,68],[7,65],[11,63]], [[1,67],[3,70],[10,72]],
  [[2,75],[5,72],[7,68],[14,67]], [[1,68],[7,63]],
  [[2,72],[5,68],[7,65],[11,61]], [[1,63],[5,65],[10,68]],
  [[2,67],[5,63],[10,70],[13,72]], [[2,67],[7,64],[14,60]]
]
function peckham(bar,s,play){
  const b=bar%8, [root,chord]=changes[b], answer=bar%16>=8
  const backbeat=s===4||s===12
  if(s===0||s===(b%2?9:10)||s===7&&b%4===2||s===14&&b%4===3)play('kick',.43,1.06)
  if(backbeat){
    play('snare',.266,1.08)
    play('rim',.123,1.19,0,.28,0,.012)
  }else if(s===3||s===13||s===15&&b%2)play('rim',.089,.92,0,-.31,.48)
  if(s%4===2)play('hat',.18,.95,s===6?1.58:.93,.31)
  else if(s%2||s===8)play('hat',s%4===3?.104:.067,1.13,.37,-.24)

  // The skip before beat 3 alternates with a short octave answer.
  if(s===0||s===6||s===11||s===14){
    const n=root+(s===6?12:s===14&&b%2===0?7:0)
    play('organ',.385,2**((n-29)/12),s===0?3.75:1.68,0,0,.016)
  }
  if(s===1||s===7||s===10&&b%2===1){
    chord.forEach((n,j)=>play('keys',.099,2**((n-60)/12),s===1?2.3:1.39,(j-1.5)*.31,.46,.005*j))
  }
  if(answer&&s===0)chord.slice(1).forEach((n,j)=>play('strings',.055,2**((n-60)/12),14,(j-1)*.54))
  for(const [at,n] of rooftop[b]){
    if(s===at&&(!answer||s<8))play(answer?'pluck':'glass',.132,2**((n-60)/12),3.9,-.12,.89)
  }
}

// A two-bar figure that follows the harmony through four inversions.
const canal=[
  [72,75,79,77,72,68,70], [68,72,75,73,68,65,72],
  [75,79,82,80,75,72,70], [67,70,77,75,67,64,72]
]
const phrase=[0,3,6,11,18,23,28]
const liquidRoots=[29,29,37,37,32,32,39,36]
function camden(bar,s,play){
  const b=bar%8, root=liquidRoots[b], turn=b===3||b===7
  const [,chord]=changes[[2,2,0,0,3,3,1,7][b]]
  // A rolling break. The brief, lower-pitched snare strokes are ghost
  // notes tucked between the much louder backbeats.
  if(s===0||s===10||s===7&&b%2||turn&&s===14)play('kick',.398,1.14)
  if(s===4||s===12)play('snare',.285,1.11)
  else if(s===6||s===11||s===15&&b%2||turn&&s===13)play('snare',.092,.82,.72,-.17)
  if(s%2===0||s===3||s===9||turn)play('hat',s%2?.072:s%4?.153:.115,s%2?1.21:1.04,s===14?1.7:.53,s%4?.33:-.29)
  if(s===2||s===13)play('rim',.075,1.03,0,-.32,.22)
  if(s===0||s===9){
    const n=root+(turn&&s===9?7:0)
    play('bass',.30,2**((n-29)/12),s?6.4:8.7,0,0,.017)
    play('reese',.122,2**((n-29)/12),6)
  }
  if(s===0)chord.forEach((n,j)=>play('strings',.066,2**((n-60)/12),16,(j-1.5)*.34,.29))
  if(s===2||s===10&&b%2)chord.slice(1).forEach((n,j)=>play('keys',.058,2**((n-48)/12),3,(j-1)*.4,.67,.014*j))
  const k=phrase.indexOf(bar%2*16+s)
  if(k>=0){
    const note=canal[Math.floor(b/2)][k]
    play('glass',.105,2**((note-60)/12),5.3,.21,1)
    if(bar%16>=8)play('pluck',.075,2**((note-72)/12),2.4,-.35,.78,.039)
  }
}

const foundation=[
  [[0,29,5],[6,29,1.5],[11,36,3]], [[0,29,7],[10,30,2],[14,29,2]],
  [[0,34,5],[6,34,2],[12,29,4]], [[0,32,4],[5,30,2],[10,29,5]],
  [[0,29,6],[7,41,1],[10,29,5]], [[0,29,4],[5,36,2],[11,32,2],[14,30,2]],
  [[0,34,5],[6,29,1.5],[10,34,4]], [[0,36,6],[9,36,1.5],[12,28,3]]
]
function bow(bar,s,play){
  const b=bar%8,fill=b%4===3
  if(s===8){
    play('snare',.307,.92)
    play('metal',.097,.73,1.7,.32,.67,.012)
  }
  if(s%2===0)play('hat',s%4?.148:.109,.88,s===6?1.62:.63,s%4?.22:-.26)
  if(fill&&s>=12)play('snare',.069+(s-12)*.038,1.28-s*.019,.83)
  else if(s===3||s===13)play('rim',.115,.79,0,-.24,.53)
  for(const [at,n,len] of foundation[b]){
    if(s!==at)continue
    play('kick',.44,.94)
    play('bass',.314,2**((n-29)/12),len-.25,0,0,.021)
    play('growl',.17,2**((n-29)/12),len-.29,0,0,.031)
    if(s===0||s===11)play('fanfare',.118,2**((n-29)/12),2.4,-.22,.67)
  }
  const response=bar%16>=8
  if(b%2===0){
    const at=[2,5,7,12,15].indexOf(s)
    if(at<0)return
    const n=[65,65,66,72,68][at]+(b%4===2?5:0)
    play('reed',.10,2**((n-60)/12),at===3?2.43:1.16,.15,.81)
  }else if(s===1||s===4||s===10){
    const n=s===1?65:s===4?60:fill?64:65
    play(response?'reed':'fanfare',.138,2**((n-(response?72:65))/12),s===10?4:1.82,-.17,.53)
  }
}

export const arrangements=[
  null,
  {bpm:132,swing:.023,beat:peckham},
  {bpm:174,swing:.004,beat:camden},
  {bpm:140,swing:.009,beat:bow}
]
