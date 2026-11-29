// Original adaptive score. Each melodic event is [eighth-note slot, MIDI note, length in slots].
// Pitches are written across the chord changes so each line has a destination.
const road = [
  [[0,69,3.7],[4,71,.85],[5,74,.85]], [[0,76,2.6],[3,74,1.5],[5,71,.8]],
  [[1,69,1.5],[3,67,2.4]], [[0,62,3.2],[4,64,1.5]],
  [[0,66,1.6],[2,69,.85],[3,71,2.4]], [[0,74,3.5],[4,73,1.7]],
  [[0,71,2.4],[3,69,1.8]], [[0,66,4.6]],
  [[0,74,2.5],[3,76,1.4],[5,78,.85]], [[0,81,3.6],[4,78,1.5]],
  [[0,76,1.7],[2,74,.85],[3,71,2.5]], [[0,69,4.5]],
  [[1,67,1.6],[3,71,1.5],[5,74,.85]], [[0,76,2.5],[3,73,2.4]],
  [[0,74,2.5],[3,69,1.5]], [[0,62,4.8]]
];
// Bass, third, fifth and a colour tone. The last A chord leads home to D.
const roadChords = [
  [50,66,69,76],[47,62,66,69],[43,59,62,69],[50,66,69,74],
  [47,62,66,73],[45,61,64,71],[43,59,62,69],[50,66,69,76],
  [43,59,62,69],[50,66,69,76],[47,62,66,69],[45,61,64,71],
  [43,59,62,69],[45,61,64,71],[50,66,69,76],[50,66,69,74]
];
const pursuit = [
  [[0,57,1.25],[3,58,.8],[6,57,1.2]], [[2,53,1.6],[5,52,1.7]],
  [[0,55,2.5],[4,58,1.2],[6,60,.9]], [[0,57,3.6]],
  [[1,62,1.4],[4,65,2.3]], [[0,64,1.5],[3,60,1.5],[6,58,.9]],
  [[0,55,2.2],[4,56,1.4]], [[0,57,2.5],[6,52,1.15]]
];
const pursuitBass = [38,38,31,33,34,36,31,33];

export const JOURNEY_MUSIC = {
  explore:{gain:.55,stepDuration:.30,transpose:0,pulse:true},
  travel:{gain:.55,stepDuration:.275,transpose:2,pulse:true},
  hub:{gain:.46,stepDuration:.34,transpose:-5,pulse:false},
  dungeon:{gain:.48,stepDuration:.335,transpose:-7,pulse:false},
  combat:{gain:.68,stepDuration:.235}
};

// Spectra, attack, sustain, filter brightness and stereo placement are fixed by instrument.
// The pluck sheds its upper partials early. Bow and flute keep their body through long notes.
export const SCORE_VOICES = {
  lute:{partials:[1,.52,.32,.16,.13,.06],attack:.009,sustain:.22,cutoff:3400,endCutoff:820,pan:-.28},
  flute:{partials:[1,.12,.20,.055],attack:.10,sustain:.83,cutoff:3000,endCutoff:2300,pan:.16},
  bow:{partials:[1,.45,.28,.24,.15,.12,.08],attack:.24,sustain:.77,cutoff:1550,endCutoff:1250,pan:-.12},
  horn:{partials:[1,.63,.38,.25,.14,.08],attack:.05,sustain:.74,cutoff:1800,endCutoff:1050,pan:.13},
  bass:{partials:[1,.5,.28,.12],attack:.018,sustain:.58,cutoff:1150,endCutoff:720,pan:0},
  drum:{partials:[1,.23,.09],attack:.004,sustain:.13,cutoff:900,endCutoff:240,pan:0}
};

export function scheduleJourneyStep(audio,time,mode,step) {
  const score=JOURNEY_MUSIC[mode];
  const beat=score.stepDuration;
  function play(voice,note,length,gain,delay=0){
    // The dungeon keeps the road melody recognisable in the parallel minor.
    const pitchClass=note%12;
    const minor=mode==='dungeon'&&(pitchClass===6||pitchClass===11||pitchClass===1);
    audio.scoreNote(voice,note+(score.transpose||0)-(minor?1:0),time+delay,beat*length,gain);
  }
  if(mode==='combat'){
    const slot=step%8,bar=Math.floor(step/8)%8,bass=pursuitBass[bar];
    if(slot===0||slot===3||slot===6){
      play('bass',bass+(slot===3?7:0),slot===0?1.25:.72,slot===0?.13:.092);
      play('drum',slot===0?42:49,slot===0?1.5:.76,slot===0?.21:.105);
      audio.musicNoise(time+.004,.055,slot===0?.085:.045,slot===0?650:1200);
    }
    if(step===0)play('horn',45,2.2,.082);
    for(const [at,note,length] of pursuit[bar])if(at===slot)play('horn',note,length,.095);
    if(step>=8 && (slot===1||slot===4||slot===7)){
      play('bow',bass+12+(slot===4?7:0),.69,slot===7?.07:.052);
    }
    if(bar===7&&slot===7)audio.musicNoise(time,.09,.065,1650);
    return;
  }

  const slot=step%6,bar=Math.floor(step/6),phrase=bar%16;
  const [root,third,fifth,colour]=roadChords[phrase];
  const opening=bar<4,full=bar>=8&&phrase>=4;
  if(slot===0)play('lute',root+12,2.8,opening?.066:.084);
  if(slot===3)play('lute',fifth,2.35,opening?.044:.065,.014);
  if(!opening&&(slot===2||slot===5))play('lute',slot===2?third:colour,1.45,.042,.012);
  if(slot===0){
    play('bow',root,5.9,opening?.026:.055);
    if(full)play('bow',third,5.7,.035,.075);
  }
  if(bar>=2){
    for(const [at,note,length] of road[phrase]){
      if(at!==slot)continue;
      play('flute',note,length,opening?.055:.083);
      if(length>=3)play('flute',note,length*.86,.013,.18);
    }
  }
  if(full && score.pulse && (slot===0||slot===3)){
    play('drum',slot===0?43:50,1.3,slot===0?.064:.035);
  }
  if(full&&phrase>=8&&phrase<=14&&slot===3)play('bow',third+7,2.7,.041);
}
