// Each patch is sampled once in F. Its overtones make the lowest notes
// audible on phone speakers even if they can't reproduce the fundamental.
const {sin, cos, exp, PI} = Math;
const TAU = 2*PI;
export const patches = {
  // Jay • detuned bass with a sharp attack and a racing filter sweep.
  reese: [.8, (layer, thump) => {
    thump(0,.085,.33,38,340,87,.014);
    layer(0,.8,.48,.008,2.6,t => {
      const p = TAU*87.307*t;
      const edge = .64 + 1.4*exp(-8*t) + .23*cos(31*t);
      return sin(p + edge*sin(2*p)) + .75*sin(1.032*p + edge*sin(2.064*p)) +
        .37*sin(3*p) + .19*sin(6*p);
    });
  }],
  // Ren • scrub a short stab back and forth, closing the crossfader at
  // the turnaround. Derivative of phase is the changing platter speed.
  scratch: [.37, (layer, _, hiss) => {
    layer(0,.37,.48,.011,1.2,t => {
      const spin = 16.98*t;
      const p = TAU*(26.2*(1-cos(spin))+4*sin(spin));
      const gate = Math.min(1,3.1*Math.abs(sin(spin)+.15*cos(spin)));
      return gate*(sin(p+1.27*sin(2.04*p)) + .43*sin(2.36*p) + .24*sin(3.58*p));
    });
    hiss(0,.184,1.72,.062,6.1,610,3300,2);
    hiss(.188,.18,1.8,.054,5.1,630,7100,.17);
  }],
  // Giggs • long sub pressure and a sparse, hollow octave on top.
  hollow: [1.28, (layer, thump) => {
    thump(0,.16,.39,24,151,48,.028);
    layer(0,1.28,.77,.033,2.22,t => {
      const p = TAU*(43.654*t + .27*(1-exp(-34*t)));
      return sin(p) + .25*sin(2*p) + .46*sin(3*p) + .18*sin(6.015*p);
    });
    layer(0,.74,.346,.006,4.4,t => sin(TAU*349.228*t + .64*sin(TAU*526*t)));
  }],
  // Big Narstie • dub horn falling into a wobbling speaker cone.
  stack: [.94, (layer, thump) => {
    thump(0,.8,.59,3.1,92,43,.039);
    layer(0,.94,.56,.026,2.32,t => {
      const p = TAU*(174.614*t+.83*(1-exp(-28*t))+.12*sin(23*t));
      const motion = .65+.47*sin(TAU*7*t);
      return sin(p + motion*sin(p))+.69*sin(1.016*p)+.33*sin(2*p)+.2*sin(3*p);
    });
  }],
  // Blade Brown • struck bell with an inharmonic tail and tight tick.
  chime: [1.12, (layer, _, hiss) => {
    hiss(0,.024,.18,.001,37,1700,7200);
    layer(0,1.12,.68,.002,4.13,t => {
      const p = TAU*349.228*t, strike = exp(-9*t);
      return sin(p + 1.36*strike*sin(2.762*p)) +
        .41*sin(2.008*p)+.31*strike*sin(4.11*p) + .28*sin(.5*p);
    });
  }],
  // Dizzee • square-wave pirate synth with a pitch siren and tuner noise.
  radio: [.74, (layer, _, hiss) => {
    hiss(0,.13,.38,.003,17,2300,7200,.32);
    layer(0,.74,.66,.007,2.42,t => {
      const p = TAU*(349.228*t - .73*(1-exp(-67*t)) + .051*sin(42*t));
      return sin(p) + .324*sin(3*p) + .18*sin(5*p) +
        .131*sin(7*p) + .37*sin(.502*p);
    });
  }],
  // D Double E • resonant synth opening and closing in short, paired calls.
  reply: [.66, (layer, thump) => {
    thump(0,.4,.42,5.5,160,87,.021);
    layer(0,.66,.57,.014,3.74,t => {
      const p = TAU*(174.614*t - .68*(1-exp(-42*t)) + .064*sin(37*t));
      const wah = .48+2.73*exp(-((t-.079)**2)/.0036);
      return sin(p + wah*sin(2*p)) + .57*sin(2.009*p) + .24*sin(3*p);
    });
  }]
};

// Melody entries are sixteenth-note offsets, semitones from the patch's
// root, and gate lengths. Each move gets its own phrase and rhythmic pickup.
// Drum notation: k kick, s snare, h hat, r rim. A dot is a rest.
const tracks = [
  { voice:'reese', bpm:172, level:.46,
    rush:      ['k.h.s..hk.ks.sh.', [[0,0,3],[3,7,1],[6,12,2],[9,7,1],[10,10,1],[12,12,4]]],
    fall:      ['k..hs.k...hskhs.', [[0,0,4],[4,3,3],[7,7,3],[10,12,2],[12,15,2],[14,19,3]]],
    crossfire: ['kh.ks..hkk.hs.hs', [[0,12,2],[2,0,2],[5,12,2],[7,0,2],[10,15,2],[12,7,2],[14,19,4]]],
    victory:   ['k..hs..hk',        [[0,0,2],[2,3,2],[4,7,2],[6,10,2],[8,12,6]]] },
  { voice:'scratch', bpm:112, level:.38,
    rush:      ['k..rs.k.h.s.', [[0,0,2],[2,7,1],[4,2,2],[7,7,1],[8,-3,3]]],
    fall:      ['..hsk...sr.k', [[0,7,2],[2,0,2],[4,-7,4],[8,-2,2],[10,7,2]]],
    crossfire: ['k.hk..s.khs.', [[0,-5,3],[3,0,2],[5,3,2],[7,0,2],[9,7,1],[10,3,1],[11,-5,3]]],
    victory:   ['k..rs.k',      [[0,3,2],[2,7,1],[3,0,2],[6,-5,3]]] },
  { voice:'hollow', bpm:136, level:.59,
    rush:      ['k.......s...',     [[0,0,5],[7,0,2],[9,7,3]]],
    fall:      ['k.....r.k...s...', [[0,-2,4],[4,0,3],[8,7,4],[12,12,5]]],
    crossfire: ['k......ks.....k.', [[0,0,6],[7,3,2],[9,0,3],[14,0,5]]],
    victory:   ['k.....rk',         [[0,0,5],[6,7,1],[7,12,5]]] },
  { voice:'stack', bpm:140, level:.49,
    rush:      ['k...rh..sk..',     [[0,0,7],[8,-5,4]]],
    fall:      ['k..k..r.s.h...k.', [[0,12,1],[3,7,3],[6,3,2],[8,0,5],[14,-5,4]]],
    crossfire: ['k....k....k..s..', [[0,0,4],[5,3,4],[10,0,5]]],
    victory:   ['k..k....s',        [[0,0,2],[3,3,3],[6,7,2],[8,12,5]]] },
  { voice:'chime', bpm:144, level:.39,
    rush:      ['k.hs..khsh.h',     [[0,0,3],[4,3,3],[8,7,4]]],
    fall:      ['k...r.k.s.h..rr.', [[0,-5,4],[4,0,3],[7,3,2],[10,7,2],[12,12,4]]],
    crossfire: ['k..h..h.s.khh.k.', [[0,12,4],[3,7,4],[6,3,3],[8,0,5],[12,7,3],[14,-5,5]]],
    victory:   ['k..h..h.s',        [[0,0,4],[4,7,4],[8,12,5]]] },
  { voice:'radio', bpm:140, level:.34,
    rush:      ['k.rh.sks.hsh',     [[0,0,1],[1,3,1],[3,0,1],[4,7,1],[6,3,1],[7,12,2]]],
    fall:      ['h.k.s..rk..hs..r', [[0,-12,3],[3,0,2],[5,-9,3],[8,3,2],[10,-5,3],[13,7,2]]],
    crossfire: ['kh.rs..kk.rhss.h', [[0,7,2],[2,0,1],[4,10,2],[6,3,1],[7,0,2],[10,7,1],[11,5,1],[12,3,1],[14,0,2]]],
    victory:   ['k.r.ks.h',         [[0,0,1],[1,3,1],[3,7,2],[5,3,1],[7,12,4]]] },
  { voice:'reply', bpm:140, level:.44,
    rush:      ['k..h..k..h.s',     [[0,0,2],[2,7,2],[5,3,2],[7,10,2],[10,12,3]]],
    fall:      ['k...r..hs.k.rs..', [[0,7,2],[2,0,2],[5,-5,4],[9,0,2],[11,7,2],[13,12,4]]],
    victory:   ['k..r.s..k',        [[0,0,2],[2,7,2],[5,3,2],[6,7,1],[8,12,4]]] }
];

const drums = { k:['kick',.34], s:['snare',.28], h:['hat',.145], r:['rim',.215] };
const comboNotes = {
  ground:[3,0], launch:[0,7], air:[12,0], alt:[7,12], remix:[0,7,12]
};
// One note on each landed signature link. The player sets the tempo.
// Leave space before each finisher and under Giggs's two vocal cues.
const phrases=[
  [0,3,5,7,10], [7,3,0,3,7], [-5,0,-5,0,-5], [0,-5,0,0,-5],
  [0,7,12,7,3], [12,3,7,10,12], [3,3,7,7,0]
];
const tune = n => 2**(n/12);

export function fighterCue(id, name, move, emit) {
  const track = tracks[id];
  if (!track || move==='sonic') return;
  const {voice, level, bpm} = track, step = 15/bpm;
  const note = (n, at, vol, gate, pan=0) => emit(voice,at,vol*level,tune(n),gate,pan);
  // The call to break a grip ends before the escape window closes. Each
  // fighter keeps their own instrument, including the bass under Big Narstie.
  if (name==='throw') {
    note(id===3 ? -5 : 0,.018,.61,.18);
    return;
  }
  if (name==='break') {
    note(12,.05,.59,step,-.31);
    note(0,.05+step,.71,step*1.76,.31);
    return;
  }
  if (name==='relaunch') {
    note(7,.013,.48,step,-.26);
    note(12,.013+step*.75,.6,step*1.53,.28);
    return;
  }
  if (name==='phrase') {
    const n=phrases[id][move-1],side=move%2 ? -.26 : .26;
    note(n,.029,id===2 ? .26 : .42,id===3 ? .21 : .113,side);
    if(id===0||id===4)emit('hat',.062,.091,1.29,.071,-side);
    if(id===5&&move===3)emit('rim',.082,.143,1.1,.07,-side);
    if(id===6&&move%2===0)note(n,.124,.22,.085,-side);
    return;
  }
  if (name==='combo') {
    // Keep the bass underneath Giggs's existing Mmm / Uh on clean finishes.
    comboNotes[move]?.forEach((n,i)=>{
      note(n,.055+i*step,id===2 ? .32 : .65,step*1.67,i%2 ? .22 : -.22);
    });
    return;
  }
  if (name==='hit') {
    // These are real hits in the simulation. Let the punch lead the note.
    note(move==='fall' ? 7 : move==='rush' ? 0 : 3,.018,.67,.132);
    return;
  }
  if (name==='blast') {
    const rise = move==='fall', wide = move==='crossfire';
    note(rise ? 0 : wide ? 7 : 3,.093,1.06,.35,-.21);
    note(rise ? 12 : 0,.117+step,.93,.52,.36);
    emit('bass',.047,.31,1,.62);
    // The preliminary contacts already sound on the animation clock.
    // Resolve with texture or echoes, never a second burst of punches.
    if (id===0) for (let i=0;i<4;i++)
      emit('snare',.13+step*i,i===3 ? .3 : .18,1.38-.12*i,.105,i%2 ? .43 : -.43);
    if (id===1) note(-8,.38,.8,.45,-.47);
    if (id===2) emit('slowdown',.028,.59,.86,.89);
    if (id===3) for(let i=1;i<=2;i++)
      emit('wave',step*2*i,.56/i,.87,.55,i===1 ? -.46 : .46);
    if (id===4) for (let i=0;i<6;i++)
      emit('hat',.1+step*2*i/3,.26-.024*i,1.46-.08*i,.083,i%2 ? .53 : -.53);
    if (id===5) for (let i=0;i<3;i++)
      note(7-5*i,.29+step*i,.64-.09*i,.071,i%2 ? -.5 : .5);
    if (id===6) note(rise ? 12 : 0,.117+3*step,.56,.26,-.5);
    return;
  }
  const victory = name==='victory';
  const signature = victory ? track.victory : track[move];
  if (!signature) return;
  // Leave a gap for the KO and the first gestures, then resolve on the pose.
  const start = victory ? .22 : .063;
  const [rhythm, melody] = signature;
  for (let i=0;i<rhythm.length;i++) {
    const drum = drums[rhythm[i]];
    if (drum) emit(drum[0],start+i*step,drum[1],1,0,i%2 ? -.22 : .21);
  }
  melody.forEach(([offset,n,len],i) => {
    const at = start+offset*step, pan = i%2 ? .4 : -.4;
    note(n,at,1,len*step,pan);
    if (id===3) note(n,at+step*1.5,.29,len*step,-pan); // Dub return.
    if (id===4) for (let j=0;j<3;j++) {
      emit('hat',at+j*step*2/3,.16-j*.034,1.32,.061,pan);
    }
    if (id===6) note(n,at+step,.37,len*step,-pan); // MC response.
  });
  if (victory) {
    const end = start+melody[melody.length-1][0]*step;
    emit('bass',end,.44,1,.54);
    emit('keys',end,.27,tune(5),.56,-.31);
    emit('keys',end+.015,.18,tune(12),.57,.31);
  }
}
