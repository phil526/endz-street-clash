import {closingDuration} from './beats.js'
import {fighterCue,patches} from './music_cues.js'
import {arrangements,districtPatches} from './district_music.js'
// Brixton's 136 BPM score, one-shot instruments and bundled fighter vocals.
// A few pitch-shiftable samples keep the work per note low on mobile browsers.
const RATE = 24000, TAU = 2 * Math.PI, STEP = 60 / 136 / 4, MASTER = .52;
const pitch = semitones => 2 ** (semitones / 12);

function makeSample(ctx, name) {
  const [length, build] = instruments[name];
  const buffer = ctx.createBuffer(1, Math.ceil(RATE * length), RATE);
  const out = buffer.getChannelData(0);
  function layer(at, duration, level, attack, decay, wave) {
    const start = Math.round(RATE * at);
    const n = Math.min(Math.round(duration * RATE), out.length - start);
    const fade = Math.min(n / 3, RATE * .014);
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      const env = Math.min(1, t / attack, (n - i) / fade) * Math.exp(-t * decay);
      out[start + i] += wave(t) * env * level;
    }
  }
  // Pitched impact with an exponential pitch drop.
  function thump(at, len, amp, decay, top, base, drop) {
    layer(at, len, amp, .0008, decay, t =>
      Math.sin(TAU * (base * t + (top - base) * drop * (1 - Math.exp(-t / drop)))));
  }
  // Two leaky integrators shape the air and grit in each noise layer.
  function hiss(at, len, amp, attack, decay, low, high, sweep = 1) {
    let fast = 0, slow = 0;
    const a = 1 - Math.exp(-TAU * high / RATE), b = 1 - Math.exp(-TAU * low / RATE);
    layer(at, len, amp, attack, decay, t => {
      const k = 1 + (sweep - 1) * t / len;
      const noise = Math.random() * 2 - 1;
      fast += (noise - fast) * a * k;
      slow += (noise - slow) * b * k;
      return fast - slow;
    });
  }
  build(layer, thump, hiss);
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(1.35 * out[i]);
  return buffer;
}

const instruments = {
  ...patches,
  ...districtPatches,
  kick: [.39, (_, thump, hiss) => {
    thump(0,.38,1.3,13,174,48,.018);
    thump(0,.06,.42,96,890,100,.003);
    hiss(0,.05,.4,.0005,150,750,7100);
  }],
  snare: [.25, (_, thump, hiss) => {
    thump(0,.16,.62,28,355,184,.011);
    for (const at of [0,.009,.016]) hiss(at,.025,.84,.0004,68,650,6800);
    hiss(.021,.22,.76,.0015,20,1000,8800,.38);
  }],
  hat: [.25, (layer, _, hiss) => {
    hiss(0,.24,1.32,.001,23,5100,11500,.72);
    for (const f of [6374,7532,8233,9413]) {
      layer(0,.15,.045,.001,40,t => Math.sin(TAU*f*t));
    }
  }],
  rim: [.13, (_, thump, hiss) => {
    thump(0,.11,.44,55,930,705,.003);
    thump(0,.06,.36,81,1800,1453,.002);
    hiss(.001,.045,.74,.0005,65,1200,5500);
  }],
  // F1 sub with upper harmonics for small speakers.
  bass: [1.65, layer => {
    layer(0,1.65,.79,.022,1.25,t => {
      const p = TAU * (43.654*t + .135*(1-Math.exp(-45*t)));
      const edge = .18 + .25*Math.exp(-7*t);
      return Math.sin(p) + edge*Math.sin(2*p) + .17*Math.sin(3*p);
    });
  }],
  // A detuned midrange layer bites on the downbeats, then closes up.
  growl: [1.35, layer => {
    layer(0,1.35,.68,.021,2.1,t => {
      const p = TAU * 87.308 * t;
      const sweep = .25 + 2.1*Math.exp(-8*t) + .35*Math.sin(14*t);
      return Math.sin(p + sweep*Math.sin(2*p)) + .64*Math.sin(1.014*p + sweep*.85*Math.sin(2.026*p));
    });
  }],
  // C4 electric keys and a pair of detuned filtered strings.
  keys: [2.1, layer => {
    layer(0,2.1,.68,.004,2.4,t => {
      const p = TAU*261.626*t;
      return Math.sin(p + 1.18*Math.exp(-11*t)*Math.sin(2.008*p)) + .24*Math.sin(1.004*p);
    });
  }],
  strings: [3.3, layer => {
    layer(0,3.3,.45,.14,.56,t => {
      const p = TAU*261.626*t + .045*Math.sin(29*t);
      return Math.sin(.995*p)+.7*Math.sin(1.006*p)+.32*Math.sin(2.012*p)+.17*Math.sin(2.985*p);
    });
  }],
  pluck: [1.35, layer => {
    layer(0,1.35,.67,.008,4,t => {
      const p = TAU*(261.626*t - .27*(1-Math.exp(-58*t)));
      return Math.sin(p + (.75+1.9*Math.exp(-13*t))*Math.sin(p)) + .33*Math.sin(3.012*p);
    });
  }],
  // Combat Foley.
  air: [.26, (layer, thump, hiss) => {
    hiss(0,.25,1.1,.08,8,130,1700,.1);
    hiss(.04,.14,.23,.036,12,970,7800,.2);
    layer(.008,.19,.115,.061,9,t => Math.sin(TAU*(420*t-1060*t*t)));
    thump(.058,.19,.08,10,220,62,.045);
  }],
  dash: [.39, (layer, thump, hiss) => {
    hiss(0,.33,.79,.046,7,190,2600,.09);
    hiss(.028,.36,.33,.075,7,1550,10100,.12);
    thump(.041,.33,.39,11,175,41,.033);
    for (const f of [150,226,304]) {
      layer(0,.31,.09,.09,6,t => Math.sin(TAU*f*(t+3*t*t)));
    }
  }],
  step: [.3, (_, thump, hiss) => {
    thump(0,.25,.75,20,184,62,.018);
    hiss(0,.24,.68,.004,16,85,1100,.39);
    for (const at of [.04,.073,.112]) hiss(at,.054,.27,.003,48,700,6100);
  }],
  punch: [.34, (_, thump, hiss) => {
    thump(0,.28,1.16,17,245,68,.012);
    thump(.005,.11,.51,42,520,186,.009);
    hiss(0,.09,.97,.0006,60,620,8800);
    hiss(.012,.27,.9,.006,15,220,2700,.24);
    hiss(.034,.054,.39,.002,66,1800,9850);
  }],
  // A close, dry slap followed by a lower body impact. The short tail
  // leaves a gap between hits even in the fastest hand combinations.
  contact: [.214, (layer, thump, hiss) => {
    thump(0,.042,.74,85,1150,327,.0027);
    hiss(0,.054,1.45,.00045,86,820,10100,.3);
    hiss(.007,.049,.96,.0007,58,1540,7650,.21);
    thump(.005,.194,1.03,22,263,81,.013);
    thump(.011,.097,.62,34,406,151,.015);
    layer(.014,.156,.42,.001,26,t => {
      const p=TAU*(118*t+.84*(1-Math.exp(-98*t)));
      return Math.sin(p+.83*Math.sin(2.13*p));
    });
    hiss(.015,.171,1.22,.004,23,141,2450,.11);
    hiss(.022,.046,.98,.001,61,1240,8400,.29);
  }],
  weight: [.393, (layer, thump, hiss) => {
    thump(.009,.37,.83,10.5,133,49,.039);
    layer(.018,.265,.47,.009,14,t => {
      const p=TAU*(54*t+1.86*(1-Math.exp(-38*t)));
      return Math.sin(2*p)+.55*Math.sin(3.02*p)+.24*Math.sin(5*p);
    });
    hiss(0,.178,1.25,.002,17,240,4100,.13);
    hiss(.047,.307,.88,.012,12,73,1160,.17);
  }],
  // Air whips past the listener, dipping in pitch as it recedes.
  slip: [.302, (layer, _, hiss) => {
    hiss(0,.237,.98,.047,8.5,360,6400,.075);
    hiss(.031,.19,1.19,.023,14,940,11200,.17);
    layer(.009,.29,.31,.029,8.5,t => {
      const p=TAU*(226*t+28*(1-Math.exp(-24*t)));
      return Math.sin(p)+.46*Math.sin(2.008*p);
    });
  }],
  // A dry click and a pair of closely detuned chimes. The high ring marks a
  // perfect guard even on speakers that lose the bass of a regular block.
  deflect: [.44, (layer, thump, hiss) => {
    thump(0,.084,.69,60,2920,530,.003);
    hiss(0,.062,1.37,.0005,56,1560,10000,.24);
    for (const [f,v] of [[1046,.32],[1055,.24],[1568,.22],[3150,.15],[4280,.06]]) {
      layer(.004,.43,v,.002,8+f*.001,t=>Math.sin(TAU*f*(t+.002*(1-Math.exp(-98*t)))));
    }
    hiss(.028,.23,.47,.04,8,430,3100,.11);
  }],
  // A grip sounds like a double snap of cloth. It fits inside the escape
  // window so a successful release never leaves a rumbling throw behind.
  grip: [.219, (_, thump, hiss) => {
    hiss(0,.109,1.32,.005,29,280,5300,.23);
    thump(.003,.146,.94,25,349,106,.012);
    hiss(.049,.129,1.25,.002,25,530,7210,.14);
    thump(.053,.166,.51,22,243,77,.014);
    hiss(.094,.122,1.06,.034,8,190,1550,2.65);
  }],
  // A rising whistle peels away from the initial hit as the rival lifts.
  rebound: [.38, (layer, thump, hiss) => {
    thump(0,.146,.76,22,399,103,.012);
    hiss(.008,.35,1.15,.064,5.4,186,1630,4.3);
    for(const f of [174.61,261.63,349.23]){
      layer(.005,.37,.23,.019,7.5,t=>Math.sin(TAU*f*(t+6*t*t)));
    }
  }],
  // Short suction, then a pressure front and a descending buzz. This
  // two-part sound signals a meter break.
  rupture: [.53, (layer, thump, hiss) => {
    hiss(0,.05,1.52,.046,.04,310,1630,5.5);
    hiss(.048,.215,1.25,.0006,16,210,9300,.12);
    thump(.05,.47,1.13,8.45,350,48,.019);
    layer(.05,.47,.54,.003,7.22,t=>{
      const p=TAU*(87.307*t+13*(1-Math.exp(-24*t)));
      return Math.sin(p+1.52*Math.sin(2.37*p))+.48*Math.sin(3*p);
    });
  }],
  // A high, short ascending ring marks the instant the rival is interrupted.
  counter: [.336, (layer, thump, hiss) => {
    thump(0,.15,.62,29,1910,377,.006);
    for (const f of [698,1046,1400,2093]) {
      layer(.017,.306,.247,.002,9.9,t => Math.sin(TAU*f*(t-.006*(1-Math.exp(-69*t)))));
    }
    for (const at of [0,.014,.037]) hiss(at,.052,.89,.001,46,1430,9990,.32);
  }],
  // Two descending, gated pulses resolve a punish.
  punish: [.293, (layer, thump, hiss) => {
    for (const [at,f] of [[0,784],[.069,523]]) {
      thump(at,.175,.77,18,333,74,.013);
      hiss(at,.078,1.27,.0006,51,680,8480,.29);
      layer(at,.206,.34,.002,17,t => {
        const p = TAU*f*t;
        return Math.sin(p+.91*Math.sin(1.372*p))+.47*Math.sin(2.19*p);
      });
    }
  }],
  // Masonry buckles first. Individual fragments rattle down afterwards.
  rubble: [.59, (_, thump, hiss) => {
    thump(0,.39,.74,7.9,172,48,.057);
    hiss(.006,.48,1.51,.004,7,85,1970,.19);
    for(let i=0;i<11;i++) {
      const at=.019+i*i*.00425, gain=1/(1+.12*i);
      thump(at,.086,.57*gain,52,1280+(i*357)%880,433+(i*317)%363,.004);
      hiss(at,.077,.92*gain,.0006,43,790,8300,.38);
    }
  }],
  encore: [.402, (layer, thump, hiss) => {
    thump(0,.35,.8,12,151,44,.036);
    for (const [i,f] of [174.61,349.23,523.25,1046.5].entries()) {
      layer(i*.028,.313,.43,.006,8.8,t => {
        const p=TAU*f*(t-.013*(1-Math.exp(-23*t)));
        return Math.sin(p)+.45*Math.sin(2*p)+.24*Math.sin(3*p);
      });
    }
    hiss(0,.217,.87,.076,6,220,1970,3.45);
  }],
  metal: [.64, (layer, thump, hiss) => {
    thump(0,.21,.65,22,430,128,.008);
    hiss(0,.17,1.16,.002,25,600,8450,.4);
    for (const f of [1020,1630,2412,3117,4776]) {
      layer(.008,.62,.092,.002,7 + f/700,t => Math.sin(TAU*f*t));
    }
  }],
  crash: [1.35, (_, thump, hiss) => {
    thump(0,1.2,1.16,4.4,139,39,.048);
    thump(.032,.6,.46,8,316,78,.022);
    hiss(0,.97,1.08,.002,6.3,120,6200,.1);
    hiss(.05,1.3,1.64,.022,3,30,750,.36);
    for (let i=0;i<14;i++) hiss(.037+i*i*.0046,.052,.52/(1+i*.32),.003,48,720,9280);
  }],
  // Short pressure waves under the vocal, with harmonics for phone speakers.
  wave: [.73, (layer, thump, hiss) => {
    thump(0,.23,.42,18,230,65,.021);
    layer(0,.73,.8,.022,4.6,t => {
      const p = TAU*(43.654*t + 2.15*(1-Math.exp(-22*t)));
      return Math.sin(p)+.35*Math.sin(2*p)+.22*Math.sin(3*p);
    });
    hiss(.016,.5,.68,.068,6,90,1620,.14);
  }],
  rise: [.88, (layer, _, hiss) => {
    hiss(0,.87,.81,.84,.13,70,610,10);
    for (const f of [55,82.4,110,164.8,220]) {
      layer(0,.85,.109,.72,0,t => Math.sin(TAU*f*(t+.55*t*t)));
    }
    for (let i=0;i<16;i++) {
      const at = .015+.8*(1-(1-i/16)**1.7);
      const f = 440*pitch([0,7,12,15,19,22,24,27][i%8]);
      layer(at,.26,.108,.003,19,t => Math.sin(TAU*f*t+.62*Math.sin(TAU*3*t)));
      hiss(at,.064,.23,.003,35,1200,10750);
    }
  }],
  // A falling pitch with two audible overtones carries the sub drop to phones.
  slowdown: [1.05, (layer, _, hiss) => {
    layer(0,1.05,.82,.024,2.55,t => {
      const angle=TAU*(34*t+10.4*(1-Math.exp(-8*t)));
      return Math.sin(angle)+.31*Math.sin(2*angle)+.16*Math.sin(3*angle);
    });
    hiss(.018,.83,.91,.038,4.7,145,4070,.055);
    layer(.02,.9,.114,.027,4,t => Math.sin(TAU*(98*t+128*(1-Math.exp(-8*t)))));
  }],
  // Play this swell at a rate set by the length of the slow-motion shot.
  swell: [1, (layer, _, hiss) => {
    hiss(0,.99,.98,.93,.23,240,1340,4.45);
    hiss(.61,.38,.82,.359,0,72,1140,4.6);
    layer(.12,.86,.155,.8,0,t => {
      const phase=TAU*(115*t+174*t*t);
      return Math.sin(phase)+.49*Math.sin(phase*1.012);
    });
  }],
  // Synth brass voiced around F3. The initial bend settles into the chord.
  fanfare: [1.28, layer => {
    layer(0,1.28,.6,.018,2.68,t => {
      const phase=TAU*(174.614*t-.49*(1-Math.exp(-44*t)));
      const edge=1.06*Math.exp(-5*t)+.26;
      return Math.sin(phase+edge*Math.sin(2*phase))+
        .64*Math.sin(1.009*phase)+.44*Math.sin(2.003*phase)+.19*Math.sin(4*phase);
    });
  }],
};

const chords = [
  [53,60,63,67,68], [53,60,63,67,68], [53,60,63,65,68], [53,56,60,63,65],
  [53,56,60,61,65], [53,56,60,63,68], [51,55,58,62,67], [52,55,58,61,67]
];
// Each bass entry is a swung sixteenth, MIDI pitch, and duration in steps.
const bassline = [
  [[0,29,5],[6,29,2],[10,36,3],[14,32,2]],
  [[0,29,3],[3,41,1],[9,29,4],[14,32,1]],
  [[0,37,6],[7,32,2],[10,37,3],[13,39,2]],
  [[0,37,4],[6,32,2],[9,37,4],[15,36,1]],
  [[0,34,5],[6,34,2],[10,41,3],[14,32,2]],
  [[0,37,3],[3,32,2],[9,37,3],[13,32,2]],
  [[0,39,6],[7,34,2],[10,39,3],[13,41,2]],
  [[0,36,4],[6,36,2],[9,36,3],[14,28,2]]
];
const melody = [
  [[2,72],[5,75],[7,72],[10,68]], [[1,67],[3,65],[9,60]],
  [[2,68],[5,72],[7,75],[10,77]], [[1,75],[3,72],[6,68]],
  [[2,72],[5,73],[7,72],[10,68]], [[1,65],[3,68],[9,72]],
  [[2,67],[5,70],[7,72],[10,70]], [[1,68],[3,67],[6,64],[14,60]]
];

export function createAudio() {
  let ctx, master, score, duck, fx, echo, compressor, echoSend, music, finale;
  let vocal, line, pausedAt=0;
  let adlibs, adlib, groundTake=0, airTake=0;
  let cues, charging=false;
  let current = 'menu', enabled = true, next = 0, tick = 0, timer;
  let arrangement = null;
  const bank = new Map(), last = new Map();

  function gain(value, to) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(to);
    return node;
  }

  function sample(name) {
    if (!bank.has(name)) bank.set(name, makeSample(ctx, name));
    return bank.get(name);
  }

  // Warm the cache in gaps between frames so the rarer sounds are ready at impact.
  function warmup() {
    if (!window.requestIdleCallback) return;
    const names = Object.keys(instruments).filter(name => !bank.has(name));
    let attempts = 120;
    function prepare(deadline) {
      if (!ctx || !enabled || !names.length || --attempts===0) return;
      if (deadline.timeRemaining() > 9) sample(names.pop());
      if (names.length) window.requestIdleCallback(prepare);
    }
    window.requestIdleCallback(prepare);
  }

  function start() {
    if (!enabled) return;
    if (ctx) {
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { enabled = false; return; }
    try {
      ctx = new AC();
      master = gain(MASTER, ctx.destination);
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 9;
      compressor.ratio.value = 9;
      compressor.attack.value = .002;
      compressor.release.value = .13;
      compressor.connect(master);
      fx = gain(.79, compressor);
      // Keep the match-ending fade independent of each individual hit's duck.
      music = gain(1, compressor);
      duck = gain(1, music);
      score = gain(1, duck);
      // Dark, short tape echo behind pitched instruments.
      echo = ctx.createDelay(1);
      echo.delayTime.value = STEP*3;
      const filter = ctx.createBiquadFilter();
      filter.frequency.value = 2600;
      echo.connect(filter);
      filter.connect(gain(.25, echo));
      filter.connect(gain(.23, duck));
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) ctx.suspend().catch(() => {});
        else if (enabled) start();
      });
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      beginScore();
      voiceBuffer('sonicVoice').then(buffer => {
        vocal = buffer;
        if (line && vocal) speak();
      });
      voiceBuffer('giggsVoice').then(buffer => { adlibs = buffer; });
      warmup();
    } catch {
      ctx = null;
      enabled = false;
    }
  }

  async function voiceBuffer(id) {
    try {
      const uri = document.getElementById(id)?.src;
      if (!uri) return;
      const bytes = Uint8Array.from(atob(uri.split(',')[1]), c => c.charCodeAt(0));
      return await ctx.decodeAudioData(bytes.buffer);
    } catch {
      return; // Leave the instrumental cue intact on devices without MP3 support.
    }
  }

  function stopAdlib() {
    if (!adlib) return;
    const now = ctx.currentTime;
    adlib.bus.gain.setTargetAtTime(0,now,.006);
    adlib.source.stop(now+.04);
    adlib = null;
    duck.gain.cancelScheduledValues(now);
    duck.gain.setTargetAtTime(1,now,.05);
  }

  function giggsCombo(route,t) {
    if (!adlibs || line || adlib || current!=='battle') return;
    // Four one-second slots in giggs.mp3. Each pair alternates Mmm and Uh,
    // with separate performances for ground and aerial finishes.
    const air = route==='air' || route==='alt';
    const slot = air ? 2 + airTake++ % 2 : groundTake++ % 2;
    const bus = gain(1,fx), source = ctx.createBufferSource();
    adlib = {bus,source};
    source.buffer = adlibs;
    source.playbackRate.value = air ? .93 : .98;
    source.connect(gain(1.32,bus));
    const echo = ctx.createDelay(.2);
    echo.delayTime.value = air ? .123 : .088;
    source.connect(echo);
    echo.connect(gain(air ? .24 : .13,bus));
    source.onended = () => { if (adlib?.source===source) adlib = null; };
    // The punch comes through first, then the voice over the fading hit.
    duck.gain.cancelScheduledValues(t);
    duck.gain.setTargetAtTime(.28,t,.012);
    duck.gain.setTargetAtTime(1,t+(slot%2 ? .43 : .78),.12);
    source.start(t+.035,slot,1);
  }

  function speak() {
    const now = Math.max(line.start, ctx.currentTime);
    const offset = now-line.start;
    if (offset>=vocal.duration) return;
    const src = line.source = ctx.createBufferSource();
    src.buffer = vocal;
    src.connect(gain(1.6,line.bus));
    // Keep the echoes on this move's bus so pausing silences them too.
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = 3200;
    src.connect(filter);
    for (const [time,level] of [[.093,.24],[.186,.125],[.279,.063]]) {
      const tap = ctx.createDelay(.3);
      tap.delayTime.value = time;
      filter.connect(tap);
      tap.connect(gain(level,line.bus));
    }
    src.start(now,offset);
  }

  function startLine(offset) {
    const now = ctx.currentTime+.004;
    const bus = gain(1,fx);
    line = {bus,start:now-offset};
    if (offset>=(vocal?.duration ?? 4.28)) return;
    duck.gain.cancelScheduledValues(now);
    // Fade the beat under the stutter, independently of the dry voice and
    // its echoes. Resume at the appropriate level even on the last syllable.
    const envelope = [[0,.16,.012],[2.83,.024,.034],[3.46,.12,.042],[4,1,.13]];
    for (const [i,[at,level,fade]] of envelope.entries()) {
      if (envelope[i+1]?.[0]<=offset) continue;
      duck.gain.setTargetAtTime(level,Math.max(now,line.start+at),fade);
    }
    if (vocal) speak();
    // Lock the two calls and the stutter to the audio clock through hit-stop.
    for (const [at,level,note] of [[.11,.23,0],[1.27,.27,3],[2.55,.22,7],
        [2.95,.14,12],[3.15,.11,15],[3.36,.29,0]]) {
      if (at>=offset) sound('wave',line.start+at,level,pitch(note),bus);
    }
  }

  function stopLine() {
    if (!line) return;
    const now = ctx.currentTime;
    pausedAt = now-line.start;
    line.bus.gain.setTargetAtTime(0,now,.006);
    line.source?.stop(now+.04);
    line = null;
    duck.gain.cancelScheduledValues(now);
    duck.gain.setTargetAtTime(1,now,.065);
  }

  function syncVoice(s) {
    if (current!=='battle') return;
    if (s?.type!=='sonic') {
      stopLine();
      pausedAt = 0;
      // On resume, rejoin the wind-up on its next note instead of replaying it.
      if (!s) charging=false;
      else if (!charging && !s.struck && !s.dodge && enabled && ctx && !document.hidden) {
        motif(s.f.id,'charge',s.type,ctx.currentTime+.004,s.elapsed);
      }
    } else if (!line && enabled && ctx && !document.hidden) {
      // Slow-mo can hold the simulation on the last syllable after it has played.
      startLine(s.struck ? Math.max(s.elapsed,pausedAt) : s.elapsed);
    }
  }

  function clearCues() {
    charging=false;
    if (!cues) return;
    cues.gain.setTargetAtTime(0,ctx.currentTime,.007);
    cues=null;
  }

  function cueBus() {
    if (!cues) cues=gain(1,fx);
    return cues;
  }

  function motif(id,name,move,t,offset=0) {
    if (id===undefined || current!=='battle' || move==='sonic') return;
    if (name==='charge') charging=true;
    fighterCue(id,name,move,(inst,at,level,rate,length,pan)=>{
      if (at>=offset) sound(inst,t+at-offset,level,rate,cueBus(),length,pan);
    });
  }

  // Cut the tail of a sample if a shorter note was requested.
  function sound(name, when, vol, speed=1, bus=score, length=0, pan=0, send=0) {
    const src = ctx.createBufferSource();
    src.buffer = sample(name);
    src.playbackRate.value = speed;
    let target = bus;
    if (pan && ctx.createStereoPanner) {
      target = ctx.createStereoPanner();
      target.pan.value = pan;
      target.connect(bus);
    }
    const env = gain(vol, target);
    if (send) env.connect(gain(send, bus===score ? echoSend : echo));
    if (length) {
      const release = Math.min(length*.4,.09);
      env.gain.setValueAtTime(vol, when+length-release);
      env.gain.linearRampToValueAtTime(0, when+length);
    }
    src.connect(env);
    src.start(when);
    if (length) src.stop(when+length);
  }

  function beat(i, t) {
    const battle = current === 'battle';
    const s = i%16, bar = Math.floor(i/16), b = bar%8;
    const halftime = !battle || (bar%16>=12 && b<7);
    const chord = chords[b];
    const rand = .93+.14*Math.random();
    const bass = bassline[b].find(note => note[0]===s);
    if (bass && (!halftime || s===0 || s>=9)) {
      if (s<13 || b%2===1) sound('kick',t,battle ? .39 : .28);
      const duration = (s===0 && halftime ? 8 : bass[2])*STEP;
      sound('bass',t+.028,battle ? .30 : .23,pitch(bass[1]-29),score,duration-.032);
      if (battle) sound('growl',t+.033,.122,pitch(bass[1]-29),score,duration-.035);
    }
    if (halftime ? s===8 : s===4 || s===12) {
      sound('snare',t+.006,battle ? .245 : .17,rand);
    } else if (s===15 && b%2 || s===3 && !halftime || s===11 && b%2===0) {
      sound('rim',t,.089*rand,.89,score,0,-.29,.65);
    }
    if (s%2===0 || (!halftime && (s===7 || s===13 || b===7 && s>=11))) {
      const open = s%8===6;
      sound('hat',t,(open ? .19 : s%2 ? .081 : .102)*rand,rand,score,open ? .175 : .052,s%4 ? .34 : -.27);
    }
    if (b===7 && s>=12 && battle) sound('snare',t,.048+(s-12)*.031,1.05,score,.091);
    if (s===0 && (halftime || bar%16>=8)) {
      chord.slice(0,4).forEach((n,j) => sound('strings',t,.051,pitch(n-60),score,1.89,j%2 ? .49 : -.49));
    }
    if (s===0 || s===6 || s===11 && b%2===0) {
      chord.forEach((n,j) => sound('keys',t+.006*j,battle ? .056 : s ? .069 : .081,pitch(n-60),score,
        s ? .205 : halftime ? 1.32 : .48,(j-2)*.26,.57));
    }
    if (bar%16<8 || b===7) {
      const note = melody[b].find(note => note[0]===s);
      if (note) sound(battle?'pluck':'keys',t,.093*rand,pitch(note[1]-60),score,.43,-.09,1);
    }
  }

  function schedule() {
    if (!enabled || ctx.state!=='running') return;
    const now = ctx.currentTime;
    const track = current==='battle' && arrangement;
    const step = track ? 15/track.bpm : STEP;
    if (next < now-.04) next = now+.024;
    while (next < now+.31) {
      const at = next + tick%2 * (track ? track.swing : .014);
      if (track) {
        const play = (name,level,rate=1,gate=0,pan=0,send=0,offset=0) =>
          sound(name,at+offset,level,rate,score,gate*step,pan,send);
        track.beat(Math.floor(tick/16),tick%16,play);
      } else beat(tick,at);
      tick++;
      next += step;
    }
  }

  function beginScore() {
    clearInterval(timer);
    const now = ctx.currentTime;
    music.gain.cancelScheduledValues(now);
    music.gain.setTargetAtTime(current==='pause' ? 0 : 1,now,.031);
    // A fresh bus lets already scheduled notes fade smoothly when changing mode.
    score.gain.setTargetAtTime(0,now,.043);
    if (echoSend) echoSend.gain.setTargetAtTime(0,now,.025);
    echoSend = gain(1, echo);
    score = gain(current==='battle' ? .73 : .58, duck);
    if (current==='pause') return;
    if (current==='win' || current==='lose') {
      const win = current==='win';
      const chord = win ? [53,60,65,69,72,77] : [48,55,60,63,62,60];
      chord.forEach((n,j) => {
        sound('keys',now+j*.105,.21,pitch(n-60),score,0,(j-2)*.16,1);
        sound('strings',now+.24,.112,pitch(n-60),score,0);
      });
      sound('kick',now,.46);
      sound('bass',now+.025,.45,win?1:pitch(-5));
      return;
    }
    tick = 0;
    next = now+.045;
    schedule();
    timer = setInterval(schedule,65);
  }

  function mode(name) {
    if (name===current) return;
    clearCues();
    stopAdlib();
    stopLine();
    clearFinale();
    current = name;
    if (ctx && enabled) beginScore();
  }

  // Stage changes share the context, samples and scheduler, and fade the
  // previous notes without touching the independent voice and combat buses.
  function stage(id) {
    const track = arrangements[id] || null;
    if (track===arrangement) return;
    arrangement = track;
    if (ctx && enabled && current==='battle') beginScore();
  }

  function toggle() {
    enabled = !enabled;
    if (!ctx) {
      if (enabled) start();
      return enabled;
    }
    master.gain.setTargetAtTime(enabled ? MASTER : 0,ctx.currentTime,.012);
    if (enabled) {
      start();
      beginScore();
    } else {
      // The muted master keeps the vocal in time even during a slowed KO.
      clearCues();
      stopAdlib();
      clearFinale();
      clearInterval(timer);
    }
    return enabled;
  }

  function clearFinale() {
    if (!finale) return;
    const t=ctx.currentTime;
    finale.gain.setTargetAtTime(0,t,.012);
    finale=null;
    music.gain.cancelScheduledValues(t);
    music.gain.setTargetAtTime(1,t,.055);
  }

  function closingCue(name, move, t, id) {
    if (current==='pause') return;
    const special=move==='fall'||move==='rush'||move==='crossfire'||move==='sonic';
    const span=closingDuration(special);
    if (finale) finale.gain.setTargetAtTime(0,t,.017);
    finale=gain(1,fx);
    const cue=(inst,vol,rate=1,at=0,pan=0) =>
      sound(inst,t+at,vol,rate,finale,0,pan);
    music.gain.cancelScheduledValues(t);
    music.gain.setTargetAtTime(.038,t,.023);
    if (name==='decisive') {
      // The game's existing strike supplies the transient. Open a short gap
      // between the decelerating tail and the final rush of air.
      const weight = move==='sonic' ? .42 : 1;
      cue('slowdown',weight*(special ? .73 : .83),1,.042);
      cue('metal',weight*.19,.31,.072,-.61);
      cue('metal',weight*.14,.286,.11,.63);
      if (special) {
        cue('kick',.38,.75,.73);
        cue('kick',.24,.69,.904);
      }
      const rise=span*.63;
      cue('swell',.56,1/rise,span-rise-.066,-.44);
      cue('swell',.46,1.049/rise,span-rise-.029,.62);
      music.gain.setTargetAtTime(1,t+span+.28,.32);
      return;
    }
    cue('crash',special ? .68 : .84,special ? .72 : .81);
    cue('metal',.43,.54,.012);
    cue('punch',.56,.7,.081);
    cue('bass',.44,1,.113);
    // Leave the resolving melody to the winner's individual pose.
    if (id!==undefined && move!=='sonic') {
      cue('fanfare',.25,1,.067,-.4);
      cue('fanfare',.2,pitch(7),.099,.4);
    } else if (special) {
      const notes=move==='rush' ? [0,7,12,19] : move==='fall' ? [-12,0,7,12] :
        move==='sonic' ? [0,3,7,15] : [0,12,19,24];
      for (const [i,n] of notes.entries()) {
        const side=i%2 ? .6 : -.6;
        cue('fanfare',.38,pitch(n),.079+i*.082,side);
        cue('keys',.23,pitch(n+5),.266+i*.082,-side);
      }
      cue('kick',.68,.91,.29);
      cue('snare',.3,.92,.296);
      cue('fanfare',.39,1,.303);
      cue('dash',.25,.74,.33);
      cue('fanfare',.29,pitch(7),.444,-.44);
      cue('fanfare',.26,pitch(12),.449,.44);
      cue('keys',.22,pitch(17),.51);
    } else {
      cue('fanfare',.28,1,.051);
      cue('fanfare',.2,pitch(7),.127);
    }
    music.gain.setTargetAtTime(1,t+(special ? 1.12 : .7),.31);
  }

  function play(name, move, id) {
    if (!enabled || !ctx || document.hidden) return;
    const t = ctx.currentTime+.004;
    if (t-(last.get(name) ?? -1)<(name==='hover' ? .068 : .032)) return;
    last.set(name,t);
    const r = .92+Math.random()*.16;
    const side = r<1 ? -.72 : .72;
    const playFx = (kind,level,rate=1,after=0,send=0,pan=0) =>
      sound(kind,t+after,level,rate,current==='battle' ? cueBus() : fx,0,pan,send);
    function dip(release, floor=.36) {
      duck.gain.cancelScheduledValues(t);
      duck.gain.setTargetAtTime(floor,t,.013);
      duck.gain.setTargetAtTime(1,t+release,.11);
    }
    function contact(heavy) {
      const voice = line || adlib;
      const volume = voice ? .53 : 1;
      const body = move==='body' || move==='hammer' || move==='grab';
      const kick = move==='kick' || move==='spin' || move==='axe' || move==='dive';
      const lifting = move==='uppercut' || move==='drive' || move==='rise';
      const speed = body ? .8 : move==='flick' ? 1.24 : move==='hook' ? .91 : kick ? .95 : 1;
      // Mono contact stays centred. The reflection arrives off to the side.
      playFx('contact',volume*(heavy ? .87 : .72),r*speed*(heavy ? .84 : 1));
      playFx('contact',volume*(heavy ? .22 : .14),r*1.17,kick ? .042 : .023,0,side);
      if (!voice) {
        if (name==='counter' || name==='punish') dip(.154,.2);
        else if (heavy) dip(.12,.26);
        else if (body || kick) dip(.049,.67);
      }
      if (heavy) {
        playFx('weight',volume*.66,r,.006);
        playFx('air',volume*.38,.89*r,.042,0,-side);
      } else if (body || kick) playFx('weight',volume*.32,1.21*r,.009);
      if (lifting) playFx('rebound',volume*.37,r,.04,0,side*.6);
      if (move==='grab') playFx('rubble',volume*.54,id===3 ? .75 : r,.024);
    }
    switch (name) {
      case 'decisive': case 'finish': closingCue(name,move,t,id); break;
      case 'victory':
        if (!adlib) dip(1.06);
        motif(id,name,move,t);
        break;
      case 'phrase': case 'combo': motif(id,name,move,t); break;
      case 'hover': playFx('rim',.15,1.51); break;
      case 'select':
        playFx('rim',.26,1.14);
        playFx('keys',.23,pitch(5),0,.4);
        playFx('keys',.17,pitch(12),.055,.35);
        break;
      case 'back': playFx('rim',.18,.85); playFx('keys',.18,pitch(-2)); break;
      case 'swing': playFx('air',.73,r*1.26); break;
      case 'jump': playFx('step',.24,r); playFx('air',.54,r*.79); break;
      case 'dash': if (!line) playFx('dash',.63,r); break;
      case 'land': playFx('step',.46,r); break;
      case 'hit':
        contact(false);
        if (move==='rush' || move==='crossfire' || move==='fall') motif(id,name,move,t);
        break;
      case 'giggs': giggsCombo(move,t); break;
      case 'heavy': contact(true); break;
      case 'counter': case 'punish':
        contact(move==='heavy');
        playFx(name,line || adlib ? .25 : .55,r,.015);
        break;
      case 'clash':
        // Hold a bright locked accent, then send the two fighters apart.
        if (!line && !adlib) dip(.26,.12);
        playFx('weight',.58,.84);
        playFx('metal',.66,.92);
        playFx('deflect',.32,.78,.008);
        playFx('slip',.44,.94,.212,0,-.73);
        playFx('slip',.43,.83,.223,0,.73);
        break;
      case 'evade':
        if (move==='rush') {
          // Silence any remaining attack notes as the charge slides past.
          clearCues();
          if (!line && !adlib) dip(.23,.105);
          playFx('slip',.63,1.23,0,0,side);
          playFx('deflect',.32,1.47,.036);
          playFx('dash',.57,.81,.111,0,-side);
          break;
        }
        if (!line && !adlib) dip(.105);
        playFx('slip',.58,1.17*r,0,0,side);
        playFx('slip',.44,.74*r,.053,0,-side);
        break;
      case 'parry':
        if (!line && !adlib) dip(.16,.115);
        playFx('deflect',.69);
        playFx('step',.46,.87,.019);
        break;
      case 'throw':
        if (!line && !adlib) dip(.138,.42);
        playFx('grip',.72,id===3 ? .93 : r);
        motif(id,name,move,t);
        break;
      case 'escape':
        playFx('grip',.45,1.54*r,0,0,side);
        playFx('air',.52,1.12*r,.014,0,-side);
        playFx('rim',.28,1.28,.047);
        break;
      case 'switch':
        playFx('slip',.5,1.54*r,0,0,side);
        playFx('dash',.44,.87*r,.045,0,-side);
        playFx('step',.4,1.13*r,.14,0,-side);
        break;
      case 'break':
        if (!line && !adlib) dip(.245,.1);
        playFx('rupture',.8);
        playFx('slip',.34,.7,.055,0,side);
        playFx('slip',.33,.73,.07,0,-side);
        motif(id,name,move,t);
        break;
      case 'carry':
        playFx('weight',.51,.81*r);
        playFx('air',.61,.84,.024,0,side);
        playFx('rebound',.34,.74*r,.092);
        break;
      case 'reup':
        playFx('rebound',.47,1.39*r);
        playFx('keys',.24,pitch(7),.012,.21);
        playFx('keys',.2,pitch(14),.095,.27);
        playFx('air',.63,1.12,.045,0,side);
        break;
      case 'relaunch':
        playFx('rebound',.56,1.25*r);
        playFx('rubble',.34,1.44*r,.018,0,-side);
        motif(id,name,move,t);
        break;
      case 'splat':
        if (!line && !adlib) dip(.158);
        playFx('weight',line || adlib ? .25 : .59,.78*r);
        playFx('rubble',line || adlib ? .28 : .68,.89*r,.008,0,side*.32);
        playFx('rubble',.22,1.34*r,.049,0,-side);
        break;
      case 'encore':
        // Sonic Shout's first syllable begins 110 ms into the charge.
        playFx('encore',line ? .27 : .66,1);
        break;
      case 'block': playFx('metal',.68,r,0,.43); playFx('punch',.29,1.17*r); break;
      case 'charge':
        stopAdlib();
        clearCues();
        if (move==='sonic') {
          stopLine();
          startLine(0);
          break;
        }
        dip(move==='rush'?1.29:1.85);
        playFx('dash',.46,.75);
        motif(id,name,move,t);
        if (move==='rush') playFx('swell',.219,1.16);
        else if (move==='fall') playFx('rise',.205,.86);
        else playFx('growl',.36,.74);
        break;
      case 'blast':
        if (move==='sonic') {
          // Let the consonant cut through, then widen the impact behind it.
          const bus = line?.bus || fx;
          sound('punch',t,.24,.8,bus);
          sound('weight',t+.041,.47,.79,bus);
          sound('air',t+.06,.45,.64,bus,0,-.52);
          sound('air',t+.13,.45,.59,bus,0,.52);
          sound('crash',t+.25,.43,.94,bus);
          break;
        }
        dip(.59);
        playFx('punch',.72,1.12);
        motif(id,name,move,t);
        if (move==='rush') {
          playFx('crash',.56,1.26,.009,.34);
        } else if (move==='crossfire') {
          playFx('crash',.68,1.18,.015,.24);
          playFx('metal',.37,1.04,.023,.27,-.85);
          playFx('metal',.31,.71,.105,.29,.85);
        } else {
          playFx('crash',.67,.81,.009,.28);
          playFx('metal',.39,.58,.05,.38);
        }
        break;
      case 'ko':
        if (!adlib) dip(1.06);
        playFx('crash',.85,.69);
        playFx('metal',.65,.41,.08,.75);
        playFx('punch',.65,.68,.16,.43);
        break;
      case 'round':
        clearCues();
        stopAdlib(); stopLine();
        playFx('air',.86,.56); playFx('metal',.67,.51,.033,.7);
        break;
      case 'fight':
        playFx('dash',.58,.88);
        playFx('punch',.68,.9);
        playFx('metal',.61,.81,.035,.44);
        break;
    }
  }
  return {start,toggle,mode,stage,play,syncVoice,get locked(){return enabled&&ctx?.state==='suspended'}};
}
